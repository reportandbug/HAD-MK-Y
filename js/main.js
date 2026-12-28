/**
 * Tuğra'nın Grubu — Ana Oyun Motoru (Saf ES Module + Three.js)
 * - ACES Filmic (~1.04 exposure, environmentIntensity ~0.38-0.42), beyaz/ten glare yok
 * - Software WebGL (isSoftwareGl) güvenli algılama + afterDraw frame pacing
 * - 60 FPS sabit clamp delta (Math.min(rawDt, 0.05))
 * - Evrensel araç çalma [F]/[E], WASD sürüş, Space el freni, yumuşak takip kamerası
 * - NPC yumruk/dövüş & >=45 sn yerde kalan null-safe ragdoll
 * - Eğilme [C] (birikmeli rotateX() YOK!), karakter değiştirme [Tab], Radyo [R], F5/F9 kayıt
 */

import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  CHARACTERS,
  NPC_MODELS,
  ZONES,
  WORLD_BOUNDS,
  MOODS,
  KEYPAD_CODE,
  NPC_RAGDOLL_SECONDS,
} from './config.js';
import { loadGameData } from './dataLoader.js';
import { AudioSystem } from './audio.js';
import { createProceduralTextures, createSkyDome } from './textures.js';
import { createCharacterRig } from './models.js';
import { spawnVehicleList } from './vehicles.js';
import { buildWorld } from './world.js';
import { MissionManager } from './missions.js';
import { renderMinimap } from './minimap.js';
import { saveGameState, loadGameState, hasSavedGame } from './save.js';
import { createRagdollState, stepRagdoll, applyRagdollToRig } from './ragdoll.js';

// Pre-allocated math helpers (zero GC in render loop)
const _v1 = new THREE.Vector3();
const _camTarget = new THREE.Vector3();
const _lookTarget = new THREE.Vector3();

// Software WebGL guard (only affects rendering cost & loop pacing)
const isSoftwareGl = (() => {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
})();

// UI Elements
const elMount = document.getElementById('game-canvas-mount');
const elTitle = document.getElementById('title-screen');
const elHud = document.getElementById('hud-layer');
const elBtnStart = document.getElementById('btn-start');
const elBtnLoadSave = document.getElementById('btn-load-save');
const elBtnRadio = document.getElementById('btn-radio');
const elBtnMood = document.getElementById('btn-mood');
const elBtnPause = document.getElementById('btn-pause');
const elBtnResume = document.getElementById('btn-resume');
const elPauseModal = document.getElementById('pause-modal');
const elPauseBody = document.getElementById('pause-body');
const elKeypadModal = document.getElementById('keypad-modal');
const elKeypadDisplay = document.getElementById('keypad-display');
const elKeypadGrid = document.getElementById('keypad-grid');
const elKeypadClear = document.getElementById('keypad-clear');
const elKeypadClose = document.getElementById('keypad-close');
const elSmsModal = document.getElementById('sms-modal');
const elSmsSender = document.getElementById('sms-sender');
const elSmsAmount = document.getElementById('sms-amount');
const elSmsBody = document.getElementById('sms-body');
const elSmsOk = document.getElementById('sms-ok');
const elPrompt = document.getElementById('action-prompt');
const elSubtitle = document.getElementById('subtitle-box');
const elToasts = document.getElementById('toast-container');
const elMinimap = document.getElementById('minimap-canvas');
const elCash = document.getElementById('hud-cash');
const elHealthBar = document.getElementById('hud-health-bar');
const elStars = document.getElementById('hud-stars');
const elMissionKicker = document.getElementById('hud-mission-kicker');
const elMissionTitle = document.getElementById('hud-mission-title');
const elMissionObj = document.getElementById('hud-mission-obj');
const elSpeedo = document.getElementById('hud-speedo');
const elSpeedoVal = document.getElementById('speedo-val');
const elSpeedoCar = document.getElementById('speedo-car');

function showToast(msg) {
  if (!elToasts) return;
  const div = document.createElement('div');
  div.className = 'toast';
  div.textContent = msg;
  elToasts.appendChild(div);
  setTimeout(() => div.remove(), 3400);
}

function formatTL(amount) {
  return `₺ ${Math.round(amount).toLocaleString('tr-TR')}`;
}

