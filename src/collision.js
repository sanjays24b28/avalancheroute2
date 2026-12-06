(function (root) {
  'use strict';

  function checkCollisions(player, obstacleMgr, avalancheFrontX) {
    const hits = [];

    // 1. Dynamic Avalanche Wall chase (Level 4)
    if (typeof avalancheFrontX === 'number' && avalancheFrontX >= player.renderX - 0.15) {
      hits.push({
        type: 'avalanche_wall',
        fatal: true,
        hpDamage: 999,
        exposureAdd: 100,
        message: 'Engulfed by the advancing avalanche!'
      });
      return hits;
    }

    // If player has brief collision grace period, skip obstacle hits
    if (player.invulnTimer > 0) {
      return hits;
    }

    // 2. Moving snow blocks
    for (let i = 0; i < obstacleMgr.movers.length; i++) {
      const m = obstacleMgr.movers[i];
      const dist = Math.hypot(player.renderX - m.x, player.renderY - m.y);
      if (dist < m.radius + 0.28) {
        hits.push({
          type: 'moving_block',
          fatal: false,
          hpDamage: 30,
          exposureAdd: 30,
          x: m.x,
          y: m.y,
          message: 'Struck by a moving snow block!'
        });
        break;
      }
    }

    // 3. Falling ice hazards
    for (let i = 0; i < obstacleMgr.fallingIce.length; i++) {
      const f = obstacleMgr.fallingIce[i];
      if (f.state === 'impact' && player.col === f.col && player.row === f.row) {
        hits.push({
          type: 'falling_ice',
          fatal: false,
          hpDamage: 25,
          exposureAdd: 25,
          x: f.col,
          y: f.row,
          message: 'Hit by falling alpine ice!'
        });
        break;
      }
    }

    // 4. Active pulsing avalanche zone while standing on it
    const pulse = obstacleMgr.getPulseAt(player.col, player.row);
    if (pulse && pulse.state === 'active') {
      hits.push({
        type: 'pulse_avalanche',
        fatal: false,
        hpDamage: 25,
        exposureAdd: 40,
        x: player.col,
        y: player.row,
        message: 'Caught in a sudden snow slide surge!'
      });
    }

    return hits;
  }

  root.Collision = {
    checkCollisions
  };
})((window.AvalancheRoute = window.AvalancheRoute || {}));
