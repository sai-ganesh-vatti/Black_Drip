"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import { useCustomizerStore } from "@/store/customizerStore";
import type { Decal, DecalPlacement } from "@/types/customizer";
import {
  DECAL_OFFSET,
  OUTLINE_OFFSET,
  buildDecalGeometry,
  buildOutlineGeometry,
  buildProxyGeometry,
  proxyUvToCm,
} from "@/lib/garment";
import { PLACEMENTS, clampDecalUV, zoneSize } from "@/lib/printSpec";

/**
 * ArtworkLayer
 *
 * Every decal is a thin conforming mesh that follows the folds of the garment
 * (torso front / back or the outer sleeve) built from the same parametric
 * surface as the shirt. Decals can be dragged directly on the 3D garment: the
 * pointer ray is intersected with an invisible copy of the print zone to
 * convert screen motion into print-zone centimetres. Hidden layers are skipped,
 * locked layers can be selected but not moved, and stack order = layer order.
 */

type ProxyMap = Partial<Record<DecalPlacement, THREE.Mesh | null>>;

const Z_STEP = 0.0007;

function useDecalTexture(url: string): THREE.Texture {
  return useMemo(() => {
    const tex = new THREE.TextureLoader().load(url);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.magFilter = THREE.LinearFilter;
    return tex;
  }, [url]);
}

interface DecalMeshProps {
  decal: Decal;
  index: number;
  selected: boolean;
  proxies: React.RefObject<ProxyMap>;
}

function DecalMesh({ decal, index, selected, proxies }: DecalMeshProps) {
  const { camera, gl } = useThree();
  const raycaster = useMemo(() => new THREE.Raycaster(), []);
  const ndc = useMemo(() => new THREE.Vector2(), []);
  const drag = useRef<{ offsetX: number; offsetY: number } | null>(null);
  const cleanupRef = useRef<(() => void) | null>(null);
  const [hovered, setHovered] = useState(false);

  const texture = useDecalTexture(decal.imageDataUrl);
  const geometry = useMemo(
    () =>
      buildDecalGeometry(
        {
          placement: decal.placement,
          positionU: decal.positionU,
          positionV: decal.positionV,
          scale: decal.scale,
          rotation: decal.rotation,
          flipH: decal.flipH,
          flipV: decal.flipV,
        },
        decal.aspect,
        DECAL_OFFSET + index * Z_STEP
      ),
    [
      decal.placement,
      decal.positionU,
      decal.positionV,
      decal.scale,
      decal.rotation,
      decal.flipH,
      decal.flipV,
      decal.aspect,
      index,
    ]
  );

  const material = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        map: texture,
        alphaTest: 0.04,
        roughness: 0.82,
        metalness: 0,
        envMapIntensity: 0.55,
        polygonOffset: true,
        polygonOffsetFactor: -2 - index,
        polygonOffsetUnits: -2 - index,
      }),
    [texture, index]
  );

  useEffect(() => {
    material.emissive.set(hovered || selected ? "#C5A059" : "#000000");
    material.emissiveIntensity = decal.locked ? 0 : hovered ? 0.12 : selected ? 0.05 : 0;
  }, [hovered, selected, material, decal.locked]);

  useEffect(() => {
    const o = decal.opacity ?? 1;
    material.opacity = o;
    material.transparent = o < 1;
    material.needsUpdate = true;
  }, [material, decal.opacity]);

  useEffect(
    () => () => {
      geometry.dispose();
    },
    [geometry]
  );

  useEffect(
    () => () => {
      material.dispose();
    },
    [material]
  );

  useEffect(
    () => () => {
      texture.dispose();
    },
    [texture]
  );

  const finishDrag = useCallback(() => {
    drag.current = null;
    cleanupRef.current?.();
    cleanupRef.current = null;
    useCustomizerStore.getState().setDraggingDecal(false);
    gl.domElement.style.cursor = "";
  }, [gl]);

  useEffect(
    () => () => {
      cleanupRef.current?.();
      cleanupRef.current = null;
    },
    []
  );

  const handlePointerDown = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    const st = useCustomizerStore.getState();
    st.selectDecal(decal.id);
    if (decal.locked) return;

    const proxy = proxies.current?.[decal.placement] ?? null;
    if (!proxy) return;

    const hitAt = (clientX: number, clientY: number) => {
      const rect = gl.domElement.getBoundingClientRect();
      ndc.set(
        ((clientX - rect.left) / rect.width) * 2 - 1,
        -((clientY - rect.top) / rect.height) * 2 + 1
      );
      raycaster.setFromCamera(ndc, camera);
      const hits = raycaster.intersectObject(proxy, false);
      return hits.length > 0 ? hits[0] : null;
    };

    const start = hitAt(e.nativeEvent.clientX, e.nativeEvent.clientY);
    if (!start || !start.uv) return;

    const p0 = proxyUvToCm(start.uv, decal.placement);
    const current = useCustomizerStore.getState().decals.find((d) => d.id === decal.id) ?? decal;
    const zone = zoneSize(decal.placement);
    drag.current = {
      offsetX: p0.x - (current.positionU - 0.5) * zone.w,
      offsetY: p0.y - (current.positionV - 0.5) * zone.h,
    };

    // One undo step per drag gesture; moves below update live without history.
    st.checkpoint(`drag:${decal.id}`);
    st.setDraggingDecal(true);
    gl.domElement.style.cursor = "grabbing";

    const onMove = (ev: PointerEvent) => {
      const d = drag.current;
      if (!d) return;
      const hit = hitAt(ev.clientX, ev.clientY);
      if (!hit || !hit.uv) return;
      const p = proxyUvToCm(hit.uv, decal.placement);
      const cur = useCustomizerStore.getState().decals.find((it) => it.id === decal.id);
      if (!cur) return;
      const u = (p.x - d.offsetX) / zone.w + 0.5;
      const v = (p.y - d.offsetY) / zone.h + 0.5;
      const c = clampDecalUV(u, v, cur.scale, cur.aspect, cur.placement);
      useCustomizerStore.getState().updateDecal(
        decal.id,
        { positionU: c.u, positionV: c.v },
        { history: false }
      );
    };
    const onUp = () => finishDrag();

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
    cleanupRef.current = () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
    };
  };

  return (
    <mesh
      geometry={geometry}
      material={material}
      renderOrder={2 + index}
      onPointerDown={handlePointerDown}
      onPointerOver={(e) => {
        e.stopPropagation();
        setHovered(true);
        if (!drag.current) gl.domElement.style.cursor = decal.locked ? "pointer" : "grab";
      }}
      onPointerOut={() => {
        setHovered(false);
        if (!drag.current) gl.domElement.style.cursor = "";
      }}
    />
  );
}

