// WORLD (Wiki tab, next to the wiki): kenny-wong's World monitor, the page of your own world (the bot players, every
// NM and its timers, the server programs, the local AI and the commands). It runs on the PC where your world runs
// (http://127.0.0.1:8870, started by the launcher; github.com/kenny-wong/xifo-world-monitor, GNU GPL v3), so:
//  * in the PC / Linux app (from the release after app 1.8.1) the page is shown right here, inside this section;
//  * on the website, or an older PC app, a button opens it in the browser (it works on the PC the world runs on);
//  * on a phone it says where to find it.
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Linking, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { Btn, F, T, Win } from './ui';
import { TH } from './theme';

export const MONITOR_URL = 'http://127.0.0.1:8870/';
const CREDIT = 'World monitor by kenny-wong (GNU GPL v3)';
const REPO = 'https://github.com/kenny-wong/xifo-world-monitor';

type Bridge = {
  show: (r: { x: number; y: number; width: number; height: number }) => Promise<boolean>;
  hide: () => Promise<void>;
  status: () => Promise<{ running: boolean }>;
};

/** The PC app's bridge (desktop/preload.js), or null on the website, a phone or an older PC app. */
function bridge(): Bridge | null {
  const b = (globalThis as any).xifoDesktop?.monitor;
  return b && typeof b.show === 'function' ? (b as Bridge) : null;
}

function Steps() {
  return (
    <>
      <T style={st.p}>
        In the launcher, tick <T style={st.b}>SETTINGS › World monitor › Run the World monitor with the world</T> (or
        switch on the <T style={st.b}>worldmonitor</T> add-on on OPTIONS › Addons for its tabs in game), then press PLAY.
      </T>
      <T style={st.p}>It shows the bot players, every NM with its timers, the server programs, the local AI and every ! command.</T>
    </>
  );
}

function Credit() {
  return (
    <T style={st.credit} onPress={() => Linking.openURL(REPO)}>{CREDIT}: {REPO.replace('https://', '')}</T>
  );
}

/** The PC app: the monitor's page laid over this section, kept to its place and size. */
function Embedded({ b, active }: { b: Bridge; active: boolean }) {
  const box = useRef<any>(null);
  const [running, setRunning] = useState<boolean | null>(null);

  const place = useCallback(() => {
    const el = box.current as any;
    const r = el?.getBoundingClientRect?.();
    if (!active || !r || r.width < 10 || r.height < 10) { b.hide().catch(() => {}); return; }
    b.show({ x: Math.round(r.left), y: Math.round(r.top), width: Math.round(r.width), height: Math.round(r.height) })
      .then((ok) => setRunning(ok)).catch(() => setRunning(false));
  }, [active, b]);

  useEffect(() => {
    place();
    if (!active) return;
    const w = globalThis as any;
    w.addEventListener?.('resize', place);
    const t = setInterval(() => {
      b.status().then((s) => { setRunning(s.running); if (s.running) place(); }).catch(() => {});
    }, 5000);
    return () => { w.removeEventListener?.('resize', place); clearInterval(t); };
  }, [active, place, b]);
  useEffect(() => () => { b.hide().catch(() => {}); }, [b]);

  return (
    <View style={{ flex: 1 }}>
      <View ref={box} style={st.frame} onLayout={place}>
        {running === false ? (
          <ScrollView contentContainerStyle={st.pad}>
            <Win title="World monitor">
              <View style={st.body}>
                <T style={st.h}>Your World monitor isn't running yet</T>
                <Steps />
                <T style={st.p}>This page shows it here by itself once it answers.</T>
                <Credit />
              </View>
            </Win>
          </ScrollView>
        ) : running === null ? <T style={[st.p, { textAlign: 'center', marginTop: 40 }]}>Looking for your World monitor...</T> : null}
      </View>
    </View>
  );
}

/** The website (or an older PC app), and phones. */
function Outside() {
  const web = Platform.OS === 'web';
  return (
    <ScrollView contentContainerStyle={st.pad}>
      <Win title="World monitor">
        <View style={st.body}>
          <T style={st.h}>A live page of your own world</T>
          <T style={st.p}>
            The World monitor runs on the PC where your world runs, and only that PC can open it.
            {web ? ' On that PC, the button below opens it in your browser.' : ' Open it on that PC: in the XI Forever Offline app for Windows or Linux it shows right here.'}
          </T>
          <Steps />
          {web ? <Btn label="Open World monitor" primary onPress={() => Linking.openURL(MONITOR_URL)} style={{ marginTop: 6 }} /> : null}
          {web ? <T style={st.small}>In the newest XI Forever Offline app for Windows or Linux it opens inside this section.</T> : null}
          <Credit />
        </View>
      </Win>
    </ScrollView>
  );
}

export default function WorldScreen({ active }: { active: boolean }) {
  const b = bridge();
  return b ? <Embedded b={b} active={active} /> : <Outside />;
}

const st = StyleSheet.create({
  pad: { padding: 10 },
  frame: { flex: 1 },
  body: { padding: 12 },
  h: { fontFamily: F.bold, fontSize: 16, color: TH.ink, marginBottom: 6 },
  p: { fontSize: 14, color: TH.ink, marginBottom: 8, lineHeight: 20 },
  b: { fontFamily: F.bold },
  small: { fontSize: 12, color: TH.dim, marginTop: 8 },
  credit: { fontSize: 12, color: TH.link, marginTop: 12 },
});
