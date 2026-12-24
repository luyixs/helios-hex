import { create } from 'zustand';
import {
  acceptOrder,
  declineOrder,
  deliverOrderFromStockpile,
  demolishAt,
  emergencyBuyItem,
  isSectorUnlocked,
  loadDemoStarterFactory,
  manualCoreExtract,
  paintBeltStroke,
  placeBeltTile,
  placeBuilding,
  selectActiveTech,
  setBuildingRecipe,
  setLogisticsSlot,
  setSafetyThreshold,
  switchPlanet,
  terraformRift,
  toggleDepotUpload,
  toggleLiftDirection,
  toggleRayReceiverMode,
  unlockSector,
  upgradeAt,
} from '../sim/actions';
import { ITEMS, TECHS } from '../sim/catalog';
import { fastForwardOffline, stepSimulation } from '../sim/engine';
import {
  batchUpgradeItemLine,
  negotiateOrderExtension,
  resolveFactoryIncident,
} from '../sim/mes';
import {
  CHALLENGES,
  createChallengeState,
  createInitialCampaignState,
} from '../sim/planets';
import {
  encodeSaveCode,
  saveManager,
  type GistConfig,
  type SaveSlotMeta,
  type SaveSyncState,
} from '../sim/storage';
import type {
  BuildingType,
  DockCategory,
  GameNotification,
  GameState,
  ItemId,
  LayerId,
  LogisticsSlotMode,
  OfflineReport,
  OverlayMode,
  RecipeId,
  TechId,
  ThemeMode,
  ToolId,
  ViewMode,
  VisualEvent,
} from '../sim/types';
import { synth } from '../audio/synth';

// Non-React mutable event queue so Canvas reads 60fps particles with zero React re-render overhead.
export const visualEventBus: VisualEvent[] = [];
export function pushVisualEvent(e: VisualEvent): void {
  if (visualEventBus.length < 420) {
    visualEventBus.push(e);
  }
}

export type ModalId = 'none' | 'tech' | 'dyson' | 'challenges' | 'help';
export type DrawerId = 'none' | 'orders' | 'wms' | 'bom' | 'storage';
export type WorkspacePage = 'factory' | 'erp';
export type ErpModuleTab = 'overview' | 'orders' | 'aps' | 'mrp' | 'equipment' | 'bom';

export interface CameraRequest {
  seq: number;
  target: 'center' | 'hex';
  hexKey?: string;
}

const PREF_THEME_KEY = 'helios_hex_theme_v2';
const PREF_VIEW_KEY = 'helios_hex_view_v2';

function loadInitialTheme(): ThemeMode {
  if (typeof localStorage === 'undefined') return 'light';
  const v = localStorage.getItem(PREF_THEME_KEY);
  return v === 'dark' ? 'dark' : 'light';
}

function loadInitialView(): ViewMode {
  if (typeof localStorage === 'undefined') return '2.5d';
  const v = localStorage.getItem(PREF_VIEW_KEY);
  return v === '2d' ? '2d' : '2.5d';
}

function applyThemeToDom(theme: ThemeMode): void {
  if (typeof document !== 'undefined') {
    document.documentElement.dataset.theme = theme;
  }
  if (typeof localStorage !== 'undefined') {
    try {
      localStorage.setItem(PREF_THEME_KEY, theme);
    } catch {
      // ignore
    }
  }
}

interface GameStore {
  game: GameState;
  campaignBackup: GameState | null;
  storageReady: boolean;
  saveStatus: SaveSyncState;
  lastSavedAt: number | null;
  localSlots: SaveSlotMeta[];
  gistConfig: GistConfig;
  gistBusy: boolean;

  // Spatial & ERP UI state
  workspacePage: WorkspacePage;
  erpModuleTab: ErpModuleTab;
  selectedTool: ToolId;
  activeLayer: LayerId;
  beltDir: number; // 0..5 default single-click belt direction (R to rotate)
  viewMode: ViewMode;
  themeMode: ThemeMode;
  activeDrawer: DrawerId;
  dockCollapsed: boolean;
  dockCategory: DockCategory;
  selectedHexKey: string | null;
  selectedSectorId: string | null;
  hoveredHexKey: string | null;
  hoveredDockTool: string | null;
  bomHighlightItem: ItemId | null;
  overlayMode: OverlayMode;
  activeModal: ModalId;
  notifications: GameNotification[];
  offlineReport: OfflineReport | null;
  muted: boolean;
  cameraRequest: CameraRequest;
  tickVersion: number;

  // Lifecycle
  initStorage: () => Promise<void>;
  refreshLocalSlots: () => Promise<void>;
  reclaimWriteLease: () => void;

