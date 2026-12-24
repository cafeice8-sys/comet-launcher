// โหมดลื่นสำหรับเครื่องสเปกต่ำ: ตรวจการ์ดจอ/แรม/ซีพียู แล้วปรับไฟล์ตั้งค่าเกมให้เบา
// ปรับครั้งเดียวตอนเปิดโหมด (ผู้เล่นปรับเองในเกมต่อได้ ไม่เขียนทับทุกรอบ) จำค่าเดิมไว้ ปิดโหมดแล้วได้ค่าเดิมคืน
const fs = require('fs');
const path = require('path');

const VERSION = 1;
const STATE = '.comet-lite.json';

// ค่าที่ปรับในโหมดลื่น แยกตามไฟล์ (null = ลบบรรทัดให้มอดใส่ค่าเริ่มต้นเอง)
const PRESET = {
  'options.txt': {
    renderDistance: 6, simulationDistance: 5, entityDistanceScaling: '0.75', graphicsMode: 0, ao: false, renderClouds: '"false"',
    particles: 1, entityShadows: false, biomeBlendRadius: 0, mipmapLevels: 2, enableVsync: false, maxFps: 60, prioritizeChunkUpdates: 0
  },
  'config/oculus.properties': { enableShaders: false },
  'config/embeddium-options.json': {
    'quality.weather_quality': 'FAST', 'quality.leaves_quality': 'FAST', 'quality.enable_vignette': false,
    'performance.always_defer_chunk_updates_v2': true, 'performance.animate_only_visible_textures': true
  },
  'config/epicfight-client.toml': { 'ingame.blood_effects': false, 'ingame.ground_slams': false },
  'config/epicfightoptimizer-client.toml': {
    'entity_rendering.vanillaModelDistance': '14.0', 'animation_lod.fullAnimationDistance': '8.0', 'animation_lod.distantAnimationFps': 15,
    'effects.swingTrailDistance': '12.0', 'effects.projectileTrailDistance': '16.0', 'effects.afterimageDistance': '10.0'
  },
  'config/daohangcrowd-client.toml': { targetFps: 55, minPlayers: 3 },
  'config/xaero/world-map/profiles/default.cfg': { biome_blending: false, map_writing_distance: 4 }
};

// ---------- อ่าน/แก้ค่าทีละบรรทัด (ไม่ยุ่งบรรทัดอื่น) ----------
const read = (f) => { try { return fs.readFileSync(f, 'utf8'); } catch { return ''; } };
function write(f, text) { fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, text); }

/** sep = ':' (options.txt) หรือ '=' (.properties) */
function editFlat(text, values, sep) {
  const old = {}, lines = text.split(/\r?\n/);
  while (lines.length && lines.at(-1) === '') lines.pop();
  for (const [k, v] of Object.entries(values)) {
    const i = lines.findIndex(l => l.startsWith(k + sep));
    old[k] = i < 0 ? null : lines[i].slice(k.length + 1);
    if (v === null) { if (i >= 0) lines.splice(i, 1); } else if (i < 0) lines.push(`${k}${sep}${v}`); else lines[i] = `${k}${sep}${v}`;
  }
  return { text: lines.join('\n') + '\n', old };
}

