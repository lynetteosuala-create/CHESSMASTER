import { Chess, type Color, type Move, type PieceSymbol, type Square } from 'chess.js';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { RotateCcw, RotateCw, ZoomIn, ZoomOut, Compass, FlipVertical2 } from 'lucide-react';
import type { BoardTheme } from '../types/chess';
import { explainIllegalMove } from '../utils/chessExplainer';
import { getSoundPreferences, subscribeSoundPreferences } from '../utils/sound';
import { ChessPiece3D } from './ChessPiece3D';
import {
  BOARD_PALETTES,
  buildStauntonPiece,
  createLabelTexture,
  createPieceGeometriesCache,
  createPieceMaterialBundle,
  createSquareTexture,
  disposePieceGeometriesCache,
  disposePieceMaterialBundle,
} from '../three/chessPieces3D';

export type { BoardTheme };

interface ChessBoard3DProps {
  fen: string;
  orientation?: 'w' | 'b';
  interactive?: boolean;
  allowedColor?: 'w' | 'b' | 'both';
  lastMove?: { from: string; to: string } | null;
  highlightSquares?: string[];
  hintMove?: { from: string; to: string } | null;
  squareClickMode?: boolean;
  theme?: BoardTheme;
  showCameraBar?: boolean;
  demoOrbit?: boolean;
  compact?: boolean;
  onMove?: (move: { from: string; to: string; promotion?: 'q' | 'r' | 'b' | 'n' }) => boolean | void;
  onSquareClick?: (square: string) => void;
  onIllegalMoveAttempt?: (info: { from: string; to: string; reason: string }) => void;
  onFlipBoard?: () => void;
}

const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
const RANKS = ['8', '7', '6', '5', '4', '3', '2', '1'];
const BOARD_TOP_Y = 0.22;

function sqToWorld(sq: string): THREE.Vector3 {
  const f = FILES.indexOf(sq[0]);
  const r = Number(sq[1]) - 1; // 0..7 (1..8)
  const x = (f - 3.5) * 1.0;
  const z = (3.5 - r) * 1.0; // rank 8 -> -3.5, rank 1 -> +3.5
  return new THREE.Vector3(x, BOARD_TOP_Y, z);
}

function getDefaultCameraSpherical(orientation: 'w' | 'b') {
  return {
    azimuth: orientation === 'w' ? 0 : Math.PI,
    polar: 0.72,
    radius: 11.4,
  };
}

function detectSoftwareWebGL(renderer: THREE.WebGLRenderer): boolean {
  try {
    const gl = renderer.getContext();
    const debugInfo = gl.getExtension('WEBGL_debug_renderer_info');
    if (debugInfo) {
      const str = String(gl.getParameter(debugInfo.UNMASKED_RENDERER_WEBGL) || '');
      if (/SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(str)) return true;
    }
    const vendorStr = String(gl.getParameter(gl.RENDERER) || '');
    return /SwiftShader|llvmpipe|softpipe|Software/i.test(vendorStr);
  } catch {
    return false;
  }
}

