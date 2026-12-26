import * as THREE from "three";
import type { DecalPlacement as Placement, DecalSide } from "@/types/customizer";
import { CM, decalCenterCm, decalSizeCm } from "./printSpec";

/**
 * Parametric oversized streetwear T-shirt.
 *
 * The garment is built procedurally from a draped tube (torso), two curved
 * sleeves, a ribbed collar tube and cover-stitch seams. Folds are real
 * surface displacement, so lighting, shadows and artwork all follow them.
 *
 * World scale: 1 unit = 40 cm (CM).
 */

const DEG = Math.PI / 180;

// ── Torso proportions ─────────────────────────────────────────────────────────
const Y_HEM = -0.95;
const LENGTH = 1.87; // 74.8 cm body length
const T_SHOULDER = 0.855; // where the shoulder / neck shaping begins
const Y_PRINT_CENTER = -0.02;
const NECK_DIP = 0.118; // front neckline sits ~4.7 cm lower than the back
const FRONT_FULLNESS = 1.045;
const BACK_FULLNESS = 0.955;

// ── Framing helpers for the camera rig ────────────────────────────────────────
export const FIT_HEIGHT = 2.2;
export const FIT_WIDTH = 2.98;
export const TARGET_Y = 0;

// ── Small math helpers ────────────────────────────────────────────────────────
function clamp(v: number, a: number, b: number): number {
  return v < a ? a : v > b ? b : v;
}
function lerp(a: number, b: number, k: number): number {
  return a + (b - a) * k;
}
function smoothstep(a: number, b: number, x: number): number {
  const k = clamp((x - a) / (b - a), 0, 1);
  return k * k * (3 - 2 * k);
}
/** Signed power — superellipse shaping. */
function spow(v: number, p: number): number {
  return Math.sign(v) * Math.pow(Math.abs(v), p);
}

