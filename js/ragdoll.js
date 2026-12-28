/**
 * Eklemli Fiziksel Ragdoll Motoru (Position-Based Verlet Constraints)
 * - 11 anatomik eklem parçacığı: pelvis, chest, head, lElbow, lHand, rElbow, rHand, lKnee, lFoot, rKnee, rFoot
 * - Mesafe kısıtlamaları (kemik uzunlukları + çapraz omurga/omuz stabilitesi)
 * - Zemin sürtünmesi, sekme, bina/engel çarpışma çözümü
 * - Yumruk, uçan tekme veya araba çarpmasıyla yönsel fırlatma (impulse)
 * - Prosedürel rig kemiklerini doğrudan dünya uzayından günceller (null-safe, 0 GC)
 */

import * as THREE from 'three';

const GRAVITY = -22.5;
const SOLVER_ITERS = 6;
const AIR_DAMP = 0.992;
const GROUND_FRICTION = 0.72;

// Pre-allocated temp vectors for zero-GC physics updates
const _a = new THREE.Vector3();
const _b = new THREE.Vector3();
const _dir = new THREE.Vector3();
const _up = new THREE.Vector3(0, 1, 0);
const _side = new THREE.Vector3();
const _fwd = new THREE.Vector3();
const _mat = new THREE.Matrix4();
const _quat = new THREE.Quaternion();
const _parentInvQ = new THREE.Quaternion();
const _localDir = new THREE.Vector3();

function makeParticle(x, y, z, radius = 0.11, invMass = 1.0) {
  return {
    x, y, z,
    px: x, py: y, pz: z,
    radius,
    invMass,
  };
}

/**
 * Karakter rig'inin mevcut dünya konum/rotasyonundan 11 eklemli ragdoll oluşturur
 */
