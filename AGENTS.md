# Bhopal City Simulator — Agent Instructions

## Roblox Skills

This project uses the Roblox skill pack. Route requests through these skills instead of improvising.

### Golden rule: build in vertical slices

Do **not** try to build a whole game (or a whole system) in one pass — that is the main cause of half-broken Roblox games. Turn a concept into a PRD (`roblox-to-prd`), slice it into small playtestable pieces (`roblox-to-issues`), and build one slice at a time, verifying each in a Studio playtest before the next. Valuable state (currency, inventory, purchases, rewards, progression) is server-authoritative from the first slice.

### Always suggest the next skill

At the **end of every skill**, tell the user what to run next based on the lifecycle below and the skill's own `## Next` section.

### Lifecycle map

1. **Research** — `roblox-game-ideas`, `roblox-genre-patterns`, `roblox-growth-marketing`, `roblox-publishing-discovery`
2. **Concept & core loop** — `roblox-game-ideas`, `roblox-retention-monetization`, `roblox-economy-balancing`, `roblox-game-ux`
3. **Spec & slice** — `roblox-to-prd`, `roblox-to-issues`, `roblox-triage`
4. **Prototype** — `roblox-studio-workflow`, `roblox-luau-architecture`, `roblox-ui-implementation`, `roblox-world-level-design`, `roblox-asset-pipeline`
5. **Vertical slice** — `roblox-game-ux`, `roblox-animation-audio-feedback`, `roblox-datastore-persistence`, `roblox-quest-progression-systems`, `roblox-social-systems`
6. **Production** — `roblox-luau-architecture`, `roblox-combat-systems`, `roblox-quest-progression-systems`, `roblox-social-systems`, `roblox-datastore-persistence`, `roblox-security-economy`, `roblox-asset-pipeline`, `roblox-world-level-design`
7. **QA & security** — `roblox-playtest-qa`, `roblox-mobile-playtest`, `roblox-performance-optimization`, `roblox-debugging-bugfix`, `roblox-security-economy`, `roblox-creator-store-security-audit`, `roblox-policy-compliance`
8. **Soft launch** — `roblox-analytics-instrumentation`, `roblox-playtest-qa`, `roblox-mobile-playtest`, `roblox-release-operations`, `roblox-community-ops`
9. **Polish & balance** — `roblox-economy-balancing`, `roblox-animation-audio-feedback`, `roblox-game-ux`, `roblox-performance-optimization`, `roblox-code-maintenance-refactor`
10. **Publish & launch** — `roblox-publishing-discovery`, `roblox-growth-marketing`, `roblox-policy-compliance`, `roblox-release-operations`
11. **Live ops** — `roblox-liveops-roadmap`, `roblox-analytics-instrumentation`, `roblox-community-ops`, `roblox-quest-progression-systems`, `roblox-monetization-optimization`
12. **Maintenance & growth** — `roblox-debugging-bugfix`, `roblox-code-maintenance-refactor`, `roblox-admin-tools-observability`, `roblox-community-ops`, `roblox-growth-marketing`, `roblox-monetization-optimization`

`roblox-game-development-lifecycle` is the umbrella — use it for broad requests to find the current phase and route.

### Custom project-specific skills

- **`roblox-osm-gis-pipeline`** — OpenStreetMap extraction, lat/lon → Roblox stud projection, chunking, and ODbL 1.0 attribution.
- **`roblox-indian-vehicles-traffic`** — Indian vehicle classes, `VehicleSeat` controls, server-validated dealerships, traffic signals, and culled NPC traffic.

### Upgraded skills

- **`roblox-studio-workflow`** — includes Rojo / offline fallback mode when Roblox Studio MCP is not connected.
- **`roblox-localization-accessibility`** — includes bilingual Hindi (Devanagari) / English signage, `₹` INR formatting, and cultural sensitivity rules.

### Where the code lives

Normally, Roblox game code lives in the Roblox cloud experience edited through Studio MCP (`roblox-studio-workflow`). Because no Roblox Studio installation or Roblox Studio MCP server is detected in this environment, this repository also maintains a **Rojo-compatible Luau source tree** under `src/` with `default.project.json` so every slice can be developed modularly, statically validated, and synced directly into Roblox Studio via Rojo.

### Project config

- **Tracker:** see `docs/agents/tracker.md`.
- **Triage labels:** see `docs/agents/triage-labels.md`.
- **UI design artifacts:** see `docs/agents/design.md`.
- **Roadmap index:** `ROADMAP.md` — `[ ]` not started · `[~]` built & statically checked (awaiting Studio playtest / approval) · `[x]` built, playtested in Studio, and approved.
- **Map attribution:** OpenStreetMap data © OpenStreetMap contributors, licensed under ODbL 1.0 (https://www.openstreetmap.org/copyright).
