// GLB / glTF asset loader with graceful fallback to procedural meshes.
// Drop licensed .glb files into web/public/assets/<category>/<name>.glb to upgrade automatically.

import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { DRACOLoader } from "three/addons/loaders/DRACOLoader.js";

const loader = new GLTFLoader();
const dracoCache = new Map();
let sharedDracoLoader = null;

function getDracoLoader(dracoPath = "./public/assets/draco/gltf/") {
  if (!sharedDracoLoader) {
    sharedDracoLoader = new GLTFLoader();
    const draco = new DRACOLoader();
    draco.setDecoderPath(dracoPath);
    sharedDracoLoader.setDRACOLoader(draco);
  }
  return sharedDracoLoader;
}

export async function loadOptionalGlb(url) {
  try {
    const res = await fetch(url, { method: "HEAD" });
    if (!res.ok) return null;
    const gltf = await loader.loadAsync(url);
    return gltf?.scene || null;
  } catch {
    return null;
  }
}

export async function loadDracoGlb(url, dracoPath = "./public/assets/draco/gltf/") {
  if (dracoCache.has(url)) {
    return dracoCache.get(url);
  }
  const promise = getDracoLoader(dracoPath)
    .loadAsync(url)
    .then((gltf) => gltf?.scene || null)
    .catch((err) => {
      console.warn("Failed to load Draco GLB:", url, err);
      dracoCache.delete(url);
      return null;
    });
  dracoCache.set(url, promise);
  return promise;
}
