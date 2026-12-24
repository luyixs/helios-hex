import React from 'react';
import { ITEMS, TECHS, TECH_ORDER, getInfiniteTechCost } from '../sim/catalog';
import type { MatrixId } from '../sim/types';
import { useGameStore } from '../store/useGameStore';

export const TechTreeModal: React.FC = () => {
  useGameStore((s) => s.tickVersion);
  const game = useGameStore((s) => s.game);
  const setActiveModal = useGameStore((s) => s.setActiveModal);
  const chooseTech = useGameStore((s) => s.chooseTech);

  return (
    <div className="modal-backdrop" onClick={() => setActiveModal('none')}>
      <div className="modal-panel" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <div className="modal-title">🔬 科研矩阵与科技树</div>
            <div className="erp-card-sub">
              建造矩阵研究站生产五色矩阵，选中科技后自动注入进度
            </div>
          </div>
          <button className="icon-btn" onClick={() => setActiveModal('none')}>
            ✕
          </button>
        </div>

        <div className="modal-body">
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(235px, 1fr))', gap: 10 }}>
            {TECH_ORDER.map((tid) => {
              const t = TECHS[tid];
              const unlocked = !t.infinite && game.unlockedTechs.includes(tid);
              const isActive = game.activeTechId === tid;
              const prereqMet = t.requires.every((r) => game.unlockedTechs.includes(r));
              const infLevel = t.infinite
                ? game.infiniteLevels[tid as 'inf_mining' | 'inf_speed' | 'inf_dyson'] ?? 0
                : 0;
              const cost = t.infinite
                ? getInfiniteTechCost(tid as 'inf_mining' | 'inf_speed' | 'inf_dyson', infLevel)
                : t.cost;

              return (
                <div
                  key={tid}
                  className="erp-card"
                  style={{
                    borderColor: isActive
                      ? 'var(--accent-primary)'
                      : unlocked
                        ? 'var(--accent-success)'
                        : undefined,
                    opacity: !prereqMet && !unlocked ? 0.6 : 1,
                  }}
                >
                  <div className="erp-card-head">
                    <span className="erp-card-title">
                      {t.name}
                      {t.infinite ? ` Lv.${infLevel + 1}` : ''}
                    </span>
                    {unlocked ? (
                      <span className="badge badge-green">已完成</span>
                    ) : isActive ? (
                      <span className="badge badge-blue">研发中</span>
                    ) : !prereqMet ? (
                      <span className="badge badge-slate">未达前置</span>
                    ) : (
                      <span className="badge badge-slate">T{t.tier}</span>
                    )}
                  </div>

                  <div className="erp-card-sub">{t.description}</div>

                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
                    {Object.entries(cost).map(([mid, req]) => {
                      if (!req) return null;
                      const done = isActive ? Math.floor(game.techProgress[mid as MatrixId] ?? 0) : 0;
                      return (
                        <span key={mid} className="badge badge-slate mono">
                          <span
                            className="item-swatch"
                            style={{ background: ITEMS[mid as MatrixId].color, marginRight: 4 }}
                          />
                          {isActive ? `${done}/${req}` : req} {ITEMS[mid as MatrixId].shortName}
                        </span>
                      );
                    })}
                  </div>

                  {!unlocked && (
                    <button
                      className={`btn btn-sm ${isActive ? '' : 'btn-primary'}`}
                      disabled={!prereqMet}
                      onClick={() => chooseTech(isActive ? null : tid)}
                    >
                      {isActive ? '暂停研发' : '设为当前研发'}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
