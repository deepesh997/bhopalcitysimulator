// Bhopal City Simulator — Complete Realism Upgrade (Web Edition).
// Preserves all existing progress, missions, Raju + 7 residents, human walking mode,
// solid colliders, bilingual EN/HI, and touch controls while adding:
// - Real Bhopal IST TimeService (Asia/Kolkata, UTC+5:30) + dynamic solar angle
// - Live Open-Meteo WeatherService (cached 12 min, honest LIVE/CACHED/FALLBACK/SIM label)
// - 3D Rain particle system + progressive wet-road traction & reflections
// - A* Road-Graph GPS routing + Full-Screen searchable map (M key)
// - 5 Camera modes (Chase, Driver, Dashboard, Rear, Orbit — C key)
// - Procedural Web Audio (engine hum, horn, rainfall ambience)
// - Instrument cluster (Speed, Gear, Fuel gauge, Headlight & Rain indicators)
// - Graphics Quality selector (Low / Medium / High)

import * as THREE from "three";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { CONFIG, STOPS, loadProfile, saveProfile } from "./config.js?v=big1";
import { buildWorld, buildAutoRickshaw, buildNpcVehicle, buildPassengerNpc, buildPlayerCharacter, buildUserAvatar, setAvatarLabel, buildMotuCharacter, buildPatluCharacter } from "./world.js?v=mp1";
import { buildBigBhopalExtension } from "./bigBhopalExtension.js?v=big2";
import { buildExpandedBhopalLandmarks } from "./bhopalLandmarks.js";
import { buildBhopalRoadDetails } from "./bhopalRoadDetails.js?v=env3";
import { buildBhopalVegetation } from "./bhopalVegetation.js?v=env3";
import { buildBhopalIndianProps } from "./bhopalIndianProps.js?v=env3";
import { initAssetLoaders } from "./assetLoader.js?v=env2";
import { WorldManager } from "./managers/WorldManager.js?v=map2";
import { PhysicsManager } from "./managers/PhysicsManager.js";
import { RoadManager } from "./managers/RoadManager.js?v=map2";
import { SaveManager } from "./managers/SaveManager.js";
import { EconomyManager } from "./managers/EconomyManager.js";
import { TimeManager } from "./managers/TimeManager.js";
import { WeatherManager } from "./managers/WeatherManager.js";
import { AudioManager } from "./managers/AudioManager.js?v=sp1";
import { PerformanceManager } from "./managers/PerformanceManager.js?v=perf1";
import { TirriVehicle } from "./managers/TirriVehicle.js";
import { VehicleManager } from "./managers/VehicleManager.js";
import { TrafficManager } from "./managers/TrafficManager.js?v=ai2";
import { PedestrianManager } from "./managers/PedestrianManager.js?v=ai2";
import { PassengerManager } from "./managers/PassengerManager.js";
import { CAMERA_MODES as MANAGER_CAMERA_MODES, CameraManager } from "./managers/CameraManager.js?v=p0";
import { NavigationManager } from "./managers/NavigationManager.js?v=map2";
import { MissionManager } from "./managers/MissionManager.js";
import { EffectsManager } from "./managers/EffectsManager.js?v=fx1";
import { UIManager } from "./managers/UIManager.js";
import { LightingManager } from "./managers/LightingManager.js";
import { EnvironmentManager } from "./managers/EnvironmentManager.js?v=skyfix1";
import { createGodRaysPass, updateGodRaysPass } from "./managers/GodRaysPass.js";
import { createCinematicPass, updateCinematicPass } from "./managers/CinematicPass.js?v=cam5";
import { buildBhopalStreetEnhancements } from "./bhopalStreetDetail.js?v=ma1";
import { buildCarvedMandir, buildFloatingLakeFlowers } from "./mandirWaterArt.js?v=art1";
import { buildOsmBhopalCity } from "./osmCityBuilder.js?v=kit1";
import { createTextTexture } from "./textures.js?v=env2";
import { MultiplayerService } from "./multiplayerService.js?v=motu2";
import { TimeService } from "./timeService.js?v=env2";
import { WeatherService } from "./weatherService.js?v=env2";
import { AudioService } from "./audioService.js?v=kit1";
import { SpeechService } from "./speechService.js?v=motu2";
import { OpenFreeMapService } from "./openFreeMapService.js?v=osm1";
import { ROAD_NODES, ROAD_EDGES, MAP_POIS, computeRoute } from "./roadGraph.js?v=map2";
import { KOLAR_NODES, KOLAR_EDGES, KOLAR_STOPS, KOLAR_POIS, computeKolarRoute } from "./kolarRoadGraph.js";
import { buildKolarWorld } from "./kolarMap.js";
import { VEHICLE_SPECS, getVehicleSpec, buildVehicleMesh } from "./vehicles.js?v=p0";
import { solveTwoBoneIK, applyWalkGait } from "./ikSolver.js";
import { CharacterController } from "./CharacterController.js?v=char4";
import { attachRocketboxHuman, ROCKETBOX_CAST } from "./rocketboxPeople.js?v=walk1";
import { U as KIT_U, lightSigns as kitLightSigns } from "./kit3d/kit.js";
import { buildKitStreetLife } from "./kit3d/streetFoodAndHouses.js?v=kit4";
import { buildKitShopsAndTowers } from "./kit3d/shopsAndTowers.js?v=kit5";
import { Bits } from "./kit3d/fx.js?v=kit5";
import { Skids } from "./kit3d/skids.js?v=kit5";
import { createFireworksSystem, getNewYearCountdownIST, openWhatsAppShare, nativeOrCopyShare, buildBhopalNewYearDecor } from "./newYear2027.js?v=ny2027b";
import { BHOPAL_MISSIONS } from "./missions.js?v=msn1";

// --- Services ---
const profile = loadProfile();
const timeService = new TimeService();
const weatherService = new WeatherService();
const audioService = new AudioService();
const speechService = new SpeechService();
const openFreeMap = new OpenFreeMapService();

// --- Core State ---
let started = false;
let fuel = 92; // Virtual fuel percentage (refills cleanly near Boat Club)
let customWaypoint = null;

let currentVehicleId = "auto";
let currentSpec = getVehicleSpec("auto");

const vehicle = {
  // Spawn cleanly in the Indian left-hand eastbound lane of VIP Road (clear of center line & median!)
  x: -28,
  z: 8.6,
  heading: -Math.PI / 2,
  speed: 0,
  lean: 0,
  pitch: 0,
};

let playerMode = "driving"; // "driving" | "walking"
let jumpQueued = false;

const CAMERA_MODES = ["CHASE", "DRIVER", "DASH", "REAR", "ORBIT"];
let camModeIdx = 0;
let camHeading = -Math.PI / 2;
const camLookTarget = new THREE.Vector3();

let mission = null;
const keys = new Set();
const touch = { left: false, right: false, gas: false, brake: false };
let toastTimer = null;

// --- DOM Refs ---
const $ = (id) => document.getElementById(id);
const canvas = $("game-canvas");
const startOverlay = $("start-overlay");
const playBtn = $("play-btn");
const playerNameInput = $("player-name-input");
const nameError = $("name-error");
const walletCard = $("wallet-card");
const cashDisplay = $("cash-display");
const metaDisplay = $("meta-display");
const playersDisplay = $("players-display");
const gpsCard = $("gps-card");
const gpsArrow = $("gps-arrow");
const gpsTitle = $("gps-title");
const gpsDist = $("gps-dist");
const minimapWrap = $("minimap-wrap");
const minimap = $("minimap");
const mmCtx = minimap.getContext("2d");
const ofmMiniEl = $("ofm-minimap");
const ofmMiniArrow = $("ofm-mini-arrow");
const ofmFullEl = $("ofm-full-map");
const istClock = $("ist-clock");
const weatherBadge = $("weather-badge");
const mapBtn = $("map-btn");
const chatBtn = $("chat-btn");
const chatPanel = $("chat-panel");
const chatCloseBtn = $("chat-close-btn");
const voiceBtn = $("voice-btn");
const chatMessages = $("chat-messages");
const chatForm = $("chat-form");
const chatInput = $("chat-input");
const districtOsmBtn = $("district-osm-btn");
const districtVipBtn = $("district-vip-btn");
const districtKolarBtn = $("district-kolar-btn");
const musicBtn = $("music-btn");
const radioMini = $("radio-mini");
const radioStationEl = $("radio-station");
const radioTitleEl = $("radio-title");
const radioPlayBtn = $("radio-play-btn");
const radioNextBtn = $("radio-next-btn");
const radioStationBtn = $("radio-station-btn");
const rotateBtn = $("rotate-btn");
const musicVol = $("music-vol");
const timeBtn = $("time-btn");
const weatherBtn = $("weather-btn");
const langBtn = $("lang-btn");
const settingsBtn = $("settings-btn");
const nyBtn = $("ny-btn");
const nyModal = $("ny-modal");
const nyCloseBtn = $("ny-close-btn");
const nyCountdownEl = $("ny-countdown");
const nyPreviewText = $("ny-preview-text");
const nyWhatsappBtn = $("ny-whatsapp-btn");
const nyCopyBtn = $("ny-copy-btn");
const nyFwBtn = $("ny-fw-btn");
const missionsBtn = $("missions-btn");
const missionsModal = $("missions-modal");
const missionsCloseBtn = $("missions-close-btn");
const missionsListEl = $("missions-list");
const walkActions = $("walk-actions");
const walkRunBtn = $("walk-run-btn");
const walkJumpBtn = $("walk-jump-btn");
const walkCrouchBtn = $("walk-crouch-btn");
let walkRunActive = false;
let walkCrouchActive = false;
const toastEl = $("toast");
const jobBar = $("job-bar");
const jobText = $("job-text");
const jobBtn = $("job-btn");
const garageBtn = $("garage-btn");
const garageModal = $("garage-modal");
const garageCloseBtn = $("garage-close-btn");
const vehicleGrid = $("vehicle-grid");
const camBtn = $("cam-btn");
const modeBtn = $("mode-btn");
const hornBtn = $("horn-btn");
const touchControls = $("touch-controls");
const steerWheelWrap = $("steer-wheel-wrap");
const steerWheelSvg = $("steer-wheel");
const WHEEL_VEHICLES = new Set(["auto", "tirrii", "scooter", "bike", "hatchback", "suv", "bus", "ferrari"]);
const MAX_WHEEL_DEG = 110;
let wheelActiveDrag = false;
let wheelPointerId = null;
let wheelLastAngle = 0;
let wheelAngleDeg = 0; // Negative = left/CCW, positive = right/CW
let wheelSteer = 0;    // Analog [-1..1]: +1 = left, -1 = right
const speedPill = $("speed-pill");
const speedVal = $("speed-val");
const speedUnit = $("speed-unit");
const gearVal = $("gear-val");
const fuelFill = $("fuel-fill");
const lampInd = $("lamp-ind");
const rainInd = $("rain-ind");
const camInd = $("cam-ind");
const roadNameInd = $("road-name-ind");
const mapModal = $("map-modal");
const mapCloseBtn = $("map-close-btn");
const fullMap = $("full-map");
const fmCtx = fullMap.getContext("2d");
const mapSearch = $("map-search");
const poiList = $("poi-list");
const settingsModal = $("settings-modal");
const settingsCloseBtn = $("settings-close-btn");
const gfxSelect = $("gfx-select");
const audioToggle = $("audio-toggle");
const resetBtn = $("reset-btn");
const camShakeToggle = $("cam-shake-toggle");
const headBobToggle = $("head-bob-toggle");
const dynFovToggle = $("dyn-fov-toggle");
const motionBlurToggle = $("motion-blur-toggle");
const dofToggle = $("dof-toggle");
const weatherDetail = $("weather-detail");
const perfDetail = $("perf-detail");

// --- UI Helpers ---
const formatINR = (n) => "₹" + Math.floor(n).toLocaleString("en-IN");
const fmtBi = (en, hi) => (profile.language === "en" ? en : profile.language === "hi" ? hi : `${en}<br/><span>${hi}</span>`);
const fmtBiText = (en, hi) => (profile.language === "en" ? en : profile.language === "hi" ? hi : `${en} • ${hi}`);

function showToast(kind, en, hi) {
  toastEl.className = `toast ${kind}`;
  toastEl.textContent = fmtBiText(en, hi);
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.add("hidden"), 3200);
}

function updateProfileUI() {
  cashDisplay.textContent = formatINR(profile.cash);
  const rideWord = profile.completedRides === 1 ? "ride" : "rides";
  metaDisplay.textContent = `Lv.${profile.level} • ${profile.completedRides} ${rideWord}`;
  if (playersDisplay) {
    const liveCount = multiplayer.getConnectedCount();
    const labelName = profile.playerName || "You";
    playersDisplay.textContent = liveCount > 1
      ? `👥 ${liveCount} Live Players • ${cityPlayers.length} Residents`
      : `👥 1 You (${labelName}) • ${cityPlayers.length} Residents`;
  }
}

function updateJobUI() {
  if (!mission) {
    jobText.innerHTML = fmtBi("Tap Start Fare for a passenger", "सवारी लेने के लिए क्लिक करें");
    jobBtn.innerHTML = fmtBi("Start Fare", "सवारी लें");
    jobBtn.classList.remove("btn-cancel");
  } else if (mission.stage === "pickup") {
    jobText.innerHTML = `₹${mission.fare} • ${fmtBi(mission.pickup.nameEn, mission.pickup.nameHi)}`;
    jobBtn.innerHTML = fmtBi("Cancel", "रद्द करें");
    jobBtn.classList.add("btn-cancel");
  } else {
    jobText.innerHTML = `₹${mission.fare} • ${fmtBi(mission.dropoff.nameEn, mission.dropoff.nameHi)}`;
    jobBtn.innerHTML = fmtBi("Cancel", "रद्द करें");
    jobBtn.classList.add("btn-cancel");
  }
}

function updateModeUI() {
  if (playerMode === "driving") {
    modeBtn.innerHTML = fmtBi("Exit", "उतरें");
    hornBtn.classList.remove("hidden");
    speedUnit.textContent = "km/h";
  } else {
    modeBtn.innerHTML = fmtBi("Drive", "बैठें");
    hornBtn.classList.add("hidden");
    speedUnit.textContent = "";
  }
}

// --- Three.js Setup ---
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
renderer.info.autoReset = false;
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.02;
renderer.outputColorSpace = THREE.SRGBColorSpace;
initAssetLoaders(renderer);

const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2(0xd9e8f5, 0.0016);

// PMREM Environment Map (threejs-lighting & threejs-materials: crisp metallic & paint reflections)
const pmrem = new THREE.PMREMGenerator(renderer);
const envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
scene.environment = envRT.texture;
scene.environmentIntensity = 0.55;

const camera = new THREE.PerspectiveCamera(58, window.innerWidth / window.innerHeight, 0.4, 980);

// Selective Post-Processing Pipeline (threejs-postprocessing: single tone-mapping boundary via OutputPass)
let useComposer = true;
const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
const godRaysPass = createGodRaysPass();
composer.addPass(godRaysPass);
const bloomPass = new UnrealBloomPass(
  new THREE.Vector2(window.innerWidth, window.innerHeight),
  0.22, // Subtle cinematic strength (no washed-out glare)
  0.35, // Tight soft halo
  0.94  // Selective threshold: only headlights, streetlamps, signals & sun glint bloom
);
composer.addPass(bloomPass);
const cinematicPass = createCinematicPass();
composer.addPass(cinematicPass);
composer.addPass(new OutputPass());

const hemi = new THREE.HemisphereLight(0xffe8c8, 0x4b4235, 1.05);
scene.add(hemi);
const sun = new THREE.DirectionalLight(0xffe7ba, 1.85);
sun.position.set(-120, 110, -140);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.bias = -0.0004;
sun.shadow.normalBias = 0.04;
sun.shadow.camera.near = 20;
sun.shadow.camera.far = 480;
const sd = 175;
sun.shadow.camera.left = -sd;
sun.shadow.camera.right = sd;
sun.shadow.camera.top = sd;
sun.shadow.camera.bottom = -sd;
scene.add(sun);
scene.add(sun.target);

const { lake, waterTex, waterMat, skyDome, sunDisc, lampBulbs, lampLights, lampCones, coneMat, boats, signals, colliders, clouds } = buildWorld(scene);
const worldManager = new WorldManager(scene);
const physicsManager = new PhysicsManager(48);
const roadManager = new RoadManager();
const navigationManager = new NavigationManager(roadManager, scene);
const saveManager = new SaveManager();
const economyManager = new EconomyManager(saveManager);
const timeManager = new TimeManager(timeService);
const weatherManager = new WeatherManager(weatherService);
const audioManager = new AudioManager();
const performanceManager = new PerformanceManager(renderer, camera);
const tirriVehicle = new TirriVehicle();
const vehicleManager = new VehicleManager();
const trafficManager = new TrafficManager();
const pedestrianManager = new PedestrianManager();
const passengerManager = new PassengerManager(economyManager, roadManager);
const cameraManager = new CameraManager(camera, physicsManager);
const missionManager = new MissionManager(economyManager);
const uiManager = new UIManager(profile);
const lightingManager = new LightingManager({ renderer, scene, sun, hemi, sunDisc, bloomPass, godRaysPass, lampBulbs, lampLights, coneMat });

