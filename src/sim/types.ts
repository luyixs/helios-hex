export type ItemId =
  // Raw Ores (7)
  | 'iron_ore'
  | 'copper_ore'
  | 'coal'
  | 'stone'
  | 'crude_oil'
  | 'silicon_ore'
  | 'titanium_ore'
  // Processed Materials (7)
  | 'iron_ingot'
  | 'copper_ingot'
  | 'magnet'
  | 'graphite'
  | 'glass'
  | 'silicon_ingot'
  | 'titanium_ingot'
  // Components (7)
  | 'circuit'
  | 'coil'
  | 'hydrogen'
  | 'graphene'
  | 'processor'
  | 'titanium_alloy'
  | 'antimatter'
  // Science Matrices (5)
  | 'blue_matrix'
  | 'red_matrix'
  | 'yellow_matrix'
  | 'green_matrix'
  | 'white_matrix'
  // Dyson Payloads (2)
  | 'solar_sail'
  | 'carrier_rocket';

export type MatrixId =
  | 'blue_matrix'
  | 'red_matrix'
  | 'yellow_matrix'
  | 'green_matrix'
  | 'white_matrix';

export type OreType =
  | 'iron_ore'
  | 'copper_ore'
  | 'coal'
  | 'stone'
  | 'crude_oil'
  | 'silicon_ore'
  | 'titanium_ore';

export type TerrainType = 'ground' | 'water' | 'wind' | 'solar' | 'rift';

export type BuildingType =
  | 'core'
  | 'miner'
  | 'depot'
  | 'wind_turbine'
  | 'thermal_gen'
  | 'solar_panel'
  | 'power_pylon'
  | 'radiator'
  | 'smelter'
  | 'assembler'
  | 'chem_plant'
  | 'beacon'
  | 'junction'
  | 'logistics_tower'
  | 'lab'
  | 'rail_ejector'
  | 'rocket_silo'
  | 'ray_receiver';

export type ToolId = BuildingType | 'rail' | 'foundation' | 'demolish' | 'select';

export type DockCategory = 'extract' | 'power' | 'production' | 'logistics' | 'dyson';

export type RecipeId =
  | 'iron_ingot'
  | 'copper_ingot'
  | 'magnet'
  | 'graphite'
  | 'glass'
  | 'silicon_ingot'
  | 'silicon_from_stone'
  | 'titanium_ingot'
  | 'titanium_alloy'
  | 'circuit'
  | 'coil'
  | 'processor'
  | 'solar_sail'
  | 'carrier_rocket'
  | 'hydrogen'
  | 'graphene'
  | 'blue_matrix'
  | 'red_matrix'
  | 'yellow_matrix'
  | 'green_matrix'
  | 'white_matrix';

export type TechId =
  | 'fluid_chem'
  | 'solar_thermal'
  | 'resonance_tech'
  | 'high_speed_rail'
  | 'interstellar'
  | 'dyson_swarm'
  | 'dyson_shell'
  | 'singularity'
  | 'inf_mining'
  | 'inf_speed'
  | 'inf_dyson';

export type PlanetId = 'terra' | 'ignis' | 'helios' | string;

export type OverlayMode = 'standard' | 'power' | 'thermal' | 'bottleneck';

export type ItemCounts = Partial<Record<ItemId, number>>;

export type BuildingStatus =
  | 'active'
  | 'idle'
  | 'no_power'
  | 'low_power'
  | 'starved'
  | 'blocked'
  | 'overheated'
  | 'no_recipe';

export type LogisticsSlotMode =
  | 'off'
  | 'local_supply'
  | 'local_demand'
  | 'interstellar_supply'
  | 'interstellar_demand';

export interface LogisticsSlot {
  item: ItemId | null;
  mode: LogisticsSlotMode;
  buffer: number;
  capacity: number;
}

export interface ModifierDetail {
  label: string;
  deltaText: string;
  positive: boolean;
}

export interface BuildingModifiers {
  powered: boolean;
  powerSupplyMW: number;
  powerDemandMW: number;
  heat: number;
  overheated: boolean;
  speedMult: number;
  outputMult: number;
  beaconCount: number;
  adjacentSameVeins: number;
  adjacentLabs: number;
  adjacentWater: boolean;
  adjacentWinds: number;
  radiatorCooling: number;
  details: ModifierDetail[];
}

export interface HexTile {
  key: string;
  q: number;
  r: number;
  terrain: TerrainType;
  ore: OreType | null;
  buildingId: string | null;
}

export interface BuildingInstance {
  id: string;
  type: BuildingType;
  hexKey: string;
  recipeId: RecipeId | null;
  rotation: number; // 0..5 visual/preference
  progress: number; // 0..1
  inputBuffer: ItemCounts;
  outputBuffer: ItemCounts;
  fuelBuffer: ItemCounts;
  fuelEnergyLeft: number;
  currentFuelItem: ItemId | null;
  uploadToStockpile: boolean;
  rayMode: 'power' | 'photon';
  logisticsSlots: LogisticsSlot[];
  status: BuildingStatus;
  modifiers: BuildingModifiers;
  lastProducedItem: ItemId | null;
  launchCooldown: number;
}

export interface MagRail {
  id: string;
  fromBuildingId: string;
  toBuildingId: string;
  fromHex: string;
  toHex: string;
  path: string[]; // ordered hexKeys from source to target
  itemFilter: ItemId | null;
  transferAccum: number;
  totalMoved: number;
  activeFlow: number; // recent items/sec
}

export interface PlanetPowerStats {
  generationMW: number;
  demandMW: number;
  ratio: number; // 0..1
  renewableMW: number;
  thermalMW: number;
  dysonDrawMW: number;
  coverageCount: number;
  totalBuildings: number;
}

