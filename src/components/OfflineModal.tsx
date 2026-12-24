import { ITEMS } from '../sim/catalog';
import type { ItemId } from '../sim/types';
import { useGameStore } from '../store/useGameStore';

export function OfflineModal() {
  const report = useGameStore((s) => s.offlineReport);
  const dismissOfflineReport = useGameStore((s) => s.dismissOfflineReport);
  if (!report) return null;

  const mins = Math.floor(report.elapsedRealSeconds / 60);
  const simMins = (report.simulatedSeconds / 60).toFixed(1);
  const entries = Object.entries(report.produced).filter(([, v]) => v && v > 0);

  return (
    <div className="modal-backdrop" onClick={dismissOfflineReport}>
      <div className="modal-window" style={{ width: 'min(480px, 92vw)' }} onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>离线演化报告</h2>
        </div>
        <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{ fontSize: 12, color: '#94A3B8' }}>
            离开时长约 <span className="mono">{mins}</span> 分钟，已按固定步长精准推演{' '}
            <span className="mono">{simMins}</span> 分钟（上限 4 小时）。
          </div>

          {entries.length > 0 && (
            <div className="kpi-box">
              <div className="section-label">期间新增产出</div>
              <div className="stock-grid">
                {entries.slice(0, 10).map(([k, v]) => (
                  <div key={k} className="stock-item">
                    <span className="stock-label">
                      <span className="dot" style={{ backgroundColor: ITEMS[k as ItemId].color }} />
                      {ITEMS[k as ItemId].name}
                    </span>
                    <span className="mono">+{Math.floor(v!)}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {(report.sailsLaunched > 0 || report.rocketsLaunched > 0) && (
            <div className="mod-row mono" style={{ fontSize: 12, color: '#FBBF24' }}>
              <span>发射太阳帆 +{report.sailsLaunched}</span>
              <span>发射火箭 +{report.rocketsLaunched}</span>
            </div>
          )}

          <button className="action-btn primary" onClick={dismissOfflineReport}>
            继续建设
          </button>
        </div>
      </div>
    </div>
  );
}
