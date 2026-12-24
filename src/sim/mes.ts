import {
  BUILDINGS,
  ITEMS,
  RECIPES,
  UPGRADE_COST,
  addStockpile,
  deductStockpile,
  hasStockpile,
} from './catalog';
import { recomputePlanetFields } from './fields';
import { getPlanetAverageQuality } from './orders';
import type { BuildingInstance, GameState, ItemId, PlanetState } from './types';

export interface PlanetOeeReport {
  availability: number; // 0..1
  performance: number; // 0..1
  quality: number; // 0..1
  oee: number; // 0..1
  totalProdMachines: number;
  activeCount: number;
  starvedCount: number;
  blockedCount: number;
  overheatedCount: number;
  noPowerCount: number;
}

export interface ProductionLineSummary {
  lineId: string;
  item: ItemId;
  label: string;
  buildingType: BuildingInstance['type'];
  buildings: BuildingInstance[];
  count: number;
  activeCount: number;
  bottleneckCount: number;
  upgradableCount: number;
  avgSpeedMult: number;
  avgQuality: number;
  ratePerMin: number;
  sampleHexKey: string;
  bottleneckHexKey: string | null;
}

export interface MrpRow {
  item: ItemId;
  grossDemand: number; // total remaining across active orders
  onHand: number;
  netShortage: number;
  prodRatePerMin: number;
  consumeRatePerMin: number;
  netRatePerMin: number;
  etaSec: number | null; // null if already covered or no net positive production
  status: 'ready' | 'producing' | 'shortage' | 'no_line';
}

export interface UpgradeDirective {
  id: string;
  severity: 'high' | 'medium' | 'info';
  title: string;
  detail: string;
  actionLabel: string;
  actionKind: 'batch_upgrade' | 'focus_hex' | 'open_sectors' | 'build_qc' | 'open_bom';
  targetItem?: ItemId;
  targetHex?: string;
}

export interface EnterpriseStageInfo {
  level: 1 | 2 | 3 | 4;
  name: string;
  subtitle: string;
  completedOrders: number;
  unlockedSectors: number;
  nextMilestoneText: string;
  progressPct: number;
}

const PROD_TYPES = new Set(['miner', 'smelter', 'assembler', 'flex_cell', 'chem_plant', 'lab']);

export function computePlanetOee(planet: PlanetState | undefined): PlanetOeeReport {
  if (!planet) {
    return {
      availability: 1,
      performance: 1,
      quality: 0.92,
      oee: 0.92,
      totalProdMachines: 0,
      activeCount: 0,
      starvedCount: 0,
      blockedCount: 0,
      overheatedCount: 0,
      noPowerCount: 0,
    };
  }

  const machines = Object.values(planet.buildings).filter((b) => PROD_TYPES.has(b.type));
  if (machines.length === 0) {
    return {
      availability: 0,
      performance: 0,
      quality: 0.92,
      oee: 0,
      totalProdMachines: 0,
      activeCount: 0,
      starvedCount: 0,
      blockedCount: 0,
      overheatedCount: 0,
      noPowerCount: 0,
    };
  }

  let poweredReady = 0;
  let activeCount = 0;
  let starvedCount = 0;
  let blockedCount = 0;
  let overheatedCount = 0;
  let noPowerCount = 0;
  let perfAccum = 0;
  let qualityAccum = 0;

  for (const b of machines) {
    if (!b.modifiers.powered) noPowerCount++;
    else if (b.status !== 'no_recipe') poweredReady++;

    if (b.status === 'active') {
      activeCount++;
      perfAccum += Math.min(1.25, b.modifiers.speedMult);
    } else if (b.status === 'low_power') {
      activeCount++;
      perfAccum += 0.55;
    } else if (b.status === 'starved') {
      starvedCount++;
    } else if (b.status === 'blocked') {
      blockedCount++;
    }
    if (b.modifiers.overheated) overheatedCount++;
    qualityAccum += b.modifiers.qualityScore;
  }

  const availability = poweredReady / machines.length;
  const performance = Math.min(1, poweredReady > 0 ? perfAccum / poweredReady : 0);
  const quality = qualityAccum / machines.length;
  const oee = availability * performance * quality;

  return {
    availability,
    performance,
    quality,
    oee,
    totalProdMachines: machines.length,
    activeCount,
    starvedCount,
    blockedCount,
    overheatedCount,
    noPowerCount,
  };
}

