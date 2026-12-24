import React, { useEffect } from 'react';
import { HexCanvas } from './canvas/HexCanvas';
import { BomDrawer } from './components/BomDrawer';
import { BuildDock } from './components/BuildDock';
import { ChallengeModal } from './components/ChallengeModal';
import { DysonModal } from './components/DysonModal';
import { ErpMesPortal } from './components/ErpMesPortal';
import { ErpNavRail } from './components/ErpNavRail';
import { HelpModal } from './components/HelpModal';
import { InspectorDrawer } from './components/InspectorDrawer';
import { OfflineModal } from './components/OfflineModal';
import { OnboardingBanner } from './components/OnboardingBanner';
import { OrdersDrawer } from './components/OrdersDrawer';
import { StorageDrawer } from './components/StorageDrawer';
import { TechTreeModal } from './components/TechTreeModal';
import { TileTelemetryPill } from './components/TileTelemetryPill';
import { TopTelemetryBar } from './components/TopTelemetryBar';
import { WmsDrawer } from './components/WmsDrawer';
import { ITEMS } from './sim/catalog';
import { CHALLENGES } from './sim/planets';
import { saveManager } from './sim/storage';
import type { OverlayMode } from './sim/types';
import { useGameStore } from './store/useGameStore';

const OVERLAYS: Array<{ id: OverlayMode; label: string }> = [
  { id: 'standard', label: '标准视图' },
  { id: 'power', label: '电网覆盖' },
  { id: 'thermal', label: '热力分布' },
  { id: 'bottleneck', label: '瓶颈诊断' },
];

