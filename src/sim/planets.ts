import { emptyModifiers, recomputePlanetFields } from './fields';
import { hexKey, hexesInRadius, sectorForAxial } from './hex';
import { createStarterOrders } from './orders';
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
  SectorDef,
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
    layer: 0,
    tier: 1,
    recipeId,
    rotation: 0,
    liftDirection: 'up',
    filterItem: null,
    safetyStockItem: null,
    safetyStockMin: 0,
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
    lineTag: null,
  };
}

function makeEmptyTiles(
  radius: number,
  coreRadius = radius,
  defaultTerrain: TerrainType = 'ground'
): Record<string, HexTile> {
  const tiles: Record<string, HexTile> = {};
  for (const { q, r } of hexesInRadius({ q: 0, r: 0 }, radius)) {
    const k = hexKey(q, r);
    tiles[k] = {
      key: k,
      q,
      r,
      terrain: defaultTerrain,
      ore: null,
      sectorId: sectorForAxial(q, r, coreRadius),
      buildingId: null,
      upperBuildingId: null,
    };
  }
  return tiles;
}

function paintTerrain(
  tiles: Record<string, HexTile>,
  coords: Array<[number, number]>,
  terrain: TerrainType
): void {
  for (const [q, r] of coords) {
    const t = tiles[hexKey(q, r)];
    if (t && !t.buildingId) t.terrain = terrain;
  }
}

function paintOre(
  tiles: Record<string, HexTile>,
  coords: Array<[number, number]>,
  ore: OreType
): void {
  for (const [q, r] of coords) {
    const t = tiles[hexKey(q, r)];
    if (t && t.terrain !== 'rift' && t.terrain !== 'water') {
      t.ore = ore;
    }
  }
}

function makeEmptyPower() {
  return {
    generationMW: 18,
    demandMW: 0,
    ratio: 1,
    renewableMW: 18,
    thermalMW: 0,
    dysonDrawMW: 0,
    batteryStoredMJ: 0,
    batteryCapacityMJ: 0,
    coverageCount: 0,
    totalBuildings: 1,
  };
}

function makeFullUnlockedSector(): Record<string, SectorDef> {
  return {
    sector_core: {
      id: 'sector_core',
      name: '全星开放区',
      subtitle: '已勘探',
      unlockCostCR: 0,
      unlocked: true,
      centerKey: '0,0',
    },
  };
}

/**
 * Radius-10 Terra (331 hexes!) divided into 1 unlocked starter Core Sector (radius 4 = 61 hexes)
 * + 6 purchasable specialized outer Industrial Sectors!
 */
