'use client';

import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { Plane, Ship, Boxes } from 'lucide-react';

export type HeroStageMode = 'air' | 'sea' | 'hub';

function buildCargoPlane(): { group: THREE.Group; fans: THREE.Group[] } {
  const group = new THREE.Group();
  const fans: THREE.Group[] = [];

  const whiteMat = new THREE.MeshPhysicalMaterial({
    color: 0xf8fafc,
    roughness: 0.24,
    metalness: 0.16,
    clearcoat: 0.8,
    clearcoatRoughness: 0.18,
  });
  const navyMat = new THREE.MeshPhysicalMaterial({
    color: 0x0f4763,
    roughness: 0.28,
    metalness: 0.35,
    clearcoat: 0.65,
  });
  const coralMat = new THREE.MeshStandardMaterial({
    color: 0xff5062,
    roughness: 0.28,
    metalness: 0.25,
  });
  const yellowMat = new THREE.MeshStandardMaterial({
    color: 0xffcc5a,
    roughness: 0.28,
    metalness: 0.35,
  });
  const metalMat = new THREE.MeshStandardMaterial({
    color: 0x94a3b8,
    roughness: 0.22,
    metalness: 0.9,
  });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x061520,
    roughness: 0.08,
    metalness: 0.9,
    clearcoat: 1,
  });

  // Fuselaje aerodinámico (LatheGeometry suave)
  const pts: THREE.Vector2[] = [];
  for (let i = 0; i <= 50; i++) {
    const t = i / 50;
    const x = -2.4 + t * 5.0;
    let r = 0.38;
    if (x < -0.7) {
      const s = (x + 2.4) / 1.7;
      r = 0.05 + 0.33 * Math.pow(Math.max(0, s), 0.78);
    } else if (x > 1.55) {
      const s = (x - 1.55) / 1.05;
      r = 0.38 * Math.pow(Math.max(0, 1 - Math.pow(s, 2.2)), 0.55);
    }
    pts.push(new THREE.Vector2(Math.max(0.004, r), x));
  }
  const fusGeo = new THREE.LatheGeometry(pts, 40);
  fusGeo.rotateZ(-Math.PI / 2);
  const fuselage = new THREE.Mesh(fusGeo, whiteMat);
  fuselage.castShadow = true;
  group.add(fuselage);

  // Franja coral lateral
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.06, 0.77), coralMat);
  stripe.position.set(0.2, -0.02, 0);
  group.add(stripe);

  // Parabrisas de cabina
  const cockpit = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.16, 0.46), glassMat);
  cockpit.position.set(1.88, 0.17, 0);
  cockpit.rotation.z = -0.26;
  group.add(cockpit);

  // Alas en flecha
  const wingShape = new THREE.Shape();
  wingShape.moveTo(0.6, 0);
  wingShape.lineTo(-0.55, 0);
  wingShape.lineTo(-1.45, 2.65);
  wingShape.lineTo(-0.95, 2.65);
  wingShape.closePath();

  const wingGeo = new THREE.ExtrudeGeometry(wingShape, {
    depth: 0.07,
    bevelEnabled: true,
    bevelThickness: 0.02,
    bevelSize: 0.02,
    bevelSegments: 2,
  });
  wingGeo.rotateX(Math.PI / 2);

  const rightWing = new THREE.Mesh(wingGeo, whiteMat);
  rightWing.position.set(0.25, -0.06, 0.2);
  rightWing.castShadow = true;
  group.add(rightWing);

  const leftWing = rightWing.clone();
  leftWing.scale.z = -1;
  leftWing.position.set(0.25, -0.06, -0.2);
  group.add(leftWing);

  // Winglets coral
  [-2.83, 2.83].forEach(z => {
    const wl = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.42, 0.05), coralMat);
    wl.position.set(-0.92, 0.14, z);
    wl.rotation.x = z > 0 ? 0.2 : -0.2;
    group.add(wl);
  });

  // Cola vertical corporativa (#0F4763 + acento #FFCC5A)
  const finShape = new THREE.Shape();
  finShape.moveTo(0, 0);
  finShape.lineTo(-0.95, 0);
  finShape.lineTo(-1.45, 1.15);
  finShape.lineTo(-0.85, 1.15);
  finShape.closePath();
  const finGeo = new THREE.ExtrudeGeometry(finShape, { depth: 0.08, bevelEnabled: false });
  const fin = new THREE.Mesh(finGeo, navyMat);
  fin.position.set(-1.15, 0.24, -0.04);
  group.add(fin);

  const finStripe = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.12, 0.1), yellowMat);
  finStripe.position.set(-1.95, 0.9, 0);
  finStripe.rotation.z = 0.58;
  group.add(finStripe);

  // Estabilizador horizontal
  const stab = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.05, 1.85), whiteMat);
  stab.position.set(-1.95, 0.18, 0);
  group.add(stab);

  // 2 Turbinas con aspas giratorias
  [-1.12, 1.12].forEach(z => {
    const eng = new THREE.Group();
    const nacGeo = new THREE.CylinderGeometry(0.21, 0.18, 0.85, 22);
    nacGeo.rotateZ(Math.PI / 2);
    eng.add(new THREE.Mesh(nacGeo, metalMat));

    const ringGeo = new THREE.TorusGeometry(0.205, 0.02, 10, 24);
    ringGeo.rotateY(Math.PI / 2);
    const ring = new THREE.Mesh(ringGeo, yellowMat);
    ring.position.x = 0.42;
    eng.add(ring);

    const fan = new THREE.Group();
    fan.position.x = 0.36;
    for (let b = 0; b < 8; b++) {
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.15, 0.045), navyMat);
      const p = new THREE.Group();
      p.rotation.x = (b * Math.PI * 2) / 8;
      blade.position.y = 0.09;
      p.add(blade);
      fan.add(p);
    }
    eng.add(fan);
    fans.push(fan);

    eng.position.set(0.12, -0.3, z);
    group.add(eng);
  });

  return { group, fans };
}

