import * as THREE from 'three';
import type {
  AvatarAccessory,
  AvatarBottomStyle,
  AvatarConfig,
  AvatarGear,
  AvatarShoeStyle,
  AvatarTopStyle,
  Gender,
} from '../types/game';
import { createGlossyMaterial, createShadowBlob, createVinylMaterial } from './materials';

export interface AvatarUpdateOptions {
  seated: boolean;
  strainIntensity: number;
  hemorrhoidFlash: boolean;
  walkSpeed?: number;
}

export interface AvatarHandle {
  group: THREE.Group;
  update: (t: number, opts: AvatarUpdateOptions) => void;
}

function buildEye(side: -1 | 1, isFemale: boolean): THREE.Group {
  const eyeGroup = new THREE.Group();
  const eyeMat = createGlossyMaterial('#191418', 0.12, { metalness: 0.08 });
  const catchMat = new THREE.MeshBasicMaterial({ color: '#FFFFFF' });

  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.082, 20, 16), eyeMat);
  ball.scale.set(0.96, 1.08, 0.72);
  eyeGroup.add(ball);

  // Main upper catchlight + tiny lower glint for lively chibi vinyl-toy eyes.
  const catchBig = new THREE.Mesh(new THREE.SphereGeometry(0.025, 12, 10), catchMat);
  catchBig.position.set(0.024 * (side === 1 ? -0.4 : 0.9), 0.032, 0.056);
  eyeGroup.add(catchBig);

  const catchSmall = new THREE.Mesh(new THREE.SphereGeometry(0.011, 8, 8), catchMat);
  catchSmall.position.set(-0.022, -0.026, 0.055);
  eyeGroup.add(catchSmall);

  if (isFemale) {
    const lashMat = createVinylMaterial('#241816', 0.48);
    const lash1 = new THREE.Mesh(new THREE.CapsuleGeometry(0.008, 0.042, 4, 6), lashMat);
    lash1.position.set(side * 0.072, 0.058, 0.028);
    lash1.rotation.z = side * -0.92;
    eyeGroup.add(lash1);

    const lash2 = new THREE.Mesh(new THREE.CapsuleGeometry(0.007, 0.03, 4, 6), lashMat);
    lash2.position.set(side * 0.082, 0.03, 0.022);
    lash2.rotation.z = side * -1.25;
    eyeGroup.add(lash2);
  }

  return eyeGroup;
}

function buildHair(style: AvatarConfig['hairStyle'], color: string): THREE.Group {
  const hair = new THREE.Group();
  const mat = createVinylMaterial(color, 0.44, { metalness: 0.08 });

  // Shared chunky rounded crown cap so hair wraps smoothly around the head.
  const crown = new THREE.Mesh(
    new THREE.SphereGeometry(0.435, 24, 18, 0, Math.PI * 2, 0, Math.PI * 0.62),
    mat
  );
  crown.position.set(0, 0.02, -0.01);
  crown.rotation.x = -0.14;
  crown.castShadow = true;
  hair.add(crown);

  // Back skull coverage.
  const back = new THREE.Mesh(new THREE.SphereGeometry(0.415, 20, 16), mat);
  back.position.set(0, -0.03, -0.08);
  back.scale.set(0.99, 0.96, 0.95);
  hair.add(back);

  if (style === 'short') {
    const bangOffsets = [
      { x: -0.16, y: 0.28, z: 0.34, rx: 0.35, rz: 0.28, s: 0.13 },
      { x: -0.02, y: 0.31, z: 0.36, rx: 0.28, rz: -0.08, s: 0.15 },
      { x: 0.14, y: 0.29, z: 0.34, rx: 0.32, rz: -0.3, s: 0.135 },
    ];
    for (const b of bangOffsets) {
      const tuft = new THREE.Mesh(new THREE.SphereGeometry(b.s, 14, 12), mat);
      tuft.position.set(b.x, b.y, b.z);
      tuft.scale.set(1.25, 0.72, 0.68);
      tuft.rotation.set(b.rx, 0, b.rz);
      hair.add(tuft);
    }
    const cowlick = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.15, 10), mat);
    cowlick.position.set(0.06, 0.48, -0.04);
    cowlick.rotation.z = -0.38;
    hair.add(cowlick);
  } else if (style === 'bob') {
    for (const side of [-1, 1] as const) {
      const lobe = new THREE.Mesh(new THREE.CapsuleGeometry(0.145, 0.28, 8, 12), mat);
      lobe.position.set(side * 0.36, -0.08, 0.04);
      lobe.rotation.z = side * -0.14;
      lobe.scale.set(0.85, 1.0, 1.18);
      hair.add(lobe);
    }
    const backTrim = new THREE.Mesh(new THREE.CylinderGeometry(0.39, 0.43, 0.3, 18), mat);
    backTrim.position.set(0, -0.16, -0.09);
    hair.add(backTrim);

    const fringe = new THREE.Mesh(new THREE.SphereGeometry(0.28, 16, 12), mat);
    fringe.position.set(0.02, 0.27, 0.27);
    fringe.scale.set(1.38, 0.45, 0.62);
    hair.add(fringe);
  } else if (style === 'curly') {
    const puffs = [
      [0, 0.42, 0.06, 0.19],
      [-0.22, 0.35, 0.16, 0.16],
      [0.22, 0.35, 0.16, 0.16],
      [-0.36, 0.18, 0.04, 0.165],
      [0.36, 0.18, 0.04, 0.165],
      [-0.37, -0.04, -0.04, 0.155],
      [0.37, -0.04, -0.04, 0.155],
      [-0.18, 0.34, -0.18, 0.17],
      [0.18, 0.34, -0.18, 0.17],
      [0, 0.3, -0.32, 0.175],
      [-0.12, 0.31, 0.29, 0.125],
      [0.12, 0.31, 0.29, 0.125],
    ];
    for (const [x, y, z, r] of puffs) {
      const puff = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 12), mat);
      puff.position.set(x, y, z);
      puff.castShadow = true;
      hair.add(puff);
    }
  } else {
    // 'bun'
    const fringeL = new THREE.Mesh(new THREE.SphereGeometry(0.18, 14, 12), mat);
    fringeL.position.set(-0.14, 0.26, 0.3);
    fringeL.scale.set(1.2, 0.56, 0.65);
    fringeL.rotation.z = 0.22;
    hair.add(fringeL);

    const fringeR = new THREE.Mesh(new THREE.SphereGeometry(0.18, 14, 12), mat);
    fringeR.position.set(0.14, 0.26, 0.3);
    fringeR.scale.set(1.2, 0.56, 0.65);
    fringeR.rotation.z = -0.22;
    hair.add(fringeR);

    const bun = new THREE.Mesh(new THREE.SphereGeometry(0.2, 18, 14), mat);
    bun.position.set(0, 0.5, -0.14);
    bun.castShadow = true;
    hair.add(bun);

    const tie = new THREE.Mesh(
      new THREE.TorusGeometry(0.125, 0.032, 10, 18),
      createVinylMaterial('#E68A2E', 0.45)
    );
    tie.position.set(0, 0.39, -0.11);
    tie.rotation.x = Math.PI / 2 - 0.28;
    hair.add(tie);
  }

  return hair;
}

