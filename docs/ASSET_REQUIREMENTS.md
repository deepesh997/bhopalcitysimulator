# Asset Requirements & Security Audit Policy

## 1. Guiding Policy

- **Original or properly licensed assets only.**
- **Zero paid asset purchases** without explicit user approval.
- **Audit every Creator Store / Toolbox import** using `roblox-creator-store-security-audit` before trusting it:
  - Inspect all descendant `Script`, `LocalScript`, and `ModuleScript` instances.
  - Reject obfuscated code, hidden `require(assetId)`, `getfenv`/`setfenv`, `loadstring`, unexpected `HttpService`, or unsolicited Remote creation.
  - Strip unnecessary scripts from imported cosmetic meshes immediately.

## 2. Slice 1 Asset List (Procedural / Native Parts — Zero External Risk)

| Asset | Type | Source | Budget / Notes |
|-------|------|--------|----------------|
| Upper Lake (Bhojtal) water plane | Anchored Part + Glass/SmoothPlastic tint | Procedural (`WorldBuilder`) | Low-cost water surface + subtle shore bank |
| VIP Road asphalt, lane markings, curbs | Anchored Parts | Procedural (`WorldBuilder`) | Black/white Indian curb pattern, dashed center line |
| Lakefront parapet wall & benches | Anchored Parts | Procedural (`WorldBuilder`) | Iconic Bhopal promenade seating |
| Streetlights | Anchored Parts + low-range PointLight | Procedural (`WorldBuilder`) | `CastShadow = false` for mobile FPS |
| Bilingual signboards (Hindi + English) | SurfaceGui on Anchored Part | Procedural (`WorldBuilder`) | `GothamBold` clean typography |
| Boat Club Pavilion & Pier | Anchored Parts | Procedural (`WorldBuilder`) | Landmark silhouette at spawn |
| Shyamla Hills Gate / Arch & Buildings | Anchored Parts | Procedural (`WorldBuilder`) | Warm sandstone/cream Bhopal palette |
| Starter Auto-Rickshaw (Yellow-Green) | VehicleSeat + Welded Parts | Procedural (`VehicleService`) | Iconic 3-wheeler shape, headlights, horn |
| Passenger NPC & Pickup/Dropoff Beacon | Anchored visual marker + BillboardGui | Procedural (`TaxiJobService`) | Clear color-coded state (yellow pickup, green drop-off) |

## 3. Future Slice Asset Budgets

| Category | Max Triangles (per asset) | Texture Budget | Notes |
|----------|---------------------------|----------------|-------|
| Hero Landmarks (Taj-ul-Masajid, DB City Mall, Rani Kamlapati) | 8,000 tris | 1024×1024 | Streamed via `StreamingEnabled` |
| Standard City Buildings | 1,000 tris | 512×512 / Palette | Reuse modular kits |
| Vehicles (Auto, Bike, Scooter, Car, Bus) | 2,500 tris | 512×512 | Simplified box colliders |
| Props (Street food carts, stalls, trees, poles) | 500 tris | 256×256 | Disable unnecessary shadows |
| Audio (Horn, ambient lake, UI chime, traffic) | OGG, compressed | Short loops (< 2 MB) | Roblox-licensed or original only |
