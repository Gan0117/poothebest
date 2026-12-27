import * as THREE from 'three';
import type { BristolType, StoolColorVariant } from '../types/game';
import { createGlossyMaterial, createShadowBlob, createVinylMaterial } from './materials';

export interface StoolVisualSpec {
  bristolType: BristolType;
  colorVariant: StoolColorVariant;
  hasSteam?: boolean;
  hasFlies?: boolean;
  hasSparkles?: boolean;
}

export interface StoolHandle {
  group: THREE.Group;
  update: (t: number) => void;
}

const STOOL_COLORS: Record<StoolColorVariant, { main: string; accent: string }> = {
  brown: { main: '#7B4B28', accent: '#58341B' },
  green: { main: '#5B7C38', accent: '#3F5824' },
  yellow: { main: '#C99B29', accent: '#9B7419' },
  pale: { main: '#CBB99B', accent: '#A69375' },
  red: { main: '#A83226', accent: '#751D15' },
  dark: { main: '#33241C', accent: '#1F140E' },
};

/** Helper to create a smooth tapered coiled tube for the iconic Type 4 masterpiece. */
function buildCoiledSwirlGeometry(
  turns: number,
  height: number,
  baseRadius: number,
  tubeBase: number
): THREE.BufferGeometry {
  const tubularSegments = 96;
  const radialSegments = 16;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  const centerCurve = (u: number): THREE.Vector3 => {
    const angle = u * turns * Math.PI * 2;
    const radius = baseRadius * Math.pow(1 - u * 0.92, 1.08);
    const y = 0.14 + u * height;
    return new THREE.Vector3(Math.cos(angle) * radius, y, Math.sin(angle) * radius);
  };

  const frames: Array<{ p: THREE.Vector3; t: THREE.Vector3; n: THREE.Vector3; b: THREE.Vector3 }> = [];
  const up = new THREE.Vector3(0, 1, 0);
  const eps = 0.002;

  for (let i = 0; i <= tubularSegments; i++) {
    const u = i / tubularSegments;
    const p = centerCurve(u);
    const pPrev = centerCurve(Math.max(0, u - eps));
    const pNext = centerCurve(Math.min(1, u + eps));
    const tangent = pNext.sub(pPrev).normalize();
    const binormal = new THREE.Vector3().crossVectors(tangent, up);
    if (binormal.lengthSq() < 0.0001) {
      binormal.set(1, 0, 0);
    }
    binormal.normalize();
    const normal = new THREE.Vector3().crossVectors(binormal, tangent).normalize();
    frames.push({ p, t: tangent, n: normal, b: binormal });
  }

  for (let i = 0; i <= tubularSegments; i++) {
    const u = i / tubularSegments;
    const { p, n, b } = frames[i];
    // Plump soft base tapering gracefully to a jaunty peak tip.
    const r =
      tubeBase *
      (1 - u * 0.84) *
      (u < 0.08 ? 0.55 + (u / 0.08) * 0.45 : 1) *
      (u > 0.9 ? Math.max(0.16, 1 - ((u - 0.9) / 0.1) * 0.84) : 1);

    for (let j = 0; j <= radialSegments; j++) {
      const v = j / radialSegments;
      const theta = v * Math.PI * 2;
      const cos = Math.cos(theta);
      const sin = Math.sin(theta);

      const vx = p.x + r * (cos * n.x + sin * b.x);
      const vy = p.y + r * (cos * n.y + sin * b.y);
      const vz = p.z + r * (cos * n.z + sin * b.z);
      positions.push(vx, vy, vz);
      uvs.push(u, v);
    }
  }

  const row = radialSegments + 1;
  for (let i = 0; i < tubularSegments; i++) {
    for (let j = 0; j < radialSegments; j++) {
      const a = i * row + j;
      const b = (i + 1) * row + j;
      const c = (i + 1) * row + (j + 1);
      const d = i * row + (j + 1);
      indices.push(a, d, b);
      indices.push(b, d, c);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Procedural 3D Bristol Stool generator covering all 7 clinical silhouettes,
 * 6 color variants, and animated FX (steam, flies, golden sparkles).
 */
export function createStool(evalData: StoolVisualSpec): StoolHandle {
  const group = new THREE.Group();
  group.name = `stool_bristol_${evalData.bristolType}_${evalData.colorVariant}`;

  const palette = STOOL_COLORS[evalData.colorVariant] ?? STOOL_COLORS.brown;
  const stoolRoot = new THREE.Group();
  group.add(stoolRoot);

  // Subtle soft contact shadow disc right under the stool base.
  const shadowRadius = evalData.bristolType === 7 ? 0.85 : 0.62;
  const shadow = createShadowBlob(shadowRadius, shadowRadius * 0.9, 0.28);
  shadow.position.set(0, 0.008, 0);
  group.add(shadow);

  const mainMat =
    evalData.bristolType === 7
      ? createGlossyMaterial(palette.main, 0.1, { metalness: 0.12 })
      : evalData.bristolType === 4
      ? createGlossyMaterial(palette.main, 0.22, { metalness: 0.08 })
      : evalData.bristolType <= 2
      ? createVinylMaterial(palette.main, 0.66, { metalness: 0.04 })
      : createVinylMaterial(palette.main, evalData.bristolType === 6 ? 0.34 : 0.48, {
          metalness: 0.06,
        });

  const accentMat = createVinylMaterial(palette.accent, 0.62, { metalness: 0.04 });

  switch (evalData.bristolType) {
    case 1: {
      // Type 1: Cluster of 7 small hard dark nut-like pebbles.
      const pebbles: Array<[number, number, number, number, number, number]> = [
        [-0.32, 0.12, -0.18, 0.15, 0.85, 1.12],
        [0.06, 0.14, -0.28, 0.16, 0.92, 0.96],
        [0.34, 0.11, -0.05, 0.135, 0.82, 1.15],
        [-0.12, 0.13, 0.12, 0.165, 0.86, 1.04],
        [0.24, 0.12, 0.24, 0.145, 0.84, 0.95],
        [-0.38, 0.1, 0.18, 0.125, 0.82, 1.08],
        [0.05, 0.24, -0.05, 0.13, 0.88, 1.05],
      ];
      for (const [x, y, z, r, sy, sx] of pebbles) {
        const mesh = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 2), mainMat);
        mesh.position.set(x, y, z);
        mesh.scale.set(sx, sy, 0.94);
        mesh.rotation.set(x * 3, z * 2, 0.4);
        mesh.castShadow = true;
        stoolRoot.add(mesh);
      }
      break;
    }

    case 2: {
      // Type 2: Lumpy compacted sausage made of overlapping varied-radius spheres along a curve.
      const segments: Array<[number, number, number, number]> = [
        [-0.44, 0.18, 0.14, 0.155],
        [-0.3, 0.21, 0.04, 0.19],
        [-0.14, 0.23, -0.04, 0.17],
        [0.02, 0.24, -0.08, 0.21],
        [0.18, 0.22, -0.04, 0.175],
        [0.32, 0.2, 0.05, 0.195],
        [0.44, 0.17, 0.16, 0.15],
        [-0.04, 0.34, 0.02, 0.135],
        [0.18, 0.32, 0.04, 0.12],
      ];
      for (const [x, y, z, r] of segments) {
        const lump = new THREE.Mesh(new THREE.SphereGeometry(r, 16, 12), mainMat);
        lump.position.set(x, y, z);
        lump.scale.set(1.04, 0.88, 0.96);
        lump.castShadow = true;
        stoolRoot.add(lump);
      }
      break;
    }

    case 3: {
      // Type 3: Curved sausage log with dark recessed surface crack rings.
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.46, 0.2, 0.18),
        new THREE.Vector3(-0.18, 0.22, -0.06),
        new THREE.Vector3(0.16, 0.22, -0.08),
        new THREE.Vector3(0.46, 0.19, 0.16),
      ]);
      const bodyGeo = new THREE.TubeGeometry(curve, 36, 0.205, 18, false);
      const body = new THREE.Mesh(bodyGeo, mainMat);
      body.scale.set(1, 0.88, 1);
      body.castShadow = true;
      stoolRoot.add(body);

      for (const pt of [curve.getPoint(0), curve.getPoint(1)]) {
        const cap = new THREE.Mesh(new THREE.SphereGeometry(0.198, 16, 12), mainMat);
        cap.position.set(pt.x, pt.y * 0.88, pt.z);
        cap.scale.set(1, 0.88, 1);
        cap.castShadow = true;
        stoolRoot.add(cap);
      }

      // Recessed dark surface crack bands wrapping the sausage log.
      for (const u of [0.22, 0.42, 0.62, 0.8]) {
        const p = curve.getPoint(u);
        const tangent = curve.getTangent(u);
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.196, 0.022, 8, 20), accentMat);
        ring.position.set(p.x, p.y * 0.88, p.z);
        ring.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), tangent);
        ring.scale.set(1, 0.88, 1);
        stoolRoot.add(ring);
      }
      break;
    }

    case 4: {
      // Type 4: Iconic smooth, plump, glossy coiled soft-serve/log masterpiece!
      const swirlGeo = buildCoiledSwirlGeometry(2.35, 0.72, 0.34, 0.21);
      const swirl = new THREE.Mesh(swirlGeo, mainMat);
      swirl.castShadow = true;
      stoolRoot.add(swirl);

      // Plump rounded base cushion so bottom looks seamless on the platter.
      const baseDisc = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.48, 0.14, 24), mainMat);
      baseDisc.position.set(0, 0.07, 0);
      baseDisc.castShadow = true;
      stoolRoot.add(baseDisc);

      // Cute jaunty peak tip curling softly upright.
      const tip = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.2, 16), mainMat);
      tip.position.set(0.02, 0.94, 0.01);
      tip.rotation.z = -0.28;
      tip.castShadow = true;
      stoolRoot.add(tip);
      break;
    }

    case 5: {
      // Type 5: 4 neat soft rounded blobs with clean smooth edges.
      const blobs: Array<[number, number, number, number]> = [
        [-0.28, 0.17, -0.1, 0.22],
        [0.26, 0.16, -0.14, 0.21],
        [-0.08, 0.16, 0.26, 0.2],
        [0.24, 0.14, 0.22, 0.175],
      ];
      for (const [x, y, z, r] of blobs) {
        const blob = new THREE.Mesh(new THREE.SphereGeometry(r, 20, 16), mainMat);
        blob.position.set(x, y, z);
        blob.scale.set(1.18, 0.72, 1.06);
        blob.castShadow = true;
        stoolRoot.add(blob);
      }
      break;
    }

    case 6: {
      // Type 6: Ragged mushy flattened irregular mounds with messy edge flecks.
      const mounds: Array<[number, number, number, number, number, number]> = [
        [0, 0.12, 0, 0.34, 0.36, 1.24],
        [-0.3, 0.09, 0.18, 0.24, 0.32, 1.15],
        [0.32, 0.09, -0.12, 0.25, 0.3, 1.2],
        [-0.22, 0.08, -0.24, 0.21, 0.28, 1.1],
        [0.2, 0.08, 0.26, 0.2, 0.26, 1.12],
      ];
      for (const [x, y, z, r, sy, sx] of mounds) {
        const mush = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 1), mainMat);
        mush.position.set(x, y, z);
        mush.scale.set(sx, sy, 1.08);
        mush.rotation.y = x * 4 + z * 2;
        mush.castShadow = true;
        stoolRoot.add(mush);
      }
      for (let i = 0; i < 8; i++) {
        const angle = (i / 8) * Math.PI * 2 + 0.3;
        const dist = 0.48 + (i % 3) * 0.09;
        const fleck = new THREE.Mesh(new THREE.SphereGeometry(0.065 + (i % 2) * 0.025, 10, 8), accentMat);
        fleck.position.set(Math.cos(angle) * dist, 0.035, Math.sin(angle) * dist);
        fleck.scale.set(1.2, 0.42, 1.1);
        stoolRoot.add(fleck);
      }
      break;
    }

    case 7:
    default: {
      // Type 7: Glossy liquid puddle with concentric soft splash ripple rings & droplets.
      const puddle = new THREE.Mesh(new THREE.CylinderGeometry(0.76, 0.8, 0.045, 32), mainMat);
      puddle.position.set(0, 0.025, 0);
      puddle.scale.set(1.06, 1, 0.94);
      stoolRoot.add(puddle);

      const lobe1 = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.34, 0.042, 20), mainMat);
      lobe1.position.set(-0.56, 0.022, 0.28);
      stoolRoot.add(lobe1);

      const lobe2 = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.28, 0.042, 20), mainMat);
      lobe2.position.set(0.58, 0.022, -0.22);
      stoolRoot.add(lobe2);

      // Concentric ripple rings.
      for (const r of [0.24, 0.46]) {
        const ripple = new THREE.Mesh(new THREE.TorusGeometry(r, 0.022, 10, 32), accentMat);
        ripple.rotation.x = Math.PI / 2;
        ripple.position.y = 0.05;
        stoolRoot.add(ripple);
      }

      // Scattered cartoon liquid droplets.
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 + 0.5;
        const dist = 0.88 + (i % 2) * 0.14;
        const drop = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 8), mainMat);
        drop.position.set(Math.cos(a) * dist, 0.032, Math.sin(a) * dist);
        drop.scale.set(1, 0.62, 1);
        stoolRoot.add(drop);
      }
      break;
    }
  }

  // --- FX: Rising translucent steam puffs ---
  const steamItems: Array<{ mesh: THREE.Mesh; phase: number; xBase: number; zBase: number }> = [];
  if (evalData.hasSteam) {
    const steamMat = new THREE.MeshStandardMaterial({
      color: '#F9F6F0',
      transparent: true,
      opacity: 0.48,
      roughness: 0.9,
      depthWrite: false,
    });
    for (let i = 0; i < 4; i++) {
      const puff = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), steamMat);
      const xBase = (i - 1.5) * 0.16;
      const zBase = (i % 2 === 0 ? 1 : -1) * 0.12;
      puff.position.set(xBase, 0.55, zBase);
      group.add(puff);
      steamItems.push({ mesh: puff, phase: i * 0.25, xBase, zBase });
    }
  }

  // --- FX: Orbiting tiny cartoon flies ---
  const flyItems: Array<{
    pivot: THREE.Group;
    wings: THREE.Mesh[];
    speed: number;
    radius: number;
    yBase: number;
    phase: number;
  }> = [];
  if (evalData.hasFlies) {
    const flyBodyMat = createGlossyMaterial('#1A181C', 0.28);
    const wingMat = new THREE.MeshBasicMaterial({
      color: '#EAF3FA',
      transparent: true,
      opacity: 0.68,
      side: THREE.DoubleSide,
    });
    for (let i = 0; i < 3; i++) {
      const fly = new THREE.Group();
      const body = new THREE.Mesh(new THREE.SphereGeometry(0.042, 8, 8), flyBodyMat);
      body.scale.set(0.85, 0.8, 1.35);
      fly.add(body);

      const wings: THREE.Mesh[] = [];
      for (const side of [-1, 1] as const) {
        const wing = new THREE.Mesh(new THREE.PlaneGeometry(0.068, 0.038), wingMat);
        wing.position.set(side * 0.042, 0.025, 0);
        wing.rotation.x = -Math.PI / 3;
        fly.add(wing);
        wings.push(wing);
      }

      group.add(fly);
      flyItems.push({
        pivot: fly,
        wings,
        speed: 2.2 + i * 0.55,
        radius: 0.68 + i * 0.14,
        yBase: 0.55 + i * 0.22,
        phase: i * 2.1,
      });
    }
  }

  // --- FX: Rotating golden diamond sparkles ---
  const sparkleItems: Array<{ mesh: THREE.Mesh; angle: number; radius: number; yBase: number; phase: number }> = [];
  if (evalData.hasSparkles) {
    const sparkleMat = new THREE.MeshStandardMaterial({
      color: '#FFE066',
      emissive: new THREE.Color('#FFC42E'),
      emissiveIntensity: 0.85,
      roughness: 0.2,
      metalness: 0.6,
    });
    for (let i = 0; i < 6; i++) {
      const diamond = new THREE.Mesh(new THREE.OctahedronGeometry(0.085, 0), sparkleMat);
      diamond.scale.set(0.7, 1.35, 0.7);
      group.add(diamond);
      sparkleItems.push({
        mesh: diamond,
        angle: (i / 6) * Math.PI * 2,
        radius: 0.66 + (i % 2) * 0.16,
        yBase: 0.38 + (i % 3) * 0.28,
        phase: i * 1.15,
      });
    }
  }

  return {
    group,
    update(t: number) {
      // Subtle living vinyl-toy bounce/squish.
      const breath = Math.sin(t * 2.2) * 0.025;
      stoolRoot.scale.set(1 - breath * 0.35, 1 + breath, 1 - breath * 0.35);

      for (const s of steamItems) {
        const life = (t * 0.55 + s.phase) % 1;
        s.mesh.position.set(
          s.xBase + Math.sin(life * Math.PI * 2 + s.phase * 6) * 0.14,
          0.45 + life * 1.05,
          s.zBase + Math.cos(life * Math.PI * 2) * 0.06
        );
        const sc = 0.6 + life * 1.15;
        s.mesh.scale.setScalar(sc);
      }

      for (const f of flyItems) {
        const a = t * f.speed + f.phase;
        f.pivot.position.set(
          Math.cos(a) * f.radius,
          f.yBase + Math.sin(a * 2.2) * 0.16,
          Math.sin(a) * f.radius * 0.78
        );
        f.pivot.rotation.y = -a;
        const flap = Math.sin(t * 58 + f.phase) * 0.65;
        f.wings[0].rotation.z = flap;
        f.wings[1].rotation.z = -flap;
      }

      for (const sp of sparkleItems) {
        const a = sp.angle + t * 0.72;
        sp.mesh.position.set(
          Math.cos(a) * sp.radius,
          sp.yBase + Math.sin(t * 2.8 + sp.phase) * 0.1,
          Math.sin(a) * sp.radius
        );
        sp.mesh.rotation.y = t * 2.4 + sp.phase;
        const pulse = 0.55 + Math.max(0, Math.sin(t * 3.8 + sp.phase)) * 0.75;
        sp.mesh.scale.set(0.7 * pulse, 1.35 * pulse, 0.7 * pulse);
      }
    },
  };
}
