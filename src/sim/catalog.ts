import type {
  BuildingDef,
  BuildingType,
  DockCategory,
  ItemCounts,
  ItemDef,
  ItemId,
  MatrixId,
  MilestoneDef,
  PlanetState,
  RecipeDef,
  RecipeId,
  TechDef,
  TechId,
} from './types';
import { neighborKeys } from './hex';

export const ITEMS: Record<ItemId, ItemDef> = {
  // Raw Ores (7)
  iron_ore: { id: 'iron_ore', name: '铁矿', shortName: '铁矿', category: 'ore', color: '#7DD3FC' },
  copper_ore: { id: 'copper_ore', name: '铜矿', shortName: '铜矿', category: 'ore', color: '#FB923C' },
  coal: {
    id: 'coal',
    name: '煤矿',
    shortName: '煤',
    category: 'ore',
    color: '#94A3B8',
    fuelValue: 3.0,
    fuelMW: 24,
  },
  stone: { id: 'stone', name: '石矿', shortName: '石', category: 'ore', color: '#CBD5E1' },
  crude_oil: {
    id: 'crude_oil',
    name: '原油',
    shortName: '原油',
    category: 'ore',
    color: '#F59E0B',
    fuelValue: 4.5,
    fuelMW: 30,
  },
  silicon_ore: { id: 'silicon_ore', name: '硅矿', shortName: '硅矿', category: 'ore', color: '#67E8F9' },
  titanium_ore: { id: 'titanium_ore', name: '钛矿', shortName: '钛矿', category: 'ore', color: '#E2E8F0' },

  // Processed Materials (7)
  iron_ingot: { id: 'iron_ingot', name: '铁块', shortName: '铁块', category: 'material', color: '#93C5FD' },
  copper_ingot: { id: 'copper_ingot', name: '铜块', shortName: '铜块', category: 'material', color: '#FDBA74' },
  magnet: { id: 'magnet', name: '磁铁', shortName: '磁铁', category: 'material', color: '#60A5FA' },
  graphite: {
    id: 'graphite',
    name: '高能石墨',
    shortName: '石墨',
    category: 'material',
    color: '#CBD5E1',
    fuelValue: 8.0,
    fuelMW: 36,
  },
  glass: { id: 'glass', name: '玻璃', shortName: '玻璃', category: 'material', color: '#BAE6FD' },
  silicon_ingot: { id: 'silicon_ingot', name: '高纯硅块', shortName: '硅块', category: 'material', color: '#22D3EE' },
  titanium_ingot: { id: 'titanium_ingot', name: '钛块', shortName: '钛块', category: 'material', color: '#F1F5F9' },

  // Components (7)
  circuit: { id: 'circuit', name: '电路板', shortName: '电路', category: 'component', color: '#2DD4BF' },
  coil: { id: 'coil', name: '磁线圈', shortName: '线圈', category: 'component', color: '#38BDF8' },
  hydrogen: {
    id: 'hydrogen',
    name: '氢',
    shortName: '氢',
    category: 'component',
    color: '#7DD3FC',
    fuelValue: 9.0,
    fuelMW: 45,
  },
  graphene: { id: 'graphene', name: '石墨烯', shortName: '烯材', category: 'component', color: '#5EEAD4' },
  processor: { id: 'processor', name: '处理器', shortName: '芯片', category: 'component', color: '#FBBF24' },
  titanium_alloy: { id: 'titanium_alloy', name: '钛合金', shortName: '合金', category: 'component', color: '#CBD5E1' },
  antimatter: { id: 'antimatter', name: '临界光子', shortName: '光子', category: 'component', color: '#F8FAFC' },

  // Science Matrices (5)
  blue_matrix: { id: 'blue_matrix', name: '电磁矩阵', shortName: '蓝糖', category: 'matrix', color: '#38BDF8' },
  red_matrix: { id: 'red_matrix', name: '能量矩阵', shortName: '红糖', category: 'matrix', color: '#FB7185' },
  yellow_matrix: { id: 'yellow_matrix', name: '结构矩阵', shortName: '黄糖', category: 'matrix', color: '#FBBF24' },
  green_matrix: { id: 'green_matrix', name: '引力矩阵', shortName: '绿糖', category: 'matrix', color: '#34D399' },
  white_matrix: { id: 'white_matrix', name: '宇宙矩阵', shortName: '白糖', category: 'matrix', color: '#F8FAFC' },

  // Dyson Payloads (2)
  solar_sail: { id: 'solar_sail', name: '太阳帆', shortName: '太阳帆', category: 'dyson', color: '#FDE047' },
  carrier_rocket: { id: 'carrier_rocket', name: '小型运载火箭', shortName: '火箭', category: 'dyson', color: '#F97316' },
};

