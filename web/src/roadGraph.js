// Shared drivable road graph & A* GPS navigation router for Bhopal City Simulator.
// Both the minimap, full-screen map, and GPS route polyline consume this exact graph.

export const ROAD_NODES = {
  vip_west:       { id: "vip_west",       x: -135, z: 14,  road: "VIP Road",             nameEn: "VIP Road Sunset Point",   nameHi: "वीआईपी रोड सूर्यास्त पॉइंट" },
  boat_club:      { id: "boat_club",      x: 0,    z: 14,  road: "VIP Road",             nameEn: "Boat Club Promenade",     nameHi: "बोट क्लब घाट" },
  vip_east:       { id: "vip_east",       x: 135,  z: 14,  road: "VIP Road",             nameEn: "VIP Road Heritage Gate",  nameHi: "वीआईपी रोड द्वार" },
  lalghati:       { id: "lalghati",       x: -260, z: 14,  road: "Lalghati VIP Rd",      nameEn: "Lalghati Square",         nameHi: "लालघाटी चौराहा" },
  bairagarh:      { id: "bairagarh",      x: -410, z: 14,  road: "Bairagarh Hwy",        nameEn: "Bairagarh (Sant Hirdaram)", nameHi: "बैरागढ़" },
  peer_gate:      { id: "peer_gate",      x: -70,  z: -35, road: "Old Bhopal Rd",        nameEn: "Peer Gate • Old Bhopal",  nameHi: "पीर गेट • पुराना भोपाल" },
  chowk_bazaar:   { id: "chowk_bazaar",   x: 40,   z: -55, road: "Chowk Bazaar Rd",      nameEn: "Chowk Bazaar",            nameHi: "चौक बाज़ार" },
  taj_ul_masajid: { id: "taj_ul_masajid", x: -165, z: -55, road: "Taj-ul-Masajid Marg",  nameEn: "Taj-ul-Masajid",          nameHi: "ताज-उल-मसाजिद" },
  karond:         { id: "karond",         x: 135,  z: -85, road: "Karond Bypass",        nameEn: "Karond Mandi",            nameHi: "करोंद" },
  bhopal_jn:      { id: "bhopal_jn",      x: 310,  z: -40, road: "Hamidia Rd",           nameEn: "Bhopal Junction Station", nameHi: "भोपाल जंक्शन स्टेशन" },
  isbt:           { id: "isbt",           x: 340,  z: 70,  road: "ISBT Habiganj Rd",     nameEn: "ISBT Bus Terminal",       nameHi: "आईएसबीटी बस अड्डा" },
  board_office:   { id: "board_office",   x: 310,  z: 120, road: "Board Office Rd",      nameEn: "Board Office Square",     nameHi: "बोर्ड ऑफिस चौराहा" },
  roshanpura:     { id: "roshanpura",     x: 180,  z: 75,  road: "Roshanpura Marg",      nameEn: "Roshanpura Square",       nameHi: "रोशनपुरा चौराहा" },
  bharat_bhavan:  { id: "bharat_bhavan",  x: 65,   z: 70,  road: "Shamla Hills Rd",      nameEn: "Bharat Bhavan",           nameHi: "भारत भवन" },
  shaurya_smarak: { id: "shaurya_smarak", x: 265,  z: 190, road: "Arera Hills Rd",       nameEn: "Shaurya Smarak",          nameHi: "शौर्य स्मारक" },
  van_vihar:      { id: "van_vihar",      x: -320, z: 120, road: "Van Vihar Rd",         nameEn: "Van Vihar National Park", nameHi: "वन विहार राष्ट्रीय उद्यान" },
  vv_south:       { id: "vv_south",       x: -260, z: 260, road: "Ring Road",            nameEn: "Van Vihar South",         nameHi: "वन विहार साउथ" },
  lower_lake:     { id: "lower_lake",     x: -135, z: 120, road: "Shyamla Hills Rd",     nameEn: "Lower Lake (Chhota Talab)", nameHi: "छोटा तालाब पुल" },
  chowk:          { id: "chowk",          x: 0,    z: 120, road: "Lake View Marg",       nameEn: "Lake View Chowk",         nameHi: "लेक व्यू चौक" },
  shyamla:        { id: "shyamla",        x: 135,  z: 120, road: "Shyamla Hills Rd",     nameEn: "Shyamla Hills",           nameHi: "श्यामला हिल्स" },
  new_market:     { id: "new_market",     x: 220,  z: 120, road: "New Market Rd",        nameEn: "New Market",              nameHi: "न्यू मार्केट" },
  db_city_mall:   { id: "db_city_mall",   x: 350,  z: 132, road: "DB City Mall Rd",      nameEn: "DB City Mall",            nameHi: "डीबी सिटी मॉल" },
  mp_nagar:       { id: "mp_nagar",       x: 390,  z: 120, road: "MP Nagar Rd",          nameEn: "MP Nagar Zone I & II",    nameHi: "एमपी नगर" },
  bima_kunj:      { id: "bima_kunj",      x: 0,    z: 260, road: "Kolar Main Rd",        nameEn: "Bima Kunj • Kolar Road",  nameHi: "बीमा कुंज • कोलार रोड" },
  arera:          { id: "arera",          x: 220,  z: 260, road: "Arera Colony Rd",      nameEn: "Arera Colony",            nameHi: "अरेरा कॉलोनी" },
  rkmp:           { id: "rkmp",           x: 390,  z: 260, road: "RKMP Station Rd",      nameEn: "Rani Kamlapati Station",  nameHi: "रानी कमलापति स्टेशन" },
  hoshangabad_rd: { id: "hoshangabad_rd", x: 390,  z: 350, road: "Hoshangabad Rd",       nameEn: "Hoshangabad Road",        nameHi: "होशंगाबाद रोड" },
  aiims_bhopal:   { id: "aiims_bhopal",   x: 390,  z: 420, road: "Saket Nagar AIIMS Rd", nameEn: "AIIMS Bhopal",            nameHi: "एम्स भोपाल" },
  mandakini:      { id: "mandakini",      x: 0,    z: 380, road: "Kolar Main Rd",        nameEn: "Mandakini Square",        nameHi: "मंदाकिनी चौराहा" },
  shahpura:       { id: "shahpura",       x: 220,  z: 380, road: "Shahpura Lake Rd",     nameEn: "Shahpura Lake",           nameHi: "शाहपुरा लेक" },
};

