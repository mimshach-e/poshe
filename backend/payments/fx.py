import time
from decimal import Decimal, ROUND_HALF_UP

import requests

_CACHE = {"ts": 0.0, "rates": {}}
_TTL = 6 * 60 * 60


def get_usd_rates() -> dict:
    now = time.time()
    if _CACHE["rates"] and now - _CACHE["ts"] < _TTL:
        return _CACHE["rates"]
    resp = requests.get("https://open.er-api.com/v6/latest/USD", timeout=10)
    resp.raise_for_status()
    rates = (resp.json().get("rates") or {})
    _CACHE["rates"] = rates
    _CACHE["ts"] = now
    return rates


def convert_usd(amount_usd: Decimal, currency: str) -> Decimal:
    currency = (currency or "USD").upper()
    if currency == "USD":
        return Decimal(str(amount_usd)).quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)
    rates = get_usd_rates()
    rate = rates.get(currency)
    if not isinstance(rate, (int, float)) or rate <= 0:
        raise ValueError(f"Missing exchange rate for {currency}")
    return (Decimal(str(amount_usd)) * Decimal(str(rate))).quantize(
        Decimal("0.01"), rounding=ROUND_HALF_UP
    )