export const ITEM_ORDER: ItemId[] = Object.keys(ITEMS) as ItemId[];
export const MATRIX_IDS: MatrixId[] = [
  'blue_matrix',
  'red_matrix',
  'yellow_matrix',
  'green_matrix',
  'white_matrix',
];
export const FUEL_ITEMS: ItemId[] = ['coal', 'crude_oil', 'graphite', 'hydrogen'];

export const RECIPES: Record<RecipeId, RecipeDef> = {
  // Smelter
  iron_ingot: {
    id: 'iron_ingot',
    name: '铁块',
    building: 'smelter',
    inputs: { iron_ore: 1 },
    outputs: { iron_ingot: 1 },
    duration: 1.0,
    accentColor: '#93C5FD',
  },
  copper_ingot: {
    id: 'copper_ingot',
    name: '铜块',
    building: 'smelter',
    inputs: { copper_ore: 1 },
    outputs: { copper_ingot: 1 },
    duration: 1.0,
    accentColor: '#FDBA74',
  },
  magnet: {
    id: 'magnet',
    name: '磁铁',
    building: 'smelter',
    inputs: { iron_ore: 1 },
    outputs: { magnet: 1 },
    duration: 1.5,
    accentColor: '#60A5FA',
  },
  graphite: {
    id: 'graphite',
    name: '高能石墨',
    building: 'smelter',
    inputs: { coal: 2 },
    outputs: { graphite: 1 },
    duration: 2.0,
    accentColor: '#CBD5E1',
  },
  glass: {
    id: 'glass',
    name: '玻璃',
    building: 'smelter',
    inputs: { stone: 2 },
    outputs: { glass: 1 },
    duration: 2.0,
    accentColor: '#BAE6FD',
  },
  silicon_ingot: {
    id: 'silicon_ingot',
    name: '高纯硅块',
    building: 'smelter',
    inputs: { silicon_ore: 2 },
    outputs: { silicon_ingot: 1 },
    duration: 2.0,
    accentColor: '#22D3EE',
  },
  silicon_from_stone: {
    id: 'silicon_from_stone',
    name: '石炼硅块',
    building: 'smelter',
    inputs: { stone: 4 },
    outputs: { silicon_ingot: 1 },
    duration: 3.0,
    accentColor: '#22D3EE',
  },
  titanium_ingot: {
    id: 'titanium_ingot',
    name: '钛块',
    building: 'smelter',
    inputs: { titanium_ore: 2 },
    outputs: { titanium_ingot: 1 },
    duration: 2.0,
    accentColor: '#F1F5F9',
  },
  titanium_alloy: {
    id: 'titanium_alloy',
    name: '钛合金',
    building: 'smelter',
    inputs: { titanium_ingot: 2, iron_ingot: 1, graphite: 1 },
    outputs: { titanium_alloy: 2 },
    duration: 2.5,
    accentColor: '#CBD5E1',
  },

  // Assembler
  circuit: {
    id: 'circuit',
    name: '电路板',
    building: 'assembler',
    inputs: { iron_ingot: 2, copper_ingot: 1 },
    outputs: { circuit: 2 },
    duration: 1.0,
    accentColor: '#2DD4BF',
  },
  coil: {
    id: 'coil',
    name: '磁线圈',
    building: 'assembler',
    inputs: { magnet: 2, copper_ingot: 1 },
    outputs: { coil: 2 },
    duration: 1.0,
    accentColor: '#38BDF8',
  },
  processor: {
    id: 'processor',
    name: '处理器',
    building: 'assembler',
    inputs: { circuit: 2, silicon_ingot: 2 },
    outputs: { processor: 1 },
    duration: 2.0,
    accentColor: '#FBBF24',
  },
  solar_sail: {
    id: 'solar_sail',
    name: '太阳帆',
    building: 'assembler',
    inputs: { graphene: 1, glass: 1 },
    outputs: { solar_sail: 2 },
    duration: 2.0,
    requiredTech: 'dyson_swarm',
    accentColor: '#FDE047',
  },
  carrier_rocket: {
    id: 'carrier_rocket',
    name: '小型运载火箭',
    building: 'assembler',
    inputs: { titanium_alloy: 2, processor: 2, solar_sail: 2 },
    outputs: { carrier_rocket: 1 },
    duration: 4.0,
    requiredTech: 'dyson_shell',
    accentColor: '#F97316',
  },

  // Chem Plant
  hydrogen: {
    id: 'hydrogen',
    name: '裂解氢',
    building: 'chem_plant',
    inputs: { crude_oil: 2 },
    outputs: { hydrogen: 2 },
    duration: 2.0,
    requiredTech: 'fluid_chem',
    accentColor: '#7DD3FC',
  },
  graphene: {
    id: 'graphene',
    name: '石墨烯',
    building: 'chem_plant',
    inputs: { graphite: 2, crude_oil: 1 },
    outputs: { graphene: 2 },
    duration: 2.0,
    requiredTech: 'fluid_chem',
    accentColor: '#5EEAD4',
  },

  // Matrix Lab
  blue_matrix: {
    id: 'blue_matrix',
    name: '电磁矩阵',
    building: 'lab',
    inputs: { coil: 1, circuit: 1 },
    outputs: { blue_matrix: 1 },
    duration: 2.0,
    accentColor: '#38BDF8',
  },
  red_matrix: {
    id: 'red_matrix',
    name: '能量矩阵',
    building: 'lab',
    inputs: { graphite: 2, hydrogen: 2 },
    outputs: { red_matrix: 1 },
    duration: 3.0,
    requiredTech: 'fluid_chem',
    accentColor: '#FB7185',
  },
  yellow_matrix: {
    id: 'yellow_matrix',
    name: '结构矩阵',
    building: 'lab',
    inputs: { titanium_ingot: 1, graphene: 1 },
    outputs: { yellow_matrix: 1 },
    duration: 3.0,
    requiredTech: 'interstellar',
    accentColor: '#FBBF24',
  },
  green_matrix: {
    id: 'green_matrix',
    name: '引力矩阵',
    building: 'lab',
    inputs: { processor: 1, titanium_alloy: 1 },
    outputs: { green_matrix: 1 },
    duration: 4.0,
    requiredTech: 'dyson_swarm',
    accentColor: '#34D399',
  },
  white_matrix: {
    id: 'white_matrix',
    name: '宇宙矩阵',
    building: 'lab',
    inputs: {
      blue_matrix: 1,
      red_matrix: 1,
      yellow_matrix: 1,
      green_matrix: 1,
      antimatter: 1,
    },
    outputs: { white_matrix: 1 },
    duration: 5.0,
    requiredTech: 'dyson_shell',
    accentColor: '#F8FAFC',
  },
};

