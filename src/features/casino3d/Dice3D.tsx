import { useMemo, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import * as THREE from 'three';

function createPipTexture(value: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#151c32';
  ctx.fillRect(0, 0, 128, 128);
  ctx.strokeStyle = '#d6a84f';
  ctx.lineWidth = 8;
  ctx.strokeRect(4, 4, 120, 120);

  const pips: Record<number, Array<[number, number]>> = {
    1: [[64, 64]],
    2: [[36, 36], [92, 92]],
    3: [[36, 36], [64, 64], [92, 92]],
    4: [[36, 36], [92, 36], [36, 92], [92, 92]],
    5: [[36, 36], [92, 36], [64, 64], [36, 92], [92, 92]],
    6: [[36, 32], [92, 32], [36, 64], [92, 64], [36, 96], [92, 96]],
  };
  ctx.fillStyle = value === 1 ? '#00d9ff' : '#fde047';
  for (const [x, y] of pips[value] || pips[1]) {
    ctx.beginPath();
    ctx.arc(x, y, 12, 0, Math.PI * 2);
    ctx.fill();
  }
  return new THREE.CanvasTexture(c);
}

// BoxGeometry material order: +x(3), -x(4), +y(top: target), -y(bottom: 7-target), +z(2), -z(5)
const TARGET_ROT: Record<number, [number, number, number]> = {
  1: [0, 0, 0],
  2: [-Math.PI / 2, 0, 0],
  3: [0, 0, Math.PI / 2],
  4: [0, 0, -Math.PI / 2],
  5: [Math.PI / 2, 0, 0],
  6: [Math.PI, 0, 0],
};

function SingleDie({
  position,
  value,
  rolling,
}: {
  position: [number, number, number];
  value: number;
  rolling: boolean;
}) {
  const ref = useRef<THREE.Mesh>(null);
  const materials = useMemo(() => {
    // Faces mapped so +Y is 1, +Z is 2, +X is 3, -X is 4, -Z is 5, -Y is 6
    const faceOrder = [3, 4, 1, 6, 2, 5];
    return faceOrder.map(
      (n) => new THREE.MeshStandardMaterial({ map: createPipTexture(n), roughness: 0.3, metalness: 0.2 })
    );
  }, []);

  useFrame((_, delta) => {
    if (!ref.current || document.hidden) return;
    if (rolling) {
      ref.current.rotation.x += delta * 11;
      ref.current.rotation.y += delta * 14;
      ref.current.rotation.z += delta * 8;
    } else {
      const [rx, ry, rz] = TARGET_ROT[value] || TARGET_ROT[1];
      ref.current.rotation.x += (rx - ref.current.rotation.x) * 0.18;
      ref.current.rotation.y += (ry - ref.current.rotation.y) * 0.18;
      ref.current.rotation.z += (rz - ref.current.rotation.z) * 0.18;
    }
  });

  return (
    <mesh ref={ref} position={position} material={materials}>
      <boxGeometry args={[1.15, 1.15, 1.15]} />
    </mesh>
  );
}

export default function Dice3D({
  d1,
  d2,
  rolling,
}: {
  d1: number;
  d2: number;
  rolling: boolean;
}) {
  return (
    <div style={{ width: '100%', height: '210px', borderRadius: '1rem', overflow: 'hidden', border: '2px solid var(--nx-gold)', background: '#090d1c' }}>
      <Canvas dpr={[1, 2]} camera={{ position: [0, 3.2, 3.8], fov: 42 }}>
        <ambientLight intensity={0.85} />
        <directionalLight position={[4, 6, 5]} intensity={1.8} color="#fff2cc" />
        <pointLight position={[-3, 2, 2]} intensity={1.2} color="#00d9ff" />
        <SingleDie position={[-1.05, 0, 0]} value={d1} rolling={rolling} />
        <SingleDie position={[1.05, 0, 0]} value={d2} rolling={rolling} />
      </Canvas>
    </div>
  );
}
