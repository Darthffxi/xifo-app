// Crystal Boy screen: jsGBC (MIT) on web canvas; native uses the same core inside a WebView.
import React, { useEffect, useRef, useState } from 'react';
import { Platform, Pressable, StyleSheet, View } from 'react-native';
import { T } from '../ui';
import { TH } from '../theme';

export type PadKey = 'Up' | 'Down' | 'Left' | 'Right' | 'A' | 'B' | 'Start' | 'Select';

type Props = {
  rom: Uint8Array | null;
  battery?: ArrayBuffer | null;     // existing .sav
  onBattery?: (sav: ArrayBuffer) => void;
  onInput?: () => void;             // any button — for playtime counting
  active?: boolean;
};

type Emu = {
  actionDown: (a: PadKey) => void;
  actionUp: (a: PadKey) => void;
  turnOff: () => void;
  getBatteryFileArrayBuffer: () => ArrayBuffer;
};

export default function Emulator({ rom, battery, onBattery, onInput, active = true }: Props) {
  const host = useRef<any>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const emu = useRef<Emu | null>(null);
  const [err, setErr] = useState('');
  const [ready, setReady] = useState(false);
  const held = useRef<Partial<Record<PadKey, boolean>>>({});

  // Web: mount a real <canvas> under the View host (react-native-web).
  useEffect(() => {
    if (Platform.OS !== 'web' || !host.current) return;
    const node = host.current as unknown as HTMLElement;
    const canvas = document.createElement('canvas');
    canvas.width = 160;
    canvas.height = 144;
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    canvas.style.imageRendering = 'pixelated';
    canvas.style.background = '#0a0a12';
    canvas.style.display = 'block';
    node.innerHTML = '';
    node.appendChild(canvas);
    canvasRef.current = canvas;
    return () => { node.innerHTML = ''; canvasRef.current = null; };
  }, []);

  useEffect(() => {
    let dead = false;
    (async () => {
      setErr('');
      setReady(false);
      if (!rom || !active) return;
      if (Platform.OS !== 'web') {
        setErr('Crystal Boy play on Android is next — use the browser / PC app for now. Saves still sync.');
        return;
      }
      const canvas = canvasRef.current;
      if (!canvas) { setErr('Screen not ready.'); return; }
      try {
        const mod: any = await import('jsgbc');
        const GameBoy = mod.default || mod.GameBoy;
        if (emu.current) {
          try { emu.current.turnOff(); } catch {}
          emu.current = null;
        }
        const gb = new GameBoy({ lcd: { canvas }, audio: false });
        if (battery && battery.byteLength) {
          try { await gb.loadBatteryFileArrayBuffer(battery); } catch {}
        }
        gb.insertCartridge(rom);
        gb.turnOn();
        if (dead) { try { gb.turnOff(); } catch {} return; }
        emu.current = gb;
        setReady(true);
      } catch (e: any) {
        setErr(e?.message || 'Could not start the emulator.');
      }
    })();
    return () => {
      dead = true;
      if (emu.current) {
        try {
          const sav = emu.current.getBatteryFileArrayBuffer?.();
          if (sav && sav.byteLength) onBattery?.(sav);
        } catch {}
        try { emu.current.turnOff(); } catch {}
        emu.current = null;
      }
    };
  }, [rom, active]); // eslint-disable-line react-hooks/exhaustive-deps

  // Flush battery every 30s while playing
  useEffect(() => {
    if (!ready) return;
    const t = setInterval(() => {
      try {
        const sav = emu.current?.getBatteryFileArrayBuffer?.();
        if (sav && sav.byteLength) onBattery?.(sav);
      } catch {}
    }, 30000);
    return () => clearInterval(t);
  }, [ready, onBattery]);

  const down = (k: PadKey) => {
    if (held.current[k]) return;
    held.current[k] = true;
    onInput?.();
    try { emu.current?.actionDown(k); } catch {}
  };
  const up = (k: PadKey) => {
    if (!held.current[k]) return;
    held.current[k] = false;
    try { emu.current?.actionUp(k); } catch {}
  };

  const Btn = ({ label, k, big, style }: { label: string; k: PadKey; big?: boolean; style?: any }) => (
    <Pressable onPressIn={() => down(k)} onPressOut={() => up(k)} accessibilityLabel={label}
      style={({ pressed }) => [st.btn, big && st.btnBig, style, pressed && st.btnOn]}>
      <T style={st.btnText}>{label}</T>
    </Pressable>
  );

  return (
    <View style={st.wrap}>
      <View ref={host} style={st.screen} collapsable={false}>
        {Platform.OS !== 'web' ? (
          <View style={st.fallback}><T style={st.err}>{err || 'Loading…'}</T></View>
        ) : null}
      </View>
      {err ? <T style={st.err}>{err}</T> : null}
      <View style={st.pad}>
        <View style={st.dpad}>
          <View style={st.row}><View style={st.spacer} /><Btn label="▲" k="Up" /><View style={st.spacer} /></View>
          <View style={st.row}><Btn label="◀" k="Left" /><View style={st.spacer} /><Btn label="▶" k="Right" /></View>
          <View style={st.row}><View style={st.spacer} /><Btn label="▼" k="Down" /><View style={st.spacer} /></View>
        </View>
        <View style={st.face}>
          <Btn label="B" k="B" big style={{ marginRight: 10, marginTop: 18 }} />
          <Btn label="A" k="A" big />
        </View>
      </View>
      <View style={st.sys}>
        <Btn label="Select" k="Select" style={st.sysBtn} />
        <Btn label="Start" k="Start" style={st.sysBtn} />
      </View>
    </View>
  );
}

const st = StyleSheet.create({
  wrap: { flex: 1 },
  screen: { width: '100%', aspectRatio: 160 / 144, backgroundColor: '#0a0a12', borderRadius: 4, overflow: 'hidden' },
  fallback: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 12 },
  err: { color: TH.accent, fontSize: 12, marginTop: 6, paddingHorizontal: 4 },
  pad: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 14, paddingHorizontal: 6 },
  dpad: { width: 132 },
  row: { flexDirection: 'row', justifyContent: 'center' },
  spacer: { width: 44, height: 44 },
  face: { flexDirection: 'row', alignItems: 'center', paddingRight: 4 },
  btn: { width: 44, height: 44, borderRadius: 22, backgroundColor: TH.chipOn || '#3D5A9E', alignItems: 'center', justifyContent: 'center', margin: 1 },
  btnBig: { width: 56, height: 56, borderRadius: 28 },
  btnOn: { opacity: 0.7 },
  btnText: { color: '#fff', fontFamily: 'Pixel-Bold', fontSize: 14 },
  sys: { flexDirection: 'row', justifyContent: 'center', gap: 16, marginTop: 12 },
  sysBtn: { width: 72, height: 28, borderRadius: 8 },
});
