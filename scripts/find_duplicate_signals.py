#!/usr/bin/env python3
"""Find duplicate or near-duplicate AI Radar signals in daily fixtures."""

from __future__ import annotations

import argparse
import json
import re
import sys
from collections import defaultdict
from difflib import SequenceMatcher
from pathlib import Path
from typing import Any
from urllib.parse import urlsplit, urlunsplit


DEFAULT_FIXTURES_DIR = Path("data/daily")
DEFAULT_THRESHOLD = 0.72
TOKEN_PATTERN = re.compile(r"[a-z0-9]+")


def parse_args() -> argparse.Namespace:
  parser = argparse.ArgumentParser(
    description="Find duplicate or near-duplicate signals across AI Radar daily fixtures."
  )
  parser.add_argument(
    "--day",
    action="append",
    help="Fixture day to inspect in YYYY-MM-DD format. Can be passed more than once. Defaults to all fixtures.",
  )
  parser.add_argument(
    "--fixtures-dir",
    default=str(DEFAULT_FIXTURES_DIR),
    help="Directory containing daily fixtures named YYYY-MM-DD.json.",
  )
  parser.add_argument(
    "--threshold",
    type=float,
    default=DEFAULT_THRESHOLD,
    help=f"Similarity threshold for probable duplicates. Defaults to {DEFAULT_THRESHOLD}.",
  )
  parser.add_argument(
    "--include-unique",
    action="store_true",
    help="Include non-duplicated signals in the JSON output.",
  )
  return parser.parse_args()


def fail(message: str) -> None:
  print(json.dumps({"error": message}, ensure_ascii=False), file=sys.stderr)
  raise SystemExit(1)


def normalize_text(value: Any) -> str:
  if not isinstance(value, str):
    return ""
  return " ".join(TOKEN_PATTERN.findall(value.casefold()))


def token_set(value: str) -> set[str]:
  return set(TOKEN_PATTERN.findall(value.casefold()))


def jaccard(left: set[str], right: set[str]) -> float:
  if not left and not right:
    return 1.0
  if not left or not right:
    return 0.0
  return len(left & right) / len(left | right)


def normalize_url(value: Any) -> str:
  if not isinstance(value, str) or not value:
    return ""

  parsed = urlsplit(value.strip())
  path = parsed.path.rstrip("/") or parsed.path
  return urlunsplit((
    parsed.scheme.casefold(),
    parsed.netloc.casefold(),
    path,
    "",
    "",
  ))


def signal_text(signal: dict[str, Any]) -> str:
  evidence = signal.get("evidence", {})
  impact = signal.get("impact", {})
  parts = [
    signal.get("title", ""),
    signal.get("summary", ""),
    evidence.get("claim", "") if isinstance(evidence, dict) else "",
    impact.get("area", "") if isinstance(impact, dict) else "",
  ]
  return normalize_text(" ".join(part for part in parts if isinstance(part, str)))


def read_fixture(path: Path) -> dict[str, Any]:
  try:
    data = json.loads(path.read_text(encoding="utf-8"))
  except json.JSONDecodeError as error:
    fail(f"Invalid JSON in {path}: {error}")

  signals = data.get("signals")
  if not isinstance(signals, list):
    fail(f"Daily fixture {path} does not contain a signals array.")
  return data


def fixture_paths(fixtures_dir: Path, days: list[str] | None) -> list[Path]:
  if days:
    paths = [fixtures_dir / f"{day}.json" for day in days]
    missing = [str(path) for path in paths if not path.exists()]
    if missing:
      fail(f"Daily fixture not found: {', '.join(missing)}")
    return paths

  paths = sorted(fixtures_dir.glob("*.json"))
  if not paths:
    fail(f"No daily fixtures found in {fixtures_dir}.")
  return paths


