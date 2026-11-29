// Made by art/make_pixel_weather.py. Every picture is drawn at 4x.
export const MOG_W = 40, MOG_H = 48;
export const MOG_FRAMES = ["idle0", "idle1", "talk0", "talk1", "point0", "point1", "cheer"] as const;
export const ICON = 12;
export const MAP_W = 256, MAP_H = 144;
export const INSET = { x0: 204, y0: 6, x1: 250, y1: 40 };
export const STATIONS: { key: string; zone: number; x: number; y: number }[] = [
  { key: 'sandoria', zone: 230, x: 44, y: 70 },
  { key: 'valkurm', zone: 103, x: 44, y: 92 },
  { key: 'jugner', zone: 104, x: 66, y: 56 },
  { key: 'beaucedine', zone: 111, x: 58, y: 30 },
  { key: 'xarcabard', zone: 112, x: 84, y: 18 },
  { key: 'bastok', zone: 235, x: 108, y: 94 },
  { key: 'pashhow', zone: 109, x: 104, y: 72 },
  { key: 'altepa', zone: 114, x: 110, y: 122 },
  { key: 'jeuno', zone: 245, x: 131, y: 53 },
  { key: 'qufim', zone: 126, x: 130, y: 24 },
  { key: 'windurst', zone: 238, x: 162, y: 112 },
  { key: 'tahrongi', zone: 117, x: 170, y: 88 },
  { key: 'meriphataud', zone: 119, x: 150, y: 72 },
  { key: 'zitah', zone: 121, x: 176, y: 56 },
  { key: 'buburimu', zone: 118, x: 192, y: 74 },
  { key: 'yuhtunga', zone: 123, x: 182, y: 132 },
  { key: 'tavnazia', zone: 24, x: 14, y: 78 },
  { key: 'ahturhgan', zone: 51, x: 226, y: 24 },
];
export const PICS = {
  moogle: require('../../assets/weather/moogle.png'),
  icons: require('../../assets/weather/icons.png'),
  map: require('../../assets/weather/map.png'),
};
