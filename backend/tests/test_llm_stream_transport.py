"""Streaming transport contracts, exercised offline without model calls."""
import json
import threading
from contextlib import contextmanager
from dataclasses import replace
from unittest.mock import Mock, patch

import pytest
import requests

from app.rag_config import RagSettings
from app.services.local_llm_service import LocalLlmService, ModelUnavailableError, GenerationCancelled


def settings(**overrides):
    return replace(RagSettings(model="fixture-model", base_url="http://fixture.invalid/v1",
        model_api_key="", timeout=60, max_tokens=3200, context_chars=6000,
        top_k=5, candidate_k=16, concurrency=20), **overrides)


def frame(text=None, *, finish=None, model="fixture-model", usage=None, reasoning=None):
    delta = {}
    if text is not None:
        delta["content"] = text
    if reasoning is not None:
        delta["reasoning_content"] = reasoning
    value = {"model": model, "choices": [{"index": 0, "delta": delta, "finish_reason": finish}]}
    if usage is not None:
        value["usage"] = usage
    return [b"data: " + json.dumps(value, ensure_ascii=False).encode("utf8"), b""]


class Response:
    def __init__(self, lines=(), *, status=200, payload=None, content_type="text/event-stream", hook=None):
        self.lines = list(lines)
        self.status_code = status
        self.payload = payload
        self.headers = {"Content-Type": content_type}
        self.closed = False
        self.hook = hook

    def raise_for_status(self):
        if self.status_code >= 400:
            raise requests.HTTPError("fixture failure", response=self)

    def json(self):
        return self.payload

    def iter_lines(self, **kwargs):
        for index, line in enumerate(self.lines):
            if self.hook:
                self.hook(index)
            if isinstance(line, BaseException):
                raise line
            yield line

    def close(self):
        self.closed = True


def make_client(response, *, config=None, pool=None):
    session = Mock()
    session.headers = {}
    session.post.return_value = response
    with patch("app.services.local_llm_service.requests.Session", return_value=session):
        client = LocalLlmService(config or settings(), key_pool=pool)
    return client, session


def test_utf8_content_usage_and_reasoning_channel_preserve_final_answer_and_budget():
    response = Response([b": heartbeat", b"", *frame(reasoning="PRIVATE REASONING MUST NOT APPEAR"),
        *frame("铅暴露需要结合接触史判断。"), *frame("\n\n证据支持部分判断 [E1]。"),
        *frame(finish="stop", usage={"prompt_tokens": 100, "completion_tokens": 80}), b"data: [DONE]", b""])
    client, session = make_client(response)
    deltas = []
    result = client.generate_stream([{"role": "user", "content": "fixture question"}], on_delta=deltas.append)
    assert result["answer"] == "铅暴露需要结合接触史判断。\n\n证据支持部分判断 [E1]。"
    assert "".join(deltas).strip() == result["answer"]
    assert result["usage"]["completion_tokens"] == 80
    assert "PRIVATE" not in "".join(deltas)
    assert result["finish_reason"] == "stop"
    call = session.post.call_args.kwargs
    assert call["stream"] is True and call["json"]["stream"] is True
    assert call["json"]["max_tokens"] == 3200 and call["json"]["model"] == "fixture-model"
    assert response.closed


def test_sse_multiline_data_comments_and_usage_only_frame():
    payload = {"model": "fixture-model", "choices": [{"delta": {"content": "Complete answer."}, "finish_reason": "stop"}]}
    raw = json.dumps(payload)
    cut = raw.index('"choices"')
    response = Response([b"event: message", b"id: 2", b": ignored", b"data: " + raw[:cut].encode(),
        b"data: " + raw[cut:].encode(), b"", b'data: {"choices":[],"usage":{"completion_tokens":3}}', b"", b"data: [DONE]", b""])
    client, _ = make_client(response)
    result = client.generate_stream([], on_delta=lambda text: None)
    assert result["answer"] == "Complete answer."
    assert result["usage"]["completion_tokens"] == 3


@pytest.mark.parametrize("tail", [[], [b"data: [DONE]", b""], [b"data: not-json", b""], [requests.ConnectionError("broken")]])
def test_partial_or_malformed_stream_fails_without_retry(tail):
    response = Response([*frame("Partial text that is not complete."), *tail])
    client, session = make_client(response)
    with pytest.raises(ModelUnavailableError):
        client.generate_stream([], on_delta=lambda text: None)
    assert session.post.call_count == 1
    assert response.closed


