// Real-world Bhopal TimeService (Asia/Kolkata, UTC+05:30).
// Computes solar elevation, azimuth, sunrise/sunset, and lighting state
// from the actual calendar date and Bhopal coordinates (23.2599 N, 77.4126 E).

export const BHOPAL_GEO = {
  lat: 23.2599,
  lon: 77.4126,
  timezone: "Asia/Kolkata",
  utcOffsetHours: 5.5,
};

const DEG = Math.PI / 180;

function dayOfYear(date) {
  const start = new Date(Date.UTC(date.getUTCFullYear(), 0, 0));
  return Math.floor((date - start) / 86400000);
}

// NOAA-style solar elevation & azimuth approximation (accurate within ~1 deg)
export function computeSolarPosition(date, lat = BHOPAL_GEO.lat, lon = BHOPAL_GEO.lon) {
  const doy = dayOfYear(date);
  const utcHours =
    date.getUTCHours() + date.getUTCMinutes() / 60 + date.getUTCSeconds() / 3600;
  const gamma = ((2 * Math.PI) / 365) * (doy - 1 + (utcHours - 12) / 24);

  const eqTime =
    229.18 *
    (0.000075 +
      0.001868 * Math.cos(gamma) -
      0.032077 * Math.sin(gamma) -
      0.014615 * Math.cos(2 * gamma) -
      0.040849 * Math.sin(2 * gamma));

  const decl =
    0.006918 -
    0.399912 * Math.cos(gamma) +
    0.070257 * Math.sin(gamma) -
    0.006758 * Math.cos(2 * gamma) +
    0.000907 * Math.sin(2 * gamma) -
    0.002697 * Math.cos(3 * gamma) +
    0.00148 * Math.sin(3 * gamma);

  const timeOffset = eqTime + 4 * lon;
  const tst = utcHours * 60 + timeOffset;
  const ha = ((tst / 4) - 180) * DEG;
  const latRad = lat * DEG;

  const sinAlt =
    Math.sin(latRad) * Math.sin(decl) +
    Math.cos(latRad) * Math.cos(decl) * Math.cos(ha);
  const elevRad = Math.asin(Math.max(-1, Math.min(1, sinAlt)));

  const cosAz =
    (Math.sin(decl) - Math.sin(latRad) * Math.sin(elevRad)) /
    (Math.cos(latRad) * Math.cos(elevRad) + 1e-6);
  let azRad = Math.acos(Math.max(-1, Math.min(1, cosAz)));
  if (Math.sin(ha) > 0) azRad = 2 * Math.PI - azRad;

  return {
    elevationDeg: elevRad / DEG,
    azimuthDeg: azRad / DEG,
    elevRad,
    azRad,
  };
}

export class TimeService {
  constructor() {
    this.mode = "live"; // "live" | "dawn" | "day" | "sunset" | "night"
    this.simSpeed = 1;
    this.overrideHours = null;
  }

  setMode(mode) {
    this.mode = mode;
    if (mode === "live") this.overrideHours = null;
    else if (mode === "dawn") this.overrideHours = 6.2;
    else if (mode === "day") this.overrideHours = 12.5;
    else if (mode === "sunset") this.overrideHours = 17.55;
    else if (mode === "night") this.overrideHours = 21.5;
  }

  cycleMode() {
    const order = ["live", "dawn", "day", "sunset", "night"];
    this.setMode(order[(order.indexOf(this.mode) + 1) % order.length]);
    return this.mode;
  }

  getCurrentState() {
    const now = new Date();
    let evalDate = now;

    if (this.overrideHours !== null) {
      // Shift date to matching IST hour for testing while keeping real calendar date
      const istMidnightUtcMs =
        Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()) -
        BHOPAL_GEO.utcOffsetHours * 3600000;
      evalDate = new Date(istMidnightUtcMs + this.overrideHours * 3600000);
    }

    const solar = computeSolarPosition(evalDate);
    const istFormatted = new Intl.DateTimeFormat("en-IN", {
      timeZone: BHOPAL_GEO.timezone,
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    }).format(evalDate);

    const elev = solar.elevationDeg;
    let phase = "day";
    if (elev < -6) phase = "night";
    else if (elev < 2) phase = "twilight";
    else if (elev < 14) phase = "golden";

    // Natural, non-oversaturated lighting blend based on true sun elevation
    const clamp01 = (v) => Math.max(0, Math.min(1, v));
    const lerp = (a, b, t) => a + (b - a) * t;
    const dayFactor = clamp01((elev + 4) / 22);
    const goldenFactor = clamp01(1 - Math.abs(elev - 6) / 14) * clamp01((elev + 6) / 6);

    const mixHex = (c1, c2, t) => {
      const r1 = (c1 >> 16) & 255, g1 = (c1 >> 8) & 255, b1 = c1 & 255;
      const r2 = (c2 >> 16) & 255, g2 = (c2 >> 8) & 255, b2 = c2 & 255;
      const r = Math.round(lerp(r1, r2, t));
      const g = Math.round(lerp(g1, g2, t));
      const b = Math.round(lerp(b1, b2, t));
      return (r << 16) | (g << 8) | b;
    };

    let top = mixHex(0x060d1c, 0x2f6fb3, dayFactor);
    let mid = mixHex(0x101c30, 0x80b7e0, dayFactor);
    let horizon = mixHex(0x1a2840, 0xd9e8f5, dayFactor);
    if (goldenFactor > 0.02) {
      top = mixHex(top, 0x2f537d, goldenFactor * 0.65);
      mid = mixHex(mid, 0xc78f6d, goldenFactor * 0.68);
      horizon = mixHex(horizon, 0xf2c18a, goldenFactor * 0.72);
    }

    const sunDirX = -Math.sin(solar.azRad) * Math.cos(solar.elevRad);
    const sunDirY = Math.max(0.08, Math.sin(solar.elevRad));
    const sunDirZ = -Math.cos(solar.azRad) * Math.cos(solar.elevRad);

    const isNight = elev < 0;
    const lampsOn = elev < 4;

    return {
      mode: this.mode,
      isLive: this.mode === "live",
      istLabel: istFormatted,
      phase,
      elevationDeg: elev,
      azimuthDeg: solar.azimuthDeg,
      isNight,
      lampsOn,
      lampIntensity: lampsOn ? lerp(0.8, 2.6, clamp01((4 - elev) / 14)) : 0.05,
      headlightIntensity: lampsOn ? lerp(0.6, 2.8, clamp01((4 - elev) / 14)) : 0.05,
      sunIntensity: lerp(0.25, 1.85, dayFactor),
      hemiIntensity: lerp(0.32, 1.15, dayFactor),
      sunColor: mixHex(0x8faadc, goldenFactor > 0.35 ? 0xffdfb8 : 0xfff8ec, clamp01(dayFactor + 0.1)),
      topColor: top,
      midColor: mid,
      horizonColor: horizon,
      fogColor: mixHex(0x0f1826, horizon, 0.85),
      sunPos: [sunDirX * 260, Math.max(12, sunDirY * 220), sunDirZ * 260],
      trafficDensity: phase === "night" ? 0.55 : phase === "golden" ? 1.0 : 0.85,
    };
  }
}
