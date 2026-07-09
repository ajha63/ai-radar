from __future__ import annotations

import re
import unittest
from pathlib import Path


PROJECT_ROOT = Path(__file__).resolve().parents[1]
AGENTS_PATH = PROJECT_ROOT / "AGENTS.md"
SKILL_DIR = PROJECT_ROOT / "skills" / "airadar-figma-pipeline"
SKILL_PATH = SKILL_DIR / "SKILL.md"
AUTH_REFERENCE_PATH = SKILL_DIR / "references" / "figma-authorization-workflow.md"
OPENAI_YAML_PATH = SKILL_DIR / "agents" / "openai.yaml"


def read_required(path: Path) -> str:
  if not path.exists():
    raise unittest.SkipTest(f"Skill file not installed at {path}")

  return path.read_text(encoding="utf-8")


class AiradarFigmaPipelineSkillTest(unittest.TestCase):
  def test_skill_frontmatter_defines_pipeline_triggers_and_authorization_gate(self) -> None:
    skill_text = read_required(SKILL_PATH)
    frontmatter_match = re.match(r"---\n(.*?)\n---", skill_text, re.DOTALL)

    self.assertIsNotNone(frontmatter_match)
    frontmatter = frontmatter_match.group(1)

    self.assertIn("name: airadar-figma-pipeline", frontmatter)
    self.assertIn("Figma", frontmatter)
    self.assertIn("new AI Radar feature is added", frontmatter)
    self.assertIn("explicit developer authorization", frontmatter)
    self.assertIn("creating, editing, publishing, or updating", frontmatter)

  def test_skill_requires_repository_evidence_before_generating_visuals(self) -> None:
    skill_text = read_required(SKILL_PATH)

    self.assertIn("Inspect the repository before designing", skill_text)
    self.assertIn("AGENTS.md", skill_text)
    self.assertIn("README.md", skill_text)
    self.assertIn("Use `git status`, recent diffs", skill_text)
    self.assertIn("Distinguish implemented behavior from product vision", skill_text)
    self.assertIn("List each real AI Radar capability with its evidence file paths", skill_text)

  def test_skill_loads_figma_plugin_skills_only_after_authorization(self) -> None:
    skill_text = read_required(SKILL_PATH)

    authorization_index = skill_text.index("Request developer authorization")
    figma_plugin_index = skill_text.index("After authorization, use the Figma plugin skills")

    self.assertLess(authorization_index, figma_plugin_index)
    self.assertIn("Load `figma:figma-use` before any `use_figma` tool call", skill_text)
    self.assertIn(
      "Load `figma:figma-generate-diagram` before any `generate_diagram` tool call",
      skill_text,
    )
    self.assertIn("Load `figma:figma-generate-design`", skill_text)

  def test_authorization_reference_blocks_figma_writes_without_clear_approval(self) -> None:
    reference_text = read_required(AUTH_REFERENCE_PATH)

    self.assertIn("Actions that require authorization", reference_text)
    self.assertIn("Creating a Figma file", reference_text)
    self.assertIn("Editing existing Figma nodes", reference_text)
    self.assertIn("Running any Figma tool that could mutate remote state", reference_text)
    self.assertIn("Do not proceed when the response is ambiguous", reference_text)
    self.assertIn("Figma was not modified because authorization is required", reference_text)

  def test_openai_yaml_default_prompt_invokes_the_skill_by_name(self) -> None:
    yaml_text = read_required(OPENAI_YAML_PATH)

    self.assertIn('display_name: "AI Radar Figma Pipeline"', yaml_text)
    self.assertIn('short_description: "Mantiene mapas visuales de AI Radar en Figma"', yaml_text)
    self.assertIn("$airadar-figma-pipeline", yaml_text)

  def test_project_agents_instructions_link_feature_changes_to_figma_pipeline(self) -> None:
    agents_text = AGENTS_PATH.read_text(encoding="utf-8")

    self.assertIn("airadar-figma-pipeline", agents_text)
    self.assertIn("funcionalidad de AI Radar", agents_text)
    self.assertIn("mapa visual del proyecto en Figma", agents_text)
    self.assertIn("propuesta gráfica basada solo en funcionalidad real", agents_text)
    self.assertIn("autorización explícita", agents_text)
    self.assertIn("crear, editar, publicar o actualizar", agents_text)


if __name__ == "__main__":
  unittest.main()
