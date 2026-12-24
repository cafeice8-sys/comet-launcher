// วัด fps ตอนคน 100 คนยืนรวมกัน เทียบค่าตั้ง/ชุดมอดบนเครื่องเดียวกัน
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const g = require('../src/game'), perf = require('../src/perf');
const EF = (d, full, fps, x = '') => (t) => t.replace(/vanillaModelDistance = .*/, `vanillaModelDistance = ${d}.0`).replace(/fullAnimationDistance = .*/, `fullAnimationDistance = ${full}.0`).replace(/distantAnimationFps = .*/, `distantAnimationFps = ${fps}`);
const SETS = { base: {}, jfr: { jfr: true }, tuned: { ef: EF(14, 6, 15) }, noshadow: { options: ['entityShadows:false'] }, crowd: { extra: true }, jfrcrowd: { extra: true, jfr: true } };
(async () => {
  const man = JSON.parse(fs.readFileSync('modpack/manifest.json', 'utf8')), root = path.join(process.env.RUNNER_TEMP, 'bench'), mods = path.join(root, 'mods');
  fs.mkdirSync(mods, { recursive: true }); fs.mkdirSync('probe-out', { recursive: true });
  const local = ['modpack/mods', 'modpack/mods/optional'].flatMap(d => fs.readdirSync(d).filter(f => /\.jar$/i.test(f)).map(f => path.join(d, f)));
  for (const f of [...local, 'scripts/probe/zzprobe-2.jar']) fs.copyFileSync(f, path.join(mods, path.basename(f)));
  const get = async (m, dir) => { const f = m.curseforge ? await g.resolveCurseForge(m.curseforge.projectID, m.curseforge.fileID) : { url: m.url, fileName: m.fileName }; await g.download(f.url, path.join(dir, f.fileName), m.sha1 ? { sha1: m.sha1 } : {}); };
  await g.mapLimit([...man.mods.filter(m => !m.disabled), ...perf.missingPerfMods(man, local.map(f => path.basename(f)))], 8, (m) => get(m, mods));
  const bin = path.join(process.env.JAVA_HOME, 'bin'), java = path.join(bin, 'java.exe');
  const versionId = await g.installGame({ root, mc: man.minecraft, loader: 'forge', loaderVersion: man.loaderVersion, javaPath: java, onStage: () => {} });
  fs.cpSync('scripts/probe/avatar', path.join(root, 'figura/avatars/probe'), { recursive: true });
  const xs = fs.existsSync('scripts/probe/extra') ? fs.readdirSync('scripts/probe/extra') : [], rows = [];
  for (const name of process.env.ORDER.split(',')) {
    const s = SETS[name]; for (const d of ['saves', 'config', 'crash-reports', 'probe', 'options.txt']) fs.rmSync(path.join(root, d), { recursive: true, force: true });
    fs.cpSync('modpack/overrides', root, { recursive: true });
    for (const x of xs) { fs.rmSync(path.join(mods, x), { force: true }); if (s.extra) fs.copyFileSync('scripts/probe/extra/' + x, path.join(mods, x)); }
    const base = fs.readFileSync('scripts/probe/epicfightoptimizer-client.toml', 'utf8'); fs.writeFileSync(path.join(root, 'config/epicfightoptimizer-client.toml'), (s.ef || (t => t))(base));
    fs.writeFileSync(path.join(root, 'options.txt'), ['onboardAccessibility:false', 'enableVsync:false', 'maxFps:260', ...(s.options || [])].join('\n') + '\n');
    const p = await g.startGame({ root, mc: man.minecraft, versionId, javaPath: java, auth: { accessToken: '0', uuid: '00000000000000000000000000000000', name: 'Tester' }, ramGb: 7, minGb: 7, jvmArgs: [...perf.jvmArgs(), ...(s.jfr ? ['-XX:StartFlightRecording=settings=profile,name=r'] : [])], window: { width: 640, height: 360 } });
    let out = '', dead = false; p.stdout.on('data', d => out += d); p.stderr.on('data', d => out += d); p.on('exit', () => { dead = true; });
    const t0 = Date.now(); while (!dead && !/PROBE \d+ (DONE|ERROR)/.test(out) && Date.now() - t0 < 9 * 60000) await new Promise(r => setTimeout(r, 500));
    if (s.jfr && !dead) { const f = path.resolve('rec.jfr'); try { execFileSync(path.join(bin, 'jcmd.exe'), [String(p.pid), 'JFR.dump', 'name=r', `filename=${f}`]); } catch (e) { console.log('dump', e.message); } fs.writeFileSync('probe-out/phases.txt', out.split('\n').filter(l => /PROBE /.test(l)).join('\n')); }
    p.kill('SIGKILL'); await new Promise(r => setTimeout(r, 3000));
    const L = [...new Set(out.match(/PROBE \d+ (RESULT|ERROR|patched|figura)[^\r\n]*/g) || [])].map(l => l.replace(/PROBE \d+ /, '')); rows.push(name + ': ' + L.join(' | ')); console.log('ROW', rows.at(-1));
    if (!/DONE/.test(out)) { const cr = path.join(root, 'crash-reports'); if (fs.existsSync(cr)) for (const f of fs.readdirSync(cr)) console.log('=== CRASH', fs.readFileSync(path.join(cr, f), 'utf8').slice(0, 4000)); console.log(out.slice(-4000)); }
    if (fs.existsSync(path.join(root, 'probe'))) for (const f of fs.readdirSync(path.join(root, 'probe'))) fs.copyFileSync(path.join(root, 'probe', f), `probe-out/${name}_${f}`);
  }
  console.log('=== SUMMARY\n' + rows.join('\n')); process.exit(0);
})().catch((e) => { console.log('::error::' + (e.stack || e)); process.exit(1); });
