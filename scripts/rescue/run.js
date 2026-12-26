// หุ่นซ่อมของ DAOHANG: รับคำสั่งจากหน้าเว็บ "ศูนย์ซ่อม" (ผ่าน GitHub issue ของเจ้าของ) ทำงานบน GitHub Actions
// ใช้: node scripts/rescue/run.js act | report
const fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process'), crypto = require('crypto');
const { ping } = require('./ping');
const REPO = process.env.GITHUB_REPOSITORY || 'cafeice8-sys/comet-launcher', BRANCH = process.env.RESCUE_BRANCH || 'main', STATUS = process.env.STATUS_BRANCH || 'rescue-status';
const TMP = process.env.RUNNER_TEMP || os.tmpdir(), MAN = 'modpack/manifest.json', UA = 'comet-rescue';
const git = (...a) => cp.execFileSync('git', a, { encoding: 'utf8', maxBuffer: 1 << 28 }).trim();
const readMan = () => JSON.parse(fs.readFileSync(MAN, 'utf8'));
const writeMan = (m) => fs.writeFileSync(MAN, JSON.stringify(m, null, 2) + '\n');
const api = async (p, o = {}) => { const r = await fetch(p.startsWith('http') ? p : `https://api.github.com/repos/${REPO}${p}`, { ...o, headers: { 'User-Agent': UA, Accept: 'application/vnd.github+json', 'Content-Type': 'application/json', Authorization: `Bearer ${process.env.GH_TOKEN}` } }); if (!r.ok) throw new Error(`GitHub ${r.status} ${p}`); return r.status === 204 ? null : r.json(); };
const bump = (v) => { const a = String(v).split('.').map(n => parseInt(n, 10) || 0); while (a.length < 3) a.push(0); a[2]++; return a.join('.'); };
const newer = (a, b) => { const x = a.split('.').map(Number), y = b.split('.').map(Number); for (let i = 0; i < 3; i++) if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0); return false; };
const SERVER_ONLY = /^(daohangrealms\d*|daohangnospawn|servercore|aiimprovements|radium|chunky|spark|packetfixer)$/; // มอดที่ตั้งใจลงเฉพาะเซิร์ฟ
const now = () => new Date().toISOString();
const jarsIn = (d) => { try { return fs.readdirSync(d).filter(f => /\.jar$/i.test(f)); } catch { return []; } };
const pool = async (list, n, fn) => { let i = 0; const out = []; await Promise.all(Array.from({ length: n }, async () => { while (i < list.length) { const k = i++; out[k] = await fn(list[k], k); } })); return out; };

