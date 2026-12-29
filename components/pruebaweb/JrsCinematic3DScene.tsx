'use client';

import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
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

// Dimensiones del contenedor ISO (unidades de escena)
const CONT_L = 5.6;
const CONT_W = 1.6;
const CONT_H = 1.7;
const CONT_BASE_Y = -2.2 + CONT_H / 2 + 0.04;

/* ------------------------------------------------------------------ */
/* Utilidades de dibujo en canvas                                      */
/* ------------------------------------------------------------------ */

function roundRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function drawLogoContain(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  x: number,
  y: number,
  w: number,
  h: number
) {
  const ratio = Math.min(w / img.width, h / img.height);
  const dw = img.width * ratio;
  const dh = img.height * ratio;
  ctx.drawImage(img, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh);
}

function makeCanvas(w: number, h: number): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

function makeTexture(canvas: HTMLCanvasElement, maxAniso: number): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  tex.needsUpdate = true;
  return tex;
}

/* ------------------------------------------------------------------ */
/* Texturas de librea                                                  */
/* ------------------------------------------------------------------ */

// Mapa UV del fuselaje: u = a lo largo (cola 0 -> nariz 1), v = alrededor
// v=0 abajo, 0.25 lado -Z, 0.5 arriba, 0.75 lado +Z. En el canvas: y_px = (1 - v) * H.
function paintFuselageLivery(canvas: HTMLCanvasElement, logo: HTMLImageElement | null) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const W = canvas.width;
  const H = canvas.height;

  const base = ctx.createLinearGradient(0, 0, 0, H);
  base.addColorStop(0, '#dde5ec');
  base.addColorStop(0.25, '#f0f3f7');
  base.addColorStop(0.5, '#fbfcfd');
  base.addColorStop(0.75, '#f0f3f7');
  base.addColorStop(1, '#dde5ec');
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, W, H);

  // Vientre azul corporativo
  const bellyH = H * 0.17;
  ctx.fillStyle = '#0f4763';
  ctx.fillRect(0, 0, W, bellyH);
  ctx.fillRect(0, H - bellyH, W, bellyH);
  ctx.fillStyle = '#ffcc5a';
  ctx.fillRect(0, bellyH - 2, W, 5);
  ctx.fillRect(0, H - bellyH - 3, W, 5);

  // Líneas de paneles
  ctx.strokeStyle = 'rgba(15,71,99,0.11)';
  ctx.lineWidth = 2;
  for (let i = 1; i < 44; i++) {
    const x = (i / 44) * W;
    ctx.beginPath();
    ctx.moveTo(x, bellyH);
    ctx.lineTo(x, H - bellyH);
    ctx.stroke();
  }
  [0.31, 0.69].forEach(fy => {
    ctx.beginPath();
    ctx.moveTo(0, fy * H);
    ctx.lineTo(W, fy * H);
    ctx.stroke();
  });

  const drawSide = (side: 1 | -1) => {
    ctx.save();
    if (side === 1) {
      ctx.translate(0, H * 0.25);
      ctx.scale(1, -1);
    } else {
      ctx.translate(W, H * 0.75);
      ctx.scale(-1, 1);
    }
    const ax = (f: number) => (side === 1 ? f * W : (1 - f) * W);

    // Franja (cheatline) coral + amarilla que sube hacia la cola
    const lineY = (f: number) =>
      H * 0.1 - Math.pow(Math.max(0, (0.32 - f) / 0.2), 2) * H * 0.2;
    const strokePath = (offset: number, width: number, color: string) => {
      ctx.beginPath();
      for (let k = 0; k <= 60; k++) {
        const f = 0.1 + (0.88 * k) / 60;
        const x = ax(f);
        const y = lineY(f) + offset;
        if (k === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.lineWidth = width;
      ctx.strokeStyle = color;
      ctx.lineCap = 'butt';
      ctx.lineJoin = 'round';
      ctx.stroke();
    };
    strokePath(0, H * 0.045, '#ff5062');
    strokePath(H * 0.05, H * 0.014, '#ffcc5a');

    // Bloque de marca: logo + texto
    const gx = (side === 1 ? 0.585 : 0.2) * W;
    const badge = 170;
    const by = -H * 0.055 - badge / 2;
    ctx.fillStyle = '#ffffff';
    roundRectPath(ctx, gx, by, badge, badge, 26);
    ctx.fill();
    ctx.lineWidth = 6;
    ctx.strokeStyle = '#0f4763';
    ctx.stroke();
    if (logo) {
      drawLogoContain(ctx, logo, gx + 14, by + 14, badge - 28, badge - 28);
    } else {
      ctx.fillStyle = '#0f4763';
      ctx.font = '900 54px "Arial Black", Arial, Helvetica, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('JRS', gx + badge / 2, by + badge / 2);
    }
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.font = '900 64px "Arial Black", Arial, Helvetica, sans-serif';
    ctx.fillStyle = '#0f4763';
    ctx.fillText('JRS', gx + badge + 22, by + badge * 0.5);
    ctx.fillStyle = '#ff5062';
    ctx.fillText('CARGO', gx + badge + 22, by + badge * 0.5 + 70);

    // Ventanas de cabina
    ctx.fillStyle = '#0a141c';
    for (let i = 0; i < 4; i++) {
      const wx = ax(0.868 + i * 0.019) - 11;
      roundRectPath(ctx, wx, -H * 0.095, 22, 30, 6);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.22)';
      ctx.fillRect(wx + 3, -H * 0.095 + 4, 6, 10);
      ctx.fillStyle = '#0a141c';
    }

    ctx.restore();
  };

  drawSide(1);
  drawSide(-1);

  // Parabrisas (parte superior de la nariz)
  const ws = ctx.createLinearGradient(0, H * 0.42, 0, H * 0.58);
  ws.addColorStop(0, '#0b1a24');
  ws.addColorStop(1, '#14303f');
  ctx.fillStyle = ws;
  roundRectPath(ctx, W * 0.9, H * 0.43, W * 0.055, H * 0.14, 14);
  ctx.fill();
}

function paintWingTexture(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const W = canvas.width;
  const H = canvas.height;
  // x = u (borde de ataque 0 -> borde de salida 1), y = (1 - t): raíz abajo, punta arriba
  const grad = ctx.createLinearGradient(0, 0, W, 0);
  grad.addColorStop(0, '#f6f8fb');
  grad.addColorStop(1, '#dfe6ed');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  const yOf = (t: number) => (1 - t) * H;

  ctx.strokeStyle = 'rgba(15,71,99,0.30)';
  ctx.lineWidth = 3;
  // Slats
  ctx.beginPath();
  ctx.moveTo(W * 0.1, yOf(0.08));
  ctx.lineTo(W * 0.1, yOf(0.93));
  ctx.stroke();
  // Flaps interiores
  [0.7, 0.86].forEach(u => {
    ctx.beginPath();
    ctx.moveTo(W * u, yOf(0.08));
    ctx.lineTo(W * u, yOf(0.5));
    ctx.stroke();
  });
  // Alerones
  ctx.beginPath();
  ctx.moveTo(W * 0.82, yOf(0.6));
  ctx.lineTo(W * 0.82, yOf(0.92));
  ctx.stroke();
  [0.08, 0.28, 0.5, 0.6, 0.76, 0.92].forEach(t => {
    ctx.beginPath();
    ctx.moveTo(t < 0.55 ? W * 0.7 : W * 0.82, yOf(t));
    ctx.lineTo(W, yOf(t));
    ctx.stroke();
  });

  // Franja coral de seguridad en el encastre
  ctx.fillStyle = 'rgba(255,80,98,0.9)';
  ctx.fillRect(W * 0.18, yOf(0.2), W * 0.06, 8);

  // Punta de ala azul corporativo
  ctx.fillStyle = '#0f4763';
  ctx.fillRect(0, 0, W, H * 0.06);
}

