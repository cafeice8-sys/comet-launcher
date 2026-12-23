// ติดตั้งและเปิด Minecraft (Forge / Fabric) ด้วยไลบรารี XMCL — ไม่ขึ้นกับ Electron จึงทดสอบบน GitHub Actions ได้
const fs = require('fs');
const fsp = fs.promises;
const path = require('path');
const crypto = require('crypto');
const { Readable } = require('stream');
const { pipeline } = require('stream/promises');
const { execFile } = require('child_process');
const os = require('os');

const run = (file, args, opts = {}) => new Promise((resolve, reject) => {
  execFile(file, args, { windowsHide: true, timeout: 10 * 60 * 1000, ...opts }, (err, stdout, stderr) => {
    if (err) { err.stderr = String(stderr || ''); return reject(err); }
    resolve({ stdout: String(stdout || ''), stderr: String(stderr || '') });
  });
});

const UA = 'comet-launcher (github.com/cafeice8-sys/comet-launcher)';

async function fetchJson(url) {
  const res = await fetch(url, { headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(30000) });
  if (!res.ok) throw new Error(`HTTP ${res.status} ${url}`);
  return res.json();
}

let xmcl = null;
async function loadXmcl() {
  if (xmcl) return xmcl;
  const merge = (m) => ({ ...(m && m.default && typeof m.default === 'object' ? m.default : {}), ...m });
  const installer = merge(await import('@xmcl/installer'));
  const core = merge(await import('@xmcl/core'));
  const fn = (obj, names) => {
    for (const n of names) if (typeof obj[n] === 'function') return obj[n];
    return undefined;
  };
  installer.installVanilla = fn(installer, ['install', 'installVersion', 'installMinecraft']);
  installer.installVanillaTask = fn(installer, ['installTask', 'installVersionTask', 'installMinecraftTask']);
  installer.listVersions = fn(installer, ['getVersionList', 'getMinecraftVersionList', 'fetchVersionList']);
  xmcl = { installer, core };
  return xmcl;
}

async function resolveForgeVersion(mc, wanted) {
  if (wanted && !['recommended', 'latest'].includes(wanted)) return wanted;
  const promos = (await fetchJson('https://files.minecraftforge.net/net/minecraftforge/forge/promotions_slim.json')).promos || {};
  const v = promos[`${mc}-${wanted === 'latest' ? 'latest' : 'recommended'}`] || promos[`${mc}-latest`];
  if (!v) throw new Error(`ไม่พบ Forge สำหรับ ${mc}`);
  return v;
}

// NeoForge: Minecraft 1.21.1 = 21.1.x, 1.21 = 21.0.x, เลขแบบใหม่ 26.1 = 26.1.0.x
const byVersion = (a, b) => {
  const pa = a.replace(/^\D+/, '').split(/[.-]/).map(n => parseInt(n, 10) || 0), pb = b.replace(/^\D+/, '').split(/[.-]/).map(n => parseInt(n, 10) || 0);
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) if ((pa[i] || 0) !== (pb[i] || 0)) return (pa[i] || 0) - (pb[i] || 0);
  return 0;
};
function neoForgeMatches(ver, mc) {
  const [a, b = 0, c = 0] = mc.split('.').map(Number);
  return ver.startsWith(a === 1 ? `${b}.${c}.` : `${a}.${b}.${c}.`);
}
async function resolveNeoForgeVersion(mc, wanted) {
  if (wanted && !['recommended', 'latest'].includes(wanted)) return wanted;
  const all = ((await fetchJson('https://maven.neoforged.net/api/maven/versions/releases/net/neoforged/neoforge')).versions || []).filter(v => neoForgeMatches(v, mc)).sort(byVersion);
  const pick = all.filter(v => !/beta|alpha/i.test(v)).pop() || all.pop();
  if (!pick) throw new Error(`ยังไม่มี NeoForge สำหรับ Minecraft ${mc}`);
  return pick;
}

async function resolveFabricVersion(mc, wanted) {
  if (wanted && wanted !== 'latest' && wanted !== 'recommended') return wanted;
  const list = await fetchJson(`https://meta.fabricmc.net/v2/versions/loader/${encodeURIComponent(mc)}`);
  const pick = list.find(x => x.loader && x.loader.stable) || list[0];
  return pick.loader.version;
}

