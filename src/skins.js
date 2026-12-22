// สกินตัวละคร (ผ่านมอด Dao Hang Skin / magicskin) + อวาตาร์ Figura สำหรับหน้าตัวละครในรันเชอร์
// magicskin เก็บไฟล์ไว้ที่ <เกม>/magicskin:
//   wardrobe/<32hex>.png                  ไฟล์สกิน
//   preferences/preferences.json          { "<file>.png": { model: "slim"|"default", displayName, figuraAvatarPath? } }
//   preferences/active_skin.txt           { "<uuid แบบมีขีด>": "<file>.png" }
// พอเข้าเกม magicskin จะใส่สกินที่ active ให้เองแล้วส่งขึ้นเซิร์ฟ
const fs = require('fs');
const fsp = fs.promises;
const path = require('path');
const crypto = require('crypto');

const MAX_SKIN = 4 * 1024 * 1024;
const MAX_FIGURA = 60 * 1024 * 1024;

function dashed(id) {
  const h = String(id || '').replace(/-/g, '').toLowerCase();
  return /^[0-9a-f]{32}$/.test(h) ? `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}` : null;
}
// UUID แบบออฟไลน์ (เผื่อเซิร์ฟเปิด offline-mode)
function offlineUuid(name) {
  const b = crypto.createHash('md5').update(`OfflinePlayer:${name}`, 'utf8').digest();
  b[6] = (b[6] & 0x0f) | 0x30;
  b[8] = (b[8] & 0x3f) | 0x80;
  return dashed(b.toString('hex'));
}
function readJsonSafe(file, fallback) {
  try { return JSON.parse(fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, '')); } catch { return fallback; }
}
async function writeJsonAtomic(file, data) {
  await fsp.mkdir(path.dirname(file), { recursive: true });
  const tmp = `${file}.tmp-${process.pid}`;
  await fsp.writeFile(tmp, JSON.stringify(data, null, 2), 'utf8');
  await fsp.rename(tmp, file);
}
function isPng(buf) {
  return buf && buf.length > 24 && buf.readUInt32BE(0) === 0x89504e47 && buf.readUInt32BE(12) === 0x49484452;
}
function pngSize(buf) { return { w: buf.readUInt32BE(16), h: buf.readUInt32BE(20) }; }