buildBigBhopalExtension(scene, colliders);
buildExpandedBhopalLandmarks(scene, colliders, worldManager);
const { roadBumps } = buildBhopalRoadDetails(scene, colliders, worldManager);
const bhopalVegetation = buildBhopalVegetation(scene);
buildBhopalIndianProps(scene, worldManager);
physicsManager.setColliders(colliders);
const streetEnhancements = buildBhopalStreetEnhancements(scene, colliders);
physicsManager.setColliders(colliders);
buildKitStreetLife(scene);
buildKitShopsAndTowers(scene);
buildBhopalNewYearDecor(scene);
const fireworks2027 = createFireworksSystem(scene);
const kitBits = new Bits(scene, 420);
const kitSkids = new Skids(scene, 700);
const carvedMandir = buildCarvedMandir(34, 42, colliders);
physicsManager.setColliders(colliders);
scene.add(carvedMandir.group);
const environmentManager = new EnvironmentManager({
  scene,
  skyDome,
  waterMat,
  roadMeshes: [],
  timeManager,
  weatherManager,
  lightingManager,
});
const effectsManager = new EffectsManager(scene, { kitBits, kitSkids, fireworks: fireworks2027 });
window.__bhopalManagers = {
  worldManager,
  physicsManager,
  roadManager,
  navigationManager,
  saveManager,
  economyManager,
  timeManager,
  weatherManager,
  audioManager,
  performanceManager,
  tirriVehicle,
  vehicleManager,
  trafficManager,
  pedestrianManager,
  passengerManager,
  cameraManager,
  missionManager,
  effectsManager,
  uiManager,
  lightingManager,
  environmentManager,
};
const lakeFlowers = buildFloatingLakeFlowers();
scene.add(lakeFlowers.group);
// Snapshot Upper Lake / VIP Road + Big Bhopal extension (keeping shared skyDome, sunDisc, lights & clouds visible in both districts!)
const cloudSet = new Set(clouds || []);
const vipWorldObjects = scene.children.filter(
  (c) => c !== hemi && c !== sun && c !== skyDome && c !== sunDisc && !cloudSet.has(c)
);
const kolarWorld = buildKolarWorld();
kolarWorld.group.visible = false;
scene.add(kolarWorld.group);

const osmColliders = [];
let osmCity = null;
let activeDistrict = "vip";

const activeStops = () => (activeDistrict === "kolar" ? KOLAR_STOPS : STOPS);
const activePois = () => (activeDistrict === "kolar" ? KOLAR_POIS : MAP_POIS);
const activeColliders = () => (activeDistrict === "kolar" ? kolarWorld.colliders : activeDistrict === "osm" ? osmColliders : colliders);
const activeRoute = (fx, fz, tx, tz) => (activeDistrict === "kolar" ? computeKolarRoute(fx, fz, tx, tz) : computeRoute(fx, fz, tx, tz, currentVehicleId));

function switchDistrict(district) {
  if (district !== "vip" && district !== "kolar" && district !== "osm") return;
  if (district === "osm" && !osmCity) return;
  activeDistrict = district;
  const isKolar = district === "kolar";
  const isOsm = district === "osm";
  for (const obj of vipWorldObjects) obj.visible = !isKolar && !isOsm;
  kolarWorld.group.visible = isKolar;
  if (osmCity) osmCity.group.visible = isOsm;
  districtOsmBtn?.classList.toggle("active", isOsm);
  districtVipBtn?.classList.toggle("active", !isKolar && !isOsm);
  districtKolarBtn?.classList.toggle("active", isKolar);

  if (mission) {
    showToast("info", `Active fare preserved (₹${mission.fare})`, `सक्रिय सवारी सुरक्षित है (₹${mission.fare})`);
  }
  updateBeaconVisual();
  updateJobUI();
  renderPoiList(mapSearch?.value || "");

  if (isOsm && osmCity) {
    const sp = osmCity.vipSpawn;
    vehicle.x = sp.x; vehicle.z = sp.z; vehicle.heading = sp.heading; vehicle.speed = 0;
    human.x = sp.x + 4; human.z = sp.z + 4; human.heading = sp.heading;
    // Place Bhopal residents around spawn so you see them walking & gesturing immediately
    cityPlayers.forEach((p, idx) => {
      const ang = (idx / cityPlayers.length) * Math.PI * 2;
      p.x = sp.x + Math.cos(ang) * (16 + (idx % 3) * 8);
      p.z = sp.z + Math.sin(ang) * (16 + (idx % 3) * 8);
      p.targetX = sp.x + Math.cos(ang + 1.2) * 24;
      p.targetZ = sp.z + Math.sin(ang + 1.2) * 24;
    });
    showToast("success", `Real Bhopal (OSM): ${osmCity.roadCount} roads & ${osmCity.buildingCount} buildings!`, `असली भोपाल (OSM) मैप लोड हो गया!`);
  } else if (isKolar) {
    vehicle.x = -6.5; vehicle.z = 12; vehicle.heading = 0; vehicle.speed = 0;
    human.x = -14.5; human.z = 12; human.heading = 0;
    showToast("success", "Welcome to Kolar Road, Bhopal!", "कोलार रोड, भोपाल में स्वागत है!");
  } else {
    vehicle.x = -28; vehicle.z = 8.6; vehicle.heading = -Math.PI / 2; vehicle.speed = 0;
    human.x = -28; human.z = 4.2; human.heading = -Math.PI / 2;
    showToast("success", "Returned to VIP Waterfront • Boat Club", "वीआईपी रोड • बोट क्लब पर वापस!");
  }
  applyEnvironment();
}
districtOsmBtn?.addEventListener("click", () => switchDistrict("osm"));
districtVipBtn?.addEventListener("click", () => switchDistrict("vip"));
districtKolarBtn?.addEventListener("click", () => switchDistrict("kolar"));

// Load Real OpenStreetMap Bhopal City (398 curved roads + 1,810 extruded buildings) & activate 1:1 with OpenFreeMap!
buildOsmBhopalCity(scene, osmColliders)
  .then((city) => {
    osmCity = city;
    switchDistrict("osm");
  })
  .catch((err) => {
    console.warn("OSM city fallback to VIP Waterfront:", err);
  });
let autoMesh = buildVehicleMesh("auto", buildAutoRickshaw);
scene.add(autoMesh);

function switchVehicle(id) {
  const spec = getVehicleSpec(id);
  currentVehicleId = spec.id;
  currentSpec = spec;
  scene.remove(autoMesh);
  autoMesh = buildVehicleMesh(spec.id, buildAutoRickshaw);
  autoMesh.position.set(vehicle.x, 0.3, vehicle.z);
  autoMesh.rotation.y = vehicle.heading;
  scene.add(autoMesh);
  attachRiderToVehicle(spec.id, autoMesh);
  syncSeatedPassenger();
  vehicle.speed = 0;
  vehicle.lean = 0;
  garageModal.classList.add("hidden");
  applyEnvironment();
  renderGarage();
  syncTouchVisibility();
  showToast("success", `Switched to ${spec.nameEn} (${spec.plate})`, `${spec.nameHi} तैयार है!`);
}

function renderGarage() {
  vehicleGrid.innerHTML = "";
  for (const spec of VEHICLE_SPECS) {
    const active = spec.id === currentVehicleId;
    const btn = document.createElement("button");
    btn.className = "poi-item";
    if (active) btn.style.borderColor = "#f59e0b";
    const maxKmh = Math.round(spec.maxSpeed * spec.speedScale);
    btn.innerHTML = `<strong>${spec.nameEn} • ${spec.nameHi}</strong>${active ? " ✓ Active" : ""}<small>${spec.badge} • Max ~${maxKmh} km/h • ${spec.plate}</small>`;
    btn.addEventListener("click", () => switchVehicle(spec.id));
    vehicleGrid.appendChild(btn);
  }
}
renderGarage();

// Collect asphalt road meshes for progressive rain darkening / wet sheen
const roadMeshes = [];
scene.traverse((obj) => {
  if (obj.isMesh && obj.position.y > 0.1 && obj.position.y < 0.22 && obj.geometry?.parameters?.height === 0.3) {
    roadMeshes.push(obj);
  }
});

// --- 3D Rain Particle System ---
const RAIN_COUNT = 850;
const rainGeo = new THREE.BufferGeometry();
const rainPos = new Float32Array(RAIN_COUNT * 3);
for (let i = 0; i < RAIN_COUNT; i++) {
  rainPos[i * 3] = (Math.random() - 0.5) * 140;
  rainPos[i * 3 + 1] = Math.random() * 55;
  rainPos[i * 3 + 2] = (Math.random() - 0.5) * 140;
}
rainGeo.setAttribute("position", new THREE.BufferAttribute(rainPos, 3));
const rainMat = new THREE.PointsMaterial({ color: 0xdbeafe, size: 0.42, transparent: true, opacity: 0.55 });
const rainSystem = new THREE.Points(rainGeo, rainMat);
rainSystem.visible = false;
scene.add(rainSystem);

// --- Real-Time Live Players (other tabs/windows visible in 3D with their entered name & vehicle) ---
const remotePlayers = new Map(); // id -> { group, avatar, vehicleMesh, vehicleId, mode, x, z, heading }

function buildRemoteNameBadge(name) {
  const tex = createTextTexture(name, "LIVE PLAYER", "#065f46", "#ecfdf5", 256, 84);
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, opacity: 0.96, depthTest: false });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(2.4, 0.78, 1);
  sprite.renderOrder = 20;
  return sprite;
}

function syncRemotePlayerVisual(peer) {
  let rec = remotePlayers.get(peer.id);
  if (!rec) {
    const group = new THREE.Group();
    const avatar = buildPlayerCharacter(peer.name, "Live", 0x10b981, 0x0f172a, "#047857");
    const badge = buildRemoteNameBadge(peer.name);
    badge.position.set(0, 5.1, 0);
    group.add(avatar);
    group.add(badge);
    group.position.set(peer.x, 0.3, peer.z);
    scene.add(group);
    rec = { group, avatar, badge, vehicleMesh: null, vehicleId: null, mode: peer.mode, name: peer.name, x: peer.x, z: peer.z, heading: peer.heading };
    remotePlayers.set(peer.id, rec);
  }
  if (rec.name !== peer.name) {
    rec.name = peer.name;
    const oldMap = rec.badge.material.map;
    rec.badge.material.map = createTextTexture(peer.name, "LIVE PLAYER", "#065f46", "#ecfdf5", 256, 84);
    rec.badge.material.needsUpdate = true;
    oldMap?.dispose?.();
  }
  if (peer.mode === "driving") {
    rec.avatar.visible = false;
    rec.badge.position.set(0, 5.3, 0);
    if (rec.vehicleId !== peer.vehicleId) {
      if (rec.vehicleMesh) rec.group.remove(rec.vehicleMesh);
      rec.vehicleMesh = buildVehicleMesh(peer.vehicleId, buildAutoRickshaw);
      rec.vehicleId = peer.vehicleId;
      rec.group.add(rec.vehicleMesh);
    }
    rec.vehicleMesh.visible = true;
  } else {
    if (rec.vehicleMesh) rec.vehicleMesh.visible = false;
    rec.avatar.visible = true;
    rec.badge.position.set(0, 4.9, 0);
  }
}

function removeRemotePlayer(peerId) {
  const rec = remotePlayers.get(peerId);
  if (!rec) return;
  scene.remove(rec.group);
  remotePlayers.delete(peerId);
}

function appendChatMessage(name, text, kind = "peer") {
  if (!chatMessages) return;
  const row = document.createElement("div");
  row.className = `chat-msg ${kind}`;
  const b = document.createElement("b");
  b.textContent = `${name}:`;
  const span = document.createElement("span");
  span.textContent = text;
  row.appendChild(b);
  row.appendChild(span);
  chatMessages.appendChild(row);
  while (chatMessages.children.length > 40) chatMessages.removeChild(chatMessages.firstChild);
  chatMessages.scrollTop = chatMessages.scrollHeight;
  if (kind === "peer" && chatPanel?.classList.contains("hidden")) {
    chatBtn?.classList.add("has-unread");
  }
}

function toggleChatPanel(forceOpen) {
  if (!chatPanel) return;
  const shouldOpen = typeof forceOpen === "boolean" ? forceOpen : chatPanel.classList.contains("hidden");
  chatPanel.classList.toggle("hidden", !shouldOpen);
  if (shouldOpen) {
    chatBtn?.classList.remove("has-unread");
    chatInput?.focus();
  }
}

chatBtn?.addEventListener("click", () => toggleChatPanel());
chatCloseBtn?.addEventListener("click", () => toggleChatPanel(false));
voiceBtn?.addEventListener("click", () => {
  speechService.setEnabled(!speechService.enabled);
  voiceBtn.textContent = speechService.enabled ? "🔊" : "🔇";
  showToast("info", speechService.enabled ? "Voice speech ON" : "Voice speech OFF", speechService.enabled ? "आवाज़ चालू है" : "आवाज़ बंद है");
});
chatForm?.addEventListener("submit", (e) => {
  e.preventDefault();
  const text = (chatInput?.value || "").trim();
  if (!text) return;
  const sent = multiplayer.sendChat(text);
  if (sent) appendChatMessage(sent.name, sent.text, "self");
  if (chatInput) chatInput.value = "";
});
document.querySelectorAll(".chat-chip").forEach((chip) => {
  chip.addEventListener("click", () => {
    const msg = chip.dataset.msg;
    if (!msg) return;
    const sent = multiplayer.sendChat(msg);
    if (sent) appendChatMessage(sent.name, sent.text, "self");
  });
});

const multiplayer = new MultiplayerService({
  onJoin: (peer) => {
    syncRemotePlayerVisual(peer);
    if (started) {
      appendChatMessage("System", `${peer.name} joined Bhopal`, "toon");
      showToast("success", `${peer.name} joined Bhopal!`, `${peer.name} भोपाल में शामिल हुए!`);
    }
  },
  onLeave: (peer) => {
    removeRemotePlayer(peer.id);
    if (started) {
      appendChatMessage("System", `${peer.name} left`, "toon");
      showToast("info", `${peer.name} left`, `${peer.name} चले गए`);
    }
  },
  onPeersChange: () => updateProfileUI(),
  onChat: (msg) => {
    appendChatMessage(msg.name, msg.text, "peer");
    speechService.speak(`${msg.name} says ${msg.text}`, { role: "peer" });
    if (started && chatPanel?.classList.contains("hidden")) {
      showToast("info", `${msg.name}: ${msg.text}`, `${msg.name}: ${msg.text}`);
    }
  },
});

// --- Upper Lake Swimming Ripple Ring ---
let isSwimming = false;
let wasSwimming = false;
const swimRipple = new THREE.Mesh(
  new THREE.RingGeometry(0.95, 1.45, 24),
  new THREE.MeshBasicMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.72, side: THREE.DoubleSide })
);
swimRipple.rotation.x = -Math.PI / 2;
swimRipple.position.y = -0.35;
swimRipple.visible = false;
scene.add(swimRipple);

// --- Motu & Patlu gentle wave + proximity iconic dialogue triggers ---
const MOTU_LINES = [
  ["Motu: Khali pet mere dimaag ki batti nahi jalti!", "मोटू: खाली पेट मेरे दिमाग की बत्ती नहीं जलती!"],
  ["Motu: Patlu, mujhe garam-garam samosa chahiye!", "मोटू: पतलू, मुझे गरम-गरम समोसा चाहिए!"],
  ["Motu: Chalo Bhopal ke Chai-Samosa stall pe chalte hain!", "मोटू: चलो भोपाल के चाय-समोसा स्टॉल पे चलते हैं!"],
];
const PATLU_LINES = [
  ["Patlu: Ek idea aaya hai! Pehle samosa, phir Bhopal ghoomte hain!", "पतलू: एक आइडिया आया है! पहले समोसा, फिर भोपाल घूमते हैं!"],
  ["Patlu: Motu, sabar rakho! Dimaag ki batti abhi jalne wali hai!", "पतलू: मोटू, सबर रखो! दिमाग की बत्ती अभी जलने वाली है!"],
  ["Patlu: Kolar Road ke samose bhi zabardast hain, Motu!", "पतलू: कोलार रोड के समोसे भी ज़बरदस्त हैं, मोटू!"],
];

const motuVip = buildMotuCharacter();
motuVip.position.set(-24, 0.3, 3.0);
scene.add(motuVip);
const patluVip = buildPatluCharacter();
patluVip.position.set(-19.5, 0.3, 3.0);
scene.add(patluVip);
vipWorldObjects.push(motuVip, patluVip);

const motuKolar = buildMotuCharacter();
motuKolar.position.set(-14.2, 0.3, 2.0);
kolarWorld.group.add(motuKolar);
const patluKolar = buildPatluCharacter();
patluKolar.position.set(-14.2, 0.3, 6.2);
kolarWorld.group.add(patluKolar);

const toonPairs = [
  { district: "vip",   mesh: motuVip,   x: -24,   z: 3.0, name: "Motu",  lines: MOTU_LINES,  idx: 0, lastSaid: 0 },
  { district: "vip",   mesh: patluVip,  x: -19.5, z: 3.0, name: "Patlu", lines: PATLU_LINES, idx: 0, lastSaid: 0 },
  { district: "kolar", mesh: motuKolar, x: -14.2, z: 2.0, name: "Motu",  lines: MOTU_LINES,  idx: 0, lastSaid: 0 },
  { district: "kolar", mesh: patluKolar,x: -14.2, z: 6.2, name: "Patlu", lines: PATLU_LINES, idx: 0, lastSaid: 0 },
];
let lastToonDialogueAt = 0;

// --- Player's rigged Indian male character ("Deepesh • दीपेश") via public/models/characters/player.glb ---
const playerMesh = buildUserAvatar();
const characterCtrl = new CharacterController(playerMesh);
characterCtrl.tryLoadGlb("./public/models/characters/player.glb");
const human = characterCtrl; // Keep compatible x/z/heading reference across GPS, minimap & greetings
characterCtrl.root.visible = false;
scene.add(characterCtrl.root);

// Mounted rider clone clearly visible riding/driving ALL vehicles!
const riderMesh = buildUserAvatar();
const riderRocketbox = attachRocketboxHuman(riderMesh, "arjun", { scale: 1.48, hideShadow: true, initialClip: "sit" });
// Hide contact shadow & name tag while seated inside/on a vehicle for crisp look
if (riderMesh.children[0]) riderMesh.children[0].visible = false;
const riderSprite = riderMesh.children.find((c) => c.isSprite);
if (riderSprite) riderSprite.visible = false;

// Pre-fill saved player name on start overlay & sync avatar labels
if (playerNameInput && profile.playerName) {
  playerNameInput.value = profile.playerName;
  const hiLabel = profile.playerName.toLowerCase() === "deepesh" ? "दीपेश" : "You • आप";
  setAvatarLabel(playerMesh, profile.playerName, hiLabel);
  setAvatarLabel(riderMesh, profile.playerName, hiLabel);
}

