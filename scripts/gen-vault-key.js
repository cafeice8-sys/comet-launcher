// ฝังกุญแจเข้ารหัสมอดลงในรันเชอร์ตอน build (อ่านจาก GitHub secret COMET_MOD_SECRET)
// ไฟล์ที่ได้ (src/vault-key.js) ไม่ถูก commit ขึ้น GitHub
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { deriveKey } = require('../src/vault');

const secret = process.env.COMET_MOD_SECRET || '';
if (secret.length < 12) {
  // รันเชอร์ที่ต้องเปิดมอดที่ล็อก (v1.4.0 ขึ้นไป) ต้องมีกุญแจ — รุ่นก่อนหน้า build ได้โดยไม่มีระบบล็อก
  const version = require('../package.json').version.split('.').map(n => parseInt(n, 10) || 0);
  const needsKey = version[0] > 1 || (version[0] === 1 && version[1] >= 4);
  const msg = 'ยังไม่ได้ตั้งรหัสลับ COMET_MOD_SECRET (Settings > Secrets and variables > Actions)';
  if (needsKey) { console.log(`::error title=ยังไม่ได้ตั้งรหัสลับ::${msg}`); process.exit(1); }
  console.log(`::warning title=ระบบล็อกมอดยังไม่เปิด::${msg}`);
  try { fs.rmSync(path.join(__dirname, '..', 'src', 'vault-key.js'), { force: true }); } catch {}
  try { fs.rmSync(path.join(__dirname, '..', 'src', 'obf-key.js'), { force: true }); } catch {}
  process.exit(0);
}

function embed(outFile, key) {
  const mask = crypto.randomBytes(32);
  const mixed = Buffer.from(key.map((b, i) => b ^ mask[i]));
  const parts = [mask.toString('base64'), mixed.toString('base64')];
  const src = `// generated at build time — do not commit
const p = ${JSON.stringify(parts)};
module.exports = () => { const a = Buffer.from(p[0], 'base64'), b = Buffer.from(p[1], 'base64'); return Buffer.from(a.map((x, i) => x ^ b[i])); };
`;
  fs.writeFileSync(path.join(__dirname, '..', 'src', outFile), src);
  return crypto.createHash('sha256').update(key).digest('hex').slice(0, 8);
}

const vaultKey = deriveKey(secret);
// กุญแจซ่อน IP เซิร์ฟ: แยกจากกุญแจมอด (คนละ label) จาก secret เดียวกัน
const obfKey = crypto.createHash('sha256').update(`comet-server-obf-v1|${secret}`, 'utf8').digest();
console.log('vault key embedded', embed('vault-key.js', vaultKey));
console.log('obf key embedded', embed('obf-key.js', obfKey));
