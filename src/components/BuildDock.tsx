import {
  Box,
  Cpu,
  Flame,
  FlaskConical,
  GitFork,
  Hammer,
  Layers,
  Lock,
  MousePointer2,
  Orbit,
  Pickaxe,
  Radio,
  Rocket,
  Snowflake,
  Sun,
  Trash2,
  Waypoints,
  Wind,
  Zap,
} from 'lucide-react';
import {
  DOCK_CATEGORIES,
  DOCK_ENTRIES,
  ITEMS,
  TECHS,
  hasStockpile,
} from '../sim/catalog';
import type { ItemId } from '../sim/types';
import { useGameStore } from '../store/useGameStore';

function formatCostShort(cost: Partial<Record<ItemId, number>>): string {
  return Object.entries(cost)
    .filter(([, q]) => q && q > 0)
    .map(([k, q]) => `${ITEMS[k as ItemId].shortName}${q}`)
    .join(' ');
}

const TOOL_ICONS: Record<string, typeof Box> = {
  miner: Pickaxe,
  depot: Box,
  foundation: Layers,
  wind_turbine: Wind,
  thermal_gen: Flame,
  solar_panel: Sun,
  power_pylon: Zap,
  radiator: Snowflake,
  smelter: Flame,
  assembler: Hammer,
  chem_plant: FlaskConical,
  beacon: Radio,
  rail: Waypoints,
  junction: GitFork,
  logistics_tower: Orbit,
  lab: Cpu,
  rail_ejector: Orbit,
  rocket_silo: Rocket,
  ray_receiver: Sun,
};

export function BuildDock() {
  const game = useGameStore((s) => s.game);
  const dockCategory = useGameStore((s) => s.dockCategory);
  const selectedTool = useGameStore((s) => s.selectedTool);
  const hoveredDockTool = useGameStore((s) => s.hoveredDockTool);
  const setDockCategory = useGameStore((s) => s.setDockCategory);
  const setTool = useGameStore((s) => s.setTool);
  const setHoveredDockTool = useGameStore((s) => s.setHoveredDockTool);

  const entries = DOCK_ENTRIES.filter((e) => e.category === dockCategory);
  const activeHintEntry = DOCK_ENTRIES.find(
    (e) => e.id === (hoveredDockTool ?? (selectedTool !== 'select' && selectedTool !== 'demolish' ? selectedTool : null))
  );

  return (
    <div className="build-dock-wrap">
      {activeHintEntry && (
        <div className="dock-hint-strip hud-panel">
          <span style={{ fontWeight: 600, color: activeHintEntry.accentColor }}>
            {activeHintEntry.label}
          </span>
          <span className="telemetry-sep" />
          <span style={{ color: '#CBD5E1' }}>
            {activeHintEntry.requiredTech && !game.unlockedTechs.includes(activeHintEntry.requiredTech)
              ? `需要科技「${TECHS[activeHintEntry.requiredTech].name}」解锁 · ${activeHintEntry.description}`
              : activeHintEntry.description}
          </span>
        </div>
      )}

      <div className="build-dock hud-panel">
        <div className="dock-cats">
          <div className="dock-cat-tabs" role="tablist" aria-label="建造分类">
            {DOCK_CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                id={`dock-cat-${cat.id}`}
                className={`dock-cat-btn ${dockCategory === cat.id ? 'active' : ''}`}
                onClick={() => setDockCategory(cat.id)}
              >
                <span className="mono" style={{ opacity: 0.65, marginRight: 4 }}>
                  {cat.key}
                </span>
                {cat.label}
              </button>
            ))}
          </div>

          <div className="dock-util-row">
            <button
              id="tool-select"
              className={`pill-btn ${selectedTool === 'select' ? 'active' : ''}`}
              style={{ height: 24, padding: '0 8px', fontSize: 11 }}
              onClick={() => setTool('select')}
              title="选择与检查 (Esc)"
            >
              <MousePointer2 size={12} />
              选择
            </button>
            <button
              id="tool-demolish"
              className={`pill-btn ${selectedTool === 'demolish' ? 'active' : ''}`}
              style={{
                height: 24,
                padding: '0 8px',
                fontSize: 11,
                color: selectedTool === 'demolish' ? '#FECACA' : undefined,
              }}
              onClick={() => setTool('demolish')}
              title="拆除并 100% 返还 (X / 右键)"
            >
              <Trash2 size={12} />
              拆除
            </button>
          </div>
        </div>

        <div className="dock-tools-row">
          {entries.map((entry) => {
            const locked =
              entry.requiredTech && !game.unlockedTechs.includes(entry.requiredTech);
            const affordable = hasStockpile(game.stockpile, entry.cost);
            const isActive = selectedTool === entry.id;
            const Icon = TOOL_ICONS[entry.id] ?? Box;
            return (
              <button
                key={entry.id}
                id={`tool-${entry.id}`}
                className={`tool-card ${isActive ? 'active' : ''}`}
                disabled={!!locked}
                onMouseEnter={() => setHoveredDockTool(entry.id)}
                onMouseLeave={() => setHoveredDockTool(null)}
                onClick={() => setTool(entry.id)}
              >
                <span className="tool-name">
                  {locked ? (
                    <Lock size={12} style={{ color: '#64748B' }} />
                  ) : (
                    <Icon size={13} style={{ color: entry.accentColor, flexShrink: 0 }} />
                  )}
                  {entry.label}
                </span>
                <span className={`tool-cost ${!locked && !affordable ? 'missing' : ''}`}>
                  {locked ? '未解锁' : formatCostShort(entry.cost)}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
