import type { GameState } from '../types';
import { migrateToV2, wrapEnvelope } from './codec';
import type { SaveEnvelope, SaveSlotMeta, StorageProvider, StorageProviderCapabilities } from './types';

const DB_NAME = 'helios_hex_db_v2';
const DB_VERSION = 1;
const STORE_SAVES = 'saves';
const LEGACY_V1_KEY = 'dyson_hex_save_v1';
const FALLBACK_PREFIX = 'helios_hex_v2_slot_';
const MAX_SNAPSHOTS = 8;

interface StoredRecord {
  slotId: string;
  label: string;
  updatedAt: number;
  isSnapshot?: boolean;
  reason?: string;
  envelope: SaveEnvelope;
}

function hasIndexedDB(): boolean {
  return typeof indexedDB !== 'undefined';
}

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_SAVES)) {
        db.createObjectStore(STORE_SAVES, { keyPath: 'slotId' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error('Failed to open IndexedDB'));
  });
}

function toMeta(rec: StoredRecord): SaveSlotMeta {
  return {
    slotId: rec.slotId,
    label: rec.label,
    updatedAt: rec.updatedAt,
    simTime: rec.envelope.meta.simTime,
    credits: rec.envelope.meta.credits,
    dysonPowerMW: rec.envelope.meta.dysonPowerMW,
    buildingCount: rec.envelope.meta.buildingCount,
    isSnapshot: rec.isSnapshot,
    reason: rec.reason,
  };
}

export class IndexedDBProvider implements StorageProvider {
  readonly capabilities: StorageProviderCapabilities = {
    id: 'indexeddb',
    name: '本地无感存储 (IndexedDB)',
    description: '异步防抖自动存档 + 3 手动槽位 + 导入前回滚快照 + 多标签页写入锁',
    available: true,
    requiresConfig: false,
  };

  private dbPromise: Promise<IDBDatabase> | null = null;

  isConfigured(): boolean {
    return true;
  }

  private getDB(): Promise<IDBDatabase> {
    if (!this.dbPromise) {
      this.dbPromise = openDB();
    }
    return this.dbPromise;
  }