export const ROAD_EDGES = [
  // VIP Road, Lalghati, Bairagarh & East Corridor
  ["bairagarh", "lalghati"],
  ["lalghati", "vip_west"],
  ["vip_west", "boat_club"],
  ["boat_club", "vip_east"],
  ["vip_east", "roshanpura"],
  ["roshanpura", "isbt"],
  ["isbt", "mp_nagar"],
  // Old Bhopal, Taj-ul-Masajid, Peer Gate, Chowk Bazaar, Karond & Bhopal Jn
  ["lalghati", "taj_ul_masajid"],
  ["taj_ul_masajid", "peer_gate"],
  ["peer_gate", "vip_west"],
  ["peer_gate", "chowk_bazaar"],
  ["chowk_bazaar", "vip_east"],
  ["chowk_bazaar", "karond"],
  ["karond", "bhopal_jn"],
  ["bhopal_jn", "isbt"],
  ["bhopal_jn", "mp_nagar"],
  // Central East-West Highway
  ["van_vihar", "lower_lake"],
  ["lower_lake", "chowk"],
  ["chowk", "bharat_bhavan"],
  ["bharat_bhavan", "shyamla"],
  ["shyamla", "new_market"],
  ["new_market", "roshanpura"],
  ["new_market", "board_office"],
  ["board_office", "db_city_mall"],
  ["db_city_mall", "mp_nagar"],
  ["board_office", "mp_nagar"],
  // Southern Ring Road & Shaurya Smarak
  ["vv_south", "bima_kunj"],
  ["bima_kunj", "arera"],
  ["arera", "shaurya_smarak"],
  ["shaurya_smarak", "board_office"],
  ["arera", "rkmp"],
  // Far South Kolar, Shahpura, Hoshangabad Rd & AIIMS
  ["mandakini", "shahpura"],
  ["shahpura", "hoshangabad_rd"],
  ["rkmp", "hoshangabad_rd"],
  ["hoshangabad_rd", "aiims_bhopal"],
  // North-South Arterials
  ["van_vihar", "vv_south"],
  ["vip_west", "lower_lake"],
  ["boat_club", "chowk"],
  ["chowk", "bima_kunj"],
  ["bima_kunj", "mandakini"],
  ["vip_east", "shyamla"],
  ["new_market", "arera"],
  ["arera", "shahpura"],
  ["mp_nagar", "rkmp"],
];

