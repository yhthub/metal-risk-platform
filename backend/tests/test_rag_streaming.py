"""Parallel preparation and public SSE, with synthetic providers and no network."""
import asyncio
import copy
import json
import threading
from dataclasses import replace

import httpx
import pytest
from fastapi import FastAPI

from app.api import agent
from app.rag_config import RagSettings
from app.services.local_llm_service import ModelUnavailableError
from app.services.rag_agent_service import RagAgentService, RagBusyError, GENERAL_KNOWLEDGE_NOTICE
from app.services.rag_stream import PublicAnswerDeltas, UnsafeStreamText


BRIEF = "PRIVATE_INITIAL: A complete independent explanation without any source claims."
FINAL = "A developed answer distinguishes general background from this synthetic finding. " * 3 + "The supplied observation supports this clause [E1]."


def generated(answer):
    return {"answer": answer.strip(), "model": "fixture-model", "finish_reason": "stop", "usage": {"prompt_tokens": 40, "completion_tokens": 25}}


class Retriever:
    mode = "bm25"

    def __init__(self, count=1):
        self.count = count

    def search(self, query, **kwargs):
        hits = [{"chunk_id": f"fixture/{i}", "source": "pubmed", "title": "Fixture source", "content": "EXCERPT_ONLY: synthetic cadmium kidney finding. " * 8,
                 "doi": None, "pmid": None, "score": -1, "score_type": "fts5_bm25_lower_is_better"} for i in range(self.count)]
        return {"mode": "bm25", "hits": hits, "sparse_hits": hits, "dense_hits": [], "diagnostics": {"backend": "combined_bm25", "query_terms": ["cadmium", "kidney"], "warnings": []}}


class Model:
    def __init__(self, answers=None, chunks=None):
        self.answers = list(answers or [BRIEF, FINAL])
        self.chunks = chunks
        self.calls = []
        self.closed = 0

    def generate(self, messages, *, max_tokens=None):
        self.calls.append(("generate", copy.deepcopy(messages), max_tokens))
        return generated(self.answers.pop(0))

    def generate_stream(self, messages, *, on_delta, cancel_event=None, max_tokens=None):
        self.calls.append(("stream", copy.deepcopy(messages), max_tokens))
        answer = self.answers.pop(0)
        chunks = self.chunks if self.chunks is not None else [answer[i:i + 19] for i in range(0, len(answer), 19)]
        for chunk in chunks:
            on_delta(chunk)
        return generated(answer)

    def close(self):
        self.closed += 1


@pytest.fixture
def make_service():
    services = []
    def make(model=None, retriever=None):
        settings = RagSettings(model="fixture-model", base_url="http://unused.invalid", model_api_key="", timeout=5,
            max_tokens=3200, context_chars=6000, top_k=5, candidate_k=16, concurrency=1, context_window=16384,
            answer_strategy="knowledge_evidence_synthesis")
        model = model or Model()
        service = RagAgentService(retriever or Retriever(), lambda: model, settings, allow_general_fallback=True)
        service.prompt_budget.checked = True
        services.append(service)
        return service, model
    yield make
    for service in services:
        service.chat_executor.shutdown(wait=True)
        service.retrieval_executor.shutdown(wait=True)


def decode(frame):
    lines = frame.splitlines()
    return lines[0].removeprefix("event: "), json.loads(next(line[6:] for line in lines if line.startswith("data: ")))


async def collect(service):
    stream = service.stream_chat("cadmium kidney")
    return [decode(frame) async for frame in stream.events() if frame.startswith("event:")]


def test_independent_answer_and_retrieval_really_overlap_with_one_chat_slot(make_service):
    search_started, brief_started = threading.Event(), threading.Event()
    class ParallelRetriever(Retriever):
        def search(self, query, **kwargs):
            search_started.set()
            assert brief_started.wait(2), "Search must overlap the independent generation"
            return super().search(query, **kwargs)
    class ParallelModel(Model):
        def generate(self, messages, **kwargs):
            if not self.calls:
                brief_started.set()
                assert search_started.wait(2), "The retrieval worker cannot share the blocked chat pool"
            return super().generate(messages, **kwargs)
    service, model = make_service(ParallelModel(), ParallelRetriever())
    result = asyncio.run(service.chat("cadmium kidney"))
    assert result["answer"] == FINAL
    assert len(model.calls) == 2
    assert model.calls[0][2] == 1800 and model.calls[1][2] is None
    assert "EXCERPT_ONLY" not in json.dumps(model.calls[0][1])
    assert "EXCERPT_ONLY" in json.dumps(model.calls[1][1])


