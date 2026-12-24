import { emptyModifiers, recomputePlanetFields } from './fields';
import { hexKey, hexesInRadius } from './hex';
import type {
  BuildingInstance,
  BuildingType,
  ChallengeDef,
  DysonState,
  GameState,
  HexTile,
  OreType,
  PlanetState,
  RecipeId,
  TerrainType,
} from './types';

function makeBuilding(
  id: string,
  type: BuildingType,
  key: string,
  recipeId: RecipeId | null = null
): BuildingInstance {
  return {
    id,
    type,
    hexKey: key,
    recipeId,
    rotation: 0,
    progress: 0,
    inputBuffer: {},
    outputBuffer: {},
    fuelBuffer: {},
    fuelEnergyLeft: 0,
    currentFuelItem: null,
    uploadToStockpile: type === 'depot',
    rayMode: 'power',
    logisticsSlots:
      type === 'logistics_tower'
        ? [
            { item: null, mode: 'off', buffer: 0, capacity: 40 },
            { item: null, mode: 'off', buffer: 0, capacity: 40 },
            { item: null, mode: 'off', buffer: 0, capacity: 40 },
          ]
        : [],
    status: 'idle',
    modifiers: emptyModifiers(),
    lastProducedItem: null,
    launchCooldown: 0,
  };
}

function makeEmptyTiles(radius: number, defaultTerrain: TerrainType = 'ground'): Record<string, HexTile> {
  const tiles: Record<string, HexTile> = {};
  for (const { q, r } of hexesInRadius({ q: 0, r: 0 }, radius)) {
    const k = hexKey(q, r);
    tiles[k] = { key: k, q, r, terrain: defaultTerrain, ore: null, buildingId: null };
  }
  return tiles;
}

function paintTerrain(tiles: Record<string, HexTile>, coords: Array<[number, number]>, terrain: TerrainType): void {
  for (const [q, r] of coords) {
    const t = tiles[hexKey(q, r)];
    if (t && !t.buildingId) t.terrain = terrain;
  }
}

function paintOre(tiles: Record<string, HexTile>, coords: Array<[number, number]>, ore: OreType): void {
  for (const [q, r] of coords) {
    const t = tiles[hexKey(q, r)];
    if (t && t.terrain !== 'rift' && t.terrain !== 'water') {
      t.ore = ore;
    }
  }
}

function makeEmptyPower() {
  return {
    generationMW: 12,
    demandMW: 0,
    ratio: 1,
    renewableMW: 12,
    thermalMW: 0,
    dysonDrawMW: 0,
    coverageCount: 0,
    totalBuildings: 1,
  };
}

