/**
 * Gelişmiş Prosedürel PBR Doku & Normal Map Üreticisi (512px–1K)
 * - Yükseklik haritasından gerçek teğet-uzayı (tangent-space) normal map üretimi
 * - Islak asfalt (puddle roughness + normal + albedo)
 * - İstanbul apartman cepheleri (tuğla, sıva, taş) + dükkan vitrin içi derinliği
 * - Çizgili tente, metal kepenk, bazalt kaldırım, sarı hissedilebilir şerit
 * - Animasyonlu alacakaranlık/gece bulutlu gökyüzü shader'ı
 */

import * as THREE from 'three';

function hash2d(x, y) {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
  return n - Math.floor(n);
}

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

function finalizeTexture(canvas, { isColor = true, repeat = [1, 1], anisotropy = 4 } = {}) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeat[0], repeat[1]);
  tex.anisotropy = anisotropy;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Gri-ton height canvas'tan gerçek RGB Normal Map üretir (ışık yüzeyi yakalar!)
 */
function heightCanvasToNormalCanvas(heightCanvas, strength = 2.4) {
  const w = heightCanvas.width;
  const h = heightCanvas.height;
  const src = heightCanvas.getContext('2d').getImageData(0, 0, w, h).data;
  const outC = makeCanvas(w, h);
  const outCtx = outC.getContext('2d');
  const outImg = outCtx.createImageData(w, h);
  const dst = outImg.data;

  const sample = (x, y) => {
    const cx = ((x % w) + w) % w;
    const cy = ((y % h) + h) % h;
    return src[(cy * w + cx) * 4] / 255;
  };

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const dx = (sample(x + 1, y) - sample(x - 1, y)) * strength;
      const dy = (sample(x, y + 1) - sample(x, y - 1)) * strength;
      let nx = -dx;
      let ny = -dy;
      let nz = 1.0;
      const invLen = 1 / Math.sqrt(nx * nx + ny * ny + nz * nz);
      nx *= invLen;
      ny *= invLen;
      nz *= invLen;
      const i = (y * w + x) * 4;
      dst[i] = Math.floor((nx * 0.5 + 0.5) * 255);
      dst[i + 1] = Math.floor((ny * 0.5 + 0.5) * 255);
      dst[i + 2] = Math.floor((nz * 0.5 + 0.5) * 255);
      dst[i + 3] = 255;
    }
  }
  outCtx.putImageData(outImg, 0, 0);
  return outC;
}

