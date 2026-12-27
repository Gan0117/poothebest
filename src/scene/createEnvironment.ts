import * as THREE from 'three';
import type { ShopId } from '../types/game';
import {
  createEmissiveMaterial,
  createGlossyMaterial,
  createShadowBlob,
  createVinylMaterial,
  disposeObject3D,
} from './materials';
import { createStool, type StoolHandle, type StoolVisualSpec } from './createStool';
import type { SceneMode } from './StageCanvas';

export interface EnvironmentHandle {
  group: THREE.Group;
  streetGroup: THREE.Group;
  homeFacadeGroup: THREE.Group;
  shopFacadeGroups: Record<ShopId, THREE.Group>;
  wardrobeGroup: THREE.Group;
  toiletGroup: THREE.Group;
  stageGroup: THREE.Group;
  revealDecorGroup: THREE.Group;
  appraiseDecorGroup: THREE.Group;
  skyColorDay: THREE.Color;
  skyColorNight: THREE.Color;
  setMode: (mode: SceneMode) => void;
  setNight: (isNight: boolean) => void;
  setShop: (shopId: ShopId | null | undefined) => void;
  setRankedStool: (spec: StoolVisualSpec | null) => void;
  update: (t: number) => void;
}

interface EmissiveEntry {
  mat: THREE.MeshStandardMaterial;
  day: number;
  night: number;
}

/** Generates a clean Malaysian kopitiam ceramic tile grid texture. */
function makeTileTexture(baseHex: string, groutHex: string, cells = 6): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = baseHex;
    ctx.fillRect(0, 0, size, size);
    const step = size / cells;
    ctx.strokeStyle = groutHex;
    ctx.lineWidth = 4;
    for (let i = 0; i <= cells; i++) {
      const p = i * step;
      ctx.beginPath();
      ctx.moveTo(p, 0);
      ctx.lineTo(p, size);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, p);
      ctx.lineTo(size, p);
      ctx.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Generates striped awning texture with custom two colors. */
function makeStripedAwningTexture(colorA: string, colorB: string, stripes = 10): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const w = canvas.width / stripes;
    for (let i = 0; i < stripes; i++) {
      ctx.fillStyle = i % 2 === 0 ? colorA : colorB;
      ctx.fillRect(i * w, 0, w, canvas.height);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Helper to paint a crisp canvas signboard. */
function makeCustomSignTexture(
  bg: string,
  border: string,
  topText: string,
  topColor: string,
  subText: string,
  subColor: string,
  opts?: { width?: number; height?: number; topFont?: string; subFont?: string; innerBg?: string },
): THREE.CanvasTexture {
  const width = opts?.width ?? 512;
  const height = opts?.height ?? 160;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = border;
    ctx.fillRect(0, 0, width, height);
    ctx.fillStyle = opts?.innerBg ?? bg;
    ctx.fillRect(10, 10, width - 20, height - 20);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = topColor;
    ctx.font = opts?.topFont ?? 'bold 48px "Noto Sans SC", "Microsoft YaHei", sans-serif';
    ctx.fillText(topText, width / 2, height * 0.41);
    ctx.fillStyle = subColor;
    ctx.font = opts?.subFont ?? 'bold 28px "Fredoka", "Segoe UI", sans-serif';
    ctx.fillText(subText, width / 2, height * 0.74);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Generates live football match projector texture for the Mamak big screen. */
function makeMamakTvTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 288;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    // Vibrant pitch background
    ctx.fillStyle = '#1E7E45';
    ctx.fillRect(0, 0, 512, 288);
    // Alternating grass stripes
    ctx.fillStyle = '#259352';
    for (let i = 0; i < 8; i += 2) {
      ctx.fillRect(i * 64, 0, 64, 288);
    }
    // White field markings
    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.lineWidth = 4;
    ctx.strokeRect(24, 34, 464, 232);
    ctx.beginPath();
    ctx.moveTo(256, 34);
    ctx.lineTo(256, 266);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(256, 150, 44, 0, Math.PI * 2);
    ctx.stroke();
    // Little players (yellow vs red jerseys)
    const players: Array<[number, number, string]> = [
      [140, 120, '#FFD426'],
      [215, 165, '#FFD426'],
      [285, 118, '#FFD426'],
      [185, 195, '#E53935'],
      [300, 170, '#E53935'],
      [368, 130, '#E53935'],
      [70, 150, '#29B6F6'],
      [442, 150, '#F5F5F5'],
    ];
    for (const [x, y, c] of players) {
      ctx.fillStyle = c;
      ctx.beginPath();
      ctx.arc(x, y, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#181C2E';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    // Football
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(256, 146, 7, 0, Math.PI * 2);
    ctx.fill();

    // Live scoreboard overlay bar
    ctx.fillStyle = 'rgba(14, 18, 34, 0.88)';
    ctx.fillRect(14, 10, 290, 40);
    ctx.fillStyle = '#FF2E54';
    ctx.fillRect(22, 18, 52, 24);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 14px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('LIVE', 48, 30);
    ctx.textAlign = 'left';
    ctx.fillStyle = '#FFE066';
    ctx.font = 'bold 20px "Fredoka", sans-serif';
    ctx.fillText('MAS 2 - 1 THA', 84, 31);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#5EF2D1';
    ctx.font = 'bold 16px monospace';
    ctx.fillText("88'", 292, 31);

    // Bottom ticker
    ctx.fillStyle = 'rgba(255, 184, 0, 0.92)';
    ctx.fillRect(0, 260, 512, 28);
    ctx.fillStyle = '#181C2E';
    ctx.textAlign = 'center';
    ctx.font = 'bold 16px "Fredoka", "Noto Sans SC", sans-serif';
    ctx.fillText('GOALLL!! TEH TARIK SATU • MAMAK ARENA 24H', 256, 275);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Generates indigo Noren curtain texture with white Japanese crest & kanji. */
function makeNorenTexture(kanji: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 160;
  canvas.height = 192;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#1E325C';
    ctx.fillRect(0, 0, 160, 192);
    ctx.strokeStyle = 'rgba(255,255,255,0.22)';
    ctx.lineWidth = 4;
    ctx.strokeRect(8, 8, 144, 176);
    ctx.beginPath();
    ctx.arc(80, 96, 48, 0, Math.PI * 2);
    ctx.strokeStyle = '#FFF7E8';
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.fillStyle = '#FFF7E8';
    ctx.font = 'bold 58px "Noto Sans SC", "Yu Gothic", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(kanji, 80, 98);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Generates vertical wooden Japanese signboard texture. */
function makeVerticalJpSignTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 384;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#3B2314';
    ctx.fillRect(0, 0, 128, 384);
    ctx.fillStyle = '#F7EFE0';
    ctx.fillRect(10, 10, 108, 364);
    ctx.strokeStyle = '#C6382B';
    ctx.lineWidth = 5;
    ctx.strokeRect(16, 16, 96, 352);
    ctx.fillStyle = '#1F1A17';
    ctx.font = 'bold 64px "Noto Sans SC", "Yu Gothic", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('和', 64, 78);
    ctx.fillText('食', 64, 156);
    ctx.fillStyle = '#C6382B';
    ctx.font = 'bold 34px "Noto Sans SC", sans-serif';
    ctx.fillText('居', 64, 232);
    ctx.fillText('酒', 64, 276);
    ctx.fillText('屋', 64, 320);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Generates crisp Speedmart promo standee texture. */
function makePromoStandeeTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 192;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#FF5A1F';
    ctx.fillRect(0, 0, 192, 256);
    ctx.fillStyle = '#FFE600';
    ctx.fillRect(12, 12, 168, 70);
    ctx.fillStyle = '#D9261C';
    ctx.font = 'bold 34px "Fredoka", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('PROMO', 96, 48);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 28px "Fredoka", sans-serif';
    ctx.fillText('BEST BUY', 96, 126);
    ctx.fillStyle = '#FFE600';
    ctx.font = 'bold 48px "Fredoka", sans-serif';
    ctx.fillText('RM 1.99', 96, 185);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 18px sans-serif';
    ctx.fillText('SNACKS & DRINKS', 96, 230);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Small helper for iconic red Malaysian plastic kopitiam stool. */
function createPlasticStool(color = '#D63A32'): THREE.Group {
  const stool = new THREE.Group();
  const mat = createGlossyMaterial(color, 0.34, { metalness: 0.08 });
  const top = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.055, 0.36), mat);
  top.position.y = 0.46;
  top.castShadow = true;
  stool.add(top);

  const hole = new THREE.Mesh(
    new THREE.BoxGeometry(0.1, 0.062, 0.042),
    createVinylMaterial('#3F1210', 0.8),
  );
  hole.position.y = 0.46;
  stool.add(hole);

  for (const sx of [-1, 1] as const) {
    for (const sz of [-1, 1] as const) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.021, 0.46, 8), mat);
      leg.position.set(sx * 0.135, 0.23, sz * 0.135);
      leg.rotation.z = sx * -0.09;
      leg.rotation.x = sz * 0.09;
      leg.castShadow = true;
      stool.add(leg);
    }
  }
  return stool;
}

/** Foldable kopitiam round table. */
function createRoundTable(color = '#ECE8E0', radius = 0.52): THREE.Group {
  const tableGroup = new THREE.Group();
  const tableTop = new THREE.Mesh(
    new THREE.CylinderGeometry(radius, radius, 0.055, 22),
    createGlossyMaterial(color, 0.24),
  );
  tableTop.position.y = 0.76;
  tableTop.castShadow = true;
  tableGroup.add(tableTop);
  const legMat = createGlossyMaterial('#AEB4BE', 0.28, { metalness: 0.7 });
  for (const angle of [0, Math.PI / 2, Math.PI, Math.PI * 1.5]) {
    const tLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.76, 6), legMat);
    tLeg.position.set(Math.cos(angle) * (radius * 0.6), 0.38, Math.sin(angle) * (radius * 0.6));
    tableGroup.add(tLeg);
  }
  const tableShadow = createShadowBlob(radius * 1.1, radius * 1.1, 0.2);
  tableShadow.position.y = 0.008;
  tableGroup.add(tableShadow);
  return tableGroup;
}

/** Potted tropical palm for street curb charm. */
function createPottedPalm(): THREE.Group {
  const plant = new THREE.Group();
  const potMat = createVinylMaterial('#C46745', 0.65);
  const soilMat = createVinylMaterial('#513422', 0.9);
  const leafMat = createVinylMaterial('#3D9453', 0.54);

  const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.17, 0.36, 16), potMat);
  pot.position.y = 0.18;
  pot.castShadow = true;
  plant.add(pot);

  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.032, 8, 16), potMat);
  rim.position.y = 0.36;
  rim.rotation.x = Math.PI / 2;
  plant.add(rim);

  const soil = new THREE.Mesh(new THREE.CircleGeometry(0.21, 14), soilMat);
  soil.position.y = 0.365;
  soil.rotation.x = -Math.PI / 2;
  plant.add(soil);

  for (let i = 0; i < 6; i++) {
    const angle = (i / 6) * Math.PI * 2;
    const stem = new THREE.Group();
    stem.position.y = 0.36;
    stem.rotation.y = angle;
    const leaf = new THREE.Mesh(new THREE.CapsuleGeometry(0.075, 0.38, 4, 8), leafMat);
    leaf.position.set(0.16, 0.26, 0);
    leaf.scale.set(1.22, 1, 0.24);
    leaf.rotation.z = -0.62 - (i % 2) * 0.2;
    leaf.castShadow = true;
    stem.add(leaf);
    plant.add(stem);
  }
  return plant;
}

