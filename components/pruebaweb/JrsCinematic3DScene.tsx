'use client';

import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

interface SceneHudState {
  stage: number;
  label: string;
  progress: number;
}

const STAGE_LABELS = [
  '01 · Despegue Miami Hub',
  '02 · Transporte Aéreo',
  '03 · Contenedor Marítimo',
  '04 · Entrega Costa Rica',
];

function createCargoPlaneModel(): THREE.Group {
  const plane = new THREE.Group();

  const whiteMat = new THREE.MeshStandardMaterial({
    color: 0xf4f7fa,
    roughness: 0.28,
    metalness: 0.35,
  });
  const navyMat = new THREE.MeshStandardMaterial({
    color: 0x0f4763,
    roughness: 0.32,
    metalness: 0.45,
  });
  const coralMat = new THREE.MeshStandardMaterial({
    color: 0xff5062,
    roughness: 0.3,
    metalness: 0.25,
  });
  const yellowMat = new THREE.MeshStandardMaterial({
    color: 0xffcc5a,
    roughness: 0.3,
    metalness: 0.3,
  });
  const darkMetalMat = new THREE.MeshStandardMaterial({
    color: 0x16242e,
    roughness: 0.35,
    metalness: 0.85,
  });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0x091620,
    roughness: 0.08,
    metalness: 0.95,
  });

  // Fuselaje principal
  const bodyGeo = new THREE.CylinderGeometry(0.56, 0.56, 5.2, 28);
  bodyGeo.rotateZ(Math.PI / 2);
  const body = new THREE.Mesh(bodyGeo, whiteMat);
  body.castShadow = true;
  body.receiveShadow = true;
  plane.add(body);

  // Franja inferior azul corporativo #0F4763
  const bellyGeo = new THREE.CylinderGeometry(0.57, 0.57, 4.9, 24, 1, false, Math.PI * 0.6, Math.PI * 0.8);
  bellyGeo.rotateZ(Math.PI / 2);
  const belly = new THREE.Mesh(bellyGeo, navyMat);
  plane.add(belly);

  // Franja lateral coral #FF5062
  const stripeGeo = new THREE.BoxGeometry(4.9, 0.11, 1.15);
  const stripe = new THREE.Mesh(stripeGeo, coralMat);
  stripe.position.y = -0.05;
  plane.add(stripe);

  // Nariz aerodinámica
  const noseGeo = new THREE.SphereGeometry(0.56, 24, 16);
  noseGeo.scale(1.85, 0.96, 0.96);
  const nose = new THREE.Mesh(noseGeo, whiteMat);
  nose.position.set(2.6, -0.02, 0);
  nose.castShadow = true;
  plane.add(nose);

  // Parabrisas de cabina
  const cockpitGeo = new THREE.BoxGeometry(0.68, 0.24, 0.72);
  const cockpit = new THREE.Mesh(cockpitGeo, glassMat);
  cockpit.position.set(2.58, 0.25, 0);
  cockpit.rotation.z = -0.25;
  plane.add(cockpit);

  // Cono trasero
  const tailConeGeo = new THREE.ConeGeometry(0.56, 1.9, 24);
  tailConeGeo.rotateZ(Math.PI / 2);
  const tailCone = new THREE.Mesh(tailConeGeo, navyMat);
  tailCone.position.set(-3.55, 0.08, 0);
  tailCone.castShadow = true;
  plane.add(tailCone);

  // Alas principales en flecha
  const wingShape = new THREE.Shape();
  wingShape.moveTo(0.8, 0);
  wingShape.lineTo(-0.9, 0);
  wingShape.lineTo(-2.1, 3.6);
  wingShape.lineTo(-1.35, 3.6);
  wingShape.closePath();

  const wingGeo = new THREE.ExtrudeGeometry(wingShape, {
    depth: 0.1,
    bevelEnabled: true,
    bevelThickness: 0.03,
    bevelSize: 0.03,
    bevelSegments: 2,
  });
  wingGeo.rotateX(Math.PI / 2);

  const rightWing = new THREE.Mesh(wingGeo, whiteMat);
  rightWing.position.set(0.35, -0.1, 0.35);
  rightWing.castShadow = true;
  rightWing.receiveShadow = true;
  plane.add(rightWing);

  const leftWing = rightWing.clone();
  leftWing.scale.z = -1;
  leftWing.position.set(0.35, -0.1, -0.35);
  plane.add(leftWing);

  // Winglets coral #FF5062
  const wingletGeo = new THREE.BoxGeometry(0.55, 0.52, 0.07);
  const wingletR = new THREE.Mesh(wingletGeo, coralMat);
  wingletR.position.set(-1.35, 0.12, 3.92);
  wingletR.rotation.x = 0.22;
  plane.add(wingletR);

  const wingletL = wingletR.clone();
  wingletL.position.z = -3.92;
  wingletL.rotation.x = -0.22;
  plane.add(wingletL);

  // Aleta vertical trasera (#0F4763 + acento #FFCC5A)
  const finShape = new THREE.Shape();
  finShape.moveTo(0, 0);
  finShape.lineTo(-1.35, 0);
  finShape.lineTo(-2.05, 1.65);
  finShape.lineTo(-1.15, 1.65);
  finShape.closePath();

  const finGeo = new THREE.ExtrudeGeometry(finShape, {
    depth: 0.12,
    bevelEnabled: true,
    bevelThickness: 0.02,
    bevelSize: 0.02,
    bevelSegments: 2,
  });
  const fin = new THREE.Mesh(finGeo, navyMat);
  fin.position.set(-2.25, 0.35, -0.06);
  fin.castShadow = true;
  plane.add(fin);

  const finAccent = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.18, 0.15), yellowMat);
  finAccent.position.set(-3.4, 1.4, 0);
  finAccent.rotation.z = 0.55;
  plane.add(finAccent);

  // Estabilizadores horizontales traseros
  const stabGeo = new THREE.BoxGeometry(0.95, 0.08, 2.5);
  const stab = new THREE.Mesh(stabGeo, whiteMat);
  stab.position.set(-3.4, 0.22, 0);
  stab.castShadow = true;
  plane.add(stab);

  // 2 Turbinas bajo las alas
  [-1.55, 1.55].forEach(zPos => {
    const engineGroup = new THREE.Group();
    const nacelleGeo = new THREE.CylinderGeometry(0.32, 0.27, 1.25, 20);
    nacelleGeo.rotateZ(Math.PI / 2);
    const nacelle = new THREE.Mesh(nacelleGeo, darkMetalMat);
    nacelle.castShadow = true;
    engineGroup.add(nacelle);

    const ringGeo = new THREE.TorusGeometry(0.31, 0.04, 10, 22);
    ringGeo.rotateY(Math.PI / 2);
    const ring = new THREE.Mesh(ringGeo, yellowMat);
    ring.position.x = 0.6;
    engineGroup.add(ring);

    const glowGeo = new THREE.CircleGeometry(0.22, 16);
    glowGeo.rotateY(-Math.PI / 2);
    const glowMat = new THREE.MeshBasicMaterial({ color: 0xffcc5a });
    const glow = new THREE.Mesh(glowGeo, glowMat);
    glow.position.x = -0.63;
    engineGroup.add(glow);

    engineGroup.position.set(0.15, -0.48, zPos);
    plane.add(engineGroup);
  });

  // Luces de navegación en puntas de ala
  const navRed = new THREE.Mesh(
    new THREE.SphereGeometry(0.065, 10, 10),
    new THREE.MeshBasicMaterial({ color: 0xff5062 })
  );
  navRed.position.set(-1.35, 0.35, -3.95);
  plane.add(navRed);

  const navGreen = new THREE.Mesh(
    new THREE.SphereGeometry(0.065, 10, 10),
    new THREE.MeshBasicMaterial({ color: 0x34d399 })
  );
  navGreen.position.set(-1.35, 0.35, 3.95);
  plane.add(navGreen);

  return plane;
}