const RIDER_MOUNTS = {
  auto:      { x: 0,    y: 0.45, z: -0.45, scale: 0.64, grip: [-0.6, 1.85, -1.16] },
  tirrii:    { x: 0,    y: 0.72, z: -0.45, scale: 0.86, grip: [-0.68, 2.75, -1.35] },
  scooter:   { x: 0,    y: 0.72, z: 0.42,  scale: 0.88, grip: [-0.66, 2.55, -0.92] },
  bike:      { x: 0,    y: 0.76, z: 0.25,  scale: 0.88, grip: [-0.72, 2.48, -1.05] },
  hatchback: { x: 0.68, y: 0.35, z: 0.05,  scale: 0.56, grip: [-0.36, 1.55, -0.75] }, // Tucked inside roof!
  suv:       { x: 0.78, y: 0.56, z: -0.05, scale: 0.58, grip: [-0.38, 1.98, -0.9] },  // Tucked inside roof!
  bus:       { x: 1.05, y: 1.32, z: -4.15, scale: 0.82, grip: [-0.45, 2.55, -5.05] },
  ferrari:   { x: -0.58, y: 0.14, z: 0.15,  scale: 0.54, grip: [-0.58, 1.28, -0.68] }, // Matches Ferrari 458 LHD steering wheel
};

function attachRiderToVehicle(vehicleId, mesh) {
  const m = RIDER_MOUNTS[vehicleId] || RIDER_MOUNTS.auto;
  if (riderMesh.parent) riderMesh.parent.remove(riderMesh);
  riderMesh.scale.setScalar(m.scale);
  riderMesh.position.set(m.x, m.y, m.z);
  riderMesh.rotation.set(0, 0, 0);

  // Convert EXACT world-vehicle handlebar grip coordinates into riderMesh's local space!
  const localGripY = (m.grip[1] - m.y) / m.scale;
  const localGripZ = (m.grip[2] - m.z) / m.scale;
  const localGripX = Math.abs(m.grip[0]) / m.scale;

  const ud = riderMesh.userData;
  solveTwoBoneIK(ud.armL, ud.elbowL, new THREE.Vector3(-localGripX, localGripY, localGripZ), 0.54, 0.58, -1);
  solveTwoBoneIK(ud.armR, ud.elbowR, new THREE.Vector3(localGripX, localGripY, localGripZ), 0.54, 0.58, -1);
  solveTwoBoneIK(ud.legL, ud.kneeL, new THREE.Vector3(-0.24, 0.28, -0.58), 0.62, 0.62, 1);
  solveTwoBoneIK(ud.legR, ud.kneeR, new THREE.Vector3(0.24, 0.28, -0.58), 0.62, 0.62, 1);
  mesh.add(riderMesh);
}
attachRiderToVehicle("auto", autoMesh);

// --- Free-Roaming Bhopal Residents (strictly locked to separate sidewalks — NEVER cross active lanes!) ---
const NORTH_PROMENADE_WPS = [
  { x: -108, z: 2.8 }, { x: -78, z: 2.8 }, { x: -46, z: 2.8 },
  { x: -16, z: 2.8 },  { x: 18, z: 2.8 },  { x: 54, z: 2.8 },  { x: 96, z: 2.8 },
];
const SOUTH_SIDEWALK_WPS = [
  { x: -96, z: 36 }, { x: -64, z: 38 }, { x: 38, z: 36 }, { x: 74, z: 38 }, { x: 102, z: 36 },
];
const PLAYER_ROSTER = [
  { nameEn: "Raju",   nameHi: "राजू",   zone: "north", shirt: 0x06b6d4, pants: 0x1e3a8a, badge: "#0e7490", dot: "#22d3ee", x: -16, z: 2.8, speed: 5.0, greet: ["Raju: Arre bhai, Boat Club ka nazara dekho!", "राजू: अरे भाई, बोट क्लब का नज़ारा देखो!"] },
  { nameEn: "Priya",  nameHi: "प्रिया",  zone: "north", shirt: 0xec4899, pants: 0x1f2937, badge: "#be185d", dot: "#f472b6", x: 18,  z: 2.8, speed: 4.8, greet: ["Priya: Upper Lake breeze is lovely!", "प्रिया: बड़े तालाब की हवा बहुत प्यारी है!"] },
  { nameEn: "Neha",   nameHi: "नेहा",   zone: "north", shirt: 0xa855f7, pants: 0x1e293b, badge: "#7e22ce", dot: "#c084fc", x: -72, z: 2.8, speed: 4.6, greet: ["Neha: Lake View Cafe chalte hain!", "नेहा: लेक व्यू कैफे चलते हैं!"] },
  { nameEn: "Vikram", nameHi: "विक्रम", zone: "north", shirt: 0x10b981, pants: 0x0f172a, badge: "#047857", dot: "#34d399", x: 96,  z: 2.8, speed: 5.2, greet: ["Vikram: Bhaiya, New Market chaloge?", "विक्रम: भैया, न्यू मार्केट चलोगे?"] },
  { nameEn: "Aarav",  nameHi: "आरव",    zone: "north", shirt: 0x3b82f6, pants: 0x1e293b, badge: "#1d4ed8", dot: "#60a5fa", x: -46, z: 2.8, speed: 4.9, greet: ["Aarav: Welcome to VIP Road!", "आरव: वीआईपी रोड में स्वागत है!"] },
  { nameEn: "Kabir",  nameHi: "कबीर",   zone: "north", shirt: 0xef4444, pants: 0x111827, badge: "#b91c1c", dot: "#f87171", x: -102, z: 2.8, speed: 5.1, greet: ["Kabir: Bhopal vibes are unbeatable!", "कबीर: भोपाल की बात ही अलग है!"] },
  { nameEn: "Amit",   nameHi: "अमित",   zone: "south", shirt: 0xf59e0b, pants: 0x334155, badge: "#b45309", dot: "#fbbf24", x: 72,  z: 38,  speed: 5.2, greet: ["Amit: Poha Jalebi ready hai, aao!", "अमित: पोहा जलेबी तैयार है, आओ!"] },
  { nameEn: "Meera",  nameHi: "मीरा",   zone: "south", shirt: 0xf97316, pants: 0x374151, badge: "#c2410c", dot: "#fb923c", x: -64, z: 38,  speed: 4.6, greet: ["Meera: Boating karne chalein?", "मीरा: बोटिंग करने चलें?"] },
  // Extra Market & New Year 2027 Celebration Crowd
  { nameEn: "Rohan",  nameHi: "रोहन",   zone: "south", shirt: 0x38bdf8, pants: 0x1e293b, badge: "#0369a1", dot: "#38bdf8", x: -80, z: 42,  speed: 4.4, greet: ["Rohan: Happy New Year 2027! Chai peete hain!", "रोहन: नया साल मुबारक! चाय पीते हैं!"] },
  { nameEn: "Ananya", nameHi: "अनन्या", zone: "south", shirt: 0xf43f5e, pants: 0x111827, badge: "#be123c", dot: "#fb7185", x: -42, z: 41,  speed: 4.5, greet: ["Ananya: Pani Puri & Momos in the market!", "अनन्या: मार्केट में पानी पुरी और मोमोज़ खाएं!"] },
  { nameEn: "Zoya",   nameHi: "ज़ोया",   zone: "south", shirt: 0xa855f7, pants: 0x1e293b, badge: "#6b21a8", dot: "#c084fc", x: -12, z: 42,  speed: 4.7, greet: ["Zoya: Bhopal ki New Year decoration mast hai!", "ज़ोया: भोपाल की न्यू ईयर सजावट मस्त है!"] },
  { nameEn: "Siddharth", nameHi: "सिद्धार्थ", zone: "south", shirt: 0x22c55e, pants: 0x0f172a, badge: "#15803d", dot: "#4ade80", x: 22, z: 41, speed: 4.9, greet: ["Siddharth: 2027 countdown shuru hone wala hai!", "सिद्धार्थ: 2027 का काउंटडाउन शुरू होने वाला है!"] },
  { nameEn: "Kiran",  nameHi: "किरण",   zone: "north", shirt: 0xeab308, pants: 0x1e293b, badge: "#a16207", dot: "#facc15", x: 38,  z: 2.8, speed: 4.6, greet: ["Kiran: Upper Lake pe fireworks dekho!", "किरण: बड़े तालाब पर आतिशबाज़ी देखो!"] },
  { nameEn: "Pooja",  nameHi: "पूजा",   zone: "north", shirt: 0xec4899, pants: 0x1f2937, badge: "#be185d", dot: "#f472b6", x: 64,  z: 2.8, speed: 4.5, greet: ["Pooja: Boat Club Night Market ghoomte hain!", "पूजा: बोट क्लब नाइट मार्केट घूमते हैं!"] },
  { nameEn: "Dev",    nameHi: "देव",    zone: "north", shirt: 0x06b6d4, pants: 0x0f172a, badge: "#0e7490", dot: "#22d3ee", x: -28, z: 2.8, speed: 4.8, greet: ["Dev: Bhaiya, auto mein gaana tez karo!", "देव: भैया, ऑटो में गाना तेज़ करो!"] },
  { nameEn: "Ishaan", nameHi: "ईशान",  zone: "south", shirt: 0xf97316, pants: 0x1e293b, badge: "#c2410c", dot: "#fb923c", x: 52,  z: 42,  speed: 4.7, greet: ["Ishaan: Naya Saal Mubarak Bhopal!", "ईशान: नया साल मुबारक भोपाल!"] },
  { nameEn: "Varma",  nameHi: "वर्मा",   zone: "north", shirt: 0x0ea5e9, pants: 0x1e293b, badge: "#0369a1", dot: "#38bdf8", x: -8,  z: 2.8, speed: 4.9, greet: ["Varma: Happy New Year 2027, Deepesh bhai!", "वर्मा: नया साल मुबारक 2027, दीपेश भाई!"] },
  { nameEn: "Vasudev", nameHi: "वासुदेव", zone: "south", shirt: 0x10b981, pants: 0x0f172a, badge: "#047857", dot: "#34d399", x: -24, z: 41,  speed: 4.6, greet: ["Vasudev: Boat Club pe New Year celebration zabardast hai!", "वासुदेव: बोट क्लब पर न्यू ईयर सेलिब्रेशन ज़बरदस्त है!"] },
  { nameEn: "Arvind", nameHi: "अरविंद", zone: "north", shirt: 0xf59e0b, pants: 0x1e293b, badge: "#b45309", dot: "#fbbf24", x: 26,  z: 2.8, speed: 5.0, greet: ["Arvind: Chai-Poha aur 90s ke gaane, kya baat hai!", "अरविंद: चाय-पोहा और 90s के गाने, क्या बात है!"] },
  { nameEn: "Khush",  nameHi: "खुश",    zone: "south", shirt: 0xec4899, pants: 0x111827, badge: "#be185d", dot: "#f472b6", x: 8,   z: 42,  speed: 4.8, greet: ["Khush: Welcome 2027! Chalo Bhopal ghoomte hain!", "खुश: वेलकम 2027! चलो भोपाल घूमते हैं!"] },
];
const cityPlayers = PLAYER_ROSTER.map((p, idx) => {
  const mesh = buildPlayerCharacter(p.nameEn, p.nameHi, p.shirt, p.pants, p.badge);
  const rbKey = ROCKETBOX_CAST[idx % ROCKETBOX_CAST.length];
  const rocketbox = attachRocketboxHuman(mesh, rbKey, { scale: 1.65 });
  scene.add(mesh);
  const wps = p.zone === "north" ? NORTH_PROMENADE_WPS : SOUTH_SIDEWALK_WPS;
  const wp = wps[(idx + 1) % wps.length];
  return { ...p, wps, mesh, rocketbox, heading: Math.PI / 2, targetX: wp.x, targetZ: wp.z, pauseTimer: idx * 0.4, walkPhase: idx * 1.1 };
});
pedestrianManager.register(cityPlayers);

const MOOD_SHARE_LINES = [
  ["🎆 Happy New Year 2027! Loving the Bhopal lights!", "🎆 नया साल मुबारक 2027! भोपाल की सजावट कमाल है!"],
  ["😋 Craving hot Bhopal Poha, Chai & Momos in the market!", "😋 मार्केट में गरमा-गरम पोहा, चाय और मोमोज़ खाने का मन है!"],
  ["🎶 Loving this 90s Bollywood radio tune!", "🎶 90s का गाना बड़ा मस्त बज रहा है!"],
  ["🎇 Let's watch the 2027 fireworks over Upper Lake!", "🎇 चलो बड़े तालाब पर 2027 की आतिशबाज़ी देखते हैं!"],
];
let lastGreetMs = 0;
let moodIdx = 0;
function updateCityPlayers(now, dt) {
  const px = playerMode === "driving" ? vehicle.x : human.x;
  const pz = playerMode === "driving" ? vehicle.z : human.z;

  for (let i = 0; i < cityPlayers.length; i++) {
    const p = cityPlayers[i];
    const pedAct = pedestrianManager.stepBehaviourAndLod(
      p, i, dt, px, pz, playerMode === "driving" ? Math.abs(vehicle.speed) : 0
    );
    p.mesh.visible = pedAct.visible;
    if (!pedAct.visible) continue;
    if (!pedAct.aiActive) {
      p.mesh.position.set(p.x, 0.3, p.z);
      p.mesh.rotation.y = p.heading;
      continue;
    }
    // Check if another resident is nearby to stop, face each other, gesture with hands, and share moods!
    let partner = null;
    for (let j = 0; j < cityPlayers.length; j++) {
      if (i === j) continue;
      const q = cityPlayers[j];
      if (Math.hypot(q.x - p.x, q.z - p.z) < 8.5) {
        partner = q;
        break;
      }
    }

    if (partner) {
      // Face partner and animate natural expressive hand-talking gestures
      p.heading = Math.atan2(-(partner.x - p.x), -(partner.z - p.z));
      const talkT = now * 0.006 + i;
      p.mesh.userData.legL.rotation.x *= 0.85;
      p.mesh.userData.legR.rotation.x *= 0.85;
      p.mesh.userData.armR.rotation.x = -0.75 + Math.sin(talkT) * 0.45;
      p.mesh.userData.armR.rotation.z = -0.2 + Math.cos(talkT * 0.8) * 0.18;
      p.mesh.userData.armL.rotation.x = -0.45 + Math.cos(talkT * 1.1) * 0.35;
      if (started && now - lastGreetMs > 11000 && Math.hypot(px - p.x, pz - p.z) < 28) {
        lastGreetMs = now;
        const [mEn, mHi] = MOOD_SHARE_LINES[moodIdx % MOOD_SHARE_LINES.length];
        moodIdx += 1;
        showToast("info", `${p.nameEn} → ${partner.nameEn}: ${mEn}`, `${p.nameHi} → ${partner.nameHi}: ${mHi}`);
        appendChatMessage(`${p.nameEn} & ${partner.nameEn}`, mEn, "peer");
      }
    } else if (p.pauseTimer > 0 || (pedAct.state !== "walk" && pedAct.state !== "cross")) {
      p.pauseTimer = Math.max(0, p.pauseTimer - dt);
      p.mesh.userData.legL.rotation.x *= 0.85;
      p.mesh.userData.legR.rotation.x *= 0.85;
      if (pedAct.state === "tea") {
        p.mesh.userData.armR.rotation.x = -1.05 + Math.sin(now * 0.004 + i) * 0.22;
        p.mesh.userData.armL.rotation.x *= 0.85;
      } else if (pedAct.state === "phone") {
        p.mesh.userData.armR.rotation.x = -1.15;
        p.mesh.userData.armL.rotation.x = -0.35;
      } else if (pedAct.state === "wait_transport") {
        p.mesh.userData.armR.rotation.x = -0.55 + Math.sin(now * 0.003 + i) * 0.15;
        p.mesh.userData.armL.rotation.x *= 0.85;
      } else {
        p.mesh.userData.armL.rotation.x *= 0.85;
        p.mesh.userData.armR.rotation.x *= 0.85;
      }
      p.mesh.userData.armR.rotation.z *= 0.85;
    } else {
      const dx = p.targetX - p.x;
      const dz = p.targetZ - p.z;
      const dist = Math.hypot(dx, dz);
      if (dist < 2.0) {
        p.pauseTimer = 1.4 + Math.random() * 2.8;
        if (activeDistrict === "osm" && osmCity) {
          p.targetX = osmCity.vipSpawn.x + (Math.random() - 0.5) * 65;
          p.targetZ = osmCity.vipSpawn.z + (i % 2 === 0 ? -11.5 : 11.5) + (Math.random() - 0.5) * 2.5;
        } else {
          const next = p.wps[Math.floor(Math.random() * p.wps.length)];
          p.targetX = next.x;
          p.targetZ = next.z;
        }
      } else {
        const effSpeed = p.speed * (pedAct.speedMult || 1);
        const step = effSpeed * dt;
        const baseHeading = Math.atan2(-dx, -dz) + (pedAct.avoidYaw || 0);
        p.x += -Math.sin(baseHeading) * step;
        p.z += -Math.cos(baseHeading) * step;
        p.heading = baseHeading;
        p.walkPhase += dt * (effSpeed * 1.35);
        const swing = Math.sin(p.walkPhase) * 0.48;
        p.mesh.userData.legL.rotation.x = swing;
        p.mesh.userData.legR.rotation.x = -swing;
        p.mesh.userData.armL.rotation.x = -swing * 0.7;
        p.mesh.userData.armR.rotation.x = swing * 0.7;
        p.mesh.userData.armR.rotation.z = 0;
      }
    }
    p.mesh.position.set(p.x, 0.3, p.z);
    p.mesh.rotation.y = p.heading;
    const isMoving = !partner && p.pauseTimer <= 0;
    p.rocketbox?.update(dt, isMoving ? p.speed : 0);

    if (!partner && started && now - lastGreetMs > 12000 && Math.hypot(px - p.x, pz - p.z) < 20) {
      lastGreetMs = now;
      showToast("info", p.greet[0], p.greet[1]);
    }
  }
}

