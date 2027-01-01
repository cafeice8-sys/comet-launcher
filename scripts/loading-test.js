// ทดสอบหน้าโหลด: เปิดเกมจริงสองรอบ จับภาพหน้าจอทุก 2 วินาทีจนถึงหน้าเมนู
const fs = require('fs'), path = require('path'), { spawn } = require('child_process');
const g = require('../src/game'), perf = require('../src/perf');
(async () => {
  const man = JSON.parse(fs.readFileSync('modpack/manifest.json', 'utf8')), root = path.join(process.env.RUNNER_TEMP, 'bench'), mods = path.join(root, 'mods');
  fs.mkdirSync(mods, { recursive: true }); fs.mkdirSync('probe-out', { recursive: true });
  const local = ['modpack/mods', 'modpack/mods/optional'].flatMap(d => fs.readdirSync(d).filter(f => /\.jar$/i.test(f)).map(f => path.join(d, f)));
  for (const f of local) fs.copyFileSync(f, path.join(mods, path.basename(f)));
  const get = async (m, dir) => { const f = m.curseforge ? await g.resolveCurseForge(m.curseforge.projectID, m.curseforge.fileID) : { url: m.url, fileName: m.fileName }; await g.download(f.url, path.join(dir, f.fileName), m.sha1 ? { sha1: m.sha1 } : {}); };
  await g.mapLimit([...man.mods.filter(m => !m.disabled), ...perf.missingPerfMods(man, local.map(f => path.basename(f)))], 8, (m) => get(m, mods));
  const java = path.join(process.env.JAVA_HOME, 'bin', 'java.exe');
  const versionId = await g.installGame({ root, mc: man.minecraft, loader: 'forge', loaderVersion: man.loaderVersion, javaPath: java, onStage: () => {} });
  fs.cpSync('modpack/overrides', root, { recursive: true });
  fs.writeFileSync(path.join(root, 'options.txt'), ['onboardAccessibility:false', 'enableVsync:false', 'maxFps:60'].join('\n') + '\n');
  { const ms = path.join(root, 'magicskin'), f = fs.readdirSync('scripts/probe/skin')[0]; fs.mkdirSync(path.join(ms, 'wardrobe'), { recursive: true }); fs.mkdirSync(path.join(ms, 'preferences'), { recursive: true }); fs.copyFileSync('scripts/probe/skin/' + f, path.join(ms, 'wardrobe', f)); fs.writeFileSync(path.join(ms, 'preferences', 'active_skin.txt'), JSON.stringify({ '00000000-0000-0000-0000-000000000000': f }, null, 2)); fs.writeFileSync(path.join(ms, 'preferences', 'preferences.json'), JSON.stringify({ [f]: { model: 'slim' } }, null, 2)); }
  const memo = path.join(root, 'config', 'daohangloading.txt'); let bad = 0;
  for (const run of (process.env.RUNS || 'b').split(' ')) {
    if (run === 'x') fs.unlinkSync(path.join(mods, local.map(f => path.basename(f)).find(f => /^daohangloading/.test(f))));   // ไม่มีไฟล์มอด ต้องยังเข้าเกมได้
    const cam = spawn('python', ['scripts/probe/cam.py', 'probe-out/' + run], { stdio: 'inherit' }), before = fs.existsSync(memo) ? fs.statSync(memo).mtimeMs : 0, t0 = Date.now();
    const p = await g.startGame({ root, mc: man.minecraft, versionId, javaPath: java, auth: { accessToken: '0', uuid: '00000000000000000000000000000000', name: 'Tester' }, ramGb: 9, jvmArgs: perf.jvmArgs(), window: { width: 1000, height: 600 } });
    let out = '', dead = null; p.stdout.on('data', d => out += d); p.stderr.on('data', d => out += d); p.on('exit', c => { dead = c; });
    let done = 0; while (Date.now() - t0 < 14 * 60000 && dead === null) { await new Promise(r => setTimeout(r, 1000)); const ok = run === 'x' ? /Sound engine started/.test(out) : fs.existsSync(memo) && fs.statSync(memo).mtimeMs > before; if (ok && !done) done = Date.now(); if (done && Date.now() - done > 14000) break; }
    console.log(`=== RUN ${run} done=${!!done} exit=${dead} seconds=${((done || Date.now()) - t0) / 1000} memo=${fs.existsSync(memo) ? fs.readFileSync(memo, 'utf8') : '-'}`); if (!done) { bad = 1; console.log(out.slice(-6000)); }
    console.log(out.split('\n').filter(l => /DaohangLoading|EARLYDISPLAY|ImmediateWindow|BARF|earlydisplay|daohang\.comet|comet\./i.test(l)).slice(0, 60).map(l => l.slice(0, 400)).join('\n'));
    p.kill('SIGKILL'); cam.kill('SIGKILL'); await new Promise(r => setTimeout(r, 4000));
    const cr = path.join(root, 'crash-reports'); if (fs.existsSync(cr)) for (const f of fs.readdirSync(cr)) console.log('=== CRASH', fs.readFileSync(path.join(cr, f), 'utf8').slice(0, 5000));
  }
  process.exit(bad);
})().catch((e) => { console.log('::error::' + (e.stack || e)); process.exit(1); });
