"use client";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Environment, Lightformer } from "@react-three/drei";
import { useMemo, useRef, type MutableRefObject } from "react";
import * as THREE from "three";
import { SVGLoader } from "three/addons/loaders/SVGLoader.js";
import { LOGO_COLORS, LOGO_VIEWBOX as V, bluePanel, letters, pillBand, pillInterior, underline } from "@/components/brand/logoGeometry";

/**
 * The ADD MET logo extruded into a solid, glossy 3D badge.
 * Idle: it floats and sways. Scroll: as the hero leaves the screen the badge
 * turns and travels across the page from right to left.
 */
type Part = { d: string; color: string; depth: number; z: number; evenodd?: boolean };
const PARTS: Part[] = [
  { d: pillInterior, color: LOGO_COLORS.white, depth: 22, z: 0 },
  { d: pillBand, color: LOGO_COLORS.red, depth: 34, z: 0 },
  { d: letters.A, color: LOGO_COLORS.red, depth: 14, z: 22, evenodd: true },
  { d: letters.D1, color: LOGO_COLORS.red, depth: 14, z: 22, evenodd: true },
  { d: letters.D2, color: LOGO_COLORS.red, depth: 14, z: 22, evenodd: true },
  { d: bluePanel, color: LOGO_COLORS.blue, depth: 34, z: 0 },
  { d: letters.M, color: LOGO_COLORS.white, depth: 12, z: 34 },
  { d: letters.E, color: LOGO_COLORS.white, depth: 12, z: 34 },
  { d: letters.T, color: LOGO_COLORS.white, depth: 12, z: 34 },
  { d: underline, color: LOGO_COLORS.white, depth: 12, z: 34 },
];

function useLogoMeshes(lowPower: boolean) {
  return useMemo(() => {
    const loader = new SVGLoader();
    return PARTS.map((p) => {
      const data = loader.parse(`<svg xmlns="http://www.w3.org/2000/svg"><path d="${p.d}" fill="#000" fill-rule="${p.evenodd ? "evenodd" : "nonzero"}"/></svg>`);
      const shapes = data.paths.flatMap((path) => SVGLoader.createShapes(path));
      const geo = new THREE.ExtrudeGeometry(shapes, {
        depth: p.depth, curveSegments: lowPower ? 8 : 16,
        bevelEnabled: true, bevelThickness: 2.5, bevelSize: 1.6, bevelSegments: lowPower ? 1 : 3,
      });
      const base = new THREE.Color(p.color);
      const face = new THREE.MeshPhysicalMaterial({ color: base, metalness: 0.25, roughness: 0.28, clearcoat: 1, clearcoatRoughness: 0.15 });
      const side = new THREE.MeshPhysicalMaterial({ color: base.clone().multiplyScalar(0.55), metalness: 0.5, roughness: 0.35, clearcoat: 0.6 });
      return { geo, mats: [face, side], z: p.z };
    });
  }, [lowPower]);
}