function createPackageBox(scale = 1): THREE.Group {
  const box = new THREE.Group();
  const kraftMat = new THREE.MeshStandardMaterial({
    color: 0xc9965c,
    roughness: 0.78,
    metalness: 0.05,
  });
  const tapeMat = new THREE.MeshStandardMaterial({
    color: 0xffcc5a,
    roughness: 0.35,
    metalness: 0.15,
  });
  const labelMat = new THREE.MeshStandardMaterial({
    color: 0xff5062,
    roughness: 0.4,
    metalness: 0.1,
  });

  const mainMesh = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.45, 0.55), kraftMat);
  mainMesh.castShadow = true;
  mainMesh.receiveShadow = true;
  box.add(mainMesh);

  const tape = new THREE.Mesh(new THREE.BoxGeometry(0.57, 0.03, 0.12), tapeMat);
  tape.position.y = 0.22;
  box.add(tape);

  const label = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.12, 0.57), labelMat);
  label.position.set(0.1, 0.04, 0);
  box.add(label);

  box.scale.setScalar(scale);
  return box;
}

function createShippingContainerModel(): {
  group: THREE.Group;
  leftDoorPivot: THREE.Group;
  rightDoorPivot: THREE.Group;
} {
  const group = new THREE.Group();

  const steelBlueMat = new THREE.MeshStandardMaterial({
    color: 0x0f4763,
    roughness: 0.42,
    metalness: 0.65,
  });
  const darkInteriorMat = new THREE.MeshStandardMaterial({
    color: 0x091924,
    roughness: 0.75,
    metalness: 0.3,
  });
  const coralAccentMat = new THREE.MeshStandardMaterial({
    color: 0xff5062,
    roughness: 0.35,
    metalness: 0.35,
  });
  const yellowCornerMat = new THREE.MeshStandardMaterial({
    color: 0xffcc5a,
    roughness: 0.35,
    metalness: 0.55,
  });
  const barMetalMat = new THREE.MeshStandardMaterial({
    color: 0xdbe5ee,
    roughness: 0.25,
    metalness: 0.9,
  });

  const length = 4.6;
  const height = 1.95;
  const width = 1.85;
  const wallT = 0.09;

  // Piso, techo, pared trasera y 2 laterales (hueco al frente +X para que las puertas se abran)
  const floor = new THREE.Mesh(new THREE.BoxGeometry(length, wallT, width), darkInteriorMat);
  floor.position.y = -height / 2 + wallT / 2;
  floor.receiveShadow = true;
  floor.castShadow = true;
  group.add(floor);

  const roof = new THREE.Mesh(new THREE.BoxGeometry(length, wallT, width), steelBlueMat);
  roof.position.y = height / 2 - wallT / 2;
  roof.castShadow = true;
  group.add(roof);

  const backWall = new THREE.Mesh(new THREE.BoxGeometry(wallT, height, width), steelBlueMat);
  backWall.position.x = -length / 2 + wallT / 2;
  backWall.castShadow = true;
  group.add(backWall);

  const sideRight = new THREE.Mesh(new THREE.BoxGeometry(length, height, wallT), steelBlueMat);
  sideRight.position.z = width / 2 - wallT / 2;
  sideRight.castShadow = true;
  sideRight.receiveShadow = true;
  group.add(sideRight);

  const sideLeft = sideRight.clone();
  sideLeft.position.z = -width / 2 + wallT / 2;
  group.add(sideLeft);

  // Nervaduras metálicas corrugadas en ambos costados
  const ribGeo = new THREE.BoxGeometry(0.11, height - 0.24, 0.06);
  for (let i = -7; i <= 7; i++) {
    const x = i * 0.28;
    const ribR = new THREE.Mesh(ribGeo, steelBlueMat);
    ribR.position.set(x, 0, width / 2 + 0.02);
    ribR.castShadow = true;
    group.add(ribR);

    const ribL = ribR.clone();
    ribL.position.z = -width / 2 - 0.02;
    group.add(ribL);
  }

  // Franja corporativa coral en los laterales
  const brandStripeGeo = new THREE.BoxGeometry(length - 0.35, 0.22, 0.08);
  const stripeR = new THREE.Mesh(brandStripeGeo, coralAccentMat);
  stripeR.position.set(0, 0.15, width / 2 + 0.035);
  group.add(stripeR);

  const stripeL = stripeR.clone();
  stripeL.position.z = -width / 2 - 0.035;
  group.add(stripeL);

  // 8 Esquineros ISO amarillos #FFCC5A
  const cornerGeo = new THREE.BoxGeometry(0.22, 0.22, 0.22);
  [-length / 2, length / 2].forEach(cx => {
    [-height / 2, height / 2].forEach(cy => {
      [-width / 2, width / 2].forEach(cz => {
        const corner = new THREE.Mesh(cornerGeo, yellowCornerMat);
        corner.position.set(cx, cy, cz);
        group.add(corner);
      });
    });
  });

  // Paquetes interiores ya estibados (visibles al abrir las puertas)
  const innerCoords = [
    [-1.2, -0.58, -0.35],
    [-1.2, -0.58, 0.32],
    [-1.2, -0.08, -0.15],
    [-0.45, -0.58, -0.32],
    [-0.45, -0.58, 0.32],
    [-0.45, -0.1, 0.1],
    [0.35, -0.58, -0.25],
    [0.35, -0.58, 0.35],
    [1.05, -0.58, -0.2],
  ];
  innerCoords.forEach(([px, py, pz], i) => {
    const p = createPackageBox(0.92 + (i % 3) * 0.08);
    p.position.set(px, py, pz);
    p.rotation.y = (i % 4) * 0.18;
    group.add(p);
  });

  // Luz cálida interior del contenedor
  const innerLight = new THREE.PointLight(0xffcc5a, 3.2, 5.5);
  innerLight.position.set(0.9, 0.45, 0);
  group.add(innerLight);

  // Puertas traseras dobles articuladas en +X
  const doorW = width / 2 - 0.05;
  const doorH = height - 0.14;

  const leftDoorPivot = new THREE.Group();
  leftDoorPivot.position.set(length / 2, 0, -width / 2 + 0.04);
  const leftDoorMesh = new THREE.Mesh(new THREE.BoxGeometry(0.09, doorH, doorW), steelBlueMat);
  leftDoorMesh.position.set(0, 0, doorW / 2);
  leftDoorMesh.castShadow = true;
  leftDoorPivot.add(leftDoorMesh);

  const leftBar = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, doorH - 0.12, 8), barMetalMat);
  leftBar.position.set(0.06, 0, doorW * 0.72);
  leftDoorPivot.add(leftBar);
  group.add(leftDoorPivot);

  const rightDoorPivot = new THREE.Group();
  rightDoorPivot.position.set(length / 2, 0, width / 2 - 0.04);
  const rightDoorMesh = new THREE.Mesh(new THREE.BoxGeometry(0.09, doorH, doorW), steelBlueMat);
  rightDoorMesh.position.set(0, 0, -doorW / 2);
  rightDoorMesh.castShadow = true;
  rightDoorPivot.add(rightDoorMesh);

  const rightBar = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, doorH - 0.12, 8), barMetalMat);
  rightBar.position.set(0.06, 0, -doorW * 0.72);
  rightDoorPivot.add(rightBar);
  group.add(rightDoorPivot);

  return { group, leftDoorPivot, rightDoorPivot };
}

