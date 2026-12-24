import React, { useState } from 'react';
import { ITEMS, MATRIX_IDS } from '../sim/catalog';
import type { ItemId } from '../sim/types';
import { useGameStore } from '../store/useGameStore';
import { ItemIcon } from './ItemIcon';

const ALL_ITEMS = Object.values(ITEMS);

export const WmsDrawer: React.FC = () => {
  useGameStore((s) => s.tickVersion);
  const game = useGameStore((s) => s.game);
  const setActiveDrawer = useGameStore((s) => s.setActiveDrawer);
  const openErpModule = useGameStore((s) => s.openErpModule);
  const extractCore = useGameStore((s) => s.extractCore);
  const updateSafetyStock = useGameStore((s) => s.updateSafetyStock);
  const setBomHighlightItem = useGameStore((s) => s.setBomHighlightItem);

  const [tab, setTab] = useState<'stock' | 'rates'>('stock');
  const [filter, setFilter] = useState('');

  const planet = game.planets[game.activePlanetId];
  const visibleItems = ALL_ITEMS.filter((it) => {
    if (filter.trim()) {
      return it.name.includes(filter.trim()) || it.id.includes(filter.trim().toLowerCase());
    }
    const qty = Math.floor(game.stockpile[it.id] ?? 0);
    const prod = game.currentRatesPerMin[it.id] ?? 0;
    const cons = game.currentConsumeRatesPerMin[it.id] ?? 0;
    const safe = game.safetyThresholds[it.id] ?? 0;
    return qty > 0 || prod > 0 || cons > 0 || safe > 0;
  });

  return (
    <section className="erp-drawer" aria-label="WMS 仓储与产耗速率">
      <div className="drawer-header">
        <div className="drawer-title">
          <span>📦 WMS 仓储与速率</span>
        </div>
        <div style={{ display: 'flex', gap: 5 }}>
          <button
            className="btn btn-sm btn-primary"
            onClick={() => openErpModule('mrp')}
            title="打开全屏 WMS / MRP 物料齐套中心"
          >
            MRP 中心
          </button>
          <button className="icon-btn" onClick={() => setActiveDrawer('none')} title="收起抽屉">
            ✕
          </button>
        </div>
      </div>

      <div className="drawer-tabs">
        <button
          className={`drawer-tab ${tab === 'stock' ? 'active' : ''}`}
          onClick={() => setTab('stock')}
        >
          库存与安全线
        </button>
        <button
          className={`drawer-tab ${tab === 'rates' ? 'active' : ''}`}
          onClick={() => setTab('rates')}
        >
          60s 产耗平衡
        </button>
      </div>

      <div className="drawer-body">
        <div className="erp-card" style={{ gap: 6 }}>
          <div className="erp-card-head">
            <span className="erp-card-title">五色科研矩阵库</span>
            <button
              className="btn btn-sm"
              disabled={(planet?.manualExtractCooldown ?? 0) > 0}
              onClick={extractCore}
              title="星港核心应急采集 (+6 铁块 +4 铜块)"
            >
              核心应急开采
            </button>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 4 }}>
            {MATRIX_IDS.map((mid) => (
              <div
                key={mid}
                style={{
                  flex: 1,
                  padding: '5px 4px',
                  borderRadius: 6,
                  background: 'var(--surface-primary)',
                  border: '1px solid var(--border-subtle)',
                  textAlign: 'center',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: 2,
                }}
              >
                <ItemIcon item={mid} size={18} />
                <div className="mono" style={{ fontSize: 12, fontWeight: 700 }}>
                  {Math.floor(game.globalMatrices[mid] ?? 0)}
                </div>
              </div>
            ))}
          </div>
        </div>

        <input
          className="erp-input"
          placeholder="搜索物料名称（如 铁块、齿轮、电路板）..."
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
        />

        {tab === 'stock' && (
          <table className="erp-table">
            <thead>
              <tr>
                <th>物料</th>
                <th>库存</th>
                <th>安全线</th>
                <th>状态</th>
              </tr>
            </thead>
            <tbody>
              {visibleItems.map((it) => {
                const qty = Math.floor(game.stockpile[it.id] ?? 0);
                const min = game.safetyThresholds[it.id] ?? 0;
                const low = min > 0 && qty < min;
                return (
                  <tr key={it.id}>
                    <td>
                      <button
                        style={{
                          border: 'none',
                          background: 'transparent',
                          padding: 0,
                          cursor: 'pointer',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 6,
                          fontWeight: 600,
                        }}
                        onClick={() => setBomHighlightItem(it.id)}
                        title="点击在地图高亮该物料产线"
                      >
                        <ItemIcon item={it.id} size={17} />
                        <span>{it.name}</span>
                      </button>
                    </td>
                    <td className="mono" style={{ fontWeight: 700 }}>
                      {qty}
                    </td>
                    <td>
                      <input
                        type="number"
                        min={0}
                        max={9999}
                        step={10}
                        className="erp-input mono"
                        style={{ width: 58, padding: '2px 5px', fontSize: 11 }}
                        value={min}
                        onChange={(e) => updateSafetyStock(it.id as ItemId, Number(e.target.value) || 0)}
                      />
                    </td>
                    <td>
                      {low ? (
                        <span className="badge badge-red">告急</span>
                      ) : min > 0 ? (
                        <span className="badge badge-green">充足</span>
                      ) : (
                        <span className="erp-card-sub">—</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}

        {tab === 'rates' && (
          <table className="erp-table">
            <thead>
              <tr>
                <th>物料</th>
                <th>产出/m</th>
                <th>消耗/m</th>
                <th>净值</th>
              </tr>
            </thead>
            <tbody>
              {visibleItems.map((it) => {
                const prod = Math.round(game.currentRatesPerMin[it.id] ?? 0);
                const cons = Math.round(game.currentConsumeRatesPerMin[it.id] ?? 0);
                const net = prod - cons;
                return (
                  <tr key={it.id}>
                    <td>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontWeight: 600 }}>
                        <ItemIcon item={it.id} size={17} />
                        {it.name}
                      </span>
                    </td>
                    <td className="mono" style={{ color: 'var(--accent-success)' }}>
                      +{prod}
                    </td>
                    <td className="mono" style={{ color: 'var(--accent-warning)' }}>
                      -{cons}
                    </td>
                    <td
                      className="mono"
                      style={{
                        fontWeight: 700,
                        color: net < 0 ? 'var(--accent-danger)' : net > 0 ? 'var(--accent-success)' : undefined,
                      }}
                    >
                      {net > 0 ? `+${net}` : net}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </section>
  );
};
