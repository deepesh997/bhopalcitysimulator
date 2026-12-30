# PRD: Bhopal City Simulator (भोपाल सिटी सिम्युलेटर)

Status: needs-triage
Phase: 3 (Spec & Slice) / 4 (Prototype → Vertical Slice 1)
Tracker: Local Roadmap (`ROADMAP.md`)

## Player Promise

Explore a living, geographically inspired multiplayer recreation of Bhopal, Madhya Pradesh — drive iconic Indian vehicles past Upper Lake and VIP Road, take on honest city jobs like auto-rickshaw driving, earn Rupees (₹), buy property and businesses, and roleplay with friends across Hindi and English signage.

## Core Loop

1. **Navigate & Pick Up:** Spawn at VIP Road / Boat Club Promenade facing a parked yellow-green auto-rickshaw and a glowing passenger pickup beacon.
2. **Drive & Deliver:** Hop in, follow the live GPS arrow and minimap marker along VIP Road by Bhojtal (Upper Lake) to the drop-off landmark.
3. **Earn & Progress:** Server verifies pickup, travel distance/route, and drop-off, awards ₹ Rupees + XP + ride count, and plays crisp reward feedback.
4. **Reinvest & Next Goal:** Accept the next fare immediately (or eventually spend ₹ on vehicles, street food, homes, businesses, and customization).

Target time to first fun action: **15–25 seconds** from spawn.

## First Session

- **0–5s:** Player spawns at Boat Club Promenade on VIP Road facing Upper Lake (Bhojtal) and their starter auto-rickshaw. Bilingual welcome banner appears briefly without blocking movement.
- **5–15s:** HUD displays ₹ wallet (`₹500` starter cash), current objective ("Board Auto-Rickshaw / ऑटो-रिक्शा में बैठें"), and a GPS arrow pointing to the parked vehicle.
- **15–30s:** Player boards the auto-rickshaw; a fare mission automatically activates (or can be accepted via ProximityPrompt / HUD button) with a pickup marker down VIP Road.
- **30–60s:** Player drives to the pickup, then to the drop-off (e.g., Shyamla Hills Viewpoint / Lower Lake Overbridge / Taj-ul-Masajid Gate), earns their first ₹ fare (e.g., ₹120–₹250), sees their wallet update, and gets the next fare option immediately.

## Systems To Build

| System | Side | Holds Valuable State? | Responsibility |
|--------|------|------------------------|----------------|
| `ProfileService` (DataStore) | Server | **Yes** | Loads, validates, migrates, caches, debounces, and saves canonical player profile (cash, XP, completedRides, ownedVehicles, properties, settings). |
| `EconomyService` | Server | **Yes** | Single authoritative ledger for ₹ Rupee credits/debits, transaction validation, and client wallet replication. |
| `VehicleService` | Server | Partially | Spawns/despawns authorized player vehicles, enforces ownership and single active vehicle per player, cleans up on leave. |
| `TaxiJobService` | Server | **Yes** | Issues server-verified auto-rickshaw / taxi missions, validates pickup & drop-off proximity, anti-teleport/cooldown checks, calculates fare & XP payout. |
| `WorldBuilder` | Server (Slice 1) / Data-driven | No | Constructs the Bhopal Upper Lake + VIP Road district procedurally from shared map coordinates, roads, streetlights, footpaths, and bilingual signage. |
| `RemoteRegistry` | Shared | No | Declares typed RemoteEvent names and shared constants (`Config`, `BhopalLocations`, `JobDefinitions`). |
| `SecurityGuard` | Server | No | Per-player rate limiter, finite-number/type validation, distance sanity checks. |
| `VehicleController` | Client | No | Handles responsive driving input across keyboard, mobile touch buttons, and gamepad; camera follow & horn feedback. |
| `HudController` | Client | No | Renders mobile-safe wallet, job status card, bilingual prompts, and toast notifications. |
| `GpsController` | Client | No | Renders compact minimap/compass, directional waypoint arrow, distance-in-meters readout, and active route line. |
| *Later Slices (Out of Slice 1)* | | | Traffic AI, Bus/Metro transit, Banking, Property, Business, Shops/Street Food, Police/EMS/Hospital, Smartphone UI, Quests/Achievements, Day/Night, Weather, Festivals, Admin/Moderation. |

## Player Stories

