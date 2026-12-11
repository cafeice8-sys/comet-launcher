// ซ่อน IP เซิร์ฟเวอร์ไม่ให้อยู่เป็นข้อความธรรมดาใน manifest สาธารณะบน GitHub
// (กันคนที่โหลด/ส่องรีโปเห็น IP แล้วไปยิงเซิร์ฟ) — AES-256-GCM
// กุญแจมาจาก GitHub secret COMET_MOD_SECRET ตอน build (ไม่อยู่ในซอร์สบนรีโป)
// ถ้ายังไม่ได้ตั้ง secret: ถอด/เข้ารหัสไม่ได้ จะ fallback ใช้ host/port ธรรมดา (IP ยังไม่ถูกซ่อนในรีโป)
const crypto = require('crypto');
const MAGIC = Buffer.from('CSV1', 'ascii');

function loadKey() {
  try {
    const k = require('./obf-key');
    const key = typeof k === 'function' ? k() : null;
    return key && key.length === 32 ? key : null;
  } catch {
    return null;
  }
}
const hasKey = () => !!loadKey();

function encServer(text) {
  const key = loadKey();
  if (!key) throw new Error('no obf key');
  const iv = crypto.randomBytes(12);
  const c = crypto.createCipheriv('aes-256-gcm', key, iv);
  const ct = Buffer.concat([c.update(String(text), 'utf8'), c.final()]);
  return Buffer.concat([MAGIC, iv, ct, c.getAuthTag()]).toString('base64');
}

function decServer(b64) {
  const key = loadKey();
  if (!key) throw new Error('no obf key');
  const blob = Buffer.from(String(b64), 'base64');
  if (blob.length < 32 || !blob.subarray(0, 4).equals(MAGIC)) throw new Error('bad server blob');
  const d = crypto.createDecipheriv('aes-256-gcm', key, blob.subarray(4, 16));
  d.setAuthTag(blob.subarray(blob.length - 16));
  return Buffer.concat([d.update(blob.subarray(16, blob.length - 16)), d.final()]).toString('utf8');
}

// คืน {name, host, port} จาก manifest.server (รองรับทั้งแบบเข้ารหัส enc และแบบเก่า host/port)
function resolveServer(server) {
  if (!server || typeof server !== 'object') return null;
  if (server.enc) {
    try {
      const [host, port] = decServer(server.enc).split(':');
      if (host) return { name: server.name || 'Comet MC', host, port: Number(port) || 25565 };
    } catch {}
  }
  if (server.host) return { name: server.name || 'Comet MC', host: server.host, port: Number(server.port) || 25565 };
  return server.name ? { name: server.name } : null;
}

module.exports = { encServer, decServer, resolveServer, hasKey, loadKey };