export interface PlanetState {
  id: PlanetId;
  name: string;
  subtitle: string;
  radius: number;
  solarMult: number;
  windMult: number;
  themeColor: string;
  accentColor: string;
  biome: 'terra' | 'ignis' | 'helios';
  unlocked: boolean;
  tiles: Record<string, HexTile>;
  buildings: Record<string, BuildingInstance>;
  rails: MagRail[];
  power: PlanetPowerStats;
  manualExtractCooldown: number;
}

export interface DysonState {
  sailsLaunched: number;
  sailsInOrbit: number;
  rocketsLaunched: number;
  shellProgress: number; // 0..1 (reaches 1.0 at 50 rockets)
  sailPowerMW: number;
  shellPowerMW: number;
  totalPowerMW: number;
  drawnPowerMW: number;
  availablePowerMW: number;
}

export interface RateBucket {
  timeSec: number;
  produced: ItemCounts;
  consumed: ItemCounts;
}

export interface MilestoneDef {
  id: string;
  title: string;
  description: string;
  reward: ItemCounts;
}

export interface ChallengeDef {
  id: string;
  name: string;
  subtitle: string;
  description: string;
  radius: number;
  targetItem: ItemId;
  targetRatePerMin: number;
  sustainSec: number;
  requireNoOverheat?: boolean;
  requireStablePower?: boolean;
  sRankMetric: 'buildings' | 'junctions';
  sRankThreshold: number;
  aRankThreshold: number;
  unlockedTechs: TechId[];
  startingStockpile: ItemCounts;
  solarMult: number;
  windMult: number;
  biome: 'terra' | 'ignis' | 'helios';
}

export interface ChallengeProgress {
  challengeId: string;
  sustainTimer: number;
  completed: boolean;
  rank: 'S' | 'A' | 'B' | null;
  buildingsUsed: number;
  junctionsUsed: number;
  currentRatePerMin: number;
}

export interface GameNotification {
  id: string;
  message: string;
  kind: 'info' | 'success' | 'warning';
  timestamp: number;
}

export interface GameState {
  version: number;
  mode: 'campaign' | 'challenge';
  simTime: number;
  speed: 0 | 1 | 2 | 4;
  activePlanetId: PlanetId;
  planets: Record<PlanetId, PlanetState>;
  stockpile: ItemCounts;
  globalMatrices: Record<MatrixId, number>;
  totalProduced: ItemCounts;
  unlockedTechs: TechId[];
  infiniteLevels: Record<'inf_mining' | 'inf_speed' | 'inf_dyson', number>;
  activeTechId: TechId | null;
  techProgress: Partial<Record<MatrixId, number>>;
  completedMilestones: string[];
  dyson: DysonState;
  rateHistory: RateBucket[];
  currentBucket: RateBucket;
  currentRatesPerMin: ItemCounts;
  currentConsumeRatesPerMin: ItemCounts;
  victoryAchieved: boolean;
  endlessMode: boolean;
  challenge: ChallengeProgress | null;
  challengeBestRanks: Record<string, 'S' | 'A' | 'B'>;
  nextId: number;
  lastSavedAt: number;
}

export type VisualEvent =
  | {
      kind: 'flow';
      planetId: PlanetId;
      fromHex: string;
      toHex: string;
      item: ItemId;
      railId?: string;
      path?: string[];
    }
  | {
      kind: 'airlift';
      planetId: PlanetId;
      fromHex: string;
      toHex: string;
      item: ItemId;
    }
  | {
      kind: 'launch_sail';
      planetId: PlanetId;
      fromHex: string;
    }
  | {
      kind: 'launch_rocket';
      planetId: PlanetId;
      fromHex: string;
    }
  | {
      kind: 'place';
      planetId: PlanetId;
      hexKey: string;
      buildingType: BuildingType;
    }
  | {
      kind: 'demolish';
      planetId: PlanetId;
      hexKey: string;
    }
  | {
      kind: 'produce';
      planetId: PlanetId;
      hexKey: string;
      item: ItemId;
    };

export interface OfflineReport {
  elapsedRealSeconds: number;
  simulatedSeconds: number;
  produced: ItemCounts;
  sailsLaunched: number;
  rocketsLaunched: number;
  techsCompleted: TechId[];
}

export interface ItemDef {
  id: ItemId;
  name: string;
  shortName: string;
  category: 'ore' | 'material' | 'component' | 'matrix' | 'dyson';
  color: string;
  fuelValue?: number; // seconds-equivalent energy buffer
  fuelMW?: number; // power generated when burned in thermal_gen
}

export interface RecipeDef {
  id: RecipeId;
  name: string;
  building: 'smelter' | 'assembler' | 'chem_plant' | 'lab';
  inputs: ItemCounts;
  outputs: ItemCounts;
  duration: number; // seconds at 1x speed
  requiredTech?: TechId;
  accentColor: string;
}

export interface BuildingDef {
  type: BuildingType;
  name: string;
  shortName: string;
  category: DockCategory | 'special';
  description: string;
  cost: ItemCounts;
  powerDemandMW: number;
  powerGenMW?: number;
  powerRadius?: number;
  baseHeat: number;
  requiredTech?: TechId;
  placeOn?: 'ground_only' | 'ore_only' | 'any_buildable';
  accentColor: string;
  shortcut?: string;
}

export interface TechDef {
  id: TechId;
  name: string;
  description: string;
  cost: Partial<Record<MatrixId, number>>;
  requires: TechId[];
  unlocks: string[];
  tier: number;
  infinite?: boolean;
  requiresDysonMW?: number;
}
