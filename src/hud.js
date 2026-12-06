(function (root) {
  'use strict';

  class HUDController {
    constructor() {
      this.screens = {
        menu: document.getElementById('screen-menu'),
        levels: document.getElementById('screen-levels'),
        howto: document.getElementById('screen-howto'),
        settings: document.getElementById('screen-settings'),
        credits: document.getElementById('screen-credits'),
        game: document.getElementById('screen-game')
      };

      this.overlays = {
        start: document.getElementById('overlay-level-start'),
        pause: document.getElementById('overlay-pause'),
        complete: document.getElementById('overlay-complete'),
        gameover: document.getElementById('overlay-gameover'),
        victory: document.getElementById('overlay-victory')
      };

      this.els = {
        unlockedCount: document.getElementById('menu-unlocked-count'),
        levelGrid: document.getElementById('level-cards-grid'),
        hudLevelTag: document.getElementById('hud-level-tag'),
        hudLevelName: document.getElementById('hud-level-name'),
        hudObjective: document.getElementById('hud-objective'),
        hudScore: document.getElementById('hud-score'),
        hudExposure: document.getElementById('hud-exposure'),
        hudRiskBadge: document.getElementById('hud-risk-badge'),
        hudTime: document.getElementById('hud-time'),
        hudHpBar: document.getElementById('hud-hp-bar'),
        hudHpText: document.getElementById('hud-hp-text'),
        hudStaminaWrap: document.getElementById('hud-stamina-wrap'),
        hudStaminaBar: document.getElementById('hud-stamina-bar'),
        hudStaminaText: document.getElementById('hud-stamina-text'),
        hudProgressBar: document.getElementById('hud-progress-bar'),
        hudProgressText: document.getElementById('hud-progress-text'),
        hudBanner: document.getElementById('hud-banner'),
        inspBadge: document.getElementById('insp-badge'),
        inspName: document.getElementById('insp-name'),
        inspDetail: document.getElementById('insp-detail'),
        btnScan: document.getElementById('btn-scan-ability'),
        scanCharges: document.getElementById('hud-scan-charges'),
        btnMute: document.getElementById('btn-hud-mute')
      };
    }

    showScreen(name) {
      Object.keys(this.screens).forEach((k) => {
        if (this.screens[k]) {
          this.screens[k].classList.toggle('active', k === name);
        }
      });
    }

    hideAllOverlays() {
      Object.keys(this.overlays).forEach((k) => {
        if (this.overlays[k]) this.overlays[k].classList.add('hidden');
      });
    }

    showOverlay(name) {
      this.hideAllOverlays();
      if (this.overlays[name]) {
        this.overlays[name].classList.remove('hidden');
      }
    }

    renderMenuProgress(saveData) {
      if (this.els.unlockedCount) {
        this.els.unlockedCount.textContent = String(saveData.unlockedLevel);
      }
    }

    renderLevelCards(saveData, onPlayLevel) {
      const grid = this.els.levelGrid;
      if (!grid) return;
      grid.innerHTML = '';
      const levels = root.Levels.getAllLevels();

      levels.forEach((lvl) => {
        const unlocked = lvl.id <= saveData.unlockedLevel;
        const progress = saveData.levels[lvl.id] || { completed: false, bestScore: 0, bestExposure: null };

        const card = document.createElement('article');
        card.className = 'level-card' + (unlocked ? '' : ' locked');

        const statusText = progress.completed
          ? '<span class="status-completed">✓ Completed</span>'
          : unlocked
            ? '<span class="status-unlocked">Available</span>'
            : '<span class="status-locked">🔒 Locked</span>';

        const bestScoreText = progress.bestScore > 0 ? progress.bestScore + ' pts' : '—';
        const bestExpText = progress.bestExposure !== null ? progress.bestExposure + ' exp' : '—';

        card.innerHTML = `
          <div>
            <div class="level-card-top">
              <span class="game-badge">LEVEL ${lvl.id}</span>
              <span class="diff-pill ${lvl.diffClass}">${lvl.difficulty}</span>
            </div>
            <h3>${lvl.name}</h3>
            <p>${lvl.description}</p>
          </div>
          <div>
            <div class="level-card-meta">
              <div>Status: ${statusText}</div>
              <div>Best Score: <strong>${bestScoreText}</strong> &bull; Min Exp: <strong>${bestExpText}</strong></div>
            </div>
            <button class="btn ${unlocked ? 'btn-primary' : 'btn-ghost'}" style="width:100%; margin-top:10px;" ${unlocked ? '' : 'disabled'}>
              ${unlocked ? (progress.completed ? 'Replay Level' : 'Play Level') : 'Complete Previous Level'}
            </button>
          </div>
        `;

        const btn = card.querySelector('button');
        if (unlocked && btn) {
          btn.addEventListener('click', () => onPlayLevel(lvl.id));
        }

        grid.appendChild(card);
      });
    }

    syncSoundUI(settings) {
      const sfxEl = document.getElementById('opt-sfx-enabled');
      const musEl = document.getElementById('opt-music-enabled');
      const volEl = document.getElementById('opt-master-volume');
      const volLbl = document.getElementById('opt-volume-label');

      if (sfxEl) sfxEl.checked = settings.sfxEnabled !== false;
      if (musEl) musEl.checked = settings.musicEnabled !== false;
      const pct = Math.round((typeof settings.volume === 'number' ? settings.volume : 0.75) * 100);
      if (volEl) volEl.value = String(pct);
      if (volLbl) volLbl.textContent = pct + '%';
      if (this.els.btnMute) {
        const muted = (!settings.sfxEnabled && !settings.musicEnabled) || pct === 0;
        this.els.btnMute.textContent = muted ? '🔇' : '🔊';
      }
    }

    showLevelStartOverlay(levelDef) {
      document.getElementById('start-level-badge').textContent = `LEVEL ${levelDef.id} • ${levelDef.difficulty.toUpperCase()}`;
      document.getElementById('start-level-title').textContent = levelDef.name;
      document.getElementById('start-level-desc').textContent = levelDef.description;

      const meta = document.getElementById('start-level-meta');
      const pills = [
        `Objective: ${levelDef.objective}`,
        levelDef.timeLimit > 0 ? `Time Limit: ${levelDef.timeLimit}s` : 'Time Limit: None (Training)',
        levelDef.stormVisibility > 0 ? `Visibility: Storm (${levelDef.scanCharges} Scans)` : 'Visibility: Clear',
        levelDef.avalancheChase ? 'Hazard: Dynamic Avalanche Chase!' : levelDef.movers.length > 0 ? 'Hazards: Moving Blockers & Falling Ice' : 'Hazards: Static Terrain Zones'
      ];
      meta.innerHTML = pills.map((p) => `<span>${p}</span>`).join('');
      this.showOverlay('start');
    }

    updateGameHUD(state) {
      const { levelDef, score, exposure, timeRemaining, hp, stamina, progressPct, scanCharges } = state;

      this.els.hudLevelTag.textContent = `LVL ${levelDef.id} • ${levelDef.difficulty.toUpperCase()}`;
      this.els.hudLevelName.textContent = levelDef.name;
      this.els.hudObjective.textContent = levelDef.objective;
      this.els.hudScore.textContent = String(score);
      this.els.hudExposure.textContent = String(exposure);

      const cat = root.Scoring.getExposureCategory(exposure);
      this.els.hudRiskBadge.textContent = cat.label.toUpperCase();
      this.els.hudRiskBadge.className = 'risk-pill ' + cat.className;

      if (levelDef.timeLimit > 0) {
        const secs = Math.max(0, Math.ceil(timeRemaining));
        this.els.hudTime.textContent = secs + 's';
        this.els.hudTime.style.color = secs <= 15 ? '#f87171' : '#f8fafc';
      } else {
        this.els.hudTime.textContent = '∞';
        this.els.hudTime.style.color = '#7dd3fc';
      }

      const hpPct = Math.max(0, Math.min(100, Math.round(hp)));
      this.els.hudHpBar.style.width = hpPct + '%';
      this.els.hudHpText.textContent = hpPct + '%';

      if (levelDef.useStamina) {
        this.els.hudStaminaWrap.classList.remove('hidden');
        const stamPct = Math.max(0, Math.min(100, Math.round(stamina)));
        this.els.hudStaminaBar.style.width = stamPct + '%';
        this.els.hudStaminaText.textContent = stamPct + '%';
      } else {
        this.els.hudStaminaWrap.classList.add('hidden');
      }

      const prog = Math.max(0, Math.min(100, Math.round(progressPct)));
      this.els.hudProgressBar.style.width = prog + '%';
      this.els.hudProgressText.textContent = prog + '%';

      if (levelDef.scanCharges > 0 || scanCharges > 0) {
        this.els.btnScan.classList.remove('hidden');
        this.els.scanCharges.textContent = String(scanCharges);
        this.els.btnScan.disabled = scanCharges <= 0;
      } else {
        this.els.btnScan.classList.add('hidden');
      }
    }

    setBanner(text, isWarning) {
      if (!text) {
        this.els.hudBanner.classList.add('hidden');
        return;
      }
      this.els.hudBanner.textContent = text;
      this.els.hudBanner.classList.toggle('warning', Boolean(isWarning));
      this.els.hudBanner.classList.remove('hidden');
    }

    updateInspector(tile, isAdjacent, isKnown) {
      if (!tile) {
        this.els.inspBadge.textContent = 'READY';
        this.els.inspBadge.style.background = 'rgba(56, 189, 248, 0.2)';
        this.els.inspBadge.style.color = '#7dd3fc';
        this.els.inspName.textContent = 'Select an adjacent tile';
        this.els.inspDetail.textContent = 'Hover, tap, or use WASD / Arrows + Space';
        return;
      }

      if (!isKnown) {
        this.els.inspBadge.textContent = 'STORM FOG';
        this.els.inspBadge.style.background = 'rgba(100, 116, 139, 0.3)';
        this.els.inspBadge.style.color = '#cbd5e1';
        this.els.inspName.textContent = 'Obscured Snowpack';
        this.els.inspDetail.textContent = 'Use SCAN (E) to reveal hidden danger before stepping.';
        return;
      }

      const info = root.Terrain.getTerrain(tile.type);
      this.els.inspBadge.textContent = info.shortLabel;
      this.els.inspBadge.style.background = info.accent + '33';
      this.els.inspBadge.style.color = info.border;
      this.els.inspName.textContent = `${info.name} (${info.dangerLevel})`;

      if (!info.passable) {
        this.els.inspDetail.textContent = `${info.description} (Impassable)`;
      } else {
        const sign = info.scoreDelta >= 0 ? '+' : '';
        const actionCue = isAdjacent ? ' • Click / Space to step' : '';
        this.els.inspDetail.textContent = `+${info.exposure} Exposure • ${sign}${info.scoreDelta} pts${actionCue}`;
      }
    }

    showCompleteOverlay(levelDef, summary) {
      document.getElementById('complete-title').textContent = `Level ${levelDef.id} Completed!`;
      document.getElementById('complete-subtitle').textContent =
        `${levelDef.name} cleared with ${summary.exposureCategory.label} exposure (Rank ${summary.rank}).`;

      const grid = document.getElementById('complete-stats');
      grid.innerHTML = `
        <div class="result-cell"><span>Total Score</span><strong>${summary.finalScore}</strong></div>
        <div class="result-cell"><span>Avalanche Exposure</span><strong>${summary.exposure} (${summary.exposureCategory.label})</strong></div>
        <div class="result-cell"><span>Time Bonus</span><strong>+${summary.timeBonus}</strong></div>
        <div class="result-cell"><span>Safety &amp; HP Bonus</span><strong>+${summary.lowExposureBonus + summary.hpBonus}</strong></div>
      `;

      const nextBtn = document.getElementById('btn-next-level');
      if (nextBtn) {
        nextBtn.textContent = levelDef.id < 4 ? `Play Level ${levelDef.id + 1}` : 'View Final Victory';
      }
      this.showOverlay('complete');
    }

    showGameOverOverlay(reason, state) {
      document.getElementById('gameover-reason').textContent = reason || 'You succumbed to mountain hazards.';
      const cat = root.Scoring.getExposureCategory(state.exposure);
      document.getElementById('gameover-stats').innerHTML = `
        <div class="result-cell"><span>Attempt Score</span><strong>${state.score}</strong></div>
        <div class="result-cell"><span>Exposure Reached</span><strong>${state.exposure} (${cat.label})</strong></div>
      `;
      this.showOverlay('gameover');
    }

    showFinalVictoryOverlay(saveData, lastRunSummary) {
      let totalScore = 0;
      let totalExposure = 0;
      let totalTime = 0;
      const levels = root.Levels.getAllLevels();

      const listEl = document.getElementById('victory-levels-list');
      listEl.innerHTML = '';

      levels.forEach((lvl) => {
        const entry = saveData.levels[lvl.id] || { completed: false, bestScore: 0, bestExposure: 0, bestTime: 0 };
        totalScore += entry.bestScore || 0;
        totalExposure += entry.bestExposure || 0;
        totalTime += entry.bestTime || 0;

        const row = document.createElement('div');
        row.className = 'victory-level-row';
        row.innerHTML = `
          <span><strong>Level ${lvl.id}:</strong> ${lvl.name}</span>
          <span>${entry.completed ? '✓ Cleared' : '—'} &bull; Best: ${entry.bestScore} pts &bull; Exp: ${entry.bestExposure ?? 0}</span>
        `;
        listEl.appendChild(row);
      });

      const overallCat = root.Scoring.getExposureCategory(Math.round(totalExposure / 4));
      document.getElementById('victory-summary-stats').innerHTML = `
        <div class="result-cell"><span>Campaign Total Score</span><strong>${totalScore}</strong></div>
        <div class="result-cell"><span>Total Exposure</span><strong>${totalExposure}</strong></div>
        <div class="result-cell"><span>Overall Survival Rating</span><strong>${overallCat.label} (Rank ${lastRunSummary.rank})</strong></div>
        <div class="result-cell"><span>Total Campaign Time</span><strong>${totalTime}s</strong></div>
      `;

      this.showOverlay('victory');
    }
  }

  root.HUD = HUDController;
})((window.AvalancheRoute = window.AvalancheRoute || {}));