export function createTerraPlanet(): PlanetState {
  const tiles = makeEmptyTiles(10, 4);

  const sectors: Record<string, SectorDef> = {
    sector_core: {
      id: 'sector_core',
      name: '核心起手园区',
      subtitle: '铁/铜/煤/石均衡带 · 61 格',
      unlockCostCR: 0,
      unlocked: true,
      centerKey: '0,0',
    },
    sector_e: {
      id: 'sector_e',
      name: '东区 · 赤道光伏带',
      subtitle: '高光照带 + 富铁铜矿脉',
      unlockCostCR: 300,
      unlocked: false,
      centerKey: '7,0',
    },
    sector_nw: {
      id: 'sector_nw',
      name: '西北 · 风脊能源高地',
      subtitle: '连片高风带 + 富煤与石矿',
      unlockCostCR: 350,
      unlocked: false,
      centerKey: '-4,-4',
    },
    sector_ne: {
      id: 'sector_ne',
      name: '东北 · 北湖化工湾区',
      subtitle: '大面积冷却水域 + 原油油井',
      unlockCostCR: 420,
      unlocked: false,
      centerKey: '4,-7',
    },
    sector_w: {
      id: 'sector_w',
      name: '西区 · 赤道硅谷工业带',
      subtitle: '富硅矿簇 + 赤道光照带',
      unlockCostCR: 500,
      unlocked: false,
      centerKey: '-7,0',
    },
    sector_sw: {
      id: 'sector_sw',
      name: '西南 · 深谷重工地热带',
      subtitle: '裂谷地热位 + 巨型铁煤群',
      unlockCostCR: 600,
      unlocked: false,
      centerKey: '-4,7',
    },
    sector_se: {
      id: 'sector_se',
      name: '东南 · 稀矿深勘特区',
      subtitle: '富油 + 钛/硅稀矿口袋 + 水域',
      unlockCostCR: 750,
      unlocked: false,
      centerKey: '4,4',
    },
  };

  // --- Core Sector (dist <= 4) hand-tuned generous layout ---
  paintTerrain(tiles, [[0, -2], [1, -2], [-2, 3], [-1, 3]], 'water');
  paintTerrain(tiles, [[-3, 1], [-3, 2], [2, -4], [3, -4]], 'wind');
  paintTerrain(tiles, [[4, 0], [-4, 0]], 'solar');
  paintTerrain(tiles, [[2, 1], [-2, -1]], 'rift');

  paintOre(tiles, [[1, 0], [2, 0], [2, -1]], 'iron_ore');
  paintOre(tiles, [[-1, 1], [-2, 1], [-2, 2]], 'copper_ore');
  paintOre(tiles, [[0, 1], [0, 2], [-1, 2]], 'coal');
  paintOre(tiles, [[-1, -1], [-1, -2], [0, -3]], 'stone');
  paintOre(tiles, [[3, -2], [0, -4]], 'crude_oil');

  // --- Sector E (East: Solar Belt + Rich Iron & Copper) ---
  paintTerrain(
    tiles,
    [[5, 0], [6, 0], [7, 0], [8, 0], [9, 0], [6, -1], [7, -1], [8, -1], [5, 1], [6, 1], [7, 1]],
    'solar'
  );
  paintOre(tiles, [[6, -2], [7, -2], [8, -2], [8, -3]], 'iron_ore');
  paintOre(tiles, [[5, 2], [6, 2], [7, 2]], 'copper_ore');
  paintTerrain(tiles, [[9, -2], [8, 1]], 'rift');

  // --- Sector NE (North-East: Cooling Lakes + Oil Fields) ---
  paintTerrain(
    tiles,
    [[2, -5], [3, -5], [3, -6], [4, -6], [2, -6], [5, -7], [5, -8]],
    'water'
  );
  paintOre(tiles, [[1, -6], [1, -7], [4, -7], [4, -8], [6, -7], [6, -8]], 'crude_oil');
  paintOre(tiles, [[2, -8], [3, -8], [3, -9]], 'coal');
  paintTerrain(tiles, [[6, -5], [7, -6]], 'wind');

  // --- Sector NW (North-West: Wind Ridges + Coal & Stone) ---
  paintTerrain(
    tiles,
    [[-1, -5], [-2, -5], [-3, -4], [-4, -3], [-3, -5], [-2, -6], [-1, -7], [0, -7]],
    'wind'
  );
  paintOre(tiles, [[-4, -2], [-5, -2], [-5, -1], [-6, -1]], 'coal');
  paintOre(tiles, [[-2, -4], [-3, -3], [-4, -4], [-3, -6]], 'stone');
  paintOre(tiles, [[-1, -8], [-2, -7]], 'silicon_ore');
  paintTerrain(tiles, [[-5, -4], [-4, -5]], 'rift');

  // --- Sector W (West: Silicon Valley + Equatorial Solar) ---
  paintTerrain(
    tiles,
    [[-5, 0], [-6, 0], [-7, 0], [-8, 0], [-9, 0], [-6, 1], [-7, 1], [-8, 1], [-5, -1], [-6, -1]],
    'solar'
  );
  paintOre(tiles, [[-6, 2], [-7, 2], [-8, 2], [-7, 3], [-8, 3]], 'silicon_ore');
  paintOre(tiles, [[-5, 3], [-6, 3], [-5, 4]], 'copper_ore');
  paintTerrain(tiles, [[-9, 2], [-8, -1]], 'rift');

  // --- Sector SW (South-West: Geothermal Rifts + Heavy Iron & Coal) ---
  paintTerrain(
    tiles,
    [[-1, 5], [-2, 6], [-3, 7], [-4, 7], [-5, 7], [-2, 8], [-1, 8]],
    'rift'
  );
  paintOre(tiles, [[-3, 5], [-4, 5], [-4, 6], [-5, 6], [-6, 6]], 'iron_ore');
  paintOre(tiles, [[-1, 6], [-2, 7], [-1, 7], [0, 7], [0, 8]], 'coal');
  paintTerrain(tiles, [[-3, 8], [-4, 8]], 'wind');

  // --- Sector SE (South-East: Rare Titanium/Silicon Pockets + Oil + Lake) ---
  paintTerrain(tiles, [[2, 5], [3, 5], [2, 6], [3, 6]], 'water');
  paintOre(tiles, [[4, 3], [5, 3], [5, 4], [4, 4]], 'titanium_ore');
  paintOre(tiles, [[1, 6], [1, 7], [2, 7], [3, 7]], 'crude_oil');
  paintOre(tiles, [[4, 5], [5, 5], [6, 4]], 'silicon_ore');
  paintTerrain(tiles, [[1, 8], [2, 8]], 'solar');

  const core = makeBuilding('terra_core', 'core', hexKey(0, 0));
  tiles[hexKey(0, 0)].buildingId = core.id;

  return {
    id: 'terra',
    name: '苍蓝摇篮',
    subtitle: '母星 · 331 格可扩张园区',
    radius: 10,
    solarMult: 1.0,
    windMult: 1.0,
    themeColor: '#EEF2F6',
    accentColor: '#2563EB',
    biome: 'terra',
    unlocked: true,
    sectors,
    tiles,
    buildings: { [core.id]: core },
    beltsL0: {},
    beltsL1: {},
    power: makeEmptyPower(),
    manualExtractCooldown: 0,
  };
}

