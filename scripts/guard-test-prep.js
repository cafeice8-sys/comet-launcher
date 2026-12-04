// CI: เตรียมมอดของแพ็ก (ที่ไม่ใช่ CurseForge) สำหรับทดสอบ comet-guard บน Forge server
// ใช้กุญแจสุ่ม (ไม่ใช่กุญแจจริงของแพ็ก)
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const vault = require('../src/vault');

// โหมดตัดมอดฝั่ง client ออก: node guard-test-prep.js --exclude <plainDir> <lockedDir> <outDir> <modid...>
if (process.argv[2] === '--exclude') {
  const [, , , plainDir, lockedDir, outDir, ...ids] = process.argv;
  fs.mkdirSync(outDir, { recursive: true });
  for (const f of fs.readdirSync(plainDir)) {
    const buf = fs.readFileSync(path.join(plainDir, f));
    let toml = '';
    try { const e = vault.zipEntries(buf); toml = (vault.readZipEntry(buf, e, 'META-INF/mods.toml') || '').toString('utf8'); } catch {}
    if (ids.some(id => new RegExp(`modId\\s*=\\s*"${id}"`).test(toml))) {
      fs.renameSync(path.join(plainDir, f), path.join(outDir, f));
      fs.rmSync(path.join(lockedDir, `${f}.cmx`), { force: true });
      console.log(`excluded client-only ${f}`);
    }
  }
  process.exit(0);
}

(async () => {
  const [plainDir, vaultDir, keyFile] = process.argv.slice(2);
  fs.mkdirSync(plainDir, { recursive: true });
  fs.mkdirSync(vaultDir, { recursive: true });
  const key = crypto.randomBytes(32);
  fs.writeFileSync(keyFile, key.toString('base64'));
  const root = path.join(__dirname, '..');
  const manifest = JSON.parse(fs.readFileSync(path.join(root, 'modpack', 'manifest.json'), 'utf8'));
  const jars = [];
  for (const f of fs.readdirSync(path.join(root, 'modpack', 'mods'))) {
    if (/\.jar$/i.test(f)) jars.push({ name: f, buf: fs.readFileSync(path.join(root, 'modpack', 'mods', f)) });
  }
  for (const m of [...(manifest.mods || []), ...(manifest.vault || [])]) {
    if (!m.url || m.curseforge || !m.fileName) continue;
    const res = await fetch(m.url, { redirect: 'follow' });
    if (!res.ok) { console.log(`::warning::download failed ${m.fileName} ${res.status}`); continue; }
    let buf = Buffer.from(await res.arrayBuffer());
    if (buf.subarray(0, 4).toString() === 'CMX1') { console.log(`skip already locked ${m.fileName}`); continue; }
    jars.push({ name: m.fileName, buf });
  }
  const only = (process.env.GUARD_TEST_ONLY || '').split(',').filter(Boolean);
  for (const j of jars) {
    if (only.length && !only.some(o => j.name.startsWith(o))) continue;
    const reason = vault.plainReason(j.buf);
    fs.writeFileSync(path.join(plainDir, j.name), j.buf);
    if (reason) { console.log(`plain only: ${j.name} (${reason})`); continue; }
    const enc = vault.encrypt(key, j.buf);
    if (!vault.decrypt(key, enc).equals(j.buf)) throw new Error('roundtrip failed ' + j.name);
    fs.writeFileSync(path.join(vaultDir, `${j.name}.cmx`), enc);
    console.log(`locked ${j.name} ${j.buf.length}`);
  }
})().catch((e) => { console.log(`::error::${e.message}`); process.exit(1); });