function buildContainer(): {
  group: THREE.Group;
  leftDoor: THREE.Group;
  rightDoor: THREE.Group;
} {
  const group = new THREE.Group();

  const steelMat = new THREE.MeshPhysicalMaterial({
    color: 0x0f4763,
    roughness: 0.38,
    metalness: 0.55,
    clearcoat: 0.35,
  });
  const frameMat = new THREE.MeshStandardMaterial({
    color: 0x092c3e,
    roughness: 0.4,
    metalness: 0.72,
  });
  const coralMat = new THREE.MeshStandardMaterial({
    color: 0xff5062,
    roughness: 0.35,
    metalness: 0.3,
  });
  const yellowMat = new THREE.MeshStandardMaterial({
    color: 0xffcc5a,
    roughness: 0.3,
    metalness: 0.55,
  });
  const barMat = new THREE.MeshStandardMaterial({
    color: 0xdbe5ee,
    roughness: 0.25,
    metalness: 0.9,
  });

  const L = 3.2;
  const H = 1.25;
  const W = 1.25;
  const t = 0.07;

  const floor = new THREE.Mesh(new THREE.BoxGeometry(L, t, W), frameMat);
  floor.position.y = -H / 2 + t / 2;
  group.add(floor);

  const roof = new THREE.Mesh(new THREE.BoxGeometry(L, t, W), steelMat);
  roof.position.y = H / 2 - t / 2;
  group.add(roof);

  const back = new THREE.Mesh(new THREE.BoxGeometry(t, H, W), steelMat);
  back.position.x = -L / 2 + t / 2;
  group.add(back);

  [-1, 1].forEach(sz => {
    const wall = new THREE.Mesh(new THREE.BoxGeometry(L, H, t), steelMat);
    wall.position.z = sz * (W / 2 - t / 2);
    group.add(wall);

    // Nervaduras corrugadas
    for (let i = -6; i <= 6; i++) {
      const rib = new THREE.Mesh(new THREE.BoxGeometry(0.08, H - 0.16, 0.04), steelMat);
      rib.position.set(i * 0.22, 0, sz * (W / 2 + 0.015));
      group.add(rib);
    }

    const stripe = new THREE.Mesh(new THREE.BoxGeometry(L - 0.25, 0.14, 0.05), coralMat);
    stripe.position.set(0, -0.35, sz * (W / 2 + 0.025));
    group.add(stripe);
  });

  // Esquineros ISO amarillos
  [-L / 2, L / 2].forEach(cx => {
    [-H / 2, H / 2].forEach(cy => {
      [-W / 2, W / 2].forEach(cz => {
        const c = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.15, 0.15), yellowMat);
        c.position.set(cx, cy, cz);
        group.add(c);
      });
    });
  });

  // Paquetes interiores
  const kraftMat = new THREE.MeshStandardMaterial({ color: 0xc9965c, roughness: 0.78 });
  [
    [-0.7, -0.38, -0.22],
    [-0.7, -0.38, 0.24],
    [0.0, -0.38, -0.2],
    [0.0, -0.38, 0.24],
    [0.65, -0.38, 0.02],
    [-0.35, 0.02, 0.0],
  ].forEach(([px, py, pz]) => {
    const b = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.36, 0.42), kraftMat);
    b.position.set(px, py, pz);
    group.add(b);
  });

  const innerLight = new THREE.PointLight(0xffcc5a, 2.5, 4);
  innerLight.position.set(0.4, 0.25, 0);
  group.add(innerLight);

  // Puertas articuladas en +X
  const doorW = W / 2 - 0.05;
  const doorH = H - 0.12;
  const makeDoor = (dir: 1 | -1) => {
    const pivot = new THREE.Group();
    const panel = new THREE.Mesh(new THREE.BoxGeometry(0.06, doorH, doorW), steelMat);
    panel.position.set(0, 0, dir * (doorW / 2));
    pivot.add(panel);
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, doorH - 0.1, 8), barMat);
    bar.position.set(0.04, 0, dir * doorW * 0.65);
    pivot.add(bar);
    return pivot;
  };

  const leftDoor = makeDoor(1);
  leftDoor.position.set(L / 2, 0, -W / 2 + 0.04);
  group.add(leftDoor);

  const rightDoor = makeDoor(-1);
  rightDoor.position.set(L / 2, 0, W / 2 - 0.04);
  group.add(rightDoor);

  return { group, leftDoor, rightDoor };
}

