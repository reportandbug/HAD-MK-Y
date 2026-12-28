/**
 * Kesintisiz Tek Harita Minimap Radar (Kadıköy ↔ Marmara Köprüsü ↔ Yalova)
 * Canvas2D üzerinde yüksek kontrastlı, düşük maliyetli birleşik dünya radarı.
 */

import { ZONES } from './config.js';

export function renderMinimap(canvas, state) {
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const w = canvas.width;
  const h = canvas.height;
  const cx = w / 2;
  const cy = h / 2;

  const zone = ZONES[state.zoneId] || ZONES.kadikoy;
  const scale = 0.78; // Daha geniş görüş alanı: köprü & mahalleler net görünsün

  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = '#121b24'; // Marmara Denizi arka planı
  ctx.fillRect(0, 0, w, h);

  ctx.save();
  ctx.translate(cx, cy);

  const px = state.playerPos.x;
  const pz = state.playerPos.z;
  const toMapX = (wx) => (wx - px) * scale;
  const toMapY = (wz) => (wz - pz) * scale;

  // Kara parçaları (Kadıköy ve Yalova tek sürekli harita!)
  ctx.fillStyle = '#1a1e24';
  ctx.fillRect(toMapX(-120), toMapY(-105), 198 * scale, 210 * scale); // Kadıköy kara
  ctx.fillRect(toMapX(182), toMapY(-105), 198 * scale, 152 * scale);  // Yalova kara

  // Ana yollar & kesintisiz Marmara / Osmangazi Köprüsü
  ctx.fillStyle = '#323740';
  // Kadıköy dikey & yatay caddeler
  ctx.fillRect(toMapX(-8), toMapY(-95), 16 * scale, 190 * scale);
  ctx.fillRect(toMapX(-95), toMapY(-9), 175 * scale, 18 * scale);
  // Köprü (Kadıköy x=76 -> Yalova x=184)
  ctx.fillStyle = '#404854';
  ctx.fillRect(toMapX(76), toMapY(-10), 108 * scale, 20 * scale);
  // Yalova dikey & yatay caddeler
  ctx.fillStyle = '#323740';
  ctx.fillRect(toMapX(252), toMapY(-95), 16 * scale, 152 * scale);
  ctx.fillRect(toMapX(182), toMapY(-9), 170 * scale, 18 * scale);

  // Bina blokları
  ctx.fillStyle = '#20242c';
  ctx.strokeStyle = '#3d4450';
  ctx.lineWidth = 1;
  (state.colliders || []).forEach((b) => {
    const mx = toMapX(b.minX);
    const my = toMapY(b.minZ);
    const mw = (b.maxX - b.minX) * scale;
    const mh = (b.maxZ - b.minZ) * scale;
    if (mx + mw < -cx - 10 || mx > cx + 10 || my + mh < -cy - 10 || my > cy + 10) return;
    ctx.fillRect(mx, my, mw, mh);
    ctx.strokeRect(mx, my, mw, mh);
  });

  // Tüm araç noktaları (bölge filtresi yok — tek harita!)
  (state.vehicles || []).forEach((v) => {
    const vx = toMapX(v.group.position.x);
    const vy = toMapY(v.group.position.z);
    if (Math.abs(vx) > cx || Math.abs(vy) > cy) return;
    ctx.fillStyle = v.preset.isPolice ? '#4d8ce8' : v.preset.hasTaxiSign ? '#d9a432' : '#9ca3af';
    ctx.fillRect(vx - 2.3, vy - 2.3, 4.6, 4.6);
  });

  // Tüm NPC noktaları
  (state.npcs || []).forEach((n) => {
    const nx = toMapX(n.rig.group.position.x);
    const ny = toMapY(n.rig.group.position.z);
    if (Math.abs(nx) > cx || Math.abs(ny) > cy) return;
    ctx.fillStyle = n.knockedDown ? '#55585e' : n.archetype === 'police' ? '#4f86df' : '#8a919b';
    ctx.beginPath();
    ctx.arc(nx, ny, 2.0, 0, Math.PI * 2);
    ctx.fill();
  });

  // Kilitli Keypad kapısı
  const kx = toMapX(15.2);
  const ky = toMapY(22.8);
  if (Math.abs(kx) < cx && Math.abs(ky) < cy) {
    ctx.fillStyle = '#3db885';
    ctx.fillRect(kx - 3.2, ky - 3.2, 6.4, 6.4);
  }

  // Aktif görev işareti (ekran dışındaysa yön oku olarak kenara yapıştır!)
  if (state.activeMission && state.activeMission.pos) {
    const [mxW, , mzW] = state.activeMission.pos;
    let mx = toMapX(mxW);
    let my = toMapY(mzW);
    const maxR = cx - 10;
    const dist = Math.hypot(mx, my);
    if (dist > maxR) {
      mx = (mx / dist) * maxR;
      my = (my / dist) * maxR;
    }
    ctx.fillStyle = '#e59d3c';
    ctx.beginPath();
    ctx.arc(mx, my, 5.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#14171c';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }

  // Oyuncu oku
  ctx.rotate(-state.playerYaw);
  ctx.fillStyle = '#f2eadb';
  ctx.beginPath();
  ctx.moveTo(0, 6.5);
  ctx.lineTo(-4.8, -5.5);
  ctx.lineTo(0, -2.8);
  ctx.lineTo(4.8, -5.5);
  ctx.closePath();
  ctx.fill();

  ctx.restore();

  // Alt bölge etiketi
  ctx.fillStyle = 'rgba(20,23,28,0.86)';
  ctx.fillRect(0, h - 22, w, 22);
  ctx.fillStyle = '#dcd5c6';
  ctx.font = '600 11px "Segoe UI", Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(zone.name, cx, h - 7);
}
