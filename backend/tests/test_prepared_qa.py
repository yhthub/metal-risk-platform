"""Prepared FAQ routing, using temporary editorial fixtures and no model calls."""
import asyncio
import json
from unittest.mock import Mock

import httpx
import pytest
from fastapi import FastAPI

from app.api import agent
from app.services import prepared_qa_service as prepared


@pytest.fixture
def release(tmp_path, monkeypatch):
    path = tmp_path / "prepared.json"
    data = {"version": "fixture-v1", "updated_at": "2026-11-12", "cases": [
        {"id": f"fixture-{index}", "question": question, "answer": "临时测试资料的整理答案 [E1]。",
         "references": [{"citation_id": "E1", "title": "Synthetic fixture source", "url": "https://example.org/fixture",
                         "source": "scientific", "summary": "仅用于路由测试的整理要点。"}]}
        for index, question in enumerate(sorted(prepared.QUESTIONS))]}
    path.write_text(json.dumps(data, ensure_ascii=False), encoding="utf-8")
    monkeypatch.setattr(prepared, "DATA_PATH", path)
    prepared._load_answers.cache_clear()
    yield path, data
    prepared._load_answers.cache_clear()


def app():
    result = FastAPI()
    result.include_router(agent.router)
    return result


def test_both_endpoints_and_twenty_concurrent_hits_never_initialize_rag(release, monkeypatch):
    unavailable = Mock(side_effect=AssertionError("Prepared answers must not initialize RAG or acquire its capacity"))
    monkeypatch.setattr(agent, "get_rag_service", unavailable)
    async def check():
        async with httpx.AsyncClient(transport=httpx.ASGITransport(app=app()), base_url="http://fixture") as client:
            answers = await asyncio.gather(*[client.post("/api/agent/chat", json={"message": " 铅暴露与高血压\n", "sources": [], "model": "gpt-6.1-sol"}) for _ in range(20)])
            assert all(response.status_code == 200 for response in answers)
            result = answers[0].json()
            assert result["answer_mode"] == "prepared_answer"
            assert result["prepared_answer"]["updated_at"] == "2026-11-12"
            assert result["model"]["called"] is False and result["model"]["invoked"] is False
            assert result["retrieval"]["performed"] is False
            assert result["sparse_hits"] == result["dense_hits"] == []
            card = result["evidence_cards"][0]
            assert card["summary"] and card["content_type"] == "editorial_summary"
            assert not card["text"] and "context_excerpt" not in card
            assert result["citations"][0]["chunk_id"] == card["chunk_id"]
            streamed = await asyncio.gather(*[client.post("/api/agent/chat/stream", json={"message": "铅暴露与高血压"}) for _ in range(20)])
            for response in streamed:
                assert response.status_code == 200
                assert response.headers["x-accel-buffering"] == "no"
                frames = response.text.strip().split("\n\n")
                assert len(frames) == 1 and frames[0].startswith("event: result\n")
                assert json.loads(frames[0].split("data: ", 1)[1]) == result
    asyncio.run(check())
    unavailable.assert_not_called()


@pytest.mark.parametrize("overrides", [
    {"history": [{"role": "user", "content": "之前的问题"}]},
    {"message": "铅暴露与高血压？"}, {"message": "铅暴露 与高血压"}, {"message": "介绍铅暴露与高血压"},
    {"sources": ["pubmed"]}, {"model": "another-model"}, {"model": " gpt-6.1-sol "},
])
def test_misses_preserve_original_request_and_both_rag_routes(release, monkeypatch, overrides):
    calls = []
    class Stream:
        async def events(self):
            yield 'event: result\ndata: {"answer":"normal fixture","answer_mode":"retrieval_grounded"}\n\n'
    class Service:
        async def chat(self, *args):
            calls.append(("chat", args)); return {"answer": "normal fixture", "answer_mode": "retrieval_grounded"}
        def stream_chat(self, *args):
            calls.append(("stream", args)); return Stream()
    factory = Mock(return_value=Service())
    monkeypatch.setattr(agent, "get_rag_service", factory)
    payload = {"message": "铅暴露与高血压", **overrides}
    async def check():
        async with httpx.AsyncClient(transport=httpx.ASGITransport(app=app()), base_url="http://fixture") as client:
            for route in ("/chat", "/chat/stream"):
                response = await client.post("/api/agent" + route, json=payload)
                assert response.status_code == 200
                assert "prepared_answer" not in response.text
    asyncio.run(check())
    assert factory.call_count == 2
    for _, args in calls:
        assert args == (payload["message"], payload.get("history", []), payload.get("model"), True, payload.get("sources"))


def test_exact_three_topics_and_cached_response_isolation(release):
    for question in prepared.QUESTIONS:
        first = prepared.prepared_answer(question, model="")
        assert first is not None
        first["evidence_cards"][0]["summary"] = "mutated"
        assert prepared.prepared_answer(question)["evidence_cards"][0]["summary"] != "mutated"
    assert prepared.prepared_answer("镉暴露与慢性肾病") is None


@pytest.mark.parametrize("fault", ["citation", "url", "duplicate", "missing", "control"])
def test_invalid_release_fails_closed_without_partial_prepared_answers(release, fault):
    path, data = release
    if fault == "citation": data["cases"][0]["answer"] += " [E99]"
    if fault == "url": data["cases"][0]["references"][0]["url"] = "javascript:alert(1)"
    if fault == "duplicate": data["cases"][1]["question"] = data["cases"][0]["question"]
    if fault == "control": data["cases"][0]["answer"] += " <think>private</think>"
    if fault == "missing": path.unlink()
    else: path.write_text(json.dumps(data), encoding="utf-8")
    assert prepared.prepared_answer("铅暴露与高血压") is None


def test_packaged_release_has_all_three_complete_referenced_answers():
    # Structure/provenance wiring only: medical-source review is separate.
    prepared._load_answers.cache_clear()
    answers = prepared._load_answers(str(prepared.DATA_PATH))
    assert set(answers) == prepared.QUESTIONS
    for question, answer in answers.items():
        assert len(answer["answer"]) >= 1000
        assert "### " in answer["answer"] and "**" in answer["answer"]
        if question != "砷与镉复合暴露":
            assert "| ---" in answer["answer"]
        assert len(answer["evidence_cards"]) >= 3
        assert all(card["summary"] and card["url"].startswith("https://") for card in answer["evidence_cards"])
        assert len({card["citation_id"] for card in answer["evidence_cards"]}) == len(answer["citations"])
