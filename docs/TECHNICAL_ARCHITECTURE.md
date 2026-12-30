# Technical Architecture — Bhopal City Simulator

## 1. Service & Module Boundaries

Following `roblox-luau-architecture` and `roblox-security-economy`, all code is organized as **deep, single-responsibility modules** mapped cleanly via `default.project.json` (Rojo):

```
src/
├── shared/                     -> ReplicatedStorage.Shared
│   ├── Config.luau             -- Game constants, economy rates, rate limits, feature flags
│   ├── BhopalLocations.luau    -- Landmark registry (real lat/lon + projected Roblox coords + Hindi/English names)
│   ├── JobDefinitions.luau     -- Auto-rickshaw/taxi route table and fare calculation rules
│   ├── RemoteNames.luau        -- Single source of truth for RemoteEvent / RemoteFunction names
│   └── Types.luau              -- Luau type definitions for profiles, jobs, locations, payloads
├── server/                     -> ServerScriptService.Server
│   ├── Main.server.luau        -- Bootstrap entrypoint (Init -> Start ordering, BindToClose)
│   ├── Services/
│   │   ├── RemoteRegistry.luau -- Creates and exposes ReplicatedStorage.Remotes cleanly
│   │   ├── SecurityGuard.luau  -- Per-player token-bucket rate limiting & strict payload validation
│   │   ├── ProfileService.luau -- DataStore load/migrate/validate/debounce/save + offline Studio fallback
│   │   ├── EconomyService.luau -- Server-authoritative ₹ wallet ledger (Credit/Debit/GetBalance/Sync)
│   │   ├── VehicleService.luau -- Server-owned vehicle factory (Starter Auto-Rickshaw), ownership & cleanup
│   │   ├── TaxiJobService.luau -- Server-authoritative passenger pickup/drop-off state machine & payouts
│   │   └── WorldBuilder.luau   -- Procedural Slice 1 Upper Lake / VIP Road / Boat Club world generator
└── client/                     -> StarterPlayer.StarterPlayerScripts.Client
    ├── Main.client.luau        -- Client bootstrap entrypoint
    └── Controllers/
        ├── HudController.luau      -- Mobile-safe wallet, job card, bilingual banner & toast feedback
        ├── GpsController.luau      -- Compass/minimap, directional arrow & distance readout
        └── VehicleController.luau  -- Input handling (keyboard/mobile/gamepad) & horn/feedback
```

### Trust Boundaries

- **Client → Server:** Untrusted intent only (e.g., `RequestStartJob`, `RequestCancelJob`, `RequestSpawnVehicle`, `RequestHonk`, `RequestCompleteStep`).
- **Server Authority:** Currency (`₹`), XP, level, ride count, owned vehicles, mission state, fare calculation, pickup/drop-off proximity checks, and minimum travel-time validation all happen exclusively on the server.
- **Zero client-trusted numbers:** The client never sends payout amounts, distances, coordinates for teleporting, or inventory grants.

## 2. Remote Contracts (`ReplicatedStorage.Remotes`)

| Remote Name | Direction | Rate Limit | Payload | Server Validation |
|-------------|-----------|------------|---------|-------------------|
| `ProfileSync` | Server → Client | N/A | `{ cash, xp, level, completedRides, totalEarned, language }` | Read-only snapshot |
| `JobStateSync` | Server → Client | N/A | `{ status, pickupId, dropoffId, estimatedFare, stage, messageEn, messageHi }` | Read-only snapshot |
| `ToastNotify` | Server → Client | N/A | `{ kind, textEn, textHi }` | Read-only notification |
| `RequestSpawnVehicle` | Client → Server | 1 / 3s | `vehicleId: string` | Must be string, in `Config.Vehicles`, in `profile.ownedVehicles` |
| `RequestStartJob` | Client → Server | 1 / 2s | `jobType: string` | Must be string (`"auto_rickshaw"`), no active job, player not on cooldown |
| `RequestCancelJob` | Client → Server | 1 / 2s | none | Must have active job |
| `RequestClaimStep` | Client → Server | 1 / 0.5s | none | Server checks player/vehicle distance to active checkpoint & min elapsed time |
| `RequestLanguage` | Client → Server | 1 / 1s | `mode: string` | Must be `"bilingual"`, `"en"`, or `"hi"` |

## 3. DataStore Schema (`BhopalCityProfile_v1`)

```luau
export type PlayerProfile = {
    schemaVersion: number,       -- currently 1
    cash: number,                -- integer >= 0 (starter: 500)
    bankBalance: number,         -- integer >= 0 (starter: 0)
    xp: number,                  -- integer >= 0
    level: number,               -- integer >= 1
    completedRides: number,      -- integer >= 0
    totalEarned: number,         -- integer >= 0
    ownedVehicles: { string },   -- default: { "auto_rickshaw_starter" }
    settings: {
        language: string,        -- "bilingual" | "en" | "hi"
    },
    lastSavedAt: number,         -- os.time()
}
```

### Persistence Safety Guarantees
- Uses `pcall` around `DataStoreService:GetDataStore`, `GetAsync`, and `UpdateAsync` with exponential backoff retries (up to 3 attempts).
- Automatically falls back to an **in-memory mock store** when `game.GameId == 0` (unpublished Studio place) or API Services are disabled, logging a clear warning so development never crashes.
- Validates and sanitizes every loaded field (type check, finite check, `>= 0` clamp) and runs `migrateProfile(data)` when `schemaVersion < CURRENT_VERSION`.
- Dirty-flag autosave every `60s`, immediate save on `PlayerRemoving`, and bounded shutdown save inside `game:BindToClose`.

## 4. World Streaming & Performance Architecture

- `Workspace.StreamingEnabled = true` (configure in Studio place settings when importing).
- `StreamingMinRadius = 128`, `StreamingTargetRadius = 512` (recommended mobile defaults).
- **Slice 1 Budget:** `< 1,500` anchored BaseParts, zero high-poly imported meshes required, minimal point lights (streetlights use low range + `CastShadow = false` except hero landmarks).
- **Collision Layers:** Scenery props (`Streetlight`, `SignPost`, `Foliage`) use `CanQuery = false` where non-interactive and simplified collision boxes.
- **NPC/Traffic (Future Slices):** Server owns lightweight logical waypoints; clients interpolate visuals with distance culling.

## 5. Security & Anti-Exploit Checklist

- [x] Server-authoritative currency, XP, and vehicle ownership.
- [x] Per-player rate limiting via `SecurityGuard`.
- [x] Payload type & range validation on every `OnServerEvent`.
- [x] Anti-teleport / minimum travel-time check on `TaxiJobService` drop-offs.
- [x] No `loadstring`, no dynamic `require(assetId)`, no unverified external HTTP calls.
- [x] No third-party Toolbox scripts embedded.
