import { describe, expect, it } from 'vitest';
import {
  createMagRail,
  demolishAt,
  placeBuilding,
  selectActiveTech,
  setBuildingRecipe,
  toggleRayReceiverMode,
} from '../actions';
import { BUILDINGS, TECHS } from '../catalog';
import { stepSimulation } from '../engine';
import { recomputePlanetFields } from '../fields';
import { axialToPixel, findRailPath, hexKey, pixelToAxial } from '../hex';
import { createChallengeState, createInitialCampaignState } from '../planets';

describe('Hex math & non-crossing rail routing', () => {
  it('round-trips axialToPixel and pixelToAxial accurately', () => {
    const size = 42;
    for (let q = -6; q <= 6; q++) {
      for (let r = -6; r <= 6; r++) {
        const pt = axialToPixel(q, r, size);
        const back = pixelToAxial(pt.x, pt.y, size);
        expect(back).toEqual({ q, r });
      }
    }
  });

  it('prevents crossing rails unless passing through a junction', () => {
    const state = createChallengeState('ch_blue_compact');
    const p = state.planets[state.activePlanetId];

    // Place 4 buildings forming a cross around (0,-1)
    expect(placeBuilding(state, hexKey(-1, -1), 'depot').ok).toBe(true);
    expect(placeBuilding(state, hexKey(1, -1), 'depot').ok).toBe(true);
    expect(placeBuilding(state, hexKey(0, -2), 'depot').ok).toBe(true);
    expect(placeBuilding(state, hexKey(0, 0), 'depot').ok).toBe(false); // core is here

    // Place another crossing pair around (-1, 1)
    expect(placeBuilding(state, hexKey(-2, 1), 'depot').ok).toBe(true);
    expect(placeBuilding(state, hexKey(0, 1), 'depot').ok).toBe(true);
    expect(placeBuilding(state, hexKey(-1, 0), 'depot').ok).toBe(true);
    expect(placeBuilding(state, hexKey(-1, 2), 'depot').ok).toBe(true);

    // First rail horizontal across (-1, 1)
    expect(createMagRail(state, hexKey(-2, 1), hexKey(0, 1)).ok).toBe(true);
    expect(p.rails.length).toBe(1);

    // Second vertical rail trying to cross (-1, 1) must detour or fail if blocked
    // Let's block side detours with rifts so only (-1, 1) is open
    p.tiles[hexKey(-2, 0)].terrain = 'rift';
    p.tiles[hexKey(0, 0)].terrain = 'rift'; // core remains at buildingId, block neighbors around (-1,1)
    p.tiles[hexKey(-2, 2)].terrain = 'rift';
    p.tiles[hexKey(0, 2)].terrain = 'rift';

    const blocked = findRailPath(p, hexKey(-1, 0), hexKey(-1, 2));
    expect(blocked.path).toBeNull();

    // Remove the horizontal rail, place a junction at (-1, 1), now both cross!
    demolishAt(state, hexKey(-1, 1));
    expect(placeBuilding(state, hexKey(-1, 1), 'junction').ok).toBe(true);
    expect(createMagRail(state, hexKey(-2, 1), hexKey(0, 1)).ok).toBe(true);
    const crossed = findRailPath(p, hexKey(-1, 0), hexKey(-1, 2));
    expect(crossed.path).not.toBeNull();
    expect(crossed.path).toContain(hexKey(-1, 1));
    expect(createMagRail(state, hexKey(-1, 0), hexKey(-1, 2)).ok).toBe(true);
    expect(p.rails.length).toBe(2);
  });
});