/** Puffy vinyl cloud cluster. */
function createCloud(scale = 1): THREE.Group {
  const c = new THREE.Group();
  const mat = createVinylMaterial('#FFFFFF', 0.85, { metalness: 0 });
  const parts: Array<[number, number, number, number]> = [
    [0, 0, 0, 0.56],
    [-0.5, -0.08, 0.06, 0.42],
    [0.52, -0.06, -0.04, 0.44],
    [0.24, 0.26, 0.05, 0.36],
  ];
  for (const [x, y, z, r] of parts) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 10), mat);
    m.position.set(x, y, z);
    c.add(m);
  }
  c.scale.setScalar(scale);
  return c;
}

/** Cute hanging Chinese/Japanese lantern. */
function createLantern(
  color: string,
  emissive: string,
  capColor = '#2A1D16',
  scaleY = 1.25,
): { group: THREE.Group; mat: THREE.MeshStandardMaterial } {
  const g = new THREE.Group();
  const cord = new THREE.Mesh(
    new THREE.CylinderGeometry(0.012, 0.012, 0.24, 6),
    createVinylMaterial(capColor, 0.7),
  );
  cord.position.y = 0.26;
  g.add(cord);

  const mat = createEmissiveMaterial(color, 0.35, {
    emissive,
    roughness: 0.42,
  });
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.18, 16, 12), mat);
  body.scale.set(0.95, scaleY, 0.95);
  body.castShadow = true;
  g.add(body);

  const capMat = createVinylMaterial(capColor, 0.55);
  const topCap = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.11, 0.045, 14), capMat);
  topCap.position.y = 0.18 * scaleY - 0.01;
  g.add(topCap);
  const botCap = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.09, 0.045, 14), capMat);
  botCap.position.y = -0.18 * scaleY + 0.01;
  g.add(botCap);

  return { group: g, mat };
}

/** Glossy hanging roast chicken for Chicken Rice cabinet. */
function createHangingChicken(glazeHex: string): THREE.Group {
  const chicken = new THREE.Group();
  const meatMat = createGlossyMaterial(glazeHex, 0.22, { metalness: 0.08 });
  const hookMat = createGlossyMaterial('#D0D5DC', 0.2, { metalness: 0.9 });

  const hook = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.18, 6), hookMat);
  hook.position.y = 0.2;
  chicken.add(hook);

  const neck = new THREE.Mesh(new THREE.CapsuleGeometry(0.042, 0.09, 6, 8), meatMat);
  neck.position.set(0, 0.09, 0);
  chicken.add(neck);

  const body = new THREE.Mesh(new THREE.SphereGeometry(0.145, 14, 12), meatMat);
  body.position.set(0, -0.09, 0);
  body.scale.set(0.95, 1.38, 0.85);
  body.castShadow = true;
  chicken.add(body);

  for (const sx of [-1, 1] as const) {
    const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.044, 0.15, 6, 8), meatMat);
    leg.position.set(sx * 0.095, -0.25, 0.02);
    leg.rotation.z = sx * -0.16;
    chicken.add(leg);
  }
  return chicken;
}