export const RECIPES_BY_BUILDING: Record<'smelter' | 'assembler' | 'chem_plant' | 'lab', RecipeId[]> = {
  smelter: [
    'iron_ingot',
    'copper_ingot',
    'magnet',
    'graphite',
    'glass',
    'silicon_ingot',
    'silicon_from_stone',
    'titanium_ingot',
    'titanium_alloy',
  ],
  assembler: ['circuit', 'coil', 'processor', 'solar_sail', 'carrier_rocket'],
  chem_plant: ['hydrogen', 'graphene'],
  lab: ['blue_matrix', 'red_matrix', 'yellow_matrix', 'green_matrix', 'white_matrix'],
};

export const BUILDINGS: Record<BuildingType, BuildingDef> = {
  core: {
    type: 'core',
    name: '星港核心',
    shortName: '核心',
    category: 'special',
    description: '星球工业枢纽：自带 +12 MW 电力与半径 3 供电范围，相邻或磁轨送入的物资自动上传至全局建造库存。',
    cost: {},
    powerDemandMW: 0,
    powerGenMW: 12,
    powerRadius: 3,
    baseHeat: 0,
    accentColor: '#F59E0B',
  },
  miner: {
    type: 'miner',
    name: '脉动采矿机',
    shortName: '矿机',
    category: 'extract',
    description: '只能建在矿脉上。基础 1.0/s，每紧贴 1 格同类矿脉额外 +35% 采速。',
    cost: { iron_ingot: 10, copper_ingot: 5 },
    powerDemandMW: 3,
    baseHeat: 0,
    placeOn: 'ore_only',
    accentColor: '#38BDF8',
  },
  depot: {
    type: 'depot',
    name: '中转仓库',
    shortName: '仓库',
    category: 'extract',
    description: '六向全能缓存中枢，可切换自动将盈余物料上传至全局建造库存。',
    cost: { iron_ingot: 8 },
    powerDemandMW: 1,
    baseHeat: 0,
    placeOn: 'ground_only',
    accentColor: '#94A3B8',
  },
  wind_turbine: {
    type: 'wind_turbine',
    name: '风力涡轮机',
    shortName: '风电',
    category: 'power',
    description: '+8 MW，风带 +50%。注意尾流干扰：每紧贴 1 座风电 -25%（最低 25%）。',
    cost: { iron_ingot: 10, copper_ingot: 4 },
    powerDemandMW: 0,
    powerGenMW: 8,
    powerRadius: 2,
    baseHeat: 0,
    placeOn: 'ground_only',
    accentColor: '#F59E0B',
  },
  thermal_gen: {
    type: 'thermal_gen',
    name: '火力发电厂',
    shortName: '火电',
    category: 'power',
    description: '燃煤 24 / 原油 30 / 石墨 36 / 氢 45 MW。邻水 +25%，产热 +1。',
    cost: { iron_ingot: 15, copper_ingot: 10 },
    powerDemandMW: 0,
    powerRadius: 2,
    baseHeat: 1,
    placeOn: 'ground_only',
    accentColor: '#F97316',
  },
  solar_panel: {
    type: 'solar_panel',
    name: '太阳能板',
    shortName: '光伏',
    category: 'power',
    description: '+14 MW × 行星光照。赤道光照带 +60%，零热量排放。',
    cost: { copper_ingot: 10, glass: 10, circuit: 5 },
    powerDemandMW: 0,
    powerGenMW: 14,
    powerRadius: 2,
    baseHeat: 0,
    requiredTech: 'solar_thermal',
    placeOn: 'ground_only',
    accentColor: '#FBBF24',
  },
  power_pylon: {
    type: 'power_pylon',
    name: '无线输电塔',
    shortName: '电塔',
    category: 'power',
    description: '将已连通电网向周围扩展 3 格六边形半径。',
    cost: { iron_ingot: 6, copper_ingot: 4 },
    powerDemandMW: 0,
    powerRadius: 3,
    baseHeat: 0,
    placeOn: 'ground_only',
    accentColor: '#F59E0B',
  },
  radiator: {
    type: 'radiator',
    name: '低温散热塔',
    shortName: '散热',
    category: 'power',
    description: '使周围 6 格降温 -2（紧贴水域增强至 -3），防止集群过热降速。',
    cost: { iron_ingot: 12, glass: 8 },
    powerDemandMW: 4,
    baseHeat: 0,
    requiredTech: 'solar_thermal',
    placeOn: 'ground_only',
    accentColor: '#2DD4BF',
  },
  smelter: {
    type: 'smelter',
    name: '电弧熔炉',
    shortName: '熔炉',
    category: 'production',
    description: '冶炼矿石与高阶合金。放置时自动推断邻近矿石配方。产热 +1。',
    cost: { iron_ingot: 10, copper_ingot: 6 },
    powerDemandMW: 5,
    baseHeat: 1,
    placeOn: 'ground_only',
    accentColor: '#FB923C',
  },
  assembler: {
    type: 'assembler',
    name: '精密制造台',
    shortName: '制造',
    category: 'production',
    description: '合成电路、磁线圈、处理器、太阳帆与运载火箭。产热 +1。',
    cost: { iron_ingot: 12, copper_ingot: 8 },
    powerDemandMW: 7,
    baseHeat: 1,
    placeOn: 'ground_only',
    accentColor: '#38BDF8',
  },
  chem_plant: {
    type: 'chem_plant',
    name: '化工精炼厂',
    shortName: '化工',
    category: 'production',
    description: '精炼原油产出氢与石墨烯。邻水 +35% 速率。产热 +1。',
    cost: { iron_ingot: 16, glass: 10, circuit: 8 },
    powerDemandMW: 10,
    baseHeat: 1,
    requiredTech: 'fluid_chem',
    placeOn: 'ground_only',
    accentColor: '#2DD4BF',
  },
  beacon: {
    type: 'beacon',
    name: '增幅共振塔',
    shortName: '增幅',
    category: 'production',
    description: '为周围 6 格生产/科研/发射建筑 +50% 速度（最高 +100%），同时增加 +1 热负荷。',
    cost: { iron_ingot: 15, circuit: 12, coil: 8 },
    powerDemandMW: 12,
    baseHeat: 0,
    requiredTech: 'resonance_tech',
    placeOn: 'ground_only',
    accentColor: '#F59E0B',
  },
  junction: {
    type: 'junction',
    name: '磁轨立交枢纽',
    shortName: '立交',
    category: 'logistics',
    description: '允许最多 3 条独立定向磁轨在此格立体交叉通行。',
    cost: { iron_ingot: 10, circuit: 6 },
    powerDemandMW: 2,
    baseHeat: 0,
    placeOn: 'ground_only',
    accentColor: '#38BDF8',
  },
  logistics_tower: {
    type: 'logistics_tower',
    name: '星际物流塔',
    shortName: '物流塔',
    category: 'logistics',
    description: '3 组可配置供需槽位，支持本星(8/s)与跨星系(10/s)空运，无视地形与交叉。',
    cost: { iron_ingot: 30, circuit: 20, glass: 15 },
    powerDemandMW: 25,
    baseHeat: 0,
    requiredTech: 'interstellar',
    placeOn: 'ground_only',
    accentColor: '#38BDF8',
  },
  lab: {
    type: 'lab',
    name: '矩阵研究站',
    shortName: '研究站',
    category: 'dyson',
    description: '合成五色科研矩阵并自动同步至全球科研库。每邻接 1 座研究站 +15% 速度（上限 +45%）。',
    cost: { iron_ingot: 12, glass: 8, circuit: 6 },
    powerDemandMW: 8,
    baseHeat: 0,
    placeOn: 'ground_only',
    accentColor: '#38BDF8',
  },
  rail_ejector: {
    type: 'rail_ejector',
    name: '电磁轨道弹射器',
    shortName: '弹射器',
    category: 'dyson',
    description: '消耗太阳帆弹射至戴森云（每帆 +0.8 MW × 光照倍率）。赤道光照带 +60%。',
    cost: { titanium_ingot: 25, processor: 15, coil: 15 },
    powerDemandMW: 15,
    baseHeat: 0,
    requiredTech: 'dyson_swarm',
    placeOn: 'ground_only',
    accentColor: '#FDE047',
  },
  rocket_silo: {
    type: 'rocket_silo',
    name: '垂直发射井',
    shortName: '发射井',
    category: 'dyson',
    description: '消耗小型运载火箭建造永久戴森壳层（每枚 +12 MW，50 枚完成完整壳层）。',
    cost: { titanium_alloy: 40, processor: 25, graphene: 20 },
    powerDemandMW: 30,
    baseHeat: 1,
    requiredTech: 'dyson_shell',
    placeOn: 'ground_only',
    accentColor: '#F97316',
  },
  ray_receiver: {
    type: 'ray_receiver',
    name: '射线接收站',
    shortName: '接收站',
    category: 'dyson',
    description: '从戴森球接收能源：发电模式最高 60 MW × 光照；光子模式产出临界光子。',
    cost: { titanium_ingot: 20, glass: 15, processor: 10 },
    powerDemandMW: 0,
    powerRadius: 2,
    baseHeat: 0,
    requiredTech: 'dyson_swarm',
    placeOn: 'ground_only',
    accentColor: '#F59E0B',
  },
};