export const App: React.FC = () => {
  useGameStore((s) => s.tickVersion);
  const game = useGameStore((s) => s.game);
  const workspacePage = useGameStore((s) => s.workspacePage);
  const activeDrawer = useGameStore((s) => s.activeDrawer);
  const activeModal = useGameStore((s) => s.activeModal);
  const overlayMode = useGameStore((s) => s.overlayMode);
  const notifications = useGameStore((s) => s.notifications);
  const saveStatus = useGameStore((s) => s.saveStatus);

  const initStorage = useGameStore((s) => s.initStorage);
  const tick = useGameStore((s) => s.tick);
  const setOverlayMode = useGameStore((s) => s.setOverlayMode);
  const requestResetCamera = useGameStore((s) => s.requestResetCamera);
  const dismissNotification = useGameStore((s) => s.dismissNotification);
  const reclaimWriteLease = useGameStore((s) => s.reclaimWriteLease);
  const exitChallengeToCampaign = useGameStore((s) => s.exitChallengeToCampaign);
  const restartCurrentChallenge = useGameStore((s) => s.restartCurrentChallenge);

  // Boot seamless IndexedDB storage + silent flush on tab hide / unload + 15s heartbeat
  useEffect(() => {
    void initStorage();

    const heartbeat = window.setInterval(() => {
      const g = useGameStore.getState().game;
      if (g.mode === 'campaign') {
        void saveManager.flushNow(g);
      }
    }, 15000);

    const handleVisibility = () => {
      if (document.visibilityState === 'hidden') {
        const g = useGameStore.getState().game;
        if (g.mode === 'campaign') void saveManager.flushNow(g);
      }
    };
    const handleUnload = () => {
      const g = useGameStore.getState().game;
      if (g.mode === 'campaign') void saveManager.flushNow(g);
    };

    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('beforeunload', handleUnload);
    return () => {
      window.clearInterval(heartbeat);
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('beforeunload', handleUnload);
    };
  }, [initStorage]);

  // 10 Hz deterministic simulation loop
  useEffect(() => {
    const id = window.setInterval(() => {
      tick(0.1);
    }, 100);
    return () => window.clearInterval(id);
  }, [tick]);

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      const st = useGameStore.getState();
      const key = e.key.toLowerCase();

      if (key === 'm') {
        st.setWorkspacePage(st.workspacePage === 'erp' ? 'factory' : 'erp');
      } else if (e.key === 'Tab') {
        e.preventDefault();
        st.collapseAllPanels();
      } else if (e.key === 'Escape') {
        if (st.activeModal !== 'none') st.setActiveModal('none');
        else if (st.workspacePage === 'erp') st.setWorkspacePage('factory');
        else if (st.selectedTool !== 'select') st.setTool('select');
        else if (st.selectedHexKey || st.selectedSectorId) {
          st.setSelectedHex(null);
          st.setSelectedSector(null);
        } else if (st.activeDrawer !== 'none') {
          st.setActiveDrawer('none');
        }
      } else if (e.code === 'Space') {
        e.preventDefault();
        st.setSpeed(st.game.speed === 0 ? 1 : 0);
      } else if (key === 'v') {
        st.toggleViewMode();
      } else if (key === 'q' || key === 'e') {
        st.toggleLayer();
      } else if (key === 'b') {
        st.setDockCategory('logistics');
        st.setTool(st.selectedTool === 'belt' ? 'select' : 'belt');
      } else if (key === 'r') {
        st.rotateBeltDir();
      } else if (key === 'u') {
        st.setTool(st.selectedTool === 'upgrade' ? 'select' : 'upgrade');
      } else if (key === 'x') {
        st.setTool(st.selectedTool === 'demolish' ? 'select' : 'demolish');
      } else if (key === 'o') {
        st.toggleDrawer('orders');
      } else if (key === 'w') {
        st.toggleDrawer('wms');
      } else if (key === 'f') {
        st.toggleDrawer('bom');
      } else if (key === 't') {
        st.setActiveModal(st.activeModal === 'tech' ? 'none' : 'tech');
      } else if (e.key === '?') {
        st.setActiveModal(st.activeModal === 'help' ? 'none' : 'help');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const activeChallengeDef =
    game.mode === 'challenge' && game.challenge
      ? CHALLENGES.find((c) => c.id === game.challenge?.challengeId)
      : null;

  return (
    <div className={`app-shell ${activeDrawer !== 'none' && workspacePage === 'factory' ? 'drawer-open' : ''}`}>
      <HexCanvas />
      <TopTelemetryBar />

      {workspacePage === 'erp' ? (
        <ErpMesPortal />
      ) : (
        <>
          <ErpNavRail />

          {saveStatus === 'conflict' && (
            <div className="conflict-banner">
              <span>检测到你在其他浏览器标签页打开了星环智造，为防覆盖进度已暂停当前页写入。</span>
              <button className="btn btn-sm btn-primary" onClick={reclaimWriteLease}>
                接管当前页写入锁
              </button>
            </div>
          )}

          {game.mode === 'campaign' && <OnboardingBanner />}

          {activeChallengeDef && game.challenge && (
            <div className="challenge-bar">
              <span className="badge badge-blue">{activeChallengeDef.name}</span>
              <span className="mono" style={{ fontSize: 12, fontWeight: 700 }}>
                {ITEMS[activeChallengeDef.targetItem].name}: {game.challenge.currentRatePerMin.toFixed(1)} /{' '}
                {activeChallengeDef.targetRatePerMin}/m · 稳定 {game.challenge.sustainTimer.toFixed(0)}/
                {activeChallengeDef.sustainSec}s
              </span>
              {game.challenge.completed && (
                <span className="badge badge-green mono">通关 {game.challenge.rank} 级!</span>
              )}
              <button className="btn btn-sm" onClick={restartCurrentChallenge}>
                重开
              </button>
              <button className="btn btn-sm btn-primary" onClick={exitChallengeToCampaign}>
                返回主线
              </button>
            </div>
          )}

          {/* Left Collapsible ERP Drawer (Strictly 1 open at a time, 100% collapsible) */}
          {activeDrawer === 'orders' && <OrdersDrawer />}
          {activeDrawer === 'wms' && <WmsDrawer />}
          {activeDrawer === 'bom' && <BomDrawer />}
          {activeDrawer === 'storage' && <StorageDrawer />}

          {/* Right Overlay Controls */}
          <div className="overlay-stack">
            {OVERLAYS.map((ov) => (
              <button
                key={ov.id}
                className={`overlay-btn ${overlayMode === ov.id ? 'active' : ''}`}
                onClick={() => setOverlayMode(ov.id)}
              >
                {ov.label}
              </button>
            ))}
            <button className="overlay-btn" onClick={requestResetCamera}>
              ⌖ 居中视图
            </button>
          </div>

          <InspectorDrawer />
          <BuildDock />
          <TileTelemetryPill />
        </>
      )}

      {/* Notifications */}
      {notifications.length > 0 && (
        <div className="toast-stack">
          {notifications.map((n) => (
            <div
              key={n.id}
              className={`toast-item ${n.kind}`}
              onClick={() => dismissNotification(n.id)}
            >
              {n.message}
            </div>
          ))}
        </div>
      )}

      {/* Modals */}
      {activeModal === 'tech' && <TechTreeModal />}
      {activeModal === 'dyson' && <DysonModal />}
      {activeModal === 'challenges' && <ChallengeModal />}
      {activeModal === 'help' && <HelpModal />}
      <OfflineModal />
    </div>
  );
};

export default App;