// ── Seamless value noise (periodic when fed cos/sin around the garment) ───────
function ihash(ix: number, iy: number, iz: number): number {
  let h = Math.imul(ix, 374761393) ^ Math.imul(iy, 668265263) ^ Math.imul(iz, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return ((h >>> 0) / 4294967295) * 2 - 1;
}
function fade(t: number): number {
  return t * t * t * (t * (t * 6 - 15) + 10);
}
function noise3(x: number, y: number, z: number): number {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const iz = Math.floor(z);
  const fx = x - ix;
  const fy = y - iy;
  const fz = z - iz;
  const ux = fade(fx);
  const uy = fade(fy);
  const uz = fade(fz);
  const n000 = ihash(ix, iy, iz);
  const n100 = ihash(ix + 1, iy, iz);
  const n010 = ihash(ix, iy + 1, iz);
  const n110 = ihash(ix + 1, iy + 1, iz);
  const n001 = ihash(ix, iy, iz + 1);
  const n101 = ihash(ix + 1, iy, iz + 1);
  const n011 = ihash(ix, iy + 1, iz + 1);
  const n111 = ihash(ix + 1, iy + 1, iz + 1);
  const x00 = n000 + (n100 - n000) * ux;
  const x10 = n010 + (n110 - n010) * ux;
  const x01 = n001 + (n101 - n001) * ux;
  const x11 = n011 + (n111 - n011) * ux;
  const y0 = x00 + (x10 - x00) * uy;
  const y1 = x01 + (x11 - x01) * uy;
  return y0 + (y1 - y0) * uz;
}
function fbm3(x: number, y: number, z: number): number {
  return (
    0.62 * noise3(x, y, z) +
    0.28 * noise3(x * 2.03 + 5.2, y * 2.03 + 1.3, z * 2.03 + 9.1) +
    0.1 * noise3(x * 4.1 + 3.7, y * 4.1 + 7.7, z * 4.1 + 2.2)
  );
}

// ── Torso cross-sections ──────────────────────────────────────────────────────
interface Section {
  a: number; // half width (X)
  b: number; // half depth (Z)
  p: number; // superellipse exponent (2 / n)
}

function section(t: number): Section {
  const tc = clamp(t, 0, 1);
  const baseA = lerp(0.818, 0.848, smoothstep(0, 0.55, tc));
  const baseB = lerp(0.318, 0.352, smoothstep(0, 0.5, tc));
  const baseP = lerp(0.72, 0.74, tc);
  if (tc <= T_SHOULDER) return { a: baseA, b: baseB, p: baseP };
  const k = (tc - T_SHOULDER) / (1 - T_SHOULDER);
  const e = smoothstep(0, 1, k);
  const aS = 0.848;
  const bS = 0.352;
  const pS = 0.74;
  return {
    a: lerp(aS, 0.214, e),
    b: lerp(bS, 0.132, Math.pow(e, 0.92)),
    p: lerp(pS, 0.86, e),
  };
}

const _a = new THREE.Vector3();
const _b = new THREE.Vector3();
const _c = new THREE.Vector3();
const _d = new THREE.Vector3();
const _n = new THREE.Vector3();
const _mid = new THREE.Vector3();

function basePoint(theta: number, t: number, out: THREE.Vector3): void {
  const tc = clamp(t, 0, 1);
  const sec = section(tc);
  const s = Math.sin(theta);
  const c = Math.cos(theta);
  let y = Y_HEM + LENGTH * tc;
  if (tc > T_SHOULDER) {
    const k = (tc - T_SHOULDER) / (1 - T_SHOULDER);
    const fw = c > 0 ? Math.pow(c, 1.6) : 0;
    y -= NECK_DIP * k * k * fw;
  }
  out.set(
    sec.a * spow(s, sec.p),
    y,
    sec.b * spow(c, sec.p) * (c >= 0 ? FRONT_FULLNESS : BACK_FULLNESS)
  );
}

function torsoNormal(theta: number, t: number, out: THREE.Vector3): THREE.Vector3 {
  const e = 0.004;
  const t0 = Math.max(0, t - e);
  const t1 = Math.min(1, t + e);
  basePoint(theta - e, t, _a);
  basePoint(theta + e, t, _b);
  basePoint(theta, t0, _c);
  basePoint(theta, t1, _d);
  _a.sub(_b);
  _c.sub(_d);
  out.crossVectors(_a, _c);
  if (out.lengthSq() < 1e-12) out.set(Math.sin(theta), 0, Math.cos(theta));
  return out.normalize();
}

/** Drape: soft hanging folds, side columns, diagonal tension and fine wrinkles. */
function torsoDisplacement(theta: number, t: number): number {
  const cx = Math.cos(theta);
  const sx = Math.sin(theta);
  const y = Y_HEM + LENGTH * t;
  const lower = Math.pow(1 - t, 0.9);
  const sides = Math.pow(Math.abs(sx), 1.6);
  const calm = 1 - smoothstep(T_SHOULDER - 0.02, T_SHOULDER + 0.08, t);

  let d = 0.03 * fbm3(cx * 2.0, y * 3.8, sx * 2.0 + 4.2) * (0.35 + 0.65 * lower) * calm;

  const warp = 0.9 * fbm3(cx * 2.1 + 8.3, y * 1.6, sx * 2.1);
  d +=
    0.023 *
    Math.sin(theta * 9.0 + warp * 2.6 + y * 2.6) *
    (0.25 + 0.75 * lower) *
    (0.3 + 0.7 * sides) *
    calm;

  d +=
    0.0095 *
    Math.sin(theta * 2.0 + y * 12.0 + warp * 2.0) *
    (0.2 + 0.8 * smoothstep(0.05, 0.45, t)) *
    smoothstep(0.98, 0.5, t);

  // Soft hem sway — the bottom edge of a hanging tee is never perfectly flat.
  d += 0.012 * Math.pow(1 - t, 3) * Math.sin(theta * 2.0 + 0.8 + 1.3 * fbm3(cx * 1.2, 0.4, sx * 1.2));

  // Tension folds fanning out from each underarm across chest and back.
  for (let sgn = -1; sgn <= 1; sgn += 2) {
    const dTheta = theta - sgn * 1.26;
    const dT = (t - 0.56) * 2.0;
    const r2 = dTheta * dTheta + dT * dT;
    if (r2 < 1.4) {
      const ang = Math.atan2(dT, dTheta);
      d += 0.016 * Math.sin(ang * 4.0 + sgn * 0.9) * Math.exp(-r2 * 4.8) * calm;
    }
  }

  d += 0.006 * fbm3(cx * 6.4, y * 11.0, sx * 6.4 + 1.7) * calm;
  return d;
}

/** Evaluates the draped torso surface at (theta, t). Returns position. */
export function evaluateTorso(
  theta: number,
  t: number,
  pos: THREE.Vector3,
  normal?: THREE.Vector3
): THREE.Vector3 {
  torsoNormal(theta, t, _n);
  basePoint(theta, t, pos);
  pos.addScaledVector(_n, torsoDisplacement(theta, t));
  if (normal) normal.copy(_n);
  return pos;
}

// ── Generic grid → indexed geometry with a guaranteed outward winding ────────
function buildIndexedGeometry(
  positions: Float32Array,
  uvs: Float32Array,
  cols: number,
  rows: number,
  wrapCols: boolean,
  outwardAtFirstVertex: THREE.Vector3
): THREE.BufferGeometry {
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geo.setAttribute("uv", new THREE.BufferAttribute(uvs, 2));

  const A = new THREE.Vector3().fromArray(positions, 0);
  const B = new THREE.Vector3().fromArray(positions, 3);
  const C = new THREE.Vector3().fromArray(positions, cols * 3);
  const tri = new THREE.Vector3().subVectors(B, A).cross(new THREE.Vector3().subVectors(C, A));
  const flip = tri.dot(outwardAtFirstVertex) < 0;

  const indices: number[] = [];
  for (let j = 0; j < rows - 1; j++) {
    for (let i = 0; i < cols - 1; i++) {
      const p = j * cols + i;
      const q = p + 1;
      const r = p + cols;
      const s = r + 1;
      if (!flip) indices.push(p, q, s, p, s, r);
      else indices.push(p, s, q, p, r, s);
    }
  }
  geo.setIndex(indices);
  geo.computeVertexNormals();

  if (wrapCols) {
    // Weld the normals of the duplicated seam column so no seam line shows.
    const normals = geo.getAttribute("normal") as THREE.BufferAttribute;
    const na = new THREE.Vector3();
    const nb = new THREE.Vector3();
    for (let j = 0; j < rows; j++) {
      const i0 = j * cols;
      const i1 = j * cols + cols - 1;
      na.fromBufferAttribute(normals, i0);
      nb.fromBufferAttribute(normals, i1);
      na.add(nb).normalize();
      normals.setXYZ(i0, na.x, na.y, na.z);
      normals.setXYZ(i1, na.x, na.y, na.z);
    }
    normals.needsUpdate = true;
  }

  geo.computeBoundingSphere();
  return geo;
}

// ── Torso mesh ────────────────────────────────────────────────────────────────
export function buildTorsoGeometry(): THREE.BufferGeometry {
  const U = 224;
  const V = 168;
  const cols = U + 1;
  const rows = V + 1;
  const positions = new Float32Array(cols * rows * 3);
  const uvs = new Float32Array(cols * rows * 2);
  const p = new THREE.Vector3();

  for (let j = 0; j < rows; j++) {
    const t = j / V;
    for (let i = 0; i < cols; i++) {
      const theta = -Math.PI + (i / U) * Math.PI * 2;
      evaluateTorso(theta, t, p);
      const k = (j * cols + i) * 3;
      positions[k] = p.x;
      positions[k + 1] = p.y;
      positions[k + 2] = p.z;
      const ku = (j * cols + i) * 2;
      // Slight v stretch keeps the weave square around vs. along the body.
      uvs[ku] = i / U;
      uvs[ku + 1] = t * 1.08;
    }
  }

  return buildIndexedGeometry(positions, uvs, cols, rows, true, new THREE.Vector3(0, 0, -1));
}

// ── Sleeves ───────────────────────────────────────────────────────────────────
const SLEEVE_LEN = 0.75;
const SLEEVE_ALPHA0 = 32 * DEG;
const SLEEVE_ALPHA1 = 56 * DEG;
const SLEEVE_ORIGIN_X = 0.56;
const SLEEVE_ORIGIN_Y = 0.55;
const SLEEVE_DROOP = 0.018;
const SLEEVE_P = 0.84;
const SLEEVE_TABLE_N = 96;

interface SleeveSample {
  x: number;
  y: number;
  dx: number;
  dy: number;
  px: number;
  py: number;
}

let sleeveTable: SleeveSample[] | null = null;

function getSleeveTable(): SleeveSample[] {
  if (sleeveTable) return sleeveTable;
  const table: SleeveSample[] = [];
  let x = SLEEVE_ORIGIN_X;
  let y = SLEEVE_ORIGIN_Y;
  const ds = SLEEVE_LEN / SLEEVE_TABLE_N;
  for (let i = 0; i <= SLEEVE_TABLE_N; i++) {
    const v = i / SLEEVE_TABLE_N;
    const alpha = lerp(SLEEVE_ALPHA0, SLEEVE_ALPHA1, smoothstep(0.02, 0.6, v));
    let dx = Math.cos(alpha);
    let dy = -Math.sin(alpha) - 2 * SLEEVE_DROOP * v;
    const len = Math.hypot(dx, dy);
    dx /= len;
    dy /= len;
    table.push({ x, y, dx, dy, px: Math.sin(alpha), py: Math.cos(alpha) });
    x += dx * ds;
    y += dy * ds;
  }
  sleeveTable = table;
  return table;
}

function sleeveSample(v: number): SleeveSample {
  const table = getSleeveTable();
  const f = clamp(v, 0, 1) * SLEEVE_TABLE_N;
  const i0 = Math.min(SLEEVE_TABLE_N - 1, Math.floor(f));
  const k = f - i0;
  const a = table[i0];
  const b = table[i0 + 1];
  return {
    x: lerp(a.x, b.x, k),
    y: lerp(a.y, b.y, k),
    dx: lerp(a.dx, b.dx, k),
    dy: lerp(a.dy, b.dy, k),
    px: lerp(a.px, b.px, k),
    py: lerp(a.py, b.py, k),
  };
}

function sleeveRadii(v: number): { rp: number; rz: number } {
  const grow = smoothstep(0, 0.36, v);
  const taper = smoothstep(0.36, 0.86, v);
  const band = smoothstep(0.855, 0.89, v) * (1 - smoothstep(0.975, 0.995, v));
  return {
    rp: 0.19 + 0.085 * grow - 0.045 * taper + 0.006 * band,
    rz: 0.135 + 0.15 * grow - 0.045 * taper + 0.006 * band,
  };
}

function sleeveBasePoint(side: 1 | -1, v: number, phi: number, out: THREE.Vector3): void {
  const s = sleeveSample(v);
  const { rp, rz } = sleeveRadii(v);
  const c = Math.cos(phi);
  const sn = Math.sin(phi);
  const u = rp * spow(c, SLEEVE_P);
  const w = rz * spow(sn, SLEEVE_P);
  out.set(side * (s.x + s.px * u), s.y + s.py * u, w);
}

function sleeveNormal(side: 1 | -1, v: number, phi: number, out: THREE.Vector3): THREE.Vector3 {
  const e = 0.004;
  sleeveBasePoint(side, Math.min(1, v + e), phi, _a);
  sleeveBasePoint(side, Math.max(0, v - e), phi, _b);
  sleeveBasePoint(side, v, phi - e, _c);
  sleeveBasePoint(side, v, phi + e, _d);
  _a.sub(_b); // dv
  _c.subVectors(_d, _c); // dphi
  out.crossVectors(_c, _a);
  const s = sleeveSample(v);
  sleeveBasePoint(side, v, phi, _mid);
  _mid.x -= side * s.x;
  _mid.y -= s.y;
  if (out.lengthSq() < 1e-12) out.copy(_mid);
  out.normalize();
  if (out.dot(_mid) < 0) out.negate();
  return out;
}

function sleeveDisplacement(side: 1 | -1, v: number, phi: number): number {
  const c = Math.cos(phi);
  const sn = Math.sin(phi);
  const open = smoothstep(0.06, 0.3, v);
  const folds =
    0.018 *
    fbm3(c * 2.0 + side * 2.7, v * 3.6 + side * 1.9, sn * 2.0 + 4.4) *
    (0.55 + 0.45 * open) *
    (1 - 0.3 * v);
  const gather =
    0.011 *
    Math.sin(phi * 4 + v * 11 + 1.6 * fbm3(c * 1.6, v * 2.4, sn * 1.6 + 6.1)) *
    (1 - 0.45 * v) *
    open;
  const armpit =
    0.019 * Math.sin(phi * 3 - v * 16 + 2.1) * Math.max(0, 1 - v / 0.5) * smoothstep(0.06, 0.16, v);
  return folds + gather + armpit;
}

export function evaluateSleeve(
  side: 1 | -1,
  v: number,
  phi: number,
  pos: THREE.Vector3,
  normal?: THREE.Vector3
): THREE.Vector3 {
  sleeveNormal(side, v, phi, _n);
  sleeveBasePoint(side, v, phi, pos);
  pos.addScaledVector(_n, sleeveDisplacement(side, v, phi));
  if (normal) normal.copy(_n);
  return pos;
}

export function buildSleeveGeometry(side: 1 | -1): THREE.BufferGeometry {
  const V = 104;
  const W = 76;
  const cols = W + 1;
  const rows = V + 1;
  const positions = new Float32Array(cols * rows * 3);
  const uvs = new Float32Array(cols * rows * 2);
  const p = new THREE.Vector3();

  for (let j = 0; j < rows; j++) {
    const v = j / V;
    for (let i = 0; i < cols; i++) {
      const phi = (i / W) * Math.PI * 2;
      evaluateSleeve(side, v, phi, p);
      const k = (j * cols + i) * 3;
      positions[k] = p.x;
      positions[k + 1] = p.y;
      positions[k + 2] = p.z;
      const ku = (j * cols + i) * 2;
      uvs[ku] = i / W;
      uvs[ku + 1] = v * 0.62;
    }
  }

  // Outward reference for the first vertex (v = 0, phi = 0 → top of the sleeve).
  sleeveBasePoint(side, 0, 0, _a);
  const s0 = sleeveSample(0);
  const outward = new THREE.Vector3(_a.x - side * s0.x, _a.y - s0.y, _a.z);
  return buildIndexedGeometry(positions, uvs, cols, rows, true, outward);
}

// ── Ribbed collar ─────────────────────────────────────────────────────────────
export function buildCollarGeometry(): THREE.BufferGeometry {
  const M = 200;
  const K = 14;
  const cols = M + 1;
  const rows = K + 1;
  const positions = new Float32Array(cols * rows * 3);
  const uvs = new Float32Array(cols * rows * 2);
  const centers: THREE.Vector3[] = [];
  const p = new THREE.Vector3();

  for (let i = 0; i < M; i++) {
    const theta = -Math.PI + (i / M) * Math.PI * 2;
    evaluateTorso(theta, 1, p);
    const rad = Math.hypot(p.x, p.z) || 1;
    centers.push(new THREE.Vector3(p.x + (p.x / rad) * 0.014, p.y - 0.006, p.z + (p.z / rad) * 0.014));
  }

  const rOut = 0.027;
  const rUp = 0.028;
  for (let j = 0; j < rows; j++) {
    const psi = (j / K) * Math.PI * 2;
    for (let i = 0; i < cols; i++) {
      const c = centers[i % M];
      const rad = Math.hypot(c.x, c.z) || 1;
      const k = (j * cols + i) * 3;
      positions[k] = c.x + (c.x / rad) * rOut * Math.cos(psi);
      positions[k + 1] = c.y + rUp * Math.sin(psi);
      positions[k + 2] = c.z + (c.z / rad) * rOut * Math.cos(psi);
      const ku = (j * cols + i) * 2;
      uvs[ku] = i / M;
      uvs[ku + 1] = j / K;
    }
  }

  const outward = new THREE.Vector3(
    positions[0] - centers[0].x,
    positions[1] - centers[0].y,
    positions[2] - centers[0].z
  );
  return buildIndexedGeometry(positions, uvs, cols, rows, true, outward);
}

// ── Thin tubes for cover-stitch seams ─────────────────────────────────────────
function buildTube(
  points: THREE.Vector3[],
  radius: number,
  radialSegments = 6
): THREE.BufferGeometry {
  const n = points.length;
  const cols = n + 1;
  const rows = radialSegments + 1;
  const positions = new Float32Array(cols * rows * 3);
  const uvs = new Float32Array(cols * rows * 2);
  const T = new THREE.Vector3();
  const B = new THREE.Vector3();
  const N = new THREE.Vector3();
  const ref = new THREE.Vector3();

  for (let i = 0; i < cols; i++) {
    const idx = i % n;
    const cur = points[idx];
    const prev = points[(idx - 1 + n) % n];
    const next = points[(idx + 1) % n];
    T.subVectors(next, prev).normalize();
    if (Math.abs(T.y) > 0.9) ref.set(1, 0, 0);
    else ref.set(0, 1, 0);
    B.crossVectors(T, ref).normalize();
    N.crossVectors(B, T).normalize();
    for (let j = 0; j < rows; j++) {
      const psi = (j / radialSegments) * Math.PI * 2;
      const k = (j * cols + i) * 3;
      positions[k] = cur.x + (N.x * Math.cos(psi) + B.x * Math.sin(psi)) * radius;
      positions[k + 1] = cur.y + (N.y * Math.cos(psi) + B.y * Math.sin(psi)) * radius;
      positions[k + 2] = cur.z + (N.z * Math.cos(psi) + B.z * Math.sin(psi)) * radius;
      const ku = (j * cols + i) * 2;
      uvs[ku] = i / n;
      uvs[ku + 1] = j / radialSegments;
    }
  }

  const outward = new THREE.Vector3(positions[0] - points[0].x, positions[1] - points[0].y, positions[2] - points[0].z);
  return buildIndexedGeometry(positions, uvs, cols, rows, false, outward);
}

function torsoRing(t: number, offset: number, samples: number): THREE.Vector3[] {
  const pts: THREE.Vector3[] = [];
  const p = new THREE.Vector3();
  const n = new THREE.Vector3();
  for (let i = 0; i < samples; i++) {
    const theta = -Math.PI + (i / samples) * Math.PI * 2;
    evaluateTorso(theta, t, p, n);
    pts.push(p.clone().addScaledVector(n, offset));
  }
  return pts;
}

function sleeveRing(side: 1 | -1, v: number, offset: number, samples: number): THREE.Vector3[] {
  const pts: THREE.Vector3[] = [];
  const p = new THREE.Vector3();
  const n = new THREE.Vector3();
  for (let i = 0; i < samples; i++) {
    const phi = (i / samples) * Math.PI * 2;
    evaluateSleeve(side, v, phi, p, n);
    pts.push(p.clone().addScaledVector(n, offset));
  }
  return pts;
}

function sideSeam(theta: number, samples: number): THREE.Vector3[] {
  const pts: THREE.Vector3[] = [];
  const p = new THREE.Vector3();
  const n = new THREE.Vector3();
  for (let i = 0; i < samples; i++) {
    const t = 0.006 + (i / (samples - 1)) * 0.6;
    evaluateTorso(theta, t, p, n);
    pts.push(p.clone().addScaledVector(n, 0.0025));
  }
  return pts;
}

/** Double-needle hem, cuff stitch lines and side seams. */
export function buildStitchGeometries(): THREE.BufferGeometry[] {
  const tA = (1.4 * CM) / LENGTH + 0.004;
  const tB = (2.05 * CM) / LENGTH + 0.004;
  const hemA = buildTube(torsoRing(tA, 0.003, 280), 0.0038);
  const hemB = buildTube(torsoRing(tB, 0.003, 280), 0.0034);

  const vA = 0.9;
  const vB = 0.962;
  const cuffRA = buildTube(sleeveRing(1, vA, 0.003, 110), 0.0036);
  const cuffRB = buildTube(sleeveRing(1, vB, 0.003, 110), 0.0032);
  const cuffLA = buildTube(sleeveRing(-1, vA, 0.003, 110), 0.0036);
  const cuffLB = buildTube(sleeveRing(-1, vB, 0.003, 110), 0.0032);

  const seamR = buildTube(sideSeam(Math.PI / 2, 70), 0.003);
  const seamL = buildTube(sideSeam(-Math.PI / 2, 70), 0.003);

  return [hemA, hemB, cuffRA, cuffRB, cuffLA, cuffLB, seamR, seamL];
}

// ── Print zone → garment surface ──────────────────────────────────────────────
const ARC_N = 720;
let arcTable: number[] | null = null;

function getArcTable(): number[] {
  if (arcTable) return arcTable;
  const t = (Y_PRINT_CENTER - Y_HEM) / LENGTH;
  const sec = section(t);
  const table = new Array<number>(ARC_N + 1).fill(0);
  let prevX = 0;
  let prevZ = sec.b * FRONT_FULLNESS;
  for (let k = 1; k <= ARC_N; k++) {
    const th = (k / ARC_N) * (Math.PI / 2);
    const x = sec.a * spow(Math.sin(th), sec.p);
    const z = sec.b * FRONT_FULLNESS * spow(Math.cos(th), sec.p);
    table[k] = table[k - 1] + Math.hypot(x - prevX, z - prevZ);
    prevX = x;
    prevZ = z;
  }
  arcTable = table;
  return table;
}

/** Signed parametric angle for a signed arc length (world units) from centre. */
function thetaForArc(arc: number): number {
  const table = getArcTable();
  const s = Math.abs(arc);
  if (s >= table[ARC_N]) return Math.sign(arc) * (Math.PI / 2) * (s / table[ARC_N]);
  let lo = 0;
  let hi = ARC_N;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (table[mid] < s) lo = mid;
    else hi = mid;
  }
  const span = table[hi] - table[lo];
  const f = span > 1e-12 ? (s - table[lo]) / span : 0;
  return Math.sign(arc) * ((lo + f) / ARC_N) * (Math.PI / 2);
}