function buildAccessory(config: AvatarConfig): THREE.Group {
  const acc = new THREE.Group();

  if (config.accessory === 'cap') {
    const capColor = '#D95338';
    const capMat = createVinylMaterial(capColor, 0.54);
    const crown = new THREE.Mesh(
      new THREE.SphereGeometry(0.455, 22, 16, 0, Math.PI * 2, 0, Math.PI * 0.49),
      capMat
    );
    crown.position.set(0, 0.065, 0);
    crown.castShadow = true;
    acc.add(crown);

    const visor = new THREE.Mesh(
      new THREE.CylinderGeometry(0.32, 0.34, 0.038, 18, 1, false, -Math.PI * 0.42, Math.PI * 0.84),
      createVinylMaterial('#B83D24', 0.56)
    );
    visor.position.set(0, 0.085, 0.29);
    visor.rotation.x = 0.14;
    visor.scale.set(1.05, 1, 0.92);
    acc.add(visor);

    const button = new THREE.Mesh(
      new THREE.SphereGeometry(0.042, 10, 8),
      createVinylMaterial('#FAF3E3', 0.5)
    );
    button.position.set(0, 0.515, 0);
    acc.add(button);
  } else if (config.accessory === 'glasses') {
    const frameMat = createVinylMaterial('#3A2416', 0.38, { metalness: 0.15 });
    const lensMat = createGlossyMaterial('#DCEEF7', 0.08, {
      transparent: true,
      opacity: 0.24,
      metalness: 0.05,
    });

    for (const side of [-1, 1] as const) {
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.118, 0.018, 10, 22), frameMat);
      rim.position.set(side * 0.155, -0.005, 0.415);
      acc.add(rim);

      const lens = new THREE.Mesh(new THREE.CircleGeometry(0.106, 20), lensMat);
      lens.position.set(side * 0.155, -0.005, 0.414);
      acc.add(lens);

      const temple = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.022, 0.34), frameMat);
      temple.position.set(side * 0.295, 0.015, 0.245);
      temple.rotation.y = side * 0.18;
      acc.add(temple);
    }

    const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.02, 0.02), frameMat);
    bridge.position.set(0, 0.005, 0.42);
    acc.add(bridge);
  } else if (config.accessory === 'tudung') {
    // Warm draped fabric hood framing the face cleanly (back/top/sides covered, +Z open).
    const fabricMat = createVinylMaterial(config.hairColor || '#C78A7A', 0.72, {
      metalness: 0.02,
      side: THREE.DoubleSide,
    });
    const innerRimMat = createVinylMaterial('#FAF3E3', 0.65);

    const hood = new THREE.Mesh(
      new THREE.SphereGeometry(0.452, 24, 20, Math.PI * 0.88, Math.PI * 1.24, 0, Math.PI * 0.96),
      fabricMat
    );
    hood.position.set(0, 0.01, -0.02);
    hood.castShadow = true;
    acc.add(hood);

    const topFold = new THREE.Mesh(new THREE.TorusGeometry(0.325, 0.095, 12, 24), fabricMat);
    topFold.position.set(0, 0.01, 0.14);
    topFold.scale.set(1.06, 1.18, 0.92);
    acc.add(topFold);

    const innerBand = new THREE.Mesh(new THREE.TorusGeometry(0.295, 0.028, 10, 22), innerRimMat);
    innerBand.position.set(0, 0.03, 0.2);
    innerBand.scale.set(1.04, 1.12, 0.65);
    acc.add(innerBand);

    // Soft shoulder drape connecting tudung head to torso.
    const drape = new THREE.Mesh(
      new THREE.CylinderGeometry(0.29, 0.42, 0.42, 20, 1, false),
      fabricMat
    );
    drape.position.set(0, -0.49, 0.02);
    drape.scale.set(1.06, 1, 0.76);
    acc.add(drape);
  } else if (config.accessory === 'sunglasses') {
    const frameMat = createGlossyMaterial('#161822', 0.22, { metalness: 0.25 });
    const lensMat = createGlossyMaterial('#0E1320', 0.06, { metalness: 0.65 });
    const glintMat = new THREE.MeshBasicMaterial({ color: '#8DE8FF', transparent: true, opacity: 0.55 });

    for (const side of [-1, 1] as const) {
      const lens = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.135, 0.032), lensMat);
      lens.position.set(side * 0.15, -0.005, 0.415);
      acc.add(lens);

      const frame = new THREE.Mesh(new THREE.BoxGeometry(0.23, 0.152, 0.022), frameMat);
      frame.position.set(side * 0.15, -0.005, 0.408);
      acc.add(frame);

      const glint = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.095, 0.006), glintMat);
      glint.position.set(side * 0.15 - 0.04, 0.0, 0.433);
      glint.rotation.z = 0.35;
      acc.add(glint);

      const temple = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.03, 0.35), frameMat);
      temple.position.set(side * 0.305, 0.02, 0.24);
      temple.rotation.y = side * 0.18;
      acc.add(temple);
    }

    const browBar = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.03, 0.028), frameMat);
    browBar.position.set(0, 0.032, 0.416);
    acc.add(browBar);
  } else if (config.accessory === 'songkok') {
    const velvetMat = createVinylMaterial('#1B1B26', 0.82, { metalness: 0.06 });
    const goldMat = createGlossyMaterial('#F4C430', 0.25, { metalness: 0.72 });

    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.36, 0.24, 24), velvetMat);
    body.position.set(0, 0.41, -0.01);
    body.scale.set(1.06, 1, 1.18);
    body.castShadow = true;
    acc.add(body);

    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.355, 0.018, 8, 24), velvetMat);
    rim.position.set(0, 0.3, -0.01);
    rim.rotation.x = Math.PI / 2;
    rim.scale.set(1.06, 1.18, 1);
    acc.add(rim);

    const emblem = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.012, 12), goldMat);
    emblem.position.set(0.18, 0.38, 0.365);
    emblem.rotation.x = Math.PI / 2;
    emblem.rotation.z = -0.35;
    acc.add(emblem);
  } else if (config.accessory === 'headphones') {
    const bandMat = createVinylMaterial('#252A40', 0.38, { metalness: 0.2 });
    const cupMat = createGlossyMaterial('#FF5A36', 0.28, { metalness: 0.15 });
    const padMat = createVinylMaterial('#1A1D29', 0.75);

    const band = new THREE.Mesh(
      new THREE.TorusGeometry(0.47, 0.04, 10, 28, Math.PI),
      bandMat
    );
    band.position.set(0, 0.04, 0);
    band.castShadow = true;
    acc.add(band);

    for (const side of [-1, 1] as const) {
      const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.1, 20), cupMat);
      cup.position.set(side * 0.47, 0.01, 0);
      cup.rotation.z = Math.PI / 2;
      cup.castShadow = true;
      acc.add(cup);

      const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.135, 0.135, 0.045, 20), padMat);
      pad.position.set(side * 0.42, 0.01, 0);
      pad.rotation.z = Math.PI / 2;
      acc.add(pad);
    }
  } else if (config.accessory === 'crown') {
    const goldMat = createGlossyMaterial('#FFC220', 0.22, { metalness: 0.78 });
    const jewelColors = ['#FF2E54', '#00B894', '#3B82F6', '#FF5A36', '#6C5CE7'];

    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.21, 0.11, 20, 1, false), goldMat);
    base.position.set(0, 0.44, 0.02);
    base.castShadow = true;
    acc.add(base);

    for (let i = 0; i < 5; i++) {
      const angle = (i / 5) * Math.PI * 2 + Math.PI / 2;
      const tip = new THREE.Mesh(new THREE.ConeGeometry(0.068, 0.15, 8), goldMat);
      tip.position.set(Math.cos(angle) * 0.19, 0.55, 0.02 + Math.sin(angle) * 0.19);
      tip.rotation.z = -Math.cos(angle) * 0.16;
      tip.rotation.x = Math.sin(angle) * 0.16;
      acc.add(tip);

      const jewel = new THREE.Mesh(
        new THREE.SphereGeometry(0.028, 10, 8),
        createGlossyMaterial(jewelColors[i], 0.15, { metalness: 0.2 })
      );
      jewel.position.set(Math.cos(angle) * 0.225, 0.44, 0.02 + Math.sin(angle) * 0.225);
      acc.add(jewel);
    }
  }

  return acc;
}