export interface DockEntry {
  id: BuildingType | 'rail' | 'foundation';
  label: string;
  category: DockCategory;
  cost: ItemCounts;
  requiredTech?: TechId;
  description: string;
  accentColor: string;
}

export const DOCK_CATEGORIES: Array<{ id: DockCategory; label: string; key: string }> = [
  { id: 'extract', label: '采集', key: '1' },
  { id: 'power', label: '电力', key: '2' },
  { id: 'production', label: '生产', key: '3' },
  { id: 'logistics', label: '物流', key: '4' },
  { id: 'dyson', label: '戴森', key: '5' },
];

export const DOCK_ENTRIES: DockEntry[] = [
  // extract
  {
    id: 'miner',
    label: '矿机',
    category: 'extract',
    cost: BUILDINGS.miner.cost,
    description: BUILDINGS.miner.description,
    accentColor: BUILDINGS.miner.accentColor,
  },
  {
    id: 'depot',
    label: '仓库',
    category: 'extract',
    cost: BUILDINGS.depot.cost,
    description: BUILDINGS.depot.description,
    accentColor: BUILDINGS.depot.accentColor,
  },
  {
    id: 'foundation',
    label: '地基重塑',
    category: 'extract',
    cost: { glass: 10, iron_ingot: 10 },
    requiredTech: 'resonance_tech',
    description: '点击裂谷地形将其填平为可建造平地（10 玻璃 + 10 铁块）。',
    accentColor: '#94A3B8',
  },
  // power
  {
    id: 'wind_turbine',
    label: '风电',
    category: 'power',
    cost: BUILDINGS.wind_turbine.cost,
    description: BUILDINGS.wind_turbine.description,
    accentColor: BUILDINGS.wind_turbine.accentColor,
  },
  {
    id: 'thermal_gen',
    label: '火电',
    category: 'power',
    cost: BUILDINGS.thermal_gen.cost,
    description: BUILDINGS.thermal_gen.description,
    accentColor: BUILDINGS.thermal_gen.accentColor,
  },
  {
    id: 'solar_panel',
    label: '光伏',
    category: 'power',
    cost: BUILDINGS.solar_panel.cost,
    requiredTech: 'solar_thermal',
    description: BUILDINGS.solar_panel.description,
    accentColor: BUILDINGS.solar_panel.accentColor,
  },
  {
    id: 'power_pylon',
    label: '电塔',
    category: 'power',
    cost: BUILDINGS.power_pylon.cost,
    description: BUILDINGS.power_pylon.description,
    accentColor: BUILDINGS.power_pylon.accentColor,
  },
  {
    id: 'radiator',
    label: '散热塔',
    category: 'power',
    cost: BUILDINGS.radiator.cost,
    requiredTech: 'solar_thermal',
    description: BUILDINGS.radiator.description,
    accentColor: BUILDINGS.radiator.accentColor,
  },
  // production
  {
    id: 'smelter',
    label: '熔炉',
    category: 'production',
    cost: BUILDINGS.smelter.cost,
    description: BUILDINGS.smelter.description,
    accentColor: BUILDINGS.smelter.accentColor,
  },
  {
    id: 'assembler',
    label: '制造台',
    category: 'production',
    cost: BUILDINGS.assembler.cost,
    description: BUILDINGS.assembler.description,
    accentColor: BUILDINGS.assembler.accentColor,
  },
  {
    id: 'chem_plant',
    label: '化工',
    category: 'production',
    cost: BUILDINGS.chem_plant.cost,
    requiredTech: 'fluid_chem',
    description: BUILDINGS.chem_plant.description,
    accentColor: BUILDINGS.chem_plant.accentColor,
  },
  {
    id: 'beacon',
    label: '共振塔',
    category: 'production',
    cost: BUILDINGS.beacon.cost,
    requiredTech: 'resonance_tech',
    description: BUILDINGS.beacon.description,
    accentColor: BUILDINGS.beacon.accentColor,
  },
  // logistics
  {
    id: 'rail',
    label: '磁轨 (L)',
    category: 'logistics',
    cost: { iron_ingot: 2 },
    description: '依次点击起点与终点建筑，自动寻找最短不交叉路线。每格 2 铁块。',
    accentColor: '#38BDF8',
  },
  {
    id: 'junction',
    label: '立交枢纽',
    category: 'logistics',
    cost: BUILDINGS.junction.cost,
    description: BUILDINGS.junction.description,
    accentColor: BUILDINGS.junction.accentColor,
  },
  {
    id: 'logistics_tower',
    label: '物流塔',
    category: 'logistics',
    cost: BUILDINGS.logistics_tower.cost,
    requiredTech: 'interstellar',
    description: BUILDINGS.logistics_tower.description,
    accentColor: BUILDINGS.logistics_tower.accentColor,
  },
  // dyson
  {
    id: 'lab',
    label: '研究站',
    category: 'dyson',
    cost: BUILDINGS.lab.cost,
    description: BUILDINGS.lab.description,
    accentColor: BUILDINGS.lab.accentColor,
  },
  {
    id: 'rail_ejector',
    label: '弹射器',
    category: 'dyson',
    cost: BUILDINGS.rail_ejector.cost,
    requiredTech: 'dyson_swarm',
    description: BUILDINGS.rail_ejector.description,
    accentColor: BUILDINGS.rail_ejector.accentColor,
  },
  {
    id: 'rocket_silo',
    label: '发射井',
    category: 'dyson',
    cost: BUILDINGS.rocket_silo.cost,
    requiredTech: 'dyson_shell',
    description: BUILDINGS.rocket_silo.description,
    accentColor: BUILDINGS.rocket_silo.accentColor,
  },
  {
    id: 'ray_receiver',
    label: '接收站',
    category: 'dyson',
    cost: BUILDINGS.ray_receiver.cost,
    requiredTech: 'dyson_swarm',
    description: BUILDINGS.ray_receiver.description,
    accentColor: BUILDINGS.ray_receiver.accentColor,
  },
];

