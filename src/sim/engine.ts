import {
  BELT_SPEED_BY_TIER,
  FUEL_ITEMS,
  ITEMS,
  MATRIX_IDS,
  MILESTONES,
  RECIPES,
  TECHS,
  addStockpile,
  getInfiniteTechCost,
  getRecipeInputs,
  getRecipeOutputs,
} from './catalog';
import { recomputePlanetFields } from './fields';
import { neighborInDir, neighborKeys } from './hex';
import { routeItemFromDispatchDock, stepOrders } from './orders';
import { CHALLENGES } from './planets';
import type {
  BeltNode,
  BuildingInstance,
  GameState,
  ItemCounts,
  ItemId,
  LayerId,
  MatrixId,
  OfflineReport,
  PlanetState,
  TechId,
  VisualEvent,
} from './types';

const INPUT_CAP = 14;
const OUTPUT_CAP = 14;
const BELT_CAP = 6;
const FUEL_CAP = 8;
const RATE_WINDOW_SEC = 60;
const BUCKET_DURATION_SEC = 1.0;

function addCount(map: ItemCounts, item: ItemId, qty: number): void {
  if (qty <= 0) return;
  map[item] = (map[item] ?? 0) + qty;
}

function totalItems(map: ItemCounts): number {
  let sum = 0;
  for (const v of Object.values(map)) {
    if (v && v > 0) sum += v;
  }
  return sum;
}

function recordProduced(state: GameState, item: ItemId, qty: number): void {
  if (qty <= 0) return;
  addCount(state.totalProduced, item, qty);
  addCount(state.currentBucket.produced, item, qty);
}

function recordConsumed(state: GameState, item: ItemId, qty: number): void {
  if (qty <= 0) return;
  addCount(state.currentBucket.consumed, item, qty);
}

function isProductionBuilding(b: BuildingInstance): boolean {
  return (
    b.type === 'smelter' ||
    b.type === 'assembler' ||
    b.type === 'flex_cell' ||
    b.type === 'chem_plant' ||
    b.type === 'lab'
  );
}

function buildingWantsItem(b: BuildingInstance, item: ItemId): number {
  if (b.type === 'core' || b.type === 'dispatch_dock') return 99;
  if (b.type === 'depot' || b.type === 'vertical_lift' || b.type === 'splitter' || b.type === 'merger') {
    const cap = b.type === 'depot' ? 24 : OUTPUT_CAP;
    return Math.max(0, cap - totalItems(b.outputBuffer));
  }
  if (b.type === 'thermal_gen') {
    if (!FUEL_ITEMS.includes(item)) return 0;
    return Math.max(0, FUEL_CAP - (b.fuelBuffer[item] ?? 0));
  }
  if (b.type === 'rail_ejector') {
    if (item !== 'solar_sail') return 0;
    return Math.max(0, INPUT_CAP - (b.inputBuffer.solar_sail ?? 0));
  }
  if (b.type === 'rocket_silo') {
    if (item !== 'carrier_rocket') return 0;
    return Math.max(0, INPUT_CAP - (b.inputBuffer.carrier_rocket ?? 0));
  }
  if (b.type === 'logistics_tower') {
    for (const slot of b.logisticsSlots) {
      if (
        slot.item === item &&
        (slot.mode === 'local_supply' || slot.mode === 'interstellar_supply')
      ) {
        return Math.max(0, slot.capacity - slot.buffer);
      }
    }
    return 0;
  }
  if (isProductionBuilding(b) && b.recipeId) {
    const req = RECIPES[b.recipeId].inputs[item];
    if (!req) return 0;
    const cap = Math.max(INPUT_CAP, req * 4);
    return Math.max(0, cap - (b.inputBuffer[item] ?? 0));
  }
  return 0;
}

function receiveItem(state: GameState, target: BuildingInstance, item: ItemId, qty: number): number {
  if (qty <= 0) return 0;
  if (target.type === 'core') {
    addCount(state.stockpile, item, qty);
    return qty;
  }
  if (target.type === 'dispatch_dock') {
    routeItemFromDispatchDock(state, item, qty);
    return qty;
  }
  if (target.type === 'depot') {
    if (target.uploadToStockpile) {
      addCount(state.stockpile, item, qty);
      return qty;
    }
    const space = Math.max(0, 24 - totalItems(target.outputBuffer));
    const moved = Math.min(space, qty);
    addCount(target.outputBuffer, item, moved);
    return moved;
  }
  if (target.type === 'vertical_lift' || target.type === 'splitter' || target.type === 'merger') {
    const space = Math.max(0, OUTPUT_CAP - totalItems(target.outputBuffer));
    const moved = Math.min(space, qty);
    addCount(target.outputBuffer, item, moved);
    return moved;
  }
  if (target.type === 'thermal_gen') {
    const space = Math.max(0, FUEL_CAP - (target.fuelBuffer[item] ?? 0));
    const moved = Math.min(space, qty);
    addCount(target.fuelBuffer, item, moved);
    return moved;
  }
  if (target.type === 'logistics_tower') {
    for (const slot of target.logisticsSlots) {
      if (
        slot.item === item &&
        (slot.mode === 'local_supply' || slot.mode === 'interstellar_supply')
      ) {
        const space = Math.max(0, slot.capacity - slot.buffer);
        const moved = Math.min(space, qty);
        slot.buffer += moved;
        return moved;
      }
    }
    return 0;
  }
  const space = buildingWantsItem(target, item);
  const moved = Math.min(space, qty);
  addCount(target.inputBuffer, item, moved);
  return moved;
}

