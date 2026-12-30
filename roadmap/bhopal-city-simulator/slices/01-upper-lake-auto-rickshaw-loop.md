# Slice 01 — Upper Lake & VIP Road Auto-Rickshaw Loop (Tracer Bullet)

Category: enhancement
Status: ready-to-build (code implemented locally; pending Studio MCP / manual Roblox Studio playtest)
Type: AFK (code & procedural world) / HITL (Roblox Studio visual & mobile playtest sign-off)
Server-authoritative: **Yes** — cash (`₹`), XP, level, ride count, owned vehicles, mission state, fare payout.

## What to build

The thinnest end-to-end playable Bhopal City Simulator loop:
1. Player spawns at **Boat Club Promenade** on **VIP Road**, overlooking **Upper Lake (Bhojtal)** with Hindi/English signage.
2. Player sees their parked **Starter Auto-Rickshaw** and `₹500` wallet on the mobile-safe HUD.
3. Player boards the auto-rickshaw and starts a passenger fare mission.
4. Live **GPS compass arrow + distance readout** guides the player to the pickup beacon, then to the drop-off beacon along VIP Road / Shyamla Hills / Lower Lake Overbridge Gate.
5. Server verifies proximity & minimum travel time, pays `₹` Rupees + XP, updates the HUD, plays feedback, and saves progress to DataStore `BhopalCityProfile_v1` (with in-memory fallback when unpublished).

## Layers touched

- **Client:** `HudController.luau`, `GpsController.luau`, `VehicleController.luau`
- **Server (authoritative):** `ProfileService.luau`, `EconomyService.luau`, `SecurityGuard.luau`, `VehicleService.luau`, `TaxiJobService.luau`, `WorldBuilder.luau`
- **Remotes:** `RemoteRegistry.luau` + `RemoteNames.luau`
- **Data / persistence:** `BhopalCityProfile_v1` schema v1 with validation, migration hook, retry backoff, autosave, `PlayerRemoving`, and `BindToClose`.
- **UI:** Basic HUD & GPS overlay following `design/features/slice-01-hud-gps/design.md`.

## Playtest check (acceptance)

- [ ] Import via Rojo (`rojo serve`) into Roblox Studio and press Play.
- [ ] Verify player spawns at Boat Club Promenade facing Upper Lake & Starter Auto-Rickshaw with zero console errors.
- [ ] Verify Hindi + English signage renders legibly on VIP Road and Boat Club.
- [ ] Verify entering the auto-rickshaw allows driving smoothly along the entire VIP Road loop (W/A/S/D on PC, touch controls on mobile emulator).
- [ ] Verify clicking `Start Auto Fare / सवारी लें` spawns a marigold pickup beacon and updates the GPS arrow & distance.
- [ ] Verify driving to the pickup advances the mission to a green drop-off beacon with a higher landmark distance.
- [ ] Verify driving to the drop-off awards `₹` Rupees + XP + increments completed rides in the HUD.
- [ ] Verify attempting to fire `RequestClaimStep` while far away is rejected by the server (no free cash).
- [ ] Verify `ProfileService` logs save/load cleanly (DataStore in published test place, or warning + mock fallback in unpublished Studio).
- [ ] Verify mobile emulator (iPhone/Android landscape): HUD panels do not overlap thumbsticks or jump buttons, touch targets >= 44×44 px.

## UI design artifact

- `design/features/slice-01-hud-gps/design.md` (`Status: draft` — approve after Studio visual capture)

## Blocked by

None — first tracer-bullet slice.

## Notes

- **2026-12-30 (Triage & Build):** No Roblox Studio MCP server is connected in this environment. All Luau source files will be authored cleanly in `src/` with `default.project.json` and statically validated with Python checks. Live Studio playtest remains **pending**.
