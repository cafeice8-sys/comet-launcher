// ฝังกุญแจเข้ารหัสมอดลงในรันเชอร์ตอน build (อ่านจาก GitHub secret COMET_MOD_SECRET)
// ไฟล์ที่ได้ (src/vault-key.js) ไม่ถูก commit ขึ้น GitHub
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { deriveKey } = require('../src/vault');

const secret = process.env.COMET_MOD_SECRET || '';
if (secret.length < 12) {
  console.log('::error title=ยังไม่ได้ตั้งรหัสลับ::เพิ่ม repository secret ชื่อ COMET_MOD_SECRET (ยาวอย่างน้อย 12 ตัว) ที่ Settings > Secrets and variables > Actions');
  process.exit(1);
}
const key = deriveKey(secret);
const mask = crypto.randomBytes(32);
const mixed = Buffer.from(key.map((b, i) => b ^ mask[i]));
const parts = [mask.toString('base64'), mixed.toString('base64')];
const src = `// generated at build time — do not commit
const p = ${JSON.stringify(parts)};
module.exports = () => { const a = Buffer.from(p[0], 'base64'), b = Buffer.from(p[1], 'base64'); return Buffer.from(a.map((x, i) => x ^ b[i])); };
`;
fs.writeFileSync(path.join(__dirname, '..', 'src', 'vault-key.js'), src);
console.log('vault key embedded, fingerprint', crypto.createHash('sha256').update(key).digest('hex').slice(0, 8));
