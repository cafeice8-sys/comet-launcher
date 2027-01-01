// ผู้ช่วยตอบ "ทำไมเข้าไม่ได้": เช็กบัญชี มอด เซิร์ฟ และเกมรอบล่าสุดให้เอง แล้วตอบเป็นภาษาไทย (ผู้เล่นไม่ต้องหาไฟล์อะไรมาใส่)
const net = require('net');
const dns = require('dns').promises;
const { diagnose } = require('../docs/diagnose');

// ---------- ถามสถานะเซิร์ฟ Minecraft ตรงๆ ----------
const varint = (n) => { const o = []; n >>>= 0; do { let b = n & 127; n >>>= 7; if (n) b |= 128; o.push(b); } while (n); return Buffer.from(o); };
const readVar = (b, i) => { let v = 0, s = 0; for (let k = 0; k < 5; k++) { if (i >= b.length) return null; const x = b[i++]; v |= (x & 127) << s; if (!(x & 128)) return [v >>> 0, i]; s += 7; } return null; };
const pack = (...p) => { const d = Buffer.concat(p); return Buffer.concat([varint(d.length), d]); };
async function ping(host, port = 25565, ms = 5000) {
  if (!host) return { known: false };
  let to = { name: host, port: Number(port) || 25565 };
  if (to.port === 25565 && !net.isIP(host)) { try { const r = await Promise.race([dns.resolveSrv(`_minecraft._tcp.${host}`), new Promise((_, no) => setTimeout(no, 2000))]); if (r && r[0]) to = { name: r[0].name, port: r[0].port }; } catch { /* ไม่มี SRV ใช้พอร์ตปกติ */ } }
  return new Promise((done) => {
    let buf = Buffer.alloc(0), over = false; const s = net.connect(to.port, to.name);
    const end = (r) => { if (over) return; over = true; clearTimeout(t); s.destroy(); done({ known: true, ...r }); }, t = setTimeout(() => end({ online: false }), ms);
    s.on('error', () => end({ online: false })); s.on('close', () => end({ online: false }));
    s.on('connect', () => { const h = Buffer.from(host), p = Buffer.alloc(2); p.writeUInt16BE(to.port); s.write(Buffer.concat([pack(Buffer.from([0]), varint(763), varint(h.length), h, p, Buffer.from([1])), pack(Buffer.from([0]))])); });
    s.on('data', (d) => {
      buf = Buffer.concat([buf, d]); if (buf.length > 4e6) return end({ online: true });
      const a = readVar(buf, 0); if (!a || buf.length < a[1] + a[0]) return; const b = readVar(buf, a[1]), c = b && readVar(buf, b[1]); if (!c) return end({ online: true });
      try { const j = JSON.parse(buf.subarray(c[1], c[1] + c[0]).toString('utf8')), q = j.players || {}; end({ online: true, players: Number(q.online) || 0, max: Number(q.max) || 0 }); } catch { end({ online: true }); }
    });
  });
}

// ---------- คำตอบ ----------
const A = (title, text, steps = [], act = null) => ({ title, text, steps: steps.filter((s, _i, all) => !/^แอดมิน/.test(s) || all.length < 2).map(s => s.replace(/^คนเล่น: /, '')), act });
const TOPIC = [
  ['lag', /กระตุก|แลค|แลก|หน่วง|ช้า|เฟรม|fps|lag|ไม่ลื่น|เครื่องร้อน/i],
  ['skin', /สกิน|skin|ฟิกุ|ฟิกก|figura|อวาตาร/i],
  ['login', /ล็อกอิน|ล๊อกอิน|ล็อคอิน|login|log in|microsoft|ไมโครซอฟ|บัญชี|ไอดี|รหัส/i],
  ['load', /โหลด|download|อัปเดต|อัพเดต|ติดที่|%/i],
  ['crash', /เด้ง|หลุด|แครช|crash|ปิดเอง|ค้าง|ดับ|จอดำ|เปิดไม่ขึ้น|ไม่ขึ้น|เปิดไม่ติด|เปิดเกมไม่/i],
  ['join', /เข้าไม่|เข้าเซิ|เข้าเกม|เข้าเล่น|ต่อไม่|เชื่อมต่อ|connect|join|เซิฟ|เซิร์ฟ|ล่ม/i]
];
// เกมที่เปิดถึงเมนูได้ มักมีคำเตือนเล็กๆ ใน log เป็นปกติ: เชื่อเฉพาะสาเหตุที่ทำให้หลุดจริง
const REAL = new Set(['oom', 'ram-reserve', 'payload', 'login', 'whitelist', 'driver-crash']);
function pickLast(text, at) {
  const d = diagnose(text); let f = d.findings[0];
  if (d.reachedMenu && !d.crashed) { f = d.findings.find(x => REAL.has(x.id)); if (/mismatched mod channel list|Incompatible (mod set|FML modded server)|Failed to synchronize registry/i.test(text)) f = d.findings.find(x => x.id === 'mismatch') || f; }
  return f ? { id: f.id, title: f.title, text: f.why, steps: f.steps, list: (f.list || []).slice(0, 4), at } : null;
}
const actOf = (id) => ({ mismatch: 'refresh', zip: 'reset', missing: 'reset', modcrash: 'reset', duplicate: 'reset', java: 'repair', login: 'login', oom: 'ram', 'ram-reserve': 'ram', payload: 'refresh' }[id] || null);

