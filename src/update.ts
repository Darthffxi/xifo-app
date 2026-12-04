// Phone updates come from your Darthffxi/xifo-app releases (upstream + Crystal Boy layered on top).
// Official Hurami89 releases are pulled into that branch daily — do not install them directly or Crystal Boy is lost.
import { Platform } from 'react-native';
import Constants from 'expo-constants';
import { appReleaseApis } from './store';

export const APP_VERSION = Constants.expoConfig?.version || '1.0.0';
export type Update = { tag: string; url: string };

/** Compare v1.8.0 / 1.8.0.2 style tags; every numeric segment counts (personal builds use a 4th). */
export const newer = (a: string, b: string) => {
  const pa = a.replace(/^v/, '').split('.').map((x) => parseInt(x, 10) || 0);
  const pb = b.replace(/^v/, '').split('.').map((x) => parseInt(x, 10) || 0);
  const n = Math.max(pa.length, pb.length, 3);
  for (let i = 0; i < n; i++) if ((pa[i] || 0) !== (pb[i] || 0)) return (pa[i] || 0) > (pb[i] || 0);
  return false;
};

async function fetchLatest(url: string, signal: AbortSignal): Promise<Update | null> {
  const r = await fetch(url, { signal, headers: { Accept: 'application/vnd.github+json' } });
  if (!r.ok) return null;
  const a = await r.json();
  if (!a?.tag_name) return null;
  const apk = a.assets?.find((x: { name?: string }) => String(x.name).endsWith('.apk'));
  return { tag: a.tag_name, url: apk?.browser_download_url || a.html_url };
}

/** Newest personal release with an APK, null when this install is current, 'error' when GitHub is unreachable. */
export async function checkUpdate(): Promise<Update | null | 'error'> {
  if (Platform.OS === 'web') return null;
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), 10000);
  try {
    const results = await Promise.allSettled(appReleaseApis().map((url) => fetchLatest(url, ctrl.signal)));
    clearTimeout(t);
    const found: Update[] = [];
    for (const r of results) if (r.status === 'fulfilled' && r.value) found.push(r.value);
    if (!found.length) return 'error';
    let best = found[0];
    for (const u of found.slice(1)) if (newer(u.tag, best.tag)) best = u;
    return newer(best.tag, APP_VERSION) ? best : null;
  } catch {
    clearTimeout(t);
    return 'error';
  }
}

// (2026-11-29, Altair: "I have to get android to let me download and run a file before it'll let me update ... they
// reset after like 15m") On Android the app now downloads the new APK itself and opens the system installer with it,
// so Android asks once to let *this app* install updates (Settings > Apps > XI Forever > Install unknown apps) instead
// of asking for the browser every time. Anything that goes wrong falls back to opening the link as before.
export async function installUpdate(u: Update, say: (text: string) => void = () => {}): Promise<void> {
  const { Linking } = require('react-native');
  const viaBrowser = () => Linking.openURL(u.url).catch(() => {});
  if (Platform.OS !== 'android' || !/\.apk(\?|$)/i.test(u.url)) return viaBrowser();
  try {
    const FS = require('expo-file-system');
    const IL = require('expo-intent-launcher');
    say(`Downloading ${u.tag}...`);
    const dest = new FS.File(FS.Paths.cache, 'xifo-update.apk');
    try { if (dest.exists) dest.delete(); } catch { /* an old download that can't be removed is overwritten below */ }
    const file = await FS.File.downloadFileAsync(u.url, dest, { idempotent: true });
    const contentUri = file.info?.().contentUri || file.contentUri;
    if (!contentUri) throw new Error('no content uri');
    say('Opening the installer...');
    await IL.startActivityAsync('android.intent.action.VIEW', {
      data: contentUri,
      type: 'application/vnd.android.package-archive',
      flags: 1,                                    // FLAG_GRANT_READ_URI_PERMISSION: the installer may read the file
    });
    say('');
  } catch {
    say('');
    viaBrowser();
  }
}
