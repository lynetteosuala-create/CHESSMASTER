import * as THREE from 'three';
import type { Color, PieceSymbol } from 'chess.js';
import type { BoardTheme } from '../types/chess';

export interface BoardPalette {
  lightHex: string;
  lightAccent: string;
  darkHex: string;
  darkAccent: string;
  frameHex: string;
  trimHex: number;
  coordBg: string;
  coordText: string;
}

export const BOARD_PALETTES: Record<BoardTheme, BoardPalette> = {
  royal: {
    lightHex: '#ead7b7',
    lightAccent: '#d6be96',
    darkHex: '#4b336b',
    darkAccent: '#362152',
    frameHex: '#1a1230',
    trimHex: 0xd4a243,
    coordBg: '#160f29',
    coordText: '#f3d18a',
  },
  midnight: {
    lightHex: '#cbd5e1',
    lightAccent: '#a8b7cc',
    darkHex: '#1f2952',
    darkAccent: '#141b3a',
    frameHex: '#0d1229',
    trimHex: 0x8fa8ff,
    coordBg: '#0c1124',
    coordText: '#cbd8ff',
  },
  obsidian: {
    lightHex: '#d4c8e0',
    lightAccent: '#b8a8c9',
    darkHex: '#261a38',
    darkAccent: '#170f24',
    frameHex: '#120b1d',
    trimHex: 0xc084fc,
    coordBg: '#100a1a',
    coordText: '#e2c6ff',
  },
};

export function createSquareTexture(
  baseHex: string,
  grainHex: string,
  seed: number,
  anisotropy = 4
): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, size, size);

  // Subtle wood / stone organic veining
  ctx.strokeStyle = grainHex;
  ctx.globalAlpha = 0.22;
  for (let i = 0; i < 16; i++) {
    const y = ((i * 11 + seed * 17) % size);
    ctx.lineWidth = 1 + ((i + seed) % 2);
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.bezierCurveTo(
      size * 0.33,
      y + Math.sin(i + seed) * 4,
      size * 0.66,
      y - Math.cos(i + seed) * 4,
      size,
      y + Math.sin(i * 0.5) * 3
    );
    ctx.stroke();
  }

  // Soft beveled square edge
  ctx.globalAlpha = 0.12;
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2;
  ctx.strokeRect(1, 1, size - 2, size - 2);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = anisotropy;
  return tex;
}

export function createLabelTexture(
  text: string,
  bgHex: string,
  textHex: string,
  anisotropy = 4
): THREE.CanvasTexture {
  const size = 96;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = bgHex;
  ctx.fillRect(0, 0, size, size);

  ctx.fillStyle = textHex;
  ctx.font = 'bold 48px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, size / 2, size / 2 + 2);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = anisotropy;
  return tex;
}

export interface PieceMaterialBundle {
  whitePrimary: THREE.MeshStandardMaterial;
  whiteTrim: THREE.MeshStandardMaterial;
  blackPrimary: THREE.MeshStandardMaterial;
  blackTrim: THREE.MeshStandardMaterial;
}

export function createPieceMaterialBundle(): PieceMaterialBundle {
  return {
    whitePrimary: new THREE.MeshStandardMaterial({
      color: new THREE.Color('#f7efd8'),
      roughness: 0.24,
      metalness: 0.08,
    }),
    whiteTrim: new THREE.MeshStandardMaterial({
      color: new THREE.Color('#d9a949'),
      roughness: 0.28,
      metalness: 0.72,
    }),
    blackPrimary: new THREE.MeshStandardMaterial({
      color: new THREE.Color('#231b36'),
      roughness: 0.28,
      metalness: 0.16,
    }),
    blackTrim: new THREE.MeshStandardMaterial({
      color: new THREE.Color('#b68635'),
      roughness: 0.32,
      metalness: 0.68,
    }),
  };
}

function buildLathe(points: Array<[number, number]>, segments = 24): THREE.LatheGeometry {
  const vecs = points.map(([x, y]) => new THREE.Vector2(x, y));
  const geo = new THREE.LatheGeometry(vecs, segments);
  geo.computeVertexNormals();
  return geo;
}