export function createProceduralTextures(maxAnisotropy = 4) {
  const aniso = Math.min(8, Math.max(1, maxAnisotropy));

  // 1) Islak Asfalt — Albedo + Roughness (ayna su birikintileri) + Real Normal Map
  const aC = makeCanvas(512, 512);
  const rC = makeCanvas(512, 512);
  const hC = makeCanvas(512, 512);
  const aCtx = aC.getContext('2d');
  const rCtx = rC.getContext('2d');
  const hCtx = hC.getContext('2d');

  aCtx.fillStyle = '#202226';
  aCtx.fillRect(0, 0, 512, 512);
  rCtx.fillStyle = '#a8a8a8';
  rCtx.fillRect(0, 0, 512, 512);
  hCtx.fillStyle = '#808080';
  hCtx.fillRect(0, 0, 512, 512);

  // Agrega tanecikleri
  for (let i = 0; i < 24000; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const s = 1 + Math.random() * 2.1;
    const v = 24 + Math.floor(Math.random() * 38);
    aCtx.fillStyle = `rgb(${v},${v + 1},${v + 4})`;
    aCtx.fillRect(x, y, s, s);
    const hv = 85 + Math.floor(Math.random() * 90);
    hCtx.fillStyle = `rgb(${hv},${hv},${hv})`;
    hCtx.fillRect(x, y, s, s);
  }

  // Lastik izleri (hafif koyu parlayan hatlar)
  aCtx.fillStyle = 'rgba(10,12,15,0.22)';
  rCtx.fillStyle = 'rgba(90,90,90,0.4)';
  [120, 210, 310, 400].forEach((lx) => {
    aCtx.fillRect(lx, 0, 34, 512);
    rCtx.fillRect(lx, 0, 34, 512);
  });

  // Gerçekçi su birikintileri (koyu albedo + roughness ~0.04 + düz normal)
  for (let p = 0; p < 14; p++) {
    const px = Math.random() * 512;
    const py = Math.random() * 512;
    const rx = 46 + Math.random() * 88;
    const ry = rx * (0.55 + Math.random() * 0.45);
    const rot = Math.random() * Math.PI;

    [aCtx, rCtx, hCtx].forEach((ctx, idx) => {
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(rot);
      ctx.scale(1, ry / rx);
      const g = ctx.createRadialGradient(0, 0, rx * 0.12, 0, 0, rx);
      if (idx === 0) {
        g.addColorStop(0, 'rgba(9,11,16,0.72)');
        g.addColorStop(0.65, 'rgba(12,15,20,0.38)');
        g.addColorStop(1, 'rgba(12,15,20,0)');
      } else if (idx === 1) {
        g.addColorStop(0, 'rgba(10,10,10,0.96)');
        g.addColorStop(0.6, 'rgba(26,26,26,0.75)');
        g.addColorStop(1, 'rgba(140,140,140,0)');
      } else {
        g.addColorStop(0, 'rgba(128,128,128,0.92)');
        g.addColorStop(1, 'rgba(128,128,128,0)');
      }
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 0, rx, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });
  }

  // İnce çatlaklar
  aCtx.strokeStyle = 'rgba(8,9,12,0.7)';
  hCtx.strokeStyle = 'rgba(30,30,30,0.8)';
  aCtx.lineWidth = 1.3;
  hCtx.lineWidth = 1.5;
  for (let c = 0; c < 12; c++) {
    let cx = Math.random() * 512;
    let cy = Math.random() * 512;
    aCtx.beginPath();
    hCtx.beginPath();
    aCtx.moveTo(cx, cy);
    hCtx.moveTo(cx, cy);
    for (let s = 0; s < 6; s++) {
      cx += (Math.random() - 0.5) * 48;
      cy += (Math.random() - 0.5) * 48;
      aCtx.lineTo(cx, cy);
      hCtx.lineTo(cx, cy);
    }
    aCtx.stroke();
    hCtx.stroke();
  }

  const asphaltNormalC = heightCanvasToNormalCanvas(hC, 2.8);
  const asphaltMap = finalizeTexture(aC, { isColor: true, repeat: [11, 11], anisotropy: aniso });
  const asphaltRoughnessMap = finalizeTexture(rC, { isColor: false, repeat: [11, 11], anisotropy: aniso });
  const asphaltNormalMap = finalizeTexture(asphaltNormalC, { isColor: false, repeat: [11, 11], anisotropy: aniso });

  // 2) Kaldırım Taşı — Albedo + Normal Map
  const swC = makeCanvas(512, 512);
  const swHC = makeCanvas(512, 512);
  const swCtx = swC.getContext('2d');
  const swHCtx = swHC.getContext('2d');
  swCtx.fillStyle = '#32302d';
  swCtx.fillRect(0, 0, 512, 512);
  swHCtx.fillStyle = '#202020';
  swHCtx.fillRect(0, 0, 512, 512);

  const tile = 64;
  for (let y = 0; y < 512; y += tile) {
    const off = (y / tile) % 2 === 0 ? 0 : 32;
    for (let x = -32; x < 512; x += tile) {
      const h = hash2d(x, y);
      const base = 66 + Math.floor(h * 28);
      const warm = Math.floor(h * 10);
      swCtx.fillStyle = `rgb(${base + warm},${base + Math.floor(warm * 0.5)},${base - 3})`;
      swCtx.fillRect(x + off + 2, y + 2, tile - 4, tile - 4);
      // Derz içi gölge
      swCtx.strokeStyle = 'rgba(255,248,238,0.06)';
      swCtx.lineWidth = 2;
      swCtx.strokeRect(x + off + 4, y + 4, tile - 8, tile - 8);
      const hv = 165 + Math.floor(h * 40);
      swHCtx.fillStyle = `rgb(${hv},${hv},${hv})`;
      swHCtx.fillRect(x + off + 3, y + 3, tile - 6, tile - 6);
    }
  }
  const sidewalkMap = finalizeTexture(swC, { isColor: true, repeat: [9, 9], anisotropy: aniso });
  const sidewalkNormalMap = finalizeTexture(heightCanvasToNormalCanvas(swHC, 2.5), { isColor: false, repeat: [9, 9], anisotropy: aniso });

  // 3) Kirli İstanbul Apartman Cephe Dokuları (3 mimari stil: sıcak sıva, tuğla, koyu beton)
  const facadeSpecs = [
    { base: '#6a5d52', trim: '#3f3832', brick: false, warmGlow: '#e8ae62' },
    { base: '#6c493a', trim: '#3c2c26', brick: true, warmGlow: '#e3a558' },
    { base: '#4c535a', trim: '#2e3338', brick: false, warmGlow: '#d7b27a' },
  ];

  const facades = facadeSpecs.map((spec, idx) => {
    const c = makeCanvas(512, 512);
    const eC = makeCanvas(512, 512);
    const hFC = makeCanvas(512, 512);
    const ctx = c.getContext('2d');
    const eCtx = eC.getContext('2d');
    const hCtxF = hFC.getContext('2d');

    ctx.fillStyle = spec.base;
    ctx.fillRect(0, 0, 512, 512);
    eCtx.fillStyle = '#000000';
    eCtx.fillRect(0, 0, 512, 512);
    hCtxF.fillStyle = '#909090';
    hCtxF.fillRect(0, 0, 512, 512);

    // Tuğla deseni veya sıva katmanları
    if (spec.brick) {
      for (let by = 0; by < 512; by += 16) {
        const boff = (by / 16) % 2 === 0 ? 0 : 16;
        for (let bx = -16; bx < 512; bx += 32) {
          const jitter = Math.floor((hash2d(bx, by) - 0.5) * 26);
          ctx.fillStyle = `rgb(${108 + jitter},${72 + Math.floor(jitter * 0.7)},${58 + Math.floor(jitter * 0.5)})`;
          ctx.fillRect(bx + boff + 1, by + 1, 30, 14);
          hCtxF.fillStyle = `rgb(${160 + jitter},${160 + jitter},${160 + jitter})`;
          hCtxF.fillRect(bx + boff + 1, by + 1, 30, 14);
        }
      }
    } else {
      for (let i = 0; i < 6500; i++) {
        const nx = Math.random() * 512;
        const ny = Math.random() * 512;
        const v = Math.random() > 0.5 ? 255 : 0;
        ctx.fillStyle = `rgba(${v},${v},${v},0.035)`;
        ctx.fillRect(nx, ny, 3, 2);
        const hv = 128 + Math.floor((Math.random() - 0.5) * 42);
        hCtxF.fillStyle = `rgb(${hv},${hv},${hv})`;
        hCtxF.fillRect(nx, ny, 3, 3);
      }
    }

    // Yağmur / kir akıntıları
    for (let i = 0; i < 75; i++) {
      const gx = Math.random() * 512;
      const gw = 3 + Math.random() * 14;
      const gh = 60 + Math.random() * 260;
      const gy = Math.random() * 240;
      const gr = ctx.createLinearGradient(0, gy, 0, gy + gh);
      gr.addColorStop(0, 'rgba(15,13,12,0.28)');
      gr.addColorStop(1, 'rgba(15,13,12,0)');
      ctx.fillStyle = gr;
      ctx.fillRect(gx, gy, gw, gh);
    }

    // Kat silmeleri & gölgeleri
    for (let y = 0; y < 512; y += 128) {
      ctx.fillStyle = spec.trim;
      ctx.fillRect(0, y, 512, 10);
      ctx.fillStyle = 'rgba(0,0,0,0.32)';
      ctx.fillRect(0, y + 10, 512, 8);
      hCtxF.fillStyle = '#dcdcdc';
      hCtxF.fillRect(0, y, 512, 10);
    }

    // Derin pencereler (cam içi perde, oda sıcaklığı, denizlik)
    const cols = 4;
    const rows = 4;
    for (let r = 0; r < rows; r++) {
      for (let col = 0; col < cols; col++) {
        const wx = 26 + col * 124;
        const wy = 24 + r * 128;
        const ww = 72;
        const wh = 84;

        ctx.fillStyle = '#24211f';
        ctx.fillRect(wx - 6, wy - 6, ww + 12, wh + 12);
        // Taş denizlik
        ctx.fillStyle = '#8b8378';
        ctx.fillRect(wx - 9, wy + wh + 2, ww + 18, 8);
        hCtxF.fillStyle = '#2a2a2a';
        hCtxF.fillRect(wx, wy, ww, wh);

        const seed = hash2d(col + idx * 11, r * 5 + idx);
        if (seed > 0.36) {
          const wGrad = ctx.createLinearGradient(0, wy, 0, wy + wh);
          const warm = seed > 0.62 ? spec.warmGlow : seed > 0.48 ? '#b88f5d' : '#6c8ba8';
          wGrad.addColorStop(0, '#3a3026');
          wGrad.addColorStop(0.32, warm);
          wGrad.addColorStop(1, '#58442a');
          ctx.fillStyle = wGrad;
          ctx.fillRect(wx, wy, ww, wh);

          eCtx.fillStyle = warm;
          eCtx.fillRect(wx + 2, wy + 2, ww - 4, wh - 4);
          // Perde + iç mekan silüeti
          eCtx.fillStyle = 'rgba(0,0,0,0.48)';
          eCtx.fillRect(wx + 2, wy + 2, 18, wh - 4);
          eCtx.fillRect(wx + ww - 16, wy + 2, 14, wh - 4);
        } else {
          const dGrad = ctx.createLinearGradient(0, wy, 0, wy + wh);
          dGrad.addColorStop(0, '#2a3442');
          dGrad.addColorStop(0.45, '#192029');
          dGrad.addColorStop(1, '#101318');
          ctx.fillStyle = dGrad;
          ctx.fillRect(wx, wy, ww, wh);
        }

        // Doğrama
        ctx.fillStyle = '#1b1a18';
        ctx.fillRect(wx + ww / 2 - 2, wy, 4, wh);
        ctx.fillRect(wx, wy + wh * 0.56, ww, 4);
        eCtx.fillStyle = '#000000';
        eCtx.fillRect(wx + ww / 2 - 2, wy, 4, wh);
        eCtx.fillRect(wx, wy + wh * 0.56, ww, 4);
      }
    }

    return {
      map: finalizeTexture(c, { isColor: true, repeat: [1, 1], anisotropy: aniso }),
      emissiveMap: finalizeTexture(eC, { isColor: true, repeat: [1, 1], anisotropy: aniso }),
      normalMap: finalizeTexture(heightCanvasToNormalCanvas(hFC, 2.0), { isColor: false, repeat: [1, 1], anisotropy: aniso }),
    };
  });

  // 4) Vitrin içi derinlik dokusu (raflar, kahve tezgahı, sıcak sarkıt lambalar)
  function createShopInteriorTexture(tint = '#ffbe6d') {
    const c = makeCanvas(256, 128);
    const ctx = c.getContext('2d');
    const bg = ctx.createLinearGradient(0, 0, 0, 128);
    bg.addColorStop(0, '#241a13');
    bg.addColorStop(0.55, '#5e3d21');
    bg.addColorStop(1, '#1e1610');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 256, 128);
    // Raflar ve şişe/kutu silüetleri
    [42, 72, 102].forEach((sy) => {
      ctx.fillStyle = '#1a130e';
      ctx.fillRect(10, sy, 236, 6);
      for (let bx = 18; bx < 236; bx += 14) {
        if (Math.random() > 0.25) {
          ctx.fillStyle = `rgba(28,22,18,0.85)`;
          ctx.fillRect(bx, sy - 14 - Math.random() * 10, 9, 14 + Math.random() * 10);
        }
      }
    });
    // Sarkıt sıcak lambalar
    [52, 128, 204].forEach((lx) => {
      const lg = ctx.createRadialGradient(lx, 20, 2, lx, 28, 48);
      lg.addColorStop(0, tint);
      lg.addColorStop(1, 'rgba(255,190,100,0)');
      ctx.fillStyle = lg;
      ctx.beginPath();
      ctx.arc(lx, 26, 48, 0, Math.PI * 2);
      ctx.fill();
    });
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = aniso;
    return tex;
  }

  // 5) Çizgili Tente Dokusu
  function createAwningTexture(colorA, colorB = '#dcd3c2') {
    const c = makeCanvas(256, 128);
    const ctx = c.getContext('2d');
    for (let x = 0; x < 256; x += 32) {
      ctx.fillStyle = (x / 32) % 2 === 0 ? colorA : colorB;
      ctx.fillRect(x, 0, 32, 128);
    }
    const g = ctx.createLinearGradient(0, 0, 0, 128);
    g.addColorStop(0, 'rgba(0,0,0,0.35)');
    g.addColorStop(1, 'rgba(0,0,0,0.08)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 128);
    return finalizeTexture(c, { isColor: true, repeat: [2, 1], anisotropy: aniso });
  }

  // 6) Türkçe Dükkan Tabela Üreticisi (parlak çerçeveli, tipografik)
  function createSignTexture(title, subtitle, bg, fg, accent) {
    const c = makeCanvas(512, 128);
    const ctx = c.getContext('2d');
    const bgG = ctx.createLinearGradient(0, 0, 0, 128);
    bgG.addColorStop(0, bg);
    bgG.addColorStop(1, '#121215');
    ctx.fillStyle = bgG;
    ctx.fillRect(0, 0, 512, 128);

    ctx.strokeStyle = accent;
    ctx.lineWidth = 7;
    ctx.strokeRect(8, 8, 496, 112);

    ctx.fillStyle = fg;
    ctx.font = 'bold 56px "Oswald", "Segoe UI", Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(title, 256, subtitle ? 50 : 66);

    if (subtitle) {
      ctx.fillStyle = accent;
      ctx.font = '600 22px "Segoe UI", Arial, sans-serif';
      ctx.fillText(subtitle, 256, 96);
    }

    // Hafif yağmur akıntısı
    for (let i = 0; i < 32; i++) {
      ctx.fillStyle = 'rgba(0,0,0,0.08)';
      ctx.fillRect(Math.random() * 512, 0, 2 + Math.random() * 4, 24 + Math.random() * 90);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = aniso;
    return tex;
  }

  // 7) Yumuşak radyal temas gölgesi
  const shadowC = makeCanvas(128, 128);
  const shCtx = shadowC.getContext('2d');
  const sg = shCtx.createRadialGradient(64, 64, 8, 64, 64, 60);
  sg.addColorStop(0, 'rgba(0,0,0,0.72)');
  sg.addColorStop(0.5, 'rgba(0,0,0,0.32)');
  sg.addColorStop(1, 'rgba(0,0,0,0)');
  shCtx.fillStyle = sg;
  shCtx.fillRect(0, 0, 128, 128);
  const contactShadowMap = new THREE.CanvasTexture(shadowC);
  contactShadowMap.colorSpace = THREE.SRGBColorSpace;

  // 8) Otoyol Yön Tabelası
  function createHighwaySign(line1, line2) {
    const c = makeCanvas(512, 256);
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#144d38';
    ctx.fillRect(0, 0, 512, 256);
    ctx.strokeStyle = '#e0dcd2';
    ctx.lineWidth = 10;
    ctx.strokeRect(10, 10, 492, 236);
    ctx.fillStyle = '#f0ece2';
    ctx.font = 'bold 54px "Oswald", "Segoe UI", Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(line1, 256, 104);
    ctx.font = '600 34px "Segoe UI", Arial, sans-serif';
    ctx.fillStyle = '#f0cf7f';
    ctx.fillText(line2, 256, 178);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = aniso;
    return tex;
  }

  // 9) Yaprak kümesi alfa dokusu
  const leafC = makeCanvas(128, 128);
  const lCtx = leafC.getContext('2d');
  lCtx.clearRect(0, 0, 128, 128);
  for (let i = 0; i < 44; i++) {
    const ang = Math.random() * Math.PI * 2;
    const rad = Math.random() * 44;
    const lx = 64 + Math.cos(ang) * rad;
    const ly = 64 + Math.sin(ang) * rad;
    lCtx.save();
    lCtx.translate(lx, ly);
    lCtx.rotate(ang);
    const g = 62 + Math.floor(Math.random() * 38);
    lCtx.fillStyle = `rgb(${Math.floor(g * 0.48)},${g},${Math.floor(g * 0.34)})`;
    lCtx.beginPath();
    lCtx.ellipse(0, 0, 14 + Math.random() * 8, 7 + Math.random() * 4, 0, 0, Math.PI * 2);
    lCtx.fill();
    lCtx.restore();
  }
  const leafCardMap = new THREE.CanvasTexture(leafC);
  leafCardMap.colorSpace = THREE.SRGBColorSpace;

  return {
    asphaltMap,
    asphaltRoughnessMap,
    asphaltNormalMap,
    sidewalkMap,
    sidewalkNormalMap,
    facades,
    contactShadowMap,
    leafCardMap,
    createShopInteriorTexture,
    createAwningTexture,
    createSignTexture,
    createHighwaySign,
  };
}

/**
 * Sinematik animasyonlu bulutlu alacakaranlık / gece gökyüzü kubbesi
 */
export function createSkyDome(mood) {
  const geo = new THREE.SphereGeometry(520, 32, 20);
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      time: { value: 0 },
      topColor: { value: new THREE.Color(mood.skyTop) },
      midColor: { value: new THREE.Color(mood.skyMid) },
      horizonColor: { value: new THREE.Color(mood.skyHorizon) },
    },
    vertexShader: `
      varying vec3 vDir;
      void main() {
        vDir = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float time;
      uniform vec3 topColor;
      uniform vec3 midColor;
      uniform vec3 horizonColor;
      varying vec3 vDir;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
      }
      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
          mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
          u.y
        );
      }
      float fbm(vec2 p) {
        float v = 0.0;
        float a = 0.5;
        for (int i = 0; i < 4; i++) {
          v += a * noise(p);
          p *= 2.05;
          a *= 0.5;
        }
        return v;
      }

      void main() {
        float h = vDir.y;
        float t1 = smoothstep(-0.04, 0.22, h);
        float t2 = smoothstep(0.16, 0.72, h);
        vec3 col = mix(horizonColor, midColor, t1);
        col = mix(col, topColor, t2);

        // Güneş batım / sodyum şehir kızıllığı ufukta
        float sunDot = max(dot(vDir, normalize(vec3(0.62, 0.09, -0.78))), 0.0);
        col += vec3(0.45, 0.21, 0.09) * pow(sunDot, 5.0) * smoothstep(-0.05, 0.12, h);

        // Hareketli sinematik bulut katmanı
        if (h > 0.02) {
          vec2 uv = vDir.xz / (h + 0.18) * 1.4 + vec2(time * 0.009, time * 0.004);
          float cl = fbm(uv * 1.6);
          float cloudMask = smoothstep(0.46, 0.8, cl) * smoothstep(0.02, 0.2, h) * (1.0 - smoothstep(0.65, 0.98, h));
          vec3 cloudCol = mix(midColor * 0.78, horizonColor * 1.25, pow(sunDot, 2.0));
          col = mix(col, cloudCol, cloudMask * 0.52);
        }

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  return new THREE.Mesh(geo, mat);
}
