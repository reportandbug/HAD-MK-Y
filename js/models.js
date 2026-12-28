/**
 * Ultra-Detaylı İnsan & NPC Karakter Sistemi
 * - Kumaş dokusu (fabric bump), cilt yüz haritası, katmanlı İstanbul sokak kıyafetleri
 *   (hoodie, bomber, trençkot + atkı, takım elbise + kravat, taktik POLİS yeleği, kurye çantası)
 * - İki eklemli kollar (üst kol + dirsek/ön kol) ve iki eklemli bacaklar (uyluk + diz)
 * - Göz kırpma, baş bakınma, elde telefon / karton kahve bardağı / çanta aksesuarları
 * - Watch Dogs 2 tarzı parkur pozları (vault, mantle, roll, jump, dropkick)
 * - Gerçek 11 eklemli fiziksel ragdoll bağlantısı (ragdoll.js) + >=48 sn yerde kalma
 * - public/models/ altındaki GLB dosyaları konulduğunda otomatik yüklenir (sıfır 404 spam)
 */

import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { ASSET_PATHS } from './config.js';

const gltfLoader = new GLTFLoader();
const modelCache = new Map();
const missingModels = new Set();

const MIXAMO_BONE_KEYS = [
  'Hips', 'Spine', 'Spine1', 'Spine2', 'Neck', 'Head',
  'LeftShoulder', 'LeftArm', 'LeftForeArm', 'LeftHand',
  'RightShoulder', 'RightArm', 'RightForeArm', 'RightHand',
  'LeftUpLeg', 'LeftLeg', 'LeftFoot',
  'RightUpLeg', 'RightLeg', 'RightFoot',
];

function extractMixamoBones(root) {
  const bones = {};
  root.traverse((obj) => {
    if (!obj || !obj.name) return;
    const clean = obj.name.replace(/^mixamorig:?/i, '').replace(/[\s_]/g, '');
    for (const key of MIXAMO_BONE_KEYS) {
      if (clean.toLowerCase() === key.toLowerCase()) {
        bones[key] = obj;
        break;
      }
    }
  });
  return bones;
}

export async function probeAndLoadGLB(filename) {
  if (!filename || missingModels.has(filename)) return null;
  if (modelCache.has(filename)) return modelCache.get(filename);

  const url = `${ASSET_PATHS.modelsDir}${filename}`;
  const promise = (async () => {
    try {
      const head = await fetch(url, { method: 'HEAD' });
      const ct = head.headers.get('content-type') || '';
      if (!head.ok || ct.includes('text/html')) {
        missingModels.add(filename);
        return null;
      }
      return await new Promise((resolve) => {
        gltfLoader.load(
          url,
          (gltf) => resolve(gltf),
          undefined,
          () => {
            missingModels.add(filename);
            resolve(null);
          }
        );
      });
    } catch {
      missingModels.add(filename);
      return null;
    }
  })();

  modelCache.set(filename, promise);
  return promise;
}

// ============================================================================
// Önbellekli prosedürel kumaş & polis yeleği & yüz detay dokuları (hafif 256px)
// ============================================================================
let _cachedTex = null;
function getCharTextures() {
  if (_cachedTex) return _cachedTex;

  // Kumaş dokusu (bumpMap — düz plastik görünümü kırar!)
  const fCanvas = document.createElement('canvas');
  fCanvas.width = 128;
  fCanvas.height = 128;
  const fCtx = fCanvas.getContext('2d');
  fCtx.fillStyle = '#808080';
  fCtx.fillRect(0, 0, 128, 128);
  for (let y = 0; y < 128; y += 2) {
    for (let x = 0; x < 128; x += 2) {
      const weave = ((x + y) % 4 === 0 ? 18 : -14) + (Math.random() - 0.5) * 26;
      const v = Math.max(0, Math.min(255, Math.round(128 + weave)));
      fCtx.fillStyle = `rgb(${v},${v},${v})`;
      fCtx.fillRect(x, y, 2, 2);
    }
  }
  const fabricBump = new THREE.CanvasTexture(fCanvas);
  fabricBump.wrapS = THREE.RepeatWrapping;
  fabricBump.wrapT = THREE.RepeatWrapping;
  fabricBump.repeat.set(3, 3);

  // Polis sırt/göğüs reflektör şeridi dokusu
  const pCanvas = document.createElement('canvas');
  pCanvas.width = 256;
  pCanvas.height = 128;
  const pCtx = pCanvas.getContext('2d');
  pCtx.fillStyle = '#192a44';
  pCtx.fillRect(0, 0, 256, 128);
  pCtx.fillStyle = '#d4d8dc';
  pCtx.fillRect(0, 42, 256, 28);
  pCtx.fillStyle = '#0e192a';
  pCtx.font = 'bold 28px Arial, sans-serif';
  pCtx.textAlign = 'center';
  pCtx.textBaseline = 'middle';
  pCtx.fillText('POLİS', 128, 57);
  const policeVestMap = new THREE.CanvasTexture(pCanvas);
  policeVestMap.colorSpace = THREE.SRGBColorSpace;

  // Kurye logo şeridi
  const cCanvas = document.createElement('canvas');
  cCanvas.width = 256;
  cCanvas.height = 128;
  const cCtx = cCanvas.getContext('2d');
  cCtx.fillStyle = '#c46422';
  cCtx.fillRect(0, 0, 256, 128);
  cCtx.fillStyle = '#e5d8c2';
  cCtx.fillRect(0, 86, 256, 14);
  cCtx.fillStyle = '#fff5e4';
  cCtx.font = 'bold 34px Arial, sans-serif';
  cCtx.textAlign = 'center';
  cCtx.fillText('JET', 128, 54);
  cCtx.font = 'bold 16px Arial, sans-serif';
  cCtx.fillText('KADIKÖY KURYE', 128, 76);
  const courierPackMap = new THREE.CanvasTexture(cCanvas);
  courierPackMap.colorSpace = THREE.SRGBColorSpace;

  // Yüz gölgeleme/detay dokusu (göz altı, yanak sıcaklığı, dudak gölgesi)
  const skCanvas = document.createElement('canvas');
  skCanvas.width = 128;
  skCanvas.height = 128;
  const sCtx = skCanvas.getContext('2d');
  sCtx.fillStyle = '#ffffff';
  sCtx.fillRect(0, 0, 128, 128);
  // Hafif sıcak yanak ve burun üstü tonu
  const cheekL = sCtx.createRadialGradient(42, 72, 2, 42, 72, 22);
  cheekL.addColorStop(0, 'rgba(205, 110, 95, 0.28)');
  cheekL.addColorStop(1, 'rgba(255, 255, 255, 0)');
  sCtx.fillStyle = cheekL;
  sCtx.fillRect(0, 0, 128, 128);
  const cheekR = sCtx.createRadialGradient(86, 72, 2, 86, 72, 22);
  cheekR.addColorStop(0, 'rgba(205, 110, 95, 0.28)');
  cheekR.addColorStop(1, 'rgba(255, 255, 255, 0)');
  sCtx.fillStyle = cheekR;
  sCtx.fillRect(0, 0, 128, 128);
  const skinFaceMap = new THREE.CanvasTexture(skCanvas);
  skinFaceMap.colorSpace = THREE.SRGBColorSpace;

  _cachedTex = { fabricBump, policeVestMap, courierPackMap, skinFaceMap };
  return _cachedTex;
}

