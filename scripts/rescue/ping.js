// ถามสถานะเซิร์ฟแบบเดียวกับหน้ารายชื่อเซิร์ฟในเกม + อ่านรายชื่อมอดที่ Forge ส่งมา
const net = require('net');
const vint = (n) => { const b = []; n >>>= 0; do { let x = n & 127; n >>>= 7; if (n) x |= 128; b.push(x); } while (n); return Buffer.from(b); };
const str = (s) => { const b = Buffer.from(s, 'utf8'); return Buffer.concat([vint(b.length), b]); };
const pkt = (...p) => { const b = Buffer.concat(p); return Buffer.concat([vint(b.length), b]); };
function reader(b) {
  let o = 0; const r = {
    left: () => b.length - o,
    vint() { let v = 0, s = 0, x; do { if (o >= b.length) throw new Error('short'); x = b[o++]; v |= (x & 127) << s; s += 7; } while (x & 128); return v; },
    str() { const n = r.vint(); if (n < 0 || o + n > b.length) throw new Error('short'); const s = b.toString('utf8', o, o + n); o += n; return s; },
    bool: () => b[o++] !== 0, u16() { const v = b.readUInt16BE(o); o += 2; return v; }
  }; return r;
}
// Forge บีบรายชื่อมอดเป็นตัวอักษรละ 15 บิต
function unpackForge(d) {
  const size = d.charCodeAt(0) | (d.charCodeAt(1) << 15), out = []; let buf = 0, bits = 0;
  for (let i = 2; i < d.length; i++) { while (bits >= 8) { out.push(buf & 255); buf >>>= 8; bits -= 8; } buf |= (d.charCodeAt(i) & 0x7fff) << bits; bits += 15; }
  while (out.length < size) { out.push(buf & 255); buf >>>= 8; bits -= 8; }
  const r = reader(Buffer.from(out)), truncated = r.bool(), n = r.u16(), mods = {};
  for (let i = 0; i < n; i++) {
    const f = r.vint(), id = r.str(), serverOnly = (f & 1) !== 0; mods[id] = serverOnly ? null : r.str();
    for (let c = f >>> 1; c > 0; c--) { r.str(); r.str(); r.bool(); }
  }
  return { truncated, mods };
}
function ping(host, port, ms = 12000) {
  return new Promise((res) => {
    const t0 = Date.now(), s = net.connect({ host, port }); let acc = Buffer.alloc(0), fin = false;
    const end = (v) => { if (!fin) { fin = true; s.destroy(); res(v); } };
    s.setTimeout(ms, () => end({ online: false, why: 'timeout' })); s.on('error', (e) => end({ online: false, why: e.code || 'error' })); s.on('close', () => end({ online: false, why: 'closed' }));
    s.on('connect', () => s.write(Buffer.concat([pkt(vint(0), vint(763), str(host), Buffer.from([port >> 8, port & 255]), vint(1)), pkt(vint(0))])));
    s.on('data', (d) => {
      acc = Buffer.concat([acc, d]);
      try {
        const r = reader(acc), n = r.vint(); if (r.left() < n) return; r.vint(); const j = JSON.parse(r.str());
        const out = { online: true, ms: Date.now() - t0, players: j.players ? j.players.online : 0, max: j.players ? j.players.max : 0 };
        try { if (j.forgeData && j.forgeData.d) Object.assign(out, unpackForge(j.forgeData.d)); } catch (e) { out.modsError = e.message; }
        end(out);
      } catch (e) { if (e.message !== 'short') end({ online: false, why: 'bad reply' }); }
    });
  });
}
module.exports = { ping, unpackForge };
