#!/usr/bin/env python3
"""Query AI Radar daily signal fixtures."""

from __future__ import annotations

import argparse
import json
import sys
from datetime import date
from pathlib import Path
from typing import Any


DEFAULT_FIXTURES_DIR = Path("data/daily")

IMPACT_ORDER = {
  "critical": 4,
  "high": 3,
  "medium": 2,
  "low": 1,
}

CONFIDENCE_ORDER = {
  "high": 3,
  "medium": 2,
  "low": 1,
}

STATUS_ORDER = {
  "act": 5,
  "validate": 4,
  "tracking": 3,
  "new": 2,
  "archived": 1,
}


def parse_args() -> argparse.Namespace:
  parser = argparse.ArgumentParser(
    description="Read an AI Radar daily JSON fixture and return N signals as JSON."
  )
  parser.add_argument(
    "--day",
    help="Day to read in YYYY-MM-DD format. Defaults to the latest fixture day.",
  )
  parser.add_argument(
    "-n",
    "--limit",
    type=int,
    default=5,
    help="Number of signals to return. Defaults to 5.",
  )
  parser.add_argument(
    "--order",
    choices=[
      "original",
      "impact",
      "publishedAt",
      "confidence",
      "status",
      "title",
      "id",
    ],
    default="original",
    help="Sort order to apply before limiting. Defaults to original fixture order.",
  )
  parser.add_argument(
    "--direction",
    choices=["asc", "desc"],
    default="desc",
    help="Sort direction. Ignored when --order original. Defaults to desc.",
  )
  parser.add_argument(
    "--fixtures-dir",
    default=str(DEFAULT_FIXTURES_DIR),
    help="Directory containing daily fixtures named YYYY-MM-DD.json.",
  )
  return parser.parse_args()


def fail(message: str) -> None:
  print(json.dumps({"error": message}, ensure_ascii=False), file=sys.stderr)
  raise SystemExit(1)


def validate_day(value: str) -> str:
  try:
    date.fromisoformat(value)
  except ValueError:
    fail(f"Invalid day '{value}'. Use YYYY-MM-DD.")
  return value


def latest_fixture_day(fixtures_dir: Path) -> str:
  days = sorted(path.stem for path in fixtures_dir.glob("*.json"))
  if not days:
    fail(f"No daily fixtures found in {fixtures_dir}.")

  latest = days[-1]
  return validate_day(latest)


def read_daily_fixture(fixtures_dir: Path, day: str) -> dict[str, Any]:
  path = fixtures_dir / f"{day}.json"
  if not path.exists():
    fail(f"Daily fixture not found: {path}")

  try:
    data = json.loads(path.read_text(encoding="utf-8"))
  except json.JSONDecodeError as error:
    fail(f"Invalid JSON in {path}: {error}")

  signals = data.get("signals")
  if not isinstance(signals, list):
    fail(f"Daily fixture {path} does not contain a signals array.")

  return data


def sort_key(signal: dict[str, Any], order: str) -> Any:
  if order == "impact":
    return IMPACT_ORDER.get(signal.get("impact", {}).get("level"), 0)
  if order == "publishedAt":
    return signal.get("source", {}).get("publishedAt", "")
  if order == "confidence":
    return CONFIDENCE_ORDER.get(signal.get("evidence", {}).get("confidence"), 0)
  if order == "status":
    return STATUS_ORDER.get(signal.get("status"), 0)
  if order == "title":
    return signal.get("title", "").casefold()
  if order == "id":
    return signal.get("id", "")
  return 0


def select_signals(
  signals: list[dict[str, Any]],
  limit: int,
  order: str,
  direction: str,
) -> list[dict[str, Any]]:
  if limit < 1:
    fail("--limit must be greater than 0.")

  ordered_signals = list(signals)
  if order != "original":
    ordered_signals.sort(
      key=lambda signal: sort_key(signal, order),
      reverse=direction == "desc",
    )

  return ordered_signals[:limit]


def main() -> None:
  args = parse_args()
  fixtures_dir = Path(args.fixtures_dir)
  day = validate_day(args.day) if args.day else latest_fixture_day(fixtures_dir)
  data = read_daily_fixture(fixtures_dir, day)
  selected = select_signals(data["signals"], args.limit, args.order, args.direction)

  output = {
    "queryDate": data.get("queryDate", day),
    "sourceFile": str(fixtures_dir / f"{day}.json"),
    "count": len(selected),
    "limit": args.limit,
    "order": args.order,
    "direction": args.direction if args.order != "original" else "fixture",
    "signals": selected,
  }
  print(json.dumps(output, ensure_ascii=False, indent=2))


if __name__ == "__main__":
  main()