export interface PieceGeometriesCache {
  pawnBody: THREE.LatheGeometry;
  pawnHead: THREE.SphereGeometry;
  rookBody: THREE.LatheGeometry;
  rookTooth: THREE.BoxGeometry;
  knightBase: THREE.LatheGeometry;
  knightHead: THREE.ExtrudeGeometry;
  knightEar: THREE.ConeGeometry;
  bishopBody: THREE.LatheGeometry;
  bishopOrb: THREE.SphereGeometry;
  queenBody: THREE.LatheGeometry;
  queenOrb: THREE.SphereGeometry;
  queenPearl: THREE.SphereGeometry;
  kingBody: THREE.LatheGeometry;
  kingCrossV: THREE.BoxGeometry;
  kingCrossH: THREE.BoxGeometry;
  collarRing: THREE.TorusGeometry;
}

export function createPieceGeometriesCache(): PieceGeometriesCache {
  // Grounded bottom-center pivot (y = 0) for every piece
  const pawnBody = buildLathe([
    [0.0, 0.0],
    [0.27, 0.0],
    [0.28, 0.05],
    [0.23, 0.1],
    [0.19, 0.14],
    [0.14, 0.24],
    [0.1, 0.44],
    [0.14, 0.49],
    [0.09, 0.52],
    [0.0, 0.53],
  ]);
  const pawnHead = new THREE.SphereGeometry(0.135, 20, 16);

  const rookBody = buildLathe([
    [0.0, 0.0],
    [0.31, 0.0],
    [0.31, 0.06],
    [0.25, 0.12],
    [0.21, 0.18],
    [0.17, 0.48],
    [0.22, 0.56],
    [0.24, 0.66],
    [0.16, 0.66],
    [0.16, 0.58],
    [0.0, 0.58],
  ]);
  const rookTooth = new THREE.BoxGeometry(0.085, 0.09, 0.075);

  const knightBase = buildLathe([
    [0.0, 0.0],
    [0.31, 0.0],
    [0.31, 0.06],
    [0.25, 0.12],
    [0.2, 0.2],
    [0.14, 0.25],
    [0.0, 0.25],
  ]);

  // Sculpted horse profile in XY plane, extruded cleanly and centered on Z
  const horseShape = new THREE.Shape();
  horseShape.moveTo(-0.15, 0.0);
  horseShape.lineTo(0.15, 0.0);
  horseShape.quadraticCurveTo(0.14, 0.18, 0.1, 0.34);
  horseShape.quadraticCurveTo(0.22, 0.38, 0.24, 0.46);
  horseShape.quadraticCurveTo(0.17, 0.55, 0.04, 0.62);
  horseShape.lineTo(-0.02, 0.72); // crest
  horseShape.quadraticCurveTo(-0.14, 0.66, -0.18, 0.44);
  horseShape.quadraticCurveTo(-0.22, 0.2, -0.15, 0.0);

  const knightHead = new THREE.ExtrudeGeometry(horseShape, {
    depth: 0.16,
    bevelEnabled: true,
    bevelSegments: 2,
    steps: 1,
    bevelSize: 0.028,
    bevelThickness: 0.028,
  });
  knightHead.translate(0, 0, -0.08);
  knightHead.computeVertexNormals();
  const knightEar = new THREE.ConeGeometry(0.04, 0.11, 8);

  const bishopBody = buildLathe([
    [0.0, 0.0],
    [0.3, 0.0],
    [0.3, 0.06],
    [0.24, 0.12],
    [0.18, 0.2],
    [0.11, 0.48],
    [0.16, 0.56],
    [0.14, 0.68],
    [0.08, 0.81],
    [0.0, 0.85],
  ]);
  const bishopOrb = new THREE.SphereGeometry(0.055, 14, 12);

  const queenBody = buildLathe([
    [0.0, 0.0],
    [0.33, 0.0],
    [0.33, 0.07],
    [0.27, 0.14],
    [0.2, 0.24],
    [0.12, 0.6],
    [0.19, 0.68],
    [0.14, 0.72],
    [0.19, 0.88],
    [0.12, 0.92],
    [0.0, 0.93],
  ]);
  const queenOrb = new THREE.SphereGeometry(0.065, 16, 12);
  const queenPearl = new THREE.SphereGeometry(0.032, 10, 8);

  const kingBody = buildLathe([
    [0.0, 0.0],
    [0.34, 0.0],
    [0.34, 0.07],
    [0.28, 0.15],
    [0.21, 0.25],
    [0.13, 0.66],
    [0.2, 0.74],
    [0.15, 0.78],
    [0.2, 0.96],
    [0.14, 1.0],
    [0.0, 1.01],
  ]);
  const kingCrossV = new THREE.BoxGeometry(0.055, 0.19, 0.055);
  const kingCrossH = new THREE.BoxGeometry(0.14, 0.055, 0.055);

  const collarRing = new THREE.TorusGeometry(0.27, 0.022, 10, 24);
  collarRing.rotateX(Math.PI / 2);

  return {
    pawnBody,
    pawnHead,
    rookBody,
    rookTooth,
    knightBase,
    knightHead,
    knightEar,
    bishopBody,
    bishopOrb,
    queenBody,
    queenOrb,
    queenPearl,
    kingBody,
    kingCrossV,
    kingCrossH,
    collarRing,
  };
}