/**
 * Maps a point in print-zone centimetres (origin = print zone centre, +x to
 * the viewer's right on that side, +y up) onto the draped garment surface.
 */
export function printToSurface(
  side: DecalSide,
  xCm: number,
  yCm: number,
  pos: THREE.Vector3,
  normal?: THREE.Vector3
): THREE.Vector3 {
  const phi = thetaForArc(xCm * CM);
  const theta = side === "front" ? phi : Math.PI + phi;
  const y = Y_PRINT_CENTER + yCm * CM;
  const t = clamp((y - Y_HEM) / LENGTH, 0, 1);
  return evaluateTorso(theta, t, pos, normal);
}

export interface DecalPlacement {
  placement: Placement;
  positionU: number;
  positionV: number;
  scale: number;
  rotation: number;
  flipH?: boolean;
  flipV?: boolean;
}

// ── Sleeve print mapping ──────────────────────────────────────────────────────
// Sleeve artwork maps its local x along the sleeve (shoulder → cuff) and its
// local y around the sleeve toward the top, centred on the outer upper arm.
const SLEEVE_V0 = 0.42;
const SLEEVE_PHI0 = 1.2;
const SLEEVE_R_WORLD = 0.25;

export function printToPlacement(
  placement: Placement,
  xCm: number,
  yCm: number,
  pos: THREE.Vector3,
  normal?: THREE.Vector3
): THREE.Vector3 {
  if (placement === "front" || placement === "back") {
    return printToSurface(placement, xCm, yCm, pos, normal);
  }
  const side: 1 | -1 = placement === "right-sleeve" ? 1 : -1;
  const v = clamp(SLEEVE_V0 + (side * xCm * CM) / SLEEVE_LEN, 0.06, 0.96);
  const phi = SLEEVE_PHI0 - (yCm * CM) / SLEEVE_R_WORLD;
  return evaluateSleeve(side, v, phi, pos, normal);
}