function paintFinLivery(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const W = canvas.width;
  const H = canvas.height;
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#1a6a91');
  g.addColorStop(1, '#0b3a53');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);

  ctx.fillStyle = '#ff5062';
  ctx.beginPath();
  ctx.moveTo(0, H * 0.6);
  ctx.lineTo(W, H * 0.16);
  ctx.lineTo(W, H * 0.34);
  ctx.lineTo(0, H * 0.8);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#ffcc5a';
  ctx.beginPath();
  ctx.moveTo(0, H * 0.84);
  ctx.lineTo(W, H * 0.39);
  ctx.lineTo(W, H * 0.44);
  ctx.lineTo(0, H * 0.9);
  ctx.closePath();
  ctx.fill();
}

function paintContainerSide(canvas: HTMLCanvasElement, logo: HTMLImageElement | null) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const W = canvas.width;
  const H = canvas.height;

  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#16607f');
  g.addColorStop(1, '#0c3a53');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);

  // Desgaste y rayones (pseudoaleatorio determinista)
  let seed = 11;
  const rnd = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let i = 0; i < 280; i++) {
    const x = rnd() * W;
    const y = rnd() * H * 0.55;
    const len = 30 + rnd() * 220;
    ctx.fillStyle = 'rgba(20,12,6,' + (0.02 + rnd() * 0.05).toFixed(3) + ')';
    ctx.fillRect(x, y, 1.5 + rnd() * 2.5, len);
  }
  for (let i = 0; i < 120; i++) {
    const x = rnd() * W;
    const y = rnd() * H;
    ctx.strokeStyle = 'rgba(255,255,255,' + (0.03 + rnd() * 0.05).toFixed(3) + ')';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + 20 + rnd() * 60, y + (rnd() - 0.5) * 12);
    ctx.stroke();
  }

  // Banda inferior coral y amarilla
  ctx.fillStyle = '#ff5062';
  ctx.fillRect(0, H * 0.9, W, H * 0.045);
  ctx.fillStyle = '#ffcc5a';
  ctx.fillRect(0, H * 0.945, W, H * 0.012);

  // Marca
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.font = '900 200px "Arial Black", Arial, Helvetica, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText('JRS', W * 0.06, H * 0.42);
  const jrsW = ctx.measureText('JRS ').width;
  ctx.fillStyle = '#ffcc5a';
  ctx.fillText('CARGO', W * 0.06 + jrsW, H * 0.42);

  // Badge con el logo oficial
  const bx = W * 0.8;
  const bs = 300;
  const by = H * 0.42 - bs / 2;
  ctx.fillStyle = '#ffffff';
  roundRectPath(ctx, bx, by, bs, bs, 40);
  ctx.fill();
  if (logo) {
    drawLogoContain(ctx, logo, bx + 22, by + 22, bs - 44, bs - 44);
  } else {
    ctx.fillStyle = '#0f4763';
    ctx.textAlign = 'center';
    ctx.font = '900 90px "Arial Black", Arial, sans-serif';
    ctx.fillText('JRS', bx + bs / 2, by + bs / 2);
    ctx.textAlign = 'left';
  }

  // Códigos ISO
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  ctx.font = 'bold 50px "Courier New", monospace';
  ctx.fillText('JRSU 482016 4', W * 0.06, H * 0.78);
  ctx.font = 'bold 40px "Courier New", monospace';
  ctx.fillText('45G1', W * 0.45, H * 0.78);
  ctx.font = '600 30px Arial, sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.7)';
  ctx.fillText('MAX GROSS 30,480 KG  ·  TARE 3,800 KG', W * 0.6, H * 0.78);
}

function paintWoodFloor(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const W = canvas.width;
  const H = canvas.height;
  ctx.fillStyle = '#6b4a2e';
  ctx.fillRect(0, 0, W, H);
  const plank = H / 8;
  for (let i = 0; i < 8; i++) {
    const shade = 78 + ((i * 37) % 28);
    ctx.fillStyle = 'rgb(' + shade + ',' + Math.round(shade * 0.72) + ',' + Math.round(shade * 0.46) + ')';
    ctx.fillRect(0, i * plank, W, plank - 3);
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.fillRect(0, (i + 1) * plank - 3, W, 3);
  }
}

/* ------------------------------------------------------------------ */
/* Geometrías procedurales                                             */
/* ------------------------------------------------------------------ */

interface WingParams {
  span: number;
  rootChord: number;
  tipChord: number;
  sweep: number;
  slope: number;
  thickness: number;
  side: 1 | -1;
  stations?: number;
}

// Ala/estabilizador con perfil aerodinámico NACA, conicidad, flecha y diedro.
// El origen es el borde de ataque en la raíz; el ala crece hacia +Z (side=1) o -Z (side=-1)
// y la cuerda se extiende hacia -X.
function createWingGeometry(p: WingParams): THREE.BufferGeometry {
  const stations = p.stations || 10;
  const m = 14;
  const ring = m * 2;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  const naca = (u: number) =>
    5 *
    (0.2969 * Math.sqrt(u) -
      0.126 * u -
      0.3516 * u * u +
      0.2843 * u * u * u -
      0.1036 * u * u * u * u);

  for (let s = 0; s <= stations; s++) {
    const t = s / stations;
    const chord = p.rootChord + (p.tipChord - p.rootChord) * t;
    const xLE = -p.sweep * t;
    const yBase = p.slope * p.span * t;
    const z = p.side * p.span * t;
    for (let r = 0; r < ring; r++) {
      const isTop = r <= m;
      const j = isTop ? r : 2 * m - r;
      const u = (1 - Math.cos((Math.PI * j) / m)) / 2;
      const half = naca(u) * p.thickness * chord;
      positions.push(xLE - u * chord, yBase + (isTop ? half : -half), z);
      uvs.push(u, t);
    }
  }

  for (let s = 0; s < stations; s++) {
    for (let r = 0; r < ring; r++) {
      const a = s * ring + r;
      const b = s * ring + ((r + 1) % ring);
      const c = (s + 1) * ring + r;
      const d = (s + 1) * ring + ((r + 1) % ring);
      if (p.side === 1) {
        indices.push(a, b, c, b, d, c);
      } else {
        indices.push(a, c, b, b, c, d);
      }
    }
  }

  // Tapa de la punta
  const centerIndex = (stations + 1) * ring;
  positions.push(-p.sweep - 0.5 * p.tipChord, p.slope * p.span, p.side * p.span);
  uvs.push(0.5, 1);
  const lastBase = stations * ring;
  for (let r = 0; r < ring; r++) {
    const a = lastBase + r;
    const b = lastBase + ((r + 1) % ring);
    if (p.side === 1) {
      indices.push(centerIndex, a, b);
    } else {
      indices.push(centerIndex, b, a);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

const FUS_TAIL = -4.2;
const FUS_NOSE = 4.4;
const FUS_R = 0.64;

function fuselageRadius(x: number): number {
  if (x < -1.4) {
    const s = (x - FUS_TAIL) / (-1.4 - FUS_TAIL);
    return FUS_R * (0.07 + 0.93 * Math.pow(s, 0.85));
  }
  if (x <= 2.8) return FUS_R;
  const s2 = (x - 2.8) / (FUS_NOSE - 2.8);
  return FUS_R * Math.pow(Math.max(0, 1 - Math.pow(s2, 2.3)), 0.55);
}

function createFuselageGeometry(): THREE.BufferGeometry {
  const samples = 160;
  const pts: THREE.Vector2[] = [];
  for (let i = 0; i <= samples; i++) {
    const x = FUS_TAIL + ((FUS_NOSE - FUS_TAIL) * i) / samples;
    pts.push(new THREE.Vector2(Math.max(0.001, fuselageRadius(x)), x));
  }
  const geo = new THREE.LatheGeometry(pts, 72, Math.PI / 2, Math.PI * 2);
  // El eje del lathe (Y) pasa a ser el eje X (cola -> nariz)
  geo.rotateZ(-Math.PI / 2);

  // UV: u = a lo largo, v = alrededor
  const uv = geo.getAttribute('uv') as THREE.BufferAttribute;
  for (let i = 0; i < uv.count; i++) {
    const uu = uv.getX(i);
    const vv = uv.getY(i);
    uv.setXY(i, vv, uu);
  }
  uv.needsUpdate = true;

  // Cola ligeramente elevada (upsweep)
  const pos = geo.getAttribute('position') as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    if (x < -2.0) {
      const s = (-2.0 - x) / 2.2;
      pos.setY(i, pos.getY(i) + 0.3 * s * s);
    }
  }
  pos.needsUpdate = true;
  return geo;
}

function createCorrugatedGeometry(w: number, h: number, amp: number, pitch: number): THREE.BufferGeometry {
  const ridges = Math.max(2, Math.round(w / pitch));
  const segX = ridges * 8;
  const geo = new THREE.PlaneGeometry(w, h, segX, 1);
  const pos = geo.getAttribute('position') as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const phase = (x / w + 0.5) * ridges;
    const wave = Math.sin(phase * Math.PI * 2);
    const trap = Math.max(-1, Math.min(1, wave * 2.2));
    pos.setZ(i, trap * amp);
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

/* ------------------------------------------------------------------ */
/* Modelo: avión de carga                                              */
/* ------------------------------------------------------------------ */

interface PlaneRig {
  group: THREE.Group;
  fans: THREE.Group[];
  mainGear: { group: THREE.Group; side: 1 | -1 }[];
  noseGear: THREE.Group;
  strobes: THREE.Mesh[];
  beacons: THREE.Mesh[];
  repaint: (logo: HTMLImageElement | null) => void;
}

function createWheel(radius: number, width: number, tireMat: THREE.Material, hubMat: THREE.Material): THREE.Group {
  const g = new THREE.Group();
  const tire = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, width, 22), tireMat);
  tire.rotation.x = Math.PI / 2;
  tire.castShadow = true;
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.55, radius * 0.55, width * 1.05, 16), hubMat);
  hub.rotation.x = Math.PI / 2;
  g.add(tire);
  g.add(hub);
  return g;
}

