// Real-time same-origin player presence & state sync using BroadcastChannel + localStorage fallback.
// Enables multiple tabs/windows on localhost or Vercel to see each other live in 3D with names & vehicles.
// Structured with a clean adapter API so a WebSocket / Supabase Realtime relay can be attached later for cross-device internet play.

const CHANNEL_NAME = "bhopal_city_live_v1";
const STORAGE_PING_KEY = "bhopal_city_live_ping_v1";
const PEER_TIMEOUT_MS = 4000;
const SEND_INTERVAL_MS = 100;

function makeId() {
  return "p_" + Math.random().toString(36).slice(2, 9) + "_" + Date.now().toString(36);
}

export class MultiplayerService {
  constructor({ onJoin, onLeave, onPeersChange, onChat } = {}) {
    this.id = makeId();
    this.name = "";
    this.peers = new Map(); // id -> { id, name, x, z, heading, mode, vehicleId, speed, ts }
    this.lastSend = 0;
    this.onJoin = onJoin;
    this.onLeave = onLeave;
    this.onPeersChange = onPeersChange;
    this.onChat = onChat;
    this.seenChatIds = new Set();
    this.channel = null;

    if (typeof BroadcastChannel !== "undefined") {
      try {
        this.channel = new BroadcastChannel(CHANNEL_NAME);
        this.channel.onmessage = (e) => this._handleMessage(e.data);
      } catch {
        this.channel = null;
      }
    }

    this._onStorage = (e) => {
      if (e.key === STORAGE_PING_KEY && e.newValue) {
        try {
          this._handleMessage(JSON.parse(e.newValue));
        } catch {
          // ignore malformed storage payloads
        }
      }
    };
    window.addEventListener("storage", this._onStorage);
    window.addEventListener("beforeunload", () => this.leave());
  }

  setName(name) {
    this.name = String(name || "").trim().slice(0, 20);
  }

  _post(payload) {
    const msg = { ...payload, id: this.id, ts: Date.now() };
    if (this.channel) {
      try {
        this.channel.postMessage(msg);
      } catch {
        // ignore closed channel
      }
    }
    try {
      localStorage.setItem(STORAGE_PING_KEY, JSON.stringify(msg));
    } catch {
      // ignore private browsing quota errors
    }
  }

  _handleMessage(msg) {
    if (!msg || !msg.id || msg.id === this.id) return;
    if (msg.type === "leave") {
      const removed = this.peers.get(msg.id);
      if (removed) {
        this.peers.delete(msg.id);
        this.onLeave?.(removed);
        this.onPeersChange?.(this.getPeers());
      }
      return;
    }
    if (msg.type === "chat" && msg.name && msg.text) {
      const chatKey = `${msg.id}:${msg.ts}:${msg.text}`;
      if (this.seenChatIds.has(chatKey)) return;
      this.seenChatIds.add(chatKey);
      if (this.seenChatIds.size > 100) {
        const first = this.seenChatIds.values().next().value;
        this.seenChatIds.delete(first);
      }
      this.onChat?.({
        id: msg.id,
        name: String(msg.name).slice(0, 20),
        text: String(msg.text).slice(0, 140),
        ts: Number(msg.ts) || Date.now(),
      });
      return;
    }
    if (msg.type === "state" && msg.name) {
      const isNew = !this.peers.has(msg.id);
      const entry = {
        id: msg.id,
        name: String(msg.name).slice(0, 20),
        x: Number(msg.x) || 0,
        z: Number(msg.z) || 14,
        heading: Number(msg.heading) || 0,
        mode: msg.mode === "walking" ? "walking" : "driving",
        vehicleId: String(msg.vehicleId || "auto"),
        speed: Number(msg.speed) || 0,
        ts: Date.now(),
      };
      this.peers.set(msg.id, entry);
      if (isNew) {
        this.onJoin?.(entry);
        this.onPeersChange?.(this.getPeers());
      }
    }
  }

  sendChat(text) {
    const clean = String(text || "").trim().slice(0, 140);
    if (!this.name || !clean) return null;
    const payload = { name: this.name, text: clean, ts: Date.now() };
    this._post({ type: "chat", name: payload.name, text: payload.text });
    return { id: this.id, ...payload };
  }

  broadcastState(state, force = false) {
    if (!this.name) return;
    const now = performance.now();
    if (!force && now - this.lastSend < SEND_INTERVAL_MS) return;
    this.lastSend = now;
    this._post({ type: "state", name: this.name, ...state });
  }

  pruneStale() {
    const cutoff = Date.now() - PEER_TIMEOUT_MS;
    let changed = false;
    for (const [id, peer] of this.peers.entries()) {
      if (peer.ts < cutoff) {
        this.peers.delete(id);
        this.onLeave?.(peer);
        changed = true;
      }
    }
    if (changed) {
      this.onPeersChange?.(this.getPeers());
    }
  }

  leave() {
    if (!this.name) return;
    this._post({ type: "leave" });
  }

  getPeers() {
    return Array.from(this.peers.values());
  }

  getConnectedCount() {
    return 1 + this.peers.size;
  }
}
