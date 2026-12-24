import { useEffect } from 'react';
import { HexCanvas } from './canvas/HexCanvas';
import { BuildDock } from './components/BuildDock';
import { ChallengeModal } from './components/ChallengeModal';
import { DysonModal } from './components/DysonModal';
import { HelpModal } from './components/HelpModal';
import { InspectorDrawer } from './components/InspectorDrawer';
import { MissionStockpileHUD } from './components/MissionStockpileHUD';
import { OfflineModal } from './components/OfflineModal';
import { SaveModal } from './components/SaveModal';
import { StatsModal } from './components/StatsModal';
import { TechTreeModal } from './components/TechTreeModal';
import { TileTelemetryPill } from './components/TileTelemetryPill';
import { TopTelemetryBar } from './components/TopTelemetryBar';
import { saveCampaign } from './sim/storage';
import { useGameStore } from './store/useGameStore';

export default function App() {
  // Subscribe to tickVersion so HUD updates smoothly at 10Hz
  useGameStore((s) => s.tickVersion);
  const activeModal = useGameStore((s) => s.activeModal);
  const notifications = useGameStore((s) => s.notifications);
  const selectedTool = useGameStore((s) => s.selectedTool);
  const railStartHex = useGameStore((s) => s.railStartHex);

  // Fixed 10 Hz simulation loop + 15s autosave
  useEffect(() => {
    const simTimer = window.setInterval(() => {
      useGameStore.getState().tick(0.1);
    }, 100);
    const saveTimer = window.setInterval(() => {
      const g = useGameStore.getState().game;
      if (g.mode === 'campaign') saveCampaign(g);
    }, 15000);
    return () => {
      window.clearInterval(simTimer);
      window.clearInterval(saveTimer);
    };
  }, []);

  // Global keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement || e.target instanceof HTMLSelectElement) {
        return;
      }
      const st = useGameStore.getState();
      const k = e.key.toLowerCase();

      if (k === 'escape') {
        if (st.activeModal !== 'none') st.setActiveModal('none');
        else if (st.railStartHex) st.setRailStartHex(null);
        else if (st.selectedTool !== 'select') st.setTool('select');
        else st.setSelectedHex(null);
        return;
      }
      if (k === ' ') {
        e.preventDefault();
        st.setSpeed(st.game.speed === 0 ? 1 : 0);
        return;
      }
      if (k === '1') st.setDockCategory('extract');
      else if (k === '2') st.setDockCategory('power');
      else if (k === '3') st.setDockCategory('production');
      else if (k === '4') st.setDockCategory('logistics');
      else if (k === '5') st.setDockCategory('dyson');
      else if (k === 'l') {
        st.setDockCategory('logistics');
        st.setTool('rail');
      } else if (k === 'x') {
        st.setTool('demolish');
      } else if (k === 't' && st.game.mode === 'campaign') {
        st.setActiveModal(st.activeModal === 'tech' ? 'none' : 'tech');
      } else if (k === '?' || k === 'h') {
        st.setActiveModal(st.activeModal === 'help' ? 'none' : 'help');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  return (
    <main className="app-shell">
      <HexCanvas />
      <TopTelemetryBar />
      <MissionStockpileHUD />
      <InspectorDrawer />
      <BuildDock />
      <TileTelemetryPill />

      {/* Live rail mode helper toast */}
      {selectedTool === 'rail' && (
        <div
          style={{
            position: 'fixed',
            bottom: 138,
            left: '50%',
            transform: 'translateX(-50%)',
            zIndex: 31,
            padding: '5px 14px',
            borderRadius: 999,
            background: 'rgba(11, 17, 29, 0.92)',
            border: '1px solid rgba(56, 189, 248, 0.45)',
            color: '#BAE6FD',
            fontSize: 12,
            pointerEvents: 'none',
          }}
        >
          {railStartHex
            ? `已选中起点 [${railStartHex}]，请点击终点建筑完成磁轨连接 (右键取消)`
            : '定向磁轨工具：请点击起点建筑（相邻建筑自动连通，无需磁轨）'}
        </div>
      )}

      {/* Toast notifications */}
      <div className="toast-stack">
        {notifications.map((n) => (
          <div key={n.id} className={`toast-item ${n.kind}`}>
            {n.message}
          </div>
        ))}
      </div>

      {/* Modals */}
      {activeModal === 'tech' && <TechTreeModal />}
      {activeModal === 'dyson' && <DysonModal />}
      {activeModal === 'stats' && <StatsModal />}
      {activeModal === 'challenges' && <ChallengeModal />}
      {activeModal === 'save' && <SaveModal />}
      {activeModal === 'help' && <HelpModal />}
      <OfflineModal />
    </main>
  );
}