// โหลดไฟล์จำนวนมากอาจพลาดบางไฟล์ ลองใหม่ (ไฟล์ที่โหลดแล้วจะถูกข้าม)
async function withRetry(label, fn, onStage, tries = 4) {
  for (let i = 1; ; i++) {
    try { return await fn(); } catch (e) {
      if (i >= tries) throw e;
      onStage(`${label} ไม่ครบ กำลังลองใหม่ (${i}/${tries - 1})...`, null);
      await new Promise(r => setTimeout(r, 2000 * i));
    }
  }
}

function describeError(e, depth = 0) {
  if (!e || depth > 4) return '';
  const inner = Array.isArray(e.errors) && e.errors.length ? describeError(e.errors[0], depth + 1) : (e.cause ? describeError(e.cause, depth + 1) : '');
  const own = `${e.name || 'Error'}: ${e.message || e}${e.url ? ` [${e.url}]` : ''}${e.code ? ` (${e.code})` : ''}`;
  return inner ? `${own} <- ${inner}` : own;
}

// ดาวน์โหลดไฟล์ พร้อมตรวจว่าครบ (ขนาด / sha256) — ไฟล์ไม่ครบคือสาเหตุของ error "invalid comment length"
async function download(url, dest, { onProgress, sha256, sha1, size } = {}) {
  const res = await fetch(url, { headers: { 'User-Agent': UA }, redirect: 'follow' });
  if (!res.ok || !res.body) throw new Error(`ดาวน์โหลดไม่สำเร็จ (HTTP ${res.status})`);
  // ถ้าเซิร์ฟเวอร์บีบอัดข้อมูลระหว่างส่ง content-length คือขนาดก่อนแตก ใช้ตรวจไม่ได้
  const encoding = (res.headers.get('content-encoding') || '').toLowerCase();
  const compressed = encoding && encoding !== 'identity';
  const total = compressed ? (size || 0) : (Number(res.headers.get('content-length')) || size || 0);
  let got = 0;
  const hash = sha256 ? crypto.createHash('sha256') : (sha1 ? crypto.createHash('sha1') : null);
  const wantHash = String(sha256 || sha1 || '').toLowerCase();
  await fsp.mkdir(path.dirname(dest), { recursive: true });
  const tmp = `${dest}.part`;
  // อ่านทีละก้อนแล้วเขียนต่อท้ายไฟล์เองตามลำดับ (ไม่ใช้ stream ซ้อนกัน ซึ่งเคยทำให้ข้อมูลซ้ำใน Electron)
  const fh = await fsp.open(tmp, 'w');
  try {
    const reader = res.body.getReader();
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      const buf = Buffer.from(value.buffer, value.byteOffset, value.byteLength);
      let off = 0;
      while (off < buf.length) {
        const { bytesWritten } = await fh.write(buf, off, buf.length - off);
        off += bytesWritten;
      }
      got += buf.length;
      if (hash) hash.update(buf);
      if (onProgress) onProgress(got, total);
    }
  } finally {
    await fh.close();
  }
  const onDisk = (await fsp.stat(tmp)).size;
  if (onDisk !== got || (total && got !== total)) {
    await fsp.rm(tmp, { force: true });
    throw new Error(`ไฟล์ดาวน์โหลดไม่ครบ (${onDisk}/${total || got} bytes)`);
  }
  if (hash && hash.digest('hex') !== wantHash) {
    await fsp.rm(tmp, { force: true });
    throw new Error('ไฟล์ดาวน์โหลดเสีย (checksum ไม่ตรง)');
  }
  if (/\.(jar|zip)$/i.test(dest) && !isValidZip(tmp)) {
    await fsp.rm(tmp, { force: true });
    throw new Error(`ไฟล์ ${path.basename(dest)} เสีย (zip ไม่สมบูรณ์)`);
  }
  await fsp.rm(dest, { force: true });
  await fsp.rename(tmp, dest);
}

// ตรวจว่าไฟล์ .jar/.zip สมบูรณ์ (มี End of Central Directory ถูกต้องที่ท้ายไฟล์)
function isValidZip(file) {
  let fd;
  try {
    const stat = fs.statSync(file);
    if (stat.size < 22) return false;
    const len = Math.min(stat.size, 65557);
    const buf = Buffer.alloc(len);
    fd = fs.openSync(file, 'r');
    fs.readSync(fd, buf, 0, len, stat.size - len);
    for (let i = len - 22; i >= 0; i--) {
      if (buf.readUInt32LE(i) === 0x06054b50) {
        const commentLen = buf.readUInt16LE(i + 20);
        return i + 22 + commentLen === len;
      }
    }
    return false;
  } catch {
    return false;
  } finally {
    if (fd !== undefined) try { fs.closeSync(fd); } catch {}
  }
}