export function createRagdollState(rig, impulseVec, spinBoost = 0) {
  const rootPos = rig.group.position;
  const yaw = rig.group.rotation.y;
  const cos = Math.cos(yaw);
  const sin = Math.sin(yaw);

  // Local -> world offset helper
  const toW = (lx, ly, lz) => [
    rootPos.x + lx * cos + lz * sin,
    rootPos.y + ly,
    rootPos.z - lx * sin + lz * cos,
  ];

  const h = (rig.proc?.baseHipY || 0.93) / 0.93;

  const p = {
    pelvis: makeParticle(...toW(0, 0.93 * h, 0), 0.15, 0.72),
    chest: makeParticle(...toW(0, 1.38 * h, 0.02), 0.16, 0.78),
    head: makeParticle(...toW(0, 1.66 * h, 0.03), 0.135, 1.05),
    lElbow: makeParticle(...toW(-0.34, 1.18 * h, 0.04), 0.075, 1.35),
    lHand: makeParticle(...toW(-0.42, 0.9 * h, 0.1), 0.065, 1.6),
    rElbow: makeParticle(...toW(0.34, 1.18 * h, 0.04), 0.075, 1.35),
    rHand: makeParticle(...toW(0.42, 0.9 * h, 0.1), 0.065, 1.6),
    lKnee: makeParticle(...toW(-0.12, 0.51 * h, 0.04), 0.085, 1.15),
    lFoot: makeParticle(...toW(-0.13, 0.08 * h, 0.06), 0.08, 1.3),
    rKnee: makeParticle(...toW(0.12, 0.51 * h, -0.02), 0.085, 1.15),
    rFoot: makeParticle(...toW(0.13, 0.08 * h, 0.0), 0.08, 1.3),
  };

  const list = Object.values(p);

  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
  const link = (k1, k2, stiffness = 1.0, minRatio = 0, maxRatio = 0) => {
    const rest = dist(p[k1], p[k2]);
    return {
      a: p[k1],
      b: p[k2],
      rest,
      stiffness,
      minLen: minRatio > 0 ? rest * minRatio : 0,
      maxLen: maxRatio > 0 ? rest * maxRatio : 0,
    };
  };

  // Kemik bağlantıları + doğal eklem menzili çapraz kısıtları
  const constraints = [
    link('pelvis', 'chest', 1.0),
    link('chest', 'head', 1.0),
    link('chest', 'lElbow', 0.98),
    link('lElbow', 'lHand', 0.98),
    link('chest', 'rElbow', 0.98),
    link('rElbow', 'rHand', 0.98),
    link('pelvis', 'lKnee', 1.0),
    link('lKnee', 'lFoot', 1.0),
    link('pelvis', 'rKnee', 1.0),
    link('rKnee', 'rFoot', 1.0),

    // Stabilite çapraz kısıtları (kendi içine katlanmayı önler)
    link('pelvis', 'head', 0.42, 0.86, 1.04),
    link('lElbow', 'rElbow', 0.25, 0.65, 1.4),
    link('lKnee', 'rKnee', 0.22, 0.55, 1.65),
    link('chest', 'lKnee', 0.14, 0.72, 1.25),
    link('chest', 'rKnee', 0.14, 0.72, 1.25),
    link('pelvis', 'lHand', 0.08, 0.45, 1.4),
    link('pelvis', 'rHand', 0.08, 0.45, 1.4),
  ];

  // Başlangıç darbesi (verlet önceki pozisyon üzerinden hız enjeksiyonu)
  const ix = (impulseVec?.x || 0) * 0.016;
  const iy = (impulseVec?.y || 0) * 0.016;
  const iz = (impulseVec?.z || 0) * 0.016;

  // Üst gövdeye biraz daha fazla tork uygula -> sinematik savrulma!
  const applyImp = (part, scale, randSpread = 0.025) => {
    part.px -= ix * scale + (Math.random() - 0.5) * randSpread;
    part.py -= iy * scale + (Math.random() - 0.5) * (randSpread * 0.5);
    part.pz -= iz * scale + (Math.random() - 0.5) * randSpread;
  };

  applyImp(p.pelvis, 0.92, 0.012);
  applyImp(p.chest, 1.18 + spinBoost * 0.2, 0.02);
  applyImp(p.head, 1.32 + spinBoost * 0.28, 0.025);
  applyImp(p.lElbow, 1.05, 0.032);
  applyImp(p.rElbow, 1.05, 0.032);
  applyImp(p.lHand, 1.1, 0.045);
  applyImp(p.rHand, 1.1, 0.045);
  applyImp(p.lKnee, 0.55, 0.02);
  applyImp(p.rKnee, 0.55, 0.02);
  applyImp(p.lFoot, 0.35, 0.028);
  applyImp(p.rFoot, 0.35, 0.028);

  return {
    p,
    list,
    constraints,
    settleTimer: 0,
    sleeping: false,
    hScale: h,
    // Eğer GLB yüklü ise fallback yatırma animasyonu için
    fallbackYaw: yaw,
    fallbackSide: Math.random() > 0.5 ? 1 : -1,
    fallbackT: 0,
  };
}

/**
 * Ragdoll fiziğini 1 sabit alt-adım ilerletir
 */