export const DECAL_OFFSET = 0.0065;
export const OUTLINE_OFFSET = 0.011;

/** Conforming grid mesh for one artwork item. */
export function buildDecalGeometry(
  d: DecalPlacement,
  aspect: number,
  offset = DECAL_OFFSET
): THREE.BufferGeometry {
  const { w, h } = decalSizeCm(d.scale, aspect);
  const c = decalCenterCm(d);
  const rot = d.rotation * DEG;
  const cr = Math.cos(rot);
  const sr = Math.sin(rot);
  const fh = d.flipH ? -1 : 1;
  const fv = d.flipV ? -1 : 1;
  const segX = clamp(Math.round(w / 1.6), 6, 56);
  const segY = clamp(Math.round(h / 1.6), 6, 56);
  const cols = segX + 1;
  const rows = segY + 1;
  const positions = new Float32Array(cols * rows * 3);
  const uvs = new Float32Array(cols * rows * 2);
  const p = new THREE.Vector3();
  const n = new THREE.Vector3();
  let firstNormal: THREE.Vector3 | null = null;

  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < cols; i++) {
      const lx = (i / segX - 0.5) * w * fh;
      const ly = (0.5 - j / segY) * h * fv;
      const rx = lx * cr - ly * sr;
      const ry = lx * sr + ly * cr;
      printToPlacement(d.placement, c.x + rx, c.y + ry, p, n);
      p.addScaledVector(n, offset);
      if (!firstNormal) firstNormal = n.clone();
      const k = (j * cols + i) * 3;
      positions[k] = p.x;
      positions[k + 1] = p.y;
      positions[k + 2] = p.z;
      const ku = (j * cols + i) * 2;
      uvs[ku] = i / segX;
      uvs[ku + 1] = 1 - j / segY;
    }
  }

  return buildIndexedGeometry(positions, uvs, cols, rows, false, firstNormal ?? new THREE.Vector3(0, 0, 1));
}

