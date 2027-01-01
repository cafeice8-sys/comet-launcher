// Comet Launcher — เปลือกหน้าจอ: แอนิเมชันเปิด ฉากหลัง ภาพชุดมอด และรายละเอียด (แยกจากส่วนเล่นเกม พังแล้วยังกดเล่นได้)
(function () {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const store = { get(k, d) { try { const v = localStorage.getItem(k); return v === null ? d : v; } catch { return d; } }, set(k, v) { try { localStorage.setItem(k, v); } catch { /* ใช้ค่าเดิม */ } } };
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isLite = () => store.get('comet.lite', '0') === '1';

  /* ---------- ฉากหลัง ---------- */
  const ROOMS = ['night', 'sunset', 'day'];
  function setRoom(r) {
    if (!ROOMS.includes(r)) r = 'night';
    document.documentElement.dataset.room = r;
    document.querySelectorAll('#rooms button').forEach(b => { const on = b.dataset.room === r; b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); });
    store.set('comet.room', r);
  }
  document.querySelectorAll('#rooms button').forEach(b => b.addEventListener('click', () => setRoom(b.dataset.room)));
  setRoom(store.get('comet.room', 'night'));
  // ฉากหลังขยับตามเมาส์เล็กน้อย
  if (!calm) {
    let tx = 0, ty = 0, x = 0, y = 0, on = false;
    const step = () => { x += (tx - x) * .08; y += (ty - y) * .08; $('room').style.transform = `scale(1.03) translate(${x.toFixed(2)}px, ${y.toFixed(2)}px)`; if (Math.abs(tx - x) + Math.abs(ty - y) > .05) requestAnimationFrame(step); else on = false; };
    window.addEventListener('pointermove', (e) => { if (isLite()) return; tx = (.5 - e.clientX / innerWidth) * 16; ty = (.5 - e.clientY / innerHeight) * 10; if (!on) { on = true; requestAnimationFrame(step); } });
  }

  /* ---------- ภาพชุดมอด: ดาวหางคนละสีต่อชุด ---------- */
  const PAL = [['#7cc8ff', '#1d4ed8', '#050a1c'], ['#ffb37a', '#b4325a', '#1a0712'], ['#8ef0c4', '#0f766e', '#04140f'], ['#d3b0ff', '#6d28d9', '#0f0620'], ['#ffe08a', '#b45309', '#180c02'], ['#ff9db8', '#be185d', '#1b0512']];
  const hash = (s) => { let h = 2166136261; for (const c of String(s)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };
  function comet(cv, id, tone) {
    const x = cv.getContext('2d'), w = cv.width, h = cv.height, p = id === 'comet' ? PAL[0] : PAL[1 + (Math.max(1, tone || 1) - 1) % (PAL.length - 1)];
    let s = hash(id) || 1; const rnd = () => { s = Math.imul(s ^ (s >>> 15), 2246822519) >>> 0; s = (s + 0x9e3779b9) >>> 0; return s / 4294967296; };
    const g = x.createLinearGradient(0, 0, w * .3, h); g.addColorStop(0, p[1]); g.addColorStop(.62, p[2]); g.addColorStop(1, '#020308'); x.fillStyle = g; x.fillRect(0, 0, w, h);
    const cx = w * .68, cy = h * (h > w ? .26 : .32), a = Math.PI * .74, L = Math.hypot(w, h) * .9; x.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 46; i++) { const o = (rnd() - .5), l = L * (.25 + rnd() * .75) * (1 - Math.abs(o) * 1.1), da = a + o * .30, e = [cx + Math.cos(da) * l, cy + Math.sin(da) * l], k = x.createLinearGradient(cx, cy, e[0], e[1]), al = .05 + rnd() * .22; k.addColorStop(0, `rgba(255,255,255,${al})`); k.addColorStop(.25, p[0] + Math.round(al * 200).toString(16).padStart(2, '0')); k.addColorStop(1, p[1] + '00'); x.strokeStyle = k; x.lineWidth = (.6 + rnd() * 3.4) * w / 320; x.beginPath(); x.moveTo(cx, cy); x.lineTo(...e); x.stroke(); }
    const r = w * .30, k = x.createRadialGradient(cx, cy, 0, cx, cy, r); k.addColorStop(0, '#fff'); k.addColorStop(.12, '#ffffffe0'); k.addColorStop(.28, p[0] + '88'); k.addColorStop(1, p[0] + '00'); x.fillStyle = k; x.fillRect(cx - r, cy - r, r * 2, r * 2);
    for (let i = 0; i < 40; i++) { x.fillStyle = `rgba(255,255,255,${.15 + rnd() * .6})`; const q = (.5 + rnd() * 1.3) * w / 320; x.fillRect(rnd() * w, rnd() * h, q, q); }
    x.globalCompositeOperation = 'source-over';
  }
  const Shell = { paintSets() { document.querySelectorAll('canvas[data-art]').forEach(c => { if (c.dataset.done) return; c.dataset.done = '1'; comet(c, c.dataset.art, Number(c.dataset.tone)); }); mirror(); } };
  window.CometShell = Shell;

  /* ---------- ข้อความที่โชว์หลายจุด ---------- */
  const text = (id) => ($(id) ? $(id).textContent : '');
  let packArt = '';
  function mirror() {
    const ready = $('sync-dot').className, ver = text('pack-version'), n = text('mod-count'), busy = $('play').disabled;
    const say = busy ? text('play-title') : ready.includes('err') ? 'ต่อเน็ตไม่ได้' : ready.includes('warn') ? 'มีอัปเดตรอโหลด' : text('source-label').startsWith('กำลัง') ? 'กำลังตรวจสอบ' : 'พร้อมเล่น';
    for (const id of ['hero-ready', 'info-ready']) { $(id).textContent = say; $(id).className = ready.includes('err') ? 'err' : ready.includes('warn') ? 'warn' : ''; }
    $('info-ver').textContent = ver; for (const id of ['hero-mods', 'info-mods']) $(id).textContent = Number(n) ? `${n} มอด` : '';
    $('hero-ram').textContent = text('cfg-ram-v') === '-' ? '' : text('cfg-ram-v'); $('info-title').textContent = text('pack-name');
    $('tall-pack').textContent = text('pack-name'); $('tall-mods').textContent = Number(n) ? `${n} มอด${ver ? ` · ${ver}` : ''}` : 'ดูมอดทั้งหมด';
    for (const id of ['play2', 'play3']) $(id).disabled = busy;
    $('play2').classList.toggle('busy', busy);
    const now = document.querySelector('#sets .on'), id = now ? now.dataset.set : 'comet'; if (id !== packArt) { packArt = id; comet($('shot-pack'), id, now ? Number(now.querySelector('.set-art').dataset.tone) : 0); }
  }
  let queued = false; const soon = () => { if (queued) return; queued = true; requestAnimationFrame(() => { queued = false; mirror(); }); };
  const mo = new MutationObserver(soon); const opt = { childList: true, characterData: true, subtree: true, attributes: true, attributeFilter: ['class', 'disabled'] };
  for (const id of ['sync-dot', 'sync-text', 'pack-version', 'pack-name', 'mod-count', 'cfg-ram-v', 'play', 'source-label']) mo.observe($(id), opt);
  Shell.paintSets();

  /* ---------- รายละเอียด ---------- */
  const dlg = $('info-dlg'), open = () => { if (!dlg.open) dlg.showModal(); };
  $('more-btn').addEventListener('click', open); $('more2').addEventListener('click', open); $('info-close').addEventListener('click', () => dlg.close());
  dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });
  document.querySelectorAll('.tg[tabindex]').forEach(t => { if (t.id === 'autoRot') t.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); t.click(); } }); });

  /* ---------- การ์ดเอียงตามเมาส์ ---------- */
  if (!calm) document.addEventListener('pointermove', (e) => {
    const c = e.target.closest && e.target.closest('.h-th, .tall, .set'); if (!c || isLite()) return;
    const r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
    c.style.setProperty('--ry', `${(x * 14).toFixed(1)}deg`); c.style.setProperty('--rx', `${(-y * 10).toFixed(1)}deg`);
    if (!c.dataset.tilt) { c.dataset.tilt = '1'; c.addEventListener('pointerleave', () => { c.style.removeProperty('--ry'); c.style.removeProperty('--rx'); }); }
  });

  /* ---------- แอนิเมชันเปิด: สายดาวหางพุ่งเข้าหาจอ แล้วรวมเป็นชื่อ ---------- */
  const introOn = store.get('comet.intro', '1') !== '0'; $('intro-on').checked = introOn;
  $('intro-on').addEventListener('change', (e) => store.set('comet.intro', e.target.checked ? '1' : '0'));
  let introDone = true, ready = !!window.cometReady, asked = false;
  const ask = () => { if (asked || !ready || !introDone) return; asked = true; if (window.cometPickOnStart) window.cometPickOnStart(); };
  window.addEventListener('comet-ready', () => { ready = true; ask(); });
  function intro() {
    introDone = false; const box = document.createElement('div'); box.className = 'intro'; const cv = document.createElement('canvas'), name = document.createElement('div'); name.className = 'intro-n';
    name.innerHTML = '<b>COMET</b><small>DAOHANG STUDIO</small>'; box.append(cv, name); document.body.append(box); document.body.classList.add('opening');
    let over = false, raf = 0;
    const end = () => { if (over) return; over = true; document.body.classList.remove('opening'); document.body.classList.add('opened'); box.classList.add('bye'); setTimeout(() => { cancelAnimationFrame(raf); box.remove(); introDone = true; ask(); }, 560); };
    const hard = setTimeout(end, 3200); // กันค้าง ไม่ว่าอะไรจะเกิดขึ้น
    box.addEventListener('pointerdown', end); window.addEventListener('keydown', end, { once: true });
    try {
      const x = cv.getContext('2d'), W = cv.width = Math.round(innerWidth * .75), H = cv.height = Math.round(innerHeight * .75), C = ['#9be0ff', '#4aa8ff', '#6f7bff', '#b58cff', '#ffffff', '#ffc98a', '#2ee6d6'];
      const S = Array.from({ length: 150 }, () => ({ a: Math.random() * Math.PI * 2, r: .02 + Math.random() * .5, d: Math.random() * .55, w: .4 + Math.random() * 1.5, c: C[Math.random() * C.length | 0], s: .8 + Math.random() * 1.5 }));
      const t0 = performance.now(); let shown = false;
      const draw = (now) => {
        const t = (now - t0) / 1000; x.globalCompositeOperation = 'source-over'; x.fillStyle = '#02040b'; x.fillRect(0, 0, W, H); x.globalCompositeOperation = 'lighter'; x.lineCap = 'round';
        const cx = W / 2, cy = H / 2, M = Math.hypot(W, H) * .62, go = Math.min(1, t / 1.25);
        for (const s of S) { const q = (go - s.d * .5) * s.s; if (q <= 0) continue; const e = Math.pow(q, 2.4), r1 = (s.r * .12 + e) * M * 1.35, r0 = r1 - (.05 + e * .9) * M, f = Math.max(0, 1 - Math.max(0, t - 1.05) * 2.4); if (f <= 0) continue; const co = Math.cos(s.a), si = Math.sin(s.a), g = x.createLinearGradient(cx + co * r0, cy + si * r0, cx + co * r1, cy + si * r1); g.addColorStop(0, s.c + '00'); g.addColorStop(1, s.c); x.globalAlpha = f * Math.min(1, q * 5); x.strokeStyle = g; x.lineWidth = s.w * (1 + e * 5) * W / 1100; x.beginPath(); x.moveTo(cx + co * Math.max(r0, 0), cy + si * Math.max(r0, 0)); x.lineTo(cx + co * r1, cy + si * r1); x.stroke(); }
        const fl = Math.exp(-Math.pow((t - 1.12) / .17, 2)); if (fl > .01) { const g = x.createRadialGradient(cx, cy, 0, cx, cy, M); g.addColorStop(0, `rgba(235,248,255,${fl})`); g.addColorStop(.4, `rgba(110,180,255,${fl * .5})`); g.addColorStop(1, 'rgba(40,70,200,0)'); x.globalAlpha = 1; x.fillStyle = g; x.fillRect(0, 0, W, H); }
        x.globalAlpha = 1; if (!shown && t > 1.05) { shown = true; name.classList.add('on'); }
        if (t > 2.45) { clearTimeout(hard); end(); } if (!over || t < 3.2) raf = requestAnimationFrame(draw);
      };
      raf = requestAnimationFrame(draw);
    } catch { end(); }
  }
  if (introOn && !calm && !document.hidden) intro(); else { document.body.classList.add('opened'); ask(); }
})();