1. As a player, I want to spawn directly overlooking Upper Lake and VIP Road so that I immediately recognize Bhopal.
2. As a player, I want to walk, run, and drive an auto-rickshaw smoothly on both PC and mobile so that the game feels responsive on any device.
3. As a player, I want to pick up NPC passengers along VIP Road and drop them at marked landmarks to earn ₹ Rupees so that I have a clear core gameplay loop.
4. As a player, I want a live GPS arrow and minimap showing my active destination so that I never get lost in the city.
5. As a player, I want my ₹ Rupees, XP, and completed rides to persist when I leave and rejoin so that my progress matters.
6. As a player, I want Hindi and English signage on roads and landmarks so that the city feels authentically Indian and easy to read.
7. As a player, I want future slices to expand the city across MP Nagar, New Market, DB City Mall, Rani Kamlapati Station, Bhopal Junction, Raja Bhoj Airport, Van Vihar, Taj-ul-Masajid, Kolar Road, BHEL, Arera Colony, Shahpura Lake, Old Bhopal, and Bhopal Metro.
8. As a player, I want multiplayer servers where friends can drive together, roleplay jobs, trade safely, and attend seasonal Indian festivals.
9. As a player, I want fair monetization (cosmetics, convenience passes, non-P2W) so that playing free remains rewarding.

## Economy & Monetization

- **Primary Currency:** Indian Rupees (`₹` / `INR`, virtual only — zero real-world value).
- **Starter Balance:** `₹500`.
- **Slice 1 Sources:** Auto-rickshaw passenger fares (`₹80` base + distance bonus, capped per trip with cooldown).
- **Future Sinks:** Vehicles (scooter, bike, hatchback, SUV, bus), fuel/maintenance, street food & shops, apartments/houses (Arera Colony, Kolar Road), business licenses (chai stall, dhaba, showroom), customization.
- **Monetization (Pre-monetization in Slice 1):** None active yet. When added later: cosmetic liveries/horns/outfits, VIP garage slot convenience, private server perks. **Anti-P2W rule:** no paid cash printers or exclusive power advantages over free players.

## Persistence

- **Persisted (Server-Authoritative DataStore `BhopalCityProfile_v1`):**
  - `schemaVersion`: `1`
  - `cash`: integer (≥ 0)
  - `bankBalance`: integer (≥ 0, reserved for banking slice)
  - `xp`: integer (≥ 0)
  - `level`: integer (≥ 1)
  - `completedRides`: integer (≥ 0)
  - `totalEarned`: integer (≥ 0)
  - `ownedVehicles`: string array (default `{"auto_rickshaw_starter"}`)
  - `settings`: `{ language = "bilingual" }`
  - `lastSavedAt`: unix timestamp
- **Session-only:** active vehicle instance, active taxi mission state, current pickup/drop-off node, rate-limit timestamps, player position (spawns safely at Boat Club Promenade).

## UI & Design

- Global design system: `design/DESIGN.md` (`Status: approved` baseline tokens).
- Slice 1 HUD & GPS brief: `design/features/slice-01-hud-gps/design.md` (`Status: draft` — needs user review/approval before finalizing visual polish in Studio).
- Surfaces planned later: Smartphone OS, Bank ATM, Property/Business Deed, Vehicle Dealership, Restaurant Menu, Police/EMS Dispatch, Admin Console.

## Mobile & Performance Targets

- Target **60 FPS desktop / 30+ FPS mid-range mobile** (Android & iOS).
- `StreamingEnabled = true` on workspace when expanding beyond Slice 1 (`TargetRadius = 512`, `MinRadius = 128`).
- Touch targets **≥ 44×44 px**, HUD keeps clear of bottom-left movement thumbstick and bottom-right jump/gas thumb zones.
- Initial Slice 1 instance budget: **< 1,500 parts**, anchored static scenery, zero unnecessary particle emitters or dynamic shadows on minor props.

## Out Of Scope (for Slice 1)

- Full 17-district city buildout (scheduled in Slices 4–12).
- AI traffic cars & traffic signals (Slice 3).
- Multiplayer trading, banking, property ownership, businesses, shops, restaurants (Slices 4–7).
- Emergency services, hospitals, metro/bus transit, smartphone UI (Slices 6–8).
- Weather, day/night festivals, admin panel, Robux monetization (Slices 9–11).
- Publishing or purchasing paid assets (strictly prohibited without explicit user approval).

## Risks

1. **No Roblox Studio / MCP in current environment:** Code cannot be live-playtested here. *Mitigation:* Ship Rojo-compatible modular Luau (`default.project.json`), run automated static syntax/security checks, and document exact Studio playtest checklists.
2. **Real-world scale vs. mobile performance:** 1:1 Bhopal (~300 km²) is too large for smooth mobile streaming. *Mitigation:* Compressed stylized scale (`1 stud ≈ 2 m` locally, compressed inter-district connectors) + `StreamingEnabled` + low-poly instanced buildings.
3. **Economy exploits on Taxi/Auto jobs:** Clients could spoof distance or teleport to drop-offs. *Mitigation:* Server validates pickup & drop-off proximity, minimum elapsed travel time relative to distance, cooldown between missions, and computes payout purely server-side.
