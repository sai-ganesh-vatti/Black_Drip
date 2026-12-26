"use client";

import { Suspense, useEffect, useMemo, useRef, useState, type ComponentRef } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Environment, Lightformer, OrbitControls } from "@react-three/drei";
import * as THREE from "three";
import { useCustomizerStore } from "@/store/customizerStore";
import { FIT_HEIGHT, FIT_WIDTH, TARGET_Y } from "@/lib/garment";
import { GarmentMesh } from "./GarmentMesh";
import { ArtworkLayer } from "./ArtworkLayer";

const FOV = 26;
const VIEW_POLAR = 1.42; // camera sits slightly above the garment
const TAU = Math.PI * 2;

/** Camera distance that frames the whole garment for the current aspect ratio. */
function fitDistance(aspect: number, fovDeg: number): number {
  const vf = (fovDeg * Math.PI) / 180;
  const dh = FIT_HEIGHT / 2 / Math.tan(vf / 2);
  const dw = FIT_WIDTH / 2 / (Math.tan(vf / 2) * Math.max(aspect, 0.35));
  return Math.max(dh, dw) * 1.03;
}

function nearestAz(current: number, target: number): number {
  return target + Math.round((current - target) / TAU) * TAU;
}

function readSpherical(
  camera: THREE.Camera,
  out: { az: number; polar: number; r: number }
): void {
  const dx = camera.position.x;
  const dy = camera.position.y - TARGET_Y;
  const dz = camera.position.z;
  const r = Math.hypot(dx, dy, dz) || 1;
  out.r = r;
  out.az = Math.atan2(dx, dz);
  out.polar = Math.acos(THREE.MathUtils.clamp(dy / r, -1, 1));
}

/**
 * CameraRig — smooth view transitions, zoom steps, 360° spin and live
 * front / back / side detection, layered on top of OrbitControls.
 */
