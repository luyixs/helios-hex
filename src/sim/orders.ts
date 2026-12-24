import { ITEMS, addStockpile } from './catalog';
import type { CustomerOrder, GameState, ItemCounts, ItemId } from './types';

const CLIENTS = [
  '苍蓝星港基建署',
  '环轨物流集团',
  '深空勘探局',
  '启明能源联合体',
  '北冕半导体工坊',
  '天鹅座精密机电',
  '轨道建造总署',
];

export function createOnboardingOrder(): CustomerOrder {
  return {
    id: 'ord_wo_001',
    code: 'WO-001',
    clientName: '苍蓝星港基建署',
    title: '新厂首单试产：基础铁块交付',
    kind: 'onboarding',
    status: 'active',
    requirements: { iron_ingot: 20 },
    delivered: { iron_ingot: 0 },
    timeLimitSec: null,
    timeRemainingSec: null,
    rewardCR: 220,
    rewardRep: 8,
    rewardItems: { gear: 12, circuit: 10 },
    createdAtSim: 0,
  };
}

export function createStarterOrders(simTime = 0): CustomerOrder[] {
  return [
    createOnboardingOrder(),
    {
      id: 'ord_po_002',
      code: 'PO-002',
      clientName: '天鹅座精密机电',
      title: '标准合约：精密齿轮与铜块批次',
      kind: 'standard',
      status: 'available',
      requirements: { gear: 24, copper_ingot: 20 },
      delivered: { gear: 0, copper_ingot: 0 },
      timeLimitSec: null,
      timeRemainingSec: null,
      rewardCR: 320,
      rewardRep: 6,
      rewardItems: { glass: 15 },
      createdAtSim: simTime,
    },
    {
      id: 'ord_rush_003',
      code: 'RO-003',
      clientName: '北冕半导体工坊',
      title: '溢价急单：电路板与磁线圈抢供',
      kind: 'rush',
      status: 'available',
      requirements: { circuit: 25, coil: 20 },
      delivered: { circuit: 0, coil: 0 },
      timeLimitSec: 240,
      timeRemainingSec: 240,
      rewardCR: 580,
      rewardRep: 12,
      rewardItems: { iron_ingot: 40 },
      createdAtSim: simTime,
    },
  ];
}

