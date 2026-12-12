import { TILE_SIZE, type SetPieceZone, type StageConfig, type TileKind, type TriggerSpawn } from '../types/level';
import { PICKUPABLE_WEAPONS } from './weapons';

class TileGridBuilder {
  public readonly tiles: Uint8Array;

  constructor(public readonly width: number, public readonly height: number) {
    this.tiles = new Uint8Array(width * height);
  }

  set(x: number, y: number, tile: TileKind): void {
    if (x < 0 || x >= this.width || y < 0 || y >= this.height) return;
    this.tiles[y * this.width + x] = tile;
  }

  fillRect(x0: number, y0: number, w: number, h: number, tile: TileKind): void {
    for (let y = y0; y < y0 + h; y++) {
      for (let x = x0; x < x0 + w; x++) {
        this.set(x, y, tile);
      }
    }
  }

  floorSpan(x0: number, x1: number, topY: number, tile: TileKind = 1): void {
    for (let x = x0; x <= x1; x++) {
      for (let y = topY; y < this.height; y++) {
        this.set(x, y, tile);
      }
    }
  }

  platform(x0: number, x1: number, y: number): void {
    for (let x = x0; x <= x1; x++) {
      this.set(x, y, 2);
    }
  }

  rope(x: number, yTop: number, yBottom: number): void {
    for (let y = yTop; y <= yBottom; y++) {
      this.set(x, y, 6);
    }
  }
}

