import React, { useMemo, useState } from 'react';
import {
  BUILDINGS,
  ITEMS,
  buildBomTree,
  getRecipesUsingItem,
  type BomNode,
} from '../sim/catalog';
import type { ItemId } from '../sim/types';
import { useGameStore } from '../store/useGameStore';
import { ItemIcon } from './ItemIcon';

const CRAFTABLE_ITEMS = Object.values(ITEMS).filter((it) => it.category !== 'ore');

const BomTreeBranch: React.FC<{
  node: BomNode;
  onSelect: (item: ItemId) => void;
  onLocate: (item: ItemId) => void;
  highlightItem: ItemId | null;
}> = ({ node, onSelect, onLocate, highlightItem }) => {
  const def = ITEMS[node.item];
  const isHighlighted = highlightItem === node.item;
  const bldName = node.recipe ? BUILDINGS[node.recipe.building].shortName : '采矿机';

  return (
    <div className="bom-node">
      <div
        className="bom-row"
        style={{
          borderColor: isHighlighted ? 'var(--accent-primary)' : undefined,
          background: isHighlighted ? 'var(--accent-primary-soft)' : undefined,
        }}
      >
        <button
          style={{
            border: 'none',
            background: 'transparent',
            padding: 0,
            cursor: 'pointer',
            display: 'inline-flex',
            alignItems: 'center',
            gap: 6,
            fontWeight: 600,
          }}
          onClick={() => onSelect(node.item)}
        >
          <ItemIcon item={node.item} size={17} />
          <span>{def.name}</span>
        </button>

        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <span className="mono" style={{ fontSize: 11, color: 'var(--ink-secondary)' }}>
            {node.ratePerMin.toFixed(1)}/m
          </span>
          <span className="badge badge-slate mono">
            {node.machinesNeeded.toFixed(1)}×{bldName}
          </span>
          <button
            className="btn btn-sm"
            style={{ padding: '2px 5px', fontSize: 10 }}
            onClick={() => onLocate(node.item)}
            title="在地图高亮产线"
          >
            定位
          </button>
        </div>
      </div>

      {node.children.length > 0 && (
        <div className="bom-children">
          {node.children.map((ch, idx) => (
            <BomTreeBranch
              key={`${ch.item}_${idx}`}
              node={ch}
              onSelect={onSelect}
              onLocate={onLocate}
              highlightItem={highlightItem}
            />
          ))}
        </div>
      )}
    </div>
  );
};

export const BomDrawer: React.FC = () => {
  const bomHighlightItem = useGameStore((s) => s.bomHighlightItem);
  const setBomHighlightItem = useGameStore((s) => s.setBomHighlightItem);
  const setActiveDrawer = useGameStore((s) => s.setActiveDrawer);
  const openErpModule = useGameStore((s) => s.openErpModule);

  const [search, setSearch] = useState('');
  const [selectedItem, setSelectedItem] = useState<ItemId>('circuit');
  const [targetRate, setTargetRate] = useState<number>(30);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return CRAFTABLE_ITEMS;
    return Object.values(ITEMS).filter(
      (it) => it.name.toLowerCase().includes(q) || it.id.toLowerCase().includes(q)
    );
  }, [search]);

  const tree = useMemo(
    () => buildBomTree(selectedItem, Math.max(1, targetRate)),
    [selectedItem, targetRate]
  );

  const usedIn = useMemo(() => getRecipesUsingItem(selectedItem), [selectedItem]);

  return (
    <section className="erp-drawer" aria-label="BOM 配方清单与产线计算器">
      <div className="drawer-header">
        <div className="drawer-title">
          <span>🌳 BOM 配方与计算器</span>
        </div>
        <div style={{ display: 'flex', gap: 5 }}>
          <button
            className="btn btn-sm btn-primary"
            onClick={() => openErpModule('bom')}
          >
            全屏库
          </button>
          <button className="icon-btn" onClick={() => setActiveDrawer('none')} title="收起抽屉">
            ✕
          </button>
        </div>
      </div>

      <div className="drawer-body">
        <input
          className="erp-input"
          placeholder="检索成品或原料配方（如 电路板、齿轮、太阳帆）..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, maxHeight: 118, overflowY: 'auto' }}>
          {filtered.map((it) => (
            <button
              key={it.id}
              className={`btn btn-sm ${selectedItem === it.id ? 'btn-primary' : ''}`}
              onClick={() => setSelectedItem(it.id)}
            >
              <ItemIcon item={it.id} size={14} />
              <span>{it.shortName}</span>
            </button>
          ))}
        </div>

        <div className="erp-card">
          <div className="erp-card-head">
            <span className="erp-card-title" style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <ItemIcon item={selectedItem} size={18} />
              {ITEMS[selectedItem].name} · 多级 BOM 拆解
            </span>
            {bomHighlightItem && (
              <button className="btn btn-sm" onClick={() => setBomHighlightItem(null)}>
                清除高亮
              </button>
            )}
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span className="erp-card-sub">目标产率：</span>
            <input
              type="number"
              min={1}
              max={600}
              step={10}
              className="erp-input mono"
              style={{ width: 76 }}
              value={targetRate}
              onChange={(e) => setTargetRate(Math.max(1, Number(e.target.value) || 1))}
            />
            <span className="erp-card-sub">件 / 分钟 (按 Mk.I 基准算)</span>
          </div>

          <BomTreeBranch
            node={tree}
            onSelect={setSelectedItem}
            onLocate={setBomHighlightItem}
            highlightItem={bomHighlightItem}
          />
        </div>

        <div className="erp-card">
          <div className="erp-card-title">下游用途反查 ({usedIn.length})</div>
          {usedIn.length === 0 ? (
            <div className="erp-card-sub">终极成品 / 戴森载荷或科研矩阵，无进一步合成下游。</div>
          ) : (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
              {usedIn.map((r) => {
                const outItem = Object.keys(r.outputs)[0] as ItemId | undefined;
                return (
                  <button
                    key={r.id}
                    className="btn btn-sm"
                    onClick={() => outItem && setSelectedItem(outItem)}
                  >
                    {outItem && <ItemIcon item={outItem} size={14} />}
                    <span>→ {r.name}</span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
