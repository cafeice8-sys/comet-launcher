// ตัวเปิดรันเชอร์: ถ้าโค้ดหลักพังจนเปิดไม่ขึ้น ยังอัปเดตตัวเองได้และบอกทางแก้ แทนที่จะเงียบหาย
const { app, dialog, shell } = require('electron');
const DOWNLOAD = 'https://github.com/cafeice8-sys/comet-launcher/releases/latest';
// ทดสอบตัวเองตอน build: เปิดหน้าต่างจริง ถ้าหน้าจอไม่ขึ้นจะไม่ปล่อยเวอร์ชันนี้
if (process.env.COMET_SELFTEST) {
  const done = (code, msg) => { try { require('fs').writeFileSync(process.env.COMET_SELFTEST, `${code} ${msg}`); } catch {} app.exit(code); };
  setTimeout(() => done(3, 'หน้าต่างไม่ขึ้นใน 90 วินาที'), 90000);
  app.on('browser-window-created', (_e, w) => {
    const bad = []; w.webContents.on('console-message', (_ev, level, msg) => { if (level >= 2 && /Uncaught|SyntaxError|ReferenceError|TypeError/.test(msg)) bad.push(msg); });
    w.webContents.once('did-finish-load', () => setTimeout(async () => {
      const r = await w.webContents.executeJavaScript('({ api: !!window.comet, play: !!document.getElementById("play"), ver: document.getElementById("app-info")?.textContent || "" })').catch(e => ({ error: String(e) }));
      // ปุ่ม "ทำไมเข้าไม่ได้" ต้องตอบได้จริงในตัวที่ build แล้ว
      const q = await w.webContents.executeJavaScript('window.comet.ask("เข้าเซิร์ฟไม่ได้").then(x => ({ ask: x.title, checks: x.checks.map(c => c[0] + ":" + c[1]).join(" ") }))').catch(e => ({ askError: String(e) })); Object.assign(r, q);
      // หลับตอนเล่นเกมแล้วตื่นกลับมา หน้าจอต้องกลับมาครบ
      await global.cometNapTest(); await new Promise(k => setTimeout(k, 3000)); r.back = await w.webContents.executeJavaScript('!!window.comet && !!window.cometReady && !document.querySelector(".intro") && !!document.querySelector("#sets .set")').catch(e => String(e));
      const pic = await w.webContents.capturePage().catch(() => null); if (pic) try { require('fs').writeFileSync(`${process.env.COMET_SELFTEST}.png`, pic.toPNG()); } catch {}
      done(r.api && r.play && r.ask && r.back === true && !bad.length ? 0 : 1, JSON.stringify({ ...r, bad }));
    }, 8000));
  });
}
try {
  require('./main');
} catch (e) {
  if (process.env.COMET_SELFTEST) { try { require('fs').writeFileSync(process.env.COMET_SELFTEST, `2 ${e.stack || e}`); } catch {} app.exit(2); }
  const fs = require('fs'), path = require('path');
  try { const d = path.join(app.getPath('userData'), 'logs'); fs.mkdirSync(d, { recursive: true }); fs.appendFileSync(path.join(d, 'latest-launch.log'), `\n[boot] ${e.stack || e}\n`); } catch {}
  app.whenReady().then(async () => {
    let ready = false;
    try {
      const { autoUpdater } = require('electron-updater');
      autoUpdater.on('error', () => {});
      autoUpdater.on('update-downloaded', () => { ready = true; autoUpdater.quitAndInstall(true, true); });
      if (app.isPackaged) autoUpdater.checkForUpdates().catch(() => {});
    } catch {}
    const r = await dialog.showMessageBox({ type: 'error', title: 'Comet Launcher', message: 'รันเชอร์เปิดไม่ขึ้น', detail: `กำลังหาตัวอัปเดตให้อยู่ ถ้ารอ 1 นาทีแล้วไม่เปิดเอง ให้โหลดตัวติดตั้งใหม่แล้วลงทับ\n\n${String(e.message || e).slice(0, 300)}`, buttons: ['โหลดตัวติดตั้งใหม่', 'ปิด'], defaultId: 0, cancelId: 1, noLink: true });
    if (r.response === 0) await shell.openExternal(DOWNLOAD);
    if (!ready) app.quit();
  });
}