export function computeProductionLines(state: GameState): ProductionLineSummary[] {
  const planet = state.planets[state.activePlanetId];
  if (!planet) return [];

  const groups = new Map<string, { item: ItemId; type: BuildingInstance['type']; list: BuildingInstance[] }>();

  for (const b of Object.values(planet.buildings)) {
    if (!PROD_TYPES.has(b.type)) continue;
    let outItem: ItemId | null = null;
    if (b.type === 'miner') {
      outItem = planet.tiles[b.hexKey]?.ore ?? null;
    } else if (b.recipeId && RECIPES[b.recipeId]) {
      outItem = (Object.keys(RECIPES[b.recipeId].outputs)[0] as ItemId) ?? null;
    }
    if (!outItem) continue;

    const key = `${outItem}__${b.type}`;
    const existing = groups.get(key);
    if (existing) existing.list.push(b);
    else groups.set(key, { item: outItem, type: b.type, list: [b] });
  }

  const result: ProductionLineSummary[] = [];
  for (const [lineId, g] of groups.entries()) {
    const activeCount = g.list.filter((b) => b.status === 'active').length;
    const bottleneck = g.list.find(
      (b) => b.status === 'starved' || b.status === 'blocked' || b.status === 'no_power' || b.modifiers.overheated
    );
    const bottleneckCount = g.list.filter(
      (b) => b.status === 'starved' || b.status === 'blocked' || b.status === 'no_power' || b.modifiers.overheated
    ).length;
    const upgradableCount = g.list.filter(
      (b) => b.tier < (BUILDINGS[b.type].upgradableMaxTier ?? 1)
    ).length;
    const avgSpeedMult = g.list.reduce((a, b) => a + b.modifiers.speedMult, 0) / g.list.length;
    const avgQuality = g.list.reduce((a, b) => a + b.modifiers.qualityScore, 0) / g.list.length;

    result.push({
      lineId,
      item: g.item,
      label: `${ITEMS[g.item].name}产线 (${BUILDINGS[g.type].shortName})`,
      buildingType: g.type,
      buildings: g.list,
      count: g.list.length,
      activeCount,
      bottleneckCount,
      upgradableCount,
      avgSpeedMult,
      avgQuality,
      ratePerMin: Math.round(state.currentRatesPerMin[g.item] ?? 0),
      sampleHexKey: g.list[0].hexKey,
      bottleneckHexKey: bottleneck?.hexKey ?? null,
    });
  }

  return result.sort((a, b) => b.count - a.count);
}

export function computeMrpReport(state: GameState): MrpRow[] {
  const demandMap = new Map<ItemId, number>();

  for (const ord of state.orders) {
    if (ord.status !== 'active' && ord.status !== 'available') continue;
    // Active orders count as firm demand; available orders show as forecasted if no active orders exist
    if (ord.status !== 'active' && state.orders.some((o) => o.status === 'active')) continue;
    for (const [k, req] of Object.entries(ord.requirements)) {
      if (!req) continue;
      const item = k as ItemId;
      const rem = Math.max(0, req - Math.floor(ord.delivered[item] ?? 0));
      if (rem > 0) {
        demandMap.set(item, (demandMap.get(item) ?? 0) + rem);
      }
    }
  }

  const rows: MrpRow[] = [];
  for (const [item, grossDemand] of demandMap.entries()) {
    const onHand = Math.floor(state.stockpile[item] ?? 0);
    const netShortage = Math.max(0, grossDemand - onHand);
    const prodRate = state.currentRatesPerMin[item] ?? 0;
    const consRate = state.currentConsumeRatesPerMin[item] ?? 0;
    const netRate = prodRate - consRate;

    let status: MrpRow['status'] = 'ready';
    let etaSec: number | null = null;
    if (netShortage <= 0) {
      status = 'ready';
    } else if (netRate > 0.5) {
      status = 'producing';
      etaSec = Math.ceil((netShortage / netRate) * 60);
    } else if (prodRate > 0.5) {
      status = 'shortage';
    } else {
      status = 'no_line';
    }

    rows.push({
      item,
      grossDemand,
      onHand,
      netShortage,
      prodRatePerMin: Math.round(prodRate),
      consumeRatePerMin: Math.round(consRate),
      netRatePerMin: Math.round(netRate),
      etaSec,
      status,
    });
  }

  return rows.sort((a, b) => b.netShortage - a.netShortage);
}

