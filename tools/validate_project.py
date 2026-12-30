"""Static verification script for Bhopal City Simulator (JSON + Luau checks)."""

import json
import pathlib
import re
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent

FORBIDDEN_PATTERNS = [
    (r"\bloadstring\b", "forbidden loadstring"),
    (r"\bgetfenv\b", "forbidden getfenv"),
    (r"\bsetfenv\b", "forbidden setfenv"),
    (r"\brequire\s*\(\s*\d+", "dynamic numeric require(assetId)"),
    (r"\bHttpService\b", "unexpected HttpService usage"),
]


TOKEN_RE = re.compile(
    r"--\[\[.*?\]\]|--[^\n]*|\"(?:\\.|[^\"\\])*\"|'(?:\\.|[^'\\])*'",
    flags=re.S,
)


def strip_comments_and_strings(text: str) -> str:
    return TOKEN_RE.sub(lambda m: "" if m.group(0).startswith("--") else '""', text)


def main() -> int:
    issues: list[str] = []

    proj_path = ROOT / "default.project.json"
    proj = json.loads(proj_path.read_text(encoding="utf-8"))
    print(f"Rojo project JSON valid: {proj['name']}")

    luau_files = sorted(ROOT.rglob("*.luau"))
    print(f"Checking {len(luau_files)} Luau files...")

    for f in luau_files:
        raw = f.read_text(encoding="utf-8")
        rel = f.relative_to(ROOT)

        for pat, desc in FORBIDDEN_PATTERNS:
            if re.search(pat, raw):
                issues.append(f"SECURITY ({desc}): {rel}")

        clean = strip_comments_and_strings(raw)
        paren_diff = clean.count("(") - clean.count(")")
        brace_diff = clean.count("{") - clean.count("}")
        bracket_diff = clean.count("[") - clean.count("]")

        if paren_diff != 0:
            issues.append(f"UNBALANCED PARENS ({paren_diff:+d}): {rel}")
        if brace_diff != 0:
            issues.append(f"UNBALANCED BRACES ({brace_diff:+d}): {rel}")
        if bracket_diff != 0:
            issues.append(f"UNBALANCED BRACKETS ({bracket_diff:+d}): {rel}")

        lines = len(raw.splitlines())
        print(f"  OK {rel} ({lines} lines)")

    # Verify required planning & config files exist
    required = [
        "AGENTS.md",
        "CLAUDE.md",
        "ROADMAP.md",
        "README.md",
        "docs/agents/tracker.md",
        "docs/agents/triage-labels.md",
        "docs/agents/design.md",
        "docs/TECHNICAL_ARCHITECTURE.md",
        "docs/MAP_GENERATION_STRATEGY.md",
        "docs/ASSET_REQUIREMENTS.md",
        "design/DESIGN.md",
        "design/features/slice-01-hud-gps/design.md",
        "roadmap/bhopal-city-simulator/PRD.md",
        "roadmap/bhopal-city-simulator/slices/01-upper-lake-auto-rickshaw-loop.md",
    ]
    for rel_path in required:
        if not (ROOT / rel_path).exists():
            issues.append(f"MISSING FILE: {rel_path}")

    print(f"\nTotal issues: {len(issues)}")
    for item in issues:
        print(f"  ISSUE: {item}")

    return 1 if issues else 0


if __name__ == "__main__":
    sys.exit(main())