/** คีย์แบบ "หมวด.ชื่อ" (หมวดไม่มีชั้นซ้อน) */
function editToml(text, values) {
  const old = {}, lines = text.split(/\r?\n/);
  while (lines.length && lines.at(-1) === '') lines.pop();
  for (const [full, v] of Object.entries(values)) {
    const dot = full.lastIndexOf('.'), sec = dot < 0 ? '' : full.slice(0, dot), key = full.slice(dot + 1);
    let from = sec ? lines.findIndex(l => l.trim() === `[${sec}]`) : -1;
    if (sec && from < 0) { if (v === null) { old[full] = null; continue; } lines.push(`[${sec}]`); from = lines.length - 1; }
    let end = lines.findIndex((l, i) => i > from && /^\s*\[/.test(l)); if (end < 0) end = lines.length;
    let at = -1; for (let i = from + 1; i < end; i++) if (new RegExp(`^\\s*${key}\\s*=`).test(lines[i])) { at = i; break; }
    old[full] = at < 0 ? null : lines[at].slice(lines[at].indexOf('=') + 1).trim();
    if (v === null) { if (at >= 0) lines.splice(at, 1); } else if (at >= 0) lines[at] = `${lines[at].match(/^\s*/)[0]}${key} = ${v}`; else lines.splice(from + 1, 0, `${sec ? '\t' : ''}${key} = ${v}`);
  }
  return { text: lines.join('\n') + '\n', old };
}

function editJson(text, values) {
  let j = {}; if (text.trim()) j = JSON.parse(text); // อ่านไม่ออก = โยน error ให้ข้ามไฟล์นี้ ไม่เขียนทับ
  const old = {};
  for (const [full, v] of Object.entries(values)) {
    const seg = full.split('.'), key = seg.pop(); let o = j; for (const s of seg) o = o[s] = o[s] && typeof o[s] === 'object' ? o[s] : {};
    old[full] = key in o ? o[key] : null; if (v === null) delete o[key]; else o[key] = v;
  }
  return { text: JSON.stringify(j, null, 2), old };
}

function editFile(root, rel, values) {
  const f = path.join(root, ...rel.split('/')); let text = read(f);
  if (!text && rel === 'options.txt') text = 'version:3465\n';
  const r = rel.endsWith('.json') ? editJson(text, values) : /\.(toml|cfg)$/.test(rel) ? editToml(text, values) : editFlat(text, values, rel === 'options.txt' ? ':' : '=');
  if (r.text !== text) write(f, r.text);
  return r.old;
}

/** เปิด/ปิดโหมดลื่น คืน true ถ้ามีการแก้ไฟล์ */
function apply(root, on, log = () => {}) {
  try { if (on || read(path.join(root, 'config', 'daohangcrowd-client.toml'))) editFile(root, 'config/daohangcrowd-client.toml', { lightMode: on }); } catch (e) { log('lite: lightMode', String(e)); } // เช็กทุกครั้ง มอดรุ่นเก่าลบบรรทัดที่ไม่รู้จักทิ้ง
  const sf = path.join(root, STATE); let st = {}; try { st = JSON.parse(fs.readFileSync(sf, 'utf8')); } catch {}
  if (on ? st.version === VERSION : !st.version) return false;
  const prev = st.prev || {};
  for (const [rel, values] of Object.entries(PRESET)) {
    try {
      if (on) { const old = editFile(root, rel, values); prev[rel] = { ...old, ...(prev[rel] || {}) }; }
      else if (prev[rel]) editFile(root, rel, prev[rel]);
    } catch (e) { log('lite: skip', rel, String((e && e.message) || e)); }
  }
  write(sf, JSON.stringify(on ? { version: VERSION, prev } : {}, null, 1));
  log('lite', on ? 'on' : 'off'); return true;
}

/**
 * เครื่องแรมน้อย: ให้ ModernFix โหลดโมเดลเฉพาะตอนใช้ เกมใช้แรมน้อยลงราว 1.2 GB ภาพเหมือนเดิม
 * (เทียบโมเดลบล็อก/ไอเท็ม 250,754 แบบในแพ็กแล้ว) เช็กทุกครั้งเพราะไฟล์นี้มากับแพ็กและถูกเขียนใหม่ได้
 */
function lowMemory(root, on, log = () => {}) {
  const mark = path.join(root, '.comet-lowmem'), rel = 'config/modernfix-mixins.properties', key = 'mixin.perf.dynamic_resources';
  try {
    if (on) { editFile(root, rel, { [key]: true }); write(mark, '1'); }
    else if (fs.existsSync(mark)) { editFile(root, rel, { [key]: null }); fs.rmSync(mark, { force: true }); }
  } catch (e) { log('low memory', String((e && e.message) || e)); }
}

/** ค่าตั้งต้นของแพ็กที่ใส่ให้ทุกคนครั้งเดียว (เปิดคืนเองในเกมได้) */
const ONCE = [
  { id: 'no-target-outline', file: 'config/epicfight-client.toml', values: { 'ingame.enable_target_entity_guide': false } } // เส้นขอบแดงรอบตัวเป้าหมาย
];
function applyOnce(root, log = () => {}) {
  const sf = path.join(root, '.comet-once.json'); let done = []; try { done = JSON.parse(fs.readFileSync(sf, 'utf8')); } catch {}
  for (const o of ONCE) if (!done.includes(o.id)) {
    try { editFile(root, o.file, o.values); done.push(o.id); log('once', o.id); } catch (e) { log('once failed', o.id, String((e && e.message) || e)); }
  }
  write(sf, JSON.stringify(done));
}

// ---------- ตรวจสเปก ----------
/** การ์ดจอนี้เบาเกินสำหรับแพ็กเต็ม? (การ์ดในซีพียู / การ์ดแยกรุ่นเก่า) */
function weakGpu(name) {
  const n = String(name || '').replace(/\((r|tm)\)/gi, ' ').replace(/\s+/g, ' ').trim();
  if (/\barc\b.*[ab]\d{3}/i.test(n)) return false;
  return /intel/i.test(n) || /microsoft basic|virtual|parsec|displaylink/i.test(n)
    || /radeon (graphics|vega|hd|r[2-7]\b|\d{3}m\b)/i.test(n) || /vega \d+/i.test(n) || /radeon.* (rx )?(5[3-6]0x?|6[34]00)\b/i.test(n) && !/\b5600/.test(n)
    || /geforce (gt |gts |mx ?\d|\d{3}m?x?\b)/i.test(n) || /geforce gtx (4|5|6|7|8|9)\d{2}m?\b/i.test(n) || /geforce gtx 10(5|3)0/i.test(n) || /quadro (k|m|p[4-6]\d\d)/i.test(n);
}

/** @returns {{lite:boolean, why:string[], best:string}} */
function judge({ gpus = [], ramGb = 16, threads = 8 }) {
  const real = gpus.filter(n => n && !/microsoft basic|virtual|parsec|displaylink|remote/i.test(n)), strong = real.filter(n => !weakGpu(n)), why = [];
  if (real.length && !strong.length) why.push(real[0]);
  if (ramGb <= 8) why.push(`RAM ${ramGb} GB`);
  if (threads <= 4) why.push(`CPU ${threads} เธรด`);
  return { lite: why.length > 0, why, best: strong[0] || real[0] || '', dual: strong.length > 0 && real.length > strong.length };
}

const sys32 = (...x) => path.join(process.env.SystemRoot || 'C:\\Windows', 'System32', ...x);
const exec = (file, args, timeout) => new Promise((resolve) => require('child_process').execFile(file, args, { windowsHide: true, timeout }, (e, out) => resolve(e ? null : String(out))));

/** ชื่อการ์ดจอทุกตัวในเครื่อง (อ่านไม่ได้ = ว่าง) */
async function listGpus() {
  if (process.platform !== 'win32') return [];
  const out = await exec(sys32('WindowsPowerShell', 'v1.0', 'powershell.exe'), ['-NoProfile', '-NonInteractive', '-Command', '[Console]::OutputEncoding=[Text.Encoding]::UTF8;(Get-CimInstance Win32_VideoController).Name'], 15000);
  return String(out || '').split(/\r?\n/).map(x => x.trim()).filter(Boolean);
}

/** โน้ตบุ๊กที่มีการ์ดจอ 2 ตัว: ให้ Windows ใช้ตัวแรงกับ Java ของเกมนี้ (ผู้เล่นเคยเลือกเองแล้ว ไม่ทับ) */
async function preferFastGpu(javaPath) {
  if (process.platform !== 'win32' || !path.isAbsolute(javaPath || '')) return 'skip';
  const key = 'HKCU\\Software\\Microsoft\\DirectX\\UserGpuPreferences';
  if (await exec(sys32('reg.exe'), ['query', key, '/v', javaPath], 8000) !== null) return 'already set';
  return await exec(sys32('reg.exe'), ['add', key, '/v', javaPath, '/t', 'REG_SZ', '/d', 'GpuPreference=2;', '/f'], 8000) !== null ? 'set' : 'failed';
}

module.exports = { lowMemory, listGpus, preferFastGpu, VERSION, PRESET, apply, applyOnce, editFile, weakGpu, judge };