def test_real_public_stream_preserves_final_answer_evidence_and_budgets(make_service):
    old, _ = make_service()
    expected = asyncio.run(old.chat("cadmium kidney"))
    service, model = make_service()
    events = asyncio.run(collect(service))
    assert events[0] == ("status", {"phase": "preparing"})
    assert events[-1][0] == "result"
    assert sum(name == "result" for name, _ in events) == 1
    assert not any(name == "error" for name, _ in events)
    assert "".join(data["text"] for name, data in events if name == "delta") == FINAL
    assert BRIEF not in json.dumps(events)
    actual = events[-1][1]
    for field in ("answer", "citations", "evidence_cards", "answer_mode", "evidence_support", "usage", "generation_usage", "prompt_budget"):
        assert actual[field] == expected[field]
    assert [call[0] for call in model.calls] == ["generate", "stream"]
    assert actual["preparation"]["max_tokens"] == 1800 and actual["prompt_budget"]["output_tokens_reserved"] == 3200


def test_no_evidence_reuses_the_private_initial_answer_without_fake_deltas(make_service):
    service, model = make_service(Model([BRIEF]), Retriever(0))
    events = asyncio.run(collect(service))
    assert [name for name, _ in events] == ["status", "status", "result"]
    assert len(model.calls) == 1
    assert events[-1][1]["answer"] == GENERAL_KNOWLEDGE_NOTICE + "\n\n" + BRIEF


@pytest.mark.parametrize("marker", ["USE_GENERAL_KNOWLEDGE", "INSUFFICIENT_EVIDENCE: no applicable evidence"])
def test_split_control_markers_never_become_deltas_and_reuse_the_brief(make_service, marker):
    service, model = make_service(Model([BRIEF, marker], [marker[:4], marker[4:12], marker[12:]]))
    events = asyncio.run(collect(service))
    assert not any(name == "delta" for name, _ in events)
    assert events[-1][0] == "result"
    assert events[-1][1]["answer"] == GENERAL_KNOWLEDGE_NOTICE + "\n\n" + BRIEF
    assert len(model.calls) == 2


def test_invalid_brief_and_review_can_still_generate_one_final_general_answer(make_service):
    general = "This is a complete general explanation with no retrieved support. " * 3
    service, model = make_service(Model(["USE_GENERAL_KNOWLEDGE", "USE_GENERAL_KNOWLEDGE", general]))
    events = asyncio.run(collect(service))
    assert len(model.calls) == 3
    assert "USE_GENERAL_KNOWLEDGE" not in "".join(data["text"] for name, data in events if name == "delta")
    assert events[-1][1]["answer"] == GENERAL_KNOWLEDGE_NOTICE + "\n\n" + general.strip()


def test_invalid_final_citation_retracts_partial_output_with_error_and_no_result(make_service):
    bad = "An unvalidated paragraph can arrive provisionally. " * 4 + "Invalid source [E99]."
    service, _ = make_service(Model([BRIEF, bad]))
    events = asyncio.run(collect(service))
    assert any(name == "delta" for name, _ in events)
    assert events[-1][0] == "error"
    assert not any(name == "result" for name, _ in events)


@pytest.mark.parametrize("buffered", [False, True])
def test_think_text_is_fail_closed_in_delta_fragments_and_whole_json_fallback(make_service, buffered):
    answer = "An ordinary opening paragraph. " * 4 + "<think>PRIVATE_SECRET</think>Answer [E1]."
    chunks = [] if buffered else ["An ordinary opening paragraph. " * 4, "<thi", "nk>", "PRIVATE_SECRET", "</think>"]
    service, _ = make_service(Model([BRIEF, answer], chunks))
    events = asyncio.run(collect(service))
    assert events[-1][0] == "error"
    assert not any(name == "result" for name, _ in events)
    public = "".join(data["text"] for name, data in events if name == "delta")
    assert "PRIVATE_SECRET" not in public and "<think" not in public