export const TECHS: Record<TechId, TechDef> = {
  fluid_chem: {
    id: 'fluid_chem',
    name: '流体化工',
    description: '解锁原油裂解与石墨烯工艺，开启能量矩阵（红糖）研发。',
    cost: { blue_matrix: 15 },
    requires: [],
    unlocks: ['化工精炼厂', '能量矩阵', '氢', '石墨烯'],
    tier: 1,
  },
  solar_thermal: {
    id: 'solar_thermal',
    name: '光伏与热控',
    description: '掌握赤道高能光伏发电与低温散热管理，破解集群过热瓶颈。',
    cost: { blue_matrix: 20 },
    requires: [],
    unlocks: ['太阳能板', '低温散热塔'],
    tier: 1,
  },
  resonance_tech: {
    id: 'resonance_tech',
    name: '共振与重塑',
    description: '解锁核心增幅共振塔与地形地基重塑，极致压榨有限六边形空间。',
    cost: { blue_matrix: 25 },
    requires: [],
    unlocks: ['增幅共振塔', '地基重塑工具'],
    tier: 1,
  },
  high_speed_rail: {
    id: 'high_speed_rail',
    name: '高速磁轨',
    description: '定向磁轨吞吐量由 3/s 提升至 8/s，脉动采矿机效率 +25%。',
    cost: { blue_matrix: 20, red_matrix: 15 },
    requires: ['fluid_chem'],
    unlocks: ['磁轨 Mk.II (8/s)', '采矿速度 +25%'],
    tier: 2,
  },
  interstellar: {
    id: 'interstellar',
    name: '星际物流与航行',
    description: '开辟前往「焦土星 · 炽岩熔域」的航线，解锁跨星系物流塔与结构矩阵。',
    cost: { blue_matrix: 30, red_matrix: 25 },
    requires: ['fluid_chem'],
    unlocks: ['星际物流塔', '结构矩阵', '星球：焦土星'],
    tier: 2,
  },
  dyson_swarm: {
    id: 'dyson_swarm',
    name: '戴森云计划',
    description: '开启恒星环带轨道，解锁「潮汐星」、太阳帆弹射与引力矩阵。',
    cost: { blue_matrix: 40, red_matrix: 35, yellow_matrix: 30 },
    requires: ['interstellar', 'solar_thermal'],
    unlocks: ['电磁轨道弹射器', '射线接收站', '太阳帆', '引力矩阵', '星球：潮汐星'],
    tier: 3,
  },
  dyson_shell: {
    id: 'dyson_shell',
    name: '戴森壳层工程',
    description: '发射运载火箭构筑永久戴森壳层，解锁射线光子提取与宇宙矩阵。',
    cost: { blue_matrix: 50, red_matrix: 45, yellow_matrix: 40, green_matrix: 30 },
    requires: ['dyson_swarm', 'resonance_tech'],
    unlocks: ['垂直发射井', '小型运载火箭', '宇宙矩阵', '接收站：光子模式'],
    tier: 4,
  },
  singularity: {
    id: 'singularity',
    name: '主脑奇点 · 终局协议',
    description: '汇集 40 宇宙矩阵并维持戴森球总功率 ≥ 500 MW，完成星环工程！',
    cost: { white_matrix: 40 },
    requires: ['dyson_shell'],
    requiresDysonMW: 500,
    unlocks: ['主线胜利', '无尽超频模式'],
    tier: 5,
  },
  // Infinite techs
  inf_mining: {
    id: 'inf_mining',
    name: '矿物萃取优化',
    description: '可无限重复：采矿机基础效率每级 +20%。',
    cost: { blue_matrix: 25, red_matrix: 20, yellow_matrix: 15 },
    requires: ['dyson_swarm'],
    unlocks: ['采矿效率 +20%'],
    tier: 6,
    infinite: true,
  },
  inf_speed: {
    id: 'inf_speed',
    name: '工业矩阵超频',
    description: '可无限重复：全部生产与科研设施速度每级 +15%。',
    cost: { red_matrix: 25, yellow_matrix: 20, green_matrix: 15 },
    requires: ['dyson_swarm'],
    unlocks: ['全局速度 +15%'],
    tier: 6,
    infinite: true,
  },
  inf_dyson: {
    id: 'inf_dyson',
    name: '恒星聚能谐振',
    description: '可无限重复：戴森云与壳层总发电功率每级 +25%。',
    cost: { yellow_matrix: 25, green_matrix: 20, white_matrix: 10 },
    requires: ['dyson_shell'],
    unlocks: ['戴森总功率 +25%'],
    tier: 6,
    infinite: true,
  },
};

