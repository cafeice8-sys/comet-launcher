// Comet Launcher — โปรเซสหลัก (ดาวน์โหลด Java/Fabric/มอด, ล็อกอิน Microsoft, เปิดเกม)
const { app, BrowserWindow, ipcMain, shell, safeStorage, Menu } = require('electron');
const path = require('path');
const fs = require('fs');
const fsp = fs.promises;
const os = require('os');
const crypto = require('crypto');
const { Readable } = require('stream');
const { pipeline } = require('stream/promises');

// ---------- ค่าตั้งต้น ----------
const REPO = 'cafeice8-sys/comet-launcher';
const MANIFEST_URL = `https://raw.githubusercontent.com/${REPO}/main/modpack/manifest.json`;
const BUNDLED_MANIFEST = path.join(__dirname, '..', 'modpack', 'manifest.json');
const UA = `comet-launcher/${app.getVersion()} (github.com/${REPO})`;

const dataDir = () => app.getPath('userData');
const gameRoot = () => path.join(dataDir(), 'minecraft');
const modsDir = () => path.join(gameRoot(), 'mods');
const logFile = () => path.join(dataDir(), 'logs', 'latest-launch.log');

let win = null;
let gameRunning = false;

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
  return { ram: gb >= 16 ? 6 : gb >= 8 ? 4 : 3, fullscreen: false, width: 1280, height: 720, autoJoin: true, optional: {} };
}
const settingsFile = () => path.join(dataDir(), 'settings.json');
function getSettings() {
  return { ...defaultSettings(), ...readJson(settingsFile(), {}) };
}
function saveSettings(patch) {
  const next = { ...getSettings(), ...patch };
  next.ram = Math.min(Math.max(2, Number(next.ram) || 4), totalRamGb());
  writeJson(settingsFile(), next);
  return next;
}

// ---------- บันทึก log ----------
function log(...args) {
  const line = `[${new Date().toISOString()}] ${args.map(a => (typeof a === 'string' ? a : JSON.stringify(a))).join(' ')}\n`;
  try {
    fs.mkdirSync(path.dirname(logFile()), { recursive: true });
    fs.appendFileSync(logFile(), line);
  } catch {}
}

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
  const loader = manifest.loader || 'fabric';
  const cacheFile = path.join(dataDir(), 'resolved-cache.json');
  const cache = readJson(cacheFile, {});
  const settings = getSettings();

  const repoMods = (await listRepoMods(cache)).map(m => ({
    ...m,
    enabled: m.required || settings.optional[m.key] !== false,
    installed: fs.existsSync(path.join(modsDir(), m.fileName))
  }));

  const listed = await Promise.all((manifest.mods || []).map(async (m) => {
    const key = m.modrinth ? `mr:${m.modrinth}${m.versionId ? '@' + m.versionId : ''}` : `url:${m.url}`;
    const base = { key, name: m.name || m.modrinth || 'มอด', category: m.category || 'ระบบเกม', required: m.required !== false };
    let file = null;
    try {
      if (m.modrinth) file = await resolveModrinth(m, mc, loader);
      else if (m.url && /^https:\/\//.test(m.url)) {
        file = { url: m.url, fileName: safeJarName(m.fileName || decodeURIComponent(m.url.split('?')[0].split('/').pop())), sha1: m.sha1 || null, size: m.size || 0, version: m.version || '' };
      } else throw new Error('ไม่มีลิงก์ดาวน์โหลด');
      if (!file.fileName) throw new Error('ชื่อไฟล์ไม่ใช่ .jar');
      cache[key] = file;
    } catch (e) {
      log('resolve failed', key, String(e));
      file = cache[key] || null;
      if (!file) return { ...base, error: String(e.message || e) };
    }
    const enabled = base.required || settings.optional[key] !== false;
    const installed = fs.existsSync(path.join(modsDir(), file.fileName));
    return { ...base, ...file, enabled, installed };
  }));
  writeJson(cacheFile, cache);
  // ถ้าชื่อไฟล์ซ้ำกัน ใช้ไฟล์จากโฟลเดอร์ GitHub ก่อน
  const seen = new Set(repoMods.map(m => m.fileName));
  return [...repoMods, ...listed.filter(m => !m.fileName || !seen.has(m.fileName))];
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
async function fileMatches(file, m) {
  if (!fs.existsSync(file)) return false;
  if (m.sha1) return (await sha1Of(file)) === m.sha1;
  if (m.gitSha) return (await gitShaOf(file)) === m.gitSha;
  return true;
}

