// ประกอบมอดทั้งแพ็กแล้วลองเปิดจริงบนเครื่องทดสอบ (server = โหลดมอดฝั่งเซิร์ฟ, client = เปิดเกมถึงหน้าเมนู)
const fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process');
const g = require('../src/game'), perf = require('../src/perf');
const side = process.argv[2], PACK = process.env.PACK || 'modpack', SKIP = process.env.SKIP ? new RegExp(process.env.SKIP, 'i') : null;
const CLIENT_ONLY = /^(oculus|figura|figuraextrabone|fightura|WI-Zoom|freecam|BadOptimizations|daohangmenu|daohangskin|entityculling)/i;
(async () => {
  const man = JSON.parse(fs.readFileSync(`${PACK}/manifest.json`, 'utf8'));
  const root = path.join(process.env.RUNNER_TEMP || os.tmpdir(), `pack ${side}`), mods = path.join(root, 'mods');
  fs.mkdirSync(mods, { recursive: true });
  if (fs.existsSync(`${PACK}/overrides`)) fs.cpSync(`${PACK}/overrides`, root, { recursive: true }); // ค่าตั้งของแพ็ก เหมือนที่รันเชอร์ลงให้
  const local = [`${PACK}/mods`, `${PACK}/mods/optional`].flatMap(d => fs.readdirSync(d).filter(f => /\.jar$/i.test(f)).map(f => path.join(d, f)));
  const keep = (n) => (side === 'client' || !CLIENT_ONLY.test(n)) && !(SKIP && SKIP.test(n));
  for (const f of local) if (keep(path.basename(f))) fs.copyFileSync(f, path.join(mods, path.basename(f)));
  const EXTRA = (process.env.EXTRA || '').split(',').filter(Boolean).map(x => { const [projectID, fileID] = x.split(':'); return { name: x, curseforge: { projectID, fileID } }; });
  const all = [...EXTRA, ...man.mods.filter(m => !m.disabled), ...perf.missingPerfMods(man, local.map(f => path.basename(f)))];
  await g.mapLimit(all, 8, async (m) => {
    const f = m.curseforge ? await g.resolveCurseForge(m.curseforge.projectID, m.curseforge.fileID) : { url: m.url, fileName: m.fileName };
    if (m.curseforge) console.log('cf', m.name, '->', f.fileName, f.url);
    if (keep(f.fileName)) await g.download(f.url, path.join(mods, f.fileName), m.sha1 ? { sha1: m.sha1 } : {});
  });
  const PROBE = process.env.PROBE && side === 'client';
  if (PROBE) { fs.copyFileSync('scripts/probe/zzprobe-1.jar', path.join(mods, 'zzprobe-1.jar')); fs.cpSync('scripts/probe/avatar', path.join(root, 'figura/avatars/probe'), { recursive: true }); }
  for (const u of (process.env.EXTRA_URLS || '').split(/\s+/).filter(Boolean)) { const n = decodeURIComponent(u.split('/').pop()); await g.download(u, path.join(mods, n)); console.log('extra', n); }
  console.log(side, 'mods', fs.readdirSync(mods).length);
  let proc, done;
  const java = path.join(process.env.JAVA_HOME, 'bin', process.platform === 'win32' ? 'java.exe' : 'java');
  if (side === 'server') {
    const v = `${man.minecraft}-${man.loaderVersion}`, inst = path.join(root, 'installer.jar');
    await g.download(`https://maven.minecraftforge.net/net/minecraftforge/forge/${v}/forge-${v}-installer.jar`, inst);
    cp.execFileSync(java, ['-jar', inst, '--installServer', root], { cwd: root, stdio: 'ignore' });
    proc = cp.spawn(java, ['-Xmx9G', `@libraries/net/minecraftforge/forge/${v}/unix_args.txt`, 'nogui'], { cwd: root });
    done = /You need to agree to the EULA/; // มอดโหลดครบแล้วก่อนถึงขั้นนี้
  } else {
    const versionId = await g.installGame({ root, mc: man.minecraft, loader: 'forge', loaderVersion: man.loaderVersion, javaPath: java, onStage: () => {} });
    proc = await g.startGame({ root, mc: man.minecraft, versionId, javaPath: java, auth: { accessToken: '0', uuid: '00000000000000000000000000000000', name: 'Tester' }, ramGb: 8, jvmArgs: perf.jvmArgs(), window: { width: 1280, height: 720 } });
    done = /Game took [\d.]+ seconds to start|Sound engine started/;
  }
  if (PROBE) done = /PROBE DONE/;
  let out = '', hit = null;
  const add = (d) => { out += d; if (!hit && done.test(out)) { hit = Date.now(); setTimeout(() => proc.kill('SIGKILL'), side === 'client' && !PROBE ? 45000 : 3000); } };
  proc.stdout.on('data', add); proc.stderr.on('data', add);
  const t0 = Date.now();
  const code = await new Promise((r) => { proc.on('exit', r); setTimeout(() => { proc.kill('SIGKILL'); r('timeout'); }, (PROBE ? 24 : 14) * 60000); });
  const log = path.join(root, 'logs', 'latest.log'), text = fs.existsSync(log) ? fs.readFileSync(log, 'utf8') : out;
  if (PROBE) { console.log('=== PROBE'); console.log(out.split('\n').filter(l => /PROBE /.test(l)).map(l => l.slice(0, 500)).join('\n')); if (fs.existsSync(path.join(root, 'probe'))) fs.cpSync(path.join(root, 'probe'), 'probe-out', { recursive: true }); if (fs.existsSync(log)) { fs.mkdirSync('probe-out', { recursive: true }); fs.copyFileSync(log, 'probe-out/latest.log'); } }
  const bad = text.split('\n').filter(l => /Missing or unsupported|Mod ID:|InjectionError|MixinApplyError|InvalidInjection|MixinTransformerError|Failure message|LoadingFailedException|Mod File:|has failed to load|judgement_cut_normal|invalid dist|NoClassDefFound|Failed to create mod instance|Encountered an error during|Mixin apply for mod|Found duplicate mod|\/FATAL/i.test(l));
  console.log('=== BAD'); console.log(bad.slice(0, 80).map(l => l.slice(0, 420)).join('\n'));
  const cr = path.join(root, 'crash-reports');
  if (fs.existsSync(cr)) for (const f of fs.readdirSync(cr)) { console.log('=== CRASH', f); console.log(fs.readFileSync(path.join(cr, f), 'utf8').slice(0, 5000)); console.log(fs.readFileSync(path.join(cr, f), 'utf8').split('\n').filter(l => /^Caused by/.test(l)).slice(0, 12).join('\n')); }
  console.log('=== TAIL'); console.log(text.split('\n').slice(-25).map(l => l.slice(0, 300)).join('\n'));
  if (!hit) throw new Error(`${side}: exit ${code} before finishing`);
  if (fs.existsSync(cr) && fs.readdirSync(cr).length) throw new Error(`${side}: crashed after start`);
  console.log(`::notice title=${side}::ready after ${Math.round((hit - t0) / 1000)}s`);
})().then(() => process.exit(0)).catch((e) => { console.log(`::error title=${side}::${String(e.message || e).slice(0, 600)}`); process.exit(1); });
