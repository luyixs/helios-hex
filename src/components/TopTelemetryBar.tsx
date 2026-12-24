import {
  BarChart3,
  CircleHelp,
  Cpu,
  Hexagon,
  Orbit,
  Pause,
  Play,
  RotateCcw,
  Save,
  Trophy,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import { TECHS, getInfiniteTechCost } from '../sim/catalog';
import { CHALLENGES } from '../sim/planets';
import type { MatrixId } from '../sim/types';
import { useGameStore } from '../store/useGameStore';

export function TopTelemetryBar() {
  const game = useGameStore((s) => s.game);
  const muted = useGameStore((s) => s.muted);
  const setSpeed = useGameStore((s) => s.setSpeed);
  const setActiveModal = useGameStore((s) => s.setActiveModal);
  const changePlanet = useGameStore((s) => s.changePlanet);
  const toggleMute = useGameStore((s) => s.toggleMute);
  const exitChallengeToCampaign = useGameStore((s) => s.exitChallengeToCampaign);
  const restartCurrentChallenge = useGameStore((s) => s.restartCurrentChallenge);

  const planet = game.planets[game.activePlanetId];
  const powerRatio = planet?.power.ratio ?? 1;
  const powerColor =
    powerRatio >= 0.99 ? '#2DD4BF' : powerRatio >= 0.65 ? '#F59E0B' : '#F87171';

  // Active tech progress bar
  let techText = '选择科研';
  let techPct = 0;
  if (game.activeTechId) {
    const def = TECHS[game.activeTechId];
    techText = def.name;
    const cost = def.infinite
      ? getInfiniteTechCost(
          game.activeTechId as 'inf_mining' | 'inf_speed' | 'inf_dyson',
          game.infiniteLevels[game.activeTechId as 'inf_mining' | 'inf_speed' | 'inf_dyson'] ?? 0
        )
      : def.cost;
    let totalReq = 0;
    let totalDone = 0;
    for (const [k, req] of Object.entries(cost)) {
      if (!req) continue;
      totalReq += req;
      totalDone += Math.min(req, game.techProgress[k as MatrixId] ?? 0);
    }
    techPct = totalReq > 0 ? Math.min(100, (totalDone / totalReq) * 100) : 0;
  }

  const chDef =
    game.mode === 'challenge' && game.challenge
      ? CHALLENGES.find((c) => c.id === game.challenge!.challengeId)
      : null;

  return (
    <header className="top-bar hud-panel">
      <div className="top-group">
        <div className="brand-mark">
          <div className="brand-hex">
            <Hexagon size={14} />
          </div>
          <h1>星环工业</h1>
          <span className="brand-sub mono">HeliosHex</span>
        </div>

        {game.mode === 'campaign' ? (
          <nav className="planet-tabs" aria-label="星球切换">
            {Object.values(game.planets).map((p) => (
              <button
                key={p.id}
                id={`planet-tab-${p.id}`}
                className={`pill-btn ${game.activePlanetId === p.id ? 'active' : ''}`}
                disabled={!p.unlocked}
                title={p.unlocked ? `${p.name} · ${p.subtitle} · 光照 ×${p.solarMult.toFixed(1)}` : '完成对应科技解锁航线'}
                onClick={() => changePlanet(p.id)}
              >
                <span
                  className="dot"
                  style={{
                    backgroundColor: p.unlocked ? p.accentColor : '#475569',
                    opacity: game.activePlanetId === p.id ? 1 : 0.65,
                  }}
                />
                <span>{p.name}</span>
              </button>
            ))}
          </nav>
        ) : (
          <div className="top-group">
            <span className="status-tag amber">挑战 · {chDef?.name}</span>
            <button id="btn-restart-challenge" className="pill-btn" onClick={restartCurrentChallenge}>
              <RotateCcw size={13} />
              <span>重置</span>
            </button>
            <button id="btn-exit-challenge" className="pill-btn" onClick={exitChallengeToCampaign}>
              返回主线
            </button>
          </div>
        )}
      </div>

      <div className="top-group">
        {/* Power Gauge */}
        <div className="telemetry-power" title="当前星球发电 / 负荷 (MW)">
          <Zap size={13} style={{ color: powerColor }} />
          <div className="power-bar-track">
            <div
              className="power-bar-fill"
              style={{
                width: `${Math.max(4, Math.min(100, powerRatio * 100))}%`,
                backgroundColor: powerColor,
              }}
            />
          </div>
          <span className="mono" style={{ fontSize: 11, color: powerColor }}>
            {planet ? `${planet.power.generationMW.toFixed(0)}/${planet.power.demandMW.toFixed(0)} MW` : '--'}
          </span>
        </div>

        {/* Dyson Quick Trigger */}
        {game.mode === 'campaign' && (
          <button
            id="btn-open-dyson"
            className="pill-btn amber active"
            onClick={() => setActiveModal('dyson')}
            title="打开戴森球轨道视图"
          >
            <Orbit size={13} />
            <span className="mono">{game.dyson.totalPowerMW.toFixed(1)} MW</span>
          </button>
        )}

        {/* Active Tech Button */}
        {game.mode === 'campaign' && (
          <button
            id="btn-open-tech"
            className="tech-pill"
            onClick={() => setActiveModal('tech')}
            title="打开科技树 (T)"
          >
            <Cpu size={13} style={{ color: '#38BDF8' }} />
            <span>{techText}</span>
            {game.activeTechId && (
              <span className="mono" style={{ fontSize: 11, color: '#7DD3FC' }}>
                {techPct.toFixed(0)}%
              </span>
            )}
          </button>
        )}
      </div>

      <div className="top-group">
        <button id="btn-open-stats" className="icon-btn" title="产线速率统计" onClick={() => setActiveModal('stats')}>
          <BarChart3 size={16} />
        </button>
        <button id="btn-open-challenges" className="icon-btn" title="极限蓝图挑战" onClick={() => setActiveModal('challenges')}>
          <Trophy size={16} />
        </button>
        <button id="btn-open-save" className="icon-btn" title="存档管理" onClick={() => setActiveModal('save')}>
          <Save size={16} />
        </button>
        <button id="btn-open-help" className="icon-btn" title="玩法规则与快捷键" onClick={() => setActiveModal('help')}>
          <CircleHelp size={16} />
        </button>
        <button id="btn-toggle-mute" className="icon-btn" title="切换音效" onClick={toggleMute}>
          {muted ? <VolumeX size={16} /> : <Volume2 size={16} />}
        </button>

        <div className="speed-group" role="group" aria-label="仿真倍速">
          <button
            id="btn-speed-0"
            className={`speed-btn ${game.speed === 0 ? 'active' : ''}`}
            onClick={() => setSpeed(0)}
            title="暂停 (Space)"
          >
            <Pause size={12} />
          </button>
          <button
            id="btn-speed-1"
            className={`speed-btn ${game.speed === 1 ? 'active' : ''}`}
            onClick={() => setSpeed(1)}
          >
            1×
          </button>
          <button
            id="btn-speed-2"
            className={`speed-btn ${game.speed === 2 ? 'active' : ''}`}
            onClick={() => setSpeed(2)}
          >
            2×
          </button>
          <button
            id="btn-speed-4"
            className={`speed-btn ${game.speed === 4 ? 'active' : ''}`}
            onClick={() => setSpeed(4)}
          >
            <Play size={10} style={{ display: 'inline', marginRight: 1 }} />4×
          </button>
        </div>
      </div>
    </header>
  );
}
