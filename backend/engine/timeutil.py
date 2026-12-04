"""Time bucketing and robust statistics helpers."""
from datetime import datetime, timedelta

from engine.constants import DAY_START_HOUR


def day_key(ts: datetime) -> str:
    """Calendar date shifted so the day starts at DAY_START_HOUR."""
    return (ts - timedelta(hours=DAY_START_HOUR)).strftime("%Y-%m-%d")


def date_key(ts: datetime) -> str:
    return ts.strftime("%Y-%m-%d")


def month_key(ts: datetime) -> str:
    return ts.strftime("%Y-%m")


def iso(ts: datetime) -> str:
    return ts.strftime("%Y-%m-%dT%H:%M:%S")


def percentile_int(values: list[float], q: float) -> int | None:
    """q in [0, 100]; linear interpolation (numpy default), rounded to int."""
    if not values:
        return None
    s = sorted(values)
    pos = (len(s) - 1) * q / 100
    lo = int(pos)
    hi = min(lo + 1, len(s) - 1)
    return round(s[lo] + (s[hi] - s[lo]) * (pos - lo))


def median_int(values: list[float]) -> int | None:
    # Median rounded to nearest int (half to even).
    return percentile_int(values, 50)
