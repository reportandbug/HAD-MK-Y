/**
 * Save/Load yönetimi (F5 Hızlı Kayıt / F9 Hızlı Yükle)
 * Tamamen yerel localStorage — çevrimdışı index.html kullanımına uygundur.
 */

const SAVE_KEY = 'tugranin_grubu_save_v1';

export function saveGameState(state) {
  try {
    const payload = {
      version: 1,
      timestamp: Date.now(),
      ...state,
    };
    localStorage.setItem(SAVE_KEY, JSON.stringify(payload));
    return { ok: true, timestamp: payload.timestamp };
  } catch (err) {
    return { ok: false, error: err?.message || 'Kayıt başarısız' };
  }
}

export function loadGameState() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    const data = JSON.parse(raw);
    if (!data || typeof data !== 'object') return null;
    return data;
  } catch {
    return null;
  }
}

export function hasSavedGame() {
  try {
    return Boolean(localStorage.getItem(SAVE_KEY));
  } catch {
    return false;
  }
}