  // Controls
  setWorkspacePage: (page: WorkspacePage) => void;
  openErpModule: (tab: ErpModuleTab) => void;
  jumpToFactoryHex: (hexKey: string) => void;
  setTool: (tool: ToolId) => void;
  setActiveLayer: (layer: LayerId) => void;
  toggleLayer: () => void;
  rotateBeltDir: () => void;
  setViewMode: (mode: ViewMode) => void;
  toggleViewMode: () => void;
  setThemeMode: (mode: ThemeMode) => void;
  toggleThemeMode: () => void;
  setActiveDrawer: (drawer: DrawerId) => void;
  toggleDrawer: (drawer: Exclude<DrawerId, 'none'>) => void;
  toggleDockCollapsed: () => void;
  collapseAllPanels: () => void;
  setDockCategory: (cat: DockCategory) => void;
  setSelectedHex: (key: string | null) => void;
  setSelectedSector: (sectorId: string | null) => void;
  setHoveredHex: (key: string | null) => void;
  setHoveredDockTool: (id: string | null) => void;
  setBomHighlightItem: (item: ItemId | null) => void;
  setOverlayMode: (mode: OverlayMode) => void;
  setActiveModal: (modal: ModalId) => void;
  setSpeed: (speed: 0 | 1 | 2 | 4) => void;
  toggleMute: () => void;
  requestResetCamera: () => void;
  focusHex: (hexKey: string) => void;
  dismissOfflineReport: () => void;
  dismissOnboarding: () => void;
  dismissNotification: (id: string) => void;
  notify: (message: string, kind?: 'info' | 'success' | 'warning') => void;

  // Canvas & building actions
  handleHexClick: (hexKey: string) => void;
  handleHexRightClick: (hexKey: string) => void;
  handleBeltDragStroke: (fromKey: string, toKey: string) => void;
  handleEyedropper: (hexKey: string) => void;
  upgradeAtHex: (hexKey: string, layer?: LayerId) => void;
  changeRecipe: (buildingId: string, recipeId: RecipeId) => void;
  flipLiftDir: (buildingId: string) => void;
  setSplitterFilter: (buildingId: string, item: ItemId | null) => void;
  updateLogisticsSlot: (
    buildingId: string,
    slotIndex: number,
    item: ItemId | null,
    mode: LogisticsSlotMode
  ) => void;
  flipRayMode: (buildingId: string) => void;
  flipDepotUpload: (buildingId: string) => void;
  extractCore: () => void;
  chooseTech: (techId: TechId | null) => void;
  changePlanet: (planetId: string) => void;
  applyDemoStarter: () => void;

  // ERP Orders, WMS, MES & Sectors
  unlockSectorById: (sectorId: string) => void;
  acceptErpOrder: (orderId: string) => void;
  declineErpOrder: (orderId: string) => void;
  deliverErpOrder: (orderId: string) => void;
  setPriorityOrder: (orderId: string | null) => void;
  extendOrderDeadline: (orderId: string) => void;
  batchUpgradeLine: (targetItem: ItemId) => void;
  handleIncident: (incidentId: string, accept: boolean) => void;
  emergencyBuy: (item: ItemId, qty?: number) => void;
  updateSafetyStock: (item: ItemId, minQty: number) => void;

  // Mode & Seamless Storage (Plan A + Plan B Gist)
  startChallenge: (challengeId: string) => void;
  exitChallengeToCampaign: () => void;
  restartCurrentChallenge: () => void;
  newCampaignGame: () => Promise<void>;
  saveNow: () => Promise<void>;
  saveToManualSlot: (slotIndex: 1 | 2 | 3, label?: string) => Promise<void>;
  loadFromSlot: (slotId: string) => Promise<void>;
  deleteLocalSlot: (slotId: string) => Promise<void>;
  exportSaveCode: () => Promise<string>;
  importSaveCode: (raw: string) => Promise<boolean>;
  updateGistConfig: (patch: Partial<GistConfig>) => void;
  uploadGistNow: () => Promise<void>;
  downloadGistNow: () => Promise<void>;
  tick: (dtSec: number) => void;
}

let notifSeq = 1;
let lastLaunchSound = 0;

const initialTheme = loadInitialTheme();
applyThemeToDom(initialTheme);
const initialView = loadInitialView();

