/**
 * Zenginleştirilmiş Dünya Oluşturucu (Kadıköy Merkez 150×150m + Yalova Elmalı / Sahil)
 * - Normal-map'li ıslak asfalt + parlayan su birikintisi yansımaları + Moda tramvay rayları & teller
 * - Gerçek 3D derinlikli İstanbul apartmanları: kat silmeleri, cumba çıkma, ferforje balkon + saksı,
 *   klima dış ünitesi, yağmur oluğu, çizgili tente, içi raflı sıcak vitrinler, ışıklı tabela
 * - Yumuşak hacimsel sodyum sokak lambası konileri, kafe dizesi ampul ışıkları, kırmızı-beyaz durak
 * - Yalova: Animasyonlu dalgalı Marmara Denizi shader'ı, iskele, döner ışıklı fener, benzin istasyonu
 */

import * as THREE from 'three';
import { ZONES } from './config.js';

function createBuilding(
  scene,
  textures,
  colliders,
  { x, z, w, d, h, facadeIdx = 0, sign = null, rotY = 0, balconySide = 'road', hasCumba = false }
) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.rotation.y = rotY;

  const fTex = textures.facades[facadeIdx % textures.facades.length];
  const wallMat = new THREE.MeshStandardMaterial({
    map: fTex.map,
    normalMap: fTex.normalMap,
    normalScale: new THREE.Vector2(0.85, 0.85),
    emissive: 0xffc67c,
    emissiveMap: fTex.emissiveMap,
    emissiveIntensity: 1.15,
    roughness: 0.88,
    metalness: 0.03,
  });

  // Ana bina kütlesi
  const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wallMat);
  body.position.y = h / 2;
  body.castShadow = true;
  body.receiveShadow = true;
  g.add(body);

  const trimMat = new THREE.MeshStandardMaterial({ color: 0x3b3530, roughness: 0.86, metalness: 0.05 });
  const darkMetal = new THREE.MeshStandardMaterial({ color: 0x1d2024, roughness: 0.5, metalness: 0.65 });
  const acMat = new THREE.MeshStandardMaterial({ color: 0x94918a, roughness: 0.6, metalness: 0.25 });

  // Zemin kat taş kaide & sütunlar
  const plinth = new THREE.Mesh(
    new THREE.BoxGeometry(w + 0.26, 3.8, d + 0.26),
    new THREE.MeshStandardMaterial({ color: 0x262524, roughness: 0.82 })
  );
  plinth.position.y = 1.9;
  g.add(plinth);

  // Kat arası taş silmeleri (3D mimari çıkıntılar — düz kutu görünümünü kırar!)
  for (let fy = 4.0; fy < h; fy += 3.8) {
    const ledge = new THREE.Mesh(new THREE.BoxGeometry(w + 0.42, 0.24, d + 0.42), trimMat);
    ledge.position.y = fy;
    g.add(ledge);
  }

  // Çatı parapeti, korniş, su deposu, uydu çanakları
  const cornice = new THREE.Mesh(new THREE.BoxGeometry(w + 0.72, 0.48, d + 0.72), trimMat);
  cornice.position.y = h + 0.16;
  g.add(cornice);

  const tank = new THREE.Mesh(
    new THREE.CylinderGeometry(0.65, 0.65, 1.4, 12),
    new THREE.MeshStandardMaterial({ color: 0x5c6268, roughness: 0.5, metalness: 0.4 })
  );
  tank.position.set(w * 0.22, h + 1.05, -d * 0.18);
  g.add(tank);

  // Uydu çanağı
  const dish = new THREE.Mesh(
    new THREE.SphereGeometry(0.55, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.4),
    new THREE.MeshStandardMaterial({ color: 0xa6a39c, roughness: 0.55, side: THREE.DoubleSide })
  );
  dish.position.set(-w * 0.26, h + 0.9, d * 0.15);
  dish.rotation.x = 1.1;
  g.add(dish);

  const sideZ = balconySide === 'neg' ? -1 : 1;
  const faceZ = sideZ * (d / 2);

  // Yağmur oluğu borusu
  const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, h, 8), darkMetal);
  pipe.position.set(w / 2 - 0.18, h / 2, faceZ + sideZ * 0.18);
  g.add(pipe);

  // Klasik İstanbul Cumba çıkması
  if (hasCumba && h > 12) {
    const cumba = new THREE.Mesh(new THREE.BoxGeometry(w * 0.34, h - 4.6, 0.92), wallMat);
    cumba.position.set(0, 4.2 + (h - 4.6) / 2, faceZ + sideZ * 0.45);
    cumba.castShadow = true;
    g.add(cumba);
    const cumbaCap = new THREE.Mesh(new THREE.BoxGeometry(w * 0.38, 0.28, 1.08), trimMat);
    cumbaCap.position.set(0, h - 0.3, faceZ + sideZ * 0.48);
    g.add(cumbaCap);
  }

  // Balkonlar + ferforje korkuluk + saksı + klima dış ünitesi
  const floors = Math.max(1, Math.floor((h - 4.2) / 3.8));
  for (let f = 1; f <= Math.min(floors, 3); f++) {
    const fy = 4.2 + (f - 1) * 3.8;
    if (fy > h - 1.5) break;

    [-w * 0.28, w * 0.28].forEach((bx, bi) => {
      const floor = new THREE.Mesh(new THREE.BoxGeometry(2.7, 0.18, 1.08), trimMat);
      floor.position.set(bx, fy, faceZ + sideZ * 0.54);
      g.add(floor);

      const railTop = new THREE.Mesh(new THREE.BoxGeometry(2.7, 0.065, 0.065), darkMetal);
      railTop.position.set(bx, fy + 0.96, faceZ + sideZ * 1.02);
      g.add(railTop);

      for (let rx = -1.2; rx <= 1.21; rx += 0.48) {
        const bar = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.92, 0.04), darkMetal);
        bar.position.set(bx + rx, fy + 0.48, faceZ + sideZ * 1.02);
        g.add(bar);
      }

      // Saksıda küçük yeşil bitki
      if ((f + bi) % 2 === 1) {
        const pot = new THREE.Mesh(
          new THREE.CylinderGeometry(0.14, 0.11, 0.22, 8),
          new THREE.MeshStandardMaterial({ color: 0x7c452d, roughness: 0.9 })
        );
        pot.position.set(bx - 0.5, fy + 0.19, faceZ + sideZ * 0.85);
        const shrub = new THREE.Mesh(
          new THREE.DodecahedronGeometry(0.2, 0),
          new THREE.MeshStandardMaterial({ color: 0x3f5e39, roughness: 0.92 })
        );
        shrub.position.set(bx - 0.5, fy + 0.36, faceZ + sideZ * 0.85);
        g.add(pot, shrub);
      } else {
        // Klima dış ünitesi + fan ızgarası
        const ac = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.52, 0.36), acMat);
        ac.position.set(bx + (bi === 0 ? 1.7 : -1.7), fy + 1.25, faceZ + sideZ * 0.24);
        const fan = new THREE.Mesh(
          new THREE.CircleGeometry(0.19, 12),
          new THREE.MeshStandardMaterial({ color: 0x1a1c20, roughness: 0.7 })
        );
        fan.position.set(bx + (bi === 0 ? 1.7 : -1.7), fy + 1.25, faceZ + sideZ * 0.43);
        if (sideZ < 0) fan.rotation.y = Math.PI;
        g.add(ac, fan);
      }
    });
  }

  // Zenginleştirilmiş Türkçe Dükkan Cephesi (içi raflı vitrin + çizgili tente + ışıklı tabela)
  if (sign) {
    const sTex = textures.createSignTexture(sign.title, sign.sub, sign.bg, sign.fg, sign.accent);
    const sMat = new THREE.MeshStandardMaterial({
      map: sTex,
      emissive: 0xffffff,
      emissiveMap: sTex,
      emissiveIntensity: 0.92,
      roughness: 0.28,
    });
    const signFrame = new THREE.Mesh(
      new THREE.BoxGeometry(Math.min(w * 0.82, 6.6), 1.38, 0.3),
      darkMetal
    );
    signFrame.position.set(0, 3.85, faceZ + sideZ * 0.28);
    g.add(signFrame);

    const signFace = new THREE.Mesh(
      new THREE.PlaneGeometry(Math.min(w * 0.79, 6.3), 1.22),
      sMat
    );
    signFace.position.set(0, 3.85, faceZ + sideZ * 0.44);
    if (sideZ < 0) signFace.rotation.y = Math.PI;
    g.add(signFace);

    // Çizgili kumaş tente + ön fırfır + demir destekler
    const awnTex = textures.createAwningTexture(sign.awning || sign.bg);
    const awnMat = new THREE.MeshStandardMaterial({ map: awnTex, roughness: 0.92 });
    const awning = new THREE.Mesh(new THREE.BoxGeometry(Math.min(w * 0.84, 6.8), 0.08, 1.85), awnMat);
    awning.position.set(0, 2.9, faceZ + sideZ * 1.0);
    awning.rotation.x = sideZ * 0.28;
    awning.castShadow = true;
    g.add(awning);

    // Derinlikli vitrin içi
    const intTex = textures.createShopInteriorTexture(sign.accent);
    const shopWin = new THREE.Mesh(
      new THREE.PlaneGeometry(Math.min(w * 0.74, 5.8), 2.35),
      new THREE.MeshStandardMaterial({
        map: intTex,
        emissive: 0xffc882,
        emissiveMap: intTex,
        emissiveIntensity: 0.75,
        roughness: 0.14,
        metalness: 0.2,
      })
    );
    shopWin.position.set(0, 1.48, faceZ + sideZ * 0.16);
    if (sideZ < 0) shopWin.rotation.y = Math.PI;
    g.add(shopWin);

    // Vitrin altı süpürgelik & kolonlar
    [-w * 0.36, w * 0.36].forEach((px) => {
      const col = new THREE.Mesh(new THREE.BoxGeometry(0.45, 3.1, 0.35), trimMat);
      col.position.set(px, 1.55, faceZ + sideZ * 0.18);
      g.add(col);
    });
  }

  scene.add(g);

  const cos = Math.abs(Math.cos(rotY));
  const halfW = (cos > 0.5 ? w : d) / 2;
  const halfD = (cos > 0.5 ? d : w) / 2;
  colliders.push({
    minX: x - halfW,
    maxX: x + halfW,
    minZ: z - halfD,
    maxZ: z + halfD,
    kind: 'building',
  });

  return { group: g, wallMat };
}

