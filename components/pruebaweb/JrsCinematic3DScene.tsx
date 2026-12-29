'use client';

import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

export default function JrsCinematic3DScene() {
  const mountRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;

    const isMobile = window.innerWidth < 768;
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    // 1. Escena en el azul corporativo exacto de JRS Cargo (#0F4763)
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0f4763);
    scene.fog = new THREE.FogExp2(0x0f4763, 0.036);

    const camera = new THREE.PerspectiveCamera(
      isMobile ? 52 : 42,
      window.innerWidth / window.innerHeight,
      0.1,
      100
    );
    camera.position.set(0, 1.4, 9.5);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
      alpha: false,
    });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobile ? 1.25 : 1.75));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    mount.appendChild(renderer.domElement);

    // 2. Entorno HDR sutil para reflejos de vidrio reales
    const pmrem = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTexture = pmrem.fromScene(roomEnv, 0.04).texture;
    scene.environment = envTexture;
    scene.environmentIntensity = 0.7;

    // 3. Iluminación con la paleta exacta del logo JRS Cargo (#0F4763, #FF5062, #FFCC5A)
    const ambient = new THREE.AmbientLight(0x8bc4e0, 0.45);
    scene.add(ambient);

    const navyLight = new THREE.PointLight(0x0f4763, 18, 28);
    navyLight.position.set(0, 5, 6);
    scene.add(navyLight);

    const coralLight = new THREE.PointLight(0xff5062, 14, 24);
    coralLight.position.set(-6.5, 2.8, 3.5);
    scene.add(coralLight);

    const yellowLight = new THREE.PointLight(0xffcc5a, 14, 24);
    yellowLight.position.set(6.5, -1.5, 4.0);
    scene.add(yellowLight);

    const rimLight = new THREE.DirectionalLight(0xffffff, 1.2);
    rimLight.position.set(4, 9, 8);
    scene.add(rimLight);

    // 4. Onda fluida 3D minimalista en la base (elegante, sin cuadrícula retro)
    const waveSegs = isMobile ? 28 : 54;
    const waveGeo = new THREE.PlaneGeometry(32, 22, waveSegs, waveSegs);
    waveGeo.rotateX(-Math.PI / 2.25);

    const waveMat = new THREE.MeshPhysicalMaterial({
      color: 0x165e82,
      roughness: 0.22,
      metalness: 0.52,
      clearcoat: 0.95,
      clearcoatRoughness: 0.14,
      transparent: true,
      opacity: 0.62,
    });
    const waveMesh = new THREE.Mesh(waveGeo, waveMat);
    waveMesh.position.set(0, -3.1, -3.5);
    scene.add(waveMesh);

    const waveBaseZ = new Float32Array(waveGeo.attributes.position.count);
    for (let i = 0; i < waveGeo.attributes.position.count; i++) {
      waveBaseZ[i] = waveGeo.attributes.position.getY(i);
    }

    // 5. Escultura 3D minimalista de vidrio translúcido (anillos y formas suaves)
    const sculptureGroup = new THREE.Group();
    sculptureGroup.position.set(isMobile ? 0 : 2.3, 0.2, -0.8);
    scene.add(sculptureGroup);

    const glassMaterial = new THREE.MeshPhysicalMaterial({
      color: 0xd9eef9,
      roughness: 0.08,
      metalness: 0.05,
      transmission: 0.88,
      thickness: 1.4,
      ior: 1.45,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06,
      transparent: true,
      opacity: 0.95,
    });

    const coralRingMat = new THREE.MeshPhysicalMaterial({
      color: 0xff5062,
      roughness: 0.18,
      metalness: 0.35,
      clearcoat: 1.0,
      clearcoatRoughness: 0.1,
    });

    const yellowRingMat = new THREE.MeshPhysicalMaterial({
      color: 0xffcc5a,
      roughness: 0.2,
      metalness: 0.45,
      clearcoat: 1.0,
      clearcoatRoughness: 0.12,
    });

    const navyMat = new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      roughness: 0.14,
      metalness: 0.2,
      clearcoat: 1.0,
    });

    // Anillo principal de vidrio
    const mainTorus = new THREE.Mesh(
      new THREE.TorusGeometry(2.15, 0.34, 32, 96),
      glassMaterial
    );
    mainTorus.rotation.set(0.55, -0.35, 0.2);
    sculptureGroup.add(mainTorus);

    // Aro fino coral (#FF5062) orbitando
    const coralRing = new THREE.Mesh(
      new THREE.TorusGeometry(2.85, 0.045, 20, 96),
      coralRingMat
    );
    coralRing.rotation.set(1.15, 0.4, -0.25);
    sculptureGroup.add(coralRing);

    // Aro fino amarillo (#FFCC5A) orbitando en sentido contrario
    const yellowRing = new THREE.Mesh(
      new THREE.TorusGeometry(1.45, 0.04, 20, 84),
      yellowRingMat
    );
    yellowRing.rotation.set(-0.7, 0.65, 0.4);
    sculptureGroup.add(yellowRing);

    // Núcleo geométrico facetado azul profundo (#0F4763)
    const coreMesh = new THREE.Mesh(
      new THREE.IcosahedronGeometry(0.82, 1),
      navyMat
    );
    sculptureGroup.add(coreMesh);

    // Dos esferas de cristal flotantes secundarias (profundidad)
    const orbLeft = new THREE.Mesh(new THREE.SphereGeometry(0.55, 32, 32), glassMaterial);
    orbLeft.position.set(-5.6, 1.5, -2.5);
    scene.add(orbLeft);

    const orbRight = new THREE.Mesh(new THREE.SphereGeometry(0.32, 24, 24), coralRingMat);
    orbRight.position.set(4.8, -1.3, 1.2);
    scene.add(orbRight);

    // 6. Coreografía de cámara y escultura con GSAP ScrollTrigger
    const animState = {
      camX: 0,
      camY: 1.2,
      camZ: 9.2,
      sculptX: isMobile ? 0 : 2.4,
      sculptY: 0.2,
      sculptZ: -0.8,
      sculptScale: isMobile ? 0.72 : 1.0,
      rotOffsetY: 0,
    };

    const masterTl = gsap.timeline({
      scrollTrigger: {
        trigger: '#pruebaweb-scroll-root',
        start: 'top top',
        end: 'bottom bottom',
        scrub: 1.2,
      },
    });

    masterTl
      .to(
        animState,
        {
          camX: -1.1,
          camY: 0.6,
          camZ: 8.2,
          sculptX: isMobile ? 0 : -2.3,
          sculptY: 0.4,
          sculptZ: -1.4,
          rotOffsetY: 1.6,
          duration: 1,
          ease: 'power1.inOut',
        },
        0
      )
      .to(
        animState,
        {
          camX: 0.8,
          camY: 1.8,
          camZ: 10.6,
          sculptX: isMobile ? 0 : 1.8,
          sculptY: -0.3,
          sculptZ: -2.2,
          rotOffsetY: 3.4,
          duration: 1.2,
          ease: 'power1.inOut',
        },
        1
      );

    // 7. Paralaje suave con el puntero
    const pointer = { x: 0, y: 0 };
    const handlePointerMove = (e: PointerEvent) => {
      if (isMobile) return;
      pointer.x = (e.clientX / window.innerWidth - 0.5) * 2;
      pointer.y = (e.clientY / window.innerHeight - 0.5) * 2;
    };
    window.addEventListener('pointermove', handlePointerMove, { passive: true });

    const handleResize = () => {
      const mobileNow = window.innerWidth < 768;
      camera.fov = mobileNow ? 52 : 42;
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, mobileNow ? 1.25 : 1.75));
    };
    window.addEventListener('resize', handleResize);

    // 8. Loop principal
    let rafId = 0;
    const clock = new THREE.Clock();

    const animate = () => {
      rafId = requestAnimationFrame(animate);
      if (document.hidden) return;

      const t = clock.getElapsedTime();
      const motion = prefersReducedMotion ? 0 : 1;

      camera.position.x = animState.camX + pointer.x * 0.55 * motion;
      camera.position.y = animState.camY - pointer.y * 0.35 * motion;
      camera.position.z = animState.camZ;
      camera.lookAt(0, 0, -1.2);

      // Escultura 3D de vidrio
      sculptureGroup.position.set(
        animState.sculptX,
        animState.sculptY + Math.sin(t * 0.8) * 0.16 * motion,
        animState.sculptZ
      );
      sculptureGroup.scale.setScalar(animState.sculptScale);
      sculptureGroup.rotation.y = animState.rotOffsetY + t * 0.14 * motion;

      mainTorus.rotation.x = 0.55 + Math.sin(t * 0.45) * 0.18 * motion;
      coralRing.rotation.z = -0.25 + t * 0.22 * motion;
      yellowRing.rotation.x = -0.7 - t * 0.28 * motion;
      coreMesh.rotation.y = -t * 0.35 * motion;
      coreMesh.rotation.x = t * 0.2 * motion;

      orbLeft.position.y = 1.5 + Math.sin(t * 0.7 + 1.2) * 0.28 * motion;
      orbRight.position.y = -1.3 + Math.cos(t * 0.9) * 0.22 * motion;

      // Ondulación suave de la superficie 3D
      if (motion > 0) {
        const pos = waveGeo.attributes.position as THREE.BufferAttribute;
        for (let i = 0; i < pos.count; i++) {
          const x = pos.getX(i);
          const z = pos.getZ(i);
          const y =
            Math.sin(x * 0.35 + t * 0.7) * 0.38 +
            Math.cos(z * 0.4 + t * 0.55) * 0.32;
          pos.setY(i, waveBaseZ[i] + y);
        }
        pos.needsUpdate = true;
      }

      renderer.render(scene, camera);
    };

    animate();

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('resize', handleResize);
      masterTl.scrollTrigger?.kill();
      masterTl.kill();
      waveGeo.dispose();
      waveMat.dispose();
      glassMaterial.dispose();
      coralRingMat.dispose();
      yellowRingMat.dispose();
      navyMat.dispose();
      envTexture.dispose();
      pmrem.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === mount) {
        mount.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div
      ref={mountRef}
      aria-hidden="true"
      className="fixed inset-0 z-0 pointer-events-none"
    />
  );
}
