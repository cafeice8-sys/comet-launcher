"""Render the DAOHANG menu design (capture.html / sky.html) into PNG layers + layout.json."""
import json, math, os
from playwright.sync_api import sync_playwright
from PIL import Image, ImageDraw

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, 'out')
os.makedirs(OUT, exist_ok=True)
DPR = 2
layout = {}


def box(page, sel):
    return page.evaluate("""s => { const r = document.querySelector(s).getBoundingClientRect();
        return {x:r.left, y:r.top, w:r.width, h:r.height}; }""", sel)


def clip_for(b, pad, pad_bottom=None):
    pb = pad if pad_bottom is None else pad_bottom
    x0 = math.floor(b['x'] - pad); y0 = math.floor(b['y'] - pad)
    x1 = math.ceil(b['x'] + b['w'] + pad); y1 = math.ceil(b['y'] + b['h'] + pb)
    return {'x': x0, 'y': y0, 'width': x1 - x0, 'height': y1 - y0}


def isolate(page, target_id):
    page.evaluate("""id => { document.querySelectorAll('.cap').forEach(e => e.classList.toggle('hide', e.id !== id)); }""", target_id)


def shot(page, name, clip):
    page.screenshot(path=os.path.join(OUT, name + '.png'), clip=clip, omit_background=True)


with sync_playwright() as p:
    browser = p.chromium.launch()
    page = browser.new_page(viewport={'width': 1920, 'height': 1080}, device_scale_factor=DPR)
    page.goto('file://' + os.path.join(HERE, 'capture.html'))
    page.evaluate('document.fonts.ready')
    page.wait_for_timeout(400)
    fonts = page.evaluate("Array.from(document.fonts).map(f => f.family + ':' + f.weight + ':' + f.status)")
    print('fonts', fonts)

    # ---------- logo (without the pulsing head) + head ----------
    isolate(page, 'logo')
    b = box(page, '#logo')
    page.evaluate("document.getElementById('cometHead').style.visibility='hidden'")
    c = clip_for(b, 28, 30)
    shot(page, 'logo', c)
    layout['logo'] = {'clip': c, 'box': b}
    page.evaluate("""() => { const l = document.getElementById('logo');
        l.querySelectorAll('.eyebrow, .brand-title').forEach(e => e.style.visibility = 'hidden');
        document.querySelectorAll('.swoosh path').forEach(e => e.style.visibility = 'hidden');
        document.getElementById('cometHead').style.visibility = 'visible'; }""")
    hb = box(page, '#cometHead')
    hc = clip_for(hb, 3)
    shot(page, 'logo_head', hc)
    layout['logo_head'] = {'clip': hc, 'box': hb}
    page.evaluate("""() => { document.querySelectorAll('#logo *').forEach(e => e.style.visibility = ''); }""")

    # ---------- HUD ----------
    for hid in ['music', 'settings', 'quit']:
        isolate(page, hid)
        b = box(page, '#' + hid)
        c = clip_for(b, 30, 40)
        frame = box(page, '#' + hid + ' .hex-frame')
        layout['hud_' + hid] = {'clip': c, 'box': b, 'frame': frame}
        el = '#' + hid
        states = [('n', False, False), ('h', True, False)]
        if hid == 'music':
            states = [('off', False, False), ('offh', True, False), ('on', False, True), ('onh', True, True)]
        for name, hov, active in states:
            page.evaluate("""([s, h, a]) => { const e = document.querySelector(s); e.classList.toggle('h', h); e.classList.toggle('music-active', a);
                const l = document.getElementById('musicLabel'); l.textContent = a ? 'MUSIC: ON' : 'MUSIC: OFF'; }""", [el, hov, active])
            # music label width differs between ON/OFF: keep same clip (label is centered in the pill)
            shot(page, 'hud_%s_%s' % (hid, name), c)
        page.evaluate("""s => { const e = document.querySelector(s); e.classList.remove('h', 'music-active');
            document.getElementById('musicLabel').textContent = 'MUSIC: OFF'; }""", el)

    # ---------- cards ----------
    for cid in ['play', 'single', 'mods']:
        isolate(page, cid)
        b = box(page, '#' + cid)
        c = clip_for(b, 50, 66)
        layout['card_' + cid] = {'clip': c, 'box': b}
        for name, hov in [('n', False), ('h', True)]:
            page.evaluate("""([s, h]) => document.querySelector(s).classList.toggle('h', h)""", ['#' + cid, hov])
            shot(page, 'card_%s_%s' % (cid, name), c)
        page.evaluate("s => document.querySelector(s).classList.remove('h')", '#' + cid)
    layout['mods_pill'] = box(page, '#mods .pill.cyan')
    layout['mods_pill_text'] = box(page, '#modsCount')

    # ---------- footer ----------
    isolate(page, 'foot')
    b = box(page, '#foot')
    c = clip_for(b, 4)
    shot(page, 'footer', c)
    layout['footer'] = {'clip': c, 'box': b}

    # ---------- glyph atlas for the "NN ACTIVE" badge ----------
    isolate(page, '__none__')
    glyphs = list('0123456789') + ['ACTIVE']
    page.evaluate("""gs => { const a = document.getElementById('atlas'); a.innerHTML = '';
        a.style.top = '1000px'; a.style.left = '0px';
        gs.forEach((g, i) => { const s = document.createElement('span'); s.textContent = g; s.id = 'g' + i;
            s.style.position = 'absolute'; s.style.left = (i * 30) + 'px'; s.style.top = '0px'; a.appendChild(s); }); }""", glyphs)
    gl = {}
    for i, g in enumerate(glyphs):
        gb = box(page, '#g%d' % i)
        gl[g] = {'x': gb['x'], 'w': gb['w']}
    space_w = page.evaluate("""() => { const a = document.getElementById('atlas'); const s = document.createElement('span');
        s.textContent = '0 0'; s.style.position = 'absolute'; s.style.left = '0'; s.style.top = '40px'; a.appendChild(s);
        const w3 = s.getBoundingClientRect().width; s.textContent = '00'; const w2 = s.getBoundingClientRect().width; s.remove(); return w3 - w2; }""")
    ac = {'x': 0, 'y': 1000, 'width': 30 * len(glyphs) + 40, 'height': 16}
    shot(page, 'glyphs', ac)
    layout['glyphs'] = {'clip': ac, 'glyphs': gl, 'space': space_w}

    # ---------- sky layers ----------
    sp = browser.new_page(viewport={'width': 1920, 'height': 1080}, device_scale_factor=1)
    sp.goto('file://' + os.path.join(HERE, 'sky.html'))
    sp.evaluate('drawSky()')
    sp.screenshot(path=os.path.join(OUT, '_sky_full.png'))
    sp.evaluate('drawMountains()')
    sp.screenshot(path=os.path.join(OUT, '_mount_full.png'), omit_background=True)
    sp.evaluate('showVignette()')
    sp.screenshot(path=os.path.join(OUT, '_vig_full.png'), omit_background=True)
    browser.close()

