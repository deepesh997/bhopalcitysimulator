// Live Bhopal WeatherService powered by Open-Meteo (no API key needed).
// Caches valid responses for 12 minutes, handles timeouts cleanly, and clearly
// distinguishes LIVE weather vs. FALLBACK / SIMULATED weather.

const CACHE_KEY = "bhopal_weather_cache_v1";
const CACHE_TTL_MS = 12 * 60 * 1000;
const API_URL =
  "https://api.open-meteo.com/v1/forecast?latitude=23.2599&longitude=77.4126" +
  "&current=temperature_2m,relative_humidity_2m,precipitation,rain,weather_code,cloud_cover,wind_speed_10m,wind_direction_10m,is_day" +
  "&timezone=Asia%2FKolkata";

function decodeWmoCode(code) {
  if (code === 0) return { label: "Clear", icon: "☀️", rain: 0, fog: 0.0014 };
  if ([1, 2].includes(code)) return { label: "Partly Cloudy", icon: "⛅", rain: 0, fog: 0.0016 };
  if (code === 3) return { label: "Overcast", icon: "☁️", rain: 0, fog: 0.0021 };
  if ([45, 48].includes(code)) return { label: "Fog / Mist", icon: "🌫️", rain: 0, fog: 0.0075 };
  if ([51, 53, 55, 61].includes(code)) return { label: "Light Rain", icon: "🌦️", rain: 0.45, fog: 0.0038 };
  if ([63, 80, 81].includes(code)) return { label: "Moderate Rain", icon: "🌧️", rain: 0.78, fog: 0.0048 };
  if ([65, 82].includes(code)) return { label: "Heavy Rain", icon: "⛈️", rain: 1.0, fog: 0.0062 };
  if ([95, 96, 99].includes(code)) return { label: "Thunderstorm", icon: "⛈️", rain: 1.0, fog: 0.007 };
  return { label: "Clear", icon: "☀️", rain: 0, fog: 0.0015 };
}

export class WeatherService {
  constructor() {
    this.overrideMode = "live"; // "live" | "clear" | "rain" | "fog"
    this.source = "FALLBACK";
    this.lastValid = this._loadCache() || {
      tempC: 26,
      humidity: 48,
      cloudCover: 22,
      precipitation: 0,
      rainIntensity: 0,
      windSpeedKmh: 8,
      windDirDeg: 270,
      weatherCode: 1,
      label: "Partly Cloudy",
      icon: "⛅",
      fogDensity: 0.0016,
      isDay: 1,
      fetchedAt: 0,
    };
    this.currentWetness = this.lastValid.rainIntensity > 0 ? 0.5 : 0;
  }

  _loadCache() {
    try {
      const raw = localStorage.getItem(CACHE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed.tempC === "number") return parsed;
      return null;
    } catch {
      return null;
    }
  }

  _saveCache(data) {
    try {
      localStorage.setItem(CACHE_KEY, JSON.stringify(data));
    } catch {
      // Ignore private browsing storage errors
    }
  }

  async fetchLive(force = false) {
    const now = Date.now();
    if (!force && this.lastValid.fetchedAt && now - this.lastValid.fetchedAt < CACHE_TTL_MS) {
      this.source = "LIVE";
      return this.getEffectiveState();
    }

    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 5000);
    try {
      const res = await fetch(API_URL, { signal: ctrl.signal });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = await res.json();
      const cur = json?.current;
      if (!cur) throw new Error("Missing current weather");

      const decoded = decodeWmoCode(Number(cur.weather_code ?? 0));
      const precip = Number(cur.precipitation ?? cur.rain ?? 0);
      const rainInt = precip > 0 ? Math.min(1, Math.max(decoded.rain, precip / 6)) : decoded.rain;

      this.lastValid = {
        tempC: Math.round(Number(cur.temperature_2m ?? 26)),
        humidity: Math.round(Number(cur.relative_humidity_2m ?? 50)),
        cloudCover: Math.round(Number(cur.cloud_cover ?? 20)),
        precipitation: precip,
        rainIntensity: rainInt,
        windSpeedKmh: Math.round(Number(cur.wind_speed_10m ?? 6)),
        windDirDeg: Number(cur.wind_direction_10m ?? 270),
        weatherCode: Number(cur.weather_code ?? 0),
        label: decoded.label,
        icon: decoded.icon,
        fogDensity: decoded.fog,
        isDay: Number(cur.is_day ?? 1),
        fetchedAt: now,
      };
      this._saveCache(this.lastValid);
      this.source = "LIVE";
    } catch {
      // Keep last valid weather or seasonal fallback; honestly mark source
      this.source = this.lastValid.fetchedAt ? "CACHED" : "FALLBACK";
    } finally {
      clearTimeout(timer);
    }
    return this.getEffectiveState();
  }

  cycleOverride() {
    const order = ["live", "clear", "rain", "fog"];
    this.overrideMode = order[(order.indexOf(this.overrideMode) + 1) % order.length];
    return this.overrideMode;
  }

  stepWetness(dt) {
    const state = this.getEffectiveState();
    const targetWet = state.rainIntensity > 0 ? Math.min(1, state.rainIntensity * 1.1) : 0;
    const rate = targetWet > this.currentWetness ? 0.08 : 0.03;
    this.currentWetness += (targetWet - this.currentWetness) * Math.min(1, dt * rate * 6);
    return this.currentWetness;
  }

  getEffectiveState() {
    if (this.overrideMode === "clear") {
      return { ...this.lastValid, label: "Clear (Sim)", icon: "☀️", rainIntensity: 0, fogDensity: 0.0014, source: "SIM", wetness: this.currentWetness };
    }
    if (this.overrideMode === "rain") {
      return { ...this.lastValid, label: "Monsoon Rain (Sim)", icon: "🌧️", rainIntensity: 0.85, fogDensity: 0.0046, cloudCover: 92, source: "SIM", wetness: this.currentWetness };
    }
    if (this.overrideMode === "fog") {
      return { ...this.lastValid, label: "Winter Fog (Sim)", icon: "🌫️", rainIntensity: 0, fogDensity: 0.0085, source: "SIM", wetness: this.currentWetness };
    }
    const ageMin = this.lastValid.fetchedAt ? Math.max(0, Math.round((Date.now() - this.lastValid.fetchedAt) / 60000)) : null;
    const updatedAt = this.lastValid.fetchedAt
      ? new Intl.DateTimeFormat("en-IN", { timeZone: "Asia/Kolkata", hour: "2-digit", minute: "2-digit", hour12: true }).format(new Date(this.lastValid.fetchedAt))
      : "N/A";
    const ageLabel = ageMin !== null ? `updated ${updatedAt} IST (${ageMin}m ago)` : "seasonal fallback";
    return { ...this.lastValid, source: this.source, ageLabel, wetness: this.currentWetness };
  }
}
