import React from 'react';
import { ITEMS } from '../sim/catalog';
import type { ItemId } from '../sim/types';
import { useGameStore } from '../store/useGameStore';
import { ItemIcon } from './ItemIcon';

export const OfflineModal: React.FC = () => {
  const report = useGameStore((s) => s.offlineReport);
  const dismissOfflineReport = useGameStore((s) => s.dismissOfflineReport);

  if (!report) return null;

  const producedEntries = Object.entries(report.produced)
    .filter(([, v]) => (v ?? 0) >= 1)
    .sort((a, b) => (b[1] ?? 0) - (a[1] ?? 0))
    .slice(0, 8) as Array<[ItemId, number]>;

  return (
    <div className="modal-backdrop" onClick={dismissOfflineReport}>
      <div className="modal-panel" style={{ maxWidth: 460 }} onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div className="modal-title">⏱️ 离线产线结算报告</div>
          <button className="icon-btn" onClick={dismissOfflineReport}>
            ✕
          </button>
        </div>
        <div className="modal-body">
          <div className="erp-card-sub">
            离线时长 {Math.round(report.elapsedRealSeconds / 60)} 分钟，已为你加速结算{' '}
            {Math.round(report.simulatedSeconds)} 秒产线运行结果：
          </div>
          {producedEntries.length > 0 && (
            <div className="erp-card">
              {producedEntries.map(([id, qty]) => (
                <div key={id} className="erp-card-head">
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontWeight: 600 }}>
                    <ItemIcon item={id} size={17} />
                    {ITEMS[id].name}
                  </span>
                  <strong className="mono">+{Math.floor(qty)}</strong>
                </div>
              ))}
            </div>
          )}
          <button className="btn btn-primary" onClick={dismissOfflineReport}>
            确认并回到产线
          </button>
        </div>
      </div>
    </div>
  );
};
