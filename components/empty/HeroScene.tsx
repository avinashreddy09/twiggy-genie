"use client";
import { useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Float } from "@react-three/drei";
import { useReducedMotion } from "framer-motion";
import type { Group } from "three";
const bowls: [number, number, string][] = [[-0.9, -0.3, "#FF7A00"], [0.85, -0.5, "#2A9D8F"], [0.05, 0.95, "#E63946"]];
function Thali({ still }: { still: boolean }) {
  const g = useRef<Group>(null);
  useFrame(({ gl }, dt) => { if (!still) g.current!.rotation.y += dt * 0.25; (window as any).__tris = gl.info.render.triangles; });
  return <group ref={g}>
    <mesh><cylinderGeometry args={[2, 1.9, 0.12, 32]} /><meshStandardMaterial color="#C9A227" metalness={0.4} roughness={0.4} /></mesh>
    <mesh position-y={0.08} rotation-x={Math.PI / 2}><torusGeometry args={[1.95, 0.07, 8, 48]} /><meshStandardMaterial color="#C9A227" /></mesh>
    {bowls.map(([x, z, c]) => <group key={c} position={[x, 0.25, z]}>
      <mesh><cylinderGeometry args={[0.55, 0.4, 0.35, 24]} /><meshStandardMaterial color="#F5F1E8" /></mesh>
      <mesh position-y={0.19}><cylinderGeometry args={[0.45, 0.45, 0.05, 24]} /><meshStandardMaterial color={c} /></mesh>
    </group>)}
  </group>;
}
export default function HeroScene() {
  const still = !!useReducedMotion();
  return <Canvas dpr={[1, 1.5]} frameloop={still ? "demand" : "always"} camera={{ position: [0, 3.4, 4.6], fov: 40 }}>
    <ambientLight intensity={0.8} /><directionalLight position={[3, 5, 2]} intensity={2} />
    <Float speed={still ? 0 : 1.5} rotationIntensity={0.15} floatIntensity={0.5}><Thali still={still} /></Float>
  </Canvas>;
}
