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
  iron_ore: { id: 'iron_ore', name: '铁矿', shortName: '铁矿', category: 'ore', color: '#0284C7', marketPriceCR: 2 },
  copper_ore: { id: 'copper_ore', name: '铜矿', shortName: '铜矿', category: 'ore', color: '#EA580C', marketPriceCR: 2 },
  coal: {
    id: 'coal',
    name: '煤矿',
    shortName: '煤',
    category: 'ore',
    color: '#475569',
    marketPriceCR: 3,
    fuelValue: 3.0,
    fuelMW: 24,
  },
  stone: { id: 'stone', name: '石矿', shortName: '石', category: 'ore', color: '#64748B', marketPriceCR: 2 },
  crude_oil: {
    id: 'crude_oil',
    name: '原油',
    shortName: '原油',
    category: 'ore',
    color: '#D97706',
    marketPriceCR: 5,
    fuelValue: 4.5,
    fuelMW: 30,
  },
  silicon_ore: { id: 'silicon_ore', name: '硅矿', shortName: '硅矿', category: 'ore', color: '#0891B2', marketPriceCR: 4 },
  titanium_ore: { id: 'titanium_ore', name: '钛矿', shortName: '钛矿', category: 'ore', color: '#475569', marketPriceCR: 5 },

  // Processed Materials (7)
  iron_ingot: { id: 'iron_ingot', name: '铁块', shortName: '铁块', category: 'material', color: '#2563EB', marketPriceCR: 5 },
  copper_ingot: { id: 'copper_ingot', name: '铜块', shortName: '铜块', category: 'material', color: '#EA580C', marketPriceCR: 5 },
  magnet: { id: 'magnet', name: '磁铁', shortName: '磁铁', category: 'material', color: '#1D4ED8', marketPriceCR: 6 },
  graphite: {
    id: 'graphite',
    name: '高能石墨',
    shortName: '石墨',
    category: 'material',
    color: '#334155',
    marketPriceCR: 9,
    fuelValue: 8.0,
    fuelMW: 36,
  },
  glass: { id: 'glass', name: '玻璃', shortName: '玻璃', category: 'material', color: '#0EA5E9', marketPriceCR: 7 },
  silicon_ingot: { id: 'silicon_ingot', name: '高纯硅块', shortName: '硅块', category: 'material', color: '#06B6D4', marketPriceCR: 12 },
  titanium_ingot: { id: 'titanium_ingot', name: '钛块', shortName: '钛块', category: 'material', color: '#334155', marketPriceCR: 14 },

  // Components (8)
  gear: { id: 'gear', name: '精密齿轮', shortName: '齿轮', category: 'component', color: '#4F46E5', marketPriceCR: 9 },
  circuit: { id: 'circuit', name: '电路板', shortName: '电路', category: 'component', color: '#0D9488', marketPriceCR: 12 },
  coil: { id: 'coil', name: '磁线圈', shortName: '线圈', category: 'component', color: '#0284C7', marketPriceCR: 13 },
  hydrogen: {
    id: 'hydrogen',
    name: '氢',
    shortName: '氢',
    category: 'component',
    color: '#0EA5E9',
    marketPriceCR: 10,
    fuelValue: 9.0,
    fuelMW: 45,
  },
  graphene: { id: 'graphene', name: '石墨烯', shortName: '烯材', category: 'component', color: '#059669', marketPriceCR: 18 },
  processor: { id: 'processor', name: '处理器', shortName: '芯片', category: 'component', color: '#D97706', marketPriceCR: 32 },
  titanium_alloy: { id: 'titanium_alloy', name: '钛合金', shortName: '合金', category: 'component', color: '#475569', marketPriceCR: 36 },
  antimatter: { id: 'antimatter', name: '临界光子', shortName: '光子', category: 'component', color: '#0F172A', marketPriceCR: 80 },

  // Science Matrices (5)
  blue_matrix: { id: 'blue_matrix', name: '电磁矩阵', shortName: '蓝糖', category: 'matrix', color: '#2563EB', marketPriceCR: 28 },
  red_matrix: { id: 'red_matrix', name: '能量矩阵', shortName: '红糖', category: 'matrix', color: '#E11D48', marketPriceCR: 45 },
  yellow_matrix: { id: 'yellow_matrix', name: '结构矩阵', shortName: '黄糖', category: 'matrix', color: '#D97706', marketPriceCR: 68 },
  green_matrix: { id: 'green_matrix', name: '引力矩阵', shortName: '绿糖', category: 'matrix', color: '#059669', marketPriceCR: 95 },
  white_matrix: { id: 'white_matrix', name: '宇宙矩阵', shortName: '白糖', category: 'matrix', color: '#334155', marketPriceCR: 220 },

  // Dyson Payloads (2)
  solar_sail: { id: 'solar_sail', name: '太阳帆', shortName: '太阳帆', category: 'dyson', color: '#CA8A04', marketPriceCR: 35 },
  carrier_rocket: { id: 'carrier_rocket', name: '小型运载火箭', shortName: '火箭', category: 'dyson', color: '#EA580C', marketPriceCR: 160 },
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
    accentColor: '#2563EB',
  },
  copper_ingot: {
    id: 'copper_ingot',
    name: '铜块',
    building: 'smelter',
    inputs: { copper_ore: 1 },
    outputs: { copper_ingot: 1 },
    duration: 1.0,
    accentColor: '#EA580C',
  },
  magnet: {
    id: 'magnet',
    name: '磁铁',
    building: 'smelter',
    inputs: { iron_ore: 1 },
    outputs: { magnet: 1 },
    duration: 1.5,
    accentColor: '#1D4ED8',
  },
  graphite: {
    id: 'graphite',
    name: '高能石墨',
    building: 'smelter',
    inputs: { coal: 2 },
    outputs: { graphite: 1 },
    duration: 2.0,
    accentColor: '#334155',
  },
  glass: {
    id: 'glass',
    name: '玻璃',
    building: 'smelter',
    inputs: { stone: 2 },
    outputs: { glass: 1 },
    duration: 2.0,
    accentColor: '#0EA5E9',
  },
  silicon_ingot: {
    id: 'silicon_ingot',
    name: '高纯硅块',
    building: 'smelter',
    inputs: { silicon_ore: 2 },
    outputs: { silicon_ingot: 1 },
    duration: 2.0,
    accentColor: '#06B6D4',
  },
  silicon_from_stone: {
    id: 'silicon_from_stone',
    name: '石炼硅块',
    building: 'smelter',
    inputs: { stone: 4 },
    outputs: { silicon_ingot: 1 },
    duration: 3.0,
    accentColor: '#06B6D4',
  },
  titanium_ingot: {
    id: 'titanium_ingot',
    name: '钛块',
    building: 'smelter',
    inputs: { titanium_ore: 2 },
    outputs: { titanium_ingot: 1 },
    duration: 2.0,
    accentColor: '#334155',
  },
  titanium_alloy: {
    id: 'titanium_alloy',
    name: '钛合金',
    building: 'smelter',
    inputs: { titanium_ingot: 2, iron_ingot: 1, graphite: 1 },
    outputs: { titanium_alloy: 2 },
    duration: 2.5,
    accentColor: '#475569',
  },

  // Assembler
  gear: {
    id: 'gear',
    name: '精密齿轮',
    building: 'assembler',
    inputs: { iron_ingot: 2 },
    outputs: { gear: 2 },
    duration: 1.0,
    accentColor: '#4F46E5',
  },
  circuit: {
    id: 'circuit',
    name: '电路板',
    building: 'assembler',
    inputs: { iron_ingot: 2, copper_ingot: 1 },
    outputs: { circuit: 2 },
    duration: 1.0,
    accentColor: '#0D9488',
  },
  coil: {
    id: 'coil',
    name: '磁线圈',
    building: 'assembler',
    inputs: { magnet: 2, copper_ingot: 1 },
    outputs: { coil: 2 },
    duration: 1.0,
    accentColor: '#0284C7',
  },
  processor: {
    id: 'processor',
    name: '处理器',
    building: 'assembler',
    inputs: { circuit: 2, silicon_ingot: 2 },
    outputs: { processor: 1 },
    duration: 2.0,
    accentColor: '#D97706',
  },
  solar_sail: {
    id: 'solar_sail',
    name: '太阳帆',
    building: 'assembler',
    inputs: { graphene: 1, glass: 1 },
    outputs: { solar_sail: 2 },
    duration: 2.0,
    requiredTech: 'dyson_swarm',
    accentColor: '#CA8A04',
  },
  carrier_rocket: {
    id: 'carrier_rocket',
    name: '小型运载火箭',
    building: 'assembler',
    inputs: { titanium_alloy: 2, processor: 2, solar_sail: 2 },
    outputs: { carrier_rocket: 1 },
    duration: 4.0,
    requiredTech: 'dyson_shell',
    accentColor: '#EA580C',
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
    accentColor: '#0EA5E9',
  },
  graphene: {
    id: 'graphene',
    name: '石墨烯',
    building: 'chem_plant',
    inputs: { graphite: 2, crude_oil: 1 },
    outputs: { graphene: 2 },
    duration: 2.0,
    requiredTech: 'fluid_chem',
    accentColor: '#059669',
  },

  // Matrix Lab
  blue_matrix: {
    id: 'blue_matrix',
    name: '电磁矩阵',
    building: 'lab',
    inputs: { coil: 1, circuit: 1 },
    outputs: { blue_matrix: 1 },
    duration: 2.0,
    accentColor: '#2563EB',
  },
  red_matrix: {
    id: 'red_matrix',
    name: '能量矩阵',
    building: 'lab',
    inputs: { graphite: 2, hydrogen: 2 },
    outputs: { red_matrix: 1 },
    duration: 3.0,
    requiredTech: 'fluid_chem',
    accentColor: '#E11D48',
  },
  yellow_matrix: {
    id: 'yellow_matrix',
    name: '结构矩阵',
    building: 'lab',
    inputs: { titanium_ingot: 1, graphene: 1 },
    outputs: { yellow_matrix: 1 },
    duration: 3.0,
    requiredTech: 'interstellar',
    accentColor: '#D97706',
  },
  green_matrix: {
    id: 'green_matrix',
    name: '引力矩阵',
    building: 'lab',
    inputs: { processor: 1, titanium_alloy: 1 },
    outputs: { green_matrix: 1 },
    duration: 4.0,
    requiredTech: 'dyson_swarm',
    accentColor: '#059669',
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
    accentColor: '#334155',
  },
};

