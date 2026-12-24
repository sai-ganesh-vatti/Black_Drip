"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import { useCustomizerStore } from "@/store/customizerStore";
import type { Decal, DecalSide } from "@/types/customizer";
import {
  buildDecalGeometry,
  buildOutlineGeometry,
  buildProxyGeometry,
  proxyUvToCm,
} from "@/lib/garment";
import {
  PRINT_H_CM,
  PRINT_W_CM,
  clampDecalUV,
  decalCenterCm,
} from "@/lib/printSpec";

/**
 * ArtworkLayer
 *
 * Every decal is a thin conforming mesh that follows the folds of the garment
 * (built from the same parametric surface as the shirt). Decals can be dragged
 * directly on the 3D garment: the pointer ray is intersected with an invisible
 * copy of the print zone to convert screen motion into print-zone centimetres.
 */

type ProxyMap = Partial<Record<DecalSide, THREE.Mesh | null>>;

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
  selected: boolean;
  proxies: React.RefObject<ProxyMap>;
}

function DecalMesh({ decal, selected, proxies }: DecalMeshProps) {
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
          side: decal.side,
          positionU: decal.positionU,
          positionV: decal.positionV,
          scale: decal.scale,
          rotation: decal.rotation,
        },
        decal.aspect
      ),
    [
      decal.side,
      decal.positionU,
      decal.positionV,
      decal.scale,
      decal.rotation,
      decal.aspect,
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
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2,
      }),
    [texture]
  );

  useEffect(() => {
    material.emissive.set(hovered || selected ? "#C5A059" : "#000000");
    material.emissiveIntensity = hovered ? 0.12 : selected ? 0.05 : 0;
  }, [hovered, selected, material]);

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

    const proxy = proxies.current?.[decal.side] ?? null;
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

    const p0 = proxyUvToCm(start.uv);
    const current = useCustomizerStore.getState().decals.find((d) => d.id === decal.id) ?? decal;
    const c0 = decalCenterCm(current);
    drag.current = { offsetX: p0.x - c0.x, offsetY: p0.y - c0.y };

    st.setDraggingDecal(true);
    gl.domElement.style.cursor = "grabbing";

    const onMove = (ev: PointerEvent) => {
      const d = drag.current;
      if (!d) return;
      const hit = hitAt(ev.clientX, ev.clientY);
      if (!hit || !hit.uv) return;
      const p = proxyUvToCm(hit.uv);
      const cur = useCustomizerStore.getState().decals.find((it) => it.id === decal.id);
      if (!cur) return;
      const u = (p.x - d.offsetX) / PRINT_W_CM + 0.5;
      const v = (p.y - d.offsetY) / PRINT_H_CM + 0.5;
      const c = clampDecalUV(u, v, cur.scale, cur.aspect);
      useCustomizerStore.getState().updateDecal(decal.id, {
        positionU: c.u,
        positionV: c.v,
      });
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
      renderOrder={2}
      onPointerDown={handlePointerDown}
      onPointerOver={(e) => {
        e.stopPropagation();
        setHovered(true);
        if (!drag.current) gl.domElement.style.cursor = "grab";
      }}
      onPointerOut={() => {
        setHovered(false);
        if (!drag.current) gl.domElement.style.cursor = "";
      }}
    />
  );
}

function SelectionOutline({ decal }: { decal: Decal }) {
  const geometry = useMemo(
    () =>
      buildOutlineGeometry(
        {
          side: decal.side,
          positionU: decal.positionU,
          positionV: decal.positionV,
          scale: decal.scale,
          rotation: decal.rotation,
        },
        decal.aspect
      ),
    [
      decal.side,
      decal.positionU,
      decal.positionV,
      decal.scale,
      decal.rotation,
      decal.aspect,
    ]
  );
  const matRef = useRef<THREE.LineBasicMaterial>(null);

  useFrame((state) => {
    if (matRef.current) {
      matRef.current.opacity = 0.62 + 0.3 * Math.sin(state.clock.elapsedTime * 3.2);
    }
  });

  return (
    <lineLoop geometry={geometry} renderOrder={4}>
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
  const registerProxy = useCallback((side: DecalSide, mesh: THREE.Mesh | null) => {
    proxies.current[side] = mesh;
  }, []);

  const proxyGeometry = useMemo(
    () => ({ front: buildProxyGeometry("front"), back: buildProxyGeometry("back") }),
    []
  );
  const selected = decals.find((d) => d.id === selectedId) ?? null;

  return (
    <group name="artwork">
      {/* Invisible drag surfaces — full print zone plus a margin. */}
      {(["front", "back"] as DecalSide[]).map((side) => (
        <mesh
          key={side}
          geometry={proxyGeometry[side]}
          renderOrder={-1}
          ref={(m) => {
            registerProxy(side, m);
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

      {decals.map((d) => (
        <DecalMesh
          key={d.id}
          decal={d}
          selected={d.id === selectedId}
          proxies={proxies}
        />
      ))}

      {selected && <SelectionOutline decal={selected} />}
    </group>
  );
}
