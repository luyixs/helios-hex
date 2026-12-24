import React from 'react';
import { TECHS } from '../sim/catalog';
import { useGameStore } from '../store/useGameStore';

export const TopTelemetryBar: React.FC = () => {
  useGameStore((s) => s.tickVersion);
  const game = useGameStore((s) => s.game);
  const workspacePage = useGameStore((s) => s.workspacePage);
  const viewMode = useGameStore((s) => s.viewMode);
  const activeLayer = useGameStore((s) => s.activeLayer);
  const themeMode = useGameStore((s) => s.themeMode);
  const saveStatus = useGameStore((s) => s.saveStatus);
  const muted = useGameStore((s) => s.muted);

  const setWorkspacePage = useGameStore((s) => s.setWorkspacePage);
  const changePlanet = useGameStore((s) => s.changePlanet);
  const setViewMode = useGameStore((s) => s.setViewMode);
  const setActiveLayer = useGameStore((s) => s.setActiveLayer);
  const toggleThemeMode = useGameStore((s) => s.toggleThemeMode);
  const toggleMute = useGameStore((s) => s.toggleMute);
  const setSpeed = useGameStore((s) => s.setSpeed);
  const toggleDrawer = useGameStore((s) => s.toggleDrawer);
  const openErpModule = useGameStore((s) => s.openErpModule);
  const setActiveModal = useGameStore((s) => s.setActiveModal);

  const planet = game.planets[game.activePlanetId];
  const power = planet?.power;
  const lowPower = power && power.demandMW > 0 && power.ratio < 0.99;
  const activeOrders = game.orders.filter((o) => o.status === 'active').length;
  const openIncidents = game.incidents?.length ?? 0;
  const urgentRush = game.orders.find(
    (o) => o.status === 'active' && o.timeRemainingSec !== null && o.timeRemainingSec < 60
  );

  const activeTech = game.activeTechId ? TECHS[game.activeTechId] : null;
  const planetsList = Object.values(game.planets);

  const saveLabel =
    saveStatus === 'saving'
      ? '同步'
      : saveStatus === 'conflict'
        ? '锁冲突'
        : saveStatus === 'error'
          ? '异常'
          : '已存';

  return (
    <header className="erp-topbar">
      {/* Left: Brand + Page Switch (Shop Floor vs ERP/MES) + Planet + 2D/2.5D + L0/L1 */}
      <div className="topbar-group">
        <div className="brand-mark">
          <div className="brand-logo-hex">H</div>
          <div className="brand-title">星环智造</div>
        </div>

        <div className="seg-group" title="切换 工厂拓扑车间 / 独立 ERP·MES 指挥中心 (快捷键 M)">
          <button
            className={`seg-btn ${workspacePage === 'factory' ? 'active' : ''}`}
            onClick={() => setWorkspacePage('factory')}
          >
            🏭 车间
          </button>
          <button
            className={`seg-btn layer1 ${workspacePage === 'erp' ? 'active' : ''}`}
            onClick={() => setWorkspacePage('erp')}
          >
            🖥️ ERP/MES{openIncidents > 0 ? ` · ${openIncidents}` : ''}
          </button>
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
                {p.name.slice(0, 2)}
                {!p.unlocked ? '🔒' : ''}
              </button>
            ))}
          </div>
        ) : (
          <span className="badge badge-blue">挑战</span>
        )}

        {workspacePage === 'factory' && (
          <>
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
                L0
              </button>
              <button
                className={`seg-btn layer1 ${activeLayer === 1 ? 'active' : ''}`}
                onClick={() => setActiveLayer(1)}
              >
                L1高架
              </button>
            </div>
          </>
        )}
      </div>

      {/* Center: Compact Unique ERP / Grid / Dyson / Tech Telemetry */}
      <div className="topbar-group">
        <button
          className={`kpi-chip ${urgentRush ? 'warn' : ''}`}
          onClick={() =>
            workspacePage === 'erp' ? openErpModule('orders') : toggleDrawer('orders')
          }
          title="查看 ERP 信用点与客户订单"
        >
          <span className="kpi-val mono">{Math.floor(game.credits)} CR</span>
          <span className="badge badge-blue">{activeOrders}单</span>
        </button>

        {power && (
          <button
            className={`kpi-chip ${lowPower ? 'alert' : ''}`}
            onClick={() => (workspacePage === 'erp' ? openErpModule('overview') : toggleDrawer('wms'))}
            title="当前星球电网供需 (MW)"
          >
            <span className="kpi-label">电</span>
            <span className="kpi-val mono">
              {Math.round(power.generationMW)}/{Math.round(power.demandMW)}MW
            </span>
          </button>
        )}

        <button
          className="kpi-chip"
          onClick={() => setActiveModal('dyson')}
          title="打开戴森球轨道遥测与发射总览"
        >
          <span className="kpi-label">戴森</span>
          <span className="kpi-val mono">{Math.round(game.dyson.totalPowerMW)}MW</span>
        </button>

        <button
          className="kpi-chip"
          onClick={() => setActiveModal('tech')}
          title={`当前科研：${activeTech ? activeTech.name : '待选择'}`}
        >
          <span className="kpi-label">研</span>
          <span
            className="kpi-val"
            style={{ maxWidth: 92, overflow: 'hidden', textOverflow: 'ellipsis' }}
          >
            {activeTech ? activeTech.name : '待选'}
          </span>
        </button>
      </div>

      {/* Right: Seamless Save Dot + Theme + Mute + Sim Speed */}
      <div className="topbar-group">
        <button
          className="save-pill"
          onClick={() => {
            if (workspacePage === 'erp') setWorkspacePage('factory');
            toggleDrawer('storage');
          }}
          title="无感存储状态（IndexedDB 实时防抖）与 GitHub Gist 云同步"
        >
          <span className={`save-dot ${saveStatus}`} />
          <span>{saveLabel}</span>
        </button>

        <button
          className="icon-btn"
          onClick={toggleThemeMode}
          title={themeMode === 'light' ? '切换深色主题' : '切换浅色 ERP 主题'}
        >
          {themeMode === 'light' ? '🌙' : '☀️'}
        </button>

        <button
          className="icon-btn"
          onClick={toggleMute}
          title={muted ? '开启音效' : '静音'}
        >
          {muted ? '🔇' : '🔊'}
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
