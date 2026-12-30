// Kolar Road (Bhopal) drivable road graph & A* GPS navigation router.
// Stylized, geographically inspired district layout; © OpenStreetMap contributors (ODbL 1.0).

export const KOLAR_NODES = {
  sarvdharm:     { id: "sarvdharm",     x: 0,    z: -120, road: "Kolar Main Rd",  nameEn: "Sarvdharm Colony",      nameHi: "सर्वधर्म कॉलोनी" },
  bima_kunj:     { id: "bima_kunj",     x: 0,    z: -40,  road: "Kolar Main Rd",  nameEn: "Bima Kunj Chowk",       nameHi: "बीमा कुंज चौक" },
  mandakini:     { id: "mandakini",     x: 0,    z: 45,   road: "Kolar Main Rd",  nameEn: "Mandakini Square",      nameHi: "मंदाकिनी चौराहा" },
  kolar_dam:     { id: "kolar_dam",     x: 0,    z: 125,  road: "Kolar Dam Rd",   nameEn: "Kolar Dam Road Gate",   nameHi: "कोलार डैम रोड" },

  // Cross-road nodes (West & East)
  sarv_west:     { id: "sarv_west",     x: -105, z: -120, road: "Sarvdharm Rd",   nameEn: "C-Sector Market",       nameHi: "सी-सेक्टर मार्केट" },
  sarv_east:     { id: "sarv_east",     x: 105,  z: -120, road: "Sarvdharm Rd",   nameEn: "Kolar Hospital",        nameHi: "कोलार अस्पताल" },
  lalita_west:   { id: "lalita_west",   x: -105, z: -40,  road: "Lalita Nagar Rd",nameEn: "Lalita Nagar Market",   nameHi: "ललिता नगर मार्केट" },
  mart_east:     { id: "mart_east",     x: 105,  z: -40,  road: "Supermarket Rd", nameEn: "Kolar Supermarket",     nameHi: "कोलार सुपरमार्केट" },
  colony_west:   { id: "colony_west",   x: -105, z: 45,   road: "Mandakini Rd",   nameEn: "Shirdipuram Colony",    nameHi: "शिर्डीपुरम कॉलोनी" },
  fuel_east:     { id: "fuel_east",     x: 105,  z: 45,   road: "Mandakini Rd",   nameEn: "Kolar Petrol Pump",     nameHi: "कोलार पेट्रोल पंप" },
};

export const KOLAR_EDGES = [
  // North-South 6-lane Kolar Main Road spine
  ["sarvdharm", "bima_kunj"],
  ["bima_kunj", "mandakini"],
  ["mandakini", "kolar_dam"],
  // East-West cross streets
  ["sarv_west", "sarvdharm"],
  ["sarvdharm", "sarv_east"],
  ["lalita_west", "bima_kunj"],
  ["bima_kunj", "mart_east"],
  ["colony_west", "mandakini"],
  ["mandakini", "fuel_east"],
  // Parallel colony ring connectors
  ["sarv_west", "lalita_west"],
  ["lalita_west", "colony_west"],
  ["sarv_east", "mart_east"],
  ["mart_east", "fuel_east"],
];

const ADJ = {};
for (const id of Object.keys(KOLAR_NODES)) ADJ[id] = [];
for (const [a, b] of KOLAR_EDGES) {
  const na = KOLAR_NODES[a];
  const nb = KOLAR_NODES[b];
  const w = Math.hypot(nb.x - na.x, nb.z - na.z);
  ADJ[a].push({ to: b, cost: w });
  ADJ[b].push({ to: a, cost: w });
}

export function findNearestKolarNode(x, z) {
  let best = null;
  let bestDist = Infinity;
  for (const node of Object.values(KOLAR_NODES)) {
    const d = Math.hypot(node.x - x, node.z - z);
    if (d < bestDist) {
      bestDist = d;
      best = node;
    }
  }
  return best;
}

