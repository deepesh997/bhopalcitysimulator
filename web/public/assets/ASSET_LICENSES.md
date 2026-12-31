# Asset Pipeline & Licensing Registry — Bhopal City Simulator

Every external 3D model, texture, HDRI, or audio file placed under `web/public/assets/` **must** be logged here with source and license before use.

## Approved Free Sources

- **Poly Haven** (<https://polyhaven.com/>) — CC0 1.0 (HDRIs, PBR textures, props)
- **ambientCG** (<https://ambientcg.com/>) — CC0 1.0 (Asphalt, concrete, brick, sandstone PBR maps)
- **Blender Original Models** — First-party `.glb` exports
- **Sketchfab** — Only downloadable models explicitly licensed `CC0` or `CC-BY` (with attribution added below)

## Folder Layout

- `vehicles/` — `auto_rickshaw.glb`, `scooter.glb`, `motorcycle.glb`, `hatchback.glb`, `suv.glb`, `bcll_bus.glb`
- `buildings/` — Bhopal commercial, Boat Club, residential kits
- `vegetation/` — Neem, Banyan, Peepal, Gulmohar, Palm alpha-cutout trees
- `characters/` — Rigged pedestrian & driver `.glb` models
- `roads/`, `textures/`, `environment/`, `audio/`

## Currently Loaded Assets

- **`characters/hero-character.glb`** — Rigged `Soldier.glb` humanoid (`Idle`, `Walk`, `Run` skeletal animations) from Three.js examples (MIT License).
- **`vehicles/ferrari.glb` & `vehicles/ferrari_ao.png`** — Imported from `https://github.com/shliamin/JS-3D-Car` (Three.js `webgl_materials_car` Ferrari 458 Italia example model).
- **`draco/gltf/*`** — Google Draco glTF decoder bundled from `https://github.com/shliamin/JS-3D-Car` (Apache-2.0 License).
- All remaining geometry, textures, & audio are **100% original procedural Three.js / Web Audio assets**. Geographic reference coordinates © OpenStreetMap contributors (ODbL 1.0). Weather data powered by Open-Meteo.