// Optional per-edge metadata (one-way, lane count, vehicle access, procedural approx flag)
export const ROAD_EDGE_META = {
  "vip_east->roshanpura": { oneway: false, lanes: 4 },
  "peer_gate->chowk_bazaar": { oneway: true, lanes: 2, access: "light" },
  "taj_ul_masajid->peer_gate": { lanes: 2, access: "light" },
  "new_market->roshanpura": { oneway: true, lanes: 3 },
  "board_office->db_city_mall": { oneway: true, lanes: 4 },
  "db_city_mall->mp_nagar": { oneway: true, lanes: 4 },
  "van_vihar->vv_south": { lanes: 2, access: "light", approx: true },
};

// Build adjacency list once (respecting one-way & vehicle-access metadata)
const ADJ = {};
for (const id of Object.keys(ROAD_NODES)) ADJ[id] = [];
for (const [a, b] of ROAD_EDGES) {
  const na = ROAD_NODES[a];
  const nb = ROAD_NODES[b];
  const w = Math.hypot(nb.x - na.x, nb.z - na.z);
  const fwdMeta = ROAD_EDGE_META[`${a}->${b}`] || {};
  const revMeta = ROAD_EDGE_META[`${b}->${a}`] || {};
  ADJ[a].push({ to: b, cost: w, access: fwdMeta.access || "all" });
  if (!fwdMeta.oneway) {
    ADJ[b].push({ to: a, cost: w, access: revMeta.access || fwdMeta.access || "all" });
  }
}

export function findNearestNode(x, z) {
  let best = null;
  let bestDist = Infinity;
  for (const node of Object.values(ROAD_NODES)) {
    const d = Math.hypot(node.x - x, node.z - z);
    if (d < bestDist) {
      bestDist = d;
      best = node;
    }
  }
  return best;
}

const HEAVY_VEHICLES = new Set(["bus", "tanker"]);

// A* shortest path along drivable road network (respects one-way & heavy-vehicle restrictions)
export function computeRoute(fromX, fromZ, toX, toZ, vehicleId = "auto") {
  const start = findNearestNode(fromX, fromZ);
  const goal = findNearestNode(toX, toZ);
  if (!start || !goal) return { points: [{ x: fromX, z: fromZ }, { x: toX, z: toZ }], totalDistM: 0, roadName: "VIP Road", instruction: "Go straight" };

  const runAStar = (enforceAccess) => {
    const open = new Set([start.id]);
    const cameFrom = {};
    const gScore = { [start.id]: 0 };
    const fScore = { [start.id]: Math.hypot(goal.x - start.x, goal.z - start.z) };
    const isHeavy = HEAVY_VEHICLES.has(vehicleId);

    while (open.size > 0) {
      let current = null;
      let lowest = Infinity;
      for (const id of open) {
        if ((fScore[id] ?? Infinity) < lowest) {
          lowest = fScore[id];
          current = id;
        }
      }
      if (!current || current === goal.id) break;
      open.delete(current);

      for (const edge of ADJ[current]) {
        if (enforceAccess && isHeavy && edge.access === "light") continue;
        const tentative = (gScore[current] ?? Infinity) + edge.cost;
        if (tentative < (gScore[edge.to] ?? Infinity)) {
          cameFrom[edge.to] = current;
          gScore[edge.to] = tentative;
          const tn = ROAD_NODES[edge.to];
          fScore[edge.to] = tentative + Math.hypot(goal.x - tn.x, goal.z - tn.z);
          open.add(edge.to);
        }
      }
    }
    if (start.id !== goal.id && !cameFrom[goal.id]) return null;
    return cameFrom;
  };

  const cameFrom = runAStar(true) || runAStar(false) || {};

  const nodePath = [goal.id];
  let cur = goal.id;
  while (cameFrom[cur]) {
    cur = cameFrom[cur];
    nodePath.unshift(cur);
  }

  const points = [{ x: fromX, z: fromZ }];
  for (const id of nodePath) {
    const n = ROAD_NODES[id];
    points.push({ x: n.x, z: n.z, id: n.id, road: n.road });
  }
  if (Math.hypot(goal.x - toX, goal.z - toZ) > 3) {
    points.push({ x: toX, z: toZ });
  }

  let totalDist = 0;
  for (let i = 1; i < points.length; i++) {
    totalDist += Math.hypot(points[i].x - points[i - 1].x, points[i].z - points[i - 1].z);
  }

  const nextRoad = nodePath.length > 1 ? ROAD_NODES[nodePath[1]].road : start.road;
  return {
    points,
    totalDistM: Math.round(totalDist * 2),
    roadName: start.road,
    instruction: nodePath.length > 1 ? `Via ${nextRoad}` : `Proceed on ${start.road}`,
    etaSec: Math.max(5, Math.round((totalDist * 2) / 14)),
  };
}

