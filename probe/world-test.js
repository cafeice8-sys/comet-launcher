// วัดความลื่นของแพ็ก: เปิดเกมหลายรอบบนเครื่องเดียวกัน สลับชุดมอด แล้วเทียบ fps (ผู้เล่น 100 คน) กับเวลาต่อ tick (มอน 200 ตัว)
const fs = require('fs'), path = require('path');
const g = require('../src/game'), perf = require('../src/perf'), lite = require('../src/lite');

(async () => {
  const man = JSON.parse(fs.readFileSync('modpack/manifest.json', 'utf8')), root = path.join(process.env.RUNNER_TEMP, 'bench'), mods = path.join(root, 'mods'), extra = path.join(root, 'extra');
  fs.mkdirSync(mods, { recursive: true }); fs.mkdirSync(extra, { recursive: true });
  const local = ['modpack/mods', 'modpack/mods/optional'].flatMap(d => fs.readdirSync(d).filter(f => /\.jar$/i.test(f)).map(f => path.join(d, f)));
  for (const f of [...local, 'scripts/probe/zzworld-2.jar']) fs.copyFileSync(f, path.join(mods, path.basename(f)));
  const get = async (m, dir) => { const f = m.curseforge ? await g.resolveCurseForge(m.curseforge.projectID, m.curseforge.fileID) : { url: m.url, fileName: m.fileName }; await g.download(f.url, path.join(dir, f.fileName), m.sha1 ? { sha1: m.sha1 } : {}); return f.fileName; };
  await g.mapLimit([...man.mods.filter(m => !m.disabled), ...perf.missingPerfMods(man, local.map(f => path.basename(f)))], 8, (m) => get(m, mods));
  const java = path.join(process.env.JAVA_HOME, 'bin', 'java.exe');
  const versionId = await g.installGame({ root, mc: man.minecraft, loader: 'forge', loaderVersion: man.loaderVersion, javaPath: java, onStage: () => {} });
  fs.cpSync('modpack/overrides', root, { recursive: true });
  fs.cpSync('world-out', path.join(root, 'saves', 'daohang'), { recursive: true });
  for (const f of ['shots.txt', 'gates.txt', 'mmo.txt']) fs.copyFileSync('scripts/probe/' + f, path.join(root, f)); fs.copyFileSync('states.txt', path.join(root, 'states.txt'));
  lite.editFile(root, 'config/modernfix-mixins.properties', { 'mixin.perf.dynamic_resources': true });
  if (process.env.ORDER === 'vis') { lite.apply(root, true); fs.copyFileSync('scripts/probe/scale.txt', path.join(root, 'mmo.txt')); }
  if (process.env.ORDER === 'pack') { fs.copyFileSync('scripts/probe/pack.txt', path.join(root, 'mmo.txt')); fs.cpSync('scripts/probe/mini', path.join(root, 'shaderpacks/mini'), { recursive: true }); lite.editFile(root, 'config/oculus.properties', { enableShaders: true, shaderPack: 'mini' }); }
  fs.writeFileSync(path.join(root, 'options.txt'), ['onboardAccessibility:false', 'enableVsync:false', 'maxFps:60', 'renderDistance:14', 'simulationDistance:5'].join('\n') + '\n');
  const p = await g.startGame({ root, mc: man.minecraft, versionId, javaPath: java, auth: { accessToken: '0', uuid: '00000000000000000000000000000000', name: 'Tester' }, ramGb: 6, jvmArgs: [...perf.jvmArgs(), `-Xlog:gc*=info,safepoint=info:file=${path.join(root,'gc.log').replace(/\\/g,'/')}:uptime`, '-XX:StartFlightRecording=settings=profile,name=r'], window: { width: 1280, height: 720 } });
  let out = ''; await new Promise((r) => { const t = setTimeout(() => { p.kill('SIGKILL'); r(); }, 40 * 60000); const add = (d) => { out += d; if (/PROBE DONE/.test(out) && !p.dumped) { p.dumped = 1; try { require('child_process').execFileSync(path.join(process.env.JAVA_HOME, 'bin', 'jcmd.exe'), [String(p.pid), 'JFR.dump', 'name=r', `filename=${path.resolve('rec.jfr')}`]); } catch (e) { console.log('dump', e.message); } p.kill('SIGKILL'); } }; p.stdout.on('data', add); p.stderr.on('data', add); p.on('exit', () => { clearTimeout(t); r(); }); });
  console.log('=== PROBE\n' + out.split('\n').filter(l => /PROBE /.test(l)).map(l => l.slice(0, 9000)).join('\n'));
  const LL = out.split('\n'); const i0 = LL.findIndex(l => /PROBE MMO-BEGIN/.test(l)), i1 = LL.findIndex(l => /PROBE MMO-END/.test(l));
  console.log('=== MMO LOG\n' + LL.slice(Math.max(0, i0), i1 < 0 ? undefined : i1).filter(l => /PROBE|minecraft\/|CHAT/.test(l) && !/ambient|Unable to play|Missing sound/.test(l)).map(l => l.replace(/^\[[\d:]+\] \[([^\]]*)\] \[[^\]]*\]: /, '$1| ').slice(0, 420)).slice(0, 1500).join('\n') + '\n=== MMO LOG END');
  console.log('=== SKY\n' + LL.filter(l => /DaohangSky|daohangsky|shaderpack|Using shader|iris/i.test(l)).slice(0, 20).join('\n'));
  { const g = fs.readFileSync(path.join(root, 'gc.log'), 'utf8').split('\n'); const P = g.filter(l => /Pause/.test(l) && /ms$/.test(l.trim())); const ms = P.map(l => +l.match(/([\d.]+)ms\s*$/)[1]); console.log('=== GC pauses', ms.length, 'max', Math.max(...ms), 'sum', ms.reduce((a, b) => a + b, 0).toFixed(0), '>20ms', ms.filter(x => x > 20).length); console.log(P.slice(-60).join('\n')); }
  console.log('=== PACK LOAD\n' + LL.filter(l => /daohang/i.test(l) && /(ERROR|WARN|Failed|Couldn|Parsing|exception)/i.test(l) && !/daohangmenu|daohangskin/i.test(l)).map(l => l.slice(0, 500)).slice(0, 80).join('\n'));
  fs.mkdirSync('probe-out', { recursive: true }); fs.writeFileSync('probe-out/phases.txt', LL.filter(l => /PHASE-/.test(l)).join('\n'));
  const err = out.split('\n').filter(l => /ERROR|Exception/.test(l) && /chunk|region|world|block entit|Invalid|datafix/i.test(l)); console.log('=== WORLD ERRORS ' + err.length + '\n' + err.slice(0, 25).map(l => l.slice(0, 260)).join('\n'));
  if (fs.existsSync(path.join(root, 'probe'))) fs.cpSync(path.join(root, 'probe'), 'probe-out', { recursive: true });
  const cr = path.join(root, 'crash-reports'); if (fs.existsSync(cr)) for (const f of fs.readdirSync(cr)) console.log('=== CRASH', fs.readFileSync(path.join(cr, f), 'utf8').slice(0, 5000));
  if (!/PROBE DONE/.test(out)) { console.log(out.slice(-3000)); process.exit(1); } process.exit(0);
})().catch((e) => { console.log('::error::' + (e.stack || e)); process.exit(1); });