export function getEnterpriseStage(state: GameState): EnterpriseStageInfo {
  const completedOrders = state.orderHistory.filter((h) => h.outcome === 'completed').length;
  const terra = state.planets.terra;
  const unlockedSectors = terra
    ? Object.values(terra.sectors).filter((s) => s.unlocked).length
    : 1;

  if (state.dyson.totalPowerMW >= 100 || completedOrders >= 10) {
    return {
      level: 4,
      name: 'L4 · 戴森巨构总承包商',
      subtitle: '跨星系供应链 + 戴森壳层建造阶段',
      completedOrders,
      unlockedSectors,
      nextMilestoneText: '闭合 100% 戴森壳层并达成主脑奇点',
      progressPct: Math.min(100, Math.round(state.dyson.shellProgress * 100)),
    };
  }
  if (completedOrders >= 4 || unlockedSectors >= 3) {
    return {
      level: 3,
      name: 'L3 · ISO-99 星环工业集团',
      subtitle: '高品控订单 + 多扇区立体协同制造',
      completedOrders,
      unlockedSectors,
      nextMilestoneText: '戴森辐射 ≥ 100 MW 或累计交付 10 单晋升 L4',
      progressPct: Math.min(100, Math.round((completedOrders / 10) * 100)),
    };
  }
  if (completedOrders >= 1) {
    return {
      level: 2,
      name: 'L2 · 精密机电智造厂',
      subtitle: '订单驱动产线升阶 Mk.II + 柔性换产 + 外围扩地',
      completedOrders,
      unlockedSectors,
      nextMilestoneText: `累计交付 4 单或解锁 3 个扇区晋升 L3（当前 ${completedOrders}/4 单）`,
      progressPct: Math.min(100, Math.round((completedOrders / 4) * 100)),
    };
  }
  return {
    level: 1,
    name: 'L1 · 初创冶金工坊',
    subtitle: '搭建起手产线并完成首单 WO-001 积累启动资金',
    completedOrders,
    unlockedSectors,
    nextMilestoneText: '完成首单 WO-001 晋升 L2 精密智造厂',
    progressPct: 15,
  };
}

export function computeUpgradeDirectives(state: GameState): UpgradeDirective[] {
  const directives: UpgradeDirective[] = [];
  const mrp = computeMrpReport(state);
  const lines = computeProductionLines(state);
  const avgQuality = getPlanetAverageQuality(state);

  // 1. Quality gap for active QC order
  const qcOrder = state.orders.find(
    (o) => (o.status === 'active' || o.status === 'available') && o.minQuality && avgQuality < o.minQuality
  );
  if (qcOrder && qcOrder.minQuality) {
    directives.push({
      id: 'dir_qc',
      severity: 'high',
      title: `品控告警：${qcOrder.code} 要求良率 ≥ ${Math.round(qcOrder.minQuality * 100)}%`,
      detail: `当前全厂平均良率 ${Math.round(avgQuality * 100)}%，在核心厂区部署 1 座「QMS 自动质检站」即可将半径 2 格内所有产线良率拉升至 99%。`,
      actionLabel: '选用 QMS 质检站',
      actionKind: 'build_qc',
    });
  }

  // 2. MRP shortage -> batch upgrade existing line OR open BOM
  for (const row of mrp.slice(0, 2)) {
    if (row.netShortage <= 0) continue;
    const line = lines.find((l) => l.item === row.item);
    if (line && line.upgradableCount > 0) {
      directives.push({
        id: `dir_upg_${row.item}`,
        severity: 'high',
        title: `产能扩容：${ITEMS[row.item].name} 订单缺口 ${row.netShortage} 件`,
        detail: `检测到 ${line.upgradableCount} 座 Mk.I ${BUILDINGS[line.buildingType].shortName} 可直接原地升阶至 Mk.II（速度 ×1.75，不破坏现有连线）！`,
        actionLabel: `一键升阶 ${ITEMS[row.item].shortName} 产线`,
        actionKind: 'batch_upgrade',
        targetItem: row.item,
      });
    } else if (!line) {
      directives.push({
        id: `dir_bom_${row.item}`,
        severity: 'medium',
        title: `新建产线建议：尚未建设「${ITEMS[row.item].name}」产线`,
        detail: `当前订单需要 ${row.grossDemand} 件 ${ITEMS[row.item].name}，点击查看多级 BOM 工艺树估算所需设备。`,
        actionLabel: '查看 BOM 工艺',
        actionKind: 'open_bom',
        targetItem: row.item,
      });
    }
  }

  // 3. Bottleneck machine locator
  const bottleneckLine = lines.find((l) => l.bottleneckHexKey);
  if (bottleneckLine && bottleneckLine.bottleneckHexKey) {
    directives.push({
      id: `dir_bn_${bottleneckLine.lineId}`,
      severity: 'medium',
      title: `MES 异常诊断：${bottleneckLine.label} 存在 ${bottleneckLine.bottleneckCount} 处瓶颈`,
      detail: '部分设备处于缺料、堵塞、未通电或过热状态，建议切换工厂视图定位修复或架设 L1 高架补料。',
      actionLabel: '定位瓶颈设备',
      actionKind: 'focus_hex',
      targetHex: bottleneckLine.bottleneckHexKey,
    });
  }

  // 4. Sector expansion readiness
  const terra = state.planets.terra;
  const affordableSector = terra
    ? Object.values(terra.sectors).find((s) => !s.unlocked && state.credits >= s.unlockCostCR)
    : undefined;
  if (affordableSector) {
    directives.push({
      id: `dir_sec_${affordableSector.id}`,
      severity: 'info',
      title: `二期扩地就绪：可划拨「${affordableSector.name}」`,
      detail: `账户已有 ${Math.floor(state.credits)} CR（需 ${affordableSector.unlockCostCR} CR），划拨新扇区可立即获得${affordableSector.subtitle}。`,
      actionLabel: '前往扇区扩地',
      actionKind: 'open_sectors',
      targetHex: affordableSector.centerKey,
    });
  }

  return directives;
}

