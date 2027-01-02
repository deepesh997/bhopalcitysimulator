// RoadManager — unifies Bhopal VIP/City road graph, Kolar road graph, and A* GPS routing.

import { ROAD_NODES, ROAD_EDGES, MAP_POIS, computeRoute } from "../roadGraph.js?v=big1";
import { KOLAR_NODES, KOLAR_EDGES, KOLAR_STOPS, KOLAR_POIS, computeKolarRoute } from "../kolarRoadGraph.js";
import { STOPS } from "../config.js?v=big1";

export class RoadManager {
  constructor() {
    this.activeDistrict = "vip";
  }

  setDistrict(district) {
    this.activeDistrict = district;
  }

  getNodes() {
    return this.activeDistrict === "kolar" ? KOLAR_NODES : ROAD_NODES;
  }

  getEdges() {
    return this.activeDistrict === "kolar" ? KOLAR_EDGES : ROAD_EDGES;
  }

  getStops() {
    return this.activeDistrict === "kolar" ? KOLAR_STOPS : STOPS;
  }

  getPois() {
    return this.activeDistrict === "kolar" ? KOLAR_POIS : MAP_POIS;
  }

  computeRoute(fromX, fromZ, toX, toZ, vehicleId = "auto") {
    return this.activeDistrict === "kolar"
      ? computeKolarRoute(fromX, fromZ, toX, toZ)
      : computeRoute(fromX, fromZ, toX, toZ, vehicleId);
  }
}
