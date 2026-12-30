# Slice 03 — Traffic Signals & Ambient NPC Traffic

Category: enhancement
Status: ready-to-build (queued behind Slice 01 Studio playtest)
Type: AFK
Server-authoritative: Signals yes; NPC visuals interpolated client-side for mobile FPS.

## What to build

Add working Indian 3-aspect traffic signals at VIP Road intersections and lightweight lane-following NPC traffic (cars, autos, buses) that obey red lights and pause for players.

## Build Brief

**Category:** enhancement
**Summary:** Add synchronized 3-aspect Indian traffic signals and culled lane-following NPC traffic on the Slice 1 road loop.

**Current behavior:** Roads are empty with no traffic signals or ambient city motion.

**Desired behavior:** Key intersections (Lake View Chowk, VIP Road Heritage Gate, Sunset Point) cycle smoothly through Green → Amber → Red on a server-driven timer. Up to 12 lightweight NPC vehicles follow lane waypoints clockwise/counter-clockwise, slow down at red signals and when a player or vehicle is directly ahead, and cull/simplify visuals beyond `350` studs for mobile FPS.

**Layers & authority:**
- **Client:** Smoothly interpolates NPC vehicle transforms from compact server state / deterministic phase, hides or simplifies distant vehicles, renders glowing signal lenses.
- **Server (authoritative):** Owns intersection signal phase state machine (`Green 18s -> Amber 3s -> Red 18s`), exposes lightweight read-only signal sync. No valuable currency state touched.
- **Remotes:** `TrafficSignalSync` (Server → Client, infrequent phase changes only).
- **Data:** Session-only (nothing persisted).

**UI design artifact:** No UI design step required (world-space signal lights only).

**Playtest acceptance:**
- [ ] All intersection traffic lights cycle cleanly in sync across two clients.
- [ ] NPC vehicles move smoothly along both lanes without colliding through buildings or spinning out.
- [ ] NPC vehicles stop at red lights and yield when a player parks ahead.
- [ ] Mobile emulator maintains smooth frame rate with zero new console errors.

**Out of scope:**
- Police fine/challan system for running red lights (scheduled for Slice 10).
- Full citywide traffic outside Slice 1 roads.

## Blocked by

- Slice 01 verified in Roblox Studio (`[x]` in `ROADMAP.md`).
