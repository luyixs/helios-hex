import React from 'react';
import { BUILDINGS, ITEMS } from '../sim/catalog';
import type { TerrainType } from '../sim/types';
import { useGameStore } from '../store/useGameStore';
import { ItemIcon } from './ItemIcon';

const TERRAIN_LABEL: Record<TerrainType, string> = {
  ground: '平地',
  water: '水域（冷却/可架 L1）',
  wind: '高风带 (+60%)',
  solar: '强光带 (+60%)',
  rift: '地热裂谷',
};

export const TileTelemetryPill: React.FC = () => {
  useGameStore((s) => s.tickVersion);
  const game = useGameStore((s) => s.game);
  const hoveredHexKey = useGameStore((s) => s.hoveredHexKey);
  const activeLayer = useGameStore((s) => s.activeLayer);

  if (!hoveredHexKey) return null;
  const planet = game.planets[game.activePlanetId];
  const tile = planet?.tiles[hoveredHexKey];
  if (!tile) return null;

  const sec = planet.sectors[tile.sectorId];
  const b0 = tile.buildingId ? planet.buildings[tile.buildingId] : null;
  const b1 = tile.upperBuildingId ? planet.buildings[tile.upperBuildingId] : null;
  const belt0 = planet.beltsL0[hoveredHexKey];
  const belt1 = planet.beltsL1[hoveredHexKey];

  return (
    <div className="tile-pill">
      <span className="mono">({tile.q},{tile.r})</span>
      <span>{TERRAIN_LABEL[tile.terrain]}</span>
      {tile.ore && (
        <span className="badge badge-blue" style={{ gap: 4 }}>
          <ItemIcon item={tile.ore} size={14} />
          {ITEMS[tile.ore].name}
        </span>
      )}
      {sec && !sec.unlocked && (
        <span className="badge badge-amber">未解锁 · {sec.name} ({sec.unlockCostCR} CR)</span>
      )}
      {b0 && <span className="badge badge-slate">L0: {BUILDINGS[b0.type].shortName} Mk.{b0.tier}</span>}
      {belt0 && <span className="badge badge-slate">L0 传送带 Mk.{belt0.tier}</span>}
      {b1 && <span className="badge badge-blue">L1: {BUILDINGS[b1.type].shortName}</span>}
      {belt1 && <span className="badge badge-blue">L1 高架带 Mk.{belt1.tier}</span>}
      <span className="mono" style={{ opacity: 0.7 }}>
        层:{activeLayer === 1 ? 'L1' : 'L0'}
      </span>
    </div>
  );
};
