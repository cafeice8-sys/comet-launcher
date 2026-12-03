// Comet Launcher — หน้าจอ
{
  const $ = (id) => document.getElementById(id);
  const api = window.comet;

  let pack = null;          // ข้อมูลแพ็กจาก main
  let mods = [];
  let settings = null;
  let maxRam = 8;
  let auth = { loggedIn: false };
  let info = {};
  let busy = false;
  let gameOpen = false;

  // ---------- ตัวช่วย ----------
  function el(tag, cls, text) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined) e.textContent = text;
    return e;
  }
  let toastTimer;
  function toast(msg) {
    const t = $('toast');
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove('show'), 3500);
  }
  function setProgress(text, percent) {
    $('status').textContent = text;
    $('percent').textContent = percent === null || percent === undefined ? '' : `${percent}%`;
    const fill = $('bar-fill');
    fill.style.width = `${percent || 0}%`;
    fill.classList.toggle('zero', !percent);
  }
  function formatSize(bytes) {
    if (!bytes) return '';
    return bytes < 1048576 ? `${(bytes / 1024).toFixed(0)} KB` : `${(bytes / 1048576).toFixed(1)} MB`;
  }

  // ---------- แท็บ ----------
  function showTab(name) {
    document.querySelectorAll('.tabs button').forEach(b => b.classList.toggle('active', b.dataset.tab === name));
    ['home', 'mods', 'settings'].forEach(v => $(`tab-${v}`).classList.toggle('hidden', v !== name));
  }
  document.querySelectorAll('[data-tab]').forEach(b => b.addEventListener('click', () => showTab(b.dataset.tab)));
  document.querySelectorAll('[data-goto]').forEach(b => b.addEventListener('click', () => showTab(b.dataset.goto)));

  // ---------- บัญชี ----------
  function renderAccount() {
    const box = $('account');
    box.replaceChildren();
    if (!auth.loggedIn) {
      const b = el('button', 'btn-login', 'เข้าสู่ระบบ Microsoft');
      b.addEventListener('click', doLogin);
      box.append(b);
      return;
    }
    const wrap = el('div', 'acct-box');
    wrap.append(el('div', 'avatar', (auth.name || '?').charAt(0).toUpperCase()));
    const txt = el('div');
    txt.append(el('div', 'acct-name', auth.name), el('div', 'acct-sub', 'Minecraft Java'));
    const out = el('button', 'btn-text', 'ออกจากระบบ');
    out.addEventListener('click', async () => {
      auth = await api.logout();
      renderAccount();
      toast('ออกจากระบบแล้ว');
    });
    wrap.append(txt, out);
    box.append(wrap);
  }
  async function doLogin() {
    toast('กำลังเปิดหน้าต่างเข้าสู่ระบบ Microsoft...');
    const r = await api.login();
    if (r.ok) {
      auth = r;
      renderAccount();
      toast(`ยินดีต้อนรับ ${r.name}!`);
      return true;
    }
    toast(r.message || 'เข้าสู่ระบบไม่สำเร็จ');
    return false;
  }

  // ---------- แพ็กมอด ----------
  async function loadPack() {
    $('sync-text').textContent = 'กำลังตรวจสอบแพ็กมอด...';
    $('sync-dot').className = 'dot';
    const r = await api.loadPack();
    if (!r.ok) {
      $('sync-text').textContent = r.message || 'โหลดแพ็กไม่สำเร็จ';
      $('sync-dot').className = 'dot err';
      $('source-label').textContent = 'ออฟไลน์';
      return;
    }
    pack = r.pack;
    mods = r.mods;
    $('source-label').textContent = r.source === 'online' ? 'ออนไลน์ • ซิงค์กับเซิร์ฟเวอร์' : 'ออฟไลน์ • ใช้ข้อมูลล่าสุดที่เคยโหลด';
    renderPack();
  }

  function renderPack() {
    if (!pack) return;
    const active = mods.filter(m => m.enabled && !m.error);
    const pending = active.filter(m => !m.installed);

    $('mod-count').textContent = mods.length;
    $('pack-version').textContent = pack.version ? `v${pack.version}` : '';
    $('pack-name').textContent = pack.name;
    $('pack-mc').textContent = `Minecraft ${pack.minecraft} • ${pack.loader === 'fabric' ? 'Fabric' : pack.loader}`;
    if (pack.news) $('news').textContent = pack.news;

    const ip = $('ip-btn');
    if (pack.server && pack.server.host) {
      const addr = pack.server.port && pack.server.port !== 25565 ? `${pack.server.host}:${pack.server.port}` : pack.server.host;
      ip.textContent = `IP: ${addr}`;
      ip.hidden = false;
      ip.onclick = async () => {
        try { await navigator.clipboard.writeText(addr); toast(`คัดลอก IP "${addr}" แล้ว`); } catch { toast(addr); }
      };
    }
    $('members-btn').hidden = !pack.memberPage;
    $('discord-btn').hidden = !pack.discord;

    if (!mods.length) {
      $('sync-text').textContent = 'แอดมินยังไม่ได้ใส่มอดในแพ็ก (เล่นแบบ Fabric เปล่าได้)';
      $('sync-dot').className = 'dot';
    } else if (pending.length) {
      $('sync-text').textContent = `มีมอดใหม่ ${pending.length} ไฟล์ • กดเข้าเล่นเพื่อโหลดอัตโนมัติ`;
      $('sync-dot').className = 'dot warn';
    } else {
      $('sync-text').textContent = `มอดครบ ${active.length} ไฟล์ ตรงกับเซิร์ฟเวอร์แล้ว`;
      $('sync-dot').className = 'dot';
    }

    if (!busy && !gameOpen) {
      if (pending.length) setProgress(`รอโหลดมอดใหม่ ${pending.length} ไฟล์`, 0);
      else setProgress('พร้อมเข้าเล่น', mods.length ? 100 : 0);
      $('play-sub').textContent = pending.length ? `ซิงค์ ${pending.length} มอดใหม่ & เข้าเล่นทันที` : 'ซิงค์มอดอัตโนมัติ';
    }

    // หน้าหลัก: มอดล่าสุด
    const home = $('home-mods');
    home.replaceChildren();
    const sorted = [...active].sort((a, b) => (a.installed ? 1 : 0) - (b.installed ? 1 : 0)).slice(0, 5);
    if (!sorted.length) home.append(el('div', 'empty', 'ยังไม่มีมอดในแพ็ก'));
    sorted.forEach(m => {
      const row = el('div', `mini${m.installed ? '' : ' pending'}`);
      const left = el('div');
      left.append(el('div', 'mini-name', m.name), el('div', 'mini-file', m.fileName || ''));
      row.append(left, label(m));
      home.append(row);
    });

    // แท็บมอด
    const grid = $('mod-grid');
    grid.replaceChildren();
    if (!mods.length) {
      grid.append(el('div', 'empty', 'ยังไม่มีมอด แอดมินลากไฟล์ .jar ไปวางในโฟลเดอร์ modpack/mods บน GitHub ได้เลย'));
    }
    mods.forEach(m => {
      const card = el('div', `glass mod${m.enabled && !m.installed && !m.error ? ' pending' : ''}${m.enabled ? '' : ' off'}`);
      const top = el('div', 'mod-top');
      top.append(el('div', 'mod-name', m.name), label(m));
      const foot = el('div', 'mod-foot');
      foot.append(el('span', '', [m.category, formatSize(m.size)].filter(Boolean).join(' • ')));
      if (!m.required && !m.error) {
        const sw = el('label', 'switch');
        const cb = document.createElement('input');
        cb.type = 'checkbox';
        cb.checked = m.enabled;
        cb.addEventListener('change', async () => {
          settings = await api.setOptional(m.key, cb.checked);
          m.enabled = cb.checked;
          renderPack();
          toast(cb.checked ? `เปิดใช้ ${m.name}` : `ปิด ${m.name} (จะลบออกตอนเข้าเกมครั้งถัดไป)`);
        });
        sw.append(cb, el('span', '', 'ใช้มอดนี้'));
        foot.append(sw);
      }
      card.append(top, el('div', 'mini-file', m.error ? m.error : (m.fileName || '')), foot);
      grid.append(card);
    });
  }
  function label(m) {
    if (m.error) return el('span', 'lbl err', 'หาไฟล์ไม่เจอ');
    if (m.enabled && !m.installed) return el('span', 'lbl new', 'รอดาวน์โหลด');
    return m.required ? el('span', 'lbl req', 'บังคับ') : el('span', 'lbl opt', 'มอดเสริม');
  }

  // ---------- ตั้งค่า ----------
  function renderSettings() {
    const ram = $('ram');
    ram.max = String(maxRam);
    ram.value = String(settings.ram);
    $('ram-value').textContent = `${Number(settings.ram).toFixed(1)} GB`;
    $('ram-hint').textContent = `เครื่องนี้มี RAM ${maxRam} GB • แนะนำ 4–6 GB (ถ้าใช้ Shaders 6–8 GB)`;
    $('screen').value = settings.fullscreen ? 'fullscreen' : `${settings.width}x${settings.height}`;
    if (!$('screen').value) $('screen').value = '1280x720';
    $('auto-join').checked = !!settings.autoJoin;
  }
  $('ram').addEventListener('input', (e) => { $('ram-value').textContent = `${Number(e.target.value).toFixed(1)} GB`; });
  $('ram').addEventListener('change', async (e) => {
    settings = await api.saveSettings({ ram: Number(e.target.value) });
    toast(`ตั้ง RAM เป็น ${Number(settings.ram).toFixed(1)} GB แล้ว`);
  });
  $('screen').addEventListener('change', async (e) => {
    const v = e.target.value;
    const patch = v === 'fullscreen' ? { fullscreen: true } : { fullscreen: false, width: Number(v.split('x')[0]), height: Number(v.split('x')[1]) };
    settings = await api.saveSettings(patch);
  });
  $('auto-join').addEventListener('change', async (e) => { settings = await api.saveSettings({ autoJoin: e.target.checked }); });
  $('folder-btn').addEventListener('click', () => api.openGameFolder());
  $('logs-btn').addEventListener('click', () => api.openLogs());

  let repairArmed = false;
  $('repair-btn').addEventListener('click', async () => {
    if (!repairArmed) {
      repairArmed = true;
      $('repair-btn').textContent = 'กดอีกครั้งเพื่อยืนยัน';
      setTimeout(() => { repairArmed = false; $('repair-btn').textContent = 'ลบมอดแล้วโหลดใหม่ทั้งหมด'; }, 3000);
      return;
    }
    repairArmed = false;
    $('repair-btn').textContent = 'ลบมอดแล้วโหลดใหม่ทั้งหมด';
    const r = await api.repair();
    toast(r.ok ? 'ลบไฟล์มอดแล้ว จะโหลดใหม่ตอนกดเข้าเล่น' : r.message);
    loadPack();
  });

  const openUpload = () => api.openExternal(info.uploadUrl);
  $('upload-btn').addEventListener('click', openUpload);
  $('admin-upload').addEventListener('click', openUpload);
  $('admin-upload-opt').addEventListener('click', () => api.openExternal(info.uploadOptionalUrl));
  $('admin-folder').addEventListener('click', () => api.openExternal(info.modsFolderUrl));
  $('refresh-btn').addEventListener('click', () => { loadPack(); toast('กำลังตรวจอัปเดตมอด...'); });
  $('members-btn').addEventListener('click', () => pack && api.openExternal(pack.memberPage));
  $('discord-btn').addEventListener('click', () => pack && api.openExternal(pack.discord));

  // ---------- เข้าเล่น ----------
  const playTitle = (t) => { $('play-title').textContent = t; };
  async function play() {
    if (busy || gameOpen) return;
    if (!auth.loggedIn) {
      const ok = await doLogin();
      if (!ok) return;
    }
    busy = true;
    $('play').disabled = true;
    playTitle('กำลังซิงค์ & เปิดเกม...');
    $('play-sub').textContent = 'ครั้งแรกอาจใช้เวลาหลายนาที';
    const r = await api.launch();
    if (!r.ok) {
      busy = false;
      $('play').disabled = false;
      playTitle('▶ เข้าเล่นเกม');
      if (r.needLogin) {
        auth = { loggedIn: false };
        renderAccount();
      }
      setProgress(r.message || 'เปิดเกมไม่สำเร็จ', 0);
      toast(r.message || 'เปิดเกมไม่สำเร็จ');
      return;
    }
    loadPack();
  }
  $('play').addEventListener('click', play);

  api.onProgress(({ text, percent }) => setProgress(text, percent));
  api.onGameState((s) => {
    if (s.running) {
      gameOpen = true;
      busy = false;
      playTitle('เกมกำลังเปิดอยู่');
      $('play-sub').textContent = 'ปิดเกมเพื่อกลับมาที่รันเชอร์';
      return;
    }
    gameOpen = false;
    busy = false;
    $('play').disabled = false;
    playTitle('▶ เข้าเล่นเกม');
    if (s.crashed) {
      setProgress('เกมปิดตัวผิดปกติ เปิดไฟล์ log ในหน้าตั้งค่าเพื่อดูสาเหตุ', 0);
      toast('เกมปิดตัวผิดปกติ ลองลด Shaders หรือเพิ่ม RAM');
    }
    loadPack();
  });

  // ---------- พื้นหลังดาวหาง ----------
  const canvas = $('space');
  const ctx = canvas.getContext('2d');
  let W = 0, H = 0, stars = [], comets = [];
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function resize() {
    W = canvas.width = window.innerWidth;
    H = canvas.height = window.innerHeight;
    stars = Array.from({ length: 110 }, () => ({ x: Math.random() * W, y: Math.random() * H, r: Math.random() * 1.5 + .3, a: Math.random(), s: Math.random() * .015 + .005 }));
  }
  function spawn() {
    comets.push({ x: Math.random() * W * 1.2, y: -20, len: Math.random() * 110 + 70, sp: Math.random() * 5 + 4, size: Math.random() * 1.8 + 1, a: 1 });
  }
  function frame() {
    ctx.clearRect(0, 0, W, H);
    const g = ctx.createRadialGradient(W * .75, H * .25, 10, W * .75, H * .25, Math.max(W * .55, 11));
    g.addColorStop(0, 'rgba(30,86,160,.22)'); g.addColorStop(.5, 'rgba(0,229,255,.05)'); g.addColorStop(1, 'rgba(5,7,14,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    for (const s of stars) {
      s.a += s.s; if (s.a > 1 || s.a < .15) s.s *= -1;
      ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2); ctx.fillStyle = `rgba(210,240,255,${s.a})`; ctx.fill();
    }
    for (let i = comets.length - 1; i >= 0; i--) {
      const c = comets[i];
      c.x -= c.sp * 1.2; c.y += c.sp * .75; c.a -= .006;
      const a = Math.max(c.a, 0), tx = c.x + c.len * 1.2, ty = c.y - c.len * .75;
      const cg = ctx.createLinearGradient(c.x, c.y, tx, ty);
      cg.addColorStop(0, `rgba(255,255,255,${a})`); cg.addColorStop(.3, `rgba(0,229,255,${a * .8})`); cg.addColorStop(1, 'rgba(30,86,160,0)');
      ctx.beginPath(); ctx.moveTo(c.x, c.y); ctx.lineTo(tx, ty); ctx.strokeStyle = cg; ctx.lineWidth = c.size; ctx.lineCap = 'round'; ctx.stroke();
      ctx.beginPath(); ctx.arc(c.x, c.y, c.size * 1.2, 0, Math.PI * 2); ctx.fillStyle = `rgba(255,255,255,${a})`; ctx.fill();
      if (c.a <= 0 || c.y > H + 50 || c.x < -100) comets.splice(i, 1);
    }
    if (Math.random() < .018 && comets.length < 4) spawn();
    requestAnimationFrame(frame);
  }
  window.addEventListener('resize', resize);
  resize();
  if (!reduce) { spawn(); frame(); }

  // ---------- เริ่มต้น ----------
  (async () => {
    setProgress('กำลังเตรียมรันเชอร์...', 0);
    const [s, a, i] = await Promise.all([api.getSettings(), api.authStatus(), api.appInfo()]);
    settings = s.settings;
    maxRam = s.maxRam;
    auth = a;
    info = i;
    $('app-info').textContent = `Comet Launcher v${info.version} • ไฟล์เกมอยู่ที่ ${info.dataDir}`;
    renderAccount();
    renderSettings();
    await loadPack();
  })();
}