async function boot() {
  const gameData = await loadGameData();
  if (hasSavedGame()) {
    elBtnLoadSave?.classList.remove('hidden');
  }

  // Ses sistemi & dublaj altyazı bağlantısı
  const audio = new AudioSystem(gameData.dublaj, (sub) => {
    if (!sub || !sub.text) {
      elSubtitle.classList.add('hidden');
      return;
    }
    elSubtitle.innerHTML = '';
    const sp = document.createElement('span');
    sp.className = 'subtitle-speaker';
    sp.textContent = `${sub.speaker}:`;
    elSubtitle.appendChild(sp);
    elSubtitle.appendChild(document.createTextNode(sub.text));
    elSubtitle.classList.remove('hidden');
  });

  // Renderer (2 GB VRAM dostu, ACES Filmic, exposure 1.04)
  const renderer = new THREE.WebGLRenderer({
    antialias: !isSoftwareGl,
    powerPreference: 'high-performance',
  });
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 1.75));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = MOODS.dusk.exposure;
  renderer.shadowMap.enabled = !isSoftwareGl;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  elMount.appendChild(renderer.domElement);

  renderer.domElement.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    showToast('Grafik bağlamı yenileniyor…');
  });

  const scene = new THREE.Scene();
  let currentMoodKey = 'dusk';
  let mood = MOODS[currentMoodKey];

  scene.background = new THREE.Color(mood.fogColor);
  scene.fog = new THREE.FogExp2(mood.fogColor, mood.fogDensity);
  scene.environmentIntensity = mood.envIntensity;

  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  pmrem.dispose();

  const camera = new THREE.PerspectiveCamera(58, window.innerWidth / window.innerHeight, 0.15, 650);
  camera.position.set(8, 5.2, -26);

  // Işık kurgusu (Sıcak ana ışık + serin gökyüzü Hemisphere + rim light)
  const hemiLight = new THREE.HemisphereLight(mood.hemiSky, mood.hemiGround, mood.hemiIntensity);
  scene.add(hemiLight);

  const keyLight = new THREE.DirectionalLight(mood.keyColor, mood.keyIntensity);
  keyLight.position.set(...mood.keyPos);
  keyLight.castShadow = !isSoftwareGl;
  const shadowSize = isSoftwareGl ? 1024 : 2048;
  keyLight.shadow.mapSize.width = shadowSize;
  keyLight.shadow.mapSize.height = shadowSize;
  keyLight.shadow.camera.near = 2;
  keyLight.shadow.camera.far = 170;
  keyLight.shadow.camera.left = -48;
  keyLight.shadow.camera.right = 48;
  keyLight.shadow.camera.top = 48;
  keyLight.shadow.camera.bottom = -48;
  keyLight.shadow.bias = -0.0004;
  keyLight.shadow.normalBias = 0.025;
  scene.add(keyLight);
  scene.add(keyLight.target);

  const rimLight = new THREE.DirectionalLight(mood.rimColor, mood.rimIntensity);
  rimLight.position.set(-40, 22, 48);
  scene.add(rimLight);

  const skyDome = createSkyDome(mood);
  scene.add(skyDome);

  // Prosedürel PBR dokular & Dünya
  const textures = createProceduralTextures(renderer.capabilities.getMaxAnisotropy());
  const world = buildWorld(scene, textures, mood);

  // Görev işareti (sıcak altın halka — Bloom yok, mat zarif)
  const missionMarker = new THREE.Group();
  const ringMesh = new THREE.Mesh(
    new THREE.TorusGeometry(1.15, 0.09, 8, 28),
    new THREE.MeshStandardMaterial({
      color: 0xe59d3c,
      emissive: 0xd98a2b,
      emissiveIntensity: 0.9,
      roughness: 0.35,
    })
  );
  ringMesh.rotation.x = Math.PI / 2;
  ringMesh.position.y = 0.25;
  const beaconPole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.06, 0.06, 3.6, 8),
    new THREE.MeshBasicMaterial({ color: 0xe59d3c, transparent: true, opacity: 0.42 })
  );
  beaconPole.position.y = 1.9;
  missionMarker.add(ringMesh, beaconPole);
  scene.add(missionMarker);

  // Sinematik diyagonal yağmur çizgileri (hafif LineSegments, tek draw call)
  const rainCount = 340;
  const rainDrops = new Float32Array(rainCount * 3);
  const rainPositions = new Float32Array(rainCount * 6);
  const rainLen = 0.92;
  const rainWindX = 0.14;
  const rainWindZ = 0.06;
  for (let i = 0; i < rainCount; i++) {
    const rx = (Math.random() - 0.5) * 58;
    const ry = Math.random() * 24;
    const rz = (Math.random() - 0.5) * 58;
    rainDrops[i * 3] = rx;
    rainDrops[i * 3 + 1] = ry;
    rainDrops[i * 3 + 2] = rz;
    rainPositions[i * 6] = rx;
    rainPositions[i * 6 + 1] = ry;
    rainPositions[i * 6 + 2] = rz;
    rainPositions[i * 6 + 3] = rx + rainWindX;
    rainPositions[i * 6 + 4] = ry - rainLen;
    rainPositions[i * 6 + 5] = rz + rainWindZ;
  }
  const rainGeo = new THREE.BufferGeometry();
  rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPositions, 3));
  const rainMat = new THREE.LineBasicMaterial({
    color: 0xd0c9be,
    transparent: true,
    opacity: 0.24,
    depthWrite: false,
  });
  const rainLines = new THREE.LineSegments(rainGeo, rainMat);
  rainLines.frustumCulled = false;
  scene.add(rainLines);

  // Darbe / lastik dumanı partikül havuzu
  const burstPool = [];
  const sparkGeo = new THREE.BoxGeometry(0.11, 0.11, 0.11);
  for (let i = 0; i < 24; i++) {
    const m = new THREE.Mesh(
      sparkGeo,
      new THREE.MeshBasicMaterial({ color: 0xd9a05b, transparent: true, opacity: 0.9 })
    );
    m.visible = false;
    scene.add(m);
    burstPool.push({ mesh: m, vel: new THREE.Vector3(), life: 0 });
  }
  function spawnBurst(x, y, z, colorHex = 0xd9a05b, count = 6) {
    let spawned = 0;
    for (const p of burstPool) {
      if (p.life > 0) continue;
      p.mesh.position.set(x, y, z);
      p.mesh.material.color.setHex(colorHex);
      p.mesh.visible = true;
      p.vel.set((Math.random() - 0.5) * 5, 2 + Math.random() * 3.5, (Math.random() - 0.5) * 5);
      p.life = 0.35 + Math.random() * 0.25;
      spawned++;
      if (spawned >= count) break;
    }
  }

  // Oynanabilir 3 karakter rig'i (Gaddar: bomber, Kurt: hoodie, Müdür: takım elbise!)
  const charOutfitMap = {
    gaddar: { outfit: 'bomber', hairStyle: 'slick', beard: true },
    kurt: { outfit: 'hoodie', hairStyle: 'messy', beanieColor: 0x2c3430 },
    mudur: { outfit: 'suit', hairStyle: 'fade', accentColor: 0x9c2e28, glasses: true },
  };
  const charRigs = CHARACTERS.map((cfg) => {
    const rig = createCharacterRig({ ...cfg, ...(charOutfitMap[cfg.id] || {}) }, textures.contactShadowMap);
    rig.group.visible = false;
    scene.add(rig.group);
    return { cfg, rig };
  });

  // Oyun durumu
  const state = {
    mode: 'title', // 'title' | 'playing' | 'paused' | 'modal'
    activeCharIdx: 0,
    zoneId: 'kadikoy',
    cash: 12500,
    health: CHARACTERS[0].maxHealth,
    wanted: 0,
    wantedDecay: 0,
    crouching: false,
    inVehicle: null,
    playerPos: new THREE.Vector3(-12.5, 0, -21),
    playerYaw: Math.PI / 2,
    velY: 0,
    grounded: true,
    coyote: 0,
    jumpBuffer: 0,
    peakAirY: 0,
    parkour: null,
    playerRagdoll: null,
    playerRagdollTimer: 0,
    camYaw: Math.PI * 0.85,
    camPitch: 0.28,
    stepTimer: 0,
    hitstop: 0,
    shake: 0,
    camBank: 0,
    keypadUnlocked: false,
    switchedChars: new Set(['gaddar']),
  };

  const getPlayerEntry = () => charRigs[state.activeCharIdx];
  getPlayerEntry().rig.group.visible = true;
  getPlayerEntry().rig.group.position.copy(state.playerPos);

  // Görev yöneticisi
  const missions = new MissionManager(gameData.story, {
    onToast: showToast,
    onSms: (sms) => {
      elSmsSender.textContent = `SMS · ${sms.sender}`;
      elSmsAmount.textContent = sms.amount;
      elSmsBody.textContent = sms.body;
      elSmsModal.classList.remove('hidden');
      state.mode = 'modal';
      audio.playUiTone(880, 0.16, 0.08);
    },
    onVoice: (file) => audio.playVoice(file),
    onMissionComplete: (m) => {
      if (m.reward > 0) {
        state.cash += m.reward;
        showToast(`Tamamlandı: ${m.title} (+${formatTL(m.reward)})`);
        if (state.cash >= 100000) missions.unlockAchievement('a16');
      } else {
        showToast(`Tamamlandı: ${m.title}`);
      }
      audio.playUiTone(660, 0.14, 0.07);
    },
    onAchievement: (ach) => {
      showToast(`Başarım Açıldı: ${ach.title}`);
      audio.playUiTone(784, 0.22, 0.08);
    },
  });

  // Araçlar (direksiyon + dönüş için YXZ Euler sırası)
  const vehicles = spawnVehicleList(scene, textures.contactShadowMap);
  vehicles.forEach((v) => {
    v.wheels.forEach((w) => {
      w.group.rotation.order = 'YXZ';
    });
  });

  // Canlı, çeşitlendirilmiş İstanbul & Yalova NPC'leri (NPC1..NPC6 + taktik polis + esnaf + gençler)
  const npcSpecs = [
    { name: 'Kurye Emre', archetype: 'courier', outfit: 'courier', hairStyle: 'beanie', beanieColor: 0xc26c2d, modelFile: NPC_MODELS[0], zone: 'kadikoy', x: -11, z: -14, patrol: false, jacket: 0xc26c2d, pants: 0x202328, skin: 0xc99c7b, hair: 0x241d17, heightScale: 0.99 },
    { name: 'Polis Memuru', archetype: 'police', outfit: 'police', modelFile: NPC_MODELS[1], zone: 'kadikoy', x: 10.5, z: 10, patrol: true, axis: 'z', min: -18, max: 28, jacket: 0x1b2b44, pants: 0x142033, skin: 0xc69b78, hair: 0x1c1816, mustache: true, heightScale: 1.03, shoulderScale: 1.06 },
    { name: 'Simitçi Hasan', archetype: 'civ', outfit: 'coat', hairStyle: 'cap', beanieColor: 0x3b2a22, accentColor: 0x7c2e24, modelFile: NPC_MODELS[2], zone: 'kadikoy', x: -9.8, z: -12.6, patrol: false, jacket: 0x4b4238, pants: 0x23252a, skin: 0xc8a080, hair: 0x3b3530, mustache: true, heightScale: 0.97 },
    { name: 'Moda Genç', archetype: 'civ', outfit: 'hoodie', hairStyle: 'messy', prop: 'phone', modelFile: NPC_MODELS[3], zone: 'kadikoy', x: 10.8, z: -18, patrol: true, axis: 'z', min: -36, max: 8, jacket: 0x3a2d34, pants: 0x21242b, skin: 0xcfa483, hair: 0x181412, heightScale: 1.01 },
    { name: 'Zeynep (Kahve)', archetype: 'civ', outfit: 'coat', hairStyle: 'ponytail', accentColor: 0x8f4038, prop: 'coffee', modelFile: NPC_MODELS[4], zone: 'kadikoy', x: 11.4, z: 15.2, patrol: false, jacket: 0x363b33, pants: 0x1f2124, skin: 0xd4ac8c, hair: 0x241812, heightScale: 0.94, shoulderScale: 0.9 },
    { name: 'Muhbir Tarık', archetype: 'civ', outfit: 'suit', hairStyle: 'slick', accentColor: 0x8f2e28, glasses: true, beard: true, modelFile: NPC_MODELS[5], zone: 'kadikoy', x: -10.5, z: -30, patrol: true, axis: 'z', min: -42, max: -16, jacket: 0x252830, pants: 0x1a1c20, skin: 0xc19372, hair: 0x48443f, heightScale: 1.02 },
    { name: 'Boğa Meydanı Genci', archetype: 'civ', outfit: 'bomber', hairStyle: 'beanie', beanieColor: 0x242830, prop: 'phone', modelFile: NPC_MODELS[3], zone: 'kadikoy', x: -2.4, z: -6.8, patrol: false, jacket: 0x3b4432, pants: 0x1b1e24, skin: 0xcba07e, hair: 0x1a1410, heightScale: 1.0 },
    { name: 'Alışverişçi Defne', archetype: 'civ', outfit: 'hoodie', hairStyle: 'ponytail', prop: 'bag', modelFile: NPC_MODELS[4], zone: 'kadikoy', x: 11.2, z: -4, patrol: true, axis: 'z', min: -22, max: 18, jacket: 0x5c3e3a, pants: 0x24262b, skin: 0xd2a888, hair: 0x3a2416, heightScale: 0.93, shoulderScale: 0.88 },
    { name: 'Taktik Polis', archetype: 'police', outfit: 'police', modelFile: NPC_MODELS[1], zone: 'kadikoy', x: -10.8, z: 22, patrol: true, axis: 'z', min: 10, max: 36, jacket: 0x1b2b44, pants: 0x142033, skin: 0xc49876, hair: 0x1a1614, beard: true, heightScale: 1.04, shoulderScale: 1.08 },
    // Yalova NPC'leri
    { name: 'Kurt (Buluşma)', archetype: 'civ', outfit: 'hoodie', hairStyle: 'messy', beard: true, modelFile: 'kurt.glb', zone: 'yalova', x: 242, z: -18, patrol: false, jacket: 0x2e3b38, pants: 0x23252a, skin: 0xbf9575, hair: 0x2c221b },
    { name: 'Sahil Devriyesi', archetype: 'police', outfit: 'police', modelFile: NPC_MODELS[1], zone: 'yalova', x: 270, z: 12, patrol: true, axis: 'z', min: -16, max: 32, jacket: 0x1b2b44, pants: 0x142033, skin: 0xc69b78, hair: 0x1a1614, mustache: true },
    { name: 'Yalova Sahil Yürüyüşçü', archetype: 'civ', outfit: 'coat', hairStyle: 'ponytail', prop: 'coffee', accentColor: 0x3d5c6b, modelFile: NPC_MODELS[4], zone: 'yalova', x: 256, z: 34, patrol: true, axis: 'z', min: 18, max: 44, jacket: 0x3b3532, pants: 0x1e2024, skin: 0xcfa483, hair: 0x261a14, heightScale: 0.94, shoulderScale: 0.9 },
  ];

  const npcs = npcSpecs.map((sp) => {
    const rig = createCharacterRig(sp, textures.contactShadowMap);
    rig.group.position.set(sp.x, world.getGroundHeight(sp.x, sp.z, 0.5), sp.z);
    scene.add(rig.group);
    return {
      ...sp,
      rig,
      hp: 100,
      knockedDown: false,
      ragdollTimer: 0,
      dir: Math.random() > 0.5 ? 1 : -1,
      speed: 1.55 + Math.random() * 0.85,
    };
  });

  // Atmosfer geçişi (Alacakaranlık / Islak Gece)
  function applyMood(key) {
    currentMoodKey = key;
    mood = MOODS[key];
    renderer.toneMappingExposure = mood.exposure;
    scene.background.setHex(mood.fogColor);
    scene.fog.color.setHex(mood.fogColor);
    scene.fog.density = mood.fogDensity;
    scene.environmentIntensity = mood.envIntensity;

    skyDome.material.uniforms.topColor.value.setHex(mood.skyTop);
    skyDome.material.uniforms.midColor.value.setHex(mood.skyMid);
    skyDome.material.uniforms.horizonColor.value.setHex(mood.skyHorizon);

    hemiLight.color.setHex(mood.hemiSky);
    hemiLight.groundColor.setHex(mood.hemiGround);
    hemiLight.intensity = mood.hemiIntensity;
    keyLight.color.setHex(mood.keyColor);
    keyLight.intensity = mood.keyIntensity;
    keyLight.position.set(...mood.keyPos);
    rimLight.color.setHex(mood.rimColor);
    rimLight.intensity = mood.rimIntensity;

    world.lampLights.forEach((l) => (l.intensity = mood.lampIntensity));
    world.coneMats?.forEach((m) => (m.opacity = key === 'night' ? 0.095 : 0.055));
    world.wallMaterials.forEach((m) => (m.emissiveIntensity = mood.windowGlow));
    world.roadMaterials.forEach((m) => (m.roughness = mood.roadRoughness));
    rainMat.opacity = key === 'night' ? 0.32 : 0.22;
    elBtnMood.textContent = mood.label;
  }

  // Karakter değiştirme (Tab veya HUD butonları)
  function switchCharacter(idx) {
    if (idx === state.activeCharIdx) return;
    const prev = getPlayerEntry();
    prev.rig.group.visible = false;

    state.activeCharIdx = idx;
    const next = getPlayerEntry();
    next.rig.group.position.copy(state.playerPos);
    next.rig.group.rotation.y = state.playerYaw;
    next.rig.group.visible = !state.inVehicle;
    state.health = Math.min(state.health, next.cfg.maxHealth);
    state.switchedChars.add(next.cfg.id);

    document.querySelectorAll('.char-btn').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.char === next.cfg.id);
    });

    showToast(`Aktif Karakter: ${next.cfg.name}`);
    audio.playUiTone(520, 0.08, 0.06);
    if (state.switchedChars.size >= 3) {
      missions.unlockAchievement('a05');
    }
  }

  // Bölge geçişi (Kadıköy ↔ Yalova Elmalı / Sahil)
  function teleportToZone(targetZone) {
    const z = ZONES[targetZone];
    if (!z) return;
    state.zoneId = targetZone;
    const destX = z.originX + (targetZone === 'yalova' ? 0 : 0);
    const destZ = targetZone === 'yalova' ? -46 : 44;

    if (state.inVehicle) {
      state.inVehicle.zone = targetZone;
      state.inVehicle.group.position.set(destX, 0, destZ);
      state.inVehicle.yaw = targetZone === 'yalova' ? 0 : Math.PI;
      state.inVehicle.group.rotation.y = state.inVehicle.yaw;
      state.playerPos.copy(state.inVehicle.group.position);
    } else {
      state.playerPos.set(destX, 0, destZ);
      getPlayerEntry().rig.group.position.copy(state.playerPos);
    }

    keyLight.target.position.set(z.originX, 0, 0);
    scene.add(keyLight.target);
    showToast(`${z.name} bölgesine geçildi`);
    audio.playUiTone(440, 0.14, 0.07);

    // Eğer m1_05 aktifse Yalova'ya ulaşmak görevi tamamlar!
    if (targetZone === 'yalova' && missions.activeMissionId === 'm1_05') {
      missions.completeActive();
    }
  }

  // Çarpışma çözümü (TEK KESİNTİSİZ HARİTA: Kadıköy ↔ Marmara Köprüsü ↔ Yalova!)
  function resolveWorldBounds(pos, radius = 0.48, feetY = 0) {
    pos.x = THREE.MathUtils.clamp(pos.x, WORLD_BOUNDS.minX, WORLD_BOUNDS.maxX);
    pos.z = THREE.MathUtils.clamp(pos.z, WORLD_BOUNDS.minZ, WORLD_BOUNDS.maxZ);

    // Köprü üzerinde denize düşmeyi engelleyen güvenli yan şerit sınırı
    if (pos.x > 76 && pos.x < 184) {
      pos.z = THREE.MathUtils.clamp(pos.z, -8.8, 8.8);
    }

    for (const c of world.colliders) {
      if (c.topY && feetY >= c.topY - 0.35) continue;
      const closestX = THREE.MathUtils.clamp(pos.x, c.minX, c.maxX);
      const closestZ = THREE.MathUtils.clamp(pos.z, c.minZ, c.maxZ);
      const dx = pos.x - closestX;
      const dz = pos.z - closestZ;
      const dSq = dx * dx + dz * dz;
      if (dSq < radius * radius) {
        const d = Math.sqrt(dSq);
        if (d > 0.0001) {
          const push = radius - d;
          pos.x += (dx / d) * push;
          pos.z += (dz / d) * push;
        } else {
          pos.z += radius;
        }
      }
    }
  }

  // Yakındaki araç bulucu (tüm haritada kesintisiz — bölge filtresi yok!)
  function findNearestVehicle(maxDist = 4.2) {
    let best = null;
    let bestD = maxDist;
    for (const v of vehicles) {
      const d = v.group.position.distanceTo(state.playerPos);
      if (d < bestD) {
        bestD = d;
        best = v;
      }
    }
    return best;
  }

  function findNearbyContext() {
    if (state.inVehicle) {
      return { type: 'exit_car', label: '[F / E] Araçtan İn', car: state.inVehicle };
    }

    const active = missions.getActiveMission();
    if (active && active.pos) {
      const md = Math.hypot(active.pos[0] - state.playerPos.x, active.pos[2] - state.playerPos.z);
      if (md < 6.0 && active.id !== 'm1_05') {
        return { type: 'mission', label: `[E] ${active.title}`, mission: active };
      }
    }

    // Keypad kilitli depo kapısı
    const kd = Math.hypot(15.2 - state.playerPos.x, 22.8 - state.playerPos.z);
    if (kd < 4.0) {
      return { type: 'keypad', label: '[E] Şifre Paneli (Depo)' };
    }

    // Evrensel araç çalma
    const car = findNearestVehicle(4.3);
    if (car) {
      return { type: 'enter_car', label: `[F / E] ${car.preset.label} Çal`, car };
    }
    return null;
  }

  function enterVehicle(car) {
    if (!car) return;
    audio.playCarDoor();
    const entry = getPlayerEntry();
    entry.rig.playEnterCar(() => {
      entry.rig.group.visible = false;
    });
    entry.rig.group.visible = false;
    state.inVehicle = car;
    car.occupied = true;
    car.traffic = false; // artık trafik değil oyuncuda
    state.playerPos.copy(car.group.position);

    if (!car.stolen) {
      car.stolen = true;
      missions.unlockAchievement('a02');
      if (car.preset.hasTaxiSign) missions.unlockAchievement('a14');
      if (car.preset.isPolice) {
        car.sirenOn = true;
        state.wanted = Math.min(5, state.wanted + 2); // Polis aracı çalınca +2 yıldız
        missions.unlockAchievement('a03');
        showToast('Polis aracı çalındı! (+2★ Aranma)');
      } else {
        state.wanted = Math.min(5, state.wanted + 1);
        showToast(`${car.preset.label} alındı (${car.plate})`);
      }
      if (state.wanted >= 3) missions.unlockAchievement('a15');
    }
    state.wantedDecay = 18;
  }

  function exitVehicle() {
    const car = state.inVehicle;
    if (!car) return;
    audio.playCarDoor();
    car.occupied = false;
    car.speed *= 0.25;
    state.inVehicle = null;

    // Sol kapıdan dışarı çık
    const sideX = -Math.cos(car.yaw) * 1.95;
    const sideZ = Math.sin(car.yaw) * 1.95;
    state.playerPos.set(car.group.position.x + sideX, 0, car.group.position.z + sideZ);
    resolveWorldBounds(state.playerPos, 0.5);

    const entry = getPlayerEntry();
    entry.rig.group.position.copy(state.playerPos);
    entry.rig.group.rotation.y = car.yaw;
    entry.rig.group.visible = true;
    entry.rig.playExitCar();
  }

  // NPC'yi gerçek 11 eklemli fiziksel ragdoll olarak savurma
  function knockOutNpc(n, impulseVec, spinBoost = 0.5) {
    n.knockedDown = true;
    n.ragdollTimer = NPC_RAGDOLL_SECONDS; // En az 48 sn yerde kalır!
    n.rig.ragdoll = true;
    n.rig.ragdollState = createRagdollState(n.rig, impulseVec, spinBoost);
    missions.unlockAchievement('a07');
    if (n.archetype === 'police') {
      state.wanted = Math.min(5, state.wanted + 2);
      state.wantedDecay = 22;
      showToast(`${n.name} yere serildi! (+2★)`);
    } else {
      state.wanted = Math.min(5, state.wanted + 1);
      state.wantedDecay = 15;
      showToast(`${n.name} yere serildi`);
    }
    if (state.wanted >= 3) missions.unlockAchievement('a15');
  }

  // Yumruk / Yakın dövüş (NPC asla kaybolmaz, >=48 sn eklemli ragdoll kalır!)
  function performPunch(isDropkick = false) {
    if (state.inVehicle || state.playerRagdoll) return;
    const entry = getPlayerEntry();
    entry.rig.punchTimer = 0.28;
    const dmg = isDropkick ? entry.cfg.punchDamage * 3.8 : entry.cfg.punchDamage;
    const range = isDropkick ? 3.5 : 2.75;

    let hitAny = false;
    for (const n of npcs) {
      const dist = n.rig.group.position.distanceTo(state.playerPos);
      if (dist < range) {
        hitAny = true;
        n.rig.triggerHitFlash();
        n.hp -= dmg;
        spawnBurst(n.rig.group.position.x, n.rig.group.position.y + 1.25, n.rig.group.position.z, 0xd4524a, isDropkick ? 12 : 7);

        if (n.hp <= 0 && !n.knockedDown) {
          const dx = n.rig.group.position.x - state.playerPos.x;
          const dz = n.rig.group.position.z - state.playerPos.z;
          const d = Math.hypot(dx, dz) || 1;
          const power = isDropkick ? 11.5 : 6.8;
          knockOutNpc(n, { x: (dx / d) * power, y: isDropkick ? 5.2 : 3.2, z: (dz / d) * power }, isDropkick ? 1.2 : 0.45);
        } else if (n.knockedDown && n.rig.ragdollState) {
          // Yerdeki ragdoll'a tekme atınca tekrar savrulsun!
          const dx = n.rig.group.position.x - state.playerPos.x;
          const dz = n.rig.group.position.z - state.playerPos.z;
          const d = Math.hypot(dx, dz) || 1;
          n.rig.ragdollState.p.chest.px -= (dx / d) * 0.16;
          n.rig.ragdollState.p.chest.py -= 0.08;
          n.rig.ragdollState.p.chest.pz -= (dz / d) * 0.16;
          n.rig.ragdollState.sleeping = false;
        }
        state.hitstop = isDropkick ? 0.065 : 0.045;
        state.shake = Math.max(state.shake, isDropkick ? 0.34 : 0.22);
      }
    }
    audio.playPunch(hitAny);
  }

  // Watch Dogs 2 tarzı bağlam duyarlı Parkur ([Space]: Vault / Mantle / Jump)
  function tryStartParkour() {
    if (state.inVehicle || state.parkour || state.playerRagdoll) return false;
    const fx = Math.sin(state.playerYaw);
    const fz = Math.cos(state.playerYaw);
    const probeX = state.playerPos.x + fx * 1.45;
    const probeZ = state.playerPos.z + fz * 1.45;

    // 1) Parkur objeleri (bariyer, kasa, çöp konteyneri, durak çatısı, Boğa kaidesi, dükkan tenteleri)
    for (const pp of world.parkourProps || []) {
      const cx = THREE.MathUtils.clamp(probeX, pp.minX, pp.maxX);
      const cz = THREE.MathUtils.clamp(probeZ, pp.minZ, pp.maxZ);
      const distToEdge = Math.hypot(probeX - cx, probeZ - cz);
      const heightDiff = pp.topY - state.playerPos.y;
      if (distToEdge < 1.15 && heightDiff > 0.35 && heightDiff <= 3.35) {
        if (pp.type === 'vault' && heightDiff <= 1.38) {
          // Kong / Hız Vault: engelin üzerinden tek elle aş!
          state.parkour = {
            type: 'vault',
            t: 0,
            dur: 0.36,
            startX: state.playerPos.x,
            startY: state.playerPos.y,
            startZ: state.playerPos.z,
            endX: state.playerPos.x + fx * 2.85,
            endY: world.getGroundHeight(state.playerPos.x + fx * 2.85, state.playerPos.z + fz * 2.85, pp.topY),
            endZ: state.playerPos.z + fz * 2.85,
            peakY: pp.topY + 0.55,
            progress: 0,
          };
          audio.playFootstep(false);
          spawnBurst(probeX, state.playerPos.y + 0.6, probeZ, 0xc8c0b4, 5);
          return true;
        }
        // Tırmanma / Mantle: üstüne çık!
        state.parkour = {
          type: 'mantle',
          t: 0,
          dur: Math.min(0.55, 0.28 + heightDiff * 0.1),
          startX: state.playerPos.x,
          startY: state.playerPos.y,
          startZ: state.playerPos.z,
          endX: cx + fx * 0.45,
          endY: pp.topY,
          endZ: cz + fz * 0.45,
          peakY: pp.topY + 0.35,
          progress: 0,
        };
        audio.playFootstep(false);
        return true;
      }
    }

    // 2) Park halindeki arabaların üstünden atlama (Watch Dogs 2 klasiği!)
    for (const v of vehicles) {
      const d = Math.hypot(v.group.position.x - probeX, v.group.position.z - probeZ);
      if (d < 2.2 && state.playerPos.y < 1.1) {
        state.parkour = {
          type: 'vault',
          t: 0,
          dur: 0.42,
          startX: state.playerPos.x,
          startY: state.playerPos.y,
          startZ: state.playerPos.z,
          endX: state.playerPos.x + fx * 3.6,
          endY: 0,
          endZ: state.playerPos.z + fz * 3.6,
          peakY: 1.55,
          progress: 0,
        };
        audio.playCarDoor();
        spawnBurst(probeX, 1.0, probeZ, 0xd8c8a8, 4);
        return true;
      }
    }

    return false;
  }

  function triggerDropkick() {
    if (state.inVehicle || state.parkour || state.playerRagdoll) return;
    const fx = Math.sin(state.playerYaw);
    const fz = Math.cos(state.playerYaw);
    state.parkour = {
      type: 'dropkick',
      t: 0,
      dur: 0.42,
      startX: state.playerPos.x,
      startY: state.playerPos.y,
      startZ: state.playerPos.z,
      endX: state.playerPos.x + fx * 3.4,
      endY: state.playerPos.y,
      endZ: state.playerPos.z + fz * 3.4,
      peakY: state.playerPos.y + 0.9,
      progress: 0,
      hitDone: false,
    };
  }

  function triggerPlayerRagdoll() {
    if (state.inVehicle || state.playerRagdoll) return;
    const entry = getPlayerEntry();
    const fx = Math.sin(state.playerYaw);
    const fz = Math.cos(state.playerYaw);
    entry.rig.ragdoll = true;
    state.parkour = null;
    state.playerRagdoll = createRagdollState(entry.rig, { x: fx * 7.8, y: 4.5, z: fz * 7.8 }, 0.9);
    state.playerRagdollTimer = 2.6;
    showToast('Ragdoll Aktif!');
  }

  // Input yönetimi (held vs justPressed ayrımı + blur temizliği)
  const keys = new Set();
  const clearKeys = () => keys.clear();
  window.addEventListener('blur', clearKeys);

  let mouseDragging = false;
  let lastMouseX = 0;
  let lastMouseY = 0;

  renderer.domElement.addEventListener('pointerdown', (e) => {
    audio.unlock();
    if (state.mode !== 'playing') return;
    if (e.button === 0 && !state.inVehicle) {
      performPunch();
    } else {
      mouseDragging = true;
      lastMouseX = e.clientX;
      lastMouseY = e.clientY;
    }
  });
  window.addEventListener('pointerup', () => (mouseDragging = false));
  window.addEventListener('pointermove', (e) => {
    if (!mouseDragging || state.mode !== 'playing') return;
    const dx = e.clientX - lastMouseX;
    const dy = e.clientY - lastMouseY;
    lastMouseX = e.clientX;
    lastMouseY = e.clientY;
    state.camYaw -= dx * 0.0055;
    state.camPitch = THREE.MathUtils.clamp(state.camPitch + dy * 0.004, 0.14, 0.72);
  });

  function handleSave() {
    const res = saveGameState({
      activeCharIdx: state.activeCharIdx,
      zoneId: state.zoneId,
      playerPos: { x: state.playerPos.x, z: state.playerPos.z },
      playerYaw: state.playerYaw,
      cash: state.cash,
      health: state.health,
      wanted: state.wanted,
      moodKey: currentMoodKey,
      radioIndex: audio.radioIndex,
      missions: missions.serialize(),
    });
    if (res.ok) {
      missions.unlockAchievement('a11');
      elBtnLoadSave?.classList.remove('hidden');
      showToast('Oyun kaydedildi (F5)');
      audio.playUiTone(620, 0.09, 0.06);
    }
  }

  function handleLoad() {
    const data = loadGameState();
    if (!data) {
      showToast('Kayıt bulunamadı');
      return;
    }
    if (state.inVehicle) exitVehicle();
    state.zoneId = data.zoneId || 'kadikoy';
    state.cash = typeof data.cash === 'number' ? data.cash : 12500;
    state.health = typeof data.health === 'number' ? data.health : 100;
    state.wanted = typeof data.wanted === 'number' ? data.wanted : 0;
    if (data.playerPos) {
      state.playerPos.set(data.playerPos.x, 0, data.playerPos.z);
    }
    state.playerYaw = data.playerYaw || 0;
    switchCharacter(data.activeCharIdx || 0);
    getPlayerEntry().rig.group.position.copy(state.playerPos);
    getPlayerEntry().rig.group.rotation.y = state.playerYaw;
    if (data.moodKey && MOODS[data.moodKey]) applyMood(data.moodKey);
    if (typeof data.radioIndex === 'number') {
      const st = audio.setRadioStation(data.radioIndex);
      elBtnRadio.textContent = `Radyo: ${st.name} [R]`;
    }
    missions.deserialize(data.missions);
    showToast('Kayıt yüklendi (F9)');
    if (state.mode === 'title') startPlaying();
  }

  function handleContextAction(useKey) {
    const ctx = findNearbyContext();
    if (!ctx) return false;
    if (ctx.type === 'exit_car') {
      exitVehicle();
      return true;
    }
    if (ctx.type === 'enter_car') {
      enterVehicle(ctx.car);
      return true;
    }
    if (useKey === 'KeyE') {
      if (ctx.type === 'mission') {
        missions.completeActive();
        return true;
      }
      if (ctx.type === 'keypad') {
        openKeypad();
        return true;
      }
      if (ctx.type === 'travel') {
        teleportToZone(ctx.target);
        return true;
      }
    }
    return false;
  }

  window.addEventListener('keydown', (e) => {
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab', 'F5', 'F9'].includes(e.code)) {
      e.preventDefault();
    }
    if (e.repeat) return;

    if (state.mode === 'title') {
      if (e.code === 'Enter' || e.code === 'Space') startPlaying();
      return;
    }

    if (e.code === 'Escape') {
      if (!elKeypadModal.classList.contains('hidden')) {
        closeKeypad();
        return;
      }
      if (!elSmsModal.classList.contains('hidden')) {
        elSmsModal.classList.add('hidden');
        state.mode = 'playing';
        return;
      }
      togglePause();
      return;
    }

    if (e.code === 'F5') {
      handleSave();
      return;
    }
    if (e.code === 'F9') {
      handleLoad();
      return;
    }

    if (state.mode !== 'playing') return;

    keys.add(e.code);

    if (e.code === 'KeyF' || e.code === 'KeyE') {
      handleContextAction(e.code);
    } else if (e.code === 'Space' && !state.inVehicle) {
      state.jumpBuffer = 0.14;
      if (!tryStartParkour() && (state.grounded || state.coyote > 0)) {
        state.velY = 8.4;
        state.grounded = false;
        state.coyote = 0;
        state.jumpBuffer = 0;
        state.peakAirY = state.playerPos.y;
        audio.playFootstep(false);
      }
    } else if (e.code === 'KeyQ' && !state.inVehicle) {
      triggerDropkick();
    } else if (e.code === 'KeyK' && !state.inVehicle) {
      triggerPlayerRagdoll();
    } else if (e.code === 'KeyC' && !state.inVehicle) {
      state.crouching = !state.crouching;
      if (state.crouching) missions.unlockAchievement('a08');
    } else if (e.code === 'Tab') {
      switchCharacter((state.activeCharIdx + 1) % CHARACTERS.length);
    } else if (e.code === 'KeyR') {
      const st = audio.cycleRadio();
      elBtnRadio.textContent = `Radyo: ${st.name} [R]`;
      missions.unlockAchievement('a10');
      showToast(`Radyo: ${st.name} (${st.freq})`);
    } else if (e.code === 'KeyB') {
      missions.abandonMission();
    } else if (e.code === 'KeyH' && state.inVehicle) {
      audio.playHorn();
    }
  });

  window.addEventListener('keyup', (e) => {
    keys.delete(e.code);
  });

  // Keypad paneli (şifre: 4827)
  let keypadValue = '';
  function openKeypad() {
    keypadValue = '';
    elKeypadDisplay.textContent = '----';
    elKeypadModal.classList.remove('hidden');
    state.mode = 'modal';
  }
  function closeKeypad() {
    elKeypadModal.classList.add('hidden');
    state.mode = 'playing';
  }
  ['1', '2', '3', '4', '5', '6', '7', '8', '9', '*', '0', '#'].forEach((k) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'keypad-key';
    b.textContent = k;
    b.addEventListener('click', () => {
      if (keypadValue.length >= 4 || k === '*' || k === '#') return;
      keypadValue += k;
      elKeypadDisplay.textContent = keypadValue.padEnd(4, '-');
      audio.playUiTone(520 + Number(k) * 35, 0.06, 0.06);
      if (keypadValue.length === 4) {
        if (keypadValue === KEYPAD_CODE) {
          state.keypadUnlocked = true;
          state.cash += 15000;
          missions.unlockAchievement('a09');
          showToast('Şifre doğru! Kasa açıldı (+₺ 15.000)');
          audio.playUiTone(880, 0.18, 0.09);
          setTimeout(closeKeypad, 320);
        } else {
          showToast('Hatalı şifre! İpucu: 4827');
          audio.playUiTone(190, 0.18, 0.09);
          keypadValue = '';
          elKeypadDisplay.textContent = 'ERR!';
          setTimeout(() => (elKeypadDisplay.textContent = '----'), 420);
        }
      }
    });
    elKeypadGrid.appendChild(b);
  });
  elKeypadClear.addEventListener('click', () => {
    keypadValue = '';
    elKeypadDisplay.textContent = '----';
  });
  elKeypadClose.addEventListener('click', closeKeypad);
  elSmsOk.addEventListener('click', () => {
    elSmsModal.classList.add('hidden');
    state.mode = 'playing';
  });

  // Pause menu tabs
  let currentTab = 'overview';
  function renderPauseTab(tab) {
    currentTab = tab;
    document.querySelectorAll('.nav-tab').forEach((t) => {
      t.classList.toggle('active', t.dataset.tab === tab);
    });
    elPauseBody.innerHTML = '';

    if (tab === 'overview') {
      elPauseBody.innerHTML = `
        <h2 class="pause-heading">Serbest Dünya Özeti</h2>
        <div class="settings-row"><span>Bölge</span><strong>${ZONES[state.zoneId].name}</strong></div>
        <div class="settings-row"><span>Aktif Karakter</span><strong>${getPlayerEntry().cfg.name}</strong></div>
        <div class="settings-row"><span>Bakiye</span><strong style="color:#7cc48c">${formatTL(state.cash)}</strong></div>
        <div class="settings-row"><span>Tamamlanan Görev</span><strong>${missions.completed.size} / 90</strong></div>
        <div class="settings-row"><span>Başarımlar</span><strong>${missions.achievements.size} / 16</strong></div>
        <div style="margin-top:16px; display:flex; gap:10px; flex-wrap:wrap">
          <button class="btn" id="p-travel-kdk" type="button">Kadıköy Merkez'e Git</button>
          <button class="btn" id="p-travel-ylv" type="button">Yalova Elmalı'ya Git</button>
          <button class="btn" id="p-abandon" type="button">Aktif Görevi Bırak [B]</button>
        </div>
      `;
      elPauseBody.querySelector('#p-travel-kdk').onclick = () => {
        teleportToZone('kadikoy');
        togglePause();
      };
      elPauseBody.querySelector('#p-travel-ylv').onclick = () => {
        teleportToZone('yalova');
        togglePause();
      };
      elPauseBody.querySelector('#p-abandon').onclick = () => {
        missions.abandonMission();
        togglePause();
      };
      return;
    }

    if (tab === 'missions') {
      const h = document.createElement('h2');
      h.className = 'pause-heading';
      h.textContent = 'Görev Listesi (74 Ana + 16 Yan)';
      elPauseBody.appendChild(h);
      const list = document.createElement('div');
      list.className = 'list-scroll';
      missions.getAllMissions().forEach((m) => {
        const done = missions.completed.has(m.id);
        const row = document.createElement('div');
        row.className = `mission-row ${done ? 'done' : ''}`;
        row.innerHTML = `
          <div>
            <div class="mission-row-title">${m.id} · ${m.title}</div>
            <div class="mission-row-meta">${m.kind === 'main' ? `Bölüm ${m.chapter}` : 'Yan Görev'} · ${ZONES[m.zone].shortName} · ${m.reward ? formatTL(m.reward) : 'Hikaye'}</div>
          </div>
          <button class="btn" type="button">${done ? 'Tekrar' : 'Başlat'}</button>
        `;
        row.querySelector('button').onclick = () => {
          missions.startMission(m.id);
          if (state.zoneId !== m.zone) teleportToZone(m.zone);
          togglePause();
        };
        list.appendChild(row);
      });
      elPauseBody.appendChild(list);
      return;
    }

    if (tab === 'achievements') {
      const h = document.createElement('h2');
      h.className = 'pause-heading';
      h.textContent = `Başarımlar (${missions.achievements.size} / 16)`;
      elPauseBody.appendChild(h);
      const list = document.createElement('div');
      list.className = 'list-scroll';
      gameData.story.achievements.forEach((a) => {
        const unlocked = missions.achievements.has(a.id);
        const row = document.createElement('div');
        row.className = `mission-row ${unlocked ? '' : 'done'}`;
        row.innerHTML = `
          <div>
            <div class="mission-row-title">${a.title}</div>
            <div class="mission-row-meta">${a.desc}</div>
          </div>
          <span style="font-size:11px;font-weight:700;color:${unlocked ? '#7cc48c' : '#8b8376'}">${unlocked ? 'AÇIK' : 'KİLİTLİ'}</span>
        `;
        list.appendChild(row);
      });
      elPauseBody.appendChild(list);
      return;
    }

    if (tab === 'settings') {
      elPauseBody.innerHTML = `
        <h2 class="pause-heading">Ayarlar &amp; Hızlı Kayıt</h2>
        <div class="settings-row">
          <span>Işık Atmosferi</span>
          <button class="btn" id="s-mood" type="button">${MOODS[currentMoodKey].label}</button>
        </div>
        <div class="settings-row">
          <span>Ses / Dublaj</span>
          <button class="btn" id="s-mute" type="button">${audio.muted ? 'Kapalı' : 'Açık'}</button>
        </div>
        <div class="settings-row">
          <span>Depo Şifre Paneli</span>
          <button class="btn" id="s-keypad" type="button">Test Aç</button>
        </div>
        <div style="margin-top:16px; display:flex; gap:10px">
          <button class="btn btn-primary" id="s-save" type="button">Hızlı Kayıt (F5)</button>
          <button class="btn" id="s-load" type="button">Kaydı Yükle (F9)</button>
        </div>
      `;
      elPauseBody.querySelector('#s-mood').onclick = () => {
        const next = currentMoodKey === 'dusk' ? 'night' : 'dusk';
        applyMood(next);
        missions.unlockAchievement('a12');
        renderPauseTab('settings');
      };
      elPauseBody.querySelector('#s-mute').onclick = () => {
        audio.setMuted(!audio.muted);
        renderPauseTab('settings');
      };
      elPauseBody.querySelector('#s-keypad').onclick = () => {
        elPauseModal.classList.add('hidden');
        openKeypad();
      };
      elPauseBody.querySelector('#s-save').onclick = handleSave;
      elPauseBody.querySelector('#s-load').onclick = () => {
        elPauseModal.classList.add('hidden');
        state.mode = 'playing';
        handleLoad();
      };
    }
  }

  function togglePause() {
    if (state.mode === 'playing') {
      state.mode = 'paused';
      clearKeys();
      renderPauseTab(currentTab);
      elPauseModal.classList.remove('hidden');
    } else if (state.mode === 'paused') {
      state.mode = 'playing';
      elPauseModal.classList.add('hidden');
    }
  }

  document.querySelectorAll('.nav-tab').forEach((btn) => {
    btn.addEventListener('click', () => renderPauseTab(btn.dataset.tab));
  });
  elBtnPause.addEventListener('click', togglePause);
  elBtnResume.addEventListener('click', togglePause);

  document.querySelectorAll('.char-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const idx = CHARACTERS.findIndex((c) => c.id === btn.dataset.char);
      if (idx >= 0) switchCharacter(idx);
    });
  });

  elBtnRadio.addEventListener('click', () => {
    const st = audio.cycleRadio();
    elBtnRadio.textContent = `Radyo: ${st.name} [R]`;
    missions.unlockAchievement('a10');
  });

  elBtnMood.addEventListener('click', () => {
    const next = currentMoodKey === 'dusk' ? 'night' : 'dusk';
    applyMood(next);
    missions.unlockAchievement('a12');
    showToast(`Atmosfer: ${MOODS[next].label}`);
  });

  function startPlaying() {
    audio.unlock();
    elTitle.classList.add('hidden');
    elHud.classList.remove('hidden');
    state.mode = 'playing';
    audio.playVoice('tr_1_01.wav');
  }

  elBtnStart.addEventListener('click', startPlaying);
  elBtnLoadSave.addEventListener('click', handleLoad);

  window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  });

  // =========================================================================
  // ANA DÖNGÜ (Clamp dt <= 0.05, software WebGL afterDraw pacing)
  // =========================================================================
  let lastTime = performance.now();
  let hudTick = 0;
  let frameId = 0;

  function afterDraw(cb) {
    const gl = renderer.getContext();
    if (!gl || !gl.fenceSync) {
      frameId = window.setTimeout(cb, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      const st = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (st === gl.UNSIGNALED) {
        frameId = window.setTimeout(poll, 5);
      } else {
        gl.deleteSync(sync);
        frameId = window.setTimeout(cb, 80);
      }
    };
    frameId = window.setTimeout(poll, 5);
  }

  function tick(now) {
    const rawDt = (now - lastTime) / 1000;
    lastTime = now;
    const dt = Math.min(Math.max(rawDt, 0.001), 0.05);
    const elapsed = now * 0.001;

    // Canlı kuşlar, deniz dalgaları, bulutlu gökyüzü & diyagonal yağmur
    world.update(elapsed);
    if (skyDome.material.uniforms.time) {
      skyDome.material.uniforms.time.value = elapsed;
    }

    // Keskin gölgeler için ana ışığı oyuncuya yakın tut
    const focusX = state.mode === 'title' ? 0 : state.playerPos.x;
    const focusZ = state.mode === 'title' ? -6 : state.playerPos.z;
    keyLight.target.position.set(focusX, 0, focusZ);
    keyLight.position.set(
      focusX + mood.keyPos[0] * 0.72,
      mood.keyPos[1],
      focusZ + mood.keyPos[2] * 0.72
    );

    const rp = rainGeo.attributes.position.array;
    const rainAnchorX = focusX;
    const rainAnchorZ = focusZ;
    for (let i = 0; i < rainCount; i++) {
      let rx = rainDrops[i * 3] + rainWindX * dt * 18;
      let ry = rainDrops[i * 3 + 1] - dt * 20.5;
      let rz = rainDrops[i * 3 + 2] + rainWindZ * dt * 18;
      if (ry < 0 || Math.abs(rx - rainAnchorX) > 32 || Math.abs(rz - rainAnchorZ) > 32) {
        rx = rainAnchorX + (Math.random() - 0.5) * 58;
        ry = 18 + Math.random() * 9;
        rz = rainAnchorZ + (Math.random() - 0.5) * 58;
      }
      rainDrops[i * 3] = rx;
      rainDrops[i * 3 + 1] = ry;
      rainDrops[i * 3 + 2] = rz;
      const idx = i * 6;
      rp[idx] = rx;
      rp[idx + 1] = ry;
      rp[idx + 2] = rz;
      rp[idx + 3] = rx + rainWindX;
      rp[idx + 4] = ry - rainLen;
      rp[idx + 5] = rz + rainWindZ;
    }
    rainGeo.attributes.position.needsUpdate = true;

    // Başlangıç ekranında ıslak tramvay caddesi boyunca sinematik kamera süzülüşü
    if (state.mode === 'title') {
      const sway = Math.sin(elapsed * 0.14);
      const dollyZ = -26 + Math.sin(elapsed * 0.09) * 14;
      camera.position.set(
        sway * 7.5 + 1.2,
        2.85 + Math.sin(elapsed * 0.27) * 0.55,
        dollyZ
      );
      camera.lookAt(sway * 1.4, 2.35, dollyZ + 22);
      camera.rotation.z = Math.sin(elapsed * 0.11) * 0.012;
    }

    if (state.hitstop > 0) {
      state.hitstop -= dt;
    } else if (state.mode === 'playing') {
      // Aranma seviyesi yavaşça düşer
      if (state.wanted > 0) {
        state.wantedDecay -= dt;
        if (state.wantedDecay <= 0) {
          state.wanted = Math.max(0, state.wanted - 1);
          state.wantedDecay = 16;
        }
      }

      // Akan trafik araçları & polis çakar animasyonu
      for (const v of vehicles) {
        if (v.traffic && !v.occupied) {
          if (v.axis === 'z') {
            v.group.position.z += v.dir * v.cruise * dt;
            if (v.group.position.z > v.max) v.group.position.z = v.min;
            if (v.group.position.z < v.min) v.group.position.z = v.max;
          } else if (v.axis === 'x') {
            v.group.position.x += v.dir * v.cruise * dt;
            if (v.group.position.x > v.max) v.group.position.x = v.min;
            if (v.group.position.x < v.min) v.group.position.x = v.max;
          }
          const spin = v.cruise * dt * 2.2;
          v.wheels.forEach((w) => {
            w.group.rotation.x += w.mirrorX ? -spin : spin;
            w.group.rotation.y = w.mirrorX ? Math.PI : 0;
          });
        }

        if (v.preset.isPolice && v.policeRedLight && v.policeBlueLight) {
          const flash = v.sirenOn || state.wanted > 0;
          if (flash) {
            const redOn = Math.sin(elapsed * 14) > 0;
            v.policeRedLight.intensity = redOn ? 18 : 0;
            v.policeBlueLight.intensity = redOn ? 0 : 18;
            v.policeRedMat.emissiveIntensity = redOn ? 2.1 : 0.2;
            v.policeBlueMat.emissiveIntensity = redOn ? 0.2 : 2.1;
          } else {
            v.policeRedLight.intensity = 0;
            v.policeBlueLight.intensity = 0;
            v.policeRedMat.emissiveIntensity = 0.25;
            v.policeBlueMat.emissiveIntensity = 0.25;
          }
        }
      }

      // Oyuncu: Araçta mı yoksa yaya mı?
      if (state.inVehicle) {
        const car = state.inVehicle;
        const fwd = (keys.has('KeyW') || keys.has('ArrowUp') ? 1 : 0) - (keys.has('KeyS') || keys.has('ArrowDown') ? 1 : 0);
        const turn = (keys.has('KeyA') || keys.has('ArrowLeft') ? 1 : 0) - (keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0);
        const handbrake = keys.has('Space');

        if (fwd > 0) car.speed += car.preset.accel * dt;
        else if (fwd < 0) car.speed -= car.preset.accel * 0.72 * dt;
        else car.speed *= Math.exp(-2.2 * dt);

        if (handbrake) {
          car.speed *= Math.exp(-3.4 * dt);
          if (Math.abs(car.speed) > 9) {
            missions.unlockAchievement('a04');
            spawnBurst(car.group.position.x, 0.25, car.group.position.z, 0x8f949a, 1);
          }
        }

        car.speed = THREE.MathUtils.clamp(car.speed, -10, car.preset.maxSpeed);

        const steerRate = car.preset.handling * (handbrake ? 1.48 : 1.0);
        if (Math.abs(car.speed) > 0.4) {
          car.yaw += turn * steerRate * Math.sign(car.speed) * Math.min(1, Math.abs(car.speed) / 6) * dt;
        }

        car.steerAngle = THREE.MathUtils.damp(car.steerAngle, turn * 0.48, 12, dt);
        car.group.position.x += Math.sin(car.yaw) * car.speed * dt;
        car.group.position.z += Math.cos(car.yaw) * car.speed * dt;
        resolveWorldBounds(car.group.position, 1.85);
        car.group.rotation.y = car.yaw;
        car.frontGlow.intensity = 16;

        const wheelSpin = car.speed * dt * 2.5;
        car.wheels.forEach((w) => {
          w.group.rotation.x += w.mirrorX ? -wheelSpin : wheelSpin;
          const baseYaw = w.mirrorX ? Math.PI : 0;
          w.group.rotation.y = baseYaw + (w.isFront ? car.steerAngle : 0);
        });

        state.playerPos.copy(car.group.position);
        state.playerYaw = car.yaw;

        // Araç ile NPC çarpışması -> GERÇEK RAGDOLL FIRLATMA!
        if (Math.abs(car.speed) > 3.2) {
          for (const n of npcs) {
            if (n.knockedDown) continue;
            const d = Math.hypot(n.rig.group.position.x - car.group.position.x, n.rig.group.position.z - car.group.position.z);
            if (d < 2.25) {
              const spd = Math.abs(car.speed);
              const fwdX = Math.sin(car.yaw) * Math.sign(car.speed);
              const fwdZ = Math.cos(car.yaw) * Math.sign(car.speed);
              spawnBurst(n.rig.group.position.x, 1.1, n.rig.group.position.z, 0xd4524a, 10);
              knockOutNpc(n, { x: fwdX * (spd * 1.15), y: 4.5 + spd * 0.35, z: fwdZ * (spd * 1.15) }, 1.4);
              audio.playPunch(true);
              state.shake = Math.max(state.shake, 0.32);
            }
          }
        }

        // Yumuşak takip kamerası (virajda hafif yatma & hız FOV efekti)
        state.camYaw = THREE.MathUtils.damp(state.camYaw, car.yaw + Math.PI, 4.5, dt);
        const dist = 7.6 + Math.min(3.0, Math.abs(car.speed) * 0.085);
        _camTarget.set(
          car.group.position.x + Math.sin(state.camYaw) * dist,
          3.25 + state.shake,
          car.group.position.z + Math.cos(state.camYaw) * dist
        );
        camera.position.lerp(_camTarget, 1 - Math.exp(-8 * dt));
        _lookTarget.set(car.group.position.x, 1.25, car.group.position.z);
        camera.lookAt(_lookTarget);
        const targetBank = -turn * Math.min(1, Math.abs(car.speed) / 14) * (handbrake ? 0.055 : 0.03);
        state.camBank = THREE.MathUtils.damp(state.camBank, targetBank, 6.5, dt);
        camera.rotation.z += state.camBank;
        camera.fov = THREE.MathUtils.damp(camera.fov, 58 + Math.min(11, Math.abs(car.speed) * 0.3), 6, dt);
        camera.updateProjectionMatrix();

        audio.updateContinuous(dt, {
          inVehicle: true,
          speedAbs: Math.abs(car.speed),
          drifting: handbrake,
          wantedLevel: state.wanted,
          isPoliceCar: car.preset.isPolice && car.sirenOn,
        });
      } else if (state.playerRagdoll) {
        // Oyuncu Ragdoll modu ([K])
        const entry = getPlayerEntry();
        state.playerRagdollTimer -= dt;
        stepRagdoll(state.playerRagdoll, dt, world.colliders, world.getGroundHeight);
        applyRagdollToRig(state.playerRagdoll, entry.rig);
        state.playerPos.set(state.playerRagdoll.p.pelvis.x, Math.max(0, state.playerRagdoll.p.pelvis.y - 0.5), state.playerRagdoll.p.pelvis.z);
        if (state.playerRagdollTimer <= 0) {
          entry.rig.standUp();
          state.playerPos.y = world.getGroundHeight(state.playerPos.x, state.playerPos.z, state.playerPos.y + 0.5);
          state.playerRagdoll = null;
        }
        const dist = 5.8;
        _camTarget.set(
          state.playerPos.x + Math.sin(state.camYaw) * Math.cos(state.camPitch) * dist,
          state.playerPos.y + 1.85 + Math.sin(state.camPitch) * dist,
          state.playerPos.z + Math.cos(state.camYaw) * Math.cos(state.camPitch) * dist
        );
        camera.position.lerp(_camTarget, 1 - Math.exp(-8 * dt));
        camera.lookAt(state.playerPos.x, state.playerPos.y + 0.9, state.playerPos.z);
      } else {
        // Yaya + Watch Dogs 2 Parkur hareketi
        const entry = getPlayerEntry();
        let moveSpeed = 0;

        if (state.parkour) {
          const pk = state.parkour;
          pk.t += dt;
          pk.progress = Math.min(1, pk.t / pk.dur);
          const e = pk.type === 'roll' ? pk.progress : 1 - Math.pow(1 - pk.progress, 2);
          state.playerPos.x = THREE.MathUtils.lerp(pk.startX, pk.endX, e);
          state.playerPos.z = THREE.MathUtils.lerp(pk.startZ, pk.endZ, e);
          if (pk.type === 'vault' || pk.type === 'mantle' || pk.type === 'dropkick') {
            const arc = Math.sin(pk.progress * Math.PI);
            const baseY = THREE.MathUtils.lerp(pk.startY, pk.endY, pk.progress);
            state.playerPos.y = Math.max(baseY, THREE.MathUtils.lerp(baseY, pk.peakY, arc));
          } else {
            state.playerPos.y = world.getGroundHeight(state.playerPos.x, state.playerPos.z, state.playerPos.y + 0.5);
          }
          resolveWorldBounds(state.playerPos, 0.45, state.playerPos.y + 0.6);

          if (pk.type === 'dropkick' && !pk.hitDone && pk.progress > 0.42) {
            pk.hitDone = true;
            performPunch(true);
          }
          if (pk.progress >= 1) {
            state.parkour = null;
            state.velY = 0;
            state.grounded = true;
          }
          moveSpeed = 7.5;
        } else {
          const moveF = (keys.has('KeyW') || keys.has('ArrowUp') ? 1 : 0) - (keys.has('KeyS') || keys.has('ArrowDown') ? 1 : 0);
          const moveR = (keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0) - (keys.has('KeyA') || keys.has('ArrowLeft') ? 1 : 0);
          const sprint = keys.has('ShiftLeft') || keys.has('ShiftRight');

          _v1.set(0, 0, 0);
          if (moveF !== 0 || moveR !== 0) {
            const camForwardX = -Math.sin(state.camYaw);
            const camForwardZ = -Math.cos(state.camYaw);
            const camRightX = Math.cos(state.camYaw);
            const camRightZ = -Math.sin(state.camYaw);
            _v1.set(camForwardX * moveF + camRightX * moveR, 0, camForwardZ * moveF + camRightZ * moveR).normalize();
          }

          const speedMax = state.crouching
            ? entry.cfg.speed * 0.55
            : sprint
            ? entry.cfg.speed * 1.56
            : entry.cfg.speed;
          moveSpeed = _v1.length() > 0 ? speedMax : 0;

          if (moveSpeed > 0) {
            state.playerPos.x += _v1.x * moveSpeed * dt;
            state.playerPos.z += _v1.z * moveSpeed * dt;
            resolveWorldBounds(state.playerPos, 0.5, state.playerPos.y);

            const targetYaw = Math.atan2(_v1.x, _v1.z);
            let diff = targetYaw - state.playerYaw;
            while (diff > Math.PI) diff -= Math.PI * 2;
            while (diff < -Math.PI) diff += Math.PI * 2;
            state.playerYaw += diff * (1 - Math.exp(-12 * dt));

            if (state.grounded) {
              state.stepTimer -= dt;
              if (state.stepTimer <= 0) {
                audio.playFootstep(state.crouching);
                state.stepTimer = sprint ? 0.25 : state.crouching ? 0.52 : 0.38;
              }
            }
          }

          // Dikey fizik + coyote time + düşüşte otomatik Watch Dogs takla (roll)!
          const floorY = world.getGroundHeight(state.playerPos.x, state.playerPos.z, state.playerPos.y + 0.35);
          state.coyote = state.grounded ? 0.12 : Math.max(0, state.coyote - dt);
          if (state.jumpBuffer > 0) state.jumpBuffer = Math.max(0, state.jumpBuffer - dt);

          if (!state.grounded || state.playerPos.y > floorY + 0.04) {
            state.velY -= 21.5 * dt;
            state.playerPos.y += state.velY * dt;
            if (state.playerPos.y > state.peakAirY) state.peakAirY = state.playerPos.y;
            if (state.playerPos.y <= floorY) {
              const dropH = state.peakAirY - floorY;
              state.playerPos.y = floorY;
              state.velY = 0;
              state.grounded = true;
              state.peakAirY = floorY;
              if (dropH > 1.85) {
                // Yüksekten atlama -> takla atarak yumuşak iniş!
                const fx = Math.sin(state.playerYaw);
                const fz = Math.cos(state.playerYaw);
                state.parkour = {
                  type: 'roll',
                  t: 0,
                  dur: 0.44,
                  startX: state.playerPos.x,
                  startY: floorY,
                  startZ: state.playerPos.z,
                  endX: state.playerPos.x + fx * 2.2,
                  endY: floorY,
                  endZ: state.playerPos.z + fz * 2.2,
                  peakY: floorY,
                  progress: 0,
                };
                spawnBurst(state.playerPos.x, floorY + 0.2, state.playerPos.z, 0xbab4a8, 7);
              }
            } else {
              state.grounded = false;
            }
          } else {
            state.playerPos.y = floorY;
            state.velY = 0;
            state.peakAirY = floorY;
            state.grounded = true;
          }
        }

        entry.rig.group.position.copy(state.playerPos);
        entry.rig.group.rotation.y = state.playerYaw;
        entry.rig.update(dt, {
          speed: moveSpeed,
          crouching: state.crouching,
          parkour: state.parkour,
          airborne: !state.grounded && !state.parkour,
          time: elapsed,
        });

        // Üçüncü şahıs yumuşak kamera
        const dist = 5.4;
        _camTarget.set(
          state.playerPos.x + Math.sin(state.camYaw) * Math.cos(state.camPitch) * dist,
          state.playerPos.y + 1.55 + Math.sin(state.camPitch) * dist + state.shake,
          state.playerPos.z + Math.cos(state.camYaw) * Math.cos(state.camPitch) * dist
        );
        camera.position.lerp(_camTarget, 1 - Math.exp(-10 * dt));
        _lookTarget.set(state.playerPos.x, state.playerPos.y + (state.crouching ? 1.0 : 1.38), state.playerPos.z);
        camera.lookAt(_lookTarget);
        state.camBank = THREE.MathUtils.damp(state.camBank, 0, 8, dt);
        camera.rotation.z += state.camBank;
        camera.fov = THREE.MathUtils.damp(camera.fov, 58, 6, dt);
        camera.updateProjectionMatrix();

        audio.updateContinuous(dt, {
          inVehicle: false,
          speedAbs: 0,
          drifting: false,
          wantedLevel: state.wanted,
          isPoliceCar: false,
        });
      }

      // NPC yapay zeka & 11 eklemli fiziksel ragdoll motoru (>= 48 sn yerde kalır!)
      for (const n of npcs) {
        if (n.knockedDown) {
          n.ragdollTimer -= dt;
          if (n.rig.ragdollState) {
            if (!n.rig.ragdollState.sleeping) {
              stepRagdoll(n.rig.ragdollState, dt, world.colliders, world.getGroundHeight);
            }
            applyRagdollToRig(n.rig.ragdollState, n.rig);
          }
          n.rig.update(dt, { speed: 0, time: elapsed });
          if (n.ragdollTimer <= 0) {
            n.knockedDown = false;
            n.hp = 100;
            n.rig.standUp();
            n.rig.group.position.y = world.getGroundHeight(n.rig.group.position.x, n.rig.group.position.z, 0.5);
          }
          continue;
        }
        if (n.patrol) {
          n.rig.group.position.z += n.dir * n.speed * dt;
          if (n.rig.group.position.z > n.max) n.dir = -1;
          if (n.rig.group.position.z < n.min) n.dir = 1;
          n.rig.group.rotation.y = n.dir > 0 ? 0 : Math.PI;
          n.rig.group.position.y = world.getGroundHeight(n.rig.group.position.x, n.rig.group.position.z, 0.5);
          n.rig.update(dt, { speed: n.speed, prop: n.prop, time: elapsed });
        } else {
          n.rig.group.position.y = world.getGroundHeight(n.rig.group.position.x, n.rig.group.position.z, 0.5);
          n.rig.update(dt, { speed: 0, prop: n.prop, time: elapsed });
        }
      }

      // Otomatik kesintisiz bölge algılama (Esc basmadan köprüden Yalova'ya geç!)
      const nextZone =
        state.playerPos.x < 76
          ? 'kadikoy'
          : state.playerPos.x <= 184
          ? 'otoyol'
          : 'yalova';
      if (nextZone !== state.zoneId) {
        state.zoneId = nextZone;
        showToast(ZONES[nextZone].name);
        if (nextZone === 'yalova' && missions.activeMissionId === 'm1_05') {
          missions.completeActive();
        }
      }
    }

    // Darbe sarsıntısı & partikül güncelleme
    state.shake = Math.max(0, state.shake - dt * 1.4);
    for (const p of burstPool) {
      if (p.life <= 0) continue;
      p.life -= dt;
      p.vel.y -= 11 * dt;
      p.mesh.position.addScaledVector(p.vel, dt);
      if (p.life <= 0) p.mesh.visible = false;
    }

    // Görev işareti (tek harita — doğrudan gerçek koordinatta!)
    const active = missions.getActiveMission();
    if (active && active.pos) {
      missionMarker.visible = true;
      missionMarker.position.set(active.pos[0], 0, active.pos[2]);
      ringMesh.rotation.z = elapsed * 1.4;
      ringMesh.scale.setScalar(0.95 + Math.sin(elapsed * 3.5) * 0.08);
    } else {
      missionMarker.visible = false;
    }

    // HUD & Minimap güncellemesi (throttled ~12 Hz)
    hudTick += dt;
    if (state.mode === 'playing' && hudTick >= 0.08) {
      hudTick = 0;
      elCash.textContent = formatTL(state.cash);
      const maxH = getPlayerEntry().cfg.maxHealth;
      elHealthBar.style.width = `${Math.max(0, Math.min(100, (state.health / maxH) * 100))}%`;
      Array.from(elStars.children).forEach((s, i) => {
        s.classList.toggle('active', i < state.wanted);
      });

      if (active) {
        elMissionKicker.textContent = `${active.chapter ? `Bölüm ${active.chapter}` : 'Yan Görev'} · ${ZONES[state.zoneId].name}`;
        elMissionTitle.textContent = active.title;
        elMissionObj.textContent = active.objective;
      } else {
        elMissionKicker.textContent = `Serbest Dünya · ${ZONES[state.zoneId].name}`;
        elMissionTitle.textContent = 'Serbest Dolaşım';
        elMissionObj.textContent = 'Menüden (Esc) 90 görevden birini seç veya sokağı keşfet.';
      }

      const ctx = findNearbyContext();
      if (ctx) {
        elPrompt.textContent = ctx.label;
        elPrompt.classList.remove('hidden');
      } else {
        elPrompt.classList.add('hidden');
      }

      if (state.inVehicle) {
        elSpeedo.classList.remove('hidden');
        elSpeedoVal.textContent = Math.round(Math.abs(state.inVehicle.speed) * 3.6);
        elSpeedoCar.textContent = `${state.inVehicle.preset.label} · ${state.inVehicle.plate}`;
      } else {
        elSpeedo.classList.add('hidden');
      }

      renderMinimap(elMinimap, {
        zoneId: state.zoneId,
        playerPos: state.playerPos,
        playerYaw: state.playerYaw,
        colliders: world.colliders,
        vehicles,
        npcs,
        activeMission: active,
      });
    }

    renderer.render(scene, camera);
    if (isSoftwareGl) {
      afterDraw(() => tick(performance.now()));
    } else {
      frameId = requestAnimationFrame(tick);
    }
  }

  frameId = requestAnimationFrame(tick);

  window.addEventListener('beforeunload', () => {
    cancelAnimationFrame(frameId);
    clearTimeout(frameId);
    audio.dispose();
    renderer.dispose();
  });
}

boot().catch((err) => {
  console.error('Oyun başlatma hatası:', err);
  if (elToasts) {
    const div = document.createElement('div');
    div.className = 'toast';
    div.textContent = `Başlatma hatası: ${err?.message || err}`;
    elToasts.appendChild(div);
  }
});
