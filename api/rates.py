from __future__ import annotations

import json
from datetime import datetime, timedelta
from http.server import BaseHTTPRequestHandler
from statistics import stdev
from typing import Any
from urllib.parse import parse_qs, urlparse

import yfinance as yf


def _json_response(handler: BaseHTTPRequestHandler, status: int, payload: dict[str, Any]) -> None:
    body = json.dumps(payload, default=str).encode("utf-8")
    handler.send_response(status)
    handler.send_header("Content-Type", "application/json")
    handler.send_header("Cache-Control", "s-maxage=300, stale-while-revalidate=600")
    handler.send_header("Content-Length", str(len(body)))
    handler.end_headers()
    handler.wfile.write(body)


def _error(handler: BaseHTTPRequestHandler, status: int, message: str) -> None:
    _json_response(handler, status, {"error": message})


def _parse_date(value: str, field: str) -> datetime:
    try:
        return datetime.strptime(value, "%Y-%m-%d")
    except ValueError as exc:
        raise ValueError(f"{field} must use YYYY-MM-DD format") from exc


def _validate_currency(value: str) -> str:
    code = value.strip().upper()
    if len(code) != 3 or not code.isalpha():
        raise ValueError(f"Invalid currency code: {value}")
    return code


def _download_pair(symbol: str, start: datetime, end: datetime) -> list[dict[str, Any]]:
    inclusive_end = end + timedelta(days=1)
    frame = yf.download(
        symbol,
        start=start.strftime("%Y-%m-%d"),
        end=inclusive_end.strftime("%Y-%m-%d"),
        interval="1d",
        progress=False,
        auto_adjust=False,
        threads=False,
    )
    if frame is None or frame.empty or "Close" not in frame:
        return []

    close = frame["Close"].dropna()
    if hasattr(close, "ndim") and close.ndim > 1:
        close = close.iloc[:, 0]

    points: list[dict[str, Any]] = []
    for date, value in close.items():
        rate = float(value)
        if rate > 0:
            points.append({"date": date.strftime("%Y-%m-%d"), "rate": rate})
    return points


def _fetch_currency(base: str, quote: str, start: datetime, end: datetime) -> dict[str, Any]:
    direct_symbol = f"{base}{quote}=X"
    points = _download_pair(direct_symbol, start, end)
    symbol = direct_symbol
    inverted = False

    if not points:
        inverse_symbol = f"{quote}{base}=X"
        inverse_points = _download_pair(inverse_symbol, start, end)
        if inverse_points:
            points = [
                {"date": point["date"], "rate": 1 / point["rate"]}
                for point in inverse_points
                if point["rate"] > 0
            ]
            symbol = inverse_symbol
            inverted = True

    if not points:
        raise RuntimeError(f"No Yahoo Finance data found for {base}/{quote}")

    rates = [point["rate"] for point in points]
    first_rate = rates[0]
    latest_rate = rates[-1]
    percent_change = ((latest_rate - first_rate) / first_rate) * 100 if first_rate else 0.0
    daily_changes = [((rates[i] - rates[i - 1]) / rates[i - 1]) * 100 for i in range(1, len(rates)) if rates[i - 1]]
    volatility = stdev(daily_changes) if len(daily_changes) > 1 else 0.0

    if abs(percent_change) < 0.1:
        direction = "flat"
    else:
        direction = "appreciated" if percent_change > 0 else "depreciated"

    return {
        "base": base,
        "quote": quote,
        "points": points,
        "stats": {
            "base": base,
            "quote": quote,
            "symbol": symbol,
            "inverted": inverted,
            "firstRate": round(first_rate, 6),
            "latestRate": round(latest_rate, 6),
            "percentChange": round(percent_change, 4),
            "minRate": round(min(rates), 6),
            "maxRate": round(max(rates), 6),
            "volatility": round(volatility, 4),
            "latestDate": points[-1]["date"],
            "direction": direction,
        },
    }


class handler(BaseHTTPRequestHandler):
    def do_GET(self) -> None:
        parsed = urlparse(self.path)
        params = parse_qs(parsed.query)

        try:
            bases = [_validate_currency(code) for code in params.get("base", [""])[0].split(",") if code.strip()]
            quote = _validate_currency(params.get("quote", ["MXN"])[0])
            start = _parse_date(params.get("start", [""])[0], "start")
            end = _parse_date(params.get("end", [""])[0], "end")
        except (IndexError, ValueError) as exc:
            _error(self, 400, str(exc))
            return

        if not bases:
            _error(self, 400, "Select at least one base currency")
            return
        if start >= end:
            _error(self, 400, "Start date must be before end date")
            return
        if (end - start).days > 3650:
            _error(self, 400, "Date range cannot exceed 10 years")
            return

        currencies = []
        warnings = []
        for base in bases:
            if base == quote:
                warnings.append(f"{base}/{quote} was skipped because both currencies are the same.")
                continue
            try:
                currencies.append(_fetch_currency(base, quote, start, end))
            except RuntimeError as exc:
                warnings.append(str(exc))

        if not currencies:
            _error(self, 404, "No exchange-rate data was found for the selected currencies")
            return

        _json_response(
            self,
            200,
            {
                "quote": quote,
                "start": start.strftime("%Y-%m-%d"),
                "end": end.strftime("%Y-%m-%d"),
                "currencies": currencies,
                "warnings": warnings,
            },
        )
