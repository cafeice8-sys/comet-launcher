// Comet Launcher — โปรเซสหลัก (ดาวน์โหลด Java/Fabric/มอด, ล็อกอิน Microsoft, เปิดเกม)
const { app, BrowserWindow, ipcMain, shell, safeStorage, Menu, session, dialog } = require('electron');
const path = require('path');
const fs = require('fs');
const fsp = fs.promises;
const os = require('os');
const crypto = require('crypto');
const { Readable } = require('stream');
const { pipeline } = require('stream/promises');
const net = require('net');
const { installGame, startGame, ensureJava, describeError, resolveCurseForge, mapLimit, syncOverrides, download: verifiedDownload, isValidZip, listReleases, javaMajorFor } = require('./game');
const vault = require('./vault');
const discord = require('./discord');
const obf = require('./obf');
const { checkModJar } = require('./modcheck');
const { diagnose } = require('../docs/diagnose');
const helper = require('./ask');
const skins = require('./skins');
const perf = require('./perf');
const lite = require('./lite');
const playermods = require('./playermods');
const profiles = require('./profiles');

// ---------- ค่าตั้งต้น ----------
const REPO = 'cafeice8-sys/comet-launcher';
const MANIFEST_URL = `https://raw.githubusercontent.com/${REPO}/main/modpack/manifest.json`;
const RESCUE = 'https://cafeice8-sys.github.io/comet-launcher/';
const BUNDLED_MANIFEST = path.join(__dirname, '..', 'modpack', 'manifest.json');
const UA = `comet-launcher/${app.getVersion()} (github.com/${REPO})`;

const dataDir = () => app.getPath('userData');
const gameRoot = () => path.join(dataDir(), 'minecraft');
const modsDir = () => path.join(gameRoot(), 'mods');
// มอดที่ล็อกไว้ เก็บแบบเข้ารหัส (.cmx) แยกจากโฟลเดอร์ mods — เปิดได้เฉพาะตอนเล่นผ่าน Comet Launcher
const vaultDir = () => path.join(gameRoot(), '.comet', 'vault');
const localPathOf = (m) => (m.protected ? path.join(vaultDir(), `${m.fileName}.cmx`) : path.join(modsDir(), m.fileName));
// มอดที่ผู้เล่นปิดไว้ ย้ายมาเก็บที่นี่ (ไม่ลบ) เปิดกลับมาใช้ได้ทันทีไม่ต้องโหลดใหม่
const offDir = () => path.join(gameRoot(), '.comet', 'mods-off');
const haveFile = (m) => fs.existsSync(localPathOf(m)) || (!m.protected && !!m.fileName && fs.existsSync(path.join(offDir(), m.fileName)));
const logFile = () => path.join(dataDir(), 'logs', 'latest-launch.log');

const profs = () => profiles.store(dataDir());
let win = null;
let gameRunning = false;
let gameStarted = false;

// ---------- ไฟล์ JSON ----------
function readJson(file, fallback) {
  try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch { return fallback; }
}
function writeJson(file, data) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify(data, null, 2));
}

// ---------- ตั้งค่า ----------
const totalRamGb = () => Math.max(2, Math.floor(os.totalmem() / 1024 ** 3));
function defaultSettings() {
  const gb = totalRamGb();
  return { ram: gb >= 14 ? 6 : gb >= 5 ? 4 : 3, fullscreen: false, width: 1280, height: 720, autoJoin: false, hideOnPlay: true, gfx: 'auto', optional: {} };
}
const settingsFile = () => path.join(dataDir(), 'settings.json');
function getSettings() {
  const saved = readJson(settingsFile(), {});
  // v1.3: เกมมีหน้าเมนู DAOHANG ที่มีปุ่ม PLAY แล้ว ปิดการเข้าเซิร์ฟอัตโนมัติหนึ่งครั้ง (เปิดคืนได้ในหน้าตั้งค่า)
  if ((saved.menuMigration || 0) < 1) {
    saved.autoJoin = false;
    saved.menuMigration = 1;
    try { writeJson(settingsFile(), saved); } catch {}
  }
  return { ...defaultSettings(), ...saved };
}
function saveSettings(patch) {
  const next = { ...getSettings(), ...patch };
  next.ram = Math.min(Math.max(2, Number(next.ram) || 4), totalRamGb());
  writeJson(settingsFile(), next);
  return next;
}

// ---------- โหมดภาพ: ตรวจสเปกแล้วเลือกให้ (auto) / ลื่นสุด (lite) / ภาพเต็ม (full) ----------
let specP = null;
function readSpec() {
  return specP || (specP = (async () => {
    const gpus = await lite.listGpus();
    const spec = { gpus, ramGb: Math.round(os.totalmem() / 1024 ** 3), threads: os.cpus().length };
    return { ...spec, ...lite.judge(spec) };
  })());
}
async function gfxState() {
  const spec = await readSpec(), mode = getSettings().gfx;
  return { mode, lite: mode === 'lite' || (mode !== 'full' && spec.lite), why: spec.why, gpu: spec.best, dual: spec.dual };
}
/** โหมดลื่น หรือซีพียูไม่เกิน 4 เธรด */
const weakPc = async () => { try { return os.cpus().length <= 4 || (await gfxState()).lite; } catch { return false; } };
/** ปรับไฟล์ตั้งค่าเกมก่อนเปิด + โน้ตบุ๊กที่มีการ์ดจอ 2 ตัว ให้ Windows ใช้ตัวแรงกับ Java ของเกมนี้ */
async function prepareGraphics(javaPath) {
  const g = await gfxState();
  log('graphics', g);
  lite.applyOnce(gameRoot(), log);
  lite.apply(gameRoot(), g.lite, log);
  lite.lowMemory(gameRoot(), true, log); // เดิมเฉพาะเครื่อง 8 GB วัดแล้วเครื่องแรมเยอะก็กระตุกน้อยลง เลยใช้กับทุกคน
  if (g.dual) log('gpu preference', await lite.preferFastGpu(javaPath));
  return g;
}

// ---------- บันทึก log ----------
// เกมพิมพ์ log วันละหลายหมื่นบรรทัด: รวมไว้เขียนทีเดียว จะได้ไม่แย่งดิสก์กับเกมทุกบรรทัด
let logBuf = '', logTimer = null;
function flushLog() {
  clearTimeout(logTimer); logTimer = null; if (!logBuf) return; const text = logBuf; logBuf = '';
  try { fs.mkdirSync(path.dirname(logFile()), { recursive: true }); fs.appendFileSync(logFile(), text); } catch {}
}
function log(...args) {
  logBuf += `[${new Date().toISOString()}] ${args.map(a => (typeof a === 'string' ? a : JSON.stringify(a))).join(' ')}\n`;
  if (logBuf.length > 262144) flushLog(); else if (!logTimer) logTimer = setTimeout(flushLog, 800);
}
process.on('exit', flushLog);

// ---------- เครือข่าย ----------
async function fetchJson(url, timeoutMs = 20000) {
  const headers = { 'User-Agent': UA };
  if (url.startsWith('https://api.github.com/')) headers.Accept = 'application/vnd.github+json';
  const res = await fetch(url, { headers, signal: AbortSignal.timeout(timeoutMs) });
  if (!res.ok) throw new Error(`HTTP ${res.status} ${url}`);
  return res.json();
}

async function download(url, dest, onProgress) {
  const res = await fetch(url, { headers: { 'User-Agent': UA }, redirect: 'follow' });
  if (!res.ok || !res.body) throw new Error(`ดาวน์โหลดไม่สำเร็จ (HTTP ${res.status})`);
  const total = Number(res.headers.get('content-length')) || 0;
  let got = 0;
  await fsp.mkdir(path.dirname(dest), { recursive: true });
  const tmp = `${dest}.part`;
  const body = Readable.fromWeb(res.body);
  body.on('data', (chunk) => {
    got += chunk.length;
    if (onProgress) onProgress(got, total);
  });
  await pipeline(body, fs.createWriteStream(tmp));
  await fsp.rm(dest, { force: true });
  await fsp.rename(tmp, dest);
}

function sha1Of(file) {
  return new Promise((resolve, reject) => {
    const h = crypto.createHash('sha1');
    fs.createReadStream(file).on('data', d => h.update(d)).on('end', () => resolve(h.digest('hex'))).on('error', reject);
  });
}

// ---------- แพ็กมอด ----------
async function loadManifest() {
  const cacheFile = path.join(dataDir(), 'manifest-cache.json');
  try {
    const m = await fetchJson(`${MANIFEST_URL}?t=${Date.now()}`);
    if (!Array.isArray(m.mods)) throw new Error('manifest ไม่ถูกต้อง');
    writeJson(cacheFile, m);
    return { manifest: m, source: 'online' };
  } catch (e) {
    log('manifest online failed:', String(e));
    const cached = readJson(cacheFile, null) || readJson(BUNDLED_MANIFEST, null);
    if (!cached) throw new Error('โหลดรายการมอดไม่ได้ ตรวจอินเทอร์เน็ตแล้วลองใหม่');
    return { manifest: cached, source: 'offline' };
  }
}

const safeJarName = (name) => {
  const base = path.basename(String(name || ''));
  return /\.jar$/i.test(base) ? base : null;
};

async function resolveModrinth(mod, mc, loader) {
  let v;
  if (mod.versionId) {
    v = await fetchJson(`https://api.modrinth.com/v2/version/${encodeURIComponent(mod.versionId)}`);
  } else {
    const q = `loaders=${encodeURIComponent(JSON.stringify([loader]))}&game_versions=${encodeURIComponent(JSON.stringify([mc]))}`;
    const list = await fetchJson(`https://api.modrinth.com/v2/project/${encodeURIComponent(mod.modrinth)}/version?${q}`);
    if (!Array.isArray(list) || !list.length) throw new Error(`ไม่พบ ${mod.modrinth} สำหรับ ${mc}`);
    v = list.find(x => x.version_type === 'release') || list[0];
  }
  const f = (v.files || []).find(x => x.primary) || (v.files || [])[0];
  if (!f) throw new Error('ไม่มีไฟล์ให้ดาวน์โหลด');
  return { url: f.url, fileName: safeJarName(f.filename), sha1: (f.hashes && f.hashes.sha1) || null, size: f.size || 0, version: v.version_number || '' };
}