export const TECH_ORDER: TechId[] = [
  'fluid_chem',
  'solar_thermal',
  'resonance_tech',
  'high_speed_rail',
  'interstellar',
  'dyson_swarm',
  'dyson_shell',
  'singularity',
  'inf_mining',
  'inf_speed',
  'inf_dyson',
];

export const MILESTONES: MilestoneDef[] = [
  {
    id: 'm_mine_iron_copper',
    title: '采集首批金属',
    description: '在铁矿与铜矿上各建造 1 座脉动采矿机',
    reward: { iron_ingot: 20, copper_ingot: 20 },
  },
  {
    id: 'm_adjacent_smelt',
    title: '邻接即连通',
    description: '紧贴采矿机放置电弧熔炉，触发自动物料流转',
    reward: { circuit: 20 },
  },
  {
    id: 'm_first_blue',
    title: '点亮电磁矩阵',
    description: '搭建制造台与研究站，累计产出 1 个蓝糖',
    reward: { glass: 30, circuit: 20 },
  },
  {
    id: 'm_tech_and_rail',
    title: '科研与定向磁轨',
    description: '完成 1 项科技研究并铺设 1 条定向磁轨',
    reward: { iron_ingot: 30, coil: 20 },
  },
  {
    id: 'm_ignis_chain',
    title: '跨星域工业网',
    description: '解锁焦土星，并建造 1 座星际物流塔',
    reward: { titanium_ingot: 25, processor: 20 },
  },
  {
    id: 'm_dyson_100mw',
    title: '戴森光辉初现',
    description: '发射太阳帆或火箭，使戴森球总功率 ≥ 100 MW',
    reward: { titanium_alloy: 30 },
  },
];

