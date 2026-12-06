(function (root) {
  'use strict';

  class GameController {
    constructor() {
      this.hud = new root.HUD();
      this.renderer = new root.Renderer(
        document.getElementById('game-canvas'),
        document.getElementById('menu-bg-canvas')
      );
      this.player = new root.Player();
      this.obstacles = new root.Obstacles();

      this.saveData = root.Storage.load();
      root.Audio.configure(this.saveData.settings);

      this.state = 'menu';
      this.currentLevelDef = null;
      this.map = null;
      this.score = 0;
      this.exposure = 0;
      this.elapsed = 0;
      this.timeRemaining = 0;
      this.avalancheFrontX = null;
      this.avalancheWarned = false;
      this.lastSummary = null;

      this.hoverTile = null;
      this.touchPreviewTile = null;
      this.bannerTimer = 0;
      this.lastFrameTime = 0;
      this.rafId = null;

      this._bindUI();
      this._bindGameInputs();
      this._refreshMenuAndSettings();
      this.renderer.resize();
    }

    start() {
      this.lastFrameTime = performance.now();
      const tick = (now) => {
        const dt = Math.min(0.05, Math.max(0, (now - this.lastFrameTime) / 1000));
        this.lastFrameTime = now;
        this._loop(dt);
        this.rafId = window.requestAnimationFrame(tick);
      };
      this.rafId = window.requestAnimationFrame(tick);
    }

    _loop(dt) {
      if (this.state !== 'playing' && this.state !== 'paused' && this.state !== 'level_start' && this.state !== 'completed' && this.state !== 'gameover' && this.state !== 'victory') {
        this.renderer.renderMenuBackground(dt);
        return;
      }

      if (this.state === 'playing') {
        this._updateGameplay(dt);
      }
      this.renderer.updateEffects(dt);
      this._renderGameplay(dt);
    }

    _refreshMenuAndSettings() {
      this.saveData = root.Storage.load();
      this.hud.renderMenuProgress(this.saveData);
      this.hud.syncSoundUI(this.saveData.settings);
      this.hud.renderLevelCards(this.saveData, (lvlId) => {
        root.Audio.play('click');
        this.loadLevel(lvlId);
      });
    }

    _bindUI() {
      const unlockAudio = () => root.Audio.unlock();
      window.addEventListener('pointerdown', unlockAudio, { once: true });
      window.addEventListener('keydown', unlockAudio, { once: true });
      window.addEventListener('resize', () => this.renderer.resize());

      // Main menu navigation
      document.getElementById('btn-start-game').addEventListener('click', () => {
        root.Audio.play('click');
        const target = Math.min(4, this.saveData.unlockedLevel || 1);
        this.loadLevel(target);
      });

      document.getElementById('btn-level-select').addEventListener('click', () => {
        root.Audio.play('click');
        this._refreshMenuAndSettings();
        this.state = 'levels';
        this.hud.showScreen('levels');
      });

      document.getElementById('btn-how-to-play').addEventListener('click', () => {
        root.Audio.play('click');
        this.state = 'howto';
        this.hud.showScreen('howto');
      });

      document.getElementById('btn-sound-settings').addEventListener('click', () => {
        root.Audio.play('click');
        this.hud.syncSoundUI(this.saveData.settings);
        this.state = 'settings';
        this.hud.showScreen('settings');
      });

      document.getElementById('btn-credits').addEventListener('click', () => {
        root.Audio.play('click');
        this.state = 'credits';
        this.hud.showScreen('credits');
      });

      document.querySelectorAll('[data-nav]').forEach((btn) => {
        btn.addEventListener('click', () => {
          root.Audio.play('click');
          const dest = btn.getAttribute('data-nav');
          if (dest === 'levels') this._refreshMenuAndSettings();
          this.state = dest;
          this.hud.showScreen(dest);
        });
      });

      // Sound settings inputs
      const sfxToggle = document.getElementById('opt-sfx-enabled');
      const musToggle = document.getElementById('opt-music-enabled');
      const volSlider = document.getElementById('opt-master-volume');

      const applySound = () => {
        const updated = root.Storage.updateSettings({
          sfxEnabled: sfxToggle.checked,
          musicEnabled: musToggle.checked,
          volume: Number(volSlider.value) / 100
        });
        this.saveData.settings = updated;
        root.Audio.configure(updated);
        this.hud.syncSoundUI(updated);
      };

      sfxToggle.addEventListener('change', applySound);
      musToggle.addEventListener('change', applySound);
      volSlider.addEventListener('input', applySound);

      document.getElementById('btn-test-sound').addEventListener('click', () => {
        root.Audio.play('pickup');
      });

      document.getElementById('btn-reset-progress').addEventListener('click', () => {
        root.Audio.play('click');
        this.saveData = root.Storage.resetAllProgress();
        this._refreshMenuAndSettings();
      });

      // Gameplay HUD buttons & Overlays
      document.getElementById('btn-hud-mute').addEventListener('click', () => {
        const cur = this.saveData.settings;
        const turnOn = !(cur.sfxEnabled || cur.musicEnabled);
        const updated = root.Storage.updateSettings({
          sfxEnabled: turnOn,
          musicEnabled: turnOn
        });
        this.saveData.settings = updated;
        root.Audio.configure(updated);
        this.hud.syncSoundUI(updated);
        if (turnOn) root.Audio.play('click');
      });

      document.getElementById('btn-hud-pause').addEventListener('click', () => {
        root.Audio.play('click');
        this.togglePause();
      });

      document.getElementById('btn-hud-restart').addEventListener('click', () => {
        root.Audio.play('click');
        if (this.currentLevelDef) this.loadLevel(this.currentLevelDef.id, true);
      });

      document.getElementById('btn-begin-level').addEventListener('click', () => {
        root.Audio.play('click');
        this.beginGameplay();
      });

      document.getElementById('btn-resume').addEventListener('click', () => {
        root.Audio.play('click');
        this.togglePause();
      });

      document.getElementById('btn-pause-restart').addEventListener('click', () => {
        root.Audio.play('click');
        if (this.currentLevelDef) this.loadLevel(this.currentLevelDef.id, true);
      });

      document.getElementById('btn-pause-menu').addEventListener('click', () => {
        root.Audio.play('click');
        this.returnToMenu();
      });

      document.getElementById('btn-next-level').addEventListener('click', () => {
        root.Audio.play('click');
        if (this.currentLevelDef.id < 4) {
          this.loadLevel(this.currentLevelDef.id + 1);
        } else {
          this.state = 'victory';
          root.Audio.play('victory');
          this.hud.showFinalVictoryOverlay(this.saveData, this.lastSummary);
        }
      });

      document.getElementById('btn-complete-replay').addEventListener('click', () => {
        root.Audio.play('click');
        this.loadLevel(this.currentLevelDef.id, true);
      });

      document.getElementById('btn-complete-menu').addEventListener('click', () => {
        root.Audio.play('click');
        this.returnToMenu();
      });

      document.getElementById('btn-gameover-retry').addEventListener('click', () => {
        root.Audio.play('click');
        this.loadLevel(this.currentLevelDef.id, true);
      });

      document.getElementById('btn-gameover-levels').addEventListener('click', () => {
        root.Audio.play('click');
        root.Audio.setStormIntensity(0);
        this._refreshMenuAndSettings();
        this.state = 'levels';
        this.hud.showScreen('levels');
      });

      document.getElementById('btn-gameover-menu').addEventListener('click', () => {
        root.Audio.play('click');
        this.returnToMenu();
      });

      document.getElementById('btn-victory-again').addEventListener('click', () => {
        root.Audio.play('click');
        this.loadLevel(1);
      });

      document.getElementById('btn-victory-menu').addEventListener('click', () => {
        root.Audio.play('click');
        this.returnToMenu();
      });

      document.getElementById('btn-scan-ability').addEventListener('click', () => {
        this.activateScan();
      });
    }

    _bindGameInputs() {
      const canvas = document.getElementById('game-canvas');

      canvas.addEventListener('mousemove', (e) => {
        if (this.state !== 'playing') return;
        const pos = this.renderer.screenToTile(e.clientX, e.clientY);
        if (this._inBounds(pos.col, pos.row)) {
          this.hoverTile = pos;
          this._updateInspectorForTile(pos.col, pos.row);
        } else {
          this.hoverTile = null;
          this.hud.updateInspector(null, false, true);
        }
      });

      canvas.addEventListener('mouseleave', () => {
        this.hoverTile = null;
        if (!this.player.aimDir) {
          this.hud.updateInspector(null, false, true);
        }
      });

      canvas.addEventListener('pointerdown', (e) => {
        if (this.state !== 'playing') return;
        const pos = this.renderer.screenToTile(e.clientX, e.clientY);
        if (!this._inBounds(pos.col, pos.row)) return;

        const isAdjacent = Math.abs(pos.col - this.player.col) + Math.abs(pos.row - this.player.row) === 1;
        if (e.pointerType === 'touch') {
          if (isAdjacent) {
            // Touch: first tap previews, second tap confirms move
            if (this.touchPreviewTile && this.touchPreviewTile.col === pos.col && this.touchPreviewTile.row === pos.row) {
              this.touchPreviewTile = null;
              this._tryMoveTo(pos.col, pos.row);
            } else {
              this.touchPreviewTile = pos;
              this.hoverTile = pos;
              this.player.aimDir = { dc: pos.col - this.player.col, dr: pos.row - this.player.row };
              root.Audio.play('select');
              this._updateInspectorForTile(pos.col, pos.row);
            }
          } else {
            this.hoverTile = pos;
            this._updateInspectorForTile(pos.col, pos.row);
          }
        } else {
          this.hoverTile = pos;
          if (isAdjacent) {
            this._tryMoveTo(pos.col, pos.row);
          } else {
            this._updateInspectorForTile(pos.col, pos.row);
          }
        }
      });

      // Touch D-Pad buttons
      const dirMap = {
        up: { dc: 0, dr: -1 },
        down: { dc: 0, dr: 1 },
        left: { dc: -1, dr: 0 },
        right: { dc: 1, dr: 0 }
      };

      document.querySelectorAll('.dpad-btn[data-dir]').forEach((btn) => {
        btn.addEventListener('click', () => {
          if (this.state !== 'playing') return;
          const d = dirMap[btn.getAttribute('data-dir')];
          if (d) this._handleDirectionalInput(d.dc, d.dr);
        });
      });

      document.getElementById('btn-touch-confirm').addEventListener('click', () => {
        if (this.state !== 'playing') return;
        this._confirmAimedMove();
      });

      // Keyboard controls
      window.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
          if (this.state === 'playing' || this.state === 'paused') {
            e.preventDefault();
            this.togglePause();
          }
          return;
        }

        if (this.state !== 'playing') return;

        switch (e.key) {
          case 'ArrowUp':
          case 'w':
          case 'W':
            e.preventDefault();
            this._handleDirectionalInput(0, -1);
            break;
          case 'ArrowDown':
          case 's':
          case 'S':
            e.preventDefault();
            this._handleDirectionalInput(0, 1);
            break;
          case 'ArrowLeft':
          case 'a':
          case 'A':
            e.preventDefault();
            this._handleDirectionalInput(-1, 0);
            break;
          case 'ArrowRight':
          case 'd':
          case 'D':
            e.preventDefault();
            this._handleDirectionalInput(1, 0);
            break;
          case ' ':
          case 'Enter':
            e.preventDefault();
            this._confirmAimedMove();
            break;
          case 'e':
          case 'E':
          case 'f':
          case 'F':
            e.preventDefault();
            this.activateScan();
            break;
          default:
            break;
        }
      });
    }

    _handleDirectionalInput(dc, dr) {
      const targetCol = this.player.col + dc;
      const targetRow = this.player.row + dr;
      if (!this._inBounds(targetCol, targetRow)) return;

      // Pressing same direction again confirms move; first press previews terrain!
      if (this.player.aimDir && this.player.aimDir.dc === dc && this.player.aimDir.dr === dr) {
        this._tryMoveTo(targetCol, targetRow);
      } else {
        this.player.aimDir = { dc, dr };
        this.hoverTile = { col: targetCol, row: targetRow };
        root.Audio.play('select');
        this._updateInspectorForTile(targetCol, targetRow);
      }
    }

    _confirmAimedMove() {
      const dir = this.player.aimDir || this.player.facing;
      if (!dir) return;
      const col = this.player.col + dir.dc;
      const row = this.player.row + dir.dr;
      if (this._inBounds(col, row)) {
        this._tryMoveTo(col, row);
      }
    }

    loadLevel(levelId, autoBegin) {
      const def = root.Levels.getLevel(levelId);
      this.currentLevelDef = def;
      this.map = root.Levels.parseGrid(def);
      this.player.reset(this.map.start.col, this.map.start.row, def.scanCharges);
      this.obstacles.initFromLevel(def);
      this.renderer.clearEffects();

      this.score = 0;
      this.exposure = 0;
      this.elapsed = 0;
      this.timeRemaining = def.timeLimit;
      this.avalancheFrontX = def.avalancheChase ? def.avalancheChase.startX : null;
      this.avalancheWarned = false;
      this.hoverTile = null;
      this.touchPreviewTile = null;
      this.bannerTimer = 0;

      root.Audio.setStormIntensity(def.stormVisibility > 0 ? (def.id === 3 ? 0.85 : 0.55) : 0.15);

      this.hud.showScreen('game');
      this.renderer.resize();
      this._revealAroundPlayer(def.stormVisibility);
      this._syncHUD();
      this.hud.updateInspector(null, false, true);
      this.hud.setBanner(def.tutorialHints && def.tutorialHints[0] ? def.tutorialHints[0] : '', false);

      if (autoBegin) {
        this.beginGameplay();
      } else {
        this.state = 'level_start';
        this.hud.showLevelStartOverlay(def);
      }
    }

    beginGameplay() {
      this.hud.hideAllOverlays();
      this.state = 'playing';
      this.bannerTimer = 6.5;
      this._syncHUD();
    }

    togglePause() {
      if (this.state === 'playing') {
        this.state = 'paused';
        this.hud.showOverlay('pause');
      } else if (this.state === 'paused') {
        this.hud.hideAllOverlays();
        this.state = 'playing';
      }
    }

    returnToMenu() {
      root.Audio.setStormIntensity(0);
      this.hud.hideAllOverlays();
      this._refreshMenuAndSettings();
      this.state = 'menu';
      this.hud.showScreen('menu');
    }

    activateScan() {
      if (this.state !== 'playing') return;
      if (this.player.scanCharges <= 0) {
        this.showTransientBanner('No Scan charges left! Collect Supply Packs or reach a Checkpoint.', true, 3.0);
        return;
      }

      this.player.scanCharges--;
      this.player.scanActiveTimer = 8.0;
      root.Audio.play('scan');
      this.renderer.addScanWave(this.player.col, this.player.row);
      this.renderer.addPopup(this.player.col, this.player.row - 0.3, 'SCAN ACTIVE', '#38bdf8');

      // Permanently reveal tiles inside scan radius
      for (let r = 0; r < this.map.rows; r++) {
        for (let c = 0; c < this.map.cols; c++) {
          if (Math.hypot(c - this.player.col, r - this.player.row) <= 4.3) {
            this.map.tiles[r][c].revealed = true;
          }
        }
      }

      this.showTransientBanner('Terrain Scanner deployed! Hazards within 4 tiles revealed.', false, 3.5);
      this._syncHUD();
    }

    showTransientBanner(text, isWarning, duration) {
      this.hud.setBanner(text, isWarning);
      this.bannerTimer = duration || 3.5;
    }

    _inBounds(col, row) {
      return col >= 0 && col < this.map.cols && row >= 0 && row < this.map.rows;
    }

    _isTileKnown(col, row) {
      const tile = this.map.tiles[row][col];
      if (tile.revealed) return true;
      const vis = this._currentVisibility();
      if (vis <= 0) return true;
      const dist = Math.hypot(col - this.player.col, row - this.player.row);
      return dist <= vis || (this.player.scanActiveTimer > 0 && dist <= 4.3);
    }

    _currentVisibility() {
      const base = this.currentLevelDef.stormVisibility;
      if (base <= 0) return 0;
      // Dynamic whiteout gusts in Level 3
      if (this.currentLevelDef.id === 3) {
        return base * (0.82 + 0.24 * Math.sin(this.elapsed * 0.45));
      }
      return base;
    }

    _revealAroundPlayer(radius) {
      if (radius <= 0) return;
      for (let r = 0; r < this.map.rows; r++) {
        for (let c = 0; c < this.map.cols; c++) {
          if (Math.hypot(c - this.player.col, r - this.player.row) <= radius) {
            this.map.tiles[r][c].revealed = true;
          }
        }
      }
    }

    _updateInspectorForTile(col, row) {
      if (!this._inBounds(col, row)) return;
      const tile = this.map.tiles[row][col];
      const isAdj = Math.abs(col - this.player.col) + Math.abs(row - this.player.row) === 1;
      const isKnown = this._isTileKnown(col, row);
      this.hud.updateInspector(tile, isAdj, isKnown);
    }

    _tryMoveTo(col, row) {
      if (!this._inBounds(col, row)) return;
      const dist = Math.abs(col - this.player.col) + Math.abs(row - this.player.row);
      if (dist !== 1) return;

      const tile = this.map.tiles[row][col];
      if (!root.Terrain.isPassable(tile.type)) {
        root.Audio.play('warning');
        this.renderer.addPopup(col, row, 'BLOCKED', '#94a3b8');
        return;
      }

      const wasVisited = tile.visited;
      tile.visited = true;
      tile.revealed = true;

      this.player.moveTo(col, row);
      root.Audio.play('move');

      const stepRes = root.Scoring.calculateStepResult(tile, wasVisited);
      this.score = Math.max(0, this.score + stepRes.scoreChange);
      this.exposure += stepRes.exposureChange;

      if (stepRes.hpDamage > 0) {
        this.player.hp = Math.max(0, this.player.hp - stepRes.hpDamage);
        root.Audio.play('warning');
        this.renderer.triggerShake(5, 0.2);
        this.renderer.addBurst(col, row, '#ef4444', 12);
        this.renderer.addPopup(col, row - 0.15, `-${stepRes.hpDamage} HP`, '#f87171');
      } else if (!wasVisited && stepRes.scoreChange > 0) {
        this.renderer.addPopup(col, row - 0.15, `+${stepRes.scoreChange}`, '#4ade80');
      }

      if (stepRes.exposureChange > 0) {
        this.renderer.addPopup(col, row + 0.22, `+${stepRes.exposureChange} EXP`, stepRes.exposureChange >= 50 ? '#fb923c' : '#bae6fd');
      }

      // Stamina / Warmth drain on Levels 3 & 4
      if (this.currentLevelDef.useStamina) {
        if (this.player.stamina <= 0 && stepRes.staminaCost > 0) {
          this.player.hp = Math.max(0, this.player.hp - 8);
          this.renderer.addPopup(col, row - 0.4, 'FROSTBITE -8 HP', '#f87171');
        }
        this.player.stamina = Math.max(0, this.player.stamina - stepRes.staminaCost);
      }

      // Checkpoint restore
      if (tile.type === 'checkpoint' && !wasVisited) {
        root.Audio.play('checkpoint');
        this.player.stamina = Math.min(100, this.player.stamina + 45);
        this.player.hp = Math.min(100, this.player.hp + 15);
        if (this.currentLevelDef.scanCharges > 0) {
          this.player.scanCharges += 1;
        }
        this.renderer.addBurst(col, row, '#2dd4bf', 16);
        this.showTransientBanner('Checkpoint reached! +15 HP, Warmth restored, +1 Scan.', false, 3.2);
      }

      // Collectible Supply Pack
      const supply = this.obstacles.collectSupplyAt(col, row);
      if (supply) {
        root.Audio.play('pickup');
        this.score += 150;
        this.exposure = Math.max(0, this.exposure - 10);
        if (this.currentLevelDef.useStamina) {
          this.player.stamina = Math.min(100, this.player.stamina + 35);
        }
        if (this.currentLevelDef.scanCharges > 0) {
          this.player.scanCharges += 1;
        }
        this.renderer.addBurst(col, row, '#38bdf8', 16);
        this.renderer.addPopup(col, row - 0.35, '+150 SUPPLY!', '#38bdf8');
      }

      // Reveal around new position & warn if critical tile adjacent in storm
      const vis = this._currentVisibility();
      if (vis > 0) {
        this._revealAroundPlayer(vis);
        const adjacentCrit = this._hasHiddenAdjacentAvalanche();
        if (adjacentCrit) {
          this.showTransientBanner('⚠ Unstable fracture detected next to you — Scan before stepping!', true, 3.0);
        }
      }

      // Training hints progression in Level 1
      if (this.currentLevelDef.id === 1 && this.player.col >= 4 && this.player.col <= 5) {
        this.showTransientBanner(this.currentLevelDef.tutorialHints[2], false, 4.0);
      }

      this._syncHUD();
      this.hud.updateInspector(null, false, true);

      // Check win or defeat immediately after step
      if (this.player.hp <= 0) {
        this._triggerGameOver('Severe avalanche trauma overwhelmed your survival status.');
        return;
      }

      if (tile.type === 'goal') {
        this._triggerLevelComplete();
      }
    }

    _hasHiddenAdjacentAvalanche() {
      const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
      for (let i = 0; i < dirs.length; i++) {
        const c = this.player.col + dirs[i][0];
        const r = this.player.row + dirs[i][1];
        if (this._inBounds(c, r)) {
          const t = this.map.tiles[r][c];
          if (t.type === 'avalanche' && !this._isTileKnown(c, r)) {
            return true;
          }
        }
      }
      return false;
    }

    _updateGameplay(dt) {
      this.elapsed += dt;

      if (this.bannerTimer > 0) {
        this.bannerTimer -= dt;
        if (this.bannerTimer <= 0) {
          this.hud.setBanner('', false);
        }
      }

      // Timer countdown (Levels 2, 3, 4)
      if (this.currentLevelDef.timeLimit > 0) {
        this.timeRemaining = Math.max(0, this.timeRemaining - dt);
        if (this.timeRemaining <= 0) {
          this._triggerGameOver('Time ran out before reaching the safe destination!');
          return;
        }
      }

      // Warmth passive recovery on safe/checkpoint tiles in Levels 3 & 4
      if (this.currentLevelDef.useStamina) {
        const curTile = this.map.tiles[this.player.row][this.player.col];
        if (curTile.type === 'safe' || curTile.type === 'checkpoint' || curTile.type === 'start') {
          this.player.stamina = Math.min(100, this.player.stamina + dt * 3.8);
        }
      }

      // Level 4 Dynamic Avalanche Chase
      if (this.currentLevelDef.avalancheChase) {
        const cfg = this.currentLevelDef.avalancheChase;
        if (this.elapsed >= cfg.graceSeconds) {
          if (!this.avalancheWarned) {
            this.avalancheWarned = true;
            root.Audio.play('warning');
            this.showTransientBanner('AVALANCHE SURGING! Keep heading east!', true, 4.0);
          }
          const spd = this.avalancheFrontX > 8 ? cfg.accelSpeed : cfg.baseSpeed;
          this.avalancheFrontX += spd * dt;
        }
      }

      this.player.update(dt);
      this.obstacles.update(dt);

      // Collision checks
      const hits = root.Collision.checkCollisions(this.player, this.obstacles, this.avalancheFrontX);
      if (hits.length > 0) {
        const hit = hits[0];
        if (hit.fatal) {
          this.renderer.triggerShake(12, 0.45);
          this._triggerGameOver(hit.message);
          return;
        }

        this.player.invulnTimer = 1.2;
        this.player.hp = Math.max(0, this.player.hp - hit.hpDamage);
        this.exposure += hit.exposureAdd;
        this.score = Math.max(0, this.score - 50);

        root.Audio.play('collision');
        this.renderer.triggerShake(8, 0.28);
        this.renderer.addBurst(this.player.col, this.player.row, '#f87171', 18);
        this.renderer.addPopup(this.player.col, this.player.row - 0.25, `-${hit.hpDamage} HP`, '#ef4444');
        this.showTransientBanner(hit.message, true, 2.8);

        if (this.player.hp <= 0) {
          this._triggerGameOver('Critical hazard collisions depleted your survival HP.');
          return;
        }
      }

      this._syncHUD();
    }

    _syncHUD() {
      const totalSpan = Math.max(1, Math.abs(this.map.goal.col - this.map.start.col) + Math.abs(this.map.goal.row - this.map.start.row));
      const remDist = Math.abs(this.map.goal.col - this.player.col) + Math.abs(this.map.goal.row - this.player.row);
      const progressPct = Math.max(0, Math.min(100, ((totalSpan - remDist) / totalSpan) * 100));

      this.hud.updateGameHUD({
        levelDef: this.currentLevelDef,
        score: this.score,
        exposure: this.exposure,
        timeRemaining: this.timeRemaining,
        hp: this.player.hp,
        stamina: this.player.stamina,
        progressPct,
        scanCharges: this.player.scanCharges
      });
    }

    _renderGameplay(dt) {
      const adjSet = new Set();
      const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
      for (let i = 0; i < dirs.length; i++) {
        const c = this.player.col + dirs[i][0];
        const r = this.player.row + dirs[i][1];
        if (this._inBounds(c, r) && root.Terrain.isPassable(this.map.tiles[r][c].type)) {
          adjSet.add(c + ',' + r);
        }
      }

      this.renderer.renderGame({
        levelDef: this.currentLevelDef,
        map: this.map,
        player: this.player,
        obstacleMgr: this.obstacles,
        hoverTile: this.hoverTile,
        adjacentSet: adjSet,
        avalancheFrontX: this.avalancheFrontX,
        stormVisibility: this._currentVisibility(),
        dt
      });
    }

    _triggerLevelComplete() {
      this.state = 'completed';
      root.Audio.play('levelComplete');
      this.renderer.addBurst(this.player.col, this.player.row, '#4ade80', 26);

      const summary = root.Scoring.calculateCompletionSummary({
        score: this.score,
        exposure: this.exposure,
        timeRemaining: this.timeRemaining,
        elapsed: this.elapsed,
        hp: this.player.hp
      }, this.currentLevelDef);

      this.lastSummary = summary;
      this.saveData = root.Storage.recordLevelCompletion(this.currentLevelDef.id, {
        score: summary.finalScore,
        exposure: summary.exposure,
        elapsed: summary.elapsed
      });

      this.hud.showCompleteOverlay(this.currentLevelDef, summary);
    }

    _triggerGameOver(reason) {
      this.state = 'gameover';
      root.Audio.play('gameOver');
      this.hud.showGameOverOverlay(reason, {
        score: this.score,
        exposure: this.exposure
      });
    }
  }

  root.GameController = GameController;
})((window.AvalancheRoute = window.AvalancheRoute || {}));