export const RECIPES_BY_BUILDING: Record<'smelter' | 'assembler' | 'chem_plant' | 'lab' | 'flex_cell', RecipeId[]> = {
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
  assembler: ['gear', 'circuit', 'coil', 'processor', 'solar_sail', 'carrier_rocket'],
  chem_plant: ['hydrogen', 'graphene'],
  lab: ['blue_matrix', 'red_matrix', 'yellow_matrix', 'green_matrix', 'white_matrix'],
  flex_cell: [
    'iron_ingot',
    'copper_ingot',
    'magnet',
    'gear',
    'circuit',
    'coil',
    'glass',
    'graphite',
    'processor',
    'solar_sail',
  ],
};

export const BELT_COST: ItemCounts = { iron_ingot: 1 };
export const BELT_SPEED_BY_TIER: Record<1 | 2 | 3, number> = { 1: 3.5, 2: 7.0, 3: 14.0 };
export const TIER_SPEED_MULT: Record<1 | 2 | 3, number> = { 1: 1.0, 2: 1.75, 3: 2.8 };

export const BUILDINGS: Record<BuildingType, BuildingDef> = {
  core: {
    type: 'core',
    name: '星港核心',
    shortName: '核心',
    category: 'special',
    description: '星球工业中枢：+18 MW 电力、半径 4 供电范围，送入物料自动进入 WMS 全局库存与订单池。',
    cost: {},
    powerDemandMW: 0,
    powerGenMW: 18,
    powerRadius: 4,
    baseHeat: 0,
    allowedLayers: [0],
    accentColor: '#D97706',
  },
  // Logistics
  vertical_lift: {
    type: 'vertical_lift',
    name: '垂直升降梯',
    shortName: '升降梯',
    category: 'logistics',
    description: '打通 L0 地面层 ↔ L1 高架物流层的立体通道！点击可切换「升至高架 / 降至地面」。',
    cost: { iron_ingot: 8, gear: 4 },
    powerDemandMW: 2,
    baseHeat: 0,
    placeOn: 'ground_only',
    allowedLayers: [0, 1],
    accentColor: '#2563EB',
  },
  splitter: {
    type: 'splitter',
    name: '智能分流器',
    shortName: '分流器',
    category: 'logistics',
    description: '支持 L0/L1 双层部署，将输入物料均衡分流至周围传送带，可选设定优先过滤物品。',
    cost: { iron_ingot: 6, circuit: 4 },
    powerDemandMW: 1,
    baseHeat: 0,
    placeOn: 'ground_only',
    allowedLayers: [0, 1],
    accentColor: '#0284C7',
  },
  merger: {
    type: 'merger',
    name: '多路合流器',
    shortName: '合流器',
    category: 'logistics',
    description: '支持 L0/L1 双层部署，将多条方向来料高速汇入单条主干传送带。',
    cost: { iron_ingot: 6, gear: 2 },
    powerDemandMW: 1,
    baseHeat: 0,
    placeOn: 'ground_only',
    allowedLayers: [0, 1],
    accentColor: '#0891B2',
  },
  dispatch_dock: {
    type: 'dispatch_dock',
    name: 'ERP 出货站台',
    shortName: '出货站',
    category: 'logistics',
    description: '连接传送带或产线末端，自动将成品发往当前进行中的 ERP 客户订单与全局仓库。',
    cost: { iron_ingot: 12, gear: 4 },
    powerDemandMW: 3,
    baseHeat: 0,
    placeOn: 'ground_only',
    allowedLayers: [0],
    accentColor: '#059669',
  },
  logistics_tower: {
    type: 'logistics_tower',
    name: '星际物流塔',
    shortName: '物流塔',
    category: 'logistics',
    description: '3 组可配置供需槽位，支持本星(8/s)与跨星系(10/s)无人空运，无视地形。',
    cost: { iron_ingot: 30, circuit: 20, glass: 15 },
    powerDemandMW: 25,
    baseHeat: 0,
    requiredTech: 'interstellar',
    placeOn: 'ground_only',
    allowedLayers: [0],
    accentColor: '#2563EB',
  },

  // Extraction & WMS Storage
  miner: {
    type: 'miner',
    name: '脉动采矿机',
    shortName: '矿机',
    category: 'extract',
    description: '建在矿脉上。基础 1.0/s，每紧贴 1 格同类矿脉 +35%；可原地升级至 Mk.III。',
    cost: { iron_ingot: 10, copper_ingot: 5 },
    powerDemandMW: 3,
    baseHeat: 0,
    placeOn: 'ore_only',
    allowedLayers: [0],
    upgradableMaxTier: 3,
    accentColor: '#0284C7',
  },
  depot: {
    type: 'depot',
    name: 'WMS 智能料仓',
    shortName: '料仓',
    category: 'extract',
    description: '六向全能缓冲仓，可切换自动并入全局库存，并配置 WMS 安全库存警报线。',
    cost: { iron_ingot: 8 },
    powerDemandMW: 1,
    baseHeat: 0,
    placeOn: 'ground_only',
    allowedLayers: [0],
    accentColor: '#475569',
  },

  // Production & Flexible MES
  smelter: {
    type: 'smelter',
    name: '电弧熔炉',
    shortName: '熔炉',
    category: 'production',
    description: '冶炼矿石与高阶合金。自动推断邻近矿石配方。产热 +1；可升级 Mk.III。',
    cost: { iron_ingot: 10, copper_ingot: 6 },
    powerDemandMW: 5,
    baseHeat: 1,
    placeOn: 'ground_only',
    allowedLayers: [0],
    upgradableMaxTier: 3,
    accentColor: '#EA580C',
  },
  assembler: {
    type: 'assembler',
    name: '精密制造台',
    shortName: '制造台',
    category: 'production',
    description: '合成齿轮、电路、线圈、处理器、太阳帆与火箭。产热 +1；可升级 Mk.III。',
    cost: { iron_ingot: 12, copper_ingot: 8 },
    powerDemandMW: 7,
    baseHeat: 1,
    placeOn: 'ground_only',
    allowedLayers: [0],
    upgradableMaxTier: 3,
    accentColor: '#2563EB',
  },
  flex_cell: {
    type: 'flex_cell',
    name: '柔性万能工位',
    shortName: '柔性位',
    category: 'production',
    description: 'MES 柔性制造单元：可随时切换冶炼/组装配方且无换产损耗，应对急单插单神器！',
    cost: { iron_ingot: 18, circuit: 10, gear: 8 },
    powerDemandMW: 9,
    baseHeat: 1,
    placeOn: 'ground_only',
    allowedLayers: [0],
    upgradableMaxTier: 2,
    accentColor: '#4F46E5',
  },
  chem_plant: {
    type: 'chem_plant',
    name: '化工精炼厂',
    shortName: '化工厂',
    category: 'production',
    description: '精炼原油产出氢与石墨烯。邻水 +35% 速率，产热 +1；可升级 Mk.II。',
    cost: { iron_ingot: 16, glass: 10, circuit: 8 },
    powerDemandMW: 10,
    baseHeat: 1,
    requiredTech: 'fluid_chem',
    placeOn: 'ground_only',
    allowedLayers: [0],
    upgradableMaxTier: 2,
    accentColor: '#0D9488',
  },
  beacon: {
    type: 'beacon',
    name: '增幅共振塔',
    shortName: '共振塔',
    category: 'production',
    description: '为周围 6 格生产/科研/发射建筑 +50% 速度（上限 +100%），同时增加 +1 热负荷。',
    cost: { iron_ingot: 15, circuit: 12, coil: 8 },
    powerDemandMW: 12,
    baseHeat: 0,
    requiredTech: 'resonance_tech',
    placeOn: 'ground_only',
    allowedLayers: [0],
    accentColor: '#D97706',
  },
  qc_station: {
    type: 'qc_station',
    name: 'QMS 自动质检站',
    shortName: '质检站',
    category: 'production',
    description: '覆盖周围 2 格：将生产良率提升至 99%，满足高标准客户质检订单要求。',
    cost: { iron_ingot: 14, circuit: 10, glass: 6 },
    powerDemandMW: 6,
    baseHeat: 0,
    placeOn: 'ground_only',
    allowedLayers: [0],
    accentColor: '#059669',
  },
  maint_bay: {
    type: 'maint_bay',
    name: '运维无人机站',
    shortName: '运维站',
    category: 'production',
    description: '覆盖周围 3 格：降低工业设备热负荷 -1 并维持高良率与稳态运行。',
    cost: { iron_ingot: 16, gear: 10, circuit: 8 },
    powerDemandMW: 6,
    baseHeat: 0,
    requiredTech: 'solar_thermal',
    placeOn: 'ground_only',
    allowedLayers: [0],
    accentColor: '#0284C7',
  },

  // Power & Thermal
  wind_turbine: {
    type: 'wind_turbine',
    name: '风力涡轮机',
    shortName: '风电',
    category: 'power',
    description: '+10 MW，高风带 +50%。尾流干扰：每紧贴 1 座风电 -25%（最低 25%）。',
    cost: { iron_ingot: 10, copper_ingot: 4 },
    powerDemandMW: 0,
    powerGenMW: 10,
    powerRadius: 2,
    baseHeat: 0,
    placeOn: 'ground_only',
    allowedLayers: [0],
    accentColor: '#0284C7',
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
    allowedLayers: [0],
    accentColor: '#EA580C',
  },
  solar_panel: {
    type: 'solar_panel',
    name: '太阳能板',
    shortName: '光伏',
    category: 'power',
    description: '+16 MW × 行星光照。赤道光照带 +60%，零热量排放。',
    cost: { copper_ingot: 10, glass: 10, circuit: 5 },
    powerDemandMW: 0,
    powerGenMW: 16,
    powerRadius: 2,
    baseHeat: 0,
    requiredTech: 'solar_thermal',
    placeOn: 'ground_only',
    allowedLayers: [0],
    accentColor: '#D97706',
  },
  geothermal_gen: {
    type: 'geothermal_gen',
    name: '裂谷地热电站',
    shortName: '地热',
    category: 'power',
    description: '专建于「裂谷」地形上的清洁基荷电源：稳定输出 +28 MW，变废为宝！',
    cost: { iron_ingot: 20, copper_ingot: 12, gear: 8 },
    powerDemandMW: 0,
    powerGenMW: 28,
    powerRadius: 3,
    baseHeat: 1,
    requiredTech: 'solar_thermal',
    placeOn: 'rift_only',
    allowedLayers: [0],
    accentColor: '#DC2626',
  },
  battery_bank: {
    type: 'battery_bank',
    name: '储能蓄电池组',
    shortName: '蓄电池',
    category: 'power',
    description: '储存 120 MJ 盈余电能并在急单超负荷时自动放电顶峰，保护电网不掉速。',
    cost: { iron_ingot: 12, copper_ingot: 10, circuit: 6 },
    powerDemandMW: 0,
    powerRadius: 2,
    baseHeat: 0,
    placeOn: 'ground_only',
    allowedLayers: [0],
    accentColor: '#059669',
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
    allowedLayers: [0],
    accentColor: '#D97706',
  },
  substation: {
    type: 'substation',
    name: '区域变电站',
    shortName: '变电站',
    category: 'power',
    description: '大型工业区配电核心：将电网覆盖扩展至 5 格大半径，整片厂区零电线杆。',
    cost: { iron_ingot: 18, copper_ingot: 12, coil: 10 },
    powerDemandMW: 0,
    powerRadius: 5,
    baseHeat: 0,
    requiredTech: 'multi_layer_belt',
    placeOn: 'ground_only',
    allowedLayers: [0],
    accentColor: '#B45309',
  },
  radiator: {
    type: 'radiator',
    name: '低温散热塔',
    shortName: '散热塔',
    category: 'power',
    description: '使周围 6 格降温 -2（紧贴水域增强至 -3），防止集群过热降速。',
    cost: { iron_ingot: 12, glass: 8 },
    powerDemandMW: 4,
    baseHeat: 0,
    requiredTech: 'solar_thermal',
    placeOn: 'ground_only',
    allowedLayers: [0],
    accentColor: '#0D9488',
  },

  // Dyson & Science
  lab: {
    type: 'lab',
    name: '矩阵研究站',
    shortName: '研究站',
    category: 'dyson',
    description: '合成五色科研矩阵并自动注入科研。每邻接 1 座研究站 +15% 速度（上限 +45%）。',
    cost: { iron_ingot: 12, glass: 8, circuit: 6 },
    powerDemandMW: 8,
    baseHeat: 0,
    placeOn: 'ground_only',
    allowedLayers: [0],
    upgradableMaxTier: 2,
    accentColor: '#2563EB',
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
    allowedLayers: [0],
    accentColor: '#CA8A04',
  },
  rocket_silo: {
    type: 'rocket_silo',
    name: '垂直发射井',
    shortName: '发射井',
    category: 'dyson',
    description: '消耗小型运载火箭建造永久戴森壳层（每枚 +12 MW，50 枚完成 100% 壳层）。',
    cost: { titanium_alloy: 40, processor: 25, graphene: 20 },
    powerDemandMW: 30,
    baseHeat: 1,
    requiredTech: 'dyson_shell',
    placeOn: 'ground_only',
    allowedLayers: [0],
    accentColor: '#EA580C',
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
    allowedLayers: [0],
    accentColor: '#D97706',
  },
};

