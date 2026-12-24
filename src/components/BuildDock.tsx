import { Lock, MousePointer2, Trash2 } from 'lucide-react';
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

export function BuildDock() {
  const game = useGameStore((s) => s.game);
  const dockCategory = useGameStore((s) => s.dockCategory);
  const selectedTool = useGameStore((s) => s.selectedTool);
  const setDockCategory = useGameStore((s) => s.setDockCategory);
  const setTool = useGameStore((s) => s.setTool);

  const entries = DOCK_ENTRIES.filter((e) => e.category === dockCategory);

  return (
    <div className="build-dock-wrap">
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
            return (
              <button
                key={entry.id}
                id={`tool-${entry.id}`}
                className={`tool-card ${isActive ? 'active' : ''}`}
                disabled={!!locked}
                title={
                  locked
                    ? `需要科技：${TECHS[entry.requiredTech!].name}`
                    : entry.description
                }
                onClick={() => setTool(entry.id)}
              >
                <span className="tool-name">
                  {locked ? (
                    <Lock size={11} style={{ color: '#64748B' }} />
                  ) : (
                    <span className="dot" style={{ backgroundColor: entry.accentColor }} />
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
