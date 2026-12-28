/**
 * Görev & Başarım Sistemi:
 * - Bölüm 1 (m1_01 .. m1_14) tam oynanabilir hikaye akışı:
 *   Koltukta Cips & TV → Kapı Zili / Kargo İmza → 10M TL SMS → Konferans Araması → Yalova Elmalı'ya Sür → Kurt'un Evi → ...
 * - Diğer tüm 74 ana görev + 16 yan görev serbest dünya ([E] başlat / [B] bırak) olarak hazır.
 * - 16 Başarım kilidi.
 */

export class MissionManager {
  constructor(storyData, { onToast, onSms, onVoice, onMissionComplete, onAchievement }) {
    this.story = storyData;
    this.onToast = onToast || (() => {});
    this.onSms = onSms || (() => {});
    this.onVoice = onVoice || (() => {});
    this.onMissionComplete = onMissionComplete || (() => {});
    this.onAchievement = onAchievement || (() => {});

    this.activeMissionId = 'm1_01';
    this.completed = new Set();
    this.achievements = new Set();
    this.missionAccepted = true;
  }

  getAllMissions() {
    return [
      ...this.story.mainMissions.map((m) => ({ ...m, kind: 'main' })),
      ...this.story.sideMissions.map((s) => ({ ...s, chapter: 0, kind: 'side' })),
    ];
  }

  getMissionById(id) {
    if (!id) return null;
    const m = this.story.mainMissions.find((x) => x.id === id);
    if (m) return { ...m, kind: 'main' };
    const s = this.story.sideMissions.find((x) => x.id === id);
    if (s) return { ...s, chapter: 0, kind: 'side' };
    return null;
  }

  getActiveMission() {
    if (!this.activeMissionId) return null;
    return this.getMissionById(this.activeMissionId);
  }

  startMission(id) {
    const m = this.getMissionById(id);
    if (!m) return null;
    this.activeMissionId = m.id;
    this.missionAccepted = true;
    this.onToast(`Görev: ${m.title}`);
    if (m.voice) {
      this.onVoice(m.voice);
    }
    return m;
  }

  abandonMission() {
    if (!this.activeMissionId) return;
    const prev = this.getActiveMission();
    this.activeMissionId = null;
    this.missionAccepted = false;
    this.onToast(prev ? `Görev bırakıldı: ${prev.title}` : 'Serbest dolaşım');
  }

  completeActive() {
    const m = this.getActiveMission();
    if (!m) return null;
    this.completed.add(m.id);
    this.onMissionComplete(m);

    // Özel Bölüm 1 sahne tetikleyicileri
    if (m.id === 'm1_01') {
      this.startMission('m1_02');
      return m;
    }
    if (m.id === 'm1_02') {
      this.unlockAchievement('a01');
      this.onSms({
        sender: 'BİLİNMEYEN NUMARA',
        amount: '+10.000.000 TL',
        body: 'İMZA ONAYLANDI. Bu gece Yalova Elmalı’da Kurt ile buluş. Telefonu açık tut, kimseye tek kelime etme.',
      });
      this.startMission('m1_03');
      return m;
    }
    if (m.id === 'm1_03') {
      this.startMission('m1_04');
      return m;
    }
    if (m.id === 'm1_04') {
      this.startMission('m1_05');
      return m;
    }
    if (m.id === 'm1_05') {
      this.unlockAchievement('a06');
      this.startMission('m1_06');
      return m;
    }
    if (m.id === 'm1_06') {
      this.startMission('m1_07');
      return m;
    }
    if (m.id === 'm1_07') {
      this.startMission('m1_08');
      return m;
    }
    if (m.id === 'm1_08') {
      this.startMission('m1_09');
      return m;
    }
    if (m.id === 'm1_09') {
      this.unlockAchievement('a13');
      this.onToast('Bölüm 1 — İMZA Tamamlandı! Serbest dünya ve diğer görevler açık.');
    }

    // Bir sonraki tamamlanmamış ana görevi seç
    const next = this.story.mainMissions.find((x) => !this.completed.has(x.id));
    this.activeMissionId = next ? next.id : null;
    if (next) {
      this.onToast(`Sıradaki Görev: ${next.title}`);
    }
    return m;
  }

  unlockAchievement(id) {
    if (this.achievements.has(id)) return false;
    const def = this.story.achievements.find((a) => a.id === id);
    if (!def) return false;
    this.achievements.add(id);
    this.onAchievement(def);
    return true;
  }

  serialize() {
    return {
      activeMissionId: this.activeMissionId,
      completed: Array.from(this.completed),
      achievements: Array.from(this.achievements),
    };
  }

  deserialize(data) {
    if (!data) return;
    this.activeMissionId = data.activeMissionId || 'm1_01';
    this.completed = new Set(Array.isArray(data.completed) ? data.completed : []);
    this.achievements = new Set(Array.isArray(data.achievements) ? data.achievements : []);
  }
}