export function createTerraPlanet(): PlanetState {
  const tiles = makeEmptyTiles(6);

  // Scenic lakes (cooling + chem boost)
  paintTerrain(
    tiles,
    [
      [0, -2],
      [1, -2],
      [-2, 3],
      [-1, 3],
      [3, -1],
      [3, 0],
    ],
    'water'
  );

  // High wind ridges
  paintTerrain(
    tiles,
    [
      [-3, 1],
      [-3, 2],
      [-4, 2],
      [2, -4],
      [3, -4],
      [3, -5],
      [1, 4],
      [0, 5],
    ],
    'wind'
  );

  // Equatorial solar bands on flanks
  paintTerrain(
    tiles,
    [
      [4, 0],
      [5, 0],
      [6, 0],
      [-4, 0],
      [-5, 0],
      [-6, 0],
      [5, -1],
      [4, 1],
      [-5, 1],
      [-4, -1],
    ],
    'solar'
  );

  // Strategic canyon rifts creating interesting rail weaving corridors
  paintTerrain(
    tiles,
    [
      [2, 1],
      [2, 2],
      [-2, -1],
      [-3, 0],
      [0, 3],
      [1, 3],
      [4, -3],
      [-1, -4],
    ],
    'rift'
  );

  // Hand-tuned rich starter clusters near Core (within radius 2-3!)
  paintOre(
    tiles,
    [
      [2, -1],
      [2, 0],
      [1, 0], // easy adjacency to core!
      [4, -2],
      [5, -2],
    ],
    'iron_ore'
  );
  paintOre(
    tiles,
    [
      [-1, 1],
      [-2, 1],
      [-2, 2],
      [-4, 3],
      [-3, 4],
    ],
    'copper_ore'
  );
  paintOre(
    tiles,
    [
      [0, 1],
      [0, 2],
      [-1, 2],
      [2, 4],
      [1, 5],
    ],
    'coal'
  );
  paintOre(
    tiles,
    [
      [-1, -1],
      [-1, -2],
      [0, -3],
      [-3, -2],
    ],
    'stone'
  );

  // Crude oil wells at outer rim
  paintOre(
    tiles,
    [
      [0, -4],
      [1, -5],
      [3, 2],
      [2, 3],
      [-5, 3],
      [-4, 4],
    ],
    'crude_oil'
  );

  // One small silicon pocket on Terra rim so stone fallback isn't mandatory forever
  paintOre(
    tiles,
    [
      [-2, -3],
      [-3, -3],
    ],
    'silicon_ore'
  );

  const core = makeBuilding('terra_core', 'core', hexKey(0, 0));
  tiles[hexKey(0, 0)].buildingId = core.id;

  return {
    id: 'terra',
    name: '苍蓝摇篮',
    subtitle: '母星 · 均衡工业带',
    radius: 6,
    solarMult: 1.0,
    windMult: 1.0,
    themeColor: '#0E2438',
    accentColor: '#38BDF8',
    biome: 'terra',
    unlocked: true,
    tiles,
    buildings: { [core.id]: core },
    rails: [],
    power: makeEmptyPower(),
    manualExtractCooldown: 0,
  };
}

export function createIgnisPlanet(): PlanetState {
  const tiles = makeEmptyTiles(5);

  // Rich equatorial solar bands
  paintTerrain(
    tiles,
    [
      [2, 0],
      [3, 0],
      [4, 0],
      [5, 0],
      [-2, 0],
      [-3, 0],
      [-4, 0],
      [-5, 0],
      [3, -1],
      [-3, 1],
      [2, -1],
      [-2, 1],
    ],
    'solar'
  );

  // Lava rifts (zero water on Ignis -> forces cryo radiators!)
  paintTerrain(
    tiles,
    [
      [1, 1],
      [0, 2],
      [-1, -2],
      [2, -3],
      [-3, -1],
      [3, 1],
      [-2, 4],
    ],
    'rift'
  );

  // Abundant Titanium & Silicon
  paintOre(
    tiles,
    [
      [1, 0],
      [1, -1],
      [2, -1],
      [2, -2],
      [3, -2],
    ],
    'titanium_ore'
  );
  paintOre(
    tiles,
    [
      [-1, 0],
      [-1, 1],
      [-2, 1],
      [-2, 2],
      [-3, 2],
    ],
    'silicon_ore'
  );
  paintOre(
    tiles,
    [
      [0, -1],
      [0, -2],
      [-1, -1],
    ],
    'iron_ore'
  );
  paintOre(
    tiles,
    [
      [0, 1],
      [1, 2],
      [2, 2],
    ],
    'coal'
  );

  const core = makeBuilding('ignis_core', 'core', hexKey(0, 0));
  tiles[hexKey(0, 0)].buildingId = core.id;

  return {
    id: 'ignis',
    name: '炽岩熔域',
    subtitle: '焦土星 · 富钛高硅 / 无水域',
    radius: 5,
    solarMult: 1.7,
    windMult: 0.7,
    themeColor: '#2B1612',
    accentColor: '#F97316',
    biome: 'ignis',
    unlocked: false,
    tiles,
    buildings: { [core.id]: core },
    rails: [],
    power: makeEmptyPower(),
    manualExtractCooldown: 0,
  };
}