async function syncMods(mods, progress) {
  await fsp.mkdir(modsDir(), { recursive: true });
  const wanted = mods.filter(m => m.enabled && !m.error);
  const wantedNames = new Set(wanted.map(m => m.fileName));

  // ลบไฟล์ที่ไม่อยู่ในแพ็กแล้ว (โฟลเดอร์ mods นี้รันเชอร์ดูแลเอง)
  for (const f of await fsp.readdir(modsDir())) {
    if (/\.jar$/i.test(f) && !wantedNames.has(f)) {
      await fsp.rm(path.join(modsDir(), f), { force: true });
      log('removed mod', f);
    }
  }

  for (let i = 0; i < wanted.length; i++) {
    const m = wanted[i];
    const dest = path.join(modsDir(), m.fileName);
    if (await fileMatches(dest, m)) continue;
    progress(`กำลังดาวน์โหลดมอด (${i + 1}/${wanted.length}): ${m.name}`, (i / wanted.length));
    await download(m.url, dest, (got, total) => {
      if (total) progress(`กำลังดาวน์โหลดมอด (${i + 1}/${wanted.length}): ${m.name}`, (i + got / total) / wanted.length);
    });
    if ((m.sha1 || m.gitSha) && !(await fileMatches(dest, m))) {
      await fsp.rm(dest, { force: true });
      throw new Error(`ไฟล์ ${m.fileName} เสีย (hash ไม่ตรง) ลองใหม่อีกครั้ง`);
    }
    log('downloaded mod', m.fileName);
  }
}

// ---------- Java 17 ----------
function findJava(dir) {
  const exe = process.platform === 'win32' ? 'javaw.exe' : 'java';
  if (!fs.existsSync(dir)) return null;
  const direct = path.join(dir, 'bin', exe);
  if (fs.existsSync(direct)) return direct;
  for (const e of fs.readdirSync(dir)) {
    for (const p of [path.join(dir, e, 'bin', exe), path.join(dir, e, 'Contents', 'Home', 'bin', exe)]) {
      if (fs.existsSync(p)) return p;
    }
  }
  return null;
}

async function ensureJava(progress) {
  if (process.platform !== 'win32') return 'java'; // นอก Windows ใช้ Java ที่ติดตั้งในเครื่อง
  const dir = path.join(dataDir(), 'runtime', 'java17');
  const found = findJava(dir);
  if (found) return found;
  const arch = process.arch === 'arm64' ? 'aarch64' : 'x64';
  const url = `https://api.adoptium.net/v3/binary/latest/17/ga/windows/${arch}/jre/hotspot/normal/eclipse?project=jdk`;
  const zip = path.join(dataDir(), 'runtime', 'jre17.zip');
  progress('กำลังดาวน์โหลด Java 17 (ครั้งแรกครั้งเดียว)...', 0);
  await download(url, zip, (got, total) => {
    if (total) progress(`กำลังดาวน์โหลด Java 17 (${Math.round(got / 1048576)}/${Math.round(total / 1048576)} MB)...`, got / total);
  });
  progress('กำลังแตกไฟล์ Java...', 1);
  const extract = require('extract-zip');
  await fsp.rm(dir, { recursive: true, force: true });
  await extract(zip, { dir });
  await fsp.rm(zip, { force: true });
  const java = findJava(dir);
  if (!java) throw new Error('ติดตั้ง Java ไม่สำเร็จ');
  return java;
}