// --- NPC Traffic (left-hand lanes, signal-obeying, weather-slowed) ---
const LOOP_WP = [{ x: -135, z: 18 }, { x: 135, z: 18 }, { x: 135, z: 116 }, { x: -135, z: 116 }];
const KOLAR_LOOP_WP = [{ x: 6.5, z: -120 }, { x: 6.5, z: 120 }, { x: -6.5, z: 120 }, { x: -6.5, z: -120 }];
const npcVehicles = [
  { kind: "car",  mesh: buildNpcVehicle("car"),  wp: 0, t: 0.15, speed: 15, pathIdx: 0, segIdx: 0, dir: 1 },
  { kind: "auto", mesh: buildNpcVehicle("auto"), wp: 1, t: 0.35, speed: 12, pathIdx: 1, segIdx: 0, dir: 1 },
  { kind: "bus",  mesh: buildNpcVehicle("bus"),  wp: 2, t: 0.25, speed: 10, pathIdx: 2, segIdx: 0, dir: 1 },
  { kind: "car",  mesh: buildNpcVehicle("car"),  wp: 3, t: 0.55, speed: 14, pathIdx: 3, segIdx: 0, dir: 1 },
  { kind: "auto", mesh: buildNpcVehicle("auto"), wp: 0, t: 0.72, speed: 11, pathIdx: 4, segIdx: 0, dir: 1 },
  { kind: "car",  mesh: buildNpcVehicle("car"),  wp: 1, t: 0.5,  speed: 14, pathIdx: 5, segIdx: 0, dir: 1 },
];
for (const n of npcVehicles) scene.add(n.mesh);
trafficManager.register(npcVehicles);

function getSignalPhase(elapsedSec, offset = 0) {
  const c = (elapsedSec + offset) % 28;
  return c < 15 ? "green" : c < 18 ? "amber" : "red";
}

function updateSignalsAndTraffic(elapsedSec, dt, weatherMult, rainIntensity = 0, hourIST = 12) {
  const activeSignals = activeDistrict === "osm" && osmCity ? osmCity.signals : signals;
  const phaseByStop = {};
  activeSignals.forEach((sig, i) => {
    const phase = getSignalPhase(elapsedSec, i * 9);
    phaseByStop[sig.id] = phase;
    sig.red.color.setHex(phase === "red" ? 0xef4444 : 0x451212);
    sig.amber.color.setHex(phase === "amber" ? 0xf59e0b : 0x453512);
    sig.green.color.setHex(phase === "green" ? 0x10b981 : 0x123828);
  });

  const useOsm = activeDistrict === "osm" && osmCity && osmCity.drivablePaths.length > 0;
  const activeLoop = activeDistrict === "kolar" ? KOLAR_LOOP_WP : LOOP_WP;

  trafficManager.updateTraffic({
    dt,
    npcVehicles,
    activeSignals,
    phaseByStop,
    playerVehicle: vehicle,
    useOsm,
    osmCity,
    activeLoop,
    weatherMult,
    rainIntensity,
    hourIST,
  });
}

// --- Solid Collision Resolver ---
function resolveCollisions(x, z, radius, includeParkedAuto = false, includeNpcVehicles = true) {
  let rx = x, rz = z, hit = false;
  const nearbyBoxes = activeDistrict === "vip" ? physicsManager.queryNearby(rx, rz, radius + 16) : activeColliders();
  for (const box of nearbyBoxes) {
    const cx = Math.max(box.minX, Math.min(rx, box.maxX));
    const cz = Math.max(box.minZ, Math.min(rz, box.maxZ));
    const dx = rx - cx, dz = rz - cz;
    const d2 = dx * dx + dz * dz;
    if (d2 < radius * radius) {
      hit = true;
      const dist = Math.sqrt(d2);
      if (dist > 0.0001) {
        const push = radius - dist;
        rx += (dx / dist) * push;
        rz += (dz / dist) * push;
      } else {
        const dl = Math.abs(rx - box.minX), dr = Math.abs(box.maxX - rx);
        const dt = Math.abs(rz - box.minZ), db = Math.abs(box.maxZ - rz);
        const m = Math.min(dl, dr, dt, db);
        if (m === dl) rx = box.minX - radius;
        else if (m === dr) rx = box.maxX + radius;
        else if (m === dt) rz = box.minZ - radius;
        else rz = box.maxZ + radius;
      }
    }
  }
  if (includeParkedAuto) {
    const dx = rx - vehicle.x, dz = rz - vehicle.z;
    const dist = Math.hypot(dx, dz), minD = radius + 2.5;
    if (dist < minD && dist > 0.0001) { hit = true; rx += (dx / dist) * (minD - dist); rz += (dz / dist) * (minD - dist); }
  }
  if (includeNpcVehicles) {
    for (const n of npcVehicles) {
      const dx = rx - n.mesh.position.x, dz = rz - n.mesh.position.z;
      const dist = Math.hypot(dx, dz), minD = radius + 2.8;
      if (dist < minD && dist > 0.0001) { hit = true; rx += (dx / dist) * (minD - dist); rz += (dz / dist) * (minD - dist); }
    }
  }
  return { x: rx, z: rz, hit };
}

// --- Objective Beacon & Passenger NPC ---
const beaconGroup = new THREE.Group();
const ringMat = new THREE.MeshBasicMaterial({ color: 0xf59e0b, side: THREE.DoubleSide, transparent: true, opacity: 0.9 });
const ring = new THREE.Mesh(new THREE.RingGeometry(6.5, 8.8, 32), ringMat);
ring.rotation.x = -Math.PI / 2;
ring.position.y = 0.55;
beaconGroup.add(ring);
const beamMat = new THREE.MeshBasicMaterial({ color: 0xf59e0b, transparent: true, opacity: 0.22 });
const beam = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.2, 28, 16, 1, true), beamMat);
beam.position.y = 14;
beaconGroup.add(beam);
const passengerNpc = buildPassengerNpc();
passengerNpc.position.set(3.5, 0.3, 0);
beaconGroup.add(passengerNpc);
beaconGroup.visible = false;
scene.add(beaconGroup);

function updateBeaconVisual() {
  const target = mission ? (mission.stage === "pickup" ? mission.pickup : mission.dropoff) : customWaypoint;
  if (!target) {
    beaconGroup.visible = false;
    streetEnhancements?.hideSignpost();
    return;
  }
  const col = mission ? (mission.stage === "pickup" ? 0xf59e0b : 0x10b981) : 0x38bdf8;
  ringMat.color.setHex(col);
  beamMat.color.setHex(col);
  passengerNpc.visible = !!(mission && mission.stage === "pickup");
  beaconGroup.position.set(target.x, 0, target.z);
  beaconGroup.visible = true;
  if (mission) {
    streetEnhancements?.updateSignpost(
      target.x,
      target.z,
      mission.stage === "pickup" ? `Pickup • ${target.nameEn}` : `Drop • ${target.nameEn}`,
      `about ₹${mission.fare}`
    );
  } else {
    streetEnhancements?.hideSignpost();
  }
  syncSeatedPassenger();
}

// --- Seated Talking Passenger inside ALL 8 vehicles during active drop-off rides ---
const seatedPassenger = buildPassengerNpc();
if (seatedPassenger.children[0]) seatedPassenger.children[0].visible = false; // hide contact shadow
const PASSENGER_SEATS = {
  auto:      { x: 0.35,  y: 0.48, z: 1.12,  scale: 0.62, rotY: 0 },
  tirrii:    { x: 0.55,  y: 0.72, z: 1.85,  scale: 0.82, rotY: 0 },
  scooter:   { x: 0,     y: 0.76, z: 1.15,  scale: 0.78, rotY: 0 },
  bike:      { x: 0,     y: 0.82, z: 1.05,  scale: 0.78, rotY: 0 },
  hatchback: { x: -0.68, y: 0.35, z: 0.05,  scale: 0.56, rotY: 0 },
  suv:       { x: -0.78, y: 0.56, z: -0.05, scale: 0.58, rotY: 0 },
  bus:       { x: -0.85, y: 1.25, z: -1.4,  scale: 0.76, rotY: 0 },
  ferrari:   { x: 0.58,  y: 0.14, z: 0.15,  scale: 0.54, rotY: 0 },
};

function syncSeatedPassenger() {
  const show = Boolean(mission && mission.stage === "dropoff");
  if (!show) {
    if (seatedPassenger.parent) seatedPassenger.parent.remove(seatedPassenger);
    seatedPassenger.visible = false;
    return;
  }
  const seat = PASSENGER_SEATS[currentVehicleId] || PASSENGER_SEATS.auto;
  if (seatedPassenger.parent !== autoMesh) autoMesh.add(seatedPassenger);
  seatedPassenger.position.set(seat.x, seat.y, seat.z);
  seatedPassenger.rotation.set(0, seat.rotY, 0);
  seatedPassenger.scale.setScalar(seat.scale);
  seatedPassenger.visible = true;
}

// --- Missions & Natural Bhopal Passenger Ride Dialogue ---
const HINDI_PASSENGER_LINES = [
  ["Bhaiya, thoda aaram se chalana!", "भैया, थोड़ा आराम से चलाना!"],
  ["Bhopal ka mausam aaj bada suhana hai!", "भोपाल का मौसम आज बड़ा सुहाना है!"],
  ["Wahan chai aur poha-jalebi zabardast milta hai!", "वहाँ चाय और पोहा-जलेबी ज़बरदस्त मिलता है!"],
  ["Aage left lena hai kya, bhaiya?", "आगे लेफ्ट लेना है क्या, भैया?"],
  ["Mast gaana baj raha hai, radio tez karo!", "मस्त गाना बज रहा है, रेडियो तेज़ करो!"],
  ["Yahin side mein rok dijiye — dhanyavaad!", "यहीं साइड में रोक दीजिए — धन्यवाद!"],
];
let rideChatIdx = 0;
let lastRideChatAt = 0;

function startCustomMission(mDef) {
  mission = {
    stage: "pickup",
    pickup: mDef.pickup,
    dropoff: mDef.dropoff,
    fare: mDef.reward,
    custom: mDef,
  };
  updateBeaconVisual();
  updateJobUI();
  missionsModal?.classList.add("hidden");
  showToast("info", `${mDef.icon} ${mDef.titleEn}: ₹${mDef.reward}`, `${mDef.icon} ${mDef.titleHi}: ₹${mDef.reward}`);
}

function renderMissionsModal() {
  if (!missionsListEl) return;
  missionsListEl.innerHTML = "";
  for (const m of BHOPAL_MISSIONS) {
    const row = document.createElement("div");
    row.className = "mission-item";
    row.innerHTML = `
      <div class="mission-item-info">
        <div class="mission-item-title">${m.icon} ${m.titleEn} • ${m.titleHi}</div>
        <div class="mission-item-desc">${lang === "hi" ? m.descHi : m.descEn}</div>
      </div>
      <div class="mission-item-reward">₹${m.reward}</div>
    `;
    const btn = document.createElement("button");
    btn.className = "btn-primary btn-sm";
    btn.textContent = lang === "hi" ? "शुरू करें" : "Start";
    btn.addEventListener("click", () => startCustomMission(m));
    row.appendChild(btn);
    missionsListEl.appendChild(row);
  }
}

missionsBtn?.addEventListener("click", () => {
  renderMissionsModal();
  missionsModal?.classList.toggle("hidden");
});
missionsCloseBtn?.addEventListener("click", () => missionsModal?.classList.add("hidden"));

function startMission() {
  const stops = activeStops();
  const pickupIdx = Math.floor(Math.random() * stops.length);
  let dropoffIdx = Math.floor(Math.random() * (stops.length - 1));
  if (dropoffIdx >= pickupIdx) dropoffIdx += 1;
  const pickup = stops[pickupIdx];
  const dropoff = stops[dropoffIdx];
  const route = activeRoute(pickup.x, pickup.z, dropoff.x, dropoff.z);
  const fare = Math.min(CONFIG.maxFare, Math.max(CONFIG.minFare, Math.round(CONFIG.baseFare + route.totalDistM * 0.22)));
  mission = { stage: "pickup", pickup, dropoff, fare };
  updateBeaconVisual();
  updateJobUI();
  showToast("info", `New Fare: ₹${fare} — Pick up at ${pickup.nameEn}`, `नई सवारी: ₹${fare} — ${pickup.nameHi}`);
}

function cancelMission() {
  if (!mission) return;
  mission = null;
  updateBeaconVisual();
  updateJobUI();
  showToast("info", "Fare cancelled", "सवारी रद्द कर दी गई");
}

function resetVehicle() {
  if (activeDistrict === "kolar") {
    vehicle.x = -6.5; vehicle.z = 12; vehicle.heading = 0; vehicle.speed = 0;
    human.x = -14.5; human.z = 12; human.heading = 0;
    fuel = 100;
    showToast("info", "Returned to Kolar Main Rd • Fuel refilled", "कोलार रोड पर वापस • ईंधन भरा");
  } else {
    vehicle.x = -28; vehicle.z = 8.6; vehicle.heading = -Math.PI / 2; vehicle.speed = 0;
    human.x = -28; human.z = 4.2; human.heading = -Math.PI / 2;
    fuel = 100;
    showToast("info", "Returned to VIP Road (left lane) • Fuel refilled", "वीआईपी रोड (बाईं लेन) पर वापस • ईंधन भरा");
  }
}

function checkMissionProgress(dt = 0.016) {
  if (!mission) return;
  if (!mission.stats) mission.stats = { collisions: 0, offroadSec: 0, hardBrakes: 0, stopHoldSec: 0, lastColAt: 0, lastBrakeAt: 0 };
  const ax = playerMode === "driving" ? vehicle.x : human.x;
  const az = playerMode === "driving" ? vehicle.z : human.z;
  const target = mission.stage === "pickup" ? mission.pickup : mission.dropoff;
  const distToTarget = Math.hypot(ax - target.x, az - target.z);
  if (distToTarget > CONFIG.checkpointRadius) {
    mission.stats.stopHoldSec = 0;
    return;
  }

  const kmh = playerMode === "driving" ? Math.abs(vehicle.speed) * currentSpec.speedScale : 0;
  if (kmh > 3.5) {
    mission.stats.stopHoldSec = 0;
    if (jobText) jobText.textContent = fmtBi("Slow down (< 3 km/h) to stop", "रुकें (< 3 km/h)");
    return;
  }

  mission.stats.stopHoldSec += dt;
  if (mission.stats.stopHoldSec < 2.0) {
    const rem = Math.max(0.1, 2.0 - mission.stats.stopHoldSec).toFixed(1);
    if (jobText) {
      jobText.textContent = mission.stage === "pickup"
        ? fmtBi(`Boarding passenger... ${rem}s`, `यात्री बैठ रहे हैं... ${rem}s`)
        : fmtBi(`Dropping off... ${rem}s`, `यात्री उतर रहे हैं... ${rem}s`);
    }
    return;
  }
  mission.stats.stopHoldSec = 0;

  if (mission.stage === "pickup") {
    mission.stage = "dropoff";
    lastRideChatAt = performance.now();
    updateBeaconVisual();
    updateJobUI();
    const en = mission.custom ? mission.custom.midLineEn : `Bhaiya, jaldi se ${mission.dropoff.nameEn} le chalo!`;
    const hi = mission.custom ? mission.custom.midLineHi : `भैया, जल्दी से ${mission.dropoff.nameHi} ले चलो!`;
    showToast("success", mission.custom ? en : `Passenger seated! ${en}`, hi);
    appendChatMessage(mission.custom ? mission.custom.titleEn : "Passenger", en, "peer");
    speechService.speak(hi, { role: "peer", preferHindi: true });
  } else {
    const st = mission.stats;
    const penalty = Math.min(4, st.collisions + (st.offroadSec > 3 ? 1 : 0) + (st.hardBrakes > 3 ? 1 : 0));
    const stars = Math.max(1, 5 - penalty);
    const starStr = "★".repeat(stars) + "☆".repeat(5 - stars);
    const comfortBonus = stars === 5 ? Math.round(mission.fare * 0.1) : 0;
    const fare = mission.fare + comfortBonus;
    const wasCustom = mission.custom;
    const xpGain = 25 + stars * 5 + Math.floor(fare / 10);
    profile.cash += fare;
    profile.totalEarned += fare;
    profile.completedRides += 1;
    profile.xp += xpGain;
    const newLevel = 1 + Math.floor(profile.xp / CONFIG.xpPerLevel);
    const leveledUp = newLevel > profile.level;
    profile.level = newLevel;
    saveProfile(profile);
    mission = null;
    updateBeaconVisual();
    updateProfileUI();
    updateJobUI();
    fireworks2027.triggerBurst(ax, az);
    const byeHi = wasCustom
      ? `मिशन पूरा! ${fare} रुपये मिले!`
      : `धन्यवाद भैया! ये लीजिए आपका किराया ${fare} रुपये!`;
    appendChatMessage(wasCustom ? wasCustom.titleEn : "Passenger", `Mission complete! ${starStr} Earned ₹${fare}!`, "peer");
    speechService.speak(byeHi, { role: "peer", preferHindi: true });
    const bonusTxt = comfortBonus > 0 ? ` (+₹${comfortBonus} smooth bonus)` : "";
    const msg = leveledUp
      ? [`+₹${fare}${bonusTxt} • ${starStr} • Level Up to Lv.${profile.level}!`, `₹${fare} मिले (${starStr}) • अब लेवल ${profile.level}!`]
      : [`+₹${fare}${bonusTxt} • ${starStr} (+${xpGain} XP) — Complete!`, `मिशन पूरा! ₹${fare} मिले (${starStr}, +${xpGain} XP)!`];
    showToast("success", msg[0], msg[1]);
  }
}

// --- Mode, Camera, Map & Environment Sync ---
function findSafeExitPos() {
  const candidates = [
    [vehicle.x + Math.cos(vehicle.heading) * 4.2, vehicle.z - Math.sin(vehicle.heading) * 4.2],
    [vehicle.x - Math.cos(vehicle.heading) * 4.2, vehicle.z + Math.sin(vehicle.heading) * 4.2],
    [vehicle.x + Math.sin(vehicle.heading) * 5.0, vehicle.z + Math.cos(vehicle.heading) * 5.0],
  ];
  for (const [cx, cz] of candidates) {
    const res = resolveCollisions(cx, cz, 0.9, false, true);
    if (!res.hit) return { x: res.x, z: res.z };
  }
  return { x: candidates[0][0], z: candidates[0][1] };
}

