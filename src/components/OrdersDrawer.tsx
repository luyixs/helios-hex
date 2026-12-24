import React, { useState } from 'react';
import { ITEMS } from '../sim/catalog';
import { getPlanetAverageQuality } from '../sim/orders';
import type { CustomerOrder, ItemId, OrderKind } from '../sim/types';
import { useGameStore } from '../store/useGameStore';
import { ItemIcon } from './ItemIcon';

const KIND_BADGE: Record<OrderKind, { label: string; cls: string }> = {
  onboarding: { label: '新手首单', cls: 'badge-blue' },
  standard: { label: '标准长单', cls: 'badge-slate' },
  rush: { label: '加急快单', cls: 'badge-amber' },
  quality: { label: '高品控单', cls: 'badge-green' },
};

function formatSec(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${s.toString().padStart(2, '0')}`;
}

export const OrdersDrawer: React.FC = () => {
  useGameStore((s) => s.tickVersion);
  const game = useGameStore((s) => s.game);
  const setActiveDrawer = useGameStore((s) => s.setActiveDrawer);
  const openErpModule = useGameStore((s) => s.openErpModule);
  const acceptErpOrder = useGameStore((s) => s.acceptErpOrder);
  const declineErpOrder = useGameStore((s) => s.declineErpOrder);
  const deliverErpOrder = useGameStore((s) => s.deliverErpOrder);
  const emergencyBuy = useGameStore((s) => s.emergencyBuy);
  const unlockSectorById = useGameStore((s) => s.unlockSectorById);
  const focusHex = useGameStore((s) => s.focusHex);

  const [tab, setTab] = useState<'orders' | 'sectors' | 'history'>('orders');
  const planet = game.planets[game.activePlanetId];
  const avgQuality = getPlanetAverageQuality(game);
  const sectors = planet ? Object.values(planet.sectors) : [];

  const renderOrderCard = (ord: CustomerOrder) => {
    const kb = KIND_BADGE[ord.kind];
    const reqEntries = Object.entries(ord.requirements).filter(([, v]) => (v ?? 0) > 0) as Array<
      [ItemId, number]
    >;

    return (
      <div key={ord.id} className="erp-card">
        <div className="erp-card-head">
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <span className="mono" style={{ fontWeight: 700, fontSize: 12 }}>
              {ord.code}
            </span>
            <span className={`badge ${kb.cls}`}>{kb.label}</span>
          </div>
          {ord.timeRemainingSec !== null && (
            <span
              className={`badge mono ${ord.timeRemainingSec < 60 ? 'badge-red' : 'badge-amber'}`}
            >
              剩 {formatSec(ord.timeRemainingSec)}
            </span>
          )}
        </div>

        <div>
          <div className="erp-card-title">{ord.title}</div>
          <div className="erp-card-sub">
            客户：{ord.clientName} · 奖励{' '}
            <strong className="mono" style={{ color: 'var(--accent-success)' }}>
              +{ord.rewardCR} CR
            </strong>
            {ord.minQuality ? ` · 良率 ≥ ${Math.round(ord.minQuality * 100)}%` : ''}
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
          {reqEntries.map(([item, req]) => {
            const deliv = Math.min(req, Math.floor(ord.delivered[item] ?? 0));
            const stock = Math.floor(game.stockpile[item] ?? 0);
            const pct = Math.min(100, Math.round((deliv / req) * 100));
            const unitEmergency = Math.ceil((ITEMS[item].marketPriceCR ?? 8) * 1.6);
            return (
              <div key={item} style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    fontSize: 11.5,
                  }}
                >
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontWeight: 600 }}>
                    <ItemIcon item={item} size={16} />
                    {ITEMS[item].name}
                  </span>
                  <span className="mono" style={{ color: 'var(--ink-secondary)' }}>
                    {deliv}/{req} (库:{stock})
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
                      onClick={() => emergencyBuy(item, 5)}
                      disabled={game.credits < unitEmergency * 5}
                      title="经营策略救场：溢价空运采购 5 件应急物料"
                    >
                      应急空运 +5 ({unitEmergency * 5} CR)
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <div style={{ display: 'flex', gap: 6, marginTop: 2 }}>
          {ord.status === 'available' ? (
            <>
              <button className="btn btn-sm btn-primary" style={{ flex: 1 }} onClick={() => acceptErpOrder(ord.id)}>
                承接订单
              </button>
              <button className="btn btn-sm" onClick={() => declineErpOrder(ord.id)}>
                跳过换单
              </button>
            </>
          ) : (
            <>
              <button
                className="btn btn-sm btn-success"
                style={{ flex: 1 }}
                onClick={() => deliverErpOrder(ord.id)}
              >
                WMS 一键发运
              </button>
              {ord.kind !== 'onboarding' && (
                <button className="btn btn-sm" onClick={() => declineErpOrder(ord.id)}>
                  弃单
                </button>
              )}
            </>
          )}
        </div>
      </div>
    );
  };

  return (
    <section className="erp-drawer" aria-label="ERP 订单与扇区扩地">
      <div className="drawer-header">
        <div className="drawer-title">
          <span>📋 ERP 订单与扩地</span>
          <span className="badge badge-green mono">{Math.floor(game.credits)} CR</span>
        </div>
        <div style={{ display: 'flex', gap: 5 }}>
          <button
            className="btn btn-sm btn-primary"
            onClick={() => openErpModule('orders')}
            title="打开全屏 ERP/MES 指挥中心"
          >
            全屏中心
          </button>
          <button className="icon-btn" onClick={() => setActiveDrawer('none')} title="收起抽屉">
            ✕
          </button>
        </div>
      </div>

      <div className="drawer-tabs">
        <button
          className={`drawer-tab ${tab === 'orders' ? 'active' : ''}`}
          onClick={() => setTab('orders')}
        >
          客户订单 ({game.orders.length})
        </button>
        <button
          className={`drawer-tab ${tab === 'sectors' ? 'active' : ''}`}
          onClick={() => setTab('sectors')}
        >
          扇区扩地 ({sectors.filter((s) => s.unlocked).length}/{sectors.length})
        </button>
        <button
          className={`drawer-tab ${tab === 'history' ? 'active' : ''}`}
          onClick={() => setTab('history')}
        >
          流水 ({game.orderHistory.length})
        </button>
      </div>

      <div className="drawer-body">
        {tab === 'orders' && (
          <>
            <div className="erp-card" style={{ gap: 4 }}>
              <div className="erp-card-head">
                <span className="erp-card-sub">企业商誉 / 当前产线平均良率</span>
                <span className="mono" style={{ fontWeight: 700 }}>
                  声誉 {Math.round(game.reputation)} · 良率 {Math.round(avgQuality * 100)}%
                </span>
              </div>
              <div className="erp-card-sub">
                提示：用传送带或邻接接入「ERP 出货站台」可全自动交付进行中的订单；经营模式无强制暴毙，急单可随时使用应急空运救场。
              </div>
            </div>
            {game.orders.map(renderOrderCard)}
          </>
        )}

        {tab === 'sectors' && (
          <>
            <div className="erp-card-sub">
              主星「蔚蓝主星」拥有 331 格广袤六边形地块，通过交付 ERP 订单赚取信用点 (CR) 逐步划拨外围 6 大特色工业园区！
            </div>
            {sectors.map((sec) => (
              <div key={sec.id} className="erp-card">
                <div className="erp-card-head">
                  <span className="erp-card-title">{sec.name}</span>
                  {sec.unlocked ? (
                    <span className="badge badge-green">已开放</span>
                  ) : (
                    <span className="badge badge-amber mono">{sec.unlockCostCR} CR</span>
                  )}
                </div>
                <div className="erp-card-sub">{sec.subtitle}</div>
                <div style={{ display: 'flex', gap: 6 }}>
                  <button
                    className="btn btn-sm"
                    onClick={() => focusHex(sec.centerKey)}
                  >
                    定位视图
                  </button>
                  {!sec.unlocked && (
                    <button
                      className="btn btn-sm btn-primary"
                      style={{ flex: 1 }}
                      disabled={game.credits < sec.unlockCostCR}
                      onClick={() => unlockSectorById(sec.id)}
                    >
                      划拨解锁 ({sec.unlockCostCR} CR)
                    </button>
                  )}
                </div>
              </div>
            ))}
          </>
        )}

        {tab === 'history' && (
          <>
            {game.orderHistory.length === 0 ? (
              <div className="erp-card-sub" style={{ textAlign: 'center', padding: 24 }}>
                暂无历史结单记录，先交付新手首单 WO-001 吧！
              </div>
            ) : (
              [...game.orderHistory].reverse().map((h) => (
                <div key={h.id} className="erp-card" style={{ gap: 3 }}>
                  <div className="erp-card-head">
                    <span className="mono" style={{ fontWeight: 700 }}>
                      {h.code} · {h.title}
                    </span>
                    <span
                      className={`badge ${h.outcome === 'completed' ? 'badge-green' : 'badge-amber'}`}
                    >
                      {h.outcome === 'completed' ? `+${h.rewardCR} CR` : '已过期'}
                    </span>
                  </div>
                  <div className="erp-card-sub">{h.clientName}</div>
                </div>
              ))
            )}
          </>
        )}
      </div>
    </section>
  );
};