/** Bronze selection frame that hugs the garment around a decal. */
export function buildOutlineGeometry(
  d: DecalPlacement,
  aspect: number,
  offset = OUTLINE_OFFSET,
  expandCm = 0.5
): THREE.BufferGeometry {
  const { w, h } = decalSizeCm(d.scale, aspect);
  const c = decalCenterCm(d);
  const rot = d.rotation * DEG;
  const cr = Math.cos(rot);
  const sr = Math.sin(rot);
  const fh = d.flipH ? -1 : 1;
  const fv = d.flipV ? -1 : 1;
  const hw = w / 2 + expandCm;
  const hh = h / 2 + expandCm;

  // Loop: bottom (left→right), right (bottom→top), top (right→left), left (top→bottom)
  const corners: Array<[number, number]> = [
    [-hw, -hh],
    [hw, -hh],
    [hw, hh],
    [-hw, hh],
  ];
  const pts: THREE.Vector3[] = [];
  const p = new THREE.Vector3();
  const n = new THREE.Vector3();
  for (let e = 0; e < 4; e++) {
    const [x0, y0] = corners[e];
    const [x1, y1] = corners[(e + 1) % 4];
    const len = Math.hypot(x1 - x0, y1 - y0);
    const segs = clamp(Math.round(len / 1.1), 4, 44);
    for (let s = 0; s < segs; s++) {
      const f = s / segs;
      const lx = (x0 + (x1 - x0) * f) * fh;
      const ly = (y0 + (y1 - y0) * f) * fv;
      const rx = lx * cr - ly * sr;
      const ry = lx * sr + ly * cr;
      printToPlacement(d.placement, c.x + rx, c.y + ry, p, n);
      pts.push(p.clone().addScaledVector(n, offset));
    }
  }

  const positions = new Float32Array(pts.length * 3);
  pts.forEach((pt, i) => {
    positions[i * 3] = pt.x;
    positions[i * 3 + 1] = pt.y;
    positions[i * 3 + 2] = pt.z;
  });
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geo.computeBoundingSphere();
  return geo;
}