function createMainGear(strutMat: THREE.Material, tireMat: THREE.Material, hubMat: THREE.Material): THREE.Group {
  const g = new THREE.Group();
  const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.6, 12), strutMat);
  strut.position.y = -0.3;
  strut.castShadow = true;
  g.add(strut);

  const link = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.22, 0.04), strutMat);
  link.position.set(0.07, -0.2, 0);
  g.add(link);

  const beam = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.05, 0.07), strutMat);
  beam.position.y = -0.62;
  g.add(beam);

  [-0.17, 0.17].forEach(x => {
    [-0.075, 0.075].forEach(z => {
      const w = createWheel(0.12, 0.09, tireMat, hubMat);
      w.position.set(x, -0.62, z);
      g.add(w);
    });
  });
  return g;
}

function createNoseGear(strutMat: THREE.Material, tireMat: THREE.Material, hubMat: THREE.Material): THREE.Group {
  const g = new THREE.Group();
  const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.04, 0.5, 12), strutMat);
  strut.position.y = -0.25;
  strut.castShadow = true;
  g.add(strut);
  [-0.07, 0.07].forEach(z => {
    const w = createWheel(0.1, 0.07, tireMat, hubMat);
    w.position.set(0, -0.52, z);
    g.add(w);
  });
  return g;
}

function createEngine(
  nacelleMat: THREE.Material,
  darkMat: THREE.Material,
  metalMat: THREE.Material,
  accentMat: THREE.Material
): { group: THREE.Group; fan: THREE.Group } {
  const group = new THREE.Group();

  const prof: THREE.Vector2[] = [
    new THREE.Vector2(0.2, -0.72),
    new THREE.Vector2(0.235, -0.6),
    new THREE.Vector2(0.285, -0.3),
    new THREE.Vector2(0.325, 0.05),
    new THREE.Vector2(0.335, 0.4),
    new THREE.Vector2(0.325, 0.62),
    new THREE.Vector2(0.3, 0.72),
    new THREE.Vector2(0.275, 0.73),
    new THREE.Vector2(0.262, 0.55),
    new THREE.Vector2(0.255, 0.2),
  ];
  const nacGeo = new THREE.LatheGeometry(prof, 44);
  nacGeo.rotateZ(-Math.PI / 2);
  const nac = new THREE.Mesh(nacGeo, nacelleMat);
  nac.castShadow = true;
  nac.receiveShadow = true;
  group.add(nac);

  // Fondo oscuro del ducto
  const backGeo = new THREE.CircleGeometry(0.26, 28);
  backGeo.rotateY(Math.PI / 2);
  const back = new THREE.Mesh(backGeo, darkMat);
  back.position.x = 0.18;
  group.add(back);

  // Ventilador con álabes
  const fan = new THREE.Group();
  fan.position.x = 0.32;
  const blades = 14;
  for (let k = 0; k < blades; k++) {
    const pivot = new THREE.Group();
    pivot.rotation.x = (k * Math.PI * 2) / blades;
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.2, 0.06), metalMat);
    blade.position.y = 0.15;
    blade.rotation.y = 0.55;
    pivot.add(blade);
    fan.add(pivot);
  }
  const spinnerGeo = new THREE.ConeGeometry(0.075, 0.16, 18);
  spinnerGeo.rotateZ(-Math.PI / 2);
  const spinner = new THREE.Mesh(spinnerGeo, metalMat);
  spinner.position.x = 0.06;
  fan.add(spinner);
  group.add(fan);

  // Tobera trasera
  const nozzleGeo = new THREE.ConeGeometry(0.12, 0.36, 18, 1, true);
  nozzleGeo.rotateZ(Math.PI / 2);
  const nozzle = new THREE.Mesh(nozzleGeo, darkMat);
  nozzle.position.x = -0.8;
  group.add(nozzle);

  // Aro de marca en el labio de entrada
  const ringGeo = new THREE.TorusGeometry(0.318, 0.012, 8, 40);
  ringGeo.rotateY(Math.PI / 2);
  const ring = new THREE.Mesh(ringGeo, accentMat);
  ring.position.x = 0.64;
  group.add(ring);

  return { group, fan };
}

