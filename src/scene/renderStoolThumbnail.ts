import * as THREE from 'three';
import { createStool, type StoolVisualSpec } from './createStool';
import { createGlossyMaterial, disposeObject3D } from './materials';

const thumbnailCache = new Map<string, string>();
let sharedRenderer: THREE.WebGLRenderer | null = null;
let webglUnavailable = false;

function getSharedRenderer(): THREE.WebGLRenderer | null {
  if (webglUnavailable) return null;
  if (sharedRenderer) return sharedRenderer;
  try {
    const renderer = new THREE.WebGLRenderer({
      alpha: true,
      antialias: true,
      preserveDrawingBuffer: true,
      powerPreference: 'low-power',
    });
    renderer.setPixelRatio(1);
    renderer.setSize(128, 128, false);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    sharedRenderer = renderer;
    return sharedRenderer;
  } catch {
    webglUnavailable = true;
    return null;
  }
}

export function getStoolThumbnail(spec: StoolVisualSpec): string | null {
  const key = `${spec.bristolType}:${spec.colorVariant}:${Boolean(spec.hasSteam)}:${Boolean(spec.hasFlies)}:${Boolean(spec.hasSparkles)}`;
  const cached = thumbnailCache.get(key);
  if (cached) return cached;

  const renderer = getSharedRenderer();
  if (!renderer) return null;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 20);
  if (spec.bristolType === 4) {
    camera.position.set(0, 1.12, 2.15);
    camera.lookAt(0, 0.42, 0);
  } else {
    camera.position.set(0, 1.48, 1.88);
    camera.lookAt(0, 0.16, 0);
  }

  const hemi = new THREE.HemisphereLight('#FFFBF2', '#C7B8A1', 1.25);
  scene.add(hemi);

  const keyLight = new THREE.DirectionalLight('#FFF6E5', 1.45);
  keyLight.position.set(2.4, 3.8, 3.0);
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight('#FFE4C4', 0.55);
  rimLight.position.set(-2.5, 2.0, -2.2);
  scene.add(rimLight);

  // Clean mini porcelain saucer beneath specimen
  const saucer = new THREE.Mesh(
    new THREE.CylinderGeometry(0.68, 0.52, 0.08, 24),
    createGlossyMaterial('#FFFFFF', 0.18, { metalness: 0.08 }),
  );
  saucer.position.y = -0.04;
  scene.add(saucer);

  const stool = createStool(spec);
  stool.group.position.set(0, 0, 0);
  // Render slightly animated peak so sparkles / steam look lively even in a still thumbnail.
  stool.update(0.35);
  scene.add(stool.group);

  try {
    renderer.render(scene, camera);
    const dataUrl = renderer.domElement.toDataURL('image/png');
    thumbnailCache.set(key, dataUrl);
    return dataUrl;
  } catch {
    return null;
  } finally {
    disposeObject3D(saucer);
    disposeObject3D(stool.group);
    scene.clear();
  }
}
