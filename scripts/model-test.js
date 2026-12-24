// เทียบโมเดลบล็อก/ไอเท็มทุกชิ้น: ปกติ กับ ตัวประหยัดแรมของ ModernFix
const fs = require('fs'), path = require('path');
const g = require('../src/game'), perf = require('../src/perf'), lite = require('../src/lite');
(async () => {
  const man = JSON.parse(fs.readFileSync('modpack/manifest.json', 'utf8')), root = path.join(process.env.RUNNER_TEMP, 'bench'), mods = path.join(root, 'mods');
  fs.mkdirSync(mods, { recursive: true });
  const local = ['modpack/mods', 'modpack/mods/optional'].flatMap(d => fs.readdirSync(d).filter(f => /\.jar$/i.test(f)).map(f => path.join(d, f)));
  for (const f of [...local, 'scripts/probe/zzmodels-1.jar']) fs.copyFileSync(f, path.join(mods, path.basename(f)));
  const get = async (m, dir) => { const f = m.curseforge ? await g.resolveCurseForge(m.curseforge.projectID, m.curseforge.fileID) : { url: m.url, fileName: m.fileName }; await g.download(f.url, path.join(dir, f.fileName), m.sha1 ? { sha1: m.sha1 } : {}); };
  await g.mapLimit([...man.mods.filter(m => !m.disabled), ...perf.missingPerfMods(man, local.map(f => path.basename(f)))], 8, (m) => get(m, mods));
  const java = path.join(process.env.JAVA_HOME, 'bin', 'java.exe');
  const versionId = await g.installGame({ root, mc: man.minecraft, loader: 'forge', loaderVersion: man.loaderVersion, javaPath: java, onStage: () => {} });
  const res = {};
  for (const name of ['base', 'dyn']) {
    for (const d of ['config', 'models.txt', 'options.txt']) fs.rmSync(path.join(root, d), { recursive: true, force: true });
    fs.cpSync('modpack/overrides', root, { recursive: true }); fs.writeFileSync(path.join(root, 'options.txt'), 'version:3465\nonboardAccessibility:false\n');
    if (name === 'dyn') lite.editFile(root, 'config/modernfix-mixins.properties', { 'mixin.perf.dynamic_resources': true });
    const p = await g.startGame({ root, mc: man.minecraft, versionId, javaPath: java, auth: { accessToken: '0', uuid: '00000000000000000000000000000000', name: 'Tester' }, ramGb: 6, minGb: 2, jvmArgs: perf.jvmArgs(), window: { width: 640, height: 360 } });
    let out = '', dead = false; p.stdout.on('data', d => out += d); p.stderr.on('data', d => out += d); p.on('exit', () => { dead = true; });
    const t0 = Date.now(); while (!dead && !/PROBE \d+ DONE/.test(out) && Date.now() - t0 < 12 * 60000) await new Promise(r => setTimeout(r, 500));
    p.kill('SIGKILL'); await new Promise(r => setTimeout(r, 3000));
    console.log('ROW', name, (out.match(/PROBE \d+ (RESULT|ERROR)[^\r\n]*/g) || []).join(' | '), Math.round((Date.now() - t0) / 1000) + 's');
    const f = path.join(root, 'models.txt'); res[name] = new Map(fs.existsSync(f) ? fs.readFileSync(f, 'utf8').split(/\r?\n/).filter(Boolean).map(l => { const [k, id, ...r] = l.split(' '); return [k + ' ' + id, r.join(' ')]; }) : []);
  }
  for (const other of ['dyn']) { const d = []; for (const [k, v] of res.base) if (res[other].get(k) !== v && !(v.includes('missingno') && res[other].get(k) === 'MISSING')) d.push(`${k}\n   A ${v}\n   B ${res[other].get(k)}`); console.log('ROW diff', other, d.length, 'of', res.base.size); const by = {}; for (const l of d) { const m = l.split(/[ :]/)[1]; by[m] = (by[m] || 0) + 1; } console.log('ROW mods', JSON.stringify(by)); console.log(d.slice(0, 400).map(x => 'DIFF ' + x.slice(0, 500)).join('\n')); }
  process.exit(0);
})().catch((e) => { console.log('::error::' + (e.stack || e)); process.exit(1); });