export function createHeliosPlanet(): PlanetState {
  const tiles = makeEmptyTiles(5);

  // Half-planet perpetual daylight solar side (q >= 1)
  for (const t of Object.values(tiles)) {
    if (t.q >= 1 && !(t.q === 0 && t.r === 0)) {
      t.terrain = 'solar';
    } else if (t.q === 0 && t.r !== 0) {
      t.terrain = 'wind';
    }
  }

  // Dramatic terminator canyons
  paintTerrain(
    tiles,
    [
      [1, 2],
      [1, -3],
      [-2, 2],
      [-3, 0],
      [3, -4],
    ],
    'rift'
  );

  // Water pools on night side
  paintTerrain(
    tiles,
    [
      [-2, -1],
      [-3, -1],
      [-2, 3],
    ],
    'water'
  );

  paintOre(
    tiles,
    [
      [-1, 0],
      [-1, 1],
      [-2, 0],
    ],
    'silicon_ore'
  );
  paintOre(
    tiles,
    [
      [-1, -1],
      [0, -2],
      [0, -3],
    ],
    'stone'
  );
  paintOre(
    tiles,
    [
      [-1, 2],
      [0, 2],
      [0, 3],
    ],
    'copper_ore'
  );
  paintOre(
    tiles,
    [
      [2, -1],
      [2, -2],
    ],
    'titanium_ore'
  );
  paintOre(
    tiles,
    [
      [-3, 2],
      [-4, 2],
    ],
    'iron_ore'
  );

  const core = makeBuilding('helios_core', 'core', hexKey(0, 0));
  tiles[hexKey(0, 0)].buildingId = core.id;

  return {
    id: 'helios',
    name: '永昼观星台',
    subtitle: '潮汐锁定星 · 戴森发射圣地',
    radius: 5,
    solarMult: 2.0,
    windMult: 1.4,
    themeColor: '#282210',
    accentColor: '#FBBF24',
    biome: 'helios',
    unlocked: false,
    tiles,
    buildings: { [core.id]: core },
    rails: [],
    power: makeEmptyPower(),
    manualExtractCooldown: 0,
  };
}

export function createInitialDyson(): DysonState {
  return {
    sailsLaunched: 0,
    sailsInOrbit: 0,
    rocketsLaunched: 0,
    shellProgress: 0,
    sailPowerMW: 0,
    shellPowerMW: 0,
    totalPowerMW: 0,
    drawnPowerMW: 0,
    availablePowerMW: 0,
  };
}

export function createEmptyBucket(timeSec = 0) {
  return { timeSec, produced: {}, consumed: {} };
}

export function createInitialCampaignState(): GameState {
  const terra = createTerraPlanet();
  const ignis = createIgnisPlanet();
  const helios = createHeliosPlanet();

  const state: GameState = {
    version: 1,
    mode: 'campaign',
    simTime: 0,
    speed: 1,
    activePlanetId: 'terra',
    planets: { terra, ignis, helios },
    stockpile: {
      iron_ingot: 160,
      copper_ingot: 120,
      glass: 60,
      circuit: 50,
      coil: 40,
    },
    globalMatrices: {
      blue_matrix: 0,
      red_matrix: 0,
      yellow_matrix: 0,
      green_matrix: 0,
      white_matrix: 0,
    },
    totalProduced: {},
    unlockedTechs: [],
    infiniteLevels: { inf_mining: 0, inf_speed: 0, inf_dyson: 0 },
    activeTechId: 'fluid_chem',
    techProgress: {},
    completedMilestones: [],
    dyson: createInitialDyson(),
    rateHistory: [],
    currentBucket: createEmptyBucket(0),
    currentRatesPerMin: {},
    currentConsumeRatesPerMin: {},
    victoryAchieved: false,
    endlessMode: false,
    challenge: null,
    challengeBestRanks: {},
    nextId: 100,
    lastSavedAt: Date.now(),
  };

  for (const p of Object.values(state.planets)) {
    recomputePlanetFields(p, state);
  }
  return state;
}

