"""A real local model client; no model download or fabricated answer fallback."""
from contextlib import contextmanager, nullcontext
import threading
from typing import Dict, List
import json
import re
import requests
from ..rag_config import RagSettings


class ModelUnavailableError(RuntimeError):
    pass


class GenerationCancelled(RuntimeError):
    """The caller disconnected; no later generation should be started."""


MODEL_DISABLED_NOTICE = "生成端尚未启用：等待允许供共享网站后端调用的模型接口，当前不会发起模型请求。"


def generation_error_message(error):
    """Expose fixed operational hints, never upstream bodies, keys or prompts."""
    response = getattr(error, "response", None)
    status = getattr(response, "status_code", None)
    code = None
    if response is not None:
        try:
            payload = response.json()
            detail = payload.get("error", {}) if isinstance(payload, dict) else {}
            code = detail.get("code") if isinstance(detail, dict) else None
        except (ValueError, TypeError, AttributeError):
            pass
    if status == 403 and code == "AccessDenied.Unpurchased":
        return ("模型接口拒绝生成（HTTP 403 / AccessDenied.Unpurchased）："
                "当前账号或套餐没有该模型的调用权限，请恢复权限或配置可用模型接口。")
    if status in (401, 403):
        return f"模型接口鉴权或权限检查失败（HTTP {status}），请检查服务端模型配置。"
    if status == 429:
        return "模型接口暂时限流或额度受限（HTTP 429），请稍后重试并检查额度。"
    return "Model inference failed: " + type(error).__name__


class ModelKeyPool:
    """Distribute in-flight calls for the same configured endpoint and model."""

    def __init__(self, keys):
        self._active = dict.fromkeys((key for key in keys if key), 0)
        if not self._active:
            raise ValueError("Model key pool needs a configured key")
        self._lock = threading.Lock()

    @contextmanager
    def lease(self):
        with self._lock:
            key = min(self._active, key=self._active.get)
            # Move ties to the back so consecutive single calls rotate too.
            self._active[key] = self._active.pop(key) + 1
        try:
            yield key
        finally:
            with self._lock:
                self._active[key] -= 1


