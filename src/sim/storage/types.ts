import type { GameState } from '../types';

export type SaveSyncState = 'idle' | 'saving' | 'saved' | 'error' | 'conflict';

export interface SaveSlotMeta {
  slotId: string; // 'primary' | 'slot_1' | 'slot_2' | 'slot_3' | `snap_${number}`
  label: string;
  updatedAt: number;
  simTime: number;
  credits: number;
  dysonPowerMW: number;
  buildingCount: number;
  isSnapshot?: boolean;
  reason?: string;
}

export interface SaveEnvelope {
  format: 'helios_hex_v2';
  checksum: string;
  savedAt: number;
  meta: Omit<SaveSlotMeta, 'slotId' | 'label' | 'updatedAt'>;
  state: GameState;
}

export interface GistConfig {
  enabled: boolean;
  token: string; // Stored strictly in browser localStorage, never embedded in save payload
  gistId: string;
  lastSyncedAt: number | null;
  lastSyncDirection: 'upload' | 'download' | null;
}

export interface StorageProviderCapabilities {
  id: 'indexeddb' | 'github_gist' | 'serverless_cloud' | 'self_hosted_sql';
  name: string;
  description: string;
  available: boolean;
  requiresConfig: boolean;
}

/**
 * Unified storage provider contract supporting:
 * - Plan A: IndexedDB local seamless storage (Implemented)
 * - Plan B: GitHub Gist private cloud sync (Implemented)
 * - Plan C: Serverless Cloud (Cloudflare D1 / Supabase) (Reserved Adapter)
 * - Plan D: Self-Hosted SQLite / PostgreSQL API (Reserved Adapter)
 */
export interface StorageProvider {
  readonly capabilities: StorageProviderCapabilities;
  isConfigured(): boolean;
  save(slotId: string, state: GameState, label?: string): Promise<SaveSlotMeta>;
  load(slotId: string): Promise<GameState | null>;
  listSlots(): Promise<SaveSlotMeta[]>;
  deleteSlot?(slotId: string): Promise<void>;
}
