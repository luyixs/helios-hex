import { Check, Lock, X } from 'lucide-react';
import { ITEMS, TECHS, TECH_ORDER, getInfiniteTechCost } from '../sim/catalog';
import type { MatrixId } from '../sim/types';
import { useGameStore } from '../store/useGameStore';

export function TechTreeModal() {
  const game = useGameStore((s) => s.game);
  const chooseTech = useGameStore((s) => s.chooseTech);
  const setActiveModal = useGameStore((s) => s.setActiveModal);

  return (
    <div className="modal-backdrop" onClick={() => setActiveModal('none')}>
      <div className="modal-window" id="modal-tech" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <h2>科技树 · 研发中心</h2>
            <div style={{ fontSize: 11, color: '#94A3B8', marginTop: 2 }}>
              点击可研发科技将其设为当前目标，矩阵研究站产出的矩阵自动注入科研进度
            </div>
          </div>
          <button id="btn-close-modal" className="icon-btn" onClick={() => setActiveModal('none')}>
            <X size={18} />
          </button>
        </div>

        <div className="modal-body">
          <div className="tech-tier-grid">
            {TECH_ORDER.map((tid) => {
              const def = TECHS[tid];
              const isUnlocked = !def.infinite && game.unlockedTechs.includes(tid);
              const isActive = game.activeTechId === tid;
              const prereqMet = def.requires.every((r) => game.unlockedTechs.includes(r));
              const infLv = def.infinite
                ? game.infiniteLevels[tid as 'inf_mining' | 'inf_speed' | 'inf_dyson'] ?? 0
                : 0;
              const cost = def.infinite
                ? getInfiniteTechCost(tid as 'inf_mining' | 'inf_speed' | 'inf_dyson', infLv)
                : def.cost;

              return (
                <button
                  key={tid}
                  id={`tech-card-${tid}`}
                  className={`tech-card ${isActive ? 'active' : ''} ${isUnlocked ? 'unlocked' : ''}`}
                  disabled={isUnlocked || !prereqMet}
                  onClick={() => chooseTech(isActive ? null : tid)}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%' }}>
                    <span style={{ fontWeight: 700, fontSize: 13 }}>
                      {def.name}
                      {def.infinite && <span className="mono" style={{ color: '#FBBF24', marginLeft: 5 }}>Lv.{infLv}</span>}
                    </span>
                    {isUnlocked ? (
                      <Check size={14} style={{ color: '#2DD4BF' }} />
                    ) : !prereqMet ? (
                      <Lock size={13} style={{ color: '#64748B' }} />
                    ) : isActive ? (
                      <span className="status-tag">研发中</span>
                    ) : null}
                  </div>

                  <div style={{ fontSize: 11, color: '#94A3B8', lineHeight: 1.45 }}>
                    {def.description}
                  </div>

                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
                    {Object.entries(cost).map(([mk, req]) => {
                      if (!req) return null;
                      const mId = mk as MatrixId;
                      const done = isActive ? Math.floor(game.techProgress[mId] ?? 0) : 0;
                      return (
                        <span
                          key={mk}
                          className="mono"
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 4,
                            fontSize: 10,
                            padding: '2px 6px',
                            borderRadius: 4,
                            background: 'rgba(255,255,255,0.05)',
                          }}
                        >
                          <span className="matrix-cube" style={{ width: 7, height: 7, backgroundColor: ITEMS[mId].color }} />
                          {isActive ? `${done}/${req}` : req}
                        </span>
                      );
                    })}
                  </div>

                  {def.requiresDysonMW && (
                    <div className="mono" style={{ fontSize: 10, color: game.dyson.totalPowerMW >= def.requiresDysonMW ? '#2DD4BF' : '#F59E0B' }}>
                      需戴森功率 ≥ {def.requiresDysonMW} MW
                    </div>
                  )}

                  <div style={{ fontSize: 10, color: '#64748B' }}>
                    解锁：{def.unlocks.join(' · ')}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