function getSourceAvailableItems(b: BuildingInstance): Array<{ item: ItemId; qty: number; source: 'output' | 'slot' }> {
  const list: Array<{ item: ItemId; qty: number; source: 'output' | 'slot' }> = [];
  for (const [k, v] of Object.entries(b.outputBuffer)) {
    if (v && v >= 1) list.push({ item: k as ItemId, qty: Math.floor(v), source: 'output' });
  }
  if (b.type === 'logistics_tower') {
    for (const slot of b.logisticsSlots) {
      if (
        slot.item &&
        slot.buffer >= 1 &&
        (slot.mode === 'local_demand' || slot.mode === 'interstellar_demand')
      ) {
        list.push({ item: slot.item, qty: Math.floor(slot.buffer), source: 'slot' });
      }
    }
  }
  return list;
}

function takeFromSource(b: BuildingInstance, item: ItemId, qty: number, source: 'output' | 'slot'): void {
  if (source === 'output') {
    b.outputBuffer[item] = Math.max(0, (b.outputBuffer[item] ?? 0) - qty);
  } else {
    for (const slot of b.logisticsSlots) {
      if (
        slot.item === item &&
        (slot.mode === 'local_demand' || slot.mode === 'interstellar_demand')
      ) {
        const take = Math.min(slot.buffer, qty);
        slot.buffer -= take;
        qty -= take;
        if (qty <= 0) break;
      }
    }
  }
}

function recomputeDysonPower(state: GameState): void {
  const infDyson = state.infiniteLevels.inf_dyson ?? 0;
  const dysonMult = 1 + 0.25 * infDyson;
  state.dyson.shellProgress = Math.min(1, state.dyson.rocketsLaunched / 50);
  state.dyson.sailPowerMW = state.dyson.sailsInOrbit * 0.8 * dysonMult;
  state.dyson.shellPowerMW = state.dyson.rocketsLaunched * 12 * dysonMult;
  state.dyson.totalPowerMW = state.dyson.sailPowerMW + state.dyson.shellPowerMW;
}

function updatePlanetPowerAndFuel(state: GameState, planet: PlanetState, dt: number): void {
  let renewableMW = 0;
  let thermalMW = 0;
  let demandMW = 0;
  let coverageCount = 0;
  let batteryCap = 0;
  const buildings = Object.values(planet.buildings);

  for (const b of buildings) {
    if (b.modifiers.powered) coverageCount++;

    if (
      b.type === 'core' ||
      b.type === 'wind_turbine' ||
      b.type === 'solar_panel' ||
      b.type === 'geothermal_gen'
    ) {
      if (b.modifiers.powered) {
        renewableMW += b.modifiers.powerSupplyMW;
      }
    } else if (b.type === 'battery_bank') {
      if (b.modifiers.powered) batteryCap += 120;
    } else if (b.type === 'thermal_gen') {
      if (b.fuelEnergyLeft <= 0) {
        for (let i = FUEL_ITEMS.length - 1; i >= 0; i--) {
          const fi = FUEL_ITEMS[i];
          if ((b.fuelBuffer[fi] ?? 0) >= 1) {
            b.fuelBuffer[fi]! -= 1;
            b.currentFuelItem = fi;
            b.fuelEnergyLeft = ITEMS[fi].fuelValue ?? 3.0;
            recordConsumed(state, fi, 1);
            break;
          }
        }
      }
      if (b.fuelEnergyLeft > 0) {
        b.fuelEnergyLeft = Math.max(0, b.fuelEnergyLeft - dt);
        if (b.modifiers.powered) {
          const baseMW = ITEMS[b.currentFuelItem ?? 'coal'].fuelMW ?? 24;
          const gen = baseMW * (b.modifiers.adjacentWater ? 1.25 : 1);
          b.modifiers.powerSupplyMW = gen;
          thermalMW += gen;
          b.status = 'active';
        } else {
          b.status = 'no_power';
        }
      } else {
        b.modifiers.powerSupplyMW = 0;
        b.status = 'starved';
      }
    } else if (b.modifiers.powered) {
      demandMW += b.modifiers.powerDemandMW;
    }
  }

  let dysonDrawMW = 0;
  const receivers = buildings.filter((b) => b.type === 'ray_receiver' && b.modifiers.powered);
  for (const r of receivers) {
    if (r.rayMode === 'power') {
      const cap =
        60 * planet.solarMult * (planet.tiles[r.hexKey]?.terrain === 'solar' ? 1.5 : 1);
      const draw = Math.min(cap, state.dyson.availablePowerMW);
      state.dyson.availablePowerMW -= draw;
      state.dyson.drawnPowerMW += draw;
      r.modifiers.powerSupplyMW = draw;
      dysonDrawMW += draw;
      r.status = draw > 0.1 ? 'active' : 'starved';
    } else {
      const canDraw = state.dyson.availablePowerMW >= 30;
      if (canDraw) {
        state.dyson.availablePowerMW -= 30;
        state.dyson.drawnPowerMW += 30;
        if ((r.outputBuffer.antimatter ?? 0) < OUTPUT_CAP) {
          r.progress += (dt / 3.0) * r.modifiers.speedMult;
          if (r.progress >= 1) {
            r.progress -= 1;
            addCount(r.outputBuffer, 'antimatter', 1);
            recordProduced(state, 'antimatter', 1);
          }
          r.status = 'active';
        } else {
          r.status = 'blocked';
        }
      } else {
        r.status = 'starved';
      }
    }
  }

  let generationMW = renewableMW + thermalMW + dysonDrawMW;
  let stored = Math.min(batteryCap, planet.power.batteryStoredMJ ?? 0);

  // Charge or discharge Battery Banks to absorb power peaks!
  if (batteryCap > 0) {
    const netMW = generationMW - demandMW;
    if (netMW > 0) {
      stored = Math.min(batteryCap, stored + netMW * dt * 0.5);
    } else if (netMW < 0 && stored > 0) {
      const neededMJ = -netMW * dt;
      const discharge = Math.min(stored, neededMJ);
      stored -= discharge;
      generationMW += discharge / Math.max(dt, 0.01);
    }
  }

  const ratio = demandMW <= 0.001 ? 1 : Math.min(1, generationMW / demandMW);

  planet.power = {
    generationMW,
    demandMW,
    ratio,
    renewableMW,
    thermalMW,
    dysonDrawMW,
    batteryStoredMJ: stored,
    batteryCapacityMJ: batteryCap,
    coverageCount,
    totalBuildings: buildings.length,
  };
}

