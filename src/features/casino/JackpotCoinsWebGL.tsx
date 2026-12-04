import { useEffect, useRef } from 'react';
import * as THREE from 'three';

export default function JackpotCoinsWebGL({ onDone }: { onDone: () => void }) {
  const hostRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.domElement.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;';
    host.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.1, 100);
    camera.position.set(0, 0, 14);

    scene.add(new THREE.AmbientLight(0xffffff, 0.9));
    const key = new THREE.DirectionalLight(0xffe69a, 1.8);
    key.position.set(4, 10, 8);
    scene.add(key);

    const COUNT = 48;
    const coinGeo = new THREE.CylinderGeometry(0.32, 0.32, 0.08, 16);
    const coinMat = new THREE.MeshStandardMaterial({
      color: 0xd6a84f,
      metalness: 0.85,
      roughness: 0.22,
    });
    const instanced = new THREE.InstancedMesh(coinGeo, coinMat, COUNT);
    scene.add(instanced);

    const dummy = new THREE.Object3D();
    const data = Array.from({ length: COUNT }, () => ({
      x: (Math.random() - 0.5) * 14,
      y: 6 + Math.random() * 8,
      z: (Math.random() - 0.5) * 4,
      vy: -(4.5 + Math.random() * 4.5),
      rx: Math.random() * 5,
      ry: Math.random() * 5,
    }));

    let raf = 0;
    let last = performance.now();
    const start = last;

    const tick = (now: number) => {
      if (now - start > 2200) {
        onDone();
        return;
      }
      raf = requestAnimationFrame(tick);
      if (document.hidden) {
        last = now;
        return;
      }
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;

      data.forEach((d, i) => {
        d.y += d.vy * dt;
        dummy.position.set(d.x, d.y, d.z);
        dummy.rotation.x += d.rx * dt;
        dummy.rotation.y += d.ry * dt;
        dummy.updateMatrix();
        instanced.setMatrixAt(i, dummy.matrix);
      });
      instanced.instanceMatrix.needsUpdate = true;
      renderer.render(scene, camera);
    };
    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      coinGeo.dispose();
      coinMat.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [onDone]);

  return (
    <div
      ref={hostRef}
      aria-hidden="true"
      style={{ position: 'fixed', inset: 0, pointerEvents: 'none', zIndex: 9990 }}
    />
  );
}
