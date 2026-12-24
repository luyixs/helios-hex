import {
  BELT_COST,
  BUILDINGS,
  FOUND_COST,
  ITEMS,
  TECHS,
  UPGRADE_COST,
  addStockpile,
  deductStockpile,
  hasStockpile,
  inferDefaultRecipe,
} from './catalog';
import { emptyModifiers, recomputePlanetFields } from './fields';
import { directionBetween, hexLineKeys } from './hex';
import { checkOrderComplete, generateDynamicOrder, getPlanetAverageQuality } from './orders';
import type {
  BeltNode,
  BuildingInstance,
  BuildingType,
  GameState,
  ItemId,
  LayerId,
  LogisticsSlotMode,
  RecipeId,
  TechId,
  VisualEvent,
} from './types';

export interface ActionResult {
  ok: boolean;
  reason?: string;
}

export function isSectorUnlocked(state: GameState, planetId: string, hexKey: string): boolean {
  const planet = state.planets[planetId];
  const tile = planet?.tiles[hexKey];
  if (!tile) return false;
  const sec = planet.sectors[tile.sectorId];
  return !sec || sec.unlocked;
}

export function canPlaceBuilding(
  state: GameState,
  planetId: string,
  hexKey: string,
  type: BuildingType,
  layer: LayerId = 0
): ActionResult {
  const planet = state.planets[planetId];
  if (!planet) return { ok: false, reason: '星球不存在' };
  const tile = planet.tiles[hexKey];
  if (!tile) return { ok: false, reason: '超出星球范围' };
  if (!isSectorUnlocked(state, planetId, hexKey)) {
    const sec = planet.sectors[tile.sectorId];
    return { ok: false, reason: `该地块属于未解锁扇区「${sec?.name ?? ''}」` };
  }

  const def = BUILDINGS[type];
  if (def.requiredTech && !state.unlockedTechs.includes(def.requiredTech)) {
    return { ok: false, reason: `需要科技：${TECHS[def.requiredTech].name}` };
  }

  const allowedLayers = def.allowedLayers ?? [0];
  const effectiveLayer: LayerId = allowedLayers.includes(layer) ? layer : allowedLayers[0];

  if (effectiveLayer === 1 && type !== 'vertical_lift') {
    if (tile.upperBuildingId) return { ok: false, reason: 'L1 高架层该格已有设备' };
    if (planet.beltsL1[hexKey]) return { ok: false, reason: 'L1 该格已有高架传送带' };
  } else {
    if (tile.buildingId) return { ok: false, reason: '地面层该格已有建筑' };
    if (planet.beltsL0[hexKey]) return { ok: false, reason: '地面层该格已有传送带' };
    if (type === 'vertical_lift' && (tile.upperBuildingId || planet.beltsL1[hexKey])) {
      return { ok: false, reason: '升降梯需要 L0/L1 该格均为空位' };
    }
    if (def.placeOn === 'rift_only') {
      if (tile.terrain !== 'rift') return { ok: false, reason: '裂谷地热电站只能建在裂谷地形上' };
    } else {
      if (tile.terrain === 'rift') return { ok: false, reason: '裂谷不可建造（可用地热站或地基重塑）' };
      if (tile.terrain === 'water') return { ok: false, reason: '水域不可建造建筑' };
    }
    if (def.placeOn === 'ore_only' && !tile.ore) {
      return { ok: false, reason: '采矿机只能建在矿脉上' };
    }
  }

  if (!hasStockpile(state.stockpile, def.cost)) {
    return { ok: false, reason: 'WMS 建造库存不足' };
  }
  return { ok: true };
}