function buildStage1(): StageConfig {
  const widthTiles = 230;
  const heightTiles = 14; // 224px tall
  const g = new TileGridBuilder(widthTiles, heightTiles);

  // Opening safe ground (x: 0..24)
  g.floorSpan(0, 24, 11);
  g.platform(12, 18, 8);
  g.platform(20, 24, 7);
  g.set(16, 10, 7); // destructible supply crate

  // River gorge 1 + rope bridge (x: 25..45)
  g.floorSpan(25, 29, 13, 5); // river hazard below
  g.platform(25, 34, 10); // rope bridge 1
  g.floorSpan(30, 52, 11);
  g.platform(36, 44, 8);
  g.platform(46, 51, 6);
  g.set(42, 10, 7);

  // Waterfall cliff tiers (x: 53..90)
  g.floorSpan(53, 68, 10);
  g.platform(56, 63, 7);
  g.floorSpan(69, 73, 13, 5);
  g.platform(69, 74, 10); // rope bridge 2
  g.floorSpan(75, 96, 11);
  g.platform(78, 85, 8);
  g.platform(87, 94, 6);
  g.set(82, 10, 7);

  // Half-track mini-boss flat stretch (x: 97..138)
  g.floorSpan(97, 138, 11);
  g.platform(105, 114, 8);
  g.platform(122, 130, 8);

  // Jungle canyon & bunker towers (x: 139..190)
  g.floorSpan(139, 144, 13, 5);
  g.platform(139, 145, 9);
  g.floorSpan(146, 168, 11);
  g.platform(150, 157, 8);
  g.platform(159, 165, 6);
  g.set(154, 10, 7);
  g.floorSpan(169, 192, 10);
  g.platform(173, 182, 7);

  // Fortress Gate Boss Arena (x: 193..229)
  g.floorSpan(193, 229, 11);
  g.platform(198, 204, 8);
  g.platform(214, 220, 8);
  // Fortress gate pillars on far right
  g.fillRect(227, 2, 3, 9, 1);

  const spawns: TriggerSpawn[] = [
    { id: 's1_r1', triggerX: 80, kind: 'RIFLEMAN', x: 350, y: 150, patrolMinX: 290, patrolMaxX: 380 },
    { id: 's1_c1', triggerX: 120, kind: 'CARRIER_DRONE', x: 400, y: 46, dropWeapon: 'HELLFAN' },
    { id: 's1_h1', triggerX: 220, kind: 'HOUND_DRONE', x: 470, y: 158 },
    { id: 's1_s1', triggerX: 340, kind: 'SHIELD_TROOPER', x: 640, y: 150, patrolMinX: 560, patrolMaxX: 740 },
    { id: 's1_t1', triggerX: 460, kind: 'TURRET_NEST', x: 760, y: 102, wallAttached: 'CEILING' },
    { id: 's1_j1', triggerX: 540, kind: 'JETPACK_RAIDER', x: 860, y: 60 },
    { id: 's1_r2', triggerX: 640, kind: 'RIFLEMAN', x: 960, y: 134, patrolMinX: 890, patrolMaxX: 1060 },
    { id: 's1_c2', triggerX: 740, kind: 'CARRIER_DRONE', x: 1080, y: 42, dropWeapon: 'ARC_LANCE', dropGrenade: true },
    { id: 's1_m1', triggerX: 860, kind: 'MORTAR_CREW', x: 1240, y: 150 },
    { id: 's1_r3', triggerX: 1020, kind: 'RIFLEMAN', x: 1380, y: 150 },
    { id: 's1_h2', triggerX: 1120, kind: 'HOUND_DRONE', x: 1480, y: 158 },
    // Mini-boss: Armored Half-Track
    { id: 's1_mb1', triggerX: 1420, kind: 'MINI_HALFTRACK', x: 1860, y: 150 },
    { id: 's1_c3', triggerX: 1700, kind: 'CARRIER_DRONE', x: 2050, y: 44, dropWeapon: 'BUZZSAW' },
    { id: 's1_s2', triggerX: 1900, kind: 'SHIELD_TROOPER', x: 2260, y: 150 },
    { id: 's1_j2', triggerX: 2100, kind: 'JETPACK_RAIDER', x: 2440, y: 58 },
    { id: 's1_t2', triggerX: 2280, kind: 'TURRET_NEST', x: 2560, y: 102, wallAttached: 'CEILING' },
    { id: 's1_m2', triggerX: 2450, kind: 'MORTAR_CREW', x: 2760, y: 136 },
    { id: 's1_c4', triggerX: 2680, kind: 'CARRIER_DRONE', x: 2980, y: 42, dropWeapon: 'HORNET', dropGrenade: true },
  ];

  const setPieces: SetPieceZone[] = [
    { id: 's1_wf1', kind: 'WATERFALL', xStart: 400, xEnd: 464, yTop: 0, yBottom: 224 },
    { id: 's1_rb1', kind: 'ROPE_BRIDGE', xStart: 400, xEnd: 544, yTop: 156, yBottom: 168 },
    { id: 's1_wf2', kind: 'WATERFALL', xStart: 1104, xEnd: 1168, yTop: 0, yBottom: 224 },
    { id: 's1_rb2', kind: 'ROPE_BRIDGE', xStart: 1104, xEnd: 1184, yTop: 156, yBottom: 168 },
    { id: 's1_gate', kind: 'FORTRESS_GATE', xStart: 3560, xEnd: 3680, yTop: 32, yBottom: 176 },
  ];

  return {
    id: 1,
    name: 'JUNGLE RIVERBASE',
    subtitle: 'SECTOR 01 · OUTPOST SERPENT',
    widthTiles,
    heightTiles,
    tiles: g.tiles,
    palette: {
      skyTop: '#0B2436',
      skyBottom: '#1F5A5B',
      groundTop: '#2E7D32',
      groundFill: '#3E2723',
      groundDetail: '#5D4037',
      platformTop: '#A16207',
      platformFill: '#713F12',
      hazardColor: '#0EA5E9',
      accent: '#34D399',
    },
    parallax: [
      { speedFactor: 0.12, kind: 'CANOPY_MOUNTAINS', primaryColor: '#133A42', secondaryColor: '#1B4D4B', accentColor: '#2B6E63' },
      { speedFactor: 0.28, kind: 'RIVER_MIST', primaryColor: '#1E4E4A', secondaryColor: '#256358', accentColor: '#7DD3FC' },
      { speedFactor: 0.52, kind: 'JUNGLE_TREES', primaryColor: '#143824', secondaryColor: '#1F5432', accentColor: '#3D8A4E' },
    ],
    spawns,
    setPieces,
    bossId: 'VOSS',
    bossArenaX: 195 * TILE_SIZE,
    bossFloorY: 11 * TILE_SIZE,
    spawnY: 136,
    gravityScale: 1,
    weather: 'NONE',
    musicTheme: 'JUNGLE',
  };
}

