import React, { useMemo, useState } from 'react';
import {
  BUILDINGS,
  ITEMS,
  RECIPES,
  UPGRADE_COST,
  buildBomTree,
  getRecipesUsingItem,
  hasStockpile,
  type BomNode,
} from '../sim/catalog';
import {
  computeMrpReport,
  computePlanetOee,
  computeProductionLines,
  computeUpgradeDirectives,
  getEnterpriseStage,
} from '../sim/mes';
import { getPlanetAverageQuality } from '../sim/orders';
import type { ItemId, OrderKind } from '../sim/types';
import { useGameStore, type ErpModuleTab } from '../store/useGameStore';
import { ItemIcon } from './ItemIcon';

const NAV_ITEMS: Array<{ id: ErpModuleTab; icon: string; label: string; sub: string }> = [
  { id: 'overview', icon: '📊', label: '智造驾驶舱', sub: 'OEE · 升级建议 · 工单' },
  { id: 'orders', icon: '📋', label: '订单与扩地', sub: '销售合同 · 扇区划拨' },
  { id: 'aps', icon: '⚡', label: 'APS 产线迭代', sub: '车间编组 · 批量升阶' },
  { id: 'mrp', icon: '📦', label: 'WMS 与 MRP', sub: '齐套预测 · 库存总账' },
  { id: 'equipment', icon: '🛠️', label: 'QMS 设备台账', sub: '全厂机台 · 状态监控' },
  { id: 'bom', icon: '🌳', label: 'BOM 工艺工程', sub: '多级拆解 · 成本核算' },
];

const KIND_BADGE: Record<OrderKind, { label: string; cls: string }> = {
  onboarding: { label: '新手首单', cls: 'badge-blue' },
  standard: { label: '标准长单', cls: 'badge-slate' },
  rush: { label: '加急快单', cls: 'badge-amber' },
  quality: { label: 'ISO 高品控单', cls: 'badge-green' },
};

const STATUS_BADGE: Record<string, { label: string; cls: string }> = {
  active: { label: '运行中', cls: 'badge-green' },
  idle: { label: '待机', cls: 'badge-slate' },
  no_power: { label: '断电', cls: 'badge-red' },
  low_power: { label: '欠压', cls: 'badge-amber' },
  starved: { label: '缺料', cls: 'badge-amber' },
  blocked: { label: '堵塞', cls: 'badge-amber' },
  overheated: { label: '过热', cls: 'badge-red' },
  no_recipe: { label: '未配配方', cls: 'badge-slate' },
};