function getBuildingOnLayer(planet: PlanetState, hexKey: string, layer: LayerId): BuildingInstance | null {
  const tile = planet.tiles[hexKey];
  if (!tile) return null;
  if (layer === 0) {
    return tile.buildingId ? planet.buildings[tile.buildingId] ?? null : null;
  }
  // L1 can interact with upperBuildingId OR a vertical_lift spanning L0<->L1!
  if (tile.upperBuildingId) {
    return planet.buildings[tile.upperBuildingId] ?? null;
  }
  if (tile.buildingId) {
    const b = planet.buildings[tile.buildingId];
    if (b && b.type === 'vertical_lift') return b;
  }
  return null;
}

function stepBeltLayer(
  state: GameState,
  planet: PlanetState,
  layer: LayerId,
  dt: number,
  onVisualEvent?: (e: VisualEvent) => void
): void {
  const belts = layer === 0 ? planet.beltsL0 : planet.beltsL1;
  const speedTechMult =
    (state.unlockedTechs.includes('high_speed_belt') ? 1.35 : 1) *
    (layer === 1 && state.unlockedTechs.includes('multi_layer_belt') ? 1.2 : 1);

  // Pass 1: Pull from adjacent source buildings onto belts that aren't fed by an upstream belt
  for (const belt of Object.values(belts)) {
    const curLoad = totalItems(belt.buffer);
    if (curLoad >= BELT_CAP) continue;

    // Look at all 6 neighbors (preferring opposite of belt.dir first)
    const backDir = (belt.dir + 3) % 6;
    const dirsToCheck = [backDir, 0, 1, 2, 3, 4, 5];
    const seen = new Set<number>();

    for (const d of dirsToCheck) {
      if (seen.has(d) || d === belt.dir) continue;
      seen.add(d);
      const nk = neighborInDir(belt.hexKey, d);
      const nb = getBuildingOnLayer(planet, nk, layer);
      if (!nb) continue;
      if (nb.type === 'core' || nb.type === 'dispatch_dock' || nb.type === 'thermal_gen') continue;
      if (nb.type === 'vertical_lift') {
        // Only output onto L1 if liftDirection === 'up', or onto L0 if liftDirection === 'down'
        if (layer === 1 && nb.liftDirection !== 'up') continue;
        if (layer === 0 && nb.liftDirection !== 'down') continue;
      }
      if (nb.type === 'splitter' && nb.filterItem && d !== (nb.rotation + 3) % 6) {
        // Splitter sends filtered item preferentially along nb.rotation
      }

      const avail = getSourceAvailableItems(nb);
      for (const entry of avail) {
        if (belt.filter && entry.item !== belt.filter) continue;
        const space = BELT_CAP - totalItems(belt.buffer);
        if (space <= 0) break;
        const take = Math.min(entry.qty, space, 2);
        if (take > 0) {
          takeFromSource(nb, entry.item, take, entry.source);
          addCount(belt.buffer, entry.item, take);
          belt.lastItem = entry.item;
          onVisualEvent?.({
            kind: 'flow',
            planetId: planet.id,
            fromHex: nk,
            toHex: belt.hexKey,
            layer,
            item: entry.item,
          });
          break;
        }
      }
      if (totalItems(belt.buffer) >= BELT_CAP) break;
    }
  }

  // Pass 2: Advance items forward along each belt in belt.dir -> next belt OR target building!
  for (const belt of Object.values(belts)) {
    const rate = BELT_SPEED_BY_TIER[belt.tier] * speedTechMult;
    belt.transferAccum = Math.min(4, belt.transferAccum + rate * dt);
    const maxMove = Math.floor(belt.transferAccum);
    if (maxMove < 1) continue;

    const nextKey = neighborInDir(belt.hexKey, belt.dir);
    const nextBelt: BeltNode | undefined = belts[nextKey];
    const nextBld = getBuildingOnLayer(planet, nextKey, layer);

    let movedAny = 0;
    for (const [k, v] of Object.entries(belt.buffer)) {
      if (!v || v < 1 || movedAny >= maxMove) continue;
      const item = k as ItemId;
      const qtyAvail = Math.floor(v);

      if (nextBelt) {
        const space = BELT_CAP - totalItems(nextBelt.buffer);
        if (space > 0 && (!nextBelt.filter || nextBelt.filter === item)) {
          const send = Math.min(qtyAvail, space, maxMove - movedAny);
          belt.buffer[item] = v - send;
          addCount(nextBelt.buffer, item, send);
          nextBelt.lastItem = item;
          movedAny += send;
          onVisualEvent?.({
            kind: 'flow',
            planetId: planet.id,
            fromHex: belt.hexKey,
            toHex: nextKey,
            layer,
            item,
          });
        }
      } else if (nextBld) {
        // Check vertical_lift input layer match
        if (nextBld.type === 'vertical_lift') {
          if (layer === 0 && nextBld.liftDirection !== 'up') continue;
          if (layer === 1 && nextBld.liftDirection !== 'down') continue;
        }
        const wants = buildingWantsItem(nextBld, item);
        if (wants > 0) {
          const send = Math.min(qtyAvail, wants, maxMove - movedAny);
          const moved = receiveItem(state, nextBld, item, send);
          if (moved > 0) {
            belt.buffer[item] = v - moved;
            movedAny += moved;
            onVisualEvent?.({
              kind: 'flow',
              planetId: planet.id,
              fromHex: belt.hexKey,
              toHex: nextKey,
              layer,
              item,
            });
            if (nextBld.type === 'vertical_lift') {
              onVisualEvent?.({
                kind: 'lift',
                planetId: planet.id,
                hexKey: nextKey,
                direction: nextBld.liftDirection,
                item,
              });
            }
          }
        }
      }
    }

    if (movedAny > 0) {
      belt.transferAccum -= movedAny;
    }
  }
}

