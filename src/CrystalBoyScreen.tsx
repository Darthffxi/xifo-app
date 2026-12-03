// CRYSTAL BOY (Play tab): play the packaged Jueno / Dragonland games on your phone. Ownership comes from the
// character card (Crystal Boy item + cartridges in bags). Playtime and battery saves go to xiforever.com and land
// in Ashita's crystalboy config at the launcher's next PLAY — same pipe as fishing.
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Btn, F, Pane, T, Win } from './ui';
import { Card, cachedMe, me } from './armory';
import { PairBox } from './MeScreen';
import { TH } from './theme';
import { CARTS, Cart, fmtPlay, loadRomBytes } from './crystalboy/catalog';
import Emulator from './crystalboy/Emulator';
import { LocalSave, loadLocal, pullFromHub, saveLocal, sendToHub } from './crystalboy/sync';

function b64ToBuf(b64: string): ArrayBuffer | null {
  try {
    const bin = atob(b64);
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out.buffer;
  } catch { return null; }
}
function bufToB64(buf: ArrayBuffer): string {
  const bytes = new Uint8Array(buf);
  let bin = '';
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(bin);
}

export default function CrystalBoyScreen({ cardsHint, goMe, active = true }: {
  cardsHint: Card[] | null; goMe: () => void; active?: boolean;
}) {
  const [cards, setCards] = useState<Card[] | null>(cardsHint);
  const [unpaired, setUnpaired] = useState(false);
  const [who, setWho] = useState<string | null>(null);
  const [cart, setCart] = useState<Cart | null>(null);
  const [rom, setRom] = useState<Uint8Array | null>(null);
  const [battery, setBattery] = useState<ArrayBuffer | null>(null);
  const [save, setSave] = useState<LocalSave>({ playtime: 0, finished: false });
  const [note, setNote] = useState('');
  const [sending, setSending] = useState('');
  const [loading, setLoading] = useState(false);
  const playRef = useRef(save);
  playRef.current = save;
  const lastInput = useRef(0);
  const tickRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => { if (cardsHint) setCards(cardsHint); }, [cardsHint]);
  useEffect(() => {
    (async () => {
      const cached = await cachedMe();
      if (cached && !cards) setCards(cached.cards);
      const out = await me();
      if (out.unpaired) setUnpaired(true);
      if (out.cards) { setCards(out.cards); setUnpaired(false); }
      setWho((w) => w || (out.cards || cached?.cards || [])[0]?.name || null);
    })();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const card = cards?.find((c) => c.name === who) || null;
  const ownedIds = new Set((card?.crystalboy?.carts || []).map((c) => c.id));
  const hasDevice = !!card?.crystalboy?.device || ownedIds.size > 0;
  // Dev convenience: if the card has no crystalboy field yet (old hub), show all carts so the screen is usable.
  const list = card?.crystalboy
    ? CARTS.filter((c) => ownedIds.has(c.id))
    : CARTS;

  const openCart = async (c: Cart) => {
    if (!who) return;
    setLoading(true); setNote(''); setRom(null); setCart(c);
    try {
      let local = await loadLocal(who, c.rom);
      try {
        const pulled = await pullFromHub(who, c);
        if (pulled) local = pulled;
      } catch {}
      setSave(local);
      playRef.current = local;
      setBattery(local.sav ? b64ToBuf(local.sav) : null);
      const bytes = await loadRomBytes(c);
      setRom(bytes);
    } catch (e: any) {
      setNote(e?.message || 'Could not load the cartridge.');
      setCart(null);
    } finally {
      setLoading(false);
    }
  };

  const closeCart = async () => {
    if (who && cart) {
      const s = { ...playRef.current };
      s.finished = s.finished || s.playtime >= cart.hours * 3600;
      await saveLocal(who, cart.rom, s);
      setSending('Sending…');
      const out = await sendToHub(who, cart, s);
      setSending(out.ok ? 'Saved to xiforever.com — PRESS PLAY in the launcher to take it in.'
        : (out.error || 'Could not send.'));
    }
    setRom(null); setCart(null); setBattery(null);
  };

  // Count playtime only while keys were pressed recently (same 2-minute rule as in-game Crystal Boy).
  useEffect(() => {
    if (!cart || !active || !rom) return;
    tickRef.current = setInterval(() => {
      const now = Date.now() / 1000;
      if (now - lastInput.current > 120) return;
      setSave((s) => {
        const next = { ...s, playtime: s.playtime + 1 };
        if (cart && next.playtime >= cart.hours * 3600) next.finished = true;
        playRef.current = next;
        return next;
      });
    }, 1000);
    return () => { if (tickRef.current) clearInterval(tickRef.current); };
  }, [cart, active, rom]);

  // Persist locally every minute
  useEffect(() => {
    if (!who || !cart) return;
    const t = setInterval(() => { saveLocal(who, cart.rom, playRef.current); }, 60000);
    return () => clearInterval(t);
  }, [who, cart]);

  const onBattery = useCallback((sav: ArrayBuffer) => {
    setSave((s) => {
      const next = { ...s, sav: bufToB64(sav) };
      playRef.current = next;
      return next;
    });
  }, []);

  const onInput = useCallback(() => { lastInput.current = Date.now() / 1000; }, []);

  if (unpaired) {
    return (
      <ScrollView contentContainerStyle={st.pad}>
        <Win title="Crystal Boy"><PairBox onPaired={() => { setUnpaired(false); goMe(); }} /></Win>
      </ScrollView>
    );
  }

  if (cart && rom) {
    return (
      <View style={st.play}>
        <View style={st.playTop}>
          <T style={st.title} numberOfLines={1}>{cart.name}</T>
          <T style={st.meta}>{fmtPlay(save.playtime)} / {cart.hours}h{save.finished ? ' ✓' : ''}</T>
          <Btn small label="Close" onPress={closeCart} />
        </View>
        {sending ? <T style={st.note}>{sending}</T> : null}
        <Emulator rom={rom} battery={battery} onBattery={onBattery} onInput={onInput} active={active} />
        {Platform.OS !== 'web' ? (
          <T style={st.note}>Playing needs the browser or PC app for now. Your playtime still counts when you Close.</T>
        ) : null}
      </View>
    );
  }

  return (
    <ScrollView contentContainerStyle={st.pad}>
      <Win title="Crystal Boy">
        <T style={st.blurb}>The goblin handheld. Play your cartridges here; playtime and saves reach Vana'diel at the next PLAY.</T>
        {!cards ? <T style={st.meta}>Loading characters…</T> : null}
        {cards && cards.length > 1 ? (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginVertical: 8 }}>
            {cards.map((c) => (
              <Pressable key={c.name} onPress={() => setWho(c.name)} style={[st.who, who === c.name && st.whoOn]}>
                <T style={st.whoText}>{c.name}</T>
              </Pressable>
            ))}
          </ScrollView>
        ) : card ? <T style={st.meta}>{card.name}</T> : null}
        {!hasDevice && card?.crystalboy ? (
          <T style={st.note}>This character does not have a Crystal Boy yet. Finish Gobbiebag Part I (or talk to a town slime during Horro's Visit).</T>
        ) : null}
        {loading ? <T style={st.meta}>Loading cartridge…</T> : null}
        {note ? <T style={st.note}>{note}</T> : null}
        <View style={st.list}>
          {list.map((c) => (
            <Pressable key={c.id} onPress={() => openCart(c)} style={st.row} accessibilityRole="button" accessibilityLabel={c.name}>
              <Pane style={st.rowPane}>
                <T style={st.rowTitle}>{c.name}</T>
                <T style={st.meta}>Finished after {c.hours}h</T>
              </Pane>
            </Pressable>
          ))}
          {!list.length ? <T style={st.meta}>No cartridges in this character's bags.</T> : null}
        </View>
      </Win>
    </ScrollView>
  );
}

const st = StyleSheet.create({
  pad: { padding: 10, paddingBottom: 24 },
  blurb: { fontFamily: F.reg, fontSize: 13, color: TH.ink, marginBottom: 6 },
  meta: { fontFamily: F.reg, fontSize: 12, color: TH.dim },
  note: { fontFamily: F.reg, fontSize: 12, color: TH.accent, marginTop: 6 },
  list: { marginTop: 8, gap: 8 },
  row: {},
  rowPane: { paddingVertical: 10, paddingHorizontal: 12 },
  rowTitle: { fontFamily: F.semi, fontSize: 15, color: TH.ink },
  who: { paddingHorizontal: 10, paddingVertical: 6, marginRight: 6, borderRadius: 6, backgroundColor: TH.barBg },
  whoOn: { backgroundColor: TH.chipOn },
  whoText: { fontFamily: F.semi, fontSize: 13, color: TH.ink },
  play: { flex: 1, padding: 10 },
  playTop: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8 },
  title: { flex: 1, fontFamily: F.bold, fontSize: 16, color: TH.ink },
});
