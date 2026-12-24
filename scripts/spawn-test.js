// มอนต้องไม่เกิดเอง แต่ตัวที่เสกต้องอยู่
const fs = require('fs'), path = require('path'); const g = require('../src/game'), perf = require('../src/perf');
(async () => {
  const man = JSON.parse(fs.readFileSync('modpack/manifest.json', 'utf8')), root = path.join(process.env.RUNNER_TEMP, 'bench'), mods = path.join(root, 'mods'); fs.mkdirSync(mods, { recursive: true });
  const local = ['modpack/mods', 'modpack/mods/optional'].flatMap(d => fs.readdirSync(d).filter(f => /\.jar$/i.test(f)).map(f => path.join(d, f)));
  for (const f of [...local, 'scripts/probe/zzspawn-1.jar']) fs.copyFileSync(f, path.join(mods, path.basename(f)));
  const get = async (m, dir) => { const f = m.curseforge ? await g.resolveCurseForge(m.curseforge.projectID, m.curseforge.fileID) : { url: m.url, fileName: m.fileName }; await g.download(f.url, path.join(dir, f.fileName), m.sha1 ? { sha1: m.sha1 } : {}); };
  await g.mapLimit([...man.mods.filter(m => !m.disabled), ...perf.missingPerfMods(man, local.map(f => path.basename(f)))], 8, (m) => get(m, mods));
  const java = path.join(process.env.JAVA_HOME, 'bin', 'java.exe'), versionId = await g.installGame({ root, mc: man.minecraft, loader: 'forge', loaderVersion: man.loaderVersion, javaPath: java, onStage: () => {} });
  const J = fs.readdirSync('scripts/probe').find(f => /^daohangnospawn/.test(f)); let bad = 0;
  for (const on of [false, true]) {
    for (const d of ['saves', 'config', 'crash-reports']) fs.rmSync(path.join(root, d), { recursive: true, force: true }); fs.cpSync('modpack/overrides', root, { recursive: true });
    fs.rmSync(path.join(mods, J), { force: true }); if (on) fs.copyFileSync('scripts/probe/' + J, path.join(mods, J));
    fs.writeFileSync(path.join(root, 'options.txt'), 'onboardAccessibility:false\nenableVsync:false\nmaxFps:30\n');
    const p = await g.startGame({ root, mc: man.minecraft, versionId, javaPath: java, auth: { accessToken: '0', uuid: '00000000000000000000000000000000', name: 'Tester' }, ramGb: 7, jvmArgs: perf.jvmArgs(), window: { width: 640, height: 360 } });
    let out = '', dead = false; p.stdout.on('data', d => out += d); p.stderr.on('data', d => out += d); p.on('exit', () => { dead = true; }); const t0 = Date.now(); while (!dead && !/PROBE (DONE|ERROR)/.test(out) && Date.now() - t0 < 12 * 60000) await new Promise(r => setTimeout(r, 500)); p.kill('SIGKILL');
    console.log(`=== nospawn=${on}`); console.log(out.split('\n').filter(l => /PROBE |DaohangNoSpawn/.test(l)).map(l => l.slice(0, 900)).join('\n')); if (!/PROBE DONE/.test(out)) { bad = 1; console.log(out.slice(-3000)); } await new Promise(r => setTimeout(r, 3000));
  } process.exit(bad);
})().catch((e) => { console.log('::error::' + (e.stack || e)); process.exit(1); });