function createStreetTree(scene, leafCardMap, x, z, scale = 1) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.scale.setScalar(scale);

  const barkMat = new THREE.MeshStandardMaterial({ color: 0x3b2d23, roughness: 0.96 });
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0.16, 1.3, 0.08),
    new THREE.Vector3(-0.1, 2.8, -0.1),
    new THREE.Vector3(0.08, 4.2, 0.05),
  ]);
  const trunk = new THREE.Mesh(new THREE.TubeGeometry(curve, 10, 0.18, 8, false), barkMat);
  trunk.castShadow = true;
  g.add(trunk);

  const leafMat = new THREE.MeshStandardMaterial({
    map: leafCardMap,
    alphaTest: 0.38,
    side: THREE.DoubleSide,
    roughness: 0.85,
    color: 0x8ea280,
  });

  const dirs = [
    [1.05, 4.4, 0.55],
    [-1.0, 4.2, 0.48],
    [0.2, 4.8, -1.0],
    [-0.65, 5.0, -0.55],
    [0.6, 5.2, 0.15],
  ];
  dirs.forEach(([bx, by, bz], i) => {
    const bc = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 2.7 + i * 0.16, 0),
      new THREE.Vector3(bx * 0.55, by - 0.5, bz * 0.55),
      new THREE.Vector3(bx, by, bz),
    ]);
    const branch = new THREE.Mesh(new THREE.TubeGeometry(bc, 6, 0.068, 6, false), barkMat);
    g.add(branch);

    for (let c = 0; c < 5; c++) {
      const card = new THREE.Mesh(new THREE.PlaneGeometry(2.25, 1.95), leafMat);
      card.position.set(
        bx + (Math.random() - 0.5) * 0.9,
        by + (Math.random() - 0.5) * 0.65,
        bz + (Math.random() - 0.5) * 0.9
      );
      card.rotation.set(
        (Math.random() - 0.5) * 0.9,
        (c * Math.PI) / 5 + Math.random() * 0.4,
        (Math.random() - 0.5) * 0.6
      );
      card.castShadow = true;
      g.add(card);
    }
  });

  const grate = new THREE.Mesh(
    new THREE.BoxGeometry(1.55, 0.08, 1.55),
    new THREE.MeshStandardMaterial({ color: 0x26221e, roughness: 0.95 })
  );
  grate.position.y = 0.04;
  g.add(grate);

  scene.add(g);
}

/**
 * Kavisli borulu sodyum sokak lambası + yumuşak hacimsel ışık konisi!
 */
function createStreetLamp(scene, x, z, rotY, lampLights, coneMats) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.rotation.y = rotY;

  const poleMat = new THREE.MeshStandardMaterial({ color: 0x202328, roughness: 0.46, metalness: 0.78 });
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0, 5.2, 0),
    new THREE.Vector3(0, 6.25, 0.45),
    new THREE.Vector3(0, 6.3, 1.55),
  ]);
  const pole = new THREE.Mesh(new THREE.TubeGeometry(curve, 12, 0.085, 8, false), poleMat);
  pole.castShadow = true;
  g.add(pole);

  const hood = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.34, 0.16, 10), poleMat);
  hood.position.set(0, 6.22, 1.55);
  g.add(hood);

  const bulb = new THREE.Mesh(
    new THREE.SphereGeometry(0.14, 10, 8),
    new THREE.MeshStandardMaterial({
      color: 0xffd794,
      emissive: 0xffab4a,
      emissiveIntensity: 1.5,
      roughness: 0.2,
    })
  );
  bulb.position.set(0, 6.1, 1.55);
  g.add(bulb);

  // Hacimsel sodyum ışık hüzmesi (düşük opaklık, sinematik atmosfer!)
  const coneGeo = new THREE.ConeGeometry(3.4, 6.1, 14, 1, true);
  const coneMat = new THREE.MeshBasicMaterial({
    color: 0xffad52,
    transparent: true,
    opacity: 0.075,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });
  const cone = new THREE.Mesh(coneGeo, coneMat);
  cone.position.set(0, 3.05, 1.55);
  g.add(cone);
  coneMats.push(coneMat);

  if (lampLights.length < 10) {
    const pl = new THREE.PointLight(0xffa94d, 32, 24, 1.65);
    pl.position.set(0, 5.75, 1.55);
    g.add(pl);
    lampLights.push(pl);
  }

  scene.add(g);
}

function createBusStop(scene, x, z) {
  const g = new THREE.Group();
  g.position.set(x, 0.18, z);
  const metal = new THREE.MeshStandardMaterial({ color: 0x22262b, roughness: 0.45, metalness: 0.72 });
  const glass = new THREE.MeshPhysicalMaterial({
    color: 0x8ea8bd,
    transparent: true,
    opacity: 0.28,
    roughness: 0.08,
    clearcoat: 1,
  });
  const roof = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.12, 3.8), metal);
  roof.position.y = 2.48;
  g.add(roof);
  const back = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.4, 3.6), glass);
  back.position.set(-0.68, 1.25, 0);
  g.add(back);
  [-1.7, 1.7].forEach((pz) => {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.45, 8), metal);
    p.position.set(-0.68, 1.22, pz);
    g.add(p);
  });
  // Işıklı reklam panosu
  const ad = new THREE.Mesh(
    new THREE.BoxGeometry(0.14, 1.85, 1.15),
    new THREE.MeshStandardMaterial({
      color: 0xe6d4b3,
      emissive: 0xd99638,
      emissiveIntensity: 0.55,
      roughness: 0.3,
    })
  );
  ad.position.set(0.0, 1.25, 1.75);
  g.add(ad);
  const bench = new THREE.Mesh(
    new THREE.BoxGeometry(0.45, 0.08, 2.1),
    new THREE.MeshStandardMaterial({ color: 0x6b4728, roughness: 0.85 })
  );
  bench.position.set(-0.35, 0.5, -0.2);
  g.add(bench);
  scene.add(g);
}

function createDumpster(scene, x, z, rotY = 0) {
  const g = new THREE.Group();
  g.position.set(x, 0.18, z);
  g.rotation.y = rotY;
  const mat = new THREE.MeshStandardMaterial({ color: 0x2c4736, roughness: 0.68, metalness: 0.38 });
  const body = new THREE.Mesh(new THREE.BoxGeometry(1.55, 1.0, 0.96), mat);
  body.position.y = 0.6;
  body.castShadow = true;
  g.add(body);
  const lid = new THREE.Mesh(
    new THREE.CylinderGeometry(0.48, 0.48, 1.56, 8, 1, false, 0, Math.PI),
    new THREE.MeshStandardMaterial({ color: 0x1e2822, roughness: 0.78 })
  );
  lid.rotation.z = Math.PI / 2;
  lid.position.y = 1.08;
  g.add(lid);
  scene.add(g);
}

function createCafeSet(scene, x, z) {
  const g = new THREE.Group();
  g.position.set(x, 0.18, z);
  const metal = new THREE.MeshStandardMaterial({ color: 0x202226, roughness: 0.5, metalness: 0.65 });
  const wood = new THREE.MeshStandardMaterial({ color: 0x63442a, roughness: 0.82 });

  const tableLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.06, 0.72, 8), metal);
  tableLeg.position.y = 0.36;
  const top = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.05, 14), wood);
  top.position.y = 0.74;
  top.castShadow = true;
  g.add(tableLeg, top);

  [-0.72, 0.72].forEach((cx) => {
    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.05, 0.38), wood);
    seat.position.set(cx, 0.45, 0);
    const back = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.45, 0.38), metal);
    back.position.set(cx + (cx > 0 ? 0.17 : -0.17), 0.68, 0);
    g.add(seat, back);
  });

  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 2.38, 8), metal);
  pole.position.y = 1.19;
  const canopy = new THREE.Mesh(
    new THREE.ConeGeometry(1.38, 0.45, 8),
    new THREE.MeshStandardMaterial({ color: 0x732a26, roughness: 0.9 })
  );
  canopy.position.y = 2.34;
  canopy.castShadow = true;
  g.add(pole, canopy);
  scene.add(g);
}

/**
 * Cadıköy sokak arası sıcak ampul dizisi (string lights)
 */
