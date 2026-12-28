/**
 * Ses Sistemi:
 * 1) playVoice(filename) / stopVoice() — public/audio/tr/tr_1_01.wav .. tr_5_08.wav
 *    Dosya varsa altyazıyla oynatır, yeni satıra geçince öncekini durdurur.
 *    Dosya yoksa konsolda hata spam'i yapmadan sessizce sadece altyazıyla devam eder.
 * 2) Prosedürel Web Audio SFX: adım, yumruk/darbe, motor, el freni kayması, korna, polis sireni, yağmur ortamı.
 * 3) Prosedürel 3 istasyonlu Radyo ([R]).
 */

import { ASSET_PATHS, RADIO_STATIONS } from './config.js';

export class AudioSystem {
  constructor(dublajData, onSubtitle) {
    this.dublaj = dublajData || {};
    this.onSubtitle = onSubtitle || (() => {});
    this.ctx = null;
    this.muted = false;
    this.masterGain = null;
    this.voiceEl = null;
    this.subtitleTimer = null;
    this.missingAudioCache = new Set();

    // Motor ve yağmur düğümleri
    this.engineOsc = null;
    this.engineOsc2 = null;
    this.engineGain = null;
    this.screechGain = null;
    this.rainGain = null;
    this.sirenOsc = null;
    this.sirenGain = null;
    this.sirenPhase = 0;

    // Radyo
    this.radioIndex = 0;
    this.radioInterval = null;
    this.radioStep = 0;
  }

