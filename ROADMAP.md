# Bhopal City Simulator — Roadmap

Status Legend:
- `[ ]` Not started
- `[~]` Built and statically checked (awaiting Roblox Studio playtest & explicit human approval)
- `[x]` Built, playtested in Roblox Studio, and approved (with date)

> **Environment Note (2026-12-30):** No Roblox Studio installation or Roblox Studio MCP server was detected in this workspace session. Vertical Slice 1 is delivered as a complete, Rojo-compatible Luau codebase (`default.project.json`, `src/`) with static validation scripts. **Do not mark `[x]` until imported and playtested in Roblox Studio.**

## Lifecycle Phase Summary

- **Phase 1–2 (Research & Concept):** `[x]` PRD & Bhopal geographical research drafted (2026-12-30).
- **Phase 3 (Spec & Slice):** `[x]` PRD (`roadmap/bhopal-city-simulator/PRD.md`) & initial vertical slices created.
- **Phase 4 (Prototype / Vertical Slice 1):** `[~]` Upper Lake + VIP Road + Auto-Rickshaw loop *(see Slice 01 below)*.
- **Phase 5–11 (Expansion, QA, Launch, Live Ops):** `[ ]` Queued sequentially after Slice 1 Studio playtest approval.

## Vertical Slices

- [~] **Slice 01 — Upper Lake & VIP Road Auto-Rickshaw Loop (Tracer Bullet)** · `roadmap/bhopal-city-simulator/slices/01-upper-lake-auto-rickshaw-loop.md`
  - Includes: Boat Club spawn, Upper Lake & VIP Road drivable corridor, bilingual Hindi/English signage, controllable Starter Auto-Rickshaw, server-authoritative taxi/auto-rickshaw mission, `₹` Rupee wallet, basic GPS HUD, DataStore persistence with offline fallback.
- [ ] **Slice 02 — Additional Indian Vehicles & Dealership** · `roadmap/bhopal-city-simulator/slices/02-vehicle-dealership-and-fleet.md`
  - Scooters, motorcycles, hatchbacks/SUVs, city buses, garage spawning & server-validated purchasing.
- [ ] **Slice 03 — Traffic Signals & Ambient NPC Traffic** · `roadmap/bhopal-city-simulator/slices/03-traffic-signals-and-npc-traffic.md`
  - Working Indian traffic signals, lane-following NPC vehicles with mobile distance culling.
- [ ] **Slice 04 — Heritage & Nature Expansion (Van Vihar, Taj-ul-Masajid, Lower Lake, Old Bhopal)** · `roadmap/bhopal-city-simulator/slices/04-old-bhopal-taj-ul-masajid-van-vihar.md`
  - OSM-driven district expansion with streaming chunks & attribution display.
- [ ] **Slice 05 — Commercial Core (New Market & Bhopal Junction)**
  - Street food carts, shopping & inventory, railway hub missions.
- [ ] **Slice 06 — Modern Bhopal (MP Nagar, DB City Mall & Rani Kamlapati Station)**
  - Virtual banking (ATM/deposits), business ownership, modern transit station.
- [ ] **Slice 07 — Residential & Lake South (Arera Colony, Shahpura Lake & Kolar Road)**
  - Property purchase/rental, apartments, house interiors.
- [ ] **Slice 08 — Industrial & Aviation (BHEL Township & Raja Bhoj Airport)**
  - Airport taxi/cargo loop, BHEL industrial delivery jobs.
- [ ] **Slice 09 — Public Transit (Bhopal Metro & City Bus Network)**
  - Scheduled metro train & bus routes with fare tickets.
- [ ] **Slice 10 — Public Services, Smartphone UI & Social Roleplay**
  - Police, EMS/Hospital roleplay, smartphone app drawer, multiplayer trading/gifting, character customization.
- [ ] **Slice 11 — Living World (Day/Night, Weather, Indian Festivals, Quests & Achievements)**
  - Dynamic weather/monsoon, Diwali/Holi/Eid decor events, daily quests & achievement badges.
- [ ] **Slice 12 — QA, Performance, Security Audit, Admin Tools & Launch Readiness**
  - Admin/moderation console with audit logs, full mobile playtest, policy compliance, publishing checklist.