export function generateDynamicOrder(state: GameState): CustomerOrder {
  const seq = state.nextOrderSeq++;
  const unlocked = new Set(state.unlockedTechs);
  const client = CLIENTS[seq % CLIENTS.length];
  const roll = (seq * 7 + Math.floor(state.simTime)) % 10;

  let kind: CustomerOrder['kind'] = 'standard';
  if (roll >= 7) kind = 'rush';
  else if (roll === 5 || roll === 6) kind = 'quality';

  // Pick tier-appropriate item pools
  const pools: Array<{ title: string; req: ItemCounts }> = [
    { title: '基础金属板材采购', req: { iron_ingot: 40, copper_ingot: 30 } },
    { title: '传动组件补货单', req: { gear: 35, magnet: 30 } },
    { title: '控制模块标准单', req: { circuit: 32, coil: 28 } },
    { title: '光学玻璃与基础件', req: { glass: 30, circuit: 24 } },
    { title: '科研电磁矩阵外协', req: { blue_matrix: 15, gear: 20 } },
  ];

  if (unlocked.has('fluid_chem')) {
    pools.push(
      { title: '高能燃料与石墨批次', req: { graphite: 30, hydrogen: 24 } },
      { title: '复合石墨烯材料订单', req: { graphene: 28, glass: 24 } },
      { title: '能量矩阵科研采购', req: { red_matrix: 14, circuit: 20 } }
    );
  }
  if (unlocked.has('interstellar')) {
    pools.push(
      { title: '星际芯片算力集群单', req: { processor: 18, titanium_ingot: 24 } },
      { title: '结构矩阵特种交付', req: { yellow_matrix: 12, graphene: 20 } }
    );
  }
  if (unlocked.has('dyson_swarm')) {
    pools.push(
      { title: '太阳帆紧急增补订单', req: { solar_sail: 26, processor: 14 } },
      { title: '航宇钛合金框架合约', req: { titanium_alloy: 24, green_matrix: 8 } }
    );
  }

  const pick = pools[seq % pools.length];
  const scale = kind === 'rush' ? 0.85 : 1 + Math.min(0.8, state.unlockedTechs.length * 0.1);
  const requirements: ItemCounts = {};
  const delivered: ItemCounts = {};
  let baseValue = 0;

  for (const [k, qty] of Object.entries(pick.req)) {
    if (!qty) continue;
    const item = k as ItemId;
    const amt = Math.max(5, Math.round(qty * scale));
    requirements[item] = amt;
    delivered[item] = 0;
    baseValue += amt * (ITEMS[item].marketPriceCR ?? 8);
  }

  const rewardCR = Math.round(baseValue * (kind === 'rush' ? 1.55 : kind === 'quality' ? 1.35 : 1.05));
  const prefix = kind === 'rush' ? 'RO' : kind === 'quality' ? 'QC' : 'PO';

  return {
    id: `ord_${prefix.toLowerCase()}_${seq}`,
    code: `${prefix}-${String(seq).padStart(3, '0')}`,
    clientName: client,
    title:
      kind === 'rush'
        ? `溢价急单：${pick.title}`
        : kind === 'quality'
          ? `高标质检单：${pick.title}`
          : `标准合约：${pick.title}`,
    kind,
    status: 'available',
    requirements,
    delivered,
    minQuality: kind === 'quality' ? 0.95 : undefined,
    timeLimitSec: kind === 'rush' ? 210 : null,
    timeRemainingSec: kind === 'rush' ? 210 : null,
    rewardCR,
    rewardRep: kind === 'rush' ? 10 : kind === 'quality' ? 8 : 5,
    createdAtSim: state.simTime,
  };
}

export function getPlanetAverageQuality(state: GameState): number {
  const planet = state.planets[state.activePlanetId];
  if (!planet) return 0.95;
  const prod = Object.values(planet.buildings).filter(
    (b) =>
      b.type === 'smelter' ||
      b.type === 'assembler' ||
      b.type === 'flex_cell' ||
      b.type === 'chem_plant' ||
      b.type === 'lab'
  );
  if (prod.length === 0) return 0.95;
  const sum = prod.reduce((acc, b) => acc + b.modifiers.qualityScore, 0);
  return sum / prod.length;
}

export function checkOrderComplete(state: GameState, order: CustomerOrder): boolean {
  const done = Object.entries(order.requirements).every(([k, req]) => {
    if (!req) return true;
    return (order.delivered[k as ItemId] ?? 0) >= req;
  });
  if (!done) return false;

  order.status = 'completed';
  state.credits += order.rewardCR;
  state.reputation = Math.min(100, state.reputation + order.rewardRep);
  if (order.rewardItems) {
    addStockpile(state.stockpile, order.rewardItems);
  }
  state.orderHistory.unshift({
    id: order.id,
    code: order.code,
    clientName: order.clientName,
    title: order.title,
    kind: order.kind,
    outcome: 'completed',
    rewardCR: order.rewardCR,
    finishedAtSim: state.simTime,
  });
  if (state.orderHistory.length > 50) state.orderHistory.pop();

  if (order.id === 'ord_wo_001' && state.onboardingStep < 5) {
    state.onboardingStep = 5;
  }
  return true;
}

/**
 * Feeds an item arriving at a Dispatch Dock directly into matching active orders first,
 * otherwise stores it into the global WMS stockpile.
 */
export function routeItemFromDispatchDock(state: GameState, item: ItemId, qty: number): void {
  let remaining = qty;
  const avgQuality = getPlanetAverageQuality(state);

  // Respect APS Priority Order first when dispatching finished goods!
  const ordered = [...state.orders].sort((a, b) => {
    if (a.id === state.priorityOrderId) return -1;
    if (b.id === state.priorityOrderId) return 1;
    return 0;
  });

  for (const order of ordered) {
    if (remaining <= 0) break;
    if (order.status !== 'active') continue;
    if (order.minQuality && avgQuality < order.minQuality) continue;
    const req = order.requirements[item] ?? 0;
    const cur = order.delivered[item] ?? 0;
    if (req > cur) {
      const feed = Math.min(remaining, req - cur);
      order.delivered[item] = cur + feed;
      remaining -= feed;
      checkOrderComplete(state, order);
    }
  }

  if (remaining > 0) {
    addStockpile(state.stockpile, { [item]: remaining });
  }
}

