// เทียบค่าตั้งหลายแบบบนเครื่องเดียวกัน: fps, จังหวะกระชาก, เวลาหยุดเก็บขยะ
const fs = require('fs'), path = require('path'), g = require('../src/game'), perf = require('../src/perf'), lite = require('../src/lite');
const DYN = (root) => lite.editFile(root, 'config/modernfix-mixins.properties', { 'mixin.perf.dynamic_resources': true });
const OLDJ = ['-XX:+UnlockExperimentalVMOptions', '-XX:+UseG1GC', '-XX:+ParallelRefProcEnabled', '-XX:MaxGCPauseMillis=40', '-XX:+DisableExplicitGC', '-XX:G1NewSizePercent=15', '-XX:G1MaxNewSizePercent=40', '-XX:G1HeapRegionSize=8M', '-XX:G1ReservePercent=15', '-XX:InitiatingHeapOccupancyPercent=35', '-XX:G1MixedGCLiveThresholdPercent=90', '-XX:SurvivorRatio=32', '-XX:MaxTenuringThreshold=1', '-XX:+PerfDisableSharedMem', '-XX:+UseStringDeduplication', '-XX:MinHeapFreeRatio=10', '-XX:MaxHeapFreeRatio=25', '-XX:G1PeriodicGCInterval=120000', '-Dfml.ignorePatchDiscrepancies=true'];
const cur = perf.jvmArgs(), LITE = (root) => { lite.apply(root, true); DYN(root); };
const SETS = { old: { old: 1, jvm: OLDJ, cfg: (r) => lite.editFile(r, 'config/xaero/world-map/profiles/default.cfg', { biome_blending: true, map_writing_distance: -1 }) }, new: { cfg: DYN }, oldlite: { old: 1, ram: 4, jvm: OLDJ, cfg: LITE }, newlite: { ram: 4, cfg: LITE }, newlite100: { ram: 4, cfg: (r) => { LITE(r); lite.editFile(r, 'config/daohangcrowd-client.toml', { renderScale: 100 }); } } };
(async () => {
  const man = JSON.parse(fs.readFileSync('modpack/manifest.json', 'utf8')), root = path.join(process.env.RUNNER_TEMP, 'bench'), mods = path.join(root, 'mods'); fs.mkdirSync(mods, { recursive: true });
  const local = ['modpack/mods', 'modpack/mods/optional'].flatMap(d => fs.readdirSync(d).filter(f => /\.jar$/i.test(f)).map(f => path.join(d, f)));
  for (const f of [...local, 'scripts/probe/zzworld-2.jar']) fs.copyFileSync(f, path.join(mods, path.basename(f)));
  const get = async (m) => { const f = m.curseforge ? await g.resolveCurseForge(m.curseforge.projectID, m.curseforge.fileID) : { url: m.url, fileName: m.fileName }; await g.download(f.url, path.join(mods, f.fileName), m.sha1 ? { sha1: m.sha1 } : {}); };
  await g.mapLimit([...man.mods.filter(m => !m.disabled), ...perf.missingPerfMods(man, local.map(f => path.basename(f)))], 8, get);
  const java = path.join(process.env.JAVA_HOME, 'bin', 'java.exe'), versionId = await g.installGame({ root, mc: man.minecraft, loader: 'forge', loaderVersion: man.loaderVersion, javaPath: java, onStage: () => {} }), rows = [];
  for (const name of process.env.ORDER.split(',')) {
    const s = SETS[name]; for (const d of ['saves', 'config', 'crash-reports', 'options.txt', 'XaeroWorldMap', 'xaero', '.comet-lite.json', '.comet-lowmem']) fs.rmSync(path.join(root, d), { recursive: true, force: true });
    const A = ['daohangsky-1.0.3.jar', 'daohangcrowd-1.3.0.jar']; for (const f of A) if (s.old) fs.rmSync(path.join(mods, f), { force: true }); else fs.copyFileSync('modpack/mods/' + f, path.join(mods, f));
    if (s.old) fs.copyFileSync('scripts/probe/old/daohangcrowd-1.1.0.jar', path.join(mods, 'daohangcrowd-1.1.0.jar')); else fs.rmSync(path.join(mods, 'daohangcrowd-1.1.0.jar'), { force: true });
    fs.cpSync('modpack/overrides', root, { recursive: true }); fs.cpSync('world-out', path.join(root, 'saves', 'daohang'), { recursive: true }); fs.copyFileSync('scripts/probe/bench.txt', path.join(root, 'mmo.txt')); if (s.cfg) s.cfg(root);
    fs.writeFileSync(path.join(root, 'options.txt'), [...(s.cfg === LITE ? fs.readFileSync(path.join(root, 'options.txt'), 'utf8').trim().split('\n').filter(l => !/^(maxFps|version)/.test(l)) : ['renderDistance:8', 'simulationDistance:5']), 'onboardAccessibility:false', 'enableVsync:false', 'maxFps:120'].join('\n') + '\n');
    const gl = path.join(root, `gc-${name}.log`).replace(/\\/g, '/').replace(/^[A-Z]:/, '');
    const p = await g.startGame({ root, mc: man.minecraft, versionId, javaPath: java, auth: { accessToken: '0', uuid: '00000000000000000000000000000000', name: 'Tester' }, ramGb: s.ram || 6, minGb: perf.START_GB, jvmArgs: [...(s.jvm || cur), `-Xlog:gc*=info,safepoint=info:file="${gl}":uptime`], window: { width: 1600, height: 900 } });
    let out = '', dead = false; p.stdout.on('data', d => out += d); p.stderr.on('data', d => out += d); p.on('exit', () => { dead = true; });
    const t0 = Date.now(); while (!dead && !/PROBE (DONE|ERROR)/.test(out) && Date.now() - t0 < 14 * 60000) await new Promise(r => setTimeout(r, 500)); p.kill('SIGKILL'); await new Promise(r => setTimeout(r, 4000));
    const L = out.split('\n').filter(l => /PROBE (STEP|FPS|HEAP|ERROR|in world)/.test(l)).map(l => l.replace(/.*PROBE /, '').trim()); console.log(`##### ${name}\n` + L.join('\n'));
    try { const G = fs.readFileSync(path.join(root, `gc-${name}.log`), 'utf8').split('\n'), w = G.length, up = +((G.filter(Boolean).pop().match(/\[([\d.]+)s\]/) || [])[1]); const P = G.filter(l => /\[([\d.]+)s\]/.test(l) && /Pause/.test(l) && /[\d.]+ms\s*$/.test(l)).map(l => [+l.match(/\[([\d.]+)s\]/)[1], +l.match(/([\d.]+)ms\s*$/)[1], l]).filter(x => x[0] > up - 158); const ms = P.map(x => x[1]).sort((a, b) => a - b); console.log(`GC ${name}: pauses ${ms.length} sum ${ms.reduce((a, b) => a + b, 0).toFixed(0)} med ${ms[ms.length >> 1]} max ${ms.at(-1)} (last 158s of ${up}, lines ${w})`); console.log(P.slice(-3).map(x => x[2].trim()).join('\n')); } catch (e) { console.log('gc log', e.message); }
    if (!/DONE/.test(out)) { const cr = path.join(root, 'crash-reports'); if (fs.existsSync(cr)) for (const f of fs.readdirSync(cr)) console.log('=== CRASH', fs.readFileSync(path.join(cr, f), 'utf8').slice(0, 4000)); console.log(out.slice(-2500)); }
  }
  process.exit(0);
})().catch((e) => { console.log('::error::' + (e.stack || e)); process.exit(1); });