function handleContextInteract() {
  if (playerMode === "walking") {
    const distToVeh = Math.hypot(human.x - vehicle.x, human.z - vehicle.z);
    if (distToVeh < 14) {
      togglePlayerMode();
      return;
    }
    const nearbyNpc = cityPlayers.find((p) => Math.hypot(p.x - human.x, p.z - human.z) < 9.5);
    if (nearbyNpc) {
      characterCtrl.triggerGesture("talk_npc", 1.8);
      const npcName = nearbyNpc.name || nearbyNpc.nameEn || "Bhopal Resident";
      const greetings = [
        ["Namaste! Enjoying Bhopal Lake?", "नमस्ते! भोपाल झील का मज़ा ले रहे हैं?"],
        ["Chai & Poha ahead at VIP Road!", "आगे वीआईपी रोड पर गरमा-गरम चाय-पोहा है!"],
        ["Bada Talab looks amazing today!", "आज बड़ा तालाब बहुत सुंदर लग रहा है!"],
      ];
      const [en, hi] = greetings[Math.floor(Math.random() * greetings.length)];
      showToast("info", `${npcName}: ${en}`, `${npcName}: ${hi}`);
      appendChatMessage(npcName, en, "peer");
      return;
    }
  }
  togglePlayerMode();
}

function togglePlayerMode() {
  if (playerMode === "driving") {
    playerMode = "walking";
    riderMesh.visible = false;
    const exitPos = findSafeExitPos();
    human.x = exitPos.x;
    human.z = exitPos.z;
    human.heading = vehicle.heading;
    vehicle.speed = 0;
    characterCtrl.root.position.set(human.x, human.y, human.z);
    characterCtrl.root.visible = true;
    characterCtrl.triggerGesture(currentVehicleId === "tirri" ? "exit_tirri" : "exit_car", 0.5);
    showToast("info", "On foot! WASD walk • Shift sprint • Space jump • X crouch • E/F board", "पैदल मोड! Space कूदें • X झुकें • E/F बैठें");
  } else {
    if (Math.hypot(human.x - vehicle.x, human.z - vehicle.z) > 16) {
      human.x = vehicle.x + 3.5; human.z = vehicle.z;
    }
    playerMode = "driving";
    characterCtrl.root.visible = false;
    if (!mission && jobText) jobText.textContent = fmtBi("Tap Start Fare for a passenger", "यात्री के लिए Start दबाएं");
    showToast("info", `Boarded ${currentSpec.nameEn || "Vehicle"}!`, "आप वाहन में बैठ गए!");
  }
  updateModeUI();
}

function cycleCamera() {
  const label = cameraManager.cycleMode();
  camModeIdx = cameraManager.modeIdx;
  camBtn.innerHTML = `Cam<br/><span>${label}</span>`;
  camInd.textContent = label;
}

// Mouse free-look drag on 3D canvas
let _camDrag = false;
let _camPrevX = 0;
let _camPrevY = 0;
canvas.addEventListener("pointerdown", (e) => {
  if (!started) return;
  _camDrag = true;
  _camPrevX = e.clientX;
  _camPrevY = e.clientY;
  cameraManager.isDragging = true;
});
window.addEventListener("pointermove", (e) => {
  if (!_camDrag) return;
  cameraManager.onPointerDrag(e.clientX - _camPrevX, e.clientY - _camPrevY);
  _camPrevX = e.clientX;
  _camPrevY = e.clientY;
});
window.addEventListener("pointerup", () => {
  _camDrag = false;
  cameraManager.isDragging = false;
});
canvas.addEventListener("wheel", (e) => {
  if (!started) return;
  cameraManager.onWheelZoom(e.deltaY);
}, { passive: true });

// Wire Camera Accessibility Toggles in Settings
const camToggleBindings = [
  [camShakeToggle, "cameraShake"],
  [headBobToggle, "headBob"],
  [dynFovToggle, "dynamicFov"],
  [motionBlurToggle, "motionBlur"],
  [dofToggle, "depthOfField"],
];
for (const [el, key] of camToggleBindings) {
  if (!el) continue;
  el.checked = Boolean(cameraManager.settings[key]);
  el.addEventListener("change", () => {
    cameraManager.settings[key] = el.checked;
    cameraManager.saveSettings();
  });
}

function applyEnvironment() {
  const { t, w } = environmentManager.apply({
    useComposer,
    autoMesh,
    timeSec: performance.now() / 1000,
  });
  scene.environmentIntensity = t.isNight ? 0.25 : 0.55;

  istClock.textContent = `${t.istLabel} IST`;
  const wIcon = t.isNight && w.icon === "☀️" ? "🌙" : w.icon;
  weatherBadge.textContent = `${wIcon} ${w.tempC}°C ${w.source}`;
  const ageSuffix = w.ageLabel ? ` (${w.ageLabel})` : "";
  weatherDetail.textContent = `Source: ${w.source}${ageSuffix} • ${w.label} • Humidity ${w.humidity}% • Wind ${w.windSpeedKmh} km/h`;
  timeBtn.textContent = t.mode.toUpperCase();
  lampInd.className = t.lampsOn ? "ind-on" : "ind-off";
  rainInd.className = w.rainIntensity > 0.1 ? "ind-on" : "ind-off";
}

// Fetch live Bhopal weather immediately & every 12 minutes
weatherService.fetchLive(false).then(applyEnvironment);
setInterval(() => weatherService.fetchLive(true).then(applyEnvironment), 12 * 60 * 1000);

// --- Map Drawing (shared roadGraph + A* route) ---
function drawRoadMap(ctx, w, h, target, routePoints, showLabels = false) {
  ctx.clearRect(0, 0, w, h);

  if (activeDistrict === "kolar") {
    // Dedicated Kolar Road (Bhopal) map
    ctx.fillStyle = "#162620";
    ctx.fillRect(0, 0, w, h);

    // Subtle residential colony blocks
    ctx.fillStyle = "rgba(30, 58, 46, 0.72)";
    for (const [bx, by, bw, bh] of [
      [0.14, 0.14, 0.3, 0.2], [0.56, 0.14, 0.3, 0.2],
      [0.14, 0.42, 0.3, 0.2], [0.56, 0.42, 0.3, 0.2],
      [0.14, 0.68, 0.3, 0.18], [0.56, 0.68, 0.3, 0.18],
    ]) {
      ctx.beginPath(); ctx.roundRect(w * bx, h * by, w * bw, h * bh, 8); ctx.fill();
    }
    // Southern Kerwa / Kolar green hills band
    ctx.fillStyle = "#1f4d2e";
    ctx.fillRect(0, h * 0.87, w, h * 0.13);

    const toX = (wx) => ((wx + 145) / 290) * w;
    const toY = (wz) => ((wz + 165) / 330) * h;

    ctx.strokeStyle = "#cbd5e1";
    ctx.lineWidth = showLabels ? 8 : 5;
    ctx.lineCap = "round";
    for (const [a, b] of KOLAR_EDGES) {
      const na = KOLAR_NODES[a], nb = KOLAR_NODES[b];
      ctx.beginPath();
      ctx.moveTo(toX(na.x), toY(na.z));
      ctx.lineTo(toX(nb.x), toY(nb.z));
      ctx.stroke();
    }
    // Highlight Bima Kunj roundabout
    ctx.fillStyle = "#f59e0b";
    ctx.beginPath();
    ctx.arc(toX(0), toY(-40), showLabels ? 8 : 5, 0, Math.PI * 2);
    ctx.fill();

    if (routePoints && routePoints.length > 1) {
      ctx.save();
      ctx.shadowColor = "#22d3ee";
      ctx.shadowBlur = showLabels ? 12 : 6;
      ctx.strokeStyle = "#22d3ee";
      ctx.lineWidth = showLabels ? 6 : 3.5;
      ctx.beginPath();
      ctx.moveTo(toX(routePoints[0].x), toY(routePoints[0].z));
      for (let i = 1; i < routePoints.length; i++) ctx.lineTo(toX(routePoints[i].x), toY(routePoints[i].z));
      ctx.stroke();
      ctx.restore();
    }

    if (showLabels) {
      const pill = (txt, px, py) => {
        ctx.font = "bold 11px system-ui, sans-serif";
        const tw = ctx.measureText(txt).width + 14;
        ctx.fillStyle = "rgba(15, 23, 42, 0.9)";
        ctx.strokeStyle = "rgba(148, 163, 184, 0.5)";
        ctx.lineWidth = 1;
        ctx.beginPath(); ctx.roundRect(px - tw / 2, py - 10, tw, 20, 6); ctx.fill(); ctx.stroke();
        ctx.fillStyle = "#f8fafc"; ctx.textAlign = "center"; ctx.fillText(txt, px, py + 4);
      };
      pill("Sarvdharm", toX(0), toY(-120) - 16);
      pill("Bima Kunj", toX(0), toY(-40) - 18);
      pill("Mandakini", toX(0), toY(45) - 16);
      pill("Kolar Dam Rd", toX(0), toY(125) + 18);
      pill("Lalita Nagar", toX(-105), toY(-40) - 16);
      pill("Supermarket", toX(105), toY(-40) - 16);
      pill("Hospital", toX(105), toY(-120) - 16);
      pill("Petrol Pump", toX(105), toY(45) + 18);
    }

    // Category-colored POI dots (Charging, Petrol, Garage, Hospital, Police, Transit, Landmarks)
  const POI_COLORS = {
    charging: "#22c55e",
    fuel: "#f97316",
    garage: "#a855f7",
    hospital: "#ef4444",
    police: "#3b82f6",
    transit: "#eab308",
    landmark: "#38bdf8",
    market: "#f43f5e",
    shop: "#fbbf24",
  };
  for (const poi of MAP_POIS) {
    const col = POI_COLORS[poi.cat] || "#94a3b8";
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.arc(toX(poi.x), toY(poi.z), showLabels ? 4.2 : 2.5, 0, Math.PI * 2);
    ctx.fill();
  }

  if (target) {
      ctx.fillStyle = mission?.stage === "dropoff" ? "#10b981" : mission ? "#f59e0b" : "#38bdf8";
      ctx.beginPath(); ctx.arc(toX(target.x), toY(target.z), showLabels ? 8 : 5, 0, Math.PI * 2); ctx.fill();
    }
    const px = playerMode === "driving" ? vehicle.x : human.x;
    const pz = playerMode === "driving" ? vehicle.z : human.z;
    ctx.fillStyle = "#ffffff";
    ctx.beginPath(); ctx.arc(toX(px), toY(pz), showLabels ? 6 : 4, 0, Math.PI * 2); ctx.fill();
    return;
  }

  // Warm cream vintage Bhopal map palette (Mumbai Auto inspired!)
  ctx.fillStyle = showLabels ? "#182436" : "#f3e6c8";
  ctx.fillRect(0, 0, w, h);

  // Upper Lake (Bhojtal — calm coastal teal)
  ctx.fillStyle = showLabels ? "#0e5a6d" : "#7cb0b8";
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(w * 0.54, 0);
  ctx.quadraticCurveTo(w * 0.48, h * 0.16, w * 0.34, h * 0.18);
  ctx.quadraticCurveTo(w * 0.14, h * 0.21, 0, h * 0.15);
  ctx.closePath();
  ctx.fill();

  const toX = (wx) => ((wx + 370) / 820) * w;
  const toY = (wz) => h * 0.14 + ((wz + 15) / 435) * (h * 0.8);

  // Lower Lake (Chhota Talab)
  ctx.fillStyle = showLabels ? "#0e5a6d" : "#7cb0b8";
  ctx.beginPath();
  ctx.ellipse(toX(145), toY(68), w * 0.045, h * 0.05, 0.2, 0, Math.PI * 2);
  ctx.fill();

  // Shahpura Lake (South-East)
  ctx.fillStyle = showLabels ? "#0e7490" : "#7cb0b8";
  ctx.beginPath();
  ctx.ellipse(toX(275), toY(325), w * 0.06, h * 0.085, 0.1, 0, Math.PI * 2);
  ctx.fill();

  // Van Vihar National Park lush green peninsula (West)
  ctx.fillStyle = showLabels ? "#1f4d2e" : "#88b378";
  ctx.beginPath();
  ctx.roundRect(toX(-365), toY(30), w * 0.18, h * 0.44, 14);
  ctx.fill();

  // Subtle city street grid blocks
  ctx.strokeStyle = showLabels ? "rgba(148, 163, 184, 0.14)" : "rgba(130, 102, 66, 0.22)";
  ctx.lineWidth = 1;
  for (let gx = 20; gx < w; gx += 26) {
    ctx.beginPath(); ctx.moveTo(gx, h * 0.18); ctx.lineTo(gx, h); ctx.stroke();
  }
  for (let gy = Math.round(h * 0.2); gy < h; gy += 26) {
    ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(w, gy); ctx.stroke();
  }

  // Drivable BIG BHOPAL road network
  ctx.strokeStyle = showLabels ? "#cbd5e1" : "#ffffff";
  ctx.lineWidth = showLabels ? 6.5 : 3.5;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  for (const [a, b] of ROAD_EDGES) {
    const na = ROAD_NODES[a], nb = ROAD_NODES[b];
    ctx.beginPath();
    ctx.moveTo(toX(na.x), toY(na.z));
    ctx.lineTo(toX(nb.x), toY(nb.z));
    ctx.stroke();
  }

  // Amber roundabout marker for Bima Kunj (Kolar Road)
  ctx.fillStyle = "#f59e0b";
  ctx.beginPath();
  ctx.arc(toX(0), toY(260), showLabels ? 6.5 : 3.5, 0, Math.PI * 2);
  ctx.fill();

  // Glowing cyan A* GPS navigation route (matches ref image 1 & 2)
  if (routePoints && routePoints.length > 1) {
    ctx.save();
    ctx.shadowColor = "#22d3ee";
    ctx.shadowBlur = showLabels ? 12 : 6;
    ctx.strokeStyle = "#22d3ee";
    ctx.lineWidth = showLabels ? 6 : 3.5;
    ctx.beginPath();
    ctx.moveTo(toX(routePoints[0].x), toY(routePoints[0].z));
    for (let i = 1; i < routePoints.length; i++) ctx.lineTo(toX(routePoints[i].x), toY(routePoints[i].z));
    ctx.stroke();
    ctx.restore();
  }

  if (showLabels) {
    ctx.fillStyle = "rgba(224, 242, 254, 0.88)";
    ctx.font = "italic bold 14px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("Upper Lake", w * 0.26, h * 0.09);
    ctx.font = "italic bold 11px system-ui, sans-serif";
    ctx.fillText("Shahpura Lake", toX(275), toY(325));
    ctx.fillStyle = "#86efac";
    ctx.fillText("Van Vihar", toX(-305), toY(120) - 24);

    // Floating dark pill badges across all of Big Bhopal
    const pill = (txt, px, py) => {
      ctx.font = "bold 10px system-ui, sans-serif";
      const tw = ctx.measureText(txt).width + 12;
      ctx.fillStyle = "rgba(15, 23, 42, 0.92)";
      ctx.strokeStyle = "rgba(148, 163, 184, 0.5)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(px - tw / 2, py - 9, tw, 18, 6);
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#f8fafc";
      ctx.fillText(txt, px, py + 3.5);
    };
    pill("VIP Road", toX(-60), toY(14) - 16);
    pill("Boat Club", toX(0), toY(14) + 18);
    pill("New Market", toX(220), toY(120) - 16);
    pill("MP Nagar • DB Mall", toX(375), toY(120) - 16);
    pill("Rani Kamlapati", toX(375), toY(260) + 18);
    pill("Arera Colony", toX(220), toY(260) - 16);
    pill("Bima Kunj", toX(0), toY(260) - 16);
    pill("Kolar Road", toX(0), toY(380) + 18);
    pill("Van Vihar Gate", toX(-315), toY(120) + 20);

    // North compass badge (top-right)
    ctx.fillStyle = "rgba(15, 23, 42, 0.9)";
    ctx.beginPath();
    ctx.arc(w - 28, 28, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#f8fafc";
    ctx.font = "bold 11px system-ui, sans-serif";
    ctx.fillText("N", w - 28, 24);
    ctx.fillStyle = "#ef4444";
    ctx.beginPath();
    ctx.moveTo(w - 28, 28); ctx.lineTo(w - 33, 38); ctx.lineTo(w - 23, 38);
    ctx.closePath(); ctx.fill();
  } else {
    // Crisp N indicator on minimap (matches ref image 2)
    ctx.fillStyle = "#f8fafc";
    ctx.font = "bold 9px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("N", w / 2, 11);
  }

  // NPC vehicles
  ctx.fillStyle = "#f97316";
  for (const n of npcVehicles) ctx.fillRect(toX(n.mesh.position.x) - 2, toY(n.mesh.position.z) - 2, 4, 4);

  // Free-roaming Bhopal residents
  for (const p of cityPlayers) {
    ctx.fillStyle = p.dot;
    ctx.beginPath();
    ctx.arc(toX(p.x), toY(p.z), showLabels ? 4.5 : 3.2, 0, Math.PI * 2);
    ctx.fill();
  }

  // Live connected players (other tabs/windows)
  for (const peer of multiplayer.getPeers()) {
    const rx = toX(peer.x), ry = toY(peer.z);
    ctx.fillStyle = "#10b981";
    ctx.beginPath();
    ctx.arc(rx, ry, showLabels ? 6.5 : 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#ecfdf5";
    ctx.lineWidth = 1.5;
    ctx.stroke();
    if (showLabels) {
      ctx.fillStyle = "#a7f3d0";
      ctx.font = "bold 10px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(peer.name, rx, ry - 9);
    }
  }

  // Category-colored POI dots (Charging, Petrol, Garage, Hospital, Police, Transit, Landmarks)
  const POI_COLORS = {
    charging: "#22c55e",
    fuel: "#f97316",
    garage: "#a855f7",
    hospital: "#ef4444",
    police: "#3b82f6",
    transit: "#eab308",
    landmark: "#38bdf8",
    market: "#f43f5e",
    shop: "#fbbf24",
  };
  for (const poi of MAP_POIS) {
    const col = POI_COLORS[poi.cat] || "#94a3b8";
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.arc(toX(poi.x), toY(poi.z), showLabels ? 4.2 : 2.5, 0, Math.PI * 2);
    ctx.fill();
  }

  if (target) {
    ctx.fillStyle = mission?.stage === "dropoff" ? "#10b981" : mission ? "#f59e0b" : "#38bdf8";
    ctx.beginPath();
    ctx.arc(toX(target.x), toY(target.z), showLabels ? 8 : 5, 0, Math.PI * 2);
    ctx.fill();
  }

  if (playerMode === "walking") {
    ctx.fillStyle = "#facc15";
    ctx.fillRect(toX(vehicle.x) - 3.5, toY(vehicle.z) - 3.5, 7, 7);
  }

  const px = playerMode === "driving" ? vehicle.x : human.x;
  const pz = playerMode === "driving" ? vehicle.z : human.z;
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.arc(toX(px), toY(pz), showLabels ? 6 : 4, 0, Math.PI * 2);
  ctx.fill();
}

const clearWpBtn = $("clear-wp-btn");
const mapMissionStatus = $("map-mission-status");
const mapFilterBar = $("map-filter-bar");
let activeMapCat = "all";

clearWpBtn?.addEventListener("click", () => {
  customWaypoint = null;
  navigationManager.clearWaypoint();
  updateBeaconVisual();
  showToast("info", "Waypoint removed", "रास्ता हटाया गया");
});

mapFilterBar?.addEventListener("click", (e) => {
  const btn = e.target.closest(".map-filter-chip");
  if (!btn) return;
  activeMapCat = btn.dataset.cat || "all";
  for (const c of mapFilterBar.querySelectorAll(".map-filter-chip")) {
    c.classList.toggle("active", c === btn);
  }
  renderPoiList(mapSearch.value);
});

function renderPoiList(filter = "") {
  if (mapMissionStatus) {
    mapMissionStatus.textContent = mission
      ? `Active: ₹${mission.fare} • ${mission.stage === "pickup" ? mission.pickup.nameEn : mission.dropoff.nameEn}`
      : "No active mission • Tap Start Fare or 🎯 Missions";
  }
  const q = filter.trim().toLowerCase();
  const cats = activeMapCat === "all" ? null : activeMapCat.split(",");
  poiList.innerHTML = "";
  activePois()
    .filter((p) => (!cats || cats.includes(p.cat)) && (!q || p.nameEn.toLowerCase().includes(q) || p.nameHi.includes(q)))
    .forEach((poi) => {
      const btn = document.createElement("button");
      btn.className = "poi-item";
      const approxTag = poi.approx ? " ~" : "";
      btn.innerHTML = `${poi.nameEn}${approxTag}<small>${poi.nameHi}</small>`;
      btn.addEventListener("click", () => {
        customWaypoint = { id: poi.id, x: poi.x, z: poi.z, nameEn: poi.nameEn, nameHi: poi.nameHi };
        updateBeaconVisual();
        openFreeMap.flyToLandmark(poi.id, poi.x, poi.z);
        mapModal.classList.add("hidden");
        showToast("info", `Waypoint set: ${poi.nameEn}`, `रास्ता सेट: ${poi.nameHi}`);
      });
      poiList.appendChild(btn);
    });
}
renderPoiList();

const GPS_SVGS = {
  arrow: `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2L4.5 20.29l.71.71L12 18l6.79 3 .71-.71z"/></svg>`,
  uturn: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 14L4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 5.5 5.5v0a5.5 5.5 0 0 1-5.5 5.5H11"/></svg>`,
  arrived: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6L9 17l-5-5"/></svg>`,
};
let lastGpsIconMode = "arrow";
function setGpsArrowVisual(mode, deg = 0) {
  if (lastGpsIconMode !== mode) {
    lastGpsIconMode = mode;
    gpsArrow.innerHTML = GPS_SVGS[mode] || GPS_SVGS.arrow;
  }
  gpsArrow.style.transform = mode === "arrow" ? `rotate(${deg.toFixed(1)}deg)` : "rotate(0deg)";
}

function updateGps() {
  const px = playerMode === "driving" ? vehicle.x : human.x;
  const pz = playerMode === "driving" ? vehicle.z : human.z;
  const ph = playerMode === "driving" ? vehicle.heading : human.heading;
  const target = mission ? (mission.stage === "pickup" ? mission.pickup : mission.dropoff) : customWaypoint || activeStops()[0];
  const hasActiveTarget = Boolean(mission || customWaypoint);

  const route = activeDistrict === "vip"
    ? navigationManager.getRoute(px, pz, target.x, target.z, hasActiveTarget, currentVehicleId)
    : activeRoute(px, pz, target.x, target.z);
  if (roadNameInd) {
    roadNameInd.textContent = (activeDistrict === "osm" && osmCity)
      ? osmCity.getRoadNameAt(px, pz)
      : (route.roadName || "VIP Road");
  }
  if (ofmMiniArrow) {
    const headingDeg = (-ph * 180) / Math.PI;
    ofmMiniArrow.style.transform = `translate(-50%, -50%) rotate(${headingDeg.toFixed(1)}deg)`;
  }
  openFreeMap.update(px, pz, mission || customWaypoint ? target : null, multiplayer.getPeers(), activeDistrict);
  const dx = target.x - px;
  const dz = target.z - pz;
  const directDistM = Math.round(Math.hypot(dx, dz) * 2);

  const fx = -Math.sin(ph), fz = -Math.cos(ph);
  const rx = Math.cos(ph), rz = -Math.sin(ph);
  const len = Math.hypot(dx, dz) || 1;
  const dotF = (fx * dx + fz * dz) / len;
  const dotR = (rx * dx + rz * dz) / len;
  const deg = (Math.atan2(dotR, dotF) * 180) / Math.PI;

  if (!hasActiveTarget) {
    const stops = activeStops();
    let nearest = stops[0];
    let bestD = Infinity;
    for (const s of stops) {
      const d = Math.hypot(s.x - px, s.z - pz);
      if (d < bestD) { bestD = d; nearest = s; }
    }
    const street = roadNameInd?.textContent || (activeDistrict === "kolar" ? "Kolar Road" : "VIP Road");
    gpsTitle.textContent = `${street} • ${nearest?.nameEn || "Bhopal"}`;
    gpsDist.textContent = "Set a destination or Start Fare";
    gpsArrow.style.color = "#38bdf8";
    setGpsArrowVisual("arrow", deg);
  } else if (directDistM <= 26) {
    gpsTitle.textContent = `Arrived • ${target.nameEn}`;
    gpsDist.textContent = "You have arrived • आप पहुंच गए";
    gpsArrow.style.color = "#10b981";
    setGpsArrowVisual("arrived", 0);
  } else {
    const isUTurn = Math.abs(deg) > 125;
    const turnHint = isUTurn
      ? fmtBi("↩ U-turn", "↩ यू-टर्न लें")
      : deg > 40
        ? fmtBi("↱ Turn right", "↱ दाएं मुड़ें")
        : deg < -40
          ? fmtBi("↰ Turn left", "↰ बाएं मुड़ें")
          : route.instruction;
    const distM = directDistM < 90 ? directDistM : Math.min(Math.max(directDistM, route.totalDistM), directDistM * 1.45 + 60);
    const roundedDistM = Math.round(distM);
    const eta = Math.max(1, Math.round(roundedDistM / 14));
    gpsTitle.textContent = mission
      ? `${mission.stage === "pickup" ? "PICKUP" : "DROP-OFF"} • ${target.nameEn}`
      : `GPS • ${target.nameEn}`;
    gpsDist.textContent = `${roundedDistM} m • ${turnHint} • ~${eta}s`;
    gpsArrow.style.color = mission?.stage === "dropoff" ? "#10b981" : mission ? "#f59e0b" : "#38bdf8";
    setGpsArrowVisual(isUTurn ? "uturn" : "arrow", deg);
  }

  drawRoadMap(mmCtx, minimap.width, minimap.height, mission || customWaypoint ? target : null, route.points, false);
  if (!mapModal.classList.contains("hidden")) {
    drawRoadMap(fmCtx, fullMap.width, fullMap.height, mission || customWaypoint ? target : null, route.points, true);
  }
}

walkRunBtn?.addEventListener("click", () => {
  walkRunActive = !walkRunActive;
  walkRunBtn.classList.toggle("active", walkRunActive);
});
walkJumpBtn?.addEventListener("click", () => {
  if (playerMode === "walking" && characterCtrl.grounded) jumpQueued = true;
});
walkCrouchBtn?.addEventListener("click", () => {
  walkCrouchActive = !walkCrouchActive;
  walkCrouchBtn.classList.toggle("active", walkCrouchActive);
});

function syncTouchVisibility() {
  if (!started) return;
  if (walkActions) walkActions.classList.toggle("hidden", playerMode !== "walking");
  const isMobile =
    (window.matchMedia && window.matchMedia("(pointer: coarse)").matches) ||
    window.innerWidth <= 920 ||
    window.innerHeight <= 520;
  touchControls.classList.toggle("hidden", !isMobile);
  const useWheel = false; // Always use Left/Right buttons (◀ ▶) on mobile instead of steering wheel
  touchControls.classList.toggle("wheel-active", useWheel);
  if (!useWheel) {
    wheelActiveDrag = false;
    wheelPointerId = null;
    wheelAngleDeg = 0;
    wheelSteer = 0;
    if (steerWheelSvg) steerWheelSvg.style.transform = "rotate(0deg)";
  }
}

function getWheelPointerAngle(e) {
  const rect = steerWheelWrap.getBoundingClientRect();
  const cx = rect.left + rect.width / 2;
  const cy = rect.top + rect.height / 2;
  return (Math.atan2(e.clientY - cy, e.clientX - cx) * 180) / Math.PI;
}

if (steerWheelWrap && steerWheelSvg) {
  steerWheelWrap.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    wheelActiveDrag = true;
    wheelPointerId = e.pointerId;
    wheelLastAngle = getWheelPointerAngle(e);
    try { steerWheelWrap.setPointerCapture(e.pointerId); } catch {}
  });
  steerWheelWrap.addEventListener("pointermove", (e) => {
    if (!wheelActiveDrag || e.pointerId !== wheelPointerId) return;
    e.preventDefault();
    const cur = getWheelPointerAngle(e);
    let delta = cur - wheelLastAngle;
    while (delta > 180) delta -= 360;
    while (delta < -180) delta += 360;
    wheelLastAngle = cur;
    wheelAngleDeg = Math.max(-MAX_WHEEL_DEG, Math.min(MAX_WHEEL_DEG, wheelAngleDeg + delta));
    wheelSteer = -wheelAngleDeg / MAX_WHEEL_DEG; // CCW (left) => +1, CW (right) => -1
    steerWheelSvg.style.transform = `rotate(${wheelAngleDeg.toFixed(1)}deg)`;
  });
  const endWheel = (e) => {
    if (e.pointerId !== undefined && e.pointerId !== wheelPointerId) return;
    wheelActiveDrag = false;
    wheelPointerId = null;
  };
  steerWheelWrap.addEventListener("pointerup", endWheel);
  steerWheelWrap.addEventListener("pointercancel", endWheel);
  window.addEventListener("blur", () => {
    wheelActiveDrag = false;
    wheelPointerId = null;
  });
}

