// Packaged Crystal Boy homebrew (same titles/ids as crystalboy-lua/cartridges.lua).
import { Asset } from 'expo-asset';

export type Cart = {
  id: number;
  name: string;
  title: string;       // ROM header title used for playtime/claims
  rom: string;         // filename as the kit/Ashita expect it
  hours: number;       // finished after this many hours of play
  asset: number;       // metro asset module id
};

export const DEVICE_ID = 8100;

export const CARTS: Cart[] = [
  { id: 8101, name: 'Jueno Recollection I', title: 'JUENO LEG 1JUNO', rom: 'Legend of Jueno 1.gbc', hours: 9,
    asset: require('../../assets/crystalboy/roms/Legend_of_Jueno_1.gbc') },
  { id: 8102, name: 'Jueno Recollection II', title: 'JUENO LEG 2JUNO', rom: 'Legend of Jueno 2.gbc', hours: 14,
    asset: require('../../assets/crystalboy/roms/Legend_of_Jueno_2.gbc') },
  { id: 8103, name: 'Jueno Recollection III', title: 'JUENO LEG 3JUNO', rom: 'Legend of Jueno 3.gbc', hours: 13,
    asset: require('../../assets/crystalboy/roms/Legend_of_Jueno_3.gbc') },
  { id: 8104, name: 'Jueno Recollection IV', title: 'JUENO LEG 4JUNO', rom: 'Legend of Jueno 4.gbc', hours: 7,
    asset: require('../../assets/crystalboy/roms/Legend_of_Jueno_4.gbc') },
  { id: 8105, name: 'Dragonland I', title: 'DRAGONLAND 1', rom: 'Dragonland 1.gbc', hours: 8,
    asset: require('../../assets/crystalboy/roms/Dragonland_1.gbc') },
  { id: 8106, name: 'Dragonland II', title: 'DRAGONLAND 2', rom: 'Dragonland 2.gbc', hours: 8,
    asset: require('../../assets/crystalboy/roms/Dragonland_2.gbc') },
  { id: 8107, name: 'Dragonland III', title: 'DRAGONLAND 3', rom: 'Dragonland 3.gbc', hours: 8,
    asset: require('../../assets/crystalboy/roms/Dragonland_3.gbc') },
  { id: 8108, name: 'Dragonland IV', title: 'DRAGONLAND 4', rom: 'Dragonland 4.gbc', hours: 8,
    asset: require('../../assets/crystalboy/roms/Dragonland_4.gbc') },
  { id: 8109, name: 'Dragonland V', title: 'DRAGONLAND 5', rom: 'Dragonland 5.gbc', hours: 8,
    asset: require('../../assets/crystalboy/roms/Dragonland_5.gbc') },
];

export const cartById = (id: number) => CARTS.find((c) => c.id === id);

/** Load a packaged ROM into an ArrayBuffer (Expo asset → fetch). */
export async function loadRomBytes(cart: Cart): Promise<Uint8Array> {
  const asset = Asset.fromModule(cart.asset);
  await asset.downloadAsync();
  const uri = asset.localUri || asset.uri;
  if (!uri) throw new Error('ROM asset missing');
  const res = await fetch(uri);
  if (!res.ok) throw new Error(`Could not read ${cart.rom}`);
  return new Uint8Array(await res.arrayBuffer());
}

export const fmtPlay = (sec: number) => {
  const s = Math.max(0, Math.floor(sec));
  return `${Math.floor(s / 3600)}h ${String(Math.floor((s % 3600) / 60)).padStart(2, '0')}m`;
};
