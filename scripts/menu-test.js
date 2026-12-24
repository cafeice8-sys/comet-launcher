// จำลองเข้าเซิร์ฟไม่ติด/หลุด แล้วกลับหน้าเมนู: หน้าเมนูต้องกลับมาใช้ได้ ไม่ใช่จอดำ
const fs = require('fs'), path = require('path');
const g = require('../src/game'), perf = require('../src/perf');
(async () => {
  const man = JSON.parse(fs.readFileSync('modpack/manifest.json', 'utf8')), root = path.join(process.env.RUNNER_TEMP, 'menu'), mods = path.join(root, 'mods');
  fs.mkdirSync(mods, { recursive: true }); fs.mkdirSync(path.join(root, 'config'), { recursive: true });
  for (const f of [process.env.MENU_JAR, 'scripts/probe/zzmenu-1.jar']) fs.copyFileSync(f, path.join(mods, path.basename(f)));
  fs.writeFileSync(path.join(root, 'config', 'daohangmenu-server.txt'), '127.0.0.1:1\n');
  fs.writeFileSync(path.join(root, 'options.txt'), ['onboardAccessibility:false', 'enableVsync:false', 'maxFps:60', 'pauseOnLostFocus:false'].join('\n') + '\n');
  const java = path.join(process.env.JAVA_HOME, 'bin', 'java.exe');
  const versionId = await g.installGame({ root, mc: man.minecraft, loader: 'forge', loaderVersion: man.loaderVersion, javaPath: java, onStage: () => {} });
  const p = await g.startGame({ root, mc: man.minecraft, versionId, javaPath: java, auth: { accessToken: '0', uuid: '00000000000000000000000000000000', name: 'Tester' }, ramGb: 4, jvmArgs: perf.jvmArgs(), window: { width: 1280, height: 720 } });
  let out = ''; await new Promise((r) => { const t = setTimeout(() => { p.kill('SIGKILL'); r(); }, 12 * 60000); const add = (d) => { out += d; if (/PROBE DONE/.test(out)) p.kill('SIGKILL'); }; p.stdout.on('data', add); p.stderr.on('data', add); p.on('exit', () => { clearTimeout(t); r(); }); });
  const lines = out.split('\n').filter(l => /PROBE /.test(l)).map(l => l.replace(/.*PROBE /, '').trim().slice(0, 300));
  console.log('=== PROBE\n' + lines.join('\n'));
  console.log(`::notice title=${path.basename(process.env.MENU_JAR)}::${lines.join(' | ')}`);
  if (fs.existsSync(path.join(root, 'probe'))) fs.cpSync(path.join(root, 'probe'), 'probe-out', { recursive: true });
  if (!/PROBE DONE/.test(out)) { console.log(out.slice(-3000)); process.exit(1); } process.exit(0);
})().catch((e) => { console.log('::error::' + (e.stack || e)); process.exit(1); });
