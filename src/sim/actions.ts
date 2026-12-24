import {
  BUILDINGS,
  FOUND_COST,
  RAIL_STEP_COST,
  TECHS,
  addStockpile,
  deductStockpile,
  hasStockpile,
  inferDefaultRecipe,
} from './catalog';
import { emptyModifiers, recomputePlanetFields } from './fields';
import { findRailPath, hexDistanceKeys, railCostSteps } from './hex';
import type {
  BuildingInstance,
  BuildingType,
  GameState,
  ItemId,
  LogisticsSlotMode,
  RecipeId,
  TechId,
  VisualEvent,
} from './types';

export interface ActionResult {
  ok: boolean;
  reason?: string;
}

export function canPlaceBuilding(
  state: GameState,
  planetId: string,
  hexKey: string,
  type: BuildingType
): ActionResult {
  const planet = state.planets[planetId];
  if (!planet) return { ok: false, reason: '星球不存在' };
  const tile = planet.tiles[hexKey];
  if (!tile) return { ok: false, reason: '超出星球范围' };
  if (tile.buildingId) return { ok: false, reason: '该格已有建筑' };
  if (tile.terrain === 'rift') return { ok: false, reason: '裂谷地形不可建造（可使用地基重塑）' };
  if (tile.terrain === 'water') return { ok: false, reason: '水域不可建造建筑' };

  const def = BUILDINGS[type];
  if (def.requiredTech && !state.unlockedTechs.includes(def.requiredTech)) {
    return { ok: false, reason: `需要科技：${TECHS[def.requiredTech].name}` };
  }
  if (def.placeOn === 'ore_only' && !tile.ore) {
    return { ok: false, reason: '采矿机只能建在矿脉上' };
  }
  if (type === 'junction') {
    // Allow building a junction on empty tile even if 1 rail passes through? No, build on empty first.
    const usedByRail = planet.rails.some((r) => r.path.slice(1, -1).includes(hexKey));
    if (usedByRail) return { ok: false, reason: '该格已被磁轨占用，请先拆除磁轨再建立交' };
  } else {
    const usedByRail = planet.rails.some((r) => r.path.slice(1, -1).includes(hexKey));
    if (usedByRail) return { ok: false, reason: '该格铺设有磁轨' };
  }

  if (!hasStockpile(state.stockpile, def.cost)) {
    return { ok: false, reason: '建造库存不足' };
  }
  return { ok: true };
}

