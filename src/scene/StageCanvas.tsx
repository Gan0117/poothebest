import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import type { AvatarConfig, Gender, RankingEntry, ShopId, StoolEvaluation } from '../types/game';
import { createAppraiser, type AppraiserHandle } from './createAppraiser';
import { createAvatar, type AvatarHandle } from './createAvatar';
import { createEnvironment, type EnvironmentHandle } from './createEnvironment';
import { createStool, type StoolHandle, type StoolVisualSpec } from './createStool';
import { disposeObject3D } from './materials';

function rankingToVisualSpec(entry: RankingEntry | null | undefined): StoolVisualSpec | null {
  if (!entry) return null;
  return {
    bristolType: entry.bristolType,
    colorVariant: entry.colorVariant,
    hasSteam: entry.colorVariant === 'red' || entry.bristolType >= 6,
    hasFlies: entry.bristolType === 1 || entry.bristolType >= 6 || entry.healthScore < 35,
    hasSparkles: entry.bristolType === 4 || entry.healthScore >= 85,
  };
}

export type SceneMode = 'auth' | 'street' | 'shop' | 'wardrobe' | 'toilet' | 'reveal' | 'appraise';

export interface StageSceneProps {
  mode: SceneMode;
  isNight: boolean;
  gender: Gender;
  avatarConfig: AvatarConfig;
  activeShopId?: ShopId | null;
  transitionDir?: -1 | 1;
  wardrobeYaw?: number;
  introCutscene?: 'toilet' | 'appraise' | null;
  stoolEval?: StoolEvaluation | null;
  rankedStool?: RankingEntry | null;
  strainIntensity?: number;
  hemorrhoidFlash?: boolean;
}

interface CameraPreset {
  pos: [number, number, number];
  look: [number, number, number];
  portraitPullback: number;
}

const CAMERA_PRESETS: Record<SceneMode, CameraPreset> = {
  auth: { pos: [0.35, 2.35, 8.2], look: [0, 1.85, -0.7], portraitPullback: 1.48 },
  street: { pos: [0.0, 2.3, 9.2], look: [0.0, 1.75, -1.0], portraitPullback: 1.55 },
  shop: { pos: [0.0, 2.25, 9.0], look: [0.0, 1.72, -1.0], portraitPullback: 1.55 },
  wardrobe: { pos: [0.0, 1.24, 3.25], look: [0.0, 0.92, 0.0], portraitPullback: 1.12 },
  toilet: { pos: [0.75, 1.85, 3.65], look: [0.0, 0.98, -0.25], portraitPullback: 1.25 },
  reveal: { pos: [0.25, 1.95, 3.85], look: [0.0, 1.0, 0.0], portraitPullback: 1.22 },
  appraise: { pos: [0.45, 2.1, 5.45], look: [0.32, 1.32, 0.05], portraitPullback: 1.38 },
};

const BG_DAY_STREET = new THREE.Color('#BFE2F7');
const BG_NIGHT_STREET = new THREE.Color('#1B1145');
const BG_WARDROBE = new THREE.Color('#F2ECFF');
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

const FOV_DEG = 46;
const FOV_RAD = (FOV_DEG * Math.PI) / 180;
const WALK_DURATION = 0.78;
const ZOOM_DURATION = 0.78;

function computeStreetZ(aspect: number): number {
  const requiredHalfSpan = 3.55;
  const facadeZ = -1.2;
  const distForWidth = requiredHalfSpan / (Math.tan(FOV_RAD / 2) * Math.max(aspect, 0.38));
  return Math.max(9.4, Math.min(17.5, facadeZ + distForWidth));
}