// Map POIs for full-screen searchable map
export const MAP_POIS = [
  { id: "boat_club",      cat: "landmark", nameEn: "Boat Club & Upper Lake",      nameHi: "बोट क्लब और बड़ा तालाब", x: 0,    z: 14 },
  { id: "vip_west",       cat: "view",     nameEn: "VIP Road Sunset Point",       nameHi: "वीआईपी रोड सूर्यास्त पॉइंट", x: -135, z: 14 },
  { id: "vip_east",       cat: "landmark", nameEn: "VIP Road Heritage Gate",      nameHi: "वीआईपी रोड द्वार", x: 135,  z: 14 },
  { id: "lalghati",       cat: "junction", nameEn: "Lalghati Square",             nameHi: "लालघाटी चौराहा", x: -260, z: 14 },
  { id: "bairagarh",      cat: "market",   nameEn: "Bairagarh (Sant Hirdaram)",   nameHi: "बैरागढ़", x: -410, z: 14 },
  { id: "peer_gate",      cat: "landmark", nameEn: "Peer Gate • Old Bhopal",      nameHi: "पीर गेट • पुराना भोपाल", x: -70, z: -35 },
  { id: "chowk_bazaar",   cat: "market",   nameEn: "Chowk Bazaar • Old Bhopal",   nameHi: "चौक बाज़ार", x: 40,   z: -55 },
  { id: "taj_ul_masajid", cat: "landmark", nameEn: "Taj-ul-Masajid",              nameHi: "ताज-उल-मसाजिद", x: -165, z: -55 },
  { id: "karond",         cat: "colony",   nameEn: "Karond Mandi",                nameHi: "करोंद", x: 135,  z: -85 },
  { id: "bhopal_jn",      cat: "transit",  nameEn: "Bhopal Junction Station",     nameHi: "भोपाल जंक्शन रेलवे स्टेशन", x: 310, z: -40 },
  { id: "isbt",           cat: "transit",  nameEn: "ISBT Bhopal",                 nameHi: "आईएसबीटी बस अड्डा", x: 340,  z: 70 },
  { id: "board_office",   cat: "junction", nameEn: "Board Office Square",         nameHi: "बोर्ड ऑफिस चौराहा", x: 310,  z: 120 },
  { id: "roshanpura",     cat: "junction", nameEn: "Roshanpura Square",           nameHi: "रोशनपुरा चौराहा", x: 180,  z: 75 },
  { id: "bharat_bhavan",  cat: "landmark", nameEn: "Bharat Bhavan",               nameHi: "भारत भवन", x: 65,   z: 70 },
  { id: "shaurya_smarak", cat: "landmark", nameEn: "Shaurya Smarak",              nameHi: "शौर्य स्मारक", x: 265,  z: 190 },
  { id: "chowk",          cat: "junction", nameEn: "Lake View Chowk",             nameHi: "लेक व्यू चौक", x: 0,    z: 120 },
  { id: "shyamla",        cat: "view",     nameEn: "Shyamla Hills Viewpoint",     nameHi: "श्यामला हिल्स व्यूपॉइंट", x: 135,  z: 120 },
  { id: "lower_lake",     cat: "landmark", nameEn: "Lower Lake (Chhota Talab)",   nameHi: "छोटा तालाब पुल", x: -135, z: 120 },
  { id: "new_market",     cat: "market",   nameEn: "New Market Plaza",            nameHi: "न्यू मार्केट", x: 220,  z: 120 },
  { id: "db_city_mall",   cat: "shop",     nameEn: "DB City Mall",                nameHi: "डीबी सिटी मॉल", x: 350, z: 132 },
  { id: "mp_nagar",       cat: "shop",     nameEn: "MP Nagar Zone I & II",        nameHi: "एमपी नगर", x: 390, z: 120 },
  { id: "rkmp",           cat: "transit",  nameEn: "Rani Kamlapati Station",      nameHi: "रानी कमलापति रेलवे स्टेशन", x: 390, z: 260 },
  { id: "hoshangabad_rd", cat: "junction", nameEn: "Hoshangabad Road",            nameHi: "होशंगाबाद रोड", x: 390,  z: 350 },
  { id: "aiims_bhopal",   cat: "hospital", nameEn: "AIIMS Bhopal Hospital",       nameHi: "एम्स भोपाल अस्पताल", x: 390,  z: 420 },
  { id: "hamidia_hosp",   cat: "hospital", nameEn: "Hamidia Hospital",            nameHi: "हमीदिया अस्पताल", x: -110, z: -48, approx: true },
  { id: "jp_hospital",    cat: "hospital", nameEn: "JP Hospital (1250)",          nameHi: "जेपी अस्पताल", x: 245, z: 145, approx: true },
  { id: "tt_nagar_ps",    cat: "police",   nameEn: "TT Nagar Police Station",     nameHi: "टीटी नगर थाना", x: 205, z: 102, approx: true },
  { id: "vip_checkpost",  cat: "police",   nameEn: "VIP Road Police Checkpost",   nameHi: "वीआईपी रोड पुलिस चौकी", x: 112, z: 35, approx: true },
  { id: "mp_nagar_ps",    cat: "police",   nameEn: "MP Nagar Police Station",     nameHi: "एमपी नगर थाना", x: 365, z: 102, approx: true },
  { id: "vip_petrol",     cat: "fuel",     nameEn: "Bhopal Petrol Pump (VIP Rd)", nameHi: "भोपाल पेट्रोल पंप", x: 128, z: 56, approx: true },
  { id: "mp_petrol",      cat: "fuel",     nameEn: "MP Nagar Fuel Station",       nameHi: "एमपी नगर पेट्रोल पंप", x: 375, z: 145, approx: true },
  { id: "ev_boat_club",   cat: "charging", nameEn: "Boat Club EV Tirri Charging", nameHi: "बोट क्लब ईवी चार्जिंग", x: -22, z: 38, approx: true },
  { id: "ev_mp_nagar",    cat: "charging", nameEn: "MP Nagar EV Charging Hub",    nameHi: "एमपी नगर ईवी चार्जिंग", x: 330, z: 115, approx: true },
  { id: "garage_vip",     cat: "garage",   nameEn: "Bhopal Auto & Car Garage",    nameHi: "भोपाल ऑटो गैराज", x: 88, z: 54, approx: true },
  { id: "garage_mp",      cat: "garage",   nameEn: "MP Nagar Service Garage",     nameHi: "एमपी नगर सर्विस गैराज", x: 405, z: 138, approx: true },
  { id: "bima_kunj",      cat: "junction", nameEn: "Bima Kunj • Kolar Road",      nameHi: "बीमा कुंज • कोलार रोड", x: 0, z: 260 },
  { id: "mandakini",      cat: "colony",   nameEn: "Mandakini Square • Kolar",    nameHi: "मंदाकिनी चौराहा • कोलार", x: 0, z: 380 },
  { id: "arera",          cat: "colony",   nameEn: "Arera Colony",                nameHi: "अरेरा कॉलोनी", x: 220,  z: 260 },
  { id: "shahpura",       cat: "landmark", nameEn: "Shahpura Lake",               nameHi: "शाहपुरा लेक", x: 220,  z: 380 },
  { id: "van_vihar",      cat: "park",     nameEn: "Van Vihar National Park",     nameHi: "वन विहार राष्ट्रीय उद्यान", x: -320, z: 120 },
  { id: "bhopal_mandir",  cat: "temple",   nameEn: "Carved Bhopal Mandir",        nameHi: "श्री राम मंदिर • भोपाल", x: 34, z: 30 },
  { id: "poha_stall",     cat: "food",     nameEn: "Poha Jalebi & Chai Stall",    nameHi: "पोहा जलेबी और चाय", x: 68,   z: 48 },
  { id: "lake_cafe",      cat: "food",     nameEn: "Lake View Cafe",              nameHi: "लेक व्यू कैफे", x: -68,  z: 52 },
];