function SelectionOutline({ decal, index }: { decal: Decal; index: number }) {
  const geometry = useMemo(
    () =>
      buildOutlineGeometry(
        {
          placement: decal.placement,
          positionU: decal.positionU,
          positionV: decal.positionV,
          scale: decal.scale,
          rotation: decal.rotation,
          flipH: decal.flipH,
          flipV: decal.flipV,
        },
        decal.aspect,
        OUTLINE_OFFSET + index * Z_STEP + 0.0008
      ),
    [
      decal.placement,
      decal.positionU,
      decal.positionV,
      decal.scale,
      decal.rotation,
      decal.flipH,
      decal.flipV,
      decal.aspect,
      index,
    ]
  );
  const matRef = useRef<THREE.LineBasicMaterial>(null);

  useFrame((state) => {
    if (matRef.current) {
      matRef.current.opacity = 0.62 + 0.3 * Math.sin(state.clock.elapsedTime * 3.2);
    }
  });

  useEffect(() => () => geometry.dispose(), [geometry]);

  return (
    <lineLoop geometry={geometry} renderOrder={100}>
      <lineBasicMaterial
        ref={matRef}
        color="#E4BB70"
        transparent
        opacity={0.85}
        depthTest
        toneMapped={false}
      />
    </lineLoop>
  );
}

export function ArtworkLayer() {
  const decals = useCustomizerStore((s) => s.decals);
  const selectedId = useCustomizerStore((s) => s.selectedDecalId);
  const proxies = useRef<ProxyMap>({});
  const registerProxy = useCallback((placement: DecalPlacement, mesh: THREE.Mesh | null) => {
    proxies.current[placement] = mesh;
  }, []);

  const proxyGeometry = useMemo(() => {
    const map = {} as Record<DecalPlacement, THREE.BufferGeometry>;
    for (const p of PLACEMENTS) map[p] = buildProxyGeometry(p);
    return map;
  }, []);

  useEffect(
    () => () => {
      for (const p of PLACEMENTS) proxyGeometry[p].dispose();
    },
    [proxyGeometry]
  );

  const selectedIndex = decals.findIndex((d) => d.id === selectedId);
  const selected = selectedIndex >= 0 ? decals[selectedIndex] : null;

  return (
    <group name="artwork">
      {/* Invisible drag surfaces — full print zone plus a margin per placement. */}
      {PLACEMENTS.map((placement) => (
        <mesh
          key={placement}
          geometry={proxyGeometry[placement]}
          renderOrder={-1}
          ref={(m) => {
            registerProxy(placement, m);
          }}
        >
          <meshBasicMaterial
            colorWrite={false}
            depthWrite={false}
            transparent
            opacity={0}
            side={THREE.DoubleSide}
          />
        </mesh>
      ))}

      {decals.map((d, i) =>
        d.visible ? (
          <DecalMesh
            key={d.id}
            decal={d}
            index={i}
            selected={d.id === selectedId}
            proxies={proxies}
          />
        ) : null
      )}

      {selected && selected.visible && (
        <SelectionOutline decal={selected} index={selectedIndex} />
      )}
    </group>
  );
}