export default function JrsCinematic3DScene() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [hud, setHud] = useState<SceneHudState>({
    stage: 0,
    label: STAGE_LABELS[0],
    progress: 0,
  });

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;

    const isMobile = window.innerWidth < 768;
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    // 1. Escena, cámara y renderer WebGL cinematográfico
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x04131d);
    scene.fog = new THREE.FogExp2(0x04131d, 0.032);

    const camera = new THREE.PerspectiveCamera(
      isMobile ? 54 : 44,
      window.innerWidth / window.innerHeight,
      0.1,
      120
    );
    camera.position.set(6.5, 3.2, 9.2);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isMobile,
      powerPreference: 'high-performance',
      alpha: false,
    });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobile ? 1.25 : 1.75));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.18;
    mount.appendChild(renderer.domElement);

    // 2. Iluminación realista de 3 puntos + reflejos corporativos
    const hemiLight = new THREE.HemisphereLight(0x88c9ea, 0x061926, 0.85);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff4df, 2.3);
    keyLight.position.set(10, 14, 9);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.width = isMobile ? 512 : 1024;
    keyLight.shadow.mapSize.height = isMobile ? 512 : 1024;
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 45;
    keyLight.shadow.camera.left = -14;
    keyLight.shadow.camera.right = 14;
    keyLight.shadow.camera.top = 14;
    keyLight.shadow.camera.bottom = -14;
    scene.add(keyLight);

    // Rim light coral #FF5062
    const coralRim = new THREE.PointLight(0xff5062, 6.5, 22);
    coralRim.position.set(-7, 4.5, -5);
    scene.add(coralRim);

    // Accent light amarillo #FFCC5A
    const yellowRim = new THREE.PointLight(0xffcc5a, 5.5, 22);
    yellowRim.position.set(7, 2.5, -6);
    scene.add(yellowRim);

    // Fill azul #0F4763
    const blueFill = new THREE.PointLight(0x1f82b5, 4.5, 26);
    blueFill.position.set(0, 5, 10);
    scene.add(blueFill);

    // 3. Pista / suelo logístico con grid sutil y sombras
    const floorGeo = new THREE.PlaneGeometry(90, 90);
    const floorMat = new THREE.MeshStandardMaterial({
      color: 0x051722,
      roughness: 0.72,
      metalness: 0.25,
    });
    const floorMesh = new THREE.Mesh(floorGeo, floorMat);
    floorMesh.rotation.x = -Math.PI / 2;
    floorMesh.position.y = -2.2;
    floorMesh.receiveShadow = true;
    scene.add(floorMesh);

    const grid = new THREE.GridHelper(60, 42, 0x0f4763, 0x092434);
    grid.position.y = -2.18;
    scene.add(grid);

    // 4. Modelos 3D principales (Avión + Contenedor + Paquetes + Partículas)
    const planeContainer = new THREE.Group();
    const proceduralPlane = createCargoPlaneModel();
    planeContainer.add(proceduralPlane);
    planeContainer.position.set(-1.2, 0.35, 0.5);
    planeContainer.rotation.set(0.04, -0.35, 0.14);
    scene.add(planeContainer);

    const {
      group: maritimeContainer,
      leftDoorPivot,
      rightDoorPivot,
    } = createShippingContainerModel();
    maritimeContainer.position.set(1.5, -1.18, -11.5);
    maritimeContainer.rotation.y = -0.55;
    scene.add(maritimeContainer);

    // Carga progresiva opcional de modelos GLB/GLTF externos si existen en /public/models/
    const loader = new GLTFLoader();
    loader.load(
      '/models/cargo-plane.glb',
      gltf => {
        gltf.scene.traverse(obj => {
          if ((obj as THREE.Mesh).isMesh) {
            obj.castShadow = true;
            obj.receiveShadow = true;
          }
        });
        gltf.scene.scale.setScalar(1.2);
        planeContainer.remove(proceduralPlane);
        planeContainer.add(gltf.scene);
      },
      undefined,
      () => {
        // Fallback procedural ya activo y visible sin errores
      }
    );

    loader.load(
      '/models/shipping-container.glb',
      gltf => {
        gltf.scene.traverse(obj => {
          if ((obj as THREE.Mesh).isMesh) {
            obj.castShadow = true;
            obj.receiveShadow = true;
          }
        });
        gltf.scene.scale.setScalar(1.1);
        maritimeContainer.add(gltf.scene);
      },
      undefined,
      () => {
        // Fallback procedural ya activo
      }
    );

    // 5. Flujo animado de paquetes desplazándose desde bodega hacia los transportes
    const movingPackages: { mesh: THREE.Group; offset: number; speed: number }[] = [];
    const pkgCount = isMobile ? 6 : 10;
    for (let i = 0; i < pkgCount; i++) {
      const p = createPackageBox(0.68 + (i % 3) * 0.12);
      scene.add(p);
      movingPackages.push({
        mesh: p,
        offset: i / pkgCount,
        speed: 0.13 + (i % 3) * 0.02,
      });
    }

    // 6. Partículas atmosféricas sutiles
    const particleCount = isMobile ? 160 : 380;
    const pPositions = new Float32Array(particleCount * 3);
    const pColors = new Float32Array(particleCount * 3);
    const palette = [
      new THREE.Color(0x38bdf8),
      new THREE.Color(0xffcc5a),
      new THREE.Color(0xff5062),
    ];
    for (let i = 0; i < particleCount; i++) {
      pPositions[i * 3] = (Math.random() - 0.5) * 34;
      pPositions[i * 3 + 1] = Math.random() * 14 - 2;
      pPositions[i * 3 + 2] = (Math.random() - 0.5) * 34 - 4;
      const c = palette[i % palette.length];
      pColors[i * 3] = c.r;
      pColors[i * 3 + 1] = c.g;
      pColors[i * 3 + 2] = c.b;
    }
    const particleGeo = new THREE.BufferGeometry();
    particleGeo.setAttribute('position', new THREE.BufferAttribute(pPositions, 3));
    particleGeo.setAttribute('color', new THREE.BufferAttribute(pColors, 3));
    const particleMat = new THREE.PointsMaterial({
      size: isMobile ? 0.09 : 0.075,
      vertexColors: true,
      transparent: true,
      opacity: 0.65,
      depthWrite: false,
    });
    const particles = new THREE.Points(particleGeo, particleMat);
    scene.add(particles);

    // 7. Estado controlado por GSAP ScrollTrigger
    const animState = {
      camX: 6.2,
      camY: 2.8,
      camZ: 8.8,
      lookX: 0,
      lookY: 0.2,
      lookZ: 0,
      planeX: -1.4,
      planeY: 0.35,
      planeZ: 0.6,
      planeRotZ: 0.12,
      planeRotY: -0.35,
      containerY: -1.18,
      containerZ: -11.5,
      containerRotY: -0.55,
      doorOpen: 0,
      scrollProgress: 0,
      modeBlend: 0, // 0 = aéreo, 1 = marítimo
    };

    const masterTl = gsap.timeline({
      scrollTrigger: {
        trigger: '#pruebaweb-scroll-root',
        start: 'top top',
        end: 'bottom bottom',
        scrub: 1.15,
        onUpdate: self => {
          animState.scrollProgress = self.progress;
          const idx = Math.min(3, Math.floor(self.progress * 3.99));
          setHud(prev =>
            prev.stage === idx && Math.abs(prev.progress - self.progress) < 0.02
              ? prev
              : { stage: idx, label: STAGE_LABELS[idx], progress: self.progress }
          );
        },
      },
    });

    // Fase 1 -> 2: Despegue y vuelo panorámico del avión de carga
    masterTl
      .to(
        animState,
        {
          camX: 3.4,
          camY: 2.2,
          camZ: 7.4,
          lookX: 0.8,
          lookY: 0.8,
          lookZ: -0.5,
          planeX: 1.4,
          planeY: 1.35,
          planeZ: -0.4,
          planeRotZ: 0.24,
          planeRotY: -0.15,
          modeBlend: 0.15,
          duration: 1,
          ease: 'power2.inOut',
        },
        0
      )
      // Fase 2 -> 3: Transición fluida al Contenedor Marítimo girando y abriendo puertas
      .to(
        animState,
        {
          camX: 5.4,
          camY: 1.1,
          camZ: -5.2,
          lookX: 0.6,
          lookY: -0.8,
          lookZ: -10.8,
          planeX: 9.5,
          planeY: 5.5,
          planeZ: -4.5,
          planeRotZ: 0.34,
          containerZ: -10.5,
          containerRotY: -0.85,
          doorOpen: 1.95, // ~112 grados de apertura
          modeBlend: 1,
          duration: 1.2,
          ease: 'power2.inOut',
        },
        1
      )
      // Fase 3 -> 4: Plano orbital limpio para Rastreo, Cotizador y Contacto
      .to(
        animState,
        {
          camX: -4.5,
          camY: 4.4,
          camZ: -2.2,
          lookX: 0.5,
          lookY: -0.5,
          lookZ: -9.5,
          containerRotY: 0.45,
          doorOpen: 1.35,
          planeX: -2.2,
          planeY: 3.4,
          planeZ: -13.5,
          planeRotY: 0.4,
          planeRotZ: -0.1,
          modeBlend: 0.5,
          duration: 1.4,
          ease: 'power1.inOut',
        },
        2.2
      );

    // 8. Paralaje suave con el puntero
    const pointer = { x: 0, y: 0 };
    const handlePointerMove = (e: PointerEvent) => {
      if (isMobile) return;
      pointer.x = (e.clientX / window.innerWidth - 0.5) * 2;
      pointer.y = (e.clientY / window.innerHeight - 0.5) * 2;
    };
    window.addEventListener('pointermove', handlePointerMove, { passive: true });

    const handleResize = () => {
      const mobileNow = window.innerWidth < 768;
      camera.fov = mobileNow ? 54 : 44;
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, mobileNow ? 1.25 : 1.75));
    };
    window.addEventListener('resize', handleResize);

    // 9. Loop principal optimizado (se pausa en pestaña oculta)
    let rafId = 0;
    const clock = new THREE.Clock();
    const lookTarget = new THREE.Vector3();

    const animate = () => {
      rafId = requestAnimationFrame(animate);
      if (document.hidden) return;

      const t = clock.getElapsedTime();
      const motionFactor = prefersReducedMotion ? 0 : 1;

      // Cámara sincronizada con scroll + paralaje sutil
      camera.position.x = animState.camX + pointer.x * 0.45 * motionFactor;
      camera.position.y = animState.camY - pointer.y * 0.3 * motionFactor;
      camera.position.z = animState.camZ;
      lookTarget.set(animState.lookX, animState.lookY, animState.lookZ);
      camera.lookAt(lookTarget);

      // Avión con leve sustentación en vuelo
      planeContainer.position.set(
        animState.planeX,
        animState.planeY + Math.sin(t * 1.6) * 0.14 * motionFactor,
        animState.planeZ
      );
      planeContainer.rotation.set(
        Math.sin(t * 1.1) * 0.04 * motionFactor,
        animState.planeRotY,
        animState.planeRotZ + Math.cos(t * 1.3) * 0.03 * motionFactor
      );

      // Contenedor marítimo + puertas articuladas
      maritimeContainer.position.y = animState.containerY;
      maritimeContainer.position.z = animState.containerZ;
      maritimeContainer.rotation.y = animState.containerRotY + Math.sin(t * 0.45) * 0.06 * motionFactor;
      leftDoorPivot.rotation.y = -animState.doorOpen;
      rightDoorPivot.rotation.y = animState.doorOpen;

      // Desplazamiento continuo de paquetes desde la bodega hacia el transporte activo
      movingPackages.forEach(item => {
        const prog = ((t * item.speed + item.offset) % 1);
        if (animState.modeBlend < 0.55) {
          // Ruta hacia el avión de carga
          const startX = -5.8;
          const startY = -1.85;
          const startZ = 2.8;
          const endX = animState.planeX - 0.4;
          const endY = animState.planeY - 0.15;
          const endZ = animState.planeZ;
          item.mesh.position.set(
            THREE.MathUtils.lerp(startX, endX, prog),
            THREE.MathUtils.lerp(startY, endY, prog) + Math.sin(prog * Math.PI) * 0.9,
            THREE.MathUtils.lerp(startZ, endZ, prog)
          );
        } else {
          // Ruta hacia el interior abierto del contenedor marítimo
          const startX = 6.2;
          const startY = -1.8;
          const startZ = -7.2;
          const endX = maritimeContainer.position.x + 1.1;
          const endY = maritimeContainer.position.y - 0.25;
          const endZ = maritimeContainer.position.z;
          item.mesh.position.set(
            THREE.MathUtils.lerp(startX, endX, prog),
            THREE.MathUtils.lerp(startY, endY, prog) + Math.sin(prog * Math.PI) * 0.55,
            THREE.MathUtils.lerp(startZ, endZ, prog)
          );
        }
        item.mesh.rotation.y = t * 0.9 + item.offset * 6;
        item.mesh.rotation.x = Math.sin(t + item.offset * 5) * 0.15;
        const fadeScale = Math.sin(prog * Math.PI);
        item.mesh.scale.setScalar(Math.max(0.01, fadeScale * 0.85));
      });

      particles.rotation.y = t * 0.025 * motionFactor;

      renderer.render(scene, camera);
    };

    animate();

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('resize', handleResize);
      masterTl.scrollTrigger?.kill();
      masterTl.kill();
      renderer.dispose();
      if (renderer.domElement.parentNode === mount) {
        mount.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <>
      <div
        ref={mountRef}
        aria-hidden="true"
        className="fixed inset-0 z-0 pointer-events-none"
      />
      {/* HUD discreto de escena 3D sincronizada al scroll */}
      <div className="fixed bottom-4 left-4 z-30 hidden sm:flex items-center gap-3 px-3.5 py-2 rounded-full bg-[#04131D]/80 backdrop-blur-md border border-white/15 shadow-lg pointer-events-none">
        <span className="w-2 h-2 rounded-full bg-[#FF5062] animate-pulse" />
        <span className="text-[11px] font-bold tracking-wide text-white">{hud.label}</span>
        <div className="w-16 h-1 rounded-full bg-white/15 overflow-hidden">
          <div
            className="h-full rounded-full bg-gradient-to-r from-[#FF5062] to-[#FFCC5A] transition-all duration-150"
            style={{ width: `${Math.round(hud.progress * 100)}%` }}
          />
        </div>
      </div>
    </>
  );
}
