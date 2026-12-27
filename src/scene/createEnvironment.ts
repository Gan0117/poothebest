import * as THREE from 'three';
import { SHOPS } from '../data/shops';
import type { ShopId } from '../types/game';
import {
  createEmissiveMaterial,
  createGlossyMaterial,
  createShadowBlob,
  createVinylMaterial,
} from './materials';
import type { SceneMode } from './StageCanvas';

export interface EnvironmentHandle {
  group: THREE.Group;
  streetGroup: THREE.Group;
  homeFacadeGroup: THREE.Group;
  shopFacadeGroup: THREE.Group;
  toiletGroup: THREE.Group;
  stageGroup: THREE.Group;
  revealDecorGroup: THREE.Group;
  appraiseDecorGroup: THREE.Group;
  skyColorDay: THREE.Color;
  skyColorNight: THREE.Color;
  setMode: (mode: SceneMode) => void;
  setNight: (isNight: boolean) => void;
  setShop: (shopId: ShopId | null | undefined) => void;
  update: (t: number) => void;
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

/** Generates crisp red-and-white awning stripes texture. */
function makeAwningTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const stripes = 8;
    const w = canvas.width / stripes;
    for (let i = 0; i < stripes; i++) {
      ctx.fillStyle = i % 2 === 0 ? '#D93B32' : '#FDF8EC';
      ctx.fillRect(i * w, 0, w, canvas.height);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Draws dynamic shop signboard canvas matching SHOPS metadata. */
function makeSignboardTexture(shopId: ShopId | null | undefined): THREE.CanvasTexture {
  const shop = SHOPS.find((s) => s.id === shopId) ?? SHOPS[0];
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 160;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    // Warm cream signboard background with thick espresso border & accent stripe.
    ctx.fillStyle = '#FDF8EC';
    ctx.fillRect(0, 0, 512, 160);

    ctx.fillStyle = shop.accentColor;
    ctx.fillRect(10, 10, 492, 140);

    ctx.fillStyle = '#FDF8EC';
    ctx.fillRect(20, 20, 472, 120);

    // Chinese name bold on top, English name clear below.
    ctx.fillStyle = '#3A2416';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 50px "Noto Sans SC", "Microsoft YaHei", sans-serif';
    ctx.fillText(shop.nameZh, 256, 62);

    ctx.fillStyle = shop.accentColor;
    ctx.font = 'bold 30px "Fredoka", "Segoe UI", sans-serif';
    ctx.fillText(shop.nameEn.toUpperCase(), 256, 114);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/** Small helper for iconic red Malaysian plastic kopitiam stool. */
function createRedPlasticStool(): THREE.Group {
  const stool = new THREE.Group();
  const redMat = createGlossyMaterial('#D63A32', 0.34, { metalness: 0.08 });
  const top = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.06, 0.38), redMat);
  top.position.y = 0.48;
  top.castShadow = true;
  stool.add(top);

  const hole = new THREE.Mesh(
    new THREE.BoxGeometry(0.11, 0.066, 0.045),
    createVinylMaterial('#5D1714', 0.8)
  );
  hole.position.y = 0.48;
  stool.add(hole);

  for (const sx of [-1, 1] as const) {
    for (const sz of [-1, 1] as const) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.022, 0.48, 8), redMat);
      leg.position.set(sx * 0.145, 0.24, sz * 0.145);
      leg.rotation.z = sx * -0.09;
      leg.rotation.x = sz * 0.09;
      leg.castShadow = true;
      stool.add(leg);
    }
  }
  return stool;
}

