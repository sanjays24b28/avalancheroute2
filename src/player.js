(function (root) {
  'use strict';

  class Player {
    constructor() {
      this.reset(0, 0, 0);
    }

    reset(startCol, startRow, scanCharges) {
      this.col = startCol;
      this.row = startRow;
      this.renderX = startCol;
      this.renderY = startRow;
      this.facing = { dc: 1, dr: 0 };
      this.aimDir = null; // { dc, dr } when aiming via keyboard/dpad
      this.hp = 100;
      this.maxHp = 100;
      this.stamina = 100;
      this.maxStamina = 100;
      this.scanCharges = scanCharges || 0;
      this.scanActiveTimer = 0;
      this.invulnTimer = 0;
      this.walkCycle = 0;
      this.moving = false;
      this.pathHistory = [{ col: startCol, row: startRow }];
    }

    moveTo(col, row) {
      const dc = col - this.col;
      const dr = row - this.row;
      if (dc !== 0 || dr !== 0) {
        this.facing = { dc: Math.sign(dc), dr: Math.sign(dr) };
      }
      this.col = col;
      this.row = row;
      this.aimDir = null;
      this.moving = true;
      this.pathHistory.push({ col, row });
    }

    update(dt) {
      // Smoothly interpolate visual coordinates toward logical tile coordinates
      const speed = 11.5;
      const dx = this.col - this.renderX;
      const dy = this.row - this.renderY;
      const dist = Math.hypot(dx, dy);

      if (dist > 0.01) {
        const step = Math.min(dist, speed * dt);
        this.renderX += (dx / dist) * step;
        this.renderY += (dy / dist) * step;
        this.walkCycle += dt * 14;
        this.moving = true;
      } else {
        this.renderX = this.col;
        this.renderY = this.row;
        this.moving = false;
      }

      if (this.invulnTimer > 0) {
        this.invulnTimer = Math.max(0, this.invulnTimer - dt);
      }
      if (this.scanActiveTimer > 0) {
        this.scanActiveTimer = Math.max(0, this.scanActiveTimer - dt);
      }
    }
  }

  root.Player = Player;
})((window.AvalancheRoute = window.AvalancheRoute || {}));