function buildPackage(scale = 1): THREE.Group {
  const g = new THREE.Group();
  const box = new THREE.Mesh(
    new THREE.BoxGeometry(0.42, 0.34, 0.42),
    new THREE.MeshStandardMaterial({ color: 0xd4a36a, roughness: 0.72 })
  );
  g.add(box);
  const tape = new THREE.Mesh(
    new THREE.BoxGeometry(0.44, 0.025, 0.09),
    new THREE.MeshStandardMaterial({ color: 0xffcc5a, roughness: 0.35 })
  );
  tape.position.y = 0.17;
  g.add(tape);
  const label = new THREE.Mesh(
    new THREE.BoxGeometry(0.14, 0.09, 0.44),
    new THREE.MeshStandardMaterial({ color: 0xff5062, roughness: 0.4 })
  );
  label.position.set(0.08, 0.02, 0);
  g.add(label);
  g.scale.setScalar(scale);
  return g;
}

export default function Hero3DStage() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [mode, setMode] = useState<HeroStageMode>('air');
  const modeRef = useRef<HeroStageMode>('air');

  useEffect(() => {
    modeRef.current = mode;
  }, [mode]);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;

    const isMobile = window.innerWidth < 768;
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(40, mount.clientWidth / mount.clientHeight, 0.1, 60);
    camera.position.set(0, 1.35, 6.8);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.setSize(mount.clientWidth, mount.clientHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobile ? 1.25 : 1.75));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    mount.appendChild(renderer.domElement);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTex = pmrem.fromScene(roomEnv, 0.04).texture;
    scene.environment = envTex;
    scene.environmentIntensity = 0.72;

    const hemi = new THREE.HemisphereLight(0xe0f2fe, 0x0b2c3e, 0.85);
    scene.add(hemi);

    const key = new THREE.DirectionalLight(0xfff5e0, 2.2);
    key.position.set(6, 8, 7);
    scene.add(key);

    const coralRim = new THREE.PointLight(0xff5062, 6, 16);
    coralRim.position.set(-5, 2.5, 2);
    scene.add(coralRim);

    const yellowRim = new THREE.PointLight(0xffcc5a, 6, 16);
    yellowRim.position.set(5, -1, 3);
    scene.add(yellowRim);

    // Anillo orbital sutil de referencia tecnológica
    const orbitRing = new THREE.Mesh(
      new THREE.TorusGeometry(2.65, 0.014, 12, 96),
      new THREE.MeshBasicMaterial({ color: 0xffcc5a, transparent: true, opacity: 0.35 })
    );
    orbitRing.rotation.x = Math.PI / 2.35;
    orbitRing.position.y = -0.9;
    scene.add(orbitRing);

    const planeObj = buildCargoPlane();
    scene.add(planeObj.group);

    const containerObj = buildContainer();
    scene.add(containerObj.group);

    // 5 Paquetes en órbita dinámica
    const pkgs: { mesh: THREE.Group; phase: number; radius: number; yOff: number }[] = [];
    for (let i = 0; i < 5; i++) {
      const p = buildPackage(0.72 + (i % 2) * 0.16);
      scene.add(p);
      pkgs.push({
        mesh: p,
        phase: (i * Math.PI * 2) / 5,
        radius: 2.0 + (i % 2) * 0.55,
        yOff: -0.55 + (i % 3) * 0.45,
      });
    }

    const pointer = { x: 0, y: 0 };
    const onMove = (e: PointerEvent) => {
      if (isMobile) return;
      const rect = mount.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
      pointer.y = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
    };
    mount.addEventListener('pointermove', onMove, { passive: true });

    const onResize = () => {
      if (!mount) return;
      const w = mount.clientWidth;
      const h = mount.clientHeight;
      if (w <= 0 || h <= 0) return;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    const clock = new THREE.Clock();
    let rafId = 0;

    // Estados suavizados para transiciones cinematográficas entre modos
    const lerpState = {
      planeScale: 1,
      planeY: 0.25,
      contScale: 0.01,
      contY: -1.8,
      doorOpen: 0,
      pkgSpread: 0.8,
    };

    const animate = () => {
      rafId = requestAnimationFrame(animate);
      if (document.hidden) return;

      const t = clock.getElapsedTime();
      const motion = prefersReduced ? 0 : 1;
      const activeMode = modeRef.current;

      const targetPlaneScale = activeMode === 'air' ? 0.92 : activeMode === 'hub' ? 0.58 : 0.001;
      const targetPlaneY = activeMode === 'air' ? 0.25 : activeMode === 'hub' ? 0.95 : 2.2;
      const targetContScale = activeMode === 'sea' ? 0.95 : activeMode === 'hub' ? 0.62 : 0.001;
      const targetContY = activeMode === 'sea' ? -0.15 : activeMode === 'hub' ? -0.75 : -2.2;
      const targetDoor = activeMode === 'sea' ? 1.65 : activeMode === 'hub' ? 1.2 : 0;
      const targetSpread = activeMode === 'hub' ? 1.15 : 0.85;

      lerpState.planeScale = THREE.MathUtils.lerp(lerpState.planeScale, targetPlaneScale, 0.07);
      lerpState.planeY = THREE.MathUtils.lerp(lerpState.planeY, targetPlaneY, 0.07);
      lerpState.contScale = THREE.MathUtils.lerp(lerpState.contScale, targetContScale, 0.07);
      lerpState.contY = THREE.MathUtils.lerp(lerpState.contY, targetContY, 0.07);
      lerpState.doorOpen = THREE.MathUtils.lerp(lerpState.doorOpen, targetDoor, 0.06);
      lerpState.pkgSpread = THREE.MathUtils.lerp(lerpState.pkgSpread, targetSpread, 0.07);

      // Cámara con paralaje suave
      camera.position.x = THREE.MathUtils.lerp(camera.position.x, pointer.x * 0.95 * motion, 0.06);
      camera.position.y = THREE.MathUtils.lerp(camera.position.y, 1.35 - pointer.y * 0.55 * motion, 0.06);
      camera.lookAt(0, 0, 0);

      // Avión
      planeObj.group.visible = lerpState.planeScale > 0.04;
      planeObj.group.scale.setScalar(lerpState.planeScale);
      planeObj.group.position.set(
        activeMode === 'hub' ? -0.4 : 0,
        lerpState.planeY + Math.sin(t * 1.4) * 0.12 * motion,
        0
      );
      planeObj.group.rotation.set(
        Math.sin(t * 1.1) * 0.06 * motion,
        -0.55 + Math.sin(t * 0.45) * 0.22 * motion,
        0.14 + Math.cos(t * 1.2) * 0.04 * motion
      );
      planeObj.fans.forEach(f => {
        f.rotation.x = t * 14 * motion;
      });

      // Contenedor
      containerObj.group.visible = lerpState.contScale > 0.04;
      containerObj.group.scale.setScalar(lerpState.contScale);
      containerObj.group.position.set(
        activeMode === 'hub' ? 0.35 : 0,
        lerpState.contY + Math.cos(t * 0.9) * 0.07 * motion,
        0
      );
      containerObj.group.rotation.y = -0.68 + Math.sin(t * 0.4) * 0.25 * motion;
      containerObj.leftDoor.rotation.y = -lerpState.doorOpen;
      containerObj.rightDoor.rotation.y = lerpState.doorOpen;

      // Paquetes en órbita
      pkgs.forEach((p, idx) => {
        const ang = t * 0.55 * motion + p.phase;
        p.mesh.position.set(
          Math.cos(ang) * p.radius * lerpState.pkgSpread,
          p.yOff + Math.sin(t * 1.3 + idx) * 0.18 * motion,
          Math.sin(ang) * (p.radius * 0.55) * lerpState.pkgSpread
        );
        p.mesh.rotation.y = t * 0.8 + idx;
        p.mesh.rotation.x = Math.sin(t + idx) * 0.2;
      });

      orbitRing.rotation.z = t * 0.15 * motion;

      renderer.render(scene, camera);
    };

    animate();

    return () => {
      cancelAnimationFrame(rafId);
      mount.removeEventListener('pointermove', onMove);
      window.removeEventListener('resize', onResize);
      envTex.dispose();
      pmrem.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === mount) {
        mount.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div className="relative w-full h-[360px] sm:h-[430px] lg:h-[470px] rounded-3xl bg-gradient-to-b from-[#0A2D40]/85 to-[#061D2B]/90 border border-white/15 ring-1 ring-inset ring-white/10 shadow-[0_30px_80px_rgba(0,0,0,0.45)] overflow-hidden">
      {/* Canvas 3D */}
      <div ref={mountRef} className="w-full h-full cursor-grab active:cursor-grabbing" />

      {/* Selector interactivo de modo 3D */}
      <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-10 inline-flex items-center gap-1 p-1 rounded-2xl bg-[#041520]/85 backdrop-blur-md border border-white/15 shadow-lg">
        {(
          [
            { id: 'air' as const, label: 'Aéreo 3D', icon: Plane },
            { id: 'sea' as const, label: 'Marítimo 3D', icon: Ship },
            { id: 'hub' as const, label: 'Logística', icon: Boxes },
          ]
        ).map(tab => {
          const Icon = tab.icon;
          const active = mode === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setMode(tab.id)}
              className={`px-3 py-1.5 rounded-xl text-[11px] font-bold inline-flex items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap ${
                active
                  ? 'bg-[#FFCC5A] text-[#0F4763] shadow-sm'
                  : 'text-white/75 hover:text-white hover:bg-white/10'
              }`}
            >
              <Icon size={12} />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Indicador discreto superior */}
      <div className="pointer-events-none absolute top-4 left-4 px-3 py-1 rounded-full bg-white/10 backdrop-blur-md border border-white/15 text-[11px] font-semibold text-white/90 inline-flex items-center gap-2">
        <span className="w-1.5 h-1.5 rounded-full bg-[#FF5062] animate-pulse" />
        <span>
          {mode === 'air'
            ? 'Flota Aérea · MIA · MAD · CHN'
            : mode === 'sea'
            ? 'Contenedor 40ft · Miami → CR'
            : 'Red Integral JRS Cargo'}
        </span>
      </div>
    </div>
  );
}
