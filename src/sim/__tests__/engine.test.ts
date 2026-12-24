import { describe, expect, it } from 'vitest';
import {
  acceptOrder,
  deliverOrderFromStockpile,
  demolishAt,
  emergencyBuyItem,
  loadDemoStarterFactory,
  paintBeltStroke,
  placeBeltTile,
  placeBuilding,
  setBuildingRecipe,
  toggleLiftDirection,
  unlockSector,
  upgradeAt,
} from '../actions';
import { BUILDINGS, buildBomTree, addStockpile } from '../catalog';
import { stepSimulation } from '../engine';
import { directionBetween, hexDistanceKeys, hexLineKeys, neighborKeys } from '../hex';
import { createChallengeState, createInitialCampaignState } from '../planets';
import { decodeSaveCode, encodeSaveCode, migrateToV2 } from '../storage';

describe('HeliosHex v2.0 Simulation Core', () => {
  it('computes hex distances, neighbors, directions, and belt drag line keys accurately', () => {
    expect(hexDistanceKeys('0,0', '3,-2')).toBe(3);
    expect(neighborKeys('0,0')).toHaveLength(6);
    expect(directionBetween('0,0', '1,0')).toBe(0);
    expect(directionBetween('0,0', '-1,0')).toBe(3);
    const line = hexLineKeys('0,0', '3,0');
    expect(line).toEqual(['0,0', '1,0', '2,0', '3,0']);
  });

  it('initializes Radius-10 Terra (331 hexes) with 1 unlocked core sector and 6 expandable outer sectors', () => {
    const state = createInitialCampaignState();
    const terra = state.planets.terra;
    expect(state.version).toBe(2);
    expect(Object.keys(terra.tiles).length).toBe(331);
    const sectors = Object.values(terra.sectors);
    expect(sectors.length).toBe(7);
    expect(sectors.filter((s) => s.unlocked).length).toBe(1);
    expect(terra.sectors.sector_core.unlocked).toBe(true);
    expect(state.credits).toBeGreaterThanOrEqual(200);
    expect(state.orders.some((o) => o.code === 'WO-001')).toBe(true);
  });

  it('blocks building in locked sectors until unlocked with ERP Credits', () => {
    const state = createInitialCampaignState();
    const terra = state.planets.terra;
    // Find a ground tile in sector_e (locked)
    const lockedTile = Object.values(terra.tiles).find(
      (t) => t.sectorId === 'sector_e' && t.terrain === 'ground' && !t.ore
    );
    expect(lockedTile).toBeDefined();
    if (!lockedTile) return;

    const blocked = placeBuilding(state, lockedTile.key, 'wind_turbine', 0);
    expect(blocked.ok).toBe(false);

    // Give enough CR and unlock sector_e
    state.credits += 500;
    const unlockRes = unlockSector(state, 'sector_e');
    expect(unlockRes.ok).toBe(true);
    expect(terra.sectors.sector_e.unlocked).toBe(true);

    const allowed = placeBuilding(state, lockedTile.key, 'wind_turbine', 0);
    expect(allowed.ok).toBe(true);
  });

  it('transports items across L0 -> Vertical Lift (up) -> L1 Sky-Belt -> Vertical Lift (down) -> Dispatch Dock to auto-complete WO-001', () => {
    const state = createInitialCampaignState();
    const res = loadDemoStarterFactory(state);
    expect(res.ok).toBe(true);

    const wo = state.orders.find((o) => o.code === 'WO-001');
    expect(wo).toBeDefined();

    // Run simulation for 45 seconds (at 0.1s ticks)
    for (let i = 0; i < 450; i++) {
      stepSimulation(state, 0.1);
    }

    // Iron ingots should have flowed over the L1 sky-belt into dispatch_dock and fulfilled WO-001!
    expect(state.totalProduced.iron_ingot ?? 0).toBeGreaterThanOrEqual(20);
    expect(state.orderHistory.some((h) => h.code === 'WO-001' && h.outcome === 'completed')).toBe(true);
    expect(state.credits).toBeGreaterThan(200);
  });

  it('supports drag-painting L0/L1 belts, toggling lift direction, and in-place Mk.I -> Mk.II upgrades', () => {
    const state = createInitialCampaignState();
    addStockpile(state.stockpile, { iron_ingot: 50, gear: 30, circuit: 30 });

    // Place a smelter at (1,-1) and upgrade it to Mk.II
    expect(placeBuilding(state, '1,-1', 'smelter', 0).ok).toBe(true);
    const terra = state.planets.terra;
    const sid = terra.tiles['1,-1'].buildingId!;
    const multBefore = terra.buildings[sid].modifiers.speedMult;

    expect(upgradeAt(state, '1,-1', 0).ok).toBe(true);
    expect(terra.buildings[sid].tier).toBe(2);
    expect(terra.buildings[sid].modifiers.speedMult).toBeGreaterThan(multBefore);

    // Paint an L1 sky-belt stroke right over the smelter!
    const stroke = paintBeltStroke(state, '1,-1', '-2,-1', 1);
    expect(stroke.placed).toBe(3);
    expect(terra.beltsL1['1,-1']).toBeDefined();
    expect(terra.beltsL1['1,-1'].tier).toBe(1);

    // Upgrade the L1 belt in place
    expect(upgradeAt(state, '1,-1', 1).ok).toBe(true);
    expect(terra.beltsL1['1,-1'].tier).toBe(2);

    // Place vertical lift and toggle direction
    expect(placeBuilding(state, '2,-2', 'vertical_lift', 0).ok).toBe(true);
    const lid = terra.tiles['2,-2'].buildingId!;
    expect(terra.buildings[lid].liftDirection).toBe('up');
    expect(toggleLiftDirection(state, lid).ok).toBe(true);
    expect(terra.buildings[lid].liftDirection).toBe('down');
  });

  it('enforces geothermal placement on rift only and QC station boosts quality to 99%', () => {
    const state = createInitialCampaignState();
    state.unlockedTechs.push('solar_thermal');
    addStockpile(state.stockpile, { iron_ingot: 80, copper_ingot: 40, circuit: 40, glass: 40, gear: 30, titanium_ingot: 20 });

    // Find a rift tile in core sector
    const terra = state.planets.terra;
    const riftTile = Object.values(terra.tiles).find(
      (t) => t.sectorId === 'sector_core' && t.terrain === 'rift'
    );
    expect(riftTile).toBeDefined();
    if (riftTile) {
      expect(placeBuilding(state, riftTile.key, 'smelter', 0).ok).toBe(false);
      expect(placeBuilding(state, riftTile.key, 'geothermal_gen', 0).ok).toBe(true);
    }

    // Place a smelter and a QC station within radius 2
    expect(placeBuilding(state, '1,-1', 'smelter', 0).ok).toBe(true);
    const sid = terra.tiles['1,-1'].buildingId!;
    expect(terra.buildings[sid].modifiers.qualityScore).toBeLessThan(0.95);

    expect(placeBuilding(state, '0,-1', 'qc_station', 0).ok).toBe(true);
    expect(terra.buildings[sid].modifiers.hasQC).toBe(true);
    expect(terra.buildings[sid].modifiers.qualityScore).toBeGreaterThanOrEqual(0.99);
  });

  it('supports ERP manual delivery from stockpile and emergency procurement', () => {
    const state = createInitialCampaignState();
    const wo = state.orders.find((o) => o.code === 'WO-001')!;
    expect(wo.status).toBe('active');
    const availableOrder = state.orders.find((o) => o.status === 'available');
    if (availableOrder) {
      expect(acceptOrder(state, availableOrder.id).ok).toBe(true);
      expect(availableOrder.status).toBe('active');
    }
    addStockpile(state.stockpile, { iron_ingot: 25 });
    const deliverRes = deliverOrderFromStockpile(state, wo.id);
    expect(deliverRes.ok).toBe(true);
    expect(state.orderHistory.some((h) => h.code === 'WO-001')).toBe(true);

    const creditsBefore = state.credits;
    const ironBefore = state.stockpile.iron_ingot ?? 0;
    const buyRes = emergencyBuyItem(state, 'iron_ingot', 5);
    expect(buyRes.ok).toBe(true);
    expect(state.credits).toBeLessThan(creditsBefore);
    expect(state.stockpile.iron_ingot).toBe(ironBefore + 5);
  });

  it('computes accurate multi-level BOM trees for ERP Recipe Encyclopedia', () => {
    const tree = buildBomTree('circuit', 30); // 30 circuits/min
    expect(tree.item).toBe('circuit');
    expect(tree.recipe?.id).toBe('circuit');
    expect(tree.machinesNeeded).toBeGreaterThan(0);
    expect(tree.children.length).toBe(2); // iron_ingot + copper_ingot
    expect(tree.children[0].children.length).toBe(1); // ore leaf
  });

  it('refunds 100% of building and belt costs on demolish (active layer first)', () => {
    const state = createInitialCampaignState();
    const initialIron = state.stockpile.iron_ingot ?? 0;
    expect(placeBuilding(state, '1,-1', 'smelter', 0).ok).toBe(true);
    expect(placeBeltTile(state, '1,-1', 1, 0).ok).toBe(true);

    // Demolishing on layer 1 removes only the L1 belt first!
    expect(demolishAt(state, '1,-1', 1).ok).toBe(true);
    expect(state.planets.terra.beltsL1['1,-1']).toBeUndefined();
    expect(state.planets.terra.tiles['1,-1'].buildingId).not.toBeNull();

    // Demolishing on layer 0 removes the smelter and restores iron_ingot exactly
    expect(demolishAt(state, '1,-1', 0).ok).toBe(true);
    expect(state.stockpile.iron_ingot).toBe(initialIron);
    expect(BUILDINGS.smelter.cost.iron_ingot).toBeGreaterThan(0);
  });

  it('encodes, checksums, and decodes Save Codes round-trip and migrates v1 saves safely', async () => {
    const state = createInitialCampaignState();
    state.credits = 777;
    const code = await encodeSaveCode(state);
    expect(code.startsWith('HHX2Z:') || code.startsWith('HHX2J:')).toBe(true);

    const decoded = await decodeSaveCode(code);
    expect(decoded.error).toBeUndefined();
    expect(decoded.state).not.toBeNull();
    expect(decoded.state?.credits).toBe(777);
    expect(decoded.state?.version).toBe(2);

    // Legacy v1 migration produces valid v2 state with bonus credits
    const v1Migrated = migrateToV2({ version: 1, stockpile: { iron_ingot: 120 } });
    expect(v1Migrated).not.toBeNull();
    expect(v1Migrated?.version).toBe(2);
    expect(v1Migrated?.credits).toBe(350);
    expect(v1Migrated?.stockpile.iron_ingot).toBeGreaterThanOrEqual(120);
  });

  it('runs a sky-weave challenge map cleanly', () => {
    const ch = createChallengeState('ch_sky_weave');
    expect(ch.mode).toBe('challenge');
    expect(ch.challenge?.challengeId).toBe('ch_sky_weave');
    const p = ch.planets[ch.activePlanetId];
    const oreTile = Object.values(p.tiles).find((t) => t.ore === 'iron_ore' && !t.buildingId);
    expect(oreTile).toBeDefined();
    if (oreTile) {
      expect(placeBuilding(ch, oreTile.key, 'miner', 0).ok).toBe(true);
    }
    const groundTile = Object.values(p.tiles).find(
      (t) => t.terrain === 'ground' && !t.ore && !t.buildingId
    );
    expect(groundTile).toBeDefined();
    if (groundTile) {
      expect(placeBuilding(ch, groundTile.key, 'smelter', 0).ok).toBe(true);
      const sid = p.tiles[groundTile.key].buildingId!;
      setBuildingRecipe(ch, sid, 'iron_ingot');
    }
    for (let i = 0; i < 60; i++) stepSimulation(ch, 0.1);
    expect(ch.simTime).toBeGreaterThan(5);
  });

  it('computes real-time MES OEE, MRP shortages, batch line upgrades, and resolves factory incidents', async () => {
    const {
      batchUpgradeItemLine,
      computeMrpReport,
      computePlanetOee,
      computeProductionLines,
      resolveFactoryIncident,
    } = await import('../mes');
    const state = createInitialCampaignState();
    loadDemoStarterFactory(state);
    for (let i = 0; i < 30; i++) stepSimulation(state, 0.1);

    const oee = computePlanetOee(state.planets.terra);
    expect(oee.totalProdMachines).toBeGreaterThan(0);
    expect(oee.oee).toBeGreaterThan(0);

    const lines = computeProductionLines(state);
    expect(lines.some((l) => l.item === 'iron_ingot')).toBe(true);

    const mrp = computeMrpReport(state);
    expect(mrp.length).toBeGreaterThan(0);

    // Batch upgrade iron_ingot line from Mk.I -> Mk.II
    addStockpile(state.stockpile, { gear: 20, circuit: 20 });
    const upg = batchUpgradeItemLine(state, 'iron_ingot');
    expect(upg.upgraded).toBeGreaterThanOrEqual(1);

    // Accept starter bulk spot deal incident
    const inc = state.incidents?.[0];
    expect(inc).toBeDefined();
    if (inc) {
      const res = resolveFactoryIncident(state, inc.id, true);
      expect(res.ok).toBe(true);
      expect(state.incidents?.length).toBe(0);
    }
  });
});
