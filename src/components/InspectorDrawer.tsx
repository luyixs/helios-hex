import React from 'react';
import {
  BUILDINGS,
  ITEMS,
  RECIPES,
  RECIPES_BY_BUILDING,
  UPGRADE_COST,
  hasStockpile,
} from '../sim/catalog';
import type { ItemId, LogisticsSlotMode } from '../sim/types';
import { useGameStore } from '../store/useGameStore';

const ALL_ITEMS = Object.values(ITEMS);

const STATUS_MAP: Record<string, { label: string; cls: string }> = {
  active: { label: '运行中', cls: 'badge-green' },
  idle: { label: '待机', cls: 'badge-slate' },
  no_power: { label: '未通电', cls: 'badge-red' },
  low_power: { label: '低电量降速', cls: 'badge-amber' },
  starved: { label: '缺料', cls: 'badge-amber' },
  blocked: { label: '输出堵塞', cls: 'badge-amber' },
  overheated: { label: '过热降速', cls: 'badge-red' },
  no_recipe: { label: '未选配方', cls: 'badge-slate' },
};

export const InspectorDrawer: React.FC = () => {
  useGameStore((s) => s.tickVersion);
  const game = useGameStore((s) => s.game);
  const activeLayer = useGameStore((s) => s.activeLayer);
  const selectedHexKey = useGameStore((s) => s.selectedHexKey);
  const selectedSectorId = useGameStore((s) => s.selectedSectorId);

  const setSelectedHex = useGameStore((s) => s.setSelectedHex);
  const setSelectedSector = useGameStore((s) => s.setSelectedSector);
  const upgradeAtHex = useGameStore((s) => s.upgradeAtHex);
  const changeRecipe = useGameStore((s) => s.changeRecipe);
  const flipLiftDir = useGameStore((s) => s.flipLiftDir);
  const setSplitterFilter = useGameStore((s) => s.setSplitterFilter);
  const updateLogisticsSlot = useGameStore((s) => s.updateLogisticsSlot);
  const flipRayMode = useGameStore((s) => s.flipRayMode);
  const flipDepotUpload = useGameStore((s) => s.flipDepotUpload);
  const unlockSectorById = useGameStore((s) => s.unlockSectorById);
  const handleHexRightClick = useGameStore((s) => s.handleHexRightClick);

  const planet = game.planets[game.activePlanetId];
  if (!planet) return null;

  // Case 1: Locked Sector Unlock Inspector
  if (selectedSectorId && planet.sectors[selectedSectorId]) {
    const sec = planet.sectors[selectedSectorId];
    const canAfford = game.credits >= sec.unlockCostCR;
    return (
      <aside className="inspector-panel">
        <div className="drawer-header">
          <div className="drawer-title">🗺️ {sec.name}</div>
          <button className="icon-btn" onClick={() => setSelectedSector(null)}>
            ✕
          </button>
        </div>
        <div className="inspector-body">
          <div className="erp-card-sub">{sec.subtitle}</div>
          <div className="erp-card">
            <div className="erp-card-head">
              <span>划拨费用</span>
              <strong className="mono">{sec.unlockCostCR} CR</strong>
            </div>
            <div className="erp-card-head">
              <span>当前账户余额</span>
              <strong className="mono">{Math.floor(game.credits)} CR</strong>
            </div>
          </div>
          <button
            className="btn btn-primary"
            disabled={!canAfford}
            onClick={() => unlockSectorById(sec.id)}
          >
            {canAfford ? `支付 ${sec.unlockCostCR} CR 解锁该扇区` : `信用点不足（交付 ERP 订单获取 CR）`}
          </button>
        </div>
      </aside>
    );
  }

  if (!selectedHexKey) return null;
  const tile = planet.tiles[selectedHexKey];
  if (!tile) return null;

  // Pick building on activeLayer first, fallback to other layer or belt
  const bId =
    activeLayer === 1
      ? tile.upperBuildingId ?? tile.buildingId
      : tile.buildingId ?? tile.upperBuildingId;
  const b = bId ? planet.buildings[bId] : null;
  const belt = (activeLayer === 1 ? planet.beltsL1[selectedHexKey] : planet.beltsL0[selectedHexKey])
    ?? planet.beltsL1[selectedHexKey]
    ?? planet.beltsL0[selectedHexKey];

  if (!b && !belt) return null;

  // Case 2: Belt Inspector
  if (!b && belt) {
    return (
      <aside className="inspector-panel">
        <div className="drawer-header">
          <div className="drawer-title">
            {belt.layer === 1 ? 'L1 高架传送带' : 'L0 地面传送带'} Mk.{belt.tier}
          </div>
          <button className="icon-btn" onClick={() => setSelectedHex(null)}>
            ✕
          </button>
        </div>
        <div className="inspector-body">
          <div className="erp-card">
            <div className="erp-card-head">
              <span>坐标 / 层级</span>
              <span className="mono">
                ({tile.q},{tile.r}) · L{belt.layer}
              </span>
            </div>
            <div className="erp-card-head">
              <span>当前在途物料</span>
              <span>{belt.lastItem ? ITEMS[belt.lastItem].name : '空载'}</span>
            </div>
          </div>
          <div style={{ display: 'flex', gap: 6 }}>
            {belt.tier < 3 && (
              <button
                className="btn btn-primary"
                style={{ flex: 1 }}
                disabled={!hasStockpile(game.stockpile, UPGRADE_COST)}
                onClick={() => upgradeAtHex(selectedHexKey, belt.layer)}
              >
                升阶至 Mk.{belt.tier + 1} (6齿4板)
              </button>
            )}
            <button
              className="btn btn-danger"
              onClick={() => handleHexRightClick(selectedHexKey)}
            >
              拆除
            </button>
          </div>
        </div>
      </aside>
    );
  }

  if (!b) return null;
  const def = BUILDINGS[b.type];
  const stBadge = STATUS_MAP[b.status] ?? { label: b.status, cls: 'badge-slate' };
  const recipes =
    b.type in RECIPES_BY_BUILDING
      ? RECIPES_BY_BUILDING[b.type as keyof typeof RECIPES_BY_BUILDING]
      : [];
  const maxTier = def.upgradableMaxTier ?? 1;

  return (
    <aside className="inspector-panel">
      <div className="drawer-header">
        <div className="drawer-title">
          <span>{def.name}</span>
          <span className="badge badge-blue mono">Mk.{b.tier}</span>
        </div>
        <button className="icon-btn" onClick={() => setSelectedHex(null)}>
          ✕
        </button>
      </div>

      <div className="inspector-body">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span className={`badge ${stBadge.cls}`}>{stBadge.label}</span>
          <span className="mono erp-card-sub">
            ({tile.q},{tile.r}) · 速度 ×{b.modifiers.speedMult.toFixed(2)} · 良率{' '}
            {Math.round(b.modifiers.qualityScore * 100)}%
          </span>
        </div>

        {/* Modifiers breakdown */}
        {b.modifiers.details.length > 0 && (
          <div className="erp-card" style={{ gap: 4 }}>
            {b.modifiers.details.map((d, i) => (
              <div key={i} className="erp-card-head" style={{ fontSize: 11.5 }}>
                <span>{d.label}</span>
                <span
                  className="mono"
                  style={{
                    fontWeight: 700,
                    color: d.positive ? 'var(--accent-success)' : 'var(--accent-danger)',
                  }}
                >
                  {d.deltaText}
                </span>
              </div>
            ))}
          </div>
        )}

        {/* Vertical Lift Up/Down Toggle */}
        {b.type === 'vertical_lift' && (
          <div className="erp-card">
            <div className="erp-card-head">
              <span className="erp-card-title">垂直输送方向</span>
              <span className="badge badge-blue">
                {b.liftDirection === 'up' ? 'L0 → L1 升至高架' : 'L1 → L0 降至地面'}
              </span>
            </div>
            <button className="btn btn-primary btn-sm" onClick={() => flipLiftDir(b.id)}>
              切换升降方向 (上/下)
            </button>
          </div>
        )}

        {/* Splitter Filter */}
        {b.type === 'splitter' && (
          <div className="erp-card">
            <span className="erp-card-title">分流器过滤物料</span>
            <select
              className="erp-select"
              value={b.filterItem ?? ''}
              onChange={(e) => setSplitterFilter(b.id, (e.target.value || null) as ItemId | null)}
            >
              <option value="">均衡分流（无过滤）</option>
              {ALL_ITEMS.map((it) => (
                <option key={it.id} value={it.id}>
                  仅过滤：{it.name}
                </option>
              ))}
            </select>
          </div>
        )}

        {/* Recipe Selector (Smelter / Assembler / Flex Cell / Chem Plant / Lab) */}
        {recipes.length > 0 && (
          <div className="erp-card">
            <span className="erp-card-title">
              生产配方{b.type === 'flex_cell' ? '（柔性零损耗切换）' : ''}
            </span>
            <select
              className="erp-select"
              value={b.recipeId ?? ''}
              onChange={(e) => changeRecipe(b.id, e.target.value as keyof typeof RECIPES)}
            >
              {recipes.map((rid) => {
                const r = RECIPES[rid];
                const locked = r.requiredTech && !game.unlockedTechs.includes(r.requiredTech);
                return (
                  <option key={rid} value={rid} disabled={Boolean(locked)}>
                    {r.name} {locked ? '(待研发)' : ''}
                  </option>
                );
              })}
            </select>
          </div>
        )}

        {/* Depot auto-upload toggle */}
        {b.type === 'depot' && (
          <button className="btn btn-sm" onClick={() => flipDepotUpload(b.id)}>
            WMS 自动并入全局库存：{b.uploadToStockpile ? '已开启' : '仅本地缓冲'}
          </button>
        )}

        {/* Ray Receiver mode */}
        {b.type === 'ray_receiver' && (
          <button className="btn btn-sm btn-primary" onClick={() => flipRayMode(b.id)}>
            工作模式：{b.rayMode === 'power' ? '戴森并网发电' : '临界光子收集'}（点击切换）
          </button>
        )}

        {/* Logistics Tower Slots */}
        {b.type === 'logistics_tower' && (
          <div className="erp-card">
            <span className="erp-card-title">星际物流供需槽位</span>
            {b.logisticsSlots.map((slot, idx) => (
              <div key={idx} style={{ display: 'flex', gap: 4 }}>
                <select
                  className="erp-select"
                  style={{ flex: 1, fontSize: 11 }}
                  value={slot.item ?? ''}
                  onChange={(e) =>
                    updateLogisticsSlot(b.id, idx, (e.target.value || null) as ItemId | null, slot.mode)
                  }
                >
                  <option value="">空槽位</option>
                  {ALL_ITEMS.map((it) => (
                    <option key={it.id} value={it.id}>
                      {it.shortName}
                    </option>
                  ))}
                </select>
                <select
                  className="erp-select"
                  style={{ flex: 1, fontSize: 11 }}
                  value={slot.mode}
                  onChange={(e) =>
                    updateLogisticsSlot(b.id, idx, slot.item, e.target.value as LogisticsSlotMode)
                  }
                >
                  <option value="off">关闭</option>
                  <option value="local_supply">本星供应</option>
                  <option value="local_demand">本星需求</option>
                  <option value="interstellar_supply">跨星供应</option>
                  <option value="interstellar_demand">跨星需求</option>
                </select>
              </div>
            ))}
          </div>
        )}

        {/* Actions: Upgrade Mk.I->III & Demolish */}
        <div style={{ display: 'flex', gap: 6 }}>
          {b.tier < maxTier && (
            <button
              className="btn btn-primary"
              style={{ flex: 1 }}
              disabled={!hasStockpile(game.stockpile, UPGRADE_COST)}
              onClick={() => upgradeAtHex(selectedHexKey, b.layer)}
            >
              升阶 Mk.{b.tier + 1} (6齿4板)
            </button>
          )}
          {b.type !== 'core' && (
            <button
              className="btn btn-danger"
              onClick={() => handleHexRightClick(selectedHexKey)}
            >
              拆除 (100%返还)
            </button>
          )}
        </div>
      </div>
    </aside>
  );
};
