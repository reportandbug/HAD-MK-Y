/**
 * Tuğra'nın Grubu — Konfigürasyon ve Sabitler
 * Donanım hedefi: 2 GB VRAM / 20 GB RAM (optimize 512px-1K dokular, düşük draw call)
 */

export const GAME_TITLE = "Tuğra'nın Grubu";

export const ASSET_PATHS = {
  modelsDir: './models/',
  audioTrDir: './audio/tr/',
  dataDir: './data/',
  storyJson: './data/story.json',
  mapJson: './data/map.json',
  dublajJson: './data/dublaj.json',
};

export const CHARACTERS = [
  {
    id: 'gaddar',
    name: 'Gaddar',
    role: 'Tetikçi / Şoför',
    modelFile: 'gaddar.glb',
    accent: '#D98A36',
    jacket: 0x26292e,
    shirt: 0xc8c2b8,
    pants: 0x1e2126,
    skin: 0xc89d7c,
    hair: 0x1b1714,
    shoes: 0x18181a,
    heightScale: 1.02,
    shoulderScale: 1.08,
    maxHealth: 115,
    speed: 6.4,
    punchDamage: 34,
  },
  {
    id: 'kurt',
    name: 'Kurt',
    role: 'Taktik / Kırıcı',
    modelFile: 'kurt.glb',
    accent: '#6893B5',
    jacket: 0x2e3b38,
    shirt: 0xb9b6ae,
    pants: 0x23252a,
    skin: 0xbf9575,
    hair: 0x2c221b,
    shoes: 0x1d1a18,
    heightScale: 1.0,
    shoulderScale: 1.04,
    maxHealth: 100,
    speed: 6.9,
    punchDamage: 28,
  },
  {
    id: 'mudur',
    name: 'Müdür',
    role: 'Plan / Bağlantı',
    modelFile: 'mudur.glb',
    accent: '#C45B4D',
    jacket: 0x2d2426,
    shirt: 0xd0cbc2,
    pants: 0x1c1d22,
    skin: 0xc9a384,
    hair: 0x45413e,
    shoes: 0x141416,
    heightScale: 0.99,
    shoulderScale: 1.0,
    maxHealth: 95,
    speed: 6.1,
    punchDamage: 24,
  },
];

export const NPC_MODELS = [
  'NPC1.glb',
  'NPC2.glb',
  'NPC3.glb',
  'NPC4.glb',
  'NPC5.glb',
  'NPC6.glb',
];

export const ZONES = {
  kadikoy: {
    id: 'kadikoy',
    name: 'Kadıköy Merkez',
    shortName: 'Kadıköy',
    originX: 0,
    originZ: 0,
    halfSize: 100, // 200x200 m genişletilmiş İstanbul/Kadıköy
    platePrefix: '34 KDK',
  },
  otoyol: {
    id: 'otoyol',
    name: 'Marmara Köprüsü',
    shortName: 'Köprü',
    originX: 132,
    originZ: 0,
    halfSize: 60,
    platePrefix: '34 OTO',
  },
  yalova: {
    id: 'yalova',
    name: 'Yalova Elmalı / Sahil',
    shortName: 'Yalova',
    originX: 260,
    originZ: 0,
    halfSize: 100, // 200x200 m genişletilmiş Yalova
    platePrefix: '77 YLV',
  },
};

export const WORLD_BOUNDS = {
  minX: -112,
  maxX: 372,
  minZ: -92,
  maxZ: 92,
};

export const MOODS = {
  dusk: {
    id: 'dusk',
    label: 'Alacakaranlık',
    skyTop: 0x1d2230,
    skyMid: 0x5c3e36,
    skyHorizon: 0x9c6244,
    fogColor: 0x423332,
    fogDensity: 0.0085,
    keyColor: 0xffb36c,
    keyIntensity: 2.15,
    keyPos: [48, 34, -36],
    hemiSky: 0x6a7899,
    hemiGround: 0x2d241f,
    hemiIntensity: 0.78,
    rimColor: 0x5d82b0,
    rimIntensity: 0.55,
    envIntensity: 0.42,
    exposure: 1.04,
    lampIntensity: 26,
    windowGlow: 1.15,
    roadRoughness: 0.34,
  },
  night: {
    id: 'night',
    label: 'Islak Gece',
    skyTop: 0x0c101a,
    skyMid: 0x1a1d2b,
    skyHorizon: 0x3b2c2a,
    fogColor: 0x181a22,
    fogDensity: 0.011,
    keyColor: 0x8ea6cf,
    keyIntensity: 0.95,
    keyPos: [-40, 52, 28],
    hemiSky: 0x364463,
    hemiGround: 0x1c1714,
    hemiIntensity: 0.52,
    rimColor: 0xe3944c,
    rimIntensity: 0.45,
    envIntensity: 0.38,
    exposure: 1.04,
    lampIntensity: 38,
    windowGlow: 1.65,
    roadRoughness: 0.24,
  },
};

export const RADIO_STATIONS = [
  { id: 'off', name: 'Kapalı', freq: '--.-', genre: 'Sessiz' },
  { id: 'kadikoy_fm', name: 'Kadıköy FM', freq: '94.2', genre: 'Anadolu Funk / Bas' },
  { id: 'bosphorus', name: 'Boğaz Beat', freq: '98.6', genre: 'Gece Lo-Fi / Noir' },
  { id: 'gece_surucu', name: 'Gece Sürücü', freq: '104.8', genre: 'Synth Sokak' },
];

export const KEYPAD_CODE = '4827';
export const NPC_RAGDOLL_SECONDS = 48; // En az 45 sn yerde kalma garantisi