export interface DockEntry {
  id: BuildingType | 'belt' | 'foundation' | 'upgrade';
  label: string;
  category: DockCategory;
  cost: ItemCounts;
  requiredTech?: TechId;
  description: string;
  accentColor: string;
}

export const DOCK_CATEGORIES: Array<{ id: DockCategory; label: string; key: string }> = [
  { id: 'logistics', label: '物流与立体', key: '1' },
  { id: 'extract', label: '采矿与仓储', key: '2' },
  { id: 'production', label: '生产与柔性', key: '3' },
  { id: 'power', label: '电力与热控', key: '4' },
  { id: 'dyson', label: '科研与戴森', key: '5' },
];

export const DOCK_ENTRIES: DockEntry[] = [
  // logistics
  {
    id: 'belt',
    label: '传送带 (B)',
    category: 'logistics',
    cost: BELT_COST,
    description: '左键拖拽自动铺设连续六边形传送带！支持 L0 地面层与 L1 高架层（按 Q/E 切层）。',
    accentColor: '#2563EB',
  },
  {
    id: 'vertical_lift',
    label: '垂直升降梯',
    category: 'logistics',
    cost: BUILDINGS.vertical_lift.cost,
    description: BUILDINGS.vertical_lift.description,
    accentColor: BUILDINGS.vertical_lift.accentColor,
  },
  {
    id: 'splitter',
    label: '分流器',
    category: 'logistics',
    cost: BUILDINGS.splitter.cost,
    description: BUILDINGS.splitter.description,
    accentColor: BUILDINGS.splitter.accentColor,
  },
  {
    id: 'merger',
    label: '合流器',
    category: 'logistics',
    cost: BUILDINGS.merger.cost,
    description: BUILDINGS.merger.description,
    accentColor: BUILDINGS.merger.accentColor,
  },
  {
    id: 'dispatch_dock',
    label: '出货站台',
    category: 'logistics',
    cost: BUILDINGS.dispatch_dock.cost,
    description: BUILDINGS.dispatch_dock.description,
    accentColor: BUILDINGS.dispatch_dock.accentColor,
  },
  {
    id: 'logistics_tower',
    label: '星际物流塔',
    category: 'logistics',
    cost: BUILDINGS.logistics_tower.cost,
    requiredTech: 'interstellar',
    description: BUILDINGS.logistics_tower.description,
    accentColor: BUILDINGS.logistics_tower.accentColor,
  },
  // extract
  {
    id: 'miner',
    label: '采矿机',
    category: 'extract',
    cost: BUILDINGS.miner.cost,
    description: BUILDINGS.miner.description,
    accentColor: BUILDINGS.miner.accentColor,
  },
  {
    id: 'depot',
    label: '智能料仓',
    category: 'extract',
    cost: BUILDINGS.depot.cost,
    description: BUILDINGS.depot.description,
    accentColor: BUILDINGS.depot.accentColor,
  },
  {
    id: 'upgrade',
    label: '原地升级 (U)',
    category: 'extract',
    cost: { gear: 6, circuit: 4 },
    description: '点击任意可升级建筑或传送带，原地无缝升阶至 Mk.II / Mk.III（不中断产线）。',
    accentColor: '#4F46E5',
  },
  {
    id: 'foundation',
    label: '地基重塑',
    category: 'extract',
    cost: { glass: 10, iron_ingot: 10 },
    requiredTech: 'resonance_tech',
    description: '点击裂谷地形将其填平为可建造平地（10 玻璃 + 10 铁块）。',
    accentColor: '#64748B',
  },
  // production
  {
    id: 'smelter',
    label: '电弧熔炉',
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
    id: 'flex_cell',
    label: '柔性工位',
    category: 'production',
    cost: BUILDINGS.flex_cell.cost,
    description: BUILDINGS.flex_cell.description,
    accentColor: BUILDINGS.flex_cell.accentColor,
  },
  {
    id: 'chem_plant',
    label: '化工厂',
    category: 'production',
    cost: BUILDINGS.chem_plant.cost,
    requiredTech: 'fluid_chem',
    description: BUILDINGS.chem_plant.description,
    accentColor: BUILDINGS.chem_plant.accentColor,
  },
  {
    id: 'qc_station',
    label: '质检站',
    category: 'production',
    cost: BUILDINGS.qc_station.cost,
    description: BUILDINGS.qc_station.description,
    accentColor: BUILDINGS.qc_station.accentColor,
  },
  {
    id: 'maint_bay',
    label: '运维站',
    category: 'production',
    cost: BUILDINGS.maint_bay.cost,
    requiredTech: 'solar_thermal',
    description: BUILDINGS.maint_bay.description,
    accentColor: BUILDINGS.maint_bay.accentColor,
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
    id: 'battery_bank',
    label: '蓄电池',
    category: 'power',
    cost: BUILDINGS.battery_bank.cost,
    description: BUILDINGS.battery_bank.description,
    accentColor: BUILDINGS.battery_bank.accentColor,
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
    id: 'substation',
    label: '变电站',
    category: 'power',
    cost: BUILDINGS.substation.cost,
    requiredTech: 'multi_layer_belt',
    description: BUILDINGS.substation.description,
    accentColor: BUILDINGS.substation.accentColor,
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
    id: 'geothermal_gen',
    label: '地热站',
    category: 'power',
    cost: BUILDINGS.geothermal_gen.cost,
    requiredTech: 'solar_thermal',
    description: BUILDINGS.geothermal_gen.description,
    accentColor: BUILDINGS.geothermal_gen.accentColor,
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
  multi_layer_belt: {
    id: 'multi_layer_belt',
    name: '高架物流与配电',
    description: '解锁区域变电站（5 格大范围配电），并强化立体输送体系。',
    cost: { blue_matrix: 12 },
    requires: [],
    unlocks: ['区域变电站', '高架带吞吐 +20%'],
    tier: 1,
  },
  fluid_chem: {
    id: 'fluid_chem',
    name: '流体化工',
    description: '解锁原油裂解与石墨烯工艺，开启能量矩阵（红糖）研发。',
    cost: { blue_matrix: 15 },
    requires: [],
    unlocks: ['化工厂', '能量矩阵', '氢', '石墨烯'],
    tier: 1,
  },
  solar_thermal: {
    id: 'solar_thermal',
    name: '光伏地热与热控',
    description: '掌握赤道光伏、裂谷地热电站、低温散热塔与运维无人机站。',
    cost: { blue_matrix: 20 },
    requires: [],
    unlocks: ['太阳能板', '地热站', '散热塔', '运维站'],
    tier: 1,
  },
  resonance_tech: {
    id: 'resonance_tech',
    name: '共振与地基重塑',
    description: '解锁增幅共振塔与地基填谷工具，极致压榨立体厂区空间。',
    cost: { blue_matrix: 25 },
    requires: [],
    unlocks: ['增幅共振塔', '地基重塑'],
    tier: 1,
  },
  high_speed_belt: {
    id: 'high_speed_belt',
    name: '高速立体传送',
    description: '全部传送带基础速率 +35%，采矿机效率 +25%。',
    cost: { blue_matrix: 20, red_matrix: 15 },
    requires: ['fluid_chem', 'multi_layer_belt'],
    unlocks: ['全传送带 +35%', '采矿速度 +25%'],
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
  'multi_layer_belt',
  'fluid_chem',
  'solar_thermal',
  'resonance_tech',
  'high_speed_belt',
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
    id: 'm_first_order',
    title: '首单试产交付',
    description: '完成 ERP 首笔销售工单 WO-001（交付 20 铁块）',
    reward: { iron_ingot: 30, gear: 16 },
    rewardCR: 150,
  },
  {
    id: 'm_first_belt_layer',
    title: '立体传送起步',
    description: '铺设 3 格传送带，或建造 1 座垂直升降梯进入 L1 高架层',
    reward: { iron_ingot: 30, copper_ingot: 20 },
    rewardCR: 180,
  },
  {
    id: 'm_first_blue',
    title: '点亮电磁矩阵',
    description: '搭建研究站并累计产出首批电磁矩阵（蓝糖）',
    reward: { glass: 30, circuit: 25 },
    rewardCR: 220,
  },
  {
    id: 'm_expand_sector',
    title: '工业园区扩地',
    description: '在母星使用信用点解锁至少 1 个外围工业扇区',
    reward: { gear: 25, circuit: 25 },
    rewardCR: 300,
  },
  {
    id: 'm_ignis_chain',
    title: '跨星域工业网',
    description: '解锁焦土星，并建造 1 座星际物流塔',
    reward: { titanium_ingot: 30, processor: 20 },
    rewardCR: 500,
  },
  {
    id: 'm_dyson_100mw',
    title: '戴森光辉初现',
    description: '发射太阳帆或火箭，使戴森球总功率 ≥ 100 MW',
    reward: { titanium_alloy: 30 },
    rewardCR: 800,
  },
];

export const FOUND_COST: ItemCounts = { glass: 10, iron_ingot: 10 };
export const UPGRADE_COST: ItemCounts = { gear: 6, circuit: 4 };

export function getRecipeOutputs(recipeId: RecipeId): ItemId[] {
  return Object.keys(RECIPES[recipeId].outputs) as ItemId[];
}

export function getRecipeInputs(recipeId: RecipeId): ItemId[] {
  return Object.keys(RECIPES[recipeId].inputs) as ItemId[];
}

export function getPrimaryRecipeForItem(item: ItemId): RecipeDef | null {
  for (const r of Object.values(RECIPES)) {
    if (r.id === 'silicon_from_stone') continue;
    if ((r.outputs[item] ?? 0) > 0) return r;
  }
  return null;
}

export function getRecipesUsingItem(item: ItemId): RecipeDef[] {
  return Object.values(RECIPES).filter((r) => (r.inputs[item] ?? 0) > 0);
}

export interface BomNode {
  item: ItemId;
  ratePerMin: number;
  recipe: RecipeDef | null;
  machinesNeeded: number;
  children: BomNode[];
}

/**
 * Builds an ERP multi-level BOM explosion tree for any target item & rate/min!
 */
export function buildBomTree(item: ItemId, targetRatePerMin: number, depth = 0): BomNode {
  const recipe = getPrimaryRecipeForItem(item);
  if (!recipe || depth >= 5) {
    const miners = ITEMS[item]?.category === 'ore' ? targetRatePerMin / 60 : 0;
    return { item, ratePerMin: targetRatePerMin, recipe: null, machinesNeeded: miners, children: [] };
  }
  const outQty = recipe.outputs[item] ?? 1;
  const cyclesPerMin = targetRatePerMin / outQty;
  const machinesNeeded = (cyclesPerMin * recipe.duration) / 60;
  const children: BomNode[] = Object.entries(recipe.inputs).map(([inKey, inQty]) =>
    buildBomTree(inKey as ItemId, cyclesPerMin * (inQty ?? 0), depth + 1)
  );
  return { item, ratePerMin: targetRatePerMin, recipe, machinesNeeded, children };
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

export function getInfiniteTechCost(
  techId: 'inf_mining' | 'inf_speed' | 'inf_dyson',
  level: number
): Partial<Record<MatrixId, number>> {
  const base = TECHS[techId].cost;
  const mult = Math.pow(1.45, level);
  const res: Partial<Record<MatrixId, number>> = {};
  for (const [k, v] of Object.entries(base)) {
    if (v) res[k as MatrixId] = Math.round(v * mult);
  }
  return res;
}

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
    buildingType !== 'lab' &&
    buildingType !== 'flex_cell'
  ) {
    return null;
  }

  const availableOutputs = new Set<ItemId>();
  for (const nKey of neighborKeys(hexKey)) {
    const nt = planet.tiles[nKey];
    if (nt?.buildingId) {
      const nb = planet.buildings[nt.buildingId];
      if (nb) {
        if (nb.type === 'miner' && nt.ore) availableOutputs.add(nt.ore);
        else if (nb.recipeId) {
          for (const outItem of getRecipeOutputs(nb.recipeId)) availableOutputs.add(outItem);
        } else if (nb.type === 'ray_receiver' && nb.rayMode === 'photon') {
          availableOutputs.add('antimatter');
        }
      }
    }
    const belt0 = planet.beltsL0[nKey];
    if (belt0?.lastItem) availableOutputs.add(belt0.lastItem);
  }

  const candidates = RECIPES_BY_BUILDING[buildingType].filter((rid) => {
    const r = RECIPES[rid];
    return !r.requiredTech || unlockedTechs.includes(r.requiredTech);
  });

  for (const rid of candidates) {
    const inputs = getRecipeInputs(rid);
    if (inputs.length > 0 && inputs.every((inp) => availableOutputs.has(inp))) return rid;
  }
  for (const rid of candidates) {
    const inputs = getRecipeInputs(rid);
    if (inputs.some((inp) => availableOutputs.has(inp))) return rid;
  }

  if (buildingType === 'smelter') return 'iron_ingot';
  if (buildingType === 'assembler' || buildingType === 'flex_cell') return 'circuit';
  if (buildingType === 'chem_plant') return 'hydrogen';
  return 'blue_matrix';
}
