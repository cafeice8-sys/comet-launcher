// วัดความลื่นของแพ็ก: เปิดเกมหลายรอบบนเครื่องเดียวกัน สลับชุดมอด แล้วเทียบ fps (ผู้เล่น 100 คน) กับเวลาต่อ tick (มอน 200 ตัว)
const fs = require('fs'), path = require('path');
const g = require('../src/game'), perf = require('../src/perf');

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
  fs.mkdirSync(path.join(root, 'saves', 'daohang'), { recursive: true }); fs.copyFileSync('scripts/probe/level.dat', path.join(root, 'saves', 'daohang', 'level.dat'));
  fs.copyFileSync('scripts/probe/mmo.txt', path.join(root, 'mmo.txt'));
  if (process.env.SKIP) for (const f of fs.readdirSync(mods)) if (new RegExp(process.env.SKIP, 'i').test(f)) { fs.rmSync(path.join(mods, f)); console.log('skip', f); }
  fs.writeFileSync(path.join(root, 'options.txt'), ['onboardAccessibility:false', 'enableVsync:false', 'maxFps:60', 'renderDistance:6', 'simulationDistance:5'].join('\n') + '\n');
  const p = await g.startGame({ root, mc: man.minecraft, versionId, javaPath: java, auth: { accessToken: '0', uuid: '00000000000000000000000000000000', name: 'Tester' }, ramGb: 9, jvmArgs: perf.jvmArgs(), window: { width: 1280, height: 720 } });
  let out = ''; await new Promise((r) => { const t = setTimeout(() => { p.kill('SIGKILL'); r(); }, 28 * 60000); const add = (d) => { out += d; if (/PROBE DONE/.test(out)) p.kill('SIGKILL'); }; p.stdout.on('data', add); p.stderr.on('data', add); p.on('exit', () => { clearTimeout(t); r(); }); });
  console.log('=== PROBE\n' + out.split('\n').filter(l => /PROBE /.test(l)).map(l => l.slice(0, 9000)).join('\n'));
  const NEW = /rojiura|ultramarine|simplyswords|simplymore|simplybows|simplytooltips|bendy|fzzy|kotlinforforge/i;
  const LL = out.split('\n'); const rel = LL.filter(l => NEW.test(l) && /ERROR|WARN|Exception|FATAL|Missing|Failed/i.test(l)); console.log('=== NEWMODS ' + rel.length + '\n' + rel.map(l => l.slice(0, 330)).slice(0, 120).join('\n'));
  const ex = {}; LL.filter(l => /ERROR|FATAL|Mixin apply for mod/.test(l)).forEach(l => { const k = l.replace(/^\[[\d:]+\] \[[^\]]*\] /, '').slice(0, 170); ex[k] = (ex[k] || 0) + 1; }); console.log('=== ERRORS\n' + Object.entries(ex).slice(0, 90).map(([k, n]) => n + 'x ' + k).join('\n'));
  if (fs.existsSync(path.join(root, 'probe'))) fs.cpSync(path.join(root, 'probe'), 'probe-out', { recursive: true });
  const cr = path.join(root, 'crash-reports'); if (fs.existsSync(cr)) for (const f of fs.readdirSync(cr)) console.log('=== CRASH', fs.readFileSync(path.join(cr, f), 'utf8').slice(0, 5000));
  if (!/PROBE DONE/.test(out)) { console.log(out.slice(-3000)); process.exit(1); } process.exit(0);
})().catch((e) => { console.log('::error::' + (e.stack || e)); process.exit(1); });