function buildStage2(): StageConfig {
  const widthTiles = 235;
  const heightTiles = 14;
  const g = new TileGridBuilder(widthTiles, heightTiles);

  // Catwalk entry
  g.floorSpan(0, 26, 11);
  g.platform(10, 18, 8);
  g.set(16, 10, 7);

  // Conveyor belt deck 1 (pushing right & left)
  g.floorSpan(27, 50, 11, 3);
  g.platform(32, 42, 8);
  g.floorSpan(51, 56, 13, 5); // burning oil pit
  g.platform(51, 57, 9);
  g.floorSpan(57, 82, 11, 4); // reverse conveyor
  g.platform(64, 74, 7);

  // Fire jet pipeworks (x: 83..128)
  g.floorSpan(83, 128, 11);
  g.platform(88, 96, 8);
  g.platform(102, 110, 6);
  g.platform(116, 124, 8);
  g.set(100, 10, 7);

  // Gunship skybridge (x: 129..172)
  g.floorSpan(129, 172, 11);
  g.platform(136, 146, 8);
  g.platform(154, 164, 8);

  // Refinery core approach (x: 173..197)
  g.floorSpan(173, 180, 11, 3);
  g.floorSpan(181, 185, 13, 5);
  g.platform(180, 186, 9);
  g.floorSpan(186, 197, 11);

  // Boss helipad (x: 198..234)
  g.floorSpan(198, 234, 11);
  g.platform(202, 209, 8);
  g.platform(220, 227, 8);

  const spawns: TriggerSpawn[] = [
    { id: 's2_r1', triggerX: 90, kind: 'RIFLEMAN', x: 340, y: 150 },
    { id: 's2_c1', triggerX: 160, kind: 'CARRIER_DRONE', x: 430, y: 40, dropWeapon: 'MAGMA' },
    { id: 's2_s1', triggerX: 300, kind: 'SHIELD_TROOPER', x: 580, y: 150 },
    { id: 's2_j1', triggerX: 440, kind: 'JETPACK_RAIDER', x: 740, y: 55 },
    { id: 's2_t1', triggerX: 600, kind: 'TURRET_NEST', x: 910, y: 40, wallAttached: 'CEILING' },
    { id: 's2_h1', triggerX: 740, kind: 'HOUND_DRONE', x: 1020, y: 158 },
    { id: 's2_m1', triggerX: 920, kind: 'MORTAR_CREW', x: 1200, y: 150 },
    { id: 's2_c2', triggerX: 1080, kind: 'CARRIER_DRONE', x: 1340, y: 44, dropWeapon: 'HELLFAN', dropGrenade: true },
    { id: 's2_r2', triggerX: 1260, kind: 'RIFLEMAN', x: 1540, y: 150 },
    { id: 's2_j2', triggerX: 1460, kind: 'JETPACK_RAIDER', x: 1760, y: 52 },
    // Mini-boss: Hovering Gunship
    { id: 's2_mb1', triggerX: 1940, kind: 'MINI_GUNSHIP', x: 2360, y: 64 },
    { id: 's2_c3', triggerX: 2220, kind: 'CARRIER_DRONE', x: 2560, y: 42, dropWeapon: 'WIDOWMAKER' },
    { id: 's2_s2', triggerX: 2440, kind: 'SHIELD_TROOPER', x: 2740, y: 150 },
    { id: 's2_n1', triggerX: 2620, kind: 'NINJA_SABOTEUR', x: 2920, y: 150 },
    { id: 's2_c4', triggerX: 2800, kind: 'CARRIER_DRONE', x: 3060, y: 40, dropWeapon: 'ARC_LANCE', dropGrenade: true },
  ];

  const setPieces: SetPieceZone[] = [
    { id: 's2_conv1', kind: 'CONVEYOR_DECK', xStart: 432, xEnd: 800, yTop: 160, yBottom: 176 },
    { id: 's2_jet1', kind: 'OIL_FIRE_JET', xStart: 1380, xEnd: 1420, yTop: 110, yBottom: 176, periodFrames: 120 },
    { id: 's2_jet2', kind: 'OIL_FIRE_JET', xStart: 1640, xEnd: 1680, yTop: 110, yBottom: 176, periodFrames: 140 },
    { id: 's2_jet3', kind: 'OIL_FIRE_JET', xStart: 1880, xEnd: 1920, yTop: 110, yBottom: 176, periodFrames: 110 },
  ];

  return {
    id: 2,
    name: 'BURNING OIL REFINERY',
    subtitle: 'SECTOR 02 · CRUDE HELLFIRE',
    widthTiles,
    heightTiles,
    tiles: g.tiles,
    palette: {
      skyTop: '#1F0B0B',
      skyBottom: '#7C2D12',
      groundTop: '#64748B',
      groundFill: '#1E293B',
      groundDetail: '#334155',
      platformTop: '#F59E0B',
      platformFill: '#78350F',
      hazardColor: '#F97316',
      accent: '#FB923C',
    },
    parallax: [
      { speedFactor: 0.12, kind: 'REFINERY_SMOKE', primaryColor: '#3B1212', secondaryColor: '#5C1E14', accentColor: '#EA580C' },
      { speedFactor: 0.3, kind: 'OIL_DERRICKS', primaryColor: '#271217', secondaryColor: '#43191B', accentColor: '#F97316' },
      { speedFactor: 0.55, kind: 'PIPE_SILHOUETTE', primaryColor: '#18181B', secondaryColor: '#27272A', accentColor: '#FACC15' },
    ],
    spawns,
    setPieces,
    bossId: 'KESTREL',
    bossArenaX: 200 * TILE_SIZE,
    bossFloorY: 11 * TILE_SIZE,
    spawnY: 136,
    gravityScale: 1,
    weather: 'ASH',
    musicTheme: 'REFINERY',
  };
}

