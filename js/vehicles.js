/**
 * Heykelsi, Eğimli Araç Sistemi (ExtrudeGeometry Profil + Bevel + Lathe Lastik + 5 Kollu Jant)
 * Kutu araba YOK! Her araç eğimli kaput, rüzgar açılı ön cam, kavisli tavan, çamurluk kemerleri,
 * krom ızgara, mercekli farlar, LED stop şeridi, çift egzoz, yan ayna ve disk frenli jantlara sahip.
 */

import * as THREE from 'three';

const VEHICLE_PRESETS = {
  sedan: {
    label: 'Sedan',
    color: 0x2a313b,
    length: 4.5,
    width: 1.88,
    beltH: 0.92,
    roofH: 1.44,
    hoodZ: 1.05,
    trunkZ: -1.42,
    windshieldTopZ: 0.36,
    rearGlassTopZ: -0.78,
    wheelBase: 2.78,
    maxSpeed: 30,
    accel: 20,
    handling: 2.38,
    wantedAdd: 1,
    hasSpoiler: false,
  },
  taxi: {
    label: 'Sarı Taksi',
    color: 0xd99b1e,
    length: 4.46,
    width: 1.86,
    beltH: 0.92,
    roofH: 1.45,
    hoodZ: 1.02,
    trunkZ: -1.4,
    windshieldTopZ: 0.35,
    rearGlassTopZ: -0.78,
    wheelBase: 2.76,
    maxSpeed: 29,
    accel: 21,
    handling: 2.46,
    wantedAdd: 1,
    hasTaxiSign: true,
  },
  police: {
    label: 'Polis Aracı',
    color: 0xcfd3d9,
    length: 4.62,
    width: 1.92,
    beltH: 0.94,
    roofH: 1.48,
    hoodZ: 1.1,
    trunkZ: -1.48,
    windshieldTopZ: 0.38,
    rearGlassTopZ: -0.82,
    wheelBase: 2.86,
    maxSpeed: 35,
    accel: 25,
    handling: 2.58,
    wantedAdd: 2,
    isPolice: true,
  },
  van: {
    label: 'Minibüs',
    color: 0x8b9198,
    length: 4.95,
    width: 2.02,
    beltH: 1.02,
    roofH: 1.94,
    hoodZ: 1.65,
    trunkZ: -2.28,
    windshieldTopZ: 1.25,
    rearGlassTopZ: -2.08,
    wheelBase: 3.12,
    maxSpeed: 24,
    accel: 15,
    handling: 1.98,
    wantedAdd: 1,
    isVan: true,
  },
  coupe: {
    label: 'Kırmızı Coupe',
    color: 0x8c2320,
    length: 4.42,
    width: 1.94,
    beltH: 0.85,
    roofH: 1.28,
    hoodZ: 0.85,
    trunkZ: -1.45,
    windshieldTopZ: 0.14,
    rearGlassTopZ: -0.92,
    wheelBase: 2.74,
    maxSpeed: 37,
    accel: 27,
    handling: 2.68,
    wantedAdd: 1,
    hasSpoiler: true,
  },
  hatch: {
    label: 'Hatchback',
    color: 0x2f4b5e,
    length: 4.08,
    width: 1.82,
    beltH: 0.9,
    roofH: 1.44,
    hoodZ: 0.94,
    trunkZ: -1.78,
    windshieldTopZ: 0.28,
    rearGlassTopZ: -1.32,
    wheelBase: 2.6,
    maxSpeed: 28,
    accel: 19,
    handling: 2.52,
    wantedAdd: 1,
  },
};

function createPlateCanvas(text) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 64;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#dddad2';
  ctx.fillRect(0, 0, 256, 64);
  ctx.fillStyle = '#1f4488';
  ctx.fillRect(0, 0, 34, 64);
  ctx.fillStyle = '#e8e4da';
  ctx.font = 'bold 20px Arial';
  ctx.fillText('TR', 4, 48);
  ctx.fillStyle = '#141518';
  ctx.font = 'bold 34px "Oswald", Arial';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 144, 34);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Yumuşak profil (yan görünüşten ExtrudeGeometry + bevel) — gerçek araba silüeti!
 */