// มอดที่แอดมินลากไฟล์ .jar ไปวางในโฟลเดอร์ modpack/mods (บังคับ) และ modpack/mods/optional (เสริม) บน GitHub
const prettyName = (file) => file.replace(/\.jar$/i, '').replace(/[-_+]+/g, ' ').trim();
async function listGithubFolder(folder) {
  try {
    const items = await fetchJson(`https://api.github.com/repos/${REPO}/contents/${folder}?ref=main`);
    return Array.isArray(items) ? items : [];
  } catch (e) {
    if (String(e.message).includes('HTTP 404')) return [];
    throw e;
  }
}
async function listRepoMods(cache) {
  try {
    const root = await listGithubFolder('modpack/mods');
    const hasOptional = root.some(i => i.type === 'dir' && i.name === 'optional');
    const opt = hasOptional ? await listGithubFolder('modpack/mods/optional') : [];
    const toMod = (i, required) => ({
      key: `gh:${required ? '' : 'optional/'}${i.name}`, name: prettyName(i.name),
      category: required ? 'มอดบังคับ' : 'มอดเสริม', required,
      url: i.download_url, fileName: safeJarName(i.name), gitSha: i.sha, sha1: null, size: i.size || 0, version: ''
    });
    const list = [
      ...root.filter(i => i.type === 'file' && /\.jar$/i.test(i.name)).map(i => toMod(i, true)),
      ...opt.filter(i => i.type === 'file' && /\.jar$/i.test(i.name)).map(i => toMod(i, false))
    ].filter(m => m.fileName && /^https:\/\//.test(m.url || ''));
    cache['gh:list'] = list;
    return list;
  } catch (e) {
    log('github mods list failed:', String(e));
    return cache['gh:list'] || [];
  }
}

async function resolveMods(manifest) {
  const mc = manifest.minecraft || '1.20.1';
  const loader = manifest.loader || 'forge';
  const cacheFile = path.join(dataDir(), 'resolved-cache.json');
  const cache = readJson(cacheFile, {});
  const settings = getSettings();

  const repoMods = (await listRepoMods(cache)).map(m => ({
    ...m,
    installed: haveFile(m)
  }));

  const vaultMods = (Array.isArray(manifest.vault) ? manifest.vault : []).filter(m => m && m.url && m.fileName && !m.disabled).map(m => ({ ...m, protected: true }));
  // ปรับลื่นอัตโนมัติ: เติมมอดพื้นฐานที่แพ็กยังไม่มี (แอดมินไม่ต้องจำ)
  const perfMods = perf.missingPerfMods(manifest, repoMods.map(m => m.fileName || ''));
  if (perfMods.length) log('auto performance mods', perfMods.map(m => m.name).join(', '));
  const entries = [...(manifest.mods || []), ...perfMods, ...vaultMods].filter(m => m && !m.disabled); // ปิดไว้ = ไม่โหลด (ไฟล์ยังเก็บอยู่)
  // มอดระบบป้องกัน (ถอดรหัสมอดที่ล็อกตอนเปิดเกม) ต้องมีเมื่อแพ็กมีมอดที่ล็อก
  if (vaultMods.length && manifest.guard && manifest.guard.url) {
    entries.push({ name: 'Comet Guard (ระบบป้องกันมอด)', category: 'ระบบ', required: true, url: manifest.guard.url, fileName: manifest.guard.fileName, sha1: manifest.guard.sha1, size: manifest.guard.size });
  }
  const listed = await mapLimit(entries, 8, async (m) => {
    const key = m.curseforge ? `cf:${m.curseforge.projectID}:${m.curseforge.fileID}`
      : m.modrinth ? `mr:${m.modrinth}${m.versionId ? '@' + m.versionId : ''}` : m.protected ? `vault:${m.fileName}` : `url:${m.url}`;
    const base = { key, name: m.name || m.modrinth || '', category: m.category || (m.required !== false ? 'มอดบังคับ' : 'มอดเสริม'), required: m.required !== false };
    let file = null;
    try {
      if (m.curseforge && m.curseforge.projectID && m.curseforge.fileID) {
        file = cache[key] && cache[key].url ? cache[key] : { ...(await resolveCurseForge(m.curseforge.projectID, m.curseforge.fileID)), sha1: null, size: 0, version: '' };
      } else if (m.modrinth) file = await resolveModrinth(m, mc, loader);
      else if (m.url && /^https:\/\//.test(m.url)) {
        file = { url: m.url, fileName: safeJarName(m.fileName || decodeURIComponent(m.url.split('?')[0].split('/').pop())), sha1: m.sha1 || null, size: m.size || 0, version: m.version || '', protected: !!m.protected };
      } else throw new Error('ไม่มีลิงก์ดาวน์โหลด');
      if (!file.fileName) throw new Error('ชื่อไฟล์ไม่ใช่ .jar');
      cache[key] = file;
    } catch (e) {
      log('resolve failed', key, String(e));
      file = cache[key] || null;
      if (!file) return { ...base, error: String(e.message || e) };
    }
    if (!base.name) base.name = prettyName(file.fileName || 'มอด');
    file = { ...file, protected: !!m.protected };
    return { ...base, ...file, installed: haveFile(file) };
  });
  writeJson(cacheFile, cache);
  // ถ้าชื่อไฟล์ซ้ำกัน ใช้ไฟล์จากโฟลเดอร์ GitHub ก่อน
  const seen = new Set(repoMods.map(m => m.fileName));
  return playermods.applyChoices([...repoMods, ...listed.filter(m => !m.fileName || !seen.has(m.fileName))], settings.optional || {});
}

// ค่า sha ของ git (sha1 ของ "blob <ขนาด>\0" + เนื้อไฟล์) ใช้ตรวจว่าไฟล์ตรงกับบน GitHub
function gitShaOf(file) {
  return new Promise((resolve, reject) => {
    const size = fs.statSync(file).size;
    const h = crypto.createHash('sha1');
    h.update(`blob ${size}\0`);
    fs.createReadStream(file).on('data', d => h.update(d)).on('end', () => resolve(h.digest('hex'))).on('error', reject);
  });
}
// จำ hash ของไฟล์ที่เคยตรวจแล้ว (ตามขนาด + เวลาแก้ไข) — กดเล่นครั้งต่อไปไม่ต้องอ่านมอดทุกตัวใหม่หมด
const hashCacheFile = () => path.join(dataDir(), 'hash-cache.json');
let hashCache = null, hashCacheDirty = false;
async function cachedHash(file, kind, fn) {
  if (!hashCache) hashCache = readJson(hashCacheFile(), {});
  const st = await fsp.stat(file);
  const key = `${kind}:${file}`, hit = hashCache[key];
  if (hit && hit.size === st.size && hit.mtime === st.mtimeMs) return hit.hash;
  const hash = await fn(file);
  hashCache[key] = { size: st.size, mtime: st.mtimeMs, hash };
  hashCacheDirty = true;
  return hash;
}
function saveHashCache() {
  if (!hashCache || !hashCacheDirty) return;
  for (const k of Object.keys(hashCache)) { if (!fs.existsSync(k.slice(k.indexOf(':') + 1))) delete hashCache[k]; }
  writeJson(hashCacheFile(), hashCache);
  hashCacheDirty = false;
}
async function fileMatches(file, m) {
  if (!fs.existsSync(file)) return false;
  if (m.sha1) return (await cachedHash(file, 'sha1', sha1Of)) === m.sha1;
  if (m.gitSha) return (await cachedHash(file, 'git', gitShaOf)) === m.gitSha;
  return isValidZip(file);
}

async function syncMods(mods, progress) {
  // ไฟล์ที่โหลดด้วยรันเชอร์เวอร์ชันก่อน 1.2.4 อาจเสียโดยไม่รู้ตัว ล้างทิ้งหนึ่งครั้งแล้วโหลดใหม่
  const s = getSettings();
  if ((s.downloadFix || 0) < 1) {
    await fsp.rm(modsDir(), { recursive: true, force: true });
    saveSettings({ downloadFix: 1 });
    log('cleared mods downloaded by older launcher');
  }
  await fsp.mkdir(modsDir(), { recursive: true });
  await fsp.mkdir(vaultDir(), { recursive: true });
  const wanted = mods.filter(m => m.enabled && !m.error);
  const wantedNames = new Set(wanted.filter(m => !m.protected).map(m => m.fileName));
  const wantedVault = new Set(wanted.filter(m => m.protected).map(m => `${m.fileName}.cmx`));

  // ลบไฟล์ที่ไม่อยู่ในแพ็กแล้ว (โฟลเดอร์ mods นี้รันเชอร์ดูแลเอง)
  // ยกเว้นมอดที่ผู้เล่นปิดเอง: ย้ายไปเก็บไว้ เปิดกลับมาใช้ได้เลย
  await fsp.mkdir(offDir(), { recursive: true });
  const offNames = new Set(mods.filter(m => !m.enabled && !m.error && !m.protected && m.fileName).map(m => m.fileName));
  const move = async (from, to) => { await fsp.rm(to, { force: true }); await fsp.rename(from, to); };
  for (const f of await fsp.readdir(offDir())) {
    const from = path.join(offDir(), f);
    if (wantedNames.has(f)) {
      if (fs.existsSync(path.join(modsDir(), f))) await fsp.rm(from, { force: true });
      else { await move(from, path.join(modsDir(), f)); log('mod switched on', f); }
    } else if (!offNames.has(f)) await fsp.rm(from, { recursive: true, force: true });
  }
  for (const f of await fsp.readdir(modsDir())) {
    if (offNames.has(f)) {
      await move(path.join(modsDir(), f), path.join(offDir(), f));
      log('mod switched off', f);
    } else if (/\.jar$/i.test(f) && !wantedNames.has(f)) {
      await fsp.rm(path.join(modsDir(), f), { force: true });
      log('removed mod', f);
    }
  }
  for (const f of await fsp.readdir(vaultDir())) {
    if (!wantedVault.has(f)) {
      await fsp.rm(path.join(vaultDir(), f), { recursive: true, force: true });
      log('removed protected mod', f);
    }
  }

  const cacheFile = path.join(dataDir(), 'resolved-cache.json');
  const skipped = [];
  let downloaded = 0;
  // 1) ตรวจไฟล์ที่มีอยู่ก่อน (เร็ว เพราะจำ hash ไว้แล้ว)
  const todo = [];
  for (let i = 0; i < wanted.length; i++) {
    const m = wanted[i];
    if (i % 10 === 0) progress(`กำลังตรวจมอด (${i + 1}/${wanted.length})...`, i / wanted.length * 0.1);
    if (!(await fileMatches(localPathOf(m), m))) todo.push(m);
  }
  saveHashCache();
  // 2) โหลดเฉพาะที่ขาด/เปลี่ยน ทีละ 4 ไฟล์พร้อมกัน
  let done = 0;
  const got = new Map();
  const report = (name) => {
    let part = 0; for (const v of got.values()) part += v;
    progress(`กำลังดาวน์โหลดมอด (${Math.min(done + 1, todo.length)}/${todo.length}): ${name}`, 0.1 + 0.9 * (done + part) / Math.max(1, todo.length));
  };
  async function fetchOne(m) {
    const dest = localPathOf(m);
    const onProgress = (g, total) => { if (total) { got.set(m, g / total); report(m.name); } };
    got.set(m, 0); report(m.name);
    try {
      try {
        await verifiedDownload(m.url, dest, { onProgress });
      } catch (e) {
        // ลิงก์เก่าตาย (มอด CurseForge ย้ายไฟล์ หรือแอดมินเพิ่งอัปเดต) — ขอลิงก์ใหม่แล้วลองอีกครั้ง ไม่ต้องให้ค้างทั้งแพ็ก
        const cf = /^cf:(\d+):(\d+)$/.exec(m.key || '');
        if (!cf) throw e;
        log('re-resolving mod after download error', m.fileName, String(e.message || e));
        const fresh = await resolveCurseForge(Number(cf[1]), Number(cf[2]));
        if (!fresh || !fresh.url) throw e;
        m.url = fresh.url;
        const cache = readJson(cacheFile, {});
        cache[m.key] = { ...(cache[m.key] || {}), ...fresh };
        writeJson(cacheFile, cache);
        await verifiedDownload(fresh.url, dest, { onProgress });
      }
      if ((m.sha1 || m.gitSha) && !(await fileMatches(dest, m))) {
        await fsp.rm(dest, { force: true });
        throw new Error(`ไฟล์ ${m.fileName} เสีย (hash ไม่ตรง)`);
      }
      log('downloaded mod', m.fileName);
      downloaded++;
    } catch (e) {
      // โหลดมอดตัวนี้ไม่ได้จริง ๆ (ลิงก์ถูกลบ ฯลฯ) — ข้ามไปก่อน เพื่อไม่ให้ทั้งแพ็กค้าง
      await fsp.rm(dest, { force: true }).catch(() => {});
      log('skip mod (download failed)', m.fileName, String(e.message || e));
      skipped.push(m.name || m.fileName);
    } finally {
      got.delete(m); done++;
    }
  }
  const queue = todo.slice();
  await Promise.all(Array.from({ length: Math.min(4, queue.length) }, async () => {
    while (queue.length) await fetchOne(queue.shift());
  }));
  saveHashCache();
  if (skipped.length) log('skipped mods that could not be downloaded', skipped.join(', '));
  return { skipped, downloaded };
}

// ---------- บัญชี Discord (ต้องอยู่ในดิสเซิร์ฟถึงจะเล่นได้) ----------
const discordFile = () => path.join(dataDir(), 'discord.json');
async function discordStatus({ fresh = false, manifest = null } = {}) {
  const m = manifest || (await loadManifest()).manifest;
  const cfg = discord.configOf(m);
  const invite = /^https:\/\//.test(m.discord || '') ? m.discord : '';
  if (!cfg) return { enabled: false };
  const base = { enabled: true, required: cfg.required, invite };
  const saved = readJson(discordFile(), null);
  if (!saved || !saved.token) return { ...base, loggedIn: false, ok: false, reason: 'เข้าสู่ระบบด้วย Discord ก่อนเล่น' };
  if (!saved.expiresAt || saved.expiresAt < Date.now()) return { ...base, loggedIn: false, ok: false, user: saved.user, reason: 'การเข้าสู่ระบบ Discord หมดอายุ กดเข้าสู่ระบบใหม่' };
  if (!fresh && saved.checkedAt && Date.now() - saved.checkedAt < 10 * 60 * 1000 && saved.guildId === cfg.guildId) {
    return { ...base, loggedIn: true, ok: !!saved.ok, user: saved.user, reason: saved.reason || '' };
  }
  let token;
  try { token = decryptStr(saved.token); } catch { token = null; }
  if (!token) return { ...base, loggedIn: false, ok: false, reason: 'เข้าสู่ระบบด้วย Discord ก่อนเล่น' };
  let r;
  try { r = await discord.verify(cfg, token); } catch (e) {
    // เน็ตมีปัญหา: ใช้ผลล่าสุดที่เคยผ่าน (ไม่เกิน 1 วัน)
    if (saved.ok && saved.checkedAt && Date.now() - saved.checkedAt < 24 * 3600 * 1000) return { ...base, loggedIn: true, ok: true, user: saved.user };
    return { ...base, loggedIn: true, ok: false, user: saved.user, reason: `เช็ก Discord ไม่สำเร็จ: ${e.message}` };
  }
  if (r.expired) { fs.rmSync(discordFile(), { force: true }); return { ...base, loggedIn: false, ok: false, user: saved.user, reason: r.reason }; }
  writeJson(discordFile(), { ...saved, user: r.user || saved.user, ok: r.ok, reason: r.reason || '', checkedAt: Date.now(), guildId: cfg.guildId });
  return { ...base, loggedIn: true, ok: r.ok, user: r.user || saved.user, reason: r.reason || '', notMember: !!r.notMember };
}
async function discordLogin() {
  const { manifest } = await loadManifest();
  const cfg = discord.configOf(manifest);
  if (!cfg) return { ok: false, message: 'แอดมินยังไม่ได้ตั้งค่าเข้าสู่ระบบด้วย Discord' };
  const { token, expiresAt } = await discord.authorize(cfg, win);
  writeJson(discordFile(), { token: encryptStr(token), expiresAt, checkedAt: 0 });
  log('discord login ok');
  return { ok: true, ...(await discordStatus({ fresh: true, manifest })) };
}
ipcMain.handle('discord:status', async () => { try { return await discordStatus(); } catch (e) { return { enabled: false, error: String(e.message || e) }; } });
ipcMain.handle('discord:login', async () => { try { return await discordLogin(); } catch (e) { return { ok: false, message: String(e.message || e) }; } });
ipcMain.handle('discord:logout', async () => {
  fs.rmSync(discordFile(), { force: true });
  try { await session.fromPartition('persist:discord').clearStorageData(); } catch {}
  try { return await discordStatus(); } catch { return { enabled: true, loggedIn: false }; }
});

// ---------- บัญชี Microsoft ----------
const authFile = () => path.join(dataDir(), 'auth.json');
let msmcModule = null;
async function getAuthClass() {
  if (!msmcModule) msmcModule = await import('msmc');
  return msmcModule.Auth || (msmcModule.default && msmcModule.default.Auth);
}
function encryptStr(s) {
  if (safeStorage.isEncryptionAvailable()) return { enc: true, v: safeStorage.encryptString(s).toString('base64') };
  return { enc: false, v: Buffer.from(s, 'utf8').toString('base64') };
}
function decryptStr(o) {
  if (!o) return null;
  const buf = Buffer.from(o.v, 'base64');
  return o.enc ? safeStorage.decryptString(buf) : buf.toString('utf8');
}
function refreshTokenOf(xbox) {
  if (typeof xbox.save === 'function') return xbox.save();
  return xbox.msToken && xbox.msToken.refresh_token;
}
function saveAuth(xbox, mc) {
  const profile = mc.profile || {};
  writeJson(authFile(), { refresh: encryptStr(refreshTokenOf(xbox)), name: profile.name || 'Player', uuid: profile.id || '' });
}
function authStatus() {
  const a = readJson(authFile(), null);
  return a && a.refresh ? { loggedIn: true, name: a.name, uuid: a.uuid } : { loggedIn: false };
}
function friendlyAuthError(e) {
  const s = String((e && (e.message || e.reason || e.type)) || e || '');
  if (s.includes('gui.closed') || s.includes('cancel')) return 'ยกเลิกการเข้าสู่ระบบ';
  if (s.includes('profile') || s.includes('owner') || s.includes('minecraft')) return 'บัญชีนี้ยังไม่มี Minecraft: Java Edition';
  if (s.includes('xsts') || s.includes('xbox')) return 'บัญชีนี้ยังไม่มีโปรไฟล์ Xbox (เข้า minecraft.net ด้วยบัญชีนี้ก่อนหนึ่งครั้ง)';
  return 'เข้าสู่ระบบไม่สำเร็จ ลองใหม่อีกครั้ง';
}
async function login() {
  const Auth = await getAuthClass();
  const manager = new Auth('select_account');
  const xbox = await manager.launch('electron', { width: 520, height: 680, title: 'เข้าสู่ระบบ Microsoft', autoHideMenuBar: true, parent: win, modal: true });
  const mc = await xbox.getMinecraft();
  saveAuth(xbox, mc);
  return authStatus();
}
async function getLaunchAuth() {
  const saved = readJson(authFile(), null);
  if (!saved || !saved.refresh) { const e = new Error('NEED_LOGIN'); e.needLogin = true; throw e; }
  const Auth = await getAuthClass();
  const manager = new Auth('select_account');
  try {
    const xbox = await manager.refresh(decryptStr(saved.refresh));
    const mc = await xbox.getMinecraft();
    saveAuth(xbox, mc);
    return mc.mclc();
  } catch (e) {
    log('refresh failed', String(e && (e.message || e)));
    fs.rmSync(authFile(), { force: true });
    const err = new Error('NEED_LOGIN');
    err.needLogin = true;
    throw err;
  }
}

// ---------- ส่งกุญแจมอดที่ล็อกให้เกม (ผ่าน 127.0.0.1 ใช้ได้ครั้งเดียว) ----------
function startKeyServer(key) {
  const token = crypto.randomBytes(24).toString('hex');
  return new Promise((resolve, reject) => {
    let served = false;
    const server = net.createServer((sock) => {
      sock.setTimeout(10000, () => sock.destroy());
      sock.on('error', () => {});
      let buf = '';
      sock.on('data', (d) => {
        buf += d.toString('latin1');
        if (buf.length > 200) return sock.destroy();
        if (!buf.includes('\n')) return;
        const t = Buffer.from(buf.split('\n')[0].trim(), 'latin1');
        const ok = !served && t.length === token.length && crypto.timingSafeEqual(t, Buffer.from(token, 'latin1'));
        if (!ok) return sock.destroy();
        served = true;
        sock.end(`${key.toString('base64')}\n`);
        server.close();
        log('vault key delivered to game');
      });
    });
    const timer = setTimeout(() => server.close(), 10 * 60 * 1000);
    server.on('close', () => clearTimeout(timer));
    server.on('error', reject);
    server.listen(0, '127.0.0.1', () => resolve({
      env: { COMET_GUARD: `${server.address().port}:${token}` },
      close: () => { try { server.close(); } catch {} }
    }));
  });
}

const newerThan = (a, b) => {
  const pa = String(a).split('.').map(n => parseInt(n, 10) || 0), pb = String(b).split('.').map(n => parseInt(n, 10) || 0);
  for (let i = 0; i < 3; i++) { if ((pa[i] || 0) !== (pb[i] || 0)) return (pa[i] || 0) > (pb[i] || 0); }
  return false;
};

// ---------- เปิดเกม ----------
function send(channel, data) {
  if (channel === 'launch:failed' && win && !win.isDestroyed() && !win.isVisible()) { win.setSkipTaskbar(false); win.show(); }
  if (win && !win.isDestroyed()) win.webContents.send(channel, data);
}
function stage(text, percent) {
  send('launch:progress', { text, percent: Math.max(0, Math.min(100, Math.round(percent))) });
}

// อ่าน log ของเกมรอบล่าสุดแล้วบอกสาเหตุเป็นภาษาไทย (กฎชุดเดียวกับหน้าเว็บศูนย์ซ่อม)
function whyCrashed(dir, since) {
  try {
    const tail = (f) => { const b = fs.readFileSync(f); return b.subarray(Math.max(0, b.length - 5e6)).toString('utf8'); };
    flushLog(); let text = ''; const cr = path.join(dir, 'crash-reports'), fresh = (f) => { try { return fs.statSync(f).mtimeMs >= since; } catch { return false; } };
    for (const f of [path.join(dir, 'logs', 'latest.log'), logFile()]) if (fresh(f)) { text += tail(f); break; }
    if (fs.existsSync(cr)) { const n = fs.readdirSync(cr).map(f => path.join(cr, f)).filter(fresh).sort().pop(); if (n) text += `\n${tail(n)}`; }
    const f = diagnose(text).findings[0];
    if (f) log('diagnosis', f.id, f.title);
    return f ? { title: f.title, why: f.why, who: f.who, steps: f.steps, list: (f.list || []).slice(0, 5) } : null;
  } catch (e) { log('diagnose failed', String(e)); return null; }
}

// ---------- ระหว่างเล่น: คืนแรมและการ์ดจอของหน้ารันเชอร์ให้เกม ----------
const page = (query) => win.loadFile(path.join(__dirname, 'renderer', 'index.html'), query ? { query } : undefined);
let asleep = false, napTimer = null;
function nap() {
  clearTimeout(napTimer);
  napTimer = setTimeout(() => { if (gameRunning && win && !win.isDestroyed() && !win.isVisible()) { asleep = true; win.loadURL('about:blank').catch(() => {}); log('launcher asleep'); } }, 6000);
}
async function wake() {
  clearTimeout(napTimer); if (!asleep || !win || win.isDestroyed()) return;
  asleep = false; await page({ back: '1' }).catch((e) => log('wake', String(e)));
  if (gameRunning && gameStarted) send('game:state', { running: true });
}
if (process.env.COMET_SELFTEST) global.cometNapTest = async () => { await win.loadURL('about:blank'); asleep = true; await wake(); };
/** เกมได้คิวซีพียูก่อนโปรแกรมอื่นเล็กน้อย รันเชอร์ถอยไปข้างหลัง (ปรับไม่ได้ก็เล่นได้ตามปกติ) */
function prioritize(pid) {
  const P = os.constants.priority;
  try { if (pid) os.setPriority(pid, P.PRIORITY_ABOVE_NORMAL); os.setPriority(P.PRIORITY_BELOW_NORMAL); } catch (e) { log('priority', String(e && e.message)); }
}

async function runGame(opts, keyServer = null, javaMajor = 17) {
  const proc = await startGame(opts).catch((e) => { if (keyServer) keyServer.close(); throw e; });
  if (!proc) { if (keyServer) keyServer.close(); throw new Error('เปิดเกมไม่สำเร็จ ดูรายละเอียดในไฟล์ log'); }

  let started = false;
  const t0 = Date.now() - 2000;
  const onData = (d) => {
    log('[game]', String(d).trimEnd());
    if (!started) {
      started = true;
      gameStarted = true; prioritize(proc.pid);
      stage('เปิด Minecraft แล้ว! ขอให้สนุกกับการผจญภัย', 100);
      send('game:state', { running: true });
      // ซ่อนรันเชอร์ระหว่างเล่น (กลับมาเองตอนปิดเกม)
      if (win && !win.isDestroyed()) {
        if (getSettings().hideOnPlay !== false) { win.setSkipTaskbar(true); win.hide(); nap(); }
        else win.minimize();
      }
    }
  };
  if (proc.stdout) proc.stdout.on('data', onData);
  if (proc.stderr) proc.stderr.on('data', onData);
  proc.on('error', (e) => {
    if (keyServer) keyServer.close();
    log('process error', String(e));
    if (!gameStarted) {
      gameRunning = false;
      // Java หายหรือเสีย: ให้ติดตั้งใหม่รอบหน้า
      if (String(e && e.code) === 'ENOENT') fs.rmSync(path.join(dataDir(), 'runtime', `java${javaMajor}`, '.comet-ready'), { force: true });
      send('launch:failed', { message: `[เปิดเกม] ${String((e && e.message) || e)} (กดเข้าเล่นอีกครั้ง)` });
    }
  });
  proc.on('exit', async (code) => {
    if (keyServer) keyServer.close();
    log('game closed', code);
    gameRunning = false;
    const crashed = code !== 0 && code !== null;
    try { os.setPriority(os.constants.priority.PRIORITY_NORMAL); } catch {}
    await wake();
    send('game:state', { running: false, code, crashed, why: crashed ? whyCrashed(opts.gameDir || opts.root, t0) : null });
    if (updaterCheck) setTimeout(updaterCheck, 1500); // เช็กอัปเดตทันทีหลังปิดเกม
    if (win && !win.isDestroyed()) { win.setSkipTaskbar(false); win.show(); if (win.isMinimized()) win.restore(); win.focus(); }
  });
}

// ตอบคำถาม "ทำไมเข้าไม่ได้": เช็กของจริงในเครื่องนี้ก่อนตอบ ไม่ส่งข้อมูลออกไปไหน
ipcMain.handle('ask', async (_e, q) => {
  const f = { running: gameRunning, online: false, login: false, name: '', whitelist: null, discord: null, server: { known: false }, pending: null, last: null, played: false, ram: getSettings().ram, totalRam: totalRamGb(), lite: false };
  const quiet = (p) => Promise.resolve().then(p).catch((e) => log('ask check', String(e && (e.message || e))));
  await quiet(async () => { const g = await gfxState(); f.lite = !!g.lite; });
  await quiet(async () => { const a = await authStatus(); f.login = !!a.loggedIn; f.name = a.name || ''; f.uuid = a.uuid || ''; });
  const own = profs().active();
  await quiet(async () => {
    const { manifest, source } = await loadManifest(); f.online = source === 'online';
    if (own) return;
    const wl = manifest.whitelist, flat = (u) => String(u || '').replace(/-/g, '').toLowerCase();
    if (f.login && wl && wl.enabled && Array.isArray(wl.players)) f.whitelist = wl.players.some(p => p && (f.uuid ? flat(p.uuid) === flat(f.uuid) : String(p.name).toLowerCase() === f.name.toLowerCase()));
    const sv = manifest.server ? obf.resolveServer(manifest.server) || manifest.server : null;
    await Promise.all([
      quiet(async () => { const d = discord.configOf(manifest); if (d && d.required) f.discord = !!(await discordStatus({ manifest })).ok; }),
      quiet(async () => { if (sv && sv.host) f.server = await helper.ping(sv.host, sv.port); }),
      quiet(async () => { const mods = await resolveMods(manifest); f.pending = mods.filter(m => m.enabled && !m.error && !m.installed).length; })
    ]);
  });
  await quiet(() => {
    const dir = own ? profs().dirOf(own.id) : gameRoot(), file = path.join(dir, 'logs', 'latest.log'); if (!fs.existsSync(file)) return;
    const at = fs.statSync(file).mtimeMs; f.played = true; if (Date.now() - at > 3 * 864e5) return;
    const tail = (x) => { const b = fs.readFileSync(x); return b.subarray(Math.max(0, b.length - 5e6)).toString('utf8'); };
    let text = tail(file); const cr = path.join(dir, 'crash-reports');
    if (fs.existsSync(cr)) { const n = fs.readdirSync(cr).map(x => path.join(cr, x)).filter(x => Math.abs(fs.statSync(x).mtimeMs - at) < 3e5).sort().pop(); if (n) text += `\n${tail(n)}`; }
    f.last = helper.pickLast(text, at);
  });
  const r = helper.answer(q, f); log('ask', r.topic, '->', r.title); return r;
});

// เปิดเกมด้วยชุดมอดของผู้เล่นเอง
async function launchProfile(p, setStep) {
  setStep('บัญชี Microsoft');
  stage('กำลังยืนยันบัญชี Microsoft...', 2);
  const a = await getLaunchAuth();
  log('profile', p.id, p.mc, p.loader);
  setStep('Java');
  stage(`กำลังเตรียม Minecraft ${p.mc}...`, 5);
  const major = await javaMajorFor(gameRoot(), p.mc);
  const javaPath = await ensureJava(dataDir(), (t, f) => stage(t, 8 + (f || 0) * 12), (...x) => log('[java]', ...x), major);
  setStep('ติดตั้งเกม');
  const cometPack = readJson(path.join(dataDir(), 'manifest-cache.json'), null) || {};
  let pct = 22;
  const versionId = await installGame({
    root: gameRoot(), mc: p.mc, loader: p.loader, javaPath,
    loaderVersion: p.loader === 'forge' && cometPack.minecraft === p.mc && cometPack.loaderVersion ? cometPack.loaderVersion : 'recommended', // ใช้ Forge ตัวเดียวกับแพ็กหลัก ไม่ต้องติดตั้งซ้ำ
    onStage: (t, f) => { if (f !== null && f !== undefined) pct = 22 + f * 68; stage(t, pct); }
  });
  log('version', versionId);
  setStep('เปิดเกม');
  const dir = profs().dirOf(p.id);
  const count = (await profs().mods(p.id)).filter(m => m.on).length;
  const s = getSettings();
  stage('กำลังเปิด Minecraft...', 94);
  await runGame({
    root: gameRoot(), gameDir: dir, mc: p.mc, versionId, javaPath,
    auth: { accessToken: a.access_token, uuid: a.uuid, name: a.name },
    ramGb: perf.effectiveRam(s.ram, totalRamGb(), count), minGb: perf.START_GB, jvmArgs: perf.jvmArgs(await weakPc()),
    window: { fullscreen: s.fullscreen, width: s.width, height: s.height },
    server: s.autoJoin ? profiles.parseServer(p.server) : null
  }, null, major);
  stage('กำลังเปิด Minecraft...', 96);
}

async function launchGame() {
  if (gameRunning) return { ok: false, message: 'เกมกำลังทำงานอยู่' };
  if (refreshing) return { ok: false, message: 'รอรีเฟรชมอดให้เสร็จก่อน แล้วค่อยกดเข้าเล่น' };
  gameRunning = true;
  gameStarted = false;
  let step = 'เริ่มต้น';
  try {
    fs.mkdirSync(path.dirname(logFile()), { recursive: true });
    logBuf = ''; fs.writeFileSync(logFile(), '');
    log('launcher', app.getVersion(), os.platform(), os.release());

    // ชุดมอดของผู้เล่นเอง (เล่นเซิร์ฟอื่น): ไม่แตะแพ็ก Comet MC เลย
    const own = profs().active();
    if (own) { await launchProfile(own, (t) => { step = t; }); return { ok: true }; }

    step = 'บัญชี Discord';
    {
      const { manifest: m0 } = await loadManifest();
      const dcfg = discord.configOf(m0);
      if (dcfg && dcfg.required) {
        stage('กำลังตรวจสอบบัญชี Discord...', 1);
        const st = await discordStatus({ fresh: true, manifest: m0 });
        if (!st.ok) throw new Error(st.reason || 'เข้าสู่ระบบด้วย Discord ก่อนเล่น');
        log('discord ok', st.user && st.user.id);
      }
    }

    step = 'บัญชี Microsoft';
    stage('กำลังยืนยันบัญชี Microsoft...', 2);
    const authorization = await getLaunchAuth();

    step = 'ไวท์ลิสต์';
    {
      const { manifest: mw } = await loadManifest();
      const wl = mw && mw.whitelist;
      if (wl && wl.enabled && Array.isArray(wl.players)) {
        const id = String(authorization.uuid || '').replace(/-/g, '').toLowerCase();
        const ok = wl.players.some(p => p && String(p.uuid || '').replace(/-/g, '').toLowerCase() === id);
        if (!ok) throw new Error(`บัญชี Minecraft "${authorization.name}" ยังไม่อยู่ในไวท์ลิสต์ของเซิร์ฟ — ส่งชื่อนี้ให้แอดมินเพิ่มก่อน แล้วค่อยกดเข้าเล่นอีกครั้ง`);
        log('whitelist ok', authorization.name);
      }
    }

    step = 'ตรวจแพ็กมอด';
    stage('กำลังตรวจสอบแพ็กมอดจากเซิร์ฟเวอร์...', 5);
    const { manifest } = await loadManifest();
    if (manifest.minLauncher && newerThan(manifest.minLauncher, app.getVersion())) {
      if (updateReady) throw new Error(`แพ็กนี้ต้องใช้รันเชอร์ v${manifest.minLauncher} ขึ้นไป กดปุ่ม "รีสตาร์ตเพื่ออัปเดต" ด้านบนก่อน`);
      throw new Error(`แพ็กนี้ต้องใช้รันเชอร์ v${manifest.minLauncher} ขึ้นไป รอรันเชอร์อัปเดตตัวเองสักครู่ หรือดาวน์โหลดใหม่ที่ https://github.com/${REPO}/releases/latest`);
    }
    const mods = await resolveMods(manifest);
    const broken = mods.filter(m => m.enabled && m.error);
    if (broken.length) throw new Error(`หาไฟล์มอดไม่เจอ: ${broken.map(m => m.name).join(', ')}`);
    const mc = manifest.minecraft || '1.20.1';

    try { if (skinsApi) await skinsApi.exportMenuSkin(); } catch (e) { log('menu skin', String(e)); }

    step = 'Java';
    const javaPath = await ensureJava(dataDir(), (t, f) => stage(t, 8 + (f || 0) * 12), (...a) => log('[java]', ...a));
    log('java path', javaPath);
    step = 'ติดตั้งเกม';
    const loader = manifest.loader || 'forge';
    let lastInstallPct = 22;
    const versionId = await installGame({
      root: gameRoot(), mc, loader, loaderVersion: manifest.loaderVersion || 'recommended', javaPath,
      onStage: (t, f) => { if (f !== null && f !== undefined) lastInstallPct = 22 + f * 50; stage(t, lastInstallPct); }
    });
    log('version', versionId);
    step = 'โหลดมอด';
    await syncMods(mods, (t, f) => stage(t, 74 + f * 16));
    step = 'ไฟล์ตั้งค่า';
    try {
      await syncOverrides(gameRoot(), REPO, (t, f) => stage(t, 90 + (f || 0) * 3), (...a) => log('[overrides]', ...a));
    } catch (e) { log('overrides failed (ใช้ไฟล์เดิม)', describeError(e)); }

    // เขียนไฟล์ IP เซิร์ฟให้เมนู DAOHANG ในเกม (ถอดรหัสจาก manifest ตอนเปิด ไม่เก็บ IP เป็นข้อความธรรมดาในรีโป)
    const resolvedSrv = obf.resolveServer(manifest.server);
    if (resolvedSrv && resolvedSrv.host) {
      try {
        const cfgDir = path.join(gameRoot(), 'config');
        fs.mkdirSync(cfgDir, { recursive: true });
        fs.writeFileSync(path.join(cfgDir, 'daohangmenu-server.txt'),
          `# สร้างโดย Comet Launcher ตอนเปิดเกม\n${resolvedSrv.host}:${resolvedSrv.port}\n`, 'utf8');
      } catch (e) { log('write server file failed', String(e)); }
    }
    try { await prepareGraphics(javaPath); } catch (e) { log('graphics failed', String((e && e.stack) || e)); }
    step = 'เปิดเกม';

    // มอดที่ล็อกไว้: เตรียมส่งกุญแจให้ comet-guard ในเกม
    let keyServer = null;
    const gameEnv = {};
    if (mods.some(m => m.enabled && !m.error && m.protected)) {
      const key = vault.loadKey();
      if (!key) throw new Error('รันเชอร์ตัวนี้เปิดมอดที่ล็อกไว้ไม่ได้ ดาวน์โหลดรันเชอร์ตัวล่าสุดแล้วลองใหม่');
      keyServer = await startKeyServer(key);
      Object.assign(gameEnv, keyServer.env, { COMET_VAULT: vaultDir() });
    }

    const s = getSettings();
    const srv = resolvedSrv;
    const mcAuth = {
      accessToken: authorization.access_token,
      uuid: authorization.uuid,
      name: authorization.name
    };
    stage('กำลังเปิด Minecraft...', 94);
    await runGame({
      root: gameRoot(), versionId, javaPath, auth: mcAuth, ramGb: perf.effectiveRam(s.ram, totalRamGb(), mods.filter(m => m.enabled && !m.error).length),
      minGb: perf.START_GB, jvmArgs: perf.jvmArgs(await weakPc()),
      window: { fullscreen: s.fullscreen, width: s.width, height: s.height },
      server: s.autoJoin && srv && srv.host ? srv : null,
      env: gameEnv
    }, keyServer, 17);

    stage('กำลังเปิด Minecraft...', 96);
    return { ok: true };
  } catch (e) {
    gameRunning = false;
    log('launch error', step, describeError(e), String(e && e.stack));
    if (e && e.needLogin) return { ok: false, needLogin: true, message: 'กรุณาเข้าสู่ระบบ Microsoft ก่อนเล่น' };
    const raw = String((e && e.message) || e);
    const hint = /comment length|central directory|zip|unexpected end/i.test(raw) ? ' (ไฟล์โหลดไม่ครบ กดเข้าเล่นอีกครั้ง หรือกด "ซ่อมไฟล์เกม" ในหน้าตั้งค่า)' : '';
    return { ok: false, message: `[${step}] ${raw}${hint}` };
  }
}

// ---------- ชุดมอด ----------
const profileState = async () => {
  const st = profs(), { active, list } = st.read();
  return { ok: true, active, list: list.map(({ warn, ...p }) => p), mods: active === profiles.COMET ? [] : await st.mods(active) };
};
const profileIpc = (name, fn) => ipcMain.handle(name, async (_e, ...args) => {
  try { const extra = await fn(...args); return { ...(await profileState()), ...(extra || {}) }; }
  catch (e) { log(name, 'failed', String((e && e.stack) || e)); return { ok: false, message: String((e && e.message) || e) }; }
});
const notPlaying = () => { if (gameRunning) throw new Error('ปิดเกมก่อนค่อยแก้ชุดมอด'); };
let releases = null;
profileIpc('prof:state', () => {});
profileIpc('prof:versions', async () => ({ versions: releases || (releases = await listReleases()) }));
profileIpc('prof:select', (id) => { notPlaying(); profs().setActive(id); });
profileIpc('prof:create', (input) => { notPlaying(); profs().create(input); });
profileIpc('prof:edit', (id, input) => { notPlaying(); profs().edit(id, input); });
profileIpc('prof:remove', async (id) => {
  notPlaying();
  const dir = profs().dirOf(profs().get(id).id);
  if (fs.existsSync(dir)) await shell.trashItem(dir); // ลงถังขยะ กู้คืนได้
  profs().forget(id);
});
profileIpc('prof:add', async (id, paths) => {
  notPlaying();
  return profs().add(id, (Array.isArray(paths) ? paths : []).filter(p => typeof p === 'string' && path.isAbsolute(p)));
});
profileIpc('prof:pick', async (id) => {
  notPlaying();
  const r = await dialog.showOpenDialog(win, { title: 'เลือกไฟล์มอด', properties: ['openFile', 'multiSelections'], filters: [{ name: 'มอด (.jar, .zip)', extensions: ['jar', 'zip'] }] });
  return r.canceled ? { added: [], bad: [] } : profs().add(id, r.filePaths);
});
profileIpc('prof:toggle', async (id, file, on) => { notPlaying(); await profs().toggle(id, file, !!on); });
profileIpc('prof:deleteMod', async (id, file) => { notPlaying(); const f = profs().fileOf(id, file); if (f) await shell.trashItem(f); });
profileIpc('prof:folder', async (id) => { const d = profs().modsOf(profs().get(id).id); await fsp.mkdir(d, { recursive: true }); await shell.openPath(d); });

// ---------- IPC ----------
ipcMain.handle('pack:load', async () => {
  try {
    const { manifest, source } = await loadManifest();
    const mods = await resolveMods(manifest);
    return {
      ok: true, source,
      pack: {
        name: manifest.pack || 'Comet Official Pack', version: manifest.version || '', minecraft: manifest.minecraft || '1.20.1',
        loader: manifest.loader || 'forge', server: manifest.server ? { name: (obf.resolveServer(manifest.server) || {}).name || manifest.server.name || 'Comet MC' } : null, news: manifest.news || '',
        memberPage: /^https:\/\//.test(manifest.memberPage || '') ? manifest.memberPage : '',
        discord: /^https:\/\//.test(manifest.discord || '') ? manifest.discord : '',
        discordAuth: discord.configOf(manifest) ? { required: discord.configOf(manifest).required } : null
      },
      mods
    };
  } catch (e) {
    return { ok: false, message: String(e.message || e) };
  }
});
// รีเฟรช: ดึงรายการมอดล่าสุดจากเซิร์ฟ แล้วโหลดเฉพาะมอดที่เพิ่ม/เปลี่ยน + ลบมอดที่แอดมินเอาออก (ไม่ต้องเปิดเกม ไม่ลบของเดิมทั้งหมด)
let refreshing = false;
ipcMain.handle('pack:refresh', async () => {
  if (gameRunning) return { ok: false, message: 'ปิดเกมก่อนค่อยรีเฟรช' };
  if (refreshing) return { ok: false, message: 'กำลังรีเฟรชอยู่' };
  refreshing = true;
  try {
    const prev = (readJson(path.join(dataDir(), 'manifest-cache.json'), null) || {}).version || '';
    stage('กำลังเช็กมอดใหม่จากเซิร์ฟเวอร์...', 3);
    const { manifest, source } = await loadManifest();
    if (source !== 'online') throw new Error('ต่อเซิร์ฟเวอร์ไม่ได้ ตรวจอินเทอร์เน็ตแล้วลองใหม่');
    const mods = await resolveMods(manifest);
    const broken = mods.filter(m => m.enabled && m.error).map(m => m.name);
    const before = new Set((await fsp.readdir(modsDir()).catch(() => [])).filter(f => /\.jar$/i.test(f)));
    const { skipped, downloaded } = await syncMods(mods, (t, f) => stage(t, 8 + f * 90));
    const after = new Set((await fsp.readdir(modsDir()).catch(() => [])).filter(f => /\.jar$/i.test(f)));
    const removed = [...before].filter(f => !after.has(f)).length;
    stage(downloaded || removed ? 'รีเฟรชเสร็จ อัปเดตมอดล่าสุดแล้ว' : 'มอดล่าสุดอยู่แล้ว', 100);
    log('refresh done', prev, '->', manifest.version, 'downloaded', downloaded, 'removed', removed);
    return { ok: true, version: manifest.version || '', prev, downloaded, removed, broken, skipped };
  } catch (e) {
    log('refresh error', String((e && e.stack) || e));
    return { ok: false, message: String((e && e.message) || e) };
  } finally {
    refreshing = false;
  }
});
const skinsApi = skins.register(ipcMain, { gameRoot, dataDir, authStatus, log, isBusy: () => gameRunning });
ipcMain.handle('settings:get', () => ({ settings: getSettings(), maxRam: totalRamGb() }));
ipcMain.handle('gfx:state', gfxState);
ipcMain.handle('settings:save', (_e, patch) => saveSettings(patch || {}));
ipcMain.handle('mods:setOptional', (_e, key, on) => {
  const s = getSettings();
  s.optional = { ...s.optional, [key]: !!on };
  return saveSettings({ optional: s.optional });
});
ipcMain.handle('auth:status', () => authStatus());
ipcMain.handle('auth:login', async () => {
  try { return { ok: true, ...(await login()) }; } catch (e) { log('login error', String(e && (e.message || e))); return { ok: false, message: friendlyAuthError(e) }; }
});
ipcMain.handle('auth:logout', () => { fs.rmSync(authFile(), { force: true }); return authStatus(); });
ipcMain.handle('game:launch', () => launchGame());
// รีเซ็ตมอด (เร็ว): ล้างเฉพาะมอด + แคช แล้วโหลดมอดใหม่ ไม่แตะ Java/Forge
ipcMain.handle('game:reset', async () => {
  if (gameRunning) return { ok: false, message: 'ปิดเกมก่อน' };
  await fsp.rm(modsDir(), { recursive: true, force: true });
  await fsp.rm(vaultDir(), { recursive: true, force: true });
  await fsp.rm(path.join(dataDir(), 'resolved-cache.json'), { force: true });
  await fsp.rm(path.join(dataDir(), 'manifest-cache.json'), { force: true });
  log('reset mods (kept java + forge)');
  return { ok: true };
});
ipcMain.handle('game:repair', async () => {
  if (gameRunning) return { ok: false, message: 'ปิดเกมก่อน' };
  await fsp.rm(modsDir(), { recursive: true, force: true });
  await fsp.rm(vaultDir(), { recursive: true, force: true });
  await fsp.rm(path.join(dataDir(), 'resolved-cache.json'), { force: true });
  await fsp.rm(path.join(dataDir(), 'manifest-cache.json'), { force: true });
  await fsp.rm(path.join(dataDir(), 'runtime'), { recursive: true, force: true });
  const versionsDir = path.join(gameRoot(), 'versions');
  if (fs.existsSync(versionsDir)) {
    for (const d of fs.readdirSync(versionsDir)) await fsp.rm(path.join(versionsDir, d, '.comet-ready'), { force: true });
  }
  return { ok: true };
});
ipcMain.handle('open:gameFolder', async () => { await fsp.mkdir(gameRoot(), { recursive: true }); return shell.openPath(gameRoot()); });
ipcMain.handle('open:logs', async () => { if (!fs.existsSync(logFile())) log('no launches yet'); flushLog(); return shell.openPath(logFile()); });
ipcMain.handle('open:external', (_e, url) => {
  if (typeof url === 'string' && url.startsWith(RESCUE)) { // หน้าเว็บศูนย์ซ่อมยังไม่เปิดหรือล่ม: พาไปหน้า GitHub แทน
    return fetch(RESCUE, { method: 'HEAD', signal: AbortSignal.timeout(8000) }).then(r => r.ok, () => false).then(ok => shell.openExternal(ok ? url : `https://github.com/${REPO}#readme`));
  }
  if (typeof url === 'string' && /^https:\/\//.test(url)) return shell.openExternal(url);
  return null;
});
// ---------- ระบบแอดมิน (แก้แพ็กบน GitHub จากในรันเชอร์) ----------
const adminFile = () => path.join(dataDir(), 'admin.json');
const getAdminToken = () => {
  const a = readJson(adminFile(), null);
  try { return a && a.token ? decryptStr(a.token) : null; } catch { return null; }
};

async function gh(method, url, body, token = getAdminToken()) {
  if (!token) throw new Error('ยังไม่ได้เชื่อมต่อ GitHub แอดมิน');
  const res = await fetch(`https://api.github.com${url}`, {
    method,
    headers: {
      'User-Agent': UA, Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28',
      Authorization: `Bearer ${token}`, ...(body ? { 'Content-Type': 'application/json' } : {})
    },
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(120000)
  });
  const text = await res.text();
  let data = null;
  try { data = text ? JSON.parse(text) : null; } catch {}
  if (!res.ok) {
    const e = new Error((data && data.message) || `GitHub HTTP ${res.status}`);
    e.status = res.status;
    throw e;
  }
  return data;
}

const isModPath = (p) => typeof p === 'string' && /^modpack\/mods\/(optional\/|disabled\/)?[^/]+\.jar$/i.test(p);
const modPathFor = (fileName, required, disabled = false) => {
  const name = safeJarName(fileName);
  if (!name) throw new Error(`ชื่อไฟล์ไม่ถูกต้อง: ${fileName}`);
  if (disabled) return `modpack/mods/disabled/${name}`; // ปิดไว้: เก็บไฟล์ไว้ แต่ผู้เล่นไม่โหลด
  return `modpack/mods/${required ? '' : 'optional/'}${name}`;
};

const MOD_RELEASE_TAG = 'modpack-files';
const MAX_MOD_BYTES = 500 * 1024 * 1024;

async function adminLoad() {
  const listDir = async (dir) => {
    try { return await gh('GET', `/repos/${REPO}/contents/${dir}?ref=main`); }
    catch (e) { if (e.status === 404) return []; throw e; }
  };
  const root = await listDir('modpack/mods');
  const opt = root.some(i => i.type === 'dir' && i.name === 'optional') ? await listDir('modpack/mods/optional') : [];
  const off = root.some(i => i.type === 'dir' && i.name === 'disabled') ? await listDir('modpack/mods/disabled') : [];
  let manifest = readJson(BUNDLED_MANIFEST, {});
  try {
    const f = await gh('GET', `/repos/${REPO}/contents/modpack/manifest.json?ref=main`);
    manifest = JSON.parse(Buffer.from(f.content, 'base64').toString('utf8'));
  } catch (e) { log('admin manifest read failed', String(e)); }
  const mods = [
    ...root.filter(i => i.type === 'file' && /\.jar$/i.test(i.name)).map(i => ({ source: 'repo', path: i.path, fileName: i.name, sha: i.sha, size: i.size, required: true })),
    ...opt.filter(i => i.type === 'file' && /\.jar$/i.test(i.name)).map(i => ({ source: 'repo', path: i.path, fileName: i.name, sha: i.sha, size: i.size, required: false })),
    ...off.filter(i => i.type === 'file' && /\.jar$/i.test(i.name)).map(i => ({ source: 'repo', path: i.path, fileName: i.name, sha: i.sha, size: i.size, required: true, disabled: true })),
    // มอดที่เก็บไว้ในหน้า Releases (ไฟล์ใหญ่ได้)
    ...(Array.isArray(manifest.mods) ? manifest.mods : []).filter(m => m && m.url && m.fileName).map(m => ({
      source: 'release', fileName: m.fileName, url: m.url, sha1: m.sha1 || null, size: m.size || 0,
      assetId: m.assetId || null, required: m.required !== false, name: m.name || '', disabled: !!m.disabled
    })),
    // มอดที่ล็อกไว้ (เข้ารหัส)
    ...(Array.isArray(manifest.vault) ? manifest.vault : []).filter(m => m && m.url && m.fileName).map(m => ({
      source: 'vault', fileName: m.fileName, url: m.url, sha1: m.sha1 || null, size: m.size || 0,
      assetId: m.assetId || null, required: m.required !== false, name: m.name || '', disabled: !!m.disabled
    }))
  ];
  // มอด CurseForge: หาชื่อไฟล์ (ใช้ cache เดียวกับฝั่งผู้เล่น)
  const cacheFile = path.join(dataDir(), 'resolved-cache.json');
  const cache = readJson(cacheFile, {});
  const cfEntries = (Array.isArray(manifest.mods) ? manifest.mods : []).filter(m => m && m.curseforge && m.curseforge.projectID && m.curseforge.fileID);
  const cfMods = await mapLimit(cfEntries, 8, async (m) => {
    const key = `cf:${m.curseforge.projectID}:${m.curseforge.fileID}`;
    let fileName = cache[key] && cache[key].fileName;
    if (!fileName) {
      try {
        const r = await resolveCurseForge(m.curseforge.projectID, m.curseforge.fileID);
        cache[key] = { ...r, sha1: null, size: 0, version: '' };
        fileName = r.fileName;
      } catch (e) { fileName = `CurseForge ${m.curseforge.projectID}`; }
    }
    return { source: 'curseforge', projectID: m.curseforge.projectID, fileID: m.curseforge.fileID, fileName, size: 0, required: m.required !== false, name: m.name || '', disabled: !!m.disabled };
  });
  writeJson(cacheFile, cache);
  // แอดมินเท่านั้น: ถอดรหัส IP เพื่อให้แก้ในฟอร์มได้ (ไม่ถูกส่งให้ผู้เล่นทั่วไป)
  if (manifest.server && manifest.server.enc) {
    const r = obf.resolveServer(manifest.server);
    if (r && r.host) manifest = { ...manifest, server: { name: r.name, host: r.host, port: r.port } };
  }
  return { mods: [...mods, ...cfMods], manifest };
}

async function ensureModRelease() {
  try {
    return await gh('GET', `/repos/${REPO}/releases/tags/${MOD_RELEASE_TAG}`);
  } catch (e) {
    if (e.status !== 404) throw e;
  }
  return gh('POST', `/repos/${REPO}/releases`, {
    tag_name: MOD_RELEASE_TAG, target_commitish: 'main', name: 'Modpack files (ที่เก็บไฟล์มอด ห้ามลบ)',
    body: 'ไฟล์มอดของแพ็ก Comet ที่แอดมินอัปโหลดผ่านรันเชอร์ รันเชอร์ของผู้เล่นโหลดไฟล์จากที่นี่ ห้ามลบ release นี้',
    prerelease: true, make_latest: 'false'
  });
}

async function uploadModAsset(release, fileName, buf) {
  const token = getAdminToken();
  const assetName = `${Date.now().toString(36)}-${fileName}`.replace(/[^A-Za-z0-9._+-]/g, '_');
  const url = `https://uploads.github.com/repos/${REPO}/releases/${release.id}/assets?name=${encodeURIComponent(assetName)}&label=${encodeURIComponent(fileName)}`;
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'User-Agent': UA, Accept: 'application/vnd.github+json', Authorization: `Bearer ${token}`, 'Content-Type': 'application/java-archive', 'Content-Length': String(buf.length) },
    body: buf,
    signal: AbortSignal.timeout(30 * 60 * 1000)
  });
  const text = await res.text();
  let data = null;
  try { data = JSON.parse(text); } catch {}
  if (!res.ok) {
    const e = new Error((data && data.message) || `อัปโหลด ${fileName} ไม่สำเร็จ (HTTP ${res.status})`);
    e.status = res.status;
    throw e;
  }
  return data;
}