function buildStage3(): StageConfig {
  const widthTiles = 225;
  const heightTiles = 20; // taller for vertical rope climb!
  const g = new TileGridBuilder(widthTiles, heightTiles);

  // Lower snowy pass (y=17 floor)
  g.floorSpan(0, 38, 17);
  g.platform(14, 24, 14);
  g.platform(26, 35, 11);
  g.set(18, 16, 7);

  // Avalanche boulder zone (x: 39..84)
  g.floorSpan(39, 84, 17);
  g.platform(46, 54, 13);
  g.platform(60, 70, 13);

  // Vertical Rope-Climb Monastery Tower (x: 85..112, climbs from y=17 up to y=9!)
  g.floorSpan(85, 102, 17);
  g.rope(92, 9, 17);
  g.platform(88, 98, 13);
  g.platform(90, 104, 9);
  g.rope(101, 5, 13);
  g.floorSpan(103, 135, 11); // upper ridge!
  g.platform(108, 118, 8);
  g.set(112, 10, 7);

  // High Monastery Battlements (x: 136..186)
  g.floorSpan(136, 140, 18, 5);
  g.platform(136, 141, 11);
  g.floorSpan(141, 186, 11);
  g.platform(148, 158, 8);
  g.platform(164, 174, 8);

  // Boss Courtyard (x: 187..224)
  g.floorSpan(187, 224, 11);
  g.platform(192, 198, 8);
  g.platform(210, 216, 8);

  const spawns: TriggerSpawn[] = [
    { id: 's3_r1', triggerX: 90, kind: 'RIFLEMAN', x: 350, y: 248 },
    { id: 's3_c1', triggerX: 160, kind: 'CARRIER_DRONE', x: 440, y: 120, dropWeapon: 'BUZZSAW' },
    { id: 's3_n1', triggerX: 300, kind: 'NINJA_SABOTEUR', x: 580, y: 248 },
    { id: 's3_m1', triggerX: 500, kind: 'MORTAR_CREW', x: 820, y: 248 },
    { id: 's3_h1', triggerX: 700, kind: 'HOUND_DRONE', x: 1020, y: 256 },
    { id: 's3_c2', triggerX: 960, kind: 'CARRIER_DRONE', x: 1260, y: 120, dropWeapon: 'HORNET', dropGrenade: true },
    { id: 's3_n2', triggerX: 1220, kind: 'NINJA_SABOTEUR', x: 1520, y: 180 },
    { id: 's3_t1', triggerX: 1360, kind: 'TURRET_NEST', x: 1660, y: 104, wallAttached: 'CEILING' },
    { id: 's3_j1', triggerX: 1580, kind: 'JETPACK_RAIDER', x: 1920, y: 76 },
    { id: 's3_s1', triggerX: 1800, kind: 'SHIELD_TROOPER', x: 2120, y: 150 },
    { id: 's3_c3', triggerX: 2040, kind: 'CARRIER_DRONE', x: 2360, y: 48, dropWeapon: 'HELLFAN' },
    { id: 's3_n3', triggerX: 2260, kind: 'NINJA_SABOTEUR', x: 2560, y: 150 },
    { id: 's3_m2', triggerX: 2480, kind: 'MORTAR_CREW', x: 2780, y: 150 },
    { id: 's3_c4', triggerX: 2680, kind: 'CARRIER_DRONE', x: 2940, y: 48, dropWeapon: 'WIDOWMAKER', dropGrenade: true },
  ];

  const setPieces: SetPieceZone[] = [
    { id: 's3_av1', kind: 'AVALANCHE_ZONE', xStart: 624, xEnd: 1344, yTop: 0, yBottom: 320, periodFrames: 95 },
    { id: 's3_climb', kind: 'ROPE_CLIMB', xStart: 1360, xEnd: 1700, yTop: 64, yBottom: 288 },
  ];

  return {
    id: 3,
    name: 'MOUNTAIN MONASTERY',
    subtitle: 'SECTOR 03 · WHITE SANCTUM',
    widthTiles,
    heightTiles,
    tiles: g.tiles,
    palette: {
      skyTop: '#0F172A',
      skyBottom: '#334155',
      groundTop: '#E2E8F0',
      groundFill: '#475569',
      groundDetail: '#64748B',
      platformTop: '#B91C1C',
      platformFill: '#7F1D1D',
      hazardColor: '#38BDF8',
      accent: '#E2E8F0',
    },
    parallax: [
      { speedFactor: 0.1, kind: 'SNOW_PEAKS', primaryColor: '#1E293B', secondaryColor: '#334155', accentColor: '#CBD5E1' },
      { speedFactor: 0.28, kind: 'MONASTERY_TOWERS', primaryColor: '#1E1B4B', secondaryColor: '#312E81', accentColor: '#F87171' },
      { speedFactor: 0.52, kind: 'PINE_RIDGE', primaryColor: '#0F2922', secondaryColor: '#1B4332', accentColor: '#E2E8F0' },
    ],
    spawns,
    setPieces,
    bossId: 'TALLOW',
    bossArenaX: 189 * TILE_SIZE,
    bossFloorY: 11 * TILE_SIZE,
    spawnY: 230,
    gravityScale: 1,
    verticalClimbSection: {
      xStart: 1360,
      xEnd: 1700,
      topY: 80,
      bottomY: 280,
    },
    weather: 'SNOW',
    musicTheme: 'MONASTERY',
  };
}