describe('Competing hex spatial synergies', () => {
  it('applies wind turbine wake penalty (-25% per adjacent wind turbine)', () => {
    const state = createInitialCampaignState();
    const p = state.planets.terra;
    // Place single wind turbine on ground tile (-1, 0)
    expect(placeBuilding(state, hexKey(-1, 0), 'wind_turbine').ok).toBe(true);
    const b1 = p.buildings[p.tiles[hexKey(-1, 0)].buildingId!]!;
    expect(b1.modifiers.powerSupplyMW).toBeCloseTo(8);

    // Place second adjacent wind turbine at (-2, 0)
    expect(placeBuilding(state, hexKey(-2, 0), 'wind_turbine').ok).toBe(true);
    expect(b1.modifiers.powerSupplyMW).toBeCloseTo(6); // -25%
    const b2 = p.buildings[p.tiles[hexKey(-2, 0)].buildingId!]!;
    expect(b2.modifiers.powerSupplyMW).toBeCloseTo(6);
  });

  it('triggers overheat at heat >= 3 and cools via radiator + water', () => {
    const state = createInitialCampaignState();
    state.unlockedTechs.push('resonance_tech', 'solar_thermal');
    state.stockpile.iron_ingot = 500;
    state.stockpile.copper_ingot = 500;
    state.stockpile.glass = 500;
    state.stockpile.circuit = 500;
    state.stockpile.coil = 500;

    const p = state.planets.terra;
    // Place center smelter at (-2, -2) away from water
    // Make sure (-2,-2), (-3,-2), (-2,-3) are ground
    p.tiles[hexKey(-2, -2)].terrain = 'ground';
    p.tiles[hexKey(-3, -2)].terrain = 'ground';
    p.tiles[hexKey(-1, -3)].terrain = 'ground';
    p.tiles[hexKey(-2, -3)].terrain = 'ground';
    p.tiles[hexKey(-1, -2)].terrain = 'ground'; // currently water on terra, force ground first
    p.tiles[hexKey(-1, -1)].terrain = 'ground';
    p.tiles[hexKey(-2, -1)].terrain = 'ground';
    p.tiles[hexKey(-3, -1)].terrain = 'ground';

    expect(placeBuilding(state, hexKey(-2, -2), 'smelter').ok).toBe(true);
    expect(placeBuilding(state, hexKey(-3, -2), 'smelter').ok).toBe(true);
    expect(placeBuilding(state, hexKey(-2, -3), 'beacon').ok).toBe(true);

    const center = p.buildings[p.tiles[hexKey(-2, -2)].buildingId!]!;
    // Base 1 + adjacent smelter 1 + adjacent beacon 1 = 3 => OVERHEATED!
    expect(center.modifiers.heat).toBe(3);
    expect(center.modifiers.overheated).toBe(true);
    expect(center.modifiers.speedMult).toBeCloseTo(1.5 * 0.7); // +50% beacon * 0.7 overheat

    // Place a radiator at (-1, -2) next to water (0, -2) => cools by -3!
    p.tiles[hexKey(0, -2)].terrain = 'water';
    expect(placeBuilding(state, hexKey(-1, -2), 'radiator').ok).toBe(true);
    expect(center.modifiers.heat).toBe(0);
    expect(center.modifiers.overheated).toBe(false);
    expect(center.modifiers.speedMult).toBeCloseTo(1.5);
  });

  it('gives 100% resource refund when demolishing a building', () => {
    const state = createInitialCampaignState();
    const beforeIron = state.stockpile.iron_ingot ?? 0;
    const beforeCopper = state.stockpile.copper_ingot ?? 0;

    expect(placeBuilding(state, hexKey(-1, 0), 'smelter').ok).toBe(true);
    expect(state.stockpile.iron_ingot).toBe(beforeIron - (BUILDINGS.smelter.cost.iron_ingot ?? 0));

    expect(demolishAt(state, hexKey(-1, 0)).ok).toBe(true);
    expect(state.stockpile.iron_ingot).toBe(beforeIron);
    expect(state.stockpile.copper_ingot).toBe(beforeCopper);
  });
});