def test_wrong_model_is_rejected_without_retry():
    response = Response([*frame("Wrong model", finish="stop", model="different-model"), b"data: [DONE]", b""])
    client, session = make_client(response)
    with pytest.raises(ModelUnavailableError):
        client.generate_stream([], on_delta=lambda text: None)
    assert session.post.call_count == 1
    assert response.closed


class Pool:
    def __init__(self):
        self.active = 0

    @contextmanager
    def lease(self):
        self.active += 1
        try:
            yield "fixture-key"
        finally:
            self.active -= 1


def test_key_lease_covers_iteration_and_is_released_on_transport_error():
    pool = Pool()
    observed = []
    response = Response([*frame("first"), requests.ConnectionError("broken")], hook=lambda _: observed.append(pool.active))
    client, _ = make_client(response, pool=pool)
    with pytest.raises(ModelUnavailableError):
        client.generate_stream([], on_delta=lambda text: None)
    assert observed and all(value == 1 for value in observed)
    assert pool.active == 0 and response.closed


def test_cancellation_before_request_never_contacts_upstream():
    event = threading.Event()
    event.set()
    client, session = make_client(Response())
    with pytest.raises(GenerationCancelled):
        client.generate_stream([], on_delta=lambda text: None, cancel_event=event)
    session.post.assert_not_called()


def test_cancellation_during_stream_closes_response_and_releases_lease():
    event, pool = threading.Event(), Pool()
    response = Response([*frame("first"), *frame("second", finish="stop")], hook=lambda index: event.set() if index == 2 else None)
    client, session = make_client(response, pool=pool)
    with pytest.raises(GenerationCancelled):
        client.generate_stream([], on_delta=lambda text: None, cancel_event=event)
    assert response.closed and pool.active == 0
    assert session.post.call_count == 1


def test_explicit_unsupported_stream_can_fall_back_without_fake_deltas():
    failed = Response(status=400, payload={"error": {"param": "stream", "message": "stream is unsupported"}}, content_type="application/json")
    complete = Response(payload={"model": "fixture-model", "choices": [{"message": {"content": "Complete answer."}, "finish_reason": "stop"}]}, content_type="application/json")
    client, session = make_client(failed)
    session.post.side_effect = [failed, complete]
    deltas = []
    result = client.generate_stream([], on_delta=deltas.append, max_tokens=1800)
    assert result["answer"] == "Complete answer." and deltas == []
    assert session.post.call_count == 2
    assert session.post.call_args.kwargs["json"]["max_tokens"] == 1800
    assert session.post.call_args.kwargs["json"]["stream"] is False


def test_json_response_to_stream_request_uses_same_response_without_retry():
    response = Response(payload={"model": "fixture-model", "choices": [{"message": {"content": "Complete answer."}, "finish_reason": "stop"}]}, content_type="application/json")
    client, session = make_client(response)
    deltas = []
    result = client.generate_stream([], on_delta=deltas.append)
    assert result["answer"] == "Complete answer." and deltas == []
    assert session.post.call_count == 1 and response.closed


def test_rate_limit_is_not_retried_as_a_stream_compatibility_error():
    response = Response(status=429, payload={"error": {"message": "limit"}}, content_type="application/json")
    client, session = make_client(response)
    with pytest.raises(ModelUnavailableError):
        client.generate_stream([], on_delta=lambda text: None)
    assert session.post.call_count == 1 and response.closed


def test_ollama_ndjson_stream_uses_content_only_and_preserves_usage():
    rows = [{"model": "fixture-model", "message": {"content": "答复", "thinking": "hidden"}, "done": False},
        {"model": "fixture-model", "message": {"content": "完成"}, "done": True, "done_reason": "stop", "eval_count": 2}]
    response = Response([json.dumps(row, ensure_ascii=False).encode() for row in rows], content_type="application/x-ndjson")
    client, session = make_client(response, config=settings(provider="ollama"))
    deltas = []
    result = client.generate_stream([], on_delta=deltas.append)
    assert result["answer"] == "答复完成" and "hidden" not in "".join(deltas)
    assert result["usage"]["completion_tokens"] == 2
    assert session.post.call_args.kwargs["json"]["options"]["num_predict"] == 3200
    assert response.closed


