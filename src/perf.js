// ปรับลื่นอัตโนมัติ: มอดพื้นฐานที่ช่วยให้เกมลื่น + ค่า Java ที่เหมาะกับแพ็กมอดใหญ่
// ทุกมอดในนี้เป็นมอดฝั่งเครื่องผู้เล่น (ไม่ต้องมีในเซิร์ฟ) เลยเติมให้อัตโนมัติได้ แม้แอดมินจะแก้/เพิ่ม/ลบมอดอื่น
// ปิดได้โดยใส่ "autoPerf": false ใน manifest

const BASELINE = [
  { name: 'ModernFix (ปรับลื่นอัตโนมัติ)', curseforge: { projectID: 790626, fileID: 7515215 }, match: /modernfix/i },
  { name: 'Entity Culling (ปรับลื่นอัตโนมัติ)', curseforge: { projectID: 448233, fileID: 9100267 }, match: /entity.?culling/i, optional: true },
  { name: 'FerriteCore (ปรับลื่นอัตโนมัติ)', curseforge: { projectID: 429235, fileID: 4810975 }, match: /ferrite.?core/i },
  { name: 'Embeddium (ปรับลื่นอัตโนมัติ)', curseforge: { projectID: 908741, fileID: 5681725 }, match: /embeddium|rubidium|sodium/i }
];

/** มอดปรับลื่นที่แพ็กยังไม่มี (ดูจาก projectID / ชื่อไฟล์ / ชื่อมอด ทั้งใน manifest และโฟลเดอร์ modpack/mods) */
function missingPerfMods(manifest, repoFileNames = []) {
  if (!manifest || manifest.autoPerf === false) return [];
  const mods = Array.isArray(manifest.mods) ? manifest.mods : [];
  const text = (m) => [m.name, m.fileName, m.url, m.modrinth].filter(Boolean).join(' ');
  return BASELINE.filter((b) => {
    if (mods.some(m => m && m.curseforge && Number(m.curseforge.projectID) === b.curseforge.projectID)) return false;
    if (mods.some(m => m && b.match.test(text(m)))) return false;
    if (repoFileNames.some(f => b.match.test(f))) return false;
    return true;
  }).map(b => ({ name: b.name, curseforge: { ...b.curseforge }, required: !b.optional, category: 'ปรับลื่นอัตโนมัติ', auto: true }));
}

/**
 * ค่า Java: เริ่มจองแรมน้อย โตเท่าที่ใช้ แล้วคืนส่วนที่ว่างให้เครื่อง และหยุดภาพเก็บขยะทีละสั้นๆ
 * วัดด้วยแพ็กเต็มบินในแมพจริง เครื่องเดียวกัน เทียบชุดก่อนหน้า (IHOP 35 / อายุ 1 / เป้า 40 ms):
 *   หยุดนานสุด 72 -> 33 ms, ค่ากลาง 28 -> 18 ms, เฟรมที่ค้างเกิน 50 ms หายไปราวครึ่ง  (Shenandoah ลองแล้ว fps ตกบนซีพียู 4 เธรด)
 * เครื่องอ่อน (light): เก็บขยะถี่ไปจะแย่งซีพียูกับภาพ ให้เก็บห่างขึ้นแต่ทีละมากขึ้น
 *   วัดโหมดลื่น 4 GB สลับลำดับ 3 รอบ: เฟรมที่ค้างเกิน 50 ms รวม 590 -> 228, เวลาเก็บขยะรวมลดราว 1 ใน 5
 */
function jvmArgs(light = false) {
  return [
    '-XX:+IgnoreUnrecognizedVMOptions', // ชุดมอดอื่นอาจใช้ Java 8/21 ที่ไม่มีบางตัวเลือก
    '-XX:+UnlockExperimentalVMOptions', '-XX:+UseG1GC', '-XX:+ParallelRefProcEnabled', `-XX:MaxGCPauseMillis=${light ? 40 : 25}`,
    '-XX:+DisableExplicitGC', `-XX:G1NewSizePercent=${light ? 20 : 10}`, `-XX:G1MaxNewSizePercent=${light ? 45 : 35}`, '-XX:G1HeapRegionSize=8M', '-XX:G1ReservePercent=15',
    '-XX:InitiatingHeapOccupancyPercent=65', '-XX:G1MixedGCCountTarget=16', '-XX:G1HeapWastePercent=10', '-XX:G1RSetUpdatingPauseTimePercent=5', '-XX:MaxTenuringThreshold=3',
    '-XX:+PerfDisableSharedMem', '-XX:MinHeapFreeRatio=10', '-XX:MaxHeapFreeRatio=25', '-XX:G1PeriodicGCInterval=120000',
    '-Dfml.ignorePatchDiscrepancies=true'
  ];
}

/** แรมที่จองตอนเปิดเกม (GB) ที่เหลือค่อยขยายถึงเพดานเมื่อใช้จริง */
const START_GB = 1.5;

/**
 * เพดาน RAM ของเกม (GB)
 * แพ็กเต็มต้องมีอย่างน้อย 4 GB: วัดแล้วให้ 3 GB เกมค้างแทบทั้งนาทีเพราะเก็บขยะวนไม่จบ ให้ 4 GB หายสนิท
 * และไม่ให้เกินที่เครื่องมีเหลือ ไม่งั้น Windows จะสลับลงดิสก์แล้วกระตุกแทน
 */
function effectiveRam(settingGb, totalGb, modCount) {
  const least = modCount >= 60 ? 4 : 2, want = modCount >= 100 ? 6 : modCount >= 60 ? 5 : 4;
  let ram = Math.max(Number(settingGb) || 4, least);
  if (ram < want && totalGb >= want + 4) ram = want;
  const most = totalGb >= 12 ? totalGb - 4 : totalGb >= 5 ? Math.max(4, Math.floor(totalGb * 1.2) / 2) : totalGb - 1;
  return Math.max(2, Math.min(ram, most));
}

module.exports = { BASELINE, START_GB, missingPerfMods, jvmArgs, effectiveRam };
