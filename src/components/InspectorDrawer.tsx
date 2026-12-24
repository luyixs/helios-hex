import { Crosshair, Flame, Layers, Trash2, X, Zap } from 'lucide-react';
import {
  BUILDINGS,
  ITEMS,
  ITEM_ORDER,
  RECIPES,
  RECIPES_BY_BUILDING,
} from '../sim/catalog';
import type { BuildingStatus, ItemId, LogisticsSlotMode, OverlayMode } from '../sim/types';
import { useGameStore } from '../store/useGameStore';

const STATUS_META: Record<BuildingStatus, { label: string; cls: string }> = {
  active: { label: '运行中', cls: '' },
  idle: { label: '待机', cls: '' },
  no_power: { label: '未通电', cls: 'warn' },
  low_power: { label: '低压降速', cls: 'amber' },
  starved: { label: '缺料等待', cls: 'warn' },
  blocked: { label: '输出已满', cls: 'amber' },
  overheated: { label: '过热降速', cls: 'warn' },
  no_recipe: { label: '未设配方', cls: 'amber' },
};

const SLOT_MODES: Array<{ value: LogisticsSlotMode; label: string }> = [
  { value: 'off', label: '关闭' },
  { value: 'local_supply', label: '本星供应' },
  { value: 'local_demand', label: '本星需求' },
  { value: 'interstellar_supply', label: '星际供应' },
  { value: 'interstellar_demand', label: '星际需求' },
];

