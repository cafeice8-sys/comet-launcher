// ลองเปิดเกมจริงด้วยแพ็กทั้งชุดบนเครื่อง Windows ของ GitHub แล้วบอกว่าเข้าถึงหน้าเมนูไหม
const fs = require('fs'), path = require('path');
const g = require('../../src/game'), perf = require('../../src/perf'), { diagnose } = require('../../docs/diagnose');
const save = (o) => { fs.writeFileSync('boot.json', JSON.stringify(o)); console.log(JSON.stringify(o, null, 1)); process.exit(0); };
(async () => {
  const man = JSON.parse(fs.readFileSync('modpack/manifest.json', 'utf8')), root = path.join(process.env.RUNNER_TEMP, 'boot'), mods = path.join(root, 'mods'); fs.mkdirSync(mods, { recursive: true });
  if (fs.existsSync('modpack/overrides')) fs.cpSync('modpack/overrides', root, { recursive: true });
  const local = ['modpack/mods', 'modpack/mods/optional'].flatMap(d => (fs.existsSync(d) ? fs.readdirSync(d) : []).filter(f => /\.jar$/i.test(f)).map(f => path.join(d, f)));
  for (const f of local) fs.copyFileSync(f, path.join(mods, path.basename(f)));
  let missing = [];
  await g.mapLimit([...man.mods.filter(m => !m.disabled), ...perf.missingPerfMods(man, local.map(f => path.basename(f)))], 8, async (m) => {
    for (let t = 0; ; t++) try { const f = m.curseforge ? await g.resolveCurseForge(m.curseforge.projectID, m.curseforge.fileID) : { url: m.url, fileName: m.fileName }; await g.download(f.url, path.join(mods, f.fileName), m.sha1 ? { sha1: m.sha1 } : {}); return; } catch (e) { if (t > 1) { missing.push(`${m.name}: ${e.message}`); return; } }
  });
  if (missing.length) return save({ ok: false, version: man.version, findings: [{ title: 'โหลดมอดไม่ครบ', why: 'รันเชอร์ของทุกคนจะติดตรงนี้เหมือนกัน', list: missing.slice(0, 8), steps: ['ปิดมอดที่โหลดไม่ได้ หรือย้อนแพ็ก'] }] });
  const java = path.join(process.env.JAVA_HOME, 'bin', 'java.exe');
  const versionId = await g.installGame({ root, mc: man.minecraft, loader: man.loader || 'forge', loaderVersion: man.loaderVersion, javaPath: java, onStage: () => {} });
  const t0 = Date.now(), p = await g.startGame({ root, mc: man.minecraft, versionId, javaPath: java, auth: { accessToken: '0', uuid: '00000000000000000000000000000000', name: 'Tester' }, ramGb: 8, jvmArgs: perf.jvmArgs(), window: { width: 1280, height: 720 } });
  let out = '', hit = 0, code = null; const kill = () => p.kill('SIGKILL');
  await new Promise((r) => {
    const t = setTimeout(() => { kill(); r(); }, 15 * 60000);
    const add = (d) => { out += d; if (!hit && /Game took [\d.]+ seconds to start|Sound engine started/.test(out)) { hit = Date.now(); setTimeout(kill, 40000); } if (/Loading errors encountered|Failed to complete lifecycle event|Missing or unsupported mandatory dependencies/.test(String(d))) setTimeout(kill, 20000); };
    p.stdout.on('data', add); p.stderr.on('data', add); p.on('exit', (c) => { code = c; clearTimeout(t); r(); });
  });
  const log = path.join(root, 'logs', 'latest.log'), cr = path.join(root, 'crash-reports'); let text = fs.existsSync(log) ? fs.readFileSync(log, 'utf8') : out; const crashes = fs.existsSync(cr) ? fs.readdirSync(cr) : [];
  for (const f of crashes) text += '\n' + fs.readFileSync(path.join(cr, f), 'utf8');
  const d = diagnose(text), stuck = /Missing or unsupported mandatory dependencies|LoadingFailedException|has failed to load/.test(text);
  console.log('diagnose', JSON.stringify(d.findings.map(f => [f.id, f.line || f.list]))); // เกมปกติไม่ควรเจออะไร
  if (hit && !crashes.length && !stuck) return save({ ok: true, version: man.version, secs: Math.round((hit - t0) / 1000) });
  console.log(text.split('\n').slice(-60).join('\n').slice(0, 9000));
  save({ ok: false, version: man.version, findings: d.findings.length ? d.findings : [{ title: 'เกมเปิดไม่ขึ้น', why: `ปิดตัวด้วยรหัส ${code}`, steps: ['ย้อนแพ็กไปรุ่นก่อน'] }] });
})().catch((e) => save({ ok: false, infra: true, version: 'x', why: String(e.message || e).slice(0, 200) }));
