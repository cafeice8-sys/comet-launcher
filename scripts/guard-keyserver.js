// CI: จำลองรันเชอร์ ส่งกุญแจให้ comet-guard หนึ่งครั้ง แล้วปิด
const net = require('net');
const fs = require('fs');
const crypto = require('crypto');
const [keyFile, outFile] = process.argv.slice(2);
const key = fs.readFileSync(keyFile, 'utf8').trim();
const token = crypto.randomBytes(16).toString('hex');
let served = 0;
const server = net.createServer((sock) => {
  let buf = '';
  sock.on('error', () => {});
  sock.on('data', (d) => {
    buf += d;
    if (!buf.includes('\n')) return;
    if (buf.split('\n')[0].trim() === token && !served) { served++; sock.end(key + '\n'); console.log('key served'); server.close(); }
    else sock.destroy();
  });
});
server.listen(0, '127.0.0.1', () => fs.writeFileSync(outFile, `${server.address().port}:${token}`));
setTimeout(() => process.exit(0), 600000).unref();
