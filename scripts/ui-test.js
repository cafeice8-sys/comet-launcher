// วัดหน้าโหลด หน้าเมนู และหน้าต่างในเกม
const fs = require('fs'), path = require('path'), { spawn } = require('child_process'), g = require('../src/game'), perf = require('../src/perf'), lite = require('../src/lite');
const DYN = (r, on) => lite.editFile(r, 'config/modernfix-mixins.properties', { 'mixin.perf.dynamic_resources': on });
const SETS = { focus: { dyn: true, jvm: ['-Dprobe.pause=esc'] }, inv: { dyn: true, jvm: ['-Dprobe.pause=inv'] }, legacy: { jvm: ['-Ddaohang.apart=false'], dyn: true }, apart: { dyn: true }, apart2: { dyn: true } };
(async () => {
  const man = JSON.parse(fs.readFileSync('modpack/manifest.json', 'utf8')), root = path.join(process.env.RUNNER_TEMP, 'bench'), mods = path.join(root, 'mods'); fs.mkdirSync(mods, { recursive: true }); fs.mkdirSync('probe-out', { recursive: true });
  const local = ['modpack/mods', 'modpack/mods/optional'].flatMap(d => fs.readdirSync(d).filter(f => /\.jar$/i.test(f)).map(f => path.join(d, f)));
  for (const f of [...local, 'scripts/probe/zzworld-5.jar']) fs.copyFileSync(f, path.join(mods, path.basename(f)));
  const get = async (m) => { const f = m.curseforge ? await g.resolveCurseForge(m.curseforge.projectID, m.curseforge.fileID) : { url: m.url, fileName: m.fileName }; const to = path.join(mods, f.fileName); if (!fs.existsSync(to)) await g.download(f.url, to, m.sha1 ? { sha1: m.sha1 } : {}); };
  await g.mapLimit([...man.mods.filter(m => !m.disabled), ...perf.missingPerfMods(man, local.map(f => path.basename(f)))], 8, get);
  const java = path.join(process.env.JAVA_HOME, 'bin', 'java.exe'), versionId = await g.installGame({ root, mc: man.minecraft, loader: 'forge', loaderVersion: man.loaderVersion, javaPath: java, onStage: () => {} });
  for (const name of process.env.ORDER.split(',')) {
    const s = SETS[name]; for (const d of ['saves', 'config', 'crash-reports', 'options.txt']) fs.rmSync(path.join(root, d), { recursive: true, force: true });
    fs.cpSync('modpack/overrides', root, { recursive: true }); fs.cpSync('world-out', path.join(root, 'saves', 'daohang'), { recursive: true }); fs.copyFileSync('scripts/probe/ui.txt', path.join(root, 'mmo.txt')); if (s.dyn) DYN(root, true);
    fs.writeFileSync(path.join(root, 'options.txt'), ['onboardAccessibility:false', 'enableVsync:false', 'maxFps:120', 'renderDistance:6', 'simulationDistance:5'].join('\n') + '\n');
    const desk = spawn('powershell', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', 'scripts/probe/desk.ps1', path.resolve('desk_' + name), root], { stdio: 'inherit' });
    const p = await g.startGame({ root, mc: man.minecraft, versionId, javaPath: java, auth: { accessToken: '0', uuid: '00000000000000000000000000000000', name: 'Tester' }, ramGb: 6, minGb: perf.START_GB, jvmArgs: [...perf.jvmArgs(), '-Ddaohang.diag=true', ...(s.jvm || [])], window: { width: 854, height: 480 } });
    let out = '', dead = false; p.stdout.on('data', d => out += d); p.stderr.on('data', d => out += d); p.on('exit', () => { dead = true; });
    const t0 = Date.now(); while (!dead && !/PROBE (DONE|ERROR)/.test(out) && Date.now() - t0 < 12 * 60000) await new Promise(r => setTimeout(r, 500)); p.kill('SIGKILL'); desk.kill(); await new Promise(r => setTimeout(r, 4000));
    console.log(`##### ${name}\n` + out.split('\n').filter(l => /PROBE (STEP|FPS|HEAP|ERROR|menu|TITLE|SCREEN|in world)|DaohangLoading|daohangcrowd|DaohangCrowd|DaohangMenu|LEFT|VEIL|^STALL|Comet loading/.test(l)).map(l => l.replace(/.*PROBE /, '').trim().slice(0, 900)).join('\n'));
    if (!/DONE/.test(out)) { const cr = path.join(root, 'crash-reports'); if (fs.existsSync(cr)) for (const f of fs.readdirSync(cr)) console.log('=== CRASH', fs.readFileSync(path.join(cr, f), 'utf8').slice(0, 4000)); console.log(out.slice(-3000)); }
const dd = 'desk_' + name; if (fs.existsSync(dd)) { const all = fs.readdirSync(dd).sort(), jj = all.filter(f => f[0] === 'j'); console.log('shots', jj.join(' ')); const st = Math.max(1, Math.floor(jj.length / 26)); jj.filter((f, i) => i % st === 0).forEach(f => fs.copyFileSync(path.join(dd, f), `probe-out/${name}_${f}`)); all.filter(f => f[0] === 'a').slice(-3).forEach(f => fs.copyFileSync(path.join(dd, f), `probe-out/${name}_${f}`)); }
  }
  process.exit(0);
})().catch((e) => { console.log('::error::' + (e.stack || e)); process.exit(1); });