export const CHALLENGES: ChallengeDef[] = [
  {
    id: 'ch_blue_compact',
    name: '微型蓝糖工坊',
    subtitle: '19 格紧凑蓝图谜题',
    description: '在仅有 19 格的微型小行星上实现电磁矩阵（蓝糖）稳定 ≥ 12/分钟（持续 5 秒）。',
    radius: 2,
    targetItem: 'blue_matrix',
    targetRatePerMin: 12,
    sustainSec: 5,
    sRankMetric: 'buildings',
    sRankThreshold: 10,
    aRankThreshold: 13,
    unlockedTechs: [],
    startingStockpile: {
      iron_ingot: 240,
      copper_ingot: 180,
      glass: 100,
      circuit: 80,
      coil: 60,
    },
    solarMult: 1.0,
    windMult: 1.4,
    biome: 'terra',
  },
  {
    id: 'ch_thermal_maze',
    name: '散热迷宫',
    subtitle: '37 格热控与共振考验',
    description: '无水域灼热岩星上达成能量矩阵（红糖）≥ 12/分钟，且全场保持 0 台过热建筑。',
    radius: 3,
    targetItem: 'red_matrix',
    targetRatePerMin: 12,
    sustainSec: 5,
    requireNoOverheat: true,
    sRankMetric: 'buildings',
    sRankThreshold: 16,
    aRankThreshold: 21,
    unlockedTechs: ['fluid_chem', 'solar_thermal', 'resonance_tech'],
    startingStockpile: {
      iron_ingot: 320,
      copper_ingot: 220,
      glass: 180,
      circuit: 140,
      coil: 100,
    },
    solarMult: 1.6,
    windMult: 0.8,
    biome: 'ignis',
  },
  {
    id: 'ch_rail_weave',
    name: '磁轨立交术',
    subtitle: '37 格跨裂谷非交叉布线',
    description: '裂谷将铁/铜/硅岛屿隔开。用尽可能少的立交枢纽铺设磁轨，实现处理器 ≥ 8/分钟。',
    radius: 3,
    targetItem: 'processor',
    targetRatePerMin: 8,
    sustainSec: 5,
    sRankMetric: 'junctions',
    sRankThreshold: 2,
    aRankThreshold: 4,
    unlockedTechs: ['solar_thermal', 'high_speed_rail'],
    startingStockpile: {
      iron_ingot: 400,
      copper_ingot: 250,
      glass: 160,
      circuit: 120,
      coil: 80,
    },
    solarMult: 1.2,
    windMult: 1.2,
    biome: 'terra',
  },
  {
    id: 'ch_mini_dyson',
    name: '迷你戴森阵',
    subtitle: '37 格潮汐永昼弹射矩阵',
    description: '依托潮汐星永昼光照带与石墨烯产线，实现太阳帆发射 ≥ 18/分钟且供电率 100%。',
    radius: 3,
    targetItem: 'solar_sail',
    targetRatePerMin: 18,
    sustainSec: 5,
    requireStablePower: true,
    sRankMetric: 'buildings',
    sRankThreshold: 16,
    aRankThreshold: 22,
    unlockedTechs: ['fluid_chem', 'solar_thermal', 'resonance_tech', 'high_speed_rail', 'dyson_swarm'],
    startingStockpile: {
      iron_ingot: 380,
      copper_ingot: 260,
      glass: 200,
      circuit: 160,
      coil: 140,
      titanium_ingot: 160,
      processor: 100,
    },
    solarMult: 2.0,
    windMult: 1.2,
    biome: 'helios',
  },
];