function findJava(dir, exe) {
  if (!fs.existsSync(dir)) return null;
  const direct = path.join(dir, 'bin', exe);
  if (fs.existsSync(direct)) return direct;
  for (const e of fs.readdirSync(dir)) {
    const p = path.join(dir, e, 'bin', exe);
    if (fs.existsSync(p)) return p;
  }
  return null;
}

// เวอร์ชันหลักของ Java (17, 21, ...) จาก java -version
async function javaMajor(javawPath) {
  const exe = javawPath.replace(/javaw\.exe$/i, 'java.exe');
  try {
    const { stderr, stdout } = await run(exe, ['-version'], { timeout: 20000 });
    const m = (stderr + stdout).match(/version "(\d+)(?:\.(\d+))?/);
    if (!m) return 0;
    return m[1] === '1' ? Number(m[2]) : Number(m[1]);
  } catch { return 0; }
}

// หา Java 17 ที่มีอยู่แล้วในเครื่อง (Minecraft Launcher, CurseForge, ที่ติดตั้งเอง)
async function findLocalJava17(major = 17) {
  const home = os.homedir();
  const appData = process.env.APPDATA || path.join(home, 'AppData', 'Roaming');
  const local = process.env.LOCALAPPDATA || path.join(home, 'AppData', 'Local');
  const pf = [process.env.ProgramFiles || 'C:\\Program Files', process.env['ProgramFiles(x86)'] || 'C:\\Program Files (x86)'];
  const fixed = [
    path.join(home, 'curseforge', 'minecraft', 'Install', 'java', 'java-runtime-gamma', 'bin', 'javaw.exe'),
    path.join(appData, '.minecraft', 'runtime', 'java-runtime-gamma', 'windows-x64', 'java-runtime-gamma', 'bin', 'javaw.exe'),
    path.join(local, 'Packages', 'Microsoft.4297127D64EC6_8wekyb3d8bbwe', 'LocalCache', 'Local', 'runtime', 'java-runtime-gamma', 'windows-x64', 'java-runtime-gamma', 'bin', 'javaw.exe'),
    path.join(pf[1], 'Minecraft Launcher', 'runtime', 'java-runtime-gamma', 'windows-x64', 'java-runtime-gamma', 'bin', 'javaw.exe')
  ];
  const scanned = [];
  for (const base of [...pf.map(p => path.join(p, 'Eclipse Adoptium')), ...pf.map(p => path.join(p, 'Java')), ...pf.map(p => path.join(p, 'Microsoft')), ...pf.map(p => path.join(p, 'Zulu'))]) {
    try { for (const d of fs.readdirSync(base)) scanned.push(path.join(base, d, 'bin', 'javaw.exe')); } catch {}
  }
  for (const p of [...fixed, ...scanned]) {
    if (!fs.existsSync(p)) continue;
    if ((await javaMajor(p)) === major) return p;
  }
  return null;
}

async function extractZip(zip, dir) {
  await fsp.rm(dir, { recursive: true, force: true });
  await fsp.mkdir(dir, { recursive: true });
  // ตัวแตกไฟล์ของ Windows เอง (มีใน Windows 10/11)
  const tar = path.join(process.env.SystemRoot || 'C:\\Windows', 'System32', 'tar.exe');
  if (process.platform === 'win32' && fs.existsSync(tar)) {
    try { await run(tar, ['-xf', zip, '-C', dir]); return 'tar'; }
    catch (e) { await fsp.rm(dir, { recursive: true, force: true }); await fsp.mkdir(dir, { recursive: true }); }
  }
  await require('extract-zip')(zip, { dir });
  return 'extract-zip';
}

/** รายชื่อ Minecraft ตัวเต็มที่เลือกเล่นได้ (ใหม่ไปเก่า) */
async function listReleases(min = '1.12.2') {
  const { installer } = await loadXmcl();
  const num = (v) => v.split('.').map(Number);
  const ge = (a, b) => { const x = num(a), y = num(b); for (let i = 0; i < 3; i++) if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0); return true; };
  return (await installer.listVersions()).versions.filter(v => v.type === 'release' && /^\d+(\.\d+){1,2}$/.test(v.id) && ge(v.id, min)).map(v => v.id);
}

