import { BUILDINGS, ITEMS, TIER_SPEED_MULT } from './catalog';
import { hexDistanceKeys, neighborKeys } from './hex';
import type {
  BuildingInstance,
  BuildingModifiers,
  BuildingType,
  GameState,
  ModifierDetail,
  PlanetState,
} from './types';

export const POWER_PROVIDERS = new Set<BuildingType>([
  'core',
  'power_pylon',
  'substation',
  'wind_turbine',
  'thermal_gen',
  'solar_panel',
  'geothermal_gen',
  'battery_bank',
  'ray_receiver',
]);

export const HEAT_EMITTERS = new Set<BuildingType>([
  'smelter',
  'assembler',
  'flex_cell',
  'chem_plant',
  'thermal_gen',
  'geothermal_gen',
  'rocket_silo',
]);

export const BEACON_TARGETS = new Set<BuildingType>([
  'miner',
  'smelter',
  'assembler',
  'flex_cell',
  'chem_plant',
  'lab',
  'rail_ejector',
  'rocket_silo',
  'ray_receiver',
]);

export function emptyModifiers(): BuildingModifiers {
  return {
    powered: false,
    powerSupplyMW: 0,
    powerDemandMW: 0,
    heat: 0,
    overheated: false,
    speedMult: 1,
    qualityScore: 0.92,
    beaconCount: 0,
    adjacentSameVeins: 0,
    adjacentLabs: 0,
    adjacentWater: false,
    adjacentWinds: 0,
    radiatorCooling: 0,
    hasQC: false,
    hasMaint: false,
    details: [],
  };
}

export function getProviderRadius(type: BuildingType): number {
  return BUILDINGS[type].powerRadius ?? 0;
}

export function computePoweredHexSet(planet: PlanetState): Set<string> {
  const poweredHexes = new Set<string>();
  const allBuildings = Object.values(planet.buildings);
  const providers = allBuildings.filter((b) => POWER_PROVIDERS.has(b.type));

  const cores = providers.filter((b) => b.type === 'core');
  if (cores.length === 0) return poweredHexes;

  const connectedProviders = new Set<string>(cores.map((c) => c.id));
  const queue: BuildingInstance[] = [...cores];

  while (queue.length > 0) {
    const curr = queue.shift()!;
    const currR = getProviderRadius(curr.type);
    for (const cand of providers) {
      if (connectedProviders.has(cand.id)) continue;
      const candR = getProviderRadius(cand.type);
      const dist = hexDistanceKeys(curr.hexKey, cand.hexKey);
      if (dist <= Math.max(currR, candR)) {
        connectedProviders.add(cand.id);
        queue.push(cand);
      }
    }
  }

  for (const pid of connectedProviders) {
    const p = planet.buildings[pid];
    if (!p) continue;
    const radius = getProviderRadius(p.type);
    for (const key of Object.keys(planet.tiles)) {
      if (hexDistanceKeys(p.hexKey, key) <= radius) {
        poweredHexes.add(key);
      }
    }
  }

  return poweredHexes;
}

export function computeProviderLinks(planet: PlanetState): Array<[string, string]> {
  const links: Array<[string, string]> = [];
  const providers = Object.values(planet.buildings).filter((b) => POWER_PROVIDERS.has(b.type));
  const cores = providers.filter((b) => b.type === 'core');
  const connected = new Set<string>(cores.map((c) => c.id));
  const queue: BuildingInstance[] = [...cores];

  while (queue.length > 0) {
    const curr = queue.shift()!;
    const currR = getProviderRadius(curr.type);
    for (const cand of providers) {
      if (connected.has(cand.id)) continue;
      const candR = getProviderRadius(cand.type);
      const dist = hexDistanceKeys(curr.hexKey, cand.hexKey);
      if (dist <= Math.max(currR, candR)) {
        connected.add(cand.id);
        links.push([curr.hexKey, cand.hexKey]);
        queue.push(cand);
      }
    }
  }
  return links;
}

function isAdjacentToWater(planet: PlanetState, hexKey: string): boolean {
  for (const nk of neighborKeys(hexKey)) {
    if (planet.tiles[nk]?.terrain === 'water') return true;
  }
  return false;
}