export function placeBuilding(
  state: GameState,
  hexKey: string,
  type: BuildingType,
  onVisualEvent?: (e: VisualEvent) => void
): ActionResult {
  const check = canPlaceBuilding(state, state.activePlanetId, hexKey, type);
  if (!check.ok) return check;

  const planet = state.planets[state.activePlanetId];
  const tile = planet.tiles[hexKey];
  const def = BUILDINGS[type];

  deductStockpile(state.stockpile, def.cost);

  const id = `b_${state.nextId++}`;
  const recipeId = inferDefaultRecipe(planet, hexKey, type, state.unlockedTechs);
  const inst: BuildingInstance = {
    id,
    type,
    hexKey,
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

  planet.buildings[id] = inst;
  tile.buildingId = id;
  recomputePlanetFields(planet, state);
  onVisualEvent?.({ kind: 'place', planetId: planet.id, hexKey, buildingType: type });
  return { ok: true };
}

export function demolishAt(
  state: GameState,
  hexKey: string,
  onVisualEvent?: (e: VisualEvent) => void
): ActionResult {
  const planet = state.planets[state.activePlanetId];
  const tile = planet.tiles[hexKey];
  if (!tile) return { ok: false, reason: '无效坐标' };

  if (tile.buildingId) {
    const b = planet.buildings[tile.buildingId];
    if (!b) return { ok: false };
    if (b.type === 'core') return { ok: false, reason: '星港核心不可拆除' };

    // 100% refund!
    addStockpile(state.stockpile, BUILDINGS[b.type].cost);

    // Refund rails connected to or passing through this building
    const removedRails = planet.rails.filter(
      (r) => r.fromBuildingId === b.id || r.toBuildingId === b.id || r.path.includes(hexKey)
    );
    for (const r of removedRails) {
      const steps = railCostSteps(r.path);
      addStockpile(state.stockpile, { iron_ingot: steps * (RAIL_STEP_COST.iron_ingot ?? 2) });
    }
    planet.rails = planet.rails.filter(
      (r) => r.fromBuildingId !== b.id && r.toBuildingId !== b.id && !r.path.includes(hexKey)
    );

    delete planet.buildings[b.id];
    tile.buildingId = null;
    recomputePlanetFields(planet, state);
    onVisualEvent?.({ kind: 'demolish', planetId: planet.id, hexKey });
    return { ok: true };
  }

  // If no building, demolish any Mag-Rail passing through this hex
  const passing = planet.rails.find((r) => r.path.slice(1, -1).includes(hexKey));
  if (passing) {
    removeMagRail(state, passing.id);
    onVisualEvent?.({ kind: 'demolish', planetId: planet.id, hexKey });
    return { ok: true };
  }

  return { ok: false, reason: '无可拆除目标' };
}

export function createMagRail(
  state: GameState,
  fromKey: string,
  toKey: string
): ActionResult {
  const planet = state.planets[state.activePlanetId];
  if (!planet) return { ok: false, reason: '星球不存在' };

  const fromTile = planet.tiles[fromKey];
  const toTile = planet.tiles[toKey];
  if (!fromTile?.buildingId || !toTile?.buildingId) {
    return { ok: false, reason: '磁轨起点与终点必须是建筑' };
  }
  const srcB = planet.buildings[fromTile.buildingId];
  const dstB = planet.buildings[toTile.buildingId];
  if (!srcB || !dstB) return { ok: false };

  const exists = planet.rails.some(
    (r) => r.fromBuildingId === srcB.id && r.toBuildingId === dstB.id
  );
  if (exists) return { ok: false, reason: '两座建筑间已有同向磁轨' };

  if (hexDistanceKeys(fromKey, toKey) === 1) {
    return { ok: false, reason: '相邻建筑已自动连通，无需磁轨' };
  }

  const found = findRailPath(planet, fromKey, toKey);
  if (!found.path) {
    return { ok: false, reason: found.reason ?? '无法寻路' };
  }

  const steps = railCostSteps(found.path);
  const cost = { iron_ingot: steps * (RAIL_STEP_COST.iron_ingot ?? 2) };
  if (!hasStockpile(state.stockpile, cost)) {
    return { ok: false, reason: `需要 ${cost.iron_ingot} 铁块` };
  }

  deductStockpile(state.stockpile, cost);
  planet.rails.push({
    id: `r_${state.nextId++}`,
    fromBuildingId: srcB.id,
    toBuildingId: dstB.id,
    fromHex: fromKey,
    toHex: toKey,
    path: found.path,
    itemFilter: null,
    transferAccum: 0,
    totalMoved: 0,
    activeFlow: 0,
  });
  return { ok: true };
}

export function removeMagRail(state: GameState, railId: string): ActionResult {
  const planet = state.planets[state.activePlanetId];
  const idx = planet.rails.findIndex((r) => r.id === railId);
  if (idx === -1) return { ok: false };
  const rail = planet.rails[idx];
  const steps = railCostSteps(rail.path);
  addStockpile(state.stockpile, { iron_ingot: steps * (RAIL_STEP_COST.iron_ingot ?? 2) });
  planet.rails.splice(idx, 1);
  return { ok: true };
}

export function terraformRift(state: GameState, hexKey: string): ActionResult {
  if (!state.unlockedTechs.includes('resonance_tech')) {
    return { ok: false, reason: '需要科技：共振与重塑' };
  }
  const planet = state.planets[state.activePlanetId];
  const tile = planet.tiles[hexKey];
  if (!tile || tile.terrain !== 'rift') {
    return { ok: false, reason: '只能重塑裂谷地形' };
  }
  if (!hasStockpile(state.stockpile, FOUND_COST)) {
    return { ok: false, reason: '需要 10 玻璃 + 10 铁块' };
  }
  deductStockpile(state.stockpile, FOUND_COST);
  tile.terrain = 'ground';
  return { ok: true };
}

export function setBuildingRecipe(
  state: GameState,
  buildingId: string,
  recipeId: RecipeId
): ActionResult {
  const planet = state.planets[state.activePlanetId];
  const b = planet.buildings[buildingId];
  if (!b) return { ok: false };
  b.recipeId = recipeId;
  b.progress = 0;
  // Clear incompatible input items back to stockpile gently
  for (const [k, v] of Object.entries(b.inputBuffer)) {
    if (v && v > 0) {
      addStockpile(state.stockpile, { [k as ItemId]: Math.floor(v) });
    }
  }
  b.inputBuffer = {};
  return { ok: true };
}

export function setLogisticsSlot(
  state: GameState,
  buildingId: string,
  slotIndex: number,
  item: ItemId | null,
  mode: LogisticsSlotMode
): ActionResult {
  const planet = state.planets[state.activePlanetId];
  const b = planet.buildings[buildingId];
  if (!b || b.type !== 'logistics_tower') return { ok: false };
  const slot = b.logisticsSlots[slotIndex];
  if (!slot) return { ok: false };
  if (slot.item !== item && slot.buffer > 0 && slot.item) {
    addStockpile(state.stockpile, { [slot.item]: Math.floor(slot.buffer) });
    slot.buffer = 0;
  }
  slot.item = item;
  slot.mode = mode;
  return { ok: true };
}

export function toggleRayReceiverMode(state: GameState, buildingId: string): ActionResult {
  const planet = state.planets[state.activePlanetId];
  const b = planet.buildings[buildingId];
  if (!b || b.type !== 'ray_receiver') return { ok: false };
  if (b.rayMode === 'power') {
    if (!state.unlockedTechs.includes('dyson_shell')) {
      return { ok: false, reason: '需要科技：戴森壳层工程' };
    }
    b.rayMode = 'photon';
  } else {
    b.rayMode = 'power';
  }
  b.progress = 0;
  recomputePlanetFields(planet, state);
  return { ok: true };
}

export function toggleDepotUpload(state: GameState, buildingId: string): ActionResult {
  const planet = state.planets[state.activePlanetId];
  const b = planet.buildings[buildingId];
  if (!b || b.type !== 'depot') return { ok: false };
  b.uploadToStockpile = !b.uploadToStockpile;
  return { ok: true };
}

export function manualCoreExtract(state: GameState): ActionResult {
  const planet = state.planets[state.activePlanetId];
  if (!planet || planet.manualExtractCooldown > 0) {
    return { ok: false, reason: '核心开采充能中' };
  }
  addStockpile(state.stockpile, { iron_ingot: 6, copper_ingot: 4 });
  planet.manualExtractCooldown = 0.8;
  return { ok: true };
}

export function selectActiveTech(state: GameState, techId: TechId | null): ActionResult {
  if (techId === null) {
    state.activeTechId = null;
    return { ok: true };
  }
  const def = TECHS[techId];
  if (!def) return { ok: false };
  if (!def.infinite && state.unlockedTechs.includes(techId)) {
    return { ok: false, reason: '已完成该科技' };
  }
  if (!def.requires.every((r) => state.unlockedTechs.includes(r))) {
    return { ok: false, reason: '前置科技未完成' };
  }
  if (state.activeTechId !== techId) {
    state.techProgress = {};
    state.activeTechId = techId;
  }
  return { ok: true };
}

export function switchPlanet(state: GameState, planetId: string): ActionResult {
  const p = state.planets[planetId];
  if (!p) return { ok: false, reason: '星球不存在' };
  if (!p.unlocked) return { ok: false, reason: '尚未解锁该星球航线' };
  state.activePlanetId = planetId;
  return { ok: true };
}

/**
 * Optional one-click starter layout on Terra so players can immediately watch
 * adjacency auto-flow, smelters, assemblers, and Blue Matrix research running.
 */
export function loadDemoStarterFactory(state: GameState): ActionResult {
  if (state.mode !== 'campaign') return { ok: false, reason: '仅主线模式可用' };
  const terra = state.planets.terra;
  if (!terra) return { ok: false };

  state.activePlanetId = 'terra';
  // Give a clean boost so demo placement never stalls on resources
  addStockpile(state.stockpile, { iron_ingot: 120, copper_ingot: 80, glass: 40, circuit: 30, coil: 20 });

  const plan: Array<{ q: number; r: number; type: BuildingType; recipe?: RecipeId }> = [
    { q: 1, r: 0, type: 'miner' }, // iron_ore
    { q: 2, r: -1, type: 'miner' }, // iron_ore
    { q: -1, r: 1, type: 'miner' }, // copper_ore
    { q: 1, r: -1, type: 'smelter', recipe: 'iron_ingot' }, // adjacent iron miner (1,0) & (2,-1)
    { q: 1, r: 1, type: 'smelter', recipe: 'magnet' }, // adjacent iron miner (1,0)
    { q: -1, r: 0, type: 'smelter', recipe: 'copper_ingot' }, // adjacent copper miner (-1,1)
    { q: 0, r: -1, type: 'assembler', recipe: 'circuit' }, // near iron_ingot (1,-1) & copper_ingot (-1,0)
    { q: -2, r: 0, type: 'wind_turbine' },
    { q: 2, r: 0, type: 'power_pylon' },
    { q: 0, r: 1, type: 'miner' }, // coal
    { q: 0, r: 2, type: 'thermal_gen' },
  ];

  for (const step of plan) {
    const k = `${step.q},${step.r}`;
    if (!terra.tiles[k]?.buildingId && canPlaceBuilding(state, 'terra', k, step.type).ok) {
      placeBuilding(state, k, step.type);
      const bid = terra.tiles[k]?.buildingId;
      if (bid && step.recipe) {
        setBuildingRecipe(state, bid, step.recipe);
      }
    }
  }
  return { ok: true };
}