export function StageCanvas({
  mode,
  isNight,
  gender,
  avatarConfig,
  activeShopId,
  transitionDir = 1,
  wardrobeYaw = 0,
  introCutscene = null,
  stoolEval,
  rankedStool = null,
  strainIntensity = 0,
  hemorrhoidFlash = false,
}: StageSceneProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [webglError, setWebglError] = useState(false);

  const modeRef = useRef<SceneMode>(mode);
  const nightRef = useRef<boolean>(isNight);
  const shopRef = useRef<ShopId | null>(activeShopId ?? null);
  const dirRef = useRef<-1 | 1>(transitionDir);
  const yawRef = useRef<number>(wardrobeYaw);
  const cutsceneRef = useRef<'toilet' | 'appraise' | null>(introCutscene);
  const rankedStoolRef = useRef<RankingEntry | null>(rankedStool);
  const strainRef = useRef<number>(strainIntensity);
  const hemorrhoidRef = useRef<boolean>(hemorrhoidFlash);

  modeRef.current = mode;
  nightRef.current = isNight;
  shopRef.current = activeShopId ?? null;
  dirRef.current = transitionDir;
  yawRef.current = wardrobeYaw;
  cutsceneRef.current = introCutscene;
  rankedStoolRef.current = rankedStool;
  strainRef.current = strainIntensity;
  hemorrhoidRef.current = hemorrhoidFlash;

  const sceneRef = useRef<THREE.Scene | null>(null);
  const envRef = useRef<EnvironmentHandle | null>(null);
  const avatarRef = useRef<AvatarHandle | null>(null);
  const appraiserRef = useRef<AppraiserHandle | null>(null);
  const stoolRef = useRef<StoolHandle | null>(null);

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
    scene.fog = new THREE.Fog(BG_DAY_STREET.getHex(), 18, 44);
    sceneRef.current = scene;

    const camera = new THREE.PerspectiveCamera(FOV_DEG, width / height, 0.1, 85);
    const initPreset = CAMERA_PRESETS[modeRef.current];
    const initAspect = width / height;
    const initZ =
      modeRef.current === 'street' || modeRef.current === 'shop'
        ? computeStreetZ(initAspect)
        : initPreset.pos[2];
    camera.position.set(initPreset.pos[0], initPreset.pos[1], initZ);
    const currentLook = new THREE.Vector3(...initPreset.look);
    camera.lookAt(currentLook);

    const hemiLight = new THREE.HemisphereLight(LIGHT_DAY_SKY, LIGHT_DAY_GROUND, 0.96);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(KEY_DAY_COLOR, 1.38);
    keyLight.position.set(4.5, 7.6, 5.8);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 28;
    const d = 7.2;
    keyLight.shadow.camera.left = -d;
    keyLight.shadow.camera.right = d;
    keyLight.shadow.camera.top = d;
    keyLight.shadow.camera.bottom = -d;
    keyLight.shadow.bias = -0.0008;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight('#FFEAD6', 0.48);
    rimLight.position.set(-4.2, 3.8, -3.5);
    scene.add(rimLight);

    const warmAccent = new THREE.PointLight('#FFD78F', 0.35, 14, 1.4);
    warmAccent.position.set(0, 2.7, 1.2);
    scene.add(warmAccent);

    const env = createEnvironment();
    env.setShop(shopRef.current);
    env.setRankedStool(rankingToVisualSpec(rankedStoolRef.current));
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

    let rafId = 0;
    let lastTime = performance.now();
    let elapsed = 0;
    let prevMode: SceneMode = modeRef.current;
    let prevShop: ShopId | null = shopRef.current;
    let prevCutscene: 'toilet' | 'appraise' | null = cutsceneRef.current;
    let walkAnimTimer = WALK_DURATION;
    let zoomAnimTimer = ZOOM_DURATION;
    let revealAnimTimer = 0;
    let cutsceneTimer = 0;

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
      const curShop = shopRef.current;
      const curCutscene = cutsceneRef.current;
      const lerpAlpha = 1 - Math.exp(-6.2 * dt);

      // Walk-in + zoom-in whenever switching scenes across Home & the 6 shops
      const isExploreMode = curMode === 'street' || curMode === 'shop';
      const switchedFromNonExplore =
        isExploreMode && prevMode !== 'street' && prevMode !== 'shop';
      if (isExploreMode && (prevMode !== curMode || prevShop !== curShop)) {
        walkAnimTimer = WALK_DURATION;
        zoomAnimTimer = ZOOM_DURATION;
      }
      if (curMode === 'reveal' && prevMode !== 'reveal') {
        revealAnimTimer = 1.6;
      }
      if (curCutscene && curCutscene !== prevCutscene) {
        cutsceneTimer = 1.5;
      }

      prevMode = curMode;
      prevShop = curShop;
      prevCutscene = curCutscene;
      walkAnimTimer = Math.max(0, walkAnimTimer - dt);
      zoomAnimTimer = Math.max(0, zoomAnimTimer - dt);
      revealAnimTimer = Math.max(0, revealAnimTimer - dt);
      cutsceneTimer = Math.max(0, cutsceneTimer - dt);

      env.update(elapsed);

      // Aspect-aware full-shop camera framing (guarantees ±3.0m facade fits on narrow phones & desktop)
      const preset = CAMERA_PRESETS[curMode];
      const aspect = Math.max(camera.aspect || 1, 0.38);

      let desiredZ = preset.pos[2];
      if (curMode === 'street' || curMode === 'shop') {
        desiredZ = computeStreetZ(aspect);
      } else if (aspect < 0.78) {
        const pull =
          preset.portraitPullback * Math.min(1.22, Math.max(1, 0.56 / Math.max(aspect, 0.42)));
        desiredZ = preset.pos[2] * pull;
      }

      // Smooth zoom-in arrival on scene switch
      const zoomEase =
        isExploreMode && zoomAnimTimer > 0
          ? Math.pow(zoomAnimTimer / ZOOM_DURATION, 2.2) * 2.6
          : 0;

      const revealP =
        curMode === 'reveal' && revealAnimTimer > 0 ? 1 - revealAnimTimer / 1.6 : 1;
      const revealCamPull = curMode === 'reveal' && revealAnimTimer > 0 ? (1 - revealP) * 0.85 : 0;

      const cutPull =
        curCutscene && cutsceneTimer > 0
          ? Math.pow(cutsceneTimer / 1.5, 1.8) * (curCutscene === 'appraise' ? 2.2 : 1.6)
          : 0;

      targetPos.set(preset.pos[0], preset.pos[1], desiredZ + zoomEase + revealCamPull + cutPull);
      targetLook.set(...preset.look);

      const posLerp = switchedFromNonExplore
        ? 1 - Math.exp(-12 * dt)
        : lerpAlpha;
      camera.position.lerp(targetPos, posLerp);
      currentLook.lerp(targetLook, lerpAlpha);
      camera.lookAt(currentLook);

      // Sky, fog & lighting interpolation
      if (curMode === 'wardrobe') {
        targetBg.copy(BG_WARDROBE);
        targetSky.set('#FFFFFF');
        targetGround.set('#E2D5FA');
        targetKeyColor.set('#FFF8EE');
      } else if (curMode === 'reveal') {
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
      const targetHemiInt =
        curMode === 'wardrobe' ? 1.1 : curMode === 'appraise' ? 0.72 : curNight ? 0.58 : 0.96;
      hemiLight.intensity += (targetHemiInt - hemiLight.intensity) * lerpAlpha;

      keyLight.color.lerp(targetKeyColor, lerpAlpha);
      const targetKeyInt =
        curMode === 'wardrobe' ? 1.25 : curMode === 'appraise' ? 1.5 : curNight ? 0.62 : 1.38;
      keyLight.intensity += (targetKeyInt - keyLight.intensity) * lerpAlpha;

      const targetAccent =
        curMode === 'wardrobe'
          ? 0.95
          : curMode === 'appraise'
            ? 2.1
            : curMode === 'reveal'
              ? 1.45
              : curMode === 'toilet'
                ? 1.35
                : curNight
                  ? 2.1
                  : 0.4;
      const revealFlare =
        curMode === 'reveal' && revealAnimTimer > 0 ? (1 - revealP) * 1.4 : 0;
      warmAccent.intensity += (targetAccent + revealFlare - warmAccent.intensity) * lerpAlpha;
      if (curMode === 'street' || curMode === 'auth' || curMode === 'shop') {
        warmAccent.position.set(0, 2.35, 0.35);
      } else if (curMode === 'wardrobe') {
        warmAccent.position.set(1.2, 2.4, 2.0);
      } else if (curMode === 'toilet') {
        warmAccent.position.set(0, 2.85, 0.15);
      } else {
        warmAccent.position.set(0.3, 2.9, 1.4);
      }

      // Avatar positioning, walk-in stride animation, & wardrobe 360° turntable
      const av = avatarRef.current;
      if (av) {
        const showAvatar =
          curMode === 'auth' ||
          curMode === 'street' ||
          curMode === 'shop' ||
          curMode === 'wardrobe' ||
          curMode === 'toilet';
        av.group.visible = showAvatar;
        if (showAvatar) {
          let walkSpeed = 0;
          if (curMode === 'toilet') {
            av.group.position.set(0, 0.24, -0.18);
            av.group.rotation.y = 0.12;
          } else if (curMode === 'wardrobe') {
            av.group.position.set(0, 0.04, 0);
            const targetYaw = yawRef.current + Math.sin(elapsed * 0.9) * 0.06;
            av.group.rotation.y += (targetYaw - av.group.rotation.y) * lerpAlpha;
          } else if (curMode === 'shop' || curMode === 'street') {
            const restX = curMode === 'shop' ? -0.55 : -0.42;
            const startX = dirRef.current >= 0 ? -2.95 : 2.95;
            const p = walkAnimTimer > 0 ? 1 - walkAnimTimer / WALK_DURATION : 1;
            const eased = 1 - Math.pow(1 - p, 3);
            const curX = startX + (restX - startX) * eased;
            av.group.position.set(curX, 0, curMode === 'shop' ? 1.02 : 1.15);
            const travelYaw = dirRef.current >= 0 ? 1.15 : -1.15;
            const restYaw = 0.22;
            av.group.rotation.y =
              walkAnimTimer > 0
                ? travelYaw + (restYaw - travelYaw) * Math.pow(p, 2.2)
                : restYaw;
            walkSpeed = walkAnimTimer > 0 ? Math.sin(Math.min(1, p * 1.1) * Math.PI) : 0;
          } else {
            // 'auth'
            av.group.position.set(-0.35, 0, 1.35);
            av.group.rotation.y = 0.22;
          }
          av.update(elapsed, {
            seated: curMode === 'toilet',
            strainIntensity: strainRef.current,
            hemorrhoidFlash: hemorrhoidRef.current,
            walkSpeed,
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

  useEffect(() => {
    envRef.current?.setMode(mode);
  }, [mode]);

  useEffect(() => {
    envRef.current?.setNight(isNight);
  }, [isNight]);

  useEffect(() => {
    envRef.current?.setShop(activeShopId);
  }, [activeShopId]);

  const rankedId = rankedStool?.stoolRecordId ?? null;
  const rankedBristol = rankedStool?.bristolType ?? null;
  const rankedColor = rankedStool?.colorVariant ?? null;
  const rankedScore = rankedStool?.healthScore ?? null;
  useEffect(() => {
    envRef.current?.setRankedStool(rankingToVisualSpec(rankedStoolRef.current));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rankedId, rankedBristol, rankedColor, rankedScore]);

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
      modeRef.current === 'wardrobe' ||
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