function computeBuildingModifiers(
  planet: PlanetState,
  hexKey: string,
  type: BuildingType,
  poweredHexes: Set<string>,
  state: Pick<GameState, 'unlockedTechs' | 'infiniteLevels'>,
  existing?: BuildingInstance
): BuildingModifiers {
  const def = BUILDINGS[type];
  const tile = planet.tiles[hexKey];
  const nKeys = neighborKeys(hexKey);
  const details: ModifierDetail[] = [];

  const tier = existing?.tier ?? 1;
  const powered = poweredHexes.has(hexKey);
  let adjacentWater = false;
  let adjacentWinds = 0;
  let adjacentLabs = 0;
  let beaconCount = 0;
  let adjacentSameVeins = 0;
  let neighborHeat = 0;
  let radiatorCooling = 0;

  for (const nk of nKeys) {
    const nt = planet.tiles[nk];
    if (!nt) continue;
    if (nt.terrain === 'water') adjacentWater = true;
    if (type === 'miner' && tile?.ore && nt.ore === tile.ore) {
      adjacentSameVeins++;
    }
    if (nt.buildingId) {
      const nb = planet.buildings[nt.buildingId];
      if (!nb) continue;
      if (nb.type === 'wind_turbine') adjacentWinds++;
      if (nb.type === 'lab') adjacentLabs++;
      if (nb.type === 'beacon') {
        beaconCount++;
        neighborHeat += 1;
      }
      if (HEAT_EMITTERS.has(nb.type)) {
        neighborHeat += 1;
      }
      if (nb.type === 'radiator') {
        const radWater = isAdjacentToWater(planet, nk);
        radiatorCooling += radWater ? 3 : 2;
      }
    }
  }

  // Range-based QMS & Maint coverage
  let hasQC = false;
  let hasMaint = false;
  for (const b of Object.values(planet.buildings)) {
    if (b.type === 'qc_station' && hexDistanceKeys(b.hexKey, hexKey) <= 2) {
      hasQC = true;
    } else if (b.type === 'maint_bay' && hexDistanceKeys(b.hexKey, hexKey) <= 3) {
      hasMaint = true;
    }
  }

  let heat = 0;
  if (HEAT_EMITTERS.has(type) || BEACON_TARGETS.has(type)) {
    const rawHeat = def.baseHeat + (HEAT_EMITTERS.has(type) ? neighborHeat : beaconCount);
    const waterCool = adjacentWater ? 2 : 0;
    const maintCool = hasMaint ? 1 : 0;
    heat = Math.max(0, rawHeat - waterCool - radiatorCooling - maintCool);
  }
  const overheated = heat >= 3 && HEAT_EMITTERS.has(type);

  let speedMult = TIER_SPEED_MULT[tier];
  if (tier > 1) {
    details.push({
      label: `设备升阶 Mk.${tier === 2 ? 'II' : 'III'}`,
      deltaText: `×${TIER_SPEED_MULT[tier].toFixed(2)}`,
      positive: true,
    });
  }

  let powerSupplyMW = 0;
  const powerDemandMW = def.powerDemandMW * (tier === 1 ? 1 : tier === 2 ? 1.55 : 2.3);

  // Power Generation modifiers
  if (type === 'core') {
    powerSupplyMW = def.powerGenMW ?? 18;
    details.push({ label: '核心反应堆', deltaText: `+${powerSupplyMW.toFixed(0)} MW`, positive: true });
  } else if (type === 'wind_turbine') {
    let gen = (def.powerGenMW ?? 10) * planet.windMult;
    if (tile?.terrain === 'wind') {
      gen *= 1.5;
      details.push({ label: '高风速带', deltaText: '+50%', positive: true });
    }
    if (adjacentWinds > 0) {
      const wake = Math.max(0.25, 1 - 0.25 * adjacentWinds);
      gen *= wake;
      details.push({
        label: `尾流干扰 ×${adjacentWinds}`,
        deltaText: `${Math.round((wake - 1) * 100)}%`,
        positive: false,
      });
    }
    powerSupplyMW = gen;
  } else if (type === 'solar_panel') {
    let gen = (def.powerGenMW ?? 16) * planet.solarMult;
    if (planet.solarMult !== 1) {
      details.push({
        label: '行星光照',
        deltaText: `×${planet.solarMult.toFixed(1)}`,
        positive: planet.solarMult > 1,
      });
    }
    if (tile?.terrain === 'solar') {
      gen *= 1.6;
      details.push({ label: '赤道光照带', deltaText: '+60%', positive: true });
    }
    powerSupplyMW = gen;
  } else if (type === 'geothermal_gen') {
    powerSupplyMW = def.powerGenMW ?? 28;
    details.push({ label: '裂谷地热基荷', deltaText: '+28 MW', positive: true });
  } else if (type === 'thermal_gen') {
    const fuelItem = existing?.currentFuelItem ?? 'coal';
    const baseMW = ITEMS[fuelItem]?.fuelMW ?? 24;
    let gen = baseMW;
    if (adjacentWater) {
      gen *= 1.25;
      details.push({ label: '水域冷却增效', deltaText: '+25%', positive: true });
    }
    powerSupplyMW = gen;
  } else if (type === 'ray_receiver') {
    if (!existing || existing.rayMode === 'power') {
      let maxDraw = 60 * planet.solarMult;
      if (tile?.terrain === 'solar') {
        maxDraw *= 1.5;
        details.push({ label: '赤道聚焦', deltaText: '+50%', positive: true });
      }
      powerSupplyMW = maxDraw;
    } else {
      details.push({ label: '光子合成模式', deltaText: '30 MW → 光子', positive: true });
    }
  }

  // Speed modifiers
  if (type === 'miner') {
    if (adjacentSameVeins > 0) {
      const veinBonus = 0.35 * adjacentSameVeins;
      speedMult *= 1 + veinBonus;
      details.push({
        label: `富矿集群 ×${adjacentSameVeins}`,
        deltaText: `+${Math.round(veinBonus * 100)}%`,
        positive: true,
      });
    }
    if (state.unlockedTechs.includes('high_speed_belt')) {
      speedMult *= 1.25;
      details.push({ label: '高速采矿科技', deltaText: '+25%', positive: true });
    }
    const infLv = state.infiniteLevels.inf_mining ?? 0;
    if (infLv > 0) {
      speedMult *= 1 + 0.2 * infLv;
      details.push({ label: `萃取优化 Lv.${infLv}`, deltaText: `+${infLv * 20}%`, positive: true });
    }
  }

  if (type === 'flex_cell') {
    speedMult *= 1.15;
    details.push({ label: 'MES 柔性直驱', deltaText: '+15%', positive: true });
  }

  if (type === 'chem_plant' && adjacentWater) {
    speedMult *= 1.35;
    details.push({ label: '邻水精炼', deltaText: '+35%', positive: true });
  }

  if (type === 'lab' && adjacentLabs > 0) {
    const labBonus = Math.min(0.45, 0.15 * adjacentLabs);
    speedMult *= 1 + labBonus;
    details.push({
      label: `阵列协同 ×${Math.min(3, adjacentLabs)}`,
      deltaText: `+${Math.round(labBonus * 100)}%`,
      positive: true,
    });
  }

  if (type === 'rail_ejector') {
    let mult = planet.solarMult;
    if (tile?.terrain === 'solar') {
      mult *= 1.6;
      details.push({ label: '赤道弹射窗口', deltaText: '+60%', positive: true });
    }
    speedMult *= mult;
  }

  if (BEACON_TARGETS.has(type) && beaconCount > 0) {
    const clamped = Math.min(2, beaconCount);
    const bBonus = 0.5 * clamped;
    speedMult *= 1 + bBonus;
    details.push({
      label: `共振塔 ×${clamped}`,
      deltaText: `+${Math.round(bBonus * 100)}%`,
      positive: true,
    });
  }

  if (
    type === 'smelter' ||
    type === 'assembler' ||
    type === 'flex_cell' ||
    type === 'chem_plant' ||
    type === 'lab' ||
    type === 'rail_ejector' ||
    type === 'rocket_silo'
  ) {
    const infSpd = state.infiniteLevels.inf_speed ?? 0;
    if (infSpd > 0) {
      speedMult *= 1 + 0.15 * infSpd;
      details.push({ label: `矩阵超频 Lv.${infSpd}`, deltaText: `+${infSpd * 15}%`, positive: true });
    }
  }

  if (type === 'radiator') {
    details.push({
      label: adjacentWater ? '水冷散热增强' : '对流散热',
      deltaText: adjacentWater ? '邻格 -3 热' : '邻格 -2 热',
      positive: true,
    });
  }

  if (HEAT_EMITTERS.has(type)) {
    if (adjacentWater) {
      details.push({ label: '水域散热', deltaText: '-2 热负荷', positive: true });
    }
    if (radiatorCooling > 0) {
      details.push({ label: '散热塔冷却', deltaText: `-${radiatorCooling} 热负荷`, positive: true });
    }
    if (hasMaint) {
      details.push({ label: '运维站巡检', deltaText: '-1 热负荷', positive: true });
    }
    if (overheated) {
      speedMult *= 0.7;
      details.push({ label: `过热 (${heat})`, deltaText: '速度 -30%', positive: false });
    }
  }

  let qualityScore = 0.92;
  if (hasQC) {
    qualityScore = 0.99;
    details.push({ label: 'QMS 质检覆盖', deltaText: '良率 99%', positive: true });
  } else if (hasMaint) {
    qualityScore = 0.96;
  }
  if (overheated) {
    qualityScore = Math.max(0.75, qualityScore - 0.12);
  }

  if (!powered && type !== 'core' && !POWER_PROVIDERS.has(type)) {
    details.push({ label: '未接入电网', deltaText: '停机', positive: false });
  }

  return {
    powered,
    powerSupplyMW,
    powerDemandMW,
    heat,
    overheated,
    speedMult,
    qualityScore,
    beaconCount,
    adjacentSameVeins,
    adjacentLabs,
    adjacentWater,
    adjacentWinds,
    radiatorCooling,
    hasQC,
    hasMaint,
    details,
  };
}