def test_a_disconnected_browser_cannot_release_a_still_running_provider_slot(make_service):
    entered, finish = threading.Event(), threading.Event()
    class BlockingModel(Model):
        def generate(self, messages, **kwargs):
            entered.set()
            assert finish.wait(3)
            return super().generate(messages, **kwargs)
    service, model = make_service(BlockingModel())
    async def run():
        stream = service.stream_chat("cadmium kidney")
        iterator = stream.events()
        await anext(iterator)
        for _ in range(100):
            if entered.is_set(): break
            await asyncio.sleep(.001)
        assert entered.is_set()
        await iterator.aclose()
        with pytest.raises(RagBusyError): service.stream_chat("another")
        assert not stream.future.done()
        finish.set()
        await asyncio.wrap_future(stream.future)
        assert service.capacity.acquire(blocking=False)
        service.capacity.release()
        assert len(model.calls) == 1
    try: asyncio.run(run())
    finally: finish.set()


def test_backpressure_is_bounded_and_disconnect_unblocks_the_producer(make_service):
    service, _ = make_service(Model([BRIEF, FINAL], ["A long provisional text segment. " * 3] * 200))
    async def run():
        stream = service.stream_chat("cadmium kidney")
        iterator = stream.events()
        await anext(iterator)
        for _ in range(500):
            if stream.queue.full(): break
            await asyncio.sleep(.001)
        assert stream.queue.maxsize == 64 and stream.queue.full()
        await iterator.aclose()
        await asyncio.wait_for(asyncio.wrap_future(stream.future), 2)
        assert service.capacity.acquire(blocking=False)
        service.capacity.release()
    asyncio.run(run())


def test_a_failed_initial_answer_still_holds_admission_until_its_search_stops(make_service):
    entered, finish = threading.Event(), threading.Event()
    class BlockingRetriever(Retriever):
        def search(self, query, **kwargs):
            entered.set()
            assert finish.wait(3)
            return super().search(query, **kwargs)
    class FailedModel(Model):
        def generate(self, *args, **kwargs):
            raise ModelUnavailableError("Fixture failure")
    service, _ = make_service(FailedModel(), BlockingRetriever())
    async def run():
        task = asyncio.create_task(service.chat("cadmium kidney"))
        for _ in range(100):
            if entered.is_set(): break
            await asyncio.sleep(.001)
        assert entered.is_set() and not task.done()
        with pytest.raises(RagBusyError): service.stream_chat("another")
        finish.set()
        with pytest.raises(ModelUnavailableError): await task
        assert service.capacity.acquire(blocking=False)
        service.capacity.release()
    try: asyncio.run(run())
    finally: finish.set()


def test_stream_api_has_sse_headers_and_one_complete_result(monkeypatch, make_service):
    service, _ = make_service()
    monkeypatch.setattr(agent, "get_rag_service", lambda: service)
    app = FastAPI(); app.include_router(agent.router)
    async def run():
        async with httpx.AsyncClient(transport=httpx.ASGITransport(app=app), base_url="http://fixture") as client:
            response = await client.post("/api/agent/chat/stream", json={"message": "cadmium kidney"})
            assert response.status_code == 200
            assert response.headers["content-type"].startswith("text/event-stream")
            assert response.headers["x-accel-buffering"] == "no"
            assert "no-cache" in response.headers["cache-control"]
            events = [decode(frame) for frame in response.text.strip().split("\n\n")]
            assert events[-1][0] == "result" and events[-1][1]["answer"] == FINAL
            # The result reaches the async consumer before the producer's done
            # callback necessarily releases admission. Wait behind that worker.
            await asyncio.wrap_future(service.chat_executor.submit(lambda: None))
            assert service.capacity.acquire(blocking=False)
            try:
                busy = await client.post("/api/agent/chat/stream", json={"message": "cadmium kidney"})
                assert busy.status_code == 429 and busy.headers["retry-after"] == "5"
            finally:
                service.capacity.release()
    asyncio.run(run())