function buildStage4(): StageConfig {
  // Neon Megacity at Night — includes Auto-Scroll Motorbike Chase + Walker Mech mini-boss!
  const widthTiles = 260;
  const heightTiles = 14;
  const g = new TileGridBuilder(widthTiles, heightTiles);

  // Highway / rooftop deck for smooth high-speed motorbike chase (x: 0..175)
  g.floorSpan(0, 42, 11);
  g.platform(18, 28, 8);
  g.floorSpan(43, 46, 13, 5); // jump gap 1!
  g.floorSpan(47, 90, 11);
  g.platform(58, 70, 8);
  g.floorSpan(91, 94, 13, 5); // jump gap 2!
  g.floorSpan(95, 140, 11);
  g.platform(108, 120, 8);
  g.floorSpan(141, 144, 13, 5); // jump gap 3!
  g.floorSpan(145, 224, 11);
  g.platform(160, 174, 8);
  g.platform(186, 198, 8);

  // Boss Rooftop Arena (x: 225..259)
  g.floorSpan(225, 259, 11);
  g.platform(230, 238, 8);
  g.platform(246, 254, 8);

  const spawns: TriggerSpawn[] = [
    { id: 's4_c1', triggerX: 80, kind: 'CARRIER_DRONE', x: 420, y: 44, dropWeapon: 'ARC_LANCE' },
    { id: 's4_j1', triggerX: 160, kind: 'JETPACK_RAIDER', x: 580, y: 54 },
    { id: 's4_h1', triggerX: 300, kind: 'HOUND_DRONE', x: 760, y: 158 },
    { id: 's4_r1', triggerX: 460, kind: 'RIFLEMAN', x: 900, y: 150 },
    { id: 's4_c2', triggerX: 640, kind: 'CARRIER_DRONE', x: 1080, y: 40, dropWeapon: 'HORNET', dropGrenade: true },
    { id: 's4_j2', triggerX: 840, kind: 'JETPACK_RAIDER', x: 1260, y: 50 },
    { id: 's4_h2', triggerX: 1020, kind: 'HOUND_DRONE', x: 1460, y: 158 },
    { id: 's4_t1', triggerX: 1200, kind: 'TURRET_NEST', x: 1680, y: 108, wallAttached: 'CEILING' },
    { id: 's4_c3', triggerX: 1440, kind: 'CARRIER_DRONE', x: 1920, y: 42, dropWeapon: 'MAGMA' },
    { id: 's4_j3', triggerX: 1700, kind: 'JETPACK_RAIDER', x: 2140, y: 56 },
    { id: 's4_n1', triggerX: 1960, kind: 'NINJA_SABOTEUR', x: 2420, y: 150 },
    // Mini-boss: Two-legged Walker Mech on the rooftop after dismount
    { id: 's4_mb1', triggerX: 2560, kind: 'MINI_WALKER', x: 2980, y: 138 },
    { id: 's4_c4', triggerX: 2900, kind: 'CARRIER_DRONE', x: 3260, y: 44, dropWeapon: 'WIDOWMAKER', dropGrenade: true },
    { id: 's4_s1', triggerX: 3180, kind: 'SHIELD_TROOPER', x: 3480, y: 150 },
  ];

  const setPieces: SetPieceZone[] = [
    { id: 's4_bike', kind: 'MOTORBIKE_CHASE', xStart: 0, xEnd: 2650, yTop: 0, yBottom: 224 },
  ];

  return {
    id: 4,
    name: 'NEON MEGACITY AT NIGHT',
    subtitle: 'SECTOR 04 · EXPRESSWAY ZERO',
    widthTiles,
    heightTiles,
    tiles: g.tiles,
    palette: {
      skyTop: '#070919',
      skyBottom: '#1E1B4B',
      groundTop: '#475569',
      groundFill: '#0F172A',
      groundDetail: '#334155',
      platformTop: '#06B6D4',
      platformFill: '#164E63',
      hazardColor: '#EC4899',
      accent: '#22D3EE',
    },
    parallax: [
      { speedFactor: 0.12, kind: 'NEON_SKYLINE', primaryColor: '#111633', secondaryColor: '#1E2552', accentColor: '#EC4899' },
      { speedFactor: 0.32, kind: 'HIGHWAY_PILLARS', primaryColor: '#171C3B', secondaryColor: '#242B59', accentColor: '#22D3EE' },
      { speedFactor: 0.58, kind: 'HOLOGRAM_SIGNS', primaryColor: '#0B1026', secondaryColor: '#192247', accentColor: '#FACC15' },
    ],
    spawns,
    setPieces,
    bossId: 'ISHIKAWA',
    bossArenaX: 226 * TILE_SIZE,
    bossFloorY: 11 * TILE_SIZE,
    spawnY: 136,
    gravityScale: 1,
    isAutoScrollVehicle: true,
    autoScrollSpeed: 1.55,
    weather: 'RAIN',
    musicTheme: 'MEGACITY',
  };
}