export function disposePieceGeometriesCache(cache: PieceGeometriesCache) {
  Object.values(cache).forEach((g) => {
    if (g && typeof g.dispose === 'function') g.dispose();
  });
}

export function disposePieceMaterialBundle(bundle: PieceMaterialBundle) {
  bundle.whitePrimary.dispose();
  bundle.whiteTrim.dispose();
  bundle.blackPrimary.dispose();
  bundle.blackTrim.dispose();
}

export function buildStauntonPiece(
  type: PieceSymbol,
  color: Color,
  geos: PieceGeometriesCache,
  mats: PieceMaterialBundle,
  castShadow: boolean
): THREE.Group {
  const group = new THREE.Group();
  const primary = color === 'w' ? mats.whitePrimary : mats.blackPrimary;
  const trim = color === 'w' ? mats.whiteTrim : mats.blackTrim;

  const addPart = (geo: THREE.BufferGeometry, mat: THREE.Material, y = 0, x = 0, z = 0) => {
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(x, y, z);
    mesh.castShadow = castShadow;
    mesh.receiveShadow = true;
    group.add(mesh);
    return mesh;
  };

  // Gold metallic collar accent near the weighted base
  const ring = addPart(geos.collarRing, trim, 0.058);
  const scaleFactor = type === 'p' ? 0.85 : type === 'k' ? 1.08 : type === 'q' ? 1.04 : 0.96;
  ring.scale.set(scaleFactor, scaleFactor, 1);

  switch (type) {
    case 'p': {
      addPart(geos.pawnBody, primary);
      addPart(geos.pawnHead, primary, 0.61);
      break;
    }
    case 'r': {
      addPart(geos.rookBody, primary);
      const count = 6;
      for (let i = 0; i < count; i++) {
        const ang = (i / count) * Math.PI * 2;
        const tooth = addPart(
          geos.rookTooth,
          primary,
          0.7,
          Math.cos(ang) * 0.195,
          Math.sin(ang) * 0.195
        );
        tooth.rotation.y = -ang;
      }
      break;
    }
    case 'n': {
      addPart(geos.knightBase, primary);
      const head = addPart(geos.knightHead, primary, 0.22);
      // White Knights face toward Black (-Z), Black Knights face toward White (+Z)
      head.rotation.y = color === 'w' ? Math.PI / 2 : -Math.PI / 2;

      const earL = addPart(geos.knightEar, primary, 0.94, -0.05, color === 'w' ? -0.01 : 0.01);
      const earR = addPart(geos.knightEar, primary, 0.94, 0.05, color === 'w' ? -0.01 : 0.01);
      earL.rotation.z = 0.14;
      earR.rotation.z = -0.14;
      break;
    }
    case 'b': {
      addPart(geos.bishopBody, primary);
      addPart(geos.bishopOrb, trim, 0.89);
      break;
    }
    case 'q': {
      addPart(geos.queenBody, primary);
      addPart(geos.queenOrb, trim, 0.98);
      for (let i = 0; i < 7; i++) {
        const ang = (i / 7) * Math.PI * 2;
        addPart(geos.queenPearl, trim, 0.92, Math.cos(ang) * 0.175, Math.sin(ang) * 0.175);
      }
      break;
    }
    case 'k': {
      addPart(geos.kingBody, primary);
      addPart(geos.kingCrossV, trim, 1.09);
      addPart(geos.kingCrossH, trim, 1.12);
      break;
    }
  }

  return group;
}
