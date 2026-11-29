"""Vana'diel weather tables for the app's Weather screen (Mog Weather Network).

Usage:  python scripts/make-weather-data.py <server folder>      (e.g. C:\\ffxi-local\\server)
Reads   <server>/sql/zone_weather.sql and writes src/weather/data.ts.

How the server picks the weather (src/map/zone.cpp, CZone::UpdateWeather, and weather_container.cpp):
- every zone has a 2160-day pattern (a blob of 2160 little-endian uint16, 0 = "same as the day before");
  each value holds three weathers: normal = v >> 10, common = (v >> 5) & 31, rare = v & 31;
- the day is the count of Vana'diel days since the Vana'diel epoch (Earth 2002-01-01 00:00 JST), modulo 2160;
- every 3 to 30 Earth minutes it rolls 0-99: under 15 rare, under 50 common, else normal;
- outside towns, a roll that lands on clear / sunshine / clouds / fog between 2:00 and 7:00 becomes fog.
The zones below are the era's outdoor areas and towns, one per place a player would ask about."""
import base64
import os
import re
import struct
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
APP = os.path.abspath(os.path.join(HERE, '..'))
CYCLE = 2160

# id, name, area, town?
ZONES = [
    (230, "San d'Oria", 'San d\'Oria', 1), (100, 'West Ronfaure', 'San d\'Oria', 0), (101, 'East Ronfaure', 'San d\'Oria', 0),
    (102, 'La Theine Plateau', 'San d\'Oria', 0), (103, 'Valkurm Dunes', 'San d\'Oria', 0), (104, 'Jugner Forest', 'San d\'Oria', 0),
    (149, 'Davoi', 'San d\'Oria', 0), (105, 'Batallia Downs', 'Northlands', 0), (111, 'Beaucedine Glacier', 'Northlands', 0),
    (112, 'Xarcabard', 'Northlands', 0), (5, 'Uleguerand Range', 'Northlands', 0), (126, 'Qufim Island', 'Northlands', 0),
    (127, "Behemoth's Dominion", 'Northlands', 0),
    (235, 'Bastok', 'Bastok', 1), (106, 'North Gustaberg', 'Bastok', 0), (107, 'South Gustaberg', 'Bastok', 0),
    (108, 'Konschtat Highlands', 'Bastok', 0), (109, 'Pashhow Marshlands', 'Bastok', 0), (110, 'Rolanberry Fields', 'Bastok', 0),
    (147, 'Beadeaux', 'Bastok', 0),
    (247, 'Rabao', 'Kuzotz', 1), (114, 'Eastern Altepa Desert', 'Kuzotz', 0), (125, 'Western Altepa Desert', 'Kuzotz', 0),
    (113, 'Cape Teriggan', 'Kuzotz', 0), (128, 'Valley of Sorrows', 'Kuzotz', 0),
    (238, 'Windurst', 'Windurst', 1), (115, 'West Sarutabaruta', 'Windurst', 0), (116, 'East Sarutabaruta', 'Windurst', 0),
    (117, 'Tahrongi Canyon', 'Windurst', 0), (118, 'Buburimu Peninsula', 'Windurst', 0), (119, 'Meriphataud Mountains', 'Windurst', 0),
    (120, 'Sauromugue Champaign', 'Windurst', 0), (151, 'Castle Oztroja', 'Windurst', 0), (249, 'Mhaura', 'Windurst', 1),
    (245, 'Jeuno', 'Jeuno', 1), (121, "The Sanctuary of Zi'Tah", 'Jeuno', 0), (122, "Ro'Maeve", 'Jeuno', 0),
    (130, "Ru'Aun Gardens", 'Jeuno', 0),
    (250, 'Kazham', 'Elshimo', 1), (123, 'Yuhtunga Jungle', 'Elshimo', 0), (124, 'Yhoator Jungle', 'Elshimo', 0),
    (252, 'Norg', 'Elshimo', 1), (248, 'Selbina', 'San d\'Oria', 1),
    (26, 'Tavnazian Safehold', 'Tavnazia', 1), (24, 'Lufaise Meadows', 'Tavnazia', 0), (25, 'Misareaux Coast', 'Tavnazia', 0),
    (7, 'Attohwa Chasm', 'Tavnazia', 0), (2, "Carpenters' Landing", 'Tavnazia', 0), (4, 'Bibiki Bay', 'Tavnazia', 0),
    (50, 'Aht Urhgan Whitegate', 'Aht Urhgan', 1), (51, 'Wajaom Woodlands', 'Aht Urhgan', 0), (52, 'Bhaflau Thickets', 'Aht Urhgan', 0),
    (61, 'Mount Zhayolm', 'Aht Urhgan', 0), (79, 'Caedarva Mire', 'Aht Urhgan', 0), (54, 'Arrapago Reef', 'Aht Urhgan', 0),
]


def main():
    server = sys.argv[1] if len(sys.argv) > 1 else os.environ.get('XIFO_SERVER', r'C:\ffxi-local\server')
    sql = open(os.path.join(server, 'sql', 'zone_weather.sql'), encoding='utf-8').read()
    blobs = {int(z): bytes.fromhex(h) for z, h in re.findall(r"VALUES \((\d+),0x([0-9A-Fa-f]+)\)", sql)}
    tables, keys, out = [], {}, []
    for zid, name, area, town in ZONES:
        b = blobs[zid]
        vals = struct.unpack('<%dH' % (len(b) // 2), b)
        days, cur = [], 0
        for i in range(CYCLE):  # fill forward, like WeatherContainer::entryForDay
            v = vals[i] if i < len(vals) else 0
            if v:
                cur = v
            days.append(cur)
        raw = struct.pack('<%dH' % CYCLE, *days)
        if raw not in keys:
            keys[raw] = len(tables)
            tables.append(base64.b64encode(raw).decode())
        out.append((zid, name, area, town, keys[raw]))
    dst = os.path.join(APP, 'src', 'weather', 'data.ts')
    os.makedirs(os.path.dirname(dst), exist_ok=True)
    with open(dst, 'w', encoding='utf-8', newline='\n') as f:
        f.write('// Made by scripts/make-weather-data.py from the server\'s sql/zone_weather.sql. Do not edit by hand.\n')
        f.write('// TABLES: 2160 days of little-endian uint16 (normal << 10 | common << 5 | rare), base64.\n')
        f.write('export const TABLES: string[] = [\n')
        for t in tables:
            f.write("  '%s',\n" % t)
        f.write('];\n')
        f.write('export type WxZone = { id: number; name: string; area: string; town: boolean; table: number };\n')
        f.write('export const ZONES: WxZone[] = [\n')
        for zid, name, area, town, t in out:
            f.write('  { id: %d, name: %s, area: %s, town: %s, table: %d },\n' % (
                zid, '"%s"' % name, '"%s"' % area, 'true' if town else 'false', t))
        f.write('];\n')
    print('%d zones, %d tables -> %s' % (len(out), len(tables), dst))


if __name__ == '__main__':
    main()