export function createChallengeState(
  challengeId: string,
  bestRanks: Record<string, 'S' | 'A' | 'B'> = {}
): GameState {
  const def = CHALLENGES.find((c) => c.id === challengeId) ?? CHALLENGES[0];
  const tiles = makeEmptyTiles(def.radius);

  if (def.id === 'ch_blue_compact') {
    paintOre(tiles, [[1, 0], [2, 0]], 'iron_ore');
    paintOre(tiles, [[-1, 0], [-2, 0]], 'copper_ore');
    paintTerrain(tiles, [[0, -2], [1, -2]], 'wind');
    paintTerrain(tiles, [[0, 2]], 'water');
  } else if (def.id === 'ch_thermal_maze') {
    paintOre(tiles, [[1, 0], [2, 0], [1, -1]], 'coal');
    paintOre(tiles, [[-1, 0], [-2, 0], [-1, 1]], 'crude_oil');
    paintTerrain(tiles, [[0, -2], [2, -2], [-2, 2], [2, -1]], 'solar');
    paintTerrain(tiles, [[0, 2], [-1, -2]], 'rift');
  } else if (def.id === 'ch_rail_weave') {
    paintOre(tiles, [[-2, 0], [-3, 0]], 'iron_ore');
    paintOre(tiles, [[2, -2], [3, -2]], 'copper_ore');
    paintOre(tiles, [[0, 2], [0, 3]], 'silicon_ore');
    paintOre(tiles, [[2, 1]], 'coal');
    paintTerrain(tiles, [[-1, -1], [1, -1], [1, 1], [-1, 2]], 'rift');
    paintTerrain(tiles, [[2, 0], [-2, 2]], 'solar');
  } else if (def.id === 'ch_mini_dyson') {
    for (const t of Object.values(tiles)) {
      if (t.q >= 1) t.terrain = 'solar';
    }
    paintOre(tiles, [[-1, 0], [-2, 0]], 'coal');
    paintOre(tiles, [[-1, 1], [-2, 1]], 'crude_oil');
    paintOre(tiles, [[0, -1], [0, -2]], 'stone');
    paintTerrain(tiles, [[-2, -1], [-1, -1]], 'water');
  }

  const core = makeBuilding(`${def.id}_core`, 'core', hexKey(0, 0));
  tiles[hexKey(0, 0)].buildingId = core.id;

  const planet: PlanetState = {
    id: def.id,
    name: def.name,
    subtitle: def.subtitle,
    radius: def.radius,
    solarMult: def.solarMult,
    windMult: def.windMult,
    themeColor: def.biome === 'ignis' ? '#2B1612' : def.biome === 'helios' ? '#282210' : '#0E2438',
    accentColor: def.biome === 'ignis' ? '#F97316' : def.biome === 'helios' ? '#FBBF24' : '#38BDF8',
    biome: def.biome,
    unlocked: true,
    tiles,
    buildings: { [core.id]: core },
    rails: [],
    power: makeEmptyPower(),
    manualExtractCooldown: 0,
  };

  const state: GameState = {
    version: 1,
    mode: 'challenge',
    simTime: 0,
    speed: 1,
    activePlanetId: def.id,
    planets: { [def.id]: planet },
    stockpile: { ...def.startingStockpile },
    globalMatrices: {
      blue_matrix: 0,
      red_matrix: 0,
      yellow_matrix: 0,
      green_matrix: 0,
      white_matrix: 0,
    },
    totalProduced: {},
    unlockedTechs: [...def.unlockedTechs],
    infiniteLevels: { inf_mining: 0, inf_speed: 0, inf_dyson: 0 },
    activeTechId: null,
    techProgress: {},
    completedMilestones: [],
    dyson: createInitialDyson(),
    rateHistory: [],
    currentBucket: createEmptyBucket(0),
    currentRatesPerMin: {},
    currentConsumeRatesPerMin: {},
    victoryAchieved: false,
    endlessMode: false,
    challenge: {
      challengeId: def.id,
      sustainTimer: 0,
      completed: false,
      rank: null,
      buildingsUsed: 0,
      junctionsUsed: 0,
      currentRatePerMin: 0,
    },
    challengeBestRanks: { ...bestRanks },
    nextId: 100,
    lastSavedAt: Date.now(),
  };

  recomputePlanetFields(planet, state);
  return state;
}
