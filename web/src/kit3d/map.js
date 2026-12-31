// Minimal Bhopal config shim for Yadavbalbir/3d-game-kit modules (MIT License).
export const GAME = {
  plate: "MP 04 TA 1234",
  busRoute: "VIP ROAD • BOAT CLUB",
  bus: "BHOPAL CITY BUS",
  foodStreet: true,
};

export const D = { e: [], b: [], n: [], green: [], water: [], tree: [], rail: [], x: {} };
export function toXZ() { return { x: 0, z: 0 }; }
export function roadAt() { return null; }
export function buildingAt() { return null; }
export function wet() { return false; }
export function addPost() {}
