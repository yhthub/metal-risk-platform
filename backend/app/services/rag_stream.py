"""Bounded SSE bridge and a small public-text guard; no generated fake progress."""
import asyncio
from concurrent.futures import TimeoutError as FutureTimeout
import json
import re
import threading

from .local_llm_service import GenerationCancelled


class UnsafeStreamText(RuntimeError):
    pass


THOUGHT_TAG = re.compile(r"</?think(?:ing)?\b", re.I)
CONTROL_MARKERS = ("USE_GENERAL_KNOWLEDGE", "INSUFFICIENT_EVIDENCE")


def check_public_answer(answer):
    if THOUGHT_TAG.search(answer):
        raise UnsafeStreamText("Model returned an internal reasoning tag")


class PublicAnswerDeltas:
    """Keep a small tail so split control/think tags cannot escape to a browser."""
    def __init__(self, publish):
        self.publish = publish
        self.pending = ""
        self.prefix_checked = False
        self.suppressed = False

    def feed(self, text):
        if self.suppressed:
            return
        self.pending += text
        check_public_answer(self.pending)
        if not self.prefix_checked:
            start = self.pending.lstrip()
            if any(start.startswith(marker) for marker in CONTROL_MARKERS):
                self.pending = ""
                self.suppressed = True
                return
            if not start or any(marker.startswith(start) for marker in CONTROL_MARKERS):
                if len(self.pending) > 256:
                    raise UnsafeStreamText("Invalid answer prefix")
                return
            self.prefix_checked = True
        if any(marker in self.pending for marker in CONTROL_MARKERS):
            # A marker may be discussed as text, rather than used as a verdict.
            # Leave that decision to the unchanged full-answer validator/result.
            self.pending = ""
            self.suppressed = True
            return
        if len(self.pending) > 32:
            self.publish(self.pending[:-32])
            self.pending = self.pending[-32:]

    def finish(self):
        if not self.suppressed and self.pending:
            check_public_answer(self.pending)
            self.publish(self.pending)
            self.pending = ""


class RagEventStream:
    """One chat owns at most 64 queued frames; backpressure uses no extra threads."""
    def __init__(self, loop):
        self.loop = loop
        self.queue = asyncio.Queue(maxsize=64)
        self.cancel_event = threading.Event()
        self.future = None

    def check_cancelled(self):
        if self.cancel_event.is_set() or self.loop.is_closed() or not self.loop.is_running():
            self.cancel_event.set()
            raise GenerationCancelled()

    def emit(self, event, data):
        self.check_cancelled()
        frame = (event, data)
        pending = asyncio.run_coroutine_threadsafe(self.queue.put(frame), self.loop)
        try:
            while True:
                try:
                    pending.result(timeout=.2)
                    return
                except FutureTimeout:
                    self.check_cancelled()
        finally:
            if not pending.done():
                pending.cancel()

    async def events(self):
        try:
            while True:
                try:
                    event, data = await asyncio.wait_for(self.queue.get(), timeout=10)
                except asyncio.TimeoutError:
                    yield ": keep-alive\n\n"
                    continue
                yield "event: " + event + "\ndata: " + json.dumps(data, ensure_ascii=False, separators=(",", ":")) + "\n\n"
                if event in {"result", "error"}:
                    return
        finally:
            self.cancel_event.set()
            if self.future is not None:
                # Cancellation only releases admission when the actual worker ends.
                self.future.cancel()