function register(ipcMain, { gameRoot, dataDir, authStatus, log, isBusy }) {
  const msDir = () => path.join(gameRoot(), 'magicskin');
  const wardrobe = () => path.join(msDir(), 'wardrobe');
  const prefFile = () => path.join(msDir(), 'preferences', 'preferences.json');
  const activeFile = () => path.join(msDir(), 'preferences', 'active_skin.txt');
  const avatarsDir = () => path.join(gameRoot(), 'figura', 'avatars');

  const ids = () => {
    const a = authStatus();
    if (!a || !a.loggedIn) return [];
    return [dashed(a.uuid), a.name ? offlineUuid(a.name) : null].filter(Boolean);
  };
  function currentFile() {
    const act = readJsonSafe(activeFile(), {});
    for (const id of ids()) if (act[id] && /^[0-9a-f]{32}\.png$/i.test(act[id])) return act[id];
    return null;
  }

  // สกินจากบัญชี Minecraft (Mojang) — ใช้ตอนยังไม่เคยตั้งสกินใน Dao Hang Skin
  async function accountSkin() {
    const a = authStatus();
    const id = a && a.loggedIn && String(a.uuid || '').replace(/-/g, '');
    if (!/^[0-9a-f]{32}$/i.test(id || '')) return null;
    const cache = path.join(dataDir(), 'account-skin.json');
    const c = readJsonSafe(cache, null);
    if (c && c.id === id && Date.now() - c.at < 6 * 3600 * 1000 && c.dataUrl) return c;
    try {
      const r = await fetch(`https://sessionserver.mojang.com/session/minecraft/profile/${id}`, { signal: AbortSignal.timeout(8000) });
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      const prof = await r.json();
      const tex = (prof.properties || []).find(p => p.name === 'textures');
      const t = tex && JSON.parse(Buffer.from(tex.value, 'base64').toString('utf8'));
      const skin = t && t.textures && t.textures.SKIN;
      if (!skin || !/^https?:\/\/textures\.minecraft\.net\//.test(skin.url)) return null;
      const img = await fetch(skin.url.replace(/^http:/, 'https:'), { signal: AbortSignal.timeout(8000) });
      const buf = Buffer.from(await img.arrayBuffer());
      if (!isPng(buf) || buf.length > MAX_SKIN) return null;
      const out = { id, at: Date.now(), dataUrl: `data:image/png;base64,${buf.toString('base64')}`, slim: !!(skin.metadata && skin.metadata.model === 'slim') };
      fs.writeFileSync(cache, JSON.stringify(out));
      return out;
    } catch (e) {
      log('account skin fetch failed', String((e && e.message) || e));
      return c && c.id === id ? c : null;
    }
  }

  // ส่งสกินที่ใช้อยู่ให้ม็อดหน้าเมนู (Daohang Menu) แสดงตัวละครยืนหันหลังในหน้าเมนู
  async function exportMenuSkin() {
    try {
      let buf = null, slim = false;
      const file = currentFile();
      if (file && fs.existsSync(path.join(wardrobe(), file))) {
        buf = await fsp.readFile(path.join(wardrobe(), file));
        slim = (readJsonSafe(prefFile(), {})[file] || {}).model === 'slim';
      } else {
        const acc = await accountSkin();
        if (acc && acc.dataUrl) { buf = Buffer.from(acc.dataUrl.split(',')[1], 'base64'); slim = !!acc.slim; }
      }
      const cfg = path.join(gameRoot(), 'config');
      await fsp.mkdir(cfg, { recursive: true });
      const png = path.join(cfg, 'daohangmenu-skin.png'), txt = path.join(cfg, 'daohangmenu-skin.txt');
      if (buf && isPng(buf)) {
        await fsp.writeFile(png, buf);
        await fsp.writeFile(txt, slim ? 'slim\n' : 'default\n');
      } else {
        await fsp.rm(png, { force: true });
      }
    } catch (e) {
      log('exportMenuSkin failed', String((e && e.message) || e));
    }
  }

  ipcMain.handle('skin:get', async () => {
    try {
      const file = currentFile();
      if (file) {
        const p = path.join(wardrobe(), file);
        if (fs.existsSync(p)) {
          const buf = await fsp.readFile(p);
          const pref = readJsonSafe(prefFile(), {})[file] || {};
          return { ok: true, source: 'daohangskin', file, name: pref.displayName || 'สกินของฉัน', slim: pref.model === 'slim',
            figura: pref.figuraAvatarPath && pref.figuraAvatarPath !== '__NO_FIGURA__' ? pref.figuraAvatarPath : null,
            dataUrl: `data:image/png;base64,${buf.toString('base64')}` };
        }
      }
      const acc = await accountSkin();
      if (acc) return { ok: true, source: 'account', name: 'สกินบัญชี Minecraft', slim: acc.slim, dataUrl: acc.dataUrl, figura: null };
      return { ok: false };
    } catch (e) {
      log('skin:get error', String(e && e.stack || e));
      return { ok: false };
    }
  });

  // ใส่สกินใหม่: เก็บลงตู้สกิน แล้วตั้งเป็นสกินที่ใช้อยู่ของบัญชีนี้
  ipcMain.handle('skin:set', async (_e, { data, name, slim } = {}) => {
    try {
      if (isBusy()) return { ok: false, message: 'ปิดเกมก่อนค่อยเปลี่ยนสกิน' };
      const buf = Buffer.from(data || []);
      if (!isPng(buf) || buf.length > MAX_SKIN) return { ok: false, message: 'ไฟล์สกินต้องเป็น .png ขนาดไม่เกิน 4 MB' };
      const { w, h } = pngSize(buf);
      if (w < 64 || w % 64 || (h !== w && h !== w / 2)) return { ok: false, message: `ขนาด ${w}×${h} ไม่ใช่สกิน Minecraft` };
      if (!ids().length) return { ok: false, needLogin: true, message: 'เข้าสู่ระบบ Microsoft ก่อน แล้วสกินจะผูกกับบัญชีนี้' };
      await fsp.mkdir(wardrobe(), { recursive: true });
      // ไฟล์เดิมที่เหมือนกันทุกไบต์ ใช้ซ้ำได้เลย
      let file = null;
      for (const f of await fsp.readdir(wardrobe()).catch(() => [])) {
        if (!/^[0-9a-f]{32}\.png$/i.test(f)) continue;
        const st = await fsp.stat(path.join(wardrobe(), f)).catch(() => null);
        if (st && st.size === buf.length && (await fsp.readFile(path.join(wardrobe(), f))).equals(buf)) { file = f; break; }
      }
      if (!file) {
        file = `${crypto.randomUUID().replace(/-/g, '')}.png`;
        await fsp.writeFile(path.join(wardrobe(), file), buf);
      }
      const prefs = readJsonSafe(prefFile(), {});
      prefs[file] = { ...(prefs[file] || {}), model: slim ? 'slim' : 'default', displayName: String(name || prefs[file]?.displayName || 'สกินของฉัน').slice(0, 40) };
      await writeJsonAtomic(prefFile(), prefs);
      const act = readJsonSafe(activeFile(), {});
      for (const id of ids()) act[id] = file;
      await writeJsonAtomic(activeFile(), act);
      log('skin set', file, slim ? 'slim' : 'default');
      return { ok: true, file };
    } catch (e) {
      log('skin:set error', String(e && e.stack || e));
      return { ok: false, message: 'บันทึกสกินไม่สำเร็จ' };
    }
  });

  ipcMain.handle('skin:setModel', async (_e, slim) => {
    const file = currentFile();
    if (!file || isBusy()) return { ok: false };
    const prefs = readJsonSafe(prefFile(), {});
    prefs[file] = { ...(prefs[file] || {}), model: slim ? 'slim' : 'default' };
    await writeJsonAtomic(prefFile(), prefs);
    return { ok: true };
  });

  // ---------- Figura ----------
  const insideAvatars = (rel) => {
    const root = path.resolve(avatarsDir());
    const p = path.resolve(root, String(rel || ''));
    return p.startsWith(root + path.sep) ? p : null;
  };
  ipcMain.handle('figura:list', async () => {
    const root = avatarsDir();
    const out = [];
    const walk = async (dir, depth) => {
      let ents = [];
      try { ents = await fsp.readdir(dir, { withFileTypes: true }); } catch { return; }
      if (dir !== root && ents.some(e => e.isFile() && e.name.toLowerCase() === 'avatar.json')) {
        out.push({ rel: path.relative(root, dir), name: path.basename(dir), kind: 'dir' });
        return;
      }
      for (const e of ents) {
        const p = path.join(dir, e.name);
        if (e.isFile() && /\.zip$/i.test(e.name)) out.push({ rel: path.relative(root, p), name: e.name.replace(/\.zip$/i, ''), kind: 'zip' });
        else if (e.isDirectory() && depth < 3) await walk(p, depth + 1);
      }
    };
    await walk(root, 0);
    out.sort((a, b) => a.name.localeCompare(b.name, 'th'));
    return { ok: true, avatars: out };
  });

  ipcMain.handle('figura:read', async (_e, rel) => {
    const p = insideAvatars(rel);
    if (!p || !fs.existsSync(p)) return { ok: false, message: 'ไม่พบอวาตาร์นี้แล้ว' };
    const st = await fsp.stat(p);
    if (st.isFile()) {
      if (st.size > MAX_FIGURA) return { ok: false, message: 'ไฟล์อวาตาร์ใหญ่เกินไป' };
      return { ok: true, kind: 'zip', data: await fsp.readFile(p) };
    }
    const files = [];
    let total = 0;
    const walk = async (dir, depth) => {
      for (const e of await fsp.readdir(dir, { withFileTypes: true })) {
        const q = path.join(dir, e.name);
        if (e.isDirectory() && depth < 4) await walk(q, depth + 1);
        else if (e.isFile() && /\.(bbmodel|lua|png|json)$/i.test(e.name)) {
          const s = (await fsp.stat(q)).size;
          total += s;
          if (total > MAX_FIGURA) throw new Error('อวาตาร์ใหญ่เกินไป');
          files.push({ name: path.relative(p, q).split(path.sep).join('/'), data: await fsp.readFile(q) });
        }
      }
    };
    try { await walk(p, 0); } catch (e) { return { ok: false, message: String(e.message || e) }; }
    return { ok: true, kind: 'dir', files };
  });

  // ลากไฟล์อวาตาร์ (.zip) เข้ามา: คัดลอกเข้าโฟลเดอร์ figura/avatars ให้เลือกใช้ในเกมได้ด้วย
  ipcMain.handle('figura:import', async (_e, name, data) => {
    const buf = Buffer.from(data || []);
    const base = path.basename(String(name || '')).replace(/[<>:"/\\|?*\x00-\x1f]/g, '_');
    if (!/\.zip$/i.test(base) || buf.length > MAX_FIGURA || buf.readUInt32LE(0) !== 0x04034b50) return { ok: false, message: 'รองรับไฟล์อวาตาร์ .zip เท่านั้น' };
    await fsp.mkdir(avatarsDir(), { recursive: true });
    let dest = path.join(avatarsDir(), base);
    if (fs.existsSync(dest) && !(await fsp.readFile(dest)).equals(buf)) dest = path.join(avatarsDir(), base.replace(/\.zip$/i, `-${Date.now() % 100000}.zip`));
    await fsp.writeFile(dest, buf);
    return { ok: true, rel: path.relative(avatarsDir(), dest) };
  });

  // ผูกอวาตาร์ Figura กับสกินที่ใช้อยู่ (magicskin จะเปิดอวาตาร์นี้ให้เองตอนเข้าเกม)
  ipcMain.handle('figura:bind', async (_e, rel) => {
    if (isBusy()) return { ok: false, message: 'ปิดเกมก่อน' };
    const file = currentFile();
    if (!file) return { ok: false, message: 'ตั้งสกินก่อน แล้วอวาตาร์จะผูกกับสกินนั้น' };
    if (rel && !insideAvatars(rel)) return { ok: false, message: 'ไม่พบอวาตาร์นี้' };
    const prefs = readJsonSafe(prefFile(), {});
    const cur = { ...(prefs[file] || {}) };
    if (rel) cur.figuraAvatarPath = rel; else delete cur.figuraAvatarPath;
    prefs[file] = cur;
    await writeJsonAtomic(prefFile(), prefs);
    return { ok: true };
  });

  return { exportMenuSkin };
}

module.exports = { register, dashed, offlineUuid };
