# ตรวจแพ็กทั้งชุด: ไฟล์เสีย มอดขาดตัวเสริม มอดซ้ำ มอดผิดค่าย — พิมพ์ผลเป็น JSON
import sys, os, re, json, zipfile, io, tomllib
D, MC = sys.argv[1], sys.argv[2]
CORE = {'minecraft', 'forge', 'java', 'mixin', 'fml', 'javafml'}
def nums(v): return [int(x) if x.isdigit() else 0 for x in re.split(r'[.\-+_]', re.sub(r'^[^\d]*', '', v))] or [0]
def cmp(a, b):
    a, b = nums(a), nums(b); n = max(len(a), len(b)); a += [0]*(n-len(a)); b += [0]*(n-len(b)); return (a > b) - (a < b)
def inside(r, v):
    r = (r or '').strip()
    if not r or r == '*' or '$' in r or '$' in v: return True
    if r[0] not in '[(': return cmp(v, r) >= 0
    for c in re.findall(r'[\[(][^\])]*[\])]', r):
        b = c[1:-1]
        if ',' not in b:
            if cmp(v, b) == 0: return True
            continue
        lo, hi = [x.strip() for x in b.split(',', 1)]
        if lo and (cmp(v, lo) < 0 or (c[0] == '(' and cmp(v, lo) == 0)): continue
        if hi and (cmp(v, hi) > 0 or (c[-1] == ')' and cmp(v, hi) == 0)): continue
        return True
    return False
def loose(t): # toml ที่เขียนผิดเล็กน้อย Forge ยังอ่านได้
    mods, deps = [], []
    for kind, owner, body in re.findall(r'\[\[\s*(mods|dependencies)(?:\.\s*"?([\w\-]+)"?)?\s*\]\](.*?)(?=\n\s*\[\[|\Z)', t, re.S):
        g = lambda k: (re.search(rf'^\s*{k}\s*=\s*["\']?([^"\'\n#]+)', body, re.M) or [None, ''])[1].strip()
        if kind == 'mods': mods.append({'modId': g('modId'), 'version': g('version')})
        else: deps.append({'modId': g('modId'), 'mandatory': g('mandatory') == 'true', 'versionRange': g('versionRange'), 'side': g('side')})
    return mods, deps
def read(z):
    names = set(z.namelist()); out = {'ids': {}, 'deps': [], 'fabric': None, 'nested': []}
    ver = ''
    if 'META-INF/MANIFEST.MF' in names:
        m = re.search(r'^Implementation-Version:\s*(\S+)', z.read('META-INF/MANIFEST.MF').decode('utf8', 'replace'), re.M); ver = m[1] if m else ''
    if 'META-INF/mods.toml' in names:
        t = z.read('META-INF/mods.toml').decode('utf8', 'replace')
        try:
            d = tomllib.loads(t); mods = d.get('mods', []); deps = [x for v in (d.get('dependencies') or {}).values() if isinstance(v, list) for x in v]
        except Exception: mods, deps = loose(t)
        for m in mods:
            if m.get('modId'): out['ids'][m['modId']] = ver if '$' in str(m.get('version', '')) else str(m.get('version', ''))
        out['deps'] = [x for x in deps if x.get('modId')]
    elif 'fabric.mod.json' in names:
        try: f = json.loads(z.read('fabric.mod.json'), strict=False); out['fabric'] = f.get('id'); out['ids'][f.get('id')] = str(f.get('version', ''))
        except Exception: out['fabric'] = '?'
    for n in names:
        if re.match(r'META-INF/(jarjar|jars)/.*\.jar$', n):
            try: out['nested'].append(read(zipfile.ZipFile(io.BytesIO(z.read(n)))))
            except Exception: pass
    return out
def flat(r):
    d = dict(r['ids'])
    for n in r['nested']:
        for k, v in flat(n).items(): d.setdefault(k, v)
    return d
mods, bad, warn, have, owner, alt = {}, [], [], {}, {}, set()
for f in sorted(os.listdir(D)):
    if not f.lower().endswith('.jar'): continue
    try:
        z = zipfile.ZipFile(os.path.join(D, f)); 
        if z.testzip(): raise ValueError
        r = read(z)
    except Exception: bad.append({'kind': 'corrupt', 'file': f, 'text': f'{f} เสีย เปิดไม่ได้'}); continue
    mods[f] = r
    for k in r['ids']:
        if k in owner: warn.append({'kind': 'duplicate', 'file': owner[k], 'other': f, 'text': f'มอด {k} มีสองไฟล์: {owner[k]} กับ {f} (เกมเลือกตัวใหม่กว่าเอง ปิดตัวเก่าได้)'})
        owner.setdefault(k, f)
    for k, v in flat(r).items():
        if k not in have or cmp(v, have[k]) > 0: have[k] = v  # เกมเลือกตัวที่ใหม่สุด
        if k not in r['ids']: alt.add(k)
connector = 'connectormod' in have or 'connector' in have or any('onnector' in f for f in mods)
for f, r in mods.items():
    if r['fabric'] and not connector: bad.append({'kind': 'fabric', 'file': f, 'text': f'{f} เป็นมอด Fabric ต้องใช้ไฟล์รุ่น Forge'})
    for d in r['deps']:
        i, rng = d['modId'], str(d.get('versionRange', ''))
        if not d.get('mandatory') or i in ('java', 'mixin'): continue
        side = str(d.get('side', 'BOTH')).upper()
        if i == 'minecraft':
            if not inside(rng, MC): bad.append({'kind': 'mc', 'file': f, 'text': f'{f} ทำมาสำหรับ Minecraft {rng} ไม่ใช่ {MC}'})
        elif i in CORE: continue
        elif i not in have:
            if side != 'SERVER': bad.append({'kind': 'missing', 'file': f, 'need': i, 'text': f'{f} ต้องใช้มอด {i} {rng} แต่ในแพ็กไม่มี'})
        elif have[i] and not inside(rng, have[i]): warn.append({'kind': 'version', 'file': f, 'need': i, 'text': f'{f} อยากได้ {i} {rng} แต่ในแพ็กเป็น {have[i]}'})
print(json.dumps({'have': have, 'mods': {f: {'ids': list(r['ids']), 'only': [k for k in r['ids'] if k not in alt], 'needs': [d['modId'] for d in r['deps'] if d.get('mandatory') and d['modId'] not in CORE]} for f, r in mods.items()}, 'bad': bad, 'warn': warn}, ensure_ascii=False))
