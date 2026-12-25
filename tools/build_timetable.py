#!/usr/bin/env python3
"""把臺鐵開放資料平臺的車站與每日時刻表壓縮後寫進 index.html（TT-DATA 標記之間）。

用法：python3 tools/build_timetable.py 20270111 [快取資料夾]
  第一個參數是某個星期一，會讀那天起連續三週（21 天）；挑沒有連假的三週。平臺只提供今天起約 60 天。
  只用標準函式庫；下載來源是 https://ods.railway.gov.tw，使用時須註明出處。
規則：某車次在同一個星期幾、三週中至少出現兩次才算固定行駛，只跑一天的包車、加班車不收。
"""
import collections, datetime, json, os, re, sys, urllib.request

ODS = 'https://ods.railway.gov.tw'
BASE = ODS + '/tra-ods-web/ods/download/dataResource/'
SKIP = {'1001', '1998', '5170', '5998', '5999'}  # 環島專用代碼、調車場、枋野（不辦客運）、南方小站、潮州基地
TYPE = {'1101': 'TAROKO', '1107': 'PUYUMA', '110G': 'TC3000', '110H': 'TC3000', '110K': 'TC3000', '110M': 'TC3000',
        '1108': 'TC', '1109': 'TC', '110A': 'TC', '110F': 'TC', '1104': 'TC', '1106': 'TC',
        '1110': 'CK', '1112': 'CK', '1130': 'LOCAL', '1131': 'LOCAL', '1132': 'FAST', '1150': 'BLUE'}
TYPES = ['TC3000', 'PUYUMA', 'TAROKO', 'TC', 'CK', 'FAST', 'LOCAL', 'ORD', 'FORMOSA', 'FUTURE', 'BLUE']
DMU = {'110F'}  # 柴聯自強號：車廂數不固定，不顯示「12車廂」
EN_FIX = {'Zhongli_Taoyuan': 'Zhongli', 'Zhongli_Yilan': 'Zhongli'}
# 可以放進 JS 單引號字串與 HTML 的 80 個字元
ALPHA = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz!#%()*+,-./:;=?@[]'


def fetch(url, path):
    if not os.path.exists(path):
        with urllib.request.urlopen(url, timeout=60) as r, open(path, 'wb') as f:
            f.write(r.read())
    with open(path, encoding='utf-8') as f:
        return f.read()


def b80(n, w=1):
    if not 0 <= n < len(ALPHA) ** w:
        raise ValueError(f'{n} 超出 {w} 個字元能表示的範圍')
    s = ''
    for _ in range(w):
        n, r = divmod(n, len(ALPHA))
        s = ALPHA[r] + s
    return s


def span(n):
    """分鐘數：小於 79 用一個字元；更長的（例如直達車一站跑 200 分）用 ] 加兩個字元"""
    return b80(n) if n < 79 else ALPHA[79] + b80(n, 2)


def minutes(t):
    h, m, _ = t.split(':')
    return int(h) * 60 + int(m)


def main():
    monday = datetime.datetime.strptime(sys.argv[1], '%Y%m%d').date()
    cache = sys.argv[2] if len(sys.argv) > 2 else '.ods-cache'
    if monday.weekday():
        sys.exit('第一個參數必須是星期一')
    os.makedirs(cache, exist_ok=True)
    stations = [s for s in json.loads(fetch(BASE + '0518b833e8964d53bfea3f7691aea0ee', cache + '/station.json')) if s['stationCode'] not in SKIP]
    index = fetch(BASE + 'railway_schedule/JSON/list', cache + '/list.html')
    links = {b: a for a, b in re.findall(r'href="([^"]*exceptionDataResource/[^"]*)"[^>]*>([^<]*)', index)}
    code_ix = {s['stationCode']: i for i, s in enumerate(stations)}
    code_ix['1001'] = code_ix['1000']

    seen = collections.defaultdict(lambda: collections.defaultdict(collections.Counter))  # 車次 → 星期 → 內容
    for k in range(21):
        name = (monday + datetime.timedelta(k)).strftime('%Y%m%d') + '.json'
        for t in json.loads(fetch(ODS + links.get(name, ''), f'{cache}/{name}'))['TrainInfos']:
            info = sorted(t['TimeInfos'], key=lambda x: int(x['Order']))
            stops, prev, add = [], -1, 0
            for x in info:
                if x['Station'] not in code_ix:
                    continue
                a, d = minutes(x['ARRTime']), minutes(x['DEPTime'])
                if a + add < prev:
                    add += 1440
                a += add
                if d + add < a:
                    add += 1440
                d += add
                prev = d
                stops.append((code_ix[x['Station']], a, d))
            if len(stops) < 2:
                continue
            ty = 'FORMOSA' if t['Train'] in ('1', '2') else TYPE.get(t['CarClass'])
            if not ty:
                sys.exit(f"不認得的車種代碼 {t['CarClass']}（{t['Train']} 次），請補進 TYPE")
            line = t['Line'] if t['Line'] in '0123' else '0'
            seen[t['Train']][k % 7][(ty, 1 if t['LineDir'] == '2' else 0, line, t['CarClass'] in DMU, tuple(stops))] += 1

    patterns, rows = {}, []
    for no, by_day in seen.items():
        merged = collections.defaultdict(int)
        for wd, c in by_day.items():
            if sum(c.values()) >= 2:
                merged[c.most_common(1)[0][0]] |= 1 << wd
        for (ty, dr, line, dmu, stops), days in merged.items():
            pat = ''.join(b80(s[0], 2) for s in stops)
            pid = patterns.setdefault(pat, len(patterns))
            times = b80(stops[0][2], 2)
            for p, s in zip(stops, stops[1:]):
                times += span(s[1] - p[2]) + span(s[2] - s[1])
            rows.append((int(re.sub(r'\D', '', no)), no, f'{no}|{b80(TYPES.index(ty))}{dr}{line}{int(dmu)}{b80(days, 2)}{b80(pid, 2)}{times}'))
    rows.sort()
    out = ["const TT_WEEK='%s';" % monday.isoformat(),
           "const STN='%s';" % '|'.join(f"{s['stationName']},{EN_FIX.get(s['stationEName'], s['stationEName'])},{s['stationCode']}" for s in stations).replace("'", "\\'"),
           "const TT_PAT='%s';" % '|'.join(patterns),
           "const TT_RUN='%s';" % '~'.join(r[2] for r in rows)]
    html = open('index.html', encoding='utf-8').read()
    a, b = '/* TT-DATA-BEGIN */', '/* TT-DATA-END */'
    i, j = html.index(a) + len(a), html.index(b)
    with open('index.html', 'w', encoding='utf-8') as f:
        f.write(html[:i] + '\n' + '\n'.join(out) + '\n' + html[j:])
    print(f'{len(stations)} 站、{len(rows)} 筆班次、{len(patterns)} 種停靠樣式，共 {sum(map(len, out)) / 1024:.0f} KB')


if __name__ == '__main__':
    main()
