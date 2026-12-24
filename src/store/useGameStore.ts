import { create } from 'zustand';
import {
  createMagRail,
  demolishAt,
  loadDemoStarterFactory,
  manualCoreExtract,
  placeBuilding,
  removeMagRail,
  selectActiveTech,
  setBuildingRecipe,
  setLogisticsSlot,
  switchPlanet,
  terraformRift,
  toggleDepotUpload,
  toggleRayReceiverMode,
} from '../sim/actions';
import { TECHS } from '../sim/catalog';
import { fastForwardOffline, stepSimulation } from '../sim/engine';
import {
  CHALLENGES,
  createChallengeState,
  createInitialCampaignState,
} from '../sim/planets';
import {
  clearCampaignSave,
  loadCampaign,
  loadChallengeRanks,
  parseSaveJson,
  saveCampaign,
  saveChallengeRanks,
} from '../sim/storage';
import type {
  BuildingType,
  GameNotification,
  GameState,
  ItemId,
  LogisticsSlotMode,
  OfflineReport,
  OverlayMode,
  RecipeId,
  TechId,
  ToolId,
  VisualEvent,
} from '../sim/types';
import { synth } from '../audio/synth';

// Non-React mutable event queue so Canvas reads 60fps particles with zero React re-render overhead.
export const visualEventBus: VisualEvent[] = [];
export function pushVisualEvent(e: VisualEvent): void {
  if (visualEventBus.length < 400) {
    visualEventBus.push(e);
  }
}

export type ModalId = 'none' | 'tech' | 'dyson' | 'stats' | 'challenges' | 'save' | 'help';

export interface CameraRequest {
  seq: number;
  target: 'center';
}

interface GameStore {
  game: GameState;
  campaignBackup: GameState | null;
  selectedTool: ToolId;
  selectedHexKey: string | null;
  hoveredHexKey: string | null;
  hoveredDockTool: string | null;
  railStartHex: string | null;
  overlayMode: OverlayMode;
  activeModal: ModalId;
  notifications: GameNotification[];
  offlineReport: OfflineReport | null;
  muted: boolean;
  cameraRequest: CameraRequest;
  missionCollapsed: boolean;
  dockCategory: 'extract' | 'power' | 'production' | 'logistics' | 'dyson';
  tickVersion: number;

  // Controls
  setTool: (tool: ToolId) => void;
  setDockCategory: (cat: 'extract' | 'power' | 'production' | 'logistics' | 'dyson') => void;
  setSelectedHex: (key: string | null) => void;
  setHoveredHex: (key: string | null) => void;
  setHoveredDockTool: (id: string | null) => void;
  setRailStartHex: (key: string | null) => void;
  setOverlayMode: (mode: OverlayMode) => void;
  setActiveModal: (modal: ModalId) => void;
  setSpeed: (speed: 0 | 1 | 2 | 4) => void;
  toggleMute: () => void;
  toggleMissionCollapsed: () => void;
  requestResetCamera: () => void;
  dismissOfflineReport: () => void;
  dismissNotification: (id: string) => void;
  notify: (message: string, kind?: 'info' | 'success' | 'warning') => void;

  // Simulation actions
  handleHexClick: (hexKey: string) => void;
  handleHexRightClick: (hexKey: string) => void;
  handleEyedropper: (hexKey: string) => void;
  changeRecipe: (buildingId: string, recipeId: RecipeId) => void;
  updateLogisticsSlot: (
    buildingId: string,
    slotIndex: number,
    item: ItemId | null,
    mode: LogisticsSlotMode
  ) => void;
  flipRayMode: (buildingId: string) => void;
  flipDepotUpload: (buildingId: string) => void;
  deleteRail: (railId: string) => void;
  extractCore: () => void;
  chooseTech: (techId: TechId | null) => void;
  changePlanet: (planetId: string) => void;
  applyDemoStarter: () => void;

  // Mode & save management
  startChallenge: (challengeId: string) => void;
  exitChallengeToCampaign: () => void;
  restartCurrentChallenge: () => void;
  newCampaignGame: () => void;
  saveNow: () => void;
  importCampaignJson: (raw: string) => boolean;
  tick: (dtSec: number) => void;
}

let notifSeq = 1;
let lastLaunchSound = 0;

function loadBootState(): { state: GameState; offline: OfflineReport | null } {
  const loaded = loadCampaign();
  if (loaded) {
    let offline: OfflineReport | null = null;
    if (loaded.elapsedSeconds >= 60) {
      offline = fastForwardOffline(loaded.state, loaded.elapsedSeconds);
    }
    return { state: loaded.state, offline };
  }
  const fresh = createInitialCampaignState();
  fresh.challengeBestRanks = loadChallengeRanks();
  return { state: fresh, offline: null };
}

