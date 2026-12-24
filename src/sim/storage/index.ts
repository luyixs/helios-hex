import type { GameState } from '../types';
import { SelfHostedSqlProvider, ServerlessCloudProvider } from './cloudStubs';
import { decodeSaveCode, encodeSaveCode, migrateToV2 } from './codec';
import { GitHubGistProvider, loadGistConfig, saveGistConfig } from './gistProvider';
import { IndexedDBProvider, MultiTabLeaseGuard } from './idbProvider';
import type { GistConfig, SaveSlotMeta, SaveSyncState, StorageProvider } from './types';

export * from './types';
export {
  decodeSaveCode,
  encodeSaveCode,
  migrateToV2,
  GitHubGistProvider,
  loadGistConfig,
  saveGistConfig,
  IndexedDBProvider,
  MultiTabLeaseGuard,
  ServerlessCloudProvider,
  SelfHostedSqlProvider,
};

/**
 * SeamlessSaveManager coordinates Plan A (silent debounced IndexedDB auto-save + snapshots + tab lock)
 * and Plan B (optional GitHub Gist sync), while registering reserved Plan C & D providers.
 */
export class SeamlessSaveManager {
  readonly idb = new IndexedDBProvider();
  readonly gist = new GitHubGistProvider();
  readonly serverless = new ServerlessCloudProvider();
  readonly selfHosted = new SelfHostedSqlProvider();

  private lease: MultiTabLeaseGuard | null = null;
  private debounceTimer: ReturnType<typeof setTimeout> | null = null;
  private statusListener?: (status: SaveSyncState, savedAt?: number) => void;
  private pendingState: GameState | null = null;

  getProviders(): StorageProvider[] {
    return [this.idb, this.gist, this.serverless, this.selfHosted];
  }

  attach(onStatus: (status: SaveSyncState, savedAt?: number) => void): void {
    this.statusListener = onStatus;
    if (!this.lease) {
      this.lease = new MultiTabLeaseGuard(() => {
        this.statusListener?.('conflict');
      });
    }
  }

  reclaimTabLease(): void {
    this.lease?.claimLease();
    this.statusListener?.('saved', Date.now());
  }

  hasWriteLease(): boolean {
    return this.lease ? this.lease.hasWriteLease() : true;
  }

  scheduleAutoSave(state: GameState, delayMs = 900): void {
    if (!this.hasWriteLease()) {
      this.statusListener?.('conflict');
      return;
    }
    this.pendingState = state;
    if (this.debounceTimer) clearTimeout(this.debounceTimer);
    this.debounceTimer = setTimeout(() => {
      void this.flushNow();
    }, delayMs);
  }

  async flushNow(explicitState?: GameState): Promise<boolean> {
    if (this.debounceTimer) {
      clearTimeout(this.debounceTimer);
      this.debounceTimer = null;
    }
    const target = explicitState ?? this.pendingState;
    if (!target) return false;
    if (!this.hasWriteLease()) {
      this.statusListener?.('conflict');
      return false;
    }
    this.pendingState = null;
    this.statusListener?.('saving');
    try {
      const meta = await this.idb.save('primary', target, '自动主存档');
      this.statusListener?.('saved', meta.updatedAt);
      return true;
    } catch {
      this.statusListener?.('error');
      return false;
    }
  }

  async loadPrimary(): Promise<GameState | null> {
    return this.idb.load('primary');
  }

  async saveManualSlot(slotIndex: 1 | 2 | 3, state: GameState, customLabel?: string): Promise<SaveSlotMeta> {
    const label = customLabel?.trim() || `手动存档槽 ${slotIndex}`;
    return this.idb.save(`slot_${slotIndex}`, state, label);
  }

  async loadSlotWithRollback(slotId: string, currentState: GameState): Promise<GameState | null> {
    const loaded = await this.idb.load(slotId);
    if (!loaded) return null;
    await this.idb.createRollbackSnapshot(currentState, `读取 ${slotId} 前备份`);
    await this.idb.save('primary', loaded, '自动主存档');
    return loaded;
  }

  async importSaveCodeWithRollback(
    code: string,
    currentState: GameState
  ): Promise<{ state: GameState | null; error?: string }> {
    const res = await decodeSaveCode(code);
    if (!res.state) return res;
    await this.idb.createRollbackSnapshot(currentState, '导入存档码前备份');
    await this.idb.save('primary', res.state, '自动主存档');
    return res;
  }

  async uploadToGist(state: GameState): Promise<SaveSlotMeta> {
    return this.gist.save('primary', state);
  }

  async downloadFromGistWithRollback(currentState: GameState): Promise<GameState> {
    const remote = await this.gist.load('primary');
    if (!remote) throw new Error('Gist 存档为空');
    await this.idb.createRollbackSnapshot(currentState, 'Gist 云端拉取前备份');
    await this.idb.save('primary', remote, '自动主存档');
    return remote;
  }

  updateGistConfig(patch: Partial<GistConfig>): GistConfig {
    return this.gist.updateConfig(patch);
  }

  getGistConfig(): GistConfig {
    return this.gist.getConfig();
  }

  async listLocalSlots(): Promise<SaveSlotMeta[]> {
    return this.idb.listSlots();
  }

  dispose(): void {
    if (this.debounceTimer) clearTimeout(this.debounceTimer);
    this.lease?.dispose();
    this.lease = null;
  }
}

export const saveManager = new SeamlessSaveManager();