// อัปโหลดมอดใหม่ไปที่ Releases แล้วรวมการเปลี่ยนแปลงอื่นเป็น commit เดียว
async function adminPublish({ adds = [], deletes = [], moves = [], releaseDeletes = [], manifest, baseVersion }) {
  if (!manifest || typeof manifest !== 'object') throw new Error('ข้อมูลแพ็กไม่ครบ');
  // กันเผยแพร่ทับงานที่คนอื่น (หรือหน้าต่างอื่น) เพิ่งเผยแพร่ไป
  if (baseVersion !== undefined) {
    try {
      const f = await gh('GET', `/repos/${REPO}/contents/modpack/manifest.json?ref=main`);
      const live = JSON.parse(Buffer.from(f.content, 'base64').toString('utf8'));
      if (String(live.version || '') !== String(baseVersion || '')) {
        return { ok: false, conflict: true, message: `แพ็กถูกแก้ไปแล้วเป็น v${live.version} ระหว่างที่เปิดหน้านี้อยู่ — กดโหลดข้อมูลแพ็กใหม่ (หรือเปิดแท็บแอดมินใหม่) แล้วทำรายการอีกครั้ง` };
      }
    } catch (e) { log('admin publish version check failed', String(e)); }
  }
  manifest = { ...manifest, mods: Array.isArray(manifest.mods) ? [...manifest.mods] : [], vault: Array.isArray(manifest.vault) ? [...manifest.vault] : [] };
  const changes = [];
  const vaultKey = vault.loadKey();

  // กันมอดผิดเวอร์ชัน/ผิดตัวโหลด (เช่นมอด 1.19.2 หรือ Fabric) ทำเกมทุกคนเปิดไม่ได้
  const mcVer = manifest.minecraft || '1.20.1';
  const loaderName = manifest.loader || 'forge';
  const bad = [];
  for (const a of adds) {
    const fn = safeJarName(a.fileName);
    if (!fn || !a.data) continue;
    const problem = checkModJar(Buffer.from(new Uint8Array(a.data)), mcVer, loaderName);
    if (problem) bad.push(`• ${fn}: ${problem}`);
  }
  if (bad.length) {
    return { ok: false, message: `ยังไม่ได้เผยแพร่ — มอดบางไฟล์ใช้กับแพ็กนี้ไม่ได้ (Minecraft ${mcVer} ${loaderName}):\n${bad.join('\n')}\nลบไฟล์พวกนี้ออกจากรายการ แล้วกดเผยแพร่อีกครั้ง` };
  }

  if (adds.length) {
    const release = await ensureModRelease();
    for (let i = 0; i < adds.length; i++) {
      const a = adds[i];
      const fileName = safeJarName(a.fileName);
      if (!fileName) throw new Error(`ชื่อไฟล์ไม่ถูกต้อง: ${a.fileName}`);
      const buf = Buffer.from(new Uint8Array(a.data));
      if (buf.length > MAX_MOD_BYTES) throw new Error(`${fileName} ใหญ่เกิน 500 MB`);
      send('admin:progress', { text: `กำลังอัปโหลด ${fileName} (${i + 1}/${adds.length}, ${Math.round(buf.length / 1048576 * 10) / 10} MB)...` });
      // ล็อกมอด: เข้ารหัสก่อนอัปโหลด (ยกเว้นมอดระบบที่ Forge ต้องเห็นไฟล์จริง)
      const reason = vaultKey && manifest.guard && manifest.guard.url ? vault.plainReason(buf) : 'ไม่มีระบบล็อก';
      const lock = !reason;
      const body = lock ? vault.encrypt(vaultKey, buf) : buf;
      const asset = await uploadModAsset(release, lock ? `${fileName}.cmx` : fileName, body);
      const entry = {
        name: prettyName(fileName), fileName, url: asset.browser_download_url,
        sha1: crypto.createHash('sha1').update(body).digest('hex'), size: body.length, assetId: asset.id,
        required: !!a.required, category: a.required ? 'มอดบังคับ' : 'มอดเสริม'
      };
      (lock ? manifest.vault : manifest.mods).push(entry);
      if (!lock) log('publish without lock', fileName, reason);
      changes.push(`+ ${fileName}${lock ? ' (ล็อก)' : ''}`);
    }
  }

  const ref = await gh('GET', `/repos/${REPO}/git/ref/heads/main`);
  const baseSha = ref.object.sha;
  const baseCommit = await gh('GET', `/repos/${REPO}/git/commits/${baseSha}`);
  const tree = [];
  for (const m of moves) {
    if (!isModPath(m.from) || !m.sha) continue;
    const to = modPathFor(path.posix.basename(m.from), m.required, !!m.disabled);
    if (to === m.from) continue;
    tree.push({ path: to, mode: '100644', type: 'blob', sha: m.sha });
    tree.push({ path: m.from, mode: '100644', type: 'blob', sha: null });
    changes.push(`~ ${path.posix.basename(m.from)} → ${m.disabled ? 'ปิดไว้' : m.required ? 'บังคับ' : 'เสริม'}`);
  }
  for (const p of deletes) {
    if (!isModPath(p)) continue;
    tree.push({ path: p, mode: '100644', type: 'blob', sha: null });
    changes.push(`- ${path.posix.basename(p)}`);
  }
  if (releaseDeletes.length) changes.push(`- ${releaseDeletes.length} ไฟล์ใน Releases`);
  if (!manifest.vault.length) delete manifest.vault;
  // ซ่อน IP เซิร์ฟ: เก็บแบบเข้ารหัสใน manifest สาธารณะ (เฉพาะเมื่อ build มีกุญแจจาก COMET_MOD_SECRET)
  if (manifest.server && (manifest.server.host || manifest.server.enc)) {
    const r = obf.resolveServer(manifest.server);
    if (r && r.host && obf.hasKey()) {
      manifest.server = { name: r.name || 'Comet MC', enc: obf.encServer(`${r.host}:${r.port}`) };
    } else if (r && r.host) {
      manifest.server = { name: r.name || 'Comet MC', host: r.host, port: r.port }; // ยังไม่มีกุญแจ: เก็บแบบเดิม
    }
  }
  tree.push({ path: 'modpack/manifest.json', mode: '100644', type: 'blob', content: `${JSON.stringify(manifest, null, 2)}\n` });

  send('admin:progress', { text: 'กำลังเผยแพร่อัปเดต...' });
  const newTree = await gh('POST', `/repos/${REPO}/git/trees`, { base_tree: baseCommit.tree.sha, tree });
  const commit = await gh('POST', `/repos/${REPO}/git/commits`, {
    message: `อัปเดตแพ็กมอด v${manifest.version || ''}\n\n${changes.join('\n')}`.trim(),
    tree: newTree.sha, parents: [baseSha]
  });
  await gh('PATCH', `/repos/${REPO}/git/refs/heads/main`, { sha: commit.sha });

  // ลบไฟล์เก่าใน Releases หลังเผยแพร่สำเร็จ (ผู้เล่นที่กำลังโหลดอยู่จะไม่สะดุด)
  for (const id of releaseDeletes) {
    if (!Number.isFinite(Number(id))) continue;
    try { await gh('DELETE', `/repos/${REPO}/releases/assets/${Number(id)}`); }
    catch (e) { log('asset delete failed', id, String(e)); }
  }
  return { ok: true, commitUrl: commit.html_url || `https://github.com/${REPO}/commit/${commit.sha}` };
}

