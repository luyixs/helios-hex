import { ChevronDown, ChevronUp, Pickaxe } from 'lucide-react';
import { DysonOrbitalCanvas } from '../canvas/DysonOrbitalCanvas';
import { ITEMS, MATRIX_IDS, MILESTONES } from '../sim/catalog';
import { CHALLENGES } from '../sim/planets';
import type { ItemId } from '../sim/types';
import { useGameStore } from '../store/useGameStore';

const STOCK_KEYS: ItemId[] = [
  'iron_ingot',
  'copper_ingot',
  'glass',
  'circuit',
  'coil',
  'titanium_ingot',
  'processor',
  'titanium_alloy',
  'graphene',
];

export function MissionStockpileHUD() {
  const game = useGameStore((s) => s.game);
  const missionCollapsed = useGameStore((s) => s.missionCollapsed);
  const toggleMissionCollapsed = useGameStore((s) => s.toggleMissionCollapsed);
  const setActiveModal = useGameStore((s) => s.setActiveModal);
  const extractCore = useGameStore((s) => s.extractCore);
  const applyDemoStarter = useGameStore((s) => s.applyDemoStarter);

  const visibleStock = STOCK_KEYS.filter(
    (k) => (game.stockpile[k] ?? 0) > 0 || ['iron_ingot', 'copper_ingot', 'glass', 'circuit', 'coil'].includes(k)
  );

  const nextMilestone = MILESTONES.find((m) => !game.completedMilestones.includes(m.id));
  const planet = game.planets[game.activePlanetId];
  const buildingCount = planet ? Object.keys(planet.buildings).length : 1;

  const chDef =
    game.mode === 'challenge' && game.challenge
      ? CHALLENGES.find((c) => c.id === game.challenge!.challengeId)
      : null;

  return (
    <aside className="left-rail">
      {/* Stockpile Card */}
      <div className="left-card hud-panel">
        <div className="card-title-row">
          <span>全局建造库存</span>
          <button
            id="btn-core-extract"
            className="pill-btn"
            style={{ height: 22, padding: '0 6px', fontSize: 10 }}
            onClick={extractCore}
            title="核心应急手动开采 (+6 铁块, +4 铜块)"
          >
            <Pickaxe size={11} />
            应急开采
          </button>
        </div>

        <div className="stock-grid">
          {visibleStock.map((k) => {
            const def = ITEMS[k];
            return (
              <div key={k} className="stock-item">
                <span className="stock-label">
                  <span className="dot" style={{ backgroundColor: def.color }} />
                  {def.shortName}
                </span>
                <span className="mono">{Math.floor(game.stockpile[k] ?? 0)}</span>
              </div>
            );
          })}
        </div>

        <div className="matrix-strip">
          {MATRIX_IDS.map((m) => (
            <div key={m} className="matrix-chip" title={ITEMS[m].name}>
              <div className="matrix-cube" style={{ backgroundColor: ITEMS[m].color }} />
              <span className="mono">{Math.floor(game.globalMatrices[m] ?? 0)}</span>
              <span style={{ fontSize: 9, color: '#64748B' }}>{ITEMS[m].shortName.slice(0, 1)}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Mission / Challenge Tracker */}
      {game.mode === 'campaign' ? (
        <div className="left-card hud-panel">
          <div className="card-title-row" style={{ marginBottom: missionCollapsed ? 0 : 6 }}>
            <span>引导目标 ({game.completedMilestones.length}/{MILESTONES.length})</span>
            <button className="icon-btn" style={{ width: 20, height: 20 }} onClick={toggleMissionCollapsed}>
              {missionCollapsed ? <ChevronDown size={14} /> : <ChevronUp size={14} />}
            </button>
          </div>
          {!missionCollapsed && (
            <>
              <div className="power-bar-track" style={{ width: '100%', height: 4, marginBottom: 8 }}>
                <div
                  className="power-bar-fill"
                  style={{
                    width: `${(game.completedMilestones.length / MILESTONES.length) * 100}%`,
                    backgroundColor: '#38BDF8',
                  }}
                />
              </div>
              {nextMilestone ? (
                <div className="mission-item">
                  <div style={{ fontWeight: 600 }}>{nextMilestone.title}</div>
                  <div className="mission-desc">{nextMilestone.description}</div>
                  <div className="mission-reward mono">
                    奖励：
                    {Object.entries(nextMilestone.reward)
                      .map(([k, v]) => `${ITEMS[k as ItemId].shortName}+${v}`)
                      .join(' ')}
                  </div>
                </div>
              ) : (
                <div className="mission-item" style={{ color: '#2DD4BF' }}>
                  所有里程碑已达成，继续冲刺奇点协议！
                </div>
              )}

              {buildingCount <= 2 && (
                <button id="btn-load-demo" className="demo-btn" onClick={applyDemoStarter}>
                  一键部署母星示范产线
                </button>
              )}
            </>
          )}
        </div>
      ) : chDef && game.challenge ? (
        <div className="left-card hud-panel">
          <div className="card-title-row">
            <span>挑战目标</span>
            {game.challenge.rank && (
              <span className="status-tag">{game.challenge.rank} 级</span>
            )}
          </div>
          <div className="mission-item">
            <div style={{ fontWeight: 600 }}>
              {ITEMS[chDef.targetItem].name} ≥ {chDef.targetRatePerMin}/分
            </div>
            <div className="mission-desc mono">
              当前: {game.challenge.currentRatePerMin.toFixed(1)}/分 · 维持{' '}
              {game.challenge.sustainTimer.toFixed(1)}/{chDef.sustainSec}s
            </div>
            <div className="mission-desc mono">
              建筑: {game.challenge.buildingsUsed} · 立交: {game.challenge.junctionsUsed}
            </div>
            <div className="mission-desc">
              S 级：{chDef.sRankMetric === 'junctions' ? '立交' : '建筑'} ≤ {chDef.sRankThreshold}
            </div>
          </div>
          {game.challenge.completed && (
            <div className="status-tag" style={{ width: '100%', justifyContent: 'center', marginTop: 6 }}>
              挑战达成！评级 {game.challenge.rank}
            </div>
          )}
        </div>
      ) : null}

      {/* Dyson Orbital Mini Card */}
      {game.mode === 'campaign' && (
        <div className="left-card hud-panel">
          <div className="card-title-row">
            <span>戴森球轨道</span>
            <span className="mono" style={{ color: '#FBBF24' }}>
              {(game.dyson.shellProgress * 100).toFixed(0)}%
            </span>
          </div>
          <div className="dyson-mini-box" onClick={() => setActiveModal('dyson')} title="点击展开戴森球">
            <DysonOrbitalCanvas compact />
          </div>
          <div className="mod-row mono" style={{ fontSize: 11, color: '#94A3B8' }}>
            <span>帆 {game.dyson.sailsInOrbit}</span>
            <span>火箭 {game.dyson.rocketsLaunched}</span>
            <span>{game.dyson.totalPowerMW.toFixed(0)} MW</span>
          </div>
        </div>
      )}
    </aside>
  );
}