function stepLogisticsAndFlow(
  state: GameState,
  planet: PlanetState,
  dt: number,
  onVisualEvent?: (e: VisualEvent) => void
): void {
  const buildings = Object.values(planet.buildings);

  // 1. Auto-upload surplus for Depots toggled ON
  for (const b of buildings) {
    if (b.type === 'depot' && b.uploadToStockpile) {
      for (const [k, v] of Object.entries(b.outputBuffer)) {
        if (v && v >= 1) {
          const item = k as ItemId;
          const qty = Math.floor(v);
          addStockpile(state.stockpile, { [item]: qty });
          b.outputBuffer[item] = v - qty;
        }
      }
    }
  }

  // 2. Step L0 Ground Belts & L1 Sky-Belts!
  stepBeltLayer(state, planet, 0, dt, onVisualEvent);
  stepBeltLayer(state, planet, 1, dt, onVisualEvent);

  // 3. Zero-Belt Adjacency Auto-Flow between directly touching buildings on L0
  const adjBudget = Math.max(1, Math.floor(Math.max(1, 6.0 * dt * 1.5)));
  for (const src of buildings) {
    if (src.layer !== 0) continue;
    if (src.type === 'core' || src.type === 'dispatch_dock' || src.type === 'thermal_gen') continue;
    const avail = getSourceAvailableItems(src);
    if (avail.length === 0) continue;

    // Vertical lifts pointing UP don't dump back into L0 neighbors
    if (src.type === 'vertical_lift' && src.liftDirection === 'up') continue;

    const nKeys = neighborKeys(src.hexKey);
    const targets: BuildingInstance[] = [];
    const sinks: BuildingInstance[] = [];
    for (const nk of nKeys) {
      const nt = planet.tiles[nk];
      if (!nt?.buildingId) continue;
      const nb = planet.buildings[nt.buildingId];
      if (!nb) continue;
      if (nb.type === 'core' || nb.type === 'depot' || nb.type === 'dispatch_dock') {
        sinks.push(nb);
      } else {
        targets.push(nb);
      }
    }

    for (const entry of avail) {
      let remaining = entry.qty;
      for (const tgt of [...targets, ...sinks]) {
        if (remaining <= 0) break;
        if (src.type === 'depot' && (tgt.type === 'core' || tgt.type === 'depot')) continue;
        if (tgt.type === 'vertical_lift' && tgt.liftDirection === 'down') continue;
        if (
          tgt.type === 'lab' &&
          tgt.recipeId !== 'white_matrix' &&
          MATRIX_IDS.includes(entry.item as MatrixId)
        ) {
          continue;
        }
        const wants = buildingWantsItem(tgt, entry.item);
        if (wants <= 0) continue;
        const send = Math.min(remaining, wants, adjBudget);
        const moved = receiveItem(state, tgt, entry.item, send);
        if (moved > 0) {
          takeFromSource(src, entry.item, moved, entry.source);
          remaining -= moved;
          onVisualEvent?.({
            kind: 'flow',
            planetId: planet.id,
            fromHex: src.hexKey,
            toHex: tgt.hexKey,
            layer: 0,
            item: entry.item,
          });
        }
      }
    }
  }
}

