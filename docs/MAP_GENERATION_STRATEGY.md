# GIS & OpenStreetMap Map Generation Strategy — Bhopal City Simulator

## 1. Attribution & Licensing

All real-world geographic reference data and future automated imports derive from **OpenStreetMap**:

> **Map data © OpenStreetMap contributors**, licensed under the **Open Database License (ODbL 1.0)** — <https://www.openstreetmap.org/copyright>.

- Place this attribution visibly in the game's Credits/About screen and Roblox experience description.
- Never scrape proprietary tiles or unlicensed Google Maps / satellite imagery.
- Store only processed, stylized geometric representations (road splines, building footprints, water polygons, POI coordinates).

## 2. Coordinate Projection (Lat/Lon → Roblox Studs)

**World Origin `(0, 0, 0)`:** **Bhopal Boat Club / Upper Lake Promenade**
- `ORIGIN_LAT = 23.24273° N`
- `ORIGIN_LON = 77.38105° E`

Equirectangular local tangent-plane projection (accurate within ~10 m across Bhopal's ~15 km span):

```
metersPerDegLat = 110,750
metersPerDegLon = 111,320 * cos(radians(23.24273)) ≈ 102,286

eastMeters  = (lon - ORIGIN_LON) * metersPerDegLon
northMeters = (lat - ORIGIN_LAT) * metersPerDegLat

-- Roblox axes: +X = East, -Z = North, +Y = Up
robloxX = eastMeters * STUDS_PER_METER
robloxZ = -northMeters * STUDS_PER_METER
```

**Scale Strategy:**
- Full city mode: `STUDS_PER_METER = 0.25` (1 stud ≈ 4 meters) so the entire ~13 km × 10 km Bhopal span fits inside ~3,250 × 2,500 studs — crisp, fast to drive across, and comfortable for mobile `StreamingEnabled`.
- **Slice 1 (VIP Road & Upper Lake District):** Hand-tuned hero corridor (`~720 × 480` studs) around origin `(0, 0, 0)` with generous Indian road widths (`28` studs for 2-lane VIP Road + `6` stud footpaths + scenic lakefront parapet wall).

## 3. Master Landmark Registry (Real Coordinates)

| District / Landmark | Hindi Name | Real Lat (°N) | Real Lon (°E) | Planned Slice |
|---------------------|------------|---------------|---------------|---------------|
| Boat Club & Upper Lake Promenade | बोट क्लब और बड़ा तालाब | 23.24273 | 77.38105 | **Slice 1** |
| VIP Road Corridor | वीआईपी रोड | 23.24400 | 77.38050 | **Slice 1** |
| Lower Lake (Chhota Talab) Overbridge | छोटा तालाब पुल | 23.24650 | 77.39450 | **Slice 1 (viewpoint gate)** / Slice 4 |
| Shyamla Hills Viewpoint | श्यामला हिल्स व्यूपॉइंट | 23.23750 | 77.38950 | **Slice 1** |
| Van Vihar National Park | वन विहार राष्ट्रीय उद्यान | 23.23000 | 77.36640 | Slice 4 |
| Taj-ul-Masajid | ताज-उल-मसाजिद | 23.26300 | 77.39300 | Slice 4 |
| Old Bhopal (Chowk Bazaar) | पुराना भोपाल | 23.26000 | 77.40000 | Slice 4 |
| New Market | न्यू मार्केट | 23.23560 | 77.40060 | Slice 5 |
| Bhopal Junction Railway Station | भोपाल जंक्शन | 23.26720 | 77.41300 | Slice 5 |
| MP Nagar | एमपी नगर | 23.23350 | 77.43260 | Slice 6 |
| DB City Mall | डीबी सिटी मॉल | 23.23260 | 77.43000 | Slice 6 |
| Rani Kamlapati Railway Station | रानी कमलापति स्टेशन | 23.22160 | 77.44010 | Slice 6 |
| Arera Colony | अरेरा कॉलोनी | 23.21120 | 77.43290 | Slice 7 |
| Shahpura Lake | शाहपुरा झील | 23.20000 | 77.42170 | Slice 7 |
| Kolar Road | कोलार रोड | 23.20510 | 77.41750 | Slice 7 |
| BHEL Township | भेल टाउनशिप | 23.24010 | 77.46450 | Slice 8 |
| Raja Bhoj Airport | राजा भोज एयरपोर्ट | 23.28750 | 77.33740 | Slice 8 |
| Bhopal Metro Corridor | भोपाल मेट्रो | Multi-station corridor | Multi-station | Slice 9 |

## 4. Automated OSM → Luau Pipeline (For Expansion Slices)

When expanding beyond Slice 1, run a local Python generator (never live HTTP calls from Roblox servers):

1. **Extract:** Query Overpass API for a bounding box around Bhopal (`23.18, 77.32, 23.30, 77.48`) requesting:
   - `way["highway"]` (roads, footpaths)
   - `way["natural"="water"]` (Upper Lake, Lower Lake, Shahpura Lake)
   - `way["building"]` (footprints + optional `building:levels`)
   - `node["amenity"]` / `node["tourism"]` (markets, hospitals, stations, bus stops)
2. **Filter & Simplify:** Use Douglas-Peucker polyline simplification to reduce vertex count by ~70% for mobile performance.
3. **Project:** Convert lat/lon to Roblox studs using the formula above.
4. **Chunk:** Emit `ReplicatedStorage.MapChunks.Chunk_<X>_<Z>.luau` tables containing road segments, water polygons, and building boxes.
5. **Stream & Build:** Server builds terrain/water/roads per zone and enables `StreamingEnabled` so distant chunks don't burden mobile devices.

## 5. Cultural Sensitivity & Bilingual Signage Standard

- Every major road sign, landmark plaque, and job prompt uses **English + Devanagari Hindi** (e.g., `VIP Road / वीआईपी रोड`, `Boat Club / बोट क्लब`).
- Religious and heritage landmarks (**Taj-ul-Masajid**, **Bharat Bhavan**, **Bhojtal**, **Rani Kamlapati**) are modeled respectfully with accurate silhouettes and calm, welcoming surroundings — no inappropriate gameplay mechanics inside sacred spaces.
- Authentic Indian visual cues: warm sandstone/cream facades, painted street curbs (black/white), marigold/festive accents during events, yellow-green auto-rickshaws, Hindi/English blue & green highway boards.
