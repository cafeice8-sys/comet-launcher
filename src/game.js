// ติดตั้งและเปิด Minecraft (Forge / Fabric) ด้วยไลบรารี XMCL — ไม่ขึ้นกับ Electron จึงทดสอบบน GitHub Actions ได้
const fs = require('fs');
const path = require('path');

const UA = 'comet-launcher (github.com/cafeice8-sys/comet-launcher)';

async function fetchJson(url) {
  const res = await fetch(url, { headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(30000) });
  if (!res.ok) throw new Error(`HTTP ${res.status} ${url}`);
  return res.json();
}

let xmcl = null;
async function loadXmcl() {
  if (xmcl) return xmcl;
  const merge = (m) => ({ ...(m && m.default && typeof m.default === 'object' ? m.default : {}), ...m });
  const installer = merge(await import('@xmcl/installer'));
  const core = merge(await import('@xmcl/core'));
  const fn = (obj, names) => {
    for (const n of names) if (typeof obj[n] === 'function') return obj[n];
    return undefined;
  };
  installer.installVanilla = fn(installer, ['install', 'installVersion', 'installMinecraft']);
  installer.installVanillaTask = fn(installer, ['installTask', 'installVersionTask', 'installMinecraftTask']);
  installer.listVersions = fn(installer, ['getVersionList', 'getMinecraftVersionList', 'fetchVersionList']);
  xmcl = { installer, core };
  return xmcl;
}

async function resolveForgeVersion(mc, wanted) {
  if (wanted && !['recommended', 'latest'].includes(wanted)) return wanted;
  const promos = (await fetchJson('https://files.minecraftforge.net/net/minecraftforge/forge/promotions_slim.json')).promos || {};
  const v = promos[`${mc}-${wanted === 'latest' ? 'latest' : 'recommended'}`] || promos[`${mc}-latest`];
  if (!v) throw new Error(`ไม่พบ Forge สำหรับ ${mc}`);
  return v;
}

async function resolveFabricVersion(mc, wanted) {
  if (wanted && wanted !== 'latest' && wanted !== 'recommended') return wanted;
  const list = await fetchJson(`https://meta.fabricmc.net/v2/versions/loader/${encodeURIComponent(mc)}`);
  const pick = list.find(x => x.loader && x.loader.stable) || list[0];
  return pick.loader.version;
}

// โหลดไฟล์จำนวนมากอาจพลาดบางไฟล์ ลองใหม่ (ไฟล์ที่โหลดแล้วจะถูกข้าม)
async function withRetry(label, fn, onStage, tries = 4) {
  for (let i = 1; ; i++) {
    try { return await fn(); } catch (e) {
      if (i >= tries) throw e;
      onStage(`${label} ไม่ครบ กำลังลองใหม่ (${i}/${tries - 1})...`, null);
      await new Promise(r => setTimeout(r, 2000 * i));
    }
  }
}

function describeError(e, depth = 0) {
  if (!e || depth > 4) return '';
  const inner = Array.isArray(e.errors) && e.errors.length ? describeError(e.errors[0], depth + 1) : (e.cause ? describeError(e.cause, depth + 1) : '');
  const own = `${e.name || 'Error'}: ${e.message || e}${e.url ? ` [${e.url}]` : ''}${e.code ? ` (${e.code})` : ''}`;
  return inner ? `${own} <- ${inner}` : own;
}

const markerFile = (root, id) => path.join(root, 'versions', id, '.comet-ready');

async function runTask(installer, makeTask, fallback, onFraction) {
  try {
    if (typeof makeTask === 'function') {
      const task = makeTask();
      if (task && typeof task.startAndWait === 'function') {
        return await task.startAndWait({
          onUpdate() {
            if (onFraction && task.total > 0) onFraction(Math.min(1, task.progress / task.total));
          }
        });
      }
    }
  } catch (e) {
    if (!String(e && e.message).includes('is not a function')) throw e;
  }
  return fallback();
}

/**
 * ติดตั้ง Minecraft + ตัวโหลดมอด แล้วคืนชื่อเวอร์ชันที่ใช้เปิดเกม
 * onStage(text, fraction 0..1)
 */
