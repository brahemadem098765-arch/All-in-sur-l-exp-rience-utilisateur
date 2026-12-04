import { useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Float, Html, Sparkles, OrbitControls } from '@react-three/drei';
import * as THREE from 'three';

interface TablePortalProps {
  position: [number, number, number];
  color: string;
  label: string;
  onSelect: () => void;
}

function CasinoTableNode({ position, color, label, onSelect }: TablePortalProps) {
  const [hovered, setHovered] = useState(false);
  const meshRef = useRef<THREE.Mesh>(null);

  useFrame(({ clock }) => {
    if (meshRef.current && !document.hidden) {
      meshRef.current.rotation.y = clock.getElapsedTime() * (hovered ? 1.2 : 0.35);
    }
  });

  return (
    <group position={position}>
      {/* Felt Table Pedestal */}
      <mesh
        receiveShadow
        castShadow
        onPointerOver={() => setHovered(true)}
        onPointerOut={() => setHovered(false)}
        onClick={onSelect}
      >
        <cylinderGeometry args={[0.95, 1.1, 0.35, 24]} />
        <meshStandardMaterial
          color={hovered ? '#17613f' : '#0d3b26'}
          metalness={0.2}
          roughness={0.5}
        />
      </mesh>
      {/* Brass Rim */}
      <mesh position={[0, 0.19, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.96, 0.05, 10, 32]} />
        <meshStandardMaterial color="#d6a84f" metalness={0.85} roughness={0.22} />
      </mesh>
      {/* Floating Holographic Token */}
      <Float speed={2.2} floatIntensity={0.45}>
        <mesh
          ref={meshRef}
          position={[0, 0.95, 0]}
          onPointerOver={() => setHovered(true)}
          onPointerOut={() => setHovered(false)}
          onClick={onSelect}
        >
          <octahedronGeometry args={[hovered ? 0.42 : 0.34, 0]} />
          <meshStandardMaterial
            color={color}
            emissive={color}
            emissiveIntensity={hovered ? 1.1 : 0.55}
            metalness={0.6}
            roughness={0.2}
          />
        </mesh>
      </Float>
      <Html position={[0, 1.58, 0]} center distanceFactor={10} style={{ pointerEvents: 'none' }}>
        <span
          style={{
            padding: '0.2rem 0.55rem',
            borderRadius: '999px',
            background: 'rgba(9,13,28,0.88)',
            border: `1.5px solid ${hovered ? '#00d9ff' : '#d6a84f'}`,
            color: '#f5f3ff',
            fontSize: '0.75rem',
            fontWeight: 700,
            whiteSpace: 'nowrap',
          }}
        >
          {label}
        </span>
      </Html>
    </group>
  );
}

function HallArchitecture({
  tables,
  onNavigate,
}: {
  tables: Array<{ to: string; label: string; color: string; pos: [number, number, number] }>;
  onNavigate: (to: string) => void;
}) {
  const centerWheelRef = useRef<THREE.Mesh>(null);
  const runeRingRef = useRef<THREE.Mesh>(null);

  useFrame(({ clock }) => {
    if (document.hidden) return;
    const t = clock.getElapsedTime();
    if (centerWheelRef.current) centerWheelRef.current.rotation.z = t * 0.45;
    if (runeRingRef.current) runeRingRef.current.rotation.z = -t * 0.2;
  });

  return (
    <>
      <fog attach="fog" args={['#090d1c', 8, 28]} />
      <ambientLight intensity={0.45} color="#9bb4ff" />
      <spotLight
        position={[0, 9, 4]}
        angle={0.65}
        penumbra={0.6}
        intensity={2.8}
        color="#ffe6a8"
        castShadow
      />
      <pointLight position={[-5, 3, 2]} intensity={1.8} color="#7040e8" />
      <pointLight position={[5, 3, 2]} intensity={1.8} color="#00d9ff" />

      {/* Obsidian Floor */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.2, 0]} receiveShadow>
        <circleGeometry args={[16, 48]} />
        <meshStandardMaterial color="#0b1022" metalness={0.55} roughness={0.35} />
      </mesh>

      {/* Glowing Arcane Floor Runes */}
      <mesh ref={runeRingRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.18, 0]}>
        <ringGeometry args={[3.8, 4.05, 48]} />
        <meshBasicMaterial color="#00d9ff" transparent opacity={0.5} />
      </mesh>

      {/* Center Rotating Golden Roulette Sculpture & Chandelier */}
      <Float speed={1.5} floatIntensity={0.25}>
        <mesh ref={centerWheelRef} position={[0, 1.4, -1.5]} rotation={[Math.PI / 3, 0, 0]}>
          <torusGeometry args={[1.35, 0.14, 14, 42]} />
          <meshStandardMaterial color="#d6a84f" metalness={0.85} roughness={0.2} emissive="#4d3206" />
        </mesh>
      </Float>

      {/* Wizard Pillars */}
      {[-5.5, 5.5].map((x) => (
        <group key={x} position={[x, 2.2, -3.2]}>
          <mesh castShadow>
            <cylinderGeometry args={[0.35, 0.45, 5, 8]} />
            <meshStandardMaterial color="#151c32" roughness={0.6} metalness={0.3} />
          </mesh>
          <mesh position={[0, 2.7, 0]}>
            <octahedronGeometry args={[0.42, 0]} />
            <meshStandardMaterial color="#7040e8" emissive="#7040e8" emissiveIntensity={1} />
          </mesh>
        </group>
      ))}

      {/* Floating Chips & Cards */}
      {[-3.2, -1.4, 1.4, 3.2].map((x, idx) => (
        <Float key={x} speed={2 + idx * 0.3} floatIntensity={0.55} position={[x, 2.8 + (idx % 2) * 0.5, -2]}>
          <mesh rotation={[0.5, idx, 0.2]}>
            <cylinderGeometry args={[0.28, 0.28, 0.06, 16]} />
            <meshStandardMaterial color="#d6a84f" metalness={0.8} roughness={0.25} />
          </mesh>
        </Float>
      ))}

      {/* Interactive 3D Game Tables */}
      {tables.map((t) => (
        <CasinoTableNode
          key={t.to}
          position={t.pos}
          color={t.color}
          label={t.label}
          onSelect={() => onNavigate(t.to)}
        />
      ))}

      <Sparkles count={75} scale={12} size={2.2} speed={0.35} color="#d6a84f" />
      <OrbitControls
        enableZoom={false}
        enablePan={false}
        maxPolarAngle={Math.PI / 2.2}
        minPolarAngle={Math.PI / 3.4}
      />
    </>
  );
}

export default function CasinoHall3D({
  tables,
  onNavigate,
}: {
  tables: Array<{ to: string; label: string; color: string; pos: [number, number, number] }>;
  onNavigate: (to: string) => void;
}) {
  return (
    <div style={{ width: '100%', height: '360px', borderRadius: '1.1rem', overflow: 'hidden', border: '2px solid var(--nx-gold)', background: '#090d1c' }}>
      <Canvas shadows dpr={[1, 2]} camera={{ position: [0, 3.6, 9.2], fov: 48 }}>
        <HallArchitecture tables={tables} onNavigate={onNavigate} />
      </Canvas>
    </div>
  );
}
