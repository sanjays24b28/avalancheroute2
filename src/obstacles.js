(function (root) {
  'use strict';

  class ObstacleManager {
    constructor() {
      this.movers = [];
      this.fallingIce = [];
      this.pulseZones = [];
      this.supplies = [];
    }

    initFromLevel(levelDef) {
      this.movers = (levelDef.movers || []).map((m, idx) => ({
        id: 'mover_' + idx,
        c1: m.c1,
        r1: m.r1,
        c2: m.c2,
        r2: m.r2,
        speed: m.speed || 1.6, // tiles per second
        phase: m.phase || 0,
        x: m.c1,
        y: m.r1,
        radius: 0.36
      }));

      this.fallingIce = (levelDef.fallingIce || []).map((f, idx) => ({
        id: 'ice_' + idx,
        col: f.col,
        row: f.row,
        period: f.period || 5.0,
        warningDuration: f.warningDuration || 1.6,
        impactDuration: f.impactDuration || 0.9,
        timer: f.offset || 0,
        state: 'idle' // 'idle' | 'warning' | 'impact'
      }));

      this.pulseZones = (levelDef.pulseZones || []).map((p, idx) => ({
        id: 'pulse_' + idx,
        col: p.col,
        row: p.row,
        period: p.period || 7.0,
        warningDuration: 1.8,
        activeDuration: 2.2,
        timer: p.offset || 0,
        state: 'calm' // 'calm' | 'warning' | 'active'
      }));

      this.supplies = (levelDef.supplies || []).map((s, idx) => ({
        id: 'sup_' + idx,
        col: s.col,
        row: s.row,
        kind: s.kind || 'pack', // 'pack' | 'flare'
        collected: false
      }));

      this.update(0);
    }

    update(dt) {
      // Moving snow blocks oscillate smoothly along their track
      for (let i = 0; i < this.movers.length; i++) {
        const m = this.movers[i];
        m.phase += dt * m.speed;
        const dist = Math.hypot(m.c2 - m.c1, m.r2 - m.r1) || 1;
        // Ping-pong 0..1..0 using cosine wave for smooth turnarounds at ends
        const t = 0.5 - 0.5 * Math.cos((m.phase / dist) * Math.PI);
        m.x = m.c1 + (m.c2 - m.c1) * t;
        m.y = m.r1 + (m.r2 - m.r1) * t;
      }

      // Falling ice cycle
      for (let i = 0; i < this.fallingIce.length; i++) {
        const f = this.fallingIce[i];
        f.timer = (f.timer + dt) % f.period;
        const warnStart = f.period - f.warningDuration - f.impactDuration;
        const impactStart = f.period - f.impactDuration;
        if (f.timer >= impactStart) {
          f.state = 'impact';
        } else if (f.timer >= warnStart) {
          f.state = 'warning';
        } else {
          f.state = 'idle';
        }
      }

      // Pulsing dynamic avalanche warning tiles
      for (let i = 0; i < this.pulseZones.length; i++) {
        const p = this.pulseZones[i];
        p.timer = (p.timer + dt) % p.period;
        const warnStart = p.period - p.warningDuration - p.activeDuration;
        const activeStart = p.period - p.activeDuration;
        if (p.timer >= activeStart) {
          p.state = 'active';
        } else if (p.timer >= warnStart) {
          p.state = 'warning';
        } else {
          p.state = 'calm';
        }
      }
    }

    getPulseAt(col, row) {
      for (let i = 0; i < this.pulseZones.length; i++) {
        const p = this.pulseZones[i];
        if (p.col === col && p.row === row) return p;
      }
      return null;
    }

    collectSupplyAt(col, row) {
      for (let i = 0; i < this.supplies.length; i++) {
        const s = this.supplies[i];
        if (!s.collected && s.col === col && s.row === row) {
          s.collected = true;
          return s;
        }
      }
      return null;
    }
  }

  root.Obstacles = ObstacleManager;
})((window.AvalancheRoute = window.AvalancheRoute || {}));