function stepPlanetaryAndInterstellarTowers(
  state: GameState,
  dt: number,
  onVisualEvent?: (e: VisualEvent) => void
): void {
  const localMoveBudget = Math.max(1, Math.floor(8 * dt + 0.5));
  const interMoveBudget = Math.max(1, Math.floor(10 * dt + 0.5));

  for (const planet of Object.values(state.planets)) {
    const towers = Object.values(planet.buildings).filter(
      (b) => b.type === 'logistics_tower' && b.modifiers.powered
    );
    for (const dst of towers) {
      for (const ds of dst.logisticsSlots) {
        if (!ds.item || ds.mode !== 'local_demand') continue;
        const need = ds.capacity - ds.buffer;
        if (need <= 0) continue;
        for (const src of towers) {
          if (src.id === dst.id) continue;
          for (const ss of src.logisticsSlots) {
            if (ss.item === ds.item && ss.mode === 'local_supply' && ss.buffer >= 1) {
              const qty = Math.min(Math.floor(ss.buffer), need, localMoveBudget);
              if (qty > 0) {
                ss.buffer -= qty;
                ds.buffer += qty;
                onVisualEvent?.({
                  kind: 'airlift',
                  planetId: planet.id,
                  fromHex: src.hexKey,
                  toHex: dst.hexKey,
                  item: ds.item,
                });
              }
            }
          }
        }
      }
    }
  }

  const allTowers: Array<{ planet: PlanetState; tower: BuildingInstance }> = [];
  for (const planet of Object.values(state.planets)) {
    for (const b of Object.values(planet.buildings)) {
      if (b.type === 'logistics_tower' && b.modifiers.powered) {
        allTowers.push({ planet, tower: b });
      }
    }
  }

  for (const dst of allTowers) {
    for (const ds of dst.tower.logisticsSlots) {
      if (!ds.item || ds.mode !== 'interstellar_demand') continue;
      const need = ds.capacity - ds.buffer;
      if (need <= 0) continue;
      for (const src of allTowers) {
        if (src.tower.id === dst.tower.id) continue;
        for (const ss of src.tower.logisticsSlots) {
          if (ss.item === ds.item && ss.mode === 'interstellar_supply' && ss.buffer >= 1) {
            const qty = Math.min(Math.floor(ss.buffer), need, interMoveBudget);
            if (qty > 0) {
              ss.buffer -= qty;
              ds.buffer += qty;
              if (src.planet.id === dst.planet.id) {
                onVisualEvent?.({
                  kind: 'airlift',
                  planetId: dst.planet.id,
                  fromHex: src.tower.hexKey,
                  toHex: dst.tower.hexKey,
                  item: ds.item,
                });
              }
            }
          }
        }
      }
    }
  }
}