async function installGame({ root, mc, loader = 'forge', loaderVersion = 'recommended', javaPath, onStage = () => {} }) {
  const { installer, core } = await loadXmcl();
  fs.mkdirSync(root, { recursive: true });
  const profiles = path.join(root, 'launcher_profiles.json');
  if (!fs.existsSync(profiles)) fs.writeFileSync(profiles, JSON.stringify({ profiles: {} }));

  // 1) Minecraft ตัวเกมหลัก
  const vanillaReady = fs.existsSync(markerFile(root, mc));
  if (!vanillaReady) {
    onStage(`กำลังโหลด Minecraft ${mc} (ครั้งแรกครั้งเดียว)...`, 0);
    const list = await installer.listVersions();
    const meta = list.versions.find(v => v.id === mc);
    if (!meta) throw new Error(`ไม่พบ Minecraft ${mc}`);
    await withRetry(`โหลด Minecraft ${mc}`, () => runTask(installer, installer.installVanillaTask && (() => installer.installVanillaTask(meta, root)), () => installer.installVanilla(meta, root),
      (f) => onStage(`กำลังโหลด Minecraft ${mc} (${Math.round(f * 100)}%)...`, f * 0.6)), onStage);
    fs.writeFileSync(markerFile(root, mc), new Date().toISOString());
  }

  // 2) ตัวโหลดมอด
  let versionId;
  if (loader === 'forge') {
    let forgeVer;
    try {
      forgeVer = await resolveForgeVersion(mc, loaderVersion);
    } catch (e) {
      const existing = fs.existsSync(path.join(root, 'versions')) ? fs.readdirSync(path.join(root, 'versions')).filter(d => d.startsWith(`${mc}-forge-`) && fs.existsSync(markerFile(root, d))) : [];
      if (!existing.length) throw e;
      versionId = existing.sort().pop();
    }
    if (!versionId) {
      const guessId = `${mc}-forge-${forgeVer}`;
      if (fs.existsSync(markerFile(root, guessId))) {
        versionId = guessId;
      } else {
        onStage(`กำลังติดตั้ง Forge ${forgeVer} (ครั้งแรกอาจใช้เวลาหลายนาที)...`, 0.62);
        versionId = await withRetry('ติดตั้ง Forge', () => installer.installForge({ mcversion: mc, version: forgeVer }, root, { java: javaPath }), onStage);
      }
    }
  } else if (loader === 'fabric') {
    const fabricVer = await resolveFabricVersion(mc, loaderVersion);
    versionId = `fabric-loader-${fabricVer}-${mc}`;
    const file = path.join(root, 'versions', versionId, `${versionId}.json`);
    if (!fs.existsSync(file)) {
      const profile = await fetchJson(`https://meta.fabricmc.net/v2/versions/loader/${encodeURIComponent(mc)}/${encodeURIComponent(fabricVer)}/profile/json`);
      fs.mkdirSync(path.dirname(file), { recursive: true });
      fs.writeFileSync(file, JSON.stringify(profile, null, 2));
    }
  } else {
    versionId = mc;
  }

  // 3) ไลบรารีที่ขาด
  if (!fs.existsSync(markerFile(root, versionId))) {
    onStage('กำลังตรวจไฟล์เกมให้ครบ...', 0.85);
    const resolved = await core.Version.parse(root, versionId);
    await withRetry('ตรวจไฟล์เกม', () => installer.installDependencies(resolved), onStage);
    fs.writeFileSync(markerFile(root, versionId), new Date().toISOString());
  }
  onStage('ไฟล์เกมพร้อมแล้ว', 1);
  return versionId;
}

/** เปิดเกม คืน ChildProcess */
async function startGame({ root, versionId, javaPath, auth, ramGb = 4, window = {}, server = null }) {
  const { core } = await loadXmcl();
  return core.launch({
    gamePath: root,
    javaPath,
    version: versionId,
    gameProfile: { id: auth.uuid, name: auth.name },
    accessToken: auth.accessToken,
    userType: 'msa',
    properties: {},
    minMemory: 1024,
    maxMemory: Math.round(ramGb * 1024),
    resolution: window.fullscreen ? { fullscreen: true } : { width: window.width || 1280, height: window.height || 720 },
    launcherName: 'comet-launcher',
    launcherBrand: 'comet-launcher',
    ...(server && server.host ? { quickPlayMultiplayer: `${server.host}:${server.port || 25565}` } : {}),
    extraExecOption: { detached: false }
  });
}

module.exports = { installGame, startGame, resolveForgeVersion, loadXmcl, describeError };
