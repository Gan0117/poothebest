import * as THREE from 'three';

const TEXTURE_KEYS = [
  'map',
  'normalMap',
  'roughnessMap',
  'metalnessMap',
  'emissiveMap',
  'aoMap',
  'alphaMap',
  'bumpMap',
  'envMap',
] as const;

/** Smooth matte-satin vinyl-toy PBR material with gentle ceramic specular highlights. */
export function createVinylMaterial(
  color: THREE.ColorRepresentation,
  roughness = 0.5,
  overrides: THREE.MeshStandardMaterialParameters = {}
): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color,
    roughness,
    metalness: 0.06,
    ...overrides,
  });
}

/** Glossy vinyl/porcelain/metal PBR material for eyes, toilet bowl, liquid stool, and gold trim. */
export function createGlossyMaterial(
  color: THREE.ColorRepresentation,
  roughness = 0.14,
  overrides: THREE.MeshStandardMaterialParameters = {}
): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color,
    roughness,
    metalness: 0.1,
    ...overrides,
  });
}

/** Warm glowing material for lamps, night-mode windows, and neon accents. */
export function createEmissiveMaterial(
  color: THREE.ColorRepresentation,
  intensity = 1.2,
  overrides: THREE.MeshStandardMaterialParameters = {}
): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color,
    emissive: new THREE.Color(color),
    emissiveIntensity: intensity,
    roughness: 0.35,
    metalness: 0.05,
    ...overrides,
  });
}

/** Lightweight radial gradient contact shadow disc for crisp grounding at 60fps on mobile. */
export function createShadowBlob(
  radiusX: number,
  radiusZ: number,
  opacity = 0.28
): THREE.Mesh {
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const half = size / 2;
    const grad = ctx.createRadialGradient(half, half, 2, half, half, half);
    grad.addColorStop(0, `rgba(42, 26, 18, ${opacity})`);
    grad.addColorStop(0.55, `rgba(42, 26, 18, ${opacity * 0.48})`);
    grad.addColorStop(1, 'rgba(42, 26, 18, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.needsUpdate = true;

  const geometry = new THREE.PlaneGeometry(radiusX * 2, radiusZ * 2);
  geometry.rotateX(-Math.PI / 2);

  const material = new THREE.MeshBasicMaterial({
    map: texture,
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
  });

  const mesh = new THREE.Mesh(geometry, material);
  mesh.renderOrder = 1;
  mesh.receiveShadow = false;
  mesh.castShadow = false;
  return mesh;
}

/** Recursively disposes geometries, materials, and texture maps on a Three.js subtree. */
export function disposeObject3D(root: THREE.Object3D): void {
  const geometries = new Set<THREE.BufferGeometry>();
  const materials = new Set<THREE.Material>();
  const textures = new Set<THREE.Texture>();

  root.traverse((node) => {
    const mesh = node as THREE.Mesh;
    if (mesh.geometry && typeof mesh.geometry.dispose === 'function') {
      geometries.add(mesh.geometry);
    }

    const mat = mesh.material;
    if (!mat) return;
    const list = Array.isArray(mat) ? mat : [mat];
    for (const m of list) {
      materials.add(m);
      const record = m as unknown as Record<string, unknown>;
      for (const key of TEXTURE_KEYS) {
        const tex = record[key];
        if (tex instanceof THREE.Texture) {
          textures.add(tex);
        }
      }
    }
  });

  for (const tex of textures) tex.dispose();
  for (const mat of materials) mat.dispose();
  for (const geo of geometries) geo.dispose();
}
