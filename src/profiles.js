// ชุดมอดของผู้เล่นเอง (ไว้เล่นเซิร์ฟอื่น) — แต่ละชุดมีโฟลเดอร์เกมแยก: มอด ค่าตั้ง และโลกไม่ปนกับแพ็ก Comet MC
// ไฟล์เกมหลัก (versions / libraries / assets) ใช้ร่วมกัน ไม่ต้องโหลดซ้ำ — ไม่ขึ้นกับ Electron จึงทดสอบแยกได้
const fs = require('fs');
const fsp = fs.promises;
const os = require('os');
const path = require('path');
const crypto = require('crypto');
const { zipEntries } = require('./vault');
const { isValidZip } = require('./game');

const COMET = 'comet';
const LOADERS = ['forge', 'neoforge', 'fabric', 'vanilla'];
const cmpVer = (a, b) => {
  const pa = String(a).split('.').map(Number), pb = String(b).split('.').map(Number);
  for (let i = 0; i < 3; i++) if ((pa[i] || 0) !== (pb[i] || 0)) return (pa[i] || 0) - (pb[i] || 0);
  return 0;
};

/** ที่อยู่เซิร์ฟ "host" หรือ "host:port" */
function parseServer(text) {
  const t = String(text || '').trim();
  if (!t) return null;
  const m = /^([a-z0-9](?:[a-z0-9._-]{0,250}[a-z0-9])?)(?::(\d{1,5}))?$/i.exec(t);
  if (!m || (m[2] && (Number(m[2]) < 1 || Number(m[2]) > 65535))) throw new Error('ที่อยู่เซิร์ฟไม่ถูกต้อง ตัวอย่าง: play.example.com หรือ play.example.com:25565');
  return { host: m[1], port: m[2] ? Number(m[2]) : 25565 };
}

function clean(input) {
  const name = String((input && input.name) || '').replace(/\s+/g, ' ').trim().slice(0, 40);
  if (!name) throw new Error('ตั้งชื่อชุดมอดก่อน');
  const mc = String((input && input.mc) || '').trim();
  if (!/^\d{1,2}(\.\d{1,2}){1,2}$/.test(mc)) throw new Error('เลือกเวอร์ชัน Minecraft ก่อน');
  const loader = String((input && input.loader) || '');
  if (!LOADERS.includes(loader)) throw new Error('เลือกตัวโหลดมอดก่อน');
  if (loader === 'neoforge' && cmpVer(mc, '1.20.2') < 0) throw new Error('NeoForge ใช้ได้กับ Minecraft 1.20.2 ขึ้นไป เลือก Forge แทน');
  if (loader === 'fabric' && cmpVer(mc, '1.14') < 0) throw new Error('Fabric ใช้ได้กับ Minecraft 1.14 ขึ้นไป เลือก Forge แทน');
  parseServer(input.server);
  return { name, mc, loader, server: String(input.server || '').trim() };
}

/** มอดนี้ทำมาสำหรับตัวโหลดอื่นหรือไม่ (เตือนเฉย ๆ ไม่ห้าม) */
function loaderWarning(buf, loader) {
  let e;
  try { e = zipEntries(buf); } catch { return ''; }
  const kinds = [];
  if (e.has('META-INF/mods.toml') || e.has('mcmod.info')) kinds.push('forge');
  if (e.has('META-INF/neoforge.mods.toml')) kinds.push('neoforge');
  if (e.has('fabric.mod.json') || e.has('quilt.mod.json')) kinds.push('fabric');
  if (!kinds.length || kinds.includes(loader)) return '';
  if (loader === 'neoforge' && kinds.includes('forge')) return ''; // NeoForge 1.20.2-1.20.4 ยังใช้ mods.toml
  const label = { forge: 'Forge', neoforge: 'NeoForge', fabric: 'Fabric', vanilla: 'Minecraft ธรรมดา (ไม่โหลดมอด)' };
  return `มอดนี้ทำมาสำหรับ ${kinds.map(k => label[k]).join('/')} แต่ชุดนี้ใช้ ${label[loader]}`;
}