export const useGameStore = create<GameStore>((set, get) => {
  const triggerAutoSave = () => {
    const g = get().game;
    if (g.mode === 'campaign') {
      saveManager.scheduleAutoSave(g, 900);
    }
  };

  return {
    game: createInitialCampaignState(),
    campaignBackup: null,
    storageReady: false,
    saveStatus: 'idle',
    lastSavedAt: null,
    localSlots: [],
    gistConfig: saveManager.getGistConfig(),
    gistBusy: false,

    workspacePage: 'factory',
    erpModuleTab: 'overview',
    selectedTool: 'select',
    activeLayer: 0,
    beltDir: 0,
    viewMode: initialView,
    themeMode: initialTheme,
    activeDrawer: 'none',
    dockCollapsed: false,
    dockCategory: 'logistics',
    selectedHexKey: null,
    selectedSectorId: null,
    hoveredHexKey: null,
    hoveredDockTool: null,
    bomHighlightItem: null,
    overlayMode: 'standard',
    activeModal: 'none',
    notifications: [],
    offlineReport: null,
    muted: false,
    cameraRequest: { seq: 0, target: 'center' },
    tickVersion: 0,

    initStorage: async () => {
      if (get().storageReady) return;
      saveManager.attach((status, savedAt) => {
        set((s) => ({
          saveStatus: status,
          lastSavedAt: savedAt ?? s.lastSavedAt,
        }));
      });

      try {
        const loaded = await saveManager.loadPrimary();
        const slots = await saveManager.listLocalSlots();
        if (loaded) {
          let offline: OfflineReport | null = null;
          const elapsed = Math.max(0, (Date.now() - (loaded.lastSavedAt || Date.now())) / 1000);
          if (elapsed >= 60 && loaded.mode === 'campaign') {
            offline = fastForwardOffline(loaded, elapsed);
          }
          set((s) => ({
            game: loaded,
            offlineReport: offline,
            localSlots: slots,
            storageReady: true,
            saveStatus: 'saved',
            lastSavedAt: loaded.lastSavedAt || Date.now(),
            tickVersion: s.tickVersion + 1,
          }));
        } else {
          set({
            localSlots: slots,
            storageReady: true,
            saveStatus: 'saved',
            lastSavedAt: Date.now(),
          });
          // Seed initial primary save silently
          saveManager.scheduleAutoSave(get().game, 1500);
        }
      } catch {
        set({ storageReady: true, saveStatus: 'error' });
      }
    },

    refreshLocalSlots: async () => {
      const slots = await saveManager.listLocalSlots();
      set({ localSlots: slots });
    },

    reclaimWriteLease: () => {
      saveManager.reclaimTabLease();
      triggerAutoSave();
      get().notify('已接管当前标签页的无感存储写入锁', 'success');
    },

    notify: (message, kind = 'info') => {
      const id = `n_${notifSeq++}`;
      const note: GameNotification = { id, message, kind, timestamp: Date.now() };
      set((s) => ({ notifications: [...s.notifications.slice(-3), note] }));
      setTimeout(() => {
        set((s) => ({ notifications: s.notifications.filter((n) => n.id !== id) }));
      }, 3600);
    },

    dismissNotification: (id) =>
      set((s) => ({ notifications: s.notifications.filter((n) => n.id !== id) })),

    setTool: (tool) => {
      synth.playClick();
      set({ selectedTool: tool });
    },

    setActiveLayer: (layer) => {
      synth.playClick();
      set({ activeLayer: layer });
    },

    toggleLayer: () => {
      const next: LayerId = get().activeLayer === 0 ? 1 : 0;
      synth.playClick();
      set({ activeLayer: next });
      get().notify(next === 1 ? '已切换至 L1 高架物流层（可跨越水域与厂房）' : '已切换至 L0 地面层', 'info');
    },

    rotateBeltDir: () => {
      synth.playClick();
      set((s) => ({ beltDir: (s.beltDir + 1) % 6 }));
    },

    setViewMode: (mode) => {
      synth.playClick();
      if (typeof localStorage !== 'undefined') {
        try {
          localStorage.setItem(PREF_VIEW_KEY, mode);
        } catch {
          // ignore
        }
      }
      set({ viewMode: mode });
    },

    toggleViewMode: () => {
      const next: ViewMode = get().viewMode === '2.5d' ? '2d' : '2.5d';
      get().setViewMode(next);
    },

    setThemeMode: (mode) => {
      synth.playClick();
      applyThemeToDom(mode);
      set({ themeMode: mode });
    },

    toggleThemeMode: () => {
      const next: ThemeMode = get().themeMode === 'light' ? 'dark' : 'light';
      get().setThemeMode(next);
    },

    setActiveDrawer: (drawer) => {
      synth.playClick();
      set({ activeDrawer: drawer });
      if (drawer === 'storage') {
        void get().refreshLocalSlots();
      }
    },

    toggleDrawer: (drawer) => {
      const cur = get().activeDrawer;
      const next: DrawerId = cur === drawer ? 'none' : drawer;
      get().setActiveDrawer(next);
    },

    toggleDockCollapsed: () => {
      synth.playClick();
      set((s) => ({ dockCollapsed: !s.dockCollapsed }));
    },

    collapseAllPanels: () => {
      synth.playClick();
      const s = get();
      const anythingOpen =
        s.activeDrawer !== 'none' || s.selectedHexKey !== null || s.selectedSectorId !== null || !s.dockCollapsed;
      if (anythingOpen) {
        set({
          activeDrawer: 'none',
          selectedHexKey: null,
          selectedSectorId: null,
          dockCollapsed: true,
        });
      } else {
        set({ dockCollapsed: false });
      }
    },

    setDockCategory: (cat) => set({ dockCategory: cat, dockCollapsed: false }),
    setSelectedHex: (key) => set({ selectedHexKey: key, selectedSectorId: null }),
    setSelectedSector: (sectorId) => set({ selectedSectorId: sectorId, selectedHexKey: null }),
    setHoveredHex: (key) => {
      if (get().hoveredHexKey !== key) set({ hoveredHexKey: key });
    },
    setHoveredDockTool: (id) => {
      if (get().hoveredDockTool !== id) set({ hoveredDockTool: id });
    },
    setBomHighlightItem: (item) => {
      synth.playClick();
      set((s) => ({ bomHighlightItem: s.bomHighlightItem === item ? null : item }));
    },
    setOverlayMode: (mode) => {
      synth.playClick();
      set({ overlayMode: mode });
    },
    setActiveModal: (modal) => {
      synth.playClick();
      set({ activeModal: modal });
    },
    setSpeed: (speed) => {
      const g = get().game;
      g.speed = speed;
      synth.playClick();
      set((s) => ({ tickVersion: s.tickVersion + 1 }));
    },
    toggleMute: () => {
      const next = !get().muted;
      synth.setMuted(next);
      set({ muted: next });
    },
    requestResetCamera: () =>
      set((s) => ({ cameraRequest: { seq: s.cameraRequest.seq + 1, target: 'center' } })),
    focusHex: (hexKey) =>
      set((s) => ({ cameraRequest: { seq: s.cameraRequest.seq + 1, target: 'hex', hexKey } })),
    dismissOfflineReport: () => set({ offlineReport: null }),
    dismissOnboarding: () => {
      const g = get().game;
      g.onboardingStep = 5;
      triggerAutoSave();
      set((s) => ({ tickVersion: s.tickVersion + 1 }));
    },

    handleHexClick: (hexKey) => {
      const { game, selectedTool, activeLayer, beltDir, notify } = get();
      const planet = game.planets[game.activePlanetId];
      if (!planet) return;
      const tile = planet.tiles[hexKey];
      if (!tile) return;

      // Clicking a locked sector opens sector unlock inspector
      if (!isSectorUnlocked(game, game.activePlanetId, hexKey)) {
        synth.playClick();
        set({ selectedSectorId: tile.sectorId, selectedHexKey: null });
        return;
      }

      if (selectedTool === 'select') {
        const hasTarget =
          Boolean(tile.buildingId) ||
          Boolean(tile.upperBuildingId) ||
          Boolean(planet.beltsL0[hexKey]) ||
          Boolean(planet.beltsL1[hexKey]);
        if (hasTarget) {
          synth.playClick();
          set({ selectedHexKey: hexKey, selectedSectorId: null });
        } else {
          set({ selectedHexKey: null, selectedSectorId: null });
        }
        return;
      }

      if (selectedTool === 'demolish') {
        const res = demolishAt(game, hexKey, activeLayer, pushVisualEvent);
        if (res.ok) {
          synth.playDemolish();
          if (get().selectedHexKey === hexKey) set({ selectedHexKey: null });
          triggerAutoSave();
        } else if (res.reason) {
          synth.playError();
          notify(res.reason, 'warning');
        }
        set((s) => ({ tickVersion: s.tickVersion + 1 }));
        return;
      }

      if (selectedTool === 'upgrade') {
        const res = upgradeAt(game, hexKey, activeLayer);
        if (res.ok) {
          synth.playBuild();
          notify('原地升阶成功（Mk.II/III 速率与效率已提升）', 'success');
          triggerAutoSave();
        } else if (res.reason) {
          synth.playError();
          notify(res.reason, 'warning');
        }
        set((s) => ({ tickVersion: s.tickVersion + 1 }));
        return;
      }

      if (selectedTool === 'foundation') {
        const res = terraformRift(game, hexKey);
        if (res.ok) {
          synth.playBuild();
          notify('裂谷已重塑为可建平地', 'success');
          triggerAutoSave();
        } else if (res.reason) {
          synth.playError();
          notify(res.reason, 'warning');
        }
        set((s) => ({ tickVersion: s.tickVersion + 1 }));
        return;
      }

      if (selectedTool === 'belt') {
        const res = placeBeltTile(game, hexKey, activeLayer, beltDir);
        if (res.ok) {
          synth.playBuild();
          triggerAutoSave();
        } else if (res.reason) {
          synth.playError();
          notify(res.reason, 'warning');
        }
        set((s) => ({ tickVersion: s.tickVersion + 1 }));
        return;
      }

      // Building placement
      const bType = selectedTool as BuildingType;
      const res = placeBuilding(game, hexKey, bType, activeLayer, pushVisualEvent);
      if (res.ok) {
        synth.playBuild();
        set({ selectedHexKey: hexKey, selectedSectorId: null });
        triggerAutoSave();
      } else if (res.reason) {
        synth.playError();
        notify(res.reason, 'warning');
      }
      set((s) => ({ tickVersion: s.tickVersion + 1 }));
    },

    handleBeltDragStroke: (fromKey, toKey) => {
      const { game, activeLayer, notify } = get();
      const res = paintBeltStroke(game, fromKey, toKey, activeLayer);
      if (res.placed > 0) {
        synth.playClick();
        triggerAutoSave();
        set((s) => ({ tickVersion: s.tickVersion + 1 }));
      } else if (res.lastReason) {
        notify(res.lastReason, 'warning');
      }
    },

    handleHexRightClick: (hexKey) => {
      const { game, selectedTool, activeLayer } = get();
      if (selectedTool !== 'select') {
        set({ selectedTool: 'select' });
        return;
      }
      const res = demolishAt(game, hexKey, activeLayer, pushVisualEvent);
      if (res.ok) {
        synth.playDemolish();
        if (get().selectedHexKey === hexKey) set({ selectedHexKey: null });
        triggerAutoSave();
        set((s) => ({ tickVersion: s.tickVersion + 1 }));
      }
    },

    handleEyedropper: (hexKey) => {
      const { game, activeLayer } = get();
      const planet = game.planets[game.activePlanetId];
      const tile = planet?.tiles[hexKey];
      if (!tile) return;

      const belts = activeLayer === 1 ? planet.beltsL1 : planet.beltsL0;
      if (belts[hexKey]) {
        synth.playClick();
        set({ selectedTool: 'belt', beltDir: belts[hexKey].dir });
        return;
      }
      const bid = activeLayer === 1 ? tile.upperBuildingId : tile.buildingId;
      if (!bid) return;
      const b = planet.buildings[bid];
      if (b && b.type !== 'core') {
        synth.playClick();
        set({ selectedTool: b.type });
      }
    },

    upgradeAtHex: (hexKey, layer) => {
      const { game, activeLayer, notify } = get();
      const res = upgradeAt(game, hexKey, layer ?? activeLayer);
      if (res.ok) {
        synth.playBuild();
        notify('原地升阶成功', 'success');
        triggerAutoSave();
      } else if (res.reason) {
        synth.playError();
        notify(res.reason, 'warning');
      }
      set((s) => ({ tickVersion: s.tickVersion + 1 }));
    },

    changeRecipe: (buildingId, recipeId) => {
      const { game } = get();
      const res = setBuildingRecipe(game, buildingId, recipeId);
      if (res.ok) {
        synth.playClick();
        triggerAutoSave();
        set((s) => ({ tickVersion: s.tickVersion + 1 }));
      }
    },

    flipLiftDir: (buildingId) => {
      const { game } = get();
      const res = toggleLiftDirection(game, buildingId);
      if (res.ok) {
        synth.playClick();
        triggerAutoSave();
        set((s) => ({ tickVersion: s.tickVersion + 1 }));
      }
    },

    setSplitterFilter: (buildingId, item) => {
      const { game } = get();
      const planet = game.planets[game.activePlanetId];
      const b = planet?.buildings[buildingId];
      if (!b) return;
      b.filterItem = item;
      synth.playClick();
      triggerAutoSave();
      set((s) => ({ tickVersion: s.tickVersion + 1 }));
    },

    updateLogisticsSlot: (buildingId, slotIndex, item, mode) => {
      const { game } = get();
      const res = setLogisticsSlot(game, buildingId, slotIndex, item, mode);
      if (res.ok) {
        synth.playClick();
        triggerAutoSave();
        set((s) => ({ tickVersion: s.tickVersion + 1 }));
      }
    },

    flipRayMode: (buildingId) => {
      const { game, notify } = get();
      const res = toggleRayReceiverMode(game, buildingId);
      if (res.ok) {
        synth.playClick();
        triggerAutoSave();
        set((s) => ({ tickVersion: s.tickVersion + 1 }));
      } else if (res.reason) {
        synth.playError();
        notify(res.reason, 'warning');
      }
    },

    flipDepotUpload: (buildingId) => {
      const { game } = get();
      const res = toggleDepotUpload(game, buildingId);
      if (res.ok) {
        synth.playClick();
        triggerAutoSave();
        set((s) => ({ tickVersion: s.tickVersion + 1 }));
      }
    },

    extractCore: () => {
      const { game, notify } = get();
      const res = manualCoreExtract(game);
      if (res.ok) {
        synth.playClick();
        triggerAutoSave();
        set((s) => ({ tickVersion: s.tickVersion + 1 }));
      } else if (res.reason) {
        notify(res.reason, 'warning');
      }
    },

    chooseTech: (techId) => {
      const { game, notify } = get();
      const res = selectActiveTech(game, techId);
      if (res.ok) {
        synth.playClick();
        if (techId) notify(`开始研发：${TECHS[techId].name}`, 'info');
        triggerAutoSave();
        set((s) => ({ tickVersion: s.tickVersion + 1 }));
      } else if (res.reason) {
        synth.playError();
        notify(res.reason, 'warning');
      }
    },

    changePlanet: (planetId) => {
      const { game, notify } = get();
      const res = switchPlanet(game, planetId);
      if (res.ok) {
        synth.playClick();
        set((s) => ({
          selectedHexKey: null,
          selectedSectorId: null,
          cameraRequest: { seq: s.cameraRequest.seq + 1, target: 'center' },
          tickVersion: s.tickVersion + 1,
        }));
        triggerAutoSave();
      } else if (res.reason) {
        synth.playError();
        notify(res.reason, 'warning');
      }
    },

    applyDemoStarter: () => {
      const { game, notify } = get();
      const res = loadDemoStarterFactory(game);
      if (res.ok) {
        synth.playTech();
        notify('已一键部署立体示范产线（含 L1 跨湖高架传送带 → ERP 出货站）！', 'success');
        triggerAutoSave();
        set((s) => ({
          selectedHexKey: null,
          selectedSectorId: null,
          cameraRequest: { seq: s.cameraRequest.seq + 1, target: 'center' },
          tickVersion: s.tickVersion + 1,
        }));
      } else if (res.reason) {
        notify(res.reason, 'warning');
      }
    },

    unlockSectorById: (sectorId) => {
      const { game, notify } = get();
      const planet = game.planets[game.activePlanetId];
      const sec = planet?.sectors[sectorId];
      const res = unlockSector(game, sectorId);
      if (res.ok) {
        synth.playTech();
        notify(`工业扇区「${sec?.name ?? sectorId}」已划拨开放！`, 'success');
        set({ selectedSectorId: null });
        triggerAutoSave();
        set((s) => ({ tickVersion: s.tickVersion + 1 }));
      } else if (res.reason) {
        synth.playError();
        notify(res.reason, 'warning');
      }
    },

    acceptErpOrder: (orderId) => {
      const { game, notify } = get();
      const res = acceptOrder(game, orderId);
      if (res.ok) {
        synth.playClick();
        notify('已承接 ERP 生产订单', 'info');
        triggerAutoSave();
        set((s) => ({ tickVersion: s.tickVersion + 1 }));
      } else if (res.reason) {
        notify(res.reason, 'warning');
      }
    },

    declineErpOrder: (orderId) => {
      const { game, notify } = get();
      const res = declineOrder(game, orderId);
      if (res.ok) {
        synth.playClick();
        notify('已跳过该订单并刷新客源池', 'info');
        triggerAutoSave();
        set((s) => ({ tickVersion: s.tickVersion + 1 }));
      } else if (res.reason) {
        notify(res.reason, 'warning');
      }
    },

    deliverErpOrder: (orderId) => {
      const { game, notify } = get();
      const prevHistLen = game.orderHistory.length;
      const res = deliverOrderFromStockpile(game, orderId);
      if (res.ok) {
        if (game.orderHistory.length > prevHistLen) {
          synth.playTech();
          notify('ERP 客户订单交付完成，信用点 (CR) 已到账！', 'success');
        } else {
          synth.playBuild();
          notify('已从 WMS 库存发运部分物资至订单', 'info');
        }
        triggerAutoSave();
        set((s) => ({ tickVersion: s.tickVersion + 1 }));
      } else if (res.reason) {
        synth.playError();
        notify(res.reason, 'warning');
      }
    },

    setWorkspacePage: (page) => {
      synth.playClick();
      set({ workspacePage: page });
    },

    openErpModule: (tab) => {
      synth.playClick();
      set({ workspacePage: 'erp', erpModuleTab: tab });
    },

    jumpToFactoryHex: (hexKey) => {
      synth.playClick();
      set((s) => ({
        workspacePage: 'factory',
        selectedHexKey: hexKey,
        selectedSectorId: null,
        cameraRequest: { seq: s.cameraRequest.seq + 1, target: 'hex', hexKey },
      }));
    },

    setPriorityOrder: (orderId) => {
      const { game, notify } = get();
      game.priorityOrderId = orderId;
      synth.playClick();
      notify(orderId ? '已设为 APS 优先发运订单（出货站将优先交付该单）' : '已取消优先锁定', 'info');
      triggerAutoSave();
      set((s) => ({ tickVersion: s.tickVersion + 1 }));
    },

    extendOrderDeadline: (orderId) => {
      const { game, notify } = get();
      const res = negotiateOrderExtension(game, orderId);
      if (res.ok) {
        synth.playClick();
        notify('商务协商成功：客户同意将交期顺延 +120 秒（商誉 -3）', 'success');
        triggerAutoSave();
        set((s) => ({ tickVersion: s.tickVersion + 1 }));
      } else if (res.reason) {
        synth.playError();
        notify(res.reason, 'warning');
      }
    },

    batchUpgradeLine: (targetItem) => {
      const { game, notify } = get();
      const res = batchUpgradeItemLine(game, targetItem);
      if (res.upgraded > 0) {
        synth.playTech();
        notify(
          `产线批量技改完成：已将 ${res.upgraded} 座「${ITEMS[targetItem].name}」设备原地升阶！`,
          'success'
        );
        triggerAutoSave();
        set((s) => ({ tickVersion: s.tickVersion + 1 }));
      } else if (res.reason) {
        synth.playError();
        notify(res.reason, 'warning');
      }
    },

    handleIncident: (incidentId, accept) => {
      const { game, notify } = get();
      const res = resolveFactoryIncident(game, incidentId, accept);
      if (res.ok) {
        if (accept) synth.playTech();
        else synth.playClick();
        notify(res.message, accept ? 'success' : 'info');
        triggerAutoSave();
        set((s) => ({ tickVersion: s.tickVersion + 1 }));
      } else {
        synth.playError();
        notify(res.message, 'warning');
      }
    },

    emergencyBuy: (item, qty = 10) => {
      const { game, notify } = get();
      const res = emergencyBuyItem(game, item, qty);
      if (res.ok) {
        synth.playBuild();
        notify(`已应急空运采购 ${qty} ${ITEMS[item].name} 至 WMS 仓库`, 'success');
        triggerAutoSave();
        set((s) => ({ tickVersion: s.tickVersion + 1 }));
      } else if (res.reason) {
        synth.playError();
        notify(res.reason, 'warning');
      }
    },

    updateSafetyStock: (item, minQty) => {
      const { game } = get();
      setSafetyThreshold(game, item, minQty);
      triggerAutoSave();
      set((s) => ({ tickVersion: s.tickVersion + 1 }));
    },

    startChallenge: (challengeId) => {
      const { game } = get();
      let backup = get().campaignBackup;
      if (game.mode === 'campaign') {
        backup = game;
        void saveManager.flushNow(game);
      }
      const chState = createChallengeState(challengeId);
      chState.challengeBestRanks = { ...(backup?.challengeBestRanks ?? game.challengeBestRanks) };
      synth.playTech();
      set((s) => ({
        game: chState,
        campaignBackup: backup,
        selectedTool: 'select',
        selectedHexKey: null,
        selectedSectorId: null,
        activeModal: 'none',
        activeDrawer: 'none',
        cameraRequest: { seq: s.cameraRequest.seq + 1, target: 'center' },
        tickVersion: s.tickVersion + 1,
      }));
    },

    exitChallengeToCampaign: () => {
      const { campaignBackup, game } = get();
      const target = campaignBackup ?? createInitialCampaignState();
      target.challengeBestRanks = { ...target.challengeBestRanks, ...game.challengeBestRanks };
      synth.playClick();
      set((s) => ({
        game: target,
        campaignBackup: null,
        selectedTool: 'select',
        selectedHexKey: null,
        selectedSectorId: null,
        activeModal: 'none',
        cameraRequest: { seq: s.cameraRequest.seq + 1, target: 'center' },
        tickVersion: s.tickVersion + 1,
      }));
      triggerAutoSave();
    },

    restartCurrentChallenge: () => {
      const { game } = get();
      if (game.mode !== 'challenge' || !game.challenge) return;
      get().startChallenge(game.challenge.challengeId);
    },

    newCampaignGame: async () => {
      const cur = get().game;
      await saveManager.idb.createRollbackSnapshot(cur, '重置新档前自动备份');
      const fresh = createInitialCampaignState();
      fresh.challengeBestRanks = { ...cur.challengeBestRanks };
      await saveManager.flushNow(fresh);
      const slots = await saveManager.listLocalSlots();
      synth.playClick();
      set((s) => ({
        game: fresh,
        campaignBackup: null,
        localSlots: slots,
        selectedTool: 'select',
        selectedHexKey: null,
        selectedSectorId: null,
        activeModal: 'none',
        activeDrawer: 'none',
        cameraRequest: { seq: s.cameraRequest.seq + 1, target: 'center' },
        tickVersion: s.tickVersion + 1,
      }));
      get().notify('已开启全新主线（旧存档已自动保留在回滚快照中）', 'info');
    },

    saveNow: async () => {
      const { game, notify } = get();
      if (game.mode !== 'campaign') {
        notify('挑战关卡不覆盖主线自动存档', 'info');
        return;
      }
      const ok = await saveManager.flushNow(game);
      await get().refreshLocalSlots();
      if (ok) {
        synth.playClick();
        notify('已立即同步写入本地 IndexedDB', 'success');
      } else {
        notify('当前标签页未持有写入锁，请先点击「接管写入锁」', 'warning');
      }
    },

    saveToManualSlot: async (slotIndex, label) => {
      const { game, notify } = get();
      await saveManager.saveManualSlot(slotIndex, game, label);
      await get().refreshLocalSlots();
      synth.playBuild();
      notify(`已保存至手动槽位 #${slotIndex}`, 'success');
    },

    loadFromSlot: async (slotId) => {
      const { game, notify } = get();
      const loaded = await saveManager.loadSlotWithRollback(slotId, game);
      if (!loaded) {
        notify('读取该槽位失败', 'warning');
        return;
      }
      await get().refreshLocalSlots();
      synth.playTech();
      set((s) => ({
        game: loaded,
        campaignBackup: null,
        selectedHexKey: null,
        selectedSectorId: null,
        cameraRequest: { seq: s.cameraRequest.seq + 1, target: 'center' },
        tickVersion: s.tickVersion + 1,
      }));
      notify('存档读取成功（覆盖前已自动创建回滚快照）', 'success');
    },

    deleteLocalSlot: async (slotId) => {
      await saveManager.idb.deleteSlot(slotId);
      await get().refreshLocalSlots();
      synth.playClick();
      get().notify('已删除该本地槽位/快照', 'info');
    },

    exportSaveCode: async () => {
      return encodeSaveCode(get().game);
    },

    importSaveCode: async (raw) => {
      const { game, notify } = get();
      const res = await saveManager.importSaveCodeWithRollback(raw, game);
      if (!res.state) {
        synth.playError();
        notify(res.error ?? '存档码解析失败', 'warning');
        return false;
      }
      await get().refreshLocalSlots();
      synth.playTech();
      set((s) => ({
        game: res.state!,
        campaignBackup: null,
        selectedHexKey: null,
        selectedSectorId: null,
        cameraRequest: { seq: s.cameraRequest.seq + 1, target: 'center' },
        tickVersion: s.tickVersion + 1,
      }));
      notify('存档码导入成功（覆盖前已自动留存回滚快照）', 'success');
      return true;
    },

    updateGistConfig: (patch) => {
      const next = saveManager.updateGistConfig(patch);
      set({ gistConfig: next });
    },

    uploadGistNow: async () => {
      const { game, notify } = get();
      set({ gistBusy: true });
      try {
        await saveManager.uploadToGist(game);
        set({ gistConfig: saveManager.getGistConfig(), gistBusy: false });
        synth.playTech();
        notify('已成功上传至你的 GitHub 私有 Gist！', 'success');
      } catch (err) {
        set({ gistBusy: false });
        synth.playError();
        notify(err instanceof Error ? err.message : 'GitHub Gist 上传失败', 'warning');
      }
    },

    downloadGistNow: async () => {
      const { game, notify } = get();
      set({ gistBusy: true });
      try {
        const remote = await saveManager.downloadFromGistWithRollback(game);
        await get().refreshLocalSlots();
        set((s) => ({
          game: remote,
          campaignBackup: null,
          gistConfig: saveManager.getGistConfig(),
          gistBusy: false,
          selectedHexKey: null,
          selectedSectorId: null,
          cameraRequest: { seq: s.cameraRequest.seq + 1, target: 'center' },
          tickVersion: s.tickVersion + 1,
        }));
        synth.playTech();
        notify('已从 GitHub Gist 拉取云端存档（旧进度已自动备份为回滚快照）', 'success');
      } catch (err) {
        set({ gistBusy: false });
        synth.playError();
        notify(err instanceof Error ? err.message : 'GitHub Gist 拉取失败', 'warning');
      }
    },

    tick: (dtSec) => {
      const { game, notify } = get();
      if (game.speed === 0) return;

      const prevMilestones = game.completedMilestones.length;
      const prevTechs = game.unlockedTechs.length;
      const prevOrderHist = game.orderHistory.length;
      const prevVictory = game.victoryAchieved;
      const prevChallengeDone = game.challenge?.completed ?? false;

      const simDt = dtSec * game.speed;
      stepSimulation(game, simDt, (e) => {
        pushVisualEvent(e);
        if ((e.kind === 'launch_sail' || e.kind === 'launch_rocket') && Date.now() - lastLaunchSound > 700) {
          lastLaunchSound = Date.now();
          synth.playLaunch();
        }
      });

      if (game.unlockedTechs.length > prevTechs) {
        const newest = game.unlockedTechs[game.unlockedTechs.length - 1];
        synth.playTech();
        notify(`科技突破：${TECHS[newest].name}`, 'success');
        triggerAutoSave();
      }
      if (game.completedMilestones.length > prevMilestones) {
        synth.playMilestone();
        notify('主线里程碑已达成，奖励物资与 CR 已入账！', 'success');
        triggerAutoSave();
      }
      if (game.orderHistory.length > prevOrderHist) {
        const latest = game.orderHistory[game.orderHistory.length - 1];
        if (latest.outcome === 'completed') {
          synth.playMilestone();
          notify(`ERP 订单 ${latest.code} 交付完成！+${latest.rewardCR} CR`, 'success');
        } else {
          notify(`ERP 急单 ${latest.code} 已超时（已刷新新订单）`, 'warning');
        }
        triggerAutoSave();
      }
      if (!prevVictory && game.victoryAchieved) {
        synth.playMilestone();
        notify('戴森壳层 100% 竣工 & 宇宙矩阵稳定产出 — 恭喜通关！', 'success');
        triggerAutoSave();
      }
      if (!prevChallengeDone && game.challenge?.completed) {
        const ch = CHALLENGES.find((c) => c.id === game.challenge?.challengeId);
        synth.playMilestone();
        notify(`挑战通关「${ch?.name ?? ''}」— 评级 ${game.challenge.rank}！`, 'success');
      }

      set((s) => ({ tickVersion: s.tickVersion + 1 }));
    },
  };
});