/**
 * Batch-upgrades all upgradable buildings on the active planet producing `targetItem`
 * using available WMS stockpile (Mk.I -> Mk.II -> Mk.III).
 */
export function batchUpgradeItemLine(
  state: GameState,
  targetItem: ItemId
): { upgraded: number; reason?: string } {
  const planet = state.planets[state.activePlanetId];
  if (!planet) return { upgraded: 0, reason: '星球不存在' };

  const candidates = Object.values(planet.buildings).filter((b) => {
    const maxTier = BUILDINGS[b.type].upgradableMaxTier ?? 1;
    if (b.tier >= maxTier) return false;
    if (b.type === 'miner') return planet.tiles[b.hexKey]?.ore === targetItem;
    if (b.recipeId && RECIPES[b.recipeId]) {
      return Boolean(RECIPES[b.recipeId].outputs[targetItem]);
    }
    return false;
  });

  if (candidates.length === 0) {
    return { upgraded: 0, reason: '该产线设备已全部满阶或暂无对应设备' };
  }

  let upgraded = 0;
  for (const b of candidates) {
    if (!hasStockpile(state.stockpile, UPGRADE_COST)) break;
    deductStockpile(state.stockpile, UPGRADE_COST);
    b.tier = (b.tier + 1) as 2 | 3;
    upgraded++;
  }

  if (upgraded === 0) {
    return { upgraded: 0, reason: 'WMS 库存不足（每座升阶需 6 齿轮 + 4 电路板）' };
  }

  recomputePlanetFields(planet, state);
  return { upgraded };
}

/**
 * Negotiate a +120s deadline extension on an active rush order for 3 reputation.
 */
export function negotiateOrderExtension(
  state: GameState,
  orderId: string
): { ok: boolean; reason?: string } {
  const ord = state.orders.find((o) => o.id === orderId);
  if (!ord || ord.status !== 'active' || ord.timeRemainingSec === null) {
    return { ok: false, reason: '该订单无倒计时交期' };
  }
  if (state.reputation < 15) {
    return { ok: false, reason: '企业商誉过低，客户暂不接受延期协商' };
  }
  state.reputation = Math.max(10, state.reputation - 3);
  ord.timeRemainingSec += 120;
  return { ok: true };
}

/**
 * Resolve or dismiss an ERP/MES operational incident.
 */
export function resolveFactoryIncident(
  state: GameState,
  incidentId: string,
  accept: boolean
): { ok: boolean; message: string } {
  const list = state.incidents ?? [];
  const idx = list.findIndex((i) => i.id === incidentId);
  if (idx === -1) return { ok: false, message: '工单已处理' };
  const inc = list[idx];

  if (!accept) {
    list.splice(idx, 1);
    return { ok: true, message: `已暂缓/婉拒「${inc.title}」` };
  }

  if (inc.costCR && state.credits < inc.costCR) {
    return { ok: false, message: `信用点不足（需 ${inc.costCR} CR）` };
  }
  if (inc.costCR) state.credits -= inc.costCR;
  if (inc.rewardCR && inc.kind !== 'rush_change_order') state.credits += inc.rewardCR;
  if (inc.rewardRep) state.reputation = Math.min(100, state.reputation + inc.rewardRep);
  if (inc.offerItems) addStockpile(state.stockpile, inc.offerItems);

  if (inc.kind === 'rush_change_order') {
    const seq = state.nextOrderSeq++;
    state.orders.unshift({
      id: `ord_vip_${seq}`,
      code: `VIP-${String(seq).padStart(3, '0')}`,
      clientName: '天鹅座精密机电 (VIP)',
      title: '加急插单：电路板与齿轮特快批次',
      kind: 'rush',
      status: 'active',
      requirements: { circuit: 18, gear: 20 },
      delivered: {},
      timeLimitSec: 300,
      timeRemainingSec: 300,
      rewardCR: inc.rewardCR ?? 620,
      rewardRep: 8,
      createdAtSim: state.simTime,
    });
  }

  list.splice(idx, 1);
  return { ok: true, message: `已执行「${inc.title}」` };
}