export function createIgnisPlanet(): PlanetState {
  const tiles = makeEmptyTiles(7, 7);

  paintTerrain(
    tiles,
    [
      [2, 0], [3, 0], [4, 0], [5, 0], [6, 0],
      [-2, 0], [-3, 0], [-4, 0], [-5, 0], [-6, 0],
      [3, -1], [-3, 1], [4, -1], [-4, 1],
    ],
    'solar'
  );
  paintTerrain(
    tiles,
    [[1, 1], [0, 2], [-1, -2], [2, -3], [-3, -1], [3, 1], [-2, 4], [4, -4], [-4, 3]],
    'rift'
  );

  paintOre(tiles, [[1, 0], [1, -1], [2, -1], [2, -2], [3, -2], [4, -2]], 'titanium_ore');
  paintOre(tiles, [[-1, 0], [-1, 1], [-2, 1], [-2, 2], [-3, 2], [-4, 2]], 'silicon_ore');
  paintOre(tiles, [[0, -1], [0, -2], [-1, -1], [1, -3]], 'iron_ore');
  paintOre(tiles, [[0, 1], [1, 2], [2, 2], [2, 3]], 'coal');

  const core = makeBuilding('ignis_core', 'core', hexKey(0, 0));
  tiles[hexKey(0, 0)].buildingId = core.id;

  return {
    id: 'ignis',
    name: '炽岩熔域',
    subtitle: '焦土星 · 富钛高硅 / 地热丰富',
    radius: 7,
    solarMult: 1.7,
    windMult: 0.7,
    themeColor: '#FBF5F0',
    accentColor: '#EA580C',
    biome: 'ignis',
    unlocked: false,
    sectors: makeFullUnlockedSector(),
    tiles,
    buildings: { [core.id]: core },
    beltsL0: {},
    beltsL1: {},
    power: makeEmptyPower(),
    manualExtractCooldown: 0,
  };
}