function stepBuildingsProduction(
  state: GameState,
  planet: PlanetState,
  dt: number,
  onVisualEvent?: (e: VisualEvent) => void
): void {
  const powerFactor = planet.power.ratio;

  for (const b of Object.values(planet.buildings)) {
    if (
      b.type === 'core' ||
      b.type === 'power_pylon' ||
      b.type === 'substation' ||
      b.type === 'battery_bank' ||
      b.type === 'vertical_lift' ||
      b.type === 'splitter' ||
      b.type === 'merger' ||
      b.type === 'depot' ||
      b.type === 'dispatch_dock' ||
      b.type === 'beacon' ||
      b.type === 'radiator' ||
      b.type === 'qc_station' ||
      b.type === 'maint_bay' ||
      b.type === 'logistics_tower' ||
      b.type === 'wind_turbine' ||
      b.type === 'solar_panel' ||
      b.type === 'geothermal_gen'
    ) {
      b.status = b.modifiers.powered ? 'active' : 'no_power';
      continue;
    }
    if (b.type === 'thermal_gen' || b.type === 'ray_receiver') {
      continue;
    }

    if (!b.modifiers.powered || powerFactor <= 0.01) {
      b.status = 'no_power';
      continue;
    }

    const effSpeed = b.modifiers.speedMult * powerFactor;

    if (b.type === 'miner') {
      const ore = planet.tiles[b.hexKey]?.ore;
      if (!ore) {
        b.status = 'idle';
        continue;
      }
      if ((b.outputBuffer[ore] ?? 0) >= OUTPUT_CAP) {
        b.status = 'blocked';
        continue;
      }
      b.progress += dt * effSpeed;
      if (b.progress >= 1) {
        const cycles = Math.floor(b.progress);
        b.progress -= cycles;
        const space = OUTPUT_CAP - (b.outputBuffer[ore] ?? 0);
        const qty = Math.min(cycles, space);
        addCount(b.outputBuffer, ore, qty);
        recordProduced(state, ore, qty);
        b.lastProducedItem = ore;
      }
      b.status = powerFactor < 0.99 ? 'low_power' : 'active';
      continue;
    }

    if (b.type === 'rail_ejector') {
      if ((b.inputBuffer.solar_sail ?? 0) < 1) {
        b.status = 'starved';
        continue;
      }
      b.progress += (dt / 2.0) * effSpeed;
      if (b.progress >= 1) {
        b.progress -= 1;
        b.inputBuffer.solar_sail = (b.inputBuffer.solar_sail ?? 0) - 1;
        state.dyson.sailsLaunched += 1;
        state.dyson.sailsInOrbit += 1;
        recordConsumed(state, 'solar_sail', 1);
        b.launchCooldown = 1;
        onVisualEvent?.({ kind: 'launch_sail', planetId: planet.id, fromHex: b.hexKey });
      }
      b.status = powerFactor < 0.99 ? 'low_power' : 'active';
      continue;
    }

    if (b.type === 'rocket_silo') {
      if ((b.inputBuffer.carrier_rocket ?? 0) < 1) {
        b.status = 'starved';
        continue;
      }
      b.progress += (dt / 4.0) * effSpeed;
      if (b.progress >= 1) {
        b.progress -= 1;
        b.inputBuffer.carrier_rocket = (b.inputBuffer.carrier_rocket ?? 0) - 1;
        state.dyson.rocketsLaunched += 1;
        recordConsumed(state, 'carrier_rocket', 1);
        b.launchCooldown = 1;
        onVisualEvent?.({ kind: 'launch_rocket', planetId: planet.id, fromHex: b.hexKey });
      }
      b.status = b.modifiers.overheated
        ? 'overheated'
        : powerFactor < 0.99
          ? 'low_power'
          : 'active';
      continue;
    }

    if (isProductionBuilding(b)) {
      if (!b.recipeId) {
        b.status = 'no_recipe';
        continue;
      }
      const recipe = RECIPES[b.recipeId];
      const inputs = getRecipeInputs(b.recipeId);
      const outputs = getRecipeOutputs(b.recipeId);

      const outBlocked = outputs.some(
        (oid) => (b.outputBuffer[oid] ?? 0) + (recipe.outputs[oid] ?? 0) > OUTPUT_CAP
      );
      if (outBlocked) {
        b.status = 'blocked';
        continue;
      }

      const hasInputs = inputs.every(
        (iid) => (b.inputBuffer[iid] ?? 0) >= (recipe.inputs[iid] ?? 0)
      );
      if (!hasInputs) {
        b.status = 'starved';
        continue;
      }

      b.progress += (dt / recipe.duration) * effSpeed;
      if (b.progress >= 1) {
        b.progress -= 1;
        for (const iid of inputs) {
          const qty = recipe.inputs[iid] ?? 0;
          b.inputBuffer[iid] = Math.max(0, (b.inputBuffer[iid] ?? 0) - qty);
          recordConsumed(state, iid, qty);
        }
        for (const oid of outputs) {
          const qty = recipe.outputs[oid] ?? 0;
          if (b.type === 'lab' && MATRIX_IDS.includes(oid as MatrixId)) {
            const mId = oid as MatrixId;
            state.globalMatrices[mId] = (state.globalMatrices[mId] ?? 0) + qty;
            if ((b.outputBuffer[oid] ?? 0) < 6) {
              addCount(b.outputBuffer, oid, qty);
            }
          } else {
            addCount(b.outputBuffer, oid, qty);
          }
          recordProduced(state, oid, qty);
          b.lastProducedItem = oid;
          onVisualEvent?.({ kind: 'produce', planetId: planet.id, hexKey: b.hexKey, item: oid });
        }
      }

      b.status = b.modifiers.overheated
        ? 'overheated'
        : powerFactor < 0.99
          ? 'low_power'
          : 'active';
    }
  }
}

function stepActiveTech(state: GameState, unlockedLog?: TechId[]): void {
  const activeId = state.activeTechId;
  if (!activeId) return;
  const def = TECHS[activeId];
  if (!def) return;

  const isInf = !!def.infinite;
  if (!isInf && state.unlockedTechs.includes(activeId)) {
    state.activeTechId = null;
    return;
  }
  if (!def.requires.every((req) => state.unlockedTechs.includes(req))) return;

  const cost = isInf
    ? getInfiniteTechCost(
        activeId as 'inf_mining' | 'inf_speed' | 'inf_dyson',
        state.infiniteLevels[activeId as 'inf_mining' | 'inf_speed' | 'inf_dyson'] ?? 0
      )
    : def.cost;

  for (const [k, req] of Object.entries(cost)) {
    if (!req) continue;
    const mId = k as MatrixId;
    const done = state.techProgress[mId] ?? 0;
    const needed = req - done;
    if (needed > 0 && state.globalMatrices[mId] > 0) {
      const feed = Math.min(needed, state.globalMatrices[mId]);
      state.globalMatrices[mId] -= feed;
      state.techProgress[mId] = done + feed;
    }
  }

  const matricesDone = Object.entries(cost).every(([k, req]) => {
    if (!req) return true;
    return (state.techProgress[k as MatrixId] ?? 0) >= req;
  });
  const dysonReady = !def.requiresDysonMW || state.dyson.totalPowerMW >= def.requiresDysonMW;

  if (matricesDone && dysonReady) {
    state.techProgress = {};
    if (isInf) {
      const infKey = activeId as 'inf_mining' | 'inf_speed' | 'inf_dyson';
      state.infiniteLevels[infKey] = (state.infiniteLevels[infKey] ?? 0) + 1;
    } else {
      state.unlockedTechs.push(activeId);
      if (activeId === 'interstellar' && state.planets.ignis) state.planets.ignis.unlocked = true;
      if (activeId === 'dyson_swarm' && state.planets.helios) state.planets.helios.unlocked = true;
      if (activeId === 'singularity') {
        state.victoryAchieved = true;
        state.endlessMode = true;
      }
      state.activeTechId = null;
    }
    unlockedLog?.push(activeId);
    for (const p of Object.values(state.planets)) {
      recomputePlanetFields(p, state);
    }
  }
}

