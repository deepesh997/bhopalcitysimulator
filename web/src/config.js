// Shared configuration & geographically grounded Bhopal landmark registry.
// Coordinates © OpenStreetMap contributors (ODbL 1.0).

export const STORAGE_KEY = "bhopal_city_profile_v1";

export const CONFIG = {
  startingCash: 500,
  xpPerLevel: 250,
  baseFare: 80,
  farePerUnit: 0.35,
  minFare: 110,
  maxFare: 420,
  checkpointRadius: 20,
  roadWidth: 22,
  worldHalfX: 460,
  worldMinZ: -120,
  worldMaxZ: 445,
};

export const STOPS = [
  { id: "boat_club",       nameEn: "Boat Club Promenade",        nameHi: "बोट क्लब घाट",              x: 0,    z: 14 },
  { id: "vip_road_west",   nameEn: "VIP Road Sunset Point",      nameHi: "वीआईपी रोड सूर्यास्त पॉइंट", x: -135, z: 14 },
  { id: "vip_road_arch",   nameEn: "VIP Road Heritage Gate",     nameHi: "वीआईपी रोड द्वार",           x: 135,  z: 14 },
  { id: "shyamla_hills",   nameEn: "Shyamla Hills Viewpoint",    nameHi: "श्यामला हिल्स व्यूपॉइंट",     x: 135,  z: 120 },
  { id: "lake_view_chowk", nameEn: "Lake View Chowk",            nameHi: "लेक व्यू चौक",               x: 0,    z: 120 },
  { id: "lower_lake_gate", nameEn: "Lower Lake Overbridge Gate", nameHi: "छोटा तालाब पुल",             x: -135, z: 120 },
  { id: "new_market",      nameEn: "New Market Plaza",           nameHi: "न्यू मार्केट",               x: 220,  z: 120 },
  { id: "mp_nagar",        nameEn: "MP Nagar • DB City Mall",    nameHi: "एमपी नगर • डीबी मॉल",        x: 390,  z: 120 },
  { id: "rani_kamlapati",  nameEn: "Rani Kamlapati Station",     nameHi: "रानी कमलापति स्टेशन",        x: 390,  z: 260 },
  { id: "arera_colony",    nameEn: "Arera Colony & Shahpura",    nameHi: "अरेरा कॉलोनी • शाहपुरा",      x: 220,  z: 260 },
  { id: "bima_kunj",       nameEn: "Bima Kunj • Kolar Road",     nameHi: "बीमा कुंज • कोलार रोड",      x: 0,    z: 260 },
  { id: "mandakini",       nameEn: "Mandakini Square • Kolar",   nameHi: "मंदाकिनी चौराहा • कोलार",    x: 0,    z: 380 },
  { id: "van_vihar",       nameEn: "Van Vihar National Park",    nameHi: "वन विहार राष्ट्रीय उद्यान",    x: -320, z: 120 },
];

export const DEFAULT_PROFILE = {
  playerName: "",
  cash: CONFIG.startingCash,
  xp: 0,
  level: 1,
  completedRides: 0,
  totalEarned: 0,
  language: "bilingual",
};

export function loadProfile() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_PROFILE };
    const parsed = JSON.parse(raw);
    return {
      playerName: typeof parsed.playerName === "string" ? parsed.playerName.trim().slice(0, 20) : "",
      cash: Math.max(0, Math.floor(Number(parsed.cash) || DEFAULT_PROFILE.cash)),
      xp: Math.max(0, Math.floor(Number(parsed.xp) || 0)),
      level: Math.max(1, Math.floor(Number(parsed.level) || 1)),
      completedRides: Math.max(0, Math.floor(Number(parsed.completedRides) || 0)),
      totalEarned: Math.max(0, Math.floor(Number(parsed.totalEarned) || 0)),
      language: ["bilingual", "en", "hi"].includes(parsed.language) ? parsed.language : "bilingual",
    };
  } catch {
    return { ...DEFAULT_PROFILE };
  }
}

export function saveProfile(profile) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(profile));
  } catch {
    // Ignore storage quota errors in private browsing
  }
}
