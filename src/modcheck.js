// ตรวจไฟล์มอดก่อนเผยแพร่: ต้องเป็นมอด Forge ที่รองรับ Minecraft เวอร์ชันของแพ็ก
const { zipEntries, readZipEntry } = require('./vault');

const cmp = (a, b) => {
  const pa = String(a).split(/[.-]/).map(n => parseInt(n, 10) || 0), pb = String(b).split(/[.-]/).map(n => parseInt(n, 10) || 0);
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) { const d = (pa[i] || 0) - (pb[i] || 0); if (d) return d; }
  return 0;
};

// ช่วงเวอร์ชันแบบ Maven เช่น [1.20.1,1.21) หรือ [1.19.2] — คืน true ถ้า ver อยู่ในช่วง
function inRange(range, ver) {
  const r = String(range || '').trim();
  if (!r || r === '*' || r.includes('${')) return true;
  if (!/^[[(]/.test(r)) return cmp(ver, r) >= 0; // "1.20" = ตั้งแต่ 1.20 ขึ้นไป
  const clauses = r.match(/[[(][^\])]*[\])]/g) || [];
  return clauses.some((c) => {
    const lo = c[0] === '[', hi = c[c.length - 1] === ']';
    const body = c.slice(1, -1);
    if (!body.includes(',')) return cmp(ver, body.trim()) === 0;
    const [a, b] = body.split(',').map(s => s.trim());
    if (a && (lo ? cmp(ver, a) < 0 : cmp(ver, a) <= 0)) return false;
    if (b && (hi ? cmp(ver, b) > 0 : cmp(ver, b) >= 0)) return false;
    return true;
  });
}

// คืนข้อความปัญหา หรือ null ถ้าใช้ได้
function checkModJar(buf, mc, loader = 'forge') {
  let entries;
  try { entries = zipEntries(buf); } catch { return 'ไฟล์เสียหรือไม่ใช่ไฟล์ .jar'; }
  const has = (n) => entries.has(n);
  if (loader === 'forge') {
    if (!has('META-INF/mods.toml')) {
      if (has('fabric.mod.json') || has('quilt.mod.json')) return 'เป็นมอดของ Fabric/Quilt ใช้กับ Forge ไม่ได้';
      if (has('META-INF/neoforge.mods.toml')) return 'เป็นมอดของ NeoForge (Minecraft 1.20.2 ขึ้นไป) ใช้กับ Forge 1.20.1 ไม่ได้';
      if (has('mcmod.info')) return 'เป็นมอด Forge รุ่นเก่ามาก (1.12 หรือต่ำกว่า)';
      return null; // ไลบรารีธรรมดา
    }
    let toml = '';
    try { toml = (readZipEntry(buf, entries, 'META-INF/mods.toml') || '').toString('utf8'); } catch { return null; }
    for (const block of toml.split(/\[\[\s*dependencies/).slice(1)) {
      const body = block.split(/\n\s*\[/)[0];
      if (!/modId\s*=\s*["']minecraft["']/.test(body)) continue;
      const m = /versionRange\s*=\s*["']([^"']+)["']/.exec(body);
      if (m && !inRange(m[1], mc)) return `ทำมาสำหรับ Minecraft ${m[1]} ไม่ใช่ ${mc}`;
    }
  }
  return null;
}

module.exports = { checkModJar, inRange };