// 3D Landing Website Showcase Tabs & Drag-to-Orbit
document.querySelectorAll(".web3d-tab").forEach((btn) => {
  btn.addEventListener("click", () => {
    window.__web3dTour = btn.dataset.tour || "lake";
    document.querySelectorAll(".web3d-tab").forEach((b) => b.classList.toggle("active", b === btn));
  });
});
let web3dDragging = false;
let web3dLastX = 0;
let web3dLastY = 0;
canvas.addEventListener("pointerdown", (e) => {
  if (started) return;
  web3dDragging = true;
  web3dLastX = e.clientX;
  web3dLastY = e.clientY;
});
window.addEventListener("pointermove", (e) => {
  if (!web3dDragging || started) return;
  window.__web3dYaw = (window.__web3dYaw || 0) + (e.clientX - web3dLastX) * 0.008;
  window.__web3dPitch = Math.max(-0.45, Math.min(0.65, (window.__web3dPitch || 0) + (e.clientY - web3dLastY) * 0.004));
  web3dLastX = e.clientX;
  web3dLastY = e.clientY;
});
window.addEventListener("pointerup", () => { web3dDragging = false; });

window.addEventListener("keydown", (e) => {
  if (e.target.tagName === "INPUT") return;
  keys.add(e.code);
  if (!started) return;
  if (e.code === "Space" && !e.repeat && playerMode === "walking") {
    e.preventDefault();
    jumpQueued = true;
  }
  if (e.code === "KeyH" && playerMode === "driving") audioService.playHorn();
  if (e.code === "KeyF" || e.code === "KeyE") handleContextInteract();
  if (e.code === "KeyC" || e.code === "KeyV") cycleCamera();
  if (e.code === "KeyG") { garageModal.classList.toggle("hidden"); mapModal.classList.add("hidden"); settingsModal.classList.add("hidden"); }
  if (e.code === "KeyM") { toggleMapModal(); garageModal.classList.add("hidden"); settingsModal.classList.add("hidden"); }
  if (e.code === "KeyT") { e.preventDefault(); toggleChatPanel(); }
  if (e.code === "Escape") { mapModal.classList.add("hidden"); garageModal.classList.add("hidden"); settingsModal.classList.add("hidden"); toggleChatPanel(false); }
  if (e.code === "KeyR") resetVehicle();
});
window.addEventListener("keyup", (e) => keys.delete(e.code));

document.querySelectorAll(".touch-btn").forEach((btn) => {
  const k = btn.dataset.ctrl;
  const on = (e) => { e.preventDefault(); touch[k] = true; };
  const off = (e) => { e.preventDefault(); touch[k] = false; };
  btn.addEventListener("pointerdown", on);
  btn.addEventListener("pointerup", off);
  btn.addEventListener("pointercancel", off);
  btn.addEventListener("pointerleave", off);
});

function startGame() {
  const enteredName = (playerNameInput?.value || "").trim().slice(0, 20);
  if (!enteredName) {
    if (nameError) nameError.classList.remove("hidden");
    playerNameInput?.focus();
    return;
  }
  if (nameError) nameError.classList.add("hidden");
  profile.playerName = enteredName;
  saveProfile(profile);

  const hiLabel = enteredName.toLowerCase() === "deepesh" ? "दीपेश" : "You • आप";
  setAvatarLabel(playerMesh, enteredName, hiLabel);
  setAvatarLabel(riderMesh, enteredName, hiLabel);
  multiplayer.setName(enteredName);
  multiplayer.broadcastState({
    x: vehicle.x,
    z: vehicle.z,
    heading: vehicle.heading,
    mode: playerMode,
    vehicleId: currentVehicleId,
    speed: vehicle.speed,
  }, true);

  started = true;
  audioService.unlock();
  audioManager.init(camera, scene);
  // Gently hint landscape orientation on mobile devices when supported
  if (screen.orientation && typeof screen.orientation.lock === "function" && window.matchMedia("(pointer: coarse)").matches) {
    screen.orientation.lock("landscape").catch(() => {});
  }
  startOverlay.classList.add("hidden");
  for (const el of [walletCard, radioMini, gpsCard, minimapWrap, jobBar, speedPill]) el.classList.remove("hidden");
  openFreeMap.initMiniMap(ofmMiniEl, minimap);
  syncTouchVisibility();
  updateProfileUI();
  updateJobUI();
  updateModeUI();
  applyEnvironment();
  // Snap chase camera immediately behind vehicle so Play Now never starts off-center
  {
    const sinH = Math.sin(vehicle.heading), cosH = Math.cos(vehicle.heading);
    const pZoom = camera.aspect < 1 ? 1.45 : 1.0;
    camera.position.set(
      vehicle.x + sinH * currentSpec.camBack * pZoom,
      currentSpec.camHeight * (camera.aspect < 1 ? 1.15 : 1.0),
      vehicle.z + cosH * currentSpec.camBack * pZoom
    );
    camera.lookAt(vehicle.x - sinH * 11, 1.15, vehicle.z - cosH * 11);
  }
  const mMode = audioService.getMusicMode();
  musicBtn.textContent = mMode.id === "off" ? "🔇" : "♪";
  showToast("info", `Welcome ${enteredName}! Bhopal Radio: ${mMode.label}`, `स्वागत है ${enteredName}! भोपाल रेडियो शुरू!`);
}

playBtn.addEventListener("click", startGame);
playerNameInput?.addEventListener("input", () => {
  if (nameError && playerNameInput.value.trim()) nameError.classList.add("hidden");
});
playerNameInput?.addEventListener("keydown", (e) => {
  if (e.key === "Enter") {
    e.preventDefault();
    startGame();
  }
});

function syncRadioUI(info) {
  const tr = info || audioService.getTrackInfo();
  if (radioStationEl) radioStationEl.textContent = tr.station;
  if (radioTitleEl) radioTitleEl.textContent = tr.title;
  if (radioPlayBtn) radioPlayBtn.textContent = tr.isPlaying ? "⏸" : "▶";
  musicBtn.textContent = tr.modeId === "off" || !tr.isPlaying ? "🔇" : "♪";
}
audioService.setOnTrackChange(syncRadioUI);

musicBtn.addEventListener("click", () => {
  const m = audioService.cycleMusic();
  syncRadioUI();
  showToast("info", `Radio: ${m.label}`, `रेडियो: ${m.hi}`);
});
radioPlayBtn?.addEventListener("click", () => {
  const tr = audioService.togglePlayPause();
  syncRadioUI(tr);
});
radioNextBtn?.addEventListener("click", () => {
  const tr = audioService.nextTrack();
  syncRadioUI(tr);
  showToast("info", `Now Playing: ${tr.title}`, `अब बज रहा है: ${tr.title}`);
});
radioStationBtn?.addEventListener("click", () => {
  const m = audioService.cycleMusic();
  syncRadioUI();
  showToast("info", `Radio: ${m.label}`, `रेडियो: ${m.hi}`);
});

function withTimeout(promise, ms = 600) {
  return Promise.race([
    promise,
    new Promise((_, reject) => setTimeout(() => reject(new Error("timeout")), ms)),
  ]);
}

rotateBtn.addEventListener("click", async () => {
  try {
    const isLandscape = window.innerWidth > window.innerHeight;
    if (!document.fullscreenElement && document.documentElement.requestFullscreen && !isLandscape) {
      await withTimeout(document.documentElement.requestFullscreen(), 500).catch(() => {});
    }
    if (screen.orientation && typeof screen.orientation.lock === "function") {
      if (isLandscape) {
        screen.orientation.unlock?.();
        showToast("info", "Rotation unlocked", "रोटेशन अनलॉक हो गया");
      } else {
        await withTimeout(screen.orientation.lock("landscape"), 600);
        showToast("success", "Landscape mode activated", "हॉरिजॉन्टल मोड चालू");
      }
      return;
    }
  } catch {
    // Fallback for browsers / webviews (like iOS Safari) that disallow JS orientation lock
  }
  showToast("info", "Rotate your phone horizontally", "फ़ोन को आड़ा (Landscape) घुमाएं");
});