function stepMilestonesAndOnboarding(state: GameState): void {
  if (state.mode !== 'campaign') return;
  const terra = state.planets.terra;
  const allBuildings = Object.values(state.planets).flatMap((p) => Object.values(p.buildings));

  // Interactive FTUE onboarding auto-progression
  if (terra && state.onboardingStep < 5) {
    const hasIronMiner = Object.values(terra.buildings).some(
      (b) => b.type === 'miner' && terra.tiles[b.hexKey]?.ore === 'iron_ore'
    );
    const hasSmelter = Object.values(terra.buildings).some((b) => b.type === 'smelter');
    const hasBeltOrDock =
      Object.keys(terra.beltsL0).length + Object.keys(terra.beltsL1).length > 0 ||
      Object.values(terra.buildings).some((b) => b.type === 'dispatch_dock');
    const firstOrderDone = state.orderHistory.some((h) => h.id === 'ord_wo_001' && h.outcome === 'completed');

    if (state.onboardingStep === 0 && hasIronMiner) state.onboardingStep = 1;
    if (state.onboardingStep === 1 && hasSmelter) state.onboardingStep = 2;
    if (state.onboardingStep === 2 && hasBeltOrDock) state.onboardingStep = 3;
    if (firstOrderDone) state.onboardingStep = 5;
  }

  const check = (id: string, ok: boolean) => {
    if (!ok || state.completedMilestones.includes(id)) return;
    state.completedMilestones.push(id);
    const def = MILESTONES.find((m) => m.id === id);
    if (def) {
      addStockpile(state.stockpile, def.reward);
      if (def.rewardCR) state.credits += def.rewardCR;
    }
  };

  check(
    'm_first_order',
    state.orderHistory.some((h) => h.id === 'ord_wo_001' && h.outcome === 'completed')
  );
  const totalBelts = Object.values(state.planets).reduce(
    (acc, p) => acc + Object.keys(p.beltsL0).length + Object.keys(p.beltsL1).length,
    0
  );
  const hasLift = allBuildings.some((b) => b.type === 'vertical_lift');
  check('m_first_belt_layer', totalBelts >= 3 || hasLift);
  check('m_first_blue', (state.totalProduced.blue_matrix ?? 0) >= 1);

  const unlockedSectors = terra
    ? Object.values(terra.sectors).filter((s) => s.unlocked).length
    : 1;
  check('m_expand_sector', unlockedSectors >= 2);
  check(
    'm_ignis_chain',
    state.unlockedTechs.includes('interstellar') &&
      allBuildings.some((b) => b.type === 'logistics_tower')
  );
  check('m_dyson_100mw', state.dyson.totalPowerMW >= 100);
}

function stepRateHistory(state: GameState): void {
  if (state.simTime - state.currentBucket.timeSec >= BUCKET_DURATION_SEC) {
    state.rateHistory.push(state.currentBucket);
    state.currentBucket = { timeSec: state.simTime, produced: {}, consumed: {} };

    const cutoff = state.simTime - RATE_WINDOW_SEC;
    while (state.rateHistory.length > 0 && state.rateHistory[0].timeSec < cutoff) {
      state.rateHistory.shift();
    }

    const span = Math.max(5, Math.min(RATE_WINDOW_SEC, state.simTime));
    const prodTotals: ItemCounts = {};
    const consTotals: ItemCounts = {};
    for (const bucket of state.rateHistory) {
      for (const [k, v] of Object.entries(bucket.produced)) {
        if (v) addCount(prodTotals, k as ItemId, v);
      }
      for (const [k, v] of Object.entries(bucket.consumed)) {
        if (v) addCount(consTotals, k as ItemId, v);
      }
    }
    const prodRates: ItemCounts = {};
    const consRates: ItemCounts = {};
    for (const [k, v] of Object.entries(prodTotals)) {
      if (v) prodRates[k as ItemId] = (v / span) * 60;
    }
    for (const [k, v] of Object.entries(consTotals)) {
      if (v) consRates[k as ItemId] = (v / span) * 60;
    }
    state.currentRatesPerMin = prodRates;
    state.currentConsumeRatesPerMin = consRates;
  }
}

