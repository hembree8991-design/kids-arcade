/* ===== store.js — localStorage persistence, export/import ===== */
(function () {
  const NS = 'kids_arcade_v1';

  const Store = {
    profileKey(kidId) { return `${NS}_profile_${kidId}`; },
    controlsKey(kidId) { return `arcade_controls_${kidId}`; },
    settingsKey() { return `${NS}_settings`; },
    platformerKey(hero) { return `kratts_platformer_save_${hero}`; },

    get(key, fallback) {
      try {
        const raw = localStorage.getItem(key);
        return raw === null ? fallback : JSON.parse(raw);
      } catch (e) { return fallback; }
    },
    set(key, value) {
      localStorage.setItem(key, JSON.stringify(value));
    },

    // ---- Profile helpers ----
    getProfile(kidId) {
      return this.get(this.profileKey(kidId), {
        kidId,
        highScores: {},       // gameId -> best score
        zoneCleared: {},      // msb zoneId -> true
        controllerIndex: null,
        bossClears: {},       // levelId -> true
      });
    },
    saveProfile(profile) {
      this.set(this.profileKey(profile.kidId), profile);
    },
    recordScore(kidId, gameId, score) {
      const p = this.getProfile(kidId);
      const prev = p.highScores[gameId] || 0;
      const isBest = score > prev;
      if (isBest) p.highScores[gameId] = score;
      this.saveProfile(p);
      return { best: Math.max(prev, score), isBest, previous: prev };
    },
    bestScore(kidId, gameId) {
      return this.getProfile(kidId).highScores[gameId] || 0;
    },

    // ---- Settings ----
    getSettings() {
      return this.get(this.settingsKey(), {
        threeLives: false,
        bossDifficulty: 'easy',
        sfxVolume: 0.8,
        musicVolume: 0.5,
        deadzone: 0.18,
      });
    },
    saveSettings(s) { this.set(this.settingsKey(), s); },

    // ---- Export / Import ----
    exportSnapshot() {
      const snap = { version: 1, exportedAt: new Date().toISOString(), profiles: {}, platformer: {}, controls: {}, settings: this.getSettings() };
      for (const kid of ['dora', 'lucas', 'daughter']) {
        snap.profiles[kid] = this.get(this.profileKey(kid), null);
        snap.controls[kid] = this.get(this.controlsKey(kid), null);
      }
      for (const hero of ['lucas', 'daughter']) {
        snap.platformer[hero] = this.get(this.platformerKey(hero), null);
      }
      return snap;
    },
    importSnapshot(snap) {
      if (!snap || snap.version !== 1) throw new Error('Invalid save file: version mismatch');
      for (const kid of ['dora', 'lucas', 'daughter']) {
        if (snap.profiles && snap.profiles[kid]) this.set(this.profileKey(kid), snap.profiles[kid]);
        if (snap.controls && snap.controls[kid]) this.set(this.controlsKey(kid), snap.controls[kid]);
      }
      if (snap.platformer) {
        for (const hero of ['lucas', 'daughter']) {
          if (snap.platformer[hero]) this.set(this.platformerKey(hero), snap.platformer[hero]);
        }
      }
      if (snap.settings) this.saveSettings(snap.settings);
      return true;
    },
  };

  window.Store = Store;
})();