musicVol.addEventListener("input", () => {
  audioService.setMusicVolume(Number(musicVol.value) / 100);
});

jobBtn.addEventListener("click", () => (mission ? cancelMission() : startMission()));
garageBtn.addEventListener("click", () => garageModal.classList.toggle("hidden"));
garageCloseBtn.addEventListener("click", () => garageModal.classList.add("hidden"));
modeBtn.addEventListener("click", togglePlayerMode);
camBtn.addEventListener("click", cycleCamera);
hornBtn.addEventListener("click", () => audioService.playHorn());
function toggleMapModal() {
  const willOpen = mapModal.classList.contains("hidden");
  mapModal.classList.toggle("hidden");
  if (willOpen) {
    openFreeMap.initFullMap(ofmFullEl, (id, label) => {
      const match = activePois().find((p) => p.id === id);
      if (match) {
        customWaypoint = { id: match.id, x: match.x, z: match.z, nameEn: match.nameEn, nameHi: match.nameHi };
        updateBeaconVisual();
        mapModal.classList.add("hidden");
        showToast("info", `Waypoint set: ${match.nameEn}`, `रास्ता सेट: ${match.nameHi}`);
      } else {
        showToast("info", `Viewing ${label}`, label);
      }
    });
  }
}
mapBtn.addEventListener("click", toggleMapModal);
mapCloseBtn.addEventListener("click", () => mapModal.classList.add("hidden"));
mapSearch.addEventListener("input", () => renderPoiList(mapSearch.value));
settingsBtn.addEventListener("click", () => settingsModal.classList.toggle("hidden"));

function openNewYearModal() {
  if (!nyModal) return;
  const cd = getNewYearCountdownIST();
  if (nyCountdownEl) nyCountdownEl.textContent = cd.label;
  if (nyPreviewText) {
    nyPreviewText.textContent = `Happy New Year 2027 from ${profile.playerName || "Deepesh"}! Riding through Bhopal's Upper Lake & VIP Road (${profile.rides} rides • ₹${profile.cash}). Share your wish on WhatsApp!`;
  }
  nyModal.classList.remove("hidden");
  fireworks2027.triggerBurst(vehicle.x, vehicle.z);
}
nyBtn?.addEventListener("click", openNewYearModal);
nyCloseBtn?.addEventListener("click", () => nyModal?.classList.add("hidden"));
nyWhatsappBtn?.addEventListener("click", () => {
  openWhatsAppShare(profile.playerName, profile.rides, profile.cash);
  showToast("success", "Opening WhatsApp to share your 2027 Bhopal wish!", "व्हाट्सएप पर 2027 की शुभकामनाएं भेजें!");
});
nyCopyBtn?.addEventListener("click", async () => {
  const res = await nativeOrCopyShare(profile.playerName, profile.rides, profile.cash);
  if (res === "shared" || res === "copied") {
    showToast("success", "2027 Wish link copied / shared!", "2027 शुभकामना लिंक कॉपी हो गया!");
  }
});
nyFwBtn?.addEventListener("click", () => {
  const next = !fireworks2027.isEnabled();
  fireworks2027.setEnabled(next);
  if (nyFwBtn) nyFwBtn.textContent = next ? "🎇 Fireworks: ON" : "🎇 Fireworks: OFF";
  if (next) fireworks2027.triggerBurst(vehicle.x, vehicle.z);
});
settingsCloseBtn.addEventListener("click", () => settingsModal.classList.add("hidden"));
resetBtn.addEventListener("click", () => { resetVehicle(); settingsModal.classList.add("hidden"); });

timeBtn.addEventListener("click", () => {
  const m = timeService.cycleMode();
  applyEnvironment();
  showToast("info", `Time mode: ${m.toUpperCase()}`, `समय मोड: ${m.toUpperCase()}`);
});
weatherBtn.addEventListener("click", () => {
  const m = weatherService.cycleOverride();
  applyEnvironment();
  showToast("info", `Weather mode: ${m.toUpperCase()}`, `मौसम मोड: ${m.toUpperCase()}`);
});
langBtn.addEventListener("click", () => {
  const order = ["bilingual", "en", "hi"];
  profile.language = order[(order.indexOf(profile.language) + 1) % order.length];
  saveProfile(profile);
  updateJobUI();
  updateModeUI();
  showToast("info", `Language: ${profile.language.toUpperCase()}`, `भाषा: ${profile.language.toUpperCase()}`);
});
audioToggle.addEventListener("change", () => {
  const muted = !audioToggle.checked;
  audioService.setMuted(muted);
  audioManager.setMuted(muted);
});
const bindVolSlider = (id, key) => {
  const el = $(id);
  if (el) {
    el.addEventListener("input", () => {
      audioManager.setVolumes({ [key]: Number(el.value) / 100 });
    });
  }
};
bindVolSlider("vol-vehicle", "vehicle");
bindVolSlider("vol-env", "environment");
bindVolSlider("vol-weather", "weather");
bindVolSlider("vol-char", "character");
const getGfxTargets = () => ({
  scene,
  composerPass: bloomPass,
  godRaysPass,
  cinematicPass,
  rainPoints: rainSystem,
  sunLight: sun,
  worldManager,
  vegetationGroup: bhopalVegetation.group,
  effectsManager,
});

function syncGfxControlsFromState() {
  const s = performanceManager.settings;
  if ($("gfx-res-scale")) { $("gfx-res-scale").value = String(Math.round(s.resolutionScale * 100)); $("res-scale-val").textContent = `${Math.round(s.resolutionScale * 100)}%`; }
  if ($("gfx-render-dist")) { $("gfx-render-dist").value = String(s.renderDistance); $("render-dist-val").textContent = `${s.renderDistance}m`; }
  if ($("gfx-traffic-dens")) { $("gfx-traffic-dens").value = String(Math.round(s.trafficDensity * 100)); $("traffic-dens-val").textContent = `${Math.round(s.trafficDensity * 100)}%`; }
  if ($("gfx-ped-dens")) { $("gfx-ped-dens").value = String(Math.round(s.pedestrianDensity * 100)); $("ped-dens-val").textContent = `${Math.round(s.pedestrianDensity * 100)}%`; }
  if ($("gfx-tex-qual")) $("gfx-tex-qual").value = s.textureQuality;
  if ($("gfx-shadows")) $("gfx-shadows").checked = s.shadows;
  if ($("gfx-reflections")) $("gfx-reflections").checked = s.reflections;
  if ($("gfx-vegetation")) $("gfx-vegetation").checked = s.vegetation;
  if ($("gfx-weather")) $("gfx-weather").checked = s.weatherEffects;
  if ($("gfx-bloom")) $("gfx-bloom").checked = s.bloom;
  if ($("gfx-ao")) $("gfx-ao").checked = s.ambientOcclusion;
  if ($("gfx-aa")) $("gfx-aa").checked = s.antiAliasing;
}

gfxSelect.addEventListener("change", () => {
  const q = gfxSelect.value;
  performanceManager.setQuality(q, getGfxTargets());
  useComposer = q !== "low" && (performanceManager.settings.bloom || performanceManager.settings.ambientOcclusion || performanceManager.settings.antiAliasing);
  syncGfxControlsFromState();
  showToast("info", `Graphics: ${q.toUpperCase()}`, `ग्राफ़िक्स: ${q.toUpperCase()}`);
});

const bindCustomGfx = (id, key, transform, isCheckbox = false) => {
  const el = $(id);
  if (!el) return;
  el.addEventListener(isCheckbox ? "change" : "input", () => {
    const val = isCheckbox ? el.checked : transform(el.value);
    performanceManager.updateCustomSetting(key, val, getGfxTargets());
    gfxSelect.value = "custom";
    useComposer = performanceManager.settings.bloom || performanceManager.settings.ambientOcclusion || performanceManager.settings.antiAliasing;
    syncGfxControlsFromState();
  });
};
bindCustomGfx("gfx-res-scale", "resolutionScale", (v) => Number(v) / 100);
bindCustomGfx("gfx-render-dist", "renderDistance", (v) => Number(v));
bindCustomGfx("gfx-traffic-dens", "trafficDensity", (v) => Number(v) / 100);
bindCustomGfx("gfx-ped-dens", "pedestrianDensity", (v) => Number(v) / 100);
bindCustomGfx("gfx-tex-qual", "textureQuality", (v) => v);
bindCustomGfx("gfx-shadows", "shadows", null, true);
bindCustomGfx("gfx-reflections", "reflections", null, true);
bindCustomGfx("gfx-vegetation", "vegetation", null, true);
bindCustomGfx("gfx-weather", "weatherEffects", null, true);
bindCustomGfx("gfx-bloom", "bloom", null, true);
bindCustomGfx("gfx-ao", "ambientOcclusion", null, true);
bindCustomGfx("gfx-aa", "antiAliasing", null, true);

window.addEventListener("resize", () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  composer.setSize(window.innerWidth, window.innerHeight);
  bloomPass.setSize(window.innerWidth, window.innerHeight);
  syncTouchVisibility();
});

// --- Main Loop ---
let prevTime = performance.now();
let envTick = 0;
let fpsFrames = 0;
let fpsAcc = 0;

