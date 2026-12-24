import { Trophy, X } from 'lucide-react';
import { ITEMS } from '../sim/catalog';
import { CHALLENGES } from '../sim/planets';
import { useGameStore } from '../store/useGameStore';

export function ChallengeModal() {
  const game = useGameStore((s) => s.game);
  const startChallenge = useGameStore((s) => s.startChallenge);
  const setActiveModal = useGameStore((s) => s.setActiveModal);

  return (
    <div className="modal-backdrop" onClick={() => setActiveModal('none')}>
      <div className="modal-window" id="modal-challenges" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <h2>极限蓝图挑战</h2>
            <div style={{ fontSize: 11, color: '#94A3B8', marginTop: 2 }}>
              在独立微型星球上完成极限布局目标，不影响主线存档进度
            </div>
          </div>
          <button id="btn-close-modal" className="icon-btn" onClick={() => setActiveModal('none')}>
            <X size={18} />
          </button>
        </div>

        <div className="modal-body">
          <div className="challenge-grid">
            {CHALLENGES.map((ch) => {
              const best = game.challengeBestRanks[ch.id];
              return (
                <div key={ch.id} className="kpi-box" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div>
                      <div style={{ fontWeight: 700, fontSize: 14 }}>{ch.name}</div>
                      <div style={{ fontSize: 11, color: '#94A3B8' }}>{ch.subtitle}</div>
                    </div>
                    {best && (
                      <span className="status-tag amber">
                        <Trophy size={11} style={{ marginRight: 4 }} />
                        最佳 {best}
                      </span>
                    )}
                  </div>

                  <div style={{ fontSize: 12, color: '#CBD5E1', lineHeight: 1.5 }}>
                    {ch.description}
                  </div>

                  <div className="mono" style={{ fontSize: 11, color: '#94A3B8' }}>
                    目标：{ITEMS[ch.targetItem].name} ≥ {ch.targetRatePerMin}/分 · S 级{' '}
                    {ch.sRankMetric === 'junctions' ? '立交' : '建筑'} ≤ {ch.sRankThreshold}
                  </div>

                  <button
                    id={`btn-start-challenge-${ch.id}`}
                    className="action-btn primary"
                    onClick={() => startChallenge(ch.id)}
                  >
                    进入挑战
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