function createCargoPlaneRig(maxAniso: number): PlaneRig {
  const group = new THREE.Group();

  // Texturas de librea
  const fusCanvas = makeCanvas(2048, 1024);
  paintFuselageLivery(fusCanvas, null);
  const fusTex = makeTexture(fusCanvas, maxAniso);

  const wingCanvas = makeCanvas(1024, 1024);
  paintWingTexture(wingCanvas);
  const wingTex = makeTexture(wingCanvas, maxAniso);

  const finCanvas = makeCanvas(512, 1024);
  paintFinLivery(finCanvas);
  const finTex = makeTexture(finCanvas, maxAniso);

  // Materiales PBR
  const fuselageMat = new THREE.MeshPhysicalMaterial({
    map: fusTex,
    color: 0xffffff,
    roughness: 0.34,
    metalness: 0.12,
    clearcoat: 0.6,
    clearcoatRoughness: 0.22,
  });
  const wingMat = new THREE.MeshStandardMaterial({
    map: wingTex,
    color: 0xffffff,
    roughness: 0.4,
    metalness: 0.22,
  });
  const finMat = new THREE.MeshPhysicalMaterial({
    map: finTex,
    color: 0xffffff,
    roughness: 0.34,
    metalness: 0.15,
    clearcoat: 0.5,
    clearcoatRoughness: 0.25,
  });
  const stabMat = new THREE.MeshStandardMaterial({ color: 0xeef2f6, roughness: 0.4, metalness: 0.2 });
  const coralMat = new THREE.MeshStandardMaterial({ color: 0xff5062, roughness: 0.3, metalness: 0.3 });
  const yellowMat = new THREE.MeshStandardMaterial({ color: 0xffcc5a, roughness: 0.3, metalness: 0.4 });
  const nacelleMat = new THREE.MeshStandardMaterial({
    color: 0xd9e1e8,
    roughness: 0.28,
    metalness: 0.6,
    side: THREE.DoubleSide,
  });
  const darkMat = new THREE.MeshStandardMaterial({
    color: 0x0b1118,
    roughness: 0.6,
    metalness: 0.5,
    side: THREE.DoubleSide,
  });
  const metalMat = new THREE.MeshStandardMaterial({ color: 0x8c99a5, roughness: 0.25, metalness: 0.95 });
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x121212, roughness: 0.9, metalness: 0.05 });
  const hubMat = new THREE.MeshStandardMaterial({ color: 0xc4ccd4, roughness: 0.3, metalness: 0.9 });
  const strutMat = new THREE.MeshStandardMaterial({ color: 0xaab4be, roughness: 0.3, metalness: 0.9 });

  // Fuselaje
  const fuselage = new THREE.Mesh(createFuselageGeometry(), fuselageMat);
  fuselage.castShadow = true;
  fuselage.receiveShadow = true;
  group.add(fuselage);

  // Alas
  const WING = { span: 4.4, rootChord: 2.2, tipChord: 0.62, sweep: 2.55, slope: 0.07, thickness: 0.115 };
  const WING_ROOT_LE = 0.6;
  const WING_ROOT_Y = -0.3;
  const wingLEx = (z: number) => WING_ROOT_LE - WING.sweep * (Math.abs(z) / WING.span);
  const wingY = (z: number) => WING_ROOT_Y + WING.slope * Math.abs(z);

  ([1, -1] as const).forEach(side => {
    const wing = new THREE.Mesh(
      createWingGeometry({ ...WING, side, stations: 14 }),
      wingMat
    );
    wing.position.set(WING_ROOT_LE, WING_ROOT_Y, 0);
    wing.castShadow = true;
    wing.receiveShadow = true;
    group.add(wing);

    // Winglet coral
    const winglet = new THREE.Mesh(
      createWingGeometry({
        span: 0.75,
        rootChord: 0.55,
        tipChord: 0.2,
        sweep: 0.38,
        slope: 0,
        thickness: 0.08,
        side: 1,
        stations: 4,
      }),
      coralMat
    );
    winglet.position.set(
      WING_ROOT_LE - WING.sweep - 0.08,
      WING_ROOT_Y + WING.slope * WING.span,
      side * WING.span
    );
    if (side === 1) {
      winglet.rotation.x = -Math.PI / 2 + 0.2;
    } else {
      winglet.rotation.x = Math.PI / 2 - 0.2;
    }
    winglet.castShadow = true;
    group.add(winglet);

    // Estabilizadores horizontales
    const stab = new THREE.Mesh(
      createWingGeometry({
        span: 1.75,
        rootChord: 1.15,
        tipChord: 0.5,
        sweep: 0.85,
        slope: 0.04,
        thickness: 0.09,
        side,
        stations: 8,
      }),
      stabMat
    );
    stab.position.set(-3.0, 0.16, 0);
    stab.castShadow = true;
    group.add(stab);

    // Carenados de rieles de flaps
    [0.2, 0.35, 0.5].forEach(tt => {
      const zz = side * WING.span * tt;
      const chord = WING.rootChord + (WING.tipChord - WING.rootChord) * tt;
      const fair = new THREE.Mesh(new THREE.SphereGeometry(0.5, 12, 8), stabMat);
      fair.scale.set(0.55, 0.07, 0.08);
      fair.position.set(wingLEx(zz) - chord * 0.92, wingY(zz) - 0.1, zz);
      group.add(fair);
    });
  });

  // Aleta vertical con librea
  const fin = new THREE.Mesh(
    createWingGeometry({
      span: 2.0,
      rootChord: 1.9,
      tipChord: 0.85,
      sweep: 1.25,
      slope: 0,
      thickness: 0.08,
      side: 1,
      stations: 10,
    }),
    finMat
  );
  fin.rotation.x = -Math.PI / 2;
  fin.position.set(-2.3, 0.42, 0);
  fin.castShadow = true;
  group.add(fin);

  // Motores (4) con pilones
  const fans: THREE.Group[] = [];
  [1.5, 2.85].forEach(zAbs => {
    ([1, -1] as const).forEach(side => {
      const z = side * zAbs;
      const eng = createEngine(nacelleMat, darkMat, metalMat, yellowMat);
      eng.group.position.set(wingLEx(z) - 0.12, wingY(z) - 0.36, z);
      group.add(eng.group);
      fans.push(eng.fan);

      const pylon = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.3, 0.07), stabMat);
      pylon.position.set(wingLEx(z) + 0.1, wingY(z) - 0.17, z);
      group.add(pylon);
    });
  });

  // Tren de aterrizaje
  const mainGear: { group: THREE.Group; side: 1 | -1 }[] = [];
  [-0.05, -0.95].forEach(x => {
    ([1, -1] as const).forEach(side => {
      const gear = createMainGear(strutMat, tireMat, hubMat);
      gear.position.set(x, -0.42, side * 0.95);
      group.add(gear);
      mainGear.push({ group: gear, side });
    });
  });
  const noseGear = createNoseGear(strutMat, tireMat, hubMat);
  noseGear.position.set(2.35, -0.58, 0);
  group.add(noseGear);

  // Luces: navegación, estroboscópicas y baliza
  const redLight = new THREE.Mesh(
    new THREE.SphereGeometry(0.05, 10, 10),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(0xff2030).multiplyScalar(3) })
  );
  redLight.position.set(
    WING_ROOT_LE - WING.sweep - 0.25,
    WING_ROOT_Y + WING.slope * WING.span + 0.05,
    -WING.span - 0.05
  );
  group.add(redLight);

  const greenLight = new THREE.Mesh(
    new THREE.SphereGeometry(0.05, 10, 10),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(0x30ff90).multiplyScalar(3) })
  );
  greenLight.position.set(redLight.position.x, redLight.position.y, WING.span + 0.05);
  group.add(greenLight);

  const strobes: THREE.Mesh[] = [];
  [-1, 1].forEach(sd => {
    const strobe = new THREE.Mesh(
      new THREE.SphereGeometry(0.045, 10, 10),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(0xffffff).multiplyScalar(6) })
    );
    strobe.position.set(redLight.position.x - 0.35, redLight.position.y + 0.02, sd * (WING.span - 0.05));
    group.add(strobe);
    strobes.push(strobe);
  });

  const beacons: THREE.Mesh[] = [];
  [-0.66, 0.68].forEach(by => {
    const beacon = new THREE.Mesh(
      new THREE.SphereGeometry(0.05, 10, 10),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(0xff3040).multiplyScalar(5) })
    );
    beacon.position.set(0.6, by, 0);
    group.add(beacon);
    beacons.push(beacon);
  });

  const repaint = (logo: HTMLImageElement | null) => {
    paintFuselageLivery(fusCanvas, logo);
    fusTex.needsUpdate = true;
  };

  return { group, fans, mainGear, noseGear, strobes, beacons, repaint };
}

/* ------------------------------------------------------------------ */
/* Modelo: paquete                                                     */
/* ------------------------------------------------------------------ */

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

  const tape2 = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.03, 0.57), tapeMat);
  tape2.position.y = 0.222;
  box.add(tape2);

  const label = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.12, 0.57), labelMat);
  label.position.set(0.1, 0.04, 0);
  box.add(label);

  box.scale.setScalar(scale);
  return box;
}

/* ------------------------------------------------------------------ */
/* Modelo: contenedor marítimo ISO                                     */
/* ------------------------------------------------------------------ */

