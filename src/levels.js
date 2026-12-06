(function (root) {
  'use strict';

  const LEVELS = [
    {
      id: 1,
      name: 'Mountain Training',
      difficulty: 'Easy',
      diffClass: 'diff-easy',
      description: 'Learn terrain selection on a clear mountain pass with no countdown pressure. Avoid red avalanche zones.',
      objective: 'Reach the Rescue Flag with minimal avalanche exposure.',
      timeLimit: 0, // No countdown timer
      stormVisibility: 0, // Full visibility
      useStamina: false,
      scanCharges: 0,
      avalancheChase: null,
      skyPalette: ['#0d2547', '#1e4e79', '#6fb1d8'],
      tutorialHints: [
        'Hover or aim at adjacent tiles to inspect their Exposure & Risk before stepping.',
        'Green Safe paths give +120 pts and only +5 Exposure. Red Avalanche Zones deal heavy penalty!',
        'Cross the frozen river using the wooden bridge, then head to the Rescue Flag.'
      ],
      grid: [
        'TT##~##TTT',
        'T...b...TT',
        'S.m#~#m..G',
        'Tmda~dam.T',
        'T.dmbmd..T',
        'T..m~dadTT',
        'TT##~###TT'
      ],
      movers: [],
      fallingIce: [],
      pulseZones: [],
      supplies: [
        { col: 2, row: 5, kind: 'pack' }
      ]
    },
    {
      id: 2,
      name: 'Moving Avalanche',
      difficulty: 'Medium',
      diffClass: 'diff-medium',
      description: 'Navigate a wider alpine valley while dodging moving snow blocks, falling ice, and a ticking clock.',
      objective: 'Dodge moving snow blocks and reach the Rescue Flag before time runs out.',
      timeLimit: 95,
      stormVisibility: 0,
      useStamina: false,
      scanCharges: 0,
      avalancheChase: null,
      skyPalette: ['#0a1c36', '#213a5c', '#5b7fa6'],
      tutorialHints: [
        'Watch the dashed chute tracks — Moving Snow Blocks patrol continuously!',
        'Amber pulsing rings warn of Falling Ice before impact.'
      ],
      grid: [
        '##T##~##T###T#',
        'T...m~...m..T#',
        'S.m#.b.m#.m..#',
        'Tda#.~.da.#dmG',
        'Tm...~.......T',
        'T.dm.b.md#m.TT',
        '#..d#~#....m.T',
        '#T..m~..dad..T',
        '##T##~###T##T#'
      ],
      movers: [
        { c1: 4, r1: 1, c2: 4, r2: 5, speed: 1.35, phase: 0 },
        { c1: 8, r1: 1, c2: 8, r2: 4, speed: 1.5, phase: 1.4 },
        { c1: 11, r1: 1, c2: 11, r2: 6, speed: 1.65, phase: 2.2 }
      ],
      fallingIce: [
        { col: 6, row: 2, period: 5.0, offset: 0.5 },
        { col: 9, row: 4, period: 4.8, offset: 2.4 },
        { col: 7, row: 6, period: 5.2, offset: 1.2 }
      ],
      pulseZones: [
        { col: 2, row: 4, period: 7.5, offset: 1.0 },
        { col: 10, row: 4, period: 7.5, offset: 4.0 }
      ],
      supplies: [
        { col: 2, row: 6, kind: 'pack' },
        { col: 10, row: 6, kind: 'pack' }
      ]
    },
    {
      id: 3,
      name: 'Extreme Snowstorm',
      difficulty: 'Hard',
      diffClass: 'diff-hard',
      description: 'A fierce blizzard slashes visibility and drains body warmth. Use your Terrain Scanner to expose hidden hazards.',
      objective: 'Manage Warmth, scan hidden snowpack, and reach the Mountain Shelter.',
      timeLimit: 125,
      stormVisibility: 2.35, // Reduced visibility radius in tiles
      useStamina: true,
      scanCharges: 4,
      avalancheChase: null,
      skyPalette: ['#071224', '#162844', '#385170'],
      tutorialHints: [
        'Blizzard hides distant terrain! Press E / F or tap SCAN to reveal hazards around you.',
        'Stand on Safe/Checkpoint tiles to catch warmth, and grab Supply Packs for stamina & extra scans.'
      ],
      grid: [
        '###T##~##T###T##',
        'T..m..b...m...T#',
        'S.d#m.~.m#.d...#',
        'T..#da~da#m.#m.T',
        '#m..m.~..c..#..T',
        'T.#m..b.md#...mG',
        'T...d#~#...md..T',
        '#da..m~m.#....T#',
        '#m..#.b...m#ad.#',
        '#T.m..~.da..m.T#',
        '###T##~##T###T##'
      ],
      movers: [
        { c1: 4, r1: 1, c2: 4, r2: 5, speed: 1.45, phase: 0.4 },
        { c1: 11, r1: 1, c2: 11, r2: 6, speed: 1.6, phase: 2.0 },
        { c1: 7, r1: 7, c2: 10, r2: 7, speed: 1.35, phase: 0.8 }
      ],
      fallingIce: [
        { col: 8, row: 2, period: 5.0, offset: 0.8 },
        { col: 13, row: 5, period: 4.6, offset: 2.2 }
      ],
      pulseZones: [
        { col: 5, row: 2, period: 7.0, offset: 0.5 },
        { col: 9, row: 6, period: 7.0, offset: 3.5 },
        { col: 13, row: 7, period: 6.8, offset: 2.0 }
      ],
      supplies: [
        { col: 3, row: 6, kind: 'pack' },
        { col: 8, row: 8, kind: 'flare' },
        { col: 12, row: 2, kind: 'pack' }
      ]
    },
    {
      id: 4,
      name: 'Final Survival',
      difficulty: 'Expert',
      diffClass: 'diff-expert',
      description: 'A massive avalanche wall is sweeping down the mountain! Balance risky shortcuts vs. safe switchbacks to escape.',
      objective: 'Outrun the advancing avalanche wall and reach the Final Rescue Helipad!',
      timeLimit: 145,
      stormVisibility: 3.1,
      useStamina: true,
      scanCharges: 4,
      avalancheChase: {
        startX: -2.4,
        graceSeconds: 5.5,
        baseSpeed: 0.145,
        accelSpeed: 0.185
      },
      skyPalette: ['#1a0b1e', '#2c1d3d', '#583252'],
      tutorialHints: [
        'AVALANCHE INCOMING! Keep moving eastward — never let the white wall reach your tile.',
        'Upper ridge is shorter but riskier; lower switchbacks are safer if you keep moving briskly!'
      ],
      grid: [
        '#####~###T###~###T##',
        'T.md.b.dm..d.b.m..T#',
        'S..#m~m#.da.#~#.m..#',
        'T.m#d~a#m..c.b.dam.T',
        '#....b...m#..~.....G',
        'Tmda#~#dm.#.m~m#damT',
        '#..m.~.....m.b...m.#',
        'T.#..b..#.d.#~#.#..T',
        '#...m~.m#..c.~.m...#',
        '#.da.~.....m.b..d.T#',
        '#T..mb..Tm...~...T##',
        '#####~####T##~######'
      ],
      movers: [
        { c1: 3, r1: 4, c2: 3, r2: 7, speed: 1.45, phase: 0.3 },
        { c1: 9, r1: 1, c2: 9, r2: 5, speed: 1.6, phase: 1.8 },
        { c1: 12, r1: 6, c2: 12, r2: 10, speed: 1.5, phase: 0.9 },
        { c1: 16, r1: 1, c2: 16, r2: 5, speed: 1.7, phase: 2.5 }
      ],
      fallingIce: [
        { col: 7, row: 2, period: 4.8, offset: 0.4 },
        { col: 11, row: 4, period: 4.6, offset: 2.1 },
        { col: 15, row: 6, period: 5.0, offset: 1.1 },
        { col: 17, row: 4, period: 4.5, offset: 2.9 }
      ],
      pulseZones: [
        { col: 6, row: 4, period: 7.2, offset: 1.0 },
        { col: 10, row: 6, period: 7.0, offset: 3.2 },
        { col: 14, row: 8, period: 7.2, offset: 2.4 }
      ],
      supplies: [
        { col: 2, row: 6, kind: 'pack' },
        { col: 8, row: 9, kind: 'flare' },
        { col: 14, row: 1, kind: 'pack' },
        { col: 16, row: 8, kind: 'flare' }
      ]
    }
  ];

  function parseGrid(levelDef) {
    const rows = levelDef.grid.length;
    const cols = levelDef.grid[0].length;
    let start = { col: 0, row: 0 };
    let goal = { col: cols - 1, row: 0 };
    const tiles = [];

    for (let r = 0; r < rows; r++) {
      const rowArr = [];
      const line = levelDef.grid[r];
      for (let c = 0; c < cols; c++) {
        const ch = line[c] || '.';
        const type = root.Terrain.fromChar(ch);
        if (type === 'start') start = { col: c, row: r };
        if (type === 'goal') goal = { col: c, row: r };
        rowArr.push({
          col: c,
          row: r,
          type,
          visited: type === 'start',
          revealed: levelDef.stormVisibility <= 0 || type === 'start' || type === 'goal'
        });
      }
      tiles.push(rowArr);
    }

    return { cols, rows, tiles, start, goal };
  }

  function getLevel(id) {
    return LEVELS.find((l) => l.id === id) || LEVELS[0];
  }

  function getAllLevels() {
    return LEVELS;
  }

  root.Levels = {
    getLevel,
    getAllLevels,
    parseGrid
  };
})((window.AvalancheRoute = window.AvalancheRoute || {}));
