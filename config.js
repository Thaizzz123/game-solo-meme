/* ============================================================================
 * config.js — CẤU HÌNH LUẬT CHƠI, VẬT LÝ, HITBOX & KHUNG HÌNH COMBO (60 FPS)
 * Đã tối ưu bước đà lướt tới (step) và vùng hitbox để nối combo cực mượt!
 * ============================================================================ */

window.GAME = window.GAME || {};

window.GAME.CONFIG = {
  title: 'MEME\nĐỐI KHÁNG',
  subtitle: '22 Võ Sĩ Meme · 4 Sàn Đấu Vẽ Tay · Combo & Chiêu Cực Cháy',

  // --- Kích thước sân & Vật lý ---
  STAGE: 1000,
  VIEW_W: 640,
  VIEW_H: 400,
  GROUND_Y: 348,
  GRAVITY: 0.54,
  JUMP_VY: -10.5,
  JUMP_VX: 3.5,
  DASH_FWD_VX: 6.8,
  DASH_BACK_VX: -5.8,
  DASH_FRAMES: 13,
  BACKDASH_INV: 8,
  MIN_SEP: 56,
  CLAMP_MIN: 38,
  CLAMP_MAX: 962,
  BODY_H_STAND: 122,
  BODY_H_CROUCH: 78,

  // --- Luật trận đấu ---
  ROUND_TIME: 60,
  BOSS_TIME: 120,
  ROUNDS_TO_WIN: 2,
  RAGE_MAX: 100,

  // --- Cân bằng sát thương & Combo ---
  GLOBAL_DMG_MULT: 1.0,
  RAGE_GAIN_MULT: 1.0,
  HITSTOP_MULT: 1.0,
  COMBO_DECAY: 0.87,
  COMBO_MIN_SCALE: 0.4,
  COUNTER_MULT: 1.2,
  CHIP_RATIO: 0.18,
  MAX_JUGGLE: 5,
  BLOCK_STUN: 13,
  KNOCKDOWN_FRAMES: 34,
  WAKEUP_INV: 16,
  ULT_FLASH_FRAMES: 44,

  // --- Khung nhận lệnh (Input Buffer — tối ưu mượt cả bàn phím lẫn cần gạt cảm ứng) ---
  BUF_ACTION: 16,
  BUF_JUMP: 6,
  WIN_QCF: 42,
  WIN_FK: 26,
  WIN_DASH: 18,

  // --- Đấu Online 2 máy (PeerJS ghép mã 6 ký tự + Metered.ca STUN/TURN xuyên 4G/NAT) ---
  ONLINE: {
    PEER_PREFIX: 'mdk1-',
    METERED_API_URL: '',
    // Máy chủ TURN Metered.ca (đã test xác thực sống đủ 4 cổng UDP/TCP 80 & 443 + TLS 443 xuyên 4G/5G/NAT gắt)
    METERED_ICE_SERVERS: [
      {
        urls: 'turn:standard.relay.metered.ca:80',
        username: '64b1e0bd9d3ece6a3cba9550',
        credential: 'RxGuAM1nk7ZcXrB+'
      },
      {
        urls: 'turn:standard.relay.metered.ca:80?transport=tcp',
        username: '64b1e0bd9d3ece6a3cba9550',
        credential: 'RxGuAM1nk7ZcXrB+'
      },
      {
        urls: 'turn:standard.relay.metered.ca:443',
        username: '64b1e0bd9d3ece6a3cba9550',
        credential: 'RxGuAM1nk7ZcXrB+'
      },
      {
        urls: 'turns:standard.relay.metered.ca:443?transport=tcp',
        username: '64b1e0bd9d3ece6a3cba9550',
        credential: 'RxGuAM1nk7ZcXrB+'
      }
    ],
    // STUN mặc định (WebRTC luôn ưu tiên nối thẳng P2P trước -> tốn 0 MB TURN khi nối thẳng được)
    DEFAULT_STUN: [
      { urls: 'stun:stun.relay.metered.ca:80' },
      { urls: 'stun:standard.relay.metered.ca:80' },
      { urls: 'stun:stun.l.google.com:19302' }
    ]
  },

  AI_LEVELS: [
    { name: 'Máy gà',  react: 24, aggro: 0.40, guard: 0.18, spRate: 0.14, ultRate: 0.35 },
    { name: 'Máy vừa', react: 12, aggro: 0.72, guard: 0.52, spRate: 0.30, ultRate: 0.68 },
    { name: 'Máy gắt', react: 5,  aggro: 0.92, guard: 0.80, spRate: 0.48, ultRate: 0.92 }
  ],

  BOSS_HP_BASE: 140,
  BOSS_HP_STEP: 20,
  BOSS_HP_MAX: 400,
  BOSS_POW_STEP: 0.06,
  BOSS_POW_MAX: 1.8,

  // --- Dữ liệu đòn đánh chuẩn đối kháng (có bước đà `step` để nối combo không hụt) ---
  MOVES: {
    p1:   { label: 'ĐẤM NHANH',   a0: 4, a1: 8,  end: 17, dmg: 4,  rx: 96,  hy: -78, step: 2.6, stun: 19, kb: 2.2, lift: 0,    lv: 'mid',  next: { p: 'p2', k: 'k2' } },
    p2:   { label: 'ĐẤM NỐI',     a0: 4, a1: 8,  end: 18, dmg: 5,  rx: 100, hy: -78, step: 3.4, stun: 21, kb: 2.4, lift: 0,    lv: 'mid',  next: { p: 'p3', k: 'k3' } },
    p3:   { label: 'MÓC HẤT TUNG',a0: 6, a1: 12, end: 30, dmg: 8,  rx: 98,  hy: -86, step: 4.5, stun: 24, kb: 1.8, lift: 9.8,  lv: 'mid',  big: true, jumpCancel: true },
    k1:   { label: 'ĐÁ THẲNG',    a0: 6, a1: 11, end: 24, dmg: 7,  rx: 108, hy: -84, step: 3.0, stun: 22, kb: 3.0, lift: 0,    lv: 'mid',  next: { p: 'p2', k: 'sw' } },
    k2:   { label: 'ĐÁ XOAY',     a0: 6, a1: 10, end: 23, dmg: 6,  rx: 110, hy: -78, step: 3.6, stun: 22, kb: 2.8, lift: 0,    lv: 'mid',  next: { p: 'p3', k: 'sw' } },
    k3:   { label: 'ĐÁ VĂNG',     a0: 7, a1: 12, end: 28, dmg: 9,  rx: 116, hy: -78, step: 4.8, stun: 24, kb: 8.2, lift: 5.4,  lv: 'mid',  big: true },
    up:   { label: 'MÓC NGƯỢC',   a0: 5, a1: 13, end: 32, dmg: 8,  rx: 90,  hy: -98, step: 2.6, stun: 24, kb: 1.6, lift: 10.2, lv: 'mid',  big: true, tall: true, jumpCancel: true },
    sw:   { label: 'QUÉT GIÒ',    a0: 6, a1: 11, end: 27, dmg: 6,  rx: 114, hy: -18, step: 3.2, stun: 20, kb: 2.6, lift: 4.4,  lv: 'low',  duck: true },
    jp:   { label: 'ĐẤM KHÔNG',   a0: 4, a1: 14, end: 24, dmg: 6,  rx: 92,  hy: -56, step: 0,   stun: 20, kb: 2.4, lift: 1.8,  lv: 'high', air: true, next: { k: 'jk' } },
    jk:   { label: 'ĐÁ KHÔNG',    a0: 5, a1: 16, end: 26, dmg: 7,  rx: 98,  hy: -46, step: 0,   stun: 22, kb: 3.4, lift: 0,    lv: 'high', air: true },
    fk:   { label: 'ĐÁ BAY!',     a0: 6, a1: 25, end: 36, dmg: 10, rx: 98,  hy: -64, step: 0,   stun: 24, kb: 6.4, lift: 6.2,  lv: 'mid',  big: true, sp: true },
    slap: { label: 'VẢ PHẢN ĐÒN!',a0: 2, a1: 8,  end: 24, dmg: 14, rx: 138, hy: -78, step: 4.0, stun: 26, kb: 7.4, lift: 6.2,  lv: 'mid',  big: true, sp: true }
  }
};