function buildCarBodyGeometry(preset) {
  const L = preset.length / 2;
  const s = new THREE.Shape();
  const rBottom = 0.28;
  const belt = preset.beltH;
  const roof = preset.roofH;

  // Ön alt tampondan saat yönünün tersine kavisli profil (Shape X = Z ileri, Y = yukarı)
  s.moveTo(L - 0.14, rBottom);
  // Ön burun eğimi
  s.quadraticCurveTo(L + 0.08, rBottom + 0.12, L + 0.02, belt * 0.62);
  s.quadraticCurveTo(L - 0.06, belt * 0.84, L - 0.35, belt - 0.1);
  // Eğimli kaput
  s.lineTo(preset.hoodZ, belt);
  // Rüzgar açılı ön cam
  s.quadraticCurveTo(
    (preset.hoodZ + preset.windshieldTopZ) * 0.5,
    (belt + roof) * 0.52,
    preset.windshieldTopZ,
    roof
  );
  // Yumuşak tavan yayı
  s.quadraticCurveTo(
    (preset.windshieldTopZ + preset.rearGlassTopZ) * 0.5,
    roof + 0.07,
    preset.rearGlassTopZ,
    roof - 0.02
  );
  // Arka cam & bagaj
  if (preset.isVan) {
    s.quadraticCurveTo(-L + 0.02, roof - 0.08, -L + 0.04, belt);
    s.lineTo(-L + 0.02, rBottom + 0.12);
  } else {
    s.quadraticCurveTo(
      (preset.rearGlassTopZ + preset.trunkZ) * 0.5,
      (roof + belt) * 0.54,
      preset.trunkZ,
      belt + 0.02
    );
    s.lineTo(-L + 0.16, belt - 0.06);
    s.quadraticCurveTo(-L - 0.04, belt * 0.72, -L + 0.04, rBottom + 0.16);
  }
  s.lineTo(-L + 0.14, rBottom);
  s.closePath();

  const width = preset.width - 0.18;
  const geo = new THREE.ExtrudeGeometry(s, {
    depth: width,
    bevelEnabled: true,
    bevelThickness: 0.12,
    bevelSize: 0.09,
    bevelSegments: 4,
    curveSegments: 10,
  });

  // Ortala ve +Z ileri olacak şekilde döndür
  geo.translate(0, 0, -width / 2);
  geo.rotateY(-Math.PI / 2);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Gerçek Lathe profilli lastik + 5 kollu alaşım jant + fren diski
 */
function buildDetailedWheel(wheelMat, rimMat, caliperMat) {
  const wg = new THREE.Group();

  // Bombe yanaklı lastik profili
  const pts = [
    new THREE.Vector2(0.22, -0.13),
    new THREE.Vector2(0.32, -0.135),
    new THREE.Vector2(0.355, -0.11),
    new THREE.Vector2(0.36, 0.0),
    new THREE.Vector2(0.355, 0.11),
    new THREE.Vector2(0.32, 0.135),
    new THREE.Vector2(0.22, 0.13),
    new THREE.Vector2(0.22, -0.13),
  ];
  const tireGeo = new THREE.LatheGeometry(pts, 20);
  tireGeo.rotateZ(Math.PI / 2);
  const tire = new THREE.Mesh(tireGeo, wheelMat);
  tire.castShadow = true;
  wg.add(tire);

  // Jant çemberi + göbek + 5 kol
  const rimOuter = new THREE.Mesh(
    new THREE.TorusGeometry(0.22, 0.025, 8, 20),
    rimMat
  );
  rimOuter.rotation.y = Math.PI / 2;
  rimOuter.position.x = 0.085;
  wg.add(rimOuter);

  const hub = new THREE.Mesh(
    new THREE.CylinderGeometry(0.065, 0.065, 0.14, 12),
    rimMat
  );
  hub.rotation.z = Math.PI / 2;
  hub.position.x = 0.055;
  wg.add(hub);

  for (let i = 0; i < 5; i++) {
    const ang = (i / 5) * Math.PI * 2;
    const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.19, 0.036), rimMat);
    spoke.position.set(0.082, Math.cos(ang) * 0.11, Math.sin(ang) * 0.11);
    spoke.rotation.x = -ang;
    wg.add(spoke);
  }

  // Fren diski & kaliper
  const disc = new THREE.Mesh(
    new THREE.CylinderGeometry(0.16, 0.16, 0.03, 14),
    new THREE.MeshStandardMaterial({ color: 0x62676f, metalness: 0.85, roughness: 0.35 })
  );
  disc.rotation.z = Math.PI / 2;
  disc.position.x = 0.02;
  wg.add(disc);

  const caliper = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.1, 0.08), caliperMat);
  caliper.position.set(0.035, 0.09, 0.09);
  wg.add(caliper);

  return wg;
}