export function stepRagdoll(rd, dt, colliders, groundYFn) {
  if (!rd) return;
  const clampedDt = Math.min(dt, 0.033);
  const dtSq = clampedDt * clampedDt;

  let maxMove = 0;

  // 1) Verlet entegrasyonu
  for (let i = 0; i < rd.list.length; i++) {
    const pt = rd.list[i];
    const vx = (pt.x - pt.px) * AIR_DAMP;
    const vy = (pt.y - pt.py) * AIR_DAMP;
    const vz = (pt.z - pt.pz) * AIR_DAMP;

    pt.px = pt.x;
    pt.py = pt.y;
    pt.pz = pt.z;

    // Eğer hız neredeyse 0 ise mikro titreşimi kes
    pt.x += vx;
    pt.y += vy + GRAVITY * dtSq;
    pt.z += vz;
  }

  // 2) Kısıt çözücü (Distance + Anti-collapse)
  for (let iter = 0; iter < SOLVER_ITERS; iter++) {
    for (let i = 0; i < rd.constraints.length; i++) {
      const c = rd.constraints[i];
      const dx = c.b.x - c.a.x;
      const dy = c.b.y - c.a.y;
      const dz = c.b.z - c.a.z;
      const d = Math.hypot(dx, dy, dz) || 0.0001;

      let target = c.rest;
      if (c.minLen > 0 || c.maxLen > 0) {
        if (d < c.minLen) target = c.minLen;
        else if (d > c.maxLen) target = c.maxLen;
        else continue;
      }

      const diff = ((d - target) / d) * c.stiffness;
      const wSum = c.a.invMass + c.b.invMass;
      const wa = c.a.invMass / wSum;
      const wb = c.b.invMass / wSum;

      c.a.x += dx * diff * wa;
      c.a.y += dy * diff * wa;
      c.a.z += dz * diff * wa;
      c.b.x -= dx * diff * wb;
      c.b.y -= dy * diff * wb;
      c.b.z -= dz * diff * wb;
    }

    // 3) Zemin ve bina çarpışma çözümü
    for (let i = 0; i < rd.list.length; i++) {
      const pt = rd.list[i];
      const gy = groundYFn ? groundYFn(pt.x, pt.z, pt.y) : 0;
      const floor = gy + pt.radius;
      if (pt.y < floor) {
        const vx = pt.x - pt.px;
        const vy = pt.y - pt.py;
        const vz = pt.z - pt.pz;
        pt.y = floor;
        // Sürtünme ve hafif doğal sekme
        pt.px = pt.x - vx * GROUND_FRICTION;
        pt.pz = pt.z - vz * GROUND_FRICTION;
        if (vy < -0.05) pt.py = pt.y + vy * 0.22;
        else pt.py = pt.y;
      }

      // Bina/kutu engellerinden sekme (ilk ve son iterasyonda yeterli)
      if (iter === 0 || iter === SOLVER_ITERS - 1) {
        for (let ci = 0; ci < colliders.length; ci++) {
          const box = colliders[ci];
          if (box.topY && pt.y > box.topY + pt.radius) continue;
          const cx = Math.max(box.minX, Math.min(pt.x, box.maxX));
          const cz = Math.max(box.minZ, Math.min(pt.z, box.maxZ));
          const dx = pt.x - cx;
          const dz = pt.z - cz;
          const dSq = dx * dx + dz * dz;
          if (dSq < pt.radius * pt.radius) {
            const d = Math.sqrt(dSq) || 0.0001;
            const push = pt.radius - d;
            pt.x += (dx / d) * push;
            pt.z += (dz / d) * push;
          }
        }
      }
    }
  }

  for (let i = 0; i < rd.list.length; i++) {
    const pt = rd.list[i];
    const m = Math.hypot(pt.x - pt.px, pt.y - pt.py, pt.z - pt.pz);
    if (m > maxMove) maxMove = m;
  }
  if (maxMove < 0.0025) rd.settleTimer += clampedDt;
  else rd.settleTimer = 0;
  rd.sleeping = rd.settleTimer > 0.85;
}

/**
 * Bir eklem grubunun yerel -Y eksenini hedef dünya vektörüne hizalar
 */
function aimLimbTo(group, parentGroup, worldFrom, worldTo, restAxis = _down) {
  if (!group || !parentGroup) return;
  _dir.set(worldTo.x - worldFrom.x, worldTo.y - worldFrom.y, worldTo.z - worldFrom.z);
  if (_dir.lengthSq() < 0.00001) return;
  _dir.normalize();

  parentGroup.updateWorldMatrix(true, false);
  parentGroup.getWorldQuaternion(_parentInvQ).invert();
  _localDir.copy(_dir).applyQuaternion(_parentInvQ).normalize();

  _quat.setFromUnitVectors(restAxis, _localDir);
  group.quaternion.copy(_quat);
}

const _down = new THREE.Vector3(0, -1, 0);

/**
 * Fizik parçacıklarının pozisyonlarını karakterin prosedürel kemiklerine uygular
 */
