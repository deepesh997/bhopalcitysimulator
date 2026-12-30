// OpenFreeMap + MapLibre GL JS integration for real Bhopal vector maps & circular minimap.
// Style: https://tiles.openfreemap.org/styles/liberty (free, zero API key, ODbL 1.0).

export const BHOPAL_ORIGIN = {
  lat: 23.2555, // Boat Club / Upper Lake / VIP Road real GPS anchor
  lng: 77.3980,
};

// Exact scale linking our game world units to real Bhopal degrees
// (~450 game units spans ~3.2 km across Upper Lake -> New Market -> MP Nagar / Kolar Road)
const METERS_PER_GAME_UNIT = 7.0;
const DEG_LAT_PER_METER = 1 / 111320;
const DEG_LNG_PER_METER = 1 / (111320 * Math.cos((BHOPAL_ORIGIN.lat * Math.PI) / 180));

export function worldToLngLat(x, z) {
  const lng = BHOPAL_ORIGIN.lng + x * METERS_PER_GAME_UNIT * DEG_LNG_PER_METER;
  const lat = BHOPAL_ORIGIN.lat - (z - 14) * METERS_PER_GAME_UNIT * DEG_LAT_PER_METER;
  return [lng, lat];
}

// Known real Bhopal coordinates for landmark flyTo on OpenFreeMap
export const REAL_BHOPAL_COORDS = {
  boat_club:       [77.3980, 23.2555],
  vip_road_west:   [77.3835, 23.2572],
  vip_road_arch:   [77.4055, 23.2580],
  shyamla_hills:   [77.4015, 23.2448],
  lake_view_chowk: [77.3995, 23.2495],
  lower_lake_gate: [77.4105, 23.2512],
  new_market:      [77.4012, 23.2356],
  mp_nagar:        [77.4342, 23.2314],
  rani_kamlapati:  [77.4395, 23.2212],
  arera_colony:    [77.4280, 23.2145],
  shahpura:        [77.4256, 23.2044],
  bima_kunj:       [77.4148, 23.1865],
  mandakini:       [77.4175, 23.1755],
  van_vihar:       [77.3672, 23.2318],
  taj_ul_masajid:  [77.3916, 23.2623],
};

const OFM_STYLE = "https://tiles.openfreemap.org/styles/liberty";

export class OpenFreeMapService {
  constructor() {
    this.miniMap = null;
    this.fullMap = null;
    this.fullPlayerMarker = null;
    this.fullDestMarker = null;
    this.fullPeerMarkers = new Map();
    this.ready = false;
  }

  isAvailable() {
    return typeof window !== "undefined" && typeof window.maplibregl !== "undefined";
  }

  initMiniMap(containerEl, fallbackCanvasEl) {
    if (!this.isAvailable() || !containerEl) return false;
    try {
      const [lng, lat] = worldToLngLat(0, 14);
      this.miniMap = new window.maplibregl.Map({
        container: containerEl,
        style: OFM_STYLE,
        center: [lng, lat],
        zoom: 14.3,
        interactive: false,
        attributionControl: false,
        pitch: 0,
      });
      this.miniMap.on("load", () => {
        this.ready = true;
        containerEl.classList.remove("hidden");
        if (fallbackCanvasEl) fallbackCanvasEl.classList.add("hidden");
      });
      this.miniMap.on("error", () => {
        if (!this.ready && fallbackCanvasEl) {
          containerEl.classList.add("hidden");
          fallbackCanvasEl.classList.remove("hidden");
        }
      });
      return true;
    } catch {
      return false;
    }
  }

