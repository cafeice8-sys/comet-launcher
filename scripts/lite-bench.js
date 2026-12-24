// เทียบโหมดลื่นกับค่าปกติในแมพจริง บนเครื่องทดสอบเดียวกัน
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const g = require('../src/game'), perf = require('../src/perf'), lite = require('../src/lite');
(async () => {
  const man = JSON.parse(fs.readFileSync('modpack/manifest.json', 'utf8')), root = path.join(process.env.RUNNER_TEMP, 'bench'), mods = path.join(root, 'mods');
  fs.mkdirSync(mods, { recursive: true }); fs.mkdirSync('probe-out', { recursive: true });
  const local = ['modpack/mods', 'modpack/mods/optional'].flatMap(d => fs.readdirSync(d).filter(f => /\.jar$/i.test(f)).map(f => path.join(d, f)));
  for (const f of [...local, 'scripts/probe/zzlite-1.jar']) fs.copyFileSync(f, path.join(mods, path.basename(f)));
  const get = async (m, dir) => { const f = m.curseforge ? await g.resolveCurseForge(m.curseforge.projectID, m.curseforge.fileID) : { url: m.url, fileName: m.fileName }; await g.download(f.url, path.join(dir, f.fileName), m.sha1 ? { sha1: m.sha1 } : {}); };
  await g.mapLimit([...man.mods.filter(m => !m.disabled), ...perf.missingPerfMods(man, local.map(f => path.basename(f)))], 8, (m) => get(m, mods));
  const bin = path.join(process.env.JAVA_HOME, 'bin'), java = path.join(bin, 'java.exe');
  const versionId = await g.installGame({ root, mc: man.minecraft, loader: 'forge', loaderVersion: man.loaderVersion, javaPath: java, onStage: () => {} });
  const rows = [];
  for (const name of process.env.ORDER.split(',')) {
    const on = name.includes('lite'), jfr = name.startsWith('jfr'), ram = Number(name.match(/\d+/)[0]);
    for (const d of ['saves', 'config', 'crash-reports', 'probe', 'options.txt', '.comet-lite.json', '.comet-once.json']) fs.rmSync(path.join(root, d), { recursive: true, force: true });
    fs.cpSync('modpack/overrides', root, { recursive: true }); fs.cpSync('world-out', path.join(root, 'saves', 'daohang'), { recursive: true });
    fs.writeFileSync(path.join(root, 'options.txt'), ['version:3465', 'onboardAccessibility:false', 'enableVsync:false', 'maxFps:260', 'renderDistance:12'].join('\n') + '\n');
    for (const [f, use] of [['modpack/mods/daohangcrowd-1.1.0.jar', !name.startsWith('old')], ['scripts/probe/old/daohangcrowd-1.0.0.jar', name.startsWith('old')]]) { const d = path.join(mods, path.basename(f)); fs.rmSync(d, { force: true }); if (use) fs.copyFileSync(f, d); }
    if (name.includes('dyn')) lite.editFile(root, 'config/modernfix-mixins.properties', { 'mixin.perf.dynamic_resources': true });
    lite.applyOnce(root, console.log); if (on) { lite.apply(root, true, console.log); lite.editFile(root, 'options.txt', { maxFps: 260 }); }
    const p = await g.startGame({ root, mc: man.minecraft, versionId, javaPath: java, auth: { accessToken: '0', uuid: '00000000000000000000000000000000', name: 'Tester' }, ramGb: ram, minGb: perf.START_GB, jvmArgs: [...perf.jvmArgs(), ...(jfr ? ['-XX:StartFlightRecording=settings=profile,name=r'] : [])], window: { width: 854, height: 480 } });
    let out = '', dead = false; p.stdout.on('data', d => out += d); p.stderr.on('data', d => out += d); p.on('exit', () => { dead = true; });
    const t0 = Date.now(); while (!dead && !/PROBE \d+ (DONE|ERROR)/.test(out) && Date.now() - t0 < 11 * 60000) await new Promise(r => setTimeout(r, 500));
    if (jfr && !dead) { const f = path.resolve('rec.jfr'); try { execFileSync(path.join(bin, 'jcmd.exe'), [String(p.pid), 'JFR.dump', 'name=r', `filename=${f}`]); } catch (e) { console.log('dump', e.message); } fs.writeFileSync('probe-out/phases.txt', out.split('\n').filter(l => /PROBE /.test(l)).join('\n')); }
    if (!dead) { try { const h = execFileSync(path.join(bin, 'jcmd.exe'), [String(p.pid), 'GC.class_histogram'], { maxBuffer: 1e9 }).toString(); console.log('LIVE', name, (Number(h.trim().split('\n').at(-1).split(/\s+/)[2]) / 1048576).toFixed(0) + 'MB'); console.log(h.split('\n').slice(0, 16).join('\n')); } catch (e) { console.log('hist', e.message); } }
    for (const l of new Set(out.match(/[^\n]*(daohangcrowd|DaohangCrowd|AmbientMixin)[^\n]*(ERROR|WARN|rror|fail)[^\n]*/g) || [])) console.log('MODERR', l.slice(0, 300));
    p.kill('SIGKILL'); await new Promise(r => setTimeout(r, 3000));
    const L = [...new Set(out.match(/PROBE \d+ (RESULT|ERROR|rd)[^\r\n]*/g) || [])].map(l => l.replace(/PROBE \d+ /, '')); rows.push(name + ': ' + L.join(' | ')); console.log('ROW', rows.at(-1));
    for (const f of ['epicfight-client.toml', 'embeddium-options.json', 'daohangcrowd-client.toml', 'epicfightoptimizer-client.toml']) { const x = path.join(root, 'config', f); console.log('CFG', name, f, fs.existsSync(x) ? (fs.readFileSync(x, 'utf8').match(/(enable_target_entity_guide|blood_effects|leaves_quality|vanillaModelDistance|targetFps|minPlayers)"?\s*[=:]\s*\S+/g) || []).join(' ') : 'none'); }
    if (!/DONE/.test(out)) { const cr = path.join(root, 'crash-reports'); if (fs.existsSync(cr)) for (const f of fs.readdirSync(cr)) console.log('=== CRASH', fs.readFileSync(path.join(cr, f), 'utf8').slice(0, 4000)); console.log(out.slice(-4000)); }
    if (fs.existsSync(path.join(root, 'probe'))) for (const f of fs.readdirSync(path.join(root, 'probe'))) fs.copyFileSync(path.join(root, 'probe', f), `probe-out/${name}_${f}`);
  }
  console.log('=== SUMMARY\n' + rows.join('\n')); process.exit(0);
})().catch((e) => { console.log('::error::' + (e.stack || e)); process.exit(1); });