class LocalLlmService:
    def __init__(self, settings=None, key_pool=None):
        self.settings = settings or RagSettings.from_env()
        self.key_pool = key_pool
        self.session = requests.Session()
        self.session.trust_env = False  # local/private model traffic must not use desktop proxies
        default_key = self.settings.model_api_key or next(iter(self.settings.extra_model_keys), "")
        if default_key:
            self.session.headers["Authorization"] = "Bearer " + default_key

    def status(self) -> Dict:
        native = self.settings.provider == "ollama"
        backend = "ollama_native" if native else "openai_compatible"
        if not self.settings.model_enabled:
            return {"ready": False, "name": self.settings.model,
                    "backend": backend, "available_models": [],
                    "error": MODEL_DISABLED_NOTICE}
        try:
            response = self.session.get(self.settings.base_url + ("/api/tags" if native else "/models"),
                                        timeout=3, allow_redirects=False)
            response.raise_for_status()
            if isinstance(response.status_code, int) and not 200 <= response.status_code < 300:
                raise requests.HTTPError("Model endpoint did not return HTTP success")
            names = [str(item.get("name" if native else "id", "")) for item in
                     response.json().get("models" if native else "data", [])]
            ready = self.settings.model in names
            return {"ready": ready, "name": self.settings.model,
                    "backend": backend, "available_models": names,
                    "error": None if ready else "Configured model is not served by the local endpoint"}
        except (requests.RequestException, ValueError, TypeError, AttributeError, KeyError) as error:
            return {"ready": False, "name": self.settings.model,
                    "backend": backend, "available_models": [],
                    "error": type(error).__name__ + ": local model endpoint unavailable"}

    def generate(self, messages: List[Dict[str, str]], *, max_tokens=None) -> Dict:
        if not self.settings.model_enabled:
            raise ModelUnavailableError(MODEL_DISABLED_NOTICE)
        output_limit = self.settings.max_tokens if max_tokens is None else max_tokens
        if type(output_limit) is not int or not 1 <= output_limit <= self.settings.max_tokens:
            raise ValueError("Per-call output budget must be within the configured maximum")
        native = self.settings.provider == "ollama"
        try:
            payload = {"model": self.settings.model, "messages": messages, "stream": False}
            if native:
                # Native options bind the *actual* allocated context to the
                # RAG budget; old Ollama versions otherwise default to 2k.
                payload.update(options={"temperature": 0, "num_ctx": self.settings.context_window,
                                        "num_predict": output_limit, "num_batch": 128,
                                        "num_thread": 4}, keep_alive="2m")
            else:
                payload.update(temperature=0, max_tokens=output_limit)
                # Provider extension is opt-in. A small public-demo output
                # budget must not be consumed entirely by hidden reasoning.
                if self.settings.enable_thinking is not None:
                    payload["enable_thinking"] = self.settings.enable_thinking
            lease = self.key_pool.lease() if self.key_pool else nullcontext(None)
            with lease as key:
                response = self.session.post(
                    self.settings.base_url + ("/api/chat" if native else "/chat/completions"),
                    json=payload, timeout=(5, self.settings.timeout), allow_redirects=False,
                    **({"headers": {"Authorization": "Bearer " + key}} if key else {}),
                )
            response.raise_for_status()
            if isinstance(response.status_code, int) and not 200 <= response.status_code < 300:
                raise requests.HTTPError("Model endpoint did not return HTTP success")
            result = response.json()
            reported_model = result.get("model", "" if native else self.settings.model)
            if reported_model != self.settings.model:
                raise ModelUnavailableError("Local endpoint returned a different model than configured")
            if native and result.get("done") is not True:
                raise ModelUnavailableError("Ollama returned an incomplete non-streaming response")
            answer = result["message"]["content"] if native else result["choices"][0]["message"]["content"]
            if not isinstance(answer, str) or not answer.strip():
                raise ModelUnavailableError("Local model returned an empty answer")
            usage = ({"prompt_tokens": result.get("prompt_eval_count"),
                      "completion_tokens": result.get("eval_count")} if native else result.get("usage", {}))
            finish = result.get("done_reason") if native else result["choices"][0].get("finish_reason")
            if finish in {"length", "limit"}:
                finish = "length"
            return {"answer": answer.strip(), "usage": usage,
                    "model": reported_model,
                    "finish_reason": finish}
        except (requests.RequestException, ValueError, KeyError, IndexError, TypeError, AttributeError) as error:
            # Never echo server response bodies: they can contain prompt text or secrets.
            raise ModelUnavailableError(generation_error_message(error)) from error

    def close(self):
        self.session.close()

    def generate_stream(self, messages, *, on_delta, cancel_event=None, max_tokens=None):
        """Read the provider's real stream, retaining the complete response contract."""
        if not self.settings.model_enabled:
            raise ModelUnavailableError(MODEL_DISABLED_NOTICE)
        output_limit = self.settings.max_tokens if max_tokens is None else max_tokens
        if type(output_limit) is not int or not 1 <= output_limit <= self.settings.max_tokens:
            raise ValueError("Per-call output budget must be within the configured maximum")
        native = self.settings.provider == "ollama"
        payload = {"model": self.settings.model, "messages": messages, "stream": True}
        if native:
            payload.update(options={"temperature": 0, "num_ctx": self.settings.context_window,
                                    "num_predict": output_limit, "num_batch": 128, "num_thread": 4}, keep_alive="2m")
        else:
            payload.update(temperature=0, max_tokens=output_limit)
            if self.settings.enable_thinking is not None:
                payload["enable_thinking"] = self.settings.enable_thinking

        def check_cancelled():
            if cancel_event is not None and cancel_event.is_set():
                raise GenerationCancelled()

        response = None
        fallback = False
        try:
            check_cancelled()
            lease = self.key_pool.lease() if self.key_pool else nullcontext(None)
            with lease as key:
                response = self.session.post(
                    self.settings.base_url + ("/api/chat" if native else "/chat/completions"),
                    json=payload, stream=True, timeout=(5, self.settings.timeout), allow_redirects=False,
                    **({"headers": {"Authorization": "Bearer " + key}} if key else {}),
                )
                if response.status_code in (400, 422):
                    try:
                        error = response.json().get("error", {})
                        message = str(error.get("message", "")).lower()
                        fallback = error.get("param") == "stream" or bool(re.search(
                            r"(?:stream(?:ing)?.{0,50}(?:not supported|unsupported|not allowed)|unsupported.{0,30}stream)", message))
                    except (ValueError, TypeError, AttributeError):
                        pass
                if not fallback:
                    response.raise_for_status()
                    if not 200 <= response.status_code < 300:
                        raise requests.HTTPError("Model endpoint did not return HTTP success")
                    content_type = str(response.headers.get("Content-Type", "")).lower()
                    if "application/json" in content_type and not native:
                        # Some compatible providers ignore stream=true. Use this response
                        # once; never issue another request or imitate typing its text.
                        result = response.json()
                        check_cancelled()
                        reported = result.get("model", self.settings.model)
                        answer = result["choices"][0]["message"]["content"]
                        if reported != self.settings.model or not isinstance(answer, str) or not answer.strip():
                            raise ModelUnavailableError("Model returned an invalid non-streaming response")
                        finish = result["choices"][0].get("finish_reason")
                        return {"answer": answer.strip(), "usage": result.get("usage", {}), "model": reported,
                                "finish_reason": "length" if finish in ("length", "limit") else finish}
                    parts, usage, finish, completed = [], {}, None, False
                    output_chars = 0

                    def consume(item):
                        nonlocal usage, finish, completed, output_chars
                        if not isinstance(item, dict) or item.get("error"):
                            raise ValueError("Invalid stream event")
                        reported = item.get("model", self.settings.model)
                        if reported != self.settings.model:
                            raise ModelUnavailableError("Local endpoint returned a different model than configured")
                        if native:
                            text = item.get("message", {}).get("content", "")
                            if item.get("done") is True:
                                completed = True
                                finish = item.get("done_reason", "stop")
                                usage = {"prompt_tokens": item.get("prompt_eval_count"), "completion_tokens": item.get("eval_count")}
                        else:
                            if isinstance(item.get("usage"), dict):
                                usage = item["usage"]
                            choices = item.get("choices", [])
                            choice = next((row for row in choices if row.get("index", 0) == 0), None)
                            text = "" if choice is None else choice.get("delta", {}).get("content", "")
                            if choice is not None and choice.get("finish_reason") is not None:
                                finish = choice["finish_reason"]
                                completed = True
                        if text is None:
                            text = ""
                        if not isinstance(text, str):
                            raise ValueError("Invalid stream text")
                        if text:
                            output_chars += len(text)
                            if output_chars > max(65536, output_limit * 32):
                                raise ValueError("Stream output exceeded its bounded buffer")
                            parts.append(text)
                            on_delta(text)

                    event_lines = []
                    event_bytes = 0
                    done = False
                    for raw in response.iter_lines(decode_unicode=False):
                        check_cancelled()
                        line = raw.decode("utf-8") if isinstance(raw, bytes) else raw
                        if not isinstance(line, str) or len(line) > 1048576:
                            raise ValueError("Invalid stream line")
                        if native:
                            if line.strip():
                                consume(json.loads(line))
                            continue
                        if line.startswith(":"):
                            continue
                        if line.startswith("data:"):
                            value = line[5:].lstrip(" ")
                            event_lines.append(value)
                            event_bytes += len(value)
                            if event_bytes > 1048576:
                                raise ValueError("Stream event exceeded its bounded buffer")
                        elif not line and event_lines:
                            data = "\n".join(event_lines)
                            event_lines, event_bytes = [], 0
                            if data.strip() == "[DONE]":
                                done = True
                                break
                            consume(json.loads(data))
                    if event_lines and not done:
                        data = "\n".join(event_lines)
                        if data.strip() != "[DONE]":
                            consume(json.loads(data))
                    check_cancelled()
                    answer = "".join(parts).strip()
                    if not completed or not answer:
                        raise ModelUnavailableError("Model stream ended without a complete answer")
                    return {"answer": answer, "usage": usage, "model": self.settings.model,
                            "finish_reason": "length" if finish in ("length", "limit") else finish}
        except (requests.RequestException, ValueError, KeyError, IndexError, TypeError, AttributeError, UnicodeError) as error:
            raise ModelUnavailableError(generation_error_message(error)) from error
        finally:
            if response is not None:
                response.close()
        check_cancelled()
        # Only a clear rejection of the stream parameter reaches this path.
        return self.generate(messages, max_tokens=output_limit)