function buildStage5(): StageConfig {
  const widthTiles = 255;
  const heightTiles = 20; // extra height for final escape climb!
  const g = new TileGridBuilder(widthTiles, heightTiles);

  // Entry deck (y=17 floor)
  g.floorSpan(0, 34, 17);
  g.platform(12, 22, 14);
  g.platform(24, 32, 11);

  // Low-gravity reactor chamber (x: 35..95)
  g.floorSpan(35, 42, 19, 5);
  g.platform(36, 44, 14);
  g.floorSpan(43, 64, 17);
  g.platform(48, 56, 12);
  g.platform(58, 66, 9);
  g.floorSpan(65, 70, 19, 5);
  g.platform(66, 72, 13);
  g.floorSpan(71, 96, 17);
  g.platform(78, 88, 12);

  // Laser Grid Corridor (x: 97..158)
  g.floorSpan(97, 158, 17);
  g.platform(104, 114, 13);
  g.platform(122, 132, 13);
  g.platform(140, 150, 13);
  g.set(118, 16, 7);

  // Ascent to Core Chamber (x: 159..195)
  g.floorSpan(159, 195, 17);
  g.rope(166, 11, 17);
  g.platform(162, 176, 11);
  g.platform(178, 192, 13);

  // Seventh Sun Core Arena + Escape Shaft platforms (x: 196..254)
  g.floorSpan(196, 254, 17);
  g.platform(200, 210, 13);
  g.platform(218, 226, 13);
  // Escape climb platforms (triggered after Phase 3!)
  g.platform(202, 212, 10);
  g.platform(216, 226, 7);
  g.platform(202, 214, 4);
  g.rope(214, 2, 17);

  const spawns: TriggerSpawn[] = [
    { id: 's5_r1', triggerX: 80, kind: 'RIFLEMAN', x: 350, y: 248 },
    { id: 's5_c1', triggerX: 150, kind: 'CARRIER_DRONE', x: 430, y: 120, dropWeapon: 'HELLFAN' },
    { id: 's5_j1', triggerX: 320, kind: 'JETPACK_RAIDER', x: 600, y: 130 },
    { id: 's5_t1', triggerX: 520, kind: 'TURRET_NEST', x: 840, y: 120, wallAttached: 'CEILING' },
    { id: 's5_s1', triggerX: 760, kind: 'SHIELD_TROOPER', x: 1080, y: 248 },
    { id: 's5_c2', triggerX: 980, kind: 'CARRIER_DRONE', x: 1280, y: 120, dropWeapon: 'ARC_LANCE', dropGrenade: true },
    { id: 's5_h1', triggerX: 1240, kind: 'HOUND_DRONE', x: 1540, y: 256 },
    { id: 's5_n1', triggerX: 1480, kind: 'NINJA_SABOTEUR', x: 1800, y: 248 },
    { id: 's5_m1', triggerX: 1740, kind: 'MORTAR_CREW', x: 2040, y: 248 },
    { id: 's5_c3', triggerX: 1960, kind: 'CARRIER_DRONE', x: 2260, y: 118, dropWeapon: 'HORNET' },
    { id: 's5_mb1', triggerX: 2180, kind: 'MINI_WALKER', x: 2560, y: 234 },
    { id: 's5_c4', triggerX: 2500, kind: 'CARRIER_DRONE', x: 2820, y: 118, dropWeapon: 'WIDOWMAKER', dropGrenade: true },
    { id: 's5_j2', triggerX: 2740, kind: 'JETPACK_RAIDER', x: 3040, y: 120 },
  ];

  const setPieces: SetPieceZone[] = [
    { id: 's5_lowg', kind: 'LOW_GRAVITY', xStart: 560, xEnd: 1536, yTop: 0, yBottom: 320 },
    { id: 's5_las1', kind: 'LASER_GRID', xStart: 1640, xEnd: 1664, yTop: 120, yBottom: 272, periodFrames: 110 },
    { id: 's5_las2', kind: 'LASER_GRID', xStart: 1940, xEnd: 1964, yTop: 120, yBottom: 272, periodFrames: 130 },
    { id: 's5_las3', kind: 'LASER_GRID', xStart: 2220, xEnd: 2244, yTop: 120, yBottom: 272, periodFrames: 100 },
    { id: 's5_esc', kind: 'ESCAPE_SHAFT', xStart: 3150, xEnd: 3800, yTop: 0, yBottom: 320, shuttleX: 3424 },
  ];

  return {
    id: 5,
    name: 'ORBITAL ELEVATOR FORTRESS',
    subtitle: 'SECTOR 05 · THE SEVENTH SUN',
    widthTiles,
    heightTiles,
    tiles: g.tiles,
    palette: {
      skyTop: '#020617',
      skyBottom: '#0F172A',
      groundTop: '#94A3B8',
      groundFill: '#1E293B',
      groundDetail: '#475569',
      platformTop: '#FACC15',
      platformFill: '#713F12',
      hazardColor: '#EF4444',
      accent: '#38BDF8',
    },
    parallax: [
      { speedFactor: 0.08, kind: 'EARTH_ORBIT', primaryColor: '#0B2347', secondaryColor: '#1D4ED8', accentColor: '#93C5FD' },
      { speedFactor: 0.25, kind: 'ELEVATOR_TRUSS', primaryColor: '#1E293B', secondaryColor: '#334155', accentColor: '#38BDF8' },
      { speedFactor: 0.5, kind: 'FORTRESS_CORE_BG', primaryColor: '#0F172A', secondaryColor: '#1E293B', accentColor: '#EF4444' },
    ],
    spawns,
    setPieces,
    bossId: 'SEVENTH_SUN',
    bossArenaX: 198 * TILE_SIZE,
    bossFloorY: 17 * TILE_SIZE,
    spawnY: 230,
    gravityScale: 0.72,
    weather: 'SPARKS',
    musicTheme: 'ORBITAL',
  };
}

export function createStages(): StageConfig[] {
  return [buildStage1(), buildStage2(), buildStage3(), buildStage4(), buildStage5()];
}

export function randomPickupWeapon(): (typeof PICKUPABLE_WEAPONS)[number] {
  return PICKUPABLE_WEAPONS[Math.floor(Math.random() * PICKUPABLE_WEAPONS.length)] ?? 'HELLFAN';
}
