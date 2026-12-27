import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import type { AvatarConfig, Gender, ShopId, StoolEvaluation } from '../types/game';
import { createAppraiser, type AppraiserHandle } from './createAppraiser';
import { createAvatar, type AvatarHandle } from './createAvatar';
import { createEnvironment, type EnvironmentHandle } from './createEnvironment';
import { createStool, type StoolHandle } from './createStool';
import { disposeObject3D } from './materials';

export type SceneMode = 'auth' | 'street' | 'shop' | 'toilet' | 'reveal' | 'appraise';

export interface StageSceneProps {
  mode: SceneMode;
  isNight: boolean;
  gender: Gender;
  avatarConfig: AvatarConfig;
  activeShopId?: ShopId | null;
  stoolEval?: StoolEvaluation | null;
  strainIntensity?: number;
  hemorrhoidFlash?: boolean;
}

interface CameraPreset {
  pos: [number, number, number];
  look: [number, number, number];
  /** Slight extra pull-back factor applied on narrow mobile portrait screens. */
  portraitPullback: number;
}

const CAMERA_PRESETS: Record<SceneMode, CameraPreset> = {
  auth: { pos: [0.45, 2.35, 6.7], look: [0, 1.88, -0.4], portraitPullback: 1.38 },
  street: { pos: [0.05, 2.25, 6.8], look: [0.0, 1.55, -0.75], portraitPullback: 1.52 },
  shop: { pos: [-0.15, 2.05, 5.8], look: [0.05, 1.72, -0.85], portraitPullback: 1.48 },
  toilet: { pos: [0.75, 1.85, 3.65], look: [0.0, 0.98, -0.25], portraitPullback: 1.25 },
  reveal: { pos: [0.25, 1.95, 3.85], look: [0.0, 1.0, 0.0], portraitPullback: 1.22 },
  appraise: { pos: [0.45, 2.1, 5.45], look: [0.32, 1.32, 0.05], portraitPullback: 1.38 },
};

const BG_DAY_STREET = new THREE.Color('#BFE2F7');
const BG_NIGHT_STREET = new THREE.Color('#1B1145');
const BG_TOILET_DAY = new THREE.Color('#D3EAE2');
const BG_TOILET_NIGHT = new THREE.Color('#1C1A3A');
const BG_REVEAL = new THREE.Color('#F3E5D0');
const BG_APPRAISE = new THREE.Color('#2E111E');

const LIGHT_DAY_SKY = new THREE.Color('#DFF3FF');
const LIGHT_DAY_GROUND = new THREE.Color('#B5D19B');
const LIGHT_NIGHT_SKY = new THREE.Color('#4B3888');
const LIGHT_NIGHT_GROUND = new THREE.Color('#24163D');

const KEY_DAY_COLOR = new THREE.Color('#FFF4DF');
const KEY_NIGHT_COLOR = new THREE.Color('#B7ABFA');