export const FOUND_COST: ItemCounts = { glass: 10, iron_ingot: 10 };
export const RAIL_STEP_COST: ItemCounts = { iron_ingot: 2 };

export function getRecipeOutputs(recipeId: RecipeId): ItemId[] {
  return Object.keys(RECIPES[recipeId].outputs) as ItemId[];
}

export function getRecipeInputs(recipeId: RecipeId): ItemId[] {
  return Object.keys(RECIPES[recipeId].inputs) as ItemId[];
}

export function hasStockpile(stockpile: ItemCounts, cost: ItemCounts): boolean {
  for (const [item, qty] of Object.entries(cost)) {
    if (!qty) continue;
    if ((stockpile[item as ItemId] ?? 0) < qty) return false;
  }
  return true;
}

export function deductStockpile(stockpile: ItemCounts, cost: ItemCounts): void {
  for (const [item, qty] of Object.entries(cost)) {
    if (!qty) continue;
    const id = item as ItemId;
    stockpile[id] = Math.max(0, (stockpile[id] ?? 0) - qty);
  }
}

export function addStockpile(stockpile: ItemCounts, gain: ItemCounts): void {
  for (const [item, qty] of Object.entries(gain)) {
    if (!qty) continue;
    const id = item as ItemId;
    stockpile[id] = (stockpile[id] ?? 0) + qty;
  }
}

