// อ่าน log / ข้อความ error แล้วบอกสาเหตุกับวิธีแก้เป็นภาษาไทย — ใช้ทั้งในหน้าเว็บและในตัวทดสอบบน GitHub
(function (root, make) { if (typeof module === 'object' && module.exports) module.exports = make(); else root.Diagnose = make(); })(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const RESET = 'เปิดรันเชอร์ > ตั้งค่า > กด "รีเซ็ตมอด Comet MC" สองครั้ง แล้วกดเข้าเล่นใหม่';
  const REPAIR = 'ถ้ายังไม่หาย กด "ซ่อมทั้งหมด (รวม Java + Forge)" ในหน้าเดียวกัน รอโหลดจนครบ';
  const uniq = (a) => [...new Set(a.filter(Boolean))];
  const all = (t, re) => [...t.matchAll(re)];
  // กฎที่หาได้จากข้อความตรง ๆ — who: player = คนเล่นแก้เอง, admin = แอดมินแก้ที่แพ็ก/เซิร์ฟ
  const RULES = [
    { id: 'ram-reserve', w: 95, who: 'player', re: /Could not reserve enough space|insufficient memory for the Java Runtime|There is insufficient memory|errno=1455|paging file is too small/i,
      title: 'เครื่องเหลือแรมไม่พอเปิดเกม', why: 'Windows ให้แรมกับเกมไม่ได้ตามที่ตั้งไว้', steps: ['ปิดเบราว์เซอร์ เกมอื่น และโปรแกรมที่ไม่ใช้', 'ในรันเชอร์ ลดแถบ RAM ลงหนึ่งขั้น (อย่าต่ำกว่า 4 GB)', 'รีสตาร์ตคอมแล้วลองใหม่'] },
    { id: 'oom', w: 92, who: 'player', re: /java\.lang\.OutOfMemoryError|GC overhead limit exceeded/i,
      title: 'แรมที่ให้เกมหมด', why: 'เกมใช้แรมเกินที่ตั้งไว้ในรันเชอร์', steps: ['ในรันเชอร์ เพิ่ม RAM ขึ้นหนึ่งขั้น (เครื่อง 8 GB ใช้ 4 / เครื่อง 16 GB ใช้ 6–8)', 'ตั้งปุ่ม "ความลื่น" เป็นโหมดเครื่องเบา', 'ปิดเชเดอร์แล้วลดระยะมองในเกม'] },
    { id: 'gpu', w: 94, who: 'player', re: /WGL: The driver does not appear to support OpenGL|Pixel format not accelerated|GLFW error 6554[23]|Failed to create window|OpenGL 3\.2.{0,40}(not|required)/i,
      title: 'การ์ดจอเปิดเกมไม่ได้', why: 'ไดรเวอร์การ์ดจอเก่า เสีย หรือยังไม่ได้ลง', steps: ['ลงไดรเวอร์ล่าสุดจากเว็บ NVIDIA / AMD / Intel แล้วรีสตาร์ตคอม', 'โน้ตบุ๊ก: เสียบสายชาร์จ แล้วตั้งให้ Java ใช้การ์ดจอตัวแรงใน Windows > Graphics settings', 'อย่าเปิดเกมผ่าน Remote Desktop'] },
    { id: 'driver-crash', w: 93, who: 'player', re: /EXCEPTION_ACCESS_VIOLATION[\s\S]{0,1500}?(nvoglv64|atio6axx|atioglxx|ig\w*icd64|igxelpicd64)/i,
      title: 'ไดรเวอร์การ์ดจอล้ม', why: 'เกมปิดเพราะไดรเวอร์การ์ดจอ ไม่ใช่เพราะมอด', steps: ['อัปเดตไดรเวอร์การ์ดจอแล้วรีสตาร์ตคอม', 'ปิดเชเดอร์ (Oculus) แล้วลองใหม่', 'ปิดโปรแกรมซ้อนจอ เช่น MSI Afterburner, Discord Overlay'] },
    { id: 'zip', w: 90, who: 'player', re: /zip END header not found|ZipException|Invalid or corrupt jarfile|error in opening zip file|invalid LOC header|hash ไม่ตรง|checksum ไม่ตรง|zip ไม่สมบูรณ์/i,
      title: 'ไฟล์มอดในเครื่องเสีย', why: 'โหลดไม่ครบหรือโดนโปรแกรมอื่นตัดกลางคัน', steps: [RESET, 'ถ้าเสียซ้ำ ให้เพิ่มโฟลเดอร์ Comet Launcher เป็นข้อยกเว้นในแอนติไวรัส', REPAIR] },
    { id: 'disk', w: 91, who: 'player', re: /ENOSPC|not enough space on the disk|No space left on device/i,
      title: 'พื้นที่ไดรฟ์ C เต็ม', why: 'ไม่มีที่ให้โหลดมอดหรือบันทึกไฟล์', steps: ['ลบไฟล์ให้ไดรฟ์ C เหลืออย่างน้อย 10 GB', 'เปิดรันเชอร์แล้วกดเข้าเล่นใหม่'] },
    { id: 'locked', w: 80, who: 'player', re: /\b(EPERM|EBUSY)\b|being used by another process|Access is denied/i,
      title: 'มีโปรแกรมอื่นจับไฟล์เกมอยู่', why: 'เกมค้างอยู่เบื้องหลัง หรือแอนติไวรัสกำลังสแกน', steps: ['เปิด Task Manager ปิด "OpenJDK Platform binary" หรือ "javaw" ทุกตัว', 'รีสตาร์ตคอมแล้วเปิดรันเชอร์ใหม่'] },
    { id: 'payload', w: 88, who: 'admin', re: /Payload may not be larger than|larger than I expected|The received (string|encoded string buffer) length|VarInt too big/i,
      title: 'ข้อมูลตอนเข้าเซิร์ฟใหญ่เกิน', why: 'มอดเยอะจนแพ็กเก็ตตอนเข้าเซิร์ฟใหญ่เกินที่เกมรับได้ ปกติ Packet Fixer จะกันไว้ให้', steps: ['เช็กว่ามี packetfixer ทั้งในแพ็กและในโฟลเดอร์ mods ของเซิร์ฟ', 'ถ้าเพิ่งเพิ่มมอดแล้วเป็น ให้ปิดมอดตัวนั้นหรือย้อนแพ็ก'], fix: 'pack' },
    { id: 'mismatch', w: 89, who: 'admin', re: /mismatched mod channel list|Incompatible (mod set|FML modded server)|Failed to synchronize registry|registry (remap|sync)|missing (mods|registries)(?!\.toml)\b|Channels? \[[^\n]*rejected|mods (are )?missing (on|from) (the )?(server|client)/i,
      title: 'มอดในเครื่องไม่ตรงกับเซิร์ฟ', why: 'แพ็กในรันเชอร์กับโฟลเดอร์ mods บนเซิร์ฟเป็นคนละชุด', steps: ['คนเล่น: ปิดเกม กด Refresh ในรันเชอร์ แล้วกดเข้าเล่นใหม่', 'แอดมิน: ถ้าเป็นทุกคน ดูรายชื่อที่ไม่ตรงในแท็บ "ตอนนี้" ของศูนย์ซ่อม แก้ให้ตรงแล้วรีสตาร์ตเซิร์ฟ'], fix: 'server' },
    { id: 'offline', w: 70, who: 'admin', re: /Connection refused|Connection timed out|connect timed out|getsockopt|No route to host/i,
      title: 'ต่อเซิร์ฟไม่ได้', why: 'เซิร์ฟปิดอยู่ กำลังเปิด หรือเน็ตมีปัญหา', steps: ['ดูสถานะเซิร์ฟในแท็บ "ตอนนี้" ของศูนย์ซ่อม', 'แอดมิน: เข้า MCSV ดูว่าขึ้น "ออนไลน์" ไหม ถ้าไม่ให้กดเริ่ม', 'ถ้าเซิร์ฟเปิดอยู่แต่เข้าไม่ได้คนเดียว ให้รีสตาร์ตเราเตอร์'], fix: 'server' },
    { id: 'login', w: 87, who: 'player', re: /Invalid session|Failed to verify username|Not authenticated with Minecraft|Failed to log ?in: Invalid/i,
      title: 'การล็อกอินหมดอายุ', why: 'เซิร์ฟยืนยันบัญชีไม่ผ่าน', steps: ['ปิดเกม ออกจากระบบในรันเชอร์ แล้วล็อกอินใหม่', 'ห้ามเปิดบัญชีเดียวกันสองเครื่องพร้อมกัน'] },
    { id: 'whitelist', w: 87, who: 'admin', re: /not white-?listed|ยังไม่อยู่ในไวท์ลิสต์/i,
      title: 'ชื่อนี้ยังไม่อยู่ในไวท์ลิสต์', why: 'เซิร์ฟหรือรันเชอร์กันไว้เฉพาะชื่อที่อนุญาต', steps: ['เพิ่มชื่อ Minecraft แท้ของคนนั้นในไวท์ลิสต์ (หน้าแอดมินในรันเชอร์ / หน้า Whitelist ใน MCSV)'] },
    { id: 'java', w: 86, who: 'player', re: /UnsupportedClassVersionError|class file version \d+|ไม่พบ javaw\.exe|ติดตั้ง Java ไม่สำเร็จ/i,
      title: 'Java ผิดรุ่นหรือไม่ครบ', why: 'เกมนี้ต้องใช้ Java 17 ซึ่งรันเชอร์ลงให้เอง', steps: ['เปิดรันเชอร์ > ตั้งค่า > กด "ซ่อมทั้งหมด (รวม Java + Forge)"'] },
    { id: 'ratelimit', w: 75, who: 'player', re: /HTTP (403|429)|rate limit exceeded/i,
      title: 'GitHub หรือ CurseForge ให้พักก่อน', why: 'โหลดถี่เกินไปจากเน็ตเดียวกัน', steps: ['รอ 1 ชั่วโมงแล้วกดเข้าเล่นใหม่', 'หรือสลับไปใช้เน็ตมือถือชั่วคราว'] },
    { id: 'net', w: 72, who: 'player', re: /ENOTFOUND|ECONNRESET|ETIMEDOUT|EAI_AGAIN|UND_ERR|fetch failed|net::ERR_|โหลดรายการมอดไม่ได้/i,
      title: 'รันเชอร์โหลดไฟล์ไม่ได้', why: 'เน็ตหลุด หรือเว็บที่เก็บมอดล่มชั่วคราว', steps: ['เช็กเน็ต ปิด VPN แล้วกดเข้าเล่นใหม่ (โหลดต่อจากเดิมได้)', 'ถ้าเป็นหลายคนพร้อมกัน ดูสถานะที่ githubstatus.com'] },
    { id: 'filegone', w: 85, who: 'admin', re: /ดาวน์โหลดไม่สำเร็จ \(HTTP 404\)|HTTP 404 |หาไฟล์มอดไม่เจอ/i,
      title: 'ไฟล์มอดในแพ็กหายไป', why: 'แพ็กยังชี้ไปที่ไฟล์ที่ถูกลบแล้ว', steps: ['ศูนย์ซ่อม > กด "ให้หุ่นเช็กทั้งหมด" เพื่อดูว่าไฟล์ไหนหาย', 'ปิดมอดตัวนั้น หรือย้อนแพ็ก'], fix: 'pack' },
    { id: 'sessionlock', w: 84, who: 'admin', re: /session\.lock|already locked \(possibly by other Minecraft instance/i,
      title: 'เซิร์ฟตัวเก่ายังไม่ปิดสนิท', why: 'โลกถูกล็อกโดยเซิร์ฟที่ค้างอยู่', steps: ['ใน MCSV กด "บังคับหยุด" รอ 10 วินาที แล้วกดเริ่ม'], fix: 'server' },
    { id: 'dist', w: 86, who: 'admin', re: /Attempted to load class net\/minecraft\/client[^\n]*invalid dist DEDICATED_SERVER[\s\S]{0,4000}?(Failed to create mod instance|has failed to load|LoadingFailedException)/i,
      title: 'มีมอดฝั่งคนเล่นไปอยู่บนเซิร์ฟ', why: 'มอดภาพ/หน้าจอเปิดบนเซิร์ฟไม่ได้', steps: ['ลบมอดที่ชื่อขึ้นด้านล่างออกจากโฟลเดอร์ mods ของเซิร์ฟ แล้วเริ่มใหม่', 'ในรันเชอร์เก็บไว้ได้ตามเดิม'], fix: 'server' }
  ];
  const CORE = /^(forge|fmlcore|fmlloader|fmlearlydisplay|javafmllanguage|lowcodelanguage|mclanguage|minecraft|client-1|server-1|modlauncher|bootstraplauncher|securejarhandler|eventbus|spongemixin|mixin|mixinextras|asm|guava|gson|netty|log4j|slf4j|datafixerupper|brigadier|authlib|lwjgl|joml|fastutil|commons|jopt|coremods|accesstransformers|oshi|text2speech|blocklist|patchy|logging|unsafe|night-config|core-|toml-)/i;
  const FATAL = /---- Minecraft Crash Report ----|Exception in thread "(?:main|Render thread)"|Reported exception thrown|Unreported exception thrown|LoadingFailedException|Failed to start the minecraft server/g;
  function suspects(t) {
    const s = new Map(); const hit = (k, n, how) => { if (!k) return; const key = k.toLowerCase(); if (CORE.test(key)) return; const o = s.get(key) || { key: k, score: 0, how }; o.score += n; s.set(key, o); };
    // แพ็กใหญ่มีคำเตือน mixin เป็นปกติแม้เกมเปิดได้ จึงให้น้ำหนักเฉพาะที่อยู่ใกล้จุดที่เกมล้ม
    const f = all(t, FATAL).map(m => m.index), near = (k) => f.some(x => k > x - 6000 && k < x + 20000);
    all(t, /Mixin apply for mod ([\w-]+) failed/g).forEach(m => hit(m[1], near(m.index) ? 30 : 1, 'แก้โค้ดเกมไม่สำเร็จ'));
    all(t, /(?:InjectionError|InvalidInjectionException|MixinApplyError)[^\n]*?from mod ([\w-]+)/g).forEach(m => hit(m[1], near(m.index) ? 30 : 1, 'แก้โค้ดเกมไม่สำเร็จ'));
    all(t, /Failure message:[^\n]*?\((\w[\w-]*)\)/g).forEach(m => hit(m[1], 40, 'โหลดไม่ขึ้น'));
    all(t, /Failure message:[\s\S]{0,400}?Mod File:\s*(?:[^\n]*[\\/])?([^\\/\n]+\.jar)/g).forEach(m => hit(m[1], 25, 'โหลดไม่ขึ้น'));
    all(t, /\((\w[\w-]*)\) (?:has failed to load correctly|encountered an error during)/g).forEach(m => hit(m[1], 35, 'โหลดไม่ขึ้น'));
    all(t, /Failed to create mod instance\. ModID: ([\w-]+)/g).forEach(m => hit(m[1], 40, 'โหลดไม่ขึ้น'));
    all(t, /(?:Suspected Mods?|Suspected Mod\(s\)):\s*\n?([^\n]+)/g).forEach(m => all(m[1], /\((\w[\w-]*)\)/g).forEach(x => hit(x[1], 25, 'รายงานเกมสงสัยตัวนี้')));
    // ไฟล์มอดตัวแรก ๆ ใน stack ของรายงานล่าสุด
    const c = Math.max(t.lastIndexOf('---- Minecraft Crash Report ----'), f.length ? f[f.length - 1] : -1);
    if (c >= 0) { let n = 0; for (const m of all(t.slice(c, c + 14000), /([\w.+\-[\]() ]+?\.jar)(?:%23\d+)?!?[/:]/g)) { const k = m[1].replace(/^[~[(\s]+/, '').trim(); if (CORE.test(k)) continue; hit(k, Math.max(2, 14 - n * 3), 'อยู่ในจุดที่เกมล้ม'); if (++n > 5) break; } }
    return [...s.values()].sort((a, b) => b.score - a.score).slice(0, 5);
  }
  function modOf(index, key) {
    if (!index || !index.mods) return null; const k = key.toLowerCase();
    return index.mods.find(m => (m.ids || []).some(x => x.toLowerCase() === k)) || index.mods.find(m => (m.file || '').toLowerCase() === k) || null;
  }
  function diagnose(text, index) {
    const t = String(text || '').slice(-6e6), out = [];
    // มอดขาด / รุ่นไม่ตรง
    const miss = all(t, /Mod ID: '([^']+)', Requested by: '([^']+)', Expected range: '([^']*)', Actual version: '([^']*)'/g).map(m => ({ need: m[1], by: m[2], range: m[3], have: m[4] }));
    if (miss.length) {
      const seen = new Set(), rows = miss.filter(m => { const k = m.need + m.by; return !seen.has(k) && seen.add(k); });
      out.push({ id: 'missing', w: 100, who: 'admin', fix: 'pack', title: 'มอดบางตัวขาดตัวเสริม หรือรุ่นไม่ตรง', why: 'เกมไม่ยอมเปิดจนกว่ามอดที่ต้องใช้จะครบ',
        list: rows.slice(0, 8).map(m => `${m.by} ต้องใช้ ${m.need} ${m.range && m.range !== '*' ? `รุ่น ${m.range}` : ''} — ${/MISSING/.test(m.have) ? 'ยังไม่มีในแพ็ก' : `ตอนนี้เป็น ${m.have}`}`),
        steps: ['คนเล่น: ' + RESET, `แอดมิน: เพิ่มมอดที่ขาด หรือปิด ${uniq(rows.map(r => r.by)).slice(0, 3).join(', ')} ไว้ก่อน`], mods: uniq(rows.map(r => r.by)) });
    }
    const dup = all(t, /(?:Found duplicate mods?|Duplicate mod(?:s| ID)?)[^\n]*/gi).map(m => m[0]);
    if (dup.length) out.push({ id: 'duplicate', w: 99, who: 'admin', fix: 'pack', title: 'มีมอดตัวเดียวกันสองไฟล์', why: 'มักเกิดตอนอัปเดตมอดแล้วไม่ได้เอาไฟล์เก่าออก', list: uniq(dup).slice(0, 4).map(x => x.slice(0, 220)), steps: ['คนเล่น: ' + RESET, 'แอดมิน: ในศูนย์ซ่อมกด "ให้หุ่นเช็กทั้งหมด" เพื่อดูว่าไฟล์ไหนซ้ำ แล้วปิดไฟล์รุ่นเก่า'] });
    for (const r of RULES) { const m = r.re.exec(t); if (m) out.push({ id: r.id, w: r.w, who: r.who, title: r.title, why: r.why, steps: r.steps, fix: r.fix, line: lineAt(t, m.index) }); }
    const sus = suspects(t).map(s => ({ ...s, mod: modOf(index, s.key) }));
    const menu = /Sound engine started|Game took [\d.]+ seconds/.test(t);
    const crashed = /---- Minecraft Crash Report ----|LoadingFailedException|Exception in thread "(main|Render thread)"|Failed to start the minecraft server|encountered an error during the \w+ event phase/.test(t) || (!menu && /has failed to load|Mixin apply for mod [\w-]+ failed|Failed to create mod instance/.test(t));
    if (crashed && sus.length && !miss.length) {
      const name = (s) => (s.mod ? s.mod.name : s.key);
      out.push({ id: 'modcrash', w: 83, who: 'admin', fix: 'pack', title: `น่าจะล้มเพราะ ${name(sus[0])}`, why: 'ชื่อมอดนี้อยู่ในจุดที่เกมล้ม อาจเป็นตัวมันเองหรือชนกับมอดอื่น',
        list: sus.map(s => `${name(s)} — ${s.how}`), steps: ['ลองคนเดียวก่อน: ' + RESET, 'ถ้าเป็นทุกคนหลังเพิ่งแก้แพ็ก: ปิดมอดตัวบนสุด หรือย้อนแพ็กไปรุ่นก่อน'], mods: sus.map(s => (s.mod ? s.mod.file : s.key)), desc: (/^Description: (.+)$/m.exec(t) || [])[1] });
    } else if (crashed && !out.length) out.push({ id: 'unknown-crash', w: 40, who: 'admin', fix: 'pack', title: 'เกมล้ม แต่บอกมอดต้นเหตุไม่ได้', why: (/^(?:Description: .+|Caused by: .+|[\w.]+(?:Exception|Error): .+)$/m.exec(t) || ['ไม่พบข้อความที่รู้จักในไฟล์นี้'])[0].slice(0, 240), steps: [RESET, 'ถ้าเป็นทุกคนหลังเพิ่งแก้แพ็ก ให้ย้อนแพ็กไปรุ่นก่อน'] });
    out.sort((a, b) => b.w - a.w);
    // "เซิร์ฟปิด" กับ "เน็ตหลุด" มักเป็นผลข้างเคียงในไฟล์ log ถ้าเจอสาเหตุหนักกว่าแล้วให้ซ่อน
    const strong = out.some(o => o.w >= 83); const list = out.filter(o => !(strong && o.w <= 80));
    return { ok: !list.length, findings: list.slice(0, 4), crashed, reachedMenu: menu, suspects: sus };
  }
  function lineAt(t, i) { const a = t.lastIndexOf('\n', i) + 1, b = t.indexOf('\n', i); return t.slice(a, b < 0 ? undefined : b).trim().slice(0, 260); }
  return { diagnose, modOf, RESET, REPAIR };
});