  unlock() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return;
    }
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    this.ctx = new AudioCtx();
    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.value = this.muted ? 0 : 0.7;
    this.masterGain.connect(this.ctx.destination);

    this._initAmbience();
    this._initEngine();
    this._initSiren();
  }

  setMuted(m) {
    this.muted = Boolean(m);
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.muted ? 0 : 0.7, this.ctx.currentTime, 0.05);
    }
    if (this.voiceEl) {
      this.voiceEl.muted = this.muted;
    }
  }

  _createNoiseBuffer(durationSec = 2) {
    const sampleRate = this.ctx.sampleRate;
    const len = Math.floor(sampleRate * durationSec);
    const buffer = this.ctx.createBuffer(1, len, sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buffer;
  }

  _initAmbience() {
    const noise = this.ctx.createBufferSource();
    noise.buffer = this._createNoiseBuffer(3);
    noise.loop = true;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 1150;
    filter.Q.value = 0.65;

    this.rainGain = this.ctx.createGain();
    this.rainGain.gain.value = 0.045;

    noise.connect(filter);
    filter.connect(this.rainGain);
    this.rainGain.connect(this.masterGain);
    noise.start();
  }

  _initEngine() {
    this.engineOsc = this.ctx.createOscillator();
    this.engineOsc.type = 'sawtooth';
    this.engineOsc.frequency.value = 54;

    this.engineOsc2 = this.ctx.createOscillator();
    this.engineOsc2.type = 'triangle';
    this.engineOsc2.frequency.value = 27;

    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 240;

    this.engineGain = this.ctx.createGain();
    this.engineGain.gain.value = 0.0;

    this.engineOsc.connect(lp);
    this.engineOsc2.connect(lp);
    lp.connect(this.engineGain);
    this.engineGain.connect(this.masterGain);
    this.engineOsc.start();
    this.engineOsc2.start();

    // Lastik kayması (el freni)
    const screechSrc = this.ctx.createBufferSource();
    screechSrc.buffer = this._createNoiseBuffer(2);
    screechSrc.loop = true;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 1650;
    bp.Q.value = 6;
    this.screechGain = this.ctx.createGain();
    this.screechGain.gain.value = 0;
    screechSrc.connect(bp);
    bp.connect(this.screechGain);
    this.screechGain.connect(this.masterGain);
    screechSrc.start();
  }

  _initSiren() {
    this.sirenOsc = this.ctx.createOscillator();
    this.sirenOsc.type = 'triangle';
    this.sirenOsc.frequency.value = 620;
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 1400;
    this.sirenGain = this.ctx.createGain();
    this.sirenGain.gain.value = 0;
    this.sirenOsc.connect(lp);
    lp.connect(this.sirenGain);
    this.sirenGain.connect(this.masterGain);
    this.sirenOsc.start();
  }

  updateContinuous(dt, { inVehicle, speedAbs, drifting, wantedLevel, isPoliceCar }) {
    if (!this.ctx || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;

    if (this.engineGain) {
      const targetVol = inVehicle ? 0.055 + Math.min(0.08, speedAbs * 0.0028) : 0;
      this.engineGain.gain.setTargetAtTime(targetVol, now, 0.08);
      const baseHz = 44 + Math.min(95, speedAbs * 3.1);
      this.engineOsc.frequency.setTargetAtTime(baseHz, now, 0.06);
      this.engineOsc2.frequency.setTargetAtTime(baseHz * 0.5, now, 0.06);
    }

    if (this.screechGain) {
      const screech = inVehicle && drifting && speedAbs > 6 ? Math.min(0.09, speedAbs * 0.004) : 0;
      this.screechGain.gain.setTargetAtTime(screech, now, 0.05);
    }

    if (this.sirenGain) {
      const active = wantedLevel > 0 || isPoliceCar;
      if (active) {
        this.sirenPhase += dt * (isPoliceCar ? 5.2 : 3.2);
        const wail = isPoliceCar
          ? (Math.sin(this.sirenPhase) > 0 ? 780 : 580)
          : 600 + Math.sin(this.sirenPhase) * 190;
        this.sirenOsc.frequency.setTargetAtTime(wail, now, 0.04);
        this.sirenGain.gain.setTargetAtTime(isPoliceCar ? 0.042 : Math.min(0.04, wantedLevel * 0.012), now, 0.1);
      } else {
        this.sirenGain.gain.setTargetAtTime(0, now, 0.12);
      }
    }
  }

  playFootstep(crouching = false) {
    if (!this.ctx || this.muted || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(crouching ? 75 : 95 + Math.random() * 20, now);
    osc.frequency.exponentialRampToValueAtTime(34, now + 0.06);
    g.gain.setValueAtTime(crouching ? 0.025 : 0.05, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.075);
  }

  playPunch(hit = false) {
    if (!this.ctx || this.muted || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = hit ? 'triangle' : 'sine';
    osc.frequency.setValueAtTime(hit ? 145 : 220, now);
    osc.frequency.exponentialRampToValueAtTime(hit ? 38 : 85, now + (hit ? 0.14 : 0.08));
    g.gain.setValueAtTime(hit ? 0.28 : 0.07, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + (hit ? 0.16 : 0.09));
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.18);
  }

  playCarDoor() {
    if (!this.ctx || this.muted || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(110, now);
    osc.frequency.exponentialRampToValueAtTime(42, now + 0.11);
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 320;
    g.gain.setValueAtTime(0.16, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
    osc.connect(lp);
    lp.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.13);
  }

  playHorn() {
    if (!this.ctx || this.muted || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    [340, 425].forEach((freq) => {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.value = freq;
      const lp = this.ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 1100;
      g.gain.setValueAtTime(0.075, now);
      g.gain.setValueAtTime(0.075, now + 0.22);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
      osc.connect(lp);
      lp.connect(g);
      g.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.32);
    });
  }

  playUiTone(freq = 540, dur = 0.08, vol = 0.06) {
    if (!this.ctx || this.muted || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.value = freq;
    g.gain.setValueAtTime(vol, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + dur);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  cycleRadio() {
    this.unlock();
    this.radioIndex = (this.radioIndex + 1) % RADIO_STATIONS.length;
    this._startRadioStation(this.radioIndex);
    this.playUiTone(480 + this.radioIndex * 90, 0.09, 0.07);
    return RADIO_STATIONS[this.radioIndex];
  }

  setRadioStation(idx) {
    this.radioIndex = Math.max(0, Math.min(RADIO_STATIONS.length - 1, idx));
    if (this.ctx) {
      this._startRadioStation(this.radioIndex);
    }
    return RADIO_STATIONS[this.radioIndex];
  }

  _startRadioStation(idx) {
    if (this.radioInterval) {
      clearInterval(this.radioInterval);
      this.radioInterval = null;
    }
    if (idx === 0 || !this.ctx) return;
    this.radioStep = 0;

    // 3 farklı prosedürel gece/sokak radyo istasyonu
    const patterns = {
      1: { tempo: 240, bass: [110, 0, 110, 130.8, 98, 0, 110, 146.8], lead: [220, 261.6, 0, 329.6, 293.6, 0, 220, 196], wave: 'sawtooth', vol: 0.045 },
      2: { tempo: 340, bass: [82.4, 0, 98, 0, 73.4, 0, 82.4, 0], lead: [329.6, 0, 293.6, 246.9, 0, 261.6, 0, 196], wave: 'sine', vol: 0.05 },
      3: { tempo: 185, bass: [110, 110, 87.3, 87.3, 98, 98, 123.5, 98], lead: [440, 0, 392, 0, 349.2, 329.6, 0, 293.6], wave: 'square', vol: 0.032 },
    };
    const p = patterns[idx];
    if (!p) return;

    this.radioInterval = setInterval(() => {
      if (!this.ctx || this.muted || this.ctx.state !== 'running') return;
      const now = this.ctx.currentTime;
      const bFreq = p.bass[this.radioStep % p.bass.length];
      const lFreq = p.lead[this.radioStep % p.lead.length];

      if (bFreq > 0) {
        const osc = this.ctx.createOscillator();
        const lp = this.ctx.createBiquadFilter();
        const g = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.value = bFreq;
        lp.type = 'lowpass';
        lp.frequency.value = 340;
        g.gain.setValueAtTime(p.vol * 1.4, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + p.tempo / 1000);
        osc.connect(lp);
        lp.connect(g);
        g.connect(this.masterGain);
        osc.start(now);
        osc.stop(now + p.tempo / 1000 + 0.02);
      }

      if (lFreq > 0) {
        const osc = this.ctx.createOscillator();
        const lp = this.ctx.createBiquadFilter();
        const g = this.ctx.createGain();
        osc.type = p.wave;
        osc.frequency.value = lFreq;
        lp.type = 'lowpass';
        lp.frequency.value = idx === 2 ? 900 : 1200;
        g.gain.setValueAtTime(p.vol * 0.65, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + (p.tempo / 1000) * 1.4);
        osc.connect(lp);
        lp.connect(g);
        g.connect(this.masterGain);
        osc.start(now);
        osc.stop(now + (p.tempo / 1000) * 1.45);
      }

      this.radioStep++;
    }, p.tempo);
  }

  /**
   * Türkçe dublaj oynatıcı: public/audio/tr/<filename> varsa çalar,
   * yoksa sessizce sadece altyazıyla devam eder.
   */
  async playVoice(filename, customSpeaker = null, customText = null) {
    this.stopVoice();

    const meta = this.dublaj[filename] || {
      speaker: customSpeaker || 'Telsiz',
      text: customText || '',
    };
    const speaker = customSpeaker || meta.speaker || '';
    const text = customText || meta.text || '';

    if (text) {
      this.onSubtitle({ speaker, text, filename });
    }

    // Altyazı otomatik kapanma süresi
    const durationMs = Math.max(3200, Math.min(8200, text.length * 75));
    this.subtitleTimer = setTimeout(() => {
      this.onSubtitle(null);
      this.subtitleTimer = null;
    }, durationMs);

    if (!filename || this.missingAudioCache.has(filename)) return;

    const url = `${ASSET_PATHS.audioTrDir}${filename}`;
    try {
      // Önce HEAD ile kontrol et — eksik .wav dosyaları konsolda 404 Audio hatası üretmesin
      const probe = await fetch(url, { method: 'HEAD' });
      const contentType = probe.headers.get('content-type') || '';
      if (!probe.ok || contentType.includes('text/html')) {
        this.missingAudioCache.add(filename);
        return;
      }

      const audio = new Audio(url);
      audio.muted = this.muted;
      audio.volume = 0.85;
      this.voiceEl = audio;
      audio.addEventListener('ended', () => {
        if (this.voiceEl === audio) {
          this.voiceEl = null;
        }
      });
      await audio.play().catch(() => {});
    } catch {
      this.missingAudioCache.add(filename);
    }
  }

  stopVoice() {
    if (this.voiceEl) {
      try {
        this.voiceEl.pause();
        this.voiceEl.currentTime = 0;
      } catch {
        // ignore
      }
      this.voiceEl = null;
    }
    if (this.subtitleTimer) {
      clearTimeout(this.subtitleTimer);
      this.subtitleTimer = null;
    }
  }

  dispose() {
    this.stopVoice();
    if (this.radioInterval) clearInterval(this.radioInterval);
    if (this.ctx) {
      this.ctx.close().catch(() => {});
    }
  }
}
