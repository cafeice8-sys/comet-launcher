// ทดสอบชุดมอดบน Windows จริง: ติดตั้งแต่ละเวอร์ชัน/ตัวโหลด แล้วเปิดเกมจนตัวโหลดมอดเริ่มทำงาน (เครื่องทดสอบไม่มีการ์ดจอ เลยดูแค่ถึงขั้นนี้)
const fs = require('fs'), os = require('os'), path = require('path');
const g = require('../src/game'), perf = require('../src/perf');
const [mc, loader] = process.argv.slice(2);
(async () => {
  const releases = await g.listReleases();
  console.log('releases', releases.length, releases.slice(0, 6).join(' '), '...', releases.slice(-2).join(' '));
  const want = mc === 'latest' ? releases[0] : mc;
  const base = fs.mkdtempSync(path.join(os.tmpdir(), 'comet-prof-')), root = path.join(base, 'minecraft'), gameDir = path.join(base, 'profiles', 'abcd1234');
  const major = await g.javaMajorFor(root, want);
  const javaPath = await g.ensureJava(base, () => {}, (...a) => console.log('[java]', ...a), major);
  console.log('java wanted', major, 'got', await g.javaMajor(javaPath), javaPath);
  let last = '';
  const versionId = await g.installGame({ root, mc: want, loader, javaPath, onStage: (t) => { const k = t.replace(/[\d:%().]+/g, ''); if (k !== last) { last = k; console.log('stage:', t); } } });
  fs.mkdirSync(path.join(gameDir, 'mods'), { recursive: true });
  const proc = await g.startGame({ root, gameDir, mc: want, versionId, javaPath: javaPath.replace(/javaw\.exe$/i, 'java.exe'), auth: { accessToken: '0', uuid: '00000000000000000000000000000000', name: 'Tester' }, ramGb: 3, jvmArgs: perf.jvmArgs(), server: { host: '127.0.0.1', port: 25565 } });
  let out = '';
  const add = (d) => { out += d; };
  proc.stdout.on('data', add); proc.stderr.on('data', add);
  const code = await new Promise((res) => { proc.on('exit', res); setTimeout(() => { proc.kill(); res('killed after 90s'); }, 90000); });
  console.log(out.slice(0, 2500)); console.log('...'); console.log(out.slice(-1800));
  const inDir = fs.readdirSync(gameDir);
  console.log('exit', code, 'game dir', inDir.join(' '), '| shared root', fs.readdirSync(root).join(' '));
  const ok = /Setting user|Loading Minecraft|ModLauncher running|Backend library|LWJGL/i.test(out);
  const badArgs = /Unrecognized VM option|Could not create the Java Virtual Machine|UnsupportedClassVersionError|ClassNotFoundException: (net\.minecraft|cpw|net\.fabricmc)/i.exec(out);
  if (!ok || badArgs) throw new Error(`${want} ${loader}: did not start (${badArgs ? badArgs[0] : 'no startup line'})`);
  if (fs.existsSync(path.join(root, 'logs'))) throw new Error('game wrote into the shared folder');
  console.log(`::notice title=${want} ${loader}::started ${versionId} on Java ${major}`);
})().then(() => process.exit(0)).catch((e) => { console.log(`::error title=${mc} ${loader}::${g.describeError(e).slice(0, 700).replace(/\r?\n/g, ' ')}`); process.exit(1); });
