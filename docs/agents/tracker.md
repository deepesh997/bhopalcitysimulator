# Tracker: Local Roadmap (Rojo + Studio)

Work for **Bhopal City Simulator** is tracked as **markdown planning files** under `roadmap/`.

> **Environment note:** As of project initialization, no Roblox Studio installation or Roblox Studio MCP server was detected on this machine. A Rojo-compatible Luau codebase (`default.project.json`, `src/`) is included alongside the planning docs so the code can be synced into Roblox Studio immediately once Studio/Rojo or Studio MCP is available.

## Layout

- `ROADMAP.md` at the root is the human-readable index of slices, using the pack's checkbox convention:
  - `[ ]` not started
  - `[~]` built and statically checked (or built & tested in Studio), awaiting human verification / approval
  - `[x]` built, playtested in Roblox Studio, and explicitly approved (append the approval date)
- One feature per directory: `roadmap/<feature-slug>/`
  - PRD: `roadmap/<feature-slug>/PRD.md`
  - Slices: `roadmap/<feature-slug>/slices/NN-<slug>.md`, numbered from `01`
- Triage state is a `Status:` line near the top of each slice file (see `triage-labels.md`).
- Comments/decisions append to the bottom of the slice file under a `## Notes` heading.