export function recomputePlanetFields(
  planet: PlanetState,
  state: Pick<GameState, 'unlockedTechs' | 'infiniteLevels'>
): void {
  const poweredHexes = computePoweredHexSet(planet);
  for (const b of Object.values(planet.buildings)) {
    b.modifiers = computeBuildingModifiers(planet, b.hexKey, b.type, poweredHexes, state, b);
  }
}

export function previewPlacementModifiers(
  planet: PlanetState,
  hexKey: string,
  type: BuildingType,
  state: Pick<GameState, 'unlockedTechs' | 'infiniteLevels'>
): BuildingModifiers {
  const poweredHexes = computePoweredHexSet(planet);
  if (POWER_PROVIDERS.has(type) && !poweredHexes.has(hexKey)) {
    const myR = getProviderRadius(type);
    for (const b of Object.values(planet.buildings)) {
      if (!POWER_PROVIDERS.has(b.type)) continue;
      if (!poweredHexes.has(b.hexKey)) continue;
      if (hexDistanceKeys(b.hexKey, hexKey) <= Math.max(myR, getProviderRadius(b.type))) {
        poweredHexes.add(hexKey);
        break;
      }
    }
  }
  return computeBuildingModifiers(planet, hexKey, type, poweredHexes, state);
}

export function getPlacementHeatWarnings(
  planet: PlanetState,
  hexKey: string,
  type: BuildingType
): string[] {
  if (!HEAT_EMITTERS.has(type) && type !== 'beacon') return [];
  const warnings: string[] = [];
  for (const nk of neighborKeys(hexKey)) {
    const nt = planet.tiles[nk];
    if (!nt?.buildingId) continue;
    const nb = planet.buildings[nt.buildingId];
    if (!nb || !HEAT_EMITTERS.has(nb.type)) continue;
    if (!nb.modifiers.overheated && nb.modifiers.heat + 1 >= 3) {
      warnings.push(nk);
    }
  }
  return warnings;
}