interface ContainerRig {
  group: THREE.Group;
  leftDoorPivot: THREE.Group;
  rightDoorPivot: THREE.Group;
  repaint: (logo: HTMLImageElement | null) => void;
}

function createContainerRig(maxAniso: number): ContainerRig {
  const group = new THREE.Group();
  const L = CONT_L;
  const W = CONT_W;
  const H = CONT_H;
  const ft = 0.14;

  const sideCanvas = makeCanvas(2048, 560);
  paintContainerSide(sideCanvas, null);
  const sideTex = makeTexture(sideCanvas, maxAniso);

  const floorCanvas = makeCanvas(512, 512);
  paintWoodFloor(floorCanvas);
  const floorTex = makeTexture(floorCanvas, maxAniso);
  floorTex.wrapS = THREE.RepeatWrapping;
  floorTex.wrapT = THREE.RepeatWrapping;
  floorTex.repeat.set(3, 1);

  const sideMat = new THREE.MeshStandardMaterial({
    map: sideTex,
    color: 0xffffff,
    roughness: 0.5,
    metalness: 0.4,
  });
  const navyMat = new THREE.MeshStandardMaterial({ color: 0x0f4763, roughness: 0.5, metalness: 0.45 });
  const frameMat = new THREE.MeshStandardMaterial({ color: 0x0a3247, roughness: 0.45, metalness: 0.7 });
  const castMat = new THREE.MeshStandardMaterial({ color: 0x2b3a46, roughness: 0.4, metalness: 0.85 });
  const steelMat = new THREE.MeshStandardMaterial({ color: 0xc9d3dc, roughness: 0.25, metalness: 0.92 });
  const linerMat = new THREE.MeshStandardMaterial({ color: 0x1f4152, roughness: 0.8, metalness: 0.25 });
  const floorMat = new THREE.MeshStandardMaterial({ map: floorTex, color: 0xffffff, roughness: 0.85, metalness: 0.02 });
  const doorMat = new THREE.MeshStandardMaterial({
    color: 0x0f4763,
    roughness: 0.5,
    metalness: 0.45,
    side: THREE.DoubleSide,
  });

  // Paneles corrugados exteriores
  const sideGeo = createCorrugatedGeometry(L - 0.2, H - 0.2, 0.03, 0.2);
  const sideR = new THREE.Mesh(sideGeo, sideMat);
  sideR.position.set(0, 0, W / 2 - 0.06);
  sideR.castShadow = true;
  sideR.receiveShadow = true;
  group.add(sideR);

  const sideLGeo = createCorrugatedGeometry(L - 0.2, H - 0.2, 0.03, 0.2);
  sideLGeo.rotateY(Math.PI);
  const sideL = new THREE.Mesh(sideLGeo, sideMat);
  sideL.position.set(0, 0, -(W / 2 - 0.06));
  sideL.castShadow = true;
  sideL.receiveShadow = true;
  group.add(sideL);

  const roofGeo = createCorrugatedGeometry(L - 0.2, W - 0.2, 0.025, 0.24);
  roofGeo.rotateX(-Math.PI / 2);
  const roof = new THREE.Mesh(roofGeo, navyMat);
  roof.position.set(0, H / 2 - 0.06, 0);
  roof.castShadow = true;
  group.add(roof);

  const backGeo = createCorrugatedGeometry(W - 0.2, H - 0.2, 0.03, 0.2);
  backGeo.rotateY(-Math.PI / 2);
  const back = new THREE.Mesh(backGeo, navyMat);
  back.position.set(-(L / 2 - 0.06), 0, 0);
  back.castShadow = true;
  group.add(back);

  // Forros interiores (visibles al abrir las puertas)
  const linerSideGeoA = new THREE.PlaneGeometry(L - 0.3, H - 0.3);
  linerSideGeoA.rotateY(Math.PI);
  const linerA = new THREE.Mesh(linerSideGeoA, linerMat);
  linerA.position.set(0, 0, W / 2 - 0.16);
  group.add(linerA);

  const linerB = new THREE.Mesh(new THREE.PlaneGeometry(L - 0.3, H - 0.3), linerMat);
  linerB.position.set(0, 0, -(W / 2 - 0.16));
  group.add(linerB);

  const linerRoofGeo = new THREE.PlaneGeometry(L - 0.3, W - 0.3);
  linerRoofGeo.rotateX(Math.PI / 2);
  const linerRoof = new THREE.Mesh(linerRoofGeo, linerMat);
  linerRoof.position.set(0, H / 2 - 0.16, 0);
  group.add(linerRoof);

  const linerBackGeo = new THREE.PlaneGeometry(W - 0.3, H - 0.3);
  linerBackGeo.rotateY(Math.PI / 2);
  const linerBack = new THREE.Mesh(linerBackGeo, linerMat);
  linerBack.position.set(-(L / 2 - 0.16), 0, 0);
  group.add(linerBack);

  // Piso de madera
  const floor = new THREE.Mesh(new THREE.BoxGeometry(L - 0.1, 0.08, W - 0.1), floorMat);
  floor.position.y = -H / 2 + 0.14;
  floor.receiveShadow = true;
  group.add(floor);

  const underFrame = new THREE.Mesh(new THREE.BoxGeometry(L, 0.1, W), frameMat);
  underFrame.position.y = -H / 2 + 0.05;
  underFrame.castShadow = true;
  group.add(underFrame);

  // Marco: rieles longitudinales, travesaños y postes
  ([-1, 1] as const).forEach(sy => {
    ([-1, 1] as const).forEach(sz => {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(L, ft, ft), frameMat);
      rail.position.set(0, sy * (H / 2 - ft / 2), sz * (W / 2 - ft / 2));
      rail.castShadow = true;
      group.add(rail);
    });
    ([-1, 1] as const).forEach(sx => {
      const cross = new THREE.Mesh(new THREE.BoxGeometry(ft, ft, W), frameMat);
      cross.position.set(sx * (L / 2 - ft / 2), sy * (H / 2 - ft / 2), 0);
      group.add(cross);
    });
  });
  ([-1, 1] as const).forEach(sx => {
    ([-1, 1] as const).forEach(sz => {
      const post = new THREE.Mesh(new THREE.BoxGeometry(ft, H, ft), frameMat);
      post.position.set(sx * (L / 2 - ft / 2), 0, sz * (W / 2 - ft / 2));
      post.castShadow = true;
      group.add(post);

      // Esquineros ISO
      ([-1, 1] as const).forEach(sy => {
        const cast = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.2, 0.2), castMat);
        cast.position.set(sx * (L / 2 - 0.1 + 0.01), sy * (H / 2 - 0.1 + 0.01), sz * (W / 2 - 0.1 + 0.01));
        cast.castShadow = true;
        group.add(cast);
        const hole = new THREE.Mesh(
          new THREE.BoxGeometry(0.03, 0.07, 0.11),
          new THREE.MeshStandardMaterial({ color: 0x05090d, roughness: 0.9 })
        );
        hole.position.set(sx * (L / 2 + 0.005), sy * (H / 2 - 0.1), sz * (W / 2 - 0.1));
        group.add(hole);
      });
    });
  });

  // Paquetes estibados dentro
  const floorTop = -H / 2 + 0.19;
  const cols = [-2.15, -1.55, -0.95, -0.35, 0.25, 0.85, 1.45];
  cols.forEach((x, ci) => {
    [-0.34, 0.34].forEach((z, zi) => {
      if (ci > 5 && zi === 0) return;
      const s = 0.82 + ((ci * 3 + zi * 2) % 3) * 0.07;
      const p = createPackageBox(s);
      p.position.set(x, floorTop + 0.225 * s, z);
      p.rotation.y = (((ci + zi) % 3) - 1) * 0.06;
      group.add(p);
      if (ci < 4) {
        const q = createPackageBox(0.78);
        q.position.set(x, floorTop + 0.45 * s + 0.175, z);
        q.rotation.y = (((ci * 2 + zi) % 3) - 1) * 0.05;
        group.add(q);
      }
    });
  });

  // Iluminación interior cálida
  const innerLight = new THREE.PointLight(0xffcc5a, 3.4, 6.5);
  innerLight.position.set(0.2, H / 2 - 0.4, 0);
  group.add(innerLight);

  const strip = new THREE.Mesh(
    new THREE.BoxGeometry(L - 0.9, 0.02, 0.06),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(1.0, 0.85, 0.55).multiplyScalar(2.6) })
  );
  strip.position.set(0, H / 2 - 0.2, 0);
  group.add(strip);

  // Puertas dobles articuladas
  const doorW = W / 2 - 0.13;
  const doorH = H - 0.28;

  const createLeaf = (dir: 1 | -1): THREE.Group => {
    const leaf = new THREE.Group();
    const panelGeo = createCorrugatedGeometry(doorW, doorH, 0.03, 0.14);
    panelGeo.rotateY(Math.PI / 2);
    panelGeo.translate(0, 0, dir * (doorW / 2));
    const panel = new THREE.Mesh(panelGeo, doorMat);
    panel.castShadow = true;
    leaf.add(panel);

    // Marco de la hoja
    const topBar = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, doorW), frameMat);
    topBar.position.set(0.02, doorH / 2, dir * (doorW / 2));
    leaf.add(topBar);
    const botBar = topBar.clone();
    botBar.position.y = -doorH / 2;
    leaf.add(botBar);
    const edge = new THREE.Mesh(new THREE.BoxGeometry(0.06, doorH, 0.06), frameMat);
    edge.position.set(0.02, 0, dir * doorW);
    leaf.add(edge);

    // Barras de cierre con levas
    [0.2, 0.42].forEach(off => {
      const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, doorH - 0.08, 10), steelMat);
      rod.position.set(0.06, 0, dir * doorW * (off + 0.22));
      rod.castShadow = true;
      leaf.add(rod);
      [-0.5, 0, 0.5].forEach(fy => {
        const bracket = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.06, 0.05), castMat);
        bracket.position.set(0.05, fy * (doorH - 0.3), dir * doorW * (off + 0.22));
        leaf.add(bracket);
      });
      const cam = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.14, 0.045), coralHandleMat());
      cam.position.set(0.1, -0.05, dir * doorW * (off + 0.22));
      leaf.add(cam);
    });

    // Bisagras
    [-0.55, 0, 0.55].forEach(fy => {
      const hinge = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.14, 12), castMat);
      hinge.position.set(0.02, fy * doorH * 0.9, 0);
      leaf.add(hinge);
    });

    return leaf;
  };

  const leftDoorPivot = new THREE.Group();
  leftDoorPivot.position.set(L / 2 - 0.03, 0, -(W / 2 - 0.13));
  leftDoorPivot.add(createLeaf(1));
  group.add(leftDoorPivot);

  const rightDoorPivot = new THREE.Group();
  rightDoorPivot.position.set(L / 2 - 0.03, 0, W / 2 - 0.13);
  rightDoorPivot.add(createLeaf(-1));
  group.add(rightDoorPivot);

  const repaint = (logo: HTMLImageElement | null) => {
    paintContainerSide(sideCanvas, logo);
    sideTex.needsUpdate = true;
  };

  return { group, leftDoorPivot, rightDoorPivot, repaint };
}

