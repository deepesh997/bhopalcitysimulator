// Real-world Bhopal TimeService (Asia/Kolkata, UTC+05:30).
// Computes solar elevation, azimuth, sunrise/sunset, and lighting state
// from the actual calendar date and Bhopal coordinates (23.2599 N, 77.4126 E).
// Supports: live (real-world IST), accel (accelerated game time), and manual presets/hours.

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
    this.mode = "live"; // "live" | "accel" | "dawn" | "day" | "afternoon" | "sunset" | "night" | "manual"
    this.simSpeed = 240; // 1 real sec = 4 game mins in accel mode
    this.overrideHours = null;
    this.accelStartMs = Date.now();
    this.accelBaseHours = 6.0;
  }

  setMode(mode) {
    this.mode = mode;
    if (mode === "live") this.overrideHours = null;
    else if (mode === "accel") {
      this.accelStartMs = Date.now();
      const istParts = new Intl.DateTimeFormat("en-GB", {
        timeZone: BHOPAL_GEO.timezone,
        hour: "2-digit",
        minute: "2-digit",
        hour12: false,
      }).formatToParts(new Date());
      const h = Number(istParts.find((p) => p.type === "hour")?.value || 6);
      const m = Number(istParts.find((p) => p.type === "minute")?.value || 0);
      this.accelBaseHours = h + m / 60;
      this.overrideHours = this.accelBaseHours;
    } else if (mode === "dawn") this.overrideHours = 6.15;
    else if (mode === "day") this.overrideHours = 9.5;
    else if (mode === "afternoon") this.overrideHours = 14.5;
    else if (mode === "sunset") this.overrideHours = 17.65;
    else if (mode === "night") this.overrideHours = 21.5;
  }

  setManualHour(hour) {
    this.mode = "manual";
    this.overrideHours = ((Number(hour) % 24) + 24) % 24;
  }

  cycleMode() {
    const order = ["live", "accel", "dawn", "day", "afternoon", "sunset", "night"];
    this.setMode(order[(order.indexOf(this.mode) + 1) % order.length]);
    return this.mode;
  }

  getCurrentState() {
    const now = new Date();
    let evalDate = now;
    let activeHours = this.overrideHours;

    if (this.mode === "accel") {
      const elapsedHours = ((Date.now() - this.accelStartMs) / 1000) * (this.simSpeed / 3600);
      activeHours = (this.accelBaseHours + elapsedHours) % 24;
    }

    if (activeHours !== null) {
      const istMidnightUtcMs =
        Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()) -
        BHOPAL_GEO.utcOffsetHours * 3600000;
      evalDate = new Date(istMidnightUtcMs + activeHours * 3600000);
    }

    const solar = computeSolarPosition(evalDate);
    const istFormatted = new Intl.DateTimeFormat("en-IN", {
      timeZone: BHOPAL_GEO.timezone,
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    }).format(evalDate);

    const istHour24 = Number(
      new Intl.DateTimeFormat("en-GB", {
        timeZone: BHOPAL_GEO.timezone,
        hour: "2-digit",
        hour12: false,
      }).format(evalDate)
    );

    const elev = solar.elevationDeg;
    const isAfternoon = istHour24 >= 12 && istHour24 < 16 && elev > 14;
    const isEvening = istHour24 >= 16 && elev < 14 && elev >= -4;
    const isMorning = istHour24 < 12 && elev >= -4 && elev < 14;

    let phase = "day";
    if (elev < -6) phase = "night";
    else if (elev < 2) phase = "twilight";
    else if (elev < 14) phase = "golden";
    else if (isAfternoon) phase = "afternoon";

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

    // Base Night -> Day sky gradient
    let top = mixHex(0x050b18, 0x2665ad, dayFactor);
    let mid = mixHex(0x0e182c, 0x7cb5e2, dayFactor);
    let horizon = mixHex(0x1b263b, 0xd8e8f5, dayFactor);

    // Early morning: soft orange & light blue
    if (isMorning && goldenFactor > 0.02) {
      top = mixHex(top, 0x3a72b0, goldenFactor * 0.55);
      mid = mixHex(mid, 0x9ec7e8, goldenFactor * 0.55);
      horizon = mixHex(horizon, 0xf8c38a, goldenFactor * 0.72);
    }
    // Afternoon: warm Indian summer tones
    if (isAfternoon) {
      top = mixHex(top, 0x2b6eb5, 0.35);
      horizon = mixHex(horizon, 0xf0dfbf, 0.42);
    }
    // Evening sunset: orange, pink & purple
    if (isEvening && goldenFactor > 0.02) {
      top = mixHex(top, 0x3d2c5e, goldenFactor * 0.72);
      mid = mixHex(mid, 0xd46a7e, goldenFactor * 0.72);
      horizon = mixHex(horizon, 0xf7a45c, goldenFactor * 0.82);
    }

    const sunDirX = -Math.sin(solar.azRad) * Math.cos(solar.elevRad);
    const sunDirY = Math.max(0.06, Math.sin(solar.elevRad));
    const sunDirZ = -Math.cos(solar.azRad) * Math.cos(solar.elevRad);

    const isNight = elev < 0;
    const lampsOn = elev < 4;

    return {
      mode: this.mode,
      isLive: this.mode === "live",
      istLabel: istFormatted,
      istHour24,
      phase,
      elevationDeg: elev,
      azimuthDeg: solar.azimuthDeg,
      isNight,
      lampsOn,
      lampIntensity: lampsOn ? lerp(0.8, 2.6, clamp01((4 - elev) / 14)) : 0.05,
      headlightIntensity: lampsOn ? lerp(0.6, 2.8, clamp01((4 - elev) / 14)) : 0.05,
      sunIntensity: isNight ? 0.28 : lerp(0.45, 2.05, dayFactor),
      hemiIntensity: lerp(0.34, 1.15, dayFactor),
      sunColor: mixHex(0x8faadc, goldenFactor > 0.35 ? 0xffcca0 : 0xfff7e8, clamp01(dayFactor + 0.1)),
      topColor: top,
      midColor: mid,
      horizonColor: horizon,
      fogColor: horizon,
      sunPos: [sunDirX * 190, sunDirY * 190, sunDirZ * 190],
      moonPos: [-sunDirX * 190, Math.max(0.22, -Math.sin(solar.elevRad)) * 190, -sunDirZ * 190],
    };
  }
}