// ---------- รายการมอดในแพ็ก ----------
function packMods() {
  const m = readMan(), out = [];
  for (const [dir, required, disabled] of [['modpack/mods', true, false], ['modpack/mods/optional', false, false], ['modpack/mods/disabled', true, true]])
    for (const f of jarsIn(dir)) out.push({ file: f, name: f.replace(/\.jar$/i, ''), src: 'repo', path: `${dir}/${f}`, size: fs.statSync(`${dir}/${f}`).size, required, disabled });
  for (const x of m.mods || []) out.push({ file: x.fileName || '', name: x.name || x.fileName, src: x.curseforge ? 'curseforge' : 'release', url: x.url, sha1: x.sha1, cf: x.curseforge, size: x.size || 0, required: x.required !== false, disabled: !!x.disabled });
  return out;
}
async function cfUrl(c) {
  for (let t = 0; ; t++) {
    const r = await fetch(`https://www.curseforge.com/api/v1/mods/${Number(c.projectID)}/files/${Number(c.fileID)}/download`, { redirect: 'manual', headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(30000) });
    const l = r.headers.get('location'); if (l) { const u = new URL(l, r.url).toString(); return { url: u, file: path.basename(decodeURIComponent(new URL(u).pathname)) }; }
    if (t > 2) throw new Error(`HTTP ${r.status}`); await new Promise(s => setTimeout(s, 4000));
  }
}
// ---------- ตรวจแพ็กเต็ม ----------
async function fullCheck(st) {
  const mods = packMods(), on = mods.filter(m => !m.disabled), dir = fs.mkdtempSync(path.join(TMP, 'pack-')), bad = [];
  await pool(on, 8, async (m) => {
    try {
      if (m.src === 'repo') { fs.copyFileSync(m.path, path.join(dir, m.file)); return; }
      let url = m.url; if (m.cf) { const f = await cfUrl(m.cf); url = f.url; m.file = f.file; }
      let r; for (let t = 0; t < 3; t++) { r = await fetch(url, { headers: { 'User-Agent': UA } }); if (r.ok || r.status === 404) break; await new Promise(s => setTimeout(s, 4000)); }
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      const b = Buffer.from(await r.arrayBuffer()); m.size = b.length;
      if (m.sha1 && crypto.createHash('sha1').update(b).digest('hex') !== m.sha1) bad.push({ kind: 'corrupt', file: m.file, text: `${m.file} ไม่ตรงกับที่แพ็กจดไว้ (ไฟล์เปลี่ยนหรือเสีย)` });
      fs.writeFileSync(path.join(dir, path.basename(m.file)), b);
    } catch (e) { bad.push({ kind: 'gone', file: m.file || m.name, text: `โหลด ${m.name} ไม่ได้ (${e.message})` }); }
  });
  const idx = JSON.parse(cp.execFileSync('python3', ['-I', 'scripts/rescue/check-pack.py', dir, readMan().minecraft], { encoding: 'utf8', maxBuffer: 1 << 28 }));
  const old = (st.pack && st.pack.mods) || [];
  st.pack = { version: readMan().version, commit: git('rev-parse', 'HEAD'), at: now(), bad: [...bad, ...idx.bad], warn: idx.warn, have: idx.have,
    mods: mods.map(m => { const i = idx.mods[m.file] || old.find(o => o.name === m.name) || {}; return { name: m.name, file: m.file || i.file || '', src: m.src, size: m.size, required: m.required, disabled: m.disabled, ids: i.ids || [], only: i.only || i.ids || [], needs: i.needs || [] }; }).sort((a, b) => a.name.localeCompare(b.name)) };
  fs.rmSync(dir, { recursive: true, force: true });
}
// ---------- เซิร์ฟ (ไม่เขียนที่อยู่เซิร์ฟลง log หรือหน้าเว็บ) ----------
async function checkServer(st) {
  const s = readMan().server || {}, sec = process.env.COMET_MOD_SECRET || ''; let host = s.host, port = s.port;
  try { if (s.enc) { const k = crypto.createHash('sha256').update(`comet-server-obf-v1|${sec}`).digest(), b = Buffer.from(s.enc, 'base64'), d = crypto.createDecipheriv('aes-256-gcm', k, b.subarray(4, 16)); d.setAuthTag(b.subarray(b.length - 16)); [host, port] = Buffer.concat([d.update(b.subarray(16, b.length - 16)), d.final()]).toString().split(':'); } } catch { host = null; }
  if (!host) { st.server = { unknown: true, at: now() }; return; }
  let r = await ping(host, Number(port) || 25565); if (!r.online) { await new Promise(x => setTimeout(x, 6000)); r = await ping(host, Number(port) || 25565); }
  const prev = st.server || {}, out = { online: r.online, players: r.players, max: r.max, ms: r.ms, why: r.why, at: now(), lastOnline: r.online ? now() : prev.lastOnline };
  if (r.mods && st.pack && st.pack.have) {
    const have = st.pack.have, skip = /^(minecraft|forge)$/, own = new Set((st.pack.mods || []).filter(m => !m.disabled).flatMap(m => m.ids));
    out.modCount = Object.keys(r.mods).length;
    out.missingInPack = Object.keys(r.mods).filter(k => !skip.test(k) && r.mods[k] !== null && !(k in have) && !SERVER_ONLY.test(k));
    out.versionDiff = Object.keys(r.mods).filter(k => r.mods[k] && r.mods[k] !== 'ANY' && have[k] && !/\$/.test(have[k]) && own.has(k) && r.mods[k] !== have[k]).map(k => ({ id: k, server: r.mods[k], pack: have[k] }));
    out.notOnServer = r.truncated ? [] : [...own].filter(k => !(k in r.mods));
    out.truncated = r.truncated;
  } else if (r.online) out.noList = true;
  st.server = out;
}
// ---------- ประวัติแพ็ก ----------
function namesAt(ref) {
  const m = JSON.parse(git('show', `${ref}:${MAN}`)), files = git('ls-tree', '-r', '--name-only', ref, 'modpack/mods').split('\n').filter(f => /\.jar$/i.test(f) && !/\/disabled\//.test(f)).map(f => path.basename(f));
  return { version: m.version, set: new Set([...files, ...(m.mods || []).filter(x => !x.disabled).map(x => x.fileName || x.name)]) };
}
function history(st) {
  const rows = git('log', '-45', '--format=%H%x09%cI%x09%s', '--', 'modpack').split('\n').map(l => l.split('\t')), out = [], seen = new Set(); let next = null;
  const list = rows.map(([c, at, msg]) => { try { return { c, at, msg, ...namesAt(c) }; } catch { return null; } }).filter(Boolean);
  for (let i = 0; i < list.length && out.length < 25; i++) {
    const x = list[i]; if (seen.has(x.version)) continue; seen.add(x.version);
    const p = list.slice(i + 1).find(y => y.version !== x.version); const d = (a, b) => (b ? [...a.set].filter(f => !b.set.has(f)) : []);
    out.push({ version: x.version, commit: x.c, at: x.at, msg: x.msg.replace(/^อัปเดตแพ็กมอด v[\d.]+:?\s*/, '').slice(0, 160), count: x.set.size, added: d(x, p).slice(0, 40), removed: p ? d(p, x).slice(0, 40) : [] });
  }
  st.history = out;
}
async function launcher(st) {
  const rel = (await api('/releases?per_page=30')).filter(r => /^v\d+\.\d+\.\d+$/.test(r.tag_name) && !r.draft && r.assets.some(a => /Setup\.exe$/.test(a.name)));
  st.launcher = { source: require(path.resolve('package.json')).version, releases: rel.slice(0, 12).map(r => ({ version: r.tag_name.slice(1), at: r.published_at, setup: r.assets.find(a => /Setup\.exe$/.test(a.name)).browser_download_url, auto: r.assets.some(a => a.name === 'latest.yml') })) };
}
// ---------- คำสั่งซ่อม ----------
const say = [];
function commitPush(paths, msg) {
  git('config', 'user.name', 'daohang-rescue'); git('config', 'user.email', 'daohang-rescue@users.noreply.github.com');
  git('add', '-A', ...paths); if (!git('diff', '--cached', '--name-only')) throw new Error('ไม่มีอะไรต้องเปลี่ยน');
  git('commit', '-qm', msg);
  for (let i = 0; ; i++) { try { git('push', '-q', 'origin', `HEAD:${BRANCH}`); return; } catch (e) { if (i > 2) throw new Error('บันทึกขึ้น GitHub ไม่ได้ ลองกดใหม่อีกครั้ง'); try { git('pull', '-q', '--rebase', 'origin', BRANCH); } catch { git('rebase', '--abort'); throw new Error('มีคนแก้แพ็กพร้อมกัน ลองกดใหม่อีกครั้ง'); } } }
}
async function rollbackPack(arg, st) {
  const cur = readMan(); let list = git('log', '-150', '--format=%H', '--', 'modpack').split('\n').slice(1), hit = null, seen = 0;
  if (!/^(\d+\.\d+\.\d+)?$/.test(arg)) throw new Error('เลขเวอร์ชันไม่ถูกต้อง ตัวอย่าง 1.1.140');
  if (!arg) { const ok = (st.history || []).find(h => h.version !== cur.version && (st.boots || {})[h.version] && st.boots[h.version].ok); if (ok) arg = ok.version; }
  for (const c of list) { let v; try { v = JSON.parse(git('show', `${c}:${MAN}`)).version; } catch { continue; } if (arg ? v === arg : v !== cur.version) { hit = c; arg = v; break; } if (++seen > 149) break; }
  if (!hit) throw new Error(`ไม่พบแพ็กเวอร์ชัน ${arg}`);
  const a = namesAt('HEAD'), b = namesAt(hit);
  git('rm', '-rq', '--cached', 'modpack'); fs.rmSync('modpack', { recursive: true }); git('checkout', hit, '--', 'modpack');
  const m = readMan(); m.version = bump(cur.version); m.server = cur.server; m.news = cur.news; if (cur.discord !== undefined) m.discord = cur.discord; if (cur.memberPage) m.memberPage = cur.memberPage; if (cur.discordGate) m.discordGate = cur.discordGate; if (cur.whitelist) m.whitelist = cur.whitelist; m.updated = now(); writeMan(m);
  const gone = [...a.set].filter(f => !b.set.has(f)), back = [...b.set].filter(f => !a.set.has(f));
  commitPush(['modpack'], `ย้อนแพ็กกลับไปเป็น v${arg} (ปล่อยเป็น v${m.version})`);
  say.push(`ย้อนแพ็กไปเป็นชุดเดียวกับ **v${arg}** แล้ว ปล่อยเป็นเวอร์ชันใหม่ **v${m.version}** ทุกคนจะได้ตอนกด Refresh หรือเปิดรันเชอร์ใหม่`);
  if (gone.length) say.push(`**เอาออกจากแพ็ก** (ถ้ามีบนเซิร์ฟให้เอาออกจากหน้า Mods ใน MCSV ด้วย แล้วรีสตาร์ต)\n${gone.map(f => `- ${f}`).join('\n')}`);
  if (back.length) say.push(`**กลับเข้าแพ็ก** (ถ้าเซิร์ฟเคยมี ต้องใส่คืนด้วย)\n${back.map(f => `- ${f}`).join('\n')}`);
}
function findMod(arg) {
  const q = arg.toLowerCase(), all = packMods(), st = global.ST, ids = (m) => (((st.pack || {}).mods || []).find(x => x.file === m.file || x.name === m.name) || {});
  const f = (t) => all.filter(t); let r = f(m => m.file.toLowerCase() === q || m.name.toLowerCase() === q); if (!r.length) r = f(m => (ids(m).ids || []).some(i => i.toLowerCase() === q) || (ids(m).file || '').toLowerCase() === q); if (!r.length && q.length > 3) r = f(m => m.name.toLowerCase().includes(q) || m.file.toLowerCase().includes(q));
  if (!r.length) throw new Error(`ไม่พบมอดชื่อ "${arg}" ในแพ็ก`); if (r.length > 1) throw new Error(`ชื่อ "${arg}" ตรงกับหลายมอด: ${r.slice(0, 6).map(m => m.name).join(', ')} — กดเลือกจากหน้าเว็บจะตรงกว่า`);
  return r[0];
}
function setMod(m, off) {
  if (m.src === 'repo') {
    const man = readMan(), was = man.offFrom || {}; let to;
    if (off) { to = `modpack/mods/disabled/${m.file}`; if (/\/optional\//.test(m.path)) was[m.file] = 'optional'; } else { to = `modpack/mods/${was[m.file] ? 'optional/' : ''}${m.file}`; delete was[m.file]; }
    fs.mkdirSync(path.dirname(to), { recursive: true }); fs.renameSync(m.path, to); if (Object.keys(was).length) man.offFrom = was; else delete man.offFrom; writeMan(man);
  } else { const man = readMan(), x = man.mods.find(y => (y.name || y.fileName) === m.name); if (off) x.disabled = true; else delete x.disabled; writeMan(man); }
}
function toggle(arg, off, st) {
  const m = findMod(arg), index = (st.pack || {}).mods || [], done = [m];
  if (m.disabled === off) throw new Error(`${m.name} ${off ? 'ปิด' : 'เปิด'}อยู่แล้ว`);
  if (off) { // มอดที่ต้องใช้มอดนี้ ปิดพ่วงไปด้วย ไม่งั้นเกมเปิดไม่ขึ้น
    for (let i = 0; i < done.length; i++) { const e = index.find(x => x.file === done[i].file || x.name === done[i].name); if (!e) continue; for (const d of index) if (!d.disabled && d.needs.some(n => (e.only || e.ids).includes(n)) && !done.some(y => y.name === d.name)) { const y = packMods().find(p => p.name === d.name); if (y && !y.disabled) done.push(y); } }
  }
  for (const x of done) setMod(x, off);
  const man = readMan(); man.version = bump(man.version); man.updated = now(); writeMan(man);
  commitPush(['modpack'], `${off ? 'ปิด' : 'เปิด'}มอด ${m.name} (v${man.version})`);
  say.push(`${off ? 'ปิด' : 'เปิด'}มอด **${m.name}** แล้ว ปล่อยเป็นแพ็ก **v${man.version}**${off ? ' (ไฟล์ยังอยู่ เปิดกลับได้จากหน้าเว็บ)' : ''}`);
  if (done.length > 1) say.push(`ปิดพ่วงเพราะต้องใช้มอดนี้: ${done.slice(1).map(x => x.name).join(', ')}`);
  say.push(`ถ้ามอดนี้อยู่บนเซิร์ฟด้วย ให้${off ? 'เอาออก' : 'ใส่คืน'}ที่หน้า Mods ใน MCSV แล้วรีสตาร์ต ไม่งั้นคนอาจเข้าเซิร์ฟไม่ได้`);
}
async function rollbackLauncher(arg, st) {
  if (!/^\d+\.\d+\.\d+$/.test(arg)) throw new Error('เลขเวอร์ชันรันเชอร์ไม่ถูกต้อง ตัวอย่าง 1.4.11');
  if (!st.launcher.releases.some(r => r.version === arg)) throw new Error(`ไม่พบรันเชอร์ v${arg}`);
  git('fetch', '-q', '--depth=1', 'origin', `refs/tags/v${arg}:refs/tags/v${arg}`);
  const top = [st.launcher.source, ...st.launcher.releases.map(r => r.version)].reduce((a, b) => (newer(b, a) ? b : a)), v = bump(top);
  git('rm', '-rq', '--cached', 'src'); fs.rmSync('src', { recursive: true }); git('checkout', `v${arg}`, '--', 'src', 'package.json', 'build', 'scripts/smoke.js');
  const p = JSON.parse(fs.readFileSync('package.json', 'utf8')); p.version = v; fs.writeFileSync('package.json', JSON.stringify(p, null, 2) + '\n');
  commitPush(['src', 'package.json', 'build', 'scripts/smoke.js'], `ย้อนรันเชอร์กลับไปเป็น v${arg} (ปล่อยเป็น v${v})`);
  if (BRANCH === 'main') await dispatch('release.yml');
  say.push(`ย้อนรันเชอร์ไปเป็นโค้ดของ **v${arg}** แล้ว กำลังสร้างตัวติดตั้ง **v${v}** (ราว 5–10 นาที) คนที่เปิดรันเชอร์ได้จะอัปเดตเอง คนที่เปิดไม่ได้ให้โหลดตัวติดตั้งใหม่`);
}
const dispatch = (f) => api(`/actions/workflows/${f}/dispatches`, { method: 'POST', body: JSON.stringify({ ref: BRANCH }) });
// ---------- สถานะ ----------
function loadStatus() { try { git('fetch', '-q', '--depth=1', 'origin', STATUS); return JSON.parse(git('show', 'FETCH_HEAD:status.json')); } catch { return {}; } }
function saveStatus(mine, keys) { // เอาสถานะล่าสุดมารวมก่อน กันสองงานเขียนทับกัน
  const st = loadStatus(); for (const k of keys) if (mine[k] === undefined) delete st[k]; else st[k] = mine[k]; st.v = 1; st.at = now(); const f = path.join(TMP, 'status.json'); fs.writeFileSync(f, JSON.stringify(st));
  const blob = git('hash-object', '-w', f), tree = cp.execFileSync('git', ['mktree'], { input: `100644 blob ${blob}\tstatus.json\n`, encoding: 'utf8' }).trim();
  const id = ['-c', 'user.name=daohang-rescue', '-c', 'user.email=daohang-rescue@users.noreply.github.com'];
  git('push', '-qf', 'origin', `${git(...id, 'commit-tree', tree, '-m', 'สถานะล่าสุด')}:refs/heads/${STATUS}`);
}
function summary(st) {
  const L = [], p = st.pack || {}, s = st.server || {};
  L.push(p.bad && p.bad.length ? `**แพ็ก v${p.version}: เจอ ${p.bad.length} ปัญหา**\n${p.bad.slice(0, 15).map(b => `- ${b.text}`).join('\n')}` : `**แพ็ก v${p.version}: ไฟล์ครบ ไม่มีมอดขาดหรือซ้ำ** (${(p.mods || []).filter(m => !m.disabled).length} มอด)`);
  L.push(s.unknown ? '**เซิร์ฟ:** เช็กไม่ได้' : s.online ? `**เซิร์ฟ: ออนไลน์** (${s.players}/${s.max} คน)` : '**เซิร์ฟ: ต่อไม่ได้** เปิด MCSV แล้วกดเริ่ม');
  if (p.warn && p.warn.length) L.push(`ควรดูแต่ไม่ด่วน:\n${p.warn.slice(0, 10).map(b => `- ${b.text}`).join('\n')}`);
  if (s.missingInPack && s.missingInPack.length) L.push(`มอดที่เซิร์ฟมีแต่แพ็กไม่มี (ถ้าเข้าเซิร์ฟไม่ได้ ให้ใส่ในแพ็กด้วย): ${s.missingInPack.slice(0, 20).join(', ')}`);
  if (s.versionDiff && s.versionDiff.length) L.push(`มอดคนละรุ่นกับเซิร์ฟ (ถ้าเข้าเล่นได้ปกติไม่ต้องทำอะไร):\n${s.versionDiff.slice(0, 15).map(d => `- ${d.id}: เซิร์ฟ ${d.server} / แพ็ก ${d.pack}`).join('\n')}`);
  return L;
}
async function comment(text, close) {
  const n = Number(process.env.ISSUE || 0); if (!n) { console.log(text); return; }
  await api(`/issues/${n}/comments`, { method: 'POST', body: JSON.stringify({ body: text }) }); if (close) await api(`/issues/${n}`, { method: 'PATCH', body: JSON.stringify({ state: 'closed' }) });
}
const out = (k, v) => { if (process.env.GITHUB_OUTPUT) fs.appendFileSync(process.env.GITHUB_OUTPUT, `${k}=${v}\n`); };
const CMDS = [[/^ย้อนแพ็ก\s*v?(.*)$/, 'rollback'], [/^ปิดมอด\s+(.+)$/, 'off'], [/^เปิดมอด\s+(.+)$/, 'on'], [/^ย้อนรันเชอร์\s*v?(.*)$/, 'launcher'], [/^สร้างรันเชอร์ใหม่$/, 'rebuild'], [/^ลองเปิดเกม$/, 'boot'], [/^(เช็กทั้งหมด|เช็กแพ็ก|เช็ก)$/, 'check'], [/^เช็กเร็ว$/, 'light']];

async function act() {
  const st = global.ST = loadStatus(), raw = (process.env.CMD || 'เช็กทั้งหมด').replace(/^\[ซ่อม\]\s*/, '').replace(/[\r\n]+/g, ' ').trim().slice(0, 200);
  const hit = CMDS.map(([re, k]) => [re.exec(raw), k]).find(x => x[0]), light = hit && hit[1] === 'light'; let boot = false, err = null;
  try {
    if (!hit) throw new Error(`ไม่รู้จักคำสั่ง "${raw}"`);
    const [m, k] = hit, arg = (m[1] || '').trim(); await launcher(st); if (!st.history || k === 'rollback') history(st);
    if (k === 'rollback') { await rollbackPack(arg, st); boot = true; } else if (k === 'off' || k === 'on') { toggle(arg, k === 'off', st); boot = true; } else if (k === 'launcher') await rollbackLauncher(arg, st);
    else if (k === 'rebuild') { await dispatch('release.yml'); say.push('สั่งสร้างตัวติดตั้งรันเชอร์ใหม่แล้ว ใช้เวลาราว 5–10 นาที'); } else if (k === 'boot') { boot = true; say.push('กำลังลองเปิดเกมจริงบนเครื่องทดสอบ ใช้เวลาราว 10–15 นาที ผลจะมาต่อด้านล่าง'); }
  } catch (e) { err = e.message; }
  if (process.env.AUTOBOOT === '1' && (st.boots || {})[readMan().version] === undefined) boot = true;
  const touched = !light || !st.pack || st.pack.version !== readMan().version; if (touched) { await fullCheck(st); history(st); }
  await checkServer(st); if (hit && hit[1] === 'launcher') await launcher(st);
  st.last = raw && process.env.ISSUE ? { cmd: raw, at: now(), ok: !err, text: (err || say[0] || 'เช็กเสร็จแล้ว').replace(/\*\*/g, ''), issue: Number(process.env.ISSUE) } : st.last;
  if (boot && !err) st.booting = { version: readMan().version, at: now() };
  saveStatus(st, ['server', 'launcher', ...(touched ? ['pack', 'history'] : []), ...(process.env.ISSUE ? ['last'] : []), ...(boot && !err ? ['booting'] : [])]); boot = boot && !err; out('boot', boot); out('version', readMan().version);
  await comment([err ? `ทำไม่สำเร็จ: ${err}` : say.join('\n\n'), ...summary(st), boot && !say.some(s => /ลองเปิดเกมจริง/.test(s)) ? 'กำลังลองเปิดเกมจริงด้วยแพ็กนี้ ผลจะมาต่อด้านล่างใน 10–15 นาที' : ''].filter(Boolean).join('\n\n'), !boot);
  console.log(JSON.stringify({ err, pack: { v: st.pack.version, n: st.pack.mods.length, bad: st.pack.bad, warn: st.pack.warn.map(w => w.text) }, server: { ...st.server }, launcher: st.launcher.releases.length, history: st.history.slice(0, 4) }, null, 1));
}
async function report() {
  const st = loadStatus(); let b = { ok: false, why: 'เครื่องทดสอบทำงานไม่จบ' }; try { b = JSON.parse(fs.readFileSync(process.env.BOOT_FILE, 'utf8')); } catch {}
  const v = process.env.VERSION; b.at = now(); b.run = `https://github.com/${REPO}/actions/runs/${process.env.GITHUB_RUN_ID}`;
  st.boots = st.boots || {}; if (b.infra || !('version' in b)) b.infra = true; if (!b.infra) { st.boots[v] = b; const keep = Object.keys(st.boots).slice(-30); st.boots = Object.fromEntries(keep.map(k => [k, st.boots[k]])); }
  st.lastBoot = { version: v, ...b }; delete st.booting; saveStatus(st, ['boots', 'lastBoot', 'booting']);
  await comment(b.ok ? `**ลองเปิดเกมจริงแล้ว: ผ่าน** แพ็ก v${v} เข้าถึงหน้าเมนูใน ${b.secs} วินาที` : b.infra ? `ลองเปิดเกมไม่จบ เพราะเครื่องทดสอบมีปัญหา (${b.why || ''}) กด "ลองเปิดเกมจริง" ใหม่ได้` : `**ลองเปิดเกมจริงแล้ว: ไม่ผ่าน** แพ็ก v${v} เกมเปิดไม่ขึ้น\n\n${(b.findings || []).map(f => `**${f.title}**\n${f.why}\n${[...(f.list || []), ...f.steps].map(x => `- ${x}`).join('\n')}`).join('\n\n')}\n\nแนะนำ: กลับไปที่ศูนย์ซ่อม แล้วกดย้อนแพ็กไปเวอร์ชันก่อนหน้า`, true);
}
({ act, report })[process.argv[2]]().catch(async (e) => { console.log('::error::' + (e.stack || e)); try { await comment(`หุ่นซ่อมทำงานไม่จบ: ${e.message}\n\nลองกดใหม่อีกครั้ง ถ้ายังไม่ได้ดูที่ https://github.com/${REPO}/actions/runs/${process.env.GITHUB_RUN_ID}`, true); } catch {} process.exit(1); });
