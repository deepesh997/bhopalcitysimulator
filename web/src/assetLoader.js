// GLB / glTF asset loader with graceful fallback to procedural meshes.
// Drop licensed .glb files into web/public/assets/<category>/<name>.glb to upgrade automatically.

import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";

const loader = new GLTFLoader();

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
