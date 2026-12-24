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
  // Components (8)
  | 'gear'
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

export type LayerId = 0 | 1;
export type ViewMode = '2d' | '2.5d';
export type ThemeMode = 'light' | 'dark';

export type BuildingType =
  | 'core'
  | 'miner'
  | 'depot'
  | 'dispatch_dock'
  | 'wind_turbine'
  | 'thermal_gen'
  | 'solar_panel'
  | 'geothermal_gen'
  | 'battery_bank'
  | 'power_pylon'
  | 'substation'
  | 'radiator'
  | 'smelter'
  | 'assembler'
  | 'chem_plant'
  | 'flex_cell'
  | 'beacon'
  | 'qc_station'
  | 'maint_bay'
  | 'vertical_lift'
  | 'splitter'
  | 'merger'
  | 'logistics_tower'
  | 'lab'
  | 'rail_ejector'
  | 'rocket_silo'
  | 'ray_receiver';

export type ToolId = BuildingType | 'belt' | 'foundation' | 'upgrade' | 'demolish' | 'select';

export type DockCategory = 'logistics' | 'extract' | 'production' | 'power' | 'dyson';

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
  | 'gear'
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
  | 'multi_layer_belt'
  | 'resonance_tech'
  | 'high_speed_belt'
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
  qualityScore: number; // 0.85..1.00 for ERP/QC orders
  beaconCount: number;
  adjacentSameVeins: number;
  adjacentLabs: number;
  adjacentWater: boolean;
  adjacentWinds: number;
  radiatorCooling: number;
  hasQC: boolean;
  hasMaint: boolean;
  details: ModifierDetail[];
}

export interface SectorDef {
  id: string;
  name: string;
  subtitle: string;
  unlockCostCR: number;
  unlocked: boolean;
  centerKey: string;
}

export interface HexTile {
  key: string;
  q: number;
  r: number;
  terrain: TerrainType;
  ore: OreType | null;
  sectorId: string;
  buildingId: string | null; // L0 ground building (or spanning building like vertical_lift)
  upperBuildingId: string | null; // L1 elevated building (splitter / merger)
}

export interface BeltNode {
  hexKey: string;
  layer: LayerId;
  tier: 1 | 2 | 3;
  dir: number; // 0..5 index into HEX_DIRS
  filter: ItemId | null;
  buffer: ItemCounts;
  transferAccum: number;
  lastItem: ItemId | null;
}

export interface BuildingInstance {
  id: string;
  type: BuildingType;
  hexKey: string;
  layer: LayerId;
  tier: 1 | 2 | 3;
  recipeId: RecipeId | null;
  rotation: number; // 0..5 direction (used by splitter/merger/lift)
  liftDirection: 'up' | 'down';
  filterItem: ItemId | null; // used by splitter
  safetyStockItem: ItemId | null; // WMS alert threshold on depot
  safetyStockMin: number;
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
  lineTag: string | null; // MES line group tag (e.g. "Line-A")
}

export type OrderKind = 'onboarding' | 'standard' | 'rush' | 'quality';
export type OrderStatus = 'available' | 'active' | 'completed' | 'expired';

export interface CustomerOrder {
  id: string;
  code: string; // e.g. WO-001, PO-104
  clientName: string;
  title: string;
  kind: OrderKind;
  status: OrderStatus;
  requirements: ItemCounts;
  delivered: ItemCounts;
  minQuality?: number; // e.g. 0.95 for quality orders
  timeLimitSec: number | null;
  timeRemainingSec: number | null;
  rewardCR: number;
  rewardRep: number;
  rewardItems?: ItemCounts;
  createdAtSim: number;
}

export interface OrderHistoryEntry {
  id: string;
  code: string;
  clientName: string;
  title: string;
  kind: OrderKind;
  outcome: 'completed' | 'expired';
  rewardCR: number;
  finishedAtSim: number;
}

export type IncidentKind = 'bulk_spot_deal' | 'rush_change_order' | 'tpm_overhaul' | 'tech_grant';

export interface FactoryIncident {
  id: string;
  kind: IncidentKind;
  department: '采购部 WMS' | '销售部 ERP' | '运维部 TPM' | '研发部 R&D';
  title: string;
  description: string;
  costCR?: number;
  rewardCR?: number;
  rewardRep?: number;
  offerItems?: ItemCounts;
  spawnedAtSim: number;
}

export interface PlanetPowerStats {
  generationMW: number;
  demandMW: number;
  ratio: number; // 0..1
  renewableMW: number;
  thermalMW: number;
  dysonDrawMW: number;
  batteryStoredMJ: number;
  batteryCapacityMJ: number;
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
  sectors: Record<string, SectorDef>;
  tiles: Record<string, HexTile>;
  buildings: Record<string, BuildingInstance>;
  beltsL0: Record<string, BeltNode>;
  beltsL1: Record<string, BeltNode>;
  power: PlanetPowerStats;
  manualExtractCooldown: number;
}

export interface DysonState {
  sailsLaunched: number;
  sailsInOrbit: number;
  rocketsLaunched: number;
  shellProgress: number; // 0..1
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
  rewardCR?: number;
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
  sRankMetric: 'buildings' | 'belts';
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
  beltsUsed: number;
  currentRatePerMin: number;
}

export interface GameNotification {
  id: string;
  message: string;
  kind: 'info' | 'success' | 'warning';
  timestamp: number;
}

export interface GameState {
  version: number; // v2
  mode: 'campaign' | 'challenge';
  simTime: number;
  speed: 0 | 1 | 2 | 4;
  activePlanetId: PlanetId;
  planets: Record<PlanetId, PlanetState>;
  stockpile: ItemCounts;
  safetyThresholds: ItemCounts; // WMS safety stock alert lines
  credits: number; // ERP industrial credits (CR)
  reputation: number; // 0..100 enterprise reputation
  orders: CustomerOrder[];
  priorityOrderId?: string | null;
  orderHistory: OrderHistoryEntry[]; // bounded max 50
  incidents?: FactoryIncident[];
  incidentTimer?: number;
  nextOrderSeq: number;
  orderSpawnTimer: number;
  onboardingStep: number; // 0..4, 5 = completed/dismissed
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
      layer: LayerId;
      item: ItemId;
    }
  | {
      kind: 'lift';
      planetId: PlanetId;
      hexKey: string;
      direction: 'up' | 'down';
      item: ItemId;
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
  marketPriceCR: number; // base ERP market value for emergency buy/order pricing
  fuelValue?: number;
  fuelMW?: number;
}

export interface RecipeDef {
  id: RecipeId;
  name: string;
  building: 'smelter' | 'assembler' | 'chem_plant' | 'lab';
  inputs: ItemCounts;
  outputs: ItemCounts;
  duration: number;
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
  placeOn?: 'ground_only' | 'ore_only' | 'rift_only' | 'any_buildable';
  allowedLayers?: LayerId[];
  upgradableMaxTier?: 1 | 2 | 3;
  accentColor: string;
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
