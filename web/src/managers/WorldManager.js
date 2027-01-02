// WorldManager — Chunk-based world streaming (192m chunks), LOD management,
// InstancedMesh props, cached map data, and GPU resource disposal for distant chunks.

import * as THREE from "three";

export class WorldManager {
  constructor(scene, { chunkSize = 192, streamRadius = 420, unloadRadius = 780 } = {}) {
    this.scene = scene;
    this.chunkSize = chunkSize;
    this.streamRadius = streamRadius;
    this.unloadRadius = unloadRadius;
    this.chunks = new Map();
    this.instancedGroups = [];
    this.cachedGeoData = null;
  }

  _chunkKey(cx, cz) {
    return `${cx},${cz}`;
  }

  setStreamRadius(radius) {
    this.streamRadius = Math.max(220, Number(radius) || 420);
    this.unloadRadius = Math.max(this.streamRadius + 240, 780);
  }

  registerChunkObject(obj, x, z) {
    const cx = Math.floor(x / this.chunkSize);
    const cz = Math.floor(z / this.chunkSize);
    const key = this._chunkKey(cx, cz);
    let bucket = this.chunks.get(key);
    if (!bucket) {
      bucket = {
        cx,
        cz,
        centerX: (cx + 0.5) * this.chunkSize,
        centerZ: (cz + 0.5) * this.chunkSize,
        objects: [],
        active: true,
      };
      this.chunks.set(key, bucket);
    }
    bucket.objects.push(obj);
  }

  // Creates an InstancedMesh for repeated roadside props (trees/bollard posts) for low draw calls
  createInstancedProps(geometry, material, transforms) {
    if (!transforms || transforms.length === 0) return null;
    const mesh = new THREE.InstancedMesh(geometry, material, transforms.length);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    const dummy = new THREE.Object3D();
    for (let i = 0; i < transforms.length; i++) {
      const t = transforms[i];
      dummy.position.set(t.x, t.y ?? 0, t.z);
      dummy.rotation.set(t.rx ?? 0, t.ry ?? 0, t.rz ?? 0);
      dummy.scale.setScalar(t.scale ?? 1);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
    this.scene.add(mesh);
    this.instancedGroups.push(mesh);
    return mesh;
  }

  updateStreaming(playerX, playerZ) {
    if (this.chunks.size === 0) return;
    const rSq = this.streamRadius * this.streamRadius;
    for (const chunk of this.chunks.values()) {
      const dx = chunk.centerX - playerX;
      const dz = chunk.centerZ - playerZ;
      const visible = dx * dx + dz * dz <= rSq;
      if (chunk.active !== visible) {
        chunk.active = visible;
        for (let i = 0; i < chunk.objects.length; i++) {
          chunk.objects[i].visible = visible;
        }
      }
    }
  }

  _disposeMaterial(mat) {
    if (!mat) return;
    const maps = ["map", "normalMap", "roughnessMap", "metalnessMap", "aoMap", "emissiveMap", "alphaMap"];
    for (const k of maps) {
      if (mat[k] && typeof mat[k].dispose === "function") {
        mat[k].dispose();
      }
    }
    if (typeof mat.dispose === "function") mat.dispose();
  }

  disposeFarChunks(playerX, playerZ) {
    const uSq = this.unloadRadius * this.unloadRadius;
    for (const [key, chunk] of this.chunks.entries()) {
      const dx = chunk.centerX - playerX;
      const dz = chunk.centerZ - playerZ;
      if (dx * dx + dz * dz > uSq) {
        for (const obj of chunk.objects) {
          obj.removeFromParent();
          obj.traverse?.((c) => {
            if (c.geometry) c.geometry.dispose();
            if (Array.isArray(c.material)) c.material.forEach((m) => this._disposeMaterial(m));
            else if (c.material) this._disposeMaterial(c.material);
          });
        }
        this.chunks.delete(key);
      }
    }
  }
}