export function createEnvironment(): EnvironmentHandle {
  const group = new THREE.Group();
  group.name = 'poothebest_environment';

  const skyColorDay = new THREE.Color('#BFE2F7');
  const skyColorNight = new THREE.Color('#1B1145');

  const emissives: EmissiveEntry[] = [];
  const registerEmissive = (mat: THREE.MeshStandardMaterial, day: number, night: number) => {
    mat.emissiveIntensity = day;
    emissives.push({ mat, day, night });
    return mat;
  };
  const swayLanterns: Array<{ obj: THREE.Group; phase: number; amp: number }> = [];

  // === 1. STREET / SHOP DIORAMA (widened so pulled-back camera sees zero seams) ===
  const streetGroup = new THREE.Group();
  streetGroup.name = 'street_diorama';
  group.add(streetGroup);

  const sidewalk = new THREE.Mesh(
    new THREE.BoxGeometry(26, 0.3, 6.4),
    createVinylMaterial('#E8DFC8', 0.72),
  );
  sidewalk.position.set(0, -0.15, -0.8);
  sidewalk.receiveShadow = true;
  streetGroup.add(sidewalk);

  const road = new THREE.Mesh(
    new THREE.BoxGeometry(28, 0.24, 6.8),
    createVinylMaterial('#4B505D', 0.8),
  );
  road.position.set(0, -0.22, 5.2);
  road.receiveShadow = true;
  streetGroup.add(road);

  const stripeMat = createVinylMaterial('#FAF3E3', 0.75);
  for (let i = -5; i <= 5; i++) {
    const dash = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.02, 0.16), stripeMat);
    dash.position.set(i * 2.1, -0.09, 3.85);
    streetGroup.add(dash);
  }

  // Push neighbor shophouses outward to x = ±5.8 so every full shop stands cleanly framed.
  const neighborSpecs: Array<[number, string, number]> = [
    [-5.8, '#F2D6B3', 4.3],
    [5.8, '#D4E4DC', 4.5],
    [-9.8, '#E6D6EA', 3.9],
    [9.8, '#F4DFC8', 4.1],
  ];
  for (const [nx, col, nh] of neighborSpecs) {
    const sideHouse = new THREE.Mesh(
      new THREE.BoxGeometry(3.8, nh, 2.2),
      createVinylMaterial(col, 0.74),
    );
    sideHouse.position.set(nx, nh / 2, -2.55);
    sideHouse.receiveShadow = true;
    streetGroup.add(sideHouse);

    const nRoof = new THREE.Mesh(
      new THREE.BoxGeometry(4.0, 0.2, 2.4),
      createVinylMaterial('#524A46', 0.65),
    );
    nRoof.position.set(nx, nh + 0.1, -2.5);
    streetGroup.add(nRoof);
  }

  // Shared materials
  const trimMat = createVinylMaterial('#3A2416', 0.56);
  const metalMat = createGlossyMaterial('#C9CFD8', 0.25, { metalness: 0.8 });
  const darkMetalMat = createGlossyMaterial('#2B3040', 0.34, { metalness: 0.55 });
  const windowGlowMat = registerEmissive(
    createEmissiveMaterial('#FFE29E', 0.14, { roughness: 0.2 }),
    0.14,
    1.18,
  );
  const lampBulbMat = registerEmissive(
    createEmissiveMaterial('#FFE6A3', 0.22, { roughness: 0.25 }),
    0.22,
    1.65,
  );

  // =========================================================================
  // SHOP 1: MAMAK (嘛嘛档) — Big Live Football Screen + Open-Air Tables
  // =========================================================================
  const mamakGroup = new THREE.Group();
  mamakGroup.name = 'shop_mamak';
  streetGroup.add(mamakGroup);

  const mamakWall = new THREE.Mesh(
    new THREE.BoxGeometry(5.5, 4.35, 2.1),
    createVinylMaterial('#F6E8C8', 0.66),
  );
  mamakWall.position.set(0, 2.175, -2.35);
  mamakWall.castShadow = true;
  mamakWall.receiveShadow = true;
  mamakGroup.add(mamakWall);

  const mamakLowerBand = new THREE.Mesh(
    new THREE.BoxGeometry(5.56, 1.3, 2.16),
    createVinylMaterial('#E07A2E', 0.58),
  );
  mamakLowerBand.position.set(0, 0.65, -2.35);
  mamakGroup.add(mamakLowerBand);

  const mamakSignTex = makeCustomSignTexture(
    '#D93B32',
    '#FFB800',
    '嘛嘛档 24 JAM',
    '#FFE66D',
    'RESTORAN MAMAK • ROTI & TEH TARIK',
    '#FFFFFF',
    { subFont: 'bold 21px "Fredoka", sans-serif' },
  );
  const mamakSignMat = registerEmissive(
    new THREE.MeshStandardMaterial({
      map: mamakSignTex,
      roughness: 0.36,
      emissive: new THREE.Color('#FFCA5C'),
      emissiveMap: mamakSignTex,
    }),
    0.1,
    0.72,
  );
  const mamakSign = new THREE.Mesh(new THREE.BoxGeometry(4.3, 1.0, 0.16), mamakSignMat);
  mamakSign.position.set(0, 3.68, -1.18);
  mamakSign.castShadow = true;
  mamakGroup.add(mamakSign);

  // Slanted bright red-yellow Mamak awning
  const mamakAwningTex = makeStripedAwningTexture('#D93B32', '#FFB800', 10);
  const mamakAwning = new THREE.Mesh(
    new THREE.BoxGeometry(5.65, 0.11, 1.75),
    createVinylMaterial('#FFFFFF', 0.54, { map: mamakAwningTex }),
  );
  mamakAwning.position.set(0, 2.95, -0.52);
  mamakAwning.rotation.x = 0.28;
  mamakAwning.castShadow = true;
  mamakGroup.add(mamakAwning);

  // Corner awning poles
  for (const px of [-2.6, 2.6]) {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 2.75, 10), metalMat);
    pole.position.set(px, 1.375, 0.26);
    pole.castShadow = true;
    mamakGroup.add(pole);
  }

  // BIG ELEVATED TV / PROJECTOR SCREEN (大银幕) playing live football!
  const tvFrame = new THREE.Mesh(new THREE.BoxGeometry(2.55, 1.48, 0.12), darkMetalMat);
  tvFrame.position.set(-1.15, 2.02, -1.18);
  tvFrame.castShadow = true;
  mamakGroup.add(tvFrame);

  const mamakTvTex = makeMamakTvTexture();
  const mamakTvMat = registerEmissive(
    new THREE.MeshStandardMaterial({
      map: mamakTvTex,
      roughness: 0.22,
      emissive: new THREE.Color('#FFFFFF'),
      emissiveMap: mamakTvTex,
    }),
    0.58,
    1.15,
  );
  const tvScreen = new THREE.Mesh(new THREE.PlaneGeometry(2.34, 1.28), mamakTvMat);
  tvScreen.position.set(-1.15, 2.02, -1.11);
  mamakGroup.add(tvScreen);

  // Glowing LED string strip under awning
  const mamakLed = registerEmissive(
    createEmissiveMaterial('#FFE07D', 0.28, { roughness: 0.2 }),
    0.28,
    1.5,
  );
  for (const lx of [-1.8, -0.6, 0.6, 1.8]) {
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.085, 10, 8), mamakLed);
    bulb.position.set(lx, 2.68, 0.12);
    mamakGroup.add(bulb);
  }

  // Stainless steel Roti Canai & Teh Tarik counter on right side
  const mamakCounter = new THREE.Mesh(new THREE.BoxGeometry(1.9, 1.0, 0.92), metalMat);
  mamakCounter.position.set(1.5, 0.5, -0.78);
  mamakCounter.castShadow = true;
  mamakGroup.add(mamakCounter);

  const griddle = new THREE.Mesh(
    new THREE.CylinderGeometry(0.32, 0.34, 0.08, 18),
    darkMetalMat,
  );
  griddle.position.set(1.12, 1.04, -0.76);
  mamakGroup.add(griddle);

  const roti = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18, 0.19, 0.03, 14),
    createVinylMaterial('#E9C17B', 0.55),
  );
  roti.position.set(1.12, 1.09, -0.76);
  mamakGroup.add(roti);

  const tehJar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.12, 0.12, 0.28, 14),
    createGlossyMaterial('#B76532', 0.25),
  );
  tehJar.position.set(1.88, 1.14, -0.78);
  mamakGroup.add(tehJar);

  // Two open-air round foldable tables + red plastic stools
  for (const [tx, tz] of [
    [-1.45, 0.88],
    [1.38, 1.05],
  ] as const) {
    const tbl = createRoundTable('#ECE8E0', 0.48);
    tbl.position.set(tx, 0, tz);
    mamakGroup.add(tbl);
  }
  for (const [sx, sz] of [
    [-2.08, 0.98],
    [-0.86, 1.02],
    [0.78, 1.12],
    [1.96, 1.16],
  ] as const) {
    const s = createPlasticStool('#D63A32');
    s.position.set(sx, 0, sz);
    mamakGroup.add(s);
  }

  // =========================================================================
  // SHOP 2: CHICKEN RICE (鸡饭店) — Illuminated Stall with Hanging Roast Chickens
  // =========================================================================
  const chickenGroup = new THREE.Group();
  chickenGroup.name = 'shop_chicken_rice';
  streetGroup.add(chickenGroup);

  const crWallTex = makeTileTexture('#FBF2DE', '#DFC9A4', 6);
  crWallTex.repeat.set(3, 2);
  const crWall = new THREE.Mesh(
    new THREE.BoxGeometry(5.5, 4.3, 2.1),
    createVinylMaterial('#FFFFFF', 0.56, { map: crWallTex }),
  );
  crWall.position.set(0, 2.15, -2.35);
  crWall.castShadow = true;
  crWall.receiveShadow = true;
  chickenGroup.add(crWall);

  const crHeader = new THREE.Mesh(
    new THREE.BoxGeometry(5.72, 0.48, 2.38),
    createVinylMaterial('#B62727', 0.48),
  );
  crHeader.position.set(0, 4.35, -2.3);
  chickenGroup.add(crHeader);

  const crSignTex = makeCustomSignTexture(
    '#B62727',
    '#F5C044',
    '正宗海南鸡饭',
    '#FFE57F',
    'ROAST CHICKEN • CHAR SIEW • SIEW YOKE',
    '#FFFFFF',
    { subFont: 'bold 19px "Fredoka", sans-serif' },
  );
  const crSignMat = registerEmissive(
    new THREE.MeshStandardMaterial({
      map: crSignTex,
      roughness: 0.34,
      emissive: new THREE.Color('#FFD166'),
      emissiveMap: crSignTex,
    }),
    0.12,
    0.68,
  );
  const crSign = new THREE.Mesh(new THREE.BoxGeometry(4.4, 1.05, 0.16), crSignMat);
  crSign.position.set(0, 3.45, -1.16);
  crSign.castShadow = true;
  chickenGroup.add(crSign);

  const crAwning = new THREE.Mesh(
    new THREE.BoxGeometry(5.65, 0.12, 1.35),
    createVinylMaterial('#9F1F1F', 0.52),
  );
  crAwning.position.set(0, 2.66, -0.68);
  crAwning.rotation.x = 0.24;
  crAwning.castShadow = true;
  chickenGroup.add(crAwning);

  // Two glowing red lanterns flanking the stall (positioned inward to stay clear of carousel arrows)
  for (const [idx, lx] of ([-1.88, 1.88] as const).entries()) {
    const l = createLantern('#E53935', '#FF6E40', '#F5C044', 1.18);
    l.group.position.set(lx, 2.38, 0.14);
    chickenGroup.add(l.group);
    registerEmissive(l.mat, 0.42, 1.55);
    swayLanterns.push({ obj: l.group, phase: idx * 1.6, amp: 0.06 });
  }

  // Main stall base counter
  const crBase = new THREE.Mesh(
    new THREE.BoxGeometry(4.3, 0.96, 1.05),
    createVinylMaterial('#F4E5C8', 0.5),
  );
  crBase.position.set(0, 0.48, -0.62);
  crBase.castShadow = true;
  chickenGroup.add(crBase);

  const crTopTrim = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.08, 1.14), metalMat);
  crTopTrim.position.set(0, 0.98, -0.62);
  chickenGroup.add(crTopTrim);

  // ILLUMINATED GLASS DISPLAY CABINET (档口挂烧鸡)
  const cabFrame = new THREE.Group();
  cabFrame.position.set(-0.55, 1.02, -0.62);
  chickenGroup.add(cabFrame);

  // Warm illuminated interior glow panel behind the hanging chickens
  const heatGlowMat = registerEmissive(
    createEmissiveMaterial('#FFE094', 0.55, { roughness: 0.25 }),
    0.55,
    1.35,
  );
  const cabBack = new THREE.Mesh(new THREE.BoxGeometry(2.68, 1.24, 0.05), heatGlowMat);
  cabBack.position.set(0, 0.62, -0.34);
  cabFrame.add(cabBack);

  const cabRoof = new THREE.Mesh(new THREE.BoxGeometry(2.78, 0.09, 0.78), metalMat);
  cabRoof.position.set(0, 1.26, 0);
  cabFrame.add(cabRoof);

  // Chrome vertical corners & hanging rail
  for (const cx of [-1.34, 1.34]) {
    for (const cz of [-0.34, 0.34]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.24, 0.06), metalMat);
      post.position.set(cx, 0.62, cz);
      cabFrame.add(post);
    }
  }
  const hangingRail = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 2.58, 10), metalMat);
  hangingRail.rotation.z = Math.PI / 2;
  hangingRail.position.set(0, 1.08, 0.02);
  cabFrame.add(hangingRail);

  // 5 Hanging glossy roast chickens + char siew strips
  const glazes = ['#B8541A', '#9A3615', '#C96A22', '#8B1E1A', '#C87828'];
  for (let i = 0; i < 5; i++) {
    const ch = createHangingChicken(glazes[i]);
    ch.position.set(-0.96 + i * 0.48, 0.8, 0.02);
    cabFrame.add(ch);
  }
  // Char siew glazed pork strip hanging on side
  const charSiew = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.055, 0.34, 6, 8),
    createGlossyMaterial('#8E1B16', 0.18),
  );
  charSiew.position.set(1.18, 0.72, 0.06);
  cabFrame.add(charSiew);

  // Clear front glass panel
  const glassMat = new THREE.MeshStandardMaterial({
    color: '#FFFFFF',
    transparent: true,
    opacity: 0.22,
    roughness: 0.08,
    metalness: 0.15,
  });
  const cabGlass = new THREE.Mesh(new THREE.BoxGeometry(2.62, 1.18, 0.03), glassMat);
  cabGlass.position.set(0, 0.61, 0.34);
  cabFrame.add(cabGlass);

  // Classic round wooden chopping block + cleaver beside cabinet
  const chopBlock = new THREE.Mesh(
    new THREE.CylinderGeometry(0.32, 0.34, 0.18, 18),
    createVinylMaterial('#C89A63', 0.68),
  );
  chopBlock.position.set(1.42, 1.11, -0.58);
  chopBlock.castShadow = true;
  chickenGroup.add(chopBlock);

  const cleaverBlade = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.14, 0.02), metalMat);
  cleaverBlade.position.set(1.4, 1.24, -0.54);
  cleaverBlade.rotation.z = -0.35;
  chickenGroup.add(cleaverBlade);
  const cleaverHandle = new THREE.Mesh(
    new THREE.CylinderGeometry(0.025, 0.028, 0.14, 8),
    createVinylMaterial('#5D3A21', 0.7),
  );
  cleaverHandle.position.set(1.56, 1.29, -0.54);
  cleaverHandle.rotation.z = -1.9;
  chickenGroup.add(cleaverHandle);

  // Steamer pot & front stools
  const crPot = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.26, 0.36, 16), metalMat);
  crPot.position.set(1.42, 1.2, -0.92);
  chickenGroup.add(crPot);

  for (const sx of [-1.25, 0.2, 1.55]) {
    const s = createPlasticStool('#C62828');
    s.position.set(sx, 0, 0.65);
    chickenGroup.add(s);
  }

  // =========================================================================
  // SHOP 3: CHAP FAN (经济杂饭) — Long Row of 12 Colorful Buffet Food Trays!
  // =========================================================================
  const chapFanGroup = new THREE.Group();
  chapFanGroup.name = 'shop_chap_fan';
  streetGroup.add(chapFanGroup);

  const cfTileTex = makeTileTexture('#9BD4B8', '#6EA88C', 6);
  cfTileTex.repeat.set(3, 1.8);
  const cfWall = new THREE.Mesh(
    new THREE.BoxGeometry(5.5, 4.3, 2.1),
    createVinylMaterial('#FFFFFF', 0.48, { map: cfTileTex }),
  );
  cfWall.position.set(0, 2.15, -2.35);
  cfWall.castShadow = true;
  cfWall.receiveShadow = true;
  chapFanGroup.add(cfWall);

  const cfSignTex = makeCustomSignTexture(
    '#0E8A5E',
    '#FFF6D6',
    '经济杂饭 30+菜色',
    '#FFE066',
    'CHAP FAN • SELF-SERVICE MIXED RICE',
    '#FFFFFF',
    { subFont: 'bold 20px "Fredoka", sans-serif' },
  );
  const cfSignMat = registerEmissive(
    new THREE.MeshStandardMaterial({
      map: cfSignTex,
      roughness: 0.35,
      emissive: new THREE.Color('#C8FFE8'),
      emissiveMap: cfSignTex,
    }),
    0.1,
    0.66,
  );
  const cfSign = new THREE.Mesh(new THREE.BoxGeometry(4.5, 1.0, 0.16), cfSignMat);
  cfSign.position.set(0, 3.55, -1.16);
  cfSign.castShadow = true;
  chapFanGroup.add(cfSign);

  const cfAwningTex = makeStripedAwningTexture('#00B894', '#FDF8EC', 10);
  const cfAwning = new THREE.Mesh(
    new THREE.BoxGeometry(5.65, 0.11, 1.45),
    createVinylMaterial('#FFFFFF', 0.52, { map: cfAwningTex }),
  );
  cfAwning.position.set(0, 2.75, -0.64);
  cfAwning.rotation.x = 0.24;
  cfAwning.castShadow = true;
  chapFanGroup.add(cfAwning);

  // LONG STAINLESS-STEEL BUFFET STEAM TABLE (一大排的菜摆在台上)
  const cfCounter = new THREE.Mesh(
    new THREE.BoxGeometry(4.95, 0.92, 1.24),
    metalMat,
  );
  cfCounter.position.set(0, 0.46, -0.52);
  cfCounter.castShadow = true;
  cfCounter.receiveShadow = true;
  chapFanGroup.add(cfCounter);

  const cfSkirt = new THREE.Mesh(
    new THREE.BoxGeometry(4.97, 0.54, 0.04),
    createVinylMaterial('#0E8A5E', 0.56),
  );
  cfSkirt.position.set(0, 0.35, 0.11);
  chapFanGroup.add(cfSkirt);

  // 12 Stainless trays (6 columns × 2 rows) overflowing with colorful dishes!
  const dishColors = [
    '#34A853', // kangkong
    '#F57C00', // sweet & sour pork
    '#7E57C2', // brinjal/eggplant
    '#E6A23C', // fried chicken
    '#F4C430', // curry
    '#8D5524', // braised tofu/egg
    '#C62828', // sambal
    '#66BB6A', // stir-fry cabbage
    '#FFB74D', // fried enoki
    '#E53935', // chili chicken
    '#FFF3D6', // tofu
    '#558B2F', // long beans
  ];
  const trayRimMat = createGlossyMaterial('#E2E8F0', 0.2, { metalness: 0.85 });
  for (let row = 0; row < 2; row++) {
    for (let col = 0; col < 6; col++) {
      const tx = -1.95 + col * 0.78;
      const tz = row === 0 ? -0.82 : -0.26;
      const tray = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.1, 0.44), trayRimMat);
      tray.position.set(tx, 0.96, tz);
      chapFanGroup.add(tray);

      const foodColor = dishColors[row * 6 + col];
      const foodMound = new THREE.Mesh(
        new THREE.BoxGeometry(0.6, 0.12, 0.36),
        createVinylMaterial(foodColor, 0.46),
      );
      foodMound.position.set(tx, 1.03, tz);
      foodMound.castShadow = true;
      chapFanGroup.add(foodMound);

      // Cute food pile bumps for organic dish look
      for (const bx of [-0.14, 0.08, 0.2]) {
        const bump = new THREE.Mesh(
          new THREE.SphereGeometry(0.095, 10, 8),
          createVinylMaterial(foodColor, 0.44),
        );
        bump.position.set(tx + bx, 1.08, tz + (bx > 0 ? 0.04 : -0.04));
        bump.scale.set(1.1, 0.55, 0.9);
        chapFanGroup.add(bump);
      }
    }
  }

  // Clear angled glass sneeze-guard canopy + bright fluorescent counter light strip
  const cfLightMat = registerEmissive(
    createEmissiveMaterial('#FFFBE8', 0.42, { roughness: 0.2 }),
    0.42,
    1.55,
  );
  const cfLightStrip = new THREE.Mesh(new THREE.BoxGeometry(4.7, 0.06, 0.08), cfLightMat);
  cfLightStrip.position.set(0, 1.84, -0.58);
  chapFanGroup.add(cfLightStrip);

  for (const gx of [-2.38, 0, 2.38]) {
    const gPost = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.94, 8), metalMat);
    gPost.position.set(gx, 1.4, -0.96);
    chapFanGroup.add(gPost);
  }
  const sneezeRoof = new THREE.Mesh(new THREE.BoxGeometry(4.88, 0.04, 1.1), glassMat);
  sneezeRoof.position.set(0, 1.86, -0.45);
  sneezeRoof.rotation.x = 0.08;
  chapFanGroup.add(sneezeRoof);
  const sneezeFront = new THREE.Mesh(new THREE.BoxGeometry(4.88, 0.56, 0.03), glassMat);
  sneezeFront.position.set(0, 1.54, 0.08);
  chapFanGroup.add(sneezeFront);

  // Giant white rice cooker barrel on corner
  const ricePot = new THREE.Mesh(
    new THREE.CylinderGeometry(0.28, 0.28, 0.48, 16),
    createGlossyMaterial('#FDF8EC', 0.3),
  );
  ricePot.position.set(2.38, 1.16, -0.55);
  chapFanGroup.add(ricePot);

  const cfPalm = createPottedPalm();
  cfPalm.position.set(-2.55, 0, 0.65);
  chapFanGroup.add(cfPalm);

  // =========================================================================
  // SHOP 4: 66 SPEEDMART (便利店) — Convenience Store Facade, Shelves & Doors
  // =========================================================================
  const speedmartGroup = new THREE.Group();
  speedmartGroup.name = 'shop_speedmart';
  streetGroup.add(speedmartGroup);

  const smWall = new THREE.Mesh(
    new THREE.BoxGeometry(5.55, 4.15, 2.2),
    createVinylMaterial('#F4F7FB', 0.48),
  );
  smWall.position.set(0, 2.075, -2.35);
  smWall.castShadow = true;
  smWall.receiveShadow = true;
  speedmartGroup.add(smWall);

  // Iconic bright convenience store triple-band fascia (blue / green / orange)
  const smBandBlue = new THREE.Mesh(
    new THREE.BoxGeometry(5.78, 0.22, 0.45),
    createVinylMaterial('#0A58CA', 0.35),
  );
  smBandBlue.position.set(0, 3.88, -1.16);
  speedmartGroup.add(smBandBlue);
  const smBandGreen = new THREE.Mesh(
    new THREE.BoxGeometry(5.78, 0.2, 0.45),
    createVinylMaterial('#19A958', 0.35),
  );
  smBandGreen.position.set(0, 3.68, -1.16);
  speedmartGroup.add(smBandGreen);
  const smBandOrange = new THREE.Mesh(
    new THREE.BoxGeometry(5.78, 0.16, 0.45),
    createVinylMaterial('#FF6B1A', 0.35),
  );
  smBandOrange.position.set(0, 2.68, -1.16);
  speedmartGroup.add(smBandOrange);

  const smSignTex = makeCustomSignTexture(
    '#FFFFFF',
    '#0A58CA',
    '66 SPEEDMART',
    '#0A58CA',
    'MURAH • DEKAT • 24 JAM MINI MARKET',
    '#FF6B1A',
    {
      topFont: 'bold 50px "Fredoka", sans-serif',
      subFont: 'bold 20px "Fredoka", sans-serif',
    },
  );
  const smSignMat = registerEmissive(
    new THREE.MeshStandardMaterial({
      map: smSignTex,
      roughness: 0.28,
      emissive: new THREE.Color('#FFFFFF'),
      emissiveMap: smSignTex,
    }),
    0.24,
    0.92,
  );
  const smSign = new THREE.Mesh(new THREE.BoxGeometry(4.95, 0.88, 0.16), smSignMat);
  smSign.position.set(0, 3.18, -1.0);
  speedmartGroup.add(smSign);

  // Brightly lit interior box recessed behind wide glass storefront
  const smInteriorMat = registerEmissive(
    createEmissiveMaterial('#F2FAFF', 0.45, { roughness: 0.3 }),
    0.45,
    1.18,
  );
  const smWindowBack = new THREE.Mesh(new THREE.PlaneGeometry(5.1, 2.2), smInteriorMat);
  smWindowBack.position.set(0, 1.32, -1.23);
  speedmartGroup.add(smWindowBack);

  // Colorful stocked convenience store shelves visible through the glass!
  const shelfPalette = ['#FF5252', '#FFD740', '#448AFF', '#69F0AE', '#FFAB40', '#E040FB'];
  for (const sx of [-1.72, 1.72]) {
    const rack = new THREE.Mesh(
      new THREE.BoxGeometry(1.52, 1.85, 0.14),
      createVinylMaterial('#D8DEE6', 0.5),
    );
    rack.position.set(sx, 1.15, -1.16);
    speedmartGroup.add(rack);
    for (let row = 0; row < 4; row++) {
      for (let c = 0; c < 5; c++) {
        const box = new THREE.Mesh(
          new THREE.BoxGeometry(0.24, 0.22, 0.1),
          createVinylMaterial(shelfPalette[(row + c) % shelfPalette.length], 0.38),
        );
        box.position.set(sx - 0.56 + c * 0.28, 0.62 + row * 0.38, -1.08);
        speedmartGroup.add(box);
      }
    }
  }

  // Automatic metallic sliding glass doors in the center
  const doorFrame = new THREE.Mesh(
    new THREE.BoxGeometry(1.48, 2.15, 0.12),
    metalMat,
  );
  doorFrame.position.set(0, 1.075, -1.14);
  speedmartGroup.add(doorFrame);
  const doorGlass = new THREE.Mesh(
    new THREE.BoxGeometry(1.26, 1.98, 0.14),
    createGlossyMaterial('#B9E5FF', 0.1, { transparent: true, opacity: 0.45 }),
  );
  doorGlass.position.set(0, 1.02, -1.13);
  speedmartGroup.add(doorGlass);
  const doorSplit = new THREE.Mesh(new THREE.BoxGeometry(0.05, 2.02, 0.16), darkMetalMat);
  doorSplit.position.set(0, 1.02, -1.12);
  speedmartGroup.add(doorSplit);

  // Storefront protective canopy
  const smCanopy = new THREE.Mesh(
    new THREE.BoxGeometry(5.6, 0.12, 0.9),
    createVinylMaterial('#19A958', 0.42),
  );
  smCanopy.position.set(0, 2.58, -0.82);
  smCanopy.castShadow = true;
  speedmartGroup.add(smCanopy);

  // Outdoor glowing beverage fridge & PROMO standee
  const promoTex = makePromoStandeeTexture();
  const promoSign = new THREE.Mesh(
    new THREE.BoxGeometry(0.68, 1.0, 0.08),
    createVinylMaterial('#FFFFFF', 0.4, { map: promoTex }),
  );
  promoSign.position.set(-2.05, 0.62, -0.35);
  promoSign.rotation.y = 0.24;
  promoSign.castShadow = true;
  speedmartGroup.add(promoSign);
  const promoStand = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.14, 0.28), darkMetalMat);
  promoStand.position.set(-2.05, 0.07, -0.35);
  promoStand.rotation.y = 0.24;
  speedmartGroup.add(promoStand);

  // Blue promotional snack crate on right
  const crate = new THREE.Mesh(
    new THREE.BoxGeometry(0.76, 0.56, 0.48),
    createVinylMaterial('#0A58CA', 0.46),
  );
  crate.position.set(1.98, 0.28, -0.38);
  crate.castShadow = true;
  speedmartGroup.add(crate);
  for (let i = 0; i < 4; i++) {
    const snack = new THREE.Mesh(
      new THREE.BoxGeometry(0.14, 0.26, 0.12),
      createVinylMaterial(shelfPalette[i], 0.36),
    );
    snack.position.set(1.74 + i * 0.16, 0.66, -0.36);
    speedmartGroup.add(snack);
  }

  // =========================================================================
  // SHOP 5: WESTERN (西餐厅) — Upscale Fine-Dining Luxury Bistro
  // =========================================================================
  const westernGroup = new THREE.Group();
  westernGroup.name = 'shop_western';
  streetGroup.add(westernGroup);

  const wLimestone = createVinylMaterial('#EFE9DC', 0.62);
  const wObsidian = createVinylMaterial('#1B1E29', 0.38, { metalness: 0.22 });
  const wGold = createGlossyMaterial('#E5B94C', 0.2, { metalness: 0.88 });

  // Upper limestone heritage facade + dark luxury wainscoting
  const wUpper = new THREE.Mesh(new THREE.BoxGeometry(5.55, 4.45, 2.2), wLimestone);
  wUpper.position.set(0, 2.225, -2.35);
  wUpper.castShadow = true;
  wUpper.receiveShadow = true;
  westernGroup.add(wUpper);

  const wLower = new THREE.Mesh(new THREE.BoxGeometry(5.6, 1.32, 2.26), wObsidian);
  wLower.position.set(0, 0.66, -2.34);
  westernGroup.add(wLower);

  const wCornice = new THREE.Mesh(new THREE.BoxGeometry(5.85, 0.26, 2.48), wObsidian);
  wCornice.position.set(0, 4.5, -2.3);
  westernGroup.add(wCornice);
  const wGoldTrim = new THREE.Mesh(new THREE.BoxGeometry(5.88, 0.08, 2.52), wGold);
  wGoldTrim.position.set(0, 4.35, -2.3);
  westernGroup.add(wGoldTrim);

  // Luxury gold-on-obsidian signboard
  const wSignTex = makeCustomSignTexture(
    '#141720',
    '#E5B94C',
    'LE BISTRO KL',
    '#F5D276',
    '• FINE DINING & STEAKHOUSE •',
    '#EAE3D2',
    {
      topFont: 'italic bold 48px Georgia, serif',
      subFont: 'bold 20px Georgia, serif',
    },
  );
  const wSignMat = registerEmissive(
    new THREE.MeshStandardMaterial({
      map: wSignTex,
      roughness: 0.28,
      emissive: new THREE.Color('#FFD97D'),
      emissiveMap: wSignTex,
    }),
    0.08,
    0.62,
  );
  const wSign = new THREE.Mesh(new THREE.BoxGeometry(4.35, 0.96, 0.16), wSignMat);
  wSign.position.set(0, 3.65, -1.14);
  westernGroup.add(wSign);

  // Sleek dark awning with gold lip
  const wAwning = new THREE.Mesh(new THREE.BoxGeometry(5.55, 0.12, 1.3), wObsidian);
  wAwning.position.set(0, 2.75, -0.72);
  wAwning.rotation.x = 0.22;
  wAwning.castShadow = true;
  westernGroup.add(wAwning);
  const wAwningGold = new THREE.Mesh(new THREE.BoxGeometry(5.58, 0.06, 0.08), wGold);
  wAwningGold.position.set(0, 2.59, -0.09);
  westernGroup.add(wAwningGold);

  // Arched French glass windows with gold mullions
  const wWinGlow = registerEmissive(
    createEmissiveMaterial('#FFE6AE', 0.22, { roughness: 0.16 }),
    0.22,
    1.12,
  );
  for (const wx of [-1.55, 1.55]) {
    const winBox = new THREE.Mesh(new THREE.BoxGeometry(1.42, 1.48, 0.08), wWinGlow);
    winBox.position.set(wx, 1.58, -1.2);
    westernGroup.add(winBox);
    const frameArch = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.08, 0.12), wGold);
    frameArch.position.set(wx, 2.34, -1.19);
    westernGroup.add(frameArch);
    const mullionV = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.48, 0.12), wGold);
    mullionV.position.set(wx, 1.58, -1.18);
    westernGroup.add(mullionV);
  }

  // Grand double entrance door with brass handles
  const wDoor = new THREE.Mesh(new THREE.BoxGeometry(1.16, 2.15, 0.1), wObsidian);
  wDoor.position.set(0, 1.075, -1.18);
  westernGroup.add(wDoor);
  for (const dx of [-0.14, 0.14]) {
    const h = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.36, 8), wGold);
    h.position.set(dx, 1.05, -1.1);
    westernGroup.add(h);
  }

  // Glowing golden wall sconces flanking the door
  const wSconceMat = registerEmissive(
    createEmissiveMaterial('#FFE8A3', 0.35, { roughness: 0.2 }),
    0.35,
    1.8,
  );
  for (const sx of [-0.82, 0.82]) {
    const bracket = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.24, 0.1), wGold);
    bracket.position.set(sx, 1.92, -1.14);
    westernGroup.add(bracket);
    const globe = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 10), wSconceMat);
    globe.position.set(sx, 2.06, -1.04);
    westernGroup.add(globe);
  }

  // Brass VIP stanchions with red velvet rope
  for (const rx of [-0.95, 0.95]) {
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 0.05, 14), wGold);
    base.position.set(rx, 0.025, 0.05);
    westernGroup.add(base);
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.78, 10), wGold);
    post.position.set(rx, 0.41, 0.05);
    westernGroup.add(post);
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.052, 10, 8), wGold);
    knob.position.set(rx, 0.82, 0.05);
    westernGroup.add(knob);
  }
  const ropeMat = createVinylMaterial('#8E1B2B', 0.72);
  for (const [rxStart, rxEnd] of [
    [-2.05, -0.95],
    [0.95, 2.05],
  ] as const) {
    const ropeCurve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(rxStart, 0.72, 0.05),
      new THREE.Vector3((rxStart + rxEnd) / 2, 0.56, 0.08),
      new THREE.Vector3(rxEnd, 0.72, 0.05),
    );
    const rope = new THREE.Mesh(new THREE.TubeGeometry(ropeCurve, 12, 0.026, 8, false), ropeMat);
    westernGroup.add(rope);
  }

  // Patio white-tablecloth dining table with wine glasses & glowing candle
  const wTable = new THREE.Group();
  const cloth = new THREE.Mesh(
    new THREE.CylinderGeometry(0.46, 0.52, 0.76, 20),
    createVinylMaterial('#FFFDF8', 0.58),
  );
  cloth.position.y = 0.38;
  cloth.castShadow = true;
  wTable.add(cloth);
  const candle = new THREE.Mesh(
    new THREE.CylinderGeometry(0.032, 0.032, 0.14, 10),
    wSconceMat,
  );
  candle.position.y = 0.83;
  wTable.add(candle);
  for (const gx of [-0.22, 0.22]) {
    const glass = new THREE.Mesh(
      new THREE.CylinderGeometry(0.045, 0.022, 0.16, 10),
      createGlossyMaterial('#FFFFFF', 0.08, { transparent: true, opacity: 0.55 }),
    );
    glass.position.set(gx, 0.84, 0.08);
    wTable.add(glass);
  }
  wTable.position.set(1.52, 0, 0.92);
  westernGroup.add(wTable);

  // =========================================================================
  // SHOP 6: JAPANESE (日本风) — Cedar Slats, Noren Curtains, Shoji & Lanterns
  // =========================================================================
  const jpGroup = new THREE.Group();
  jpGroup.name = 'shop_japanese';
  streetGroup.add(jpGroup);

  const cedarMat = createVinylMaterial('#A86F43', 0.62);
  const darkWoodMat = createVinylMaterial('#452919', 0.58);
  const slateRoofMat = createVinylMaterial('#2F3744', 0.55);

  const jpBody = new THREE.Mesh(
    new THREE.BoxGeometry(5.5, 4.1, 2.15),
    createVinylMaterial('#EFE4D0', 0.72),
  );
  jpBody.position.set(0, 2.05, -2.35);
  jpBody.castShadow = true;
  jpBody.receiveShadow = true;
  jpGroup.add(jpBody);

  // Vertical warm cedar slatted timber wall on left & right wings
  for (let i = -10; i <= 10; i++) {
    if (Math.abs(i) < 3) continue; // open doorway center
    const slat = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.45, 0.09), cedarMat);
    slat.position.set(i * 0.24, 1.225, -1.24);
    jpGroup.add(slat);
  }

  // Curved dark slate tiled Japanese eaves / roof
  const jpRoofMain = new THREE.Mesh(new THREE.BoxGeometry(6.1, 0.18, 2.0), slateRoofMat);
  jpRoofMain.position.set(0, 2.86, -0.78);
  jpRoofMain.rotation.x = 0.28;
  jpRoofMain.castShadow = true;
  jpGroup.add(jpRoofMain);
  const jpRoofUpper = new THREE.Mesh(new THREE.BoxGeometry(5.9, 0.2, 2.45), slateRoofMat);
  jpRoofUpper.position.set(0, 4.18, -2.3);
  jpGroup.add(jpRoofUpper);

  // Glowing Shoji sliding door interior
  const shojiMat = registerEmissive(
    createEmissiveMaterial('#FFE6B5', 0.34, { roughness: 0.4 }),
    0.34,
    1.28,
  );
  const shojiDoor = new THREE.Mesh(new THREE.BoxGeometry(1.58, 2.12, 0.08), shojiMat);
  shojiDoor.position.set(0, 1.06, -1.22);
  jpGroup.add(shojiDoor);
  // Dark wood lattice bars across Shoji door
  for (const gx of [-0.52, 0, 0.52]) {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.045, 2.14, 0.1), darkWoodMat);
    bar.position.set(gx, 1.07, -1.2);
    jpGroup.add(bar);
  }
  for (const gy of [0.5, 1.0, 1.5]) {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.045, 0.1), darkWoodMat);
    bar.position.set(0, gy, -1.2);
    jpGroup.add(bar);
  }

  // Traditional Indigo NOREN split curtains (暖帘) hanging above the doorway!
  const norenBar = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 2.15, 8), darkWoodMat);
  norenBar.rotation.z = Math.PI / 2;
  norenBar.position.set(0, 2.44, -0.78);
  jpGroup.add(norenBar);

  const norenKanji = ['和', '味', '屋'];
  for (let i = 0; i < 3; i++) {
    const nTex = makeNorenTexture(norenKanji[i]);
    const flap = new THREE.Mesh(
      new THREE.BoxGeometry(0.62, 0.78, 0.04),
      createVinylMaterial('#FFFFFF', 0.74, { map: nTex }),
    );
    flap.position.set(-0.68 + i * 0.68, 2.04, -0.78);
    flap.castShadow = true;
    jpGroup.add(flap);
  }

  // Swaying glowing red & cream CHOCHIN paper lanterns (灯笼)
  const jpLanternSpecs: Array<[number, number, string, string]> = [
    [-1.45, 2.08, '#E53935', '#FF7043'],
    [-2.15, 2.08, '#FFF5E0', '#FFD580'],
    [1.45, 2.08, '#FFF5E0', '#FFD580'],
    [2.15, 2.08, '#E53935', '#FF7043'],
  ];
  for (const [idx, [lx, ly, col, em]] of jpLanternSpecs.entries()) {
    const l = createLantern(col, em, '#2B1B12', 1.38);
    l.group.position.set(lx, ly, -0.15);
    jpGroup.add(l.group);
    registerEmissive(l.mat, 0.38, 1.5);
    swayLanterns.push({ obj: l.group, phase: idx * 1.1, amp: 0.07 });
  }

  // Vertical wooden Japanese signboard
  const jpSignTex = makeVerticalJpSignTexture();
  const jpSign = new THREE.Mesh(
    new THREE.BoxGeometry(0.62, 1.75, 0.1),
    createVinylMaterial('#FFFFFF', 0.48, { map: jpSignTex }),
  );
  jpSign.position.set(2.48, 2.05, -0.76);
  jpSign.castShadow = true;
  jpGroup.add(jpSign);

  // Horizontal upper fascia plaque
  const jpBannerTex = makeCustomSignTexture(
    '#2C1B12',
    '#E8D3B0',
    'さくら和食 • JAPANESE',
    '#FFE6B5',
    'SUSHI • RAMEN • MATCHA',
    '#F5A89A',
    {
      topFont: 'bold 42px "Noto Sans SC", sans-serif',
      subFont: 'bold 20px "Fredoka", sans-serif',
    },
  );
  const jpBannerMat = registerEmissive(
    new THREE.MeshStandardMaterial({
      map: jpBannerTex,
      roughness: 0.4,
      emissive: new THREE.Color('#FFD199'),
      emissiveMap: jpBannerTex,
    }),
    0.1,
    0.64,
  );
  const jpBanner = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.86, 0.12), jpBannerMat);
  jpBanner.position.set(0, 3.6, -1.16);
  jpGroup.add(jpBanner);

  // Potted bamboo stalks flanking the entrance
  for (const bx of [-2.25, 2.15]) {
    const pot = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24, 0.2, 0.4, 14),
      createVinylMaterial('#452919', 0.7),
    );
    pot.position.set(bx, 0.2, 0.48);
    jpGroup.add(pot);
    const stalkMat = createVinylMaterial('#4E8C4A', 0.5);
    for (const dx of [-0.06, 0.06]) {
      const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.036, 1.3, 8), stalkMat);
      stalk.position.set(bx + dx, 0.95, 0.48);
      jpGroup.add(stalk);
    }
    const leaves = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), stalkMat);
    leaves.position.set(bx, 1.56, 0.48);
    leaves.scale.set(1.2, 0.8, 0.9);
    jpGroup.add(leaves);
  }

  const shopFacadeGroups: Record<ShopId, THREE.Group> = {
    mamak: mamakGroup,
    chicken_rice: chickenGroup,
    chap_fan: chapFanGroup,
    speedmart: speedmartGroup,
    western: westernGroup,
    japanese: jpGroup,
  };
  for (const g of Object.values(shopFacadeGroups)) {
    g.visible = false;
  }

  // =========================================================================
  // HOME TERRACE HOUSE (我家 NO. 28)
  // =========================================================================
  const homeFacadeGroup = new THREE.Group();
  homeFacadeGroup.name = 'home_facade_group';
  streetGroup.add(homeFacadeGroup);

  const homeWallMat = createVinylMaterial('#F5EFE6', 0.68);
  const homeTrimMat = createVinylMaterial('#355C7D', 0.56);
  const roofMat = createVinylMaterial('#C85A3A', 0.6);

  const homeBody = new THREE.Mesh(new THREE.BoxGeometry(5.6, 3.3, 2.35), homeWallMat);
  homeBody.position.set(0, 1.65, -2.35);
  homeBody.receiveShadow = true;
  homeBody.castShadow = true;
  homeFacadeGroup.add(homeBody);

  const homeBaseBand = new THREE.Mesh(new THREE.BoxGeometry(5.68, 0.34, 2.42), homeTrimMat);
  homeBaseBand.position.set(0, 0.17, -2.35);
  homeFacadeGroup.add(homeBaseBand);

  const homeMidTrim = new THREE.Mesh(new THREE.BoxGeometry(5.76, 0.12, 2.46), homeTrimMat);
  homeMidTrim.position.set(0, 2.65, -2.35);
  homeFacadeGroup.add(homeMidTrim);

  const roofFront = new THREE.Mesh(new THREE.BoxGeometry(6.15, 0.18, 2.1), roofMat);
  roofFront.position.set(0, 3.68, -1.55);
  roofFront.rotation.x = 0.46;
  roofFront.castShadow = true;
  homeFacadeGroup.add(roofFront);

  const roofBack = new THREE.Mesh(new THREE.BoxGeometry(6.15, 0.18, 2.1), roofMat);
  roofBack.position.set(0, 3.68, -3.15);
  roofBack.rotation.x = -0.46;
  homeFacadeGroup.add(roofBack);

  const roofRidge = new THREE.Mesh(
    new THREE.BoxGeometry(6.2, 0.22, 0.28),
    createVinylMaterial('#A8452A', 0.56),
  );
  roofRidge.position.set(0, 4.14, -2.35);
  homeFacadeGroup.add(roofRidge);

  const porchRoof = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.14, 1.35), homeTrimMat);
  porchRoof.position.set(0, 2.24, -0.58);
  porchRoof.castShadow = true;
  homeFacadeGroup.add(porchRoof);

  for (const px of [-1.85, 1.85]) {
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.24, 0.18), homeWallMat);
    pillar.position.set(px, 1.12, -0.05);
    pillar.castShadow = true;
    homeFacadeGroup.add(pillar);
  }

  const frontDoor = new THREE.Mesh(
    new THREE.BoxGeometry(0.96, 1.86, 0.1),
    createVinylMaterial('#8B5A3C', 0.48),
  );
  frontDoor.position.set(-0.65, 0.93, -1.16);
  homeFacadeGroup.add(frontDoor);

  const knobMat = createGlossyMaterial('#E6B73E', 0.22, { metalness: 0.85 });
  const doorKnob = new THREE.Mesh(new THREE.SphereGeometry(0.06, 12, 10), knobMat);
  doorKnob.position.set(-0.32, 0.92, -1.08);
  homeFacadeGroup.add(doorKnob);

  const plaqueCanvas = document.createElement('canvas');
  plaqueCanvas.width = 160;
  plaqueCanvas.height = 64;
  const pCtx = plaqueCanvas.getContext('2d');
  if (pCtx) {
    pCtx.fillStyle = '#181C2E';
    pCtx.fillRect(0, 0, 160, 64);
    pCtx.strokeStyle = '#FFB800';
    pCtx.lineWidth = 6;
    pCtx.strokeRect(4, 4, 152, 56);
    pCtx.fillStyle = '#FFFDF7';
    pCtx.font = 'bold 30px sans-serif';
    pCtx.textAlign = 'center';
    pCtx.textBaseline = 'middle';
    pCtx.fillText('NO. 28', 80, 34);
  }
  const plaqueTex = new THREE.CanvasTexture(plaqueCanvas);
  plaqueTex.colorSpace = THREE.SRGBColorSpace;
  const plaque = new THREE.Mesh(
    new THREE.BoxGeometry(0.56, 0.24, 0.04),
    createVinylMaterial('#FFFFFF', 0.35, { map: plaqueTex }),
  );
  plaque.position.set(-1.52, 1.56, -1.14);
  homeFacadeGroup.add(plaque);

  const homeWinFrame = new THREE.Mesh(new THREE.BoxGeometry(1.68, 1.18, 0.12), homeTrimMat);
  homeWinFrame.position.set(1.05, 1.28, -1.17);
  homeFacadeGroup.add(homeWinFrame);

  const homeWinGlass = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.98, 0.14), windowGlowMat);
  homeWinGlass.position.set(1.05, 1.28, -1.16);
  homeFacadeGroup.add(homeWinGlass);

  const winMullionV = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.0, 0.16), homeTrimMat);
  winMullionV.position.set(1.05, 1.28, -1.14);
  homeFacadeGroup.add(winMullionV);

  const winMullionH = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.06, 0.16), homeTrimMat);
  winMullionH.position.set(1.05, 1.28, -1.14);
  homeFacadeGroup.add(winMullionH);

  const porchCord = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.24, 6), homeTrimMat);
  porchCord.position.set(-0.65, 2.08, -0.35);
  homeFacadeGroup.add(porchCord);
  const porchBulb = new THREE.Mesh(new THREE.SphereGeometry(0.1, 12, 10), lampBulbMat);
  porchBulb.position.set(-0.65, 1.94, -0.35);
  homeFacadeGroup.add(porchBulb);

  const mailPost = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.04, 0.95, 8), homeTrimMat);
  mailPost.position.set(2.05, 0.475, 0.68);
  homeFacadeGroup.add(mailPost);
  const mailBox = new THREE.Mesh(
    new THREE.BoxGeometry(0.32, 0.26, 0.42),
    createVinylMaterial('#FF5A36', 0.42),
  );
  mailBox.position.set(2.05, 0.98, 0.68);
  mailBox.castShadow = true;
  homeFacadeGroup.add(mailBox);

  const planterWall = new THREE.Mesh(
    new THREE.BoxGeometry(2.05, 0.42, 0.56),
    createVinylMaterial('#E3DBD0', 0.72),
  );
  planterWall.position.set(1.05, 0.21, 0.25);
  planterWall.castShadow = true;
  planterWall.receiveShadow = true;
  homeFacadeGroup.add(planterWall);

  const bushMat = createVinylMaterial('#45A168', 0.68);
  const flowerMat = createVinylMaterial('#F25C8A', 0.55);
  for (const [bx, by, bz, br] of [
    [0.45, 0.54, 0.25, 0.28],
    [0.95, 0.58, 0.22, 0.33],
    [1.48, 0.53, 0.26, 0.27],
  ] as const) {
    const bush = new THREE.Mesh(new THREE.SphereGeometry(br, 12, 10), bushMat);
    bush.position.set(bx, by, bz);
    bush.castShadow = true;
    homeFacadeGroup.add(bush);
  }
  for (const [fx, fy, fz] of [
    [0.36, 0.72, 0.42],
    [0.88, 0.82, 0.41],
    [1.12, 0.76, 0.44],
    [1.56, 0.68, 0.42],
  ] as const) {
    const bloom = new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 6), flowerMat);
    bloom.position.set(fx, fy, fz);
    homeFacadeGroup.add(bloom);
  }

  const homePalm = createPottedPalm();
  homePalm.position.set(-2.22, 0, 0.42);
  homeFacadeGroup.add(homePalm);

  // Museum glass trophy display case showcasing the player's currently ranked 3D stool!
  const trophyCase = new THREE.Group();
  trophyCase.name = 'home_ranked_trophy_case';
  trophyCase.position.set(1.18, 0, 1.15);
  trophyCase.rotation.y = -0.18;
  homeFacadeGroup.add(trophyCase);

  const trophyShadow = createShadowBlob(0.56, 0.56, 0.28);
  trophyShadow.position.y = 0.008;
  trophyCase.add(trophyShadow);

  const tPedestalMat = createVinylMaterial('#1B1E29', 0.38, { metalness: 0.18 });
  const tGoldMat = createGlossyMaterial('#E5B94C', 0.22, { metalness: 0.85 });

  const tBase = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.74, 0.84), tPedestalMat);
  tBase.position.y = 0.37;
  tBase.castShadow = true;
  tBase.receiveShadow = true;
  trophyCase.add(tBase);

  const tBottomTrim = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.06, 0.9), tGoldMat);
  tBottomTrim.position.y = 0.03;
  trophyCase.add(tBottomTrim);

  const tTopTrim = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.06, 0.88), tGoldMat);
  tTopTrim.position.y = 0.73;
  trophyCase.add(tTopTrim);

  // Crisp brass plaque on front face
  const tPlaqueCanvas = document.createElement('canvas');
  tPlaqueCanvas.width = 256;
  tPlaqueCanvas.height = 72;
  const tpCtx = tPlaqueCanvas.getContext('2d');
  if (tpCtx) {
    tpCtx.fillStyle = '#E5B94C';
    tpCtx.fillRect(0, 0, 256, 72);
    tpCtx.strokeStyle = '#7A540E';
    tpCtx.lineWidth = 6;
    tpCtx.strokeRect(4, 4, 248, 64);
    tpCtx.fillStyle = '#181C2E';
    tpCtx.font = 'bold 30px "Fredoka", sans-serif';
    tpCtx.textAlign = 'center';
    tpCtx.textBaseline = 'middle';
    tpCtx.fillText('★ TROPHY', 128, 37);
  }
  const tPlaqueTex = new THREE.CanvasTexture(tPlaqueCanvas);
  tPlaqueTex.colorSpace = THREE.SRGBColorSpace;
  const tPlaque = new THREE.Mesh(
    new THREE.BoxGeometry(0.56, 0.16, 0.03),
    createGlossyMaterial('#FFFFFF', 0.28, { map: tPlaqueTex }),
  );
  tPlaque.position.set(0, 0.42, 0.43);
  trophyCase.add(tPlaque);

  // Velvet cushion + mini porcelain plate
  const tVelvet = new THREE.Mesh(
    new THREE.BoxGeometry(0.68, 0.05, 0.68),
    createVinylMaterial('#7B1E32', 0.78),
  );
  tVelvet.position.y = 0.765;
  trophyCase.add(tVelvet);

  const tPlate = new THREE.Mesh(
    new THREE.CylinderGeometry(0.32, 0.26, 0.04, 22),
    createGlossyMaterial('#FFFFFF', 0.16, { metalness: 0.06 }),
  );
  tPlate.position.y = 0.8;
  trophyCase.add(tPlate);

  // Crystal-clear glass vitrine frame (y = 0.74 .. 1.60)
  for (const sx of [-0.41, 0.41]) {
    for (const sz of [-0.41, 0.41]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.86, 0.035), tGoldMat);
      post.position.set(sx, 1.17, sz);
      trophyCase.add(post);
    }
  }
  const tCapFrame = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.045, 0.86), tGoldMat);
  tCapFrame.position.y = 1.61;
  trophyCase.add(tCapFrame);

  const tSpotMat = registerEmissive(
    createEmissiveMaterial('#FFF2C2', 0.45, { roughness: 0.2 }),
    0.45,
    1.85,
  );
  const tSpotDisc = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.025, 18), tSpotMat);
  tSpotDisc.position.y = 1.58;
  trophyCase.add(tSpotDisc);

  const tGlassMat = new THREE.MeshStandardMaterial({
    color: '#EAF7FF',
    transparent: true,
    opacity: 0.22,
    roughness: 0.06,
    metalness: 0.18,
    depthWrite: false,
  });
  const tGlassBox = new THREE.Mesh(new THREE.BoxGeometry(0.81, 0.84, 0.81), tGlassMat);
  tGlassBox.position.y = 1.17;
  tGlassBox.renderOrder = 3;
  trophyCase.add(tGlassBox);

  // Mount point inside vitrine where the active ranked 3D stool spins gently.
  const rankedStoolMount = new THREE.Group();
  rankedStoolMount.position.set(0, 0.82, 0);
  trophyCase.add(rankedStoolMount);
  let rankedStoolHandle: StoolHandle | null = null;

  // Background rolling hills & KL-style tower silhouette
  const hill1 = new THREE.Mesh(
    new THREE.SphereGeometry(6.8, 20, 14),
    createVinylMaterial('#7BC06E', 0.85),
  );
  hill1.position.set(-5.8, -2.5, -11.5);
  hill1.scale.set(1.6, 0.85, 0.75);
  streetGroup.add(hill1);

  const hill2 = new THREE.Mesh(
    new THREE.SphereGeometry(7.2, 20, 14),
    createVinylMaterial('#63A85B', 0.85),
  );
  hill2.position.set(6.0, -2.8, -12.2);
  hill2.scale.set(1.65, 0.88, 0.72);
  streetGroup.add(hill2);

  const towerMat = createVinylMaterial('#C8D4E2', 0.55);
  const towerGroup = new THREE.Group();
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.24, 5.2, 12), towerMat);
  shaft.position.y = 2.6;
  towerGroup.add(shaft);
  const pod = new THREE.Mesh(new THREE.CylinderGeometry(0.54, 0.46, 0.48, 16), towerMat);
  pod.position.y = 4.65;
  towerGroup.add(pod);
  const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.09, 1.8, 8), towerMat);
  spire.position.y = 5.75;
  towerGroup.add(spire);
  towerGroup.position.set(4.8, -0.3, -10.5);
  streetGroup.add(towerGroup);

  const clouds: Array<{ mesh: THREE.Group; baseX: number; speed: number; y: number }> = [
    { mesh: createCloud(0.95), baseX: -4.2, speed: 0.22, y: 6.2 },
    { mesh: createCloud(0.75), baseX: 3.6, speed: 0.16, y: 6.8 },
    { mesh: createCloud(0.65), baseX: 0.2, speed: 0.19, y: 5.8 },
  ];
  for (const c of clouds) {
    c.mesh.position.set(c.baseX, c.y, -8.5);
    streetGroup.add(c.mesh);
  }

  const starGeo = new THREE.BufferGeometry();
  const starCount = 85;
  const starPositions = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i++) {
    starPositions[i * 3] = Math.sin(i * 19.7) * 0.5 * 30;
    starPositions[i * 3 + 1] = 3.2 + Math.abs(Math.cos(i * 11.3)) * 8.5;
    starPositions[i * 3 + 2] = -9.5 - (i % 5) * 1.3;
  }
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
  const starMat = new THREE.PointsMaterial({
    color: '#FFF7D6',
    size: 0.2,
    transparent: true,
    opacity: 0.9,
  });
  const stars = new THREE.Points(starGeo, starMat);
  stars.visible = false;
  streetGroup.add(stars);

  // =========================================================================
  // 2. WARDROBE BOUTIQUE STUDIO DIORAMA
  // =========================================================================
  const wardrobeGroup = new THREE.Group();
  wardrobeGroup.name = 'wardrobe_studio';
  wardrobeGroup.visible = false;
  group.add(wardrobeGroup);

  const wFloor = new THREE.Mesh(
    new THREE.CylinderGeometry(5.8, 5.8, 0.16, 40),
    createVinylMaterial('#EDE5FF', 0.72),
  );
  wFloor.position.y = -0.08;
  wFloor.receiveShadow = true;
  wardrobeGroup.add(wFloor);

  const wTurntable = new THREE.Mesh(
    new THREE.CylinderGeometry(0.95, 1.05, 0.14, 36),
    createGlossyMaterial('#FFFFFF', 0.24, { metalness: 0.08 }),
  );
  wTurntable.position.y = -0.03;
  wTurntable.receiveShadow = true;
  wardrobeGroup.add(wTurntable);

  const wTurntableRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.96, 0.035, 12, 36),
    wGold,
  );
  wTurntableRing.rotation.x = Math.PI / 2;
  wTurntableRing.position.y = 0.04;
  wardrobeGroup.add(wTurntableRing);

  const wHaloArch = new THREE.Mesh(
    new THREE.TorusGeometry(1.75, 0.055, 10, 44),
    createGlossyMaterial('#FFFFFF', 0.3),
  );
  wHaloArch.position.set(0, 1.08, -1.6);
  wardrobeGroup.add(wHaloArch);

  const wBackdropDisc = new THREE.Mesh(
    new THREE.CircleGeometry(1.7, 36),
    new THREE.MeshBasicMaterial({ color: '#FFF8F0', transparent: true, opacity: 0.65 }),
  );
  wBackdropDisc.position.set(0, 1.08, -1.62);
  wardrobeGroup.add(wBackdropDisc);

  // =========================================================================
  // 3. TOILET STALL DIORAMA
  // =========================================================================
  const toiletGroup = new THREE.Group();
  toiletGroup.name = 'toilet_stall_diorama';
  toiletGroup.visible = false;
  group.add(toiletGroup);

  const floorTileTex = makeTileTexture('#DDF0EA', '#B4D4C9', 8);
  floorTileTex.repeat.set(2.5, 2.5);
  const tFloor = new THREE.Mesh(
    new THREE.BoxGeometry(5.6, 0.2, 5.0),
    createVinylMaterial('#FFFFFF', 0.45, { map: floorTileTex }),
  );
  tFloor.position.set(0, -0.1, 0);
  tFloor.receiveShadow = true;
  toiletGroup.add(tFloor);

  const wallTileTex = makeTileTexture('#9AD0BE', '#76B09E', 6);
  wallTileTex.repeat.set(2.5, 1.8);
  const wallMat = createVinylMaterial('#FFFFFF', 0.46, { map: wallTileTex });
  const upperWallMat = createVinylMaterial('#FAF3E3', 0.68);

  const backWallLow = new THREE.Mesh(new THREE.BoxGeometry(5.2, 1.9, 0.2), wallMat);
  backWallLow.position.set(0, 0.95, -1.65);
  backWallLow.receiveShadow = true;
  toiletGroup.add(backWallLow);

  const backWallHigh = new THREE.Mesh(new THREE.BoxGeometry(5.2, 2.0, 0.2), upperWallMat);
  backWallHigh.position.set(0, 2.9, -1.65);
  toiletGroup.add(backWallHigh);

  for (const sx of [-2.4, 2.4] as const) {
    const sideWall = new THREE.Mesh(new THREE.BoxGeometry(0.2, 3.9, 4.4), wallMat);
    sideWall.position.set(sx, 1.95, 0.45);
    sideWall.receiveShadow = true;
    toiletGroup.add(sideWall);
  }

  const toiletWinMat = createEmissiveMaterial('#CFEFFB', 0.35, { roughness: 0.35 });
  const toiletWin = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.72, 0.1), toiletWinMat);
  toiletWin.position.set(0, 2.75, -1.52);
  toiletGroup.add(toiletWin);

  const bathMat = new THREE.Mesh(
    new THREE.CylinderGeometry(0.68, 0.7, 0.045, 24),
    createVinylMaterial('#F2B28C', 0.85),
  );
  bathMat.position.set(0, 0.024, 0.45);
  bathMat.scale.set(1.22, 1, 0.86);
  bathMat.receiveShadow = true;
  toiletGroup.add(bathMat);

  const porcelainMat = createGlossyMaterial('#FAFBFD', 0.16, { metalness: 0.08 });
  const chromeMat = createGlossyMaterial('#D0D5DC', 0.2, { metalness: 0.88 });

  const toiletBase = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.38, 0.42, 20), porcelainMat);
  toiletBase.position.set(0, 0.21, -0.36);
  toiletBase.scale.set(0.95, 1, 1.24);
  toiletBase.castShadow = true;
  toiletGroup.add(toiletBase);

  const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.28, 0.24, 22), porcelainMat);
  bowl.position.set(0, 0.44, -0.25);
  bowl.scale.set(1, 1, 1.22);
  bowl.castShadow = true;
  toiletGroup.add(bowl);

  const seatRing = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.055, 12, 24), porcelainMat);
  seatRing.rotation.x = Math.PI / 2;
  seatRing.scale.set(0.98, 1.2, 1);
  seatRing.position.set(0, 0.56, -0.24);
  toiletGroup.add(seatRing);

  const tank = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.72, 0.36), porcelainMat);
  tank.position.set(0, 0.88, -0.82);
  tank.castShadow = true;
  toiletGroup.add(tank);

  const tankLid = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.09, 0.42), porcelainMat);
  tankLid.position.set(0, 1.27, -0.82);
  toiletGroup.add(tankLid);

  const flushBtn = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.04, 14), chromeMat);
  flushBtn.position.set(0, 1.325, -0.82);
  toiletGroup.add(flushBtn);

  const tpHolder = new THREE.Group();
  const tpBar = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.32, 8), chromeMat);
  tpBar.rotation.z = Math.PI / 2;
  tpHolder.add(tpBar);
  const tpRoll = new THREE.Mesh(
    new THREE.CylinderGeometry(0.115, 0.115, 0.2, 18),
    createVinylMaterial('#FFFDF7', 0.82),
  );
  tpRoll.rotation.z = Math.PI / 2;
  tpHolder.add(tpRoll);
  const tpSheet = new THREE.Mesh(
    new THREE.BoxGeometry(0.2, 0.28, 0.015),
    createVinylMaterial('#FFFDF7', 0.82),
  );
  tpSheet.position.set(0, -0.14, 0.11);
  tpHolder.add(tpSheet);
  tpHolder.position.set(0.95, 0.86, -0.42);
  tpHolder.rotation.y = -Math.PI / 2;
  toiletGroup.add(tpHolder);

  const tLampCord = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.48, 8), trimMat);
  tLampCord.position.set(0, 3.55, 0.1);
  toiletGroup.add(tLampCord);
  const lampShade = new THREE.Mesh(
    new THREE.ConeGeometry(0.32, 0.22, 18),
    createVinylMaterial('#E68A2E', 0.46),
  );
  lampShade.position.set(0, 3.24, 0.1);
  toiletGroup.add(lampShade);
  const warmBulb = new THREE.Mesh(
    new THREE.SphereGeometry(0.11, 14, 10),
    createEmissiveMaterial('#FFE6A3', 1.25),
  );
  warmBulb.position.set(0, 3.12, 0.1);
  toiletGroup.add(warmBulb);

  // =========================================================================
  // 4. REVEAL & APPRAISE SHOWCASE STAGE
  // =========================================================================
  const stageGroup = new THREE.Group();
  stageGroup.name = 'showcase_stage';
  stageGroup.visible = false;
  group.add(stageGroup);

  const stageFloor = new THREE.Mesh(
    new THREE.CylinderGeometry(6.5, 6.5, 0.16, 36),
    createVinylMaterial('#523946', 0.72),
  );
  stageFloor.position.y = -0.08;
  stageFloor.receiveShadow = true;
  stageGroup.add(stageFloor);

  const goldTrimMat = createGlossyMaterial('#E6B73E', 0.24, { metalness: 0.82 });
  const pedestal = new THREE.Mesh(
    new THREE.CylinderGeometry(0.86, 1.0, 0.56, 32),
    createVinylMaterial('#FDF8EC', 0.46),
  );
  pedestal.position.y = 0.28;
  pedestal.castShadow = true;
  pedestal.receiveShadow = true;
  stageGroup.add(pedestal);

  const pedGoldRing = new THREE.Mesh(new THREE.TorusGeometry(0.88, 0.042, 12, 32), goldTrimMat);
  pedGoldRing.rotation.x = Math.PI / 2;
  pedGoldRing.position.y = 0.56;
  stageGroup.add(pedGoldRing);

  const platter = new THREE.Mesh(
    new THREE.CylinderGeometry(0.82, 0.62, 0.14, 32),
    createGlossyMaterial('#FFFFFF', 0.15, { metalness: 0.08 }),
  );
  platter.position.y = 0.65;
  platter.castShadow = true;
  platter.receiveShadow = true;
  stageGroup.add(platter);

  const revealDecorGroup = new THREE.Group();
  const revealFloor = new THREE.Mesh(
    new THREE.CylinderGeometry(6.6, 6.6, 0.17, 36),
    createVinylMaterial('#E8D7BC', 0.78),
  );
  revealFloor.position.y = -0.075;
  revealFloor.receiveShadow = true;
  revealDecorGroup.add(revealFloor);
  const revealRing = new THREE.Mesh(
    new THREE.RingGeometry(1.05, 1.48, 36),
    new THREE.MeshBasicMaterial({
      color: '#FFF4DC',
      transparent: true,
      opacity: 0.65,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  revealRing.rotation.x = -Math.PI / 2;
  revealRing.position.y = 0.015;
  revealDecorGroup.add(revealRing);
  stageGroup.add(revealDecorGroup);

  const appraiseDecorGroup = new THREE.Group();
  const velvetMat = createVinylMaterial('#631728', 0.74, { metalness: 0.08 });
  for (let i = -5; i <= 5; i++) {
    const fold = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.36, 5.4, 14), velvetMat);
    fold.position.set(i * 0.58, 2.5, -2.25 + (Math.abs(i) % 2) * 0.12);
    appraiseDecorGroup.add(fold);
  }

  const archRing = new THREE.Mesh(new THREE.TorusGeometry(1.9, 0.08, 12, 40), goldTrimMat);
  archRing.position.set(0.32, 1.65, -1.78);
  appraiseDecorGroup.add(archRing);

  const spotPool = new THREE.Mesh(
    new THREE.CircleGeometry(2.2, 32),
    new THREE.MeshBasicMaterial({
      color: '#FFE9AF',
      transparent: true,
      opacity: 0.22,
      depthWrite: false,
    }),
  );
  spotPool.rotation.x = -Math.PI / 2;
  spotPool.position.set(0.32, 0.015, 0.1);
  appraiseDecorGroup.add(spotPool);

  const cloche = new THREE.Group();
  const silverMat = createGlossyMaterial('#D8DEE6', 0.16, { metalness: 0.92 });
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(0.58, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.5),
    silverMat,
  );
  dome.castShadow = true;
  cloche.add(dome);
  const clocheRim = new THREE.Mesh(new THREE.TorusGeometry(0.58, 0.04, 10, 28), silverMat);
  clocheRim.rotation.x = Math.PI / 2;
  cloche.add(clocheRim);
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.09, 14, 12), goldTrimMat);
  knob.position.y = 0.62;
  cloche.add(knob);
  cloche.position.set(-1.12, 0.28, 0.28);
  cloche.rotation.set(0.18, 0.2, 0.52);
  appraiseDecorGroup.add(cloche);

  stageGroup.add(appraiseDecorGroup);

  let currentShopId: ShopId | null = null;
  let currentMode: SceneMode = 'auth';

  const syncShopVisibility = () => {
    const showShop = currentMode === 'shop';
    for (const [id, shopObj] of Object.entries(shopFacadeGroups) as Array<[ShopId, THREE.Group]>) {
      shopObj.visible = showShop && id === (currentShopId ?? 'mamak');
    }
  };

  return {
    group,
    streetGroup,
    homeFacadeGroup,
    shopFacadeGroups,
    wardrobeGroup,
    toiletGroup,
    stageGroup,
    revealDecorGroup,
    appraiseDecorGroup,
    skyColorDay,
    skyColorNight,
    setMode(mode: SceneMode) {
      currentMode = mode;
      const isOutdoor = mode === 'auth' || mode === 'street' || mode === 'shop';
      streetGroup.visible = isOutdoor;
      homeFacadeGroup.visible = mode === 'auth' || mode === 'street';
      wardrobeGroup.visible = mode === 'wardrobe';
      toiletGroup.visible = mode === 'toilet';
      stageGroup.visible = mode === 'reveal' || mode === 'appraise';
      revealDecorGroup.visible = mode === 'reveal';
      appraiseDecorGroup.visible = mode === 'appraise';
      syncShopVisibility();
    },
    setNight(isNight: boolean) {
      stars.visible = isNight;
      for (const entry of emissives) {
        entry.mat.emissiveIntensity = isNight ? entry.night : entry.day;
      }
      toiletWinMat.color.set(isNight ? '#2B2366' : '#CFEFFB');
      toiletWinMat.emissive.set(isNight ? '#2B2366' : '#CFEFFB');
      toiletWinMat.emissiveIntensity = isNight ? 0.55 : 0.35;

      const cloudTint = isNight ? '#5C5088' : '#FFFFFF';
      for (const c of clouds) {
        c.mesh.traverse((node) => {
          const m = (node as THREE.Mesh).material;
          if (m instanceof THREE.MeshStandardMaterial) {
            m.color.set(cloudTint);
          }
        });
      }
    },
    setShop(shopId: ShopId | null | undefined) {
      currentShopId = shopId ?? null;
      syncShopVisibility();
    },
    setRankedStool(spec: StoolVisualSpec | null) {
      if (rankedStoolHandle) {
        rankedStoolMount.remove(rankedStoolHandle.group);
        disposeObject3D(rankedStoolHandle.group);
        rankedStoolHandle = null;
      }
      if (!spec) return;
      const next = createStool(spec);
      const scale = spec.bristolType === 7 ? 0.42 : 0.54;
      next.group.scale.setScalar(scale);
      rankedStoolMount.add(next.group);
      rankedStoolHandle = next;
    },
    update(t: number) {
      if (streetGroup.visible) {
        for (const c of clouds) {
          c.mesh.position.x = c.baseX + Math.sin(t * c.speed) * 1.1;
          c.mesh.position.y = c.y + Math.sin(t * 0.6 + c.baseX) * 0.08;
        }
        for (const s of swayLanterns) {
          s.obj.rotation.z = Math.sin(t * 1.7 + s.phase) * s.amp;
        }
        if (homeFacadeGroup.visible && rankedStoolHandle) {
          rankedStoolMount.rotation.y = t * 0.55;
          rankedStoolHandle.update(t);
        }
      }
    },
  };
}