export function InspectorDrawer() {
  const game = useGameStore((s) => s.game);
  const selectedHexKey = useGameStore((s) => s.selectedHexKey);
  const overlayMode = useGameStore((s) => s.overlayMode);
  const setOverlayMode = useGameStore((s) => s.setOverlayMode);
  const setSelectedHex = useGameStore((s) => s.setSelectedHex);
  const requestResetCamera = useGameStore((s) => s.requestResetCamera);
  const changeRecipe = useGameStore((s) => s.changeRecipe);
  const updateLogisticsSlot = useGameStore((s) => s.updateLogisticsSlot);
  const flipRayMode = useGameStore((s) => s.flipRayMode);
  const flipDepotUpload = useGameStore((s) => s.flipDepotUpload);
  const deleteRail = useGameStore((s) => s.deleteRail);
  const extractCore = useGameStore((s) => s.extractCore);
  const handleHexClick = useGameStore((s) => s.handleHexClick);
  const setTool = useGameStore((s) => s.setTool);

  const planet = game.planets[game.activePlanetId];
  const tile = selectedHexKey && planet ? planet.tiles[selectedHexKey] : null;
  const building = tile?.buildingId && planet ? planet.buildings[tile.buildingId] : null;
  const attachedRails = building
    ? planet.rails.filter(
        (r) => r.fromBuildingId === building.id || r.toBuildingId === building.id
      )
    : [];

  const overlays: Array<{ id: OverlayMode; label: string; icon: typeof Layers }> = [
    { id: 'standard', label: '标准视图', icon: Layers },
    { id: 'power', label: '电网覆盖', icon: Zap },
    { id: 'thermal', label: '热负荷视图', icon: Flame },
    { id: 'bottleneck', label: '瓶颈高亮', icon: Crosshair },
  ];

  const hasRecipes =
    building &&
    (building.type === 'smelter' ||
      building.type === 'assembler' ||
      building.type === 'chem_plant' ||
      building.type === 'lab');

  return (
    <>
      <div className="right-tools">
        <div className="overlay-stack hud-panel" aria-label="视图叠加层">
          {overlays.map((ov) => {
            const Icon = ov.icon;
            return (
              <button
                key={ov.id}
                id={`overlay-${ov.id}`}
                className={`icon-btn ${overlayMode === ov.id ? 'active' : ''}`}
                title={ov.label}
                onClick={() => setOverlayMode(ov.id)}
              >
                <Icon size={16} />
              </button>
            );
          })}
        </div>

        <div className="overlay-stack hud-panel">
          <button
            id="btn-reset-camera"
            className="icon-btn"
            title="居中视野"
            onClick={requestResetCamera}
          >
            <Crosshair size={15} />
          </button>
        </div>
      </div>

      {building && (
        <aside className="inspector-drawer hud-panel" id="building-inspector">
          <div className="inspector-head">
            <div>
              <h2>{BUILDINGS[building.type].name}</h2>
              <div style={{ display: 'flex', gap: 6, marginTop: 4, alignItems: 'center' }}>
                <span className={`status-tag ${STATUS_META[building.status].cls}`}>
                  {STATUS_META[building.status].label}
                </span>
                <span className="mono" style={{ fontSize: 11, color: '#64748B' }}>
                  [{building.hexKey}]
                </span>
              </div>
            </div>
            <button className="icon-btn" onClick={() => setSelectedHex(null)}>
              <X size={15} />
            </button>
          </div>

          <div style={{ marginTop: 8, fontSize: 11, color: '#94A3B8' }}>
            {BUILDINGS[building.type].description}
          </div>

          {/* Core emergency button */}
          {building.type === 'core' && (
            <div className="inspector-section">
              <button className="action-btn primary" onClick={extractCore}>
                手动应急开采 (+6 铁块, +4 铜块)
              </button>
            </div>
          )}

          {/* Modifiers & Heat */}
          <div className="inspector-section">
            <div className="section-label">协同与效率</div>
            <div className="mod-row">
              <span style={{ color: '#94A3B8' }}>综合速率</span>
              <span className="mono">{Math.round(building.modifiers.speedMult * 100)}%</span>
            </div>
            <div className="mod-row">
              <span style={{ color: '#94A3B8' }}>热负荷</span>
              <span
                className="mono"
                style={{
                  color: building.modifiers.overheated ? '#F87171' : building.modifiers.heat >= 2 ? '#FB923C' : '#94A3B8',
                }}
              >
                {building.modifiers.heat} / 3 {building.modifiers.overheated ? '(过热)' : ''}
              </span>
            </div>
            {building.modifiers.powerSupplyMW > 0 && (
              <div className="mod-row">
                <span style={{ color: '#94A3B8' }}>供电输出</span>
                <span className="mono" style={{ color: '#FBBF24' }}>
                  +{building.modifiers.powerSupplyMW.toFixed(1)} MW
                </span>
              </div>
            )}
            {building.modifiers.details.map((d, i) => (
              <div key={i} className="mod-row">
                <span style={{ color: '#94A3B8' }}>{d.label}</span>
                <span className="mono" style={{ color: d.positive ? '#2DD4BF' : '#F87171' }}>
                  {d.deltaText}
                </span>
              </div>
            ))}
          </div>

          {/* Recipe picker */}
          {hasRecipes && (
            <div className="inspector-section">
              <div className="section-label">配方选择</div>
              <div className="recipe-grid">
                {RECIPES_BY_BUILDING[
                  building.type as 'smelter' | 'assembler' | 'chem_plant' | 'lab'
                ]
                  .filter((rid) => {
                    const req = RECIPES[rid].requiredTech;
                    return !req || game.unlockedTechs.includes(req);
                  })
                  .map((rid) => {
                    const rec = RECIPES[rid];
                    const inText = Object.entries(rec.inputs)
                      .map(([k, v]) => `${ITEMS[k as ItemId].shortName}${v}`)
                      .join('+');
                    return (
                      <button
                        key={rid}
                        id={`recipe-${rid}`}
                        className={`recipe-btn ${building.recipeId === rid ? 'active' : ''}`}
                        onClick={() => changeRecipe(building.id, rid)}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: 5, fontWeight: 600 }}>
                          <span className="dot" style={{ backgroundColor: rec.accentColor }} />
                          {rec.name}
                        </div>
                        <div className="mono" style={{ fontSize: 10, color: '#94A3B8', marginTop: 2 }}>
                          {inText} · {rec.duration}s
                        </div>
                      </button>
                    );
                  })}
              </div>
            </div>
          )}

          {/* Depot Upload toggle */}
          {building.type === 'depot' && (
            <div className="inspector-section">
              <button
                className={`action-btn ${building.uploadToStockpile ? 'primary' : ''}`}
                onClick={() => flipDepotUpload(building.id)}
              >
                {building.uploadToStockpile ? '自动上传全局库存：开启' : '自动上传全局库存：关闭'}
              </button>
            </div>
          )}

          {/* Ray Receiver Mode toggle */}
          {building.type === 'ray_receiver' && (
            <div className="inspector-section">
              <button
                className="action-btn primary"
                onClick={() => flipRayMode(building.id)}
              >
                {building.rayMode === 'power'
                  ? '切换至：临界光子提取模式'
                  : '切换至：电网聚能发电模式'}
              </button>
            </div>
          )}

          {/* Logistics Tower Slots */}
          {building.type === 'logistics_tower' && (
            <div className="inspector-section">
              <div className="section-label">空运槽位配置</div>
              {building.logisticsSlots.map((slot, idx) => (
                <div
                  key={idx}
                  style={{
                    display: 'grid',
                    gridTemplateColumns: '1fr 1fr auto',
                    gap: 4,
                    marginBottom: 6,
                    alignItems: 'center',
                  }}
                >
                  <select
                    className="select-input"
                    value={slot.item ?? ''}
                    onChange={(e) =>
                      updateLogisticsSlot(
                        building.id,
                        idx,
                        e.target.value ? (e.target.value as ItemId) : null,
                        slot.mode
                      )
                    }
                  >
                    <option value="">选择物资</option>
                    {ITEM_ORDER.map((id) => (
                      <option key={id} value={id}>
                        {ITEMS[id].name}
                      </option>
                    ))}
                  </select>
                  <select
                    className="select-input"
                    value={slot.mode}
                    onChange={(e) =>
                      updateLogisticsSlot(
                        building.id,
                        idx,
                        slot.item,
                        e.target.value as LogisticsSlotMode
                      )
                    }
                  >
                    {SLOT_MODES.map((m) => (
                      <option key={m.value} value={m.value}>
                        {m.label}
                      </option>
                    ))}
                  </select>
                  <span className="mono" style={{ fontSize: 10, color: '#94A3B8', minWidth: 28, textAlign: 'right' }}>
                    {Math.floor(slot.buffer)}/{slot.capacity}
                  </span>
                </div>
              ))}
            </div>
          )}

          {/* Buffers readout */}
          {(Object.keys(building.inputBuffer).length > 0 ||
            Object.keys(building.outputBuffer).length > 0 ||
            Object.keys(building.fuelBuffer).length > 0) && (
            <div className="inspector-section">
              <div className="section-label">当前缓存</div>
              {Object.entries(building.inputBuffer)
                .filter(([, v]) => v && v > 0)
                .map(([k, v]) => (
                  <div key={`in_${k}`} className="mod-row">
                    <span style={{ color: '#94A3B8' }}>输入 · {ITEMS[k as ItemId].name}</span>
                    <span className="mono">{Math.floor(v!)}</span>
                  </div>
                ))}
              {Object.entries(building.fuelBuffer)
                .filter(([, v]) => v && v > 0)
                .map(([k, v]) => (
                  <div key={`fl_${k}`} className="mod-row">
                    <span style={{ color: '#FDBA74' }}>燃料 · {ITEMS[k as ItemId].name}</span>
                    <span className="mono">{Math.floor(v!)}</span>
                  </div>
                ))}
              {Object.entries(building.outputBuffer)
                .filter(([, v]) => v && v > 0)
                .map(([k, v]) => (
                  <div key={`out_${k}`} className="mod-row">
                    <span style={{ color: '#7DD3FC' }}>输出 · {ITEMS[k as ItemId].name}</span>
                    <span className="mono">{Math.floor(v!)}</span>
                  </div>
                ))}
            </div>
          )}

          {/* Attached Mag-Rails */}
          {attachedRails.length > 0 && (
            <div className="inspector-section">
              <div className="section-label">连接磁轨 ({attachedRails.length})</div>
              {attachedRails.map((r) => (
                <div key={r.id} className="mod-row" style={{ alignItems: 'center' }}>
                  <span className="mono" style={{ fontSize: 11, color: '#94A3B8' }}>
                    {r.fromHex} → {r.toHex}
                  </span>
                  <button
                    className="icon-btn"
                    style={{ width: 22, height: 22, color: '#F87171' }}
                    onClick={() => deleteRail(r.id)}
                    title="拆除磁轨并返还铁块"
                  >
                    <Trash2 size={12} />
                  </button>
                </div>
              ))}
            </div>
          )}

          {/* Demolish action */}
          {building.type !== 'core' && (
            <div className="inspector-section">
              <button
                id="btn-inspector-demolish"
                className="action-btn danger"
                onClick={() => {
                  setTool('demolish');
                  handleHexClick(building.hexKey);
                  setTool('select');
                }}
              >
                <Trash2 size={13} />
                拆除建筑 (100% 返还建材)
              </button>
            </div>
          )}
        </aside>
      )}
    </>
  );
}