/**
 * Yumuşak anatomik, yüksek detaylı insan figürü
 * (İki eklemli kol/bacak, kumaş bump, yüz ifadesi, göz kırpma, katmanlı kıyafetler)
 */
function buildProceduralHumanoid(cfg, contactShadowMap) {
  const tex = getCharTextures();
  const root = new THREE.Group();
  const hScale = cfg.heightScale || 1;
  const sScale = cfg.shoulderScale || 1;
  const outfit = cfg.outfit || (cfg.archetype === 'police' ? 'police' : cfg.archetype === 'courier' ? 'courier' : 'bomber');
  const hairStyle = cfg.hairStyle || 'messy';

  // Yumuşak temas gölgesi
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(0.98, 0.98),
    new THREE.MeshBasicMaterial({
      map: contactShadowMap,
      transparent: true,
      opacity: 0.58,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.025;
  root.add(shadow);

  const hips = new THREE.Group();
  hips.position.y = 0.93 * hScale;
  hips.name = 'Hips';
  root.add(hips);

  // Kumaş & ten materyalleri (ten ve beyaz kıyafet mat -> asla parlamaz!)
  const skinMat = new THREE.MeshStandardMaterial({
    color: cfg.skin ?? 0xc49876,
    map: tex.skinFaceMap,
    roughness: 0.78,
    metalness: 0.0,
  });
  const jacketMat = new THREE.MeshStandardMaterial({
    color: cfg.jacket ?? 0x26292e,
    bumpMap: tex.fabricBump,
    bumpScale: 0.015,
    roughness: outfit === 'bomber' ? 0.58 : 0.78,
    metalness: outfit === 'bomber' ? 0.12 : 0.03,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: cfg.accentColor ?? 0x6b3a2e,
    bumpMap: tex.fabricBump,
    bumpScale: 0.012,
    roughness: 0.85,
  });
  const shirtMat = new THREE.MeshStandardMaterial({
    color: cfg.shirt ?? 0xb8b2a7,
    bumpMap: tex.fabricBump,
    bumpScale: 0.01,
    roughness: 0.92,
  });
  const pantsMat = new THREE.MeshStandardMaterial({
    color: cfg.pants ?? 0x1d2025,
    bumpMap: tex.fabricBump,
    bumpScale: 0.018,
    roughness: 0.88,
    metalness: 0.02,
  });
  const shoeMat = new THREE.MeshStandardMaterial({
    color: cfg.shoes ?? 0x161619,
    roughness: 0.44,
    metalness: 0.12,
  });
  const soleMat = new THREE.MeshStandardMaterial({ color: 0xb2ada3, roughness: 0.92 });
  const hairMat = new THREE.MeshStandardMaterial({
    color: cfg.hair ?? 0x1a1512,
    roughness: 0.86,
  });
  const metalMat = new THREE.MeshStandardMaterial({ color: 0xc2b8a3, metalness: 0.86, roughness: 0.25 });

  // Anatomik pelvis + kemer + toka
  const pelvisGeo = new THREE.SphereGeometry(0.18, 16, 12);
  pelvisGeo.scale(1.06 * sScale, 0.62, 0.72);
  const pelvis = new THREE.Mesh(pelvisGeo, pantsMat);
  pelvis.position.y = -0.02;
  pelvis.castShadow = true;
  hips.add(pelvis);

  const belt = new THREE.Mesh(
    new THREE.TorusGeometry(0.155 * sScale, 0.024, 8, 20),
    new THREE.MeshStandardMaterial({ color: 0x141210, roughness: 0.38, metalness: 0.22 })
  );
  belt.rotation.x = Math.PI / 2;
  belt.scale.set(1.06, 0.76, 1);
  belt.position.y = 0.045;
  hips.add(belt);
  const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.045, 0.024), metalMat);
  buckle.position.set(0, 0.045, 0.132);
  hips.add(buckle);

  // Polis taktik kemer cepleri ve kılıf
  if (outfit === 'police') {
    [-0.145, 0.145].forEach((px) => {
      const pouch = new THREE.Mesh(
        new THREE.BoxGeometry(0.055, 0.095, 0.075),
        new THREE.MeshStandardMaterial({ color: 0x14171c, roughness: 0.65 })
      );
      pouch.position.set(px * sScale, 0.02, 0.02);
      hips.add(pouch);
    });
  }

  // Omurga / Lathe profilli atletik gövde
  const spine = new THREE.Group();
  spine.position.y = 0.06;
  spine.name = 'Spine';
  hips.add(spine);

  const torsoPts = [
    new THREE.Vector2(0.138 * sScale, 0.0),
    new THREE.Vector2(0.154 * sScale, 0.13 * hScale),
    new THREE.Vector2(0.184 * sScale, 0.31 * hScale),
    new THREE.Vector2(0.212 * sScale, 0.44 * hScale),
    new THREE.Vector2(0.148 * sScale, 0.51 * hScale),
    new THREE.Vector2(0.078, 0.535 * hScale),
  ];
  const torsoGeo = new THREE.LatheGeometry(torsoPts, 20);
  torsoGeo.scale(1.06, 1, 0.69);
  const torso = new THREE.Mesh(torsoGeo, jacketMat);
  torso.castShadow = true;
  torso.receiveShadow = true;
  spine.add(torso);

  // Kıyafet tipine göre üst gövde detayları
  if (outfit === 'hoodie') {
    // Kapüşon yakası + önde kanguru cebi + bağcıklar
    const hood = new THREE.Mesh(
      new THREE.TorusGeometry(0.105, 0.045, 10, 18, Math.PI * 1.4),
      jacketMat
    );
    hood.rotation.x = Math.PI * 0.42;
    hood.rotation.z = Math.PI * 0.8;
    hood.position.set(0, 0.5 * hScale, -0.055);
    spine.add(hood);
    [-0.032, 0.032].forEach((dx) => {
      const string = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.18, 6), shirtMat);
      string.position.set(dx, 0.41 * hScale, 0.138);
      spine.add(string);
    });
    const pocket = new THREE.Mesh(new THREE.BoxGeometry(0.22 * sScale, 0.11, 0.03), jacketMat);
    pocket.position.set(0, 0.13 * hScale, 0.116);
    spine.add(pocket);
  } else if (outfit === 'coat') {
    // Uzun trençkot / palto eteği + boyunda atkı!
    const skirtPts = [
      new THREE.Vector2(0.205 * sScale, -0.34 * hScale),
      new THREE.Vector2(0.185 * sScale, -0.14 * hScale),
      new THREE.Vector2(0.155 * sScale, 0.04 * hScale),
    ];
    const skirtGeo = new THREE.LatheGeometry(skirtPts, 18);
    skirtGeo.scale(1.06, 1, 0.72);
    const skirt = new THREE.Mesh(skirtGeo, jacketMat);
    skirt.castShadow = true;
    spine.add(skirt);

    const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.098, 0.036, 10, 18), accentMat);
    scarf.rotation.x = Math.PI / 2 - 0.12;
    scarf.position.set(0, 0.505 * hScale, 0.01);
    spine.add(scarf);
    const scarfEnd = new THREE.Mesh(new THREE.CapsuleGeometry(0.028, 0.22, 4, 8), accentMat);
    scarfEnd.position.set(0.055, 0.36 * hScale, 0.135);
    scarfEnd.rotation.z = -0.1;
    spine.add(scarfEnd);
  } else if (outfit === 'suit') {
    const shirtFront = new THREE.Mesh(new THREE.CapsuleGeometry(0.068, 0.28 * hScale, 6, 10), shirtMat);
    shirtFront.scale.set(1.04, 1, 0.48);
    shirtFront.position.set(0, 0.27 * hScale, 0.11);
    spine.add(shirtFront);
    const tie = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.28 * hScale, 0.016), accentMat);
    tie.position.set(0, 0.29 * hScale, 0.14);
    spine.add(tie);
    [-1, 1].forEach((side) => {
      const lapel = new THREE.Mesh(new THREE.CapsuleGeometry(0.033, 0.24 * hScale, 4, 8), jacketMat);
      lapel.position.set(side * 0.075, 0.36 * hScale, 0.122);
      lapel.rotation.z = side * -0.24;
      spine.add(lapel);
    });
  } else if (outfit === 'police') {
    // Türk POLİS taktik hücum yeleği + telsiz mandalı + apolet
    const vestMat = new THREE.MeshStandardMaterial({
      map: tex.policeVestMap,
      roughness: 0.62,
      metalness: 0.1,
    });
    const vest = new THREE.Mesh(new THREE.CylinderGeometry(0.19 * sScale, 0.175 * sScale, 0.34 * hScale, 16), vestMat);
    vest.scale.set(1.08, 1, 0.72);
    vest.position.y = 0.28 * hScale;
    vest.castShadow = true;
    spine.add(vest);
    // Omuz apoletleri
    [-0.14, 0.14].forEach((ex) => {
      const ep = new THREE.Mesh(
        new THREE.BoxGeometry(0.075, 0.022, 0.055),
        new THREE.MeshStandardMaterial({ color: 0x263f66, roughness: 0.6 })
      );
      ep.position.set(ex * sScale, 0.48 * hScale, 0);
      spine.add(ep);
    });
    // Telsiz mikrofonu
    const mic = new THREE.Mesh(
      new THREE.BoxGeometry(0.038, 0.055, 0.03),
      new THREE.MeshStandardMaterial({ color: 0x16181c, roughness: 0.5 })
    );
    mic.position.set(-0.095, 0.41 * hScale, 0.125);
    spine.add(mic);
  } else {
    // Bomber / Deri ceket fermuar + ön tişört + ribbed alt şerit
    const chestInset = new THREE.Mesh(new THREE.CapsuleGeometry(0.068, 0.28 * hScale, 6, 10), shirtMat);
    chestInset.scale.set(1.05, 1, 0.48);
    chestInset.position.set(0, 0.27 * hScale, 0.11);
    spine.add(chestInset);
    [-1, 1].forEach((side) => {
      const lapel = new THREE.Mesh(new THREE.CapsuleGeometry(0.034, 0.22 * hScale, 4, 8), jacketMat);
      lapel.position.set(side * 0.078, 0.36 * hScale, 0.12);
      lapel.rotation.z = side * -0.26;
      spine.add(lapel);
    });
    const zip = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.38 * hScale, 0.012), metalMat);
    zip.position.set(-0.048, 0.25 * hScale, 0.145);
    spine.add(zip);
    const hem = new THREE.Mesh(
      new THREE.TorusGeometry(0.142 * sScale, 0.022, 6, 18),
      new THREE.MeshStandardMaterial({ color: 0x15171a, roughness: 0.9 })
    );
    hem.rotation.x = Math.PI / 2;
    hem.scale.set(1.06, 0.72, 1);
    hem.position.y = 0.015;
    spine.add(hem);
  }

  // Kurye termos sırt çantası (reflektör + JET logo)
  if (outfit === 'courier') {
    const packGeo = new THREE.BoxGeometry(0.35, 0.39, 0.25);
    const packMat = new THREE.MeshStandardMaterial({
      map: tex.courierPackMap,
      roughness: 0.52,
      metalness: 0.08,
    });
    const pack = new THREE.Mesh(packGeo, packMat);
    pack.position.set(0, 0.27 * hScale, -0.205);
    pack.castShadow = true;
    spine.add(pack);
    [-0.12, 0.12].forEach((sx) => {
      const strap = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.36 * hScale, 0.025), new THREE.MeshStandardMaterial({ color: 0x1c1c1e, roughness: 0.8 }));
      strap.position.set(sx, 0.3 * hScale, 0.13);
      spine.add(strap);
    });
  }

  // Yaka & Boyun
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.092, 0.026, 8, 18), jacketMat);
  collar.rotation.x = Math.PI / 2 - 0.1;
  collar.position.set(0, 0.5 * hScale, -0.004);
  spine.add(collar);
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.054, 0.065, 0.115, 14), skinMat);
  neck.position.set(0, 0.558 * hScale, 0.005);
  spine.add(neck);

  // Heykelsi Baş (kafatası, elmacık/çene, dudak, burun, kulak, kaş, göz kapağı, iris, saç)
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.69 * hScale, 0.01);
  headGroup.name = 'Head';
  spine.add(headGroup);

  const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.118, 22, 16), skinMat);
  cranium.scale.set(0.9, 1.06, 0.96);
  cranium.castShadow = true;
  headGroup.add(cranium);

  const jaw = new THREE.Mesh(new THREE.SphereGeometry(0.088, 16, 12), skinMat);
  jaw.scale.set(0.92, 0.82, 0.94);
  jaw.position.set(0, -0.064, 0.028);
  headGroup.add(jaw);

  // Dudak çizgisi
  const mouth = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.009, 0.032, 3, 6),
    new THREE.MeshStandardMaterial({ color: 0x8f524a, roughness: 0.72 })
  );
  mouth.rotation.z = Math.PI / 2;
  mouth.scale.set(0.65, 1, 0.6);
  mouth.position.set(0, -0.048, 0.104);
  headGroup.add(mouth);

  const nose = new THREE.Mesh(new THREE.CapsuleGeometry(0.0155, 0.03, 4, 8), skinMat);
  nose.position.set(0, -0.003, 0.115);
  nose.rotation.x = -0.25;
  headGroup.add(nose);

  [-1, 1].forEach((side) => {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.025, 10, 8), skinMat);
    ear.scale.set(0.44, 0.95, 0.68);
    ear.position.set(side * 0.105, -0.005, -0.005);
    headGroup.add(ear);
  });

  // Gözler + göz kapakları (canlı kırpma!) + kaşlar
  const eyeWhiteMat = new THREE.MeshBasicMaterial({ color: 0xe3ddd2 });
  const irisColor = cfg.irisColor ?? 0x261d17;
  const irisMat = new THREE.MeshBasicMaterial({ color: irisColor });
  const eyelids = [];
  [-0.039, 0.039].forEach((ex) => {
    const sclera = new THREE.Mesh(new THREE.SphereGeometry(0.016, 10, 8), eyeWhiteMat);
    sclera.scale.set(1.1, 0.76, 0.62);
    sclera.position.set(ex, 0.02, 0.101);
    headGroup.add(sclera);

    const iris = new THREE.Mesh(new THREE.SphereGeometry(0.009, 8, 8), irisMat);
    iris.position.set(ex, 0.02, 0.111);
    headGroup.add(iris);

    const lid = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.004, 0.016), skinMat);
    lid.position.set(ex, 0.032, 0.11);
    headGroup.add(lid);
    eyelids.push(lid);

    const brow = new THREE.Mesh(new THREE.CapsuleGeometry(0.007, 0.03, 3, 6), hairMat);
    brow.rotation.z = Math.PI / 2 + (ex < 0 ? -0.09 : 0.09);
    brow.position.set(ex, 0.045, 0.104);
    headGroup.add(brow);
  });

  // Karakter/NPC yüz aksesuarları
  if (cfg.id === 'mudur' || cfg.glasses) {
    const frameMat = new THREE.MeshStandardMaterial({ color: 0x161618, metalness: 0.7, roughness: 0.22 });
    const glassM = new THREE.MeshPhysicalMaterial({ color: 0x101318, metalness: 0.5, roughness: 0.08, clearcoat: 1 });
    [-0.04, 0.04].forEach((gx) => {
      const lens = new THREE.Mesh(new THREE.BoxGeometry(0.056, 0.034, 0.014), glassM);
      lens.position.set(gx, 0.022, 0.116);
      headGroup.add(lens);
    });
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.008, 0.014), frameMat);
    bridge.position.set(0, 0.026, 0.117);
    headGroup.add(bridge);
  }
  if (cfg.id === 'gaddar' || cfg.beard) {
    const beard = new THREE.Mesh(
      new THREE.SphereGeometry(0.089, 14, 10, 0, Math.PI * 2, Math.PI * 0.46, Math.PI * 0.52),
      hairMat
    );
    beard.scale.set(0.95, 0.85, 0.96);
    beard.position.set(0, -0.06, 0.032);
    headGroup.add(beard);
  }
  if (cfg.mustache) {
    const st = new THREE.Mesh(new THREE.CapsuleGeometry(0.011, 0.048, 4, 6), hairMat);
    st.rotation.z = Math.PI / 2;
    st.position.set(0, -0.03, 0.11);
    headGroup.add(st);
  }

  // Saç stilleri (bere / kep / at kuyruğu / fade / dağınık / polis şapkası)
  if (cfg.archetype === 'police') {
    const capCrown = new THREE.Mesh(
      new THREE.CylinderGeometry(0.132, 0.122, 0.072, 18),
      new THREE.MeshStandardMaterial({ color: 0x1b2b44, roughness: 0.7 })
    );
    capCrown.position.y = 0.12;
    const visor = new THREE.Mesh(
      new THREE.CylinderGeometry(0.118, 0.125, 0.016, 14, 1, false, -Math.PI * 0.35, Math.PI * 0.7),
      new THREE.MeshStandardMaterial({ color: 0x101824, roughness: 0.25 })
    );
    visor.position.set(0, 0.088, 0.046);
    const badge = new THREE.Mesh(new THREE.CircleGeometry(0.026, 10), metalMat);
    badge.position.set(0, 0.125, 0.128);
    headGroup.add(capCrown, visor, badge);
  } else if (hairStyle === 'beanie') {
    const beanieMat = new THREE.MeshStandardMaterial({
      color: cfg.beanieColor ?? 0x3b2c2a,
      bumpMap: tex.fabricBump,
      bumpScale: 0.025,
      roughness: 0.94,
    });
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(0.126, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.58),
      beanieMat
    );
    dome.scale.set(0.94, 1.08, 1.0);
    dome.position.y = 0.022;
    const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.112, 0.026, 8, 20), beanieMat);
    cuff.rotation.x = Math.PI / 2;
    cuff.position.y = 0.045;
    headGroup.add(dome, cuff);
  } else if (hairStyle === 'cap') {
    const capM = new THREE.MeshStandardMaterial({ color: cfg.beanieColor ?? 0x22262e, roughness: 0.8 });
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(0.124, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.52),
      capM
    );
    dome.scale.set(0.93, 1.02, 0.98);
    dome.position.y = 0.026;
    const bill = new THREE.Mesh(
      new THREE.CylinderGeometry(0.115, 0.122, 0.015, 14, 1, false, -Math.PI * 0.36, Math.PI * 0.72),
      capM
    );
    bill.position.set(0, 0.045, 0.048);
    headGroup.add(dome, bill);
  } else {
    const hairCap = new THREE.Mesh(
      new THREE.SphereGeometry(0.123, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.58),
      hairMat
    );
    hairCap.scale.set(0.92, 1.06, 0.98);
    hairCap.position.set(0, 0.016, -0.01);
    headGroup.add(hairCap);

    if (hairStyle === 'ponytail') {
      const bun = new THREE.Mesh(new THREE.CapsuleGeometry(0.036, 0.14, 5, 8), hairMat);
      bun.position.set(0, -0.01, -0.145);
      bun.rotation.x = -0.5;
      headGroup.add(bun);
    } else if (hairStyle === 'messy' || hairStyle === 'slick') {
      [-0.046, 0, 0.046].forEach((hx, hi) => {
        const tuft = new THREE.Mesh(new THREE.CapsuleGeometry(0.031, 0.052, 4, 8), hairMat);
        tuft.position.set(hx, 0.11, 0.048 - Math.abs(hi - 1) * 0.014);
        tuft.rotation.x = hairStyle === 'slick' ? 0.38 : 0.74;
        tuft.rotation.z = hx * -2.2;
        headGroup.add(tuft);
      });
    }
  }

  // İKİ EKLEMLİ KOLLAR (üst kol -> dirsek/ön kol -> el + opsiyonel sokak aksesuarı)
  function makeArm(side) {
    const armPivot = new THREE.Group();
    armPivot.position.set(side * 0.236 * sScale, 0.44 * hScale, 0);
    armPivot.name = side < 0 ? 'LeftArm' : 'RightArm';
    spine.add(armPivot);

    const shoulder = new THREE.Mesh(new THREE.SphereGeometry(0.068, 12, 10), jacketMat);
    shoulder.castShadow = true;
    armPivot.add(shoulder);

    const upper = new THREE.Mesh(new THREE.CapsuleGeometry(0.052, 0.2 * hScale, 6, 10), jacketMat);
    upper.position.y = -0.14 * hScale;
    upper.castShadow = true;
    armPivot.add(upper);

    // Dirsek / ön kol pivotu (gerçek bükülme!)
    const forearmPivot = new THREE.Group();
    forearmPivot.position.y = -0.285 * hScale;
    forearmPivot.name = side < 0 ? 'LeftForeArm' : 'RightForeArm';
    armPivot.add(forearmPivot);

    const lowerMat = outfit === 'hoodie' || outfit === 'coat' || outfit === 'police' ? jacketMat : skinMat;
    const forearm = new THREE.Mesh(new THREE.CapsuleGeometry(0.04, 0.19 * hScale, 6, 10), lowerMat);
    forearm.position.y = -0.125 * hScale;
    forearm.castShadow = true;
    forearmPivot.add(forearm);

    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.041, 10, 8), skinMat);
    hand.scale.set(0.76, 1.12, 0.92);
    hand.position.y = -0.265 * hScale;
    forearmPivot.add(hand);

    // Sokak aksesuarları (NPC'leri canlı gösterir!)
    if (side > 0 && cfg.prop === 'phone') {
      const phone = new THREE.Mesh(
        new THREE.BoxGeometry(0.065, 0.125, 0.014),
        new THREE.MeshStandardMaterial({
          color: 0x1a1e24,
          emissive: 0x6ea6dc,
          emissiveIntensity: 1.0,
          roughness: 0.25,
        })
      );
      phone.position.set(0, -0.29 * hScale, 0.045);
      phone.rotation.x = -0.8;
      forearmPivot.add(phone);
    } else if (side > 0 && cfg.prop === 'coffee') {
      const cup = new THREE.Mesh(
        new THREE.CylinderGeometry(0.042, 0.032, 0.12, 10),
        new THREE.MeshStandardMaterial({ color: 0xe3dac8, roughness: 0.78 })
      );
      const sleeve = new THREE.Mesh(
        new THREE.CylinderGeometry(0.039, 0.036, 0.048, 10),
        new THREE.MeshStandardMaterial({ color: 0x80512d, roughness: 0.9 })
      );
      const lid = new THREE.Mesh(
        new THREE.CylinderGeometry(0.045, 0.045, 0.018, 10),
        new THREE.MeshStandardMaterial({ color: 0x18181a, roughness: 0.5 })
      );
      cup.position.set(0, -0.285 * hScale, 0.038);
      sleeve.position.copy(cup.position);
      lid.position.set(0, -0.218 * hScale, 0.038);
      forearmPivot.add(cup, sleeve, lid);
    } else if (side < 0 && cfg.prop === 'bag') {
      const bag = new THREE.Mesh(
        new THREE.BoxGeometry(0.11, 0.26, 0.22),
        new THREE.MeshStandardMaterial({ color: 0x8f6c43, roughness: 0.85 })
      );
      bag.position.set(-0.04, -0.4 * hScale, 0);
      forearmPivot.add(bag);
    }

    return { armPivot, forearmPivot };
  }

  const leftArmObj = makeArm(-1);
  const rightArmObj = makeArm(1);

  // İki eklemli bacaklar + detaylı tabanlı spor ayakkabı
  function makeLeg(side) {
    const legPivot = new THREE.Group();
    legPivot.position.set(side * 0.1 * sScale, -0.05, 0);
    legPivot.name = side < 0 ? 'LeftUpLeg' : 'RightUpLeg';
    hips.add(legPivot);

    const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.072, 0.3 * hScale, 6, 10), pantsMat);
    thigh.position.y = -0.21 * hScale;
    thigh.castShadow = true;
    legPivot.add(thigh);

    const shinPivot = new THREE.Group();
    shinPivot.position.y = -0.42 * hScale;
    shinPivot.name = side < 0 ? 'LeftLeg' : 'RightLeg';
    legPivot.add(shinPivot);

    const shin = new THREE.Mesh(new THREE.CapsuleGeometry(0.056, 0.29 * hScale, 6, 10), pantsMat);
    shin.position.y = -0.2 * hScale;
    shin.castShadow = true;
    shinPivot.add(shin);

    const shoeGroup = new THREE.Group();
    shoeGroup.position.set(0, -0.42 * hScale, 0.04);
    const upperShoe = new THREE.Mesh(new THREE.CapsuleGeometry(0.05, 0.12, 6, 10), shoeMat);
    upperShoe.rotation.x = Math.PI / 2;
    upperShoe.scale.set(1.05, 1, 0.72);
    upperShoe.position.y = 0.026;
    upperShoe.castShadow = true;
    const sole = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.028, 0.22), soleMat);
    sole.position.y = -0.005;
    shoeGroup.add(upperShoe, sole);
    shinPivot.add(shoeGroup);

    return { legPivot, shinPivot };
  }

  const leftLeg = makeLeg(-1);
  const rightLeg = makeLeg(1);

  return {
    root,
    hips,
    spine,
    headGroup,
    leftArm: leftArmObj.armPivot,
    leftForearm: leftArmObj.forearmPivot,
    rightArm: rightArmObj.armPivot,
    rightForearm: rightArmObj.forearmPivot,
    leftLeg,
    rightLeg,
    eyelids,
    baseHipY: 0.93 * hScale,
    shadow,
  };
}

