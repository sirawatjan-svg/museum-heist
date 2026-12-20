// ============================================================
// Rules — ตัวเลขกติกาและอาชีพโจร ใช้ร่วมกันทั้งจอครู (ตัดสินจริง) และมือถือ (แสดงผลทันที)
// ปรับสมดุลเกมได้ที่ TUNE ที่เดียว
// วงจร (21 พ.ย.): ตอบถูกได้เพชร · ถูกสะสมครบทุก 3 ข้อ = ปล้นอัตโนมัติ · ครบทุก 9 ข้อ = สกิลอาชีพทำงานเอง
// ============================================================
const Rules = (() => {
  const TUNE = {
    base: 10,           // ตอบถูกได้เพชรพื้นฐาน
    speedMax: 5,        // โบนัสความเร็วสูงสุด (ตอบภายใน speedMs ได้เต็ม ลดลงเป็นเส้นตรงถึง 0 ที่ครึ่งเวลา)
    speedMs: 4000,
    streakFrom: 3,      // ตอบถูกติดกันตั้งแต่ข้อนี้ได้โบนัส
    streakBonus: 5,
    perHeist: 3,        // ตอบถูกสะสมครบทุกกี่ข้อ → หน้าปล้นเด้งเอง
    perSkill: 9,        // ตอบถูกสะสมครบทุกกี่ข้อ → สกิลอาชีพทำงานเอง
    pickMs: 6000,       // เวลาเลือกเป้า ไม่เลือก = สุ่มให้
    pins: 2,            // สลักที่ต้องงัด
    crackMs: 5000,      // เวลาด่านงัดตู้
    zone: 0.17,         // ความกว้างโซนเขียว (สัดส่วนของวงกลม)
    needleMs: 1500,     // เข็มหมุนครบรอบกี่มิลลิวินาที
    stealFull: 0.25,    // งัดได้ครบ 2/2
    stealPart: 0.12,    // งัดได้ 1/2
    stealMin: 3,        // ขโมยได้อย่างน้อยเท่านี้ (ถ้าเป้าหมายมีพอ)
    protectMs: 10000,   // พักหายใจหลังโดนปล้น (ทุกอาชีพ) กี่มิลลิวินาที (20 ธ.ค. ลดจาก 25 วิ)
    guardShare: 4,      // ผู้พิทักษ์รับได้ไม่เกิน 1 ใน 4 ของห้อง (อาชีพอื่นไม่จำกัด)
    // สกิล
    grabRate: 0.08,     // นักล้วงกระเป๋า: ล้วงจากผู้นำ 3 คน
    ghostRate: 0.35,    // นักเจาะตู้เซฟ: การปล้นรอบถัดไปสำเร็จแน่นอน
    intelCount: 3,      // จอมวางแผน: ตอบถูกกี่ข้อถัดไปได้เพชร 2 เท่า
    vaultMs: 15000,     // ผู้พิทักษ์: ปล้นไม่ได้กี่มิลลิวินาที (20 ธ.ค. ลดจาก 25 วิ)
    guardKeep: 0.75,    // ผู้พิทักษ์โดนขโมยเหลือเท่านี้ของปกติ (13 ธ.ค. จากเดิมครึ่งเดียว)
    planFloor: 0.08,    // จอมวางแผน: งัดพลาดหมดก็ยังได้เท่านี้
  };

  // อาชีพโจร — พลังติดตัว 1 อย่าง + สกิล 1 อย่าง (ทำงานเองทุก 9 ข้อ)
  const CLASSES = [
    { id: 'pick',  emoji: '🧤', name: 'นักล้วงกระเป๋า', short: 'มือไว',   color: '#ff5a67',
      power: 'ขโมยเพชรได้มากกว่าคนอื่นนิดหน่อย',
      skill: 'ล้วงหมู่', skillEmoji: '👐', skillDesc: 'แอบหยิบเพชรจาก 3 คนที่มีเพชรมากที่สุดพร้อมกัน' },
    { id: 'crack', emoji: '🔐', name: 'นักเจาะตู้เซฟ',  short: 'งัดเก่ง', color: '#3fd0f0',
      power: 'ตอนงัดตู้ แถบสีเขียวกว้างกว่าคนอื่น กดโดนง่ายขึ้น',
      skill: 'กุญแจผี', skillEmoji: '🗝️', skillDesc: 'ปล้นครั้งต่อไปเปิดตู้ได้เลยไม่ต้องงัด และได้เพชรเยอะกว่าปกติ' },
    { id: 'plan',  emoji: '🕵️', name: 'จอมวางแผน',     short: 'ตาไว',    color: '#9b7bff',
      power: 'งัดตู้พลาดหมด ก็ยังได้เพชรติดมือกลับมานิดหน่อย',
      skill: 'ข้อมูลวงใน', skillEmoji: '📂', skillDesc: 'ตอบถูก 3 ข้อต่อไป ได้เพชร 2 เท่า' },
    { id: 'guard', emoji: '🛡️', name: 'ผู้พิทักษ์',     short: 'ตู้แข็ง', color: '#3ddc97',
      power: 'ถ้าโดนขโมย จะเสียเพชรน้อยกว่าคนอื่น',
      skill: 'ตู้นิรภัย', skillEmoji: '🏦', skillDesc: 'ล็อกตู้ 15 วินาที ไม่มีใครขโมยได้ ใครมาปล้นกลับมือเปล่า' },
  ];
  const classCap = (id, n) => id === 'guard' ? Math.max(1, Math.ceil(n / TUNE.guardShare)) : Infinity;
  // อาชีพที่คนน้อยที่สุด (เสมอกันก็สุ่ม)
  function leastFilled(count, skip) {
    const pool = CLASSES.filter(c => c.id !== skip);
    const min = Math.min(...pool.map(c => count[c.id] || 0));
    const free = pool.filter(c => (count[c.id] || 0) === min);
    return free[Math.floor(Math.random() * free.length)].id;
  }
  const cls = (id) => CLASSES.find(c => c.id === id) || CLASSES[0];

  // เพชรที่ได้จากการตอบถูก 1 ข้อ
  function earn(ms, streak, qTime, double) {
    const half = (qTime || 20000) / 2;
    let speed = 0;
    if (ms <= TUNE.speedMs) speed = TUNE.speedMax;
    else if (ms < half) speed = Math.round(TUNE.speedMax * (half - ms) / (half - TUNE.speedMs));
    const st = streak >= TUNE.streakFrom ? TUNE.streakBonus : 0;
    const base = TUNE.base + speed + st;
    return { total: double ? base * 2 : base, speed, streak: st, double: !!double };
  }

  // สัดส่วนที่ขโมยได้: hits = สลักที่งัดได้ (0–2), ghost = ใช้กุญแจผี
  function stealRate(hits, thiefCls, victimCls, ghost) {
    let r = ghost ? TUNE.ghostRate : hits >= TUNE.pins ? TUNE.stealFull : hits >= 1 ? TUNE.stealPart : 0;
    if (!r && thiefCls === 'plan') r = TUNE.planFloor;
    if (!r) return 0;
    if (thiefCls === 'pick') r += 0.05;
    if (victimCls === 'guard') r *= TUNE.guardKeep;
    return r;
  }
  function cut(victimD, r) {
    if (!r || victimD <= 0) return 0;
    return Math.min(victimD, Math.max(Math.min(TUNE.stealMin, victimD), Math.round(victimD * r)));
  }
  function stealAmount(victimD, hits, thiefCls, victimCls, ghost) { return cut(victimD, stealRate(hits, thiefCls, victimCls, ghost)); }
  function zoneFor(c) { return c === 'crack' ? TUNE.zone * 1.9 : TUNE.zone; }

  return { TUNE, CLASSES, classCap, leastFilled, cls, earn, stealRate, stealAmount, cut, zoneFor };
})();