export function computeKolarRoute(fromX, fromZ, toX, toZ) {
  const start = findNearestKolarNode(fromX, fromZ);
  const goal = findNearestKolarNode(toX, toZ);
  if (!start || !goal) {
    return { points: [{ x: fromX, z: fromZ }, { x: toX, z: toZ }], totalDistM: 0, roadName: "Kolar Main Rd", instruction: "Proceed on Kolar Main Rd", etaSec: 5 };
  }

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
        const tn = KOLAR_NODES[edge.to];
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
    const n = KOLAR_NODES[id];
    points.push({ x: n.x, z: n.z, id: n.id, road: n.road });
  }
  if (Math.hypot(goal.x - toX, goal.z - toZ) > 3) {
    points.push({ x: toX, z: toZ });
  }

  let totalDist = 0;
  for (let i = 1; i < points.length; i++) {
    totalDist += Math.hypot(points[i].x - points[i - 1].x, points[i].z - points[i - 1].z);
  }

  const nextRoad = nodePath.length > 1 ? KOLAR_NODES[nodePath[1]].road : start.road;
  return {
    points,
    totalDistM: Math.round(totalDist * 2),
    roadName: start.road,
    instruction: nodePath.length > 1 ? `Via ${nextRoad}` : `Proceed on ${start.road}`,
    etaSec: Math.max(5, Math.round((totalDist * 2) / 14)),
  };
}

export const KOLAR_STOPS = [
  { id: "bima_kunj",      nameEn: "Bima Kunj Chowk",       nameHi: "बीमा कुंज चौक",        x: 0,    z: -40 },
  { id: "sarvdharm",      nameEn: "Sarvdharm Colony",      nameHi: "सर्वधर्म कॉलोनी",      x: 0,    z: -120 },
  { id: "mandakini",      nameEn: "Mandakini Square",      nameHi: "मंदाकिनी चौराहा",      x: 0,    z: 45 },
  { id: "kolar_dam",      nameEn: "Kolar Dam Road Gate",   nameHi: "कोलार डैम रोड",        x: 0,    z: 125 },
  { id: "lalita_west",    nameEn: "Lalita Nagar Market",   nameHi: "ललिता नगर मार्केट",    x: -105, z: -40 },
  { id: "mart_east",      nameEn: "Kolar Supermarket",     nameHi: "कोलार सुपरमार्केट",    x: 105,  z: -40 },
  { id: "sarv_east",      nameEn: "Kolar Hospital",        nameHi: "कोलार अस्पताल",        x: 105,  z: -120 },
  { id: "fuel_east",      nameEn: "Kolar Petrol Pump",     nameHi: "कोलार पेट्रोल पंप",    x: 105,  z: 45 },
];

export const KOLAR_POIS = [
  { id: "bima_kunj",   cat: "junction", nameEn: "Bima Kunj Chowk",      nameHi: "बीमा कुंज चौक",       x: 0,    z: -40 },
  { id: "sarvdharm",   cat: "colony",   nameEn: "Sarvdharm Colony",     nameHi: "सर्वधर्म कॉलोनी",     x: 0,    z: -120 },
  { id: "mandakini",   cat: "junction", nameEn: "Mandakini Square",     nameHi: "मंदाकिनी चौराहा",     x: 0,    z: 45 },
  { id: "kolar_dam",   cat: "landmark", nameEn: "Kolar Dam Road Gate",  nameHi: "कोलार डैम रोड",       x: 0,    z: 125 },
  { id: "lalita_west", cat: "market",   nameEn: "Lalita Nagar Market",  nameHi: "ललिता नगर मार्केट",   x: -105, z: -40 },
  { id: "mart_east",   cat: "shop",     nameEn: "Kolar Supermarket",    nameHi: "कोलार सुपरमार्केट",   x: 105,  z: -40 },
  { id: "sarv_east",   cat: "hospital", nameEn: "Kolar Hospital",       nameHi: "कोलार अस्पताल",       x: 105,  z: -120 },
  { id: "sarv_west",   cat: "market",   nameEn: "C-Sector Market",      nameHi: "सी-सेक्टर मार्केट",    x: -105, z: -120 },
  { id: "colony_west", cat: "colony",   nameEn: "Shirdipuram Colony",   nameHi: "शिर्डीपुरम कॉलोनी",   x: -105, z: 45 },
  { id: "fuel_east",   cat: "fuel",     nameEn: "Kolar Petrol Pump",    nameHi: "कोलार पेट्रोल पंप",   x: 105,  z: 45 },
];
