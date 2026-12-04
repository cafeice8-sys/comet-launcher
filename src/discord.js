// เข้าสู่ระบบด้วย Discord (OAuth2 แบบ implicit — ไม่ต้องมี client secret ในรันเชอร์)
// ตั้งค่าใน manifest.discordAuth = { clientId, guildId, roles: [roleId...], required: true }
// ตรวจว่าผู้เล่นอยู่ในดิสเซิร์ฟ (และมียศที่กำหนด ถ้ามี) ก่อนให้เข้าเล่น
const crypto = require('crypto');
const { BrowserWindow } = require('electron');

const REDIRECT = 'http://127.0.0.1:53134/discord';
const API = 'https://discord.com/api/v10';

function configOf(manifest) {
  const c = manifest && manifest.discordAuth;
  if (!c || !/^\d{15,22}$/.test(String(c.clientId || '')) || !/^\d{15,22}$/.test(String(c.guildId || ''))) return null;
  return {
    clientId: String(c.clientId),
    guildId: String(c.guildId),
    roles: Array.isArray(c.roles) ? c.roles.map(String).filter(r => /^\d{15,22}$/.test(r)) : [],
    required: c.required !== false
  };
}

// เปิดหน้าต่างให้ผู้เล่นกดอนุญาต แล้วดักลิงก์ที่ Discord ส่งกลับมา (มี access_token อยู่หลัง #)
function authorize(cfg, parent) {
  const state = crypto.randomBytes(16).toString('hex');
  const url = `https://discord.com/oauth2/authorize?${new URLSearchParams({
    client_id: cfg.clientId, response_type: 'token', redirect_uri: REDIRECT,
    scope: 'identify guilds.members.read', prompt: 'none', state
  })}`;
  return new Promise((resolve, reject) => {
    const w = new BrowserWindow({
      width: 1000, height: 740, minWidth: 940, parent: parent || undefined, modal: !!parent, show: true, autoHideMenuBar: true,
      title: 'เข้าสู่ระบบด้วย Discord', backgroundColor: '#1e1f22',
      webPreferences: { partition: 'persist:discord', contextIsolation: true, nodeIntegration: false, sandbox: true }
    });
    let done = false;
    const finish = (err, val) => {
      if (done) return;
      done = true;
      if (!w.isDestroyed()) w.close();
      err ? reject(err) : resolve(val);
    };
    const check = (e, target) => {
      if (!target || !target.startsWith(REDIRECT)) return;
      if (e && e.preventDefault) e.preventDefault();
      const u = new URL(target);
      const p = new URLSearchParams(u.hash.replace(/^#/, ''));
      const err = u.searchParams.get('error') || p.get('error');
      if (err) return finish(new Error(err === 'access_denied' ? 'ยกเลิกการเข้าสู่ระบบ Discord' : `Discord: ${err}`));
      if (p.get('state') !== state) return finish(new Error('ลิงก์ตอบกลับจาก Discord ไม่ถูกต้อง ลองใหม่อีกครั้ง'));
      const token = p.get('access_token');
      if (!token) return finish(new Error('Discord ไม่ได้ส่งสิทธิ์กลับมา ลองใหม่อีกครั้ง'));
      finish(null, { token, expiresAt: Date.now() + (parseInt(p.get('expires_in') || '604800', 10) - 300) * 1000 });
    };
    const wc = w.webContents;
    wc.on('will-navigate', (e, target) => check(e, target));
    wc.on('will-redirect', (e, target) => check(e, target));
    wc.on('did-navigate', (_e, target) => check(null, target));
    wc.on('did-fail-load', (_e, _c, _d, target) => check(null, target));
    wc.setWindowOpenHandler(() => ({ action: 'deny' }));
    w.on('closed', () => finish(new Error('ปิดหน้าต่างเข้าสู่ระบบ Discord ก่อนเสร็จ')));
    w.loadURL(url).catch(() => {});
  });
}

async function api(token, p) {
  const res = await fetch(`${API}${p}`, { headers: { Authorization: `Bearer ${token}`, 'User-Agent': 'CometLauncher (https://github.com/cafeice8-sys/comet-launcher, 1)' }, signal: AbortSignal.timeout(15000) });
  const text = await res.text();
  let data = null;
  try { data = text ? JSON.parse(text) : null; } catch {}
  return { status: res.status, data };
}

// ตรวจตัวตน + การเป็นสมาชิกดิสเซิร์ฟ
async function verify(cfg, token) {
  const me = await api(token, '/users/@me');
  if (me.status === 401) return { ok: false, expired: true, reason: 'การเข้าสู่ระบบ Discord หมดอายุ กดเข้าสู่ระบบใหม่' };
  if (me.status !== 200 || !me.data) return { ok: false, reason: `เช็กบัญชี Discord ไม่สำเร็จ (HTTP ${me.status})` };
  const u = me.data;
  const user = {
    id: u.id, username: u.username, name: u.global_name || u.username,
    avatar: u.avatar ? `https://cdn.discordapp.com/avatars/${u.id}/${u.avatar}.png?size=64` : `https://cdn.discordapp.com/embed/avatars/${Number((BigInt(u.id) >> 22n) % 6n)}.png`
  };
  const mem = await api(token, `/users/@me/guilds/${cfg.guildId}/member`);
  if (mem.status === 401) return { ok: false, expired: true, user, reason: 'การเข้าสู่ระบบ Discord หมดอายุ กดเข้าสู่ระบบใหม่' };
  if (mem.status === 404 || (mem.data && mem.data.code === 10004) || (mem.data && mem.data.code === 10007)) {
    return { ok: false, notMember: true, user, reason: 'บัญชี Discord นี้ยังไม่ได้อยู่ในดิสเซิร์ฟของเรา' };
  }
  if (mem.status === 429) return { ok: false, retry: true, user, reason: 'Discord ให้รอสักครู่ ลองใหม่ในอีกไม่กี่วินาที' };
  if (mem.status !== 200 || !mem.data) return { ok: false, user, reason: `เช็กดิสเซิร์ฟไม่สำเร็จ (HTTP ${mem.status})` };
  const roles = Array.isArray(mem.data.roles) ? mem.data.roles : [];
  if (cfg.roles.length && !cfg.roles.some(r => roles.includes(r))) {
    return { ok: false, noRole: true, user, reason: 'ยังไม่มียศที่ได้รับอนุญาตให้เล่นในดิสเซิร์ฟ ติดต่อแอดมิน' };
  }
  if (mem.data.nick) user.name = mem.data.nick;
  return { ok: true, user, roles };
}

module.exports = { configOf, authorize, verify, REDIRECT };