function animate(now) {
  try { renderer.compile(scene, camera); } catch {}
requestAnimationFrame(animate);
  const dt = Math.min((now - prevTime) / 1000, 0.05);
  const elapsedSec = now / 1000;
  prevTime = now;

  // Real FPS telemetry
  fpsFrames += 1;
  fpsAcc += dt;
  const shouldUpdatePerf = fpsAcc >= 1.0 && perfDetail;
  const perfFps = shouldUpdatePerf ? Math.round(fpsFrames / fpsAcc) : 0;
  if (shouldUpdatePerf) {
    fpsFrames = 0;
    fpsAcc = 0;
  }

  // Periodic live clock/weather update
  envTick += dt;
  const wet = weatherService.stepWetness(dt);
  const wState = weatherService.getEffectiveState();
  if (envTick > 1.0) { envTick = 0; applyEnvironment(); }

  // Update Upper Lake 2027 New Year Fireworks & Countdown
  const tNow = timeService.getCurrentState();
  const fwAnchorX = started ? (playerMode === "driving" ? vehicle.x : human.x) : 0;
  const fwAnchorZ = started ? (playerMode === "driving" ? vehicle.z : human.z) : 0;
  worldManager.updateStreaming(fwAnchorX, fwAnchorZ);
  performanceManager.updateFrustum();
  if (Math.random() < 0.02) worldManager.disposeFarChunks(fwAnchorX, fwAnchorZ);
  bhopalVegetation.update(elapsedSec, wState.windSpeedKmh || 10);
  environmentManager.updateTimeUniform(elapsedSec, fwAnchorX, fwAnchorZ);
  effectsManager.update(dt, {
    elapsedSec,
    px: fwAnchorX,
    pz: fwAnchorZ,
    playerMode,
    vehicle,
    vehicleId: currentVehicleId,
    vehicleHit: Boolean(window.__lastVehHit),
    humanSpeed: Math.abs(characterCtrl.currentSpeed || 0),
    humanGrounded: characterCtrl.grounded,
    isNight: tNow.isNight,
    rainIntensity: wState.rainIntensity,
    wetness: wet,
    windSpeedKmh: wState.windSpeedKmh || 10,
    tempC: wState.tempC || 26,
  });
  lightingManager.followPlayer(fwAnchorX, fwAnchorZ);
  lightingManager.stepWeatherLightning(dt, Boolean(wState.thunder));
  updateGodRaysPass(godRaysPass, camera, sunDisc.position, {
    isNight: tNow.isNight,
    rainIntensity: wState.rainIntensity,
    fogDensity: scene.fog.density,
  });
  updateCinematicPass(cinematicPass, {
    elapsedSec,
    kmh: playerMode === "driving" ? Math.round(Math.abs(vehicle.speed) * currentSpec.speedScale) : 0,
    rainIntensity: wState.rainIntensity,
    settings: cameraManager.settings,
    quality: performanceManager.quality,
  });
  if (playerMode === "driving" && (currentVehicleId === "tirri" || currentVehicleId === "tirrii")) {
    const throttleOn = keys.has("KeyW") || keys.has("ArrowUp") || touch.gas;
    const brakeOn = keys.has("KeyS") || keys.has("ArrowDown") || touch.brake;
    const ev = tirriVehicle.step(dt, vehicle.speed, throttleOn, brakeOn, vehicle.x, vehicle.z);
    fuel = ev.battery;
  }
  fireworks2027.update(dt, tNow.isNight, fwAnchorX, fwAnchorZ);
  if (nyCountdownEl && !nyModal?.classList.contains("hidden")) {
    nyCountdownEl.textContent = getNewYearCountdownIST().label;
  }

  // Water shader time, ripples, drifting clouds & bobbing boats
  KIT_U.uT.value = elapsedSec;
  if (waterMat) waterMat.uniforms.uTime.value = elapsedSec;
  waterTex.offset.x += dt * (0.014 + wet * 0.02);
  waterTex.offset.y += dt * (0.008 + wet * 0.015);
  if (clouds) {
    for (const c of clouds) { c.position.x += dt * 1.8; if (c.position.x > 380) c.position.x = -380; }
  }
  boats.forEach((b, i) => {
    b.position.y = -0.22 + Math.sin(elapsedSec * 1.4 + i * 2) * (0.14 + wet * 0.12);
    b.rotation.z = Math.sin(elapsedSec * 1.1 + i) * (0.03 + wet * 0.025);
  });

  // 3D Rain streaks + pedestrian umbrellas + auto windshield wiper
  const isRaining = wState.rainIntensity > 0.08;
  for (const p of cityPlayers) {
    if (p.mesh.userData.umbrella) p.mesh.userData.umbrella.visible = isRaining;
  }
  if (passengerNpc.userData.umbrella) passengerNpc.userData.umbrella.visible = isRaining;
  if (playerMesh.userData.umbrella) playerMesh.userData.umbrella.visible = isRaining && playerMode === "walking";
  if (autoMesh.userData.wiperPivot) {
    autoMesh.userData.wiperPivot.rotation.z = isRaining
      ? -0.2 + Math.sin(elapsedSec * 7.5) * 0.95
      : -1.1;
  }

  if (isRaining) {
    rainSystem.visible = true;
    rainMat.opacity = 0.25 + wState.rainIntensity * 0.48;
    const pos = rainGeo.attributes.position.array;
    const px = playerMode === "driving" ? vehicle.x : human.x;
    const pz = playerMode === "driving" ? vehicle.z : human.z;
    for (let i = 0; i < RAIN_COUNT; i++) {
      pos[i * 3 + 1] -= dt * (42 + wState.rainIntensity * 22);
      if (pos[i * 3 + 1] < 0) {
        pos[i * 3] = px + (Math.random() - 0.5) * 140;
        pos[i * 3 + 1] = 45 + Math.random() * 15;
        pos[i * 3 + 2] = pz + (Math.random() - 0.5) * 140;
      }
    }
    rainGeo.attributes.position.needsUpdate = true;
  } else {
    rainSystem.visible = false;
  }

  // Traffic slows naturally in rain
  const weatherSpeedMult = 1 - wet * 0.28;
  updateSignalsAndTraffic(elapsedSec, dt, weatherSpeedMult, wState.rainIntensity, tNow.istHour24);
  updateCityPlayers(now, dt);

  // Controls
  const gas = started && (keys.has("KeyW") || keys.has("ArrowUp") || touch.gas);
  const brake = started && (keys.has("KeyS") || keys.has("ArrowDown") || touch.brake);
  const left = started && (keys.has("KeyA") || keys.has("ArrowLeft") || touch.left);
  const right = started && (keys.has("KeyD") || keys.has("ArrowRight") || touch.right);
  // Smoothly auto-return circular steering wheel to center when released
  if (!wheelActiveDrag && Math.abs(wheelAngleDeg) > 0.2) {
    wheelAngleDeg *= Math.pow(0.002, dt);
    if (Math.abs(wheelAngleDeg) < 0.35) wheelAngleDeg = 0;
    wheelSteer = -wheelAngleDeg / MAX_WHEEL_DEG;
    if (steerWheelSvg) steerWheelSvg.style.transform = `rotate(${wheelAngleDeg.toFixed(1)}deg)`;
  }

  const keySteer = (left ? 1 : 0) - (right ? 1 : 0);
  const steerDir = Math.abs(wheelSteer) > 0.02 ? wheelSteer : keySteer;

  if (playerMode === "driving") {
    const onAsphalt = activeDistrict === "osm"
      ? (osmCity ? Math.abs(vehicle.z - osmCity.vipSpawn.z) < 12 || osmCity.getRoadNameAt(vehicle.x, vehicle.z) !== "Bhopal Street" : true)
      : Math.abs(vehicle.z - 18) < 12 || Math.abs(vehicle.z - 116) < 11 || Math.abs(vehicle.x) < 11 || Math.abs(vehicle.x - 135) < 11 || Math.abs(vehicle.x + 135) < 11;
    const grip = (1 - wet * 0.28) * (onAsphalt ? 1.0 : 0.72);
    const topCap = currentSpec.maxSpeed * (1 - wet * 0.12) * (onAsphalt ? 1.0 : 0.58);
    if (!onAsphalt && Math.abs(vehicle.speed) > 1.5 && mission?.stats) {
      mission.stats.offroadSec += dt;
    }
    if (gas && fuel > 0.2) {
      vehicle.speed += currentSpec.accel * grip * dt;
      fuel = Math.max(0.2, fuel - dt * currentSpec.fuelRate);
    } else if (brake) {
      vehicle.speed -= currentSpec.brake * grip * dt;
      if (Math.abs(vehicle.speed) > 14 && mission?.stats && now - mission.stats.lastBrakeAt > 1200) {
        mission.stats.lastBrakeAt = now;
        mission.stats.hardBrakes += 1;
      }
    } else {
      vehicle.speed *= Math.pow(onAsphalt ? (wet > 0.2 ? 0.42 : 0.28) : 0.12, dt);
    }
    vehicle.speed = Math.max(-currentSpec.reverseMax, Math.min(topCap, vehicle.speed));

    if (Math.abs(vehicle.speed) > 0.6) {
      const turnFactor = Math.min(1, Math.abs(vehicle.speed) / 12) * (vehicle.speed >= 0 ? 1 : -1);
      vehicle.heading += steerDir * currentSpec.turnRate * turnFactor * dt;
    }

    vehicle.x += -Math.sin(vehicle.heading) * vehicle.speed * dt;
    vehicle.z += -Math.cos(vehicle.heading) * vehicle.speed * dt;
    const res = resolveCollisions(vehicle.x, vehicle.z, currentSpec.colRadius, false, true);
    window.__lastVehHit = res.hit;
    if (res.hit && Math.abs(vehicle.speed) > 5) {
      cameraManager.addShake(Math.min(0.28, Math.abs(vehicle.speed) * 0.012));
      if (mission?.stats && now - mission.stats.lastColAt > 1200) {
        mission.stats.lastColAt = now;
        mission.stats.collisions += 1;
      }
    }
    const xLim = activeDistrict === "osm" ? 1800 : CONFIG.worldHalfX;
    const zMin = activeDistrict === "osm" ? -1800 : activeDistrict === "kolar" ? -155 : 4.8;
    const zMax = activeDistrict === "osm" ? 1800 : activeDistrict === "kolar" ? 155 : CONFIG.worldMaxZ;
    vehicle.x = Math.max(-xLim, Math.min(xLim, res.x));
    vehicle.z = Math.max(zMin, Math.min(zMax, res.z));
    // Follow vehicle with directional sun shadow frustum across the whole 4km real OSM city
    sun.position.set(vehicle.x - 120, 110, vehicle.z - 140);
    sun.target.position.set(vehicle.x, 0, vehicle.z);
    if (res.hit) vehicle.speed *= 0.42;

    const targetLean = steerDir * Math.min(1, Math.abs(vehicle.speed) / 28) * currentSpec.leanMax;
    vehicle.lean += (targetLean - vehicle.lean) * Math.min(1, dt * 8);
    let bumpOffset = 0;
    if (Math.abs(vehicle.speed) > 1.5 && roadBumps) {
      for (let bi = 0; bi < roadBumps.length; bi++) {
        const rb = roadBumps[bi];
        const d = Math.hypot(vehicle.x - rb.x, vehicle.z - rb.z);
        if (d < rb.radius) {
          bumpOffset = (rb.kind === "pothole" ? -1 : 1) * rb.strength * Math.sin((1 - d / rb.radius) * Math.PI);
          break;
        }
      }
    }
    cameraManager.setBump(bumpOffset);
    if (Math.abs(bumpOffset) > 0.08) cameraManager.addShake(0.08);
    const bounce = (Math.abs(vehicle.speed) > 1 ? Math.sin(elapsedSec * 18) * currentSpec.bounceAmp : 0) + bumpOffset;
    autoMesh.position.set(vehicle.x, 0.3 + bounce, vehicle.z);
    autoMesh.rotation.y = vehicle.heading;
    autoMesh.rotation.z = vehicle.lean;
    autoMesh.rotation.x = bumpOffset * 0.25;
    // Reactive brake lights glow brighter when braking or reversing
    if (autoMesh.userData.brakeMats) {
      const braking = brake || vehicle.speed < -0.5;
      for (const bm of autoMesh.userData.brakeMats) bm.emissiveIntensity = braking ? 3.2 : 1.0;
    }
    for (const w of (autoMesh.userData.wheels || [])) w.rotation.x -= vehicle.speed * dt * 1.4;
    if (autoMesh.userData.frontPivot) {
      autoMesh.userData.frontPivot.rotation.y += (steerDir * 0.42 - autoMesh.userData.frontPivot.rotation.y) * Math.min(1, dt * 10);
    }
  } else {
    const sprint = keys.has("ShiftLeft") || keys.has("ShiftRight") || walkRunActive;
    const crouch = keys.has("KeyX") || keys.has("ControlLeft") || walkCrouchActive;
    const dir = (gas ? 1 : 0) - (brake ? 1 : 0);
    characterCtrl.update(
      dt,
      { dir, steerDir, sprinting: sprint, crouching: crouch, jumpRequested: jumpQueued },
      elapsedSec,
      (nx, nz) => {
        const res = resolveCollisions(nx, nz, 1.0, true, true);
        const xLim = activeDistrict === "osm" ? 1800 : CONFIG.worldHalfX;
        const clampedX = Math.max(-xLim, Math.min(xLim, res.x));
        const clampedZ = activeDistrict === "osm"
          ? Math.max(-1800, Math.min(1800, res.z))
          : activeDistrict === "kolar"
            ? Math.max(-155, Math.min(155, res.z))
            : Math.max(-72, Math.min(CONFIG.worldMaxZ, res.z)); // Swim out into Upper Lake!
        return { x: clampedX, z: clampedZ };
      }
    );
    // Check whether walking player is inside Upper Lake (and not on the Boat Club wooden pier)
    const onPierNow = Math.abs(human.x + 14) < 12.5 && human.z > -40;
    isSwimming = activeDistrict === "vip" && human.z < 0.2 && !onPierNow;
    if (isSwimming && !wasSwimming) {
      showToast("info", "Swimming in Upper Lake (Bhojtal)!", "बड़े तालाब में तैर रहे हैं!");
    }
    wasSwimming = isSwimming;
    if (isSwimming) {
      const bob = Math.sin(elapsedSec * 4.2) * 0.14;
      characterCtrl.root.position.y = -1.05 + bob;
      characterCtrl.activeMesh.rotation.x = dir !== 0 ? 0.52 : 0.12;
      const ud = playerMesh.userData;
      if (!characterCtrl.usingGlb && ud.armL && ud.armR) {
        const stroke = elapsedSec * (dir !== 0 ? 6.5 : 2.2);
        ud.armL.rotation.x = -1.2 + Math.sin(stroke) * 0.9;
        ud.armR.rotation.x = -1.2 - Math.sin(stroke) * 0.9;
      }
      swimRipple.visible = true;
      swimRipple.position.set(human.x, -0.32, human.z);
      const rs = 1 + ((elapsedSec * 1.4) % 1) * 1.35;
      swimRipple.scale.set(rs, rs, 1);
      swimRipple.material.opacity = 0.65 * (1 - ((elapsedSec * 1.4) % 1));
    } else {
      characterCtrl.activeMesh.rotation.x = 0;
      swimRipple.visible = false;
    }
    jumpQueued = false;
    autoMesh.position.set(vehicle.x, 0.3, vehicle.z);
    autoMesh.rotation.y = vehicle.heading;
    autoMesh.rotation.z = 0;
  }

  // Update Spatial 3D Audio + Radio Service
  const surfaceKind = human.inWater || fwAnchorZ < -48
    ? "water"
    : Math.hypot(fwAnchorX - (-35), fwAnchorZ - 115) < 28
      ? "gravel"
      : Math.abs(fwAnchorZ - 18) < 10.5 || Math.abs(fwAnchorX) < 10
        ? "asphalt"
        : Math.abs(fwAnchorZ - 18) < 14
          ? "concrete"
          : Math.abs(fwAnchorX - 60) < 25 && Math.abs(fwAnchorZ - 32) < 20
            ? "tiles"
            : wet > 0.35
              ? "mud"
              : "grass";
  audioManager.update(dt, {
    px: fwAnchorX,
    pz: fwAnchorZ,
    playerMode,
    vehicleId: currentVehicleId,
    speed: started ? vehicle.speed : 0,
    isBraking: started && (keys.has("KeyS") || keys.has("ArrowDown") || touch.brake),
    isSteer: started && (keys.has("KeyA") || keys.has("KeyD") || keys.has("ArrowLeft") || keys.has("ArrowRight") || touch.left || touch.right || Math.abs(wheelAngleDeg) > 4),
    isReversing: started && vehicle.speed < -0.5,
    batteryPct: fuel,
    bumpImpulse: window.__lastVehHit ? 0.8 : 0,
    cameraMode: cameraManager.mode || cameraMode,
    rainIntensity: started ? wState.rainIntensity : 0,
    wetness: wet,
    windSpeedKmh: wState.windSpeedKmh || 10,
    npcVehicles,
    surface: surfaceKind,
    walkSpeed: Math.abs(characterCtrl.currentSpeed || 0),
    grounded: characterCtrl.grounded,
    queryNearby: (x, z, r) => physicsManager.queryNearby(x, z, r),
  });
  audioService.update(Math.abs(vehicle.speed), started && playerMode === "driving", started ? wState.rainIntensity : 0);

  if (beaconGroup.visible) {
    const s = 1 + Math.sin(now * 0.005) * 0.08;
    ring.scale.set(s, s, 1);
    passengerNpc.position.y = 0.3 + Math.abs(Math.sin(now * 0.004)) * 0.25;
  }

  if (started) {
    const kmh = Math.round(Math.abs(vehicle.speed) * currentSpec.speedScale);
    fuelFill.style.width = `${Math.round(fuel)}%`;

    if (playerMode === "driving") {
      speedVal.textContent = String(kmh);
      gearVal.textContent = vehicle.speed < -0.5 ? "R" : kmh < 2 ? "N" : kmh < 20 ? "1" : kmh < 42 ? "2" : kmh < 72 ? "3" : "4";

      const mode = cameraManager.mode;
      // Hide clutter in PHOTO mode for clean screenshots
      for (const el of [walletCard, radioMini, gpsCard, minimapWrap, speedPill]) {
        if (el) el.classList.toggle("hidden", mode === "PHOTO");
      }
      // Passing large bus camera shake
      if (npcVehicles && npcVehicles.length) {
        for (let ni = 0; ni < npcVehicles.length; ni++) {
          const nv = npcVehicles[ni];
          if (nv.isBus || (nv.speed && nv.speed > 8)) {
            const dist = Math.hypot(vehicle.x - nv.mesh.position.x, vehicle.z - nv.mesh.position.z);
            if (dist < 10.5) {
              cameraManager.addShake(0.035 * (1 - dist / 10.5));
            }
          }
        }
      }
      const sinH = Math.sin(vehicle.heading), cosH = Math.cos(vehicle.heading);
      const hasKitDriver = ["auto", "scooter", "bike", "hatchback", "sedan", "suv", "police"].includes(currentVehicleId);
      riderMesh.visible = playerMode === "driving" && !hasKitDriver && mode !== "DRIVER" && mode !== "BONNET";
      if (riderMesh.visible) {
        riderRocketbox.update(dt, 0, "sit");
      }
      const skidAmt = playerMode === "driving" && ((brake && kmh > 18) || (Math.abs(steerDir) > 0.5 && kmh > 34)) ? 0.75 : 0;
      kitSkids.mark("rearL", vehicle.x - Math.cos(vehicle.heading) * 1.1, vehicle.z + Math.sin(vehicle.heading) * 1.1, skidAmt);
      kitSkids.mark("rearR", vehicle.x + Math.cos(vehicle.heading) * 1.1, vehicle.z - Math.sin(vehicle.heading) * 1.1, skidAmt);
      if (skidAmt > 0.1 && Math.random() < 0.45) {
        kitBits.puff(vehicle.x + sinH * 1.5, 0.25, vehicle.z + cosH * 1.5, 2, [0.8, 0.82, 0.85], 0.55, 1.4, 0.28, 0.75);
      }
      kitBits.update(dt, window.innerHeight);
      if (riderMesh.visible && riderMesh.userData.headGroup) {
        riderMesh.userData.headGroup.rotation.y = steerDir * 0.24;
        riderMesh.userData.headGroup.rotation.x = Math.sin(elapsedSec * 1.6) * 0.025;
      }
      if (brake && kmh > 20) cameraManager.addShake(0.05);
      cameraManager.update(dt, {
        px: vehicle.x,
        py: 0.3,
        pz: vehicle.z,
        heading: vehicle.heading,
        speed: vehicle.speed,
        kmh,
        steerDir,
        braking: brake,
        vehicleId: currentVehicleId,
        spec: currentSpec,
        isWalking: false,
        elapsedSec,
      });
    } else {
      const sprintNow = keys.has("ShiftLeft") || keys.has("ShiftRight") || walkRunActive;
      const crouchNow = keys.has("KeyX") || keys.has("ControlLeft") || walkCrouchActive;
      speedVal.textContent = isSwimming ? "SWIM" : crouchNow ? "CROUCH" : sprintNow && Math.abs(characterCtrl.currentSpeed) > 1 ? "SPRINT" : Math.abs(characterCtrl.currentSpeed) > 1 ? "WALK" : "IDLE";
      gearVal.textContent = isSwimming ? "🌊" : crouchNow ? "🧎" : sprintNow ? "🏃" : "👣";
      if (!mission && jobText) {
        const nearVeh = Math.hypot(human.x - vehicle.x, human.z - vehicle.z) < 11.5;
        const nearNpc = !nearVeh && cityPlayers.some((p) => Math.hypot(p.x - human.x, p.z - human.z) < 9.5);
        if (nearVeh) jobText.textContent = fmtBi("Press E to Enter Vehicle", "वाहन में बैठने के लिए E दबाएं");
        else if (nearNpc) jobText.textContent = fmtBi("Press E to Talk", "बात करने के लिए E दबाएं");
        else jobText.textContent = fmtBi("Tap Start Fare for a passenger", "यात्री के लिए Start दबाएं");
      }
      // CharacterController owns player.glb AnimationMixer (idle/walk/run/crouch/jump)
      cameraManager.update(dt, {
        px: human.x,
        py: human.y,
        pz: human.z,
        heading: human.heading,
        speed: characterCtrl.currentSpeed || 0,
        isWalking: true,
        isSwimming,
        elapsedSec,
      });
    }

    checkMissionProgress(dt);
    updateGps();

    if (carvedMandir?.flag) {
      carvedMandir.flag.rotation.y = Math.sin(elapsedSec * 3.8) * 0.25;
    }
    if (lakeFlowers) {
      lakeFlowers.update(elapsedSec);
    }

    // Natural in-ride chatter from the seated passenger every ~14s!
    if (mission && mission.stage === "dropoff" && now - lastRideChatAt > 14000) {
      lastRideChatAt = now;
      const [en, hi] = HINDI_PASSENGER_LINES[rideChatIdx % HINDI_PASSENGER_LINES.length];
      rideChatIdx += 1;
      showToast("info", `Passenger: ${en}`, `यात्री: ${hi}`);
      appendChatMessage("Passenger", en, "peer");
      speechService.speak(hi, { role: "peer", preferHindi: true });
    }

    // Motu & Patlu gentle wave + proximity iconic dialogue triggers
    const ax = playerMode === "driving" ? vehicle.x : human.x;
    const az = playerMode === "driving" ? vehicle.z : human.z;
    for (const tp of toonPairs) {
      if (tp.district !== activeDistrict) continue;
      if (tp.mesh.userData.armR) {
        tp.mesh.userData.armR.rotation.z = -0.25 + Math.sin(elapsedSec * 2.8 + tp.x) * 0.14;
      }
      if (Math.hypot(ax - tp.x, az - tp.z) < 20 && now - lastToonDialogueAt > 9500 && now - tp.lastSaid > 16000) {
        const [en, hi] = tp.lines[tp.idx % tp.lines.length];
        tp.idx += 1;
        tp.lastSaid = now;
        lastToonDialogueAt = now;
        showToast("info", en, hi);
        appendChatMessage(tp.name, en.replace(`${tp.name}: `, ""), "toon");
        speechService.speak(hi.replace(/^[^:]+:\s*/, ""), {
          role: tp.name.toLowerCase(),
          preferHindi: true,
        });
      }
    }

    // Broadcast own live position & smoothly interpolate visible remote players
    const myX = playerMode === "driving" ? vehicle.x : human.x;
    const myZ = playerMode === "driving" ? vehicle.z : human.z;
    const myH = playerMode === "driving" ? vehicle.heading : human.heading;
    multiplayer.broadcastState({
      x: myX,
      z: myZ,
      heading: myH,
      mode: playerMode,
      vehicleId: currentVehicleId,
      speed: playerMode === "driving" ? vehicle.speed : 0,
    });
    multiplayer.pruneStale();
    for (const peer of multiplayer.getPeers()) {
      syncRemotePlayerVisual(peer);
      const rec = remotePlayers.get(peer.id);
      if (!rec) continue;
      const k = 1 - Math.exp(-10 * dt);
      rec.group.position.x += (peer.x - rec.group.position.x) * k;
      rec.group.position.z += (peer.z - rec.group.position.z) * k;
      let dh = peer.heading - rec.group.rotation.y;
      while (dh > Math.PI) dh -= Math.PI * 2;
      while (dh < -Math.PI) dh += Math.PI * 2;
      rec.group.rotation.y += dh * k;
    }
  } else {
    const tourPresets = {
      lake: { cx: 0, cz: -14, r: 46, h: 16, lookY: 2.5 },
      vehicle: { cx: vehicle.x, cz: vehicle.z, r: 10.5, h: 4.2, lookY: 1.6 },
      city: { cx: 35, cz: 45, r: 62, h: 24, lookY: 4 },
      promenade: { cx: -24, cz: -4, r: 22, h: 7.5, lookY: 2.2 },
    };
    const activeTour = window.__web3dTour || "lake";
    const tp = tourPresets[activeTour] || tourPresets.lake;
    const t = now * 0.00022 + (window.__web3dYaw || 0);
    const desiredX = tp.cx + Math.cos(t) * tp.r;
    const desiredY = Math.max(2.5, tp.h + (window.__web3dPitch || 0) * 14);
    const desiredZ = tp.cz + Math.sin(t) * tp.r;
    camera.position.lerp(new THREE.Vector3(desiredX, desiredY, desiredZ), 1 - Math.exp(-3.5 * dt));
    camera.lookAt(tp.cx, tp.lookY, tp.cz);
  }

  renderer.info.reset();
  if (useComposer) {
    composer.render();
  } else {
    renderer.render(scene, camera);
  }
  if (shouldUpdatePerf && perfDetail) {
    const info = renderer.info.render;
    const mem = renderer.info.memory;
    const jsMb = performance.memory ? `${Math.round(performance.memory.usedJSHeapSize / 1048576)}MB` : "n/a";
    perfDetail.textContent = `Perf: ${perfFps} FPS • ${info.calls} calls • ${Math.round(info.triangles / 1000)}k tris • Geo:${mem.geometries} Tex:${mem.textures} JS:${jsMb}`;
  }
}

try { renderer.compile(scene, camera); } catch {}
requestAnimationFrame(animate);