function Logo3D({ progress, lowPower }: { progress: MutableRefObject<number>; lowPower: boolean }) {
  const meshes = useLogoMeshes(lowPower);
  const travel = useRef<THREE.Group>(null);
  const spin = useRef<THREE.Group>(null);
  const { viewport, size } = useThree();
  const wide = size.width >= 768;
  // world-space width of the badge
  const width = wide ? Math.min(viewport.width * 0.34, 3.7) : Math.min(viewport.width * 0.8, 5.6);
  const s = width / V.w;
  // keep the badge clear of the headline: its left edge sits right of ~58% of the screen
  const homeX = wide ? Math.max(viewport.width * 0.08 + width / 2, viewport.width * 0.27) : 0;

  useFrame((state, dt) => {
    const p = THREE.MathUtils.clamp(progress.current, 0, 1);
    const t = state.clock.elapsedTime;
    if (travel.current) {
      // travel right → left and lift away as the hero scrolls out
      const tx = wide ? THREE.MathUtils.lerp(homeX, -viewport.width * 0.3, p) : 0;
      const ty = THREE.MathUtils.lerp(0, wide ? viewport.height * 0.18 : 0.6, p) + Math.sin(t * 1.1) * 0.06;
      travel.current.position.x = THREE.MathUtils.damp(travel.current.position.x, tx, 6, dt);
      travel.current.position.y = THREE.MathUtils.damp(travel.current.position.y, ty, 6, dt);
      const sc = THREE.MathUtils.lerp(1, 0.62, p);
      travel.current.scale.setScalar(THREE.MathUtils.damp(travel.current.scale.x, sc, 6, dt));
    }
    if (spin.current) {
      const { x, y } = state.pointer;
      const ry = Math.sin(t * 0.45) * 0.32 + x * 0.25 + p * Math.PI * 2;
      const rx = -0.12 + y * -0.15 + Math.sin(t * 0.7) * 0.04;
      spin.current.rotation.y = THREE.MathUtils.damp(spin.current.rotation.y, ry, 4, dt);
      spin.current.rotation.x = THREE.MathUtils.damp(spin.current.rotation.x, rx, 4, dt);
    }
  });

  return (
    <group ref={travel} position={[homeX, 0, 0]}>
      <group ref={spin}>
        <group scale={[s, -s, s]}>
          <group position={[-(V.x + V.w / 2), -(V.y + V.h / 2), -20]}>
            {meshes.map((m, i) => <mesh key={i} geometry={m.geo} material={m.mats} position={[0, 0, m.z]} />)}
          </group>
        </group>
      </group>
    </group>
  );
}

function Particles({ count }: { count: number }) {
  const ref = useRef<THREE.Points>(null);
  const positions = useMemo(() => {
    const p = new Float32Array(count * 3);
    let seed = 7;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < count; i++) {
      const r = 2.4 + rnd() * 3.5, a = rnd() * Math.PI * 2, u = (rnd() - 0.5) * 3.2;
      p.set([Math.cos(a) * r, u, Math.sin(a) * r - 1.5], i * 3);
    }
    return p;
  }, [count]);
  useFrame((_, dt) => { if (ref.current) ref.current.rotation.y += dt * 0.03; });
  return (
    <points ref={ref}>
      <bufferGeometry><bufferAttribute attach="attributes-position" args={[positions, 3]} /></bufferGeometry>
      <pointsMaterial size={0.022} color="#8fc2f2" transparent opacity={0.6} sizeAttenuation depthWrite={false} />
    </points>
  );
}

export default function LogoScene({ lowPower, active, progress }: { lowPower: boolean; active: boolean; progress: MutableRefObject<number> }) {
  return (
    <Canvas
      frameloop={active ? "always" : "never"}
      dpr={lowPower ? [1, 1.25] : [1, 1.75]}
      camera={{ position: [0, 0, 7], fov: 38 }}
      gl={{ antialias: true, alpha: true, powerPreference: lowPower ? "low-power" : "high-performance" }}
      aria-hidden
    >
      <ambientLight intensity={0.35} />
      <directionalLight position={[3, 4, 5]} intensity={1.6} />
      <pointLight position={[-3, -2, 3]} intensity={8} color="#258be8" distance={12} />
      <Logo3D progress={progress} lowPower={lowPower} />
      <Particles count={lowPower ? 180 : 420} />
      <Environment resolution={lowPower ? 64 : 256}>
        <Lightformer intensity={2.4} position={[0, 4, -6]} scale={[12, 2, 1]} color="#ffffff" />
        <Lightformer intensity={1.4} position={[-6, 0, -2]} rotation-y={Math.PI / 2} scale={[8, 3, 1]} color="#258be8" />
        <Lightformer intensity={1.2} position={[6, -1, -2]} rotation-y={-Math.PI / 2} scale={[8, 3, 1]} color="#ffffff" />
        <Lightformer form="ring" intensity={2.2} position={[0, 0, 6]} scale={4} color="#ffffff" />
      </Environment>
    </Canvas>
  );
}
