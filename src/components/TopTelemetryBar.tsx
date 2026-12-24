import React from 'react';
import { TECHS } from '../sim/catalog';
import { useGameStore } from '../store/useGameStore';

export const TopTelemetryBar: React.FC = () => {
  useGameStore((s) => s.tickVersion);
  const game = useGameStore((s) => s.game);
  const viewMode = useGameStore((s) => s.viewMode);
  const activeLayer = useGameStore((s) => s.activeLayer);
  const themeMode = useGameStore((s) => s.themeMode);
  const saveStatus = useGameStore((s) => s.saveStatus);
  const muted = useGameStore((s) => s.muted);

  const changePlanet = useGameStore((s) => s.changePlanet);
  const setViewMode = useGameStore((s) => s.setViewMode);
  const setActiveLayer = useGameStore((s) => s.setActiveLayer);
  const toggleThemeMode = useGameStore((s) => s.toggleThemeMode);
  const toggleMute = useGameStore((s) => s.toggleMute);
  const setSpeed = useGameStore((s) => s.setSpeed);
  const toggleDrawer = useGameStore((s) => s.toggleDrawer);
  const setActiveModal = useGameStore((s) => s.setActiveModal);

  const planet = game.planets[game.activePlanetId];
  const power = planet?.power;
  const lowPower = power && power.demandMW > 0 && power.ratio < 0.99;
  const activeOrders = game.orders.filter((o) => o.status === 'active').length;
  const urgentRush = game.orders.find(
    (o) => o.status === 'active' && o.timeRemainingSec !== null && o.timeRemainingSec < 60
  );

  const activeTech = game.activeTechId ? TECHS[game.activeTechId] : null;
  const planetsList = Object.values(game.planets);

  const saveLabel =
    saveStatus === 'saving'
      ? '同步中'
      : saveStatus === 'conflict'
        ? '多标签锁定'
        : saveStatus === 'error'
          ? '存储异常'
          : '已无感保存';

  return (
    <header className="erp-topbar">
      {/* Left: Brand + Planet + 2D/2.5D + L0/L1 */}
      <div className="topbar-group">
        <div className="brand-mark">
          <div className="brand-logo-hex">H</div>
          <div>
            <div className="brand-title">星环智造 ERP</div>
            <div className="brand-sub">HeliosHex v2.0</div>
          </div>
        </div>

        {game.mode === 'campaign' ? (
          <div className="seg-group" title="切换星系行星">
            {planetsList.map((p) => (
              <button
                key={p.id}
                className={`seg-btn ${p.id === game.activePlanetId ? 'active' : ''}`}
                disabled={!p.unlocked}
                onClick={() => changePlanet(p.id)}
              >
                {p.name.split(' ')[0]}
                {!p.unlocked ? ' 🔒' : ''}
              </button>
            ))}
          </div>
        ) : (
          <span className="badge badge-blue">挑战模式</span>
        )}

        <div className="seg-group" title="切换 2D 平面蓝图 / 2.5D 立体俯瞰 (V)">
          <button
            className={`seg-btn ${viewMode === '2d' ? 'active' : ''}`}
            onClick={() => setViewMode('2d')}
          >
            2D
          </button>
          <button
            className={`seg-btn ${viewMode === '2.5d' ? 'active' : ''}`}
            onClick={() => setViewMode('2.5d')}
          >
            2.5D
          </button>
        </div>

        <div className="seg-group" title="切换物流建筑层 (Q / E)">
          <button
            className={`seg-btn ${activeLayer === 0 ? 'active' : ''}`}
            onClick={() => setActiveLayer(0)}
          >
            L0 地面
          </button>
          <button
            className={`seg-btn layer1 ${activeLayer === 1 ? 'active' : ''}`}
            onClick={() => setActiveLayer(1)}
          >
            L1 高架
          </button>
        </div>
      </div>

      {/* Center: Unique ERP / Grid / Dyson / Tech Telemetry */}
      <div className="topbar-group">
        <button
          className={`kpi-chip ${urgentRush ? 'warn' : ''}`}
          onClick={() => toggleDrawer('orders')}
          title="打开 ERP 订单与扇区扩地"
        >
          <span className="kpi-label">信用</span>
          <span className="kpi-val mono">{Math.floor(game.credits)} CR</span>
          <span className="badge badge-blue">{activeOrders} 单</span>
        </button>

        {power && (
          <button
            className={`kpi-chip ${lowPower ? 'alert' : ''}`}
            onClick={() => toggleDrawer('wms')}
            title="当前星球电网供需"
          >
            <span className="kpi-label">电网</span>
            <span className="kpi-val mono">
              {Math.round(power.generationMW)}/{Math.round(power.demandMW)} MW
            </span>
          </button>
        )}

        <button
          className="kpi-chip"
          onClick={() => setActiveModal('dyson')}
          title="打开戴森球轨道遥测与发射总览"
        >
          <span className="kpi-label">戴森</span>
          <span className="kpi-val mono">{Math.round(game.dyson.totalPowerMW)} MW</span>
          <span className="kpi-label mono">{Math.round(game.dyson.shellProgress * 100)}%</span>
        </button>

        <button
          className="kpi-chip"
          onClick={() => setActiveModal('tech')}
          title="打开科技研发树"
        >
          <span className="kpi-label">科研</span>
          <span className="kpi-val">{activeTech ? activeTech.name : '待选择'}</span>
        </button>
      </div>

      {/* Right: Seamless Save Dot + Theme + Mute + Sim Speed */}
      <div className="topbar-group">
        <button
          className="save-pill"
          onClick={() => toggleDrawer('storage')}
          title="无感存储状态与 GitHub Gist 云同步"
        >
          <span className={`save-dot ${saveStatus}`} />
          <span>{saveLabel}</span>
        </button>

        <button
          className="icon-btn"
          onClick={toggleThemeMode}
          title={themeMode === 'light' ? '切换深色主题' : '切换浅色 ERP 主题'}
        >
          {themeMode === 'light' ? '深色' : '浅色'}
        </button>

        <button
          className="icon-btn"
          onClick={toggleMute}
          title={muted ? '开启音效' : '静音'}
        >
          {muted ? '静音' : '音效'}
        </button>

        <div className="seg-group" title="仿真倍速 (Space 暂停)">
          {([0, 1, 2, 4] as const).map((sp) => (
            <button
              key={sp}
              className={`seg-btn mono ${game.speed === sp ? 'active' : ''}`}
              onClick={() => setSpeed(sp)}
            >
              {sp === 0 ? 'Ⅱ' : `${sp}×`}
            </button>
          ))}
        </div>
      </div>
    </header>
  );
};