// ---------- Fabric ----------
async function ensureFabric(mc, loaderVersion) {
  const versionsDir = path.join(gameRoot(), 'versions');
  try {
    let loader = loaderVersion;
    if (!loader || loader === 'latest') {
      const list = await fetchJson(`https://meta.fabricmc.net/v2/versions/loader/${encodeURIComponent(mc)}`);
      const pick = list.find(x => x.loader && x.loader.stable) || list[0];
      loader = pick.loader.version;
    }
    const id = `fabric-loader-${loader}-${mc}`;
    const file = path.join(versionsDir, id, `${id}.json`);
    if (!fs.existsSync(file)) {
      const profile = await fetchJson(`https://meta.fabricmc.net/v2/versions/loader/${encodeURIComponent(mc)}/${encodeURIComponent(loader)}/profile/json`);
      writeJson(file, profile);
    }
    return id;
  } catch (e) {
    // ออฟไลน์: ใช้ Fabric ที่เคยโหลดไว้
    const existing = fs.existsSync(versionsDir) ? fs.readdirSync(versionsDir).filter(d => d.startsWith('fabric-loader-') && d.endsWith(`-${mc}`)) : [];
    if (existing.length) return existing.sort().pop();
    throw new Error('โหลด Fabric ไม่สำเร็จ ตรวจอินเทอร์เน็ต');
  }
}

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

// ---------- เปิดเกม ----------
function send(channel, data) {
  if (win && !win.isDestroyed()) win.webContents.send(channel, data);
}
function stage(text, percent) {
  send('launch:progress', { text, percent: Math.max(0, Math.min(100, Math.round(percent))) });
}

async function launchGame() {
  if (gameRunning) return { ok: false, message: 'เกมกำลังทำงานอยู่' };
  gameRunning = true;
  try {
    fs.mkdirSync(path.dirname(logFile()), { recursive: true });
    fs.writeFileSync(logFile(), '');
    log('launcher', app.getVersion(), os.platform(), os.release());

    stage('กำลังยืนยันบัญชี Microsoft...', 2);
    const authorization = await getLaunchAuth();

    stage('กำลังตรวจสอบแพ็กมอดจากเซิร์ฟเวอร์...', 5);
    const { manifest } = await loadManifest();
    const mods = await resolveMods(manifest);
    const broken = mods.filter(m => m.enabled && m.error);
    if (broken.length) throw new Error(`หาไฟล์มอดไม่เจอ: ${broken.map(m => m.name).join(', ')}`);
    const mc = manifest.minecraft || '1.20.1';

    const javaPath = await ensureJava((t, f) => stage(t, 8 + f * 17));
    stage('กำลังเตรียม Fabric...', 26);
    const fabricId = await ensureFabric(mc, manifest.loaderVersion);
    await syncMods(mods, (t, f) => stage(t, 28 + f * 20));

    const s = getSettings();
    const { Client } = require('minecraft-launcher-core');
    const launcher = new Client();
    const opts = {
      root: gameRoot(),
      authorization,
      javaPath,
      version: { number: mc, type: 'release', custom: fabricId },
      memory: { max: `${Math.round(s.ram * 1024)}M`, min: '1024M' },
      window: s.fullscreen ? { fullscreen: true } : { width: s.width, height: s.height }
    };
    const srv = manifest.server;
    if (s.autoJoin && srv && srv.host) {
      opts.quickPlay = { type: 'multiplayer', identifier: `${srv.host}:${srv.port || 25565}` };
    }

    const labels = { assets: 'ไฟล์เสียงและภาพ', 'assets-copy': 'ไฟล์เสียงและภาพ', natives: 'ไฟล์ระบบ', classes: 'ไลบรารีของเกม', 'classes-custom': 'ไลบรารี Fabric', 'classes-maven-custom': 'ไลบรารี Fabric' };
    launcher.on('progress', (e) => {
      if (!e || !e.total) return;
      stage(`กำลังโหลด${labels[e.type] || 'ไฟล์เกม'} (${e.task}/${e.total})...`, 50 + (e.task / e.total) * 44);
    });
    launcher.on('debug', (d) => log('[mclc]', String(d)));
    let started = false;
    launcher.on('data', (d) => {
      log('[game]', String(d).trimEnd());
      if (!started) {
        started = true;
        stage('เปิด Minecraft แล้ว! ขอให้สนุกกับการผจญภัย', 100);
        send('game:state', { running: true });
        if (win && !win.isDestroyed()) win.minimize();
      }
    });
    launcher.on('close', (code) => {
      log('game closed', code);
      gameRunning = false;
      send('game:state', { running: false, code, crashed: code !== 0 && code !== null });
      if (win && !win.isDestroyed()) { win.restore(); win.focus(); }
    });

    stage('กำลังโหลดไฟล์เกม Minecraft...', 50);
    const proc = await launcher.launch(opts);
    if (!proc) throw new Error('เปิดเกมไม่สำเร็จ ดูรายละเอียดในไฟล์ log');
    stage('กำลังเปิด Minecraft...', 96);
    return { ok: true };
  } catch (e) {
    gameRunning = false;
    log('launch error', String(e && (e.stack || e)));
    if (e && e.needLogin) return { ok: false, needLogin: true, message: 'กรุณาเข้าสู่ระบบ Microsoft ก่อนเล่น' };
    return { ok: false, message: String((e && e.message) || e) };
  }
}

