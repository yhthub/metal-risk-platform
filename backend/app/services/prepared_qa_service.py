"""Exact, first-turn editorial answers; no model or retrieval initialization."""
from copy import deepcopy
from datetime import date
from functools import lru_cache
import html
import json
import logging
import os
from pathlib import Path
import re
from urllib.parse import urlsplit


QUESTIONS = frozenset(("铅暴露与高血压", "镉暴露与肾损伤", "砷与镉复合暴露"))
DATA_PATH = Path(__file__).resolve().parents[1] / "data" / "prepared_qa_answers.json"
SOURCES = frozenset(("pubmed", "textbooks", "statpearls", "normative", "scientific", "guidelines"))
logger = logging.getLogger(__name__)


def _text(value):
    if not isinstance(value, str) or not value.strip():
        raise ValueError("Prepared answer contains an empty text field")
    return value.strip()


@lru_cache(maxsize=1)
def _load_answers(path):
    """Validate the complete small release file once; malformed data never hits."""
    try:
        data = json.loads(Path(path).read_text(encoding="utf-8-sig"))
        version, updated_at = _text(data["version"]), _text(data["updated_at"])
        date.fromisoformat(updated_at)
        cases = data["cases"]
        if not isinstance(cases, list) or len(cases) != len(QUESTIONS):
            raise ValueError("Prepared release must contain exactly the three fixed questions")
        answers, ids = {}, set()
        for case in cases:
            identity, question, answer = (_text(case[key]) for key in ("id", "question", "answer"))
            if question not in QUESTIONS or question in answers or identity in ids:
                raise ValueError("Invalid or duplicate prepared question")
            if re.search(r"</?think(?:ing)?\b|USE_GENERAL_KNOWLEDGE|INSUFFICIENT_EVIDENCE", answer, re.I):
                raise ValueError("Prepared answer contains an internal control marker")
            refs = case["references"]
            if not isinstance(refs, list) or not refs:
                raise ValueError("Prepared answer requires references")
            cards, reference_ids = [], set()
            for ref in refs:
                citation, title, url, source, summary = (_text(ref[key]) for key in ("citation_id", "title", "url", "source", "summary"))
                parsed = urlsplit(url)
                if (not re.fullmatch(r"E[1-9]\d*", citation) or citation in reference_ids or source not in SOURCES
                        or parsed.scheme not in ("http", "https") or not parsed.hostname or parsed.username or parsed.password):
                    raise ValueError("Invalid prepared reference")
                reference_ids.add(citation)
                cards.append({"chunk_id": f"prepared/{identity}/{citation}", "citation_id": citation,
                              "title": title, "url": url, "source": source, "summary": summary,
                              "content_type": "editorial_summary", "text": "", "is_cited": True,
                              "retrieval_channels": []})
            cited = set(re.findall(r"\[(E\d+)\]", answer))
            if cited != reference_ids:
                raise ValueError("Prepared answer citations do not match its references")
            ids.add(identity)
            answers[question] = {
                "status": "answered", "answer": answer,
                "message": "<p>" + html.escape(answer).replace("\n", "<br>") + "</p>",
                "answer_mode": "prepared_answer", "generation_strategy": "prepared_answer",
                "prepared_answer": {"id": identity, "version": version, "updated_at": updated_at},
                "evidence_support": "prepared_references", "evidence_supported": True,
                "citations": [{"id": card["citation_id"], "chunk_id": card["chunk_id"], "source": card["source"], "title": card["title"]} for card in cards],
                "evidence_cards": cards, "sparse_hits": [], "dense_hits": [], "p0_p1_boundaries": [],
                "cited_knowledge_bases": list(dict.fromkeys(card["source"] for card in cards)),
                "think_process": None, "warnings": [], "usage": {},
                "model": {"name": None, "called": False, "invoked": False, "backend": "prepared_answer"},
                "retrieval": {"mode": "not_performed", "performed": False, "query": question,
                              "selected_count": 0, "candidate_count": 0, "degraded": False,
                              "diagnostics": {"search_state": "not_performed", "dual_route_executed": False}},
                "dual_path_summary": {"total_candidates": 0, "sparse_retrieved": 0, "dense_retrieved": 0, "p0_p1_boundary_count": 0},
                "timings": {},
            }
        return answers
    except (OSError, ValueError, TypeError, KeyError, AttributeError):
        logger.warning("Prepared QA release is unavailable or invalid; using the existing QA route")
        return {}


def prepared_answer(message, history=None, model=None, sources=None):
    """Whitespace trimming is the only normalization; follow-ups always miss."""
    if history or sources not in (None, []) or model not in (None, "", "gpt-6.1-sol", os.getenv("RAG_LLM_MODEL")):
        return None
    question = message.strip()
    if question not in QUESTIONS:
        return None
    return deepcopy(_load_answers(str(DATA_PATH)).get(question))