  private async putRecord(record: StoredRecord): Promise<void> {
    if (!hasIndexedDB()) {
      try {
        localStorage.setItem(FALLBACK_PREFIX + record.slotId, JSON.stringify(record));
      } catch {
        // Ignore storage quota error in fallback mode
      }
      return;
    }

    const db = await this.getDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_SAVES, 'readwrite');
      tx.objectStore(STORE_SAVES).put(record);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error('IDB put failed'));
    });
  }

  private async getRecord(slotId: string): Promise<StoredRecord | null> {
    if (!hasIndexedDB()) {
      try {
        const raw = localStorage.getItem(FALLBACK_PREFIX + slotId);
        return raw ? (JSON.parse(raw) as StoredRecord) : null;
      } catch {
        return null;
      }
    }

    const db = await this.getDB();
    return new Promise<StoredRecord | null>((resolve, reject) => {
      const tx = db.transaction(STORE_SAVES, 'readonly');
      const req = tx.objectStore(STORE_SAVES).get(slotId);
      req.onsuccess = () => resolve((req.result as StoredRecord | undefined) ?? null);
      req.onerror = () => reject(req.error ?? new Error('IDB get failed'));
    });
  }

  private async getAllRecords(): Promise<StoredRecord[]> {
    if (!hasIndexedDB()) {
      const records: StoredRecord[] = [];
      try {
        for (let i = 0; i < localStorage.length; i++) {
          const k = localStorage.key(i);
          if (k && k.startsWith(FALLBACK_PREFIX)) {
            const raw = localStorage.getItem(k);
            if (raw) records.push(JSON.parse(raw) as StoredRecord);
          }
        }
      } catch {
        // ignore
      }
      return records;
    }

    const db = await this.getDB();
    return new Promise<StoredRecord[]>((resolve, reject) => {
      const tx = db.transaction(STORE_SAVES, 'readonly');
      const req = tx.objectStore(STORE_SAVES).getAll();
      req.onsuccess = () => resolve((req.result as StoredRecord[]) ?? []);
      req.onerror = () => reject(req.error ?? new Error('IDB getAll failed'));
    });
  }

  async save(
    slotId: string,
    state: GameState,
    label = slotId === 'primary' ? '自动主存档' : slotId
  ): Promise<SaveSlotMeta> {
    const envelope = wrapEnvelope(state);
    const rec: StoredRecord = {
      slotId,
      label,
      updatedAt: envelope.savedAt,
      envelope,
    };
    await this.putRecord(rec);
    // Keep a lightweight backup mirror for primary slot
    if (slotId === 'primary') {
      await this.putRecord({
        ...rec,
        slotId: 'primary_backup',
        label: '主存档冗余校验备份',
      });
    }
    return toMeta(rec);
  }

  async createRollbackSnapshot(state: GameState, reason: string): Promise<SaveSlotMeta> {
    const ts = Date.now();
    const envelope = wrapEnvelope(state);
    const rec: StoredRecord = {
      slotId: `snap_${ts}`,
      label: `回滚快照 (${reason})`,
      updatedAt: ts,
      isSnapshot: true,
      reason,
      envelope,
    };
    await this.putRecord(rec);

    // Prune older snapshots beyond MAX_SNAPSHOTS
    const all = await this.getAllRecords();
    const snaps = all
      .filter((r) => r.isSnapshot || r.slotId.startsWith('snap_'))
      .sort((a, b) => b.updatedAt - a.updatedAt);
    for (const old of snaps.slice(MAX_SNAPSHOTS)) {
      await this.deleteSlot(old.slotId);
    }

    return toMeta(rec);
  }

  async load(slotId: string): Promise<GameState | null> {
    const rec = await this.getRecord(slotId);
    if (rec?.envelope?.state) {
      const migrated = migrateToV2(rec.envelope);
      if (migrated) return migrated;
    }

    // Fallback to backup mirror if primary was corrupted
    if (slotId === 'primary') {
      const backup = await this.getRecord('primary_backup');
      if (backup?.envelope?.state) {
        const migrated = migrateToV2(backup.envelope);
        if (migrated) return migrated;
      }
      // Seamless migration from v1 localStorage save if present
      if (typeof localStorage !== 'undefined') {
        try {
          const legacyRaw = localStorage.getItem(LEGACY_V1_KEY);
          if (legacyRaw) {
            const migrated = migrateToV2(JSON.parse(legacyRaw));
            if (migrated) return migrated;
          }
        } catch {
          // ignore corrupted legacy entry
        }
      }
    }

    return null;
  }

  async listSlots(): Promise<SaveSlotMeta[]> {
    const all = await this.getAllRecords();
    return all
      .filter((r) => r.slotId !== 'primary_backup')
      .map(toMeta)
      .sort((a, b) => b.updatedAt - a.updatedAt);
  }

  async deleteSlot(slotId: string): Promise<void> {
    if (!hasIndexedDB()) {
      try {
        localStorage.removeItem(FALLBACK_PREFIX + slotId);
      } catch {
        // ignore
      }
      return;
    }

    const db = await this.getDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_SAVES, 'readwrite');
      tx.objectStore(STORE_SAVES).delete(slotId);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error('IDB delete failed'));
    });
  }

  async clearAll(): Promise<void> {
    const all = await this.getAllRecords();
    for (const r of all) {
      await this.deleteSlot(r.slotId);
    }
    if (typeof localStorage !== 'undefined') {
      try {
        localStorage.removeItem(LEGACY_V1_KEY);
      } catch {
        // ignore
      }
    }
  }
}

/**
 * Multi-tab write-lease guard via BroadcastChannel.
 * Prevents two open browser tabs from silently overwriting each other's IndexedDB primary slot.
 */
export class MultiTabLeaseGuard {
  private readonly tabId: string;
  private channel: BroadcastChannel | null = null;
  private isOwner = true;
  private onConflictCallback?: () => void;

  constructor(onConflict?: () => void) {
    this.tabId = `tab_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    this.onConflictCallback = onConflict;

    if (typeof BroadcastChannel !== 'undefined') {
      try {
        this.channel = new BroadcastChannel('helios_hex_lease_v2');
        this.channel.onmessage = (ev: MessageEvent) => {
          const msg = ev.data as { type?: string; tabId?: string } | null;
          if (!msg || msg.tabId === this.tabId) return;
          if (msg.type === 'claim_lease') {
            this.isOwner = false;
            this.onConflictCallback?.();
          }
        };
        this.claimLease();
      } catch {
        this.channel = null;
      }
    }
  }

  claimLease(): void {
    this.isOwner = true;
    try {
      this.channel?.postMessage({ type: 'claim_lease', tabId: this.tabId });
    } catch {
      // ignore
    }
  }

  hasWriteLease(): boolean {
    return this.isOwner;
  }

  dispose(): void {
    try {
      this.channel?.close();
    } catch {
      // ignore
    }
    this.channel = null;
  }
}
