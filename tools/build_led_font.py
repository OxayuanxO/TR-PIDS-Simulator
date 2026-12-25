#!/usr/bin/env python3
"""從 GNU Unifont 的臺灣字形版挑出經典款式（白框 LED）看板要用的字，寫成 led-font.js。

用法：python3 tools/build_led_font.py
  只用標準函式庫，會從 unifoundry.com 下載字形和授權條款。index.html 用到新的中文字時重跑一次就好。
收的字：index.html 裡全部的字、Big5 第一級常用字（5401 字）與符號、英數與常見的歐文字母。
數字和冒號不從這裡來：Unifont 的數字比實機矮，index.html 另外有照照片整理的 LED_DIGIT。
"""
import base64, gzip, os, urllib.request

VER = '18.0.02'
BASE = 'https://unifoundry.com/'
HEX = f'{BASE}pub/unifont/unifont-{VER}/font-builds/unifont_t-{VER}.hex.gz'
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
COPYRIGHT = ('Copyright (C) 1998-2026 Roman Czyborra, Paul Hardy, Qianqian Fang, Andrew Miller, Johnnie Weaver, '
             'David Corbett, Ælla Chiana Moskopp, Rebecca Bettencourt, Minseo Lee, Ho-Seok Ee, et al.')  # 照抄 font/Makefile


def get(url):
    with urllib.request.urlopen(url, timeout=60) as r:
        return r.read()


def big5(first, last):
    """Big5 某個範圍的字（含頭尾），跳過沒有定義的碼"""
    out = []
    for hi in range(first >> 8, (last >> 8) + 1):
        for lo in [*range(0x40, 0x7F), *range(0xA1, 0xFF)]:
            if first <= hi << 8 | lo <= last:
                try:
                    out.append(bytes([hi, lo]).decode('big5'))
                except UnicodeDecodeError:
                    pass
    return out


def main():
    with open(os.path.join(ROOT, 'index.html'), encoding='utf-8') as f:
        page = f.read()
    font = dict(l.split(':') for l in gzip.decompress(get(HEX)).decode('ascii').split())
    ofl = get(BASE + 'OFL-1.1.txt').decode('ascii').replace('\r', '').strip()
    want = {chr(c) for r in [(0x21, 0x7F), (0xA1, 0x180), (0x2010, 0x2040), (0x3000, 0x3030), (0xFF01, 0xFF5F)] for c in range(*r)}
    want |= set(page) | set(big5(0xA140, 0xA3BF)) | set(big5(0xA440, 0xC67E))
    chars, data, miss = {8: [], 16: []}, {8: b'', 16: b''}, []
    for c in sorted(want):
        if ord(c) < 0x21 or ord(c) in (0xAD, 0x2028, 0x2029) or 0xFE00 <= ord(c) <= 0xFE0F:
            continue
        h = font.get(f'{ord(c):04X}')
        if not h or len(h) not in (32, 64):
            miss.append(c)
            continue
        w = len(h) // 4
        chars[w].append(c)
        data[w] += bytes.fromhex(h)
    q = lambda a: ''.join(a).replace('\\', '\\\\').replace("'", "\\'")
    b = lambda d: base64.b64encode(d).decode('ascii')
    out = (f'/* 經典款式（白框 LED）看板的 16 點點陣字，tools/build_led_font.py 產生，不要手改。\n'
           f'   字形取自 GNU Unifont {VER}（unifont_t，臺灣字形版），只挑出要用的字、改成這個檔案的格式，字形沒有改。\n'
           f'   這個檔案採 SIL Open Font License 1.1，不是本專案的 MIT License。\n\n{COPYRIGHT}\n\n{ofl}\n*/\n'
           f"window.LED_FONT={{w8:'{q(chars[8])}',\nd8:'{b(data[8])}',\nw16:'{q(chars[16])}',\nd16:'{b(data[16])}'}};\n")
    path = os.path.join(ROOT, 'led-font.js')
    with open(path, 'w', encoding='utf-8', newline='\n') as f:
        f.write(out)
    print(f'半形 {len(chars[8])} 字、全形 {len(chars[16])} 字，{os.path.getsize(path) / 1024:.0f} KB')
    if miss:
        print('字庫沒有：', ' '.join(f'{c} U+{ord(c):04X}' for c in miss))


if __name__ == '__main__':
    main()
