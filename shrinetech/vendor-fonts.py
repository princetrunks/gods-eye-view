#!/usr/bin/env python3
"""Vendor the Google Fonts that index.html names (commented-out lines) into public/shrinetech/fonts/, so the UI loads no outside
font CDN. Run from the repo root after changing those lines: python3 -I shrinetech/vendor-fonts.py"""
import hashlib, os, re, shutil, urllib.request

UA = 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36'
OUT = os.path.join('public', 'shrinetech', 'fonts')
get = lambda u: urllib.request.urlopen(urllib.request.Request(u, headers={'User-Agent': UA}), timeout=60).read()

html = open('index.html', encoding='utf-8').read()
css = ''.join(get(u.replace('&amp;', '&')).decode() for u in re.findall(r'https://fonts\.googleapis\.com/css2\?[^"]+', html))
shutil.rmtree(OUT, ignore_errors=True)
os.makedirs(os.path.join(OUT, 'files'))
for u in sorted(set(re.findall(r'https://fonts\.gstatic\.com/[^)\s]+', css))):
    name = hashlib.sha1(u.encode()).hexdigest()[:16] + os.path.splitext(u.split('?')[0])[1]
    open(os.path.join(OUT, 'files', name), 'wb').write(get(u))
    css = css.replace(u, 'files/' + name)
open(os.path.join(OUT, 'fonts.css'), 'w', encoding='utf-8').write(
    '/* Vendored from Google Fonts by shrinetech/vendor-fonts.py so the UI loads no outside font CDN. OFL / Apache 2.0 fonts. */\n' + css)
print('vendored', css.count('files/'), 'font files')
