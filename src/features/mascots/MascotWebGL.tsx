import { useEffect, useRef } from 'react';
import * as THREE from 'three';

export type MascotId = 'lumi' | 'ember' | 'quill';
export type MascotMood = 'idle' | 'happy' | 'sad' | 'surprised';

export default function MascotWebGL({
  id,
  mood,
}: {
  id: MascotId;
  mood: MascotMood;
}) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const moodRef = useRef<MascotMood>(mood);
  moodRef.current = mood;

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    const size = 84;
    const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(size, size);
    host.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 30);
    camera.position.set(0, 0.2, 4.2);

    const disposables: Array<{ dispose: () => void }> = [];
    const track = <T extends { dispose: () => void }>(x: T): T => {
      disposables.push(x);
      return x;
    };

    scene.add(new THREE.AmbientLight(0xffffff, 0.9));
    const key = new THREE.DirectionalLight(0xffe6a3, 1.4);
    key.position.set(2, 3, 3);
    scene.add(key);

    const root = new THREE.Group();

    if (id === 'lumi') {
      // Star-owl / lantern-fox familiar (original geometry)
      const bodyMat = track(new THREE.MeshStandardMaterial({ color: 0x3b4d8f, roughness: 0.45 }));
      const goldMat = track(new THREE.MeshStandardMaterial({ color: 0xd6a84f, emissive: 0x543808, roughness: 0.35 }));
      const eyeMat = track(new THREE.MeshBasicMaterial({ color: 0x00d9ff }));

      const body = new THREE.Mesh(track(new THREE.SphereGeometry(0.68, 20, 20)), bodyMat);
      body.scale.set(1, 1.15, 0.9);
      const earL = new THREE.Mesh(track(new THREE.ConeGeometry(0.22, 0.45, 8)), goldMat);
      earL.position.set(-0.42, 0.72, 0);
      earL.rotation.z = 0.28;
      const earR = new THREE.Mesh(track(new THREE.ConeGeometry(0.22, 0.45, 8)), goldMat);
      earR.position.set(0.42, 0.72, 0);
      earR.rotation.z = -0.28;
      const eyeL = new THREE.Mesh(track(new THREE.SphereGeometry(0.11, 12, 12)), eyeMat);
      eyeL.position.set(-0.23, 0.18, 0.56);
      const eyeR = new THREE.Mesh(track(new THREE.SphereGeometry(0.11, 12, 12)), eyeMat);
      eyeR.position.set(0.23, 0.18, 0.56);
      const halo = new THREE.Mesh(track(new THREE.TorusGeometry(0.95, 0.035, 8, 32)), goldMat);
      halo.rotation.x = Math.PI * 0.42;
      root.add(body, earL, earR, eyeL, eyeR, halo);
    } else if (id === 'ember') {
      // Tiny Arcane Dragon
      const scaleMat = track(new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.4 }));
      const hornMat = track(new THREE.MeshStandardMaterial({ color: 0xd6a84f, emissive: 0x6b4506 }));
      const eyeMat = track(new THREE.MeshBasicMaterial({ color: 0xfde047 }));

      const head = new THREE.Mesh(track(new THREE.DodecahedronGeometry(0.62, 0)), scaleMat);
      const hornL = new THREE.Mesh(track(new THREE.ConeGeometry(0.14, 0.48, 7)), hornMat);
      hornL.position.set(-0.34, 0.66, -0.05);
      hornL.rotation.z = 0.3;
      const hornR = new THREE.Mesh(track(new THREE.ConeGeometry(0.14, 0.48, 7)), hornMat);
      hornR.position.set(0.34, 0.66, -0.05);
      hornR.rotation.z = -0.3;
      const eyeL = new THREE.Mesh(track(new THREE.SphereGeometry(0.1, 10, 10)), eyeMat);
      eyeL.position.set(-0.22, 0.12, 0.54);
      const eyeR = new THREE.Mesh(track(new THREE.SphereGeometry(0.1, 10, 10)), eyeMat);
      eyeR.position.set(0.22, 0.12, 0.54);
      root.add(head, hornL, hornR, eyeL, eyeR);
    } else {
      // Living Quill Spirit
      const plumeMat = track(new THREE.MeshStandardMaterial({ color: 0x7040e8, emissive: 0x2a1466, roughness: 0.35 }));
      const nibMat = track(new THREE.MeshStandardMaterial({ color: 0xd6a84f, metalness: 0.7, roughness: 0.2 }));
      const shaft = new THREE.Mesh(track(new THREE.ConeGeometry(0.34, 1.35, 10)), plumeMat);
      shaft.position.y = 0.25;
      shaft.rotation.z = -0.22;
      const nib = new THREE.Mesh(track(new THREE.ConeGeometry(0.14, 0.42, 8)), nibMat);
      nib.position.set(-0.18, -0.5, 0);
      nib.rotation.z = Math.PI - 0.22;
      const orb = new THREE.Mesh(
        track(new THREE.SphereGeometry(0.16, 12, 12)),
        track(new THREE.MeshBasicMaterial({ color: 0x00d9ff }))
      );
      orb.position.set(0.35, -0.25, 0.2);
      root.add(shaft, nib, orb);
    }

    scene.add(root);

    let lookX = 0;
    let lookY = 0;
    const onPointer = (e: PointerEvent) => {
      lookX = (e.clientX / window.innerWidth - 0.5) * 0.55;
      lookY = (e.clientY / window.innerHeight - 0.5) * 0.35;
    };
    window.addEventListener('pointermove', onPointer, { passive: true });

    let raf = 0;
    const clock = new THREE.Clock();
    const animate = () => {
      raf = requestAnimationFrame(animate);
      if (document.hidden) return;
      const t = clock.getElapsedTime();
      const m = moodRef.current;
      const hop = m === 'happy' ? Math.abs(Math.sin(t * 7)) * 0.22 : Math.sin(t * 2.2) * 0.08;
      root.position.y = hop;
      root.rotation.y += (lookX - root.rotation.y) * 0.08;
      root.rotation.x += (lookY - root.rotation.x) * 0.08;
      if (m === 'surprised') {
        root.scale.setScalar(1.12);
      } else if (m === 'sad') {
        root.scale.setScalar(0.92);
      } else {
        root.scale.setScalar(1 + Math.sin(t * 3) * 0.03);
      }
      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('pointermove', onPointer);
      disposables.forEach((d) => d.dispose());
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [id]);

  return <div ref={hostRef} aria-hidden="true" style={{ width: 84, height: 84 }} />;
}
