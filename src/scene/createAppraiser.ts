import * as THREE from 'three';
import { createGlossyMaterial, createShadowBlob, createVinylMaterial } from './materials';

export interface AppraiserHandle {
  group: THREE.Group;
  update: (t: number) => void;
}

/**
 * Jazzy ~50yo aristocratic Poo Appraiser NPC matching the chibi vinyl-toy ratio:
 * silver-streaked hair, top hat with gold band, curled handlebar mustache,
 * golden monocle with draped chain, tailcoat tuxedo, and golden magnifying glass.
 */
export function createAppraiser(): AppraiserHandle {
  const group = new THREE.Group();
  group.name = 'poo_appraiser';

  const skinMat = createVinylMaterial('#E9BE9B', 0.52);
  const suitMat = createVinylMaterial('#1E2230', 0.48, { metalness: 0.08 });
  const shirtMat = createVinylMaterial('#FAF6EE', 0.54);
  const burgundyMat = createVinylMaterial('#8F2438', 0.46);
  const goldMat = createGlossyMaterial('#E6B73E', 0.22, { metalness: 0.85 });
  const silverHairMat = createVinylMaterial('#8B929E', 0.48);
  const silverLightMat = createVinylMaterial('#CFD5DF', 0.46);
  const mustacheMat = createVinylMaterial('#525763', 0.46);
  const hatMat = createVinylMaterial('#231F2B', 0.44);
  const eyeMat = createGlossyMaterial('#191418', 0.12);
  const catchMat = new THREE.MeshBasicMaterial({ color: '#FFFFFF' });
  const glassMat = createGlossyMaterial('#E2F4FF', 0.08, {
    transparent: true,
    opacity: 0.28,
    metalness: 0.12,
  });

  // Ground contact shadow.
  const shadow = createShadowBlob(0.52, 0.42, 0.3);
  shadow.position.set(0, 0.01, 0);
  group.add(shadow);

  const bodyPivot = new THREE.Group();
  group.add(bodyPivot);

  // Formal trousers & glossy black oxford shoes.
  for (const side of [-1, 1] as const) {
    const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.086, 0.24, 6, 12), suitMat);
    leg.position.set(side * 0.145, 0.26, 0);
    leg.castShadow = true;
    bodyPivot.add(leg);

    const shoe = new THREE.Mesh(new THREE.SphereGeometry(0.112, 14, 12), createGlossyMaterial('#15161B', 0.2));
    shoe.position.set(side * 0.145, 0.085, 0.06);
    shoe.scale.set(0.95, 0.65, 1.44);
    shoe.castShadow = true;
    bodyPivot.add(shoe);
  }

  // Tailcoat tuxedo torso.
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.285, 0.26, 0.58, 20), suitMat);
  torso.position.set(0, 0.72, 0);
  torso.scale.set(1.06, 1, 0.85);
  torso.castShadow = true;
  bodyPivot.add(torso);

  // Crisp white V-shirt front inset.
  const shirtFront = new THREE.Mesh(new THREE.ConeGeometry(0.145, 0.44, 4), shirtMat);
  shirtFront.position.set(0, 0.79, 0.195);
  shirtFront.rotation.set(Math.PI, Math.PI / 4, 0);
  shirtFront.scale.set(1.0, 1.0, 0.32);
  bodyPivot.add(shirtFront);

  // Small burgundy/gold tuxedo bow tie.
  const bowLeft = new THREE.Mesh(new THREE.ConeGeometry(0.048, 0.09, 6), burgundyMat);
  bowLeft.position.set(-0.048, 0.945, 0.245);
  bowLeft.rotation.z = -Math.PI / 2;
  bodyPivot.add(bowLeft);

  const bowRight = new THREE.Mesh(new THREE.ConeGeometry(0.048, 0.09, 6), burgundyMat);
  bowRight.position.set(0.048, 0.945, 0.245);
  bowRight.rotation.z = Math.PI / 2;
  bodyPivot.add(bowRight);

  const bowKnot = new THREE.Mesh(new THREE.SphereGeometry(0.026, 10, 8), goldMat);
  bowKnot.position.set(0, 0.945, 0.252);
  bodyPivot.add(bowKnot);

  // Pocket square pop + gold jacket buttons.
  const pocketSq = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.042, 0.02), burgundyMat);
  pocketSq.position.set(0.155, 0.81, 0.218);
  pocketSq.rotation.z = -0.18;
  bodyPivot.add(pocketSq);

  for (const side of [-1, 1] as const) {
    const btn = new THREE.Mesh(new THREE.SphereGeometry(0.02, 8, 8), goldMat);
    btn.position.set(side * 0.095, 0.66, 0.228);
    bodyPivot.add(btn);
  }

  // Iconic twin sculpted swallowtail coattails flaring behind (-Z).
  for (const side of [-1, 1] as const) {
    const tail = new THREE.Mesh(new THREE.BoxGeometry(0.165, 0.44, 0.045), suitMat);
    tail.position.set(side * 0.115, 0.34, -0.25);
    tail.rotation.set(0.28, side * -0.16, side * 0.14);
    tail.castShadow = true;
    bodyPivot.add(tail);

    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.16, 4), suitMat);
    tip.position.set(side * 0.142, 0.1, -0.32);
    tip.rotation.set(Math.PI - 0.28, Math.PI / 4, side * -0.14);
    bodyPivot.add(tip);
  }

  // Neck stub.
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.125, 0.14, 14), skinMat);
  neck.position.set(0, 1.04, 0);
  bodyPivot.add(neck);

  // Left arm (character's left = +X) tucked proudly behind/to hip.
  const leftArmPivot = new THREE.Group();
  leftArmPivot.position.set(0.32, 0.92, 0);
  const leftSleeve = new THREE.Mesh(new THREE.CapsuleGeometry(0.09, 0.17, 6, 12), suitMat);
  leftSleeve.position.set(0, -0.1, 0);
  leftSleeve.castShadow = true;
  leftArmPivot.add(leftSleeve);
  const leftCuff = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.088, 0.036, 12), shirtMat);
  leftCuff.position.set(0, -0.22, 0.01);
  leftArmPivot.add(leftCuff);
  const leftHand = new THREE.Mesh(new THREE.SphereGeometry(0.082, 12, 10), skinMat);
  leftHand.position.set(0, -0.27, 0.02);
  leftArmPivot.add(leftHand);
  leftArmPivot.rotation.set(0.24, 0, 0.28);
  bodyPivot.add(leftArmPivot);

  // Right arm (character's right = -X) holding gleaming golden magnifying glass!
  const rightArmPivot = new THREE.Group();
  rightArmPivot.position.set(-0.32, 0.92, 0);
  const rightSleeve = new THREE.Mesh(new THREE.CapsuleGeometry(0.09, 0.17, 6, 12), suitMat);
  rightSleeve.position.set(0, -0.1, 0);
  rightSleeve.castShadow = true;
  rightArmPivot.add(rightSleeve);
  const rightCuff = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.088, 0.036, 12), shirtMat);
  rightCuff.position.set(0, -0.22, 0.01);
  rightArmPivot.add(rightCuff);
  const rightHand = new THREE.Mesh(new THREE.SphereGeometry(0.082, 12, 10), skinMat);
  rightHand.position.set(0, -0.27, 0.02);
  rightArmPivot.add(rightHand);

  // Golden Magnifying Glass mounted cleanly in right hand.
  const mag = new THREE.Group();
  mag.position.set(-0.02, -0.28, 0.14);
  mag.rotation.set(0.6, 0.28, 0.15);
  const magHandle = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.02, 0.24, 12), goldMat);
  magHandle.rotation.x = Math.PI / 2;
  mag.add(magHandle);

  const magGrip = new THREE.Mesh(new THREE.CylinderGeometry(0.027, 0.024, 0.12, 12), burgundyMat);
  magGrip.rotation.x = Math.PI / 2;
  magGrip.position.z = -0.05;
  mag.add(magGrip);

  const magRim = new THREE.Mesh(new THREE.TorusGeometry(0.145, 0.024, 12, 28), goldMat);
  magRim.position.set(0, 0, 0.26);
  mag.add(magRim);

  const magLens = new THREE.Mesh(new THREE.CircleGeometry(0.132, 24), glassMat);
  magLens.position.set(0, 0, 0.26);
  mag.add(magLens);

  rightArmPivot.add(mag);
  rightArmPivot.rotation.set(-0.62, 0, -0.26);
  bodyPivot.add(rightArmPivot);

  // Oversized aristocratic chibi head.
  const headPivot = new THREE.Group();
  headPivot.position.set(0, 1.46, 0);
  bodyPivot.add(headPivot);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.43, 28, 22), skinMat);
  head.scale.set(1.06, 0.99, 0.97);
  head.castShadow = true;
  headPivot.add(head);

  // Ears.
  for (const side of [-1, 1] as const) {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.09, 12, 10), skinMat);
    ear.position.set(side * 0.44, -0.02, -0.01);
    ear.scale.set(0.65, 0.96, 0.72);
    headPivot.add(ear);
  }

  // Silver-streaked aristocratic side hair tufts & back hair.
  const backHair = new THREE.Mesh(new THREE.SphereGeometry(0.415, 20, 16), silverHairMat);
  backHair.position.set(0, -0.02, -0.08);
  backHair.scale.set(1.02, 0.88, 0.92);
  headPivot.add(backHair);

  for (const side of [-1, 1] as const) {
    const sideWave = new THREE.Mesh(new THREE.CapsuleGeometry(0.1, 0.16, 6, 10), silverHairMat);
    sideWave.position.set(side * 0.39, 0.1, 0.02);
    sideWave.rotation.z = side * 0.25;
    headPivot.add(sideWave);

    const silverStreak = new THREE.Mesh(new THREE.CapsuleGeometry(0.052, 0.14, 6, 8), silverLightMat);
    silverStreak.position.set(side * 0.395, 0.12, 0.095);
    silverStreak.rotation.z = side * 0.28;
    headPivot.add(silverStreak);
  }

  // Eyes (shiny black with catchlights).
  for (const side of [-1, 1] as const) {
    const ball = new THREE.Mesh(new THREE.SphereGeometry(0.075, 18, 14), eyeMat);
    ball.position.set(side * 0.155, 0.01, 0.375);
    ball.scale.set(0.96, 1.04, 0.72);
    headPivot.add(ball);

    const dot = new THREE.Mesh(new THREE.SphereGeometry(0.022, 10, 8), catchMat);
    dot.position.set(side * 0.155 + 0.02, 0.036, 0.425);
    headPivot.add(dot);
  }

  // Expressive silver eyebrows (right brow raised slightly for discerning appraisal!).
  const leftBrow = new THREE.Mesh(new THREE.CapsuleGeometry(0.022, 0.095, 4, 8), silverHairMat);
  leftBrow.position.set(0.155, 0.135, 0.382);
  leftBrow.rotation.z = Math.PI / 2 - 0.1;
  headPivot.add(leftBrow);

  const rightBrow = new THREE.Mesh(new THREE.CapsuleGeometry(0.022, 0.095, 4, 8), silverHairMat);
  rightBrow.position.set(-0.155, 0.168, 0.382);
  rightBrow.rotation.z = Math.PI / 2 + 0.24;
  headPivot.add(rightBrow);

  // Distinguished rounded nose.
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.054, 14, 12), skinMat);
  nose.position.set(0, -0.055, 0.42);
  nose.scale.set(1.12, 0.88, 0.96);
  headPivot.add(nose);

  // Gleaming golden monocle over RIGHT eye (-X) with thin draped gold chain.
  const monocleGroup = new THREE.Group();
  const monocleRim = new THREE.Mesh(new THREE.TorusGeometry(0.125, 0.02, 10, 24), goldMat);
  monocleRim.position.set(-0.155, 0.01, 0.435);
  monocleGroup.add(monocleRim);

  const monocleLens = new THREE.Mesh(new THREE.CircleGeometry(0.112, 22), glassMat);
  monocleLens.position.set(-0.155, 0.01, 0.434);
  monocleGroup.add(monocleLens);

  const chainCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.278, -0.01, 0.425),
    new THREE.Vector3(-0.34, -0.2, 0.38),
    new THREE.Vector3(-0.31, -0.44, 0.28),
    new THREE.Vector3(-0.22, -0.58, 0.2),
  ]);
  const chain = new THREE.Mesh(new THREE.TubeGeometry(chainCurve, 18, 0.008, 6, false), goldMat);
  monocleGroup.add(chain);
  headPivot.add(monocleGroup);

  // Sculpted curled handlebar mustache (八字胡) — unmistakable classic silhouette!
  for (const side of [-1, 1] as const) {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.012, -0.105, 0.425),
      new THREE.Vector3(side * 0.115, -0.108, 0.438),
      new THREE.Vector3(side * 0.225, -0.152, 0.405),
      new THREE.Vector3(side * 0.295, -0.115, 0.372),
      new THREE.Vector3(side * 0.285, -0.055, 0.365),
    ]);
    const stache = new THREE.Mesh(new THREE.TubeGeometry(curve, 18, 0.036, 10, false), mustacheMat);
    stache.castShadow = true;
    headPivot.add(stache);

    const tipBall = new THREE.Mesh(new THREE.SphereGeometry(0.028, 10, 8), mustacheMat);
    tipBall.position.set(side * 0.285, -0.055, 0.365);
    headPivot.add(tipBall);
  }

  // Slight confident smirk tucked below mustache.
  const smirkCurve = new THREE.QuadraticBezierCurve3(
    new THREE.Vector3(-0.045, -0.205, 0.38),
    new THREE.Vector3(0.015, -0.222, 0.39),
    new THREE.Vector3(0.072, -0.19, 0.376)
  );
  const smirk = new THREE.Mesh(
    new THREE.TubeGeometry(smirkCurve, 10, 0.014, 8, false),
    createVinylMaterial('#6E2B2A', 0.45)
  );
  headPivot.add(smirk);

  // Sleek dark jazz top hat with gold ribbon band.
  const hatGroup = new THREE.Group();
  hatGroup.position.set(0, 0.34, -0.02);
  hatGroup.rotation.set(-0.06, 0, -0.06);

  const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.048, 28), hatMat);
  brim.scale.set(1.02, 1, 1.08);
  brim.castShadow = true;
  hatGroup.add(brim);

  const hatCrown = new THREE.Mesh(new THREE.CylinderGeometry(0.325, 0.285, 0.46, 26), hatMat);
  hatCrown.position.y = 0.25;
  hatCrown.castShadow = true;
  hatGroup.add(hatCrown);

  const goldBand = new THREE.Mesh(new THREE.CylinderGeometry(0.296, 0.29, 0.078, 26), goldMat);
  goldBand.position.y = 0.068;
  hatGroup.add(goldBand);

  const hatTop = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.325, 0.032, 26), hatMat);
  hatTop.position.y = 0.48;
  hatGroup.add(hatTop);

  headPivot.add(hatGroup);

  return {
    group,
    update(t: number) {
      // Gentle jazzy sway & discerning sommelier inspection loop.
      bodyPivot.position.y = Math.sin(t * 2.1) * 0.018;
      bodyPivot.rotation.z = Math.sin(t * 1.1) * 0.025;
      headPivot.rotation.x = 0.06 + Math.sin(t * 1.7) * 0.055;
      headPivot.rotation.y = Math.sin(t * 0.95) * 0.14;
      headPivot.rotation.z = -0.04 + Math.cos(t * 1.2) * 0.04;

      // Magnifying glass gentle raise-and-sweep gesture.
      rightArmPivot.rotation.x = -0.62 + Math.sin(t * 1.8) * 0.14;
      rightArmPivot.rotation.y = Math.sin(t * 1.1) * 0.18;
    },
  };
}
