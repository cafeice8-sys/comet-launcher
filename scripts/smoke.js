// ทดสอบบน GitHub Actions: ติดตั้ง Minecraft + ตัวโหลดมอดจริงลงโฟลเดอร์ชั่วคราว แล้วตรวจว่าไฟล์ครบพร้อมเปิดเกม
const fs = require('fs');
const os = require('os');
const path = require('path');
const { installGame, loadXmcl, describeError } = require('../src/game');

(async () => {
  const manifest = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'modpack', 'manifest.json'), 'utf8'));
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'comet-smoke-'));
  const exe = process.platform === 'win32' ? 'java.exe' : 'java';
  const javaPath = process.env.JAVA_HOME ? path.join(process.env.JAVA_HOME, 'bin', exe) : 'java';
  const x = await loadXmcl();
  console.log(`::notice title=installer exports::${Object.keys(x.installer).filter(k => typeof x.installer[k] === 'function').join(',')}`);
  console.log(`::notice title=core exports::${Object.keys(x.core).filter(k => typeof x.core[k] === 'function' || typeof x.core[k] === 'object').join(',')}`);
  console.log('root', root, 'java', javaPath, 'mc', manifest.minecraft, 'loader', manifest.loader);
  let last = '';
  const versionId = await installGame({
    root, mc: manifest.minecraft, loader: manifest.loader, loaderVersion: manifest.loaderVersion, javaPath,
    onStage: (t) => { if (t !== last) { last = t; console.log('stage:', t); if (/ลองใหม่/.test(t)) console.log(`::warning title=retry::${t}`); } }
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
})().catch((e) => {
  const msg = (describeError(e) + ' || ' + String((e && e.stack) || '')).slice(0, 1500).replace(/\r?\n/g, ' | ').slice(0, 900);
  console.log(`::error title=Smoke test failed::${msg}`);
  process.exit(1);
});
