import { useEffect, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { EUROPEAN_WHEEL_ORDER, getEuroPocketColor } from '@/lib/europeanRoulette';

function WheelScene({
  winningNumber,
  spinning,
}: {
  winningNumber: number | null;
  spinning: boolean;
}) {
  const rotorRef = useRef<THREE.Group>(null);
  const ballGroupRef = useRef<THREE.Group>(null);
  const speedRef = useRef(0.35);

  useEffect(() => {
    if (spinning) {
      speedRef.current = 7.5;
    } else if (winningNumber !== null && ballGroupRef.current && rotorRef.current) {
      const idx = EUROPEAN_WHEEL_ORDER.indexOf(winningNumber as never);
      const angle = (idx / 37) * Math.PI * 2;
      ballGroupRef.current.rotation.y = rotorRef.current.rotation.y - angle;
      speedRef.current = 0.25;
    }
  }, [spinning, winningNumber]);

  useFrame((_, delta) => {
    if (document.hidden) return;
    if (rotorRef.current) {
      rotorRef.current.rotation.y += speedRef.current * delta;
    }
    if (ballGroupRef.current && spinning) {
      ballGroupRef.current.rotation.y -= (speedRef.current * 1.65) * delta;
    } else if (ballGroupRef.current && !spinning && rotorRef.current) {
      ballGroupRef.current.rotation.y += speedRef.current * delta;
    }
  });

  return (
    <>
      <ambientLight intensity={0.75} />
      <spotLight position={[2, 6, 4]} intensity={2.6} angle={0.7} color="#fff2cc" />
      <pointLight position={[-3, 3, -2]} intensity={1.4} color="#00d9ff" />

      {/* Outer Mahogany Bowl */}
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, -0.1, 0]}>
        <torusGeometry args={[2.15, 0.26, 16, 48]} />
        <meshStandardMaterial color="#3b160e" metalness={0.3} roughness={0.45} />
      </mesh>
      <mesh position={[0, -0.25, 0]}>
        <cylinderGeometry args={[2.25, 2.35, 0.3, 36]} />
        <meshStandardMaterial color="#151c32" metalness={0.5} roughness={0.35} />
      </mesh>

      {/* 37 Rotating Pockets */}
      <group ref={rotorRef}>
        {EUROPEAN_WHEEL_ORDER.map((num, i) => {
          const angle = (i / 37) * Math.PI * 2;
          const c = getEuroPocketColor(num);
          const hex = c === 'green' ? '#15803d' : c === 'red' ? '#b91c1c' : '#111827';
          return (
            <mesh
              key={num}
              position={[Math.sin(angle) * 1.55, 0.02, Math.cos(angle) * 1.55]}
              rotation={[0, angle, 0]}
            >
              <boxGeometry args={[0.24, 0.16, 0.42]} />
              <meshStandardMaterial color={hex} roughness={0.4} metalness={0.2} />
            </mesh>
          );
        })}
        {/* Brass Turret */}
        <mesh position={[0, 0.22, 0]}>
          <coneGeometry args={[0.45, 0.7, 12]} />
          <meshStandardMaterial color="#d6a84f" metalness={0.85} roughness={0.2} />
        </mesh>
      </group>

      {/* Orbiting Ivory Ball */}
      <group ref={ballGroupRef}>
        <mesh position={[0, 0.2, spinning ? 1.92 : 1.55]}>
          <sphereGeometry args={[0.11, 16, 16]} />
          <meshStandardMaterial color="#fffbeb" roughness={0.15} metalness={0.1} />
        </mesh>
      </group>
    </>
  );
}

export default function RouletteWheel3D({
  winningNumber,
  spinning,
}: {
  winningNumber: number | null;
  spinning: boolean;
}) {
  return (
    <div style={{ width: '100%', height: '420px', borderRadius: '1rem', overflow: 'hidden', border: '2px solid var(--nx-gold)', background: 'rgba(9, 13, 28, 0.72)' }}>
      <Canvas dpr={[1, 2]} camera={{ position: [0, 4.4, 3.3], fov: 44 }}>
        <WheelScene winningNumber={winningNumber} spinning={spinning} />
      </Canvas>
    </div>
  );
}
