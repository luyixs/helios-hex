import { createInitialCampaignState } from '../planets';
import type { GameState } from '../types';
import type { SaveEnvelope } from './types';

const SAVE_CODE_PREFIX_GZ = 'HHX2Z:';
const SAVE_CODE_PREFIX_PLAIN = 'HHX2J:';

export function computeChecksum(input: string): string {
  let hash = 0x811c9dc5;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0).toString(16).padStart(8, '0');
}

export function extractStateMeta(state: GameState): SaveEnvelope['meta'] {
  let buildingCount = 0;
  for (const p of Object.values(state.planets ?? {})) {
    buildingCount += Object.keys(p.buildings ?? {}).length;
  }
  return {
    simTime: Math.floor(state.simTime ?? 0),
    credits: Math.floor(state.credits ?? 0),
    dysonPowerMW: Math.round(state.dyson?.totalPowerMW ?? 0),
    buildingCount,
  };
}

export function sanitizeStateForSave(state: GameState): GameState {
  // Keep rolling history strictly bounded so save size stays tiny (< 80 KB)
  const copy: GameState = {
    ...state,
    version: 2,
    lastSavedAt: Date.now(),
    rateHistory: (state.rateHistory ?? []).slice(-60),
    orderHistory: (state.orderHistory ?? []).slice(-50),
  };
  return copy;
}

export function wrapEnvelope(state: GameState): SaveEnvelope {
  const clean = sanitizeStateForSave(state);
  const body = JSON.stringify(clean);
  return {
    format: 'helios_hex_v2',
    checksum: computeChecksum(body),
    savedAt: clean.lastSavedAt,
    meta: extractStateMeta(clean),
    state: clean,
  };
}

/**
 * Migrates raw parsed JSON (including legacy v1 saves or partial objects) into a valid v2 GameState.
 */
export function migrateToV2(raw: unknown): GameState | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;

  // Unwrap envelope if provided
  if (obj.format === 'helios_hex_v2' && obj.state && typeof obj.state === 'object') {
    return migrateToV2(obj.state);
  }

  // Legacy v1 save (no beltsL0 / sectors / orders): preserve credits/stockpile/techs on fresh v2 Terra
  if (obj.version === 1 || !obj.orders || !obj.planets) {
    const fresh = createInitialCampaignState();
    const oldStock = obj.stockpile as Record<string, number> | undefined;
    if (oldStock && typeof oldStock === 'object') {
      for (const [k, v] of Object.entries(oldStock)) {
        if (typeof v === 'number' && v > 0) {
          (fresh.stockpile as Record<string, number>)[k] = Math.max(
            (fresh.stockpile as Record<string, number>)[k] ?? 0,
            Math.floor(v)
          );
        }
      }
    }
    fresh.credits = 350; // Migration bonus so v1 players can expand immediately
    return fresh;
  }

  const candidate = obj as unknown as GameState;
  if (!candidate.planets || !candidate.activePlanetId || !candidate.planets[candidate.activePlanetId]) {
    return null;
  }

  // Ensure optional v2 fields exist on any partially upgraded save
  const fresh = createInitialCampaignState();
  return {
    ...fresh,
    ...candidate,
    version: 2,
    safetyThresholds: candidate.safetyThresholds ?? fresh.safetyThresholds,
    credits: typeof candidate.credits === 'number' ? candidate.credits : fresh.credits,
    reputation: typeof candidate.reputation === 'number' ? candidate.reputation : fresh.reputation,
    orders: Array.isArray(candidate.orders) ? candidate.orders : fresh.orders,
    orderHistory: Array.isArray(candidate.orderHistory) ? candidate.orderHistory.slice(-50) : [],
    onboardingStep: typeof candidate.onboardingStep === 'number' ? candidate.onboardingStep : 5,
    rateHistory: Array.isArray(candidate.rateHistory) ? candidate.rateHistory.slice(-60) : [],
    lastSavedAt: typeof candidate.lastSavedAt === 'number' ? candidate.lastSavedAt : Date.now(),
  };
}

function bytesToBase64(bytes: Uint8Array): string {
  let binary = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(binary);
}

function base64ToBytes(b64: string): Uint8Array {
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

/**
 * Encodes a GameState into a compact, checksummed Save Code (Gzip + Base64 when CompressionStream is available).
 */
export async function encodeSaveCode(state: GameState): Promise<string> {
  const envelope = wrapEnvelope(state);
  const json = JSON.stringify(envelope);
  const utf8 = new TextEncoder().encode(json);

  if (typeof CompressionStream !== 'undefined') {
    try {
      const cs = new CompressionStream('gzip');
      const bufPromise = new Response(cs.readable).arrayBuffer();
      const writer = cs.writable.getWriter();
      await writer.write(utf8);
      await writer.close();
      const buf = await bufPromise;
      return SAVE_CODE_PREFIX_GZ + bytesToBase64(new Uint8Array(buf));
    } catch {
      // Fallback to plain base64 below
    }
  }
  return SAVE_CODE_PREFIX_PLAIN + bytesToBase64(utf8);
}

/**
 * Decodes either a compressed Save Code (HHX2Z:...), plain Save Code (HHX2J:...), or raw JSON string.
 */
export async function decodeSaveCode(rawInput: string): Promise<{ state: GameState | null; error?: string }> {
  const trimmed = rawInput.trim();
  if (!trimmed) return { state: null, error: '存档码为空' };

  try {
    let jsonText = trimmed;

    if (trimmed.startsWith(SAVE_CODE_PREFIX_GZ)) {
      if (typeof DecompressionStream === 'undefined') {
        return { state: null, error: '当前环境不支持 Gzip 解压，请改用 JSON 文本导入' };
      }
      const bytes = base64ToBytes(trimmed.slice(SAVE_CODE_PREFIX_GZ.length));
      const ds = new DecompressionStream('gzip');
      const bufPromise = new Response(ds.readable).arrayBuffer();
      const writer = ds.writable.getWriter();
      await writer.write(bytes as unknown as BufferSource);
      await writer.close();
      const buf = await bufPromise;
      jsonText = new TextDecoder().decode(buf);
    } else if (trimmed.startsWith(SAVE_CODE_PREFIX_PLAIN)) {
      const bytes = base64ToBytes(trimmed.slice(SAVE_CODE_PREFIX_PLAIN.length));
      jsonText = new TextDecoder().decode(bytes);
    }

    const parsed = JSON.parse(jsonText) as Record<string, unknown>;
    if (parsed.format === 'helios_hex_v2' && typeof parsed.checksum === 'string' && parsed.state) {
      const expected = computeChecksum(JSON.stringify(parsed.state));
      if (expected !== parsed.checksum) {
        return { state: null, error: '存档校验失败（数据可能已截断或损坏）' };
      }
    }

    const migrated = migrateToV2(parsed);
    if (!migrated) return { state: null, error: '无法识别该存档结构' };
    return { state: migrated };
  } catch {
    return { state: null, error: '存档格式解析失败，请确认完整复制了存档码或 JSON' };
  }
}
