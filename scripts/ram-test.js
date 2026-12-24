// วัดแรมกับเวลาที่เกมหยุดเก็บขยะ: เปิดแพ็กจริงเข้าแมพจริง เทียบค่า Java หลายชุด
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const g = require('../src/game'), perf = require('../src/perf');
const NEW = (x = []) => ['-XX:+UnlockExperimentalVMOptions', '-XX:+UseG1GC', '-XX:+ParallelRefProcEnabled', '-XX:MaxGCPauseMillis=40', '-XX:+DisableExplicitGC', '-XX:G1NewSizePercent=15', '-XX:G1MaxNewSizePercent=40', '-XX:G1HeapRegionSize=8M', '-XX:G1ReservePercent=15', '-XX:InitiatingHeapOccupancyPercent=35', '-XX:G1MixedGCLiveThresholdPercent=90', '-XX:SurvivorRatio=32', '-XX:MaxTenuringThreshold=1', '-XX:+PerfDisableSharedMem', '-XX:+UseStringDeduplication', '-XX:MinHeapFreeRatio=10', '-XX:MaxHeapFreeRatio=25', '-XX:G1PeriodicGCInterval=120000', '-Dfml.ignorePatchDiscrepancies=true', ...x];
const RUNS = { old8: { ram: 8, min: 8, args: perf.jvmArgs() }, new6: { ram: 6, min: 1.5, args: NEW() }, new4: { ram: 4, min: 1.5, args: NEW() } };
(async () => {
  const man = JSON.parse(fs.readFileSync('modpack/manifest.json', 'utf8')), root = path.join(process.env.RUNNER_TEMP, 'bench'), mods = path.join(root, 'mods');
  fs.mkdirSync(mods, { recursive: true });
  const local = ['modpack/mods', 'modpack/mods/optional'].flatMap(d => fs.readdirSync(d).filter(f => /\.jar$/i.test(f)).map(f => path.join(d, f)));
  for (const f of local) fs.copyFileSync(f, path.join(mods, path.basename(f)));
  const get = async (m, dir) => { const f = m.curseforge ? await g.resolveCurseForge(m.curseforge.projectID, m.curseforge.fileID) : { url: m.url, fileName: m.fileName }; await g.download(f.url, path.join(dir, f.fileName), m.sha1 ? { sha1: m.sha1 } : {}); };
  await g.mapLimit([...man.mods.filter(m => !m.disabled), ...perf.missingPerfMods(man, local.map(f => path.basename(f)))], 8, (m) => get(m, mods));
  const java = path.join(process.env.JAVA_HOME, 'bin', 'java.exe'), jcmd = path.join(process.env.JAVA_HOME, 'bin', 'jcmd.exe');
  const versionId = await g.installGame({ root, mc: man.minecraft, loader: 'forge', loaderVersion: man.loaderVersion, javaPath: java, onStage: () => {} });
  fs.cpSync('modpack/overrides', root, { recursive: true });
  const ps = (pid) => { try { return execFileSync('powershell', ['-NoProfile', '-Command', `$p=Get-Process -Id ${pid}; '{0:N2} GB ws, {1:N2} GB private, cpu {2:N0}s' -f ($p.WorkingSet64/1GB),($p.PrivateMemorySize64/1GB),$p.CPU`]).toString().trim(); } catch (e) { return String(e.message).slice(0, 80); } };
  const jc = (pid, ...a) => { try { return execFileSync(jcmd, [String(pid), ...a], { maxBuffer: 1 << 26 }).toString(); } catch (e) { return String(e.message).slice(0, 200); } };
  const wait = (ms) => new Promise(r => setTimeout(r, ms)); let bad = 0;
  for (const [name, R] of Object.entries(RUNS)) {
    fs.rmSync(path.join(root, 'saves'), { recursive: true, force: true }); fs.cpSync('world-out', path.join(root, 'saves', 'daohang'), { recursive: true });
    fs.writeFileSync(path.join(root, 'options.txt'), ['onboardAccessibility:false', 'enableVsync:false', 'maxFps:60', 'renderDistance:8', 'simulationDistance:5'].join('\n') + '\n');
    const gc = path.join(root, `gc-${name}.log`), orig = process.argv;
    const p = await g.startGame({ root, mc: man.minecraft, versionId, javaPath: java, auth: { accessToken: '0', uuid: '00000000000000000000000000000000', name: 'Tester' }, ramGb: R.ram, minGb: R.min, jvmArgs: [...R.args, `-Xlog:gc:file=gc-${name}.log`], window: { width: 854, height: 480 }, world: 'daohang' });
    let out = '', dead = null; p.stdout.on('data', d => out += d); p.stderr.on('data', d => out += d); p.on('exit', c => { dead = c; });
    const t0 = Date.now(); const till = async (re, max) => { while (Date.now() - t0 < max && dead === null && !re.test(out)) await wait(1000); return re.test(out); };
    const inw = await till(/Tester joined the game|logged in with entity id/, 9 * 60000); console.log(`=== ${name} joined=${inw} dead=${dead} at ${Math.round((Date.now() - t0) / 1000)}s`);
    if (inw) { for (const s of [30, 90, 180]) { while (Date.now() - t0 && dead === null) { await wait(1000); if (!R.t) R.t = Date.now(); if (Date.now() - R.t > s * 1000) break; } console.log(` +${s}s`, ps(p.pid), '|', jc(p.pid, 'GC.heap_info').split('\n').slice(1, 3).join(' ').replace(/\s+/g, ' ')); } const h = jc(p.pid, 'GC.class_histogram').trim().split('\n'); console.log(' LIVE', h[h.length - 1]); console.log(h.slice(0, 16).join('\n')); console.log(' after full', ps(p.pid), '|', jc(p.pid, 'GC.heap_info').split('\n').slice(1, 3).join(' ').replace(/\s+/g, ' ')); }
    else { bad = 1; console.log(out.slice(-3000)); }
    p.kill('SIGKILL'); await wait(5000);
    const f = [gc, path.join(process.cwd(), `gc-${name}.log`)].find(x => fs.existsSync(x)); if (f) { const L = fs.readFileSync(f, 'utf8').split('\n').filter(l => /Pause/.test(l)), ms = L.map(l => +(l.match(/([\d.]+)ms/) || [0, 0])[1]); const T = L.map(l => +(l.match(/^\[([\d.]+)s\]/) || [0, 0])[1]); const late = ms.filter((_, i) => T[i] > T[T.length - 1] - 150); console.log(` GC pauses ${ms.length} total ${Math.round(ms.reduce((a, b) => a + b, 0))}ms max ${Math.max(...ms)} | last150s n=${late.length} sum=${Math.round(late.reduce((a, b) => a + b, 0))} max=${Math.max(0, ...late)}`); }
  }
  process.exit(bad);
})().catch((e) => { console.log('::error::' + (e.stack || e)); process.exit(1); });