function friendlyGhError(e) {
  if (e.status === 401) return 'โทเคนไม่ถูกต้องหรือหมดอายุ สร้างโทเคนใหม่แล้วเชื่อมต่ออีกครั้ง';
  if (e.status === 403 || e.status === 404) return 'โทเคนนี้ไม่มีสิทธิ์แก้ไข repo comet-launcher (ต้องตั้ง Contents: Read and write)';
  if (e.status === 409) return 'มีคนแก้แพ็กพร้อมกัน กดโหลดใหม่แล้วลองอีกครั้ง';
  return String(e.message || e);
}

ipcMain.handle('admin:status', () => {
  const a = readJson(adminFile(), null);
  return a && a.token ? { loggedIn: true, login: a.login } : { loggedIn: false };
});
ipcMain.handle('admin:login', async (_e, token) => {
  token = String(token || '').trim();
  if (!token) return { ok: false, message: 'ใส่โทเคนก่อน' };
  try {
    const repo = await gh('GET', `/repos/${REPO}`, null, token);
    if (!repo.permissions || !repo.permissions.push) return { ok: false, message: 'โทเคนนี้ไม่มีสิทธิ์เขียน repo comet-launcher' };
    let login = REPO.split('/')[0];
    try { login = (await gh('GET', '/user', null, token)).login || login; } catch {}
    writeJson(adminFile(), { token: encryptStr(token), login });
    return { ok: true, login };
  } catch (e) {
    return { ok: false, message: friendlyGhError(e) };
  }
});
// แตกไฟล์ .zip ที่แอดมินลากมา แล้วคืนไฟล์ .jar ข้างใน (รวมในโฟลเดอร์ย่อย)
ipcMain.handle('admin:unzip', async (_e, name, data) => {
  const tmp = await fsp.mkdtemp(path.join(os.tmpdir(), 'comet-zip-'));
  const zipPath = path.join(tmp, 'in.zip');
  const out = path.join(tmp, 'out');
  try {
    await fsp.writeFile(zipPath, Buffer.from(new Uint8Array(data)));
    await require('extract-zip')(zipPath, { dir: out });
    const found = [];
    const walk = async (dir) => {
      for (const ent of await fsp.readdir(dir, { withFileTypes: true })) {
        const p = path.join(dir, ent.name);
        if (ent.isDirectory()) { if (ent.name !== '__MACOSX') await walk(p); }
        else if (/\.jar$/i.test(ent.name) && !ent.name.startsWith('._')) found.push(p);
      }
    };
    await walk(out);
    const jars = [];
    for (const p of found) {
      const buf = await fsp.readFile(p);
      jars.push({ fileName: path.basename(p), size: buf.length, data: buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength) });
    }
    const isCurseForgePack = !jars.length && fs.existsSync(path.join(out, 'manifest.json'));
    return { ok: true, jars, isCurseForgePack };
  } catch (e) {
    log('unzip failed', name, String(e));
    return { ok: false, message: `แตกไฟล์ ${name} ไม่สำเร็จ (ไฟล์อาจเสียหรือไม่ใช่ zip)` };
  } finally {
    await fsp.rm(tmp, { recursive: true, force: true }).catch(() => {});
  }
});
ipcMain.handle('admin:logout', () => { fs.rmSync(adminFile(), { force: true }); return { loggedIn: false }; });
ipcMain.handle('admin:lookupPlayer', async (_e, name) => {
  const n = String(name || '').trim();
  if (!/^[A-Za-z0-9_]{3,16}$/.test(n)) return { ok: false, message: 'ชื่อ Minecraft ต้องเป็น a-z, 0-9, _ ยาว 3–16 ตัว' };
  try {
    const r = await fetch(`https://api.mojang.com/users/profiles/minecraft/${encodeURIComponent(n)}`, { signal: AbortSignal.timeout(10000) });
    if (r.status === 404 || r.status === 204) return { ok: false, message: `ไม่พบบัญชี Minecraft แท้ชื่อ "${n}"` };
    if (!r.ok) return { ok: false, message: `ตรวจชื่อไม่ได้ (HTTP ${r.status}) ลองใหม่อีกครั้ง` };
    const j = await r.json();
    if (!j || !/^[0-9a-f]{32}$/i.test(j.id || '')) return { ok: false, message: `ไม่พบบัญชี Minecraft แท้ชื่อ "${n}"` };
    return { ok: true, name: j.name, uuid: j.id.toLowerCase() };
  } catch (e) { return { ok: false, message: `ตรวจชื่อไม่ได้: ${String((e && e.message) || e)}` }; }
});
ipcMain.handle('admin:load', async () => {
  try { return { ok: true, ...(await adminLoad()) }; } catch (e) { return { ok: false, message: friendlyGhError(e) }; }
});
ipcMain.handle('admin:publish', async (_e, payload) => {
  try { return await adminPublish(payload || {}); } catch (e) { log('admin publish error', String(e && (e.stack || e))); return { ok: false, message: friendlyGhError(e) }; }
});

