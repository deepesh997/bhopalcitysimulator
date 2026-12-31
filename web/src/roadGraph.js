// Shared drivable road graph & A* GPS navigation router for Bhopal City Simulator.
// Both the minimap, full-screen map, and GPS route polyline consume this exact graph.

export const ROAD_NODES = {
  vip_west:    { id: "vip_west",    x: -135, z: 14,  road: "VIP Road",         nameEn: "VIP Road Sunset Point",   nameHi: "वीआईपी रोड सूर्यास्त पॉइंट" },
  boat_club:   { id: "boat_club",   x: 0,    z: 14,  road: "VIP Road",         nameEn: "Boat Club Promenade",     nameHi: "बोट क्लब घाट" },
  vip_east:    { id: "vip_east",    x: 135,  z: 14,  road: "VIP Road",         nameEn: "VIP Road Heritage Gate",  nameHi: "वीआईपी रोड द्वार" },
  bhopal_jn:   { id: "bhopal_jn",   x: 390,  z: 14,  road: "MP Nagar Rd",      nameEn: "MP Nagar North",          nameHi: "एमपी नगर नॉर्थ" },
  van_vihar:   { id: "van_vihar",   x: -320, z: 120, road: "Van Vihar Rd",     nameEn: "Van Vihar National Park", nameHi: "वन विहार राष्ट्रीय उद्यान" },
  vv_south:    { id: "vv_south",    x: -260, z: 260, road: "Ring Road",        nameEn: "Van Vihar South",         nameHi: "वन विहार साउथ" },
  lower_lake:  { id: "lower_lake",  x: -135, z: 120, road: "Shyamla Hills Rd", nameEn: "Lower Lake Gate",         nameHi: "छोटा तालाब पुल" },
  chowk:       { id: "chowk",       x: 0,    z: 120, road: "Lake View Marg",   nameEn: "Lake View Chowk",         nameHi: "लेक व्यू चौक" },
  shyamla:     { id: "shyamla",     x: 135,  z: 120, road: "Shyamla Hills Rd", nameEn: "Shyamla Hills",           nameHi: "श्यामला हिल्स" },
  new_market:  { id: "new_market",  x: 220,  z: 120, road: "New Market Rd",    nameEn: "New Market",              nameHi: "न्यू मार्केट" },
  mp_nagar:    { id: "mp_nagar",    x: 390,  z: 120, road: "MP Nagar Rd",      nameEn: "MP Nagar & DB City Mall", nameHi: "एमपी नगर • डीबी मॉल" },
  bima_kunj:   { id: "bima_kunj",   x: 0,    z: 260, road: "Kolar Main Rd",    nameEn: "Bima Kunj • Kolar Road",  nameHi: "बीमा कुंज • कोलार रोड" },
  arera:       { id: "arera",       x: 220,  z: 260, road: "Arera Colony Rd",  nameEn: "Arera Colony",            nameHi: "अरेरा कॉलोनी" },
  rkmp:        { id: "rkmp",        x: 390,  z: 260, road: "RKMP Station Rd",  nameEn: "Rani Kamlapati Station",  nameHi: "रानी कमलापति स्टेशन" },
  mandakini:   { id: "mandakini",   x: 0,    z: 380, road: "Kolar Main Rd",    nameEn: "Mandakini Square",        nameHi: "मंदाकिनी चौराहा" },
  shahpura:    { id: "shahpura",    x: 220,  z: 380, road: "Shahpura Lake Rd", nameEn: "Shahpura Lake",           nameHi: "शाहपुरा लेक" },
};

export const ROAD_EDGES = [
  // VIP Road & East Corridor
  ["vip_west", "boat_club"],
  ["boat_club", "vip_east"],
  ["vip_east", "bhopal_jn"],
  // Central East-West Highway
  ["van_vihar", "lower_lake"],
  ["lower_lake", "chowk"],
  ["chowk", "shyamla"],
  ["shyamla", "new_market"],
  ["new_market", "mp_nagar"],
  // Southern Ring Road
  ["vv_south", "bima_kunj"],
  ["bima_kunj", "arera"],
  ["arera", "rkmp"],
  // Far South Kolar & Shahpura Link
  ["mandakini", "shahpura"],
  // North-South Arterials
  ["van_vihar", "vv_south"],
  ["vip_west", "lower_lake"],
  ["boat_club", "chowk"],
  ["chowk", "bima_kunj"],
  ["bima_kunj", "mandakini"],
  ["vip_east", "shyamla"],
  ["new_market", "arera"],
  ["arera", "shahpura"],
  ["bhopal_jn", "mp_nagar"],
  ["mp_nagar", "rkmp"],
];