# post-process sky layers
Image.open(os.path.join(OUT, '_sky_full.png')).convert('RGB').resize((960, 540), Image.LANCZOS).save(os.path.join(OUT, 'sky.png'), optimize=True)
m = Image.open(os.path.join(OUT, '_mount_full.png')).convert('RGBA')
MTOP = 730
m.crop((0, MTOP, 1920, 1080)).save(os.path.join(OUT, 'mountains.png'), optimize=True)
layout['mountains_top'] = MTOP
Image.open(os.path.join(OUT, '_vig_full.png')).convert('RGBA').resize((960, 540), Image.LANCZOS).save(os.path.join(OUT, 'vignette.png'), optimize=True)

# soft disc sprite (white, anti-aliased) for particles / comet heads / sparks
S = 32; SS = 8
big = Image.new('L', (S * SS, S * SS), 0)
ImageDraw.Draw(big).ellipse((SS, SS, S * SS - SS - 1, S * SS - SS - 1), fill=255)
alpha = big.resize((S, S), Image.LANCZOS)
disc = Image.new('RGBA', (S, S), (255, 255, 255, 0)); disc.putalpha(alpha)
disc.save(os.path.join(OUT, 'disc.png'))

json.dump(layout, open(os.path.join(OUT, 'layout.json'), 'w'), indent=1)
print(json.dumps(layout, indent=1)[:3000])