// ---------- อัปเดตรันเชอร์อัตโนมัติ (จาก GitHub Releases) ----------
let autoUpdater = null;
let updateReady = null;
let updaterCheck = null;
function setupUpdater() {
  try { ({ autoUpdater } = require('electron-updater')); } catch (e) { log('updater unavailable', String(e)); return; }
  if (!app.isPackaged) return;
  autoUpdater.autoDownload = true;
  autoUpdater.autoInstallOnAppQuit = true;
  autoUpdater.logger = { info: (m) => log('updater', String(m)), warn: (m) => log('updater warn', String(m)), error: (m) => log('updater error', String(m)), debug: () => {} };
  autoUpdater.on('update-available', (i) => send('app:update', { state: 'downloading', version: i.version, percent: 0 }));
  autoUpdater.on('download-progress', (p) => send('app:update', { state: 'downloading', percent: Math.round(p.percent || 0) }));
  autoUpdater.on('update-downloaded', (i) => { updateReady = i.version; send('app:update', { state: 'ready', version: i.version }); });
  autoUpdater.on('error', (e) => log('updater error', String(e && e.message || e)));
  const check = () => autoUpdater.checkForUpdates().catch((e) => log('update check failed', String(e && e.message || e)));
  updaterCheck = check;
  setTimeout(check, 4000);
  setInterval(check, 5 * 60 * 1000);
}
ipcMain.handle('app:updateState', () => (updateReady ? { state: 'ready', version: updateReady } : null));
ipcMain.handle('app:installUpdate', () => {
  if (!updateReady || !autoUpdater) return { ok: false, message: 'ยังไม่มีอัปเดต' };
  if (gameRunning) return { ok: false, message: 'ปิดเกมก่อน แล้วค่อยกดอัปเดต' };
  setImmediate(() => autoUpdater.quitAndInstall(true, true));
  return { ok: true };
});