export function applyRagdollToRig(rd, rig) {
  if (!rd || !rig) return;

  // GLB yüklü ise güvenli devrilme fallback'i (pelvis pozisyonunu takip eder)
  if (rig.isGLB || !rig.proc) {
    rd.fallbackT = Math.min(1, rd.fallbackT + 0.06);
    const e = 1 - Math.pow(1 - rd.fallbackT, 3);
    rig.group.position.set(rd.p.pelvis.x, Math.max(0.05, rd.p.pelvis.y - 0.14), rd.p.pelvis.z);
    rig.group.rotation.y = rd.fallbackYaw;
    rig.group.rotation.z = e * Math.PI * 0.48 * rd.fallbackSide;
    rig.group.rotation.x = e * -0.15;
    return;
  }

  const p = rd.p;
  const proc = rig.proc;

  // Root sıfırlanır, pelvis doğrudan dünya uzayında konumlanır
  rig.group.position.set(p.pelvis.x, 0, p.pelvis.z);
  rig.group.rotation.set(0, 0, 0);
  proc.hips.position.set(0, p.pelvis.y, 0);

  // Pelvis -> Chest doğrultusunu ana omurga ekseni yap
  _up.set(p.chest.x - p.pelvis.x, p.chest.y - p.pelvis.y, p.chest.z - p.pelvis.z);
  if (_up.lengthSq() < 0.0001) _up.set(0, 1, 0);
  _up.normalize();

  // Sol->sağ ekseni (kalça / diz açıklığından kararlı biçimde türet)
  _a.set(p.rElbow.x - p.lElbow.x, p.rElbow.y - p.lElbow.y, p.rElbow.z - p.lElbow.z);
  if (_a.lengthSq() < 0.0004) {
    _a.set(p.rKnee.x - p.lKnee.x, p.rKnee.y - p.lKnee.y, p.rKnee.z - p.lKnee.z);
  }
  _fwd.crossVectors(_a, _up);
  if (_fwd.lengthSq() < 0.0004) _fwd.set(0, 0, 1);
  _fwd.normalize();
  _side.crossVectors(_up, _fwd).normalize();

  _mat.makeBasis(_side, _up, _fwd);
  proc.hips.quaternion.setFromRotationMatrix(_mat);
  proc.spine.rotation.set(0, 0, 0);
  proc.hips.updateMatrixWorld(true);

  // Baş -> boyun doğrultusu
  aimLimbTo(proc.headGroup, proc.spine, p.chest, p.head, new THREE.Vector3(0, 1, 0));
  proc.headGroup.updateMatrixWorld(true);

  // Kollar (üst kol + dirsek -> ön kol gerçek iki eklemli bükülme!)
  aimLimbTo(proc.leftArm, proc.spine, p.chest, p.lElbow, _down);
  proc.leftArm.updateMatrixWorld(true);
  if (proc.leftForearm) {
    aimLimbTo(proc.leftForearm, proc.leftArm, p.lElbow, p.lHand, _down);
  }

  aimLimbTo(proc.rightArm, proc.spine, p.chest, p.rElbow, _down);
  proc.rightArm.updateMatrixWorld(true);
  if (proc.rightForearm) {
    aimLimbTo(proc.rightForearm, proc.rightArm, p.rElbow, p.rHand, _down);
  }

  // Bacaklar (uyluk + diz -> alt bacak!)
  aimLimbTo(proc.leftLeg.legPivot, proc.hips, p.pelvis, p.lKnee, _down);
  proc.leftLeg.legPivot.updateMatrixWorld(true);
  aimLimbTo(proc.leftLeg.shinPivot, proc.leftLeg.legPivot, p.lKnee, p.lFoot, _down);

  aimLimbTo(proc.rightLeg.legPivot, proc.hips, p.pelvis, p.rKnee, _down);
  proc.rightLeg.legPivot.updateMatrixWorld(true);
  aimLimbTo(proc.rightLeg.shinPivot, proc.rightLeg.legPivot, p.rKnee, p.rFoot, _down);

  // Zemin gölgesini pelvis altında tut
  if (proc.shadow) {
    proc.shadow.position.set(0, 0.03, 0);
    proc.shadow.scale.set(1.45, 1.85, 1);
  }
}
