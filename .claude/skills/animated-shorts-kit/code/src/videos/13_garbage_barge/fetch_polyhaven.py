#!/usr/bin/env python3
"""Run ON YOUR PC (PowerShell, from the code folder):  python src\\videos\\13_garbage_barge\\fetch_polyhaven.py
Downloads the CC0 Poly Haven models Short #13 wants (1k glTF + textures) into public/assets/models/polyhaven/<id>/, same layout the kit uses.
Then:  git add public/assets ; git commit -m "Add Poly Haven models for Short #13" ; git push origin short-13-plan
Only needs Python 3 (no installs). Skips ids it already has. Source: https://polyhaven.com (CC0)."""
import json, os, sys, urllib.request
IDS = ['trashbag', 'compost_bags', 'compost_bag_02', 'cardboard_box_01', 'old_tyre', 'plastic_crate_01', 'metal_jerrycan', 'can_rusted', 'plastic_bottle_gallon',
       'street_rat', 'lifebuoy', 'ocean_buoy', 'overhead_crane', 'modular_wooden_pier', 'ship_pinnace', 'wooden_barrels_01', 'wooden_crate_02', 'sofa_02', 'Sofa_01',
       'CoffeeTable_01', 'Television_01', 'Lantern_01', 'vintage_oil_lamp', 'wooden_bucket_01', 'hand_truck', 'boombox', 'utility_box_01', 'flood_lights', 'barrel_03']
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..', 'public', 'assets', 'models', 'polyhaven')
UA = {'User-Agent': 'noxbit-asset-fetch/1.0 (personal animation project)'}
def get(url):
    with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=90) as r: return r.read()
total = 0
for i in IDS:
    d = os.path.join(OUT, i)
    if os.path.isdir(d) and os.listdir(d): print('have', i); continue
    try: g = json.loads(get(f'https://api.polyhaven.com/files/{i}'))['gltf']['1k']['gltf']
    except Exception as e: print('SKIP', i, e); continue
    os.makedirs(d, exist_ok=True)
    open(os.path.join(d, os.path.basename(g['url'])), 'wb').write(get(g['url']))
    for rel, v in g.get('include', {}).items():
        p = os.path.join(d, rel); os.makedirs(os.path.dirname(p), exist_ok=True); open(p, 'wb').write(get(v['url']))
    sz = g['size'] + sum(v['size'] for v in g.get('include', {}).values()); total += sz; print('OK', i, round(sz / 1e6, 1), 'MB')
print('done, new files', round(total / 1e6, 1), 'MB')
