import { useEffect, useRef } from 'react';
import * as THREE from 'three';

export default function HomeCastleWebGL() {
  const hostRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.domElement.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none;';
    host.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x090d1c, 0.032);

    const camera = new THREE.PerspectiveCamera(48, window.innerWidth / window.innerHeight, 0.1, 120);
    camera.position.set(0, 2.2, 16);

    const disposables: Array<{ dispose: () => void }> = [];
    const track = <T extends { dispose: () => void }>(item: T): T => {
      disposables.push(item);
      return item;
    };

    // Lights
    scene.add(new THREE.AmbientLight(0x3e4c7a, 0.9));
    const moonLight = new THREE.DirectionalLight(0x9bc4ff, 1.1);
    moonLight.position.set(8, 12, 6);
    scene.add(moonLight);

    const portalGlow = new THREE.PointLight(0x00d9ff, 2.4, 18);
    portalGlow.position.set(4.8, 0.2, 5);
    scene.add(portalGlow);

    const candleWarm = new THREE.PointLight(0xd6a84f, 1.8, 16);
    candleWarm.position.set(-2.5, 1.5, 4);
    scene.add(candleWarm);

    // Original Low-Poly Cliff & Citadel
    const castleGroup = new THREE.Group();
    const stoneMat = track(new THREE.MeshStandardMaterial({ color: 0x151c32, roughness: 0.85, metalness: 0.15 }));
    const roofMat = track(new THREE.MeshStandardMaterial({ color: 0x1c2544, roughness: 0.65, metalness: 0.25 }));
    const windowMat = track(new THREE.MeshBasicMaterial({ color: 0xf7cf72 }));

    const cliff = new THREE.Mesh(track(new THREE.ConeGeometry(4.2, 5.5, 7)), stoneMat);
    cliff.position.set(-1.5, -4.4, -4);
    castleGroup.add(cliff);

    const towers = [
      { x: -3.2, y: -0.6, r: 0.65, h: 3.4 },
      { x: -1.5, y: 0.3, r: 0.95, h: 4.8 },
      { x: 0.1, y: -0.4, r: 0.7, h: 3.6 },
      { x: 1.5, y: -1.0, r: 0.55, h: 2.8 },
    ];
    towers.forEach((t) => {
      const body = new THREE.Mesh(track(new THREE.CylinderGeometry(t.r * 0.88, t.r, t.h, 8)), stoneMat);
      body.position.set(t.x, t.y, -4);
      castleGroup.add(body);

      const spire = new THREE.Mesh(track(new THREE.ConeGeometry(t.r * 1.12, t.h * 0.55, 8)), roofMat);
      spire.position.set(t.x, t.y + t.h * 0.77, -4);
      castleGroup.add(spire);

      const win = new THREE.Mesh(track(new THREE.BoxGeometry(0.18, 0.32, 0.12)), windowMat);
      win.position.set(t.x, t.y + 0.4, -4 + t.r * 0.92);
      castleGroup.add(win);
    });
    scene.add(castleGroup);

    // Ringed Planet in Galaxy Sky
    const planetGroup = new THREE.Group();
    const planet = new THREE.Mesh(
      track(new THREE.SphereGeometry(2.1, 24, 24)),
      track(new THREE.MeshStandardMaterial({ color: 0x2a245e, emissive: 0x160f38, roughness: 0.7 }))
    );
    const ring = new THREE.Mesh(
      track(new THREE.RingGeometry(2.7, 4.1, 48)),
      track(new THREE.MeshBasicMaterial({ color: 0x00d9ff, side: THREE.DoubleSide, transparent: true, opacity: 0.35 }))
    );
    ring.rotation.x = Math.PI * 0.42;
    ring.rotation.y = 0.25;
    planetGroup.add(planet, ring);
    planetGroup.position.set(5.4, 4.2, -12);
    scene.add(planetGroup);

    // Swirling Cyan/Purple Portal Orb
    const portalGroup = new THREE.Group();
    const orbCore = new THREE.Mesh(
      track(new THREE.IcosahedronGeometry(0.85, 2)),
      track(new THREE.MeshBasicMaterial({ color: 0x00d9ff, wireframe: true, transparent: true, opacity: 0.65 }))
    );
    const ring1 = new THREE.Mesh(
      track(new THREE.TorusGeometry(1.25, 0.04, 10, 48)),
      track(new THREE.MeshBasicMaterial({ color: 0xd6a84f, transparent: true, opacity: 0.8 }))
    );
    const ring2 = new THREE.Mesh(
      track(new THREE.TorusGeometry(1.55, 0.03, 10, 48)),
      track(new THREE.MeshBasicMaterial({ color: 0x7040e8, transparent: true, opacity: 0.75 }))
    );
    portalGroup.add(orbCore, ring1, ring2);
    portalGroup.position.set(4.5, -0.6, 1.5);
    scene.add(portalGroup);

    // Starfield (capped at 200)
    const starCount = 200;
    const starPos = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      starPos[i * 3] = (Math.random() - 0.5) * 44;
      starPos[i * 3 + 1] = Math.random() * 18 - 3;
      starPos[i * 3 + 2] = -6 - Math.random() * 24;
    }
    const starGeo = track(new THREE.BufferGeometry());
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
    const stars = new THREE.Points(
      starGeo,
      track(new THREE.PointsMaterial({ color: 0xf5f3ff, size: 0.14, transparent: true, opacity: 0.85 }))
    );
    scene.add(stars);

    let targetX = 0;
    let targetY = 0;
    const onPointer = (e: PointerEvent) => {
      targetX = (e.clientX / window.innerWidth - 0.5) * 1.2;
      targetY = -(e.clientY / window.innerHeight - 0.5) * 0.6;
    };
    const onResize = () => {
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
    };

    window.addEventListener('pointermove', onPointer, { passive: true });
    window.addEventListener('resize', onResize);

    let raf = 0;
    const clock = new THREE.Clock();
    const animate = () => {
      raf = requestAnimationFrame(animate);
      if (document.hidden) return;
      const t = clock.getElapsedTime();
      camera.position.x += (targetX - camera.position.x) * 0.04;
      camera.position.y += (2.2 + targetY - camera.position.y) * 0.04;
      camera.lookAt(0, 0.2, -4);

      planetGroup.rotation.y = t * 0.08;
      orbCore.rotation.y = t * 0.65;
      ring1.rotation.x = t * 0.7;
      ring1.rotation.y = t * 0.4;
      ring2.rotation.z = -t * 0.55;
      portalGlow.intensity = 2.1 + Math.sin(t * 2.6) * 0.35;
      stars.rotation.y = t * 0.008;

      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('pointermove', onPointer);
      window.removeEventListener('resize', onResize);
      disposables.forEach((d) => d.dispose());
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, []);

  return <div ref={hostRef} aria-hidden="true" style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }} />;
}