// ── Invisible drag surface (whole shirt panel) ────────────────────────────────
export const PROXY_MARGIN_CM = 9;

interface ProxyExtent {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
}

/**
 * Area covered by the invisible drag surface, in print-zone centimetres.
 * Torso: the full front / back body from hem to collar, centre to side seam.
 * Sleeve: the full sleeve length and most of the wrap around the arm.
 */
function proxyExtent(placement: Placement): ProxyExtent {
  if (placement === "front" || placement === "back") {
    const halfArcCm = getArcTable()[ARC_N] / CM;
    return {
      minX: -(halfArcCm + 0.5),
      maxX: halfArcCm + 0.5,
      minY: (Y_HEM - Y_PRINT_CENTER) / CM - 1,
      maxY: (Y_HEM + LENGTH - Y_PRINT_CENTER) / CM + 1,
    };
  }
  return { minX: -12, maxX: 18, minY: -27, maxY: 27 };
}

export function buildProxyGeometry(placement: Placement): THREE.BufferGeometry {
  const e = proxyExtent(placement);
  const ew = e.maxX - e.minX;
  const eh = e.maxY - e.minY;
  const sleeve = placement === "left-sleeve" || placement === "right-sleeve";
  const segX = sleeve ? 24 : 56;
  const segY = sleeve ? 28 : 56;
  const cols = segX + 1;
  const rows = segY + 1;
  const positions = new Float32Array(cols * rows * 3);
  const uvs = new Float32Array(cols * rows * 2);
  const p = new THREE.Vector3();
  const n = new THREE.Vector3();
  let firstNormal: THREE.Vector3 | null = null;

  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < cols; i++) {
      const xCm = e.minX + (i / segX) * ew;
      const yCm = e.maxY - (j / segY) * eh;
      printToPlacement(placement, xCm, yCm, p, n);
      p.addScaledVector(n, 0.004);
      if (!firstNormal) firstNormal = n.clone();
      const k = (j * cols + i) * 3;
      positions[k] = p.x;
      positions[k + 1] = p.y;
      positions[k + 2] = p.z;
      const ku = (j * cols + i) * 2;
      uvs[ku] = i / segX;
      uvs[ku + 1] = 1 - j / segY;
    }
  }

  return buildIndexedGeometry(positions, uvs, cols, rows, false, firstNormal ?? new THREE.Vector3(0, 0, 1));
}

/** Convert a proxy UV hit back into print-zone centimetres. */
export function proxyUvToCm(
  uv: { x: number; y: number },
  placement: Placement = "front"
): { x: number; y: number } {
  const e = proxyExtent(placement);
  return {
    x: e.minX + uv.x * (e.maxX - e.minX),
    y: e.minY + uv.y * (e.maxY - e.minY),
  };
}