ipcMain.handle('app:info', () => ({
  tokenUrl: 'https://github.com/settings/personal-access-tokens/new',
  version: app.getVersion(), dataDir: dataDir(), repo: REPO,
  uploadUrl: `https://github.com/${REPO}/upload/main/modpack/mods`,
  uploadOptionalUrl: `https://github.com/${REPO}/upload/main/modpack/mods/optional`,
  modsFolderUrl: `https://github.com/${REPO}/tree/main/modpack/mods`
}));

// ---------- หน้าต่าง ----------
function createWindow() {
  win = new BrowserWindow({
    width: 1180, height: 740, minWidth: 900, minHeight: 620,
    backgroundColor: '#05070E', title: 'Comet Launcher', autoHideMenuBar: true, show: false,
    icon: path.join(__dirname, '..', 'build', 'icon.png'),
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, nodeIntegration: false, sandbox: true, spellcheck: false }
  });
  win.once('ready-to-show', () => win.show()); // โชว์ตอนวาดเสร็จแล้ว ไม่กระพริบจอดำ/ขาว
  page();
  win.webContents.on('will-navigate', (e) => e.preventDefault());
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https:\/\//.test(url)) shell.openExternal(url);
    return { action: 'deny' };
  });
}

// กันโปรแกรมค้าง/เด้ง error เมื่อไลบรารีดาวน์โหลดพังกลางทาง
function onFatal(kind, e) {
  log(kind, describeError(e), String(e && e.stack)); flushLog();
  if (gameRunning && !gameStarted) {
    gameRunning = false;
    send('launch:failed', { message: `[ดาวน์โหลด] ${String((e && e.message) || e)} (กดเข้าเล่นอีกครั้งเพื่อโหลดต่อ)` });
  }
}
process.on('uncaughtException', (e) => onFatal('uncaughtException', e));
process.on('unhandledRejection', (e) => onFatal('unhandledRejection', e));

if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on('second-instance', async () => { if (win) { await wake(); win.setSkipTaskbar(false); win.show(); if (win.isMinimized()) win.restore(); win.focus(); } });
  app.whenReady().then(() => {
    Menu.setApplicationMenu(null);
    createWindow();
    setupUpdater();
  });
  app.on('window-all-closed', () => app.quit());
}
