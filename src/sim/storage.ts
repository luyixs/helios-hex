import { recomputePlanetFields } from './fields';
import type { GameState } from './types';

const SAVE_KEY = 'dyson_hex_campaign_v1';
const RANKS_KEY = 'dyson_hex_ranks_v1';
const SAVE_VERSION = 1;

export function saveCampaign(state: GameState): void {
  if (state.mode !== 'campaign') return;
  try {
    state.lastSavedAt = Date.now();
    localStorage.setItem(SAVE_KEY, JSON.stringify(state));
    localStorage.setItem(RANKS_KEY, JSON.stringify(state.challengeBestRanks));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function loadCampaign(): { state: GameState; elapsedSeconds: number } | null {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as GameState;
    if (!parsed || parsed.version !== SAVE_VERSION || !parsed.planets?.terra) {
      return null;
    }
    for (const p of Object.values(parsed.planets)) {
      recomputePlanetFields(p, parsed);
    }
    const elapsedSeconds = Math.max(0, (Date.now() - (parsed.lastSavedAt || Date.now())) / 1000);
    return { state: parsed, elapsedSeconds };
  } catch {
    return null;
  }
}

export function clearCampaignSave(): void {
  try {
    localStorage.removeItem(SAVE_KEY);
  } catch {
    // noop
  }
}

export function saveChallengeRanks(ranks: Record<string, 'S' | 'A' | 'B'>): void {
  try {
    localStorage.setItem(RANKS_KEY, JSON.stringify(ranks));
  } catch {
    // noop
  }
}

export function loadChallengeRanks(): Record<string, 'S' | 'A' | 'B'> {
  try {
    const raw = localStorage.getItem(RANKS_KEY);
    if (!raw) return {};
    return JSON.parse(raw) as Record<string, 'S' | 'A' | 'B'>;
  } catch {
    return {};
  }
}

export function exportSaveJson(state: GameState): string {
  return JSON.stringify(state, null, 2);
}

export function parseSaveJson(json: string): GameState | null {
  try {
    const parsed = JSON.parse(json) as GameState;
    if (!parsed || parsed.version !== SAVE_VERSION || !parsed.planets) {
      return null;
    }
    if (Object.keys(parsed.planets).length === 0) return null;
    for (const p of Object.values(parsed.planets)) {
      recomputePlanetFields(p, parsed);
    }
    return parsed;
  } catch {
    return null;
  }
}