describe('End-to-end DSP production, tech unlock & Dyson loop', () => {
  it('runs Miner -> Smelter -> Assembler -> Lab -> Blue Matrix -> Tech Unlock -> Dyson -> White Matrix', () => {
    const state = createInitialCampaignState();
    const p = state.planets.terra;
    state.stockpile.iron_ingot = 600;
    state.stockpile.copper_ingot = 600;
    state.stockpile.glass = 400;
    state.stockpile.circuit = 400;
    state.stockpile.coil = 400;

    // Power supply so ratio stays 1.0
    expect(placeBuilding(state, hexKey(-3, 1), 'wind_turbine').ok).toBe(true); // wind tile +50%
    expect(placeBuilding(state, hexKey(2, -4), 'wind_turbine').ok).toBe(true);
    expect(placeBuilding(state, hexKey(2, 0), 'power_pylon').ok).toBe(true);

    // Directly adjacent chain around iron (1,0) & copper (-1,1)
    expect(placeBuilding(state, hexKey(1, 0), 'miner').ok).toBe(true); // iron miner
    expect(placeBuilding(state, hexKey(2, -1), 'miner').ok).toBe(true); // iron miner
    expect(placeBuilding(state, hexKey(-1, 1), 'miner').ok).toBe(true); // copper miner

    // Smelters
    expect(placeBuilding(state, hexKey(1, -1), 'smelter').ok).toBe(true); // iron ingot
    const smIronId = p.tiles[hexKey(1, -1)].buildingId!;
    setBuildingRecipe(state, smIronId, 'iron_ingot');

    expect(placeBuilding(state, hexKey(1, 1), 'smelter').ok).toBe(true); // magnet
    const smMagId = p.tiles[hexKey(1, 1)].buildingId!;
    setBuildingRecipe(state, smMagId, 'magnet');

    expect(placeBuilding(state, hexKey(-1, 0), 'smelter').ok).toBe(true); // copper ingot
    const smCuId = p.tiles[hexKey(-1, 0)].buildingId!;
    setBuildingRecipe(state, smCuId, 'copper_ingot');

    // Give starter assemblers & labs direct rail/adjacency links
    expect(placeBuilding(state, hexKey(0, -1), 'assembler').ok).toBe(true); // circuit
    const asmCircId = p.tiles[hexKey(0, -1)].buildingId!;
    setBuildingRecipe(state, asmCircId, 'circuit');

    expect(placeBuilding(state, hexKey(-2, 0), 'assembler').ok).toBe(true); // coil
    const asmCoilId = p.tiles[hexKey(-2, 0)].buildingId!;
    setBuildingRecipe(state, asmCoilId, 'coil');
    // Rail magnets from (1,1) to (-2,0) around core via (0,1)->(-1,1)? No, just supply magnet via direct placement:
    p.buildings[asmCoilId].inputBuffer.magnet = 20;
    p.buildings[asmCoilId].inputBuffer.copper_ingot = 20;

    // Matrix Lab adjacent to circuit & coil? Put lab at (-1,-1) and rail/seed inputs
    expect(placeBuilding(state, hexKey(-1, -1), 'lab').ok).toBe(true);
    const labId = p.tiles[hexKey(-1, -1)].buildingId!;
    setBuildingRecipe(state, labId, 'blue_matrix');
    // (-2,0) and (-1,-1) are directly adjacent (distance 1), so coil auto-transfers with zero rail!
    expect(createMagRail(state, hexKey(-2, 0), hexKey(-1, -1)).ok).toBe(false);

    // Select fluid_chem tech (15 blue_matrix)
    expect(selectActiveTech(state, 'fluid_chem').ok).toBe(true);

    for (let i = 0; i < 400; i++) {
      stepSimulation(state, 0.2);
    }

    expect(state.totalProduced.blue_matrix ?? 0).toBeGreaterThanOrEqual(TECHS.fluid_chem.cost.blue_matrix!);
    expect(state.unlockedTechs).toContain('fluid_chem');

    // Now jump to Dyson swarm & shell test
    state.unlockedTechs.push('solar_thermal', 'resonance_tech', 'interstellar', 'dyson_swarm', 'dyson_shell');
    state.stockpile.titanium_ingot = 500;
    state.stockpile.titanium_alloy = 500;
    state.stockpile.processor = 500;
    state.stockpile.graphene = 500;
    state.stockpile.glass = 500;
    recomputePlanetFields(p, state);

    // Rail Ejector launches Solar Sails -> raises Dyson powerMW
    expect(placeBuilding(state, hexKey(4, 0), 'power_pylon').ok).toBe(true);
    expect(placeBuilding(state, hexKey(6, 0), 'solar_panel').ok).toBe(true);
    expect(placeBuilding(state, hexKey(5, 0), 'rail_ejector').ok).toBe(true);
    const ej = p.buildings[p.tiles[hexKey(5, 0)].buildingId!]!;
    ej.inputBuffer.solar_sail = 40;

    for (let i = 0; i < 200; i++) {
      stepSimulation(state, 0.2);
    }
    expect(state.dyson.sailsLaunched).toBeGreaterThan(20);
    expect(state.dyson.totalPowerMW).toBeGreaterThan(15);

    // Rocket Silo raises Dyson power above 30 MW so Ray Receiver Photon mode produces Antimatter!
    expect(placeBuilding(state, hexKey(-4, -1), 'solar_panel').ok).toBe(true);
    expect(placeBuilding(state, hexKey(-5, 1), 'solar_panel').ok).toBe(true);
    expect(placeBuilding(state, hexKey(4, 1), 'rocket_silo').ok).toBe(true);
    const silo = p.buildings[p.tiles[hexKey(4, 1)].buildingId!]!;
    silo.inputBuffer.carrier_rocket = 5;

    for (let i = 0; i < 160; i++) {
      stepSimulation(state, 0.2);
    }
    expect(state.dyson.rocketsLaunched).toBe(5);
    expect(state.dyson.totalPowerMW).toBeGreaterThan(60);

    // Ray receiver in photon mode produces antimatter
    expect(placeBuilding(state, hexKey(5, -1), 'ray_receiver').ok).toBe(true);
    const rrId = p.tiles[hexKey(5, -1)].buildingId!;
    expect(toggleRayReceiverMode(state, rrId).ok).toBe(true);

    // Step until antimatter is produced
    for (let i = 0; i < 100; i++) {
      stepSimulation(state, 0.2);
    }
    expect(state.totalProduced.antimatter ?? 0).toBeGreaterThanOrEqual(1);

    // Lab crafts white_matrix
    setBuildingRecipe(state, labId, 'white_matrix');
    p.buildings[labId].inputBuffer = {
      blue_matrix: 5,
      red_matrix: 5,
      yellow_matrix: 5,
      green_matrix: 5,
      antimatter: 5,
    };
    for (let i = 0; i < 50; i++) {
      stepSimulation(state, 0.2);
    }
    expect(state.totalProduced.white_matrix ?? 0).toBeGreaterThanOrEqual(1);
  });
});
