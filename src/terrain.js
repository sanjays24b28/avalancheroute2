(function (root) {
  'use strict';

  const TERRAIN_TYPES = {
    safe: {
      id: 'safe',
      name: 'Safe Terrain',
      shortLabel: 'SAFE',
      dangerLevel: 'Low Risk',
      exposure: 5,
      scoreDelta: 120,
      staminaCost: 4,
      hpDamage: 0,
      passable: true,
      fill: '#d8f3dc',
      accent: '#22c55e',
      border: '#4ade80',
      description: 'Packed alpine trail. Minimal avalanche exposure.'
    },
    moderate: {
      id: 'moderate',
      name: 'Moderate Terrain',
      shortLabel: 'MODERATE',
      dangerLevel: 'Medium Risk',
      exposure: 20,
      scoreDelta: 40,
      staminaCost: 7,
      hpDamage: 0,
      passable: true,
      fill: '#fef3c7',
      accent: '#f59e0b',
      border: '#fbbf24',
      description: 'Wind-swept slope with moderate snow instability.'
    },
    dangerous: {
      id: 'dangerous',
      name: 'Dangerous Terrain',
      shortLabel: 'DANGER',
      dangerLevel: 'High Risk',
      exposure: 50,
      scoreDelta: -60,
      staminaCost: 11,
      hpDamage: 10,
      passable: true,
      fill: '#ffedd5',
      accent: '#f97316',
      border: '#fb923c',
      description: 'Steep fractured snowpack. High exposure & minor trauma.'
    },
    avalanche: {
      id: 'avalanche',
      name: 'Avalanche Zone',
      shortLabel: 'CRITICAL',
      dangerLevel: 'Critical Risk',
      exposure: 90,
      scoreDelta: -150,
      staminaCost: 16,
      hpDamage: 30,
      passable: true,
      fill: '#fee2e2',
      accent: '#ef4444',
      border: '#f87171',
      description: 'Active slide fracture! Severe exposure and injury.'
    },
    bridge: {
      id: 'bridge',
      name: 'Glacial Bridge',
      shortLabel: 'BRIDGE',
      dangerLevel: 'Low Risk',
      exposure: 10,
      scoreDelta: 90,
      staminaCost: 5,
      hpDamage: 0,
      passable: true,
      fill: '#bae6fd',
      accent: '#0ea5e9',
      border: '#38bdf8',
      description: 'Reinforced timber & ice bridge across the frozen river.'
    },
    checkpoint: {
      id: 'checkpoint',
      name: 'Mountain Checkpoint',
      shortLabel: 'CAMP',
      dangerLevel: 'Safe Zone',
      exposure: 0,
      scoreDelta: 150,
      staminaCost: 0,
      hpDamage: 0,
      passable: true,
      fill: '#ccfbf1',
      accent: '#14b8a6',
      border: '#2dd4bf',
      description: 'Sheltered outpost. Restores stamina and +1 Scan charge.'
    },
    start: {
      id: 'start',
      name: 'Trailhead Base',
      shortLabel: 'START',
      dangerLevel: 'Safe Zone',
      exposure: 0,
      scoreDelta: 0,
      staminaCost: 0,
      hpDamage: 0,
      passable: true,
      fill: '#e0f2fe',
      accent: '#38bdf8',
      border: '#7dd3fc',
      description: 'Starting base camp.'
    },
    goal: {
      id: 'goal',
      name: 'Safe Destination',
      shortLabel: 'RESCUE',
      dangerLevel: 'Protected',
      exposure: 0,
      scoreDelta: 0,
      staminaCost: 0,
      hpDamage: 0,
      passable: true,
      fill: '#dcfce7',
      accent: '#16a34a',
      border: '#4ade80',
      description: 'Target safe shelter / rescue extraction point.'
    },
    mountain: {
      id: 'mountain',
      name: 'Rocky Cliff',
      shortLabel: 'CLIFF',
      dangerLevel: 'Impassable',
      exposure: 0,
      scoreDelta: 0,
      staminaCost: 0,
      hpDamage: 0,
      passable: false,
      fill: '#334155',
      accent: '#64748b',
      border: '#475569',
      description: 'Steep granite mountain peak.'
    },
    tree: {
      id: 'tree',
      name: 'Snowy Pine Ridge',
      shortLabel: 'FOREST',
      dangerLevel: 'Impassable',
      exposure: 0,
      scoreDelta: 0,
      staminaCost: 0,
      hpDamage: 0,
      passable: false,
      fill: '#1e3a2f',
      accent: '#15803d',
      border: '#166534',
      description: 'Dense snow-covered alpine pines.'
    },
    river: {
      id: 'river',
      name: 'Frozen River',
      shortLabel: 'RIVER',
      dangerLevel: 'Impassable',
      exposure: 0,
      scoreDelta: 0,
      staminaCost: 0,
      hpDamage: 0,
      passable: false,
      fill: '#0c4a6e',
      accent: '#38bdf8',
      border: '#0284c7',
      description: 'Cracked glacial river. Cross via bridges only.'
    }
  };

  // Map legend shorthand -> terrain id
  const CHAR_MAP = {
    '.': 'safe',
    'm': 'moderate',
    'd': 'dangerous',
    'a': 'avalanche',
    'b': 'bridge',
    'c': 'checkpoint',
    'S': 'start',
    'G': 'goal',
    '#': 'mountain',
    'T': 'tree',
    '~': 'river'
  };

  function getTerrain(typeId) {
    return TERRAIN_TYPES[typeId] || TERRAIN_TYPES.safe;
  }

  function fromChar(ch) {
    return CHAR_MAP[ch] || 'safe';
  }

  function isPassable(typeId) {
    return Boolean(getTerrain(typeId).passable);
  }

  root.Terrain = {
    TYPES: TERRAIN_TYPES,
    getTerrain,
    fromChar,
    isPassable
  };
})((window.AvalancheRoute = window.AvalancheRoute || {}));
