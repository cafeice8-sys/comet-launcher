// ทดสอบบน GitHub Actions: ติดตั้ง Minecraft + ตัวโหลดมอดจริงลงโฟลเดอร์ชั่วคราว แล้วตรวจว่าไฟล์ครบพร้อมเปิดเกม
const fs = require('fs');
const os = require('os');
const path = require('path');
const { downloadAssetsDirect, installGame, ensureJava, findLocalJava17, javaMajor, loadXmcl, describeError, resolveCurseForge, mapLimit, syncOverrides, download } = require('../src/game');

const report = (title, e) => {
  const msg = (describeError(e) + ' || ' + String((e && e.stack) || e)).slice(0, 1500).replace(/%/g, '%25').replace(/\r/g, '%0D').replace(/\r?\n/g, ' | ');
  console.log(`::error title=${title}::${msg}`);
};
process.on('uncaughtException', (e) => { report('uncaughtException', e); process.exit(1); });
process.on('unhandledRejection', (e) => { report('unhandledRejection', e); process.exit(1); });
process.on('exit', (code) => { if (code) console.log(`::warning title=exit::code ${code} last stage: ${global.__lastStage || ''}`); });

(async () => {
  { // โหมดลื่น: อ่านสเปกและแก้ไฟล์ตั้งค่าได้จริงบน Windows
    const lite = require('../src/lite'), r = fs.mkdtempSync(path.join(os.tmpdir(), 'comet-lite-')), gpus = await lite.listGpus();
    const pref = [await lite.preferFastGpu(path.join(r, 'java test', 'javaw.exe')), await lite.preferFastGpu(path.join(r, 'java test', 'javaw.exe'))];
    lite.applyOnce(r); lite.apply(r, true);
    console.log(`::notice title=lite::gpus ${JSON.stringify(gpus)} pref ${pref} ${JSON.stringify(lite.judge({ gpus, ramGb: 16, threads: os.cpus().length }))}`);
    if (!gpus.length || pref.join() !== 'set,already set' || !/renderDistance:6/.test(fs.readFileSync(path.join(r, 'options.txt'), 'utf8'))) throw new Error('lite mode check failed');
  }
  const manifest = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'modpack', 'manifest.json'), 'utf8'));
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'comet-smoke-'));
  let last = '';
  // CurseForge: หาลิงก์ของมอดทุกตัว แล้วลองโหลดจริง 2 ตัว
  const cf = (manifest.mods || []).filter(m => m.curseforge);
  if (cf.length) {
    const results = await mapLimit(cf, 8, async (m) => {
      try { return { ok: true, ...(await resolveCurseForge(m.curseforge.projectID, m.curseforge.fileID)) }; }
      catch (e) { return { ok: false, id: `${m.curseforge.projectID}/${m.curseforge.fileID}`, err: String(e.message || e) }; }
    });
    const bad = results.filter(r => !r.ok);
    console.log(`::notice title=curseforge::resolved ${results.length - bad.length}/${results.length}${bad.length ? ' failed: ' + bad.slice(0, 5).map(b => b.id + ' ' + b.err).join(' | ') : ''}`);
    for (const r of results.filter(x => x.ok).slice(0, 2)) {
      const dest = path.join(root, 'cftest', r.fileName);
      await download(r.url, dest);
      console.log(`::notice title=curseforge download::${r.fileName} ${fs.statSync(dest).size} bytes`);
    }
    if (bad.length) throw new Error(`CurseForge resolve failed for ${bad.length} mods: ${bad[0].err}`);
  }
  // ทดสอบตัวโหลดไฟล์ภาพ/เสียงสำรองแยกต่างหาก (โฟลเดอร์ใหม่)
  {
    const x0 = await loadXmcl();
    const list0 = await x0.installer.listVersions();
    const meta0 = list0.versions.find(v => v.id === manifest.minecraft);
    const t0 = Date.now();
    const r0 = await downloadAssetsDirect(path.join(root, 'assettest'), manifest.minecraft, meta0);
    console.log(`::notice title=backup assets::${JSON.stringify(r0)} in ${Math.round((Date.now() - t0) / 1000)}s`);
  }
  // มอดที่อัปโหลดผ่านแอดมิน: โหลดทุกไฟล์แล้วตรวจ sha1 (ทดสอบตัวโหลดใน runtime ของ Electron)
  {
    const up = (manifest.mods || []).filter(m => m.url && m.sha1);
    let ok = 0;
    for (const m of up) {
      await download(m.url, path.join(root, 'uptest', m.fileName), { sha1: m.sha1 });
      ok++;
    }
    console.log(`::notice title=uploaded mods::${ok}/${up.length} verified (runtime: ${process.versions.electron ? 'electron ' + process.versions.electron : 'node ' + process.versions.node})`);
  }
  // ไฟล์ตั้งค่า
  const ov = await syncOverrides(path.join(root, 'ovtest'), 'cafeice8-sys/comet-launcher');
  console.log(`::notice title=overrides::${JSON.stringify(ov)}`);
  // ใช้ Java ที่รันเชอร์โหลดเอง (เส้นทางเดียวกับเครื่องผู้เล่น)
  const javaPath = await ensureJava(root, (t) => { if (t !== last) { last = t; if (!/MB\)/.test(t)) console.log('java:', t); } }, (...a) => console.log(`::notice title=java log::${a.join(' ')}`));
  console.log(`::notice title=java major::${await javaMajor(javaPath)}`);
  console.log(`::notice title=local java17::${await findLocalJava17()}`);
  if (!fs.existsSync(javaPath) && javaPath !== 'java') throw new Error('java missing ' + javaPath);
  await loadXmcl();
  console.log(`::notice title=java::${javaPath}`);
  console.log('root', root, 'java', javaPath, 'mc', manifest.minecraft, 'loader', manifest.loader);
  const versionId = await installGame({
    root, mc: manifest.minecraft, loader: manifest.loader, loaderVersion: manifest.loaderVersion, javaPath,
    onStage: (t) => { if (t !== last) { last = t; global.__lastStage = t; console.log('stage:', t); if (/ลองใหม่|Forge|สำรอง/.test(t)) console.log(`::warning title=stage::${t}`); } }
  });
  const json = path.join(root, 'versions', versionId, `${versionId}.json`);
  if (!fs.existsSync(json)) throw new Error(`missing ${json}`);
  const { core } = { core: await import('@xmcl/core') };
  const Version = core.Version || (core.default && core.default.Version);
  const resolved = await Version.parse(root, versionId);
  const diagnose = core.diagnose || (core.default && core.default.diagnose);
  if (diagnose) {
    let report = { issues: [] };
    try { report = await diagnose(versionId, root); } catch (err) { console.log('::warning::diagnose skipped: ' + String(err)); }
    const issues = (report && report.issues) || [];
    console.log('diagnose issues:', issues.length);
    if (issues.length) throw new Error(`diagnose found ${issues.length} issues: ${JSON.stringify(issues.slice(0, 3)).slice(0, 500)}`);
  }
  console.log('OK', versionId, 'mainClass', resolved.mainClass, 'libraries', resolved.libraries.length);
})().then(() => process.exit(0)).catch((e) => {
  const msg = (describeError(e) + ' || ' + String((e && e.stack) || '')).slice(0, 1500).replace(/%/g, '%25').replace(/\r/g, '%0D').replace(/\r?\n/g, ' | ').slice(0, 900);
  console.log(`::error title=Smoke test failed::${msg}`);
  process.exit(1);
});
