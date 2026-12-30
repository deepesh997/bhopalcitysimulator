# Slice 02 — Additional Indian Vehicles & Dealership

Category: enhancement
Status: needs-human (blocked on Slice 01 Studio playtest + dealership UI design artifact)
Type: AFK (server fleet & economy) + HITL (UI design approval for dealership panel)
Server-authoritative: **Yes** — vehicle purchases, ownership list, active vehicle spawning.

## What to build

Expand the vehicle fleet with a small Bhopal dealership bay near VIP Road offering:
- **Scooter (Activa-inspired)** — nimble city commuter (`₹350`)
- **Commuter Motorcycle** — fast acceleration (`₹650`)
- **Hatchback Car** — 4-seat passenger comfort (`₹1,500`)
- **City Bus** — multi-seat transit vehicle (`₹4,000`)

Players purchase vehicles with server-validated `₹` Rupees and spawn any owned vehicle at designated bays.

## Build Brief

**Category:** enhancement
**Summary:** Add a server-authoritative Indian vehicle dealership and 4 new vehicle classes.

**Current behavior:** Only `auto_rickshaw_starter` is defined in vehicle config and spawnable.

**Desired behavior:** Players can browse vehicles at the VIP Road dealership, purchase any unowned vehicle if their server-side `₹` balance covers the price, see ownership persist across rejoins, and switch/spawn any owned vehicle (auto-despawning the previous active vehicle).

**Layers & authority:**
- **Client:** Dealership panel UI (`design/features/slice-02-dealership/design.md` required before UI becomes `ready-to-build`), displays price/ownership/spawn state strictly from server snapshot.
- **Server (authoritative):** Validates `vehicleId` exists, player does not already own it, deducts exact server price via economy ledger, appends to `ownedVehicles`, marks profile dirty, syncs client, and spawns via vehicle factory.
- **Remotes:** `RequestPurchaseVehicle(vehicleId: string)` (rate-limit `1 / 2s`), `RequestSpawnVehicle(vehicleId: string)` (existing, rate-limit `1 / 3s`).
- **Data:** Reuses `profile.ownedVehicles` (already persisted in `BhopalCityProfile_v1`).

**UI design artifact:** Missing — create `design/features/slice-02-dealership/design.md` and approve before building dealership UI.

**Playtest acceptance:**
- [ ] Attempting to buy a vehicle with insufficient `₹` fails with a clear bilingual toast and leaves balance unchanged.
- [ ] Buying a vehicle deducts exact `₹`, persists ownership across rejoin, and rejects duplicate purchases.
- [ ] Spawning a new vehicle cleanly removes the player's previous vehicle.
- [ ] All 4 new vehicles drive smoothly on PC and mobile emulator with zero console errors.

**Out of scope:**
- Custom paint shops, fuel consumption, Robux game passes, NPC traffic AI.

## Blocked by

- Slice 01 verified in Roblox Studio (`[x]` in `ROADMAP.md`).
- Approved UI brief for the dealership panel (`roblox-game-ux`).