function CameraRig() {
  const controlsRef = useRef<ComponentRef<typeof OrbitControls>>(null);
  const { camera, size } = useThree();
  const request = useCustomizerStore((s) => s.viewRequest);
  const dragging = useCustomizerStore((s) => s.draggingDecal);
  const autoRotate = useCustomizerStore((s) => s.autoRotate);
  const [tweening, setTweening] = useState(false);
  const tweenRef = useRef(false);

  const aspect = size.width / Math.max(1, size.height);
  const base = useMemo(() => fitDistance(aspect, FOV), [aspect]);

  const state = useRef({
    az: 0,
    polar: VIEW_POLAR,
    r: base,
    tAz: 0,
    tPolar: VIEW_POLAR,
    tR: base,
    fitted: true,
    lastNonce: request.nonce,
    base,
  });

  // Start framed on the front view.
  useEffect(() => {
    const s = state.current;
    const sp = Math.sin(VIEW_POLAR);
    camera.position.set(0, TARGET_Y + s.r * Math.cos(VIEW_POLAR), s.r * sp);
    camera.lookAt(0, TARGET_Y, 0);
    const c = controlsRef.current;
    if (c) {
      c.target.set(0, TARGET_Y, 0);
      c.update();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // React to toolbar view / zoom commands.
  useEffect(() => {
    const s = state.current;
    if (request.nonce === s.lastNonce) return;
    s.lastNonce = request.nonce;
    const b = s.base;
    const st = useCustomizerStore.getState();
    readSpherical(camera, s);

    let target: { az: number; polar: number; r: number };
    switch (request.command) {
      case "front":
        target = { az: nearestAz(s.az, 0), polar: VIEW_POLAR, r: b };
        s.fitted = true;
        break;
      case "back":
        target = { az: nearestAz(s.az, Math.PI), polar: VIEW_POLAR, r: b };
        s.fitted = true;
        break;
      case "side":
        target = { az: nearestAz(s.az, Math.PI / 2), polar: VIEW_POLAR, r: b * 0.95 };
        s.fitted = true;
        break;
      case "left":
        target = { az: nearestAz(s.az, -Math.PI / 2), polar: VIEW_POLAR, r: b * 0.95 };
        s.fitted = true;
        break;
      case "reset":
        target = { az: nearestAz(s.az, 0), polar: VIEW_POLAR, r: b };
        s.fitted = true;
        st.setAutoRotate(false);
        break;
      case "zoom-in":
        target = {
          az: s.az,
          polar: s.polar,
          r: THREE.MathUtils.clamp(s.r * 0.8, b * 0.42, b * 1.75),
        };
        s.fitted = false;
        break;
      case "zoom-out":
        target = {
          az: s.az,
          polar: s.polar,
          r: THREE.MathUtils.clamp(s.r * 1.25, b * 0.42, b * 1.75),
        };
        s.fitted = false;
        break;
      default:
        return;
    }

    s.tAz = target.az;
    s.tPolar = target.polar;
    s.tR = target.r;
    tweenRef.current = true;
    setTweening(true);
    const c = controlsRef.current;
    if (c) c.target.set(0, TARGET_Y, 0);
  }, [request, camera]);

  useFrame((_, delta) => {
    const c = controlsRef.current;
    if (!c) return;
    const s = state.current;
    const dt = Math.min(delta, 0.05);

    // Keep the framing correct when the viewport (or fullscreen) resizes.
    if (Math.abs(s.base - base) > 1e-4) {
      s.base = base;
      c.minDistance = base * 0.42;
      c.maxDistance = base * 1.75;
      if (s.fitted) {
        if (tweenRef.current) {
          s.tR = base;
        } else {
          readSpherical(camera, s);
          const k = base / Math.max(s.r, 1e-4);
          camera.position.multiplyScalar(k);
          s.r = base;
          s.tR = base;
          s.tAz = s.az;
          s.tPolar = s.polar;
          c.update();
        }
      } else {
        s.tR = THREE.MathUtils.clamp(s.tR, base * 0.42, base * 1.75);
      }
    }

    if (tweenRef.current) {
      const k = 1 - Math.exp(-6.4 * dt);
      s.az += (s.tAz - s.az) * k;
      s.polar += (s.tPolar - s.polar) * k;
      s.r += (s.tR - s.r) * k;
      const sp = Math.sin(s.polar);
      camera.position.set(
        s.r * sp * Math.sin(s.az),
        TARGET_Y + s.r * Math.cos(s.polar),
        s.r * sp * Math.cos(s.az)
      );
      camera.lookAt(0, TARGET_Y, 0);
      c.target.set(0, TARGET_Y, 0);

      const done =
        Math.abs(s.tAz - s.az) < 0.0015 &&
        Math.abs(s.tPolar - s.polar) < 0.0015 &&
        Math.abs(s.tR - s.r) < 0.004;
      if (done) {
        s.az = s.tAz;
        s.polar = s.tPolar;
        s.r = s.tR;
        tweenRef.current = false;
        setTweening(false);
        c.update();
      }
    } else {
      readSpherical(camera, s);
      s.tAz = s.az;
      s.tPolar = s.polar;
      s.tR = s.r;
    }

    // Live facing label + toolbar highlight.
    let az = s.az % TAU;
    if (az < 0) az += TAU;
    const facing =
      az < Math.PI / 4 || az > TAU - Math.PI / 4
        ? "front"
        : az > (3 * Math.PI) / 4 && az < (5 * Math.PI) / 4
          ? "back"
          : "side";
    const st = useCustomizerStore.getState();
    if (st.facing !== facing) st.setFacing(facing);
    const active = st.autoRotate ? "360" : facing;
    if (st.activeView !== active) st.setActiveView(active);
  });

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enabled={!dragging && !tweening}
      enablePan={false}
      enableDamping
      dampingFactor={0.08}
      rotateSpeed={0.72}
      zoomSpeed={0.8}
      minDistance={base * 0.42}
      maxDistance={base * 1.75}
      minPolarAngle={0.62}
      maxPolarAngle={1.72}
      autoRotate={autoRotate && !tweening}
      autoRotateSpeed={1.5}
      target={[0, TARGET_Y, 0]}
    />
  );
}

/**
 * StudioLights
 *
 * A three-point studio rig (warm key, cool fill, bronze rim) that revolves
 * with the camera, so front, back and side views are all lit like a product
 * photograph. Rotation is damped to stay smooth while orbiting.
 */
function StudioLights() {
  const rig = useRef<THREE.Group>(null);
  const { camera } = useThree();

  useFrame((_, delta) => {
    if (!rig.current) return;
    const target = Math.atan2(camera.position.x, camera.position.z);
    let diff = target - rig.current.rotation.y;
    while (diff > Math.PI) diff -= TAU;
    while (diff < -Math.PI) diff += TAU;
    rig.current.rotation.y += diff * (1 - Math.exp(-7 * Math.min(delta, 0.05)));
  });

  return (
    <group ref={rig}>
      {/* Key light — soft studio strobe from upper right of the viewer */}
      <directionalLight
        position={[3.4, 5.6, 4.8]}
        intensity={1.95}
        color="#FFF9F3"
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-bias={-0.0004}
        shadow-normalBias={0.022}
        shadow-camera-left={-2.7}
        shadow-camera-right={2.7}
        shadow-camera-top={2.7}
        shadow-camera-bottom={-2.7}
        shadow-camera-near={1}
        shadow-camera-far={14}
      />

      {/* Cool fill from the left */}
      <directionalLight position={[-4.6, 1.4, 2.6]} intensity={0.42} color="#DCE6F5" />

      {/* Subtle bronze rim light from behind the garment */}
      <directionalLight position={[-2.2, 2.8, -5.2]} intensity={1.05} color="#D2A45C" />
    </group>
  );
}

/**
 * GarmentCanvas
 *
 * React Three Fiber studio: soft key light with shadows, warm bronze rim light
 * and a local Lightformer environment (no network HDRs) for authentic fabric
 * sheen. Background stays transparent so the CSS studio gradient shows through.
 */
export function GarmentCanvas() {
  return (
    <div className="garment-canvas-wrapper">
      <Canvas
        shadows
        dpr={[1, 2]}
        camera={{ fov: FOV, near: 0.1, far: 60, position: [0, 0.6, 6] }}
        gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
        onPointerMissed={() => useCustomizerStore.getState().selectDecal(null)}
      >
        <ambientLight intensity={0.16} />
        <StudioLights />

        {/* Local studio environment for fabric sheen */}
        <Environment resolution={256} frames={1} environmentIntensity={0.55}>
          <Lightformer
            form="rect"
            intensity={2.2}
            color="#FFFBF5"
            position={[0, 5.5, 3]}
            scale={[10, 6, 1]}
            target={[0, 0, 0]}
          />
          <Lightformer
            form="rect"
            intensity={0.9}
            color="#E6EDFF"
            position={[-6, 1.5, 2.5]}
            scale={[3, 8, 1]}
            target={[0, 0, 0]}
          />
          <Lightformer
            form="rect"
            intensity={0.6}
            color="#FFFFFF"
            position={[6, 1, 2]}
            scale={[2.5, 8, 1]}
            target={[0, 0, 0]}
          />
          <Lightformer
            form="rect"
            intensity={1.3}
            color="#C5A059"
            position={[0, 1.5, -6]}
            scale={[8, 5, 1]}
            target={[0, 0, 0]}
          />
          <Lightformer
            form="circle"
            intensity={0.25}
            color="#FFFFFF"
            position={[0, -4.5, 2.5]}
            scale={[5, 5, 1]}
            target={[0, 0, 0]}
          />
        </Environment>

        <Suspense fallback={null}>
          <GarmentMesh />
          <ArtworkLayer />
        </Suspense>

        <CameraRig />
      </Canvas>
    </div>
  );
}
