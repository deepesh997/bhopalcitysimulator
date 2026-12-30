# Bhopal City Simulator (भोपाल सिटी सिम्युलेटर)

A modular, multiplayer, open-world Roblox city simulator inspired by **Bhopal, Madhya Pradesh, India** — built slice-by-slice following the installed Roblox skill pack (`roblox-game-development-lifecycle`, `roblox-to-prd`, `roblox-to-issues`, `roblox-triage`, `roblox-luau-architecture`, `roblox-security-economy`, `roblox-datastore-persistence`, `roblox-game-ux`, `roblox-world-level-design`).

> **Map Attribution:** Geographic reference coordinates derived from OpenStreetMap data **© OpenStreetMap contributors**, licensed under **ODbL 1.0** (<https://www.openstreetmap.org/copyright>).

## Current Status

| Phase / Item | Status | Notes |
|--------------|--------|-------|
| Skill setup (`setup-roblox-skills`) | Completed | `AGENTS.md`, `CLAUDE.md`, `docs/agents/*` |
| Bhopal geography & OSM strategy | Completed | `docs/MAP_GENERATION_STRATEGY.md` (17 districts/landmarks with real lat/lon) |
| PRD & Technical Architecture | Completed | `roadmap/bhopal-city-simulator/PRD.md`, `docs/TECHNICAL_ARCHITECTURE.md` |
| Asset requirements & UI briefs | Completed | `docs/ASSET_REQUIREMENTS.md`, `design/DESIGN.md`, `design/features/slice-01-hud-gps/design.md` |
| Vertical slices & Roadmap | Completed | `ROADMAP.md`, `roadmap/bhopal-city-simulator/slices/` |
| **Slice 01 Luau Implementation** | **Built locally (unplaytested)** | Rojo-compatible `default.project.json` + 18 Luau modules under `src/` |
| **Roblox Studio Playtest** | **Pending** | No Roblox Studio installation or Studio MCP server detected in this environment |

## How to Open & Playtest Slice 01 in Roblox Studio

1. Install [Roblox Studio](https://create.roblox.com/) and [Rojo](https://rojo.space/) (or copy each folder in `src/` to the matching Roblox service manually).
2. Run from the project root:
   ```powershell
   rojo serve
   ```
3. Open a blank Baseplate place in Roblox Studio and connect via the Rojo plugin.
4. Click **Play** and verify the acceptance checklist in `roadmap/bhopal-city-simulator/slices/01-upper-lake-auto-rickshaw-loop.md`:
   - Spawn at Boat Club Promenade overlooking Upper Lake & VIP Road
   - Board the yellow-green Starter Auto-Rickshaw and drive
   - Click **Start Fare / सवारी लें**, follow GPS arrow to pickup & drop-off
   - Confirm ₹ Rupee wallet, XP, and ride count update (and check DataStore mock fallback warning in unpublished Studio)
   - Test mobile emulator (safe areas, touch targets, thumbstick clearance)

## Pending / Known Issues

- **Studio MCP / Live Playtest unavailable here:** Because neither Roblox Studio nor a Roblox Studio MCP server is installed/configured in this environment, runtime verification, physics tuning of the Auto-Rickshaw `VehicleSeat` wheels, and mobile screenshot QA have **not** been performed yet.
- **Audio Horn Asset:** `HornSound.SoundId` is intentionally left blank until you select a verified, licensed horn sound ID.
- **DataStore in Unpublished Places:** `ProfileService` automatically falls back to an in-memory mock store when `game.GameId == 0`; enable Studio API Services on a published private test place to verify live DataStore persistence across rejoins.

## Next Recommended Steps

1. Sync Slice 01 into Roblox Studio via Rojo and run the playtest checklist using `roblox-playtest-qa` and `roblox-mobile-playtest`.
2. Approve `design/features/slice-01-hud-gps/design.md` (set `Status: approved`) once you review the HUD in Studio.
3. Mark Slice 01 `[x]` in `ROADMAP.md` after playtest sign-off, then triage and build **Slice 02 (Indian Vehicles & Dealership)** and **Slice 03 (Traffic Signals & NPC Traffic)**.
