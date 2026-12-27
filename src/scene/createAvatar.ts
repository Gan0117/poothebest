import * as THREE from 'three';
import type { AvatarConfig, Gender } from '../types/game';
import { createGlossyMaterial, createShadowBlob, createVinylMaterial } from './materials';

export interface AvatarUpdateOptions {
  seated: boolean;
  strainIntensity: number;
  hemorrhoidFlash: boolean;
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
  }

  return acc;
}

export function createAvatar(gender: Gender, config: AvatarConfig): AvatarHandle {
  const isFemale = gender === 'female';
  const group = new THREE.Group();
  group.name = 'player_avatar';

  const skinMat = createVinylMaterial('#F4C9A5', 0.52);
  const topMat = createVinylMaterial(config.topColor, 0.54);
  const bottomMat = createVinylMaterial(config.bottomColor, 0.56);
  const shoeMat = createVinylMaterial('#3A2416', 0.46);
  const soleMat = createVinylMaterial('#FAF3E3', 0.52);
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

  // Torso (subtle M/F silhouette differences).
  const torsoRadiusTop = isFemale ? 0.22 : 0.265;
  const torsoRadiusBottom = isFemale ? 0.275 : 0.255;
  const torso = new THREE.Mesh(
    new THREE.CylinderGeometry(torsoRadiusTop, torsoRadiusBottom, 0.52, 20),
    topMat
  );
  torso.position.set(0, 0.72, 0);
  torso.scale.set(1.04, 1, 0.84);
  torso.castShadow = true;
  bodyPivot.add(torso);

  // Rounded collar trim.
  const collar = new THREE.Mesh(
    new THREE.TorusGeometry(torsoRadiusTop * 0.78, 0.032, 10, 18),
    createVinylMaterial('#FDF8EC', 0.56)
  );
  collar.position.set(0, 0.96, 0);
  collar.rotation.x = Math.PI / 2;
  bodyPivot.add(collar);

  // Neck stub.
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.12, 0.14, 14), skinMat);
  neck.position.set(0, 1.0, 0);
  bodyPivot.add(neck);

  // Hip/bottoms section.
  if (isFemale) {
    const skirt = new THREE.Mesh(
      new THREE.CylinderGeometry(0.245, 0.34, 0.26, 20),
      bottomMat
    );
    skirt.position.set(0, 0.44, 0);
    skirt.scale.set(1.04, 1, 0.88);
    skirt.castShadow = true;
    bodyPivot.add(skirt);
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
  for (const side of [-1, 1] as const) {
    const pivot = new THREE.Group();
    pivot.position.set(side * (isFemale ? 0.27 : 0.31), 0.9, 0);

    const sleeve = new THREE.Mesh(new THREE.CapsuleGeometry(0.088, 0.15, 6, 12), topMat);
    sleeve.position.set(0, -0.09, 0);
    sleeve.castShadow = true;
    pivot.add(sleeve);

    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.082, 14, 12), skinMat);
    hand.position.set(0, -0.26, 0.01);
    hand.castShadow = true;
    pivot.add(hand);

    pivot.rotation.z = side * 0.2;
    bodyPivot.add(pivot);
    armPivots.push(pivot);
  }

  // Legs with hip pivots & chunky chibi vinyl sneakers.
  const legPivots: THREE.Group[] = [];
  for (const side of [-1, 1] as const) {
    const hip = new THREE.Group();
    hip.position.set(side * 0.135, 0.42, 0);

    if (!isFemale) {
      const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.112, 0.14, 14), bottomMat);
      cuff.position.set(0, -0.07, 0);
      hip.add(cuff);
    }

    const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.078, 0.19, 6, 12), skinMat);
    leg.position.set(0, -0.2, 0);
    leg.castShadow = true;
    hip.add(leg);

    const shoe = new THREE.Mesh(new THREE.SphereGeometry(0.105, 14, 12), shoeMat);
    shoe.position.set(0, -0.35, 0.055);
    shoe.scale.set(0.95, 0.68, 1.38);
    shoe.castShadow = true;
    hip.add(shoe);

    const sole = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.105, 0.036, 14), soleMat);
    sole.position.set(0, -0.4, 0.055);
    sole.scale.set(0.96, 1, 1.38);
    hip.add(sole);

    bodyPivot.add(hip);
    legPivots.push(hip);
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
  if (config.accessory !== 'tudung') {
    headPivot.add(buildHair(config.hairStyle, config.hairColor));
  }

  // Accessory.
  if (config.accessory !== 'none') {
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
      const breath = Math.sin(t * 2.4) * 0.016;
      const shakeFreq = opts.hemorrhoidFlash ? 44 : 28;
      const shakeAmp = strain * 0.032 + (opts.hemorrhoidFlash ? 0.045 : 0);

      // Base body transform (drop slightly when seated on toilet).
      bodyPivot.position.y = seatLerp * -0.02 + breath + Math.abs(Math.sin(t * 36)) * (opts.hemorrhoidFlash ? 0.025 : 0);
      bodyPivot.position.x = Math.sin(t * shakeFreq) * shakeAmp;
      bodyPivot.rotation.x = seatLerp * 0.14 + strain * 0.18;
      bodyPivot.rotation.z = Math.sin(t * (shakeFreq * 0.7)) * (strain * 0.035 + (opts.hemorrhoidFlash ? 0.04 : 0));

      // Legs swing smoothly forward when seated.
      for (const hip of legPivots) {
        hip.rotation.x = seatLerp * -1.42;
      }

      // Arms swing slightly forward/down when straining or gently sway when standing.
      armPivots[0].rotation.x = seatLerp * -0.65 - strain * 0.28 + Math.sin(t * 2.1) * 0.05;
      armPivots[1].rotation.x = seatLerp * -0.65 - strain * 0.28 - Math.sin(t * 2.1) * 0.05;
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
