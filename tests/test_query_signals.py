from __future__ import annotations

import json
import subprocess
import sys
import unittest
from pathlib import Path


PROJECT_ROOT = Path(__file__).resolve().parents[1]
SCRIPT_PATH = PROJECT_ROOT / "scripts" / "query_signals.py"
DATA_DAILY_DIR = PROJECT_ROOT / "data" / "daily"
SKILL_PATH = Path.home() / ".codex" / "skills" / "airadar-news-signals" / "SKILL.md"
QUERY_SKILL_PATH = PROJECT_ROOT / "skills" / "airadar-query-signals" / "SKILL.md"


class QuerySignalsTest(unittest.TestCase):
  def run_query(self, *args: str) -> dict:
    result = subprocess.run(
      [sys.executable, str(SCRIPT_PATH), *args],
      cwd=PROJECT_ROOT,
      check=True,
      capture_output=True,
      text=True,
    )
    return json.loads(result.stdout)

  def test_script_reads_daily_signals_from_data_daily_by_default(self) -> None:
    output = self.run_query("--day", "2026-07-04", "--limit", "1", "--order", "impact")

    self.assertEqual(output["queryDate"], "2026-07-04")
    self.assertEqual(output["sourceFile"], "data/daily/2026-07-04.json")
    self.assertEqual(output["count"], 1)
    self.assertEqual(output["signals"][0]["impact"]["level"], "high")

  def test_script_finds_latest_fixture_in_data_daily(self) -> None:
    latest_day = sorted(path.stem for path in DATA_DAILY_DIR.glob("*.json"))[-1]
    output = self.run_query("--limit", "1")

    self.assertEqual(output["queryDate"], latest_day)
    self.assertEqual(output["sourceFile"], f"data/daily/{latest_day}.json")

  def test_script_supports_short_limit_alias_and_sort_direction(self) -> None:
    output = self.run_query("--day", "2026-07-04", "-n", "2", "--order", "title", "--direction", "asc")

    titles = [signal["title"] for signal in output["signals"]]
    self.assertEqual(output["count"], 2)
    self.assertEqual(output["limit"], 2)
    self.assertEqual(output["order"], "title")
    self.assertEqual(output["direction"], "asc")
    self.assertEqual(titles, sorted(titles, key=str.casefold))

  def test_all_daily_fixtures_are_json_objects_with_signals(self) -> None:
    fixture_paths = sorted(DATA_DAILY_DIR.glob("*.json"))

    self.assertGreaterEqual(len(fixture_paths), 1)
    for fixture_path in fixture_paths:
      with self.subTest(fixture=fixture_path.name):
        data = json.loads(fixture_path.read_text(encoding="utf-8"))
        self.assertEqual(data["contractVersion"], "1.0.0")
        self.assertEqual(data["queryDate"], fixture_path.stem)
        self.assertIsInstance(data["signals"], list)
        self.assertGreaterEqual(len(data["signals"]), 1)

  def test_airadar_news_skill_uses_data_daily_layout(self) -> None:
    if not SKILL_PATH.exists():
      self.skipTest(f"Skill not installed at {SKILL_PATH}")

    skill_text = SKILL_PATH.read_text(encoding="utf-8")

    self.assertIn("data/daily/YYYY-MM-DD.json", skill_text)
    self.assertIn("scripts/query_signals.py", skill_text)
    self.assertNotIn("fixtures/daily", skill_text)

  def test_query_signals_skill_calls_local_script(self) -> None:
    skill_text = QUERY_SKILL_PATH.read_text(encoding="utf-8")

    self.assertIn("query", skill_text.lower())
    self.assertIn("scripts/query_signals.py", skill_text)
    self.assertIn("data/daily/YYYY-MM-DD.json", skill_text)
    self.assertIn("--day", skill_text)
    self.assertIn("-n", skill_text)
    self.assertIn("--order", skill_text)


if __name__ == "__main__":
  unittest.main()