function stepChallengeEvaluation(state: GameState, dt: number): void {
  if (state.mode !== 'challenge' || !state.challenge || state.challenge.completed) return;
  const def = CHALLENGES.find((c) => c.id === state.challenge!.challengeId);
  if (!def) return;
  const planet = state.planets[def.id];
  if (!planet) return;

  const buildings = Object.values(planet.buildings).filter((b) => b.type !== 'core');
  const beltsUsed = Object.keys(planet.beltsL0).length + Object.keys(planet.beltsL1).length;
  state.challenge.buildingsUsed = buildings.length;
  state.challenge.beltsUsed = beltsUsed;

  const recentCutoff = state.simTime - 10;
  let producedRecent = 0;
  for (const b of state.rateHistory) {
    if (b.timeSec >= recentCutoff) producedRecent += b.produced[def.targetItem] ?? 0;
  }
  producedRecent += state.currentBucket.produced[def.targetItem] ?? 0;
  const span = Math.max(5, Math.min(10, state.simTime));
  const rate = (producedRecent / span) * 60;
  state.challenge.currentRatePerMin = rate;

  const overheatOk =
    !def.requireNoOverheat || !buildings.some((b) => b.modifiers.overheated);
  const powerOk = !def.requireStablePower || planet.power.ratio >= 0.99;

  if (rate >= def.targetRatePerMin && overheatOk && powerOk) {
    state.challenge.sustainTimer += dt;
  } else {
    state.challenge.sustainTimer = Math.max(0, state.challenge.sustainTimer - dt * 0.5);
  }

  if (state.challenge.sustainTimer >= def.sustainSec) {
    state.challenge.completed = true;
    const metricVal = def.sRankMetric === 'belts' ? beltsUsed : buildings.length;
    let rank: 'S' | 'A' | 'B' = 'B';
    if (metricVal <= def.sRankThreshold) rank = 'S';
    else if (metricVal <= def.aRankThreshold) rank = 'A';
    state.challenge.rank = rank;

    const prev = state.challengeBestRanks[def.id];
    const order = { S: 3, A: 2, B: 1 };
    if (!prev || order[rank] > order[prev]) {
      state.challengeBestRanks[def.id] = rank;
    }
  }
}

export function stepSimulation(
  state: GameState,
  dt: number,
  onVisualEvent?: (e: VisualEvent) => void,
  unlockedLog?: TechId[]
): void {
  if (dt <= 0) return;
  state.simTime += dt;

  for (const planet of Object.values(state.planets)) {
    if (planet.manualExtractCooldown > 0) {
      planet.manualExtractCooldown = Math.max(0, planet.manualExtractCooldown - dt);
    }
    for (const b of Object.values(planet.buildings)) {
      if (b.launchCooldown > 0) {
        b.launchCooldown = Math.max(0, b.launchCooldown - dt * 2.5);
      }
    }
  }

  recomputeDysonPower(state);
  state.dyson.drawnPowerMW = 0;
  state.dyson.availablePowerMW = state.dyson.totalPowerMW;

  for (const planet of Object.values(state.planets)) {
    updatePlanetPowerAndFuel(state, planet, dt);
  }

  stepPlanetaryAndInterstellarTowers(state, dt, onVisualEvent);

  for (const planet of Object.values(state.planets)) {
    stepLogisticsAndFlow(state, planet, dt, onVisualEvent);
    stepBuildingsProduction(state, planet, dt, onVisualEvent);
  }

  recomputeDysonPower(state);
  stepOrders(state, dt);
  stepActiveTech(state, unlockedLog);
  stepMilestonesAndOnboarding(state);
  stepRateHistory(state);
  stepChallengeEvaluation(state, dt);
}

export function fastForwardOffline(state: GameState, elapsedRealSeconds: number): OfflineReport {
  const capped = Math.min(elapsedRealSeconds, 4 * 3600);
  const startProduced: ItemCounts = { ...state.totalProduced };
  const startSails = state.dyson.sailsLaunched;
  const startRockets = state.dyson.rocketsLaunched;
  const techsCompleted: TechId[] = [];

  const targetStep = capped > 600 ? 3.0 : capped > 120 ? 1.0 : 0.25;
  let remaining = capped;
  let ticks = 0;
  const maxTicks = 1200;

  while (remaining > 0.01 && ticks < maxTicks) {
    const dt = Math.min(targetStep, remaining);
    stepSimulation(state, dt, undefined, techsCompleted);
    remaining -= dt;
    ticks++;
  }

  const produced: ItemCounts = {};
  for (const [k, v] of Object.entries(state.totalProduced)) {
    const diff = (v ?? 0) - (startProduced[k as ItemId] ?? 0);
    if (diff > 0) produced[k as ItemId] = diff;
  }

  return {
    elapsedRealSeconds,
    simulatedSeconds: capped - remaining,
    produced,
    sailsLaunched: state.dyson.sailsLaunched - startSails,
    rocketsLaunched: state.dyson.rocketsLaunched - startRockets,
    techsCompleted,
  };
}
