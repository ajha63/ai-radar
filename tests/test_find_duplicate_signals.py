from __future__ import annotations

import json
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path


PROJECT_ROOT = Path(__file__).resolve().parents[1]
SCRIPT_PATH = PROJECT_ROOT / "scripts" / "find_duplicate_signals.py"


def signal(
  signal_id: str,
  title: str,
  url: str,
  summary: str = "Resumen de la senal",
  claim: str = "Claim de evidencia",
) -> dict:
  return {
    "id": signal_id,
    "title": title,
    "summary": summary,
    "source": {
      "name": "Fuente",
      "url": url,
      "type": "media",
      "publishedAt": "2026-07-04",
    },
    "evidence": {
      "claim": claim,
      "confidence": "medium",
      "checkedAt": "2026-07-04T10:16:56-06:00",
    },
    "impact": {
      "level": "high",
      "area": "modelos de IA",
      "why": "Importa para builders.",
    },
    "action": {
      "recommendation": "Validar antes de actuar.",
      "nextReviewDate": "2026-07-11",
    },
    "status": "validate",
  }


def fixture(day: str, signals: list[dict]) -> dict:
  return {
    "contractVersion": "1.0.0",
    "queryDate": day,
    "generatedAt": f"{day}T10:16:56-06:00",
    "topic": "Noticias recientes de inteligencia artificial",
    "signals": signals,
  }


class FindDuplicateSignalsTest(unittest.TestCase):
  def run_script(self, fixtures_dir: Path, *args: str) -> dict:
    result = subprocess.run(
      [sys.executable, str(SCRIPT_PATH), "--fixtures-dir", str(fixtures_dir), *args],
      cwd=PROJECT_ROOT,
      check=True,
      capture_output=True,
      text=True,
    )
    return json.loads(result.stdout)

  def write_fixture(self, fixtures_dir: Path, day: str, signals: list[dict]) -> None:
    (fixtures_dir / f"{day}.json").write_text(
      json.dumps(fixture(day, signals), ensure_ascii=False),
      encoding="utf-8",
    )

  def test_detects_exact_duplicate_by_normalized_url(self) -> None:
    with tempfile.TemporaryDirectory() as temp_dir:
      fixtures_dir = Path(temp_dir)
      self.write_fixture(fixtures_dir, "2026-07-04", [
        signal("model-a", "Modelo A anunciado", "https://example.com/news?id=1"),
        signal("model-a-copy", "Otro titulo", "https://example.com/news"),
      ])

      output = self.run_script(fixtures_dir)

      self.assertEqual(output["duplicateGroupCount"], 1)
      self.assertEqual(output["duplicateSignalCount"], 2)
      self.assertIn("same-url", output["groups"][0]["pairs"][0]["reasons"])

  def test_detects_probable_duplicate_by_similar_content(self) -> None:
    with tempfile.TemporaryDirectory() as temp_dir:
      fixtures_dir = Path(temp_dir)
      self.write_fixture(fixtures_dir, "2026-07-04", [
        signal(
          "openai-model-release",
          "OpenAI presenta nuevo modelo para agentes",
          "https://example.com/a",
          "OpenAI presento un nuevo modelo para agentes de codigo y automatizacion.",
          "El nuevo modelo de OpenAI mejora tareas con agentes de codigo.",
        ),
        signal(
          "openai-agent-model",
          "OpenAI lanza nuevo modelo para agentes",
          "https://example.com/b",
          "OpenAI lanzo un modelo nuevo para agentes de codigo y automatizacion.",
          "El modelo nuevo de OpenAI mejora agentes de codigo.",
        ),
        signal("unrelated", "Nueva regulacion de chips", "https://example.com/c"),
      ])

      output = self.run_script(fixtures_dir, "--threshold", "0.7", "--include-unique")

      self.assertEqual(output["duplicateGroupCount"], 1)
      self.assertEqual(output["duplicateSignalCount"], 2)
      self.assertEqual(len(output["uniqueSignals"]), 1)
      self.assertEqual(output["uniqueSignals"][0]["id"], "unrelated")

  def test_limits_scan_to_requested_day(self) -> None:
    with tempfile.TemporaryDirectory() as temp_dir:
      fixtures_dir = Path(temp_dir)
      self.write_fixture(fixtures_dir, "2026-07-03", [
        signal("same-url-a", "Titulo A", "https://example.com/same"),
      ])
      self.write_fixture(fixtures_dir, "2026-07-04", [
        signal("same-url-b", "Titulo B", "https://example.com/same"),
      ])

      output = self.run_script(fixtures_dir, "--day", "2026-07-04")

      self.assertEqual(output["signalsScanned"], 1)
      self.assertEqual(output["duplicateGroupCount"], 0)


if __name__ == "__main__":
  unittest.main()
