(function (root) {
  'use strict';

  const STORAGE_KEY = 'g0661_avalanche_route_save_v1';

  const DEFAULT_SAVE = {
    unlockedLevel: 1,
    levels: {
      1: { completed: false, bestScore: 0, bestExposure: null, bestTime: null },
      2: { completed: false, bestScore: 0, bestExposure: null, bestTime: null },
      3: { completed: false, bestScore: 0, bestExposure: null, bestTime: null },
      4: { completed: false, bestScore: 0, bestExposure: null, bestTime: null }
    },
    settings: {
      sfxEnabled: true,
      musicEnabled: true,
      volume: 0.75
    }
  };

  function cloneDefaults() {
    return JSON.parse(JSON.stringify(DEFAULT_SAVE));
  }

  function load() {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return cloneDefaults();
      const parsed = JSON.parse(raw);
      const base = cloneDefaults();
      if (typeof parsed.unlockedLevel === 'number') {
        base.unlockedLevel = Math.max(1, Math.min(4, parsed.unlockedLevel));
      }
      if (parsed.levels && typeof parsed.levels === 'object') {
        for (let i = 1; i <= 4; i++) {
          const src = parsed.levels[i];
          if (src && typeof src === 'object') {
            base.levels[i] = {
              completed: Boolean(src.completed),
              bestScore: Number(src.bestScore) || 0,
              bestExposure: typeof src.bestExposure === 'number' ? src.bestExposure : null,
              bestTime: typeof src.bestTime === 'number' ? src.bestTime : null
            };
          }
        }
      }
      if (parsed.settings && typeof parsed.settings === 'object') {
        base.settings.sfxEnabled = parsed.settings.sfxEnabled !== false;
        base.settings.musicEnabled = parsed.settings.musicEnabled !== false;
        if (typeof parsed.settings.volume === 'number') {
          base.settings.volume = Math.max(0, Math.min(1, parsed.settings.volume));
        }
      }
      return base;
    } catch (err) {
      return cloneDefaults();
    }
  }

  function save(data) {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
      return true;
    } catch (err) {
      return false;
    }
  }

  function recordLevelCompletion(levelId, result) {
    const data = load();
    const entry = data.levels[levelId] || { completed: false, bestScore: 0, bestExposure: null, bestTime: null };
    entry.completed = true;
    if (result.score > entry.bestScore) {
      entry.bestScore = result.score;
    }
    if (entry.bestExposure === null || result.exposure < entry.bestExposure) {
      entry.bestExposure = result.exposure;
    }
    if (entry.bestTime === null || result.elapsed < entry.bestTime) {
      entry.bestTime = result.elapsed;
    }
    data.levels[levelId] = entry;
    if (levelId >= data.unlockedLevel && levelId < 4) {
      data.unlockedLevel = levelId + 1;
    }
    save(data);
    return data;
  }

  function updateSettings(partial) {
    const data = load();
    data.settings = Object.assign({}, data.settings, partial);
    save(data);
    return data.settings;
  }

  function resetAllProgress() {
    const data = load();
    const fresh = cloneDefaults();
    fresh.settings = data.settings;
    save(fresh);
    return fresh;
  }

  root.Storage = {
    load,
    save,
    recordLevelCompletion,
    updateSettings,
    resetAllProgress
  };
})((window.AvalancheRoute = window.AvalancheRoute || {}));
