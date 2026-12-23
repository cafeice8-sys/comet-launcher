// วัดความลื่นของแพ็ก: เปิดเกมหลายรอบบนเครื่องเดียวกัน สลับชุดมอด แล้วเทียบ fps (ผู้เล่น 100 คน) กับเวลาต่อ tick (มอน 200 ตัว)
const fs = require('fs'), path = require('path');
const g = require('../src/game'), perf = require('../src/perf');
const SETS = JSON.parse(fs.readFileSync('scripts/probe/sets.json', 'utf8')), ORDER = process.env.ORDER.split(',');
(async () => {
  const man = JSON.parse(fs.readFileSync('modpack/manifest.json', 'utf8')), root = path.join(process.env.RUNNER_TEMP, 'bench'), mods = path.join(root, 'mods'), extra = path.join(root, 'extra');
  fs.mkdirSync(mods, { recursive: true }); fs.mkdirSync(extra, { recursive: true });
  const local = ['modpack/mods', 'modpack/mods/optional'].flatMap(d => fs.readdirSync(d).filter(f => /\.jar$/i.test(f)).map(f => path.join(d, f)));
  for (const f of [...local, 'scripts/probe/zzprobe-1.jar']) fs.copyFileSync(f, path.join(mods, path.basename(f)));
  const get = async (m, dir) => { const f = m.curseforge ? await g.resolveCurseForge(m.curseforge.projectID, m.curseforge.fileID) : { url: m.url, fileName: m.fileName }; await g.download(f.url, path.join(dir, f.fileName), m.sha1 ? { sha1: m.sha1 } : {}); return f.fileName; };
  await g.mapLimit([...man.mods.filter(m => !m.disabled), ...perf.missingPerfMods(man, local.map(f => path.basename(f)))], 8, (m) => get(m, mods));
  for (const s of Object.values(SETS)) for (const m of s.mods || []) m.file = await get(m, extra);
  const java = path.join(process.env.JAVA_HOME, 'bin', 'java.exe');
  const versionId = await g.installGame({ root, mc: man.minecraft, loader: 'forge', loaderVersion: man.loaderVersion, javaPath: java, onStage: () => {} });
  const base = new Set(fs.readdirSync(mods)), rows = [];
  for (const name of ORDER) {
    const s = SETS[name];
    for (const f of fs.readdirSync(mods)) if (!base.has(f) && f !== '.connector') fs.rmSync(path.join(mods, f), { recursive: true, force: true });
    for (const m of s.mods || []) fs.copyFileSync(path.join(extra, m.file), path.join(mods, m.file));
    for (const d of ['saves', 'config', 'crash-reports', 'options.txt']) fs.rmSync(path.join(root, d), { recursive: true, force: true });
    fs.cpSync('modpack/overrides', root, { recursive: true });
    fs.writeFileSync(path.join(root, 'options.txt'), ['onboardAccessibility:false', 'enableVsync:false', 'maxFps:260', ...(s.options || [])].join('\n') + '\n');
    const p = await g.startGame({ root, mc: man.minecraft, versionId, javaPath: java, auth: { accessToken: '0', uuid: '00000000000000000000000000000000', name: 'Tester' }, ramGb: 8, jvmArgs: perf.jvmArgs(), window: { width: 320, height: 180 } });
    let out = ''; await new Promise((r) => { const t = setTimeout(() => { p.kill('SIGKILL'); r(); }, 9 * 60000); const add = (d) => { out += d; if (/PROBE DONE/.test(out)) p.kill('SIGKILL'); }; p.stdout.on('data', add); p.stderr.on('data', add); p.on('exit', () => { clearTimeout(t); r(); }); });
    const lines = [...new Set((out.match(/PROBE (BENCH[^\r\n]*|ERROR[^\r\n]*)/g) || []))]; rows.push(`${name}: ${lines.join(' | ') || 'NO RESULT'}`); console.log('RESULT', rows.at(-1));
    if (!/BENCH mobs/.test(out)) { const cr = path.join(root, 'crash-reports'); if (fs.existsSync(cr)) for (const f of fs.readdirSync(cr)) console.log('=== CRASH', name, fs.readFileSync(path.join(cr, f), 'utf8').slice(0, 3500)); console.log(out.slice(-2500)); }
  }
  console.log('=== SUMMARY\n' + rows.join('\n')); process.exit(0);
})().catch((e) => { console.log('::error::' + (e.stack || e)); process.exit(1); });
