import { BUILDINGS, ITEMS, RECIPES } from '../sim/catalog';
import { useGameStore } from '../store/useGameStore';

const TERRAIN_INFO: Record<string, { name: string; hint: string; color: string }> = {
  ground: { name: '平地', hint: '可建造任意工业与电力建筑', color: '#94A3B8' },
  water: { name: '水域', hint: '邻格降温 -2 · 化工 +35% · 火电 +25% · 散热塔增强至 -3', color: '#38BDF8' },
  wind: { name: '高风速带', hint: '风力涡轮机发电 +50%（注意避免紧贴风电）', color: '#7DD3FC' },
  solar: { name: '赤道光照带', hint: '太阳能板/弹射器 +60% · 射线接收站 +50%', color: '#FBBF24' },
  rift: { name: '裂谷障碍', hint: '阻断建造与磁轨（科技「共振与重塑」后可地基填平）', color: '#F87171' },
};

export function TileTelemetryPill() {
  const game = useGameStore((s) => s.game);
  const hoveredHexKey = useGameStore((s) => s.hoveredHexKey);
  const planet = game.planets[game.activePlanetId];
  const tile = hoveredHexKey && planet ? planet.tiles[hoveredHexKey] : null;

  if (!tile) {
    return (
      <div className="tile-telemetry-pill hud-panel" id="tile-telemetry-pill">
        <span style={{ color: '#94A3B8' }}>
          左键建造/检查 · 右键秒拆(100%返还) · 相邻自动流转 · <strong style={{ color: '#38BDF8' }}>L</strong> 铺磁轨 · 滚轮缩放
        </span>
      </div>
    );
  }

  const building = tile.buildingId ? planet.buildings[tile.buildingId] : null;
  const terrain = TERRAIN_INFO[tile.terrain];

  return (
    <div className="tile-telemetry-pill hud-panel" id="tile-telemetry-pill">
      <span className="mono" style={{ color: '#64748B', fontSize: 11 }}>
        [{tile.key}]
      </span>
      <span className="telemetry-sep" />
      <span style={{ color: terrain.color, fontWeight: 600 }}>{terrain.name}</span>

      {tile.ore && (
        <>
          <span className="telemetry-sep" />
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontWeight: 600, color: ITEMS[tile.ore].color }}>
            <span className="dot" style={{ backgroundColor: ITEMS[tile.ore].color }} />
            {ITEMS[tile.ore].name}脉
          </span>
        </>
      )}

      {building ? (
        <>
          <span className="telemetry-sep" />
          <span style={{ color: '#F1F5F9', fontWeight: 600 }}>
            {BUILDINGS[building.type].name}
            {building.recipeId ? ` · ${RECIPES[building.recipeId].name}` : ''}
          </span>
          <span className="mono" style={{ color: building.modifiers.overheated ? '#F87171' : '#2DD4BF', fontSize: 11 }}>
            {Math.round(building.modifiers.speedMult * 100)}%
          </span>
        </>
      ) : (
        <>
          <span className="telemetry-sep" />
          <span style={{ color: '#94A3B8' }}>
            {tile.ore ? '放置采矿机开采 · 每紧贴1格同类矿脉 +35%' : terrain.hint}
          </span>
        </>
      )}
    </div>
  );
}