export function createVehicleMesh(type, plateText, contactShadowMap) {
  const preset = VEHICLE_PRESETS[type] || VEHICLE_PRESETS.sedan;
  const group = new THREE.Group();
  const L = preset.length;
  const W = preset.width;

  const bodyMat = new THREE.MeshPhysicalMaterial({
    color: preset.color,
    metalness: 0.65,
    roughness: 0.24,
    clearcoat: 1.0,
    clearcoatRoughness: 0.12,
    envMapIntensity: 0.95,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: 0x17191d,
    roughness: 0.55,
    metalness: 0.2,
  });
  const chromeMat = new THREE.MeshStandardMaterial({
    color: 0xc8ccd2,
    roughness: 0.16,
    metalness: 0.96,
  });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x121b26,
    metalness: 0.3,
    roughness: 0.06,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05,
    transparent: true,
    opacity: 0.88,
  });
  const wheelMat = new THREE.MeshStandardMaterial({ color: 0x141518, roughness: 0.9, metalness: 0.04 });
  const rimMat = new THREE.MeshStandardMaterial({ color: 0xb0b6bf, roughness: 0.22, metalness: 0.92 });
  const caliperMat = new THREE.MeshStandardMaterial({
    color: preset.hasSpoiler ? 0xc23228 : 0x565a62,
    roughness: 0.4,
    metalness: 0.3,
  });

  // Yumuşak zemin temas gölgesi
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(W + 1.15, L + 1.1),
    new THREE.MeshBasicMaterial({
      map: contactShadowMap,
      transparent: true,
      opacity: 0.66,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.025;
  group.add(shadow);

  // Heykelsi gövde
  const bodyGeo = buildCarBodyGeometry(preset);
  const body = new THREE.Mesh(bodyGeo, bodyMat);
  body.castShadow = true;
  body.receiveShadow = true;
  group.add(body);

  // Alt şasi koyu etek (arabayı yere sağlam oturtur)
  const skirt = new THREE.Mesh(new THREE.BoxGeometry(W - 0.16, 0.14, L - 0.55), trimMat);
  skirt.position.y = 0.28;
  group.add(skirt);

  // Çamurluk genişletme kemerleri (wheel arches)
  const halfWB = preset.wheelBase / 2;
  [-1, 1].forEach((side) => {
    [-halfWB, halfWB].forEach((wz) => {
      const arch = new THREE.Mesh(
        new THREE.TorusGeometry(0.41, 0.055, 8, 16, Math.PI),
        trimMat
      );
      arch.rotation.y = Math.PI / 2;
      arch.position.set(side * (W * 0.49), 0.35, wz);
      group.add(arch);
    });
  });

  // Kavisli cam kuşağı (ön cam, yan camlar, arka cam)
  const cabCenterZ = (preset.windshieldTopZ + preset.rearGlassTopZ) * 0.5;
  const cabLen = preset.hoodZ - preset.trunkZ - 0.28;
  const glassBelt = new THREE.Mesh(
    new THREE.BoxGeometry(W * 0.85, (preset.roofH - preset.beltH) * 0.72, Math.max(1.2, cabLen * 0.68)),
    glassMat
  );
  glassBelt.position.set(0, preset.beltH + (preset.roofH - preset.beltH) * 0.42, cabCenterZ);
  group.add(glassBelt);

  // Eğimli ön cam paneli
  const wsLen = Math.hypot(preset.hoodZ - preset.windshieldTopZ, preset.roofH - preset.beltH) * 0.9;
  const wsAngle = Math.atan2(preset.roofH - preset.beltH, preset.hoodZ - preset.windshieldTopZ);
  const frontGlass = new THREE.Mesh(new THREE.PlaneGeometry(W * 0.78, wsLen), glassMat);
  frontGlass.position.set(
    0,
    (preset.beltH + preset.roofH) * 0.51,
    (preset.hoodZ + preset.windshieldTopZ) * 0.5 + 0.09
  );
  frontGlass.rotation.x = -(Math.PI / 2 - wsAngle);
  group.add(frontGlass);

  // Eğimli arka cam paneli
  if (!preset.isVan) {
    const rLen = Math.hypot(preset.rearGlassTopZ - preset.trunkZ, preset.roofH - preset.beltH) * 0.86;
    const rAngle = Math.atan2(preset.roofH - preset.beltH, preset.rearGlassTopZ - preset.trunkZ);
    const rearGlass = new THREE.Mesh(new THREE.PlaneGeometry(W * 0.76, rLen), glassMat);
    rearGlass.position.set(
      0,
      (preset.beltH + preset.roofH) * 0.51,
      (preset.rearGlassTopZ + preset.trunkZ) * 0.5 - 0.08
    );
    rearGlass.rotation.x = Math.PI / 2 - rAngle;
    rearGlass.rotation.y = Math.PI;
    group.add(rearGlass);
  }

  // Yan aynalar (saplı, gövde renkli)
  [-1, 1].forEach((s) => {
    const stalk = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.05, 0.05), trimMat);
    stalk.position.set(s * (W * 0.48), preset.beltH + 0.06, preset.hoodZ - 0.35);
    group.add(stalk);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.11, 0.12), bodyMat);
    cap.position.set(s * (W * 0.56), preset.beltH + 0.09, preset.hoodZ - 0.38);
    group.add(cap);
  });

  // Krom ön ızgara + yatay çıtalar
  const grilleRecess = new THREE.Mesh(new THREE.BoxGeometry(W * 0.54, 0.22, 0.09), trimMat);
  grilleRecess.position.set(0, 0.55, L / 2 + 0.03);
  group.add(grilleRecess);
  [-0.055, 0, 0.055].forEach((gy) => {
    const slat = new THREE.Mesh(new THREE.BoxGeometry(W * 0.51, 0.02, 0.1), chromeMat);
    slat.position.set(0, 0.55 + gy, L / 2 + 0.036);
    group.add(slat);
  });

  // Mercekli projeksiyon farlar
  const headMat = new THREE.MeshStandardMaterial({
    color: 0xf7e7c4,
    emissive: 0xffd796,
    emissiveIntensity: 1.25,
    roughness: 0.14,
  });
  [-1, 1].forEach((s) => {
    const housing = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.14, 0.1), trimMat);
    housing.position.set(s * (W * 0.34), 0.66, L / 2 + 0.02);
    group.add(housing);
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.09, 0.11), headMat);
    hl.position.set(s * (W * 0.34), 0.66, L / 2 + 0.028);
    group.add(hl);
  });

  // Boydan boya modern LED stop lambası
  const tailMat = new THREE.MeshStandardMaterial({
    color: 0xa11e1e,
    emissive: 0xd92a2a,
    emissiveIntensity: 1.15,
    roughness: 0.2,
  });
  const tailBar = new THREE.Mesh(new THREE.BoxGeometry(W * 0.84, 0.075, 0.09), tailMat);
  tailBar.position.set(0, 0.72, -L / 2 - 0.015);
  group.add(tailBar);

  // Çift krom egzoz çıkışı
  [-0.5, 0.5].forEach((ex) => {
    const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.2, 10), chromeMat);
    pipe.rotation.x = Math.PI / 2;
    pipe.position.set(ex, 0.29, -L / 2 - 0.02);
    group.add(pipe);
  });

  // Kapı kolları
  [-1, 1].forEach((s) => {
    const handle = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.045, 0.22), chromeMat);
    handle.position.set(s * (W * 0.5 + 0.02), preset.beltH - 0.1, -0.05);
    group.add(handle);
  });

  // Coupe spoiler
  if (preset.hasSpoiler) {
    const wing = new THREE.Mesh(new THREE.BoxGeometry(W * 0.88, 0.05, 0.28), trimMat);
    wing.position.set(0, preset.beltH + 0.2, -L / 2 + 0.26);
    group.add(wing);
    [-0.52, 0.52].forEach((sx) => {
      const strut = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.18, 0.14), trimMat);
      strut.position.set(sx, preset.beltH + 0.1, -L / 2 + 0.26);
      group.add(strut);
    });
  }

  // TR Plakalar
  const plateTex = createPlateCanvas(plateText);
  const plateMat = new THREE.MeshStandardMaterial({ map: plateTex, roughness: 0.5 });
  const frontPlate = new THREE.Mesh(new THREE.PlaneGeometry(0.56, 0.14), plateMat);
  frontPlate.position.set(0, 0.4, L / 2 + 0.09);
  group.add(frontPlate);
  const rearPlate = new THREE.Mesh(new THREE.PlaneGeometry(0.56, 0.14), plateMat);
  rearPlate.rotation.y = Math.PI;
  rearPlate.position.set(0, 0.42, -L / 2 - 0.09);
  group.add(rearPlate);

  // Taksi ışıklı tabelası
  if (preset.hasTaxiSign) {
    const tSign = new THREE.Mesh(
      new THREE.BoxGeometry(0.56, 0.17, 0.24),
      new THREE.MeshStandardMaterial({
        color: 0xe6b432,
        emissive: 0xd99a1e,
        emissiveIntensity: 0.9,
        roughness: 0.3,
      })
    );
    tSign.position.set(0, preset.roofH + 0.14, -0.15);
    group.add(tSign);
  }

  // Polis şerit & çakar barı
  let policeRedLight = null;
  let policeBlueLight = null;
  let policeRedMat = null;
  let policeBlueMat = null;
  if (preset.isPolice) {
    const stripeMat = new THREE.MeshStandardMaterial({ color: 0x1a3d78, roughness: 0.32, metalness: 0.35 });
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(W + 0.04, 0.15, L * 0.68), stripeMat);
    stripe.position.set(0, 0.66, -0.05);
    group.add(stripe);

    const barBase = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.08, 0.26), trimMat);
    barBase.position.set(0, preset.roofH + 0.09, -0.1);
    group.add(barBase);

    policeRedMat = new THREE.MeshStandardMaterial({
      color: 0xc92a2a,
      emissive: 0xff2a2a,
      emissiveIntensity: 0.3,
      roughness: 0.18,
    });
    policeBlueMat = new THREE.MeshStandardMaterial({
      color: 0x265eb8,
      emissive: 0x2d7dff,
      emissiveIntensity: 0.3,
      roughness: 0.18,
    });

    const redL = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.11, 0.2), policeRedMat);
    redL.position.set(-0.31, preset.roofH + 0.16, -0.1);
    const blueL = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.11, 0.2), policeBlueMat);
    blueL.position.set(0.31, preset.roofH + 0.16, -0.1);
    group.add(redL, blueL);

    policeRedLight = new THREE.PointLight(0xff3030, 0, 14, 1.8);
    policeRedLight.position.set(-0.3, preset.roofH + 0.45, -0.1);
    policeBlueLight = new THREE.PointLight(0x3078ff, 0, 14, 1.8);
    policeBlueLight.position.set(0.3, preset.roofH + 0.45, -0.1);
    group.add(policeRedLight, policeBlueLight);
  }

  // Hacimsel yumuşak far konileri (ıslak gecede müthiş derinlik!)
  const beamGeo = new THREE.ConeGeometry(1.65, 8.5, 14, 1, true);
  beamGeo.rotateX(Math.PI / 2);
  beamGeo.translate(0, 0, 4.25);
  const beamMat = new THREE.MeshBasicMaterial({
    color: 0xffdca8,
    transparent: true,
    opacity: 0.08,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });
  [-1, 1].forEach((s) => {
    const beam = new THREE.Mesh(beamGeo, beamMat);
    beam.position.set(s * (W * 0.34), 0.62, L / 2 + 0.08);
    group.add(beam);
  });

  const frontGlow = new THREE.PointLight(0xffdfb0, 0, 16, 1.8);
  frontGlow.position.set(0, 0.72, L / 2 + 2.2);
  group.add(frontGlow);

  // 4 detaylı tekerlek
  const wheels = [];
  const xOff = W * 0.47;
  [
    [-xOff, 0.355, halfWB],
    [xOff, 0.355, halfWB],
    [-xOff, 0.355, -halfWB],
    [xOff, 0.355, -halfWB],
  ].forEach(([wx, wy, wz], idx) => {
    const wg = buildDetailedWheel(wheelMat, rimMat, caliperMat);
    if (wx < 0) wg.rotation.y = Math.PI;
    wg.position.set(wx, wy, wz);
    group.add(wg);
    wheels.push({ group: wg, isFront: idx < 2, mirrorX: wx < 0 });
  });

  return {
    group,
    preset,
    wheels,
    headMat,
    tailMat,
    frontGlow,
    policeRedLight,
    policeBlueLight,
    policeRedMat,
    policeBlueMat,
  };
}