export function StageCanvas({
  mode,
  isNight,
  gender,
  avatarConfig,
  activeShopId,
  stoolEval,
  strainIntensity = 0,
  hemorrhoidFlash = false,
}: StageSceneProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [webglError, setWebglError] = useState(false);

  // Live prop refs consumed inside the requestAnimationFrame loop without re-creating WebGL.
  const modeRef = useRef<SceneMode>(mode);
  const nightRef = useRef<boolean>(isNight);
  const shopRef = useRef<ShopId | null>(activeShopId ?? null);
  const strainRef = useRef<number>(strainIntensity);
  const hemorrhoidRef = useRef<boolean>(hemorrhoidFlash);

  modeRef.current = mode;
  nightRef.current = isNight;
  shopRef.current = activeShopId ?? null;
  strainRef.current = strainIntensity;
  hemorrhoidRef.current = hemorrhoidFlash;

  // Imperative handles so targeted prop effects can swap assets cleanly.
  const sceneRef = useRef<THREE.Scene | null>(null);
  const envRef = useRef<EnvironmentHandle | null>(null);
  const avatarRef = useRef<AvatarHandle | null>(null);
  const appraiserRef = useRef<AppraiserHandle | null>(null);
  const stoolRef = useRef<StoolHandle | null>(null);

  // Mount Three.js renderer, lighting rig, environment, and appraiser once.
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: false,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglError(true);
      return;
    }

    const width = Math.max(container.clientWidth, 1);
    const height = Math.max(container.clientHeight, 1);

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height, false);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.06;
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = BG_DAY_STREET.clone();
    scene.fog = new THREE.Fog(BG_DAY_STREET.getHex(), 11, 28);
    sceneRef.current = scene;

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 60);
    const initPreset = CAMERA_PRESETS[modeRef.current];
    camera.position.set(...initPreset.pos);
    const currentLook = new THREE.Vector3(...initPreset.look);
    camera.lookAt(currentLook);

    // Three-point tactile vinyl-toy lighting rig.
    const hemiLight = new THREE.HemisphereLight(LIGHT_DAY_SKY, LIGHT_DAY_GROUND, 0.96);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(KEY_DAY_COLOR, 1.38);
    keyLight.position.set(4.5, 7.2, 5.2);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 22;
    const d = 5.5;
    keyLight.shadow.camera.left = -d;
    keyLight.shadow.camera.right = d;
    keyLight.shadow.camera.top = d;
    keyLight.shadow.camera.bottom = -d;
    keyLight.shadow.bias = -0.0008;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight('#FFEAD6', 0.48);
    rimLight.position.set(-4.2, 3.8, -3.5);
    scene.add(rimLight);

    const warmAccent = new THREE.PointLight('#FFD78F', 0.35, 10, 1.5);
    warmAccent.position.set(0, 2.7, 1.2);
    scene.add(warmAccent);

    // Modular diorama environment & Poo Appraiser NPC.
    const env = createEnvironment();
    env.setMode(modeRef.current);
    env.setNight(nightRef.current);
    scene.add(env.group);
    envRef.current = env;

    const appraiser = createAppraiser();
    appraiser.group.position.set(1.18, 0, 0.22);
    appraiser.group.rotation.y = -0.58;
    appraiser.group.visible = modeRef.current === 'appraise';
    scene.add(appraiser.group);
    appraiserRef.current = appraiser;

    // ResizeObserver keeps canvas crisp across mobile/desktop resizes.
    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = Math.max(entry.contentRect.width, 1);
        const h = Math.max(entry.contentRect.height, 1);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h, false);
      }
    });
    resizeObserver.observe(container);

    // Animation loop.
    let rafId = 0;
    let lastTime = performance.now();
    let elapsed = 0;
    let prevMode: SceneMode = modeRef.current;
    let prevShop: ShopId | null = shopRef.current;
    let walkAnimTimer = 0;
    let revealAnimTimer = 0;

    const targetPos = new THREE.Vector3();
    const targetLook = new THREE.Vector3();
    const targetBg = new THREE.Color();
    const targetSky = new THREE.Color();
    const targetGround = new THREE.Color();
    const targetKeyColor = new THREE.Color();

    const animate = (now: number) => {
      rafId = requestAnimationFrame(animate);
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;
      elapsed += dt;

      const curMode = modeRef.current;
      const curNight = nightRef.current;
      const lerpAlpha = 1 - Math.exp(-5.5 * dt);

      // Playful walk-in arrival hop when heading from Home ('street') or switching shops.
      const curShop = shopRef.current;
      if (curMode === 'shop' && (prevMode !== 'shop' || curShop !== prevShop)) {
        walkAnimTimer = 0.42;
      }
      if (curMode === 'reveal' && prevMode !== 'reveal') {
        revealAnimTimer = 1.6;
      }
      prevMode = curMode;
      prevShop = curShop;
      walkAnimTimer = Math.max(0, walkAnimTimer - dt);
      revealAnimTimer = Math.max(0, revealAnimTimer - dt);

      // Update environment visibility & subtle cloud drift.
      env.update(elapsed);

      // Smooth camera transition with tall-portrait aspect pullback for modern phones (9:16..20:9).
      const preset = CAMERA_PRESETS[curMode];
      const aspect = camera.aspect || 1;
      const pull =
        aspect < 0.78
          ? preset.portraitPullback * Math.min(1.22, Math.max(1, 0.56 / Math.max(aspect, 0.42)))
          : 1;
      const revealP =
        curMode === 'reveal' && revealAnimTimer > 0 ? 1 - revealAnimTimer / 1.6 : 1;
      const revealCamPull = curMode === 'reveal' && revealAnimTimer > 0 ? (1 - revealP) * 0.85 : 0;
      targetPos.set(preset.pos[0], preset.pos[1], preset.pos[2] * pull + revealCamPull);
      targetLook.set(...preset.look);

      camera.position.lerp(targetPos, lerpAlpha);
      currentLook.lerp(targetLook, lerpAlpha);
      camera.lookAt(currentLook);

      // Smooth sky, fog, & lighting interpolation.
      if (curMode === 'reveal') {
        targetBg.copy(BG_REVEAL);
        targetSky.set('#FFF5E6');
        targetGround.set('#D2B48C');
        targetKeyColor.set('#FFF5DF');
      } else if (curMode === 'appraise') {
        targetBg.copy(BG_APPRAISE);
        targetSky.set('#FFDEAA');
        targetGround.set('#4D1E2E');
        targetKeyColor.set('#FFE6B8');
      } else if (curMode === 'toilet') {
        targetBg.copy(curNight ? BG_TOILET_NIGHT : BG_TOILET_DAY);
        targetSky.copy(curNight ? LIGHT_NIGHT_SKY : LIGHT_DAY_SKY);
        targetGround.copy(curNight ? LIGHT_NIGHT_GROUND : new THREE.Color('#B5D9CC'));
        targetKeyColor.copy(curNight ? KEY_NIGHT_COLOR : KEY_DAY_COLOR);
      } else {
        targetBg.copy(curNight ? BG_NIGHT_STREET : BG_DAY_STREET);
        targetSky.copy(curNight ? LIGHT_NIGHT_SKY : LIGHT_DAY_SKY);
        targetGround.copy(curNight ? LIGHT_NIGHT_GROUND : LIGHT_DAY_GROUND);
        targetKeyColor.copy(curNight ? KEY_NIGHT_COLOR : KEY_DAY_COLOR);
      }

      if (scene.background instanceof THREE.Color) {
        scene.background.lerp(targetBg, lerpAlpha);
      }
      if (scene.fog instanceof THREE.Fog) {
        scene.fog.color.lerp(targetBg, lerpAlpha);
      }

      hemiLight.color.lerp(targetSky, lerpAlpha);
      hemiLight.groundColor.lerp(targetGround, lerpAlpha);
      const targetHemiInt = curMode === 'appraise' ? 0.72 : curNight ? 0.56 : 0.96;
      hemiLight.intensity += (targetHemiInt - hemiLight.intensity) * lerpAlpha;

      keyLight.color.lerp(targetKeyColor, lerpAlpha);
      const targetKeyInt = curMode === 'appraise' ? 1.5 : curNight ? 0.62 : 1.38;
      keyLight.intensity += (targetKeyInt - keyLight.intensity) * lerpAlpha;

      const targetAccent =
        curMode === 'appraise'
          ? 2.1
          : curMode === 'reveal'
          ? 1.45
          : curMode === 'toilet'
          ? 1.35
          : curNight
          ? 1.9
          : 0.35;
      const revealFlare =
        curMode === 'reveal' && revealAnimTimer > 0 ? (1 - revealP) * 1.4 : 0;
      warmAccent.intensity += (targetAccent + revealFlare - warmAccent.intensity) * lerpAlpha;
      if (curMode === 'street' || curMode === 'auth' || curMode === 'shop') {
        warmAccent.position.set(0, 2.2, 0.25);
      } else if (curMode === 'toilet') {
        warmAccent.position.set(0, 2.85, 0.15);
      } else {
        warmAccent.position.set(0.3, 2.9, 1.4);
      }

      // Position & animate characters/stool based on active SceneMode.
      const av = avatarRef.current;
      if (av) {
        const showAvatar =
          curMode === 'auth' || curMode === 'street' || curMode === 'shop' || curMode === 'toilet';
        av.group.visible = showAvatar;
        if (showAvatar) {
          if (curMode === 'toilet') {
            av.group.position.set(0, 0.24, -0.18);
            av.group.rotation.y = 0.12;
          } else if (curMode === 'shop') {
            const walkProgress = walkAnimTimer > 0 ? 1 - walkAnimTimer / 0.45 : 1;
            const slideX = -2.2 + 1.65 * (1 - Math.pow(1 - walkProgress, 3));
            const hopY = walkAnimTimer > 0 ? Math.abs(Math.sin(walkProgress * Math.PI * 3)) * 0.14 : 0;
            av.group.position.set(slideX, hopY, 0.95);
            av.group.rotation.y = walkAnimTimer > 0 ? 0.9 : 0.34;
          } else if (curMode === 'auth') {
            av.group.position.set(-0.35, 0, 1.35);
            av.group.rotation.y = 0.22;
          } else {
            av.group.position.set(-0.48, 0, 1.25);
            av.group.rotation.y = 0.26;
          }
          av.update(elapsed, {
            seated: curMode === 'toilet',
            strainIntensity: strainRef.current,
            hemorrhoidFlash: hemorrhoidRef.current,
          });
        }
      }

      const app = appraiserRef.current;
      if (app) {
        app.group.visible = curMode === 'appraise';
        if (app.group.visible) {
          app.update(elapsed);
        }
      }

      const st = stoolRef.current;
      if (st) {
        st.group.visible = curMode === 'reveal' || curMode === 'appraise';
        if (st.group.visible) {
          if (curMode === 'reveal' && revealAnimTimer > 0) {
            // easeOutBack pop-in + pedestal drop bounce + 360° turntable showcase spin.
            const c1 = 1.70158;
            const c3 = c1 + 1;
            const easeBack = 1 + c3 * Math.pow(revealP - 1, 3) + c1 * Math.pow(revealP - 1, 2);
            const scaleVal = Math.max(0.08, easeBack);
            st.group.scale.setScalar(scaleVal);
            st.group.position.set(0, 0.72 + Math.pow(1 - revealP, 2) * 0.55, 0);
            st.group.rotation.y = (1 - Math.pow(1 - revealP, 3)) * Math.PI * 2;
          } else {
            st.group.scale.setScalar(1);
            st.group.position.set(0, 0.72, 0);
            st.group.rotation.y = 0;
          }
          st.update(elapsed);
        }
      }

      renderer.render(scene, camera);
    };

    rafId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafId);
      resizeObserver.disconnect();

      if (avatarRef.current) {
        scene.remove(avatarRef.current.group);
        disposeObject3D(avatarRef.current.group);
        avatarRef.current = null;
      }
      if (stoolRef.current) {
        scene.remove(stoolRef.current.group);
        disposeObject3D(stoolRef.current.group);
        stoolRef.current = null;
      }
      if (appraiserRef.current) {
        scene.remove(appraiserRef.current.group);
        disposeObject3D(appraiserRef.current.group);
        appraiserRef.current = null;
      }
      if (envRef.current) {
        scene.remove(envRef.current.group);
        disposeObject3D(envRef.current.group);
        envRef.current = null;
      }

      sceneRef.current = null;
      renderer.dispose();
      if (renderer.domElement.parentElement === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  // Update diorama visibility when mode changes.
  useEffect(() => {
    envRef.current?.setMode(mode);
  }, [mode]);

  // Update Day/Night environment emissive & sky states.
  useEffect(() => {
    envRef.current?.setNight(isNight);
  }, [isNight]);

  // Update dynamic shophouse signboard texture cleanly when activeShopId changes.
  useEffect(() => {
    envRef.current?.setShop(activeShopId);
  }, [activeShopId]);

  // Rebuild avatar cleanly when gender or visual customization changes.
  useEffect(() => {
    const scene = sceneRef.current;
    if (!scene) return;

    if (avatarRef.current) {
      scene.remove(avatarRef.current.group);
      disposeObject3D(avatarRef.current.group);
      avatarRef.current = null;
    }

    const nextAvatar = createAvatar(gender, avatarConfig);
    nextAvatar.group.visible =
      modeRef.current === 'auth' ||
      modeRef.current === 'street' ||
      modeRef.current === 'shop' ||
      modeRef.current === 'toilet';
    scene.add(nextAvatar.group);
    avatarRef.current = nextAvatar;
  }, [
    gender,
    avatarConfig.hairStyle,
    avatarConfig.hairColor,
    avatarConfig.topStyle,
    avatarConfig.topColor,
    avatarConfig.bottomStyle,
    avatarConfig.bottomColor,
    avatarConfig.accessory,
    avatarConfig.gear,
    avatarConfig.shoeStyle,
    avatarConfig.shoeColor,
  ]);

  // Rebuild 3D Bristol stool cleanly whenever visual stool evaluation attributes change.
  const stoolBristol = stoolEval?.bristolType ?? null;
  const stoolColor = stoolEval?.colorVariant ?? null;
  const stoolSteam = stoolEval?.hasSteam ?? false;
  const stoolFlies = stoolEval?.hasFlies ?? false;
  const stoolSparkles = stoolEval?.hasSparkles ?? false;

  useEffect(() => {
    const scene = sceneRef.current;
    if (!scene) return;

    if (stoolRef.current) {
      scene.remove(stoolRef.current.group);
      disposeObject3D(stoolRef.current.group);
      stoolRef.current = null;
    }

    if (!stoolEval) return;

    const nextStool = createStool(stoolEval);
    nextStool.group.position.set(0, 0.72, 0);
    nextStool.group.visible = modeRef.current === 'reveal' || modeRef.current === 'appraise';
    scene.add(nextStool.group);
    stoolRef.current = nextStool;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stoolBristol, stoolColor, stoolSteam, stoolFlies, stoolSparkles]);

  if (webglError) {
    return (
      <div
        role="img"
        aria-label="3D stage unavailable"
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: isNight
            ? 'linear-gradient(180deg, #1B1145 0%, #2C1D63 100%)'
            : 'linear-gradient(180deg, #BFE2F7 0%, #FDF8EC 100%)',
          padding: 24,
          boxSizing: 'border-box',
        }}
      >
        <div
          style={{
            background: '#FDF8EC',
            border: '3px solid #3A2416',
            borderRadius: 24,
            padding: '20px 24px',
            color: '#3A2416',
            textAlign: 'center',
            maxWidth: 300,
            fontFamily: '"Fredoka", "Noto Sans SC", system-ui, sans-serif',
            boxShadow: '0 6px 0 #3A2416',
          }}
        >
          <div style={{ fontSize: 32, marginBottom: 8 }}>🚽</div>
          <div style={{ fontWeight: 700, fontSize: 16, marginBottom: 4 }}>
            3D Stage Unavailable
          </div>
          <div style={{ fontSize: 13, opacity: 0.8 }}>
            WebGL could not start on this device. You can still play using the menu controls.
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className="stage-canvas-root"
      style={{ width: '100%', height: '100%', position: 'relative', overflow: 'hidden' }}
    />
  );
}
