# Slice 01 — QA, Mobile UX & Security Pre-Playtest Review

Skills applied: `roblox-playtest-qa`, `roblox-mobile-playtest`, `roblox-localization-accessibility`, `roblox-security-economy`.
Date: 2026-12-30
Studio MCP / Device Simulator: **Unavailable in this environment** — this is a code-level audit + live Studio checklist.

## Static & Architectural Findings

| Area | Status | Notes |
|------|--------|-------|
| First-action reachability | Pass (by design) | Player spawns at Boat Club Promenade (`-16, 4, 26`) within ~16 studs of Starter Auto-Rickshaw (`0, 3.2, 22`). |
| Server-authoritative economy | Pass | `EconomyService` owns `cash`, `xp`, `level`, `completedRides`; client never sends payout amounts. |
| Anti-exploit / Anti-teleport | Pass | `SecurityGuard` rate-limits all 6 client-to-server remotes; `TaxiJobService` validates distance + `minStepDurationSec` + `maxReasonableSpeedStudsPerSec`. |
| DataStore persistence | Pass (static) | `ProfileService` uses schema v1, `pcall`, retry backoff, dirty-flag autosave, `BindToClose`, and `GameId == 0` in-memory mock fallback. Live cross-rejoin test **pending Studio**. |
| Mobile safe areas & tap targets | Pass (static) | `IgnoreGuiInset = false`, wallet offset `(16, 56)`, job bar centered above bottom edge with `44px` buttons, horn button at `(1, -24, 1, -110)` above jump zone. Phone/tablet visual verification **pending Studio**. |
| Bilingual Hindi / English | Pass (static) | Road signs, GPS, job bar, and toasts support English + Devanagari Hindi. |
| OpenStreetMap Attribution | Pass | Visible footer in `HudController` and metadata in `BhopalLocations`. |
| Third-party script security | Pass | Zero Toolbox imports, zero `loadstring`, zero `getfenv`/`setfenv`, zero numeric `require`, zero `HttpService`. |

## Risks & Items To Verify First In Roblox Studio

1. **Auto-Rickshaw wheel/steering physics (`High`):** `VehicleService` builds a welded 3-wheel `VehicleSeat` chassis. Verify ground clearance, friction, turning stability, and acceleration on `VIPRoad_North` (it may need `WheelRear`/`WheelFront` `CustomPhysicalProperties` or `HingeConstraint` tuning once seen in Studio).
2. **Devanagari font fallback on Android/iOS (`Medium`):** Verify `GothamBold` renders Hindi matras cleanly without clipping in `SignBoard` and `JobBar` on a small phone viewport (`844×390` landscape).
3. **Top-bar HUD overlap on narrow phones (`Medium`):** On very narrow portrait phones, `WalletCard` (top-left) and `GpsCompass` (top-center) may sit close together; check with Studio Device Emulator.
4. **Horn audio (`Low`):** `HornSound.SoundId` is blank until a licensed audio asset ID is supplied.
5. **Live DataStore rejoin (`High` before soft launch):** Must be tested in a published private Roblox experience with API Services enabled.

## Live Studio Checklist (Run After `rojo serve`)

- [ ] Spawn at Boat Club Promenade with zero Output errors/warnings (except expected mock DataStore warning if unpublished).
- [ ] Board Auto-Rickshaw and drive the entire VIP Road ↔ Shyamla Hills ↔ Lower Lake loop.
- [ ] Complete 2 full auto-rickshaw fares end-to-end; verify `₹`, `Lv.`, and `rides` increment.
- [ ] Verify mobile emulator (`iPhone` & `Android` landscape + `iPad`) has zero thumbstick/button overlap.
- [ ] Verify `design/features/slice-01-hud-gps/design.md` visually, then change its `Status:` to `approved`.
