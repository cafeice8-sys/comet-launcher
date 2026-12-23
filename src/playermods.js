// มอดฝั่งเครื่องผู้เล่นที่แต่ละคนเปิด/ปิดเองได้ (ตรวจแล้วว่าไม่มีช่องคุยกับเซิร์ฟเวอร์ ปิดแล้วไม่หลุด)
// ใช้แค่ใส่คำอธิบาย + กติกา "ตัวนี้ต้องมีอีกตัว" ส่วนจะให้ปิดได้หรือไม่ ดูจาก required ในแพ็กเหมือนเดิม
const KNOWN = [
  { id: 'figura-extrabone', match: /figura.?extra.?bone/i, needs: 'figura', desc: 'ส่วนเสริมของ Figura (ทำงานเมื่อเปิด Figura)' },
  { id: 'figura', match: /^figura[-_ ]/i, desc: 'อวาตาร์ Figura ถ้าปิดจะไม่เห็นอวาตาร์ของคนอื่น' },
  { id: 'oculus', match: /oculus/i, desc: 'ใช้ Shaders ได้ เครื่องไม่แรงปิดไว้จะลื่นขึ้น' },
  { id: 'wi-zoom', match: /wi.?zoom/i, desc: 'ปุ่มซูมภาพ' },
  { id: 'mousetweaks', match: /mouse.?tweaks/i, desc: 'ลากเมาส์ย้ายของในช่องเก็บของได้เร็วขึ้น' },
  { id: 'fullbright', match: /full.?bright/i, desc: 'ปุ่มเปิดภาพสว่างในที่มืด' },
  { id: 'chat-heads', match: /chat.?heads/i, desc: 'โชว์หน้าผู้เล่นข้างข้อความแชต' },
  { id: 'immediatelyfast', match: /immediately.?fast/i, desc: 'ช่วยให้เกมลื่นขึ้น ปิดเฉพาะตอนภาพเพี้ยน' },
  { id: 'entityculling', match: /entity.?culling/i, desc: 'ช่วยให้เกมลื่นขึ้น ปิดเฉพาะตอนของหรือตัวละครหาย' }
];
const infoOf = (m) => KNOWN.find(k => k.match.test(m.fileName || '') || k.match.test(m.name || '')) || null;

/** เติมคำอธิบาย + สถานะเปิด/ปิดของผู้เล่นคนนี้ (จำตามชนิดมอด ไม่ใช่ลิงก์ไฟล์ — แอดมินอัปเดตไฟล์แล้วค่าที่เลือกไว้ไม่หาย) */
function applyChoices(mods, optional = {}) {
  const out = mods.map((m) => {
    const k = infoOf(m);
    const optKey = k ? `mod:${k.id}` : m.key;
    const saved = optional[optKey] !== undefined ? optional[optKey] : optional[m.key];
    const chosen = m.required || saved !== false;
    return { ...m, optKey, chosen, enabled: chosen, desc: k ? k.desc : '', needs: k && k.needs ? `mod:${k.needs}` : null };
  });
  for (const m of out) {
    if (m.needs && !out.some(x => x.optKey === m.needs && x.enabled && !x.error)) m.enabled = false;
  }
  return out;
}

module.exports = { KNOWN, infoOf, applyChoices };
