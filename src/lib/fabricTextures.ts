import * as THREE from "three";
import type { FabricWeave } from "@/types/customizer";

/**
 * Procedural fabric detail maps.
 *
 * Everything is generated on a <canvas> at runtime — no texture downloads —
 * so the weave normal map and roughness variation stay sharp at any zoom and
 * work fully offline.
 */

const TILE = 256;

function makeCanvas(size: number): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = size;
  c.height = size;
  return c;
}

/** Small deterministic lattice noise (tileable because inputs repeat). */
function hash2(ix: number, iy: number): number {
  let h = Math.imul(ix, 374761393) + Math.imul(iy, 668265263) + 1013904223;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967295;
}

/** Periodic height field of the weave. u, v in [0, 1) → seamless tile. */
function weaveHeight(weave: FabricWeave, u: number, v: number): number {
  if (weave === "twill") {
    // Diagonal 3/1 twill lines crossed by weft threads.
    const s = u * 12 + v * 12;
    const line = Math.pow(Math.abs(Math.sin(Math.PI * s)), 0.8);
    const weft = 0.5 + 0.5 * Math.sin(Math.PI * v * 48);
    return line * (0.72 + 0.28 * weft);
  }
  // Jersey knit: fine vertical wales interlocking with horizontal courses.
  const rib = Math.pow(0.5 + 0.5 * Math.cos(Math.PI * u * 24), 0.8);
  const course = 0.5 + 0.5 * Math.sin(Math.PI * v * 36 + rib * 1.5);
  return 0.42 * rib + 0.34 * rib * course;
}

function buildNormalCanvas(weave: FabricWeave): HTMLCanvasElement {
  const H = new Float32Array(TILE * TILE);
  for (let y = 0; y < TILE; y++) {
    for (let x = 0; x < TILE; x++) {
      const n = hash2(x >> 1, y >> 1) - 0.5;
      H[y * TILE + x] = weaveHeight(weave, x / TILE, y / TILE) + n * 0.09;
    }
  }
  const canvas = makeCanvas(TILE);
  const ctx = canvas.getContext("2d");
  if (!ctx) return canvas;
  const img = ctx.createImageData(TILE, TILE);
  const strength = weave === "twill" ? 2.4 : 1.7;
  for (let y = 0; y < TILE; y++) {
    for (let x = 0; x < TILE; x++) {
      const xl = (x - 1 + TILE) % TILE;
      const xr = (x + 1) % TILE;
      const yu = (y - 1 + TILE) % TILE;
      const yd = (y + 1) % TILE;
      const dx = (H[y * TILE + xl] - H[y * TILE + xr]) * strength;
      const dy = (H[yu * TILE + x] - H[yd * TILE + x]) * strength;
      const len = Math.hypot(dx, dy, 1);
      const i = (y * TILE + x) * 4;
      img.data[i] = Math.round(((dx / len) * 0.5 + 0.5) * 255);
      img.data[i + 1] = Math.round(((dy / len) * 0.5 + 0.5) * 255);
      img.data[i + 2] = Math.round(((1 / len) * 0.5 + 0.5) * 255);
      img.data[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  return canvas;
}

function buildRoughnessCanvas(weave: FabricWeave): HTMLCanvasElement {
  const canvas = makeCanvas(TILE);
  const ctx = canvas.getContext("2d");
  if (!ctx) return canvas;
  const img = ctx.createImageData(TILE, TILE);
  for (let y = 0; y < TILE; y++) {
    for (let x = 0; x < TILE; x++) {
      const h = weaveHeight(weave, x / TILE, y / TILE);
      const n = hash2(x + 911, y + 37) - 0.5;
      const val = Math.min(1, Math.max(0, 0.86 + 0.1 * h + 0.05 * n));
      const i = (y * TILE + x) * 4;
      const c = Math.round(val * 255);
      img.data[i] = c;
      img.data[i + 1] = c;
      img.data[i + 2] = c;
      img.data[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  return canvas;
}

function configure(tex: THREE.CanvasTexture): THREE.CanvasTexture {
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.NoColorSpace;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

const normalCache = new Map<FabricWeave, THREE.CanvasTexture>();
const roughCache = new Map<FabricWeave, THREE.CanvasTexture>();
let ribNormal: THREE.CanvasTexture | null = null;

export interface FabricMaps {
  normalMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
}

/** Cached normal + roughness maps for a weave. */
export function getFabricMaps(weave: FabricWeave): FabricMaps {
  let normalMap = normalCache.get(weave);
  if (!normalMap) {
    normalMap = configure(new THREE.CanvasTexture(buildNormalCanvas(weave)));
    normalCache.set(weave, normalMap);
  }
  let roughnessMap = roughCache.get(weave);
  if (!roughnessMap) {
    roughnessMap = configure(new THREE.CanvasTexture(buildRoughnessCanvas(weave)));
    roughCache.set(weave, roughnessMap);
  }
  return { normalMap, roughnessMap };
}

/**
 * Ribbed knit normal map for the crew collar.
 * Ribs repeat along U (around the neckline) and run across V (band width).
 */
export function getRibNormalMap(): THREE.CanvasTexture {
  if (ribNormal) return ribNormal;
  const W = 128;
  const H = 16;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    ribNormal = configure(new THREE.CanvasTexture(canvas));
    return ribNormal;
  }
  const img = ctx.createImageData(W, H);
  const ribs = 8; // ribs per tile — texture repeat multiplies this
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const phase = 2 * Math.PI * ribs * (x / W);
      const nx = Math.cos(phase) * 0.82;
      const ny = Math.sin(y * 0.9) * 0.08;
      const nz = Math.sqrt(Math.max(0.05, 1 - nx * nx - ny * ny));
      const i = (y * W + x) * 4;
      img.data[i] = Math.round((nx * 0.5 + 0.5) * 255);
      img.data[i + 1] = Math.round((ny * 0.5 + 0.5) * 255);
      img.data[i + 2] = Math.round((nz * 0.5 + 0.5) * 255);
      img.data[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  ribNormal = configure(new THREE.CanvasTexture(canvas));
  ribNormal.repeat.set(26, 1);
  return ribNormal;
}