function buildGear(gear: AvatarGear, topColor: string): THREE.Group {
  const g = new THREE.Group();
  if (gear === 'backpack') {
    const packMat = createVinylMaterial('#2F5D8A', 0.52);
    const pouchMat = createVinylMaterial('#F4A236', 0.5);
    const strapMat = createVinylMaterial('#22273A', 0.62);

    const body = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.44, 0.2), packMat);
    body.position.set(0, 0.72, -0.29);
    body.castShadow = true;
    g.add(body);

    const pouch = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.2, 0.08), pouchMat);
    pouch.position.set(0, 0.61, -0.4);
    g.add(pouch);

    const handle = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.018, 8, 14, Math.PI), strapMat);
    handle.position.set(0, 0.94, -0.28);
    g.add(handle);

    for (const side of [-1, 1] as const) {
      const strapFront = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.46, 0.04), strapMat);
      strapFront.position.set(side * 0.15, 0.74, 0.205);
      strapFront.rotation.x = 0.08;
      g.add(strapFront);

      const strapTop = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.04, 0.44), strapMat);
      strapTop.position.set(side * 0.15, 0.96, -0.02);
      g.add(strapTop);
    }
  } else if (gear === 'crossbody') {
    const bagMat = createVinylMaterial('#1F2438', 0.48);
    const accentMat = createGlossyMaterial('#00B894', 0.35);

    const strap = new THREE.Mesh(new THREE.TorusGeometry(0.285, 0.024, 8, 28), bagMat);
    strap.position.set(0, 0.74, 0.01);
    strap.rotation.z = -0.68;
    strap.rotation.y = 0.12;
    strap.scale.set(1.06, 1.15, 0.88);
    g.add(strap);

    const pouch = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.14, 0.09), bagMat);
    pouch.position.set(0.2, 0.56, 0.22);
    pouch.rotation.y = 0.35;
    pouch.castShadow = true;
    g.add(pouch);

    const zip = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.022, 0.015), accentMat);
    zip.position.set(0.215, 0.59, 0.265);
    zip.rotation.y = 0.35;
    g.add(zip);
  } else if (gear === 'scarf') {
    const isWarmTop = topColor.toLowerCase() === '#ff5a36' || topColor.toLowerCase() === '#ffb800';
    const scarfMat = createVinylMaterial(isWarmTop ? '#00B894' : '#FF5A36', 0.72);
    const stripeMat = createVinylMaterial('#FFF8E7', 0.68);

    const wrap = new THREE.Mesh(new THREE.TorusGeometry(0.225, 0.068, 12, 24), scarfMat);
    wrap.position.set(0, 0.96, 0);
    wrap.rotation.x = Math.PI / 2;
    wrap.castShadow = true;
    g.add(wrap);

    const tail = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.28, 0.055), scarfMat);
    tail.position.set(0.11, 0.82, 0.225);
    tail.rotation.z = -0.14;
    tail.rotation.x = -0.18;
    tail.castShadow = true;
    g.add(tail);

    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.122, 0.04, 0.06), stripeMat);
    stripe.position.set(0.125, 0.73, 0.242);
    stripe.rotation.z = -0.14;
    stripe.rotation.x = -0.18;
    g.add(stripe);
  }
  return g;
}

