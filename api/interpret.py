from __future__ import annotations

import json
import os
from http.server import BaseHTTPRequestHandler
from typing import Any

from openai import OpenAI

REQUIRED_KEYS = {
    "headline",
    "trendSummary",
    "businessImplication",
    "supplierNegotiationNotes",
    "caveats",
}


def _json_response(handler: BaseHTTPRequestHandler, status: int, payload: dict[str, Any]) -> None:
    body = json.dumps(payload, ensure_ascii=True).encode("utf-8")
    handler.send_response(status)
    handler.send_header("Content-Type", "application/json")
    handler.send_header("Cache-Control", "no-store")
    handler.send_header("Content-Length", str(len(body)))
    handler.end_headers()
    handler.wfile.write(body)


def _error(handler: BaseHTTPRequestHandler, status: int, message: str) -> None:
    _json_response(handler, status, {"error": message})


def _read_json(handler: BaseHTTPRequestHandler) -> dict[str, Any]:
    content_length = int(handler.headers.get("Content-Length", "0"))
    if content_length <= 0:
        raise ValueError("Request body is required")
    raw_body = handler.rfile.read(content_length).decode("utf-8")
    return json.loads(raw_body)


def _sample_points(points: list[dict[str, Any]], max_points: int = 16) -> list[dict[str, Any]]:
    if len(points) <= max_points:
        return points
    step = max(1, len(points) // max_points)
    sampled = points[::step][: max_points - 1]
    sampled.append(points[-1])
    return sampled


def _compact_payload(payload: dict[str, Any]) -> dict[str, Any]:
    currencies = []
    for currency in payload.get("currencies", []):
        currencies.append(
            {
                "base": currency.get("base"),
                "quote": currency.get("quote"),
                "stats": currency.get("stats"),
                "sampledPoints": _sample_points(currency.get("points", [])),
            }
        )

    return {
        "quote": payload.get("quote"),
        "start": payload.get("start"),
        "end": payload.get("end"),
        "currencies": currencies,
    }


def _validate_interpretation(value: Any) -> dict[str, Any]:
    if not isinstance(value, dict) or not REQUIRED_KEYS.issubset(value):
        raise ValueError("OpenAI response did not match the expected structure")

    return {
        "headline": str(value.get("headline", "Currency movement summary")),
        "trendSummary": str(value.get("trendSummary", "")),
        "businessImplication": str(value.get("businessImplication", "")),
        "supplierNegotiationNotes": [str(item) for item in value.get("supplierNegotiationNotes", [])][:5],
        "caveats": [str(item) for item in value.get("caveats", [])][:5],
    }


class handler(BaseHTTPRequestHandler):
    def do_POST(self) -> None:
        api_key = os.environ.get("OPENAI_API_KEY")
        if not api_key:
            _error(self, 400, "OPENAI_API_KEY is not configured")
            return

        try:
            payload = _read_json(self)
        except (json.JSONDecodeError, ValueError) as exc:
            _error(self, 400, str(exc))
            return

        compact_payload = _compact_payload(payload)
        if not compact_payload["currencies"]:
            _error(self, 400, "At least one currency series is required")
            return

        client = OpenAI(api_key=api_key)
        model = os.environ.get("OPENAI_MODEL", "gpt-4o-mini")

        try:
            completion = client.chat.completions.create(
                model=model,
                response_format={"type": "json_object"},
                messages=[
                    {
                        "role": "system",
                        "content": (
                            "You are a finance analyst for Novalan, a Mexican textile company. "
                            "Explain FX appreciation and depreciation in practical purchasing and supplier-negotiation terms. "
                            "Return only JSON with keys: headline, trendSummary, businessImplication, "
                            "supplierNegotiationNotes, caveats. Keep the tone executive, concise, and bilingual-friendly. "
                            "Do not provide investment advice."
                        ),
                    },
                    {
                        "role": "user",
                        "content": json.dumps(
                            {
                                "task": "Interpret this FX graph for supplier discussions and purchasing timing.",
                                "data": compact_payload,
                            },
                            ensure_ascii=True,
                        ),
                    },
                ],
                temperature=0.2,
            )
            content = completion.choices[0].message.content or "{}"
            interpretation = _validate_interpretation(json.loads(content))
        except Exception as exc:  # OpenAI errors vary by transport/version; return a useful API error.
            _error(self, 502, f"OpenAI interpretation failed: {exc}")
            return

        _json_response(self, 200, interpretation)
