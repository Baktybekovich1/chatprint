"""Backward-compatible entry point; the real code lives in engine.importers."""
from engine.importers import parse_export
from engine.importers.telegram import MIN_MESSAGES, parse_telegram

__all__ = ["parse_export", "parse_telegram", "MIN_MESSAGES"]
