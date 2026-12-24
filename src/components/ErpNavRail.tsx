import React from 'react';
import type { ItemId } from '../sim/types';
import { useGameStore } from '../store/useGameStore';

export const ErpNavRail: React.FC = () => {
  useGameStore((s) => s.tickVersion);
  const game = useGameStore((s) => s.game);
  const activeDrawer = useGameStore((s) => s.activeDrawer);
  const activeModal = useGameStore((s) => s.activeModal);
  const saveStatus = useGameStore((s) => s.saveStatus);

  const toggleDrawer = useGameStore((s) => s.toggleDrawer);
  const setActiveModal = useGameStore((s) => s.setActiveModal);
  const collapseAllPanels = useGameStore((s) => s.collapseAllPanels);

  const activeOrdersCount = game.orders.filter((o) => o.status === 'active').length;
  const lowStockAlerts = Object.entries(game.safetyThresholds).filter(([item, min]) => {
    if (!min || min <= 0) return false;
    return (game.stockpile[item as ItemId] ?? 0) < min;
  }).length;

  return (
    <aside className="erp-rail" aria-label="ERP 功能模块栏">
      <div className="rail-stack">
        <button
          className={`rail-btn ${activeDrawer === 'orders' ? 'active' : ''}`}
          onClick={() => toggleDrawer('orders')}
          title="ERP 销售订单与工业扇区扩地 (O)"
        >
          <span className="rail-btn-icon">📋</span>
          <span className="rail-btn-label">订单</span>
          {activeOrdersCount > 0 && <span className="rail-badge info">{activeOrdersCount}</span>}
        </button>

        <button
          className={`rail-btn ${activeDrawer === 'wms' ? 'active' : ''}`}
          onClick={() => toggleDrawer('wms')}
          title="WMS 仓储库存、安全警戒与产耗速率 (W)"
        >
          <span className="rail-btn-icon">📦</span>
          <span className="rail-btn-label">仓储</span>
          {lowStockAlerts > 0 && <span className="rail-badge">{lowStockAlerts}</span>}
        </button>

        <button
          className={`rail-btn ${activeDrawer === 'bom' ? 'active' : ''}`}
          onClick={() => toggleDrawer('bom')}
          title="BOM 配方清单与多级产线计算器 (F)"
        >
          <span className="rail-btn-icon">🌳</span>
          <span className="rail-btn-label">配方</span>
        </button>

        <button
          className={`rail-btn ${activeModal === 'tech' ? 'active' : ''}`}
          onClick={() => setActiveModal(activeModal === 'tech' ? 'none' : 'tech')}
          title="科研矩阵与科技树 (T)"
        >
          <span className="rail-btn-icon">🔬</span>
          <span className="rail-btn-label">科研</span>
        </button>

        <button
          className={`rail-btn ${activeModal === 'dyson' ? 'active' : ''}`}
          onClick={() => setActiveModal(activeModal === 'dyson' ? 'none' : 'dyson')}
          title="戴森球轨道遥测与建设进度"
        >
          <span className="rail-btn-icon">☀️</span>
          <span className="rail-btn-label">戴森</span>
        </button>

        <button
          className={`rail-btn ${activeModal === 'challenges' ? 'active' : ''}`}
          onClick={() => setActiveModal(activeModal === 'challenges' ? 'none' : 'challenges')}
          title="立体布线与高密度挑战关卡"
        >
          <span className="rail-btn-icon">🏆</span>
          <span className="rail-btn-label">挑战</span>
        </button>

        <button
          className={`rail-btn ${activeDrawer === 'storage' ? 'active' : ''}`}
          onClick={() => toggleDrawer('storage')}
          title="无感本地存储、存档码与 GitHub Gist 云同步"
        >
          <span className="rail-btn-icon">💾</span>
          <span className="rail-btn-label">存档</span>
          {saveStatus === 'conflict' && <span className="rail-badge">!</span>}
        </button>
      </div>

      <div className="rail-stack">
        <button
          className="rail-btn"
          onClick={collapseAllPanels}
          title="收起/展开全部侧栏与底座 (Tab)"
        >
          <span className="rail-btn-icon">◫</span>
          <span className="rail-btn-label">收起</span>
        </button>

        <button
          className={`rail-btn ${activeModal === 'help' ? 'active' : ''}`}
          onClick={() => setActiveModal(activeModal === 'help' ? 'none' : 'help')}
          title="快捷键与立体布线指南 (?)"
        >
          <span className="rail-btn-icon">?</span>
          <span className="rail-btn-label">指南</span>
        </button>
      </div>
    </aside>
  );
};