export const ChessBoard3D: React.FC<ChessBoard3DProps> = ({
  fen,
  orientation = 'w',
  interactive = true,
  allowedColor = 'both',
  lastMove = null,
  highlightSquares = [],
  hintMove = null,
  squareClickMode = false,
  theme,
  showCameraBar = true,
  demoOrbit = false,
  compact = false,
  onMove,
  onSquareClick,
  onIllegalMoveAttempt,
  onFlipBoard,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [webglFailed, setWebglFailed] = useState(false);
  const [selectedSquare, setSelectedSquare] = useState<Square | null>(null);
  const [illegalFlashSq, setIllegalFlashSq] = useState<string | null>(null);
  const [pendingPromotion, setPendingPromotion] = useState<{
    from: Square;
    to: Square;
    color: Color;
  } | null>(null);
  const [prefs, setPrefs] = useState(getSoundPreferences);

  useEffect(() => subscribeSoundPreferences(setPrefs), []);
  const activeTheme: BoardTheme = theme || prefs.boardTheme || 'royal';

  const chess = useMemo(() => {
    try {
      return new Chess(fen);
    } catch {
      return new Chess();
    }
  }, [fen]);

  const turn = chess.turn();
  const inCheck = chess.inCheck();

  const legalMovesForSelected = useMemo(() => {
    const map = new Map<string, Move[]>();
    if (!selectedSquare) return map;
    const moves = chess.moves({ square: selectedSquare, verbose: true });
    for (const m of moves) {
      const existing = map.get(m.to) || [];
      existing.push(m);
      map.set(m.to, existing);
    }
    return map;
  }, [chess, selectedSquare]);

  // Clear selection when FEN changes externally
  useEffect(() => {
    setSelectedSquare(null);
  }, [fen]);

  // Refs synced for Three.js animation loop & pointer handler
  const propsRef = useRef({
    fen,
    chess,
    orientation,
    interactive,
    allowedColor,
    squareClickMode,
    selectedSquare,
    legalMovesForSelected,
    lastMove,
    highlightSquares,
    hintMove,
    illegalFlashSq,
    inCheck,
    turn,
    demoOrbit,
    reducedMotion: prefs.reducedMotion,
    onMove,
    onSquareClick,
    onIllegalMoveAttempt,
  });
  propsRef.current = {
    fen,
    chess,
    orientation,
    interactive,
    allowedColor,
    squareClickMode,
    selectedSquare,
    legalMovesForSelected,
    lastMove,
    highlightSquares,
    hintMove,
    illegalFlashSq,
    inCheck,
    turn,
    demoOrbit,
    reducedMotion: prefs.reducedMotion,
    onMove,
    onSquareClick,
    onIllegalMoveAttempt,
  };

  // Three.js scene controller refs
  const cameraApiRef = useRef<{
    rotateBy: (deltaAzimuth: number) => void;
    setPolar: (polar: number) => void;
    zoomBy: (deltaRadius: number) => void;
    reset: () => void;
  } | null>(null);

  const sceneSyncRef = useRef<{
    syncBoardPieces: () => void;
    syncMarkers: () => void;
    rebuildTheme: (t: BoardTheme) => void;
  } | null>(null);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglFailed(true);
      return;
    }

    const isSoftwareGl = detectSoftwareWebGL(renderer);
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.touchAction = 'none';
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const handleContextLost = (e: Event) => {
      e.preventDefault();
    };
    renderer.domElement.addEventListener('webglcontextlost', handleContextLost);

    const scene = new THREE.Scene();

    // Studio IBL on all devices
    const pmrem = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envRT = pmrem.fromScene(roomEnv, 0.04);
    scene.environment = envRT.texture;
    roomEnv.dispose();

    const width = Math.max(container.clientWidth, 280);
    const height = Math.max(container.clientHeight, 260);
    const camera = new THREE.PerspectiveCamera(38, width / height, 0.2, 60);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.08;
    controls.enablePan = false;
    controls.minPolarAngle = 0.16;
    controls.maxPolarAngle = Math.PI * 0.44;
    controls.minDistance = 6.8;
    controls.maxDistance = 21.0;
    controls.target.set(0, BOARD_TOP_Y, 0);

    // 3-Point Chess Studio Lighting
    const hemi = new THREE.HemisphereLight(0xeee8ff, 0x1a1230, 0.65);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfff4de, 1.85);
    keyLight.position.set(5.5, 11.5, 6.2);
    if (!isSoftwareGl) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.camera.near = 2;
      keyLight.shadow.camera.far = 26;
      keyLight.shadow.camera.left = -5.5;
      keyLight.shadow.camera.right = 5.5;
      keyLight.shadow.camera.top = 5.5;
      keyLight.shadow.camera.bottom = -5.5;
      keyLight.shadow.bias = -0.0005;
    }
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x9b72ff, 0.85);
    rimLight.position.set(-7, 6, -6);
    scene.add(rimLight);

    // Board Assembly
    const boardGroup = new THREE.Group();
    scene.add(boardGroup);

    const squareMeshes = new Map<string, THREE.Mesh>();
    const markerMeshes = new Map<string, THREE.Mesh>();
    const ringMeshes = new Map<string, THREE.Mesh>();
    const squareHighlights = new Map<string, THREE.Mesh>();
    const disposableTextures: THREE.Texture[] = [];
    const disposableGeometries: THREE.BufferGeometry[] = [];
    const disposableMaterials: THREE.Material[] = [];

    const maxAniso = isSoftwareGl ? 1 : Math.min(renderer.capabilities.getMaxAnisotropy(), 4);

    // Pedestal & Frame
    const frameGeo = new THREE.BoxGeometry(9.1, 0.34, 9.1);
    const trimGeo = new THREE.BoxGeometry(8.26, 0.36, 8.26);
    const tileGeo = new THREE.BoxGeometry(1.0, 0.08, 1.0);
    const highlightPlaneGeo = new THREE.PlaneGeometry(0.94, 0.94);
    highlightPlaneGeo.rotateX(-Math.PI / 2);
    const dotGeo = new THREE.CylinderGeometry(0.15, 0.15, 0.03, 20);
    const captureRingGeo = new THREE.RingGeometry(0.32, 0.43, 28);
    captureRingGeo.rotateX(-Math.PI / 2);
    const labelGeo = new THREE.PlaneGeometry(0.38, 0.38);
    labelGeo.rotateX(-Math.PI / 2);

    disposableGeometries.push(
      frameGeo,
      trimGeo,
      tileGeo,
      highlightPlaneGeo,
      dotGeo,
      captureRingGeo,
      labelGeo
    );

    const frameMat = new THREE.MeshStandardMaterial({ color: 0x1a1230, roughness: 0.45, metalness: 0.25 });
    const trimMat = new THREE.MeshStandardMaterial({ color: 0xd4a243, roughness: 0.28, metalness: 0.72 });
    disposableMaterials.push(frameMat, trimMat);

    const frameMesh = new THREE.Mesh(frameGeo, frameMat);
    frameMesh.position.y = 0.01;
    frameMesh.receiveShadow = true;
    boardGroup.add(frameMesh);

    const trimMesh = new THREE.Mesh(trimGeo, trimMat);
    trimMesh.position.y = 0.02;
    boardGroup.add(trimMesh);

    const lightMaterials: THREE.MeshStandardMaterial[] = [];
    const darkMaterials: THREE.MeshStandardMaterial[] = [];
    const coordLabelMeshes: Array<{ mesh: THREE.Mesh; type: 'file' | 'rank'; idx: number; side: 'near' | 'far' }> = [];

    const rebuildTheme = (targetTheme: BoardTheme) => {
      const palette = BOARD_PALETTES[targetTheme] || BOARD_PALETTES.royal;
      frameMat.color.set(palette.frameHex);
      trimMat.color.setHex(palette.trimHex);

      lightMaterials.forEach((m) => m.dispose());
      darkMaterials.forEach((m) => m.dispose());
      lightMaterials.length = 0;
      darkMaterials.length = 0;

      for (let v = 0; v < 4; v++) {
        const ltTex = createSquareTexture(palette.lightHex, palette.lightAccent, v + 1, maxAniso);
        const dkTex = createSquareTexture(palette.darkHex, palette.darkAccent, v + 11, maxAniso);
        disposableTextures.push(ltTex, dkTex);

        lightMaterials.push(
          new THREE.MeshStandardMaterial({ map: ltTex, roughness: 0.42, metalness: 0.06 })
        );
        darkMaterials.push(
          new THREE.MeshStandardMaterial({ map: dkTex, roughness: 0.48, metalness: 0.08 })
        );
      }

      // Assign materials to 64 tiles
      for (let rIdx = 0; rIdx < 8; rIdx++) {
        for (let fIdx = 0; fIdx < 8; fIdx++) {
          const sq = `${FILES[fIdx]}${8 - rIdx}`;
          const mesh = squareMeshes.get(sq);
          if (!mesh) continue;
          const isLight = (rIdx + fIdx) % 2 === 0;
          const variant = (rIdx * 3 + fIdx) % 4;
          mesh.material = isLight ? lightMaterials[variant] : darkMaterials[variant];
        }
      }

      // Update coordinate rim labels
      coordLabelMeshes.forEach((entry) => {
        const text = entry.type === 'file' ? FILES[entry.idx] : String(entry.idx + 1);
        const tex = createLabelTexture(text, palette.coordBg, palette.coordText, maxAniso);
        disposableTextures.push(tex);
        const mat = entry.mesh.material as THREE.MeshBasicMaterial;
        mat.map = tex;
        mat.needsUpdate = true;
      });
    };

    // Build 64 interactive squares + overlays
    for (let rIdx = 0; rIdx < 8; rIdx++) {
      for (let fIdx = 0; fIdx < 8; fIdx++) {
        const sq = `${FILES[fIdx]}${8 - rIdx}`;
        const pos = sqToWorld(sq);

        const sqMesh = new THREE.Mesh(tileGeo, frameMat);
        sqMesh.position.set(pos.x, BOARD_TOP_Y - 0.04, pos.z);
        sqMesh.receiveShadow = true;
        sqMesh.userData = { square: sq };
        boardGroup.add(sqMesh);
        squareMeshes.set(sq, sqMesh);

        const hlMat = new THREE.MeshBasicMaterial({
          color: 0xf5b841,
          transparent: true,
          opacity: 0,
          depthWrite: false,
        });
        disposableMaterials.push(hlMat);
        const hlMesh = new THREE.Mesh(highlightPlaneGeo, hlMat);
        hlMesh.position.set(pos.x, BOARD_TOP_Y + 0.004, pos.z);
        hlMesh.visible = false;
        boardGroup.add(hlMesh);
        squareHighlights.set(sq, hlMesh);

        const dotMat = new THREE.MeshBasicMaterial({
          color: 0xfcd34d,
          transparent: true,
          opacity: 0.85,
        });
        disposableMaterials.push(dotMat);
        const dotMesh = new THREE.Mesh(dotGeo, dotMat);
        dotMesh.position.set(pos.x, BOARD_TOP_Y + 0.02, pos.z);
        dotMesh.visible = false;
        boardGroup.add(dotMesh);
        markerMeshes.set(sq, dotMesh);

        const ringMat = new THREE.MeshBasicMaterial({
          color: 0xf59e0b,
          transparent: true,
          opacity: 0.9,
          side: THREE.DoubleSide,
        });
        disposableMaterials.push(ringMat);
        const ringMesh = new THREE.Mesh(captureRingGeo, ringMat);
        ringMesh.position.set(pos.x, BOARD_TOP_Y + 0.015, pos.z);
        ringMesh.visible = false;
        boardGroup.add(ringMesh);
        ringMeshes.set(sq, ringMesh);
      }
    }

    // Rank & File border decals along perimeter
    for (let i = 0; i < 8; i++) {
      const fMatNear = new THREE.MeshBasicMaterial({ transparent: true });
      const fMeshNear = new THREE.Mesh(labelGeo, fMatNear);
      fMeshNear.position.set((i - 3.5) * 1.0, 0.205, 4.32);
      boardGroup.add(fMeshNear);
      coordLabelMeshes.push({ mesh: fMeshNear, type: 'file', idx: i, side: 'near' });
      disposableMaterials.push(fMatNear);

      const fMatFar = new THREE.MeshBasicMaterial({ transparent: true });
      const fMeshFar = new THREE.Mesh(labelGeo, fMatFar);
      fMeshFar.position.set((i - 3.5) * 1.0, 0.205, -4.32);
      fMeshFar.rotation.y = Math.PI;
      boardGroup.add(fMeshFar);
      coordLabelMeshes.push({ mesh: fMeshFar, type: 'file', idx: i, side: 'far' });
      disposableMaterials.push(fMatFar);

      const rMatLeft = new THREE.MeshBasicMaterial({ transparent: true });
      const rMeshLeft = new THREE.Mesh(labelGeo, rMatLeft);
      rMeshLeft.position.set(-4.32, 0.205, (3.5 - i) * 1.0);
      boardGroup.add(rMeshLeft);
      coordLabelMeshes.push({ mesh: rMeshLeft, type: 'rank', idx: i, side: 'near' });
      disposableMaterials.push(rMatLeft);

      const rMatRight = new THREE.MeshBasicMaterial({ transparent: true });
      const rMeshRight = new THREE.Mesh(labelGeo, rMatRight);
      rMeshRight.position.set(4.32, 0.205, (3.5 - i) * 1.0);
      rMeshRight.rotation.y = Math.PI;
      boardGroup.add(rMeshRight);
      coordLabelMeshes.push({ mesh: rMeshRight, type: 'rank', idx: i, side: 'far' });
      disposableMaterials.push(rMatRight);
    }

    rebuildTheme(activeTheme);

    // Piece Management with persistent identity pooling & smooth interpolation
    const pieceGeos = createPieceGeometriesCache();
    const pieceMats = createPieceMaterialBundle();
    const piecesLayer = new THREE.Group();
    scene.add(piecesLayer);

    interface ActivePieceObj {
      id: string;
      type: PieceSymbol;
      color: Color;
      square: string;
      group: THREE.Group;
      startPos: THREE.Vector3;
      targetPos: THREE.Vector3;
      animProgress: number; // 0..1
      isHop: boolean;
    }

    let activePieces: ActivePieceObj[] = [];

    const syncBoardPieces = () => {
      const { chess: curChess, reducedMotion } = propsRef.current;
      const board = curChess.board();
      const desired: Array<{ square: string; type: PieceSymbol; color: Color; target: THREE.Vector3 }> = [];

      for (let r = 0; r < 8; r++) {
        for (let c = 0; c < 8; c++) {
          const p = board[r][c];
          if (!p) continue;
          const sq = `${FILES[c]}${8 - r}`;
          desired.push({
            square: sq,
            type: p.type,
            color: p.color,
            target: sqToWorld(sq),
          });
        }
      }

      const nextPieces: ActivePieceObj[] = [];
      const usedPrev = new Set<ActivePieceObj>();

      // Pass 1: exact same square + type + color stay put
      const unmatchedDesired: typeof desired = [];
      for (const item of desired) {
        const match = activePieces.find(
          (ap) =>
            !usedPrev.has(ap) &&
            ap.square === item.square &&
            ap.type === item.type &&
            ap.color === item.color
        );
        if (match) {
          usedPrev.add(match);
          nextPieces.push(match);
        } else {
          unmatchedDesired.push(item);
        }
      }

      // Pass 2: match moved piece of same type + color by closest distance so it slides/leaps smoothly!
      const remainingDesired: typeof desired = [];
      for (const item of unmatchedDesired) {
        let bestMatch: ActivePieceObj | null = null;
        let bestDist = Infinity;
        for (const ap of activePieces) {
          if (usedPrev.has(ap) || ap.type !== item.type || ap.color !== item.color) continue;
          const d = ap.group.position.distanceTo(item.target);
          if (d < bestDist) {
            bestDist = d;
            bestMatch = ap;
          }
        }
        if (bestMatch) {
          usedPrev.add(bestMatch);
          bestMatch.square = item.square;
          bestMatch.startPos.copy(bestMatch.group.position);
          bestMatch.targetPos.copy(item.target);
          bestMatch.animProgress = reducedMotion ? 1 : 0;
          bestMatch.isHop = item.type === 'n';
          if (reducedMotion) bestMatch.group.position.copy(item.target);
          nextPieces.push(bestMatch);
        } else {
          remainingDesired.push(item);
        }
      }

      // Remove captured or replaced pieces
      for (const ap of activePieces) {
        if (!usedPrev.has(ap)) {
          piecesLayer.remove(ap.group);
        }
      }

      // Spawn any newly appearing / promoted pieces
      for (const item of remainingDesired) {
        const grp = buildStauntonPiece(item.type, item.color, pieceGeos, pieceMats, !isSoftwareGl);
        grp.position.copy(item.target);
        grp.userData = { square: item.square, color: item.color, type: item.type };
        piecesLayer.add(grp);
        nextPieces.push({
          id: `${item.color}${item.type}-${item.square}-${Math.random()}`,
          type: item.type,
          color: item.color,
          square: item.square,
          group: grp,
          startPos: item.target.clone(),
          targetPos: item.target.clone(),
          animProgress: 1,
          isHop: false,
        });
      }

      // Keep userData square synced for raycasting
      for (const ap of nextPieces) {
        ap.group.traverse((obj: THREE.Object3D) => {
          obj.userData.square = ap.square;
        });
      }

      activePieces = nextPieces;
    };

    const syncMarkers = () => {
      const {
        selectedSquare: sel,
        legalMovesForSelected: legals,
        lastMove: lm,
        highlightSquares: hls,
        hintMove: hm,
        illegalFlashSq: badSq,
        inCheck: chk,
        turn: trn,
        chess: curChess,
      } = propsRef.current;

      const board = curChess.board();
      let kingInCheckSq: string | null = null;
      if (chk) {
        for (let r = 0; r < 8; r++) {
          for (let c = 0; c < 8; c++) {
            const p = board[r][c];
            if (p && p.type === 'k' && p.color === trn) {
              kingInCheckSq = `${FILES[c]}${8 - r}`;
            }
          }
        }
      }

      for (const [sq, hlMesh] of squareHighlights.entries()) {
        const mat = hlMesh.material as THREE.MeshBasicMaterial;
        const piece = curChess.get(sq as Square);
        const isLegal = legals.has(sq);

        if (badSq === sq) {
          mat.color.setHex(0xf43f5e);
          mat.opacity = 0.65;
          hlMesh.visible = true;
        } else if (kingInCheckSq === sq) {
          mat.color.setHex(0xe11d48);
          mat.opacity = 0.62;
          hlMesh.visible = true;
        } else if (sel === sq) {
          mat.color.setHex(0xfbbf24);
          mat.opacity = 0.5;
          hlMesh.visible = true;
        } else if (hm && (hm.from === sq || hm.to === sq)) {
          mat.color.setHex(0x34d399);
          mat.opacity = 0.48;
          hlMesh.visible = true;
        } else if (hls.includes(sq)) {
          mat.color.setHex(0xa78bfa);
          mat.opacity = 0.42;
          hlMesh.visible = true;
        } else if (lm && (lm.from === sq || lm.to === sq)) {
          mat.color.setHex(0xf59e0b);
          mat.opacity = 0.34;
          hlMesh.visible = true;
        } else {
          hlMesh.visible = false;
        }

        const dot = markerMeshes.get(sq)!;
        const ring = ringMeshes.get(sq)!;
        if (isLegal && !piece) {
          dot.visible = true;
          ring.visible = false;
        } else if (isLegal && piece) {
          dot.visible = false;
          ring.visible = true;
        } else {
          dot.visible = false;
          ring.visible = false;
        }
      }
    };

    sceneSyncRef.current = { syncBoardPieces, syncMarkers, rebuildTheme };
    syncBoardPieces();
    syncMarkers();

    // Responsive camera distance calculation so ALL 64 squares and 32 pieces fit without clipping or scroll
    const computeResponsiveMinRadius = (w: number, h: number) => {
      const aspect = Math.max(0.55, w / Math.max(1, h));
      const baseDist = aspect < 1 ? 11.6 / Math.pow(aspect, 0.72) : 11.8;
      return Math.min(18.5, Math.max(11.4, baseDist));
    };

    const initialSph = getDefaultCameraSpherical(propsRef.current.orientation);
    let camTransition: { active: boolean; azimuth: number; polar: number; radius: number } = {
      active: false,
      azimuth: initialSph.azimuth,
      polar: initialSph.polar,
      radius: computeResponsiveMinRadius(width, height),
    };

    const applySphericalImmediate = (az: number, pol: number, rad: number) => {
      const sinP = Math.sin(pol);
      camera.position.set(
        rad * sinP * Math.sin(az),
        BOARD_TOP_Y + rad * Math.cos(pol),
        rad * sinP * Math.cos(az)
      );
      camera.lookAt(0, BOARD_TOP_Y, 0);
      controls.update();
    };
    applySphericalImmediate(camTransition.azimuth, camTransition.polar, camTransition.radius);

    let userInteracted = false;
    controls.addEventListener('start', () => {
      camTransition.active = false;
      userInteracted = true;
    });

    cameraApiRef.current = {
      rotateBy: (deltaAz) => {
        userInteracted = true;
        const offset = camera.position.clone().sub(controls.target);
        const sph = new THREE.Spherical().setFromVector3(offset);
        camTransition = {
          active: true,
          azimuth: sph.theta + deltaAz,
          polar: Math.min(controls.maxPolarAngle, Math.max(controls.minPolarAngle, sph.phi)),
          radius: sph.radius,
        };
      },
      setPolar: (polar) => {
        userInteracted = true;
        const offset = camera.position.clone().sub(controls.target);
        const sph = new THREE.Spherical().setFromVector3(offset);
        camTransition = {
          active: true,
          azimuth: sph.theta,
          polar: Math.min(controls.maxPolarAngle, Math.max(controls.minPolarAngle, polar)),
          radius: sph.radius,
        };
      },
      zoomBy: (deltaRad) => {
        userInteracted = true;
        const offset = camera.position.clone().sub(controls.target);
        const sph = new THREE.Spherical().setFromVector3(offset);
        camTransition = {
          active: true,
          azimuth: sph.theta,
          polar: sph.phi,
          radius: Math.min(controls.maxDistance, Math.max(controls.minDistance, sph.radius + deltaRad)),
        };
      },
      reset: () => {
        const w = Math.max(container.clientWidth, 280);
        const h = Math.max(container.clientHeight, 260);
        const def = getDefaultCameraSpherical(propsRef.current.orientation);
        camTransition = {
          active: true,
          azimuth: def.azimuth,
          polar: def.polar,
          radius: computeResponsiveMinRadius(w, h),
        };
      },
    };

    // ResizeObserver keeps entire board cleanly framed at any viewport size
    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = Math.max(entry.contentRect.width, 200);
        const h = Math.max(entry.contentRect.height, 200);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h, false);
        if (!userInteracted) {
          const def = getDefaultCameraSpherical(propsRef.current.orientation);
          applySphericalImmediate(def.azimuth, def.polar, computeResponsiveMinRadius(w, h));
        }
      }
    });
    resizeObserver.observe(container);

    // Pointer Raycasting with drag threshold (< 6px) so Orbit drags never trigger move clicks
    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2();
    let downX = 0;
    let downY = 0;

    const handlePointerDown = (e: PointerEvent) => {
      downX = e.clientX;
      downY = e.clientY;
    };

    const handlePointerUp = (e: PointerEvent) => {
      const dist = Math.hypot(e.clientX - downX, e.clientY - downY);
      if (dist > 7) return; // User orbited camera

      const rect = renderer.domElement.getBoundingClientRect();
      pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

      raycaster.setFromCamera(pointerNdc, camera);
      const targets: THREE.Object3D[] = [...squareMeshes.values(), piecesLayer];
      const hits = raycaster.intersectObjects(targets, true);
      if (hits.length === 0) return;

      let clickedSq: string | null = null;
      for (const hit of hits) {
        let obj: THREE.Object3D | null = hit.object;
        while (obj) {
          if (typeof obj.userData?.square === 'string') {
            clickedSq = obj.userData.square;
            break;
          }
          obj = obj.parent;
        }
        if (clickedSq) break;
      }

      if (!clickedSq) return;
      const sq = clickedSq as Square;
      const p = propsRef.current;

      if (p.onSquareClick) p.onSquareClick(sq);
      if (p.squareClickMode || !p.interactive) return;
      if (p.allowedColor !== 'both' && p.turn !== p.allowedColor) return;

      if (p.selectedSquare) {
        if (p.selectedSquare === sq) {
          setSelectedSquare(null);
          return;
        }

        if (p.legalMovesForSelected.has(sq)) {
          const moves = p.chess.moves({ square: p.selectedSquare, verbose: true }).filter((m) => m.to === sq);
          if (moves.some((m) => Boolean(m.promotion))) {
            setPendingPromotion({ from: p.selectedSquare, to: sq, color: p.turn });
            setSelectedSquare(null);
            return;
          }
          p.onMove?.({ from: p.selectedSquare, to: sq });
          setSelectedSquare(null);
          return;
        }

        // Check if clicking another own piece -> switch selection cleanly
        const targetPiece = p.chess.get(sq);
        if (
          targetPiece &&
          targetPiece.color === p.turn &&
          (p.allowedColor === 'both' || targetPiece.color === p.allowedColor)
        ) {
          setSelectedSquare(sq);
          return;
        }

        // Illegal move attempt callback with plain-English explanation!
        if (p.onIllegalMoveAttempt) {
          const reason = explainIllegalMove(p.fen, p.selectedSquare, sq);
          p.onIllegalMoveAttempt({ from: p.selectedSquare, to: sq, reason });
          setIllegalFlashSq(sq);
          window.setTimeout(() => setIllegalFlashSq(null), 950);
        }
        setSelectedSquare(null);
        return;
      }

      const piece = p.chess.get(sq);
      if (piece && piece.color === p.turn && (p.allowedColor === 'both' || piece.color === p.allowedColor)) {
        setSelectedSquare(sq);
      }
    };

    renderer.domElement.addEventListener('pointerdown', handlePointerDown);
    renderer.domElement.addEventListener('pointerup', handlePointerUp);

    // Main Render Loop (adaptive for GPU vs software WebGL)
    let disposed = false;
    let rafId = 0;
    let lastTime = performance.now();

    const tick = (now: number) => {
      if (disposed) return;
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      const p = propsRef.current;

      // Animate moving pieces smoothly
      for (const ap of activePieces) {
        if (ap.animProgress < 1) {
          ap.animProgress = Math.min(1, ap.animProgress + dt * 4.4);
          const ease = 1 - Math.pow(1 - ap.animProgress, 3);
          ap.group.position.lerpVectors(ap.startPos, ap.targetPos, ease);
          if (ap.isHop) {
            ap.group.position.y = BOARD_TOP_Y + Math.sin(ap.animProgress * Math.PI) * 0.72;
          } else {
            ap.group.position.y = BOARD_TOP_Y + Math.sin(ap.animProgress * Math.PI) * 0.14;
          }
          if (ap.animProgress >= 1) {
            ap.group.position.copy(ap.targetPos);
          }
        } else if (p.selectedSquare === ap.square && !p.reducedMotion) {
          ap.group.position.y = BOARD_TOP_Y + 0.14;
        } else {
          ap.group.position.y = THREE.MathUtils.damp(ap.group.position.y, BOARD_TOP_Y, 16, dt);
        }
      }

      // Gentle hero showcase rotation if enabled & untouched
      if (p.demoOrbit && !userInteracted && !p.reducedMotion && !camTransition.active) {
        const offset = camera.position.clone().sub(controls.target);
        const sph = new THREE.Spherical().setFromVector3(offset);
        sph.theta += dt * 0.16;
        offset.setFromSpherical(sph);
        camera.position.copy(controls.target).add(offset);
        camera.lookAt(controls.target);
      }

      // Smooth camera transition
      if (camTransition.active) {
        const offset = camera.position.clone().sub(controls.target);
        const sph = new THREE.Spherical().setFromVector3(offset);
        const lambda = p.reducedMotion ? 50 : 10;

        // Shortest-angle interpolation on azimuth
        let diffAz = ((camTransition.azimuth - sph.theta + Math.PI) % (Math.PI * 2)) - Math.PI;
        if (diffAz < -Math.PI) diffAz += Math.PI * 2;

        sph.theta += diffAz * (1 - Math.exp(-lambda * dt));
        sph.phi = THREE.MathUtils.damp(sph.phi, camTransition.polar, lambda, dt);
        sph.radius = THREE.MathUtils.damp(sph.radius, camTransition.radius, lambda, dt);
        offset.setFromSpherical(sph);
        camera.position.copy(controls.target).add(offset);

        if (
          Math.abs(diffAz) < 0.008 &&
          Math.abs(sph.phi - camTransition.polar) < 0.008 &&
          Math.abs(sph.radius - camTransition.radius) < 0.02
        ) {
          camTransition.active = false;
        }
      }

      controls.update();
      renderer.render(scene, camera);

      if (isSoftwareGl) {
        window.setTimeout(() => {
          if (!disposed) rafId = requestAnimationFrame(tick);
        }, 42);
      } else {
        rafId = requestAnimationFrame(tick);
      }
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      renderer.domElement.removeEventListener('pointerdown', handlePointerDown);
      renderer.domElement.removeEventListener('pointerup', handlePointerUp);
      renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
      controls.dispose();
      envRT.dispose();
      pmrem.dispose();
      disposePieceGeometriesCache(pieceGeos);
      disposePieceMaterialBundle(pieceMats);
      disposableGeometries.forEach((g) => g.dispose());
      disposableMaterials.forEach((m) => m.dispose());
      lightMaterials.forEach((m) => m.dispose());
      darkMaterials.forEach((m) => m.dispose());
      disposableTextures.forEach((t) => t.dispose());
      renderer.dispose();
    };
  }, []);

  // Sync pieces when FEN changes
  useEffect(() => {
    sceneSyncRef.current?.syncBoardPieces();
  }, [fen]);

  // Sync markers when highlights/selection/check change
  useEffect(() => {
    sceneSyncRef.current?.syncMarkers();
  }, [fen, selectedSquare, legalMovesForSelected, lastMove, highlightSquares, hintMove, illegalFlashSq, inCheck, turn]);

  // Sync theme live
  useEffect(() => {
    sceneSyncRef.current?.rebuildTheme(activeTheme);
  }, [activeTheme]);

  // Reset camera smoothly when board orientation flips
  useEffect(() => {
    cameraApiRef.current?.reset();
  }, [orientation]);

  if (webglFailed) {
    const boardRows = orientation === 'w' ? RANKS : [...RANKS].reverse();
    const boardFiles = orientation === 'w' ? FILES : [...FILES].reverse();

    const handleFallbackSquareClick = (sq: Square) => {
      if (onSquareClick) onSquareClick(sq);
      if (squareClickMode || !interactive) return;
      if (allowedColor !== 'both' && turn !== allowedColor) return;

      if (selectedSquare) {
        if (selectedSquare === sq) {
          setSelectedSquare(null);
          return;
        }
        if (legalMovesForSelected.has(sq)) {
          const moves = chess.moves({ square: selectedSquare, verbose: true }).filter((m) => m.to === sq);
          if (moves.some((m) => Boolean(m.promotion))) {
            setPendingPromotion({ from: selectedSquare, to: sq, color: turn });
            setSelectedSquare(null);
            return;
          }
          onMove?.({ from: selectedSquare, to: sq });
          setSelectedSquare(null);
          return;
        }
        const targetPiece = chess.get(sq);
        if (targetPiece && targetPiece.color === turn && (allowedColor === 'both' || targetPiece.color === allowedColor)) {
          setSelectedSquare(sq);
          return;
        }
        if (onIllegalMoveAttempt) {
          onIllegalMoveAttempt({ from: selectedSquare, to: sq, reason: explainIllegalMove(fen, selectedSquare, sq) });
        }
        setSelectedSquare(null);
        return;
      }

      const piece = chess.get(sq);
      if (piece && piece.color === turn && (allowedColor === 'both' || piece.color === allowedColor)) {
        setSelectedSquare(sq);
      }
    };

    return (
      <div className="rounded-2xl border border-amber-300/25 bg-[#0c081d] p-3 relative">
        <div className="aspect-square max-h-[min(54dvh,420px)] mx-auto grid grid-cols-8 grid-rows-8 rounded-xl overflow-hidden border border-amber-300/30">
          {boardRows.map((rk) =>
            boardFiles.map((fl) => {
              const sq = `${fl}${rk}` as Square;
              const isLight = (FILES.indexOf(fl) + Number(rk)) % 2 === 1;
              const piece = chess.get(sq);
              const isSel = selectedSquare === sq;
              const isLegal = legalMovesForSelected.has(sq);
              const isLast = lastMove && (lastMove.from === sq || lastMove.to === sq);
              const isHl = highlightSquares.includes(sq);

              return (
                <button
                  key={sq}
                  type="button"
                  onClick={() => handleFallbackSquareClick(sq)}
                  aria-label={`Square ${sq}`}
                  className={`relative flex items-center justify-center p-0.5 ${
                    isLight ? 'bg-[#e6d5b8]' : 'bg-[#3b2559]'
                  } ${isSel ? 'ring-2 ring-inset ring-amber-300' : isLast ? 'ring-2 ring-inset ring-purple-300/70' : isHl ? 'ring-2 ring-inset ring-emerald-400' : ''}`}
                >
                  {piece && <ChessPiece3D type={piece.type} color={piece.color} className="w-[84%] h-[84%]" />}
                  {isLegal && !piece && <span className="w-2.5 h-2.5 rounded-full bg-emerald-400/85" />}
                  {isLegal && piece && <span className="absolute inset-0.5 rounded-full border-2 border-rose-400/90 pointer-events-none" />}
                </button>
              );
            })
          )}
        </div>
        {pendingPromotion && (
          <div className="absolute inset-0 z-30 flex items-center justify-center bg-[#070514]/88 p-4 rounded-2xl">
            <div className="rounded-2xl p-4 max-w-xs w-full text-center bg-[#161033] border border-amber-300/40 shadow-2xl">
              <h4 className="font-display text-sm font-bold text-amber-200 mb-3">Choose Promotion Piece</h4>
              <div className="grid grid-cols-4 gap-2">
                {(['q', 'r', 'b', 'n'] as const).map((promo) => (
                  <button
                    key={promo}
                    type="button"
                    onClick={() => {
                      onMove?.({ from: pendingPromotion.from, to: pendingPromotion.to, promotion: promo });
                      setPendingPromotion(null);
                    }}
                    className="p-2 rounded-xl bg-white/5 hover:bg-amber-400/20 border border-purple-300/25 text-xs font-semibold text-amber-100 uppercase"
                  >
                    {promo}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-amber-300/25 bg-[#0c081d] shadow-[0_24px_60px_-15px_rgba(4,2,18,0.92)] overflow-hidden">
      {/* Isolated WebGL 3D Canvas Container (Viewport-clamped so all 64 squares & 32 pieces stay visible without scrolling) */}
      <div
        className={`relative w-full ${
          compact
            ? 'h-[min(50dvh,350px)] sm:h-[min(56dvh,430px)] lg:h-[clamp(340px,calc(100dvh-250px),520px)]'
            : 'h-[min(54dvh,380px)] sm:h-[min(60dvh,460px)] lg:h-[clamp(370px,calc(100dvh-230px),540px)]'
        }`}
      >
        <div
          ref={mountRef}
          aria-label="Interactive 3D Chessboard"
          className="w-full h-full cursor-grab active:cursor-grabbing"
        />

        {/* Pawn Promotion Picker (Opaque panel without backdrop-filter over WebGL) */}
        {pendingPromotion && (
          <div className="absolute inset-0 z-30 flex items-center justify-center bg-[#070514]/88 p-4">
            <div className="rounded-2xl p-5 max-w-xs w-full text-center bg-[#161033] border border-amber-300/40 shadow-2xl">
              <h4 className="font-display text-base font-bold text-amber-200 mb-1">
                Pawn Promotion
              </h4>
              <p className="text-xs text-slate-300 mb-4">
                Choose the piece your pawn transforms into:
              </p>
              <div className="grid grid-cols-4 gap-2">
                {(['q', 'r', 'b', 'n'] as PieceSymbol[]).map((promo) => (
                  <button
                    key={promo}
                    type="button"
                    onClick={() => {
                      onMove?.({
                        from: pendingPromotion.from,
                        to: pendingPromotion.to,
                        promotion: promo as 'q' | 'r' | 'b' | 'n',
                      });
                      setPendingPromotion(null);
                    }}
                    className="flex flex-col items-center gap-1 p-2.5 rounded-xl bg-white/5 hover:bg-amber-400/20 border border-purple-300/25 hover:border-amber-300/60 transition-colors"
                  >
                    <span className="text-lg font-display font-bold text-amber-200 uppercase">
                      {promo === 'q' ? '♕' : promo === 'r' ? '♖' : promo === 'b' ? '♗' : '♘'}
                    </span>
                    <span className="text-[11px] font-medium text-slate-200">
                      {promo === 'q' ? 'Queen' : promo === 'r' ? 'Rook' : promo === 'b' ? 'Bishop' : 'Knight'}
                    </span>
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => setPendingPromotion(null)}
                className="mt-4 text-xs text-slate-400 hover:text-slate-200"
              >
                Cancel
              </button>
            </div>
          </div>
        )}
      </div>

      {/* 3D Camera Controls Bar placed cleanly outside the canvas */}
      {showCameraBar && (
        <div className="border-t border-purple-300/15 bg-[#0a0719] px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="text-slate-400 hidden sm:inline">
            Drag to orbit · Scroll to zoom · Click piece to move
          </span>
          <div className="flex flex-wrap items-center gap-1.5 ml-auto">
            <button
              type="button"
              onClick={() => cameraApiRef.current?.rotateBy(-Math.PI / 4)}
              title="Rotate 3D Board Left"
              className="px-2.5 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 border border-purple-300/15 text-slate-200 inline-flex items-center gap-1"
            >
              <RotateCcw className="w-3.5 h-3.5 text-amber-300" />
              <span className="hidden md:inline">Rotate L</span>
            </button>
            <button
              type="button"
              onClick={() => cameraApiRef.current?.rotateBy(Math.PI / 4)}
              title="Rotate 3D Board Right"
              className="px-2.5 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 border border-purple-300/15 text-slate-200 inline-flex items-center gap-1"
            >
              <RotateCw className="w-3.5 h-3.5 text-amber-300" />
              <span className="hidden md:inline">Rotate R</span>
            </button>
            <button
              type="button"
              onClick={() => cameraApiRef.current?.zoomBy(-1.6)}
              title="Zoom In"
              className="px-2.5 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 border border-purple-300/15 text-slate-200 inline-flex items-center gap-1"
            >
              <ZoomIn className="w-3.5 h-3.5 text-amber-300" />
            </button>
            <button
              type="button"
              onClick={() => cameraApiRef.current?.zoomBy(1.6)}
              title="Zoom Out"
              className="px-2.5 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 border border-purple-300/15 text-slate-200 inline-flex items-center gap-1"
            >
              <ZoomOut className="w-3.5 h-3.5 text-amber-300" />
            </button>
            <button
              type="button"
              onClick={() => cameraApiRef.current?.setPolar(0.24)}
              title="Overhead Viewing Angle"
              className="px-2.5 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 border border-purple-300/15 text-slate-200 inline-flex items-center gap-1"
            >
              <span className="hidden md:inline">Top Angle</span>
              <span className="md:hidden">Top</span>
            </button>
            <button
              type="button"
              onClick={() => cameraApiRef.current?.reset()}
              title="Reset 3D Camera"
              className="px-2.5 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 border border-purple-300/15 text-slate-200 inline-flex items-center gap-1"
            >
              <Compass className="w-3.5 h-3.5 text-purple-300" />
              Reset View
            </button>
            {onFlipBoard && (
              <button
                type="button"
                onClick={onFlipBoard}
                title="Flip Board Side"
                className="px-2.5 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 border border-purple-300/15 text-slate-200 inline-flex items-center gap-1"
              >
                <FlipVertical2 className="w-3.5 h-3.5 text-amber-300" />
                Flip
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
