(function (root) {
  'use strict';

  class Renderer {
    constructor(gameCanvas, menuCanvas) {
      this.canvas = gameCanvas;
      this.ctx = gameCanvas.getContext('2d');
      this.menuCanvas = menuCanvas;
      this.menuCtx = menuCanvas ? menuCanvas.getContext('2d') : null;

      this.snowflakes = [];
      this.menuSnow = [];
      this.particles = [];
      this.popups = [];
      this.scanWaves = [];

      this.camX = 0;
      this.camY = 0;
      this.tileSize = 52;
      this.boardOffsetX = 0;
      this.boardOffsetY = 0;
      this.shakeTimer = 0;
      this.shakeIntensity = 0;
      this.time = 0;

      this._initSnow(this.menuSnow, 95);
      this._initSnow(this.snowflakes, 130);
    }

    _initSnow(arr, count) {
      arr.length = 0;
      for (let i = 0; i < count; i++) {
        arr.push({
          x: Math.random(),
          y: Math.random(),
          r: 1.2 + Math.random() * 2.8,
          speed: 0.05 + Math.random() * 0.14,
          drift: (Math.random() - 0.5) * 0.04,
          alpha: 0.35 + Math.random() * 0.55
        });
      }
    }

    resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      if (this.menuCanvas) {
        this.menuCanvas.width = Math.floor(window.innerWidth * dpr);
        this.menuCanvas.height = Math.floor(window.innerHeight * dpr);
        this.menuCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      }

      const stage = this.canvas.parentElement;
      if (stage) {
        const w = stage.clientWidth || window.innerWidth;
        const h = stage.clientHeight || window.innerHeight - 100;
        this.canvas.width = Math.floor(w * dpr);
        this.canvas.height = Math.floor(h * dpr);
        this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      }
    }

    triggerShake(intensity, duration) {
      this.shakeIntensity = Math.max(this.shakeIntensity, intensity || 6);
      this.shakeTimer = Math.max(this.shakeTimer, duration || 0.25);
    }

    addPopup(col, row, text, color) {
      this.popups.push({
        x: col,
        y: row,
        text,
        color: color || '#ffffff',
        life: 1.15,
        maxLife: 1.15
      });
    }

    addBurst(col, row, color, count) {
      const n = count || 14;
      for (let i = 0; i < n; i++) {
        const ang = (Math.PI * 2 * i) / n + Math.random() * 0.3;
        const spd = 1.2 + Math.random() * 2.8;
        this.particles.push({
          x: col + 0.5,
          y: row + 0.5,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          r: 2 + Math.random() * 3.5,
          color: color || '#ffffff',
          life: 0.55 + Math.random() * 0.35,
          maxLife: 0.9
        });
      }
    }

    addScanWave(col, row) {
      this.scanWaves.push({
        x: col + 0.5,
        y: row + 0.5,
        radius: 0.2,
        maxRadius: 4.3,
        life: 0.85,
        maxLife: 0.85
      });
    }

    clearEffects() {
      this.particles.length = 0;
      this.popups.length = 0;
      this.scanWaves.length = 0;
      this.shakeTimer = 0;
      this.shakeIntensity = 0;
    }

    updateEffects(dt) {
      this.time += dt;
      if (this.shakeTimer > 0) {
        this.shakeTimer = Math.max(0, this.shakeTimer - dt);
      }

      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.life -= dt;
        if (p.life <= 0) this.particles.splice(i, 1);
      }

      for (let i = this.popups.length - 1; i >= 0; i--) {
        const pop = this.popups[i];
        pop.y -= dt * 0.75;
        pop.life -= dt;
        if (pop.life <= 0) this.popups.splice(i, 1);
      }

      for (let i = this.scanWaves.length - 1; i >= 0; i--) {
        const w = this.scanWaves[i];
        w.life -= dt;
        const prog = 1 - w.life / w.maxLife;
        w.radius = 0.2 + prog * w.maxRadius;
        if (w.life <= 0) this.scanWaves.splice(i, 1);
      }
    }

    renderMenuBackground(dt) {
      if (!this.menuCtx) return;
      const ctx = this.menuCtx;
      const w = window.innerWidth;
      const h = window.innerHeight;

      const sky = ctx.createLinearGradient(0, 0, 0, h);
      sky.addColorStop(0, '#050e1d');
      sky.addColorStop(0.55, '#0f2847');
      sky.addColorStop(1, '#1e4675');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, w, h);

      // Subtle aurora band
      const aurora = ctx.createLinearGradient(0, h * 0.12, w, h * 0.45);
      aurora.addColorStop(0, 'rgba(56, 189, 248, 0.04)');
      aurora.addColorStop(0.5, 'rgba(45, 212, 191, 0.12)');
      aurora.addColorStop(1, 'rgba(59, 130, 246, 0.04)');
      ctx.fillStyle = aurora;
      ctx.fillRect(0, h * 0.08, w, h * 0.42);

      // Distant mountain peaks
      this._drawMountainLayer(ctx, w, h, 0.62, '#10243e', 5);
      this._drawMountainLayer(ctx, w, h, 0.76, '#0b192d', 4);

      // Drifting snowflakes
      ctx.save();
      for (let i = 0; i < this.menuSnow.length; i++) {
        const f = this.menuSnow[i];
        f.y += f.speed * dt;
        f.x += f.drift * dt;
        if (f.y > 1.02) {
          f.y = -0.02;
          f.x = Math.random();
        }
        if (f.x < -0.02) f.x = 1.02;
        if (f.x > 1.02) f.x = -0.02;

        ctx.fillStyle = `rgba(224, 242, 254, ${f.alpha})`;
        ctx.beginPath();
        ctx.arc(f.x * w, f.y * h, f.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    _drawMountainLayer(ctx, w, h, baseRatio, color, peaks) {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(0, h);
      const step = w / peaks;
      for (let i = 0; i <= peaks; i++) {
        const x = i * step;
        const peakH = h * (baseRatio - (i % 2 === 0 ? 0.16 : 0.06));
        ctx.lineTo(x, peakH);
      }
      ctx.lineTo(w, h);
      ctx.closePath();
      ctx.fill();
    }

    computeViewport(map, player, viewW, viewH) {
      const padX = 24;
      const padY = 26;
      const availW = Math.max(200, viewW - padX * 2);
      const availH = Math.max(180, viewH - padY * 2);

      // Fit cleanly on desktop, keep minimum comfortable tile size on mobile with camera follow
      const fitTile = Math.floor(Math.min(availW / map.cols, availH / map.rows));
      const minTile = viewW < 640 ? 40 : 44;
      this.tileSize = Math.max(minTile, Math.min(72, fitTile));

      const boardW = map.cols * this.tileSize;
      const boardH = map.rows * this.tileSize;

      let targetCamX = 0;
      let targetCamY = 0;

      if (boardW > availW) {
        const px = (player.renderX + 0.5) * this.tileSize;
        targetCamX = Math.max(0, Math.min(boardW - availW, px - availW / 2));
        this.boardOffsetX = padX - targetCamX;
      } else {
        this.boardOffsetX = Math.floor((viewW - boardW) / 2);
      }

      if (boardH > availH) {
        const py = (player.renderY + 0.5) * this.tileSize;
        targetCamY = Math.max(0, Math.min(boardH - availH, py - availH / 2));
        this.boardOffsetY = padY - targetCamY;
      } else {
        this.boardOffsetY = Math.floor((viewH - boardH) / 2);
      }
    }

    screenToTile(clientX, clientY) {
      const rect = this.canvas.getBoundingClientRect();
      const x = clientX - rect.left;
      const y = clientY - rect.top;
      const col = Math.floor((x - this.boardOffsetX) / this.tileSize);
      const row = Math.floor((y - this.boardOffsetY) / this.tileSize);
      return { col, row };
    }

    renderGame(ctxState) {
      const {
        levelDef,
        map,
        player,
        obstacleMgr,
        hoverTile,
        adjacentSet,
        avalancheFrontX,
        stormVisibility,
        dt
      } = ctxState;

      const ctx = this.ctx;
      const stage = this.canvas.parentElement;
      const viewW = stage ? stage.clientWidth : this.canvas.width;
      const viewH = stage ? stage.clientHeight : this.canvas.height;

      this.computeViewport(map, player, viewW, viewH);

      // 1. Sky backdrop
      const sky = ctx.createLinearGradient(0, 0, 0, viewH);
      const pal = levelDef.skyPalette || ['#0d2547', '#1e4e79', '#6fb1d8'];
      sky.addColorStop(0, pal[0]);
      sky.addColorStop(0.55, pal[1]);
      sky.addColorStop(1, pal[2]);
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, viewW, viewH);

      // Subtle distant mountain silhouette
      this._drawMountainLayer(ctx, viewW, viewH, 0.85, 'rgba(6, 18, 36, 0.35)', 6);

      ctx.save();
      if (this.shakeTimer > 0) {
        const sx = (Math.random() - 0.5) * this.shakeIntensity;
        const sy = (Math.random() - 0.5) * this.shakeIntensity;
        ctx.translate(sx, sy);
      }

      const ts = this.tileSize;
      const ox = this.boardOffsetX;
      const oy = this.boardOffsetY;

      // Board frame shadow
      ctx.fillStyle = 'rgba(2, 8, 23, 0.55)';
      this._roundRect(ctx, ox - 8, oy - 8, map.cols * ts + 16, map.rows * ts + 16, 14);
      ctx.fill();

      // 2. Render Tiles
      for (let r = 0; r < map.rows; r++) {
        for (let c = 0; c < map.cols; c++) {
          const tile = map.tiles[r][c];
          const x = ox + c * ts;
          const y = oy + r * ts;
          const pulse = obstacleMgr.getPulseAt(c, r);

          const distToPlayer = Math.hypot(c - player.col, r - player.row);
          const inCurrentVision = stormVisibility <= 0 || distToPlayer <= stormVisibility || player.scanActiveTimer > 0 && distToPlayer <= 4.3;
          const isKnown = tile.revealed || inCurrentVision;

          this._drawTile(ctx, tile, x, y, ts, isKnown, inCurrentVision, pulse);

          // Proximity tremor cue if adjacent tile is critical avalanche while hidden in storm
          if (!isKnown && tile.type === 'avalanche' && Math.abs(c - player.col) + Math.abs(r - player.row) === 1) {
            const flash = 0.35 + 0.35 * Math.sin(this.time * 8);
            ctx.strokeStyle = `rgba(239, 68, 68, ${flash})`;
            ctx.lineWidth = 2.5;
            ctx.strokeRect(x + 3, y + 3, ts - 6, ts - 6);
          }

          // Adjacent reachable highlight
          const key = c + ',' + r;
          if (adjacentSet.has(key)) {
            const pulseAlpha = 0.45 + 0.3 * Math.sin(this.time * 5);
            ctx.strokeStyle = `rgba(56, 189, 248, ${pulseAlpha})`;
            ctx.lineWidth = 2;
            ctx.strokeRect(x + 2, y + 2, ts - 4, ts - 4);
          }
        }
      }

      // 3. Breadcrumb path history
      if (player.pathHistory.length > 1) {
        ctx.save();
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.55)';
        ctx.lineWidth = Math.max(2.5, ts * 0.07);
        ctx.setLineDash([4, 5]);
        ctx.beginPath();
        for (let i = 0; i < player.pathHistory.length; i++) {
          const pt = player.pathHistory[i];
          const px = ox + (pt.col + 0.5) * ts;
          const py = oy + (pt.row + 0.5) * ts;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();
        ctx.restore();
      }

      // 4. Supply Pickups
      for (let i = 0; i < obstacleMgr.supplies.length; i++) {
        const sup = obstacleMgr.supplies[i];
        if (sup.collected) continue;
        const sx = ox + (sup.col + 0.5) * ts;
        const sy = oy + (sup.row + 0.5) * ts + Math.sin(this.time * 4 + i) * 2.5;
        this._drawSupply(ctx, sx, sy, ts, sup.kind);
      }

      // 5. Moving Blockers & Chute Tracks
      for (let i = 0; i < obstacleMgr.movers.length; i++) {
        const m = obstacleMgr.movers[i];
        ctx.save();
        ctx.strokeStyle = 'rgba(248, 113, 113, 0.38)';
        ctx.lineWidth = 2;
        ctx.setLineDash([5, 5]);
        ctx.beginPath();
        ctx.moveTo(ox + (m.c1 + 0.5) * ts, oy + (m.r1 + 0.5) * ts);
        ctx.lineTo(ox + (m.c2 + 0.5) * ts, oy + (m.r2 + 0.5) * ts);
        ctx.stroke();
        ctx.restore();

        const mx = ox + (m.x + 0.5) * ts;
        const my = oy + (m.y + 0.5) * ts;
        this._drawSnowBoulder(ctx, mx, my, ts * m.radius);
      }

      // 6. Falling Ice Hazards
      for (let i = 0; i < obstacleMgr.fallingIce.length; i++) {
        const f = obstacleMgr.fallingIce[i];
        if (f.state === 'idle') continue;
        const fx = ox + (f.col + 0.5) * ts;
        const fy = oy + (f.row + 0.5) * ts;
        this._drawFallingIce(ctx, fx, fy, ts, f);
      }

      // 7. Selection / Hover / Aimed Tile Reticle
      let targetTile = hoverTile;
      if (!targetTile && player.aimDir) {
        targetTile = {
          col: player.col + player.aimDir.dc,
          row: player.row + player.aimDir.dr
        };
      }
      if (targetTile && targetTile.col >= 0 && targetTile.col < map.cols && targetTile.row >= 0 && targetTile.row < map.rows) {
        const tx = ox + targetTile.col * ts;
        const ty = oy + targetTile.row * ts;
        const isAdj = adjacentSet.has(targetTile.col + ',' + targetTile.row);
        ctx.save();
        ctx.strokeStyle = isAdj ? '#facc15' : 'rgba(255,255,255,0.45)';
        ctx.lineWidth = isAdj ? 3 : 1.5;
        ctx.strokeRect(tx + 2, ty + 2, ts - 4, ts - 4);
        ctx.restore();
      }

      // 8. Scan Radar Waves
      for (let i = 0; i < this.scanWaves.length; i++) {
        const w = this.scanWaves[i];
        const alpha = w.life / w.maxLife;
        ctx.save();
        ctx.strokeStyle = `rgba(34, 211, 238, ${alpha * 0.9})`;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(ox + w.x * ts, oy + w.y * ts, w.radius * ts, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // 9. Player Character
      this._drawPlayer(ctx, player, ox, oy, ts, stormVisibility > 0);

      // 10. Dynamic Avalanche Wall (Level 4)
      if (typeof avalancheFrontX === 'number') {
        this._drawAvalancheWall(ctx, avalancheFrontX, ox, oy, ts, map.cols, map.rows);
      }

      // 11. Particles & Popups
      for (let i = 0; i < this.particles.length; i++) {
        const p = this.particles[i];
        ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(ox + p.x * ts, oy + p.y * ts, p.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      ctx.font = 'bold 13px "Segoe UI", sans-serif';
      ctx.textAlign = 'center';
      for (let i = 0; i < this.popups.length; i++) {
        const pop = this.popups[i];
        ctx.globalAlpha = Math.max(0, pop.life / pop.maxLife);
        ctx.fillStyle = 'rgba(2, 6, 23, 0.75)';
        ctx.fillText(pop.text, ox + (pop.x + 0.5) * ts + 1, oy + (pop.y + 0.1) * ts + 1);
        ctx.fillStyle = pop.color;
        ctx.fillText(pop.text, ox + (pop.x + 0.5) * ts, oy + (pop.y + 0.1) * ts);
      }
      ctx.globalAlpha = 1;

      ctx.restore(); // end shake

      // 12. Atmospheric Snowfall / Blizzard Overlay
      this._renderGameplaySnow(ctx, viewW, viewH, stormVisibility > 0 ? 1 : 0, dt);
    }

    _drawTile(ctx, tile, x, y, ts, isKnown, inCurrentVision, pulse) {
      const info = root.Terrain.getTerrain(tile.type);

      // Base tile background
      if (!isKnown && info.passable && tile.type !== 'bridge') {
        // Shrouded unknown terrain in blizzard
        ctx.fillStyle = '#3b526b';
        ctx.fillRect(x, y, ts, ts);
        ctx.strokeStyle = 'rgba(148, 197, 255, 0.16)';
        ctx.strokeRect(x + 0.5, y + 0.5, ts - 1, ts - 1);
        ctx.fillStyle = 'rgba(226, 232, 240, 0.35)';
        ctx.font = `bold ${Math.max(12, Math.floor(ts * 0.3))}px sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('?', x + ts / 2, y + ts / 2);
        return;
      }

      // Draw known tile
      ctx.fillStyle = info.fill;
      ctx.fillRect(x, y, ts, ts);
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.18)';
      ctx.lineWidth = 1;
      ctx.strokeRect(x + 0.5, y + 0.5, ts - 1, ts - 1);

      // Terrain specific artwork
      switch (tile.type) {
        case 'safe':
          ctx.fillStyle = 'rgba(34, 197, 94, 0.16)';
          ctx.fillRect(x + 3, y + 3, ts - 6, ts - 6);
          ctx.fillStyle = '#16a34a';
          ctx.beginPath();
          ctx.arc(x + ts * 0.22, y + ts * 0.24, Math.max(2, ts * 0.06), 0, Math.PI * 2);
          ctx.fill();
          break;

        case 'moderate':
          ctx.strokeStyle = 'rgba(217, 119, 6, 0.42)';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(x + ts * 0.18, y + ts * 0.72);
          ctx.quadraticCurveTo(x + ts * 0.5, y + ts * 0.55, x + ts * 0.82, y + ts * 0.68);
          ctx.stroke();
          ctx.fillStyle = '#d97706';
          ctx.beginPath();
          ctx.arc(x + ts * 0.22, y + ts * 0.24, Math.max(2.5, ts * 0.07), 0, Math.PI * 2);
          ctx.fill();
          break;

        case 'dangerous':
          ctx.strokeStyle = 'rgba(234, 88, 12, 0.55)';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(x + ts * 0.15, y + ts * 0.2);
          ctx.lineTo(x + ts * 0.85, y + ts * 0.82);
          ctx.moveTo(x + ts * 0.45, y + ts * 0.15);
          ctx.lineTo(x + ts * 0.85, y + ts * 0.52);
          ctx.stroke();
          this._drawWarningBadge(ctx, x + ts * 0.78, y + ts * 0.24, ts * 0.14, '#ea580c', '!');
          break;

        case 'avalanche': {
          const glow = 0.2 + 0.18 * Math.sin(this.time * 6 + tile.col);
          ctx.fillStyle = `rgba(239, 68, 68, ${glow})`;
          ctx.fillRect(x, y, ts, ts);
          ctx.strokeStyle = '#dc2626';
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.moveTo(x + ts * 0.16, y + ts * 0.78);
          ctx.lineTo(x + ts * 0.52, y + ts * 0.28);
          ctx.lineTo(x + ts * 0.84, y + ts * 0.74);
          ctx.stroke();
          this._drawWarningBadge(ctx, x + ts * 0.78, y + ts * 0.24, ts * 0.15, '#dc2626', '✕');
          break;
        }

        case 'river': {
          const wave = Math.sin(this.time * 2.5 + tile.row) * 2;
          ctx.fillStyle = '#0369a1';
          ctx.fillRect(x, y, ts, ts);
          ctx.strokeStyle = 'rgba(186, 230, 253, 0.55)';
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.moveTo(x + ts * 0.2, y + ts * 0.3 + wave);
          ctx.lineTo(x + ts * 0.8, y + ts * 0.35 + wave);
          ctx.moveTo(x + ts * 0.15, y + ts * 0.7 - wave);
          ctx.lineTo(x + ts * 0.75, y + ts * 0.65 - wave);
          ctx.stroke();
          break;
        }

        case 'bridge':
          ctx.fillStyle = '#0369a1';
          ctx.fillRect(x, y, ts, ts);
          ctx.fillStyle = '#92400e';
          ctx.fillRect(x + 2, y + ts * 0.16, ts - 4, ts * 0.68);
          ctx.strokeStyle = '#fef3c7';
          ctx.lineWidth = 1.5;
          for (let p = 1; p <= 4; p++) {
            const px = x + (ts * p) / 5;
            ctx.beginPath();
            ctx.moveTo(px, y + ts * 0.18);
            ctx.lineTo(px, y + ts * 0.82);
            ctx.stroke();
          }
          break;

        case 'mountain':
          ctx.fillStyle = '#1e293b';
          ctx.fillRect(x, y, ts, ts);
          ctx.fillStyle = '#475569';
          ctx.beginPath();
          ctx.moveTo(x + ts * 0.1, y + ts * 0.88);
          ctx.lineTo(x + ts * 0.5, y + ts * 0.14);
          ctx.lineTo(x + ts * 0.9, y + ts * 0.88);
          ctx.closePath();
          ctx.fill();
          // Snow cap
          ctx.fillStyle = '#f8fafc';
          ctx.beginPath();
          ctx.moveTo(x + ts * 0.5, y + ts * 0.14);
          ctx.lineTo(x + ts * 0.34, y + ts * 0.42);
          ctx.lineTo(x + ts * 0.5, y + ts * 0.36);
          ctx.lineTo(x + ts * 0.66, y + ts * 0.42);
          ctx.closePath();
          ctx.fill();
          break;

        case 'tree':
          ctx.fillStyle = '#cbd5e1';
          ctx.fillRect(x, y, ts, ts);
          ctx.fillStyle = '#14532d';
          ctx.beginPath();
          ctx.moveTo(x + ts * 0.5, y + ts * 0.14);
          ctx.lineTo(x + ts * 0.18, y + ts * 0.78);
          ctx.lineTo(x + ts * 0.82, y + ts * 0.78);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.moveTo(x + ts * 0.5, y + ts * 0.14);
          ctx.lineTo(x + ts * 0.35, y + ts * 0.4);
          ctx.lineTo(x + ts * 0.65, y + ts * 0.4);
          ctx.closePath();
          ctx.fill();
          break;

        case 'checkpoint':
          ctx.fillStyle = '#0d9488';
          ctx.beginPath();
          ctx.moveTo(x + ts * 0.2, y + ts * 0.76);
          ctx.lineTo(x + ts * 0.5, y + ts * 0.24);
          ctx.lineTo(x + ts * 0.8, y + ts * 0.76);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = '#fef08a';
          ctx.beginPath();
          ctx.arc(x + ts * 0.5, y + ts * 0.62, ts * 0.09, 0, Math.PI * 2);
          ctx.fill();
          break;

        case 'start':
          ctx.fillStyle = '#0284c7';
          ctx.fillRect(x + ts * 0.2, y + ts * 0.25, ts * 0.6, ts * 0.5);
          ctx.fillStyle = '#ffffff';
          ctx.font = `bold ${Math.max(9, Math.floor(ts * 0.21))}px sans-serif`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('BASE', x + ts / 2, y + ts / 2);
          break;

        case 'goal': {
          const pulseR = ts * (0.28 + 0.05 * Math.sin(this.time * 4));
          ctx.fillStyle = 'rgba(22, 163, 74, 0.25)';
          ctx.beginPath();
          ctx.arc(x + ts / 2, y + ts / 2, pulseR * 1.3, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#15803d';
          ctx.beginPath();
          ctx.arc(x + ts / 2, y + ts / 2, ts * 0.28, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#ffffff';
          ctx.font = `bold ${Math.max(10, Math.floor(ts * 0.28))}px sans-serif`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('⚑', x + ts / 2, y + ts / 2);
          break;
        }
        default:
          break;
      }

      // Dynamic pulse zone overlay
      if (pulse && pulse.state !== 'calm') {
        const isWarn = pulse.state === 'warning';
        const alpha = isWarn ? 0.35 + 0.2 * Math.sin(this.time * 10) : 0.62;
        ctx.fillStyle = isWarn ? `rgba(245, 158, 11, ${alpha})` : `rgba(220, 38, 38, ${alpha})`;
        ctx.fillRect(x + 2, y + 2, ts - 4, ts - 4);
      }

      // Subtle storm fog dim when outside live vision (but previously scanned)
      if (!inCurrentVision && info.passable) {
        ctx.fillStyle = 'rgba(15, 23, 42, 0.28)';
        ctx.fillRect(x, y, ts, ts);
      }
    }

    _drawWarningBadge(ctx, cx, cy, r, color, label) {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(cx, cy, Math.max(6, r), 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.font = `bold ${Math.max(9, Math.floor(r * 1.4))}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, cx, cy + 0.5);
    }

    _drawSupply(ctx, x, y, ts, kind) {
      const r = ts * 0.2;
      ctx.fillStyle = kind === 'flare' ? '#facc15' : '#06b6d4';
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = '#0f172a';
      ctx.font = `bold ${Math.max(10, Math.floor(ts * 0.22))}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(kind === 'flare' ? '★' : '+', x, y + 0.5);
    }

    _drawSnowBoulder(ctx, x, y, r) {
      ctx.save();
      ctx.fillStyle = 'rgba(2, 8, 23, 0.35)';
      ctx.beginPath();
      ctx.arc(x + 2, y + 4, r, 0, Math.PI * 2);
      ctx.fill();

      const grad = ctx.createRadialGradient(x - r * 0.3, y - r * 0.3, r * 0.15, x, y, r);
      grad.addColorStop(0, '#ffffff');
      grad.addColorStop(0.7, '#bae6fd');
      grad.addColorStop(1, '#38bdf8');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();
    }

    _drawFallingIce(ctx, x, y, ts, f) {
      ctx.save();
      if (f.state === 'warning') {
        const pulse = 0.5 + 0.4 * Math.sin(this.time * 14);
        ctx.strokeStyle = `rgba(245, 158, 11, ${pulse})`;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(x, y, ts * 0.34, 0, Math.PI * 2);
        ctx.stroke();
      } else if (f.state === 'impact') {
        ctx.fillStyle = 'rgba(125, 211, 252, 0.85)';
        ctx.beginPath();
        ctx.moveTo(x, y - ts * 0.34);
        ctx.lineTo(x + ts * 0.28, y + ts * 0.28);
        ctx.lineTo(x - ts * 0.28, y + ts * 0.28);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#ef4444';
        ctx.lineWidth = 2;
        ctx.stroke();
      }
      ctx.restore();
    }

    _drawPlayer(ctx, player, ox, oy, ts, hasHeadlamp) {
      const px = ox + (player.renderX + 0.5) * ts;
      const bob = player.moving ? Math.abs(Math.sin(player.walkCycle)) * 3 : Math.sin(this.time * 3) * 1.2;
      const py = oy + (player.renderY + 0.5) * ts - bob;

      ctx.save();
      if (player.invulnTimer > 0 && Math.floor(this.time * 14) % 2 === 0) {
        ctx.globalAlpha = 0.45;
      }

      // Headlamp glow in storm
      if (hasHeadlamp) {
        const cone = ctx.createRadialGradient(px, py, ts * 0.1, px, py, ts * 2.2);
        cone.addColorStop(0, 'rgba(254, 240, 138, 0.25)');
        cone.addColorStop(1, 'rgba(254, 240, 138, 0)');
        ctx.fillStyle = cone;
        ctx.beginPath();
        ctx.arc(px, py, ts * 2.2, 0, Math.PI * 2);
        ctx.fill();
      }

      // Shadow
      ctx.fillStyle = 'rgba(2, 8, 23, 0.38)';
      ctx.beginPath();
      ctx.ellipse(px, oy + (player.renderY + 0.78) * ts, ts * 0.22, ts * 0.09, 0, 0, Math.PI * 2);
      ctx.fill();

      // Backpack
      ctx.fillStyle = '#0284c7';
      ctx.fillRect(px - ts * 0.24, py - ts * 0.08, ts * 0.16, ts * 0.26);

      // Winter Parka Body
      ctx.fillStyle = '#ef4444';
      this._roundRect(ctx, px - ts * 0.15, py - ts * 0.1, ts * 0.3, ts * 0.32, 6);
      ctx.fill();

      // Head / Hood
      ctx.fillStyle = '#fef2f2';
      ctx.beginPath();
      ctx.arc(px, py - ts * 0.2, ts * 0.14, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#1e293b';
      ctx.beginPath();
      ctx.arc(px + player.facing.dc * 2, py - ts * 0.2, ts * 0.08, 0, Math.PI * 2);
      ctx.fill();

      // Scarf flutter
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = Math.max(2, ts * 0.06);
      ctx.beginPath();
      ctx.moveTo(px - ts * 0.06, py - ts * 0.08);
      ctx.lineTo(px - ts * 0.24, py - ts * 0.02 + Math.sin(this.time * 9) * 2);
      ctx.stroke();

      ctx.restore();
    }

    _drawAvalancheWall(ctx, frontX, ox, oy, ts, cols, rows) {
      const wallPx = ox + frontX * ts;
      const boardLeft = ox;
      const boardH = rows * ts;
      if (wallPx <= boardLeft - ts) return;

      ctx.save();
      const width = Math.max(0, Math.min(cols * ts, wallPx - boardLeft));
      const grad = ctx.createLinearGradient(boardLeft, 0, wallPx + ts * 0.5, 0);
      grad.addColorStop(0, 'rgba(241, 245, 249, 0.96)');
      grad.addColorStop(0.85, 'rgba(224, 242, 254, 0.92)');
      grad.addColorStop(1, 'rgba(186, 230, 253, 0.05)');
      ctx.fillStyle = grad;
      ctx.fillRect(boardLeft, oy, width, boardH);

      // Churning snow billow edge
      ctx.fillStyle = '#ffffff';
      for (let r = 0; r <= rows; r++) {
        const cy = oy + r * ts + Math.sin(this.time * 8 + r) * 5;
        ctx.beginPath();
        ctx.arc(wallPx, cy, ts * 0.38, 0, Math.PI * 2);
        ctx.fill();
      }

      // Danger tremor zone ahead of avalanche
      const warnAlpha = 0.22 + 0.16 * Math.sin(this.time * 10);
      ctx.fillStyle = `rgba(239, 68, 68, ${warnAlpha})`;
      ctx.fillRect(wallPx, oy, ts * 1.2, boardH);
      ctx.restore();
    }

    _renderGameplaySnow(ctx, w, h, stormFactor, dt) {
      const windX = stormFactor > 0 ? 0.28 : 0.04;
      const fallMult = stormFactor > 0 ? 2.1 : 1.0;

      ctx.save();
      for (let i = 0; i < this.snowflakes.length; i++) {
        const f = this.snowflakes[i];
        f.y += f.speed * fallMult * dt;
        f.x += (f.drift + windX) * dt;
        if (f.y > 1.02) {
          f.y = -0.02;
          f.x = Math.random();
        }
        if (f.x > 1.02) f.x = -0.02;
        if (f.x < -0.02) f.x = 1.02;

        const px = f.x * w;
        const py = f.y * h;
        ctx.fillStyle = `rgba(240, 249, 255, ${f.alpha})`;
        if (stormFactor > 0) {
          ctx.strokeStyle = `rgba(240, 249, 255, ${f.alpha * 0.7})`;
          ctx.lineWidth = Math.max(1, f.r * 0.65);
          ctx.beginPath();
          ctx.moveTo(px, py);
          ctx.lineTo(px - 8, py - 4);
          ctx.stroke();
        } else {
          ctx.beginPath();
          ctx.arc(px, py, f.r, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();
    }

    _roundRect(ctx, x, y, w, h, r) {
      ctx.beginPath();
      ctx.moveTo(x + r, y);
      ctx.arcTo(x + w, y, x + w, y + h, r);
      ctx.arcTo(x + w, y + h, x, y + h, r);
      ctx.arcTo(x, y + h, x, y, r);
      ctx.arcTo(x, y, x + w, y, r);
      ctx.closePath();
    }
  }

  root.Renderer = Renderer;
})((window.AvalancheRoute = window.AvalancheRoute || {}));