/** Potted tropical palm for street curb charm. */
function createPottedPalm(): THREE.Group {
  const plant = new THREE.Group();
  const potMat = createVinylMaterial('#C46745', 0.65);
  const soilMat = createVinylMaterial('#513422', 0.9);
  const leafMat = createVinylMaterial('#3D9453', 0.54);

  const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.18, 0.38, 16), potMat);
  pot.position.y = 0.19;
  pot.castShadow = true;
  plant.add(pot);

  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.036, 8, 16), potMat);
  rim.position.y = 0.38;
  rim.rotation.x = Math.PI / 2;
  plant.add(rim);

  const soil = new THREE.Mesh(new THREE.CircleGeometry(0.23, 14), soilMat);
  soil.position.y = 0.385;
  soil.rotation.x = -Math.PI / 2;
  plant.add(soil);

  for (let i = 0; i < 6; i++) {
    const angle = (i / 6) * Math.PI * 2;
    const stem = new THREE.Group();
    stem.position.y = 0.38;
    stem.rotation.y = angle;
    const leaf = new THREE.Mesh(new THREE.CapsuleGeometry(0.08, 0.42, 4, 8), leafMat);
    leaf.position.set(0.18, 0.28, 0);
    leaf.scale.set(1.25, 1, 0.24);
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

export function createEnvironment(): EnvironmentHandle {
  const group = new THREE.Group();
  group.name = 'poothebest_environment';

  const skyColorDay = new THREE.Color('#BFE2F7');
  const skyColorNight = new THREE.Color('#1B1145');

  // === 1. STREET / SHOP DIORAMA ===
  const streetGroup = new THREE.Group();
  streetGroup.name = 'street_diorama';
  group.add(streetGroup);

  // Sidewalk slab + asphalt street + white crosswalk dashes.
  const sidewalk = new THREE.Mesh(
    new THREE.BoxGeometry(16, 0.3, 5.2),
    createVinylMaterial('#E8DFC8', 0.72)
  );
  sidewalk.position.set(0, -0.15, -0.6);
  sidewalk.receiveShadow = true;
  streetGroup.add(sidewalk);

  const road = new THREE.Mesh(
    new THREE.BoxGeometry(18, 0.24, 5.6),
    createVinylMaterial('#4B505D', 0.8)
  );
  road.position.set(0, -0.22, 4.6);
  road.receiveShadow = true;
  streetGroup.add(road);

  const stripeMat = createVinylMaterial('#FAF3E3', 0.75);
  for (let i = -3; i <= 3; i++) {
    const dash = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.02, 0.16), stripeMat);
    dash.position.set(i * 1.9, -0.09, 3.6);
    streetGroup.add(dash);
  }

  // Shared facade materials reused across home & shop dioramas.
  const trimMat = createVinylMaterial('#3A2416', 0.56);
  const windowGlowMat = createEmissiveMaterial('#FFE29E', 0.18, { roughness: 0.2 });
  const lampBulbMat = createEmissiveMaterial('#FFE6A3', 0.25, { roughness: 0.25 });

  // Shop facade group (shown ONLY when a shop is selected in 'shop' mode).
  const shopFacadeGroup = new THREE.Group();
  shopFacadeGroup.name = 'shop_facade_group';
  streetGroup.add(shopFacadeGroup);

  // Shophouse ground wall (jade/mint ceramic kopitiam tiles!).
  const jadeTileTex = makeTileTexture('#8BC9B2', '#649D88', 6);
  jadeTileTex.repeat.set(3, 1.5);
  const groundWall = new THREE.Mesh(
    new THREE.BoxGeometry(5.6, 2.55, 2.2),
    createVinylMaterial('#FFFFFF', 0.42, { map: jadeTileTex, metalness: 0.08 })
  );
  groundWall.position.set(0, 1.275, -2.35);
  groundWall.receiveShadow = true;
  groundWall.castShadow = true;
  shopFacadeGroup.add(groundWall);

  // Shophouse upper facade (warm cream heritage plaster).
  const upperWall = new THREE.Mesh(
    new THREE.BoxGeometry(5.6, 2.25, 2.2),
    createVinylMaterial('#F7EEDB', 0.68)
  );
  upperWall.position.set(0, 3.65, -2.35);
  upperWall.castShadow = true;
  shopFacadeGroup.add(upperWall);

  // Side neighbor shophouse blocks for street depth.
  const sideColors = ['#F2D6B3', '#D4E4DC'];
  for (const [idx, sx] of ([-4.9, 4.9] as const).entries()) {
    const sideHouse = new THREE.Mesh(
      new THREE.BoxGeometry(4.2, 4.4, 2.0),
      createVinylMaterial(sideColors[idx], 0.72)
    );
    sideHouse.position.set(sx, 2.2, -2.55);
    streetGroup.add(sideHouse);
  }

  // Roof cornice & espresso trim bands.
  const cornice = new THREE.Mesh(new THREE.BoxGeometry(5.95, 0.24, 2.48), trimMat);
  cornice.position.set(0, 4.82, -2.32);
  shopFacadeGroup.add(cornice);

  const midBelt = new THREE.Mesh(new THREE.BoxGeometry(5.8, 0.14, 2.38), trimMat);
  midBelt.position.set(0, 2.55, -2.32);
  shopFacadeGroup.add(midBelt);

  // Ground shop windows & doorway (warm emissive glow in Night Mode!).
  const leftWin = new THREE.Mesh(new THREE.BoxGeometry(1.55, 1.28, 0.08), windowGlowMat);
  leftWin.position.set(-1.35, 1.28, -1.24);
  shopFacadeGroup.add(leftWin);

  const rightWin = new THREE.Mesh(new THREE.BoxGeometry(1.55, 1.28, 0.08), windowGlowMat);
  rightWin.position.set(1.35, 1.28, -1.24);
  shopFacadeGroup.add(rightWin);

  const door = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.85, 0.09), createVinylMaterial('#7A462B', 0.52));
  door.position.set(0, 0.925, -1.24);
  shopFacadeGroup.add(door);

  // Upper louvered heritage shutters + glowing panes.
  const shutterMat = createVinylMaterial('#37806A', 0.54);
  for (const wx of [-1.45, 0, 1.45]) {
    const uWin = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.98, 0.08), windowGlowMat);
    uWin.position.set(wx, 3.68, -1.24);
    shopFacadeGroup.add(uWin);

    for (const side of [-1, 1] as const) {
      const shutter = new THREE.Mesh(new THREE.BoxGeometry(0.28, 1.0, 0.06), shutterMat);
      shutter.position.set(wx + side * 0.52, 3.68, -1.2);
      shutter.rotation.y = side * -0.22;
      shopFacadeGroup.add(shutter);
    }
  }

  // Outdoor AC unit box on upper wall edge (classic Malaysian touch!).
  const acUnit = new THREE.Group();
  const acBox = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.52, 0.34), createVinylMaterial('#DCDAD5', 0.55));
  acBox.castShadow = true;
  acUnit.add(acBox);
  const fan = new THREE.Mesh(
    new THREE.CircleGeometry(0.18, 16),
    createVinylMaterial('#4B4E56', 0.65)
  );
  fan.position.set(-0.14, 0, 0.175);
  acUnit.add(fan);
  acUnit.position.set(2.26, 2.95, -1.06);
  shopFacadeGroup.add(acUnit);

  // Red-and-white striped slanted awning over sidewalk.
  const awningTex = makeAwningTexture();
  const awning = new THREE.Mesh(
    new THREE.BoxGeometry(5.8, 0.12, 1.65),
    createVinylMaterial('#FFFFFF', 0.56, { map: awningTex })
  );
  awning.position.set(0, 2.28, -0.54);
  awning.rotation.x = 0.34;
  awning.castShadow = true;
  shopFacadeGroup.add(awning);

  const awningValence = new THREE.Mesh(
    new THREE.BoxGeometry(5.8, 0.24, 0.08),
    createVinylMaterial('#FFFFFF', 0.56, { map: awningTex })
  );
  awningValence.position.set(0, 1.92, 0.22);
  shopFacadeGroup.add(awningValence);

  // Dynamic signboard (CanvasTexture swapped cleanly on activeShopId change!).
  let currentSignTex = makeSignboardTexture('mamak');
  const signMat = new THREE.MeshStandardMaterial({
    map: currentSignTex,
    roughness: 0.4,
    metalness: 0.04,
    emissive: new THREE.Color('#FFE8B8'),
    emissiveMap: currentSignTex,
    emissiveIntensity: 0.06,
  });
  const signBoard = new THREE.Mesh(new THREE.BoxGeometry(3.45, 1.06, 0.14), signMat);
  signBoard.position.set(0, 2.92, -0.82);
  signBoard.castShadow = true;
  shopFacadeGroup.add(signBoard);

  // Neon trim tube around signboard (lights up at night!).
  const neonTrimMat = createEmissiveMaterial('#FF66B3', 0.0, { roughness: 0.2 });
  const neonTop = new THREE.Mesh(new THREE.BoxGeometry(3.62, 0.06, 0.06), neonTrimMat);
  neonTop.position.set(0, 3.49, -0.76);
  shopFacadeGroup.add(neonTop);
  const neonBot = new THREE.Mesh(new THREE.BoxGeometry(3.62, 0.06, 0.06), neonTrimMat);
  neonBot.position.set(0, 2.35, -0.76);
  shopFacadeGroup.add(neonBot);

  // Hanging globe lamps under the awning.
  for (const lx of [-1.7, 1.7]) {
    const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.28, 6), trimMat);
    cord.position.set(lx, 1.98, 0.0);
    shopFacadeGroup.add(cord);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 10), lampBulbMat);
    bulb.position.set(lx, 1.82, 0.0);
    shopFacadeGroup.add(bulb);
  }

  // Foldable round kopitiam table + iconic red plastic stools.
  const tableGroup = new THREE.Group();
  const tableTop = new THREE.Mesh(
    new THREE.CylinderGeometry(0.56, 0.56, 0.06, 22),
    createGlossyMaterial('#ECE8E0', 0.24)
  );
  tableTop.position.y = 0.78;
  tableTop.castShadow = true;
  tableGroup.add(tableTop);
  const legMat = createGlossyMaterial('#AEB4BE', 0.28, { metalness: 0.7 });
  for (const angle of [0, Math.PI / 2, Math.PI, Math.PI * 1.5]) {
    const tLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.78, 6), legMat);
    tLeg.position.set(Math.cos(angle) * 0.34, 0.39, Math.sin(angle) * 0.34);
    tableGroup.add(tLeg);
  }
  const tableShadow = createShadowBlob(0.62, 0.62, 0.2);
  tableShadow.position.y = 0.008;
  tableGroup.add(tableShadow);
  tableGroup.position.set(1.38, 0, 0.92);
  shopFacadeGroup.add(tableGroup);

  const stoolPositions: Array<[number, number, number]> = [
    [0.72, 0, 1.15],
    [1.98, 0, 1.2],
    [1.42, 0, 0.18],
  ];
  for (const [sx, sy, sz] of stoolPositions) {
    const s = createRedPlasticStool();
    s.position.set(sx, sy, sz);
    s.rotation.y = sx * 0.8;
    shopFacadeGroup.add(s);
  }

  // Potted tropical palm on left corner of shophouse.
  const palm = createPottedPalm();
  palm.position.set(-2.15, 0, 0.45);
  shopFacadeGroup.add(palm);

  // Cozy 2020s Malaysian Terrace Home facade (shown on 'auth' and 'street' before picking a shop!).
  const homeFacadeGroup = new THREE.Group();
  homeFacadeGroup.name = 'home_facade_group';
  streetGroup.add(homeFacadeGroup);

  const homeWallMat = createVinylMaterial('#F5EFE6', 0.68);
  const homeTrimMat = createVinylMaterial('#355C7D', 0.56);
  const roofMat = createVinylMaterial('#C85A3A', 0.6);

  // Main terrace house body.
  const homeBody = new THREE.Mesh(new THREE.BoxGeometry(5.6, 3.3, 2.35), homeWallMat);
  homeBody.position.set(0, 1.65, -2.35);
  homeBody.receiveShadow = true;
  homeBody.castShadow = true;
  homeFacadeGroup.add(homeBody);

  // Slate-teal modern accent band & upper parapet trim.
  const homeBaseBand = new THREE.Mesh(new THREE.BoxGeometry(5.68, 0.34, 2.42), homeTrimMat);
  homeBaseBand.position.set(0, 0.17, -2.35);
  homeFacadeGroup.add(homeBaseBand);

  const homeMidTrim = new THREE.Mesh(new THREE.BoxGeometry(5.76, 0.12, 2.46), homeTrimMat);
  homeMidTrim.position.set(0, 2.65, -2.35);
  homeFacadeGroup.add(homeMidTrim);

  // Pitched terracotta tiled roof planes + ridge cap.
  const roofFront = new THREE.Mesh(new THREE.BoxGeometry(6.15, 0.18, 2.1), roofMat);
  roofFront.position.set(0, 3.68, -1.55);
  roofFront.rotation.x = 0.46;
  roofFront.castShadow = true;
  homeFacadeGroup.add(roofFront);

  const roofBack = new THREE.Mesh(new THREE.BoxGeometry(6.15, 0.18, 2.1), roofMat);
  roofBack.position.set(0, 3.68, -3.15);
  roofBack.rotation.x = -0.46;
  homeFacadeGroup.add(roofBack);

  const roofRidge = new THREE.Mesh(new THREE.BoxGeometry(6.2, 0.22, 0.28), createVinylMaterial('#A8452A', 0.56));
  roofRidge.position.set(0, 4.14, -2.35);
  homeFacadeGroup.add(roofRidge);

  // Covered porch overhang + two clean modern pillars.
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

  // Warm wooden front door + brass knob + small house number plaque (NO. 28).
  const frontDoor = new THREE.Mesh(
    new THREE.BoxGeometry(0.96, 1.86, 0.1),
    createVinylMaterial('#8B5A3C', 0.48)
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
    createVinylMaterial('#FFFFFF', 0.35, { map: plaqueTex })
  );
  plaque.position.set(-1.52, 1.56, -1.14);
  homeFacadeGroup.add(plaque);

  // Cozy bay window with mullions (glows warmly in Night Mode!).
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

  // Porch warm lamp bulb.
  const porchCord = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.24, 6), homeTrimMat);
  porchCord.position.set(-0.65, 2.08, -0.35);
  homeFacadeGroup.add(porchCord);
  const porchBulb = new THREE.Mesh(new THREE.SphereGeometry(0.1, 12, 10), lampBulbMat);
  porchBulb.position.set(-0.65, 1.94, -0.35);
  homeFacadeGroup.add(porchBulb);

  // Cute front mailbox on stand.
  const mailPost = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.04, 0.95, 8), homeTrimMat);
  mailPost.position.set(2.05, 0.475, 0.68);
  homeFacadeGroup.add(mailPost);
  const mailBox = new THREE.Mesh(
    new THREE.BoxGeometry(0.32, 0.26, 0.42),
    createVinylMaterial('#FF5A36', 0.42)
  );
  mailBox.position.set(2.05, 0.98, 0.68);
  mailBox.castShadow = true;
  homeFacadeGroup.add(mailBox);

  // Low garden planter wall + bushes + pink bougainvillea blooms.
  const planterWall = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.42, 0.56), createVinylMaterial('#E3DBD0', 0.72));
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

  // Potted home palm on left porch edge.
  const homePalm = createPottedPalm();
  homePalm.position.set(-2.22, 0, 0.42);
  homeFacadeGroup.add(homePalm);

  // Background rolling cheerful green hills.
  const hillMat1 = createVinylMaterial('#7BC06E', 0.85);
  const hillMat2 = createVinylMaterial('#63A85B', 0.85);
  const hill1 = new THREE.Mesh(new THREE.SphereGeometry(5.6, 20, 14), hillMat1);
  hill1.position.set(-4.5, -2.5, -10.5);
  hill1.scale.set(1.5, 0.85, 0.75);
  streetGroup.add(hill1);

  const hill2 = new THREE.Mesh(new THREE.SphereGeometry(6.2, 20, 14), hillMat2);
  hill2.position.set(4.8, -2.8, -11.5);
  hill2.scale.set(1.6, 0.88, 0.72);
  streetGroup.add(hill2);

  // Distant KL-style observation tower silhouette (charming skyline landmark!).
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
  towerGroup.position.set(4.2, -0.3, -9.8);
  streetGroup.add(towerGroup);

  // Puffy drifting vinyl clouds.
  const clouds: Array<{ mesh: THREE.Group; baseX: number; speed: number; y: number }> = [
    { mesh: createCloud(0.95), baseX: -3.2, speed: 0.22, y: 5.9 },
    { mesh: createCloud(0.75), baseX: 2.8, speed: 0.16, y: 6.4 },
    { mesh: createCloud(0.65), baseX: 0.2, speed: 0.19, y: 5.4 },
  ];
  for (const c of clouds) {
    c.mesh.position.set(c.baseX, c.y, -7.8);
    streetGroup.add(c.mesh);
  }

  // Night-mode twinkling stars field.
  const starGeo = new THREE.BufferGeometry();
  const starCount = 70;
  const starPositions = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i++) {
    starPositions[i * 3] = (Math.sin(i * 19.7) * 0.5) * 24;
    starPositions[i * 3 + 1] = 3.2 + (Math.abs(Math.cos(i * 11.3))) * 7.5;
    starPositions[i * 3 + 2] = -9 - (i % 5) * 1.2;
  }
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
  const starMat = new THREE.PointsMaterial({ color: '#FFF7D6', size: 0.18, transparent: true, opacity: 0.9 });
  const stars = new THREE.Points(starGeo, starMat);
  stars.visible = false;
  streetGroup.add(stars);

  // === 2. TOILET STALL DIORAMA ===
  const toiletGroup = new THREE.Group();
  toiletGroup.name = 'toilet_stall_diorama';
  toiletGroup.visible = false;
  group.add(toiletGroup);

  const floorTileTex = makeTileTexture('#DDF0EA', '#B4D4C9', 8);
  floorTileTex.repeat.set(2.5, 2.5);
  const tFloor = new THREE.Mesh(
    new THREE.BoxGeometry(5.6, 0.2, 5.0),
    createVinylMaterial('#FFFFFF', 0.45, { map: floorTileTex })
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

  // Frosted high window shifting daylight cyan -> indigo night.
  const toiletWinMat = createEmissiveMaterial('#CFEFFB', 0.35, { roughness: 0.35 });
  const toiletWin = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.72, 0.1), toiletWinMat);
  toiletWin.position.set(0, 2.75, -1.52);
  toiletGroup.add(toiletWin);

  // Cute peach oval bath mat.
  const bathMat = new THREE.Mesh(
    new THREE.CylinderGeometry(0.68, 0.7, 0.045, 24),
    createVinylMaterial('#F2B28C', 0.85)
  );
  bathMat.position.set(0, 0.024, 0.45);
  bathMat.scale.set(1.22, 1, 0.86);
  bathMat.receiveShadow = true;
  toiletGroup.add(bathMat);

  // Glossy white porcelain toilet (centered cleanly for avatar seated pose!).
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

  // Wall-mounted toilet paper roll.
  const tpHolder = new THREE.Group();
  const tpBar = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.32, 8), chromeMat);
  tpBar.rotation.z = Math.PI / 2;
  tpHolder.add(tpBar);
  const tpRoll = new THREE.Mesh(
    new THREE.CylinderGeometry(0.115, 0.115, 0.2, 18),
    createVinylMaterial('#FFFDF7', 0.82)
  );
  tpRoll.rotation.z = Math.PI / 2;
  tpHolder.add(tpRoll);
  const tpSheet = new THREE.Mesh(
    new THREE.BoxGeometry(0.2, 0.28, 0.015),
    createVinylMaterial('#FFFDF7', 0.82)
  );
  tpSheet.position.set(0, -0.14, 0.11);
  tpHolder.add(tpSheet);
  tpHolder.position.set(0.95, 0.86, -0.42);
  tpHolder.rotation.y = -Math.PI / 2;
  toiletGroup.add(tpHolder);

  // Overhead warm bulb lamp.
  const lampCord = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.48, 8), trimMat);
  lampCord.position.set(0, 3.55, 0.1);
  toiletGroup.add(lampCord);
  const lampShade = new THREE.Mesh(
    new THREE.ConeGeometry(0.32, 0.22, 18),
    createVinylMaterial('#E68A2E', 0.46)
  );
  lampShade.position.set(0, 3.24, 0.1);
  toiletGroup.add(lampShade);
  const warmBulb = new THREE.Mesh(
    new THREE.SphereGeometry(0.11, 14, 10),
    createEmissiveMaterial('#FFE6A3', 1.25)
  );
  warmBulb.position.set(0, 3.12, 0.1);
  toiletGroup.add(warmBulb);

  // === 3. REVEAL & APPRAISE SHOWCASE STAGE ===
  const stageGroup = new THREE.Group();
  stageGroup.name = 'showcase_stage';
  stageGroup.visible = false;
  group.add(stageGroup);

  const stageFloor = new THREE.Mesh(
    new THREE.CylinderGeometry(6.5, 6.5, 0.16, 36),
    createVinylMaterial('#523946', 0.72)
  );
  stageFloor.position.y = -0.08;
  stageFloor.receiveShadow = true;
  stageGroup.add(stageFloor);

  // Shared elevated showcase pedestal + white porcelain platter (top at y = 0.72!).
  const goldTrimMat = createGlossyMaterial('#E6B73E', 0.24, { metalness: 0.82 });
  const pedestal = new THREE.Mesh(
    new THREE.CylinderGeometry(0.86, 1.0, 0.56, 32),
    createVinylMaterial('#FDF8EC', 0.46)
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
    createGlossyMaterial('#FFFFFF', 0.15, { metalness: 0.08 })
  );
  platter.position.y = 0.65;
  platter.castShadow = true;
  platter.receiveShadow = true;
  stageGroup.add(platter);

  // Reveal-only clean soft studio stage mat & warm spotlight halo (avoids stark giant wall disc).
  const revealDecorGroup = new THREE.Group();
  const revealFloor = new THREE.Mesh(
    new THREE.CylinderGeometry(6.6, 6.6, 0.17, 36),
    createVinylMaterial('#E8D7BC', 0.78)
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
    })
  );
  revealRing.rotation.x = -Math.PI / 2;
  revealRing.position.y = 0.015;
  revealDecorGroup.add(revealRing);
  stageGroup.add(revealDecorGroup);

  // Appraise-only jazzy velvet curtains, golden arch ring, & lifted silver cloche!
  const appraiseDecorGroup = new THREE.Group();
  const velvetMat = createVinylMaterial('#631728', 0.74, { metalness: 0.08 });
  for (let i = -5; i <= 5; i++) {
    const fold = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.36, 5.4, 14), velvetMat);
    fold.position.set(i * 0.58, 2.5, -2.25 + (Math.abs(i) % 2) * 0.12);
    appraiseDecorGroup.add(fold);
  }

  // Golden spotlight arch behind stool & appraiser.
  const archRing = new THREE.Mesh(new THREE.TorusGeometry(1.9, 0.08, 12, 40), goldTrimMat);
  archRing.position.set(0.32, 1.65, -1.78);
  appraiseDecorGroup.add(archRing);

  // Soft warm golden floor spotlight pool.
  const spotPool = new THREE.Mesh(
    new THREE.CircleGeometry(2.2, 32),
    new THREE.MeshBasicMaterial({
      color: '#FFE9AF',
      transparent: true,
      opacity: 0.22,
      depthWrite: false,
    })
  );
  spotPool.rotation.x = -Math.PI / 2;
  spotPool.position.set(0.32, 0.015, 0.1);
  appraiseDecorGroup.add(spotPool);

  // Lifted gleaming silver cloche resting gracefully beside the platter!
  const cloche = new THREE.Group();
  const silverMat = createGlossyMaterial('#D8DEE6', 0.16, { metalness: 0.92 });
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(0.58, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.5),
    silverMat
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

  return {
    group,
    streetGroup,
    homeFacadeGroup,
    shopFacadeGroup,
    toiletGroup,
    stageGroup,
    revealDecorGroup,
    appraiseDecorGroup,
    skyColorDay,
    skyColorNight,
    setMode(mode: SceneMode) {
      const isOutdoor = mode === 'auth' || mode === 'street' || mode === 'shop';
      streetGroup.visible = isOutdoor;
      homeFacadeGroup.visible = mode === 'auth' || mode === 'street';
      shopFacadeGroup.visible = mode === 'shop';
      toiletGroup.visible = mode === 'toilet';
      stageGroup.visible = mode === 'reveal' || mode === 'appraise';
      revealDecorGroup.visible = mode === 'reveal';
      appraiseDecorGroup.visible = mode === 'appraise';
    },
    setNight(isNight: boolean) {
      stars.visible = isNight;
      windowGlowMat.emissiveIntensity = isNight ? 1.15 : 0.14;
      lampBulbMat.emissiveIntensity = isNight ? 1.65 : 0.22;
      signMat.emissiveIntensity = isNight ? 0.52 : 0.05;
      neonTrimMat.emissiveIntensity = isNight ? 1.6 : 0.0;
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
      if (!shopId) return;
      const nextTex = makeSignboardTexture(shopId);
      signMat.map = nextTex;
      signMat.emissiveMap = nextTex;
      signMat.needsUpdate = true;
      currentSignTex.dispose();
      currentSignTex = nextTex;
    },
    update(t: number) {
      if (streetGroup.visible) {
        for (const c of clouds) {
          c.mesh.position.x = c.baseX + Math.sin(t * c.speed) * 1.1;
          c.mesh.position.y = c.y + Math.sin(t * 0.6 + c.baseX) * 0.08;
        }
      }
    },
  };
}