function createRandomIncident(state: GameState): import('./types').FactoryIncident {
  const id = `inc_${state.nextId++}`;
  const roll = state.nextId % 4;
  if (roll === 0) {
    return {
      id,
      kind: 'bulk_spot_deal',
      department: '采购部 WMS',
      title: '供应链现货折价：精密齿轮 + 电路板特惠包',
      description: '星际贸易商有 1 批余料按 55 折清仓：支付 120 CR 即可立刻入库 24 精密齿轮 + 16 电路板（正好用于产线原地升阶 Mk.II！）。',
      costCR: 120,
      offerItems: { gear: 24, circuit: 16 },
      spawnedAtSim: state.simTime,
    };
  }
  if (roll === 1) {
    return {
      id,
      kind: 'tpm_overhaul',
      department: '运维部 TPM',
      title: '全厂 TPM 预防性巡检与备件补贴',
      description: '投入 80 CR 对当前产线执行标准化预防保养：立即获得 +4 企业商誉并获赠 20 铁块 + 12 铜块备件。',
      costCR: 80,
      rewardRep: 4,
      offerItems: { iron_ingot: 20, copper_ingot: 12 },
      spawnedAtSim: state.simTime,
    };
  }
  if (roll === 2) {
    return {
      id,
      kind: 'rush_change_order',
      department: '销售部 ERP',
      title: 'VIP 客户紧急加价插单邀约 (+45% 溢价)',
      description: '天鹅座精密机电愿以 1.45× 溢价紧急追加一批电路板/齿轮快单。接单后将立即推入 APS 排程队列。',
      rewardCR: 620,
      spawnedAtSim: state.simTime,
    };
  }
  return {
    id,
    kind: 'tech_grant',
    department: '研发部 R&D',
    title: '星环工业智能化改造专项补贴',
    description: '因工厂已部署自动化立体物流与 ERP 看板，园区管委会拨付专项技改资金 +150 CR 与 15 玻璃。',
    rewardCR: 150,
    offerItems: { glass: 15 },
    spawnedAtSim: state.simTime,
  };
}

export function stepOrders(state: GameState, dt: number): void {
  if (state.mode !== 'campaign') return;

  // Tick rush order timers
  for (const order of state.orders) {
    if (order.status === 'active' && order.timeRemainingSec !== null) {
      order.timeRemainingSec = Math.max(0, order.timeRemainingSec - dt);
      if (order.timeRemainingSec <= 0) {
        order.status = 'expired';
        state.reputation = Math.max(10, state.reputation - 5);
        state.orderHistory.unshift({
          id: order.id,
          code: order.code,
          clientName: order.clientName,
          title: order.title,
          kind: order.kind,
          outcome: 'expired',
          rewardCR: 0,
          finishedAtSim: state.simTime,
        });
        if (state.orderHistory.length > 50) state.orderHistory.pop();
      }
    }
  }

  // Keep order board stocked with up to 4 open/active orders
  state.orders = state.orders.filter((o) => o.status === 'active' || o.status === 'available');
  state.orderSpawnTimer += dt;
  if (state.orders.length < 4 && state.orderSpawnTimer >= 8) {
    state.orderSpawnTimer = 0;
    state.orders.push(generateDynamicOrder(state));
  }

  // Periodically generate manageable ERP/MES operational incidents (max 2 open)
  if (!state.incidents) state.incidents = [];
  state.incidentTimer = (state.incidentTimer ?? 45) + dt;
  if (state.incidents.length < 2 && state.incidentTimer >= 65) {
    state.incidentTimer = 0;
    state.incidents.push(createRandomIncident(state));
  }
}
