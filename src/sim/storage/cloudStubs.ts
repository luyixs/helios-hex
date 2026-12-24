import type { GameState } from '../types';
import type { SaveSlotMeta, StorageProvider, StorageProviderCapabilities } from './types';

export interface ServerlessCloudConfig {
  endpointUrl: string;
  apiKey?: string;
  userToken?: string;
}

/**
 * Reserved Plan C Adapter: Serverless Cloud Sync (e.g. Cloudflare Workers + D1 / Supabase).
 * Implements the exact same StorageProvider interface so future rollout requires zero UI/store rewrites.
 */
export class ServerlessCloudProvider implements StorageProvider {
  readonly capabilities: StorageProviderCapabilities = {
    id: 'serverless_cloud',
    name: '无服务器云存档 (方案 C · 预留接口)',
    description: '预留给 Cloudflare Workers + D1 / Supabase 匿名或账号云存档，支持多端自动同步与排行榜',
    available: false,
    requiresConfig: true,
  };

  private config: ServerlessCloudConfig | null = null;

  configure(cfg: ServerlessCloudConfig): void {
    this.config = cfg;
  }

  isConfigured(): boolean {
    return Boolean(this.config?.endpointUrl);
  }

  async save(_slotId: string, _state: GameState): Promise<SaveSlotMeta> {
    throw new Error('方案 C (Serverless Cloud) 适配器已预留，当前纯静态部署版本未绑定后端端点');
  }

  async load(_slotId: string): Promise<GameState | null> {
    throw new Error('方案 C (Serverless Cloud) 适配器已预留，当前纯静态部署版本未绑定后端端点');
  }

  async listSlots(): Promise<SaveSlotMeta[]> {
    return [];
  }
}

export interface SelfHostedSqlConfig {
  baseUrl: string; // e.g. https://erp.example.com/api/v1/saves
  bearerToken?: string;
}

/**
 * Reserved Plan D Adapter: Self-Hosted Backend (FastAPI / Node + SQLite / PostgreSQL).
 * Designed for Docker Compose self-hosting or enterprise MES/ERP training sandboxes.
 */
export class SelfHostedSqlProvider implements StorageProvider {
  readonly capabilities: StorageProviderCapabilities = {
    id: 'self_hosted_sql',
    name: '自托管数据库同步 (方案 D · 预留接口)',
    description: '预留给 Docker 自部署 SQLite / PostgreSQL 后端，支持跨团队蓝图库与历史审计日志',
    available: false,
    requiresConfig: true,
  };

  private config: SelfHostedSqlConfig | null = null;

  configure(cfg: SelfHostedSqlConfig): void {
    this.config = cfg;
  }

  isConfigured(): boolean {
    return Boolean(this.config?.baseUrl);
  }

  async save(_slotId: string, _state: GameState): Promise<SaveSlotMeta> {
    throw new Error('方案 D (Self-Hosted SQL) 适配器已预留，等待自托管服务配置');
  }

  async load(_slotId: string): Promise<GameState | null> {
    throw new Error('方案 D (Self-Hosted SQL) 适配器已预留，等待自托管服务配置');
  }

  async listSlots(): Promise<SaveSlotMeta[]> {
    return [];
  }
}