def load_signals(paths: list[Path]) -> list[dict[str, Any]]:
  loaded: list[dict[str, Any]] = []
  for path in paths:
    data = read_fixture(path)
    query_date = data.get("queryDate", path.stem)
    for index, signal in enumerate(data["signals"]):
      if not isinstance(signal, dict):
        fail(f"Signal at {path}:{index} is not an object.")

      source = signal.get("source", {})
      loaded.append({
        "day": query_date,
        "sourceFile": str(path),
        "index": index,
        "id": signal.get("id", ""),
        "title": signal.get("title", ""),
        "url": source.get("url", "") if isinstance(source, dict) else "",
        "publishedAt": source.get("publishedAt", "") if isinstance(source, dict) else "",
        "normalizedUrl": normalize_url(source.get("url", "") if isinstance(source, dict) else ""),
        "normalizedTitle": normalize_text(signal.get("title", "")),
        "text": signal_text(signal),
      })
  return loaded


def pair_score(left: dict[str, Any], right: dict[str, Any]) -> tuple[float, list[str]]:
  reasons: list[str] = []
  if left["id"] and left["id"] == right["id"]:
    reasons.append("same-id")
    return 1.0, reasons

  if left["normalizedUrl"] and left["normalizedUrl"] == right["normalizedUrl"]:
    reasons.append("same-url")
    return 1.0, reasons

  title_score = SequenceMatcher(None, left["normalizedTitle"], right["normalizedTitle"]).ratio()
  text_score = jaccard(token_set(left["text"]), token_set(right["text"]))
  score = round((title_score * 0.65) + (text_score * 0.35), 4)

  if title_score >= 0.84:
    reasons.append("similar-title")
  if text_score >= 0.5:
    reasons.append("similar-context")
  if left["publishedAt"] and left["publishedAt"] == right["publishedAt"]:
    reasons.append("same-published-date")

  return score, reasons


def add_edge(groups: list[set[int]], left: int, right: int) -> None:
  matching = [group for group in groups if left in group or right in group]
  if not matching:
    groups.append({left, right})
    return

  merged = {left, right}
  for group in matching:
    merged.update(group)
    groups.remove(group)
  groups.append(merged)


def duplicate_groups(
  signals: list[dict[str, Any]],
  threshold: float,
) -> tuple[list[dict[str, Any]], list[dict[str, Any]]]:
  if not 0 < threshold <= 1:
    fail("--threshold must be greater than 0 and less than or equal to 1.")

  groups: list[set[int]] = []
  pair_details: dict[tuple[int, int], dict[str, Any]] = {}

  for left_index, left in enumerate(signals):
    for right_index in range(left_index + 1, len(signals)):
      right = signals[right_index]
      score, reasons = pair_score(left, right)
      if score >= threshold or "same-id" in reasons or "same-url" in reasons:
        add_edge(groups, left_index, right_index)
        pair_details[(left_index, right_index)] = {
          "leftId": left["id"],
          "rightId": right["id"],
          "score": score,
          "reasons": reasons,
        }

  duplicate_indexes = set().union(*groups) if groups else set()
  duplicate_output = []
  for group_id, group in enumerate(sorted(groups, key=lambda item: min(item)), start=1):
    ordered_indexes = sorted(group)
    duplicate_output.append({
      "groupId": group_id,
      "signals": [public_signal(signals[index]) for index in ordered_indexes],
      "pairs": [
        details
        for pair, details in pair_details.items()
        if pair[0] in group and pair[1] in group
      ],
    })

  unique_output = [
    public_signal(signal)
    for index, signal in enumerate(signals)
    if index not in duplicate_indexes
  ]
  return duplicate_output, unique_output


def public_signal(signal: dict[str, Any]) -> dict[str, Any]:
  return {
    "day": signal["day"],
    "sourceFile": signal["sourceFile"],
    "index": signal["index"],
    "id": signal["id"],
    "title": signal["title"],
    "url": signal["url"],
  }


def main() -> None:
  args = parse_args()
  fixtures_dir = Path(args.fixtures_dir)
  paths = fixture_paths(fixtures_dir, args.day)
  signals = load_signals(paths)
  groups, unique = duplicate_groups(signals, args.threshold)

  output = {
    "fixturesDir": str(fixtures_dir),
    "filesScanned": [str(path) for path in paths],
    "signalsScanned": len(signals),
    "threshold": args.threshold,
    "duplicateGroupCount": len(groups),
    "duplicateSignalCount": sum(len(group["signals"]) for group in groups),
    "groups": groups,
  }
  if args.include_unique:
    output["uniqueSignals"] = unique

  print(json.dumps(output, ensure_ascii=False, indent=2))


if __name__ == "__main__":
  main()
