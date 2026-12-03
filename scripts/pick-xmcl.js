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
const versionsInRange = (name, range) => {
  const r = view(`"${name}@${range}" version`);
  return (Array.isArray(r) ? r : [r]).filter(v => v && !String(v).includes('-')).reverse();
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
  console.log(`::error title=pick-xmcl::${String(e && e.message)} | chosen=${JSON.stringify(chosen)} | trace=${trace.slice(0, 40).join(',')} | versions(core)=${JSON.stringify(versionsInRange('@xmcl/core', '*').slice(0, 5))}`);
  process.exit(1);
});
for (const name of ['@xmcl/core', '@xmcl/installer']) {
  const v = resolveClean(name, '*');
  if (!v) throw new Error(`no clean version for ${name}`);
  pkg.dependencies[name] = v;
}
pkg.overrides = { ...(pkg.overrides || {}) };
for (const [n, v] of Object.entries(chosen)) pkg.overrides[n] = v;
console.log(`::notice title=xmcl versions::${JSON.stringify(chosen)}`);
fs.writeFileSync('package.json', JSON.stringify(pkg, null, 2) + '\n');