// Build adjacency list once
const ADJ = {};
for (const id of Object.keys(ROAD_NODES)) ADJ[id] = [];
for (const [a, b] of ROAD_EDGES) {
  const na = ROAD_NODES[a];
  const nb = ROAD_NODES[b];
  const w = Math.hypot(nb.x - na.x, nb.z - na.z);
  ADJ[a].push({ to: b, cost: w });
  ADJ[b].push({ to: a, cost: w });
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

// A* shortest path along drivable road network
export function computeRoute(fromX, fromZ, toX, toZ) {
  const start = findNearestNode(fromX, fromZ);
  const goal = findNearestNode(toX, toZ);
  if (!start || !goal) return { points: [{ x: fromX, z: fromZ }, { x: toX, z: toZ }], totalDistM: 0, roadName: "VIP Road", instruction: "Go straight" };

  const open = new Set([start.id]);
  const cameFrom = {};
  const gScore = { [start.id]: 0 };
  const fScore = { [start.id]: Math.hypot(goal.x - start.x, goal.z - start.z) };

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
  { id: "boat_club",   cat: "landmark", nameEn: "Boat Club & Upper Lake",   nameHi: "बोट क्लब और बड़ा तालाब", x: 0,    z: 14 },
  { id: "vip_west",    cat: "view",     nameEn: "VIP Road Sunset Point",    nameHi: "वीआईपी रोड सूर्यास्त पॉइंट", x: -135, z: 14 },
  { id: "vip_east",    cat: "landmark", nameEn: "VIP Road Heritage Gate",   nameHi: "वीआईपी रोड द्वार", x: 135,  z: 14 },
  { id: "chowk",       cat: "junction", nameEn: "Lake View Chowk",          nameHi: "लेक व्यू चौक", x: 0,    z: 120 },
  { id: "shyamla",     cat: "view",     nameEn: "Shyamla Hills Viewpoint",  nameHi: "श्यामला हिल्स व्यूपॉइंट", x: 135,  z: 120 },
  { id: "lower_lake",  cat: "landmark", nameEn: "Lower Lake Overbridge",    nameHi: "छोटा तालाब पुल", x: -135, z: 120 },
  { id: "new_market",  cat: "market",   nameEn: "New Market Plaza",         nameHi: "न्यू मार्केट", x: 220, z: 120 },
  { id: "mp_nagar",    cat: "shop",     nameEn: "MP Nagar & DB City Mall",  nameHi: "एमपी नगर • डीबी सिटी मॉल", x: 390, z: 120 },
  { id: "rkmp",        cat: "transit",  nameEn: "Rani Kamlapati Station",   nameHi: "रानी कमलापति रेलवे स्टेशन", x: 390, z: 260 },
  { id: "bima_kunj",   cat: "junction", nameEn: "Bima Kunj • Kolar Road",   nameHi: "बीमा कुंज • कोलार रोड", x: 0, z: 260 },
  { id: "mandakini",   cat: "colony",   nameEn: "Mandakini Square • Kolar", nameHi: "मंदाकिनी चौराहा • कोलार", x: 0, z: 380 },
  { id: "arera",       cat: "colony",   nameEn: "Arera Colony",             nameHi: "अरेरा कॉलोनी", x: 220, z: 260 },
  { id: "shahpura",    cat: "landmark", nameEn: "Shahpura Lake",            nameHi: "शाहपुरा लेक", x: 220, z: 380 },
  { id: "van_vihar",   cat: "park",     nameEn: "Van Vihar National Park",  nameHi: "वन विहार राष्ट्रीय उद्यान", x: -320, z: 120 },
  { id: "bhopal_mandir", cat: "temple", nameEn: "Carved Bhopal Mandir",     nameHi: "श्री राम मंदिर • भोपाल", x: 34, z: 30 },
  { id: "poha_stall",  cat: "food",     nameEn: "Poha Jalebi & Chai Stall", nameHi: "पोहा जलेबी और चाय", x: 68,   z: 48 },
  { id: "lake_cafe",   cat: "food",     nameEn: "Lake View Cafe",           nameHi: "लेक व्यू कैफे", x: -68,  z: 52 },
];
