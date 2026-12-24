import React from 'react';
import {
  DOCK_CATEGORIES,
  DOCK_ENTRIES,
  ITEMS,
  TECHS,
  UPGRADE_COST,
  hasStockpile,
} from '../sim/catalog';
import type { ItemCounts, ItemId } from '../sim/types';
import { useGameStore } from '../store/useGameStore';
import { ItemIcon } from './ItemIcon';

function renderCostBrief(cost: ItemCounts): React.ReactNode {
  const entries = Object.entries(cost).filter(([, v]) => v && v > 0).slice(0, 2) as Array<[ItemId, number]>;
  if (entries.length === 0) return '免费';
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
      {entries.map(([k, v]) => (
        <span key={k} style={{ display: 'inline-flex', alignItems: 'center', gap: 2 }} title={ITEMS[k].name}>
          <ItemIcon item={k} size={12} />
          <span>{v}</span>
        </span>
      ))}
    </span>
  );
}

export const BuildDock: React.FC = () => {
  useGameStore((s) => s.tickVersion);
  const game = useGameStore((s) => s.game);
  const selectedTool = useGameStore((s) => s.selectedTool);
  const activeLayer = useGameStore((s) => s.activeLayer);
  const beltDir = useGameStore((s) => s.beltDir);
  const dockCategory = useGameStore((s) => s.dockCategory);
  const dockCollapsed = useGameStore((s) => s.dockCollapsed);
  const hoveredDockTool = useGameStore((s) => s.hoveredDockTool);

  const setTool = useGameStore((s) => s.setTool);
  const setDockCategory = useGameStore((s) => s.setDockCategory);
  const toggleDockCollapsed = useGameStore((s) => s.toggleDockCollapsed);
  const toggleLayer = useGameStore((s) => s.toggleLayer);
  const rotateBeltDir = useGameStore((s) => s.rotateBeltDir);
  const setHoveredDockTool = useGameStore((s) => s.setHoveredDockTool);

  if (dockCollapsed) {
    return (
      <div className="build-dock-wrap">
        <button className="dock-collapsed-pill" onClick={toggleDockCollapsed}>
          ▲ 展开建造面板 (Tab)
        </button>
      </div>
    );
  }

  const entries = DOCK_ENTRIES.filter((e) => e.category === dockCategory);
  const activeEntry = DOCK_ENTRIES.find((e) => e.id === (hoveredDockTool ?? selectedTool));

  let hintText = '';
  if (selectedTool === 'belt') {
    const dirNames = ['东 →', '东北 ↗', '西北 ↖', '西 ←', '西南 ↙', '东南 ↘'];
    hintText = `传送带模式 (${activeLayer === 1 ? 'L1 高架可跨湖/厂房' : 'L0 地面'}) · 左键按住拖拽自动连续铺带 · 按 R 旋转单格方向 [${dirNames[beltDir]}] · Q/E 切换 L0/L1`;
  } else if (selectedTool === 'upgrade') {
    hintText = '原地升阶 (U)：点击矿机/熔炉/制造台/传送带直接升阶至 Mk.II / Mk.III（不破坏现有连线，需 6 齿轮 + 4 电路板）';
  } else if (selectedTool === 'demolish') {
    hintText = '拆除模式 (X)：点击建筑或传送带 100% 全额返还材料（优先拆除当前层 L0/L1）';
  } else if (activeEntry) {
    const lockNote =
      activeEntry.requiredTech && !game.unlockedTechs.includes(activeEntry.requiredTech)
        ? `【未解锁 · 需科技：${TECHS[activeEntry.requiredTech].name}】 `
        : '';
    hintText = `${lockNote}${activeEntry.label}：${activeEntry.description}`;
  }

  return (
    <div className="build-dock-wrap">
      {hintText && <div className="dock-hint-strip">{hintText}</div>}

      <div className="build-dock">
        <div className="dock-top-row">
          <div className="dock-cats">
            {DOCK_CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                className={`dock-cat-btn ${dockCategory === cat.id ? 'active' : ''}`}
                onClick={() => setDockCategory(cat.id)}
              >
                {cat.label}
              </button>
            ))}
          </div>

          <div className="topbar-group">
            <button
              className={`btn btn-sm ${activeLayer === 1 ? 'btn-primary' : ''}`}
              onClick={toggleLayer}
              title="切换当前建造层 L0 地面 / L1 高架 (Q/E)"
            >
              当前层: {activeLayer === 1 ? 'L1 高架' : 'L0 地面'}
            </button>
            {selectedTool === 'belt' && (
              <button className="btn btn-sm" onClick={rotateBeltDir} title="旋转单格传送带朝向 (R)">
                转向 (R)
              </button>
            )}
            <button
              className={`btn btn-sm ${selectedTool === 'select' ? 'btn-primary' : ''}`}
              onClick={() => setTool('select')}
              title="选择与检查 (Esc)"
            >
              选择
            </button>
            <button
              className={`btn btn-sm ${selectedTool === 'upgrade' ? 'btn-primary' : ''}`}
              onClick={() => setTool(selectedTool === 'upgrade' ? 'select' : 'upgrade')}
              title="原地升阶 Mk.I→III (U)"
              disabled={!hasStockpile(game.stockpile, UPGRADE_COST) && selectedTool !== 'upgrade'}
            >
              升阶 (U)
            </button>
            <button
              className={`btn btn-sm ${selectedTool === 'demolish' ? 'btn-danger' : ''}`}
              onClick={() => setTool(selectedTool === 'demolish' ? 'select' : 'demolish')}
              title="100% 全额返还拆除 (X)"
            >
              拆除 (X)
            </button>
            <button className="btn btn-sm" onClick={toggleDockCollapsed} title="收起建造栏">
              ▼
            </button>
          </div>
        </div>

        <div className="dock-tools-row">
          {entries.map((entry) => {
            const techLocked = Boolean(
              entry.requiredTech && !game.unlockedTechs.includes(entry.requiredTech)
            );
            const affordable = hasStockpile(game.stockpile, entry.cost);
            const isSelected = selectedTool === entry.id;
            return (
              <button
                key={entry.id}
                className={`dock-item ${isSelected ? 'active' : ''}`}
                disabled={techLocked}
                onClick={() => setTool(isSelected ? 'select' : entry.id)}
                onMouseEnter={() => setHoveredDockTool(entry.id)}
                onMouseLeave={() => setHoveredDockTool(null)}
              >
                <div className="dock-item-name">
                  <span className="dock-dot" style={{ background: entry.accentColor }} />
                  <span>{entry.label}</span>
                </div>
                <div
                  className="dock-item-cost mono"
                  style={{ color: techLocked ? 'var(--ink-muted)' : affordable ? undefined : 'var(--accent-danger)' }}
                >
                  {techLocked ? '🔒 待研发' : renderCostBrief(entry.cost)}
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