export function placeBuilding(
  state: GameState,
  hexKey: string,
  type: BuildingType,
  layer: LayerId = 0,
  onVisualEvent?: (e: VisualEvent) => void
): ActionResult {
  const check = canPlaceBuilding(state, state.activePlanetId, hexKey, type, layer);
  if (!check.ok) return check;

  const planet = state.planets[state.activePlanetId];
  const tile = planet.tiles[hexKey];
  const def = BUILDINGS[type];
  const allowedLayers = def.allowedLayers ?? [0];
  const effectiveLayer: LayerId =
    type === 'vertical_lift' ? 0 : allowedLayers.includes(layer) ? layer : allowedLayers[0];

  deductStockpile(state.stockpile, def.cost);

  const id = `b_${state.nextId++}`;
  const recipeId = inferDefaultRecipe(planet, hexKey, type, state.unlockedTechs);
  const inst: BuildingInstance = {
    id,
    type,
    hexKey,
    layer: effectiveLayer,
    tier: 1,
    recipeId,
    rotation: 0,
    liftDirection: layer === 1 ? 'down' : 'up',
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

  planet.buildings[id] = inst;
  if (effectiveLayer === 1) {
    tile.upperBuildingId = id;
  } else {
    tile.buildingId = id;
  }

  recomputePlanetFields(planet, state);
  onVisualEvent?.({ kind: 'place', planetId: planet.id, hexKey, buildingType: type });
  return { ok: true };
}

export function placeBeltTile(
  state: GameState,
  hexKey: string,
  layer: LayerId,
  dir: number
): ActionResult {
  const planet = state.planets[state.activePlanetId];
  const tile = planet?.tiles[hexKey];
  if (!planet || !tile) return { ok: false, reason: '无效坐标' };
  if (!isSectorUnlocked(state, state.activePlanetId, hexKey)) {
    return { ok: false, reason: '请先解锁该外围工业扇区' };
  }

  const belts = layer === 0 ? planet.beltsL0 : planet.beltsL1;
  const existing = belts[hexKey];
  if (existing) {
    // Smoothly re-orient existing belt at zero extra cost!
    existing.dir = ((dir % 6) + 6) % 6;
    return { ok: true };
  }

  if (layer === 0) {
    if (tile.buildingId) return { ok: false, reason: '地面格已有建筑（可切至 L1 高架层跨越）' };
    if (tile.terrain === 'rift' || tile.terrain === 'water') {
      return { ok: false, reason: '水域/裂谷无法铺地面带（请用 L1 高架传送带跨越！）' };
    }
  } else {
    // L1 Sky-Belt can glide over ANY L0 building, water, or rift!
    if (tile.upperBuildingId) return { ok: false, reason: 'L1 该格已有高架分流/合流器' };
    if (tile.buildingId && planet.buildings[tile.buildingId]?.type === 'vertical_lift') {
      return { ok: false, reason: '升降梯位置无需再铺传送带' };
    }
  }

  if (!hasStockpile(state.stockpile, BELT_COST)) {
    return { ok: false, reason: '铁块不足（每格传送带需 1 铁块）' };
  }

  deductStockpile(state.stockpile, BELT_COST);
  const node: BeltNode = {
    hexKey,
    layer,
    tier: 1,
    dir: ((dir % 6) + 6) % 6,
    filter: null,
    buffer: {},
    transferAccum: 0,
    lastItem: null,
  };
  belts[hexKey] = node;
  return { ok: true };
}

/**
 * Paints a continuous directed belt path when dragging between two hexes!
 */
export function paintBeltStroke(
  state: GameState,
  fromKey: string,
  toKey: string,
  layer: LayerId
): { placed: number; lastReason?: string } {
  const keys = hexLineKeys(fromKey, toKey);
  let placed = 0;
  let lastReason: string | undefined;
  for (let i = 0; i < keys.length - 1; i++) {
    const a = keys[i];
    const b = keys[i + 1];
    const dir = directionBetween(a, b);
    if (dir < 0) continue;
    const res = placeBeltTile(state, a, layer, dir);
    if (res.ok) placed++;
    else lastReason = res.reason;
  }
  return { placed, lastReason };
}

export function upgradeAt(state: GameState, hexKey: string, layer: LayerId): ActionResult {
  const planet = state.planets[state.activePlanetId];
  const tile = planet?.tiles[hexKey];
  if (!planet || !tile) return { ok: false };

  const belts = layer === 0 ? planet.beltsL0 : planet.beltsL1;
  const belt = belts[hexKey];
  if (belt) {
    if (belt.tier >= 3) return { ok: false, reason: '该传送带已达最高 Mk.III' };
    if (!hasStockpile(state.stockpile, UPGRADE_COST)) {
      return { ok: false, reason: '升级需 6 齿轮 + 4 电路板' };
    }
    deductStockpile(state.stockpile, UPGRADE_COST);
    belt.tier = (belt.tier + 1) as 2 | 3;
    return { ok: true };
  }

  const bid = layer === 1 ? tile.upperBuildingId : tile.buildingId;
  if (!bid) return { ok: false, reason: '该格无待升级对象' };
  const b = planet.buildings[bid];
  if (!b) return { ok: false };
  const maxTier = BUILDINGS[b.type].upgradableMaxTier ?? 1;
  if (b.tier >= maxTier) return { ok: false, reason: `${BUILDINGS[b.type].name} 已达最高阶` };
  if (!hasStockpile(state.stockpile, UPGRADE_COST)) {
    return { ok: false, reason: '原地升阶需 6 齿轮 + 4 电路板' };
  }
  deductStockpile(state.stockpile, UPGRADE_COST);
  b.tier = (b.tier + 1) as 2 | 3;
  recomputePlanetFields(planet, state);
  return { ok: true };
}

export function demolishAt(
  state: GameState,
  hexKey: string,
  layer: LayerId = 0,
  onVisualEvent?: (e: VisualEvent) => void
): ActionResult {
  const planet = state.planets[state.activePlanetId];
  const tile = planet?.tiles[hexKey];
  if (!planet || !tile) return { ok: false, reason: '无效坐标' };

  // Prefer demolishing on active layer first, then fallback to other layer
  const tryOrder: LayerId[] = layer === 1 ? [1, 0] : [0, 1];
  for (const ly of tryOrder) {
    const belts = ly === 0 ? planet.beltsL0 : planet.beltsL1;
    if (belts[hexKey]) {
      addStockpile(state.stockpile, BELT_COST);
      if (belts[hexKey].tier > 1) {
        addStockpile(state.stockpile, UPGRADE_COST);
      }
      delete belts[hexKey];
      onVisualEvent?.({ kind: 'demolish', planetId: planet.id, hexKey });
      return { ok: true };
    }

    const bid = ly === 1 ? tile.upperBuildingId : tile.buildingId;
    if (bid) {
      const b = planet.buildings[bid];
      if (!b) continue;
      if (b.type === 'core') return { ok: false, reason: '星港核心不可拆除' };
      addStockpile(state.stockpile, BUILDINGS[b.type].cost);
      if (b.tier > 1) addStockpile(state.stockpile, UPGRADE_COST);
      delete planet.buildings[b.id];
      if (ly === 1) tile.upperBuildingId = null;
      else tile.buildingId = null;
      recomputePlanetFields(planet, state);
      onVisualEvent?.({ kind: 'demolish', planetId: planet.id, hexKey });
      return { ok: true };
    }
  }

  return { ok: false, reason: '无可拆除目标' };
}

export function unlockSector(state: GameState, sectorId: string): ActionResult {
  const planet = state.planets[state.activePlanetId];
  const sec = planet?.sectors[sectorId];
  if (!sec) return { ok: false, reason: '扇区不存在' };
  if (sec.unlocked) return { ok: false, reason: '该扇区已解锁' };
  if (state.credits < sec.unlockCostCR) {
    return { ok: false, reason: `信用点不足（需要 ${sec.unlockCostCR} CR）` };
  }
  state.credits -= sec.unlockCostCR;
  sec.unlocked = true;
  return { ok: true };
}

export function acceptOrder(state: GameState, orderId: string): ActionResult {
  const ord = state.orders.find((o) => o.id === orderId);
  if (!ord) return { ok: false, reason: '订单不存在' };
  if (ord.status !== 'available') return { ok: false, reason: '订单已在进行中' };
  ord.status = 'active';
  return { ok: true };
}

export function declineOrder(state: GameState, orderId: string): ActionResult {
  const idx = state.orders.findIndex((o) => o.id === orderId);
  if (idx === -1) return { ok: false };
  if (state.orders[idx].kind === 'onboarding') {
    return { ok: false, reason: '新手首单不可取消' };
  }
  state.orders.splice(idx, 1);
  state.orders.push(generateDynamicOrder(state));
  return { ok: true };
}

export function deliverOrderFromStockpile(state: GameState, orderId: string): ActionResult {
  const ord = state.orders.find((o) => o.id === orderId);
  if (!ord) return { ok: false, reason: '订单不存在' };
  if (ord.status === 'available') ord.status = 'active';
  if (ord.status !== 'active') return { ok: false, reason: '订单状态不可交付' };

  if (ord.minQuality) {
    const q = getPlanetAverageQuality(state);
    if (q < ord.minQuality) {
      return {
        ok: false,
        reason: `当前产线良率 ${(q * 100).toFixed(0)}% < 要求 ${(ord.minQuality * 100).toFixed(0)}%（请建造 QMS 自动质检站）`,
      };
    }
  }

  let movedAny = 0;
  for (const [k, req] of Object.entries(ord.requirements)) {
    if (!req) continue;
    const item = k as ItemId;
    const cur = ord.delivered[item] ?? 0;
    const need = req - cur;
    if (need <= 0) continue;
    const avail = Math.floor(state.stockpile[item] ?? 0);
    if (avail > 0) {
      const send = Math.min(need, avail);
      state.stockpile[item] = (state.stockpile[item] ?? 0) - send;
      ord.delivered[item] = cur + send;
      movedAny += send;
    }
  }

  if (movedAny === 0) {
    return { ok: false, reason: 'WMS 库存暂无该订单所需物资' };
  }

  checkOrderComplete(state, ord);
  return { ok: true };
}

export function emergencyBuyItem(state: GameState, item: ItemId, qty = 10): ActionResult {
  const unitPrice = Math.ceil((ITEMS[item].marketPriceCR ?? 8) * 1.6);
  const totalCost = unitPrice * qty;
  if (state.credits < totalCost) {
    return { ok: false, reason: `信用点不足（应急空运 ${qty} ${ITEMS[item].name} 需 ${totalCost} CR）` };
  }
  state.credits -= totalCost;
  addStockpile(state.stockpile, { [item]: qty });
  return { ok: true };
}

export function terraformRift(state: GameState, hexKey: string): ActionResult {
  if (!state.unlockedTechs.includes('resonance_tech')) {
    return { ok: false, reason: '需要科技：共振与地基重塑' };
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

export function setBuildingRecipe(state: GameState, buildingId: string, recipeId: RecipeId): ActionResult {
  const planet = state.planets[state.activePlanetId];
  const b = planet.buildings[buildingId];
  if (!b) return { ok: false };
  b.recipeId = recipeId;
  // Flexible cell keeps progress momentum cleanly; regular machines reset progress
  if (b.type !== 'flex_cell') {
    b.progress = 0;
    for (const [k, v] of Object.entries(b.inputBuffer)) {
      if (v && v > 0) addStockpile(state.stockpile, { [k as ItemId]: Math.floor(v) });
    }
    b.inputBuffer = {};
  }
  return { ok: true };
}

export function toggleLiftDirection(state: GameState, buildingId: string): ActionResult {
  const planet = state.planets[state.activePlanetId];
  const b = planet.buildings[buildingId];
  if (!b || b.type !== 'vertical_lift') return { ok: false };
  b.liftDirection = b.liftDirection === 'up' ? 'down' : 'up';
  return { ok: true };
}

export function setSafetyThreshold(state: GameState, item: ItemId, minQty: number): void {
  state.safetyThresholds[item] = Math.max(0, Math.floor(minQty));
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
 * One-click v2.0 starter factory demonstrating L0 belts, L1 sky-belt overpass via Vertical Lifts,
 * Dispatch Dock auto-feeding ERP Orders, and zero-belt adjacency!
 */
export function loadDemoStarterFactory(state: GameState): ActionResult {
  if (state.mode !== 'campaign') return { ok: false, reason: '仅主线模式可用' };
  const terra = state.planets.terra;
  if (!terra) return { ok: false };

  state.activePlanetId = 'terra';
  addStockpile(state.stockpile, {
    iron_ingot: 160,
    copper_ingot: 100,
    gear: 40,
    glass: 40,
    circuit: 40,
    coil: 20,
  });

  const plan: Array<{ q: number; r: number; type: BuildingType; recipe?: RecipeId; lift?: 'up' | 'down' }> = [
    { q: 1, r: 0, type: 'miner' },
    { q: 2, r: -1, type: 'miner' },
    { q: -1, r: 1, type: 'miner' },
    { q: 1, r: -1, type: 'smelter', recipe: 'iron_ingot' },
    { q: 1, r: 1, type: 'smelter', recipe: 'magnet' },
    { q: -1, r: 0, type: 'smelter', recipe: 'copper_ingot' },
    { q: 0, r: -1, type: 'assembler', recipe: 'circuit' },
    { q: -1, r: -1, type: 'dispatch_dock' }, // Receives via L1 sky-belt overpass over lake!
    { q: 2, r: -2, type: 'vertical_lift', lift: 'up' },
    { q: -1, r: -2, type: 'vertical_lift', lift: 'down' },
    { q: -3, r: 1, type: 'wind_turbine' },
    { q: 0, r: 1, type: 'miner' },
    { q: 0, r: 2, type: 'thermal_gen' },
  ];

  for (const step of plan) {
    const k = `${step.q},${step.r}`;
    if (!terra.tiles[k]?.buildingId && canPlaceBuilding(state, 'terra', k, step.type, 0).ok) {
      placeBuilding(state, k, step.type, 0);
      const bid = terra.tiles[k]?.buildingId;
      if (bid && step.recipe) setBuildingRecipe(state, bid, step.recipe);
      if (bid && step.lift && terra.buildings[bid]) {
        terra.buildings[bid].liftDirection = step.lift;
      }
    }
  }

  // Paint an L1 Sky-Belt bridge flying directly OVER the northern lake (1,-2) & (0,-2):
  // Lift Up (2,-2) -> (1,-2) [dir 3: W] -> (0,-2) [dir 3: W] -> Lift Down (-1,-2) -> Dispatch Dock (-1,-1)
  placeBeltTile(state, '1,-2', 1, 3);
  placeBeltTile(state, '0,-2', 1, 3);
  return { ok: true };
}