  initFullMap(containerEl, onPickLandmark) {
    if (!this.isAvailable() || !containerEl) return false;
    if (this.fullMap) {
      setTimeout(() => this.fullMap.resize(), 60);
      return true;
    }
    try {
      this.fullMap = new window.maplibregl.Map({
        container: containerEl,
        style: OFM_STYLE,
        center: [BHOPAL_ORIGIN.lng + 0.015, BHOPAL_ORIGIN.lat - 0.018],
        zoom: 12.6,
        attributionControl: true,
      });
      this.fullMap.addControl(new window.maplibregl.NavigationControl({ showCompass: true }), "top-right");

      // Player live marker
      const pEl = document.createElement("div");
      pEl.className = "ofm-marker-player";
      pEl.title = "You";
      this.fullPlayerMarker = new window.maplibregl.Marker({ element: pEl })
        .setLngLat([BHOPAL_ORIGIN.lng, BHOPAL_ORIGIN.lat])
        .addTo(this.fullMap);

      // Destination marker (hidden until waypoint/mission active)
      const dEl = document.createElement("div");
      dEl.className = "ofm-marker-dest";
      this.fullDestMarker = new window.maplibregl.Marker({ element: dEl })
        .setLngLat([BHOPAL_ORIGIN.lng, BHOPAL_ORIGIN.lat])
        .addTo(this.fullMap);
      dEl.style.display = "none";

      // Clickable real Bhopal landmark pins
      const pins = [
        ["boat_club", "Boat Club • बोट क्लब"],
        ["vip_road_west", "VIP Road Sunset"],
        ["new_market", "New Market • न्यू मार्केट"],
        ["mp_nagar", "MP Nagar • DB Mall"],
        ["rani_kamlapati", "Rani Kamlapati Stn"],
        ["shahpura", "Shahpura Lake"],
        ["bima_kunj", "Kolar Road • Bima Kunj"],
        ["van_vihar", "Van Vihar Park"],
        ["taj_ul_masajid", "Taj-ul-Masajid"],
      ];
      for (const [id, label] of pins) {
        const coords = REAL_BHOPAL_COORDS[id];
        if (!coords) continue;
        const el = document.createElement("button");
        el.className = "ofm-landmark-pin";
        el.textContent = label;
        el.addEventListener("click", (e) => {
          e.stopPropagation();
          onPickLandmark?.(id, label, coords);
        });
        new window.maplibregl.Marker({ element: el, anchor: "bottom" })
          .setLngLat(coords)
          .addTo(this.fullMap);
      }

      setTimeout(() => this.fullMap.resize(), 80);
      return true;
    } catch {
      return false;
    }
  }

  flyToLandmark(id, fallbackX = 0, fallbackZ = 14) {
    if (!this.fullMap) return;
    const coords = REAL_BHOPAL_COORDS[id] || worldToLngLat(fallbackX, fallbackZ);
    this.fullMap.flyTo({ center: coords, zoom: 14.5, duration: 900 });
  }

  update(playerX, playerZ, target, peers = [], district = "vip") {
    const baseLngLat = district === "kolar"
      ? [
          REAL_BHOPAL_COORDS.bima_kunj[0] + playerX * METERS_PER_GAME_UNIT * DEG_LNG_PER_METER,
          REAL_BHOPAL_COORDS.bima_kunj[1] - (playerZ + 40) * METERS_PER_GAME_UNIT * DEG_LAT_PER_METER,
        ]
      : worldToLngLat(playerX, playerZ);

    if (this.miniMap && this.ready) {
      this.miniMap.jumpTo({ center: baseLngLat });
    }
    if (this.fullPlayerMarker) {
      this.fullPlayerMarker.setLngLat(baseLngLat);
    }
    if (this.fullDestMarker) {
      const el = this.fullDestMarker.getElement();
      if (target) {
        const destCoords = REAL_BHOPAL_COORDS[target.id] || worldToLngLat(target.x, target.z);
        this.fullDestMarker.setLngLat(destCoords);
        el.style.display = "block";
      } else {
        el.style.display = "none";
      }
    }

    // Sync live peer dots on full OpenFreeMap
    if (this.fullMap) {
      const activeIds = new Set();
      for (const peer of peers) {
        activeIds.add(peer.id);
        let mk = this.fullPeerMarkers.get(peer.id);
        if (!mk) {
          const el = document.createElement("div");
          el.className = "ofm-marker-peer";
          el.title = peer.name;
          mk = new window.maplibregl.Marker({ element: el })
            .setLngLat(worldToLngLat(peer.x, peer.z))
            .addTo(this.fullMap);
          this.fullPeerMarkers.set(peer.id, mk);
        } else {
          mk.setLngLat(worldToLngLat(peer.x, peer.z));
        }
      }
      for (const [id, mk] of this.fullPeerMarkers.entries()) {
        if (!activeIds.has(id)) {
          mk.remove();
          this.fullPeerMarkers.delete(id);
        }
      }
    }
  }
}