function store(dataDir) {
  const file = path.join(dataDir, 'profiles.json');
  const dirOf = (id) => path.join(dataDir, 'profiles', id);
  const modsOf = (id) => path.join(dirOf(id), 'mods');
  const offOf = (id) => path.join(dirOf(id), 'mods-off');
  const read = () => {
    let d = null;
    try { d = JSON.parse(fs.readFileSync(file, 'utf8')); } catch {}
    const list = d && Array.isArray(d.list) ? d.list.filter(p => p && /^[a-f0-9]{8}$/.test(p.id)) : [];
    const active = d && list.some(p => p.id === d.active) ? d.active : COMET;
    return { active, list };
  };
  const write = (d) => {
    fs.mkdirSync(dataDir, { recursive: true });
    fs.writeFileSync(`${file}.tmp`, JSON.stringify(d, null, 2));
    fs.renameSync(`${file}.tmp`, file);
    return d;
  };
  const get = (id) => {
    const p = read().list.find(x => x.id === id);
    if (!p) throw new Error('ไม่พบชุดมอดนี้');
    return p;
  };
  const update = (id, fn) => { const d = read(); const p = d.list.find(x => x.id === id); if (p) { fn(p); write(d); } };
  const jarName = (n) => {
    const b = path.basename(String(n || ''));
    if (b !== n || !/\.jar$/i.test(b)) throw new Error('ชื่อไฟล์มอดไม่ถูกต้อง');
    return b;
  };

  return {
    read, get, dirOf, modsOf, offOf,
    active() { const d = read(); return d.active === COMET ? null : d.list.find(p => p.id === d.active); },
    setActive(id) { const d = read(); if (id !== COMET && !d.list.some(p => p.id === id)) throw new Error('ไม่พบชุดมอดนี้'); d.active = id; return write(d); },
    create(input) {
      const p = { id: crypto.randomBytes(4).toString('hex'), ...clean(input), warn: {} };
      fs.mkdirSync(modsOf(p.id), { recursive: true });
      const d = read(); d.list.push(p); d.active = p.id; write(d);
      return p;
    },
    edit(id, input) { const next = clean(input); get(id); update(id, p => Object.assign(p, next)); return get(id); },
    forget(id) { const d = read(); d.list = d.list.filter(p => p.id !== id); if (d.active === id) d.active = COMET; write(d); },
    async mods(id) {
      const p = get(id), out = [];
      for (const [dir, on] of [[modsOf(id), true], [offOf(id), false]]) {
        for (const f of await fsp.readdir(dir).catch(() => [])) {
          if (!/\.jar$/i.test(f)) continue;
          const st = await fsp.stat(path.join(dir, f)).catch(() => null);
          if (st && st.isFile()) out.push({ fileName: f, size: st.size, on, warn: (p.warn || {})[f] || '' });
        }
      }
      return out.sort((a, b) => a.fileName.localeCompare(b.fileName, 'en', { sensitivity: 'base' }));
    },
    /** เพิ่มมอดจากไฟล์ .jar หรือ .zip ที่ข้างในมี .jar (คัดลอก ไม่ย้ายของเดิม) */
    async add(id, paths) {
      const p = get(id), added = [], bad = [];
      await fsp.mkdir(modsOf(id), { recursive: true });
      const one = async (src) => {
        const name = path.basename(src);
        if (!isValidZip(src)) { bad.push(name); return; }
        const dest = path.join(modsOf(id), name);
        if (path.resolve(src) !== path.resolve(dest)) await fsp.copyFile(src, dest);
        await fsp.rm(path.join(offOf(id), name), { force: true });
        const warn = loaderWarning(await fsp.readFile(dest), p.loader);
        update(id, (x) => { x.warn = { ...(x.warn || {}) }; if (warn) x.warn[name] = warn; else delete x.warn[name]; });
        added.push({ fileName: name, warn });
      };
      for (const src of paths) {
        const name = path.basename(String(src));
        try {
          if (/\.jar$/i.test(name)) { await one(src); continue; }
          if (!/\.zip$/i.test(name)) { bad.push(name); continue; }
          const tmp = await fsp.mkdtemp(path.join(os.tmpdir(), 'comet-prof-'));
          try {
            await require('extract-zip')(src, { dir: tmp });
            const found = [];
            const walk = async (d) => { for (const ent of await fsp.readdir(d, { withFileTypes: true })) {
              const q = path.join(d, ent.name);
              if (ent.isDirectory()) { if (ent.name !== '__MACOSX') await walk(q); } else if (/\.jar$/i.test(ent.name) && !ent.name.startsWith('._')) found.push(q);
            } };
            await walk(tmp);
            if (!found.length) bad.push(`${name} (ข้างในไม่มีไฟล์ .jar)`);
            for (const q of found) await one(q);
          } finally { await fsp.rm(tmp, { recursive: true, force: true }).catch(() => {}); }
        } catch (e) { bad.push(name); }
      }
      return { added, bad };
    },
    async toggle(id, fileName, on) {
      get(id); const f = jarName(fileName);
      const from = path.join(on ? offOf(id) : modsOf(id), f), to = path.join(on ? modsOf(id) : offOf(id), f);
      await fsp.mkdir(path.dirname(to), { recursive: true });
      await fsp.rm(to, { force: true });
      await fsp.rename(from, to);
    },
    fileOf(id, fileName) {
      get(id); const f = jarName(fileName);
      return [path.join(modsOf(id), f), path.join(offOf(id), f)].find(x => fs.existsSync(x)) || null;
    }
  };
}

module.exports = { store, parseServer, loaderWarning, clean, cmpVer, COMET };