export function spawnVehicleList(scene, contactShadowMap) {
  const specs = [
    { id: 'car_kdk_1', type: 'sedan', x: 3.4, z: -16, rot: 0, plate: '34 KDK 41', zone: 'kadikoy', traffic: false },
    { id: 'car_kdk_2', type: 'taxi', x: -3.6, z: -4, rot: Math.PI, plate: '34 TKS 88', zone: 'kadikoy', traffic: false },
    { id: 'car_kdk_3', type: 'police', x: 3.6, z: 12, rot: 0, plate: '34 A 4921', zone: 'kadikoy', traffic: false },
    { id: 'car_kdk_4', type: 'coupe', x: -3.6, z: 26, rot: Math.PI, plate: '34 GRT 07', zone: 'kadikoy', traffic: false },
    { id: 'car_kdk_5', type: 'van', x: 18, z: -26, rot: Math.PI / 2, plate: '34 KDK 92', zone: 'kadikoy', traffic: false },
    { id: 'trf_kdk_1', type: 'taxi', x: 3.5, z: -42, rot: 0, plate: '34 TKS 14', zone: 'kadikoy', traffic: true, axis: 'z', dir: 1, min: -68, max: 68, cruise: 9.5 },
    { id: 'trf_kdk_2', type: 'hatch', x: -3.5, z: 38, rot: Math.PI, plate: '34 MGD 55', zone: 'kadikoy', traffic: true, axis: 'z', dir: -1, min: -68, max: 68, cruise: 8.8 },
    { id: 'trf_kdk_3', type: 'sedan', x: 96, z: 3.8, rot: Math.PI / 2, plate: '34 IST 31', zone: 'otoyol', traffic: true, axis: 'x', dir: 1, min: 32, max: 245, cruise: 14.5 },
    { id: 'trf_brg_1', type: 'coupe', x: 168, z: -3.8, rot: -Math.PI / 2, plate: '77 OTO 09', zone: 'otoyol', traffic: true, axis: 'x', dir: -1, min: 32, max: 245, cruise: 16.0 },
    { id: 'trf_brg_2', type: 'van', x: 132, z: 4.1, rot: Math.PI / 2, plate: '34 KRG 77', zone: 'otoyol', traffic: true, axis: 'x', dir: 1, min: 32, max: 245, cruise: 11.8 },

    { id: 'car_ylv_1', type: 'hatch', x: 256.5, z: -30, rot: 0, plate: '77 YLV 23', zone: 'yalova', traffic: false },
    { id: 'car_ylv_2', type: 'sedan', x: 263.5, z: 10, rot: Math.PI, plate: '77 ELM 09', zone: 'yalova', traffic: false },
    { id: 'car_ylv_3', type: 'police', x: 274, z: -20, rot: -Math.PI / 2, plate: '77 A 1044', zone: 'yalova', traffic: false },
    { id: 'trf_ylv_1', type: 'coupe', x: 263.5, z: -42, rot: 0, plate: '77 SHL 77', zone: 'yalova', traffic: true, axis: 'z', dir: 1, min: -64, max: 42, cruise: 10.2 },
  ];

  return specs.map((sp) => {
    const built = createVehicleMesh(sp.type, sp.plate, contactShadowMap);
    built.group.position.set(sp.x, 0, sp.z);
    built.group.rotation.y = sp.rot;
    scene.add(built.group);

    return {
      ...sp,
      ...built,
      speed: 0,
      steerAngle: 0,
      yaw: sp.rot,
      occupied: false,
      stolen: false,
      sirenOn: false,
    };
  });
}
