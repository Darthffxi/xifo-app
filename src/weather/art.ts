// Made by art/make_pixel_weather.py. Every picture is drawn at 4x.
export const MOG_W = 64, MOG_H = 80;
export const MOG_FRAMES = ["idle0", "idle1", "talk0", "talk1", "point0", "point1", "cheer"] as const;
export const ICON = 16;
export const MAP_W = 288, MAP_H = 162;
export const INSET = { x0: 246, y0: 2, x1: 286, y1: 40 };
export const STATIONS: { key: string; zone: number; x: number; y: number }[] = [
  { key: 'sandoria', zone: 230, x: 36, y: 64 },
  { key: 'valkurm', zone: 103, x: 50, y: 108 },
  { key: 'jugner', zone: 104, x: 70, y: 46 },
  { key: 'beaucedine', zone: 111, x: 72, y: 26 },
  { key: 'xarcabard', zone: 112, x: 94, y: 12 },
  { key: 'batallia', zone: 105, x: 104, y: 40 },
  { key: 'lattheine', zone: 102, x: 66, y: 88 },
  { key: 'bastok', zone: 235, x: 118, y: 104 },
  { key: 'pashhow', zone: 109, x: 114, y: 82 },
  { key: 'rolanberry', zone: 110, x: 128, y: 64 },
  { key: 'altepa', zone: 114, x: 122, y: 142 },
  { key: 'jeuno', zone: 245, x: 146, y: 50 },
  { key: 'qufim', zone: 126, x: 154, y: 22 },
  { key: 'windurst', zone: 238, x: 204, y: 126 },
  { key: 'tahrongi', zone: 117, x: 208, y: 96 },
  { key: 'meriphataud', zone: 119, x: 184, y: 84 },
  { key: 'sauromugue', zone: 120, x: 174, y: 60 },
  { key: 'zitah', zone: 121, x: 214, y: 58 },
  { key: 'buburimu', zone: 118, x: 240, y: 86 },
  { key: 'yuhtunga', zone: 123, x: 186, y: 150 },
  { key: 'tavnazia', zone: 24, x: 10, y: 78 },
  { key: 'ahturhgan', zone: 51, x: 266, y: 18 },
];
export const PICS = {
  moogle: require('../../assets/weather/moogle.png'),
  icons: require('../../assets/weather/icons.png'),
  map: require('../../assets/weather/map.png'),
};