function formatSec(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${s.toString().padStart(2, '0')}`;
}

const PortalBomBranch: React.FC<{
  node: BomNode;
  onSelect: (item: ItemId) => void;
  onLocate: (item: ItemId) => void;
}> = ({ node, onSelect, onLocate }) => {
  const def = ITEMS[node.item];
  const bldName = node.recipe ? BUILDINGS[node.recipe.building].shortName : '采矿机';
  return (
    <div className="bom-node">
      <div className="bom-row">
        <button
          style={{
            border: 'none',
            background: 'transparent',
            padding: 0,
            cursor: 'pointer',
            display: 'inline-flex',
            alignItems: 'center',
            gap: 7,
            fontWeight: 600,
          }}
          onClick={() => onSelect(node.item)}
        >
          <ItemIcon item={node.item} size={18} />
          <span>{def.name}</span>
          <span className="erp-card-sub mono">({def.marketPriceCR} CR/件)</span>
        </button>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span className="mono" style={{ fontSize: 12 }}>
            {node.ratePerMin.toFixed(1)}/m
          </span>
          <span className="badge badge-blue mono">
            {node.machinesNeeded.toFixed(1)} × {bldName}
          </span>
          <button className="btn btn-sm" onClick={() => onLocate(node.item)}>
            在车间高亮
          </button>
        </div>
      </div>
      {node.children.length > 0 && (
        <div className="bom-children">
          {node.children.map((ch, idx) => (
            <PortalBomBranch key={`${ch.item}_${idx}`} node={ch} onSelect={onSelect} onLocate={onLocate} />
          ))}
        </div>
      )}
    </div>
  );
};

export const ErpMesPortal: React.FC = () => {
  useGameStore((s) => s.tickVersion);
  const game = useGameStore((s) => s.game);
  const erpModuleTab = useGameStore((s) => s.erpModuleTab);

  const openErpModule = useGameStore((s) => s.openErpModule);
  const setWorkspacePage = useGameStore((s) => s.setWorkspacePage);
  const jumpToFactoryHex = useGameStore((s) => s.jumpToFactoryHex);
  const setTool = useGameStore((s) => s.setTool);
  const setDockCategory = useGameStore((s) => s.setDockCategory);
  const setBomHighlightItem = useGameStore((s) => s.setBomHighlightItem);

  const acceptErpOrder = useGameStore((s) => s.acceptErpOrder);
  const declineErpOrder = useGameStore((s) => s.declineErpOrder);
  const deliverErpOrder = useGameStore((s) => s.deliverErpOrder);
  const setPriorityOrder = useGameStore((s) => s.setPriorityOrder);
  const extendOrderDeadline = useGameStore((s) => s.extendOrderDeadline);
  const batchUpgradeLine = useGameStore((s) => s.batchUpgradeLine);
  const handleIncident = useGameStore((s) => s.handleIncident);
  const emergencyBuy = useGameStore((s) => s.emergencyBuy);
  const unlockSectorById = useGameStore((s) => s.unlockSectorById);
  const updateSafetyStock = useGameStore((s) => s.updateSafetyStock);
  const upgradeAtHex = useGameStore((s) => s.upgradeAtHex);

  const [bomItem, setBomItem] = useState<ItemId>('circuit');
  const [bomRate, setBomRate] = useState<number>(30);
  const [equipFilter, setEquipFilter] = useState<'all' | 'bottleneck' | 'upgradable'>('all');
  const [wmsQuery, setWmsQuery] = useState('');

  const planet = game.planets[game.activePlanetId];
  const oee = computePlanetOee(planet);
  const lines = computeProductionLines(game);
  const mrpRows = computeMrpReport(game);
  const stage = getEnterpriseStage(game);
  const directives = computeUpgradeDirectives(game);
  const avgQuality = getPlanetAverageQuality(game);
  const incidents = game.incidents ?? [];
  const sectors = planet ? Object.values(planet.sectors) : [];

  const bomTree = useMemo(() => buildBomTree(bomItem, Math.max(1, bomRate)), [bomItem, bomRate]);
  const bomUsedIn = useMemo(() => getRecipesUsingItem(bomItem), [bomItem]);

  const allBuildings = planet ? Object.values(planet.buildings) : [];
  const filteredBuildings = allBuildings.filter((b) => {
    if (b.type === 'core') return false;
    if (equipFilter === 'bottleneck') {
      return (
        b.status === 'starved' ||
        b.status === 'blocked' ||
        b.status === 'no_power' ||
        b.modifiers.overheated
      );
    }
    if (equipFilter === 'upgradable') {
      return b.tier < (BUILDINGS[b.type].upgradableMaxTier ?? 1);
    }
    return true;
  });

  const allItemsList = Object.values(ITEMS).filter((it) =>
    wmsQuery.trim()
      ? it.name.includes(wmsQuery.trim()) || it.id.includes(wmsQuery.trim().toLowerCase())
      : true
  );

  const handleDirectiveAction = (d: (typeof directives)[number]) => {
    if (d.actionKind === 'batch_upgrade' && d.targetItem) {
      batchUpgradeLine(d.targetItem);
    } else if (d.actionKind === 'focus_hex' && d.targetHex) {
      jumpToFactoryHex(d.targetHex);
    } else if (d.actionKind === 'open_sectors') {
      openErpModule('orders');
    } else if (d.actionKind === 'build_qc') {
      setDockCategory('production');
      setTool('qc_station');
      setWorkspacePage('factory');
    } else if (d.actionKind === 'open_bom' && d.targetItem) {
      setBomItem(d.targetItem);
      openErpModule('bom');
    }
  };

  return (
    <div className="erp-portal">
      {/* Left Enterprise Module Sidebar */}
      <aside className="erp-portal-sidebar">
        <div className="erp-portal-stage">
          <div className="badge badge-blue" style={{ alignSelf: 'flex-start' }}>
            企业等级 · Stage {stage.level}
          </div>
          <div style={{ fontWeight: 800, fontSize: 14, marginTop: 4 }}>{stage.name}</div>
          <div className="erp-card-sub">{stage.subtitle}</div>
          <div className="progress-track" style={{ marginTop: 6 }}>
            <div className="progress-fill" style={{ width: `${stage.progressPct}%` }} />
          </div>
          <div className="erp-card-sub" style={{ fontSize: 10.5, marginTop: 3 }}>
            {stage.nextMilestoneText}
          </div>
        </div>

        <nav className="erp-portal-nav">
          {NAV_ITEMS.map((item) => {
            const badgeCount =
              item.id === 'overview'
                ? incidents.length
                : item.id === 'orders'
                  ? game.orders.filter((o) => o.status === 'active').length
                  : item.id === 'mrp'
                    ? mrpRows.filter((r) => r.netShortage > 0).length
                    : 0;
            return (
              <button
                key={item.id}
                className={`erp-nav-item ${erpModuleTab === item.id ? 'active' : ''}`}
                onClick={() => openErpModule(item.id)}
              >
                <span className="erp-nav-icon">{item.icon}</span>
                <div style={{ flex: 1, textAlign: 'left' }}>
                  <div className="erp-nav-label">{item.label}</div>
                  <div className="erp-nav-sub">{item.sub}</div>
                </div>
                {badgeCount > 0 && <span className="badge badge-blue mono">{badgeCount}</span>}
              </button>
            );
          })}
        </nav>

        <div style={{ padding: 12, borderTop: '1px solid var(--border-subtle)' }}>
          <button
            className="btn btn-primary"
            style={{ width: '100%' }}
            onClick={() => setWorkspacePage('factory')}
          >
            🏭 返回 2.5D 工厂拓扑 (M)
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="erp-portal-main">
        {/* TAB 1: EXECUTIVE OEE DASHBOARD */}
        {erpModuleTab === 'overview' && (
          <div className="erp-page">
            <div className="erp-page-head">
              <div>
                <h1 className="erp-page-title">星环智造 · MES / ERP 综合运营驾驶舱</h1>
                <div className="erp-card-sub">
                  当前工厂：{planet?.name} · 订单驱动产线更迭、实时设备综合效率 (OEE) 与供应链调度中心
                </div>
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                <button className="btn" onClick={() => openErpModule('aps')}>
                  ⚡ 查看产线编组
                </button>
                <button className="btn btn-primary" onClick={() => setWorkspacePage('factory')}>
                  返回车间搭建产线
                </button>
              </div>
            </div>

            {/* 4 Executive KPI Cards */}
            <div className="erp-kpi-grid">
              <div className="erp-stat-card">
                <div className="erp-card-head">
                  <span className="erp-card-sub">全厂综合效率 (OEE)</span>
                  <span className={`badge ${oee.oee >= 0.7 ? 'badge-green' : 'badge-amber'}`}>
                    {oee.totalProdMachines} 台在册
                  </span>
                </div>
                <div className="erp-stat-big mono">{Math.round(oee.oee * 100)}%</div>
                <div className="erp-oee-bars">
                  <span>可动 {Math.round(oee.availability * 100)}%</span>
                  <span>稼动 {Math.round(oee.performance * 100)}%</span>
                  <span>良率 {Math.round(oee.quality * 100)}%</span>
                </div>
              </div>

              <div className="erp-stat-card">
                <div className="erp-card-head">
                  <span className="erp-card-sub">工业资金与商誉</span>
                  <span className="badge badge-green">已结 {stage.completedOrders} 单</span>
                </div>
                <div className="erp-stat-big mono" style={{ color: 'var(--accent-success)' }}>
                  {Math.floor(game.credits)} CR
                </div>
                <div className="erp-card-sub">
                  企业商誉 <strong className="mono">{Math.round(game.reputation)}/100</strong> · 已解锁{' '}
                  <strong className="mono">{stage.unlockedSectors}/{sectors.length}</strong> 工业扇区
                </div>
              </div>

              <div className="erp-stat-card">
                <div className="erp-card-head">
                  <span className="erp-card-sub">产线异常诊断</span>
                  <span
                    className={`badge ${
                      oee.starvedCount + oee.blockedCount + oee.overheatedCount + oee.noPowerCount === 0
                        ? 'badge-green'
                        : 'badge-red'
                    }`}
                  >
                    {oee.starvedCount + oee.blockedCount + oee.overheatedCount + oee.noPowerCount} 处告警
                  </span>
                </div>
                <div className="erp-stat-big mono">{oee.activeCount} / {oee.totalProdMachines}</div>
                <div className="erp-card-sub">
                  缺料 {oee.starvedCount} · 堵塞 {oee.blockedCount} · 过热 {oee.overheatedCount} · 断电{' '}
                  {oee.noPowerCount}
                </div>
              </div>

              <div className="erp-stat-card">
                <div className="erp-card-head">
                  <span className="erp-card-sub">电网与戴森巨构</span>
                  <span className="badge badge-blue mono">
                    壳层 {Math.round(game.dyson.shellProgress * 100)}%
                  </span>
                </div>
                <div className="erp-stat-big mono">
                  {Math.round(planet?.power.generationMW ?? 0)} / {Math.round(planet?.power.demandMW ?? 0)} MW
                </div>
                <div className="erp-card-sub">
                  戴森总辐射 <strong className="mono">{Math.round(game.dyson.totalPowerMW)} MW</strong>
                </div>
              </div>
            </div>

            {/* 2-Column Operations Area: Upgrade Directives + Department Incidents */}
            <div className="erp-two-col">
              <div className="erp-section-box">
                <div className="erp-card-head">
                  <span className="erp-card-title">🚀 订单驱动 · 产线升级与技改指令 ({directives.length})</span>
                  <span className="erp-card-sub">由当前在手订单与车间遥测实时推演</span>
                </div>
                {directives.length === 0 ? (
                  <div className="erp-card-sub" style={{ padding: 16 }}>
                    当前车间运转平稳，产线与在手订单匹配良好！可承接更高阶订单或划拨外围新园区扩大规模。
                  </div>
                ) : (
                  directives.map((d) => (
                    <div key={d.id} className="erp-card">
                      <div className="erp-card-head">
                        <span className="erp-card-title">{d.title}</span>
                        <span
                          className={`badge ${
                            d.severity === 'high'
                              ? 'badge-red'
                              : d.severity === 'medium'
                                ? 'badge-amber'
                                : 'badge-blue'
                          }`}
                        >
                          {d.severity === 'high' ? '高优先' : d.severity === 'medium' ? '建议优化' : '扩建时机'}
                        </span>
                      </div>
                      <div className="erp-card-sub">{d.detail}</div>
                      <div>
                        <button
                          className="btn btn-sm btn-primary"
                          onClick={() => handleDirectiveAction(d)}
                        >
                          {d.actionLabel}
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>

              <div className="erp-section-box">
                <div className="erp-card-head">
                  <span className="erp-card-title">📨 工厂部门待办工单 ({incidents.length})</span>
                  <span className="erp-card-sub">采购 / 销售 / TPM 运维审批</span>
                </div>
                {incidents.length === 0 ? (
                  <div className="erp-card-sub" style={{ padding: 16 }}>
                    各部门暂无待审批工单，系统每运行约 65 秒将推送新的供应链特惠、VIP 插单或 TPM 巡检提案。
                  </div>
                ) : (
                  incidents.map((inc) => (
                    <div key={inc.id} className="erp-card">
                      <div className="erp-card-head">
                        <span className="badge badge-blue">{inc.department}</span>
                        {inc.costCR ? (
                          <span className="badge badge-amber mono">预算 {inc.costCR} CR</span>
                        ) : inc.rewardCR ? (
                          <span className="badge badge-green mono">收益 +{inc.rewardCR} CR</span>
                        ) : null}
                      </div>
                      <div className="erp-card-title">{inc.title}</div>
                      <div className="erp-card-sub">{inc.description}</div>
                      {inc.offerItems && (
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                          {Object.entries(inc.offerItems).map(([k, v]) => (
                            <span key={k} className="badge badge-slate" style={{ gap: 4 }}>
                              <ItemIcon item={k as ItemId} size={14} />
                              {ITEMS[k as ItemId].name} ×{v}
                            </span>
                          ))}
                        </div>
                      )}
                      <div style={{ display: 'flex', gap: 8 }}>
                        <button
                          className="btn btn-sm btn-primary"
                          disabled={Boolean(inc.costCR && game.credits < inc.costCR)}
                          onClick={() => handleIncident(inc.id, true)}
                        >
                          批准执行
                        </button>
                        <button className="btn btn-sm" onClick={() => handleIncident(inc.id, false)}>
                          暂缓 / 婉拒
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: SALES ORDERS & SECTOR EXPANSION */}
        {erpModuleTab === 'orders' && (
          <div className="erp-page">
            <div className="erp-page-head">
              <div>
                <h1 className="erp-page-title">销售合同、订单调度与工业园区划拨</h1>
                <div className="erp-card-sub">
                  当前平均良率 <strong className="mono">{Math.round(avgQuality * 100)}%</strong> · 设定「APS 优先单」可让车间「ERP 出货站台」优先发运对应合同
                </div>
              </div>
            </div>

            <div className="erp-two-col">
              <div className="erp-section-box">
                <div className="erp-card-title">当前客户订单池 ({game.orders.length})</div>
                {game.orders.map((ord) => {
                  const kb = KIND_BADGE[ord.kind];
                  const isPriority = game.priorityOrderId === ord.id;
                  const reqs = Object.entries(ord.requirements).filter(([, v]) => (v ?? 0) > 0) as Array<
                    [ItemId, number]
                  >;
                  return (
                    <div
                      key={ord.id}
                      className="erp-card"
                      style={{ borderColor: isPriority ? 'var(--accent-primary)' : undefined }}
                    >
                      <div className="erp-card-head">
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                          <strong className="mono">{ord.code}</strong>
                          <span className={`badge ${kb.cls}`}>{kb.label}</span>
                          {isPriority && <span className="badge badge-blue">★ APS 优先发运</span>}
                        </div>
                        {ord.timeRemainingSec !== null && (
                          <span
                            className={`badge mono ${
                              ord.timeRemainingSec < 60 ? 'badge-red' : 'badge-amber'
                            }`}
                          >
                            剩余 {formatSec(ord.timeRemainingSec)}
                          </span>
                        )}
                      </div>

                      <div className="erp-card-title">{ord.title}</div>
                      <div className="erp-card-sub">
                        客户：{ord.clientName} · 合同额{' '}
                        <strong className="mono" style={{ color: 'var(--accent-success)' }}>
                          +{ord.rewardCR} CR
                        </strong>
                        {ord.minQuality ? ` · 品控门槛 ≥ ${Math.round(ord.minQuality * 100)}%` : ''}
                      </div>

                      {reqs.map(([item, req]) => {
                        const deliv = Math.min(req, Math.floor(ord.delivered[item] ?? 0));
                        const stock = Math.floor(game.stockpile[item] ?? 0);
                        const pct = Math.min(100, Math.round((deliv / req) * 100));
                        const unitCost = Math.ceil((ITEMS[item].marketPriceCR ?? 8) * 1.6);
                        return (
                          <div key={item} style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                            <div className="erp-card-head" style={{ fontSize: 12 }}>
                              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                                <ItemIcon item={item} size={17} />
                                {ITEMS[item].name}
                              </span>
                              <span className="mono">
                                已交 {deliv}/{req} · 仓库 {stock}
                              </span>
                            </div>
                            <div className="progress-track">
                              <div
                                className={`progress-fill ${pct >= 100 ? 'green' : ''}`}
                                style={{ width: `${pct}%` }}
                              />
                            </div>
                            {deliv < req && stock < req - deliv && (
                              <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                                <button
                                  className="btn btn-sm"
                                  disabled={game.credits < unitCost * 5}
                                  onClick={() => emergencyBuy(item, 5)}
                                >
                                  应急空运 +5 ({unitCost * 5} CR)
                                </button>
                              </div>
                            )}
                          </div>
                        );
                      })}

                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 4 }}>
                        {ord.status === 'available' ? (
                          <>
                            <button
                              className="btn btn-sm btn-primary"
                              onClick={() => acceptErpOrder(ord.id)}
                            >
                              承接合同
                            </button>
                            <button className="btn btn-sm" onClick={() => declineErpOrder(ord.id)}>
                              换单
                            </button>
                          </>
                        ) : (
                          <>
                            <button
                              className="btn btn-sm btn-success"
                              onClick={() => deliverErpOrder(ord.id)}
                            >
                              WMS 一键发运
                            </button>
                            <button
                              className={`btn btn-sm ${isPriority ? 'btn-primary' : ''}`}
                              onClick={() => setPriorityOrder(isPriority ? null : ord.id)}
                            >
                              {isPriority ? '取消优先' : '设为优先单'}
                            </button>
                            {ord.timeRemainingSec !== null && (
                              <button
                                className="btn btn-sm"
                                onClick={() => extendOrderDeadline(ord.id)}
                                title="消耗 3 点企业商誉向客户协商交期顺延 +120s"
                              >
                                协商延期 +120s (-3声誉)
                              </button>
                            )}
                          </>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="erp-section-box">
                <div className="erp-card-title">
                  工业扇区土地划拨 ({sectors.filter((s) => s.unlocked).length}/{sectors.length})
                </div>
                {sectors.map((sec) => (
                  <div key={sec.id} className="erp-card">
                    <div className="erp-card-head">
                      <span className="erp-card-title">{sec.name}</span>
                      {sec.unlocked ? (
                        <span className="badge badge-green">已开放建厂</span>
                      ) : (
                        <span className="badge badge-amber mono">{sec.unlockCostCR} CR</span>
                      )}
                    </div>
                    <div className="erp-card-sub">{sec.subtitle}</div>
                    <div style={{ display: 'flex', gap: 6 }}>
                      <button className="btn btn-sm" onClick={() => jumpToFactoryHex(sec.centerKey)}>
                        在车间定位
                      </button>
                      {!sec.unlocked && (
                        <button
                          className="btn btn-sm btn-primary"
                          disabled={game.credits < sec.unlockCostCR}
                          onClick={() => unlockSectorById(sec.id)}
                        >
                          支付 {sec.unlockCostCR} CR 划拨开放
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: APS PRODUCTION LINES & BATCH UPGRADE */}
        {erpModuleTab === 'aps' && (
          <div className="erp-page">
            <div className="erp-page-head">
              <div>
                <h1 className="erp-page-title">APS 车间产线编组与批量技改升级</h1>
                <div className="erp-card-sub">
                  自动汇总当前星球所有采矿/冶炼/装配/科研产线，一键执行全线原地升阶（Mk.I → Mk.II → Mk.III，每台需 6 齿轮 + 4 电路板）
                </div>
              </div>
              <div className="badge badge-slate mono">
                升阶备件库存：齿轮 {Math.floor(game.stockpile.gear ?? 0)} · 电路板{' '}
                {Math.floor(game.stockpile.circuit ?? 0)}
              </div>
            </div>

            {lines.length === 0 ? (
              <div className="erp-section-box">
                <div className="erp-card-sub">
                  当前尚未建设生产设备。请先返回 2.5D 工厂拓扑页面搭建起手产线，或点击新手引导中的「一键示范产线」。
                </div>
              </div>
            ) : (
              <div className="erp-section-box">
                <table className="erp-table">
                  <thead>
                    <tr>
                      <th>产线与产出物料</th>
                      <th>设备台数</th>
                      <th>运行 / 瓶颈</th>
                      <th>实时产率</th>
                      <th>平均倍率</th>
                      <th>平均良率</th>
                      <th>MES 调度与技改</th>
                    </tr>
                  </thead>
                  <tbody>
                    {lines.map((line) => (
                      <tr key={line.lineId}>
                        <td>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 700 }}>
                            <ItemIcon item={line.item} size={20} />
                            <span>{line.label}</span>
                          </div>
                        </td>
                        <td className="mono">{line.count} 台</td>
                        <td>
                          <span className="badge badge-green mono">{line.activeCount} 正常</span>{' '}
                          {line.bottleneckCount > 0 && (
                            <span className="badge badge-red mono">{line.bottleneckCount} 瓶颈</span>
                          )}
                        </td>
                        <td className="mono" style={{ fontWeight: 700, color: 'var(--accent-success)' }}>
                          +{line.ratePerMin}/m
                        </td>
                        <td className="mono">×{line.avgSpeedMult.toFixed(2)}</td>
                        <td className="mono">{Math.round(line.avgQuality * 100)}%</td>
                        <td>
                          <div style={{ display: 'flex', gap: 6 }}>
                            <button
                              className="btn btn-sm"
                              onClick={() =>
                                jumpToFactoryHex(line.bottleneckHexKey ?? line.sampleHexKey)
                              }
                            >
                              {line.bottleneckHexKey ? '定位瓶颈' : '定位车间'}
                            </button>
                            {line.upgradableCount > 0 && (
                              <button
                                className="btn btn-sm btn-primary"
                                disabled={!hasStockpile(game.stockpile, UPGRADE_COST)}
                                onClick={() => batchUpgradeLine(line.item)}
                              >
                                一键升阶 ({line.upgradableCount}台)
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* TAB 4: WMS & MRP SHORTAGE ANALYSIS */}
        {erpModuleTab === 'mrp' && (
          <div className="erp-page">
            <div className="erp-page-head">
              <div>
                <h1 className="erp-page-title">WMS 仓储总账与 MRP 物料齐套计划</h1>
                <div className="erp-card-sub">
                  自动比对「活跃订单需求」与「WMS 现有库存 + 60s 净产率」，提前预警物料缺口并测算预计齐套时间 (ETA)
                </div>
              </div>
            </div>

            <div className="erp-section-box">
              <div className="erp-card-title">MRP 订单物料齐套分析 ({mrpRows.length} 项需求)</div>
              {mrpRows.length === 0 ? (
                <div className="erp-card-sub">暂无活跃订单物料需求。</div>
              ) : (
                <table className="erp-table">
                  <thead>
                    <tr>
                      <th>物料</th>
                      <th>订单毛需求</th>
                      <th>WMS 现货</th>
                      <th>净缺口</th>
                      <th>净产率/m</th>
                      <th>预计齐套 ETA</th>
                      <th>状态</th>
                      <th>处置</th>
                    </tr>
                  </thead>
                  <tbody>
                    {mrpRows.map((row) => (
                      <tr key={row.item}>
                        <td>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 7, fontWeight: 600 }}>
                            <ItemIcon item={row.item} size={18} />
                            <span>{ITEMS[row.item].name}</span>
                          </div>
                        </td>
                        <td className="mono">{row.grossDemand}</td>
                        <td className="mono">{row.onHand}</td>
                        <td
                          className="mono"
                          style={{
                            fontWeight: 700,
                            color: row.netShortage > 0 ? 'var(--accent-danger)' : 'var(--accent-success)',
                          }}
                        >
                          {row.netShortage}
                        </td>
                        <td className="mono">
                          {row.netRatePerMin > 0 ? `+${row.netRatePerMin}` : row.netRatePerMin}
                        </td>
                        <td className="mono">
                          {row.status === 'ready'
                            ? '已齐套'
                            : row.etaSec !== null
                              ? formatSec(row.etaSec)
                              : '—'}
                        </td>
                        <td>
                          {row.status === 'ready' ? (
                            <span className="badge badge-green">齐套可交</span>
                          ) : row.status === 'producing' ? (
                            <span className="badge badge-blue">稳定在产</span>
                          ) : row.status === 'shortage' ? (
                            <span className="badge badge-amber">净产不足</span>
                          ) : (
                            <span className="badge badge-red">无产线</span>
                          )}
                        </td>
                        <td>
                          <div style={{ display: 'flex', gap: 5 }}>
                            <button
                              className="btn btn-sm"
                              onClick={() => {
                                setBomItem(row.item);
                                openErpModule('bom');
                              }}
                            >
                              BOM
                            </button>
                            {row.netShortage > 0 && (
                              <button
                                className="btn btn-sm btn-primary"
                                onClick={() => emergencyBuy(row.item, Math.min(10, row.netShortage))}
                              >
                                应急补购
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>

            <div className="erp-section-box">
              <div className="erp-card-head">
                <span className="erp-card-title">WMS 29 项全量物资台账与安全库存线</span>
                <input
                  className="erp-input"
                  style={{ width: 220 }}
                  placeholder="筛选物资名称..."
                  value={wmsQuery}
                  onChange={(e) => setWmsQuery(e.target.value)}
                />
              </div>
              <table className="erp-table">
                <thead>
                  <tr>
                    <th>物料</th>
                    <th>类别</th>
                    <th>当前库存</th>
                    <th>安全警戒线</th>
                    <th>60s 产出/m</th>
                    <th>60s 消耗/m</th>
                    <th>市场基准价</th>
                  </tr>
                </thead>
                <tbody>
                  {allItemsList.map((it) => {
                    const qty = Math.floor(game.stockpile[it.id] ?? 0);
                    const min = game.safetyThresholds[it.id] ?? 0;
                    const low = min > 0 && qty < min;
                    return (
                      <tr key={it.id}>
                        <td>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 7, fontWeight: 600 }}>
                            <ItemIcon item={it.id} size={18} />
                            <span>{it.name}</span>
                            {low && <span className="badge badge-red">低于安全线</span>}
                          </div>
                        </td>
                        <td>
                          <span className="badge badge-slate">
                            {it.category === 'ore'
                              ? '原矿'
                              : it.category === 'material'
                                ? '建材'
                                : it.category === 'component'
                                  ? '元件'
                                  : it.category === 'matrix'
                                    ? '矩阵'
                                    : '戴森'}
                          </span>
                        </td>
                        <td className="mono" style={{ fontWeight: 700 }}>{qty}</td>
                        <td>
                          <input
                            type="number"
                            min={0}
                            step={10}
                            className="erp-input mono"
                            style={{ width: 68, padding: '2px 6px', fontSize: 11.5 }}
                            value={min}
                            onChange={(e) => updateSafetyStock(it.id, Number(e.target.value) || 0)}
                          />
                        </td>
                        <td className="mono" style={{ color: 'var(--accent-success)' }}>
                          +{Math.round(game.currentRatesPerMin[it.id] ?? 0)}
                        </td>
                        <td className="mono" style={{ color: 'var(--accent-warning)' }}>
                          -{Math.round(game.currentConsumeRatesPerMin[it.id] ?? 0)}
                        </td>
                        <td className="mono">{it.marketPriceCR} CR</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 5: QMS EQUIPMENT LEDGER */}
        {erpModuleTab === 'equipment' && (
          <div className="erp-page">
            <div className="erp-page-head">
              <div>
                <h1 className="erp-page-title">QMS 品控与全厂设备资产台账</h1>
                <div className="erp-card-sub">
                  共 {Math.max(0, allBuildings.length - 1)} 台生产/辅助设备 · 实时监控热负荷、良率与运行状态，支持一键跳转车间或远程升阶
                </div>
              </div>
              <div className="seg-group">
                <button
                  className={`seg-btn ${equipFilter === 'all' ? 'active' : ''}`}
                  onClick={() => setEquipFilter('all')}
                >
                  全部 ({Math.max(0, allBuildings.length - 1)})
                </button>
                <button
                  className={`seg-btn ${equipFilter === 'bottleneck' ? 'active' : ''}`}
                  onClick={() => setEquipFilter('bottleneck')}
                >
                  仅瓶颈告警
                </button>
                <button
                  className={`seg-btn ${equipFilter === 'upgradable' ? 'active' : ''}`}
                  onClick={() => setEquipFilter('upgradable')}
                >
                  可升阶设备
                </button>
              </div>
            </div>

            <div className="erp-section-box">
              <table className="erp-table">
                <thead>
                  <tr>
                    <th>设备名称</th>
                    <th>坐标 / 层</th>
                    <th>阶数</th>
                    <th>当前配方 / 矿脉</th>
                    <th>状态</th>
                    <th>倍率</th>
                    <th>热负荷</th>
                    <th>良率</th>
                    <th>操作</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredBuildings.map((b) => {
                    const def = BUILDINGS[b.type];
                    const sb = STATUS_BADGE[b.status] ?? { label: b.status, cls: 'badge-slate' };
                    const tile = planet?.tiles[b.hexKey];
                    const outItem: ItemId | null =
                      b.type === 'miner'
                        ? tile?.ore ?? null
                        : b.recipeId && RECIPES[b.recipeId]
                          ? ((Object.keys(RECIPES[b.recipeId].outputs)[0] as ItemId) ?? null)
                          : null;
                    const canUpgrade = b.tier < (def.upgradableMaxTier ?? 1);
                    return (
                      <tr key={b.id}>
                        <td style={{ fontWeight: 700 }}>{def.name}</td>
                        <td className="mono">
                          ({tile?.q},{tile?.r}) L{b.layer}
                        </td>
                        <td>
                          <span className="badge badge-blue mono">Mk.{b.tier}</span>
                        </td>
                        <td>
                          {outItem ? (
                            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                              <ItemIcon item={outItem} size={16} />
                              {ITEMS[outItem].name}
                            </span>
                          ) : (
                            <span className="erp-card-sub">—</span>
                          )}
                        </td>
                        <td>
                          <span className={`badge ${sb.cls}`}>{sb.label}</span>
                        </td>
                        <td className="mono">×{b.modifiers.speedMult.toFixed(2)}</td>
                        <td
                          className="mono"
                          style={{ color: b.modifiers.overheated ? 'var(--accent-danger)' : undefined }}
                        >
                          {b.modifiers.heat}
                        </td>
                        <td className="mono">{Math.round(b.modifiers.qualityScore * 100)}%</td>
                        <td>
                          <div style={{ display: 'flex', gap: 5 }}>
                            <button
                              className="btn btn-sm"
                              onClick={() => jumpToFactoryHex(b.hexKey)}
                            >
                              定位
                            </button>
                            {canUpgrade && (
                              <button
                                className="btn btn-sm btn-primary"
                                disabled={!hasStockpile(game.stockpile, UPGRADE_COST)}
                                onClick={() => upgradeAtHex(b.hexKey, b.layer)}
                              >
                                升 Mk.{b.tier + 1}
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 6: FULL ENGINEERING BOM */}
        {erpModuleTab === 'bom' && (
          <div className="erp-page">
            <div className="erp-page-head">
              <div>
                <h1 className="erp-page-title">BOM 工艺工程库与产线配平计算器</h1>
                <div className="erp-card-sub">
                  选择任意成品输入目标分钟产率，系统自动展开多级物料清单并折算采矿机 / 熔炉 / 制造台精确配比
                </div>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span>目标产率：</span>
                <input
                  type="number"
                  min={1}
                  max={600}
                  step={10}
                  className="erp-input mono"
                  style={{ width: 84 }}
                  value={bomRate}
                  onChange={(e) => setBomRate(Math.max(1, Number(e.target.value) || 1))}
                />
                <span>件/分</span>
              </div>
            </div>

            <div className="erp-section-box">
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                {Object.values(ITEMS)
                  .filter((it) => it.category !== 'ore')
                  .map((it) => (
                    <button
                      key={it.id}
                      className={`btn btn-sm ${bomItem === it.id ? 'btn-primary' : ''}`}
                      onClick={() => setBomItem(it.id)}
                    >
                      <ItemIcon item={it.id} size={15} />
                      <span>{it.name}</span>
                    </button>
                  ))}
              </div>
            </div>

            <div className="erp-two-col">
              <div className="erp-section-box">
                <div className="erp-card-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <ItemIcon item={bomItem} size={22} />
                  <span>{ITEMS[bomItem].name} · 多级树状 BOM 拆解</span>
                </div>
                <PortalBomBranch
                  node={bomTree}
                  onSelect={setBomItem}
                  onLocate={(item) => {
                    setBomHighlightItem(item);
                    setWorkspacePage('factory');
                  }}
                />
              </div>

              <div className="erp-section-box">
                <div className="erp-card-title">下游工艺反查 ({bomUsedIn.length})</div>
                {bomUsedIn.length === 0 ? (
                  <div className="erp-card-sub">终极戴森载荷或宇宙矩阵，无进一步下游合成。</div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                    {bomUsedIn.map((r) => {
                      const outId = Object.keys(r.outputs)[0] as ItemId | undefined;
                      return (
                        <div key={r.id} className="bom-row">
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7, fontWeight: 600 }}>
                            {outId && <ItemIcon item={outId} size={18} />}
                            {r.name}
                          </span>
                          <button
                            className="btn btn-sm"
                            onClick={() => outId && setBomItem(outId)}
                          >
                            展开此 BOM
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};
