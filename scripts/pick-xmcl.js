// เลือกเวอร์ชัน @xmcl ล่าสุดที่เผยแพร่ถูกต้อง (บางเวอร์ชันมี dependency แบบ workspace: ที่ติดตั้งไม่ได้)
const { execSync } = require('child_process');
const fs = require('fs');
const view = (q) => JSON.parse(execSync(`npm view ${q} --json`, { encoding: 'utf8' }) || 'null');
const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'));
for (const name of ['@xmcl/core', '@xmcl/installer']) {
  const versions = view(`${name} versions`).filter(v => !v.includes('-')).reverse();
  let picked = null;
  for (const v of versions.slice(0, 40)) {
    const deps = { ...(view(`${name}@${v} dependencies`) || {}), ...(view(`${name}@${v} peerDependencies`) || {}) };
    if (!Object.values(deps).some(d => String(d).includes('workspace:'))) { picked = v; break; }
  }
  if (!picked) throw new Error(`no clean version for ${name}`);
  pkg.dependencies[name] = picked;
  console.log(`::notice title=${name}::${picked}`);
}
fs.writeFileSync('package.json', JSON.stringify(pkg, null, 2) + '\n');
