"use client";

import { useLayoutEffect, useMemo } from "react";
import * as THREE from "three";
import { useCustomizerStore } from "@/store/customizerStore";
import { FABRIC_PRESETS } from "@/lib/fabrics";
import { getFabricMaps, getRibNormalMap } from "@/lib/fabricTextures";
import {
  buildCollarGeometry,
  buildSleeveGeometry,
  buildStitchGeometries,
  buildTorsoGeometry,
} from "@/lib/garment";

const FALLBACK_FABRIC = "heavyweight-cotton";

/**
 * GarmentMesh
 *
 * Renders the realistic oversized tee:
 *   - draped torso tube with real fold displacement
 *   - curved set-in sleeves with cuff bands
 *   - ribbed crew collar
 *   - double-needle hem + cuff cover-stitch lines
 *
 * Fabric and colour changes are applied directly to the Three.js materials,
 * so the 3D garment updates in the same frame as the store change.
 */
export function GarmentMesh() {
  const color = useCustomizerStore((s) => s.color);
  const activeFabric = useCustomizerStore((s) => s.activeFabric);
  const preset = FABRIC_PRESETS[activeFabric] ?? FABRIC_PRESETS[FALLBACK_FABRIC];
  const maps = useMemo(() => getFabricMaps(preset.weave), [preset.weave]);

  const geometry = useMemo(
    () => ({
      torso: buildTorsoGeometry(),
      sleeveR: buildSleeveGeometry(1),
      sleeveL: buildSleeveGeometry(-1),
      collar: buildCollarGeometry(),
      stitches: buildStitchGeometries(),
    }),
    []
  );

  const materials = useMemo(() => {
    const base = {
      color: "#1A1A1A",
      side: THREE.DoubleSide,
      envMapIntensity: 0.9,
      sheenRoughness: 0.68,
      sheenColor: new THREE.Color("#777777"),
    };
    return {
      body: new THREE.MeshPhysicalMaterial({ ...base, roughness: 0.92, metalness: 0 }),
      collar: new THREE.MeshPhysicalMaterial({ ...base, roughness: 0.95, metalness: 0 }),
      trim: new THREE.MeshStandardMaterial({
        color: "#666666",
        roughness: 0.82,
        metalness: 0,
        envMapIntensity: 0.55,
      }),
    };
  }, []);

  useLayoutEffect(() => {
    const { body, collar, trim } = materials;
    const base = new THREE.Color(color);
    const white = new THREE.Color("#ffffff");
    const black = new THREE.Color("#000000");
    const lum = 0.2126 * base.r + 0.7152 * base.g + 0.0722 * base.b;

    // ── Body fabric ──────────────────────────────────────────────────────────
    const repeat = preset.textureRepeat * 7;
    maps.normalMap.repeat.set(repeat, repeat * 0.85);
    maps.roughnessMap.repeat.set(repeat, repeat * 0.85);
    body.color.copy(base);
    body.roughness = preset.roughness;
    body.metalness = preset.metalness;
    body.normalMap = maps.normalMap;
    body.normalScale.set(preset.normalScale, preset.normalScale);
    body.roughnessMap = maps.roughnessMap;
    body.sheen = preset.sheen;
    body.sheenColor.copy(base).lerp(white, 0.42);
    body.needsUpdate = true;

    // ── Ribbed collar ────────────────────────────────────────────────────────
    collar.color.copy(base);
    collar.roughness = Math.min(1, preset.roughness + 0.03);
    collar.metalness = preset.metalness * 0.5;
    collar.normalMap = getRibNormalMap();
    collar.normalScale.set(0.8, 0.8);
    collar.sheen = preset.sheen;
    collar.sheenColor.copy(base).lerp(white, 0.42);
    collar.needsUpdate = true;

    // ── Thread colour: lifts on dark cloth, deepens on light cloth ───────────
    trim.color.copy(base).lerp(lum < 0.35 ? white : black, lum < 0.35 ? 0.13 : 0.12);
    trim.needsUpdate = true;
  }, [color, preset, maps, materials]);

  return (
    <group name="garment">
      <mesh geometry={geometry.torso} material={materials.body} castShadow receiveShadow />
      <mesh geometry={geometry.sleeveR} material={materials.body} castShadow receiveShadow />
      <mesh geometry={geometry.sleeveL} material={materials.body} castShadow receiveShadow />
      <mesh geometry={geometry.collar} material={materials.collar} castShadow receiveShadow />
      {geometry.stitches.map((g, i) => (
        <mesh key={i} geometry={g} material={materials.trim} />
      ))}
    </group>
  );
}