// ---------- IPC ----------
ipcMain.handle('pack:load', async () => {
  try {
    const { manifest, source } = await loadManifest();
    const mods = await resolveMods(manifest);
    return {
      ok: true, source,
      pack: {
        name: manifest.pack || 'Comet Official Pack', version: manifest.version || '', minecraft: manifest.minecraft || '1.20.1',
        loader: manifest.loader || 'fabric', server: manifest.server || null, news: manifest.news || '',
        memberPage: /^https:\/\//.test(manifest.memberPage || '') ? manifest.memberPage : '',
        discord: /^https:\/\//.test(manifest.discord || '') ? manifest.discord : ''
      },
      mods
    };
  } catch (e) {
    return { ok: false, message: String(e.message || e) };
  }
});
ipcMain.handle('settings:get', () => ({ settings: getSettings(), maxRam: totalRamGb() }));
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
ipcMain.handle('game:repair', async () => {
  if (gameRunning) return { ok: false, message: 'ปิดเกมก่อน' };
  await fsp.rm(modsDir(), { recursive: true, force: true });
  await fsp.rm(path.join(dataDir(), 'resolved-cache.json'), { force: true });
  return { ok: true };
});
ipcMain.handle('open:gameFolder', async () => { await fsp.mkdir(gameRoot(), { recursive: true }); return shell.openPath(gameRoot()); });
ipcMain.handle('open:logs', async () => { if (!fs.existsSync(logFile())) log('no launches yet'); return shell.openPath(logFile()); });
ipcMain.handle('open:external', (_e, url) => {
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

const isModPath = (p) => typeof p === 'string' && /^modpack\/mods\/(optional\/)?[^/]+\.jar$/i.test(p);
const modPathFor = (fileName, required) => {
  const name = safeJarName(fileName);
  if (!name) throw new Error(`ชื่อไฟล์ไม่ถูกต้อง: ${fileName}`);
  return `modpack/mods/${required ? '' : 'optional/'}${name}`;
};

async function adminLoad() {
  const listDir = async (dir) => {
    try { return await gh('GET', `/repos/${REPO}/contents/${dir}?ref=main`); }
    catch (e) { if (e.status === 404) return []; throw e; }
  };
  const root = await listDir('modpack/mods');
  const opt = root.some(i => i.type === 'dir' && i.name === 'optional') ? await listDir('modpack/mods/optional') : [];
  const mods = [
    ...root.filter(i => i.type === 'file' && /\.jar$/i.test(i.name)).map(i => ({ path: i.path, fileName: i.name, sha: i.sha, size: i.size, required: true })),
    ...opt.filter(i => i.type === 'file' && /\.jar$/i.test(i.name)).map(i => ({ path: i.path, fileName: i.name, sha: i.sha, size: i.size, required: false }))
  ];
  let manifest = readJson(BUNDLED_MANIFEST, {});
  try {
    const f = await gh('GET', `/repos/${REPO}/contents/modpack/manifest.json?ref=main`);
    manifest = JSON.parse(Buffer.from(f.content, 'base64').toString('utf8'));
  } catch (e) { log('admin manifest read failed', String(e)); }
  return { mods, manifest };
}

// รวมทุกการเปลี่ยนแปลงเป็น commit เดียวบน GitHub
async function adminPublish({ adds = [], deletes = [], moves = [], manifest }) {
  const ref = await gh('GET', `/repos/${REPO}/git/ref/heads/main`);
  const baseSha = ref.object.sha;
  const baseCommit = await gh('GET', `/repos/${REPO}/git/commits/${baseSha}`);
  const tree = [];
  const changes = [];

  for (let i = 0; i < adds.length; i++) {
    const a = adds[i];
    const filePath = modPathFor(a.fileName, a.required);
    const buf = Buffer.from(new Uint8Array(a.data));
    if (buf.length > 95 * 1024 * 1024) throw new Error(`${a.fileName} ใหญ่เกิน 95 MB`);
    send('admin:progress', { text: `กำลังอัปโหลด ${a.fileName} (${i + 1}/${adds.length})...` });
    const blob = await gh('POST', `/repos/${REPO}/git/blobs`, { content: buf.toString('base64'), encoding: 'base64' });
    tree.push({ path: filePath, mode: '100644', type: 'blob', sha: blob.sha });
    changes.push(`+ ${a.fileName}`);
  }
  for (const m of moves) {
    if (!isModPath(m.from) || !m.sha) continue;
    const to = modPathFor(path.posix.basename(m.from), m.required);
    if (to === m.from) continue;
    tree.push({ path: to, mode: '100644', type: 'blob', sha: m.sha });
    tree.push({ path: m.from, mode: '100644', type: 'blob', sha: null });
    changes.push(`~ ${path.posix.basename(m.from)} → ${m.required ? 'บังคับ' : 'เสริม'}`);
  }
  for (const p of deletes) {
    if (!isModPath(p)) continue;
    tree.push({ path: p, mode: '100644', type: 'blob', sha: null });
    changes.push(`- ${path.posix.basename(p)}`);
  }
  if (manifest && typeof manifest === 'object') {
    tree.push({ path: 'modpack/manifest.json', mode: '100644', type: 'blob', content: `${JSON.stringify(manifest, null, 2)}\n` });
    changes.push(`pack v${manifest.version || ''}`);
  }
  if (!tree.length) return { ok: true, nothing: true };

  send('admin:progress', { text: 'กำลังเผยแพร่อัปเดต...' });
  const newTree = await gh('POST', `/repos/${REPO}/git/trees`, { base_tree: baseCommit.tree.sha, tree });
  const commit = await gh('POST', `/repos/${REPO}/git/commits`, {
    message: `อัปเดตแพ็กมอด ${manifest && manifest.version ? 'v' + manifest.version : ''}\n\n${changes.join('\n')}`.trim(),
    tree: newTree.sha, parents: [baseSha]
  });
  await gh('PATCH', `/repos/${REPO}/git/refs/heads/main`, { sha: commit.sha });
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
ipcMain.handle('admin:logout', () => { fs.rmSync(adminFile(), { force: true }); return { loggedIn: false }; });
ipcMain.handle('admin:load', async () => {
  try { return { ok: true, ...(await adminLoad()) }; } catch (e) { return { ok: false, message: friendlyGhError(e) }; }
});
ipcMain.handle('admin:publish', async (_e, payload) => {
  try { return await adminPublish(payload || {}); } catch (e) { log('admin publish error', String(e && (e.stack || e))); return { ok: false, message: friendlyGhError(e) }; }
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
    width: 1120, height: 720, minWidth: 900, minHeight: 620,
    backgroundColor: '#05070E', title: 'Comet Launcher', autoHideMenuBar: true,
    icon: path.join(__dirname, '..', 'build', 'icon.png'),
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, nodeIntegration: false, sandbox: true }
  });
  win.loadFile(path.join(__dirname, 'renderer', 'index.html'));
  win.webContents.on('will-navigate', (e) => e.preventDefault());
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https:\/\//.test(url)) shell.openExternal(url);
    return { action: 'deny' };
  });
}

if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });
  app.whenReady().then(() => {
    Menu.setApplicationMenu(null);
    createWindow();
  });
  app.on('window-all-closed', () => app.quit());
}