// f = ผลเช็กจริงจากเครื่องนี้ { online, login, name, whitelist, discord, server, pending, last, ram, totalRam, lite, update }
function answer(q, f) {
  q = String(q || '').slice(0, 20000);
  const topic = (TOPIC.find(([, re]) => re.test(q)) || ['all'])[0], out = [];
  const pasted = q.length > 24 && /[a-z]{4,}/i.test(q) ? diagnose(q).findings[0] : null;
  if (pasted) out.push(A(pasted.title, pasted.why, pasted.steps, actOf(pasted.id)));
  if (f.running) out.push(A('เกมเปิดอยู่แล้ว', 'รันเชอร์เปิดเกมซ้ำไม่ได้', ['ดูที่แถบงานด้านล่างจอว่ามีหน้าต่าง Minecraft ไหม', 'ถ้าไม่มี ให้เปิด Task Manager แล้วปิด "OpenJDK Platform binary" หรือ "javaw"']));
  if (!f.online) out.push(A('เครื่องนี้ต่อเน็ตไม่ได้', 'รันเชอร์ดึงรายการมอดจากอินเทอร์เน็ตไม่ได้', ['เช็ก Wi-Fi หรือสาย LAN', 'ปิด VPN แล้วลองใหม่', 'ถ้าเว็บอื่นเปิดได้ปกติ รอสัก 10 นาทีแล้วกดอีกครั้ง'], 'refresh'));
  if (!f.login) out.push(A('ยังไม่ได้ล็อกอิน', 'ต้องล็อกอินบัญชี Microsoft ที่ซื้อ Minecraft ไว้ก่อนถึงจะเข้าได้', ['กดปุ่มด้านล่างแล้วล็อกอิน', 'กดเข้าเล่นเกมอีกครั้ง'], 'login'));
  if (f.login && f.whitelist === false) out.push(A('ชื่อนี้ยังไม่ได้รับอนุญาต', `บัญชี ${f.name} ยังไม่อยู่ในรายชื่อที่เข้าเซิร์ฟได้`, [`ส่งชื่อ ${f.name} ให้แอดมินเพิ่ม`, 'แอดมินเพิ่มแล้ว กดเข้าเล่นใหม่ได้เลย']));
  if (f.discord === false) out.push(A('ยังไม่ผ่าน Discord', 'เซิร์ฟนี้ต้องเข้าสู่ระบบด้วย Discord ก่อนเล่น', ['ปิดหน้านี้แล้วกดเข้าสู่ระบบ Discord', 'ใช้บัญชีที่อยู่ในดิสของเซิร์ฟ']));
  const down = f.online && f.server && f.server.known && !f.server.online, last = f.last;
  if (down) out.push(A('เซิร์ฟปิดอยู่หรือกำลังเปิด', 'ลองต่อเซิร์ฟให้แล้ว ไม่ตอบ ไม่ได้เป็นที่เครื่องคุณ', ['รอ 3–5 นาทีแล้วถามใหม่', 'ถ้ายังไม่เปิด บอกแอดมินว่าเซิร์ฟดับ'], 'again'));
  if (f.server && f.server.online && f.server.max && f.server.players >= f.server.max) out.push(A('เซิร์ฟเต็ม', `มีคนเล่นครบ ${f.server.max} คนแล้ว`, ['รอให้มีคนออกก่อน แล้วกดเข้าเล่นใหม่'], 'again'));
  const lastA = last && A(last.title, last.text, last.steps, actOf(last.id));
  if (lastA && ['join', 'crash', 'all', 'load'].includes(topic)) out.push(lastA);
  if (f.pending > 0) out.push(A('มอดยังไม่ครบ', `มีมอดรอโหลด ${f.pending} ไฟล์ ถ้าไม่ครบจะเข้าเซิร์ฟไม่ได้`, ['กดปุ่มด้านล่าง รอจนโหลดเสร็จ', 'กดเข้าเล่นเกม'], 'refresh'));
  const tight = f.ram > f.totalRam * .7;
  const own = {
    lag: () => A('ทำให้ลื่นขึ้นได้ในหน้าปรับเกม', `ตอนนี้ให้แรมเกม ${f.ram} GB จากทั้งเครื่อง ${f.totalRam} GB${f.lite ? ' และเปิดโหมดลื่นอยู่แล้ว' : ''}`, [...(f.lite ? [] : ['เลือกความลื่นเป็น "ลื่นสุด"']), tight ? 'ลดแรมลงหนึ่งขั้น ตอนนี้ให้เกมเยอะจน Windows ไม่พอใช้' : f.ram < 4 && f.totalRam >= 7 ? 'เพิ่มแรมเป็น 4 GB' : 'ปิดเบราว์เซอร์และเกมอื่นระหว่างเล่น', 'ในเกมอย่าเปิดเชดเดอร์'], 'tune'),
    skin: () => A('เปลี่ยนสกินได้ในหน้าตัวละคร', 'ลากไฟล์สกิน .png หรืออวาตาร์ Figura .zip มาวางบนรันเชอร์ แล้วเข้าเกมใหม่', ['ถ้าเปลี่ยนตอนเกมเปิดอยู่ ต้องปิดแล้วเข้าใหม่', 'คนอื่นไม่เห็นอวาตาร์ Figura: ให้เขาเปิดเมนู Figura แล้วเพิ่มสิทธิ์ (Permissions) ให้ชื่อคุณ'], 'char'),
    login: () => A('บัญชีล็อกอินอยู่ปกติ', `ตอนนี้ใช้ชื่อ ${f.name}`, ['ถ้าเซิร์ฟบอก Invalid session ให้ออกจากระบบมุมขวาบน แล้วล็อกอินใหม่', 'อย่าเปิดบัญชีเดียวกันสองเครื่องพร้อมกัน']),
    load: () => A('มอดครบแล้ว', 'ถ้าเปอร์เซ็นต์ค้างนานเกิน 10 นาที ให้ล้างมอดแล้วโหลดใหม่', ['กดปุ่มด้านล่างเพื่อโหลดมอดใหม่ทั้งชุด', 'ปิดแอนติไวรัสชั่วคราวถ้าค้างที่เดิมซ้ำ'], 'reset'),
    crash: () => A('ไม่เจอสาเหตุชัดๆ จากเกมรอบล่าสุด', 'บัญชี มอด และเซิร์ฟปกติ ลองตามนี้ทีละข้อ', ['กดปุ่มด้านล่างเพื่อโหลดมอดใหม่ทั้งชุด', `${tight ? 'ลดแรมลงหนึ่งขั้นในหน้าปรับเกม' : 'รีสตาร์ตคอมหนึ่งครั้ง'}`, 'อัปเดตไดรเวอร์การ์ดจอ'], 'reset'),
    join: () => A('ทุกอย่างฝั่งนี้ปกติ น่าจะเข้าได้แล้ว', `${f.server && f.server.online ? `เซิร์ฟเปิดอยู่${f.server.max ? ` มีคนเล่น ${f.server.players}/${f.server.max}` : ''} ` : ''}บัญชีและมอดพร้อม`, ['กดเข้าเล่นเกมอีกครั้ง', 'ถ้ายังไม่ได้ พิมพ์ข้อความที่ขึ้นบนจอมาให้ตรงๆ จะตอบได้แม่นขึ้น'], 'play')
  };
  own.all = own.join;
  const main = out.length && !['lag', 'skin'].includes(topic) ? out[0] : pasted ? out[0] : (own[topic] || own.all)();
  const s = f.server || {};
  return { ...main, topic, also: out.filter(o => o !== main).slice(0, 2).map(o => o.title), checks: [
    ['เน็ต', f.online], ['บัญชี', f.login && f.whitelist !== false && f.discord !== false], ['มอด', f.pending === 0 ? true : f.pending > 0 ? false : null], ['เซิร์ฟ', s.known ? !!s.online : null], ['เกมรอบล่าสุด', last ? false : f.played ? true : null]] };
}
module.exports = { ping, pickLast, answer };
