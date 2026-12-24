import { X } from 'lucide-react';
import { ITEMS, ITEM_ORDER } from '../sim/catalog';
import { useGameStore } from '../store/useGameStore';

export function StatsModal() {
  const game = useGameStore((s) => s.game);
  const setActiveModal = useGameStore((s) => s.setActiveModal);

  const rows = ITEM_ORDER.map((id) => ({
    def: ITEMS[id],
    prodRate: game.currentRatesPerMin[id] ?? 0,
    consRate: game.currentConsumeRatesPerMin[id] ?? 0,
    total: game.totalProduced[id] ?? 0,
  })).filter((r) => r.prodRate > 0.05 || r.consRate > 0.05 || r.total > 0);

  return (
    <div className="modal-backdrop" onClick={() => setActiveModal('none')}>
      <div className="modal-window" id="modal-stats" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <h2>产线速率统计 (60s 滑动窗口)</h2>
            <div style={{ fontSize: 11, color: '#94A3B8', marginTop: 2 }}>
              实时追踪各物品产出率、消耗率与净盈亏平衡
            </div>
          </div>
          <button id="btn-close-modal" className="icon-btn" onClick={() => setActiveModal('none')}>
            <X size={18} />
          </button>
        </div>

        <div className="modal-body">
          {rows.length === 0 ? (
            <div style={{ color: '#94A3B8', textAlign: 'center', padding: 32 }}>
              暂无生产统计数据，请先建造矿机与熔炉启动产线。
            </div>
          ) : (
            <table className="stats-table">
              <thead>
                <tr>
                  <th>物品</th>
                  <th>产出 (/分)</th>
                  <th>消耗 (/分)</th>
                  <th>净速率</th>
                  <th>累计产出</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => {
                  const net = r.prodRate - r.consRate;
                  return (
                    <tr key={r.def.id}>
                      <td>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                          <span className="dot" style={{ backgroundColor: r.def.color }} />
                          {r.def.name}
                        </span>
                      </td>
                      <td className="mono">{r.prodRate.toFixed(1)}</td>
                      <td className="mono" style={{ color: '#94A3B8' }}>
                        {r.consRate.toFixed(1)}
                      </td>
                      <td
                        className="mono"
                        style={{ color: net >= -0.05 ? '#2DD4BF' : '#F87171' }}
                      >
                        {net >= 0 ? '+' : ''}
                        {net.toFixed(1)}
                      </td>
                      <td className="mono">{Math.floor(r.total)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
