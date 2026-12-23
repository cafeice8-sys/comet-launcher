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

/** ค่า Java (G1GC ปรับสำหรับ Minecraft มอดเยอะ: กระตุกน้อยลงตอนเก็บขยะหน่วยความจำ) */
function jvmArgs() {
  return [
    '-XX:+UseG1GC', '-XX:+ParallelRefProcEnabled', '-XX:MaxGCPauseMillis=50',
    '-XX:+UnlockExperimentalVMOptions', '-XX:+DisableExplicitGC',
    '-XX:G1NewSizePercent=30', '-XX:G1MaxNewSizePercent=40', '-XX:G1HeapRegionSize=16M',
    '-XX:G1ReservePercent=20', '-XX:G1MixedGCCountTarget=4', '-XX:InitiatingHeapOccupancyPercent=15',
    '-XX:G1MixedGCLiveThresholdPercent=90', '-XX:SurvivorRatio=32', '-XX:MaxTenuringThreshold=1',
    '-XX:+PerfDisableSharedMem', '-Dfml.ignorePatchDiscrepancies=true'
  ];
}

/** RAM ที่ใช้จริง: ถ้าตั้งไว้น้อยเกินสำหรับแพ็กใหญ่ และเครื่องมี RAM พอ จะเพิ่มให้ถึงขั้นต่ำที่แนะนำ */
function effectiveRam(settingGb, totalGb, modCount) {
  const want = modCount >= 100 ? 8 : modCount >= 60 ? 6 : 4;
  let ram = Number(settingGb) || 4;
  if (ram < want && totalGb >= want + 4) ram = want;
  return Math.max(2, Math.min(ram, Math.max(2, totalGb - 2)));
}

module.exports = { BASELINE, missingPerfMods, jvmArgs, effectiveRam };