export function createCharacterRig(cfg, contactShadowMap) {
  const holder = new THREE.Group();
  const proc = buildProceduralHumanoid(cfg, contactShadowMap);
  holder.add(proc.root);

  const blinkPhase = Math.random() * 5.0;

  const rig = {
    group: holder,
    modelFile: cfg.modelFile,
    isGLB: false,
    mixer: null,
    actions: {},
    activeAction: null,
    bones: {
      Hips: proc.hips,
      Spine: proc.spine,
      Head: proc.headGroup,
      LeftArm: proc.leftArm,
      LeftForeArm: proc.leftForearm,
      RightArm: proc.rightArm,
      RightForeArm: proc.rightForearm,
      LeftUpLeg: proc.leftLeg.legPivot,
      RightUpLeg: proc.rightLeg.legPivot,
      LeftLeg: proc.leftLeg.shinPivot,
      RightLeg: proc.rightLeg.shinPivot,
    },
    proc,
    crouchAmount: 0,
    punchTimer: 0,
    walkPhase: Math.random() * Math.PI * 2,
    hitFlash: 0,
    ragdoll: false,
    ragdollState: null,

    playClip(name, { loop = THREE.LoopRepeat, fade = 0.2, timeScale = 1 } = {}) {
      if (!this.mixer || !this.actions[name]) return false;
      const next = this.actions[name];
      next.reset();
      next.loop = loop;
      next.timeScale = timeScale;
      next.clampWhenFinished = loop === THREE.LoopOnce;
      if (this.activeAction && this.activeAction !== next) {
        this.activeAction.crossFadeTo(next, fade, true);
      }
      next.play();
      this.activeAction = next;
      return true;
    },

    playEnterCar(onDone) {
      const ok =
        this.playClip('Entering Car', { loop: THREE.LoopOnce }) ||
        this.playClip('EnterCar', { loop: THREE.LoopOnce });
      if (ok) setTimeout(() => onDone?.(), 450);
      else onDone?.();
    },

    playExitCar(onDone) {
      const ok =
        this.playClip('Exiting Car', { loop: THREE.LoopOnce }) ||
        this.playClip('ExitCar', { loop: THREE.LoopOnce });
      if (ok) setTimeout(() => onDone?.(), 400);
      else onDone?.();
    },

    triggerHitFlash() {
      this.hitFlash = 0.14;
      this.group.traverse((child) => {
        if (child && child.isMesh && child.material && child.material.emissive) {
          child.material.emissive.setHex(0x6e2318);
          child.material.emissiveIntensity = 0.65;
        }
      });
    },

    clearHitFlash() {
      this.group.traverse((child) => {
        if (child && child.isMesh && child.material && child.material.emissive) {
          child.material.emissive.setHex(0x000000);
          child.material.emissiveIntensity = 0;
        }
      });
    },

    /**
     * Prosedürel animasyon: yürüme, koşma, eğilme [C], yumruk, göz kırpma,
     * telefon/kahve tutma, ve Watch Dogs 2 parkur pozları (vault/mantle/roll/airborne/dropkick)
     */
    update(dt, {
      speed = 0,
      crouching = false,
      punching = false,
      parkour = null,
      airborne = false,
      prop = null,
      time = 0,
    } = {}) {
      if (this.hitFlash > 0) {
        this.hitFlash -= dt;
        if (this.hitFlash <= 0) this.clearHitFlash();
      }
      if (this.mixer) this.mixer.update(dt);
      if (punching) this.punchTimer = 0.28;
      if (this.punchTimer > 0) this.punchTimer = Math.max(0, this.punchTimer - dt);

      // Eklemli fiziksel ragdoll aktifse pozisyonlar ragdoll.js tarafından yazılır
      if (this.ragdoll) return;

      // Güvenli sıfır tilt (birikmeli rotateX() KESİNLİKLE yok!)
      this.group.rotation.x = 0;
      this.group.rotation.z = 0;

      const targetCrouch = crouching ? 1 : 0;
      this.crouchAmount = THREE.MathUtils.damp(this.crouchAmount, targetCrouch, 12, dt);

      if (this.isGLB || !this.proc) return;
      const p = this.proc;

      // Göz kırpma & hafif canlı baş hareketi
      const blinkCycle = (time + blinkPhase) % 4.3;
      const blinkClosed = blinkCycle > 4.16;
      if (p.eyelids) {
        for (let i = 0; i < p.eyelids.length; i++) {
          p.eyelids[i].scale.y = blinkClosed ? 4.8 : 1.0;
          p.eyelids[i].position.y = blinkClosed ? 0.022 : 0.032;
        }
      }
      p.headGroup.rotation.y = speed < 0.2 ? Math.sin(time * 0.7 + blinkPhase) * 0.22 : 0;
      p.headGroup.rotation.x = prop === 'phone' ? 0.34 : 0;

      // Watch Dogs 2 Parkur Pozları!
      if (parkour && parkour.type === 'vault') {
        const t = parkour.progress; // 0..1
        const tuck = Math.sin(t * Math.PI);
        p.hips.position.y = p.baseHipY + tuck * 0.16;
        p.spine.rotation.set(0.65 * tuck, -0.35 * tuck, 0.22 * tuck);
        p.leftArm.rotation.set(-1.35 * tuck, 0, -0.2);
        p.leftForearm.rotation.set(-0.25, 0, 0);
        p.rightArm.rotation.set(0.55 * tuck, 0, 0.35);
        p.rightForearm.rotation.set(-0.6, 0, 0);
        p.leftLeg.legPivot.rotation.set(-1.25 * tuck, 0, 0);
        p.leftLeg.shinPivot.rotation.set(1.55 * tuck, 0, 0);
        p.rightLeg.legPivot.rotation.set(-0.95 * tuck, 0, 0);
        p.rightLeg.shinPivot.rotation.set(1.4 * tuck, 0, 0);
        return;
      }
      if (parkour && parkour.type === 'mantle') {
        const t = parkour.progress;
        p.hips.position.y = p.baseHipY - (1 - t) * 0.2;
        p.spine.rotation.set(0.45 * (1 - t), 0, 0);
        p.leftArm.rotation.set(-1.9 * (1 - t), 0, -0.15);
        p.rightArm.rotation.set(-1.9 * (1 - t), 0, 0.15);
        p.leftForearm.rotation.set(-0.7 * (1 - t), 0, 0);
        p.rightForearm.rotation.set(-0.7 * (1 - t), 0, 0);
        p.leftLeg.legPivot.rotation.set(-0.8 * (1 - t), 0, 0);
        p.rightLeg.legPivot.rotation.set(-0.4 * (1 - t), 0, 0);
        p.leftLeg.shinPivot.rotation.set(1.1 * (1 - t), 0, 0);
        p.rightLeg.shinPivot.rotation.set(0.9 * (1 - t), 0, 0);
        return;
      }
      if (parkour && parkour.type === 'roll') {
        const t = parkour.progress;
        // Mutlak takla açısı (birikmez, 1.0'da tam 0'a oturur!)
        p.hips.position.y = 0.56 + Math.abs(Math.sin(t * Math.PI)) * -0.16;
        p.spine.rotation.set(0.45, 0, 0);
        this.group.rotation.x = t * Math.PI * 2;
        p.leftLeg.legPivot.rotation.set(-1.3, 0, 0);
        p.rightLeg.legPivot.rotation.set(-1.3, 0, 0);
        p.leftLeg.shinPivot.rotation.set(1.7, 0, 0);
        p.rightLeg.shinPivot.rotation.set(1.7, 0, 0);
        p.leftArm.rotation.set(-1.1, 0, -0.2);
        p.rightArm.rotation.set(-1.1, 0, 0.2);
        return;
      }
      if (parkour && parkour.type === 'dropkick') {
        const t = parkour.progress;
        p.hips.position.y = p.baseHipY + 0.12;
        p.spine.rotation.set(-0.62 * Math.sin(t * Math.PI), 0, 0);
        p.leftArm.rotation.set(0.65, 0, -0.5);
        p.rightArm.rotation.set(0.65, 0, 0.5);
        p.rightLeg.legPivot.rotation.set(-1.45, 0, 0);
        p.rightLeg.shinPivot.rotation.set(0.08, 0, 0);
        p.leftLeg.legPivot.rotation.set(-0.4, 0, 0);
        p.leftLeg.shinPivot.rotation.set(1.2, 0, 0);
        return;
      }

      if (airborne) {
        p.hips.position.y = p.baseHipY + 0.04;
        p.spine.rotation.set(0.18, 0, 0);
        p.leftArm.rotation.set(-0.65, 0, -0.26);
        p.rightArm.rotation.set(-0.55, 0, 0.26);
        p.leftForearm.rotation.set(-0.55, 0, 0);
        p.rightForearm.rotation.set(-0.45, 0, 0);
        p.leftLeg.legPivot.rotation.set(-0.55, 0, 0);
        p.leftLeg.shinPivot.rotation.set(0.85, 0, 0);
        p.rightLeg.legPivot.rotation.set(0.28, 0, 0);
        p.rightLeg.shinPivot.rotation.set(0.55, 0, 0);
        return;
      }

      const moving = speed > 0.25;
      if (moving) this.walkPhase += dt * (4.6 + speed * 1.15);
      const stride = moving ? Math.sin(this.walkPhase) : 0;
      const amp = moving ? Math.min(0.76, speed * 0.088) : 0;
      const bob = moving ? Math.abs(Math.sin(this.walkPhase)) * 0.048 : Math.sin(time * 2.1 + blinkPhase) * 0.014;
      const sprintLean = moving ? Math.min(0.22, Math.max(0, (speed - 5) * 0.045)) : 0;

      p.hips.position.y = p.baseHipY - this.crouchAmount * 0.28 + bob;
      p.spine.rotation.x = this.crouchAmount * 0.36 + (moving ? 0.07 + sprintLean : 0);
      p.spine.rotation.y = moving ? stride * 0.07 : 0;
      p.spine.rotation.z = 0;

      const hipBend = this.crouchAmount * 0.56;
      const kneeBend = this.crouchAmount * 0.74;
      p.leftLeg.legPivot.rotation.set(-stride * amp - hipBend, 0, 0);
      p.rightLeg.legPivot.rotation.set(stride * amp - hipBend, 0, 0);
      p.leftLeg.shinPivot.rotation.set(Math.max(0, stride * amp * 0.65) + kneeBend, 0, 0);
      p.rightLeg.shinPivot.rotation.set(Math.max(0, -stride * amp * 0.65) + kneeBend, 0, 0);

      const pSwing = this.punchTimer > 0 ? Math.sin((this.punchTimer / 0.28) * Math.PI) : 0;
      p.leftArm.rotation.set(stride * amp * 0.85 - this.crouchAmount * 0.22, 0, -0.06);
      p.leftForearm.rotation.set(moving ? -0.35 - Math.max(0, -stride) * 0.35 : -0.14, 0, 0);

      if (prop === 'phone' && !moving && pSwing === 0) {
        p.rightArm.rotation.set(-0.72, 0.1, 0.1);
        p.rightForearm.rotation.set(-1.12, 0, 0);
      } else if (prop === 'coffee' && !moving && pSwing === 0) {
        p.rightArm.rotation.set(-0.48, 0, 0.14);
        p.rightForearm.rotation.set(-1.18 + Math.sin(time * 0.9 + blinkPhase) * 0.08, 0, 0);
      } else {
        p.rightArm.rotation.set(
          -stride * amp * 0.85 - this.crouchAmount * 0.22 - pSwing * 1.48,
          0,
          pSwing * 0.22 + 0.06
        );
        p.rightForearm.rotation.set(
          pSwing > 0 ? -0.18 : moving ? -0.35 - Math.max(0, stride) * 0.35 : -0.14,
          0,
          0
        );
      }

      if (p.shadow) {
        p.shadow.position.set(0, 0.025, 0);
        p.shadow.scale.set(1, 1, 1);
      }
    },

    standUp() {
      this.ragdoll = false;
      this.ragdollState = null;
      this.group.rotation.set(0, this.group.rotation.y, 0);
      if (this.proc) {
        this.proc.hips.position.set(0, this.proc.baseHipY, 0);
        this.proc.hips.quaternion.identity();
        this.proc.spine.rotation.set(0, 0, 0);
        this.proc.headGroup.rotation.set(0, 0, 0);
        this.proc.leftArm.quaternion.identity();
        this.proc.rightArm.quaternion.identity();
        this.proc.leftForearm.quaternion.identity();
        this.proc.rightForearm.quaternion.identity();
        this.proc.leftLeg.legPivot.quaternion.identity();
        this.proc.rightLeg.legPivot.quaternion.identity();
        this.proc.leftLeg.shinPivot.quaternion.identity();
        this.proc.rightLeg.shinPivot.quaternion.identity();
        if (this.proc.shadow) {
          this.proc.shadow.position.set(0, 0.025, 0);
          this.proc.shadow.scale.set(1, 1, 1);
        }
      }
    },
  };

  if (cfg.modelFile) {
    probeAndLoadGLB(cfg.modelFile).then((gltf) => {
      if (!gltf || !gltf.scene) return;
      const model = gltf.scene.clone(true);
      const box = new THREE.Box3().setFromObject(model);
      const size = new THREE.Vector3();
      box.getSize(size);
      if (size.y > 0.01) {
        const s = (1.78 * (cfg.heightScale || 1)) / size.y;
        model.scale.setScalar(s);
        box.setFromObject(model);
      }
      model.position.y -= box.min.y;
      model.traverse((child) => {
        if (child && child.isMesh) {
          child.castShadow = true;
          child.receiveShadow = true;
          if (child.material) {
            child.material.envMapIntensity = 0.42;
            if ('roughness' in child.material) {
              child.material.roughness = Math.max(0.45, child.material.roughness);
            }
          }
        }
      });
      holder.remove(proc.root);
      holder.add(model);
      rig.isGLB = true;
      rig.bones = extractMixamoBones(model);
      rig.mixer = new THREE.AnimationMixer(model);
      rig.actions = {};
      (gltf.animations || []).forEach((clip) => {
        if (clip?.name) rig.actions[clip.name] = rig.mixer.clipAction(clip);
      });
      const idleName = Object.keys(rig.actions).find((n) => /idle/i.test(n));
      if (idleName) rig.playClip(idleName);
    });
  }

  return rig;
}