export function createHeliosPlanet(): PlanetState {
  const tiles = makeEmptyTiles(7, 7);

  for (const t of Object.values(tiles)) {
    if (t.q >= 1 && !(t.q === 0 && t.r === 0)) t.terrain = 'solar';
    else if (t.q === 0 && t.r !== 0) t.terrain = 'wind';
  }
  paintTerrain(tiles, [[1, 2], [1, -3], [-2, 2], [-3, 0], [3, -4], [4, -2]], 'rift');
  paintTerrain(tiles, [[-2, -1], [-3, -1], [-2, 3], [-3, 3]], 'water');

  paintOre(tiles, [[-1, 0], [-1, 1], [-2, 0], [-3, 1]], 'silicon_ore');
  paintOre(tiles, [[-1, -1], [0, -2], [0, -3], [-1, -3]], 'stone');
  paintOre(tiles, [[-1, 2], [0, 2], [0, 3], [-1, 4]], 'copper_ore');
  paintOre(tiles, [[2, -1], [2, -2], [3, -2]], 'titanium_ore');
  paintOre(tiles, [[-3, 2], [-4, 2], [-4, 3]], 'iron_ore');

  const core = makeBuilding('helios_core', 'core', hexKey(0, 0));
  tiles[hexKey(0, 0)].buildingId = core.id;

  return {
    id: 'helios',
    name: '永昼观星台',
    subtitle: '潮汐锁定星 · 2.0× 戴森发射基地',
    radius: 7,
    solarMult: 2.0,
    windMult: 1.4,
    themeColor: '#FAF8F0',
    accentColor: '#CA8A04',
    biome: 'helios',
    unlocked: false,
    sectors: makeFullUnlockedSector(),
    tiles,
    buildings: { [core.id]: core },
    beltsL0: {},
    beltsL1: {},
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
    version: 2,
    mode: 'campaign',
    simTime: 0,
    speed: 1,
    activePlanetId: 'terra',
    planets: { terra, ignis, helios },
    stockpile: {
      iron_ingot: 180,
      copper_ingot: 130,
      gear: 40,
      glass: 60,
      circuit: 50,
      coil: 40,
    },
    safetyThresholds: {
      iron_ingot: 30,
      copper_ingot: 25,
      circuit: 15,
    },
    credits: 200,
    reputation: 60,
    orders: createStarterOrders(0),
    priorityOrderId: 'ord_wo_001',
    orderHistory: [],
    incidents: [
      {
        id: 'inc_starter_grant',
        kind: 'bulk_spot_deal',
        department: '采购部 WMS',
        title: '新厂开业供应链特惠：升阶备件包',
        description: '园区供应商提供开业 5 折备件：支付 100 CR 即可入库 18 精密齿轮 + 12 电路板，足够将 3 座主力设备直接原地升阶至 Mk.II！',
        costCR: 100,
        offerItems: { gear: 18, circuit: 12 },
        spawnedAtSim: 0,
      },
    ],
    incidentTimer: 0,
    nextOrderSeq: 4,
    orderSpawnTimer: 0,
    onboardingStep: 0,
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
    activeTechId: 'multi_layer_belt',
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
      iron_ingot: 260,
      copper_ingot: 180,
      gear: 60,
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
      gear: 80,
      glass: 180,
      circuit: 140,
      coil: 100,
    },
    solarMult: 1.6,
    windMult: 0.8,
    biome: 'ignis',
  },
  {
    id: 'ch_sky_weave',
    name: '立体高架立交术',
    subtitle: '37 格 L0/L1 双层跨谷物流',
    description: '裂谷将铁/铜/硅岛屿隔开。运用垂直升降梯与 L1 高架传送带跨越地形，实现处理器 ≥ 8/分钟。',
    radius: 3,
    targetItem: 'processor',
    targetRatePerMin: 8,
    sustainSec: 5,
    sRankMetric: 'belts',
    sRankThreshold: 14,
    aRankThreshold: 22,
    unlockedTechs: ['multi_layer_belt', 'solar_thermal', 'high_speed_belt'],
    startingStockpile: {
      iron_ingot: 400,
      copper_ingot: 250,
      gear: 120,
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
    unlockedTechs: ['multi_layer_belt', 'fluid_chem', 'solar_thermal', 'resonance_tech', 'high_speed_belt', 'dyson_swarm'],
    startingStockpile: {
      iron_ingot: 380,
      copper_ingot: 260,
      gear: 100,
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
  const tiles = makeEmptyTiles(def.radius, def.radius);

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
  } else if (def.id === 'ch_sky_weave') {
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
    themeColor: def.biome === 'ignis' ? '#FBF5F0' : def.biome === 'helios' ? '#FAF8F0' : '#EEF2F6',
    accentColor: def.biome === 'ignis' ? '#EA580C' : def.biome === 'helios' ? '#CA8A04' : '#2563EB',
    biome: def.biome,
    unlocked: true,
    sectors: makeFullUnlockedSector(),
    tiles,
    buildings: { [core.id]: core },
    beltsL0: {},
    beltsL1: {},
    power: makeEmptyPower(),
    manualExtractCooldown: 0,
  };

  const state: GameState = {
    version: 2,
    mode: 'challenge',
    simTime: 0,
    speed: 1,
    activePlanetId: def.id,
    planets: { [def.id]: planet },
    stockpile: { ...def.startingStockpile },
    safetyThresholds: {},
    credits: 0,
    reputation: 100,
    orders: [],
    orderHistory: [],
    nextOrderSeq: 1,
    orderSpawnTimer: 0,
    onboardingStep: 5,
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
      beltsUsed: 0,
      currentRatePerMin: 0,
    },
    challengeBestRanks: { ...bestRanks },
    nextId: 100,
    lastSavedAt: Date.now(),
  };

  recomputePlanetFields(planet, state);
  return state;
}
