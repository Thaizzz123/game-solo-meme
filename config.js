/* ============================================================================
 * config.js — CẤU HÌNH LUẬT CHƠI, VẬT LÝ & KHUNG HÌNH CHIÊU THỨC
 * Bạn có thể chỉnh trực tiếp các con số ở đây để đổi cảm giác đánh của game!
 * ============================================================================ */

window.GAME = window.GAME || {};

window.GAME.DEFAULT_CONFIG = {
  title: 'MEME\nĐỐI KHÁNG',
  subtitle: '19 Võ Sĩ Meme · 4 Sàn Đấu Việt Nam · Tùy Biến Thoải Mái',

  // --- Kích thước sân & Vật lý ---
  STAGE: 1000,            // Chiều rộng sân đấu (px logic)
  VIEW_W: 640,            // Chiều rộng khung camera logic
  VIEW_H: 400,            // Chiều cao khung camera logic
  GROUND_Y: 344,          // Vị trí mặt đất khi vẽ lên canvas 640x400
  GRAVITY: 0.55,          // Trọng lực khi nhảy / bị hất tung
  JUMP_VY: -10.2,         // Lực nhảy lên
  JUMP_VX: 3.2,           // Vận tốc ngang khi nhảy tới/lùi
  DASH_FWD_VX: 6.4,       // Tốc độ lướt tới (→→)
  DASH_BACK_VX: -5.6,     // Tốc độ lùi né (←←)
  DASH_FRAMES: 13,        // Thời lượng lướt (60fps)
  BACKDASH_INV: 8,        // Số frame bất tử khi lùi né
  MIN_SEP: 54,            // Khoảng cách tối thiểu giữa 2 nhân vật
  CLAMP_MIN: 36,          // Biên trái sân
  CLAMP_MAX: 964,         // Biên phải sân
  BODY_H_STAND: 112,      // Chiều cao hurtbox khi đứng
  BODY_H_CROUCH: 74,      // Chiều cao hurtbox khi ngồi

  // --- Luật trận đấu ---
  ROUND_TIME: 60,         // Giây mỗi hiệp (Solo / 2P / Giải đấu)
  BOSS_TIME: 120,         // Giây mỗi màn Đánh Boss
  ROUNDS_TO_WIN: 2,       // Số hiệp thắng để ăn trận (BO3 = 2)
  RAGE_MAX: 100,          // Nộ tối đa

  // --- Cân bằng sát thương & Combo ---
  GLOBAL_DMG_MULT: 1.0,   // Hệ số sát thương toàn game
  RAGE_GAIN_MULT: 1.0,    // Hệ số tốc độ tích Nộ
  HITSTOP_MULT: 1.0,      // Hệ số độ khựng khi trúng đòn
  COMBO_DECAY: 0.87,      // Giảm sát thương mỗi hit trong combo
  COMBO_MIN_SCALE: 0.4,   // Sát thương tối thiểu của chuỗi combo dài
  COUNTER_MULT: 1.2,      // Hệ số Phản đòn (Counter Hit +20%)
  CHIP_RATIO: 0.18,       // Sát thương xuyên giáp khi đỡ chiêu riêng / tuyệt chiêu
  MAX_JUGGLE: 5,          // Số hit tối đa đánh bồi trên không (trừ Tuyệt chiêu)
  BLOCK_STUN: 13,         // Frame cứng khi đỡ
  KNOCKDOWN_FRAMES: 34,   // Frame nằm sân sau khi té
  WAKEUP_INV: 16,         // Frame bất tử sau khi đứng dậy
  ULT_FLASH_FRAMES: 46,   // Frame tối màn hình khi xả Tuyệt chiêu

  // --- Khung nhận lệnh (Input Buffer) ---
  BUF_ACTION: 14,         // Lưu nút đánh trước 14 frame
  BUF_JUMP: 3,            // Lưu nút nhảy trước 3 frame
  WIN_QCF: 28,            // Cửa sổ bấm ↓ → J (Chiêu riêng)
  WIN_FK: 24,             // Cửa sổ bấm → → K (Đá bay)
  WIN_DASH: 15,           // Cửa sổ bấm 2 lần ← hoặc → để lướt

  // --- Tùy chọn hiển thị ---
  SHOW_HITBOXES: false,

  // --- Độ khó AI (0: Máy gà, 1: Máy vừa, 2: Máy gắt) ---
  AI_LEVELS: [
    { name: 'Máy gà',  react: 24, aggro: 0.40, guard: 0.18, spRate: 0.12, ultRate: 0.35 },
    { name: 'Máy vừa', react: 12, aggro: 0.70, guard: 0.50, spRate: 0.28, ultRate: 0.65 },
    { name: 'Máy gắt', react: 5,  aggro: 0.92, guard: 0.80, spRate: 0.46, ultRate: 0.92 }
  ],

  // --- Công thức tăng sức mạnh Boss theo tầng ---
  BOSS_HP_BASE: 140,
  BOSS_HP_STEP: 20,
  BOSS_HP_MAX: 400,
  BOSS_POW_STEP: 0.06,
  BOSS_POW_MAX: 1.8,

  // --- Dữ liệu khung hình các đòn cơ bản (60 FPS) ---
  // a0..a1: khung gây sát thương | end: tổng khung | dmg: sát thương
  // rx: tầm đánh ngang | hy: độ cao tâm hitbox | stun: choáng | kb: đẩy lùi | lift: hất tung
  // lv: 'mid' (đỡ đứng/ngồi), 'low' (phải ngồi đỡ), 'high' (phải đứng đỡ)
  MOVES: {
    p1:   { a0: 5, a1: 8,  end: 17, dmg: 4,  rx: 84,  hy: -72, stun: 18, kb: 2.6, lift: 0,   lv: 'mid',  next: { p: 'p2', k: 'k2' } },
    p2:   { a0: 5, a1: 8,  end: 18, dmg: 4,  rx: 88,  hy: -72, stun: 20, kb: 2.6, lift: 0,   lv: 'mid',  next: { p: 'p3', k: 'k3' } },
    p3:   { a0: 6, a1: 12, end: 32, dmg: 8,  rx: 74,  hy: -80, stun: 20, kb: 1.6, lift: 9.5, lv: 'mid',  big: true, noSpCancel: true },
    k1:   { a0: 7, a1: 11, end: 25, dmg: 7,  rx: 98,  hy: -84, stun: 21, kb: 3.6, lift: 0,   lv: 'mid',  next: { p: 'p2', k: 'sw' } },
    k2:   { a0: 6, a1: 10, end: 24, dmg: 6,  rx: 98,  hy: -76, stun: 21, kb: 3.0, lift: 0,   lv: 'mid',  next: { p: 'p3', k: 'sw' } },
    k3:   { a0: 7, a1: 11, end: 29, dmg: 9,  rx: 104, hy: -76, stun: 22, kb: 8.0, lift: 5.0, lv: 'mid',  big: true },
    up:   { a0: 5, a1: 13, end: 35, dmg: 8,  rx: 70,  hy: -95, stun: 20, kb: 1.6, lift: 9.5, lv: 'mid',  big: true, tall: true, noSpCancel: true },
    sw:   { a0: 7, a1: 11, end: 28, dmg: 6,  rx: 104, hy: -14, stun: 18, kb: 2.5, lift: 4.0, lv: 'low',  duck: true },
    jp:   { a0: 4, a1: 14, end: 24, dmg: 6,  rx: 80,  hy: -54, stun: 18, kb: 2.4, lift: 0,   lv: 'high', air: true },
    jk:   { a0: 5, a1: 16, end: 26, dmg: 7,  rx: 88,  hy: -44, stun: 20, kb: 3.0, lift: 0,   lv: 'high', air: true },
    fk:   { a0: 7, a1: 26, end: 38, dmg: 10, rx: 86,  hy: -60, stun: 22, kb: 6.0, lift: 6.0, lv: 'mid',  big: true, sp: true },
    slap: { a0: 2, a1: 8,  end: 26, dmg: 14, rx: 130, hy: -76, stun: 24, kb: 7.0, lift: 6.0, lv: 'mid',  big: true, sp: true }
  }
};

window.GAME.cloneDeep = function (obj) {
  return JSON.parse(JSON.stringify(obj));
};

// Nạp cấu hình hiện hành (có hỗ trợ ghi đè từ Xưởng tùy chỉnh lưu trong localStorage)
window.GAME.loadConfig = function () {
  var base = window.GAME.cloneDeep(window.GAME.DEFAULT_CONFIG);
  try {
    var saved = localStorage.getItem('mdk_custom_config_v1');
    if (saved) {
      var parsed = JSON.parse(saved);
      Object.keys(parsed).forEach(function (k) {
        if (k !== 'MOVES' && k !== 'AI_LEVELS' && parsed[k] !== undefined) {
          base[k] = parsed[k];
        }
      });
    }
  } catch (e) {}
  window.GAME.CONFIG = base;
  return base;
};

window.GAME.loadConfig();