/** Java เวอร์ชันที่ Minecraft รุ่นนี้ต้องใช้ (8 / 17 / 21 / 25) */
async function javaMajorFor(root, mc) {
  let want = 0;
  try { want = JSON.parse(fs.readFileSync(path.join(root, 'versions', mc, `${mc}.json`), 'utf8')).javaVersion.majorVersion; } catch {}
  if (!want) {
    const { installer } = await loadXmcl();
    const meta = (await installer.listVersions()).versions.find(v => v.id === mc);
    if (!meta) throw new Error(`ไม่พบ Minecraft ${mc}`);
    const vj = await fetchJson(meta.url);
    want = (vj.javaVersion && vj.javaVersion.majorVersion) || 8;
  }
  return want <= 8 ? 8 : want <= 17 ? 17 : want <= 21 ? 21 : want <= 25 ? 25 : want;
}

/** ติดตั้ง Java ไว้ใน baseDir/runtime (Windows) คืน path ของ javaw.exe — ถ้าโหลดไม่ได้ ใช้ Java รุ่นเดียวกันที่มีในเครื่อง */
async function ensureJava(baseDir, onStage = () => {}, log = () => {}, major = 17) {
  if (process.platform !== 'win32') return 'java';
  const dir = path.join(baseDir, 'runtime', `java${major}`);
  const ready = path.join(dir, '.comet-ready');
  if (fs.existsSync(ready)) {
    const j = findJava(dir, 'javaw.exe');
    if (j) return j;
  }
  const arch = process.arch === 'arm64' && major >= 17 ? 'aarch64' : 'x64';
  let link = `https://api.adoptium.net/v3/binary/latest/${major}/ga/windows/${arch}/jre/hotspot/normal/eclipse?project=jdk`;
  let sha256 = null, size = 0;
  try {
    const assets = await fetchJson(`https://api.adoptium.net/v3/assets/latest/${major}/hotspot?architecture=${arch}&image_type=jre&os=windows&vendor=eclipse`);
    const pkg = assets && assets[0] && assets[0].binary && assets[0].binary.package;
    if (pkg && pkg.link) { link = pkg.link; sha256 = pkg.checksum || null; size = pkg.size || 0; }
  } catch (e) { log('adoptium assets api failed', String(e)); }
  const zip = path.join(baseDir, 'runtime', `jre${major}.zip`);
  const tmpDir = `${dir}.tmp`;
  try {
    await withRetry('ดาวน์โหลด Java', async () => {
      onStage(`กำลังดาวน์โหลด Java ${major} (ครั้งแรกครั้งเดียว)...`, 0);
      await download(link, zip, {
        sha256, size,
        onProgress: (g, t) => { if (t) onStage(`กำลังดาวน์โหลด Java ${major} (${Math.round(g / 1048576)}/${Math.round(t / 1048576)} MB)...`, g / t); }
      });
      onStage('กำลังแตกไฟล์ Java...', 1);
      const how = await extractZip(zip, tmpDir);
      log('java extracted with', how, 'zip bytes', fs.statSync(zip).size, 'expected', size, 'sha256', sha256 ? 'checked' : 'none');
      if (!findJava(tmpDir, 'javaw.exe')) throw new Error('ไม่พบ javaw.exe หลังแตกไฟล์');
    }, onStage, 3);
    await fsp.rm(zip, { force: true });
    await fsp.rm(dir, { recursive: true, force: true });
    await fsp.rename(tmpDir, dir);
    const java = findJava(dir, 'javaw.exe');
    if (!java) throw new Error('ติดตั้ง Java ไม่สำเร็จ');
    fs.writeFileSync(ready, new Date().toISOString());
    return java;
  } catch (e) {
    log('java download/extract failed', describeError(e));
    await fsp.rm(tmpDir, { recursive: true, force: true }).catch(() => {});
    onStage(`กำลังหา Java ${major} ที่มีในเครื่อง...`, 1);
    const localJava = await findLocalJava17(major);
    if (localJava) { log('using local java', localJava); return localJava; }
    throw e;
  }
}

// ---------- CurseForge ----------
// หาลิงก์ไฟล์จริงของมอด CurseForge จาก projectID/fileID (ลิงก์ดาวน์โหลดสาธารณะของเว็บ CurseForge)
async function resolveCurseForge(projectID, fileID) {
  const url = `https://www.curseforge.com/api/v1/mods/${Number(projectID)}/files/${Number(fileID)}/download`;
  const res = await fetch(url, { method: 'GET', redirect: 'manual', headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(30000) });
  const loc = res.headers.get('location');
  try { if (res.body) await res.body.cancel(); } catch {}
  if (!loc) throw new Error(`CurseForge ${projectID}/${fileID} HTTP ${res.status}`);
  const finalUrl = new URL(loc, url).toString();
  const fileName = path.basename(decodeURIComponent(new URL(finalUrl).pathname));
  if (!/\.jar$/i.test(fileName)) throw new Error(`CurseForge ${projectID}/${fileID} ไม่ใช่ไฟล์ .jar (${fileName})`);
  return { url: finalUrl, fileName };
}

