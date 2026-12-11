// CI: เข้ารหัส IP เซิร์ฟใน manifest สาธารณะ (ลบ host/port ธรรมดา) ด้วยกุญแจจาก COMET_MOD_SECRET
// รูปแบบตรงกับ src/obf.js: "CSV1" + IV 12 ไบต์ + ข้อมูล AES-256-GCM + แท็ก 16 ไบต์ (base64)
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const secret = process.env.COMET_MOD_SECRET || '';
if (secret.length < 12) {
  console.log('::error title=ยังไม่ได้ตั้งรหัสลับ::ยังไม่พบ COMET_MOD_SECRET (ตั้งที่ Settings > Secrets and variables > Actions)');
  process.exit(1);
}
const key = crypto.createHash('sha256').update(`comet-server-obf-v1|${secret}`, 'utf8').digest();
const MAGIC = Buffer.from('CSV1', 'ascii');
function encServer(text) {
  const iv = crypto.randomBytes(12);
  const c = crypto.createCipheriv('aes-256-gcm', key, iv);
  const ct = Buffer.concat([c.update(String(text), 'utf8'), c.final()]);
  return Buffer.concat([MAGIC, iv, ct, c.getAuthTag()]).toString('base64');
}

const p = path.join(__dirname, '..', 'modpack', 'manifest.json');
const m = JSON.parse(fs.readFileSync(p, 'utf8'));
const s = m.server || {};
if (s.enc && !s.host) { console.log('::notice::IP ถูกเข้ารหัสอยู่แล้ว ไม่ต้องทำซ้ำ'); process.exit(0); }
if (!s.host) { console.log('::error::ไม่พบ IP เซิร์ฟใน manifest (server.host)'); process.exit(1); }

const enc = encServer(`${s.host}:${Number(s.port) || 25565}`);
m.server = { name: s.name || 'Comet MC', enc };
const pa = String(m.version || '1.0.0').split('.').map(n => parseInt(n, 10) || 0);
while (pa.length < 3) pa.push(0);
pa[2] += 1;
m.version = pa.slice(0, 3).join('.');
fs.writeFileSync(p, `${JSON.stringify(m, null, 2)}\n`);
console.log(`::notice title=ปิด IP แล้ว::เข้ารหัส IP เซิร์ฟใน manifest เรียบร้อย แพ็ก v${m.version}`);