function createStringLights(scene, zPos) {
  const cablePts = [];
  for (let i = 0; i <= 10; i++) {
    const t = i / 10;
    const x = THREE.MathUtils.lerp(-14.8, 14.8, t);
    const sag = Math.sin(t * Math.PI) * 1.35;
    cablePts.push(new THREE.Vector3(x, 8.6 - sag, zPos));
  }
  const curve = new THREE.CatmullRomCurve3(cablePts);
  const cable = new THREE.Mesh(
    new THREE.TubeGeometry(curve, 16, 0.025, 4, false),
    new THREE.MeshBasicMaterial({ color: 0x161618 })
  );
  scene.add(cable);

  const bulbGeo = new THREE.SphereGeometry(0.095, 8, 6);
  const bulbMat = new THREE.MeshBasicMaterial({ color: 0xffc978 });
  for (let i = 1; i < 10; i++) {
    const p = curve.getPoint(i / 10);
    const b = new THREE.Mesh(bulbGeo, bulbMat);
    b.position.set(p.x, p.y - 0.12, p.z);
    scene.add(b);
  }
}

export function buildWorld(scene, textures, mood) {
  const colliders = [];
  const parkourProps = [];
  const wallMaterials = [];
  const lampLights = [];
  const coneMats = [];
  const roadMaterials = [];

  const registerParkour = (cx, cz, w, d, topY, type = 'vault', baseY = 0) => {
    parkourProps.push({
      minX: cx - w / 2,
      maxX: cx + w / 2,
      minZ: cz - d / 2,
      maxZ: cz + d / 2,
      baseY,
      topY,
      type,
    });
  };

  // =========================================================================
  // 1) KADIKÖY MERKEZ (150x150 m) — Normal Map'li ıslak asfalt + tramvay rayı
  // =========================================================================
  const roadMat = new THREE.MeshStandardMaterial({
    map: textures.asphaltMap,
    roughnessMap: textures.asphaltRoughnessMap,
    normalMap: textures.asphaltNormalMap,
    normalScale: new THREE.Vector2(1.1, 1.1),
    roughness: mood.roadRoughness,
    metalness: 0.22,
  });
  roadMaterials.push(roadMat);

  const ground = new THREE.Mesh(new THREE.PlaneGeometry(210, 210), roadMat);
  ground.rotation.x = -Math.PI / 2;
  ground.position.set(-16, 0, 0);
  ground.receiveShadow = true;
  scene.add(ground);

  // Moda / Kadıköy parlayan çelik tramvay rayları (net ve engelsiz güney aksı: z=6..78)
  const railMat = new THREE.MeshStandardMaterial({ color: 0x9aa2ad, metalness: 0.92, roughness: 0.22 });
  const sleeperMat = new THREE.MeshStandardMaterial({ color: 0x3b352f, roughness: 0.92 });
  [-0.72, 0.72].forEach((rx) => {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.045, 76), railMat);
    rail.position.set(rx, 0.022, 42);
    scene.add(rail);
  });
  for (let sz = 6; sz <= 78; sz += 2.2) {
    const sleeper = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.022, 0.22), sleeperMat);
    sleeper.position.set(0, 0.011, sz);
    scene.add(sleeper);
  }

  // Şerit & yaya geçitleri
  const stripeMat = new THREE.MeshBasicMaterial({
    color: 0xc9c2b4,
    polygonOffset: true,
    polygonOffsetFactor: -1,
  });
  [-11, 11].forEach((zz) => {
    for (let x = -5.4; x <= 5.4; x += 1.25) {
      const bar = new THREE.Mesh(new THREE.PlaneGeometry(0.68, 2.5), stripeMat);
      bar.rotation.x = -Math.PI / 2;
      bar.position.set(x, 0.016, zz);
      scene.add(bar);
    }
  });

  // Kaldırımlar (Normal map'li bazalt taş + sarı hissedilebilir şerit)
  const swMat = new THREE.MeshStandardMaterial({
    map: textures.sidewalkMap,
    normalMap: textures.sidewalkNormalMap,
    normalScale: new THREE.Vector2(0.9, 0.9),
    roughness: 0.72,
    metalness: 0.08,
  });
  const curbMat = new THREE.MeshStandardMaterial({ color: 0x5c5750, roughness: 0.85 });
  const tactileMat = new THREE.MeshStandardMaterial({ color: 0xb58d2e, roughness: 0.8 });

  [
    { x: -40, z: -40, w: 64, d: 64 },
    { x: 40, z: -40, w: 64, d: 64 },
    { x: -40, z: 40, w: 64, d: 64 },
    { x: 40, z: 40, w: 64, d: 64 },
  ].forEach((b) => {
    const sw = new THREE.Mesh(new THREE.BoxGeometry(b.w, 0.18, b.d), swMat);
    sw.position.set(b.x, 0.09, b.z);
    sw.receiveShadow = true;
    scene.add(sw);
  });

  // Kaldırım kenar bordürleri ve sarı görme engelli şeritleri
  [-8.1, 8.1].forEach((cx) => {
    const curb = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.2, 134), curbMat);
    curb.position.set(cx, 0.1, 0);
    scene.add(curb);
    const tac = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.025, 118), tactileMat);
    tac.position.set(cx + (cx < 0 ? -0.9 : 0.9), 0.19, 0);
    scene.add(tac);
  });

  // Metal babalar (kaldırım güvenliği)
  const bollardGeo = new THREE.CylinderGeometry(0.08, 0.095, 0.78, 10);
  const bollardMat = new THREE.MeshStandardMaterial({ color: 0x26292e, metalness: 0.7, roughness: 0.42 });
  for (let bz = -40; bz <= 40; bz += 8) {
    if (Math.abs(bz) < 12) continue;
    [-8.6, 8.6].forEach((bx) => {
      const b = new THREE.Mesh(bollardGeo, bollardMat);
      b.position.set(bx, 0.56, bz);
      b.castShadow = true;
      scene.add(b);
    });
  }

  // Kadıköy Apartman & Dükkanlar (Cumba + ferforje balkon + çizgili tente + içi raflı vitrin)
  const kdkBuildings = [
    {
      x: -22, z: -26, w: 14, d: 13, h: 17, facadeIdx: 0, rotY: Math.PI / 2, balconySide: 'road', hasCumba: true,
      sign: { title: 'TEKEL', sub: 'GECE AÇIK · 02:00', bg: '#73211e', fg: '#f2eadb', accent: '#e0a940', awning: '#5c1a17' },
    },
    {
      x: -22, z: -12, w: 12, d: 13, h: 14, facadeIdx: 1, rotY: Math.PI / 2, balconySide: 'road',
      sign: { title: 'BERBER', sub: 'Usta Hasan', bg: '#1b3850', fg: '#ede6d8', accent: '#cf4848', awning: '#163046' },
    },
    {
      x: -22, z: 16, w: 14, d: 13, h: 18, facadeIdx: 2, rotY: Math.PI / 2, balconySide: 'road', hasCumba: true,
      sign: { title: 'FIRIN', sub: 'SICAK SİMİT & EKMEK', bg: '#633d20', fg: '#f2e5cb', accent: '#e6a041', awning: '#4e2e16' },
    },
    {
      x: -22, z: 34, w: 16, d: 13, h: 16, facadeIdx: 0, rotY: Math.PI / 2, balconySide: 'road',
      sign: { title: 'ECZANE', sub: 'MODA NÖBETÇİ', bg: '#22463c', fg: '#edeae2', accent: '#d64747', awning: '#1a362f' },
    },
    {
      x: 22, z: -22, w: 14, d: 13, h: 19, facadeIdx: 2, rotY: -Math.PI / 2, balconySide: 'road', hasCumba: true,
      sign: { title: 'MİNİMARKET', sub: 'CİPS · İÇECEK · 7/24', bg: '#1f3b61', fg: '#efe8db', accent: '#eb9d38', awning: '#172d4c' },
    },
    {
      x: 22, z: 14, w: 13, d: 13, h: 16, facadeIdx: 1, rotY: -Math.PI / 2, balconySide: 'road',
      sign: { title: 'KAHVE', sub: 'KADIKÖY ROASTERY', bg: '#30221a', fg: '#f0e6d5', accent: '#e09142', awning: '#261a14' },
    },
    {
      x: 22, z: 32, w: 14, d: 13, h: 14, facadeIdx: 0, rotY: -Math.PI / 2, balconySide: 'road',
      sign: { title: 'SİLAHÇI', sub: 'AV & TAKTİK MALZEME', bg: '#2d2d29', fg: '#e8dec9', accent: '#d65f38', awning: '#22221e' },
    },
    // Arka sokak doluluk apartmanları
    { x: -42, z: -24, w: 16, d: 14, h: 22, facadeIdx: 1 },
    { x: -42, z: 22, w: 16, d: 14, h: 19, facadeIdx: 2 },
    { x: 42, z: -24, w: 16, d: 14, h: 21, facadeIdx: 0 },
    { x: 42, z: 22, w: 16, d: 14, h: 16, facadeIdx: 1 },
    { x: -24, z: -46, w: 18, d: 14, h: 23, facadeIdx: 2 },
    { x: 24, z: -46, w: 18, d: 14, h: 20, facadeIdx: 1 },
    { x: -40, z: 46, w: 18, d: 12, h: 17, facadeIdx: 0 },
    { x: 40, z: 46, w: 18, d: 12, h: 18, facadeIdx: 2 },
  ];
  kdkBuildings.forEach((b) => wallMaterials.push(createBuilding(scene, textures, colliders, b).wallMat));

  // Sokak arası sıcak ampul dizileri (Kadıköy kafe/bar sokağı havası!)
  createStringLights(scene, -16);
  createStringLights(scene, 14);

  // Gaddar Ev Köşesi (Koltuk & sehpa & cips paketi)
  const couchGroup = new THREE.Group();
  couchGroup.position.set(-14.4, 0.18, -23.5);
  const couchMat = new THREE.MeshStandardMaterial({ color: 0x523c32, roughness: 0.92 });
  const couchBase = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.44, 2.2), couchMat);
  couchBase.position.y = 0.24;
  const couchBack = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.85, 2.2), couchMat);
  couchBack.position.set(-0.42, 0.56, 0);
  const coffeeTable = new THREE.Mesh(
    new THREE.BoxGeometry(0.65, 0.36, 1.1),
    new THREE.MeshStandardMaterial({ color: 0x38281c, roughness: 0.78 })
  );
  coffeeTable.position.set(1.05, 0.18, 0);
  const chipsBag = new THREE.Mesh(
    new THREE.BoxGeometry(0.16, 0.24, 0.12),
    new THREE.MeshStandardMaterial({ color: 0xd47d24, roughness: 0.42 })
  );
  chipsBag.position.set(1.05, 0.48, 0.15);
  couchGroup.add(couchBase, couchBack, coffeeTable, chipsBag);
  scene.add(couchGroup);

  // Kilitli Depo Kapısı + Keypad Paneli (x=15.2, z=22.8)
  const doorGroup = new THREE.Group();
  doorGroup.position.set(15.2, 0.18, 22.8);
  doorGroup.rotation.y = -Math.PI / 2;
  const doorFrame = new THREE.Mesh(
    new THREE.BoxGeometry(2.6, 3.1, 0.4),
    new THREE.MeshStandardMaterial({ color: 0x22252a, roughness: 0.55, metalness: 0.65 })
  );
  doorFrame.position.y = 1.55;
  const doorPanel = new THREE.Mesh(
    new THREE.BoxGeometry(2.1, 2.75, 0.22),
    new THREE.MeshStandardMaterial({ color: 0x3b312c, roughness: 0.5, metalness: 0.48 })
  );
  doorPanel.position.set(0, 1.4, 0.14);
  const keypadBox = new THREE.Mesh(
    new THREE.BoxGeometry(0.28, 0.42, 0.1),
    new THREE.MeshStandardMaterial({
      color: 0x1a1e24,
      emissive: 0x30bf84,
      emissiveIntensity: 1.0,
      roughness: 0.35,
    })
  );
  keypadBox.position.set(1.38, 1.45, 0.25);
  doorGroup.add(doorFrame, doorPanel, keypadBox);
  scene.add(doorGroup);

  // Sokak lambaları (kavisli boru + hacimsel ışık konisi)
  [
    [-8.6, -34, Math.PI / 2],
    [8.6, -20, -Math.PI / 2],
    [-8.6, -6, Math.PI / 2],
    [8.6, 8, -Math.PI / 2],
    [-8.6, 22, Math.PI / 2],
    [8.6, 36, -Math.PI / 2],
    [-8.6, 48, Math.PI / 2],
    [-26, 8.6, 0],
    [26, -8.6, Math.PI],
  ].forEach(([lx, lz, rot]) => createStreetLamp(scene, lx, lz, rot, lampLights, coneMats));

  // Ağaçlar, durak, konteynerler, kafe masaları
  [
    [-11.5, -18, 1.05],
    [11.8, -10, 0.96],
    [-11.5, 28, 1.12],
    [11.8, 22, 0.92],
    [-28, -9.8, 1.0],
    [28, 9.8, 1.06],
  ].forEach(([tx, tz, sc]) => createStreetTree(scene, textures.leafCardMap, tx, tz, sc));

  // Otobüs durağı (üstü parkur ile tırmanılabilir!)
  createBusStop(scene, -10.2, 2.5);
  registerParkour(-10.2, 2.5, 1.7, 3.9, 2.72, 'climb', 0.18);

  createDumpster(scene, -13.2, -32, 0.1);
  registerParkour(-13.2, -32, 1.65, 1.1, 1.48, 'climb', 0.18);
  createDumpster(scene, 13.4, 24, -0.08);
  registerParkour(13.4, 24, 1.65, 1.1, 1.48, 'climb', 0.18);
  createDumpster(scene, 14.2, -30, 1.5);
  registerParkour(14.2, -30, 1.1, 1.65, 1.48, 'climb', 0.18);

  createCafeSet(scene, 12.6, 12.5);
  createCafeSet(scene, 12.6, 16.5);
  createCafeSet(scene, -12.6, 14.0);
  registerParkour(12.6, 12.5, 1.2, 1.2, 0.96, 'vault', 0.18);
  registerParkour(12.6, 16.5, 1.2, 1.2, 0.96, 'vault', 0.18);
  registerParkour(-12.6, 14.0, 1.2, 1.2, 0.96, 'vault', 0.18);

  // =========================================================================
  // GERÇEK İSTANBUL / KADIKÖY İKONİK DETAYLARI
  // =========================================================================

  // 1) Altıyol Boğa Heykeli (heykelsi bronz boğa + mermer kaide — tırmanılabilir!)
  const bullGroup = new THREE.Group();
  bullGroup.position.set(0, 0, -4);
  const marbleMat = new THREE.MeshStandardMaterial({ color: 0xb9b2a4, roughness: 0.62, metalness: 0.05 });
  const plinth1 = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.34, 4.4), marbleMat);
  plinth1.position.y = 0.17;
  plinth1.receiveShadow = true;
  const plinth2 = new THREE.Mesh(new THREE.BoxGeometry(2.3, 1.15, 3.3), marbleMat);
  plinth2.position.y = 0.9;
  plinth2.castShadow = true;
  plinth2.receiveShadow = true;
  bullGroup.add(plinth1, plinth2);

  const bronzeMat = new THREE.MeshStandardMaterial({ color: 0x3b3529, metalness: 0.82, roughness: 0.32 });
  const bullBody = new THREE.Group();
  bullBody.position.set(0, 2.02, 0);
  // Gövde & sağrı & güçlü boyun
  const barrel = new THREE.Mesh(new THREE.CapsuleGeometry(0.46, 1.05, 8, 16), bronzeMat);
  barrel.rotation.x = Math.PI / 2;
  barrel.scale.set(0.95, 1, 1.06);
  barrel.castShadow = true;
  const shoulder = new THREE.Mesh(new THREE.SphereGeometry(0.5, 14, 12), bronzeMat);
  shoulder.position.set(0, 0.08, 0.52);
  shoulder.scale.set(0.96, 1.08, 0.92);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 10), bronzeMat);
  head.position.set(0, -0.02, 1.05);
  head.scale.set(0.86, 0.92, 1.18);
  const muzzle = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 0.25, 10), bronzeMat);
  muzzle.rotation.x = Math.PI / 2 + 0.35;
  muzzle.position.set(0, -0.14, 1.28);
  // Kıvrımlı boynuzlar
  [-1, 1].forEach((side) => {
    const hCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.2, 0.12, 0.98),
      new THREE.Vector3(side * 0.44, 0.28, 1.05),
      new THREE.Vector3(side * 0.36, 0.48, 1.22),
    ]);
    const horn = new THREE.Mesh(new THREE.TubeGeometry(hCurve, 10, 0.045, 7, false), bronzeMat);
    bullBody.add(horn);
    // Ön/arka bacaklar
    const fLeg = new THREE.Mesh(new THREE.CapsuleGeometry(0.1, 0.55, 5, 8), bronzeMat);
    fLeg.position.set(side * 0.28, -0.38, 0.55 + side * 0.1);
    fLeg.rotation.x = side > 0 ? -0.25 : 0.2;
    const bLeg = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.56, 5, 8), bronzeMat);
    bLeg.position.set(side * 0.28, -0.36, -0.58 - side * 0.08);
    bLeg.rotation.x = side > 0 ? 0.22 : -0.18;
    bullBody.add(fLeg, bLeg);
  });
  const tailCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.15, -0.82),
    new THREE.Vector3(0.08, -0.15, -1.04),
    new THREE.Vector3(-0.04, -0.5, -1.02),
  ]);
  bullBody.add(barrel, shoulder, head, muzzle, new THREE.Mesh(new THREE.TubeGeometry(tailCurve, 8, 0.035, 6, false), bronzeMat));
  bullGroup.add(bullBody);
  scene.add(bullGroup);
  colliders.push({ minX: -1.45, maxX: 1.45, minZ: -6.0, maxZ: -2.0, topY: 1.55 });
  registerParkour(0, -4, 3.3, 4.3, 1.55, 'climb', 0);

  // 2) Nostaljik Moda–Kadıköy T3 Tramvayı (Düzeltilmiş kavisli tavan, ayrı pencereler, tekerlekler, elmas pantograf!)
  const catenary = new THREE.Mesh(
    new THREE.CylinderGeometry(0.018, 0.018, 84, 4),
    new THREE.MeshBasicMaterial({ color: 0x191a1d })
  );
  catenary.rotation.x = Math.PI / 2;
  catenary.position.set(0, 5.15, 42);
  scene.add(catenary);

  // Katener direkleri (kaldırım kenarında gerçeğe uygun asma tel kolları)
  [12, 34, 56, 76].forEach((pz) => {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 5.3, 8), bollardMat);
    pole.position.set(-8.6, 2.65, pz);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(9.0, 0.06, 0.06), bollardMat);
    arm.position.set(-4.2, 5.18, pz);
    scene.add(pole, arm);
  });

  const tram = new THREE.Group();
  tram.position.set(0, 0, 26);

  const tramRed = new THREE.MeshStandardMaterial({ color: 0x9e1f1c, roughness: 0.34, metalness: 0.32 });
  const tramCream = new THREE.MeshStandardMaterial({ color: 0xe3d7be, roughness: 0.45, metalness: 0.1 });
  const tramSteel = new THREE.MeshStandardMaterial({ color: 0x22262b, roughness: 0.48, metalness: 0.78 });
  const tramBrass = new THREE.MeshStandardMaterial({ color: 0xc9a24b, roughness: 0.28, metalness: 0.85 });
  const tramGlassMat = new THREE.MeshPhysicalMaterial({
    color: 0xffd58f,
    emissive: 0xd98a2b,
    emissiveIntensity: 0.65,
    roughness: 0.12,
    clearcoat: 0.8,
  });

  // Alt şasi & tekerlek takımı (raylara tam oturan çelik tekerlekler)
  const chassis = new THREE.Mesh(new THREE.BoxGeometry(1.92, 0.36, 7.6), tramSteel);
  chassis.position.y = 0.52;
  tram.add(chassis);
  const wheelGeo = new THREE.CylinderGeometry(0.28, 0.28, 0.14, 16);
  wheelGeo.rotateZ(Math.PI / 2);
  [-0.72, 0.72].forEach((wx) => {
    [-2.4, -1.35, 1.35, 2.4].forEach((wz) => {
      const tw = new THREE.Mesh(wheelGeo, tramSteel);
      tw.position.set(wx, 0.31, wz);
      tram.add(tw);
    });
  });

  // Ön / arka çelik tampon & koruyucu ızgara
  [-3.95, 3.95].forEach((bz) => {
    const bumper = new THREE.Mesh(new THREE.BoxGeometry(2.08, 0.2, 0.24), tramSteel);
    bumper.position.set(0, 0.46, bz);
    tram.add(bumper);
  });

  // Alt kırmızı gövde + pirinç kuşak şeridi
  const tramLower = new THREE.Mesh(new THREE.BoxGeometry(2.14, 1.05, 7.8), tramRed);
  tramLower.position.y = 1.18;
  tramLower.castShadow = true;
  tramLower.receiveShadow = true;
  tram.add(tramLower);

  const beltTrim = new THREE.Mesh(new THREE.BoxGeometry(2.18, 0.07, 7.84), tramBrass);
  beltTrim.position.y = 1.72;
  tram.add(beltTrim);

  // Üst krem iç kabin çekirdeği (sıcak aydınlatmalı) + pencere direkleri (gerçek cam bölmeler!)
  const tramUpperCore = new THREE.Mesh(new THREE.BoxGeometry(2.02, 1.02, 7.4), tramGlassMat);
  tramUpperCore.position.y = 2.24;
  tram.add(tramUpperCore);

  // Sağ ve sol pencere çerçeve direkleri
  const pillarGeo = new THREE.BoxGeometry(0.14, 1.08, 0.16);
  [-3.4, -2.1, -0.7, 0.7, 2.1, 3.4].forEach((pz) => {
    [-1.02, 1.02].forEach((px) => {
      const pil = new THREE.Mesh(pillarGeo, tramCream);
      pil.position.set(px, 2.25, pz);
      tram.add(pil);
    });
  });
  // Ön ve arka krem köşe direkleri + alt pencere pervazı
  [-3.76, 3.76].forEach((fz) => {
    [-0.98, 0.98].forEach((fx) => {
      const cp = new THREE.Mesh(new THREE.BoxGeometry(0.22, 1.08, 0.22), tramCream);
      cp.position.set(fx, 2.25, fz);
      tram.add(cp);
    });
    const endMid = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.06, 0.14), tramCream);
    endMid.position.set(0, 2.25, fz);
    tram.add(endMid);
  });

  // Üst saçak & DOĞRU YÖNDE kavisli krem tavan (Z ekseni boyunca!)
  const eave = new THREE.Mesh(new THREE.BoxGeometry(2.22, 0.14, 7.95), tramCream);
  eave.position.y = 2.82;
  tram.add(eave);

  // Doğrudan Shape + ExtrudeGeometry ile kusursuz kemerli tavan (Z ekseni boyunca!)
  const rShape = new THREE.Shape();
  rShape.moveTo(-1.05, 0);
  rShape.quadraticCurveTo(0, 0.56, 1.05, 0);
  rShape.lineTo(-1.05, 0);
  const archRoofGeo = new THREE.ExtrudeGeometry(rShape, { depth: 7.7, bevelEnabled: true, bevelThickness: 0.08, bevelSize: 0.04, bevelSegments: 2 });
  archRoofGeo.translate(0, 0, -3.85);
  const tramRoof = new THREE.Mesh(archRoofGeo, tramCream);
  tramRoof.position.y = 2.86;
  tramRoof.castShadow = true;
  tram.add(tramRoof);

  // Hat tabelası (T3 KADIKÖY - MODA)
  const tramDestTex = textures.createSignTexture('T3 MODA', 'KADIKÖY', '#1c2620', '#ffe09c', '#c9a24b');
  const destMat = new THREE.MeshStandardMaterial({ map: tramDestTex, emissive: 0xffd280, emissiveMap: tramDestTex, emissiveIntensity: 0.55 });
  [-3.9, 3.9].forEach((dz) => {
    const board = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.28, 0.06), destMat);
    board.position.set(0, 3.06, dz);
    tram.add(board);

    const hlHousing = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.2, 0.14, 14), tramBrass);
    hlHousing.rotation.x = Math.PI / 2;
    hlHousing.position.set(0, 1.24, dz + (dz > 0 ? 0.04 : -0.04));
    const hlGlass = new THREE.Mesh(new THREE.CircleGeometry(0.14, 12), new THREE.MeshBasicMaterial({ color: 0xffebb8 }));
    hlGlass.position.set(0, 1.24, dz + (dz > 0 ? 0.12 : -0.12));
    if (dz < 0) hlGlass.rotation.y = Math.PI;
    tram.add(hlHousing, hlGlass);
  });

  // Gerçek elmas (diamond) pantograf — üst katener teline (y=5.15) tam değer!
  const pantoBase = new THREE.Group();
  pantoBase.position.y = 3.24;
  const makeRod = (x1, y1, z1, x2, y2, z2) => {
    const a = new THREE.Vector3(x1, y1, z1);
    const b = new THREE.Vector3(x2, y2, z2);
    const len = a.distanceTo(b);
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, len, 6), tramSteel);
    rod.position.copy(a).add(b).multiplyScalar(0.5);
    rod.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.sub(a).normalize());
    return rod;
  };
  [-0.28, 0.28].forEach((px) => {
    pantoBase.add(makeRod(px, 0, -0.35, px, 0.95, -0.82));
    pantoBase.add(makeRod(px, 0, 0.35, px, 0.95, 0.82));
    pantoBase.add(makeRod(px, 0.95, -0.82, px, 1.88, 0));
    pantoBase.add(makeRod(px, 0.95, 0.82, px, 1.88, 0));
  });
  const bow = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.04, 0.08), tramSteel);
  bow.position.y = 1.9;
  pantoBase.add(bow);
  tram.add(pantoBase);

  scene.add(tram);

  // 3) Kırmızı Simit Arabası (Kadıköy klasiği!)
  const simitCart = new THREE.Group();
  simitCart.position.set(-10.8, 0.18, -12.2);
  const cartRed = new THREE.MeshStandardMaterial({ color: 0xa6211e, roughness: 0.35, metalness: 0.35 });
  const cartGlass = new THREE.MeshPhysicalMaterial({ color: 0xe8eff5, transparent: true, opacity: 0.32, roughness: 0.08, clearcoat: 1 });
  const cartBase = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.85, 1.45), cartRed);
  cartBase.position.y = 0.56;
  cartBase.castShadow = true;
  const cartCase = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.58, 1.38), cartGlass);
  cartCase.position.y = 1.26;
  const cartRoof = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.1, 1.56), cartRed);
  cartRoof.position.y = 1.62;
  // Altın simit halkaları
  const simitMat = new THREE.MeshStandardMaterial({ color: 0xc27e2b, roughness: 0.85 });
  for (let i = 0; i < 6; i++) {
    const sm = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.025, 6, 12), simitMat);
    sm.position.set((i % 2 === 0 ? -0.15 : 0.15), 1.06 + Math.floor(i / 2) * 0.07, -0.35 + (i % 3) * 0.35);
    sm.rotation.x = Math.PI / 2;
    simitCart.add(sm);
  }
  simitCart.add(cartBase, cartCase, cartRoof);
  scene.add(simitCart);
  registerParkour(-10.8, -12.2, 0.95, 1.55, 1.85, 'vault', 0.18);

  // 4) İstanbul Sokak İsim Tabelaları
  const addStreetSign = (x, z, text, sub) => {
    const tex = textures.createSignTexture(text, sub, '#a62624', '#f4eee4', '#e8dfd1');
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 3.2, 8), bollardMat);
    pole.position.set(x, 1.6, z);
    const plate = new THREE.Mesh(
      new THREE.BoxGeometry(1.85, 0.42, 0.06),
      new THREE.MeshStandardMaterial({ map: tex, roughness: 0.4 })
    );
    plate.position.set(x, 3.1, z);
    scene.add(pole, plate);
  };
  addStreetSign(-9.2, -10.5, 'BAHARİYE CD.', 'KADIKÖY');
  addStreetSign(9.2, 10.5, 'MODA CAD.', 'ALTİYOL');

  // 5) Watch Dogs 2 Tarzı Parkur Engelleri & Çatıya Çıkış Kasaları/Bariyerleri
  const barrierMat = new THREE.MeshStandardMaterial({ color: 0xb8402b, roughness: 0.72 });
  const concMat = new THREE.MeshStandardMaterial({ color: 0x6c6862, roughness: 0.92 });
  const crateMat = new THREE.MeshStandardMaterial({ color: 0x735232, roughness: 0.88 });
  const scaffoldMat = new THREE.MeshStandardMaterial({ color: 0x3b4047, metalness: 0.78, roughness: 0.42 });

  // Zıplanabilir / vault yapılabilir beton & kırmızı bariyerler
  [
    [-4.8, -22, 0, 2.2, 0.95, 0.55],
    [4.6, 2, 0.15, 2.2, 0.95, 0.55],
    [-4.2, 20, -0.1, 2.2, 0.95, 0.55],
  ].forEach(([bx, bz, rot, w, h, d]) => {
    const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), barrierMat);
    b.position.set(bx, h / 2, bz);
    b.rotation.y = rot;
    b.castShadow = true;
    const base = new THREE.Mesh(new THREE.BoxGeometry(w * 1.04, 0.25, d * 1.25), concMat);
    base.position.set(bx, 0.125, bz);
    base.rotation.y = rot;
    scene.add(b, base);
    registerParkour(bx, bz, w, d + 0.2, h + 0.05, 'vault', 0);
  });

  // Katlı tırmanılabilir ahşap palet & kasa parkur rotası (dükkan tentelerine ve otobüs durağına çıkış!)
  const addCrate = (x, z, w, h, d, baseY = 0.18, mat = crateMat) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, baseY + h / 2, z);
    m.castShadow = true;
    m.receiveShadow = true;
    scene.add(m);
    registerParkour(x, z, w, d, baseY + h, h <= 1.25 ? 'vault' : 'climb', baseY);
  };
  addCrate(-13.8, -1.5, 1.8, 1.15, 1.8);
  addCrate(-13.8, 0.4, 1.8, 2.05, 1.8);
  addCrate(-13.6, 10.6, 1.6, 1.1, 1.6);
  addCrate(-13.6, 12.2, 1.6, 2.1, 1.6);
  addCrate(13.6, -2.5, 1.8, 1.15, 1.8);
  addCrate(13.6, -0.7, 1.8, 2.35, 1.8, 0.18, scaffoldMat);
  addCrate(13.6, 1.2, 1.8, 3.45, 1.8, 0.18, scaffoldMat);
  // Tırmanılabilir dükkan tenteleri (yüksekliği ~3.6m civarı)
  registerParkour(-14.3, -26, 2.2, 13, 3.9, 'climb', 0.18);
  registerParkour(-14.3, -12, 2.2, 11, 3.9, 'climb', 0.18);
  registerParkour(-14.3, 16, 2.2, 13, 3.9, 'climb', 0.18);
  registerParkour(14.3, -22, 2.2, 13, 3.9, 'climb', 0.18);
  registerParkour(14.3, 14, 2.2, 12, 3.9, 'climb', 0.18);

  // Doğu Köprü Girişi Tabelası (Kadıköy -> Marmara Köprüsü -> Yalova KESİNTİSİZ!)
  const gateGroup = new THREE.Group();
  gateGroup.position.set(72, 0, 0);
  gateGroup.rotation.y = -Math.PI / 2;
  const poleM = new THREE.MeshStandardMaterial({ color: 0x3b3f44, metalness: 0.72, roughness: 0.42 });
  [-10.5, 10.5].forEach((px) => {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 7.6, 10), poleM);
    p.position.set(px, 3.8, 0);
    gateGroup.add(p);
  });
  const signTex = textures.createHighwaySign('YALOVA · ELMALI →', 'OSMANGAZİ KÖPRÜSÜ · 150 M');
  const hwSign = new THREE.Mesh(
    new THREE.BoxGeometry(11.8, 3.2, 0.25),
    new THREE.MeshStandardMaterial({
      map: signTex,
      emissive: 0xffffff,
      emissiveMap: signTex,
      emissiveIntensity: 0.42,
      roughness: 0.4,
    })
  );
  hwSign.position.set(0, 6.6, 0);
  gateGroup.add(hwSign);
  scene.add(gateGroup);

  // Ufuk silüet binaları (Doğu Marmara Köprüsü koridoru AÇIK bırakılır!)
  const skylineMat = new THREE.MeshStandardMaterial({ color: 0x1b1f29, roughness: 0.94 });
  for (let i = 0; i < 28; i++) {
    const ang = (i / 28) * Math.PI * 2;
    if (Math.cos(ang) > 0.35 && Math.abs(Math.sin(ang)) < 0.65) continue;
    const rad = 135 + Math.random() * 28;
    const bh = 24 + Math.random() * 44;
    const bw = 12 + Math.random() * 14;
    const box = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bw * 0.85), skylineMat);
    box.position.set(Math.cos(ang) * rad, bh / 2 - 2, Math.sin(ang) * rad);
    box.rotation.y = ang;
    scene.add(box);
  }

  // Galata Kulesi silüeti (kuzey-batı ufku)
  const galata = new THREE.Group();
  galata.position.set(-72, 0, -106);
  const gShaft = new THREE.Mesh(new THREE.CylinderGeometry(3.8, 4.6, 36, 16), skylineMat);
  gShaft.position.y = 18;
  const gBalcony = new THREE.Mesh(new THREE.CylinderGeometry(4.5, 4.5, 1.8, 16), skylineMat);
  gBalcony.position.y = 36;
  const gCone = new THREE.Mesh(new THREE.ConeGeometry(4.4, 15, 16), skylineMat);
  gCone.position.y = 44.5;
  galata.add(gShaft, gBalcony, gCone);
  scene.add(galata);

  // İstanbul Cami Silüeti (büyük kubbe + iki ince minare)
  const mosque = new THREE.Group();
  mosque.position.set(66, 0, -110);
  const mBase = new THREE.Mesh(new THREE.BoxGeometry(24, 12, 20), skylineMat);
  mBase.position.y = 6;
  const mDome = new THREE.Mesh(new THREE.SphereGeometry(10.5, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.52), skylineMat);
  mDome.position.y = 12;
  mosque.add(mBase, mDome);
  [-14, 14].forEach((mx) => {
    const min = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 1.05, 34, 10), skylineMat);
    min.position.set(mx, 17, 6);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.8, 5, 10), skylineMat);
    tip.position.set(mx, 36, 6);
    mosque.add(min, tip);
  });
  scene.add(mosque);

  // 15 Temmuz Şehitler (Boğaziçi) Köprüsü silüeti
  const bridge = new THREE.Group();
  bridge.position.set(0, 0, -132);
  const bGlow = new THREE.MeshBasicMaterial({ color: 0xe8a15c });
  const deck = new THREE.Mesh(new THREE.BoxGeometry(170, 2.2, 6), skylineMat);
  deck.position.y = 18;
  bridge.add(deck);
  [-44, 44].forEach((tx) => {
    [-3, 3].forEach((tz) => {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(2.8, 52, 2.8), skylineMat);
      leg.position.set(tx, 26, tz);
      bridge.add(leg);
    });
    const cross = new THREE.Mesh(new THREE.BoxGeometry(2.2, 2.4, 8), skylineMat);
    cross.position.set(tx, 42, 0);
    const bLight = new THREE.Mesh(new THREE.SphereGeometry(1.1, 8, 8), bGlow);
    bLight.position.set(tx, 53, 0);
    bridge.add(cross, bLight);
  });
  const cablePts = [];
  for (let i = 0; i <= 16; i++) {
    const t = i / 16;
    const x = THREE.MathUtils.lerp(-44, 44, t);
    const y = 50 - Math.sin(t * Math.PI) * 30;
    cablePts.push(new THREE.Vector3(x, y, 0));
  }
  const bCable = new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(cablePts), 24, 0.35, 6, false),
    bGlow
  );
  bridge.add(bCable);
  scene.add(bridge);

  // =========================================================================
  // 2) KESİNTİSİZ MARMARA KÖPRÜSÜ (x = 76 .. 184) — Kadıköy ↔ Yalova Tek Harita!
  // =========================================================================
  const yx = ZONES.yalova.originX;

  // Geniş Marmara Denizi (köprünün altı + Yalova sahilinin tamamı!)
  const seaMat = new THREE.ShaderMaterial({
    uniforms: {
      time: { value: 0 },
      deepColor: { value: new THREE.Color(0x0f2230) },
      shallowColor: { value: new THREE.Color(0x234457) },
      glintColor: { value: new THREE.Color(0xe69f5c) },
    },
    vertexShader: `
      uniform float time;
      varying vec3 vPos;
      varying float vWave;
      void main() {
        vec3 p = position;
        float w = sin(p.x * 0.1 + time * 1.4) * 0.22 + cos(p.y * 0.14 + time * 1.1) * 0.16;
        p.z += w;
        vWave = w;
        vPos = (modelMatrix * vec4(p, 1.0)).xyz;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 deepColor;
      uniform vec3 shallowColor;
      uniform vec3 glintColor;
      varying float vWave;
      void main() {
        float m = smoothstep(-0.28, 0.28, vWave);
        vec3 col = mix(deepColor, shallowColor, m);
        col += glintColor * pow(max(m, 0.0), 4.0) * 0.24;
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(780, 420, 64, 32), seaMat);
  sea.rotation.x = -Math.PI / 2;
  sea.position.set(170, -0.45, 72);
  scene.add(sea);

  // Sürülebilir 4 şeritli Marmara / Osmangazi Asma Köprüsü (x = 76 .. 184)
  const bridgeLen = 112;
  const bridgeCenterX = 130;
  const brDeck = new THREE.Mesh(new THREE.BoxGeometry(bridgeLen, 0.9, 19.6), roadMat);
  brDeck.position.set(bridgeCenterX, -0.42, 0);
  brDeck.receiveShadow = true;
  scene.add(brDeck);

  // Köprü çelik korkulukları (denize düşmeyi önleyen bariyerler)
  const railBarMat = new THREE.MeshStandardMaterial({ color: 0x3b424c, metalness: 0.78, roughness: 0.36 });
  [-9.8, 9.8].forEach((rz) => {
    const gr = new THREE.Mesh(new THREE.BoxGeometry(bridgeLen, 1.15, 0.45), railBarMat);
    gr.position.set(bridgeCenterX, 0.58, rz);
    scene.add(gr);
    colliders.push({
      minX: bridgeCenterX - bridgeLen / 2,
      maxX: bridgeCenterX + bridgeLen / 2,
      minZ: rz - 0.35,
      maxZ: rz + 0.35,
      topY: 1.2,
    });
  });

  // Köprü şerit çizgileri
  for (let bx = 80; bx < 180; bx += 7) {
    const dash = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 0.24), stripeMat);
    dash.rotation.x = -Math.PI / 2;
    dash.position.set(bx, 0.04, 0);
    scene.add(dash);
  }

  // Osmangazi Tarzı H-Kule Pilonlar & Asma Halatlar
  const pylonMat = new THREE.MeshStandardMaterial({ color: 0xbac0c7, roughness: 0.52, metalness: 0.35 });
  const cableGlowMat = new THREE.MeshBasicMaterial({ color: 0xe8b26b });
  [104, 156].forEach((px) => {
    [-10.4, 10.4].forEach((pz) => {
      const col = new THREE.Mesh(new THREE.BoxGeometry(2.6, 46, 2.2), pylonMat);
      col.position.set(px, 21, pz);
      col.castShadow = true;
      scene.add(col);
      const topBeacon = new THREE.Mesh(new THREE.SphereGeometry(0.6, 8, 8), new THREE.MeshBasicMaterial({ color: 0xff4a3a }));
      topBeacon.position.set(px, 44.6, pz);
      scene.add(topBeacon);
    });
    const beamTop = new THREE.Mesh(new THREE.BoxGeometry(2.0, 2.2, 22), pylonMat);
    beamTop.position.set(px, 38, 0);
    scene.add(beamTop);
    const beamMid = new THREE.Mesh(new THREE.BoxGeometry(1.8, 1.8, 22), pylonMat);
    beamMid.position.set(px, 22, 0);
    scene.add(beamMid);
  });

  [-10.4, 10.4].forEach((cz) => {
    const cPts = [];
    for (let i = 0; i <= 16; i++) {
      const t = i / 16;
      const x = THREE.MathUtils.lerp(76, 184, t);
      const d1 = Math.abs(x - 104);
      const d2 = Math.abs(x - 156);
      const near = Math.min(d1, d2);
      const y = x > 104 && x < 156
        ? 14 + Math.pow(Math.abs(x - 130) / 26, 2) * 28
        : Math.max(2, 42 - near * 1.45);
      cPts.push(new THREE.Vector3(x, y, cz));
    }
    const cTube = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(cPts), 24, 0.24, 6, false), cableGlowMat);
    scene.add(cTube);
  });

  // Köprü lambaları
  [88, 118, 142, 172].forEach((lx) => {
    createStreetLamp(scene, lx, -9.2, 0, lampLights, coneMats);
    createStreetLamp(scene, lx, 9.2, Math.PI, lampLights, coneMats);
  });

  // =========================================================================
  // 3) YALOVA (ELMALI / SAHİL) — 200x200 m Kesintisiz Geniş Harita
  // =========================================================================
  const yGround = new THREE.Mesh(new THREE.PlaneGeometry(210, 210), roadMat);
  yGround.rotation.x = -Math.PI / 2;
  yGround.position.set(yx + 16, 0, 0);
  yGround.receiveShadow = true;
  scene.add(yGround);

  // Yalova İDO Feribot İskelesi + dalgada sallanan Marmara Teknesi
  const pier = new THREE.Mesh(
    new THREE.BoxGeometry(9.2, 0.45, 22),
    new THREE.MeshStandardMaterial({ color: 0x524536, roughness: 0.88 })
  );
  pier.position.set(yx, 0.22, 56);
  scene.add(pier);
  registerParkour(yx, 56, 9.2, 22, 0.45, 'vault', 0);

  const idoTex = textures.createSignTexture('YALOVA İDO', 'FERİBOT İSKELESİ · PENDİK', '#1b3e68', '#f2efe6', '#e6b13c');
  const idoSign = new THREE.Mesh(
    new THREE.BoxGeometry(6.4, 1.4, 0.18),
    new THREE.MeshStandardMaterial({ map: idoTex, emissive: 0xffffff, emissiveMap: idoTex, emissiveIntensity: 0.35 })
  );
  idoSign.position.set(yx, 4.1, 47);
  scene.add(idoSign);
  [-3, 3].forEach((px) => {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 4.2, 8), bollardMat);
    post.position.set(yx + px, 2.1, 47);
    scene.add(post);
  });

  // Dalgalarda salınan Marmara feribotu / gezi teknesi
  const ferry = new THREE.Group();
  ferry.position.set(yx - 16, 0.2, 74);
  const hull = new THREE.Mesh(
    new THREE.BoxGeometry(6.4, 1.8, 16),
    new THREE.MeshStandardMaterial({ color: 0x1e3858, roughness: 0.42 })
  );
  hull.position.y = 0.6;
  const cabin = new THREE.Mesh(
    new THREE.BoxGeometry(5.2, 2.2, 10.5),
    new THREE.MeshStandardMaterial({ color: 0xd9d4ca, roughness: 0.65 })
  );
  cabin.position.set(0, 2.5, -0.5);
  const fWin = new THREE.Mesh(
    new THREE.BoxGeometry(5.28, 0.9, 8.8),
    new THREE.MeshStandardMaterial({ color: 0xffd28c, emissive: 0xffaa44, emissiveIntensity: 0.8 })
  );
  fWin.position.set(0, 2.7, -0.5);
  ferry.add(hull, cabin, fWin);
  scene.add(ferry);

  // Yalova Yürüyen Köşk silüeti + Büyük Çınar Ağacı
  const kosk = new THREE.Group();
  kosk.position.set(yx + 28, 0.18, 22);
  const kWall = new THREE.Mesh(new THREE.BoxGeometry(9.5, 6.2, 7.5), new THREE.MeshStandardMaterial({ color: 0xd9d2c4, roughness: 0.82 }));
  kWall.position.y = 3.1;
  kWall.castShadow = true;
  const kRoof = new THREE.Mesh(new THREE.ConeGeometry(7.2, 2.8, 4), new THREE.MeshStandardMaterial({ color: 0x7c3424, roughness: 0.78 }));
  kRoof.rotation.y = Math.PI / 4;
  kRoof.position.y = 7.6;
  kosk.add(kWall, kRoof);
  scene.add(kosk);
  createStreetTree(scene, textures.leafCardMap, yx + 35, 22, 1.85);
  colliders.push({ minX: yx + 23.2, maxX: yx + 32.8, minZ: 18.2, maxZ: 25.8, topY: 6.4 });
  registerParkour(yx + 28, 22, 9.6, 7.6, 6.4, 'climb', 0.18);

  // Osmangazi Köprüsü uzak kule silüeti
  const ogBridge = new THREE.Group();
  ogBridge.position.set(yx - 42, 0, 152);
  const ogDeck = new THREE.Mesh(new THREE.BoxGeometry(160, 2, 5), skylineMat);
  ogDeck.position.y = 14;
  ogBridge.add(ogDeck);
  [-38, 38].forEach((tx) => {
    const tL = new THREE.Mesh(new THREE.BoxGeometry(2.6, 44, 2.6), skylineMat);
    tL.position.set(tx, 22, 0);
    const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.9, 6, 6), new THREE.MeshBasicMaterial({ color: 0xe64c3c }));
    beacon.position.set(tx, 45, 0);
    ogBridge.add(tL, beacon);
  });
  scene.add(ogBridge);

  // Yalova parkur kasaları
  addCrate(yx - 12, 6, 1.8, 1.2, 1.8, 0.18);
  addCrate(yx + 12, -8, 2.0, 1.15, 2.0, 0.18);

  const ySw1 = new THREE.Mesh(new THREE.BoxGeometry(44, 0.18, 70), swMat);
  ySw1.position.set(yx - 32, 0.09, -10);
  const ySw2 = new THREE.Mesh(new THREE.BoxGeometry(44, 0.18, 70), swMat);
  ySw2.position.set(yx + 32, 0.09, -10);
  scene.add(ySw1, ySw2);

  wallMaterials.push(
    createBuilding(scene, textures, colliders, {
      x: yx - 26, z: -20, w: 12, d: 11, h: 9.5, facadeIdx: 0, rotY: Math.PI / 2, balconySide: 'road',
      sign: { title: "KURT'UN EVİ", sub: 'ELMALI · YALOVA', bg: '#2e3c36', fg: '#f0e7d8', accent: '#d9aa4e', awning: '#222d28' },
    }).wallMat
  );
  wallMaterials.push(
    createBuilding(scene, textures, colliders, {
      x: yx - 30, z: 24, w: 16, d: 13, h: 11.5, facadeIdx: 2, rotY: Math.PI / 2, balconySide: 'road',
      sign: { title: 'MALİKANE', sub: 'ÖZEL MÜLK', bg: '#2c2224', fg: '#ece2d5', accent: '#c95042', awning: '#1f1819' },
    }).wallMat
  );

  // Benzin İstasyonu + pompalar
  const gasCanopy = new THREE.Mesh(
    new THREE.BoxGeometry(14, 0.55, 9),
    new THREE.MeshStandardMaterial({ color: 0x1b4e3a, roughness: 0.48, metalness: 0.25 })
  );
  gasCanopy.position.set(yx + 24, 4.6, -24);
  gasCanopy.castShadow = true;
  scene.add(gasCanopy);
  [-5, 5].forEach((px) => {
    [-3, 3].forEach((pz) => {
      const col = new THREE.Mesh(
        new THREE.CylinderGeometry(0.22, 0.24, 4.6, 10),
        new THREE.MeshStandardMaterial({ color: 0xd0cac0, roughness: 0.55 })
      );
      col.position.set(yx + 24 + px, 2.3, -24 + pz);
      scene.add(col);
    });
  });

  // Yalova Feneri + döner ışık hüzmesi
  const lighthouse = new THREE.Group();
  lighthouse.position.set(yx + 34, 0, 48);
  const lhTower = new THREE.Mesh(
    new THREE.CylinderGeometry(1.15, 2.2, 16, 16),
    new THREE.MeshStandardMaterial({ color: 0xcbc5b9, roughness: 0.8 })
  );
  lhTower.position.y = 8;
  lhTower.castShadow = true;
  const lhCap = new THREE.Mesh(
    new THREE.CylinderGeometry(1.3, 1.3, 1.8, 16),
    new THREE.MeshStandardMaterial({ color: 0xffd58a, emissive: 0xffaa44, emissiveIntensity: 1.5, roughness: 0.2 })
  );
  lhCap.position.y = 16.5;
  const lhRoof = new THREE.Mesh(
    new THREE.ConeGeometry(1.65, 1.8, 16),
    new THREE.MeshStandardMaterial({ color: 0x7c2a24, roughness: 0.72 })
  );
  lhRoof.position.y = 18.2;
  const lhBeamPivot = new THREE.Group();
  lhBeamPivot.position.y = 16.5;
  const lhBeamGeo = new THREE.ConeGeometry(4.5, 34, 14, 1, true);
  lhBeamGeo.rotateZ(-Math.PI / 2);
  lhBeamGeo.translate(17, 0, 0);
  const lhBeam = new THREE.Mesh(
    lhBeamGeo,
    new THREE.MeshBasicMaterial({
      color: 0xffe0a3,
      transparent: true,
      opacity: 0.14,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    })
  );
  lhBeamPivot.add(lhBeam);
  lighthouse.add(lhTower, lhCap, lhRoof, lhBeamPivot);
  scene.add(lighthouse);

  const yReturn = new THREE.Group();
  yReturn.position.set(188, 0, 0);
  yReturn.rotation.y = Math.PI / 2;
  [-10.5, 10.5].forEach((px) => {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 7.6, 10), poleM);
    p.position.set(px, 3.8, 0);
    yReturn.add(p);
  });
  const ySignTex = textures.createHighwaySign('← KADIKÖY MERKEZ', 'OSMANGAZİ KÖPRÜSÜ · İSTANBUL');
  const ySign = new THREE.Mesh(
    new THREE.BoxGeometry(11.8, 3.2, 0.25),
    new THREE.MeshStandardMaterial({ map: ySignTex, emissive: 0xffffff, emissiveMap: ySignTex, emissiveIntensity: 0.42, roughness: 0.4 })
  );
  ySign.position.set(0, 6.6, 0);
  yReturn.add(ySign);
  scene.add(yReturn);

  [
    [yx - 14, -30, 1.1],
    [yx - 14, 14, 1.2],
    [yx + 14, 24, 1.05],
    [yx + 18, 42, 1.15],
  ].forEach(([tx, tz, sc]) => createStreetTree(scene, textures.leafCardMap, tx, tz, sc));

  createStreetLamp(scene, yx - 8.6, -16, Math.PI / 2, lampLights, coneMats);
  createStreetLamp(scene, yx + 8.6, 16, -Math.PI / 2, lampLights, coneMats);

  // Uçan martılar/güvercinler
  const birds = [];
  const birdMat = new THREE.MeshStandardMaterial({ color: 0x2c2b29, roughness: 0.85, side: THREE.DoubleSide });
  const wingGeo = new THREE.PlaneGeometry(0.5, 0.18);
  for (let i = 0; i < 16; i++) {
    const bg = new THREE.Group();
    const lw = new THREE.Mesh(wingGeo, birdMat);
    lw.position.x = -0.22;
    const rw = new THREE.Mesh(wingGeo, birdMat);
    rw.position.x = 0.22;
    bg.add(lw, rw);
    const center = i < 10 ? 0 : yx;
    bg.userData = {
      centerX: center,
      centerZ: (Math.random() - 0.5) * 40,
      radius: 14 + Math.random() * 24,
      height: 13 + Math.random() * 14,
      speed: 0.28 + Math.random() * 0.24,
      phase: Math.random() * Math.PI * 2,
      lw,
      rw,
    };
    scene.add(bg);
    birds.push(bg);
  }

  return {
    colliders,
    parkourProps,
    wallMaterials,
    lampLights,
    coneMats,
    roadMaterials,
    sea,
    getGroundHeight(x, z, feetY = 0) {
      let best = 0;
      // Marmara Köprüsü (düz asfalt tabliye)
      if (x >= 76 && x <= 184) {
        best = 0;
      } else if (x < 76) {
        // Kadıköy kaldırımları (y=0.18)
        if (Math.abs(x) > 8.2 && Math.abs(z) > 8.2) best = 0.18;
      } else {
        // Yalova kaldırımları (ana doğu-batı caddesi açık)
        const lx = x - yx;
        if (Math.abs(lx) > 10 && Math.abs(z) > 9.5 && z > -55 && z < 38) best = 0.18;
      }
      for (let i = 0; i < parkourProps.length; i++) {
        const pp = parkourProps[i];
        if (x >= pp.minX && x <= pp.maxX && z >= pp.minZ && z <= pp.maxZ) {
          if (feetY >= pp.topY - 0.52 && pp.topY > best) {
            best = pp.topY;
          }
        }
      }
      return best;
    },
    update(time) {
      seaMat.uniforms.time.value = time;
      lhBeamPivot.rotation.y = time * 0.72;
      // Nostaljik Moda T3 Tramvayı: yumuşak hızlan -> ilerle -> durakta bekle -> geri dön
      const cycle = 28; // tam gidiş-dönüş süresi (sn)
      const u = (time % cycle) / cycle;
      let tPos;
      if (u < 0.36) {
        const p = u / 0.36;
        tPos = p * p * (3 - 2 * p); // smoothstep ileri
      } else if (u < 0.5) {
        tPos = 1; // Moda durağında bekle
      } else if (u < 0.86) {
        const p = (u - 0.5) / 0.36;
        tPos = 1 - p * p * (3 - 2 * p); // smoothstep geri
      } else {
        tPos = 0; // Kadıköy çıkış durağında bekle
      }
      tram.position.z = 12 + tPos * 56;
      // Marmara feribotu dalgada hafifçe salınır
      ferry.position.y = 0.18 + Math.sin(time * 1.15) * 0.16;
      ferry.rotation.z = Math.sin(time * 0.85) * 0.025;
      ferry.rotation.x = Math.cos(time * 0.72) * 0.015;
      birds.forEach((b) => {
        const d = b.userData;
        const a = time * d.speed + d.phase;
        b.position.set(
          d.centerX + Math.cos(a) * d.radius,
          d.height + Math.sin(time * 1.4 + d.phase) * 0.8,
          d.centerZ + Math.sin(a) * d.radius
        );
        b.rotation.y = -a;
        const flap = Math.sin(time * 8.5 + d.phase * 3) * 0.58;
        d.lw.rotation.z = flap;
        d.rw.rotation.z = -flap;
      });
    },
  };
}