const boot = loadBootState();

function cloneStateShallow(s: GameState): GameState {
  // We mutate simulation state in-place for high performance, then bump tickVersion
  // so React subscribes cleanly while avoiding deep-clone overhead every 100ms.
  return s;
}

export const useGameStore = create<GameStore>((set, get) => ({
  game: boot.state,
  campaignBackup: null,
  selectedTool: 'select',
  selectedHexKey: null,
  hoveredHexKey: null,
  hoveredDockTool: null,
  railStartHex: null,
  overlayMode: 'standard',
  activeModal: 'none',
  notifications: [],
  offlineReport: boot.offline,
  muted: false,
  cameraRequest: { seq: 0, target: 'center' },
  missionCollapsed: false,
  dockCategory: 'extract',
  tickVersion: 0,

  notify: (message, kind = 'info') => {
    const id = `n_${notifSeq++}`;
    const note: GameNotification = { id, message, kind, timestamp: Date.now() };
    set((s) => ({
      notifications: [...s.notifications.slice(-3), note],
    }));
    setTimeout(() => {
      set((s) => ({
        notifications: s.notifications.filter((n) => n.id !== id),
      }));
    }, 3600);
  },

  dismissNotification: (id) =>
    set((s) => ({ notifications: s.notifications.filter((n) => n.id !== id) })),

  setTool: (tool) => {
    synth.playClick();
    set({
      selectedTool: tool,
      railStartHex: tool === 'rail' ? get().railStartHex : null,
    });
  },

  setDockCategory: (cat) => set({ dockCategory: cat }),
  setSelectedHex: (key) => set({ selectedHexKey: key }),
  setHoveredHex: (key) => {
    if (get().hoveredHexKey !== key) set({ hoveredHexKey: key });
  },
  setHoveredDockTool: (id) => {
    if (get().hoveredDockTool !== id) set({ hoveredDockTool: id });
  },
  setRailStartHex: (key) => set({ railStartHex: key }),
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
  toggleMissionCollapsed: () => set((s) => ({ missionCollapsed: !s.missionCollapsed })),
  requestResetCamera: () =>
    set((s) => ({ cameraRequest: { seq: s.cameraRequest.seq + 1, target: 'center' } })),
  dismissOfflineReport: () => set({ offlineReport: null }),

  handleHexClick: (hexKey) => {
    const { game, selectedTool, railStartHex, notify } = get();
    const planet = game.planets[game.activePlanetId];
    if (!planet) return;
    const tile = planet.tiles[hexKey];
    if (!tile) return;

    if (selectedTool === 'select') {
      if (tile.buildingId) {
        synth.playClick();
        set({ selectedHexKey: hexKey });
      } else {
        set({ selectedHexKey: null });
      }
      return;
    }

    if (selectedTool === 'demolish') {
      const res = demolishAt(game, hexKey, pushVisualEvent);
      if (res.ok) {
        synth.playDemolish();
        if (get().selectedHexKey === hexKey) set({ selectedHexKey: null });
        saveCampaign(game);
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
        synth.playPlace();
        notify('裂谷已重塑为可建造平地', 'success');
        saveCampaign(game);
      } else {
        synth.playError();
        notify(res.reason ?? '无法重塑', 'warning');
      }
      set((s) => ({ tickVersion: s.tickVersion + 1 }));
      return;
    }

    if (selectedTool === 'rail') {
      if (!tile.buildingId) {
        if (railStartHex) {
          set({ railStartHex: null });
          notify('已取消磁轨起点', 'info');
        } else {
          notify('请点击起点建筑', 'info');
        }
        return;
      }
      if (!railStartHex) {
        set({ railStartHex: hexKey });
        synth.playClick();
        return;
      }
      if (railStartHex === hexKey) {
        set({ railStartHex: null });
        return;
      }
      const res = createMagRail(game, railStartHex, hexKey);
      if (res.ok) {
        synth.playRail();
        notify('定向磁轨已铺设', 'success');
        set({ railStartHex: null });
        saveCampaign(game);
      } else {
        synth.playError();
        notify(res.reason ?? '磁轨连接失败', 'warning');
      }
      set((s) => ({ tickVersion: s.tickVersion + 1 }));
      return;
    }

    // Placing a building
    const bType = selectedTool as BuildingType;
    if (tile.buildingId) {
      // Friendly UX: clicking existing building while in build mode selects it for inspection!
      set({ selectedHexKey: hexKey });
      return;
    }
    const res = placeBuilding(game, hexKey, bType, pushVisualEvent);
    if (res.ok) {
      synth.playPlace();
      set({ selectedHexKey: hexKey });
      saveCampaign(game);
    } else {
      synth.playError();
      notify(res.reason ?? '无法建造', 'warning');
    }
    set((s) => ({ tickVersion: s.tickVersion + 1 }));
  },

  handleHexRightClick: (hexKey) => {
    const { game, selectedTool, railStartHex, notify } = get();
    if (railStartHex) {
      set({ railStartHex: null });
      return;
    }
    if (selectedTool !== 'select') {
      set({ selectedTool: 'select' });
      return;
    }
    // Right-click in select mode directly demolishes (100% refund!)
    const res = demolishAt(game, hexKey, pushVisualEvent);
    if (res.ok) {
      synth.playDemolish();
      if (get().selectedHexKey === hexKey) set({ selectedHexKey: null });
      saveCampaign(game);
    } else if (res.reason && res.reason !== '无可拆除目标') {
      notify(res.reason, 'warning');
    }
    set((s) => ({ tickVersion: s.tickVersion + 1 }));
  },

  handleEyedropper: (hexKey) => {
    const { game } = get();
    const planet = game.planets[game.activePlanetId];
    const bid = planet?.tiles[hexKey]?.buildingId;
    if (!bid) return;
    const b = planet.buildings[bid];
    if (!b || b.type === 'core') return;
    synth.playClick();
    set({ selectedTool: b.type });
  },

  changeRecipe: (buildingId, recipeId) => {
    const g = get().game;
    setBuildingRecipe(g, buildingId, recipeId);
    synth.playClick();
    saveCampaign(g);
    set((s) => ({ tickVersion: s.tickVersion + 1 }));
  },

  updateLogisticsSlot: (buildingId, slotIndex, item, mode) => {
    const g = get().game;
    setLogisticsSlot(g, buildingId, slotIndex, item, mode);
    synth.playClick();
    saveCampaign(g);
    set((s) => ({ tickVersion: s.tickVersion + 1 }));
  },

  flipRayMode: (buildingId) => {
    const { game, notify } = get();
    const res = toggleRayReceiverMode(game, buildingId);
    if (!res.ok) {
      synth.playError();
      notify(res.reason ?? '切换失败', 'warning');
    } else {
      synth.playClick();
      saveCampaign(game);
    }
    set((s) => ({ tickVersion: s.tickVersion + 1 }));
  },

  flipDepotUpload: (buildingId) => {
    const g = get().game;
    toggleDepotUpload(g, buildingId);
    synth.playClick();
    saveCampaign(g);
    set((s) => ({ tickVersion: s.tickVersion + 1 }));
  },

  deleteRail: (railId) => {
    const g = get().game;
    removeMagRail(g, railId);
    synth.playDemolish();
    saveCampaign(g);
    set((s) => ({ tickVersion: s.tickVersion + 1 }));
  },

  extractCore: () => {
    const { game, notify } = get();
    const res = manualCoreExtract(game);
    if (res.ok) {
      synth.playPlace();
      notify('应急开采：+6 铁块, +4 铜块', 'success');
    }
    set((s) => ({ tickVersion: s.tickVersion + 1 }));
  },

  chooseTech: (techId) => {
    const { game, notify } = get();
    const res = selectActiveTech(game, techId);
    if (res.ok) {
      synth.playClick();
      if (techId) notify(`已切换研究目标：${TECHS[techId].name}`, 'info');
      saveCampaign(game);
    } else if (res.reason) {
      synth.playError();
      notify(res.reason, 'warning');
    }
    set((s) => ({ tickVersion: s.tickVersion + 1 }));
  },

  changePlanet: (planetId) => {
    const { game, notify } = get();
    const res = switchPlanet(game, planetId);
    if (res.ok) {
      synth.playClick();
      set({ selectedHexKey: null, railStartHex: null });
      get().requestResetCamera();
      saveCampaign(game);
    } else if (res.reason) {
      synth.playError();
      notify(res.reason, 'warning');
    }
    set((s) => ({ tickVersion: s.tickVersion + 1 }));
  },

  applyDemoStarter: () => {
    const { game, notify } = get();
    const res = loadDemoStarterFactory(game);
    if (res.ok) {
      synth.playTechUnlock();
      notify('已部署母星示范产线（邻接自动流转 + 燃煤发电）', 'success');
      saveCampaign(game);
      get().requestResetCamera();
    } else if (res.reason) {
      notify(res.reason, 'warning');
    }
    set((s) => ({ tickVersion: s.tickVersion + 1 }));
  },

  startChallenge: (challengeId) => {
    const { game, campaignBackup } = get();
    const backup = game.mode === 'campaign' ? game : campaignBackup;
    if (backup && backup.mode === 'campaign') {
      saveCampaign(backup);
    }
    const ranks = backup?.challengeBestRanks ?? loadChallengeRanks();
    const chState = createChallengeState(challengeId, ranks);
    synth.playClick();
    set({
      campaignBackup: backup ?? null,
      game: chState,
      selectedTool: 'select',
      selectedHexKey: null,
      railStartHex: null,
      activeModal: 'none',
    });
    get().requestResetCamera();
  },

  exitChallengeToCampaign: () => {
    const { campaignBackup, game } = get();
    const nextCampaign =
      campaignBackup ??
      loadCampaign()?.state ??
      createInitialCampaignState();
    nextCampaign.challengeBestRanks = {
      ...nextCampaign.challengeBestRanks,
      ...game.challengeBestRanks,
    };
    saveChallengeRanks(nextCampaign.challengeBestRanks);
    saveCampaign(nextCampaign);
    synth.playClick();
    set({
      game: cloneStateShallow(nextCampaign),
      campaignBackup: null,
      selectedTool: 'select',
      selectedHexKey: null,
      railStartHex: null,
      activeModal: 'none',
    });
    get().requestResetCamera();
  },

  restartCurrentChallenge: () => {
    const { game } = get();
    if (game.mode !== 'challenge' || !game.challenge) return;
    const next = createChallengeState(game.challenge.challengeId, game.challengeBestRanks);
    synth.playClick();
    set({
      game: next,
      selectedHexKey: null,
      railStartHex: null,
    });
  },

  newCampaignGame: () => {
    clearCampaignSave();
    const ranks = loadChallengeRanks();
    const fresh = createInitialCampaignState();
    fresh.challengeBestRanks = ranks;
    saveCampaign(fresh);
    synth.playClick();
    set({
      game: fresh,
      campaignBackup: null,
      selectedTool: 'select',
      selectedHexKey: null,
      railStartHex: null,
      activeModal: 'none',
      offlineReport: null,
    });
    get().requestResetCamera();
  },

  saveNow: () => {
    const { game, notify } = get();
    if (game.mode !== 'campaign') {
      notify('挑战模式不覆盖主线存档', 'info');
      return;
    }
    saveCampaign(game);
    synth.playClick();
    notify('主线进度已保存至本地浏览器', 'success');
  },

  importCampaignJson: (raw) => {
    const { notify } = get();
    const parsed = parseSaveJson(raw);
    if (!parsed) {
      synth.playError();
      notify('存档 JSON 格式无效', 'warning');
      return false;
    }
    saveCampaign(parsed);
    synth.playTechUnlock();
    set({
      game: parsed,
      campaignBackup: null,
      selectedHexKey: null,
      railStartHex: null,
      activeModal: 'none',
    });
    get().requestResetCamera();
    notify('已成功导入存档', 'success');
    return true;
  },

  tick: (dtSec) => {
    const { game, notify } = get();
    if (game.speed === 0) return;

    const scaledDt = dtSec * game.speed;
    const unlockedNow: TechId[] = [];
    const prevMilestones = game.completedMilestones.length;
    const prevChDone = game.challenge?.completed ?? false;
    const prevVictory = game.victoryAchieved;

    stepSimulation(
      game,
      scaledDt,
      (ev) => {
        pushVisualEvent(ev);
        if (ev.planetId === game.activePlanetId) {
          const now = performance.now();
          if (ev.kind === 'launch_sail' && now - lastLaunchSound > 350) {
            lastLaunchSound = now;
            synth.playLaunchSail();
          } else if (ev.kind === 'launch_rocket') {
            synth.playLaunchRocket();
          }
        }
      },
      unlockedNow
    );

    if (unlockedNow.length > 0) {
      synth.playTechUnlock();
      for (const tid of unlockedNow) {
        notify(`科技完成：${TECHS[tid].name}`, 'success');
      }
      saveCampaign(game);
    }

    if (game.completedMilestones.length > prevMilestones) {
      synth.playPlace();
      notify('里程碑完成！已发放物资奖励', 'success');
    }

    if (!prevVictory && game.victoryAchieved) {
      synth.playVictory();
      notify('星环工程完成！已解锁无尽超频模式', 'success');
      saveCampaign(game);
    }

    if (!prevChDone && game.challenge?.completed) {
      synth.playVictory();
      saveChallengeRanks(game.challengeBestRanks);
      const def = CHALLENGES.find((c) => c.id === game.challenge!.challengeId);
      notify(`挑战完成「${def?.name ?? ''}」— 评级 ${game.challenge.rank}`, 'success');
    }

    set((s) => ({ tickVersion: s.tickVersion + 1 }));
  },
}));
