// Comet Vault: เข้ารหัสไฟล์มอดของแพ็ก (AES-256-GCM)
// รูปแบบไฟล์ .cmx = "CMX1" + IV 12 ไบต์ + ข้อมูลที่เข้ารหัส + แท็ก 16 ไบต์
// ฝั่งเกมถอดรหัสใน RAM ด้วยมอด comet-guard (guard-mod/) ไม่เขียน .jar จริงลงเครื่อง
const crypto = require('crypto');
const zlib = require('zlib');

const MAGIC = Buffer.from('CMX1', 'ascii');

function deriveKey(secret) {
  return crypto.createHash('sha256').update(`comet-vault-v1|${secret}`, 'utf8').digest();
}

function encrypt(key, buf) {
  const iv = crypto.randomBytes(12);
  const c = crypto.createCipheriv('aes-256-gcm', key, iv);
  const ct = Buffer.concat([c.update(buf), c.final()]);
  return Buffer.concat([MAGIC, iv, ct, c.getAuthTag()]);
}

function decrypt(key, blob) {
  if (blob.length < 32 || !blob.subarray(0, 4).equals(MAGIC)) throw new Error('ไม่ใช่ไฟล์ Comet Vault');
  const d = crypto.createDecipheriv('aes-256-gcm', key, blob.subarray(4, 16));
  d.setAuthTag(blob.subarray(blob.length - 16));
  return Buffer.concat([d.update(blob.subarray(16, blob.length - 16)), d.final()]);
}

// กุญแจถูกฝังตอน build (scripts/gen-vault-key.js) จาก GitHub secret — ไม่อยู่ในโค้ดบน GitHub
function loadKey() {
  try {
    const k = require('./vault-key');
    const key = typeof k === 'function' ? k() : null;
    return key && key.length === 32 ? key : null;
  } catch {
    return null;
  }
}

// ---------- อ่าน zip แบบง่าย (ใช้ตรวจว่า jar ไหนเข้ารหัสได้) ----------
function zipEntries(buf) {
  const min = Math.max(0, buf.length - 65557);
  let eocd = -1;
  for (let i = buf.length - 22; i >= min; i--) {
    if (buf.readUInt32LE(i) === 0x06054b50) { eocd = i; break; }
  }
  if (eocd < 0) throw new Error('ไฟล์ jar เสีย (ไม่พบสารบัญ zip)');
  const count = buf.readUInt16LE(eocd + 10);
  let p = buf.readUInt32LE(eocd + 16);
  const out = new Map();
  for (let n = 0; n < count && p + 46 <= buf.length; n++) {
    if (buf.readUInt32LE(p) !== 0x02014b50) break;
    const method = buf.readUInt16LE(p + 10);
    const csize = buf.readUInt32LE(p + 20);
    const nameLen = buf.readUInt16LE(p + 28);
    const extraLen = buf.readUInt16LE(p + 30);
    const commentLen = buf.readUInt16LE(p + 32);
    const local = buf.readUInt32LE(p + 42);
    const name = buf.toString('utf8', p + 46, p + 46 + nameLen);
    out.set(name, { method, csize, local });
    p += 46 + nameLen + extraLen + commentLen;
  }
  return out;
}

function readZipEntry(buf, entries, name) {
  const e = entries.get(name);
  if (!e || buf.readUInt32LE(e.local) !== 0x04034b50) return null;
  const start = e.local + 30 + buf.readUInt16LE(e.local + 26) + buf.readUInt16LE(e.local + 28);
  const raw = buf.subarray(start, start + e.csize);
  if (e.method === 0) return Buffer.from(raw);
  if (e.method === 8) return zlib.inflateRawSync(raw);
  return null;
}

// jar บางแบบต้องอยู่ในโฟลเดอร์ mods ตรง ๆ (ตัวโหลดระดับต่ำ/ไลบรารีของ Forge) เข้ารหัสไม่ได้
const SERVICE_FILES = [
  'META-INF/services/cpw.mods.modlauncher.api.ITransformationService',
  'META-INF/services/net.minecraftforge.forgespi.locating.IModLocator',
  'META-INF/services/net.minecraftforge.forgespi.locating.IDependencyLocator',
  'META-INF/services/net.minecraftforge.forgespi.language.IModLanguageProvider',
  'META-INF/services/net.minecraftforge.fml.loading.ImmediateWindowProvider'
];
function plainReason(buf) {
  let entries;
  try { entries = zipEntries(buf); } catch (e) { return e.message; }
  if (!entries.has('META-INF/mods.toml')) return 'ไม่ใช่มอด Forge ปกติ (ไม่มี mods.toml)';
  for (const s of SERVICE_FILES) if (entries.has(s)) return 'เป็นมอดระบบโหลดของ Forge';
  try {
    const mf = readZipEntry(buf, entries, 'META-INF/MANIFEST.MF');
    const m = mf && /^FMLModType:\s*(\S+)/mi.exec(mf.toString('utf8'));
    if (m && m[1] !== 'MOD') return `เป็นไลบรารี (${m[1]})`;
  } catch {}
  return null;
}

module.exports = { deriveKey, encrypt, decrypt, loadKey, plainReason, zipEntries, readZipEntry };