export function createAvatar(gender: Gender, config: AvatarConfig): AvatarHandle {
  const isFemale = gender === 'female';
  const topStyle: AvatarTopStyle = config.topStyle ?? 'tshirt';
  const bottomStyle: AvatarBottomStyle = config.bottomStyle ?? (isFemale ? 'skirt' : 'shorts');
  const gear: AvatarGear = config.gear ?? 'none';
  const shoeStyle: AvatarShoeStyle = config.shoeStyle ?? 'sneakers';
  const shoeColor = config.shoeColor ?? '#3A2416';
  const accessory: AvatarAccessory = config.accessory;

  const group = new THREE.Group();
  group.name = 'player_avatar';

  const skinMat = createVinylMaterial('#F4C9A5', 0.52);
  const topMat = createVinylMaterial(config.topColor, 0.54);
  const bottomMat = createVinylMaterial(config.bottomColor, 0.56);
  const shoeMat = createVinylMaterial(shoeColor, 0.46);
  const soleMat = createVinylMaterial(shoeStyle === 'boots' ? '#1E1B18' : '#FAF3E3', 0.52);
  const creamMat = createVinylMaterial('#FDF8EC', 0.56);
  const goldAccentMat = createGlossyMaterial('#F4C430', 0.3, { metalness: 0.65 });
  const blushColorBase = new THREE.Color('#F59595');
  const blushColorHot = new THREE.Color('#FF2B3D');
  const cheekMat = createVinylMaterial(blushColorBase, 0.58, {
    transparent: true,
    opacity: 0.58,
    emissive: new THREE.Color('#FF3344'),
    emissiveIntensity: 0,
  });

  // Ground contact shadow blob.
  const shadow = createShadowBlob(0.46, 0.36, 0.28);
  shadow.position.set(0, 0.01, 0);
  group.add(shadow);

  // Body root allows seated drop & strain tremble without shifting the floor shadow.
  const bodyPivot = new THREE.Group();
  group.add(bodyPivot);

  // Torso (silhouette adapts to gender & topStyle).
  const isLooseTop = topStyle === 'hoodie' || topStyle === 'jacket';
  const torsoRadiusTop = (isFemale ? 0.22 : 0.265) + (isLooseTop ? 0.02 : 0);
  const torsoRadiusBottom = (isFemale ? 0.275 : 0.255) + (isLooseTop ? 0.02 : 0);

  if (topStyle === 'baju_kurung') {
    const tunic = new THREE.Mesh(
      new THREE.CylinderGeometry(torsoRadiusTop, 0.33, 0.66, 22),
      topMat
    );
    tunic.position.set(0, 0.65, 0);
    tunic.scale.set(1.05, 1, 0.86);
    tunic.castShadow = true;
    bodyPivot.add(tunic);

    const hemTrim = new THREE.Mesh(new THREE.TorusGeometry(0.325, 0.018, 8, 22), goldAccentMat);
    hemTrim.position.set(0, 0.33, 0);
    hemTrim.rotation.x = Math.PI / 2;
    hemTrim.scale.set(1.05, 0.86, 1);
    bodyPivot.add(hemTrim);

    // Three miniature front kerongsang brooches.
    for (const by of [0.87, 0.78, 0.69]) {
      const brooch = new THREE.Mesh(new THREE.SphereGeometry(0.022, 10, 8), goldAccentMat);
      brooch.position.set(0, by, 0.225);
      bodyPivot.add(brooch);
    }
  } else {
    const torso = new THREE.Mesh(
      new THREE.CylinderGeometry(torsoRadiusTop, torsoRadiusBottom, 0.52, 20),
      topMat
    );
    torso.position.set(0, 0.72, 0);
    torso.scale.set(1.04, 1, 0.84);
    torso.castShadow = true;
    bodyPivot.add(torso);
  }

  // Top-specific details.
  if (topStyle === 'hoodie') {
    const pocket = new THREE.Mesh(new THREE.BoxGeometry(0.31, 0.16, 0.06), topMat);
    pocket.position.set(0, 0.57, 0.215);
    bodyPivot.add(pocket);

    const hoodBack = new THREE.Mesh(new THREE.SphereGeometry(0.22, 14, 12), topMat);
    hoodBack.position.set(0, 0.96, -0.18);
    hoodBack.scale.set(1.18, 0.65, 0.9);
    bodyPivot.add(hoodBack);

    for (const side of [-1, 1] as const) {
      const string = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.18, 6), creamMat);
      string.position.set(side * 0.075, 0.83, 0.225);
      string.rotation.z = side * 0.08;
      bodyPivot.add(string);
    }
  } else if (topStyle === 'batik') {
    const placket = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.48, 0.022), creamMat);
    placket.position.set(0, 0.72, 0.218);
    bodyPivot.add(placket);

    for (const [mx, my] of [
      [-0.13, 0.8],
      [0.13, 0.8],
      [-0.14, 0.63],
      [0.14, 0.63],
      [0, 0.54],
    ]) {
      const motif = new THREE.Mesh(new THREE.OctahedronGeometry(0.042, 0), goldAccentMat);
      motif.position.set(mx, my, 0.22);
      motif.scale.set(0.95, 1.15, 0.3);
      bodyPivot.add(motif);
    }
  } else if (topStyle === 'jacket') {
    const innerTee = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.48, 0.05), creamMat);
    innerTee.position.set(0, 0.72, 0.205);
    bodyPivot.add(innerTee);

    for (const side of [-1, 1] as const) {
      const lapel = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.46, 0.03), creamMat);
      lapel.position.set(side * 0.105, 0.72, 0.225);
      bodyPivot.add(lapel);
    }
  } else if (topStyle === 'apron') {
    const isLightTop = config.topColor.toLowerCase() === '#f7f9fc';
    const apronMat = createVinylMaterial(isLightTop ? '#6E473B' : '#F5EFE2', 0.68);
    const bib = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.34, 0.045), apronMat);
    bib.position.set(0, 0.75, 0.215);
    bodyPivot.add(bib);

    const apronSkirt = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.22, 0.048), apronMat);
    apronSkirt.position.set(0, 0.5, 0.22);
    bodyPivot.add(apronSkirt);

    const apronPocket = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.1, 0.02), createVinylMaterial('#D95338', 0.58));
    apronPocket.position.set(0, 0.51, 0.248);
    bodyPivot.add(apronPocket);

    const waistBand = new THREE.Mesh(new THREE.TorusGeometry(0.265, 0.02, 8, 20), apronMat);
    waistBand.position.set(0, 0.59, 0);
    waistBand.rotation.x = Math.PI / 2;
    waistBand.scale.set(1.06, 0.87, 1);
    bodyPivot.add(waistBand);
  }

  // Rounded collar trim.
  const collar = new THREE.Mesh(
    new THREE.TorusGeometry(torsoRadiusTop * 0.78, 0.032, 10, 18),
    topStyle === 'baju_kurung' || topStyle === 'batik' ? goldAccentMat : creamMat
  );
  collar.position.set(0, 0.96, 0);
  collar.rotation.x = Math.PI / 2;
  bodyPivot.add(collar);

  // Neck stub.
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.12, 0.14, 14), skinMat);
  neck.position.set(0, 1.0, 0);
  bodyPivot.add(neck);

  // Hip/bottoms section.
  if (bottomStyle === 'skirt') {
    const skirt = new THREE.Mesh(
      new THREE.CylinderGeometry(0.245, 0.34, 0.26, 20),
      bottomMat
    );
    skirt.position.set(0, 0.44, 0);
    skirt.scale.set(1.04, 1, 0.88);
    skirt.castShadow = true;
    bodyPivot.add(skirt);
  } else if (bottomStyle === 'sarong') {
    const sarong = new THREE.Mesh(
      new THREE.CylinderGeometry(0.255, 0.315, 0.44, 22),
      bottomMat
    );
    sarong.position.set(0, 0.34, 0);
    sarong.scale.set(1.05, 1, 0.86);
    sarong.castShadow = true;
    bodyPivot.add(sarong);

    for (const [sy, r, col] of [
      [0.41, 0.265, goldAccentMat],
      [0.24, 0.295, creamMat],
    ] as const) {
      const band = new THREE.Mesh(new THREE.TorusGeometry(r, 0.015, 8, 22), col);
      band.position.set(0, sy, 0);
      band.rotation.x = Math.PI / 2;
      band.scale.set(1.05, 0.86, 1);
      bodyPivot.add(band);
    }
  } else {
    const shortsBase = new THREE.Mesh(
      new THREE.CylinderGeometry(0.248, 0.265, 0.22, 18),
      bottomMat
    );
    shortsBase.position.set(0, 0.44, 0);
    shortsBase.scale.set(1.04, 1, 0.86);
    shortsBase.castShadow = true;
    bodyPivot.add(shortsBase);
  }

  // Arms with shoulder pivots & rounded mitten hands.
  const armPivots: THREE.Group[] = [];
  const sleeveMat = topStyle === 'jacket' ? creamMat : topMat;
  const isLongSleeve = topStyle === 'hoodie' || topStyle === 'baju_kurung' || topStyle === 'jacket';
  for (const side of [-1, 1] as const) {
    const pivot = new THREE.Group();
    pivot.position.set(side * (isFemale ? 0.27 : 0.31), 0.9, 0);

    const sleeve = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.088, isLongSleeve ? 0.21 : 0.15, 6, 12),
      sleeveMat
    );
    sleeve.position.set(0, isLongSleeve ? -0.115 : -0.09, 0);
    sleeve.castShadow = true;
    pivot.add(sleeve);

    if (topStyle === 'jacket') {
      const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.088, 0.055, 14), topMat);
      cuff.position.set(0, -0.21, 0);
      pivot.add(cuff);
    }

    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.082, 14, 12), skinMat);
    hand.position.set(0, -0.26, 0.01);
    hand.castShadow = true;
    pivot.add(hand);

    pivot.rotation.z = side * 0.2;
    bodyPivot.add(pivot);
    armPivots.push(pivot);
  }

  // Legs with hip pivots & customizable footwear.
  const legPivots: THREE.Group[] = [];
  for (const side of [-1, 1] as const) {
    const hip = new THREE.Group();
    hip.position.set(side * 0.135, 0.42, 0);

    if (bottomStyle === 'shorts') {
      const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.112, 0.14, 14), bottomMat);
      cuff.position.set(0, -0.07, 0);
      hip.add(cuff);
    }

    if (bottomStyle === 'pants') {
      const trouser = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.098, 0.32, 14), bottomMat);
      trouser.position.set(0, -0.16, 0);
      trouser.castShadow = true;
      hip.add(trouser);
    }

    const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.078, 0.19, 6, 12), skinMat);
    leg.position.set(0, -0.2, 0);
    leg.castShadow = true;
    hip.add(leg);

    if (shoeStyle === 'sandals') {
      // Classic Malaysian selipar (flip-flop) with flat colored sole & Y-strap.
      const sole = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.108, 0.036, 14), shoeMat);
      sole.position.set(0, -0.4, 0.055);
      sole.scale.set(0.98, 1, 1.42);
      sole.castShadow = true;
      hip.add(sole);

      const footTop = new THREE.Mesh(new THREE.SphereGeometry(0.088, 12, 10), skinMat);
      footTop.position.set(0, -0.355, 0.045);
      footTop.scale.set(0.94, 0.56, 1.32);
      hip.add(footTop);

      for (const sSide of [-1, 1] as const) {
        const strap = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.02, 0.14), shoeMat);
        strap.position.set(sSide * 0.042, -0.335, 0.072);
        strap.rotation.y = sSide * -0.48;
        strap.rotation.x = 0.25;
        hip.add(strap);
      }
    } else if (shoeStyle === 'boots') {
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.1, 0.14, 14), shoeMat);
      shaft.position.set(0, -0.3, 0.005);
      shaft.castShadow = true;
      hip.add(shaft);

      const toe = new THREE.Mesh(new THREE.SphereGeometry(0.108, 14, 12), shoeMat);
      toe.position.set(0, -0.355, 0.058);
      toe.scale.set(0.98, 0.72, 1.42);
      toe.castShadow = true;
      hip.add(toe);

      const sole = new THREE.Mesh(new THREE.CylinderGeometry(0.106, 0.112, 0.052, 14), soleMat);
      sole.position.set(0, -0.405, 0.058);
      sole.scale.set(0.98, 1, 1.44);
      hip.add(sole);
    } else {
      const shoe = new THREE.Mesh(new THREE.SphereGeometry(0.105, 14, 12), shoeMat);
      shoe.position.set(0, -0.35, 0.055);
      shoe.scale.set(0.95, 0.68, 1.38);
      shoe.castShadow = true;
      hip.add(shoe);

      const sole = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.105, 0.036, 14), soleMat);
      sole.position.set(0, -0.4, 0.055);
      sole.scale.set(0.96, 1, 1.38);
      hip.add(sole);
    }

    bodyPivot.add(hip);
    legPivots.push(hip);
  }

  // Body gear (backpack / crossbody bag / scarf).
  if (gear !== 'none') {
    bodyPivot.add(buildGear(gear, config.topColor));
  }

  // Head group (~1:2.3 chibi ratio, oversized rounded head centered at y=1.43).
  const headPivot = new THREE.Group();
  headPivot.position.set(0, 1.43, 0);
  bodyPivot.add(headPivot);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.42, 28, 22), skinMat);
  head.scale.set(1.06, 0.98, 0.97);
  head.castShadow = true;
  headPivot.add(head);

  // Cute rounded side ears (hidden neatly when wearing tudung).
  if (config.accessory !== 'tudung') {
    for (const side of [-1, 1] as const) {
      const ear = new THREE.Mesh(new THREE.SphereGeometry(0.088, 12, 10), skinMat);
      ear.position.set(side * 0.43, -0.02, -0.01);
      ear.scale.set(0.65, 0.95, 0.72);
      headPivot.add(ear);
    }
  }

  // Glossy black chibi eyes + white catchlights.
  for (const side of [-1, 1] as const) {
    const eye = buildEye(side, isFemale);
    eye.position.set(side * 0.155, -0.005, 0.365);
    headPivot.add(eye);
  }

  // Eyebrows (furrow downward during strain).
  const browMat = createVinylMaterial(config.hairColor || '#3A2416', 0.55);
  const brows: THREE.Mesh[] = [];
  for (const side of [-1, 1] as const) {
    const brow = new THREE.Mesh(new THREE.CapsuleGeometry(0.016, 0.085, 4, 8), browMat);
    brow.position.set(side * 0.155, 0.125, 0.372);
    brow.rotation.z = Math.PI / 2 + side * -0.08;
    headPivot.add(brow);
    brows.push(brow);
  }

  // Tiny rounded button nose.
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.036, 10, 8), skinMat);
  nose.position.set(0, -0.068, 0.415);
  nose.scale.set(1.1, 0.85, 0.85);
  headPivot.add(nose);

  // Chubby rosy cheeks.
  const cheeks: THREE.Mesh[] = [];
  for (const side of [-1, 1] as const) {
    const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.072, 12, 10), cheekMat);
    cheek.position.set(side * 0.255, -0.105, 0.33);
    cheek.scale.set(1.22, 0.72, 0.46);
    headPivot.add(cheek);
    cheeks.push(cheek);
  }

  // Happy smile curve vs strained grimace mouth.
  const mouthMat = createVinylMaterial('#6E2B2A', 0.42);
  const smileCurve = new THREE.QuadraticBezierCurve3(
    new THREE.Vector3(-0.075, -0.145, 0.382),
    new THREE.Vector3(0, -0.195, 0.402),
    new THREE.Vector3(0.075, -0.145, 0.382)
  );
  const smileMouth = new THREE.Mesh(new THREE.TubeGeometry(smileCurve, 12, 0.016, 8, false), mouthMat);
  headPivot.add(smileMouth);

  const strainMouthGroup = new THREE.Group();
  const grimaceOuter = new THREE.Mesh(
    new THREE.TorusGeometry(0.056, 0.02, 8, 16),
    mouthMat
  );
  grimaceOuter.position.set(0, -0.165, 0.388);
  grimaceOuter.scale.set(1.25, 0.78, 0.6);
  strainMouthGroup.add(grimaceOuter);

  const teeth = new THREE.Mesh(
    new THREE.BoxGeometry(0.088, 0.032, 0.025),
    createVinylMaterial('#FFFDF7', 0.3)
  );
  teeth.position.set(0, -0.165, 0.385);
  strainMouthGroup.add(teeth);
  strainMouthGroup.visible = false;
  headPivot.add(strainMouthGroup);

  // Hair (tucked under tudung when accessory is 'tudung' so silhouette stays clean).
  if (accessory !== 'tudung') {
    headPivot.add(buildHair(config.hairStyle, config.hairColor));
  }

  // Accessory.
  if (accessory !== 'none') {
    headPivot.add(buildAccessory(config));
  }

  // Smooth interpolation state for seated pose transitions.
  let seatLerp = 0;

  return {
    group,
    update(t: number, opts: AvatarUpdateOptions) {
      const targetSeat = opts.seated ? 1 : 0;
      seatLerp += (targetSeat - seatLerp) * 0.14;

      const strain = Math.max(0, Math.min(1, opts.strainIntensity));
      const walk = opts.seated ? 0 : Math.max(0, Math.min(1, opts.walkSpeed ?? 0));
      const breath = Math.sin(t * 2.4) * 0.016;
      const walkBob = walk > 0.01 ? Math.abs(Math.sin(t * 15)) * 0.08 * walk : 0;
      const shakeFreq = opts.hemorrhoidFlash ? 44 : 28;
      const shakeAmp = strain * 0.032 + (opts.hemorrhoidFlash ? 0.045 : 0);

      // Base body transform (drop slightly when seated on toilet, bob briskly when walking in).
      bodyPivot.position.y =
        seatLerp * -0.02 +
        breath +
        walkBob +
        Math.abs(Math.sin(t * 36)) * (opts.hemorrhoidFlash ? 0.025 : 0);
      bodyPivot.position.x = Math.sin(t * shakeFreq) * shakeAmp;
      bodyPivot.rotation.x = seatLerp * 0.14 + strain * 0.18 + walk * 0.08;
      bodyPivot.rotation.z =
        Math.sin(t * (shakeFreq * 0.7)) * (strain * 0.035 + (opts.hemorrhoidFlash ? 0.04 : 0)) +
        Math.sin(t * 15) * 0.03 * walk;

      // Legs swing smoothly forward when seated or stride briskly when walking.
      const stride = Math.sin(t * 15) * 0.55 * walk;
      legPivots[0].rotation.x = seatLerp * -1.42 + stride;
      legPivots[1].rotation.x = seatLerp * -1.42 - stride;

      // Arms swing slightly forward/down when straining, oppositely during walk, or sway gently.
      armPivots[0].rotation.x =
        seatLerp * -0.65 - strain * 0.28 - stride * 0.85 + Math.sin(t * 2.1) * 0.05 * (1 - walk);
      armPivots[1].rotation.x =
        seatLerp * -0.65 - strain * 0.28 + stride * 0.85 - Math.sin(t * 2.1) * 0.05 * (1 - walk);
      armPivots[0].rotation.z = -0.2 - strain * 0.12;
      armPivots[1].rotation.z = 0.2 + strain * 0.12;

      // Head bob & strain tilt.
      headPivot.rotation.x = Math.sin(t * 1.9) * 0.04 + strain * 0.14 + (opts.hemorrhoidFlash ? -0.1 : 0);
      headPivot.rotation.z = Math.sin(t * 1.3) * 0.035 + Math.cos(t * shakeFreq * 0.6) * strain * 0.05;

      // Swap happy smile <-> strained grimace.
      const showGrimace = strain > 0.22 || opts.hemorrhoidFlash;
      smileMouth.visible = !showGrimace;
      strainMouthGroup.visible = showGrimace;
      if (showGrimace) {
        const sc = 0.92 + strain * 0.24 + (opts.hemorrhoidFlash ? 0.16 : 0);
        strainMouthGroup.scale.set(sc, sc, 1);
      }

      // Furrow eyebrows with strain.
      brows[0].rotation.z = Math.PI / 2 + 0.08 + strain * 0.36;
      brows[1].rotation.z = Math.PI / 2 - 0.08 - strain * 0.36;
      brows[0].position.y = 0.125 - strain * 0.025;
      brows[1].position.y = 0.125 - strain * 0.025;

      // Rosy blush intensifies red during hemorrhoid flash or heavy strain.
      const heat = opts.hemorrhoidFlash
        ? 0.72 + Math.sin(t * 26) * 0.28
        : strain * 0.55;
      cheekMat.color.copy(blushColorBase).lerp(blushColorHot, heat);
      cheekMat.opacity = 0.54 + heat * 0.44;
      cheekMat.emissiveIntensity = opts.hemorrhoidFlash ? 0.55 + Math.sin(t * 24) * 0.25 : strain * 0.15;
      const cheekScale = 1 + heat * 0.28;
      for (const cheek of cheeks) {
        cheek.scale.set(1.22 * cheekScale, 0.72 * cheekScale, 0.46);
      }
    },
  };
}
