// Crystal Boy phone → hub → PLAY (same pipe as fishing). See kit: launcher_armory.crystalboy /
// armory_service /armory/api/crystalboy.
import { getRandomBytes } from 'expo-crypto';
import { call } from '../armory';
import { getJSON, setJSON } from '../store';
import type { Cart } from './catalog';

export type LocalSave = {
  playtime: number;          // absolute seconds with input (same rule as in-game Crystal Boy)
  finished: boolean;
  state?: string;            // base64 wasmboy save-state JSON (phone continue)
  sav?: string;              // base64 battery .sav when we have one
  syncedAt?: number;
};

const key = (char: string, rom: string) => `cb.${char}.${rom}`;

export async function loadLocal(char: string, rom: string): Promise<LocalSave> {
  return (await getJSON<LocalSave | null>(key(char, rom), null)) || { playtime: 0, finished: false };
}

export async function saveLocal(char: string, rom: string, save: LocalSave) {
  await setJSON(key(char, rom), save);
}

const newId = () => 'cb' + Array.from(getRandomBytes(10), (b) => b.toString(16).padStart(2, '0')).join('');

function bytesToB64(bytes: Uint8Array): string {
  let bin = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    bin += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(bin);
}

export function stateToB64(state: unknown): string {
  const json = JSON.stringify(state);
  const bytes = new TextEncoder().encode(json);
  return bytesToB64(bytes);
}

export async function sendToHub(char: string, cart: Cart, save: LocalSave): Promise<{ ok?: boolean; error?: string; offline?: boolean }> {
  const body = {
    id: newId(),
    char,
    rom: cart.rom,
    title: cart.title,
    playtime: Math.max(0, Math.floor(save.playtime)),
    sav: save.sav || save.state || '',
    finished: !!save.finished || save.playtime >= cart.hours * 3600,
  };
  const out = await call('/crystalboy', body);
  if (out.ok) {
    save.syncedAt = Date.now();
    await saveLocal(char, cart.rom, save);
  }
  return out;
}

/** Pull the newest hub save for this character/ROM onto the phone (new device restore). */
export async function pullFromHub(char: string, cart: Cart): Promise<LocalSave | null> {
  const out = await call(`/crystalboy/saves?char=${encodeURIComponent(char)}`);
  if (out.error || !Array.isArray(out.saves)) return null;
  const hit = out.saves.find((s: any) => s.rom === cart.rom);
  if (!hit) return null;
  const local = await loadLocal(char, cart.rom);
  const playtime = Math.max(local.playtime, Number(hit.playtime) || 0);
  const next: LocalSave = {
    playtime,
    finished: !!(hit.finished || local.finished || playtime >= cart.hours * 3600),
    sav: hit.sav || local.sav,
    state: local.state,
    syncedAt: Date.now(),
  };
  // Hub sav may be wasmboy JSON state (we uploaded state as sav) — detect
  if (hit.sav) {
    try {
      const raw = atob(hit.sav);
      if (raw.startsWith('{') || raw.startsWith('[')) next.state = hit.sav;
      else next.sav = hit.sav;
    } catch {
      next.sav = hit.sav;
    }
  }
  await saveLocal(char, cart.rom, next);
  return next;
}
