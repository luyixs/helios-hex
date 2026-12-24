import React from 'react';
import { ITEMS } from '../sim/catalog';
import { CHALLENGES } from '../sim/planets';
import { useGameStore } from '../store/useGameStore';

export const ChallengeModal: React.FC = () => {
  useGameStore((s) => s.tickVersion);
  const game = useGameStore((s) => s.game);
  const setActiveModal = useGameStore((s) => s.setActiveModal);
  const startChallenge = useGameStore((s) => s.startChallenge);
  const exitChallengeToCampaign = useGameStore((s) => s.exitChallengeToCampaign);

  return (
    <div className="modal-backdrop" onClick={() => setActiveModal('none')}>
      <div className="modal-panel" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <div className="modal-title">🏆 立体布线与高密度挑战</div>
            <div className="erp-card-sub">
              独立沙盒谜题关卡（随时返回主线存档，互不干扰）
            </div>
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            {game.mode === 'challenge' && (
              <button className="btn btn-sm" onClick={exitChallengeToCampaign}>
                返回主线存档
              </button>
            )}
            <button className="icon-btn" onClick={() => setActiveModal('none')}>
              ✕
            </button>
          </div>
        </div>

        <div className="modal-body">
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(340px, 1fr))', gap: 12 }}>
            {CHALLENGES.map((ch) => {
              const best = game.challengeBestRanks[ch.id];
              return (
                <div key={ch.id} className="erp-card">
                  <div className="erp-card-head">
                    <span className="erp-card-title">{ch.name}</span>
                    {best ? (
                      <span className="badge badge-green mono">最佳 {best} 级</span>
                    ) : (
                      <span className="badge badge-slate">未挑战</span>
                    )}
                  </div>
                  <div className="erp-card-sub">{ch.subtitle}</div>
                  <div style={{ fontSize: 12 }}>{ch.description}</div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                    <span className="badge badge-blue mono">
                      目标: {ITEMS[ch.targetItem].name} ≥ {ch.targetRatePerMin}/m × {ch.sustainSec}s
                    </span>
                    <span className="badge badge-amber mono">
                      S 级: {ch.sRankMetric === 'belts' ? '传送带' : '建筑'} ≤ {ch.sRankThreshold}
                    </span>
                  </div>
                  <button
                    className="btn btn-sm btn-primary"
                    onClick={() => startChallenge(ch.id)}
                  >
                    进入挑战关卡
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