export function getInfiniteTechCost(techId: 'inf_mining' | 'inf_speed' | 'inf_dyson', level: number): Partial<Record<MatrixId, number>> {
  const base = TECHS[techId].cost;
  const mult = Math.pow(1.45, level);
  const res: Partial<Record<MatrixId, number>> = {};
  for (const [k, v] of Object.entries(base)) {
    if (v) res[k as MatrixId] = Math.round(v * mult);
  }
  return res;
}

/**
 * Smart default recipe selection when placing a production building.
 * Looks at neighboring miners, producers, and rails to eliminate repetitive clicks.
 */
export function inferDefaultRecipe(
  planet: PlanetState,
  hexKey: string,
  buildingType: BuildingType,
  unlockedTechs: TechId[]
): RecipeId | null {
  if (
    buildingType !== 'smelter' &&
    buildingType !== 'assembler' &&
    buildingType !== 'chem_plant' &&
    buildingType !== 'lab'
  ) {
    return null;
  }

  const availableOutputs = new Set<ItemId>();
  for (const nKey of neighborKeys(hexKey)) {
    const nt = planet.tiles[nKey];
    if (!nt?.buildingId) continue;
    const nb = planet.buildings[nt.buildingId];
    if (!nb) continue;
    if (nb.type === 'miner' && nt.ore) {
      availableOutputs.add(nt.ore);
    } else if (nb.recipeId) {
      for (const outItem of getRecipeOutputs(nb.recipeId)) {
        availableOutputs.add(outItem);
      }
    } else if (nb.type === 'ray_receiver' && nb.rayMode === 'photon') {
      availableOutputs.add('antimatter');
    }
  }

  const candidates = RECIPES_BY_BUILDING[buildingType].filter((rid) => {
    const r = RECIPES[rid];
    return !r.requiredTech || unlockedTechs.includes(r.requiredTech);
  });

  // Prefer recipe where all inputs are already present in neighbors
  for (const rid of candidates) {
    const inputs = getRecipeInputs(rid);
    if (inputs.length > 0 && inputs.every((inp) => availableOutputs.has(inp))) {
      return rid;
    }
  }

  // Otherwise prefer recipe where at least one input is present
  for (const rid of candidates) {
    const inputs = getRecipeInputs(rid);
    if (inputs.some((inp) => availableOutputs.has(inp))) {
      return rid;
    }
  }

  // Fallback sensible defaults
  if (buildingType === 'smelter') return 'iron_ingot';
  if (buildingType === 'assembler') return 'circuit';
  if (buildingType === 'chem_plant') return 'hydrogen';
  return 'blue_matrix';
}
