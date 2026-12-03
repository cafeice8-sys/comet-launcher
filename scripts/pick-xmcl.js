// เลือกเวอร์ชัน @xmcl ที่เผยแพร่ถูกต้อง (บางเวอร์ชันมี dependency แบบ workspace: ที่ติดตั้งไม่ได้)
// ตรวจลึกทุกแพ็กเกจ @xmcl/* ที่ต้องใช้ แล้วล็อกเวอร์ชันที่ใช้ได้ผ่าน "overrides"
const { execSync } = require('child_process');
const fs = require('fs');

const view = (q) => {
  try {
    const out = execSync(`npm view ${q} --json`, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
    return out.trim() ? JSON.parse(out) : null;
  } catch { return null; }
};
const allVersions = {};
const cmp = (a, b) => {
  const pa = a.split('.').map(Number), pb = b.split('.').map(Number);
  for (let i = 0; i < 3; i++) if ((pa[i] || 0) !== (pb[i] || 0)) return (pa[i] || 0) - (pb[i] || 0);
  return 0;
};
// รองรับรูปแบบช่วงเวอร์ชันพื้นฐาน: *, x.y.z, ^x.y.z, ~x.y.z, >=x.y.z
const versionsInRange = (name, range) => {
  if (!allVersions[name]) {
    const list = view(`"${name}" versions`);
    allVersions[name] = (Array.isArray(list) ? list : [list]).filter(v => v && /^\d+\.\d+\.\d+$/.test(v)).sort(cmp).reverse();
  }
  const r = String(range).trim();
  if (r === '*' || r === '' || r === 'latest') return allVersions[name];
  const m = r.match(/^(\^|~|>=)?\s*(\d+)\.(\d+)\.(\d+)/);
  if (!m) return allVersions[name];
  const base = `${m[2]}.${m[3]}.${m[4]}`;
  return allVersions[name].filter(v => {
    if (cmp(v, base) < 0) return false;
    const [ma, mi] = v.split('.').map(Number);
    if (m[1] === '>=') return true;
    if (m[1] === '~') return ma === +m[2] && mi === +m[3];
    if (m[1] === '^') return +m[2] > 0 ? ma === +m[2] : (mi === +m[3]);
    return v === base;
  });
};

const chosen = {};
const trace = [];
const visiting = new Set();
function resolveClean(name, range) {
  if (chosen[name]) return chosen[name];
  if (visiting.has(name)) return 'cycle';
  visiting.add(name);
  for (const v of versionsInRange(name, range).slice(0, 30)) {
    const deps = { ...(view(`"${name}@${v}" dependencies`) || {}) };
    if (Object.values(deps).some(d => String(d).includes('workspace:'))) { trace.push(`${name}@${v}:ws`); continue; }
    let ok = true;
    for (const [d, r] of Object.entries(deps)) {
      if (d.startsWith('@xmcl/') && !resolveClean(d, r)) { ok = false; break; }
    }
    if (ok) { chosen[name] = v; visiting.delete(name); return v; }
  }
  visiting.delete(name);
  return null;
}

const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'));
process.on('uncaughtException', (e) => {
  console.log(`::error title=pick-xmcl::${String(e && e.message)} | chosen=${JSON.stringify(chosen)} | trace=${trace.slice(0, 40).join(',')} | versions(core)=${JSON.stringify((allVersions['@xmcl/core'] || []).slice(0, 8))} unzip=${JSON.stringify((allVersions['@xmcl/unzip'] || []).slice(0, 8))}`);
  process.exit(1);
});
// installer ก่อน แล้ว core ตามช่วงที่ installer ต้องการ
for (const name of ['@xmcl/installer', '@xmcl/core']) {
  const v = resolveClean(name, pkg.dependencies[name] || '*');
  if (!v) throw new Error(`no clean version for ${name}`);
  pkg.dependencies[name] = v;
}
pkg.overrides = { ...(pkg.overrides || {}) };
for (const [n, v] of Object.entries(chosen)) pkg.overrides[n] = v;
console.log(`::notice title=xmcl versions::${JSON.stringify(chosen)}`);
fs.writeFileSync('package.json', JSON.stringify(pkg, null, 2) + '\n');