// รันงานพร้อมกันทีละ n งาน
async function mapLimit(items, n, fn) {
  const out = new Array(items.length);
  let i = 0;
  await Promise.all(Array.from({ length: Math.min(n, items.length) }, async () => {
    while (i < items.length) { const k = i++; out[k] = await fn(items[k], k); }
  }));
  return out;
}

// ---------- ไฟล์ตั้งค่า (overrides) ----------
// คัดลอกไฟล์ใน modpack/overrides/ บน GitHub ไปไว้ในโฟลเดอร์เกม เฉพาะไฟล์ที่แอดมินแก้ใหม่หรือยังไม่มีในเครื่อง
async function syncOverrides(root, repo, onStage = () => {}, log = () => {}) {
  const tree = await fetchJson(`https://api.github.com/repos/${repo}/git/trees/main?recursive=1`);
  const prefix = 'modpack/overrides/';
  const files = (tree.tree || []).filter(t => t.type === 'blob' && t.path.startsWith(prefix));
  const stateFile = path.join(root, '.comet-overrides.json');
  let state = {};
  try { state = JSON.parse(fs.readFileSync(stateFile, 'utf8')); } catch {}
  const todo = files.filter(f => {
    const rel = f.path.slice(prefix.length);
    if (!rel || rel.split('/').some(seg => seg === '..' || seg === '') || /^mods\//i.test(rel)) return false;
    return state[rel] !== f.sha || !fs.existsSync(path.join(root, ...rel.split('/')));
  });
  let done = 0;
  await mapLimit(todo, 6, async (f) => {
    const rel = f.path.slice(prefix.length);
    const raw = `https://raw.githubusercontent.com/${repo}/main/${f.path.split('/').map(encodeURIComponent).join('/')}`;
    await download(raw, path.join(root, ...rel.split('/')));
    state[rel] = f.sha;
    done++;
    onStage(`กำลังอัปเดตไฟล์ตั้งค่า (${done}/${todo.length})...`, done / todo.length);
  });
  fs.mkdirSync(root, { recursive: true });
  fs.writeFileSync(stateFile, JSON.stringify(state, null, 1));
  if (todo.length) log('overrides updated', todo.length, 'of', files.length);
  return { total: files.length, updated: todo.length };
}

// ตัวโหลดไฟล์ภาพ/เสียงของ Minecraft (ตัดไฟล์ซ้ำ ตรวจ sha1 ทุกไฟล์ พลาดไฟล์ไหนลองใหม่เฉพาะไฟล์นั้น)
async function downloadAssetsDirect(root, mc, meta, onStage = () => {}) {
  const vjPath = path.join(root, 'versions', mc, `${mc}.json`);
  let vj = null;
  try { vj = JSON.parse(fs.readFileSync(vjPath, 'utf8')); } catch {}
  if (!vj || !vj.assetIndex) vj = await fetchJson(meta.url);
  const idx = vj.assetIndex;
  const idxPath = path.join(root, 'assets', 'indexes', `${idx.id}.json`);
  let index = null;
  try { index = JSON.parse(fs.readFileSync(idxPath, 'utf8')); } catch {}
  if (!index) {
    await download(idx.url, idxPath, { sha1: idx.sha1 });
    index = JSON.parse(fs.readFileSync(idxPath, 'utf8'));
  }
  // ไฟล์ตั้งค่า log ของเกม
  const logFile = vj.logging && vj.logging.client && vj.logging.client.file;
  if (logFile && logFile.url && /^[\w.-]+$/.test(logFile.id || '')) {
    const dest = path.join(root, 'assets', 'log_configs', logFile.id);
    if (!fs.existsSync(dest)) await download(logFile.url, dest, { sha1: logFile.sha1 });
  }
  const seen = new Set();
  const objects = Object.values(index.objects || {}).filter(o => o && o.hash && !seen.has(o.hash) && seen.add(o.hash));
  const missing = objects.filter(o => {
    const p = path.join(root, 'assets', 'objects', o.hash.slice(0, 2), o.hash);
    try { return fs.statSync(p).size !== o.size; } catch { return true; }
  });
  let done = 0;
  await mapLimit(missing, 16, async (o) => {
    const dest = path.join(root, 'assets', 'objects', o.hash.slice(0, 2), o.hash);
    const url = `https://resources.download.minecraft.net/${o.hash.slice(0, 2)}/${o.hash}`;
    for (let i = 1; ; i++) {
      try { await download(url, dest, { sha1: o.hash, size: o.size }); break; }
      catch (e) { if (i >= 5) throw e; await new Promise(r => setTimeout(r, 1000 * i)); }
    }
    done++;
    if (done % 25 === 0 || done === missing.length) onStage(`กำลังโหลดไฟล์ภาพและเสียง (${done}/${missing.length})...`, done / missing.length);
  });
  return { total: objects.length, downloaded: missing.length };
}

const markerFile = (root, id) => path.join(root, 'versions', id, '.comet-ready');

function withTimeout(promise, ms, message) {
  let t;
  return Promise.race([promise, new Promise((_, rej) => { t = setTimeout(() => rej(new Error(message)), ms); })]).finally(() => clearTimeout(t));
}

function forgeStepName(step) {
  const s = String(step || '').toLowerCase();
  if (s.includes('postprocess') || s.includes('process')) return 'แปลงไฟล์เกม (ขั้นนี้นานสุด อาจ 2-5 นาที)';
  if (s.includes('installer') || s.includes('downloadforge')) return 'โหลดตัวติดตั้ง';
  if (s.includes('librar') || s.includes('dependenc')) return 'โหลดไลบรารี';
  if (s.includes('json') || s.includes('profile') || s.includes('version')) return 'เตรียมไฟล์';
  return 'กำลังทำงาน';
}

// รันงานของ XMCL พร้อมตัวเฝ้าค้าง: ถ้าไม่มีความคืบหน้าเลยนานเกินกำหนด ยกเลิกแล้วโยน error (ให้ withRetry ลองใหม่)
async function runWatched(task, stallMs, onStep) {
  let last = Date.now();
  let current = task.path || task.name || '';
  let timer;
  const started = Date.now();
  const report = () => {
    if (onStep) onStep(current, task.total > 0 ? Math.min(1, task.progress / task.total) : null, Math.round((Date.now() - started) / 1000));
  };
  const tick = (t) => {
    last = Date.now();
    if (t && (t.path || t.name)) current = t.path || t.name;
    report();
  };
  const stall = new Promise((_, rej) => {
    timer = setInterval(() => {
      report(); // ให้หน้าจอเห็นว่ายังทำงานอยู่ (เวลาเดินทุกวินาที)
      if (Date.now() - last > stallMs) {
        clearInterval(timer);
        try { task.cancel(); } catch {}
        rej(new Error(`ติดตั้งค้างที่ขั้น "${forgeStepName(current)}" นานเกิน ${Math.round(stallMs / 60000)} นาที (${current})`));
      }
    }, 1000);
  });
  try {
    return await Promise.race([
      task.startAndWait({ onStart: tick, onUpdate: tick, onSucceed: tick, onFailed: tick }),
      stall
    ]);
  } finally {
    clearInterval(timer);
  }
}

async function runTask(installer, makeTask, fallback, onFraction) {
  try {
    if (typeof makeTask === 'function') {
      const task = makeTask();
      if (task && typeof task.startAndWait === 'function') {
        return await task.startAndWait({
          onUpdate() {
            if (onFraction && task.total > 0) onFraction(Math.min(1, task.progress / task.total));
          }
        });
      }
    }
  } catch (e) {
    if (!String(e && e.message).includes('is not a function')) throw e;
  }
  return fallback();
}

/**
 * ติดตั้ง Minecraft + ตัวโหลดมอด แล้วคืนชื่อเวอร์ชันที่ใช้เปิดเกม
 * onStage(text, fraction 0..1)
 */
async function installGame({ root, mc, loader = 'forge', loaderVersion = 'recommended', javaPath, onStage = () => {} }) {
  const { installer, core } = await loadXmcl();
  // ตัวติดตั้ง Forge ต้องใช้ java.exe (มีหน้าต่างคอนโซล) ไม่ใช่ javaw.exe
  const installJava = /javaw\.exe$/i.test(javaPath || '') ? javaPath.replace(/javaw\.exe$/i, 'java.exe') : javaPath;
  fs.mkdirSync(root, { recursive: true });
  const profiles = path.join(root, 'launcher_profiles.json');
  if (!fs.existsSync(profiles)) fs.writeFileSync(profiles, JSON.stringify({ profiles: {} }));

  // 1) Minecraft ตัวเกมหลัก
  const vanillaReady = fs.existsSync(markerFile(root, mc));
  if (!vanillaReady) {
    onStage(`กำลังโหลด Minecraft ${mc} (ครั้งแรกครั้งเดียว)...`, 0);
    const list = await installer.listVersions();
    const meta = list.versions.find(v => v.id === mc);
    if (!meta) throw new Error(`ไม่พบ Minecraft ${mc}`);
    // แยกโหลดเป็น 3 ส่วน: ตัวเกม + ไฟล์ภาพ/เสียง (ตัวโหลดของเราเอง ไม่ชนกันเวลาไฟล์ซ้ำ) + ไลบรารี
    const watch = (task, from, span) => runWatched(task, 5 * 60 * 1000, (_step, f) => onStage(`กำลังโหลด Minecraft ${mc}...`, from + (f || 0) * span));
    await withRetry(`โหลด Minecraft ${mc}`, () => watch(installer.installVersionTask(meta, root), 0, 0.1), onStage, 5);
    await withRetry(`โหลดไฟล์ภาพและเสียง ${mc}`, () => downloadAssetsDirect(root, mc, meta, (t, f) => onStage(t, 0.1 + (f || 0) * 0.4)), onStage, 4);
    await withRetry(`โหลดไลบรารี ${mc}`, async () => watch(installer.installLibrariesTask(await core.Version.parse(root, mc)), 0.5, 0.1), onStage, 5);
    fs.writeFileSync(markerFile(root, mc), new Date().toISOString());
  }

  // 2) ตัวโหลดมอด
  let versionId;
  if (loader === 'forge') {
    let forgeVer;
    try {
      forgeVer = await resolveForgeVersion(mc, loaderVersion);
    } catch (e) {
      const existing = fs.existsSync(path.join(root, 'versions')) ? fs.readdirSync(path.join(root, 'versions')).filter(d => d.startsWith(`${mc}-forge-`) && fs.existsSync(markerFile(root, d))) : [];
      if (!existing.length) throw e;
      versionId = existing.sort().pop();
    }
    if (!versionId) {
      const guessId = `${mc}-forge-${forgeVer}`;
      if (fs.existsSync(markerFile(root, guessId))) {
        versionId = guessId;
      } else {
        onStage(`กำลังติดตั้ง Forge ${forgeVer} (ครั้งแรกอาจใช้เวลาหลายนาที)...`, 0.62);
        const forgeLib = path.join(root, 'libraries', 'net', 'minecraftforge', 'forge', `${mc}-${forgeVer}`);
        let attempt = 0;
        versionId = await withRetry('ติดตั้ง Forge', async () => {
          attempt++;
          const opts = { java: installJava };
          // ลองใหม่: เพิ่มเซิร์ฟเวอร์สำรองสำหรับไฟล์ของ Forge (ไฟล์ถูกตรวจ sha1 อยู่แล้ว)
          if (attempt >= 2) opts.mavenHost = ['https://maven.minecraftforge.net/', 'https://bmclapi2.bangbang93.com/maven/'];
          try {
            if (typeof installer.installForgeTask === 'function') {
              const task = installer.installForgeTask({ mcversion: mc, version: forgeVer }, root, opts);
              const clock = (sec) => `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`;
              return await runWatched(task, 6 * 60 * 1000, (step, f, sec) => onStage(`กำลังติดตั้ง Forge${attempt > 1 ? ` (รอบ ${attempt})` : ''}: ${forgeStepName(step)} · ${clock(sec || 0)}`, 0.62 + (f || 0) * 0.2));
            }
            return await withTimeout(installer.installForge({ mcversion: mc, version: forgeVer }, root, opts), 20 * 60 * 1000, 'ติดตั้ง Forge นานเกิน 20 นาที');
          } catch (e) {
            // ลบตัวติดตั้งเฉพาะเมื่อดูเหมือนไฟล์เสีย (ถ้าไฟล์ถูกล็อกอยู่ อย่าไปยุ่ง)
            if (/zip|central directory|comment length|end of|checksum|sha1/i.test(String(e && e.message))) {
              await new Promise(r => setTimeout(r, 1500));
              await fsp.rm(forgeLib, { recursive: true, force: true }).catch(() => {});
            }
            throw e;
          }
        }, onStage);
      }
    }
  } else if (loader === 'neoforge') {
    const ver = await resolveNeoForgeVersion(mc, loaderVersion).catch((e) => {
      // ออฟไลน์: ใช้ตัวที่เคยติดตั้งไว้
      const have = fs.existsSync(path.join(root, 'versions')) ? fs.readdirSync(path.join(root, 'versions')).filter(d => d.startsWith('neoforge-') && neoForgeMatches(d.slice(9), mc) && fs.existsSync(markerFile(root, d))) : [];
      if (!have.length) throw e;
      return have.sort(byVersion).pop().slice(9);
    });
    versionId = `neoforge-${ver}`;
    if (!fs.existsSync(markerFile(root, versionId))) {
      onStage(`กำลังติดตั้ง NeoForge ${ver} (ครั้งแรกอาจใช้เวลาหลายนาที)...`, 0.62);
      versionId = await withRetry('ติดตั้ง NeoForge', () => {
        const task = installer.installNeoForgedTask('neoforge', ver, root, { java: installJava });
        return runWatched(task, 6 * 60 * 1000, (step, f) => onStage(`กำลังติดตั้ง NeoForge: ${forgeStepName(step)}`, 0.62 + (f || 0) * 0.2));
      }, onStage);
    }
  } else if (loader === 'fabric') {
    const fabricVer = await resolveFabricVersion(mc, loaderVersion);
    versionId = `fabric-loader-${fabricVer}-${mc}`;
    const file = path.join(root, 'versions', versionId, `${versionId}.json`);
    if (!fs.existsSync(file)) {
      const profile = await fetchJson(`https://meta.fabricmc.net/v2/versions/loader/${encodeURIComponent(mc)}/${encodeURIComponent(fabricVer)}/profile/json`);
      fs.mkdirSync(path.dirname(file), { recursive: true });
      fs.writeFileSync(file, JSON.stringify(profile, null, 2));
    }
  } else {
    versionId = mc;
  }

  // 3) ไลบรารีที่ขาด
  if (!fs.existsSync(markerFile(root, versionId))) {
    onStage('กำลังตรวจไฟล์เกมให้ครบ...', 0.85);
    const resolved = await core.Version.parse(root, versionId);
    await withRetry('ตรวจไฟล์เกม', () => runWatched(installer.installLibrariesTask(resolved), 5 * 60 * 1000), onStage, 7);
    fs.writeFileSync(markerFile(root, versionId), new Date().toISOString());
  }
  onStage('ไฟล์เกมพร้อมแล้ว', 1);
  return versionId;
}

/** เปิดเกม คืน ChildProcess */
async function startGame({ root, gameDir = null, mc = '1.20.1', versionId, javaPath, auth, ramGb = 4, window = {}, server = null, env = null, jvmArgs = [] }) {
  const { core } = await loadXmcl();
  if (gameDir) fs.mkdirSync(gameDir, { recursive: true });
  const [major, minor = 0] = mc.split('.').map(Number);
  const quickPlay = major > 1 || minor >= 20; // ก่อน 1.20 ใช้ --server/--port
  return core.launch({
    gamePath: gameDir || root, // โฟลเดอร์มอด/ค่าตั้ง/โลก (แต่ละชุดมอดแยกกัน)
    resourcePath: root,        // ไฟล์เกมหลัก ใช้ร่วมกันทุกชุด
    javaPath,
    version: versionId,
    gameProfile: { id: auth.uuid, name: auth.name },
    accessToken: auth.accessToken,
    userType: 'msa',
    properties: {},
    minMemory: Math.round(ramGb * 1024), // Xms = Xmx: ไม่ต้องขยายหน่วยความจำระหว่างเล่น (ลดกระตุก)
    maxMemory: Math.round(ramGb * 1024),
    extraJVMArgs: jvmArgs,
    resolution: window.fullscreen ? { fullscreen: true } : { width: window.width || 1280, height: window.height || 720 },
    launcherName: 'comet-launcher',
    launcherBrand: 'comet-launcher',
    extraMCArgs: !server || !server.host ? [] : quickPlay ? ['--quickPlayMultiplayer', `${server.host}:${server.port || 25565}`] : ['--server', server.host, '--port', String(server.port || 25565)],
    extraExecOption: env && Object.keys(env).length ? { detached: false, env: { ...process.env, ...env } } : { detached: false }
  });
}

module.exports = { isValidZip, listReleases, javaMajorFor, resolveNeoForgeVersion, neoForgeMatches, downloadAssetsDirect, installGame, startGame, ensureJava, resolveCurseForge, mapLimit, syncOverrides, findLocalJava17, javaMajor, download, resolveForgeVersion, loadXmcl, describeError };