function coralHandleMat(): THREE.Material {
  return new THREE.MeshStandardMaterial({ color: 0xff5062, roughness: 0.35, metalness: 0.5 });
}

/* ------------------------------------------------------------------ */
/* Entorno cinematográfico Golden Hour (Cielo, Pista, Mar y Nubes)     */
/* ------------------------------------------------------------------ */

function paintSunsetSkyDome(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const W = canvas.width;
  const H = canvas.height;

  // Gradiente vertical realista de atardecer sobre océano
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0.0, '#04121d');
  sky.addColorStop(0.24, '#09273b');
  sky.addColorStop(0.41, '#124663');
  sky.addColorStop(0.475, '#7e485c');
  sky.addColorStop(0.505, '#e0676b');
  sky.addColorStop(0.525, '#ffcc78');
  sky.addColorStop(0.555, '#1d445c');
  sky.addColorStop(0.7, '#071b28');
  sky.addColorStop(1.0, '#04111b');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);

  // Resplandor solar cálido en el horizonte
  const sunX = W * 0.28;
  const sunY = H * 0.51;
  const sunGlow = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, W * 0.24);
  sunGlow.addColorStop(0.0, 'rgba(255, 245, 215, 0.95)');
  sunGlow.addColorStop(0.12, 'rgba(255, 204, 90, 0.72)');
  sunGlow.addColorStop(0.36, 'rgba(255, 80, 98, 0.28)');
  sunGlow.addColorStop(1.0, 'rgba(255, 80, 98, 0)');
  ctx.fillStyle = sunGlow;
  ctx.fillRect(0, 0, W, H);

  // Estrellas muy sutiles en la parte alta del cénit
  let seed = 42;
  const rnd = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let i = 0; i < 160; i++) {
    const sx = rnd() * W;
    const sy = rnd() * H * 0.34;
    const r = 0.6 + rnd() * 1.3;
    ctx.fillStyle = `rgba(255, 250, 240, ${(0.18 + rnd() * 0.45).toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(sx, sy, r, 0, Math.PI * 2);
    ctx.fill();
  }
}

function paintRunwayAsphalt(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const W = canvas.width;
  const H = canvas.height;

  // Base asfalto oscuro realista
  ctx.fillStyle = '#151e26';
  ctx.fillRect(0, 0, W, H);

  // Textura fina de grano de asfalto
  let seed = 97;
  const rnd = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let i = 0; i < 4200; i++) {
    const x = rnd() * W;
    const y = rnd() * H;
    const bright = rnd() > 0.5 ? 255 : 0;
    ctx.fillStyle = `rgba(${bright},${bright},${bright},${(0.02 + rnd() * 0.04).toFixed(3)})`;
    ctx.fillRect(x, y, 2 + rnd() * 3, 2 + rnd() * 3);
  }

  // Huellas sutiles de neumáticos en la zona central
  const rubber = ctx.createLinearGradient(0, H * 0.28, 0, H * 0.72);
  rubber.addColorStop(0, 'rgba(6, 10, 14, 0)');
  rubber.addColorStop(0.5, 'rgba(6, 10, 14, 0.36)');
  rubber.addColorStop(1, 'rgba(6, 10, 14, 0)');
  ctx.fillStyle = rubber;
  ctx.fillRect(0, H * 0.25, W, H * 0.5);

  // Líneas laterales blancas de borde de pista
  ctx.fillStyle = 'rgba(241, 245, 249, 0.85)';
  ctx.fillRect(0, H * 0.07, W, H * 0.022);
  ctx.fillRect(0, H * 0.908, W, H * 0.022);

  // Marcas de umbral ("piano keys") a ambos extremos
  ctx.fillStyle = 'rgba(248, 250, 252, 0.78)';
  [0.06, 0.9].forEach(xFrac => {
    for (let k = 0; k < 6; k++) {
      const y = H * (0.16 + k * 0.125);
      ctx.fillRect(W * xFrac, y, W * 0.04, H * 0.055);
    }
  });

  // Línea central amarilla discontinua (#FFCC5A)
  ctx.fillStyle = '#ffcc5a';
  const dashes = 14;
  for (let i = 0; i < dashes; i++) {
    const x = W * (0.13 + (i / dashes) * 0.74);
    ctx.fillRect(x, H * 0.488, W * 0.032, H * 0.024);
  }
}

function paintCloudPuff(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const W = canvas.width;
  const H = canvas.height;
  ctx.clearRect(0, 0, W, H);

  const puffs = [
    { x: 0.32, y: 0.56, r: 0.28, c1: 'rgba(255,222,190,0.42)', c2: 'rgba(255,140,130,0)' },
    { x: 0.52, y: 0.46, r: 0.36, c1: 'rgba(255,238,220,0.52)', c2: 'rgba(255,180,150,0)' },
    { x: 0.7, y: 0.57, r: 0.27, c1: 'rgba(255,190,170,0.38)', c2: 'rgba(255,120,130,0)' },
  ];
  puffs.forEach(p => {
    const g = ctx.createRadialGradient(W * p.x, H * p.y, 4, W * p.x, H * p.y, W * p.r);
    g.addColorStop(0, p.c1);
    g.addColorStop(1, p.c2);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
  });
}

function paintSoftGlowDot(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const W = canvas.width;
  const g = ctx.createRadialGradient(W / 2, W / 2, 1, W / 2, W / 2, W / 2);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.35, 'rgba(255,240,210,0.55)');
  g.addColorStop(1, 'rgba(255,240,210,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, W);
}

/* ------------------------------------------------------------------ */
/* Componente principal                                                */
/* ------------------------------------------------------------------ */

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
    scene.background = new THREE.Color(0x092436);
    scene.fog = new THREE.FogExp2(0x0f2f44, 0.0175);

    const camera = new THREE.PerspectiveCamera(
      isMobile ? 54 : 44,
      window.innerWidth / window.innerHeight,
      0.1,
      200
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
    renderer.toneMappingExposure = 1.08;
    mount.appendChild(renderer.domElement);

    const maxAniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());

    // 2. Domo de cielo Golden Hour + Entorno HDR para reflejos realistas
    const skyCanvas = makeCanvas(1024, 512);
    paintSunsetSkyDome(skyCanvas);
    const skyTex = makeTexture(skyCanvas, maxAniso);
    const skyDome = new THREE.Mesh(
      new THREE.SphereGeometry(95, 36, 24),
      new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide, fog: false })
    );
    scene.add(skyDome);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTexture = pmrem.fromScene(roomEnv, 0.04).texture;
    scene.environment = envTexture;
    scene.environmentIntensity = 0.62;

    // 3. Iluminación cinematográfica de atardecer (Golden Hour)
    const hemiLight = new THREE.HemisphereLight(0xffd7a8, 0x0b2a3e, 0.65);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xffdca8, 2.35);
    keyLight.position.set(12, 13, 10);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.width = isMobile ? 1024 : 2048;
    keyLight.shadow.mapSize.height = isMobile ? 1024 : 2048;
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 55;
    keyLight.shadow.camera.left = -16;
    keyLight.shadow.camera.right = 16;
    keyLight.shadow.camera.top = 16;
    keyLight.shadow.camera.bottom = -16;
    keyLight.shadow.bias = -0.0004;
    keyLight.shadow.normalBias = 0.03;
    scene.add(keyLight);

    const coralRim = new THREE.PointLight(0xff5062, 5.2, 26);
    coralRim.position.set(-8, 4.5, -5);
    scene.add(coralRim);

    const yellowRim = new THREE.PointLight(0xffcc5a, 5.8, 26);
    yellowRim.position.set(8, 3.2, -6);
    scene.add(yellowRim);

    const blueFill = new THREE.PointLight(0x2884b8, 3.8, 28);
    blueFill.position.set(0, 6, 11);
    scene.add(blueFill);

    // 4. Océano 3D animado + Pista de asfalto realista + Muelle portuario (CERO GridHelper)
    const oceanGeo = new THREE.PlaneGeometry(170, 170, isMobile ? 24 : 44, isMobile ? 24 : 44);
    oceanGeo.rotateX(-Math.PI / 2);
    const oceanMat = new THREE.MeshStandardMaterial({
      color: 0x082a3f,
      roughness: 0.18,
      metalness: 0.72,
    });
    const oceanMesh = new THREE.Mesh(oceanGeo, oceanMat);
    oceanMesh.position.y = -2.42;
    oceanMesh.receiveShadow = true;
    scene.add(oceanMesh);

    const oceanBaseY = new Float32Array(oceanGeo.attributes.position.count);
    for (let i = 0; i < oceanGeo.attributes.position.count; i++) {
      oceanBaseY[i] = oceanGeo.attributes.position.getY(i);
    }

    // Plataforma de pista de aeropuerto con asfalto PBR
    const runwayCanvas = makeCanvas(2048, 512);
    paintRunwayAsphalt(runwayCanvas);
    const runwayTex = makeTexture(runwayCanvas, maxAniso);

    const runwayPlatform = new THREE.Mesh(
      new THREE.BoxGeometry(56, 0.35, 8.6),
      new THREE.MeshStandardMaterial({ color: 0x0d1b24, roughness: 0.85, metalness: 0.15 })
    );
    runwayPlatform.position.set(0, -2.38, 0.6);
    runwayPlatform.receiveShadow = true;
    scene.add(runwayPlatform);

    const runwaySurface = new THREE.Mesh(
      new THREE.PlaneGeometry(54, 7.6),
      new THREE.MeshStandardMaterial({
        map: runwayTex,
        roughness: 0.42,
        metalness: 0.28,
      })
    );
    runwaySurface.rotation.x = -Math.PI / 2;
    runwaySurface.position.set(0, -2.195, 0.6);
    runwaySurface.receiveShadow = true;
    scene.add(runwaySurface);

    // Balizas LED luminosas a ambos bordes de la pista
    const beaconLedGeo = new THREE.SphereGeometry(0.065, 8, 8);
    const edgeWhiteMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(0xfff1cc).multiplyScalar(2.4),
    });
    const edgeCoralMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(0xff5062).multiplyScalar(2.6),
    });
    for (let i = -8; i <= 8; i++) {
      const bx = i * 3.1;
      const isEnd = Math.abs(i) >= 7;
      const mat = isEnd ? edgeCoralMat : edgeWhiteMat;
      [-3.35, 4.55].forEach(bz => {
        const led = new THREE.Mesh(beaconLedGeo, mat);
        led.position.set(bx, -2.14, bz);
        scene.add(led);
      });
    }

    // Muelle de concreto bajo el contenedor marítimo
    const dockPlatform = new THREE.Mesh(
      new THREE.BoxGeometry(11.5, 0.48, 6.2),
      new THREE.MeshStandardMaterial({ color: 0x1a2630, roughness: 0.78, metalness: 0.18 })
    );
    dockPlatform.position.set(1.4, -2.4, -11.0);
    dockPlatform.receiveShadow = true;
    scene.add(dockPlatform);

    const dockSafetyTrim = new THREE.Mesh(
      new THREE.BoxGeometry(11.55, 0.08, 0.14),
      new THREE.MeshStandardMaterial({ color: 0xffcc5a, roughness: 0.45, metalness: 0.25 })
    );
    dockSafetyTrim.position.set(1.4, -2.18, -7.95);
    scene.add(dockSafetyTrim);

    // Nubes suaves iluminadas por el atardecer
    const cloudCanvas = makeCanvas(512, 256);
    paintCloudPuff(cloudCanvas);
    const cloudTex = makeTexture(cloudCanvas, maxAniso);
    const cloudMat = new THREE.SpriteMaterial({
      map: cloudTex,
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
      fog: false,
    });
    const clouds: { sprite: THREE.Sprite; speed: number; baseX: number }[] = [];
    const cloudConfigs = [
      [-18, 9.5, -24, 18, 8],
      [6, 11.5, -30, 22, 9.5],
      [24, 8.5, -22, 16, 7.5],
      [-28, 7.2, -16, 15, 7],
      [15, 13.0, -38, 26, 11],
      [-6, 14.5, -42, 28, 12],
    ];
    cloudConfigs.forEach(([cx, cy, cz, sx, sy], idx) => {
      const sp = new THREE.Sprite(cloudMat);
      sp.position.set(cx, cy, cz);
      sp.scale.set(sx, sy, 1);
      scene.add(sp);
      clouds.push({ sprite: sp, speed: 0.18 + (idx % 3) * 0.08, baseX: cx });
    });

    // 5. Modelos 3D principales
    const planeRig = createCargoPlaneRig(maxAniso);
    const proceduralPlane = planeRig.group;
    const planeContainer = new THREE.Group();
    planeContainer.add(proceduralPlane);
    planeContainer.scale.setScalar(0.82);
    scene.add(planeContainer);

    const containerRig = createContainerRig(maxAniso);
    const maritimeContainer = containerRig.group;
    maritimeContainer.position.set(1.5, CONT_BASE_Y, -11.5);
    maritimeContainer.rotation.y = -0.55;
    scene.add(maritimeContainer);

    // Logo oficial sobre las libreas (carga diferida)
    const logoImg = new Image();
    logoImg.onload = () => {
      planeRig.repaint(logoImg);
      containerRig.repaint(logoImg);
    };
    logoImg.src = '/logo.png';

    // Carga progresiva opcional de modelos GLB/GLTF externos en /public/models/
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
        // Fallback procedural ya activo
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

    // 6. Flujo animado de paquetes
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

    // 7. Partículas atmosféricas circulares suaves (sin cuadros)
    const particleCount = isMobile ? 70 : 140;
    const pPositions = new Float32Array(particleCount * 3);
    for (let i = 0; i < particleCount; i++) {
      pPositions[i * 3] = (Math.random() - 0.5) * 34;
      pPositions[i * 3 + 1] = Math.random() * 12 - 1;
      pPositions[i * 3 + 2] = (Math.random() - 0.5) * 34 - 4;
    }
    const dotCanvas = makeCanvas(64, 64);
    paintSoftGlowDot(dotCanvas);
    const dotTex = makeTexture(dotCanvas, 1);

    const particleGeo = new THREE.BufferGeometry();
    particleGeo.setAttribute('position', new THREE.BufferAttribute(pPositions, 3));
    const particleMat = new THREE.PointsMaterial({
      size: isMobile ? 0.22 : 0.18,
      map: dotTex,
      color: 0xffe4b5,
      transparent: true,
      opacity: 0.42,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const particles = new THREE.Points(particleGeo, particleMat);
    scene.add(particles);

    // 8. Post-procesado: bloom suave solo en escritorio
    let composer: EffectComposer | null = null;
    if (!isMobile) {
      composer = new EffectComposer(renderer);
      composer.addPass(new RenderPass(scene, camera));
      composer.addPass(
        new UnrealBloomPass(
          new THREE.Vector2(window.innerWidth, window.innerHeight),
          0.45,
          0.5,
          1.05
        )
      );
      composer.addPass(new OutputPass());
    }

    // 9. Estado controlado por GSAP ScrollTrigger
    const animState = {
      camX: 6.2,
      camY: 2.8,
      camZ: 8.8,
      lookX: 0,
      lookY: 0.2,
      lookZ: 0,
      planeX: -1.4,
      planeY: -1.15,
      planeZ: 0.6,
      planeRotZ: 0.03,
      planeRotY: -0.35,
      gear: 0,
      containerY: CONT_BASE_Y,
      containerZ: -11.5,
      containerRotY: -0.55,
      doorOpen: 0,
      scrollProgress: 0,
      modeBlend: 0,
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

    masterTl
      // Despegue y vuelo panorámico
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
      // Tren de aterrizaje se retrae una vez en el aire
      .to(animState, { gear: 1, duration: 0.45, ease: 'power2.inOut' }, 0.35)
      // Transición al contenedor marítimo abriendo puertas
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
          doorOpen: 1.75,
          modeBlend: 1,
          duration: 1.2,
          ease: 'power2.inOut',
        },
        1
      )
      // Plano orbital para rastreo, cotizador y contacto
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

    // 10. Paralaje suave con el puntero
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
      if (composer) {
        composer.setSize(window.innerWidth, window.innerHeight);
      }
    };
    window.addEventListener('resize', handleResize);

    // 11. Loop principal (se pausa en pestaña oculta)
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

      // Avión: sustentación leve cuando está en el aire
      const airborne = Math.min(1, Math.max(0, (animState.planeY + 1.1) / 1.2));
      planeContainer.position.set(
        animState.planeX,
        animState.planeY + Math.sin(t * 1.6) * 0.12 * motionFactor * airborne,
        animState.planeZ
      );
      planeContainer.rotation.set(
        Math.sin(t * 1.1) * 0.035 * motionFactor * airborne,
        animState.planeRotY,
        animState.planeRotZ + Math.cos(t * 1.3) * 0.025 * motionFactor * airborne
      );

      // Hélices de turbofan, tren de aterrizaje y luces
      planeRig.fans.forEach(fan => {
        fan.rotation.x = t * 16 * motionFactor;
      });
      const gearAmt = animState.gear;
      planeRig.mainGear.forEach(item => {
        item.group.rotation.x = item.side * (Math.PI / 2) * gearAmt;
        item.group.visible = gearAmt < 0.97;
      });
      planeRig.noseGear.rotation.z = -(Math.PI / 2) * gearAmt;
      planeRig.noseGear.visible = gearAmt < 0.97;
      planeRig.strobes.forEach((s, i) => {
        s.visible = Math.sin(t * 9 + i * 1.7) > 0.88;
      });
      planeRig.beacons.forEach((b, i) => {
        b.visible = Math.sin(t * 5 + i * Math.PI) > 0;
      });

      // Contenedor marítimo + puertas articuladas (abren hacia afuera)
      maritimeContainer.position.y = animState.containerY;
      maritimeContainer.position.z = animState.containerZ;
      maritimeContainer.rotation.y =
        animState.containerRotY + Math.sin(t * 0.45) * 0.05 * motionFactor;
      containerRig.leftDoorPivot.rotation.y = animState.doorOpen;
      containerRig.rightDoorPivot.rotation.y = -animState.doorOpen;

      // Paquetes desde la bodega hacia el transporte activo
      movingPackages.forEach(item => {
        const prog = (t * item.speed + item.offset) % 1;
        if (animState.modeBlend < 0.55) {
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

      // Olas suaves del océano 3D
      if (motionFactor > 0) {
        const oPos = oceanGeo.attributes.position as THREE.BufferAttribute;
        for (let i = 0; i < oPos.count; i++) {
          const ox = oPos.getX(i);
          const oz = oPos.getZ(i);
          const wave =
            Math.sin(ox * 0.14 + t * 0.9) * 0.11 +
            Math.cos(oz * 0.12 + t * 0.7) * 0.09;
          oPos.setY(i, oceanBaseY[i] + wave);
        }
        oPos.needsUpdate = true;
      }

      // Desplazamiento lento de nubes en el horizonte
      clouds.forEach(c => {
        c.sprite.position.x = c.baseX + Math.sin(t * 0.08 * c.speed) * 4.5 * motionFactor;
      });

      particles.rotation.y = t * 0.015 * motionFactor;

      if (composer) {
        composer.render();
      } else {
        renderer.render(scene, camera);
      }
    };

    animate();

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('resize', handleResize);
      masterTl.scrollTrigger?.kill();
      masterTl.kill();

      scene.traverse(obj => {
        const mesh = obj as THREE.Mesh;
        if (mesh.isMesh) {
          if (mesh.geometry) mesh.geometry.dispose();
          const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
          mats.forEach(m => {
            const sm = m as THREE.MeshStandardMaterial;
            if (sm && sm.map) sm.map.dispose();
            if (m) m.dispose();
          });
        }
      });
      particleGeo.dispose();
      particleMat.dispose();
      dotTex.dispose();
      cloudTex.dispose();
      cloudMat.dispose();
      skyTex.dispose();
      runwayTex.dispose();
      envTexture.dispose();
      pmrem.dispose();
      if (composer) composer.dispose();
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
