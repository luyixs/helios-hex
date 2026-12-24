import type { GameState } from '../types';
import { migrateToV2, wrapEnvelope } from './codec';
import type { GistConfig, SaveSlotMeta, StorageProvider, StorageProviderCapabilities } from './types';

const GIST_CONFIG_KEY = 'helios_hex_gist_config_v2';
const GIST_FILENAME = 'helios-hex-save.json';
const GIST_API_BASE = 'https://api.github.com/gists';

export function loadGistConfig(): GistConfig {
  if (typeof localStorage === 'undefined') {
    return { enabled: false, token: '', gistId: '', lastSyncedAt: null, lastSyncDirection: null };
  }
  try {
    const raw = localStorage.getItem(GIST_CONFIG_KEY);
    if (!raw) {
      return { enabled: false, token: '', gistId: '', lastSyncedAt: null, lastSyncDirection: null };
    }
    const parsed = JSON.parse(raw) as Partial<GistConfig>;
    return {
      enabled: Boolean(parsed.enabled),
      token: typeof parsed.token === 'string' ? parsed.token : '',
      gistId: typeof parsed.gistId === 'string' ? parsed.gistId : '',
      lastSyncedAt: typeof parsed.lastSyncedAt === 'number' ? parsed.lastSyncedAt : null,
      lastSyncDirection: parsed.lastSyncDirection ?? null,
    };
  } catch {
    return { enabled: false, token: '', gistId: '', lastSyncedAt: null, lastSyncDirection: null };
  }
}

export function saveGistConfig(cfg: GistConfig): void {
  if (typeof localStorage === 'undefined') return;
  try {
    localStorage.setItem(GIST_CONFIG_KEY, JSON.stringify(cfg));
  } catch {
    // ignore quota error
  }
}

export class GitHubGistProvider implements StorageProvider {
  readonly capabilities: StorageProviderCapabilities = {
    id: 'github_gist',
    name: 'GitHub Gist 私有云同步 (方案 B)',
    description: '使用你自己的 GitHub Fine-grained / Classic PAT (仅需 gist 权限)，将存档直传个人私有 Gist，零中转服务器',
    available: true,
    requiresConfig: true,
  };

  private config: GistConfig;

  constructor(config?: GistConfig) {
    this.config = config ?? loadGistConfig();
  }

  getConfig(): GistConfig {
    return { ...this.config };
  }

  updateConfig(patch: Partial<GistConfig>): GistConfig {
    this.config = { ...this.config, ...patch };
    saveGistConfig(this.config);
    return this.getConfig();
  }

  isConfigured(): boolean {
    return Boolean(this.config.token.trim());
  }

  private headers(): Record<string, string> {
    return {
      Accept: 'application/vnd.github+json',
      Authorization: `Bearer ${this.config.token.trim()}`,
      'Content-Type': 'application/json',
      'X-GitHub-Api-Version': '2022-11-28',
    };
  }

  async save(_slotId: string, state: GameState, label = 'GitHub Gist 云端存档'): Promise<SaveSlotMeta> {
    if (!this.isConfigured()) {
      throw new Error('请先配置 GitHub Personal Access Token (需勾选 gist 权限)');
    }
    const envelope = wrapEnvelope(state);
    const content = JSON.stringify(envelope, null, 2);

    const isUpdate = Boolean(this.config.gistId.trim());
    const url = isUpdate ? `${GIST_API_BASE}/${encodeURIComponent(this.config.gistId.trim())}` : GIST_API_BASE;
    const method = isUpdate ? 'PATCH' : 'POST';

    const body = isUpdate
      ? {
          description: `HeliosHex 星环智造 私有云存档 (自动更新)`,
          files: { [GIST_FILENAME]: { content } },
        }
      : {
          description: `HeliosHex 星环智造 私有云存档`,
          public: false,
          files: { [GIST_FILENAME]: { content } },
        };

    const res = await fetch(url, {
      method,
      headers: this.headers(),
      body: JSON.stringify(body),
    });

    if (!res.ok) {
      const errText = await res.text().catch(() => '');
      throw new Error(`GitHub Gist 上传失败 (HTTP ${res.status}): ${errText.slice(0, 120)}`);
    }

    const data = (await res.json()) as { id?: string; updated_at?: string };
    const nextGistId = data.id ?? this.config.gistId;
    const now = Date.now();
    this.updateConfig({
      enabled: true,
      gistId: nextGistId,
      lastSyncedAt: now,
      lastSyncDirection: 'upload',
    });

    return {
      slotId: `gist:${nextGistId}`,
      label,
      updatedAt: now,
      simTime: envelope.meta.simTime,
      credits: envelope.meta.credits,
      dysonPowerMW: envelope.meta.dysonPowerMW,
      buildingCount: envelope.meta.buildingCount,
    };
  }

  async load(_slotId = 'primary'): Promise<GameState | null> {
    if (!this.isConfigured()) {
      throw new Error('请先填写 GitHub Token');
    }
    const gistId = this.config.gistId.trim();
    if (!gistId) {
      throw new Error('请先填写 Gist ID（或先执行一次上传自动创建私有 Gist）');
    }

    const res = await fetch(`${GIST_API_BASE}/${encodeURIComponent(gistId)}`, {
      method: 'GET',
      headers: this.headers(),
    });
    if (!res.ok) {
      throw new Error(`GitHub Gist 拉取失败 (HTTP ${res.status})`);
    }
    const data = (await res.json()) as {
      files?: Record<string, { content?: string; raw_url?: string; truncated?: boolean }>;
    };
    const file = data.files?.[GIST_FILENAME];
    if (!file) {
      throw new Error(`该 Gist 中未找到 ${GIST_FILENAME}`);
    }

    let rawText = file.content ?? '';
    if (file.truncated && file.raw_url) {
      const rawRes = await fetch(file.raw_url);
      if (rawRes.ok) rawText = await rawRes.text();
    }

    const parsed = JSON.parse(rawText);
    const migrated = migrateToV2(parsed);
    if (!migrated) {
      throw new Error('Gist 存档结构无法解析');
    }

    this.updateConfig({
      enabled: true,
      lastSyncedAt: Date.now(),
      lastSyncDirection: 'download',
    });
    return migrated;
  }

  async listSlots(): Promise<SaveSlotMeta[]> {
    if (!this.isConfigured() || !this.config.gistId.trim()) return [];
    return [
      {
        slotId: `gist:${this.config.gistId.trim()}`,
        label: 'GitHub Gist 私有云存档',
        updatedAt: this.config.lastSyncedAt ?? 0,
        simTime: 0,
        credits: 0,
        dysonPowerMW: 0,
        buildingCount: 0,
      },
    ];
  }
}
