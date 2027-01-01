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
  let showWhy = () => {};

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
  window.cometToast = toast;
  const stage = () => (window.CometStage && window.CometStage.ok ? window.CometStage : null);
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
    ['home', 'char', 'mods', 'settings', 'admin'].forEach(v => $(`tab-${v}`).classList.toggle('hidden', v !== name));
    if (stage()) stage().show(name === 'home' ? 'hero' : name === 'char' ? 'char' : null);
  }
  document.querySelectorAll('[data-tab]').forEach(b => b.addEventListener('click', () => showTab(b.dataset.tab)));
  document.querySelectorAll('[data-goto]').forEach(b => b.addEventListener('click', () => {
    if (adminMode) exitAdmin();
    showTab(b.dataset.goto);
  }));

  // ---------- บัญชี ----------
  // ---------- Discord ----------
  let dc = { enabled: false };
  function renderDiscordChip(box) {
    if (!dc.enabled) return;
    if (dc.loggedIn && dc.user) {
      const chip = el('div', `acct-dc${dc.ok ? '' : ' bad'}`);
      const img = document.createElement('img');
      img.src = dc.user.avatar; img.alt = '';
      chip.append(img, el('span', '', dc.user.name));
      chip.title = dc.ok ? 'Discord • กดเพื่อตรวจสถานะอีกครั้ง' : (dc.reason || '');
      chip.addEventListener('click', () => refreshDiscord(true));
      box.append(chip);
    } else {
      const b = el('button', 'btn-dc', 'เข้าสู่ระบบ Discord');
      b.addEventListener('click', doDiscordLogin);
      box.append(b);
    }
  }
  function renderDiscordGate() {
    const gate = $('dcGate');
    const block = isComet() && dc.enabled && dc.required && !dc.ok;
    gate.hidden = !block;
    if (!block) return;
    $('dcGateText').textContent = dc.reason || 'เซิร์ฟนี้สำหรับสมาชิกดิสเซิร์ฟ — เข้าสู่ระบบด้วย Discord เพื่อเริ่มเล่น';
    const u = $('dcGateUser');
    u.replaceChildren();
    if (dc.loggedIn && dc.user) {
      const img = document.createElement('img');
      img.src = dc.user.avatar; img.alt = '';
      u.append(img, el('span', '', dc.user.name));
      u.hidden = false;
    } else u.hidden = true;
    $('dcGateLogin').hidden = !!dc.loggedIn;
    $('dcGateRetry').hidden = !dc.loggedIn;
    $('dcGateSwitch').hidden = !dc.loggedIn;
    $('dcGateInvite').hidden = !dc.invite;
  }
  async function refreshDiscord(showToast) {
    try { dc = await api.discord.status(); } catch { dc = { enabled: false }; }
    renderAccount();
    renderDiscordGate();
    if (showToast && dc.enabled) toast(dc.ok ? `Discord: ${dc.user ? dc.user.name : ''} ✓` : (dc.reason || 'ยังเข้าเล่นไม่ได้'));
  }
  async function doDiscordLogin() {
    const btn = $('dcGateLogin');
    btn.disabled = true;
    btn.textContent = 'กำลังเปิดหน้าต่าง Discord...';
    const r = await api.discord.login();
    btn.disabled = false;
    btn.textContent = 'เข้าสู่ระบบด้วย Discord';
    if (r && r.ok) {
      dc = r;
      renderAccount();
      renderDiscordGate();
      toast(dc.ok ? `ยินดีต้อนรับ ${dc.user ? dc.user.name : ''}!` : (dc.reason || ''));
    } else toast((r && r.message) || 'เข้าสู่ระบบ Discord ไม่สำเร็จ');
  }
  $('dcGateLogin').addEventListener('click', doDiscordLogin);
  $('dcGateRetry').addEventListener('click', () => refreshDiscord(true));
  $('dcGateInvite').addEventListener('click', () => { if (dc.invite) api.openExternal(dc.invite); });
  $('dcGateSwitch').addEventListener('click', async () => { dc = await api.discord.logout(); renderAccount(); renderDiscordGate(); });

  function renderAccount() {
    const box = $('account');
    box.replaceChildren();
    renderDiscordChip(box);
    if (!auth.loggedIn) {
      const b = el('button', 'btn-login', 'เข้าสู่ระบบ Microsoft');
      b.addEventListener('click', doLogin);
      box.append(b);
      return;
    }
    const wrap = el('div', 'acct-box');
    const face = el('canvas', 'face'); face.width = face.height = 64; face.dataset.face = '';
    wrap.append(face);
    const txt = el('div');
    txt.append(el('div', 'acct-name', auth.name), el('div', 'acct-sub', 'Minecraft Java'));
    const out = el('button', 'btn-text', 'ออกจากระบบ');
    out.addEventListener('click', async () => {
      auth = await api.logout();
      renderAccount();
      if (stage()) stage().reloadSkin();
      toast('ออกจากระบบแล้ว');
    });
    wrap.append(txt, out);
    box.append(wrap);
    if (stage()) stage().drawFaces();
  }
  async function doLogin() {
    toast('กำลังเปิดหน้าต่างเข้าสู่ระบบ Microsoft...');
    const r = await api.login();
    if (r.ok) {
      auth = r;
      renderAccount();
      if (stage()) stage().reloadSkin();
      toast(`ยินดีต้อนรับ ${r.name}!`);
      return true;
    }
    toast(r.message || 'เข้าสู่ระบบไม่สำเร็จ');
    return false;
  }

  // ---------- แพ็กมอด ----------
  async function loadPack() {
    if (api.profiles) { const p = await api.profiles.state(); if (p.ok) prof = p; }
    renderDiscordGate();
    if (!isComet()) { $('source-label').textContent = 'เล่นด้วยชุดมอดของคุณ'; renderProfile(); return; }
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

  // ---------- ชุดมอดของผู้เล่นเอง (เล่นเซิร์ฟอื่น) ----------
  let prof = { active: 'comet', list: [], mods: [] };
  const isComet = () => prof.active === 'comet';
  const curProf = () => prof.list.find(p => p.id === prof.active);
  const LOADER = { forge: 'Forge', neoforge: 'NeoForge', fabric: 'Fabric', vanilla: 'ไม่ใช้มอด' };
  let profDel = null, profDelTimer;
  async function profCall(promise, done) {
    const r = await promise;
    if (!r.ok) { toast(r.message || 'ทำไม่สำเร็จ'); return null; }
    prof = r;
    if (isComet()) await loadPack(); else { renderDiscordGate(); renderProfile(); }
    if (done) done(r);
    return r;
  }
  function modsHead() {
    const own = !isComet(), p = curProf();
    ['prof-add', 'prof-folder', 'prof-edit'].forEach(id => { $(id).hidden = !own; });
    $('upload-btn').hidden = own; $('mod-filter').hidden = own;
    $('mods-title').textContent = own ? `มอดในชุด “${p.name}”` : 'มอดทั้งหมดในแพ็ก';
    $('mods-desc').textContent = own
      ? 'ลากไฟล์ .jar หรือ .zip มาวางในหน้านี้ได้เลย กดเปิด/ปิดได้โดยไฟล์ไม่หาย และไม่กระทบชุด Comet MC'
      : 'มอดที่ขึ้นว่า “เปลี่ยนเองได้” กดเปิด/ปิดได้เลย มีผลเฉพาะเครื่องนี้ ไฟล์ไม่หาย ส่วนมอดบังคับต้องมีครบถึงเข้าเซิร์ฟได้';
  }
  function renderProfile() {
    const p = curProf(); if (!p) return;
    renderSets();
    modsHead();
    const on = prof.mods.filter(m => m.on).length;
    $('mod-count').textContent = prof.mods.length;
    $('pack-version').textContent = '';
    $('pack-name').textContent = p.name;
    $('pack-mc').textContent = `Minecraft ${p.mc} • ${LOADER[p.loader]}`;
    ['news', 'ip-btn', 'members-btn', 'discord-btn'].forEach(id => { $(id).hidden = true; });
    const warns = prof.mods.filter(m => m.on && m.warn).length;
    $('sync-text').textContent = p.loader === 'vanilla' ? 'เล่นแบบไม่ใช้มอด' : warns ? `มีมอด ${warns} ตัวที่ไม่ตรงตัวโหลด ดูในหน้ามอด` : `เปิดใช้มอด ${on} จาก ${prof.mods.length} ตัว`;
    $('sync-dot').className = warns ? 'dot warn' : 'dot';
    if (!busy && !gameOpen) {
      setProgress('พร้อมเข้าเล่น', 100);
      $('play-sub').textContent = !p.server ? 'เปิดเกมแล้วเลือกเซิร์ฟเอง' : settings && settings.autoJoin ? `เข้า ${p.server}` : `เซิร์ฟ ${p.server}`;
    }
    const grid = $('mod-grid');
    grid.replaceChildren();
    if (!prof.mods.length) grid.append(el('div', 'empty', p.loader === 'vanilla' ? 'ชุดนี้ไม่ใช้มอด กดเข้าเล่นได้เลย' : 'ยังไม่มีมอด ลากไฟล์ .jar มาวางที่นี่ หรือกด “+ เพิ่มมอด”'));
    prof.mods.forEach(m => {
      const card = el('div', `glass mod${m.on ? '' : ' off'}${m.warn && m.on ? ' pending' : ''}`);
      const name = m.fileName.replace(/\.jar$/i, '').replace(/[-_+]+/g, ' ');
      const top = el('div', 'mod-top'); top.append(el('div', 'mod-name', name));
      const foot = el('div', 'mod-foot');
      foot.append(el('span', '', formatSize(m.size)));
      const sw = el('button', `on-btn big ${m.on ? 'on' : 'off'}`, m.on ? 'เปิดอยู่' : 'ปิดอยู่');
      sw.type = 'button'; sw.setAttribute('role', 'switch'); sw.setAttribute('aria-checked', String(m.on)); sw.setAttribute('aria-label', name);
      sw.addEventListener('click', () => profCall(api.profiles.toggle(p.id, m.fileName, !m.on)));
      const sure = profDel === m.fileName;
      const del = el('button', `del-btn${sure ? ' confirm' : ''}`, sure ? 'ยืนยันลบ?' : 'ลบ');
      del.addEventListener('click', () => {
        clearTimeout(profDelTimer);
        if (!sure) { profDel = m.fileName; profDelTimer = setTimeout(() => { profDel = null; if (!isComet()) renderProfile(); }, 3000); renderProfile(); return; }
        profDel = null;
        profCall(api.profiles.deleteMod(p.id, m.fileName), () => toast('ย้ายมอดไปถังขยะแล้ว'));
      });
      foot.append(sw, del);
      card.append(top);
      if (m.warn) card.append(el('div', 'mod-desc warn', m.warn));
      card.append(el('div', 'mini-file', m.fileName), foot);
      card.dataset.search = normSearch(m.fileName); card.dataset.kind = 'opt'; card.dataset.name = name;
      grid.append(card);
    });
    applyModSearch();
  }
  const added = (r) => {
    const n = (r.added || []).length, bad = r.bad || [], warn = (r.added || []).filter(x => x.warn).length;
    if (n || bad.length) toast([n ? `เพิ่มมอดแล้ว ${n} ตัว` : '', warn ? `${warn} ตัวไม่ตรงตัวโหลด` : '', bad.length ? `ใช้ไม่ได้: ${bad.slice(0, 2).join(', ')}` : ''].filter(Boolean).join(' · '));
  };
  $('prof-add').addEventListener('click', () => profCall(api.profiles.pick(prof.active), added));
  $('prof-folder').addEventListener('click', () => profCall(api.profiles.openFolder(prof.active)));
  $('prof-edit').addEventListener('click', () => openProfDlg(curProf()));
  $('tab-mods').addEventListener('dragover', (e) => { if (!isComet()) { e.preventDefault(); $('tab-mods').classList.add('drop-on'); } });
  $('tab-mods').addEventListener('dragleave', (e) => { if (!$('tab-mods').contains(e.relatedTarget)) $('tab-mods').classList.remove('drop-on'); });
  $('tab-mods').addEventListener('drop', (e) => {
    $('tab-mods').classList.remove('drop-on');
    if (isComet() || !e.dataTransfer.files.length) return;
    e.preventDefault();
    profCall(api.profiles.addFiles(prof.active, e.dataTransfer.files), added);
  });

  // เลือกชุดมอด: การ์ดในหน้าหลัก + หน้าจอเลือกเต็มจอ
  function setList() {
    return [{ id: 'comet', name: 'Comet MC', sub: 'แพ็กของเซิร์ฟ อัปเดตให้อัตโนมัติ' },
      ...prof.list.map(p => ({ id: p.id, name: p.name, sub: `Minecraft ${p.mc} • ${LOADER[p.loader]}` }))];
  }
  function pickSet(id, name, after) {
    if (busy || gameOpen) { toast('รอให้เกมหรือการโหลดเสร็จก่อนค่อยเปลี่ยนชุดมอด'); return; }
    if (id !== prof.active) profCall(api.profiles.select(id), () => toast(`ใช้ชุดมอด ${name} แล้ว`));
    if (after) after();
  }
  function setCard(p, after, i) {
    const b = el('button', `set${p.id === prof.active ? ' on' : ''}`); b.type = 'button'; b.dataset.set = p.id;
    const art = el('canvas', 'set-art'); art.width = 320; art.height = 320; art.dataset.art = p.id; art.dataset.tone = String(i || 0);
    const t = el('span', 'set-t'); t.append(el('b', '', p.name), el('small', '', p.id === prof.active ? 'กำลังใช้อยู่' : p.sub));
    b.append(art, t); b.addEventListener('click', () => pickSet(p.id, p.name, after && (() => after(b))));
    return b;
  }
  function newSetCard(after) {
    const b = el('button', 'set new'); b.type = 'button';
    const t = el('span', 'set-t'); t.append(el('b', '', 'สร้างชุดใหม่'), el('small', '', 'ไว้เล่นเซิร์ฟอื่น'));
    b.append(el('span', 'set-art plus', '+'), t);
    b.addEventListener('click', () => { if (busy || gameOpen) { toast('รอให้เกมหรือการโหลดเสร็จก่อน'); return; } if (after) after(null); openProfDlg(null); });
    return b;
  }
  function renderSets() {
    $('sets').replaceChildren(...setList().map((p, i) => setCard(p, null, i)), newSetCard());
    if (window.CometShell) window.CometShell.paintSets();
  }
  function closePick(chosen) {
    const p = $('pick'); if (p.hidden) return;
    if (chosen) chosen.classList.add('zoom');
    p.classList.add('bye'); setTimeout(() => { p.hidden = true; p.classList.remove('bye'); }, chosen ? 520 : 200);
  }
  function openPick() {
    if (busy || gameOpen) { toast('รอให้เกมหรือการโหลดเสร็จก่อนค่อยเปลี่ยนชุดมอด'); return; }
    $('pick-row').replaceChildren(...setList().map((p, i) => setCard(p, closePick, i)), newSetCard(closePick));
    $('pick').hidden = false; $('pick').classList.remove('bye');
    if (window.CometShell) window.CometShell.paintSets();
    const first = $('pick-row').querySelector('.on') || $('pick-row').firstElementChild; if (first) first.focus({ preventScroll: true });
  }
  $('prof-btn').addEventListener('click', openPick);
  $('pick-close').addEventListener('click', () => closePick(null));
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closePick(null); });
  // เปิดรันเชอร์มาแล้วมีหลายชุด ให้เลือกก่อน (มีชุดเดียวไม่ถาม)
  window.cometPickOnStart = () => { if (prof.list.length && !busy && !gameOpen && !adminMode && !$('updateBar').classList.contains('ready')) openPick(); };

  // หน้าต่างสร้าง/แก้ไข
  let editing = null, delArmed = false;
  const pfErr = (t) => { $('pf-err').textContent = t || ''; $('pf-err').hidden = !t; };
  async function openProfDlg(p) {
    editing = p; delArmed = false; pfErr('');
    $('prof-dlg-title').textContent = p ? 'แก้ไขชุดมอด' : 'สร้างชุดมอดใหม่';
    $('pf-ok').textContent = p ? 'บันทึก' : 'สร้างชุดมอด';
    $('pf-del').hidden = !p; $('pf-del').textContent = 'ลบชุดนี้';
    $('pf-name').value = p ? p.name : ''; $('pf-server').value = p ? p.server : ''; $('pf-loader').value = p ? p.loader : 'forge';
    const fill = (list) => {
      const want = $('pf-mc').value || (p ? p.mc : '1.20.1');
      $('pf-mc').replaceChildren(...list.map(v => { const o = el('option', '', v); o.value = v; return o; }));
      $('pf-mc').value = list.includes(want) ? want : list[0];
    };
    $('pf-mc').replaceChildren(); fill([...new Set([p ? p.mc : '1.20.1', '1.20.1'])]);
    $('prof-dlg').showModal(); $('pf-name').focus();
    const r = await api.profiles.versions();
    if (r.ok && r.versions.length) fill([...new Set([...r.versions, ...(p ? [p.mc] : [])])]);
    else pfErr('โหลดรายชื่อเวอร์ชันไม่ได้ ตรวจอินเทอร์เน็ตแล้วเปิดหน้าต่างนี้ใหม่');
  }
  $('pf-cancel').addEventListener('click', () => $('prof-dlg').close());
  $('prof-form').addEventListener('submit', async (e) => {
    e.preventDefault(); pfErr('');
    const input = { name: $('pf-name').value, mc: $('pf-mc').value, loader: $('pf-loader').value, server: $('pf-server').value };
    $('pf-ok').disabled = true;
    const r = editing ? await api.profiles.edit(editing.id, input) : await api.profiles.create(input);
    $('pf-ok').disabled = false;
    if (!r.ok) { pfErr(r.message); return; }
    const made = !editing;
    $('prof-dlg').close();
    prof = r; renderDiscordGate(); $('source-label').textContent = 'เล่นด้วยชุดมอดของคุณ'; renderProfile();
    if (made) { if (input.loader !== 'vanilla') showTab('mods'); toast('สร้างชุดมอดแล้ว เพิ่มมอดได้เลย'); } else toast('บันทึกแล้ว');
  });
  $('pf-del').addEventListener('click', async () => {
    if (!delArmed) { delArmed = true; $('pf-del').textContent = 'ลบทั้งมอดและโลกในชุดนี้?'; return; }
    $('prof-dlg').close();
    await profCall(api.profiles.remove(editing.id), () => toast('ย้ายชุดมอดไปถังขยะแล้ว'));
  });

  function renderPack() {
    if (!isComet()) { renderProfile(); return; }
    if (!pack) return;
    renderSets();
    modsHead();
    const active = mods.filter(m => m.enabled && !m.error);
    const pending = active.filter(m => !m.installed);

    $('mod-count').textContent = mods.length;
    $('pack-version').textContent = pack.version ? `v${pack.version}` : '';
    $('pack-name').textContent = pack.name;
    $('pack-mc').textContent = `Minecraft ${pack.minecraft} • ${({ forge: 'Forge', fabric: 'Fabric' })[pack.loader] || pack.loader}`;
    $('news').textContent = pack.news || '';
    $('news').hidden = !pack.news;

    // ไม่แสดง IP เซิร์ฟในรันเชอร์ (เข้าเซิร์ฟผ่านปุ่ม PLAY ในเกมแทน)
    $('ip-btn').hidden = true;
    $('members-btn').hidden = !pack.memberPage;
    $('discord-btn').hidden = !pack.discord;

    if (!mods.length) {
      $('sync-text').textContent = 'แอดมินยังไม่ได้ใส่มอดในแพ็ก (เล่นแบบ Forge เปล่าได้)';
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

    // หน้าหลัก: มอดล่าสุด (มีเฉพาะธีมเก่า)
    const home = $('home-mods') || document.createElement('div');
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
    // มอดที่ผู้เล่นเปลี่ยนเองได้ขึ้นก่อน
    [...mods].sort((a, b) => (a.required ? 1 : 0) - (b.required ? 1 : 0)).forEach(m => {
      const card = el('div', `glass mod${m.enabled && !m.installed && !m.error ? ' pending' : ''}${m.enabled ? '' : ' off'}`);
      const top = el('div', 'mod-top');
      top.append(el('div', 'mod-name', m.name), label(m));
      const foot = el('div', 'mod-foot');
      foot.append(el('span', '', [m.category, formatSize(m.size)].filter(Boolean).join(' • ')));
      if (!m.required && !m.error) {
        // สวิตช์ของผู้เล่น: มีผลเฉพาะเครื่องนี้ ไฟล์ไม่หาย
        const parent = m.needs ? mods.find(x => x.optKey === m.needs) : null;
        const locked = !!(m.needs && !(parent && parent.enabled));
        const sw = el('button', `on-btn big ${m.enabled ? 'on' : 'off'}`, locked ? 'เปิดตัวหลักก่อน' : m.enabled ? 'เปิดอยู่' : 'ปิดอยู่');
        sw.type = 'button';
        sw.disabled = locked;
        sw.setAttribute('role', 'switch');
        sw.setAttribute('aria-checked', String(!!m.enabled));
        sw.setAttribute('aria-label', m.name);
        sw.addEventListener('click', async () => {
          const on = !m.chosen;
          m.chosen = on;
          mods.forEach(x => { if (!x.needs) x.enabled = x.required || x.chosen; });
          mods.forEach(x => { if (x.needs) x.enabled = (x.required || x.chosen) && mods.some(y => y.optKey === x.needs && y.enabled); });
          renderPack();
          settings = await api.setOptional(m.optKey || m.key, on);
          toast(`${on ? 'เปิด' : 'ปิด'} ${m.name} แล้ว ${gameOpen ? 'มีผลเมื่อเปิดเกมรอบหน้า' : 'มีผลตอนกดเข้าเล่น'}${on ? '' : ' (ไฟล์ยังเก็บไว้)'}`);
        });
        foot.append(sw);
      }
      if (adminAuth.loggedIn && m.fileName) {
        const confirming = pendingPackDelete === m.fileName;
        const del = el('button', `del-btn${confirming ? ' confirm' : ''}`, confirming ? 'ยืนยันลบ?' : 'ลบ (แอดมิน)');
        del.addEventListener('click', () => deleteFromPack(m));
        foot.append(del);
      }
      card.append(top);
      if (m.desc && !m.required) card.append(el('div', 'mod-desc', m.desc));
      card.append(el('div', 'mini-file', m.error ? m.error : (m.fileName || '')), foot);
      card.dataset.search = normSearch([m.name, m.fileName, m.category, m.version].filter(Boolean).join(' '));
      card.dataset.kind = m.error || (m.enabled && !m.installed) ? 'issue' : m.required ? 'req' : 'opt';
      card.dataset.name = m.name || '';
      grid.append(card);
    });
    applyModSearch();
  }

  // ---------- ค้นหามอด ----------
  const normSearch = (t) => String(t || '').toLowerCase().replace(/[-_+.\[\]()]+/g, ' ').replace(/\s+/g, ' ').trim();
  function applyModSearch() {
    const q = normSearch($('mod-search').value);
    const words = q ? q.split(' ') : [];
    const kind = $('mod-filter').value;
    const cards = [...$('mod-grid').querySelectorAll('.mod')];
    let shown = 0;
    for (const c of cards) {
      const okText = words.every(w => c.dataset.search.includes(w));
      const okKind = kind === 'all' || c.dataset.kind === kind;
      c.hidden = !(okText && okKind);
      const nameEl = c.querySelector('.mod-name');
      if (nameEl) {
        const name = c.dataset.name;
        nameEl.replaceChildren();
        const first = words.find(w => name.toLowerCase().includes(w));
        if (first && !c.hidden) {
          const i = name.toLowerCase().indexOf(first);
          const mk = document.createElement('mark');
          mk.textContent = name.slice(i, i + first.length);
          nameEl.append(name.slice(0, i), mk, name.slice(i + first.length));
        } else nameEl.textContent = name;
      }
      if (!c.hidden) shown++;
    }
    const filtered = words.length || kind !== 'all';
    $('mod-search-count').textContent = filtered ? `${shown}/${cards.length}` : '';
    $('mod-search-empty').hidden = !(filtered && cards.length && !shown);
  }
  $('mod-search').addEventListener('input', () => { if ($('tab-mods').classList.contains('hidden') && $('mod-search').value.trim()) showTab('mods'); applyModSearch(); });
  $('mod-filter').addEventListener('change', applyModSearch);
  $('mod-search').addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.target.value = ''; applyModSearch(); } });
  document.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'f') {
      e.preventDefault();
      if (adminMode) { showAd('mods'); $('admin-search').focus(); $('admin-search').select(); return; }
      showTab('mods');
      $('mod-search').focus();
      $('mod-search').select();
    }
  });
  function label(m) {
    if (m.error) return el('span', 'lbl err', 'หาไฟล์ไม่เจอ');
    if (m.enabled && !m.installed) return el('span', 'lbl new', 'รอดาวน์โหลด');
    return m.required ? el('span', 'lbl req', 'บังคับ') : el('span', 'lbl opt', 'เปลี่ยนเองได้');
  }

  // ---------- ตั้งค่า ----------
  function renderSettings() {
    const ram = $('ram');
    ram.max = String(maxRam);
    ram.value = String(settings.ram);
    $('screen').value = settings.fullscreen ? 'fullscreen' : `${settings.width}x${settings.height}`;
    if (!$('screen').value) $('screen').value = '1280x720';
    renderQuickSettings();
  }
  const gbText = (v) => `${v % 1 ? v.toFixed(1) : v} GB`;
  // โชว์ว่าเกมกินแรมไปเท่าไรของทั้งเครื่อง และเตือนถ้าให้เยอะจน Windows ไม่พอ
  function showRam(v) {
    const left = Math.max(0, maxRam - v), good = maxRam >= 14 ? 6 : maxRam >= 5 ? 4 : 3, tight = v > maxRam * .75 && maxRam > 4, low = v < Math.min(4, good);
    const each = (k, fn) => document.querySelectorAll(`[data-ram="${k}"]`).forEach(fn);
    for (const id of ['ram-value', 'info-ram']) $(id).textContent = gbText(v); each('now', e => { e.textContent = gbText(v); });
    $('ram-fill').style.width = `${Math.min(100, v / maxRam * 100)}%`; $('ram-bar').classList.toggle('tight', tight || low);
    $('ram-a').textContent = `เกม ${gbText(v)}`; $('ram-b').textContent = `เหลือให้ Windows ${gbText(left)}`;
    $('ram-hint').textContent = tight ? `ให้เกมเยอะไป Windows จะไม่พอใช้ เครื่องอาจค้าง แนะนำ ${good} GB` : low ? `น้อยไปสำหรับแพ็กนี้ เกมอาจค้างตอนโหลด แนะนำ ${good} GB` : `เครื่องนี้มีแรม ${maxRam} GB มีผลตอนเปิดเกมรอบหน้า`;
    $('ram-hint').className = tight || low ? 'hint warn' : 'hint';
    each('word', e => { e.textContent = tight ? 'เยอะไป' : low ? 'น้อยไป' : v === good ? 'กำลังดี' : ''; });
    each('less', e => { e.disabled = v <= 2; }); each('more', e => { e.disabled = v >= maxRam; });
  }
  let ramToast;
  async function setRam(v) {
    settings = await api.saveSettings({ ram: Math.max(2, Math.min(maxRam, v)) }); renderSettings();
    clearTimeout(ramToast); ramToast = setTimeout(() => toast(`ให้แรมเกม ${gbText(Number(settings.ram))} แล้ว`), 350);
  }
  for (const b of document.querySelectorAll('[data-ram="less"]')) b.addEventListener('click', () => setRam(Math.ceil(Number(settings.ram)) - 1));
  for (const b of document.querySelectorAll('[data-ram="more"]')) b.addEventListener('click', () => setRam(Math.floor(Number(settings.ram)) + 1));
  // แผงขวาหน้าหลัก: RAM / สวิตช์ ด่วน (ตัวเดียวกับหน้าตั้งค่า)
  function renderQuickSettings() {
    if (!settings) return;
    const cur = Number(settings.ram), good = maxRam >= 14 ? 6 : maxRam >= 5 ? 4 : 3;
    const opts = [[good === 3 ? 3 : 4, 'พอเล่นได้'], [6, 'เล่นยาวๆ'], [8, 'เปิดเชดเดอร์'], [12, 'มอดหนักมาก']].filter(([v], i) => !i || v <= maxRam * .7);
    $('cfg-ram').replaceChildren(...opts.map(([v, word]) => {
      const b = el('button', Math.abs(cur - v) < .01 ? 'on' : ''); b.type = 'button'; b.setAttribute('aria-pressed', String(Math.abs(cur - v) < .01));
      b.append(el('b', '', `${v} GB`), el('small', '', v === good ? 'แนะนำสำหรับเครื่องนี้' : word));
      b.addEventListener('click', () => setRam(v)); return b;
    }));
    showRam(cur);
    $('cfg-autojoin').classList.toggle('on', !!settings.autoJoin);
    $('cfg-hide').classList.toggle('on', settings.hideOnPlay !== false);
    if ($('lite-mode') && stage()) $('lite-mode').checked = stage().isLite();
    renderGfx();
  }
  // ความลื่น: อัตโนมัติ / ลื่นสุด / ภาพเต็ม (มีผลตอนเปิดเกมรอบหน้า)
  async function renderGfx() {
    const mode = settings.gfx || 'auto';
    for (const b of $('cfg-gfx').children) b.classList.toggle('on', b.dataset.v === mode);
    const g = await api.gfxState().catch(() => null);
    if (!g || g.mode !== (settings.gfx || 'auto')) return;
    try { if (g.lite && stage() && localStorage.getItem('comet.lite') === null) { stage().setLite(true); if ($('lite-mode')) $('lite-mode').checked = true; } } catch { /* ใช้ค่าเดิม */ }
    $('cfg-gfx-v').textContent = `ตอนนี้: ${g.lite ? 'โหมดลื่น' : 'ภาพเต็ม'}`;
    $('info-gfx').textContent = g.lite ? 'โหมดลื่น' : 'ภาพเต็ม';
    $('cfg-gfx-v').title = g.lite && g.why.length ? `เครื่องนี้: ${g.why.join(' · ')}` : g.gpu;
  }
  for (const b of $('cfg-gfx').children) b.addEventListener('click', async () => {
    settings = await api.saveSettings({ gfx: b.dataset.v });
    await renderGfx();
    toast(b.dataset.v === 'full' ? 'ใช้ภาพตามที่ตั้งเองในเกม (เริ่มตอนเปิดเกมรอบหน้า)' : b.dataset.v === 'lite' ? 'เปิดโหมดลื่นแล้ว (เริ่มตอนเปิดเกมรอบหน้า)' : `ให้รันเชอร์เลือกตามสเปก ตอนนี้ใช้${$('info-gfx').textContent}`);
  });
  const quickToggle = (id, keyName, invertDefault) => {
    const fire = async () => {
      const on = !$(id).classList.contains('on');
      settings = await api.saveSettings({ [keyName]: on });
      renderSettings();
    };
    $(id).addEventListener('click', fire);
    $(id).addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fire(); } });
  };
  quickToggle('cfg-autojoin', 'autoJoin');
  quickToggle('cfg-hide', 'hideOnPlay');
  if ($('lite-mode')) $('lite-mode').addEventListener('change', (e) => { if (stage()) stage().setLite(e.target.checked); toast(e.target.checked ? 'เปิดโหมดประหยัดแล้ว' : 'ปิดโหมดประหยัดแล้ว'); });
  $('ram').addEventListener('input', (e) => showRam(Number(e.target.value)));
  $('ram').addEventListener('change', (e) => setRam(Number(e.target.value)));
  $('screen').addEventListener('change', async (e) => {
    const v = e.target.value;
    const patch = v === 'fullscreen' ? { fullscreen: true } : { fullscreen: false, width: Number(v.split('x')[0]), height: Number(v.split('x')[1]) };
    settings = await api.saveSettings(patch);
  });
  $('folder-btn').addEventListener('click', () => api.openGameFolder());
  // เกมล้ม: บอกสาเหตุกับวิธีแก้เป็นภาษาไทย
  const RESCUE = 'https://cafeice8-sys.github.io/comet-launcher/';
  const items = (id, list) => { $(id).replaceChildren(...(list || []).map((t) => { const li = document.createElement('li'); li.textContent = t; return li; })); $(id).classList.toggle('hidden', !(list || []).length); };
  showWhy = (w) => {
    $('why-who').textContent = w.who === 'player' ? 'แก้ที่เครื่องนี้ได้เลย' : 'ถ้าเป็นหลายคน ส่งข้อความนี้ให้แอดมิน';
    $('why-title').textContent = w.title; $('why-text').textContent = w.why; items('why-list', w.list); items('why-steps', w.steps);
    if (!$('why-dlg').open) $('why-dlg').showModal();
  };
  $('why-close').addEventListener('click', () => $('why-dlg').close());
  $('why-ask').addEventListener('click', () => { $('why-dlg').close(); openAsk(); });
  $('rescue-btn').addEventListener('click', () => api.openExternal(RESCUE));
  $('why-reset').addEventListener('click', () => { $('why-dlg').close(); document.querySelector('[data-tab="settings"]')?.click(); $('reset-btn').click(); });

  // ---------- ถามว่าทำไมเข้าไม่ได้ ----------
  const ACT = {
    refresh: ['โหลดมอดให้ครบ', () => refreshMods()], reset: ['ล้างมอดแล้วโหลดใหม่', async () => { const r = await api.reset(); if (!r.ok) { toast(r.message); return; } await loadPack(); refreshMods(); }],
    repair: ['ไปที่ปุ่มซ่อมทั้งหมด', () => { showTab('settings'); $('repair-btn').scrollIntoView({ block: 'center' }); $('repair-btn').focus(); }], ram: ['ไปปรับแรม', () => showTab('settings')], tune: ['ไปหน้าปรับเกม', () => showTab('settings')],
    login: ['ล็อกอิน Microsoft', async () => { if (await doLogin()) openAsk(); }], char: ['ไปหน้าตัวละคร', () => showTab('char')], play: ['เข้าเล่นเกม', () => play()], again: ['เช็กอีกครั้ง', null]
  };
  let asking = false;
  function bubble(cls, ...kids) { const d = el('div', `msg ${cls}`); d.append(...kids); $('ask-log').append(d); d.scrollIntoView({ block: 'end' }); return d; }
  async function ask(q) {
    if (asking || !q.trim()) return;
    asking = true; $('ask-go').disabled = true; $('ask-in').value = '';
    bubble('me', q.length > 220 ? `${q.slice(0, 220)}…` : q);
    const wait = bubble('bot wait', 'กำลังเช็กบัญชี มอด และเซิร์ฟ…');
    let r; try { r = await api.ask(q); } catch { r = null; }
    wait.remove(); asking = false; $('ask-go').disabled = false;
    if (!r) { bubble('bot', 'เช็กไม่สำเร็จ ลองถามใหม่อีกครั้ง'); return; }
    const box = bubble('bot', el('b', 'a-t', r.title), el('p', '', r.text));
    if (r.steps.length) { const ol = el('ol'); r.steps.forEach(t => ol.append(el('li', '', t))); box.append(ol); }
    if (r.also.length) box.append(el('p', 'a-also', `เจออีก: ${r.also.join(' · ')}`));
    const ck = el('div', 'a-ck'); r.checks.forEach(([n, ok]) => { const s = el('span', ok === true ? 'ok' : ok === false ? 'bad' : '', n); s.title = ok === true ? 'ปกติ' : ok === false ? 'มีปัญหา' : 'ยังไม่ได้เช็ก'; s.append(el('i', 'sr', ` ${s.title}`)); ck.append(s); }); box.append(ck);
    const a = ACT[r.act]; if (a) { const b = el('button', 'more', a[0]); b.type = 'button'; b.addEventListener('click', () => { if (r.act === 'again') { ask(q); return; } $('ask-dlg').close(); a[1](); }); box.append(b); }
    box.scrollIntoView({ block: 'end' }); $('ask-in').focus();
  }
  function openAsk() {
    if (!$('ask-log').childElementCount) bubble('bot', el('p', '', 'เล่าอาการมาได้เลย เดี๋ยวเช็กเครื่องนี้ให้แล้วบอกวิธีแก้'));
    if (!$('ask-dlg').open) $('ask-dlg').showModal(); $('ask-in').focus();
  }
  $('ask-chips').append(...['เข้าเซิร์ฟไม่ได้', 'เกมเปิดไม่ขึ้น', 'เล่นๆ อยู่แล้วเด้งออก', 'เกมกระตุก'].map(t => { const b = el('button', '', t); b.type = 'button'; b.addEventListener('click', () => ask(t)); return b; }));
  $('ask-form').addEventListener('submit', (e) => { e.preventDefault(); ask($('ask-in').value); });
  for (const id of ['ask-side', 'ask-tune']) $(id).addEventListener('click', openAsk);
  $('ask-close').addEventListener('click', () => $('ask-dlg').close());
  $('ask-dlg').addEventListener('click', (e) => { if (e.target === $('ask-dlg')) $('ask-dlg').close(); });
  $('info-tune').addEventListener('click', () => { $('info-dlg').close(); showTab('settings'); });

  let repairArmed = false;
  $('repair-btn').addEventListener('click', async () => {
    if (!repairArmed) {
      repairArmed = true;
      $('repair-btn').textContent = 'กดอีกครั้งเพื่อยืนยัน';
      setTimeout(() => { repairArmed = false; $('repair-btn').textContent = 'ซ่อมทั้งหมด (รวม Java + Forge · ช้า)'; }, 3000);
      return;
    }
    repairArmed = false;
    $('repair-btn').textContent = 'ซ่อมทั้งหมด (รวม Java + Forge · ช้า)';
    const r = await api.repair();
    toast(r.ok ? 'ล้างไฟล์ที่อาจเสียแล้ว กดเข้าเล่นเพื่อโหลดใหม่' : r.message);
    loadPack();
  });

  let resetArmed = false;
  const resetLabel = 'รีเซ็ตมอด Comet MC (โหลดมอดใหม่ · เร็ว)';
  $('reset-btn').addEventListener('click', async () => {
    if (!resetArmed) {
      resetArmed = true;
      $('reset-btn').textContent = 'กดอีกครั้งเพื่อยืนยันรีเซ็ตมอด';
      setTimeout(() => { resetArmed = false; $('reset-btn').textContent = resetLabel; }, 3000);
      return;
    }
    resetArmed = false;
    $('reset-btn').textContent = 'กำลังรีเซ็ต...';
    $('reset-btn').disabled = true;
    const r = await api.reset();
    $('reset-btn').disabled = false;
    $('reset-btn').textContent = resetLabel;
    toast(r.ok ? 'รีเซ็ตมอดแล้ว กดเข้าเล่นเพื่อโหลดมอดใหม่' : (r.message || 'รีเซ็ตไม่สำเร็จ'));
    if (r.ok) loadPack();
  });

  $('upload-btn').addEventListener('click', () => enterAdmin());
  $('members-btn').addEventListener('click', () => pack && api.openExternal(pack.memberPage));
  $('discord-btn').addEventListener('click', () => pack && api.openExternal(pack.discord));

  // ---------- ลบมอดจากแท็บ "มอดในแพ็ก" (แอดมิน) ----------
  let pendingPackDelete = null, pendingPackTimer;
  async function deleteFromPack(m) {
    if (publishing) return;
    if (pendingPackDelete !== m.fileName) {
      pendingPackDelete = m.fileName;
      clearTimeout(pendingPackTimer);
      pendingPackTimer = setTimeout(() => { pendingPackDelete = null; renderPack(); }, 3000);
      renderPack();
      return;
    }
    pendingPackDelete = null;
    clearTimeout(pendingPackTimer);
    if (!adminDraft) {
      toast('กำลังโหลดแพ็กจาก GitHub...');
      await loadAdmin();
      if (!adminDraft) return;
    }
    if (isDirty()) { toast('มีการแก้ไขค้างในมุมมองแอดมิน เผยแพร่หรือยกเลิกก่อน'); return; }
    const target = adminDraft.mods.find(x => x.fileName.toLowerCase() === m.fileName.toLowerCase());
    if (!target) { toast(`ไม่พบ ${m.fileName} ในแพ็กบน GitHub (อาจถูกลบไปแล้ว) กดตรวจอัปเดต`); return; }
    target.removed = true;
    toast(`กำลังลบ ${m.name} ออกจากแพ็ก...`);
    const ok = await publishDraft();
    if (!ok) { target.removed = false; renderAdmin(); }
  }

  // ---------- หลังบ้านแอดมิน ----------
  let adminMode = false;
  let adminAuth = { loggedIn: false };
  let adminLive = null;   // { mods, manifest } จาก GitHub
  let adminDraft = null;  // { mods: [...], }
  let publishing = false;

  const targetPath = (fileName, required) => `modpack/mods/${required ? '' : 'optional/'}${fileName}`;

  function setView(name) {
    ['home', 'char', 'mods', 'settings', 'admin'].forEach(v => $(`tab-${v}`).classList.toggle('hidden', v !== name));
    if (stage()) stage().show(name === 'home' ? 'hero' : null);
  }

  async function enterAdmin() {
    adminMode = true;
    document.body.dataset.mode = 'admin';
    if (stage()) stage().setActive(false);
    document.querySelector('.tabs').classList.add('hidden'); $('side-more').classList.add('hidden'); document.querySelector('.find').classList.add('hidden');
    $('admin-banner').classList.remove('hidden');
    $('mode-lb').textContent = 'กลับหน้าผู้เล่น';
    $('mode-btn').classList.add('on');
    $('player-dock').classList.add('hidden');
    $('admin-dock').classList.remove('hidden');
    setView('admin');
    adminAuth = await api.admin.status();
    renderPack();
    if (!adminAuth.loggedIn) {
      $('admin-connect').classList.remove('hidden');
      $('admin-panel').classList.add('hidden');
      renderAdminDock();
      return;
    }
    $('admin-connect').classList.add('hidden');
    $('admin-panel').classList.remove('hidden');
    if (!adminLive) await loadAdmin();
    else renderAdmin();
  }

  function exitAdmin() {
    adminMode = false;
    document.body.dataset.mode = '';
    document.querySelector('.tabs').classList.remove('hidden'); $('side-more').classList.remove('hidden'); document.querySelector('.find').classList.remove('hidden');
    $('admin-banner').classList.add('hidden');
    $('mode-lb').textContent = 'หลังบ้านแอดมิน';
    $('mode-btn').classList.remove('on');
    $('admin-dock').classList.add('hidden');
    $('player-dock').classList.remove('hidden');
    showTab('home');
    if (isDirty()) toast('ยังมีการแก้ไขที่ยังไม่ได้เผยแพร่ (เก็บไว้ให้แล้ว)');
  }
  $('mode-btn').addEventListener('click', () => (adminMode ? exitAdmin() : enterAdmin()));
  $('admin-back').addEventListener('click', exitAdmin);
  $('connect-back').addEventListener('click', exitAdmin);

  async function loadAdmin() {
    $('admin-msg').textContent = 'กำลังโหลดแพ็กจาก GitHub...';
    const r = await api.admin.load();
    if (!r.ok) {
      toast(r.message);
      $('admin-msg').textContent = r.message;
      return;
    }
    adminLive = { mods: r.mods, manifest: r.manifest || {} };
    resetDraft();
  }

  function resetDraft() {
    const m = adminLive.manifest;
    adminDraft = {
      mods: adminLive.mods.map(x => ({ ...x, origRequired: x.required, disabled: !!x.disabled, origDisabled: !!x.disabled, isNew: false, removed: false, data: null })),
      whitelist: { enabled: !!(m.whitelist && m.whitelist.enabled), players: ((m.whitelist && m.whitelist.players) || []).map(p => ({ name: p.name, uuid: p.uuid })) }
    };
    renderWhitelist();
    $('m-news').value = m.news || '';
    $('m-host').value = (m.server && m.server.host) || '';
    $('m-port').value = (m.server && m.server.port) || 25565;
    $('m-discord').value = m.discord || '';
    $('m-member').value = m.memberPage || '';
    const da = m.discordAuth || {};
    $('m-dc-client').value = da.clientId || '';
    $('m-dc-guild').value = da.guildId || '';
    $('m-dc-roles').value = (da.roles || []).join(', ');
    $('m-dc-required').checked = da.clientId ? da.required !== false : true;
    renderAdmin();
  }

  function metaFromForm() {
    return {
      news: $('m-news').value.trim(),
      host: $('m-host').value.trim(),
      port: Number($('m-port').value) || 25565,
      discord: $('m-discord').value.trim(),
      memberPage: $('m-member').value.trim(),
      dcClient: $('m-dc-client').value.trim(),
      dcGuild: $('m-dc-guild').value.trim(),
      dcRoles: $('m-dc-roles').value.split(/[\s,]+/).filter(Boolean),
      dcRequired: $('m-dc-required').checked
    };
  }
  function discordAuthOf(f) {
    return f.dcClient && f.dcGuild ? { clientId: f.dcClient, guildId: f.dcGuild, roles: f.dcRoles, required: f.dcRequired } : null;
  }
  function metaChanged() {
    if (!adminLive) return false;
    const m = adminLive.manifest, f = metaFromForm();
    return f.news !== (m.news || '') || f.host !== ((m.server && m.server.host) || '') || f.port !== ((m.server && Number(m.server.port)) || 25565)
      || f.discord !== (m.discord || '') || f.memberPage !== (m.memberPage || '')
      || JSON.stringify(discordAuthOf(f)) !== JSON.stringify(m.discordAuth && m.discordAuth.clientId ? { clientId: m.discordAuth.clientId, guildId: m.discordAuth.guildId, roles: m.discordAuth.roles || [], required: m.discordAuth.required !== false } : null);
  }
  function isDirty() {
    if (!adminDraft) return false;
    return metaChanged() || whitelistChanged() || adminDraft.mods.some(m => m.isNew || m.removed || m.data || m.required !== m.origRequired || m.disabled !== m.origDisabled);
  }

  // ---------- ไวท์ลิสต์ ----------
  function whitelistChanged() {
    if (!adminDraft || !adminDraft.whitelist || !adminLive) return false;
    const w = adminLive.manifest.whitelist || {};
    const a = JSON.stringify({ e: !!w.enabled, p: (w.players || []).map(p => p.uuid) });
    const b = JSON.stringify({ e: adminDraft.whitelist.enabled, p: adminDraft.whitelist.players.map(p => p.uuid) });
    return a !== b;
  }
  function renderWhitelist() {
    if (!adminDraft || !adminDraft.whitelist) return;
    const wl = adminDraft.whitelist;
    $('wl-enabled').checked = wl.enabled;
    const list = $('wl-list');
    list.replaceChildren();
    const liveIds = new Set(((adminLive.manifest.whitelist || {}).players || []).map(p => p.uuid));
    if (!wl.players.length) list.append(el('div', 'muted small', 'ยังไม่มีรายชื่อ — ถ้าเปิดไวท์ลิสต์ตอนนี้จะไม่มีใครเข้าเล่นได้'));
    wl.players.forEach((p) => {
      const row = el('div', `wl-item${liveIds.has(p.uuid) ? '' : ' new'}`);
      const img = document.createElement('img');
      img.alt = '';
      img.src = `https://mc-heads.net/avatar/${p.uuid}/24`;
      img.onerror = () => { img.style.visibility = 'hidden'; };
      const name = el('b', '', p.name);
      const id = el('span', 'uuid', p.uuid.slice(0, 8));
      const rm = el('button', 'del-btn', 'เอาออก');
      rm.addEventListener('click', () => { wl.players = wl.players.filter(x => x !== p); renderWhitelist(); renderAdminDock(); });
      row.append(img, name, id, rm);
      list.append(row);
    });
  }
  $('wl-enabled').addEventListener('change', () => {
    if (!adminDraft) return;
    adminDraft.whitelist.enabled = $('wl-enabled').checked;
    if (adminDraft.whitelist.enabled && !adminDraft.whitelist.players.length) toast('เพิ่มชื่อตัวเองก่อนนะ ไม่งั้นจะไม่มีใครเข้าเล่นได้');
    renderAdminDock();
  });
  async function addWhitelist() {
    if (!adminDraft) return;
    const name = $('wl-name').value.trim();
    if (!name) return;
    $('wl-add-btn').disabled = true;
    const r = await api.admin.lookupPlayer(name);
    $('wl-add-btn').disabled = false;
    if (!r.ok) { toast(r.message); return; }
    if (adminDraft.whitelist.players.some(p => p.uuid === r.uuid)) { toast(`${r.name} อยู่ในไวท์ลิสต์แล้ว`); return; }
    adminDraft.whitelist.players.push({ name: r.name, uuid: r.uuid });
    $('wl-name').value = '';
    renderWhitelist();
    renderAdminDock();
    toast(`เพิ่ม ${r.name} แล้ว (กดส่งให้ผู้เล่นเพื่อใช้งาน)`);
  }
  $('wl-add-btn').addEventListener('click', addWhitelist);
  $('wl-name').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); addWhitelist(); } });

  const changedMod = (m) => m.isNew || m.removed || m.data || m.required !== m.origRequired || m.disabled !== m.origDisabled;
  // สรุปสั้นๆ ว่าแก้อะไรไว้ ก่อนกดส่งให้ผู้เล่น
  function draftSummary() {
    const M = adminDraft.mods, n = (f) => M.filter(f).length, add = n(m => m.isNew && !m.removed), rep = n(m => m.data && !m.isNew && !m.removed), del = n(m => m.removed), off = n(m => !m.removed && m.disabled && !m.origDisabled), on = n(m => !m.removed && !m.disabled && m.origDisabled), kind = n(m => !m.removed && !m.isNew && m.required !== m.origRequired);
    return [add && `เพิ่ม ${add} มอด`, rep && `เปลี่ยนไฟล์ ${rep}`, del && `ลบ ${del}`, off && `ปิด ${off}`, on && `เปิดกลับ ${on}`, kind && `เปลี่ยนประเภท ${kind}`, metaChanged() && 'ข่าวหรือข้อมูลเซิร์ฟ', whitelistChanged() && 'รายชื่อคนเข้าเล่น'].filter(Boolean).join(' · ');
  }
  function renderAdminDock() {
    const dirty = isDirty();
    $('admin-discard').classList.toggle('hidden', !dirty);
    $('admin-publish').disabled = publishing || !adminAuth.loggedIn || !dirty;
    const msg = $('admin-msg');
    msg.classList.toggle('draft', dirty);
    if (!adminAuth.loggedIn) msg.textContent = 'เชื่อมต่อ GitHub ก่อนจึงจะแก้แพ็กได้';
    else if (!publishing) msg.textContent = dirty ? `ยังไม่ได้ส่ง: ${draftSummary()}` : 'ผู้เล่นใช้แพ็กล่าสุดอยู่ แก้อะไรแล้วค่อยกดส่ง';
    $('a-state').textContent = publishing ? 'กำลังส่งให้ผู้เล่น' : dirty ? 'มีที่แก้ไว้ ยังไม่ได้ส่ง' : 'ผู้เล่นได้ชุดล่าสุดแล้ว';
    $('admin-dock').classList.toggle('idle', !!adminDraft && !dirty && !publishing);
  }

  let pendingDelete = null, pendingDeleteTimer;
  function renderAdmin() {
    if (!adminDraft) return;
    const live = adminDraft.mods.filter(m => !m.removed && !m.disabled);
    $('a-version').textContent = adminLive.manifest.version ? `v${adminLive.manifest.version}` : '-';
    const off = adminDraft.mods.filter(m => !m.removed && m.disabled).length;
    $('a-req').textContent = live.filter(m => m.required).length; $('a-opt').textContent = live.filter(m => !m.required).length; $('a-off').textContent = off; $('a-offw').hidden = !off;
    $('a-login').textContent = adminAuth.login || '-';

    const tbody = $('admin-table');
    tbody.replaceChildren();
    if (!adminDraft.mods.length) {
      const tr = el('tr');
      const td = el('td', 'empty', 'ยังไม่มีมอดในแพ็ก ลากไฟล์ .jar มาวางด้านบนได้เลย');
      td.colSpan = 5;
      tr.append(td);
      tbody.append(tr);
    }
    const nice = (m) => (m.name && !/\.jar$/i.test(m.name) ? m.name : m.fileName.replace(/\.jar$/i, '')).replace(/[-_+]+/g, ' ').trim();
    [...adminDraft.mods].sort((a, b) => !!b.isNew - !!a.isNew || nice(a).localeCompare(nice(b))).forEach((m) => {
      const tr = el('tr', m.removed ? 'removed' : m.disabled ? 'off' : '');
      const onTd = el('td', 'c-on'), sw = el('button', `tg${m.disabled || m.removed ? '' : ' on'}`); sw.type = 'button'; sw.append(el('i'));
      sw.setAttribute('role', 'switch'); sw.setAttribute('aria-checked', String(!m.disabled)); sw.setAttribute('aria-label', `ใช้มอด ${nice(m)}`); sw.title = m.disabled ? 'เปิดใช้อีกครั้ง' : 'ปิดไว้ก่อน ไฟล์ยังอยู่'; sw.disabled = m.removed;
      sw.addEventListener('click', () => { m.disabled = !m.disabled; renderAdmin(); }); onTd.append(sw);

      const nameTd = el('td', 'c-name'); nameTd.append(el('div', 'file-cell', nice(m)), el('small', '', [m.fileName, formatSize(m.size), m.source === 'curseforge' ? 'CurseForge' : m.source === 'vault' ? 'ล็อกไฟล์ไว้' : ''].filter(Boolean).join(' · ')));
      const st = m.removed ? 'จะถูกลบ' : m.isNew ? 'เพิ่มใหม่' : m.data ? 'เปลี่ยนไฟล์' : m.disabled !== m.origDisabled ? (m.disabled ? 'จะปิด' : 'จะเปิด') : m.required !== m.origRequired ? 'เปลี่ยนประเภท' : m.disabled ? 'ปิดไว้' : '';
      const stTd = el('td', 'c-st'); if (st) stTd.append(el('span', changedMod(m) ? 'lbl new' : 'lbl opt', st));

      const typeTd = el('td', 'c-type'), sel = el('select'); sel.setAttribute('aria-label', `ประเภทของ ${nice(m)}`); sel.disabled = m.removed;
      for (const [v, t] of [['1', 'ทุกคนต้องมี'], ['', 'ปิดเองได้']]) { const o = el('option', '', t); o.value = v; sel.append(o); } sel.value = m.required ? '1' : '';
      sel.addEventListener('change', () => { m.required = !!sel.value; renderAdmin(); if (!m.required) toast('ใช้กับมอดภาพหรือหน้าจอเท่านั้น ถ้าเซิร์ฟมีมอดนี้ด้วย คนที่ปิดจะเข้าเซิร์ฟไม่ได้'); }); typeTd.append(sel);

      const actTd = el('td', 'c-act');
      if (m.removed) { const undo = el('button', 'link', 'เอากลับ'); undo.addEventListener('click', () => { m.removed = false; renderAdmin(); }); actTd.append(undo); }
      else {
        const sure = pendingDelete === m, del = el('button', `del-btn${sure ? ' confirm' : ''}`, sure ? 'ลบถาวร?' : 'ลบ'); del.title = 'ลบแล้วไฟล์หายถาวร ถ้าแค่พักไว้ให้ใช้สวิตช์ทางซ้าย';
        del.addEventListener('click', () => {
          if (pendingDelete !== m) { pendingDelete = m; clearTimeout(pendingDeleteTimer); pendingDeleteTimer = setTimeout(() => { pendingDelete = null; renderAdmin(); }, 3000); renderAdmin(); return; }
          pendingDelete = null; if (m.isNew) adminDraft.mods = adminDraft.mods.filter(x => x !== m); else m.removed = true; renderAdmin();
        }); actTd.append(del);
      }
      tr.append(onTd, nameTd, stTd, typeTd, actTd);
      tr.dataset.search = normSearch([m.fileName, m.name, m.source].filter(Boolean).join(' '));
      tr.dataset.kind = `${m.required ? 'req' : 'opt'}${m.disabled ? ' off' : ''}${changedMod(m) ? ' changed' : ''}`;
      tr.dataset.name = nice(m);
      tbody.append(tr);
    });
    renderChips();
    applyAdminSearch();
    renderAdminDock();
  }

  // ---------- แท็บและตัวกรองในหลังบ้าน ----------
  function showAd(name) {
    document.querySelectorAll('#ad-tabs button').forEach(b => b.setAttribute('aria-selected', String(b.dataset.ad === name)));
    document.querySelectorAll('.ad-nav button').forEach(b => b.classList.toggle('active', b.dataset.ad === name));
    for (const n of ['mods', 'server', 'people', 'account']) $(`ad-${n}`).hidden = n !== name;
  }
  document.querySelectorAll('[data-ad]').forEach(b => b.addEventListener('click', () => { showAd(b.dataset.ad); if (b.closest('.ad-nav')) $('ad-tabs').scrollIntoView({ block: 'start', behavior: 'smooth' }); }));
  showAd('mods');
  $('add-mod').addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); $('jar-input').click(); } });
  function renderChips() {
    const rows = [...$('admin-table').querySelectorAll('tr')].map(r => (r.dataset.kind || '').split(' ')), sel = $('admin-filter');
    $('ad-chips').replaceChildren(...[...sel.options].map(o => {
      const n = o.value === 'all' ? adminDraft.mods.length : rows.filter(k => k.includes(o.value)).length, b = el('button', sel.value === o.value ? 'on' : '', o.textContent); b.type = 'button'; b.append(el('i', '', String(n))); b.setAttribute('aria-pressed', String(sel.value === o.value));
      if (!n && o.value !== 'all' && sel.value !== o.value) b.hidden = true;
      b.addEventListener('click', () => { sel.value = o.value; renderChips(); applyAdminSearch(); }); return b;
    }));
  }
  // ---------- ค้นหามอดในหลังบ้าน ----------
  function applyAdminSearch() {
    const q = normSearch($('admin-search').value);
    const words = q ? q.split(' ') : [];
    const kind = $('admin-filter').value;
    const rows = [...$('admin-table').querySelectorAll('tr')].filter(r => r.dataset.search !== undefined);
    let shown = 0;
    for (const r of rows) {
      const ok = words.every(w => r.dataset.search.includes(w)) && (kind === 'all' || r.dataset.kind.split(' ').includes(kind));
      r.hidden = !ok;
      const cell = r.querySelector('.file-cell');
      if (cell) {
        const name = r.dataset.name, first = words.find(w => name.toLowerCase().includes(w));
        cell.replaceChildren();
        if (first && ok) {
          const i = name.toLowerCase().indexOf(first), mk = document.createElement('mark');
          mk.textContent = name.slice(i, i + first.length);
          cell.append(name.slice(0, i), mk, name.slice(i + first.length));
        } else cell.textContent = name;
      }
      if (ok) shown++;
    }
    const filtered = words.length || kind !== 'all';
    $('admin-search-count').textContent = filtered ? `${shown}/${rows.length}` : '';
    $('admin-search-empty').hidden = !(filtered && rows.length && !shown);
  }
  $('admin-search').addEventListener('input', applyAdminSearch);
  $('admin-filter').addEventListener('change', applyAdminSearch);
  $('admin-search').addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.target.value = ''; applyAdminSearch(); } });

  async function addJarFiles(fileList) {
    if (!adminDraft) { toast('รอโหลดแพ็กจาก GitHub ก่อน'); return; }
    const files = [...fileList];
    const jarItems = [];
    let zipCount = 0;
    for (const f of files) {
      if (/\.jar$/i.test(f.name)) {
        jarItems.push({ name: f.name, size: f.size, getData: () => f.arrayBuffer() });
      } else if (/\.zip$/i.test(f.name)) {
        zipCount++;
        toast(`กำลังแตกไฟล์ ${f.name}...`);
        const r = await api.admin.unzip(f.name, await f.arrayBuffer());
        if (!r.ok) { toast(r.message); continue; }
        if (!r.jars.length) {
          toast(r.isCurseForgePack
            ? `${f.name} เป็นไฟล์ส่งออกของ CurseForge ซึ่งไม่มีไฟล์มอดอยู่ข้างใน ให้ zip โฟลเดอร์ mods แทน`
            : `ไม่พบไฟล์ .jar ใน ${f.name}`);
          continue;
        }
        r.jars.forEach(j => jarItems.push({ name: j.fileName, size: j.size, getData: async () => j.data }));
      }
    }
    if (!jarItems.length) {
      if (!zipCount) toast('รองรับเฉพาะไฟล์ .jar หรือ .zip ที่มีไฟล์ .jar อยู่ข้างใน');
      return;
    }
    const required = $('new-required').checked;
    let added = 0, replaced = 0, tooBig = 0;
    for (const item of jarItems) {
      if (item.size > 500 * 1024 * 1024) { tooBig++; continue; }
      const name = item.name.replace(/[\\/]/g, '_');
      const data = await item.getData();
      const existing = adminDraft.mods.find(m => m.fileName.toLowerCase() === name.toLowerCase());
      if (existing) {
        Object.assign(existing, { data, size: item.size, removed: false });
        replaced++;
      } else {
        adminDraft.mods.unshift({ fileName: name, required, origRequired: required, size: item.size, isNew: true, removed: false, data, path: null, sha: null });
        added++;
      }
    }
    renderAdmin();
    toast(`เพิ่ม ${added} มอด${replaced ? `, แทนที่ ${replaced} ไฟล์` : ''}${tooBig ? `, ข้าม ${tooBig} ไฟล์ที่ใหญ่เกิน 500 MB` : ''} กด "ส่งให้ผู้เล่น" ได้เลย`);
  }

  const drop = $('tab-admin'), zone = $('drop-zone');
  drop.addEventListener('dragover', (e) => { e.preventDefault(); if (!$('admin-panel').classList.contains('hidden')) zone.classList.add('over'); });
  drop.addEventListener('dragleave', (e) => { if (!drop.contains(e.relatedTarget)) zone.classList.remove('over'); });
  drop.addEventListener('drop', (e) => { e.preventDefault(); zone.classList.remove('over'); if (!$('admin-panel').classList.contains('hidden')) addJarFiles(e.dataTransfer.files); });
  $('jar-input').addEventListener('change', (e) => { addJarFiles(e.target.files); e.target.value = ''; });
  window.addEventListener('dragover', (e) => e.preventDefault());
  window.addEventListener('drop', (e) => e.preventDefault());
  ['m-news', 'm-host', 'm-port', 'm-discord', 'm-member', 'm-dc-client', 'm-dc-guild', 'm-dc-roles', 'm-dc-required'].forEach(id => $(id).addEventListener('input', renderAdminDock));
  $('m-dc-required').addEventListener('change', renderAdminDock);

  $('admin-reload').addEventListener('click', async () => {
    if (isDirty()) { toast('ยกเลิกการแก้ไขก่อน แล้วค่อยโหลดใหม่'); return; }
    await loadAdmin();
    toast('โหลดแพ็กล่าสุดจาก GitHub แล้ว');
  });
  $('admin-discard').addEventListener('click', () => { resetDraft(); toast('ยกเลิกการแก้ไขแล้ว'); });

  function bumpVersion(v) {
    const parts = String(v || '1.0.0').split('.').map(n => parseInt(n, 10) || 0);
    while (parts.length < 3) parts.push(0);
    parts[2] += 1;
    return parts.slice(0, 3).join('.');
  }

  $('admin-publish').addEventListener('click', () => publishDraft());

  async function publishDraft() {
    if (publishing) return false;
    if (!isDirty()) { toast('ยังไม่มีการเปลี่ยนแปลงให้เผยแพร่'); return false; }
    const meta = metaFromForm();
    if (meta.discord && !/^https:\/\//.test(meta.discord)) { toast('ลิงก์ Discord ต้องขึ้นต้นด้วย https://'); return false; }
    if (meta.memberPage && !/^https:\/\//.test(meta.memberPage)) { toast('ลิงก์หน้าสมาชิกต้องขึ้นต้นด้วย https://'); return false; }
    if ((meta.dcClient || meta.dcGuild) && !(/^\d{15,22}$/.test(meta.dcClient) && /^\d{15,22}$/.test(meta.dcGuild))) { toast('Discord Client ID และ Server ID ต้องเป็นตัวเลขทั้งคู่'); return false; }
    if (meta.dcRoles.some(r => !/^\d{15,22}$/.test(r))) { toast('Role ID ต้องเป็นตัวเลข'); return false; }

    const adds = [], deletes = [], moves = [], releaseDeletes = [], keepRelease = [], keepCurseforge = [], keepVault = [];
    for (const m of adminDraft.mods) {
      if (m.source === 'curseforge') {
        if (!m.removed) keepCurseforge.push({ ...(m.name ? { name: m.name } : {}), curseforge: { projectID: m.projectID, fileID: m.fileID }, required: m.required, ...(m.disabled ? { disabled: true } : {}) });
        continue;
      }
      if (m.source === 'release' || m.source === 'vault') {
        if ((m.removed || m.data) && m.assetId) releaseDeletes.push(m.assetId);
        if (m.removed) continue;
        if (m.data) adds.push({ fileName: m.fileName, required: m.required, data: m.data });
        else (m.source === 'vault' ? keepVault : keepRelease).push({
          name: m.name || m.fileName.replace(/\.jar$/i, ''), fileName: m.fileName, url: m.url, sha1: m.sha1, size: m.size,
          assetId: m.assetId, required: m.required, category: m.required ? 'มอดบังคับ' : 'มอดเสริม', ...(m.disabled ? { disabled: true } : {})
        });
        continue;
      }
      if (m.removed) { if (m.path) deletes.push(m.path); continue; }
      if (m.data) {
        // มอดใหม่หรือไฟล์ทับของเดิม เก็บใน Releases (รับไฟล์ใหญ่ได้)
        adds.push({ fileName: m.fileName, required: m.required, data: m.data });
        if (m.path) deletes.push(m.path);
      } else if (m.path && (m.required !== m.origRequired || m.disabled !== m.origDisabled)) {
        moves.push({ from: m.path, sha: m.sha, required: m.required, disabled: m.disabled });
      }
    }
    const base = adminLive.manifest || {};
    const otherMods = (Array.isArray(base.mods) ? base.mods : []).filter(x => x && !x.url && !x.curseforge);
    const manifest = {
      ...base,
      version: bumpVersion(base.version),
      news: meta.news,
      server: { ...(base.server || {}), host: meta.host, port: meta.port },
      discord: meta.discord,
      memberPage: meta.memberPage,
      discordAuth: discordAuthOf(meta) || undefined,
      mods: [...otherMods, ...keepCurseforge, ...keepRelease],
      vault: keepVault,
      whitelist: adminDraft.whitelist.players.length || adminDraft.whitelist.enabled
        ? { enabled: adminDraft.whitelist.enabled, players: adminDraft.whitelist.players.map(p => ({ name: p.name, uuid: p.uuid })) }
        : undefined
    };

    publishing = true;
    renderAdminDock();
    $('admin-publish').textContent = 'กำลังส่ง...';
    const r = await api.admin.publish({ adds, deletes, moves, releaseDeletes, manifest, baseVersion: base.version || '' });
    publishing = false;
    $('admin-publish').textContent = 'ส่งให้ผู้เล่น';
    if (!r.ok) {
      renderAdminDock();
      $('admin-msg').textContent = r.message;
      toast(r.message);
      return false;
    }
    spawn(); spawn();
    toast(`เผยแพร่แพ็ก v${manifest.version} สำเร็จ! ผู้เล่นจะได้อัปเดตเมื่อกดเข้าเล่น`);
    await loadAdmin();
    loadPack();
    return true;
  }
  api.admin.onProgress(({ text }) => { $('admin-msg').textContent = text; });

  $('token-link').addEventListener('click', () => api.openExternal(info.tokenUrl));
  $('token-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = $('token-submit');
    btn.disabled = true;
    btn.textContent = 'กำลังตรวจสอบ...';
    const r = await api.admin.login($('token-input').value);
    btn.disabled = false;
    btn.textContent = 'เชื่อมต่อ';
    if (!r.ok) { toast(r.message); return; }
    $('token-input').value = '';
    toast(`เชื่อมต่อ GitHub (${r.login}) แล้ว`);
    adminLive = null;
    await enterAdmin();
  });
  $('admin-logout').addEventListener('click', async () => {
    adminAuth = await api.admin.logout();
    renderPack();
    adminLive = null;
    adminDraft = null;
    toast('ออกจากระบบแอดมินแล้ว');
    enterAdmin();
  });

  // ---------- เข้าเล่น ----------
  const playTitle = (t) => { document.querySelectorAll('.play-title').forEach(e => { e.textContent = t; }); };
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
      playTitle('เข้าเล่นเกม');
      if (r.needLogin) {
        auth = { loggedIn: false };
        renderAccount();
      }
      setProgress(r.message || 'เปิดเกมไม่สำเร็จ', 0);
      toast(r.message || 'เปิดเกมไม่สำเร็จ');
      if (/Discord|ดิส/.test(r.message || '')) refreshDiscord(false);
      return;
    }
    loadPack();
  }
  $('play').addEventListener('click', play);
  $('play3').addEventListener('click', () => { $('info-dlg').close(); play(); });

  // ---------- Refresh: เช็กมอดใหม่จากเซิร์ฟ แล้วโหลดเฉพาะที่เปลี่ยน ----------
  async function refreshMods() {
    if (gameOpen) { toast('ปิดเกมก่อนค่อยรีเฟรช'); return; }
    if (busy) { toast('รอให้งานที่ทำอยู่เสร็จก่อน'); return; }
    if (!isComet()) { await loadPack(); toast('เช็กโฟลเดอร์มอดแล้ว'); return; }
    const b = $('refresh-btn');
    busy = true;
    $('play').disabled = true;
    b.disabled = true;
    b.classList.add('spin');
    b.querySelector('span').textContent = 'กำลังรีเฟรช...';
    $('sync-text').textContent = 'กำลังเช็กมอดใหม่จากเซิร์ฟเวอร์...';
    let r;
    try { r = await api.refreshPack(); } catch (e) { r = { ok: false, message: String((e && e.message) || e) }; }
    busy = false;
    $('play').disabled = false;
    b.disabled = false;
    b.classList.remove('spin');
    b.querySelector('span').textContent = 'Refresh';
    await loadPack();
    if (!r.ok) {
      setProgress(r.message || 'รีเฟรชไม่สำเร็จ', 0);
      toast(r.message || 'รีเฟรชไม่สำเร็จ');
      return;
    }
    const parts = [];
    if (r.downloaded) parts.push(`โหลดมอดใหม่ ${r.downloaded} ไฟล์`);
    if (r.removed) parts.push(`ลบมอดที่เลิกใช้ ${r.removed} ไฟล์`);
    const ver = r.version ? ` · แพ็ก v${r.version}` : '';
    toast((parts.length ? parts.join(' · ') : 'มอดล่าสุดอยู่แล้ว ไม่มีอะไรใหม่') + ver);
    const bad = [...(r.skipped || []), ...(r.broken || [])];
    if (bad.length) setTimeout(() => toast(`โหลดไม่ได้ ${bad.length} มอด: ${bad.slice(0, 3).join(', ')}${bad.length > 3 ? '…' : ''} (กดรีเซ็ตมอดในหน้าปรับเกมถ้ายังมีปัญหา)`), 2600);
  }
  $('refresh-btn').addEventListener('click', refreshMods);
  $('mods-refresh-btn').addEventListener('click', refreshMods);
  document.addEventListener('keydown', (e) => {
    if (e.key === 'F5') { e.preventDefault(); refreshMods(); }
  });

  api.onProgress(({ text, percent }) => setProgress(text, percent));
  // อัปเดตรันเชอร์อัตโนมัติ
  const updBar = document.getElementById('updateBar');
  const updText = document.getElementById('updateText');
  const updBtn = document.getElementById('updateBtn');
  const showUpdate = (u) => {
    if (!u) return;
    updBar.hidden = false;
    if (u.state === 'ready') {
      updBar.classList.add('ready');
      updText.textContent = `รันเชอร์เวอร์ชันใหม่ v${u.version} พร้อมแล้ว`;
      updBtn.textContent = 'อัปเดตเลย';
      updBtn.hidden = false;
      scheduleAutoInstall();
    } else {
      updText.textContent = `กำลังโหลดรันเชอร์เวอร์ชันใหม่${u.version ? ` v${u.version}` : ''}${u.percent ? ` (${u.percent}%)` : ''}...`;
    }
  };
  // อัปเดตเองอัตโนมัติ: โหลดเสร็จแล้วนับถอยหลัง 5 วิแล้วติดตั้งเลย (ไม่ทำตอนเล่นเกม/กำลังโหลดมอด/แอดมินแก้แพ็กค้าง)
  const updLater = document.getElementById('updateLater');
  let autoTimer = null, autoCancelled = false;
  const canAutoUpdate = () => !$('prof-dlg').open && !busy && !gameOpen && !publishing && !(adminMode && isDirty());
  function scheduleAutoInstall() {
    if (autoTimer || autoCancelled) return;
    const waitIdle = () => {
      autoTimer = null;
      if (autoCancelled) return;
      if (!canAutoUpdate()) { autoTimer = setTimeout(waitIdle, 15000); return; }
      let n = 5;
      updLater.hidden = false;
      const tick = () => {
        autoTimer = null;
        if (autoCancelled) return;
        if (!canAutoUpdate()) { updText.textContent = 'มีรันเชอร์เวอร์ชันใหม่ จะอัปเดตเองเมื่อว่าง'; updLater.hidden = true; autoTimer = setTimeout(waitIdle, 15000); return; }
        if (n <= 0) { updLater.hidden = true; updBtn.click(); return; }
        updText.textContent = `กำลังอัปเดตรันเชอร์อัตโนมัติใน ${n} วินาที...`;
        n--;
        autoTimer = setTimeout(tick, 1000);
      };
      tick();
    };
    autoTimer = setTimeout(waitIdle, 1200);
  }
  updLater.addEventListener('click', (e) => {
    e.stopPropagation();
    autoCancelled = true;
    clearTimeout(autoTimer);
    updLater.hidden = true;
    updText.textContent = 'อัปเดตจะติดตั้งเองตอนปิดรันเชอร์';
  });
  if (api.onUpdate) api.onUpdate(showUpdate);
  if (api.updateState) api.updateState().then(showUpdate).catch(() => {});
  updBar.addEventListener('click', (e) => { if (updBar.classList.contains('ready') && e.target !== updBtn && e.target !== updLater && !updBtn.disabled) updBtn.click(); });
  updBtn.addEventListener('click', async () => {
    if (gameOpen) { toast('ปิดเกมก่อน แล้วค่อยกดอัปเดต'); return; }
    updBtn.disabled = true;
    const r = await api.installUpdate();
    if (!r || !r.ok) { updBtn.disabled = false; if (typeof toast === 'function') toast((r && r.message) || 'อัปเดตไม่สำเร็จ'); }
    else { updText.textContent = 'กำลังติดตั้งอัปเดต รันเชอร์จะเปิดใหม่เองใน 2–3 วินาที...'; updBtn.hidden = true; }
  });

  api.onLaunchFailed(({ message }) => {
    busy = false;
    gameOpen = false;
    $('play').disabled = false;
    playTitle('เข้าเล่นเกม');
    setProgress(message, 0);
    toast(message);
    if (/Discord|ดิส/.test(message || '')) refreshDiscord(false);
  });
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
    playTitle('เข้าเล่นเกม');
    if (s.crashed) {
      if (s.why) { setProgress(`เกมปิดตัว: ${s.why.title}`, 0); showWhy(s.why); loadPack(); return; }
      setProgress('เกมปิดตัวผิดปกติ กด "ทำไมเข้าไม่ได้" ที่เมนูซ้ายเพื่อหาสาเหตุ', 0);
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
  if (!reduce && !stage()) { spawn(); frame(); }

  // ---------- เริ่มต้น ----------
  (async () => {
    setProgress('กำลังเตรียมรันเชอร์...', 0);
    const [s, a, i, adm] = await Promise.all([api.getSettings(), api.authStatus(), api.appInfo(), api.admin.status()]);
    adminAuth = adm || { loggedIn: false };
    settings = s.settings;
    maxRam = s.maxRam;
    auth = a;
    info = i;
    $('app-info').textContent = `Comet Launcher v${info.version} • ไฟล์เกมอยู่ที่ ${info.dataDir}`;
    renderAccount();
    renderSettings();
    await loadPack();
    await refreshDiscord(false);
    window.cometReady = true; window.dispatchEvent(new Event('comet-ready'));
  })();
}
