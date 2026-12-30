/* ============================================================================
 * engine.js — BỘ MÁY CHIẾN ĐẤU ĐỐI KHÁNG 60FPS ĐỘC BẢN (22 VÕ SĨ MEME)
 *
 * Nâng cấp toàn diện:
 * - Tự động chỉnh hướng chiêu (Auto-Aim Facing) mỗi khi tung đòn thường, SP1,
 *   SP2 và Tuyệt chiêu trên mặt đất -> không bao giờ ra chiêu ngược hướng!
 * - 22 bộ đòn thường tùy biến (moveMods): siêu giáp, tầm dài, kéo lại, đòn cao
 *   phá đỡ, đá bổ nhào không trung, gậy BONK gây choáng, chém xuất huyết...
 * - 22 Nội tại độc bản hoạt động thực tế trong trận.
 * - 22 Chiêu 1 (↓→J / ←→J / H) + 22 Chiêu 2 (↓←J / ↓→K / E) + 22 Tuyệt chiêu (L)
 *   hoàn toàn riêng biệt, không trùng lặp.
 * ============================================================================ */

window.GAME = window.GAME || {};

window.GAME.Engine = (function () {
  function cfg() { return window.GAME.CONFIG; }
  function sfx() { return window.GAME.Audio; }
  function clamp(v, lo, hi) { return v < lo ? lo : (v > hi ? hi : v); }

  function bossStats(n) {
    var C = cfg();
    return {
      hp: Math.min(C.BOSS_HP_MAX, C.BOSS_HP_BASE + n * C.BOSS_HP_STEP),
      pow: Math.min(C.BOSS_POW_MAX, 1 + n * C.BOSS_POW_STEP),
      lv: Math.min(2, Math.floor(n / 3))
    };
  }

  function makeFighter(slot, charDef, x, dir, ownerName, opts) {
    opts = opts || {};
    var maxHp = opts.hpOverride || charDef.hp;
    var hasDoubleJump = (charDef.passive === 'doubleJump' || charDef.passive === 'dawnWings');
    return {
      slot: slot,
      id: charDef.id,
      char: charDef,
      owner: ownerName,
      x: x, y: 0, vx: 0, vy: 0,
      dir: dir,
      hp: maxHp, maxHp: maxHp, trailHp: maxHp,
      rage: opts.carryRage || 0,
      pow: opts.pow || 1,
      st: 'idle',
      mv: null,
      t: 0,
      did: false,
      hitDone: false,
      inv: 0,
      stun: 0,
      jug: 0,
      combo: 0,
      comboDmg: 0,
      comboShow: 0,
      boxHead: 0,
      jailT: 0,
      parryOn: false,
      armorOn: false,
      phase: false,
      lockConfirm: false,
      flash: 0,
      airJumps: hasDoubleJump ? 1 : 0,
      maxAirJumps: hasDoubleJump ? 1 : 0,
      buffT: 0,
      healCd: 0,
      dot: null,
      trails: [],
      // Bộ nhớ lệnh hướng & nút đánh
      prev: { l: false, r: false, u: false, d: false, p: false, k: false, x: false, sp: false, sp2: false },
      dirHist: [],
      inputLog: [],
      actBuf: [],
      jumpBuf: 0,
      tapDir: 0,
      tapTimer: 0,
      fkReady: 0,
      motionReady: null
    };
  }

  function createWorld(opts) {
    var C = cfg();
    var ch0 = window.GAME.CHAR_MAP[opts.c0] || window.GAME.CHARS[0];
    var ch1 = window.GAME.CHAR_MAP[opts.c1] || window.GAME.CHARS[1];
    var isBoss = opts.mode === 'boss';
    var isTrain = opts.mode === 'train';
    var bInfo = isBoss ? bossStats(opts.bossStreak || 0) : null;

    var f0 = makeFighter(0, ch0, 320, 1, opts.n0 || 'Người 1', { carryRage: opts.rage0 || 0 });
    var f1 = makeFighter(1, ch1, 680, -1, opts.n1 || (isBoss ? ('TRÙM ' + ch1.name.toUpperCase()) : 'Máy'), {
      carryRage: opts.rage1 || 0,
      hpOverride: bInfo ? bInfo.hp : null,
      pow: bInfo ? bInfo.pow : 1
    });

    return {
      mode: opts.mode || 'bot',
      arena: opts.arena || 'cho',
      diff: isBoss ? bInfo.lv : (opts.diff != null ? opts.diff : 1),
      round: opts.round || 1,
      wins: opts.wins ? [opts.wins[0], opts.wins[1]] : [0, 0],
      bossStreak: opts.bossStreak || 0,
      trainGuard: !!opts.trainGuard,
      showHitbox: !!opts.showHitbox || C.SHOW_HITBOXES,
      f: [f0, f1],
      projs: [],
      fx: [],
      banners: [],
      frame: 0,
      timerFrames: isTrain ? -1 : (isBoss ? C.BOSS_TIME : C.ROUND_TIME) * 60,
      phase: opts.skipVs ? 'intro' : 'vs',
      phaseT: opts.skipVs ? 52 : 68,
      stop: 0,
      dark: 0,
      darkOwner: -1,
      darkTitle: '',
      shake: 0,
      camX: 180,
      winner: -1,
      roundWinner: -1,
      ai: [makeAI(), makeAI()]
    };
  }

  function makeAI() {
    return { cd: 12, holdBack: 0, holdDown: 0 };
  }

  function addFx(w, fx) {
    if (w.fx.length > 150) w.fx.shift();
    w.fx.push(fx);
  }

  function addBanner(w, text, x, y, color, big) {
    w.banners.push({ text: text, x: x, y: y, color: color || '#ffd21f', big: !!big, t: 0, max: big ? 48 : 34 });
  }

  function logInput(F, sym) {
    if (!sym) return;
    if (F.inputLog.length >= 8) F.inputLog.shift();
    F.inputLog.push({ sym: sym, t: 0 });
  }

  function faceOpponent(F, O) {
    if (!O) return;
    if (Math.abs(O.x - F.x) > 4) {
      F.dir = O.x >= F.x ? 1 : -1;
    }
  }

  function isKickMove(mvName) {
    return mvName === 'k1' || mvName === 'k2' || mvName === 'k3' || mvName === 'sw' || mvName === 'jk' || mvName === 'fk';
  }

  function isPunchMove(mvName) {
    return mvName === 'p1' || mvName === 'p2' || mvName === 'p3' || mvName === 'up' || mvName === 'jp' || mvName === 'slap';
  }

  function getMoveData(F, mvName) {
    var C = cfg();
    var base = C.MOVES[mvName];
    if (!base) return null;
    var m = Object.assign({}, base);
    if (base.next) m.next = Object.assign({}, base.next);

    if (F.char.q && !m.air && !m.sp && mvName !== 'slap') {
      var q = F.char.q;
      m.a0 = Math.max(2, m.a0 - q.f);
      m.a1 = Math.max(m.a0 + 2, m.a1 - q.f);
      m.end = Math.max(m.a1 + 4, m.end - q.f * 3);
      m.rx = Math.round(m.rx * q.rx);
      m.dmg = m.dmg * q.dmg;
    }

    // Áp dụng tùy biến chiêu riêng của từng võ sĩ (moveMods)
    var mod = F.char.moveMods && F.char.moveMods[mvName];
    if (mod) {
      Object.keys(mod).forEach(function (k) {
        if (k === 'next') m.next = Object.assign({}, mod.next);
        else m[k] = mod[k];
      });
    }

    // Nội tại Mèo Cá: đòn tay thường dài hơn +20% (nếu chưa ghi đè rx riêng)
    if (F.char.passive === 'elasticReach' && isPunchMove(mvName) && !(mod && mod.rx)) {
      m.rx = Math.round(m.rx * 1.2);
    }

    // Nội tại Ngựa Dựa Tường: tất cả đòn Đá (K) +22% sát thương & đẩy xa hơn
    if (F.char.passive === 'hoofImpact' && isKickMove(mvName)) {
      m.dmg = m.dmg * 1.22;
      m.kb = (m.kb || 3) * 1.22;
    }

    // Nội tại Ếch Xanh: đòn không trung +20% sát thương
    if (F.char.passive === 'frogBounce' && m.air) {
      m.dmg = m.dmg * 1.2;
    }

    // Nội tại Chó Vàng Bonk: đòn nặng gây thêm +6f choáng BONK!
    if (F.char.passive === 'bonkDaze' && (mvName === 'p3' || mvName === 'up' || mvName === 'k3')) {
      m.stun = (m.stun || 24) + 6;
      m.bonk = true;
    }

    // Nội tại Vịt Mài Dao: đòn nặng gây chảy máu
    if (F.char.passive === 'bladeBleed' && (mvName === 'p3' || mvName === 'up' || mvName === 'k3')) {
      m.bleed = true;
    }

    return m;
  }

  // Nhận diện chuẩn xác tổ hợp hướng gần nhất từ lịch sử dirHist:
  // - 'sp': QCF (↓ -> ↘/→) hoặc vuốt ngược-xuôi (← -> →)
  // - 'sp2': QCB (↓ -> ↙/←)
  function detectHistMotion(F) {
    var h = F.dirHist;
    var n = h.length;
    if (n < 2) return null;
    var win = Math.min(n, cfg().WIN_QCF);
    var start = n - win;

    var lastQcf = -1;
    var lastQcb = -1;
    var sawDown = -1;
    for (var i = start; i < n; i++) {
      if (h[i].d) sawDown = i;
      if (sawDown >= 0) {
        if (h[i].f) lastQcf = i;
        if (h[i].b) lastQcb = i;
      }
    }

    if (lastQcf >= 0 || lastQcb >= 0) {
      if (lastQcf > lastQcb) return 'sp';
      if (lastQcb > lastQcf) return 'sp2';
      return h[n - 1].b ? 'sp2' : 'sp';
    }

    // Vuốt nhanh Lùi -> Tới (← -> →) trong 22 frame gần nhất -> SP1
    var startBF = Math.max(0, n - 22);
    var sawBack = -1;
    for (var b = startBF; b < n; b++) {
      if (h[b].b && !h[b].f) sawBack = b;
      if (sawBack >= 0 && h[b].f && !h[b].b) return 'sp';
    }
    return null;
  }

  function detectMotion(F) {
    var histMot = detectHistMotion(F);
    if (histMot) return histMot;
    if (F.motionReady && F.motionReady.ttl > 0) return F.motionReady.kind;
    return null;
  }

  function parseInput(F, O, raw) {
    var C = cfg();
    var edge = {
      l: raw.l && !F.prev.l,
      r: raw.r && !F.prev.r,
      u: raw.u && !F.prev.u,
      d: raw.d && !F.prev.d,
      p: raw.p && !F.prev.p,
      k: raw.k && !F.prev.k,
      x: raw.x && !F.prev.x,
      sp: raw.sp && !F.prev.sp,
      sp2: raw.sp2 && !F.prev.sp2
    };

    // Dùng hướng nhìn chuẩn về đối thủ để nhận tổ hợp ↓→ / ↓← chuẩn xác tuyệt đối!
    var refDir = (O && Math.abs(O.x - F.x) > 4) ? (O.x >= F.x ? 1 : -1) : F.dir;
    var fwd = refDir === 1 ? !!raw.r : !!raw.l;
    var back = refDir === 1 ? !!raw.l : !!raw.r;
    var fwdEdge = refDir === 1 ? edge.r : edge.l;
    var backEdge = refDir === 1 ? edge.l : edge.r;

    F.dirHist.push({ d: !!raw.d, f: fwd, b: back, u: !!raw.u });
    if (F.dirHist.length > 52) F.dirHist.shift();

    // Ghi log hiển thị nút bấm chuẩn (kể cả khi xoay mượt từ ↘ -> → hoặc ↙ -> ← trên cần gạt!)
    if (edge.d && fwd) logInput(F, '↘');
    else if (edge.d && back) logInput(F, '↙');
    else if (edge.d) logInput(F, '↓');
    else if (fwdEdge && raw.d) logInput(F, '↘');
    else if (backEdge && raw.d) logInput(F, '↙');
    else if (fwdEdge || (!raw.d && F.prev.d && fwd)) logInput(F, '→');
    else if (backEdge || (!raw.d && F.prev.d && back)) logInput(F, '←');
    else if (edge.u) logInput(F, '↑');

    // Khóa bộ nhớ chiêu (Motion Armed) trong 42 frame (~0.7s) khi hoàn tất xoay ↓→ hoặc ↓←
    if (F.motionReady) {
      F.motionReady.ttl--;
      if (F.motionReady.ttl <= 0) F.motionReady = null;
    }
    var prevFwd = refDir === 1 ? !!F.prev.r : !!F.prev.l;
    var prevBack = refDir === 1 ? !!F.prev.l : !!F.prev.r;
    if (raw.d && !fwd && !back) {
      // Giữ thẳng xuống ↓ -> giữ đòn móc ngược / quét giò, không lẫn chiêu cũ
      if (F.motionReady && F.motionReady.ttl < 36) F.motionReady = null;
    } else {
      var liveMot = detectHistMotion(F);
      if (liveMot === 'sp' && fwd) F.motionReady = { kind: 'sp', ttl: 42 };
      else if (liveMot === 'sp2' && back) F.motionReady = { kind: 'sp2', ttl: 42 };
      else if (F.motionReady && !fwd && !back && (prevFwd || prevBack)) {
        // Khi vừa nhả cần gạt sau khi xoay đúng hướng -> giữ trọn cửa sổ 36 frame (~0.6s) để kịp bấm ĐẤM!
        F.motionReady.ttl = Math.max(F.motionReady.ttl, 36);
      }
    }

    if (F.tapTimer > 0) F.tapTimer--;
    else F.tapDir = 0;
    if (F.fkReady > 0) F.fkReady--;

    var dashCmd = 0;
    if (fwdEdge) {
      if (F.tapDir === 1 && F.tapTimer > 0) {
        dashCmd = 1;
        F.fkReady = C.WIN_FK;
        F.tapDir = 0; F.tapTimer = 0;
      } else {
        F.tapDir = 1; F.tapTimer = C.WIN_DASH;
      }
    } else if (backEdge) {
      if (F.tapDir === -1 && F.tapTimer > 0) {
        dashCmd = -1;
        F.tapDir = 0; F.tapTimer = 0;
      } else {
        F.tapDir = -1; F.tapTimer = C.WIN_DASH;
      }
    }

    if (edge.u) F.jumpBuf = C.BUF_JUMP;
    else if (F.jumpBuf > 0) F.jumpBuf--;

    for (var i = F.actBuf.length - 1; i >= 0; i--) {
      F.actBuf[i].ttl--;
      if (F.actBuf[i].ttl <= 0) F.actBuf.splice(i, 1);
    }
    function pushAct(kind) {
      if (F.actBuf.length >= 4) F.actBuf.shift();
      F.actBuf.push({ kind: kind, ttl: C.BUF_ACTION });
    }

    if ((edge.x || ((edge.p && raw.k) || (edge.k && raw.p))) && F.rage >= C.RAGE_MAX) {
      pushAct('ult');
      logInput(F, 'L');
    } else if (edge.sp2) {
      pushAct('sp2');
      logInput(F, 'E·SP2');
    } else if (edge.sp) {
      pushAct('sp');
      logInput(F, 'H·SP1');
    } else {
      if (edge.p) {
        var motP = F.y === 0 ? detectMotion(F) : null;
        if (motP === 'sp') {
          pushAct('sp');
          F.dirHist = [];
          F.motionReady = null;
          logInput(F, '↓→J!');
        } else if (motP === 'sp2') {
          pushAct('sp2');
          F.dirHist = [];
          F.motionReady = null;
          logInput(F, '↓←J!');
        } else {
          pushAct('p');
          logInput(F, 'J');
        }
      }
      if (edge.k) {
        var motK = F.y === 0 ? detectMotion(F) : null;
        if ((F.fkReady > 0 || F.st === 'dashF') && F.y === 0) {
          pushAct('fk');
          F.fkReady = 0;
          logInput(F, '→→K');
        } else if (motK && !raw.d) {
          pushAct('sp2');
          F.dirHist = [];
          F.motionReady = null;
          logInput(F, '↓→K!');
        } else {
          pushAct('k');
          logInput(F, 'K');
        }
      }
    }

    F.prev = { l: !!raw.l, r: !!raw.r, u: !!raw.u, d: !!raw.d, p: !!raw.p, k: !!raw.k, x: !!raw.x, sp: !!raw.sp, sp2: !!raw.sp2 };
    return { fwd: fwd, back: back, down: !!raw.d, up: !!raw.u, dashCmd: dashCmd };
  }

  function popAct(F, filterFn) {
    for (var i = 0; i < F.actBuf.length; i++) {
      if (!filterFn || filterFn(F.actBuf[i].kind)) {
        return F.actBuf.splice(i, 1)[0].kind;
      }
    }
    return null;
  }

  function recordTrail(F, color) {
    if (F.trails.length >= 5) F.trails.shift();
    F.trails.push({ x: F.x, y: F.y, dir: F.dir, st: F.st, mv: F.mv, t: F.t, life: 9, color: color || F.char.fxColor || '#ffd21f' });
  }

  function startMove(w, F, mvName, O) {
    // QUAN TRỌNG: Tự động xoay mặt đúng hướng về đối thủ trước khi ra mọi đòn mặt đất!
    if (O && F.y === 0) faceOpponent(F, O);

    F.st = 'atk';
    F.mv = mvName;
    F.t = 0;
    F.did = false;
    F.hitDone = false;
    F.parryOn = false;
    F.armorOn = false;
    F.phase = false;
    F.lockConfirm = false;

    var fxCol = F.char.fxColor || '#ffd21f';

    if (mvName === 'ult') {
      var C = cfg();
      F.rage = 0;
      F.inv = 30;
      F.vx = 0;
      w.dark = C.ULT_FLASH_FRAMES;
      w.darkOwner = F.slot;
      w.darkTitle = F.char.ultName.toUpperCase() + '!';
      sfx().ult();
      addFx(w, { type: 'ring', x: F.x, y: F.y - 76, r: 14, maxR: 165, color: fxCol, t: 0, max: 22 });
      addFx(w, { type: 'ring', x: F.x, y: F.y - 76, r: 8, maxR: 115, color: '#ffffff', t: 0, max: 16 });
    } else if (mvName === 'fk') {
      F.vx = F.dir * 7.6;
      F.vy = -4.5;
      sfx().whoosh();
      addBanner(w, 'ĐÁ BAY!', F.x, F.y - 135, fxCol, false);
    } else if (mvName === 'sp') {
      sfx().whoosh();
      addBanner(w, F.char.spName.toUpperCase() + '!', F.x, F.y - 138, fxCol, false);
      addFx(w, { type: 'ring', x: F.x, y: F.y - 72, r: 10, maxR: 62, color: fxCol, t: 0, max: 12 });
    } else if (mvName === 'sp2') {
      sfx().whoosh();
      addBanner(w, (F.char.sp2Name || 'CHIÊU 2').toUpperCase() + '!', F.x, F.y - 138, '#72efdd', false);
      addFx(w, { type: 'ring', x: F.x, y: F.y - 72, r: 10, maxR: 68, color: '#72efdd', t: 0, max: 13 });
    } else {
      var m = getMoveData(F, mvName);
      if (m) {
        if (m.step && F.y === 0) F.vx = F.dir * m.step;
        if (m.dive) {
          F.vx = F.dir * 8.4;
          F.vy = 7.4;
          addBanner(w, 'BỔ NHÀO!', F.x, F.y - 110, fxCol, false);
        }
        if (m.armor) {
          F.armorOn = true;
          addFx(w, { type: 'armorPulse', x: F.x, y: F.y - 70, color: fxCol, t: 0, max: 14 });
        }
      }
      sfx().whoosh();
      if (mvName === 'p3' || mvName === 'k3' || mvName === 'sw') {
        addFx(w, { type: 'dust', x: F.x - F.dir * 12, y: 0, t: 0, max: 11 });
      }
    }
  }

  function applyHit(w, A, D, spec) {
    var C = cfg();
    if (D.st === 'ko' || D.st === 'down') return false;
    if (D.inv > 0 && !spec.ignoreInv) return false;

    var isUlt = !!spec.ult;
    var isSp = !!spec.sp || isUlt;
    var lv = spec.lv || 'mid';
    var aCol = A.char.fxColor || '#ffd21f';

    // 1. Mèo Chói Parry
    if (D.parryOn && lv !== 'low' && !isUlt) {
      D.parryOn = false;
      D.rage = Math.min(C.RAGE_MAX, D.rage + 24 * C.RAGE_GAIN_MULT);
      D.inv = 18;
      w.stop = Math.round(10 * C.HITSTOP_MULT);
      sfx().parry();
      addBanner(w, 'PHẢN ĐÒN!', D.x, D.y - 140, '#ffe45e', true);
      addFx(w, { type: 'ring', x: D.x, y: D.y - 80, r: 16, maxR: 115, color: '#ffe45e', t: 0, max: 16 });
      startMove(w, D, 'slap', A);
      A.did = true;
      return true;
    }

    // 2. Đỡ đòn
    var dBack = D.dir === 1 ? D.prev.l : D.prev.r;
    var canBlock = (D.y === 0) && (D.st === 'idle' || D.st === 'walk' || D.st === 'crouch' || D.st === 'block') && dBack && !spec.unblockable;
    if (canBlock) {
      var crouching = D.prev.d || D.st === 'crouch';
      if (lv === 'low' && !crouching) canBlock = false;
      if (lv === 'high' && crouching) canBlock = false;
    }

    if (canBlock) {
      D.st = 'block';
      D.t = 0;
      D.stun = C.BLOCK_STUN;
      D.vx = -D.dir * Math.min(5.2, (spec.kb || 3) * 0.68);
      var ironWall = D.char.passive === 'ironWall';
      D.rage = Math.min(C.RAGE_MAX, D.rage + (ironWall ? 6.8 : 2.8) * C.RAGE_GAIN_MULT);
      if (!isUlt) A.rage = Math.min(C.RAGE_MAX, A.rage + 2.2 * C.RAGE_GAIN_MULT);
      if (isSp && !ironWall) {
        var chip = Math.max(0.5, spec.dmg * C.CHIP_RATIO * A.pow * C.GLOBAL_DMG_MULT);
        D.hp = Math.max(1, D.hp - chip);
      } else if (ironWall && isSp) {
        addBanner(w, 'LÌ ĐÒN!', D.x, D.y - 130, '#e9ecef', false);
      }
      w.stop = Math.round(4 * C.HITSTOP_MULT);
      sfx().block();
      addFx(w, { type: 'block', x: (A.x + D.x) * 0.5, y: D.y + (spec.hy || -74), t: 0, max: 12 });
      A.did = true;
      return true;
    }

    // 3. Siêu giáp (Super Armor) — hấp thụ đòn thường & SP không bị ngắt (trừ Tuyệt chiêu / phá giáp)
    if (D.armorOn && !isUlt && !spec.breakArmor) {
      var armorDmg = Math.max(1, Math.round(spec.dmg * 0.5 * 10) / 10);
      D.hp = Math.max(1, D.hp - armorDmg);
      D.flash = 6;
      D.rage = Math.min(C.RAGE_MAX, D.rage + armorDmg * 1.1 * C.RAGE_GAIN_MULT);
      w.stop = Math.round(5 * C.HITSTOP_MULT);
      sfx().block();
      addBanner(w, 'SIÊU GIÁP!', D.x, D.y - 138, '#ffd21f', false);
      addFx(w, { type: 'armorPulse', x: D.x, y: D.y - 74, color: '#ffd21f', t: 0, max: 14 });
      A.did = true;
      return true;
    }

    // 4. Giới hạn tung hứng
    if (D.y < 0 && !isUlt && D.jug >= C.MAX_JUGGLE) return false;

    // 5. Tính sát thương kèm toàn bộ Nội tại!
    var isCounter = (D.st === 'atk' && !D.hitDone);
    if (D.st === 'hit' || D.y < 0) D.combo++;
    else { D.combo = 1; D.comboDmg = 0; }

    var scale = isUlt ? 1 : Math.max(C.COMBO_MIN_SCALE, Math.pow(C.COMBO_DECAY, D.combo - 1));
    var counterM = isCounter ? (A.char.passive === 'flashCounter' ? 1.6 : C.COUNTER_MULT) : 1;
    var passiveM = 1;
    if (A.char.passive === 'under30Boost' && A.hp <= A.maxHp * 0.35) passiveM *= 1.25;
    if (A.char.passive === 'comboHeat' && D.combo >= 2) passiveM *= (1 + Math.min(0.42, (D.combo - 1) * 0.06));
    if (A.char.passive === 'trickMixup' && (lv === 'high' || lv === 'low')) passiveM *= 1.22;
    if (A.buffT > 0) passiveM *= 1.15;

    var defMult = D.char.passive === 'stoneFace' ? 0.85 : 1;
    var charScale = A.char.dmgScale || 1;
    var rawDmg = spec.dmg * scale * counterM * A.pow * passiveM * defMult * charScale * C.GLOBAL_DMG_MULT;
    var dmg = Math.max(1, Math.round(rawDmg * 10) / 10);

    D.hp = Math.max(0, D.hp - dmg);
    D.comboDmg += dmg;
    D.comboShow = 74;
    D.flash = 8;

    // Nội tại lên/cướp Nộ & Hút máu & DoT
    var aRageM = A.char.passive === 'trollMeter' ? 1.25 : 1;
    var dRageM = D.char.passive === 'grudgeRage' ? 1.35 : 1;
    if (!isUlt) A.rage = Math.min(C.RAGE_MAX, A.rage + dmg * 1.08 * aRageM * C.RAGE_GAIN_MULT);
    D.rage = Math.min(C.RAGE_MAX, D.rage + dmg * 0.96 * dRageM * C.RAGE_GAIN_MULT);

    if (A.char.passive === 'richTax' && !isUlt) {
      var stolen = Math.min(D.rage, 4);
      if (stolen > 0) {
        D.rage -= stolen;
        A.rage = Math.min(C.RAGE_MAX, A.rage + stolen * 0.6);
        addFx(w, { type: 'coinPop', x: D.x, y: D.y - 104, vx: (A.x >= D.x ? 2.5 : -2.5), vy: -2.4, t: 0, max: 22 });
      }
    }
    if (A.char.passive === 'bloodHunt' && A.hp < A.maxHp) {
      A.hp = Math.min(A.maxHp, A.hp + 1.2);
      addFx(w, { type: 'healSpark', x: A.x, y: A.y - 84, t: 0, max: 16 });
    }
    if ((spec.bleed || (A.char.passive === 'bladeBleed' && isSp)) && !isUlt) {
      D.dot = { kind: 'bleed', ticks: 3, timer: 36, dmg: 1.3, owner: A.slot };
    }
    if (A.char.passive === 'sassBurn' && isSp && !isUlt) {
      D.dot = { kind: 'burn', ticks: 3, timer: 42, dmg: 1.2, owner: A.slot };
    }

    var pushDir = spec.pushDir !== undefined ? spec.pushDir : (A.x <= D.x ? 1 : -1);
    var kbVal = spec.kb != null ? spec.kb : 3.0;
    if (D.char.passive === 'chubbyPoise' && kbVal > 0) kbVal *= 0.78;
    D.vx = pushDir * kbVal;

    if (spec.lift && spec.lift > 0) {
      D.vy = -spec.lift;
      if (D.y === 0) D.y = -2;
      D.jug++;
    } else if (D.y < 0) {
      D.vy = Math.min(D.vy, -4.6);
      D.jug++;
    }

    if (spec.boxTrap) D.boxHead = 64;
    if (spec.jail) D.jailT = 58;

    D.st = 'hit';
    D.t = 0;
    D.stun = spec.stun || 21;
    D.parryOn = false;
    D.armorOn = false;

    if (isCounter) addBanner(w, A.char.passive === 'flashCounter' ? 'CHÓI PHẢN ĐÒN!' : 'PHẢN ĐÒN!', D.x, D.y - 144, '#ffd21f', true);
    if (spec.bonk) addBanner(w, 'BONK!', D.x, D.y - 150, '#ffb703', true);

    // Hiệu ứng trúng đòn mang màu & phong cách riêng của từng võ sĩ!
    var hitX = clamp((A.x + D.x) * 0.5, D.x - 32, D.x + 32);
    var hitY = D.y + (spec.hy || -76);
    var isBig = !!(spec.big || isUlt);
    var style = A.char.hitStyle || 'comic';

    addFx(w, { type: isBig ? 'sparkBig' : 'spark', x: hitX, y: hitY, color: aCol, t: 0, max: isBig ? 17 : 12 });

    if (style === 'blade') {
      addFx(w, { type: 'slashX', x: hitX, y: hitY, color: aCol, big: isBig, t: 0, max: 14 });
    } else if (style === 'claw') {
      addFx(w, { type: 'clawMark', x: hitX, y: hitY, color: aCol, dir: pushDir, t: 0, max: 14 });
    } else if (style === 'water') {
      for (var dr = 0; dr < (isBig ? 7 : 4); dr++) {
        var da = Math.random() * Math.PI * 2;
        addFx(w, { type: 'waterDrop', x: hitX, y: hitY, vx: Math.cos(da) * (2.5 + Math.random() * 3.5), vy: -2 - Math.random() * 3.5, color: aCol, t: 0, max: 22 });
      }
    } else if (style === 'feathers') {
      for (var fe = 0; fe < (isBig ? 6 : 3); fe++) {
        addFx(w, { type: 'feather', x: hitX, y: hitY, vx: (Math.random() - 0.5) * 6, vy: -2.5 - Math.random() * 3, color: fe % 2 ? '#ffd21f' : '#ff595e', rot: Math.random() * 6, t: 0, max: 28 });
      }
    } else if (style === 'bonk') {
      addFx(w, { type: 'ring', x: hitX, y: hitY, r: 10, maxR: isBig ? 72 : 44, color: '#ffb703', t: 0, max: 14 });
    }

    for (var sq = 0; sq < (isBig ? 7 : 4); sq++) {
      var ang = Math.random() * Math.PI * 2;
      var spd = 2.2 + Math.random() * (isBig ? 4.8 : 3.0);
      addFx(w, { type: 'pixelSpark', x: hitX, y: hitY, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd, sz: isBig ? 6 : 4, color: aCol, t: 0, max: 18 });
    }
    if (isBig) {
      for (var rd = 0; rd < 4; rd++) {
        var rAng = (pushDir > 0 ? -0.6 : Math.PI - 0.6) + (Math.random() - 0.5) * 1.1;
        addFx(w, { type: 'redDash', x: hitX, y: hitY, vx: Math.cos(rAng) * 5.2, vy: Math.sin(rAng) * 5.2, ang: rAng, t: 0, max: 13 });
      }
    }
    for (var sw = 0; sw < (isBig ? 4 : 2); sw++) {
      addFx(w, {
        type: 'sweat', x: D.x - pushDir * 10 + (sw - 1) * 12, y: D.y - 108,
        vx: -pushDir * (1.2 + Math.random() * 2.4), vy: -3.2 - Math.random() * 2.6,
        t: 0, max: 24
      });
    }

    if (D.hp <= 0) {
      if (w.mode === 'train') {
        D.hp = D.maxHp;
      } else {
        D.st = 'ko'; D.t = 0;
        D.vy = -9.0; D.vx = pushDir * 7.0;
        w.stop = Math.round(16 * C.HITSTOP_MULT);
        w.shake = 16;
        w.phase = 'ko'; w.phaseT = 95;
        w.roundWinner = A.slot;
        sfx().ko();
        // Hiệu ứng K.O. comic cực ngầu (bỏ hẳn hình con ma thô cũ!)
        addFx(w, { type: 'koBurst', x: D.x, y: D.y - 82, color: aCol, t: 0, max: 32 });
        for (var ks = 0; ks < 6; ks++) {
          var ka = (ks / 6) * Math.PI * 2;
          addFx(w, { type: 'koStar', x: D.x, y: D.y - 96, vx: Math.cos(ka) * 4.5, vy: Math.sin(ka) * 3.8 - 2.5, t: 0, max: 55 });
        }
        addBanner(w, 'HẠ GỤC!', 320 + w.camX, -185, '#ffd21f', true);
        A.did = true;
        return true;
      }
    }

    w.stop = Math.round((isBig ? 9 : 6) * C.HITSTOP_MULT);
    w.shake = isBig ? 9 : 3.5;
    if (isBig) sfx().hitBig();
    else sfx().hitLight();
    A.did = true;
    return true;
  }

  function hitboxCheck(A, D, rx, hy, tall, bothSides) {
    var dx = D.x - A.x;
    if (!bothSides) {
      if (dx * A.dir < -24) return false;
      if (Math.abs(dx) > rx) return false;
    } else {
      if (Math.abs(dx) > rx) return false;
    }
    var C = cfg();
    var bodyH = (D.st === 'crouch' || (D.st === 'atk' && D.mv === 'sw')) ? C.BODY_H_CROUCH : C.BODY_H_STAND;
    var topY = D.y - bodyH - 8;
    var botY = D.y + 10;
    var atkY = A.y + hy;
    var pad = tall ? 58 : 40;
    return (atkY + pad >= topY && atkY - pad <= botY);
  }

  function spawnProj(w, p) {
    w.projs.push(Object.assign({
      t: 0, max: 145, r: 20, grav: 0, bounce: 0,
      ult: false, dmg: 8, kb: 4, lift: 0, stun: 21, lv: 'mid',
      hitIds: {}, boomerang: false, wave: false, track: false,
      accel: 0, trap: false, geyser: false, bleed: false, drainRage: 0
    }, p));
  }

  // ==================== 22 CHIÊU RIÊNG 1 (↓→J / ←→J / H) ====================
  function stepSpecial(w, F, O) {
    var sp = F.char.spId;
    var t = F.t;
    var end = 34;

    if (t % 3 === 0) recordTrail(F, F.char.fxColor);

    if (sp === 'brick') {
      if (t === 9) {
        sfx().shoot();
        spawnProj(w, { owner: F.slot, kind: 'brick', x: F.x + F.dir * 34, y: F.y - 84, vx: F.dir * 6.8, vy: -7.4, grav: 0.36, dmg: 9.5, kb: 5.4, lift: 3.8, sp: true });
      }
    } else if (sp === 'heart') {
      end = 30;
      if (t === 8) {
        sfx().shoot();
        spawnProj(w, { owner: F.slot, kind: 'heart', x: F.x + F.dir * 38, y: F.y - 82, vx: F.dir * 8.2, vy: 0, dmg: 8.5, kb: 4.5, sp: true });
      }
    } else if (sp === 'parry') {
      end = 32;
      F.parryOn = (t >= 3 && t <= 22);
      if (t === 3) addFx(w, { type: 'ring', x: F.x, y: F.y - 82, r: 10, maxR: 58, color: '#ffe45e', t: 0, max: 16 });
    } else if (sp === 'duckHook') {
      end = 32;
      if (t >= 2 && t <= 10) { F.inv = Math.max(F.inv, 2); F.vx = F.dir * 6.8; }
      else F.vx *= 0.72;
      if (t >= 9 && t <= 16 && !F.hitDone && hitboxCheck(F, O, 108, -84, true)) {
        F.hitDone = true;
        applyHit(w, F, O, { dmg: 10, kb: 3.2, lift: 8.8, stun: 24, hy: -84, big: true, sp: true });
      }
    } else if (sp === 'longGrab') {
      end = 36;
      if (t >= 8 && t <= 16 && !F.hitDone && hitboxCheck(F, O, 245, -78, false)) {
        F.hitDone = true;
        applyHit(w, F, O, { dmg: 9, kb: 8.2, pushDir: -F.dir, lift: 3.0, stun: 28, hy: -78, big: true, sp: true });
      }
    } else if (sp === 'reflect') {
      end = 32;
      if (t >= 4 && t <= 17) {
        for (var i = 0; i < w.projs.length; i++) {
          var pr = w.projs[i];
          if (pr.owner !== F.slot && !pr.ult && !pr.geyser && Math.abs(pr.x - F.x) < 102 && Math.abs(pr.y - (F.y - 76)) < 80) {
            pr.owner = F.slot; pr.vx = -pr.vx * 1.3; pr.dmg = Math.round(pr.dmg * 1.3); pr.t = 0;
            sfx().parry();
            addBanner(w, 'DỘI ĐẠN!', F.x, F.y - 132, '#9fd0ff', false);
          }
        }
      }
      if (t >= 7 && t <= 14 && !F.hitDone && hitboxCheck(F, O, 114, -78, false)) {
        F.hitDone = true;
        applyHit(w, F, O, { dmg: 8.0, kb: 9.0, lift: 3.0, stun: 22, hy: -78, sp: true });
      }
    } else if (sp === 'taiyaki') {
      if (t === 9) {
        sfx().shoot();
        spawnProj(w, { owner: F.slot, kind: 'taiyaki', x: F.x + F.dir * 34, y: F.y - 74, vx: F.dir * 5.8, vy: -5.6, grav: 0.34, bounce: 2, dmg: 8.5, kb: 4.5, sp: true });
      }
    } else if (sp === 'spinJump') {
      end = 36;
      if (t === 4) { F.vy = -7.2; F.vx = F.dir * 6.2; }
      if ((t === 9 || t === 17) && hitboxCheck(F, O, 102, -64, true)) {
        applyHit(w, F, O, { dmg: 5.8, kb: 4.2, lift: t === 17 ? 6.0 : 2.2, stun: 22, hy: -64, sp: true, big: t === 17 });
      }
    } else if (sp === 'pointLong') {
      end = 36;
      if (t >= 8 && t <= 16 && !F.hitDone && hitboxCheck(F, O, 258, -86, false)) {
        F.hitDone = true;
        applyHit(w, F, O, { dmg: 9.5, kb: 7.0, lift: 2.6, stun: 23, hy: -86, big: true, sp: true });
      }
    } else if (sp === 'scooter') {
      end = 38;
      if (t >= 5 && t <= 22) F.vx = F.dir * 8.0;
      else F.vx *= 0.72;
      if (t >= 6 && t <= 22 && !F.hitDone && hitboxCheck(F, O, 106, -56, false)) {
        F.hitDone = true;
        applyHit(w, F, O, { dmg: 10, kb: 6.8, lift: 5.2, stun: 24, hy: -56, big: true, sp: true });
      }
    } else if (sp === 'heavySlap') {
      end = 34;
      F.armorOn = (t >= 4 && t <= 12);
      if (t >= 4 && t <= 9) F.vx = F.dir * 4.8;
      else F.vx *= 0.7;
      if (t >= 8 && t <= 14 && !F.hitDone && hitboxCheck(F, O, 124, -82, false)) {
        F.hitDone = true;
        applyHit(w, F, O, { dmg: 12, kb: 8.6, lift: 5.0, stun: 26, hy: -82, big: true, sp: true });
      }
    } else if (sp === 'slashWave') {
      end = 30;
      if (t === 8) {
        sfx().shoot();
        spawnProj(w, { owner: F.slot, kind: 'slash', x: F.x + F.dir * 38, y: F.y - 74, vx: F.dir * 10.2, vy: 0, r: 26, dmg: 8.8, kb: 5.2, bleed: true, sp: true });
      }
    } else if (sp === 'slipper') {
      end = 32;
      if (t === 9) {
        sfx().shoot();
        spawnProj(w, { owner: F.slot, kind: 'slipper', x: F.x + F.dir * 34, y: F.y - 76, vx: F.dir * 8.6, vy: 0, boomerang: true, dmg: 6.2, kb: 3.5, sp: true, max: 96 });
      }
    } else if (sp === 'lolWave') {
      end = 32;
      if (t === 9) {
        sfx().shoot();
        spawnProj(w, { owner: F.slot, kind: 'lol', x: F.x + F.dir * 36, y: F.y - 78, vx: F.dir * 5.6, vy: 0, baseY: F.y - 78, wave: true, r: 18, dmg: 9.2, kb: 5.0, sp: true, max: 132 });
      }
    } else if (sp === 'rapid5') {
      end = 36;
      if (t <= 6) F.inv = Math.max(F.inv, 2);
      if (t >= 7 && t <= 23) F.vx = F.dir * 3.0;
      else F.vx *= 0.7;
      if ((t === 7 || t === 11 || t === 15 || t === 19 || t === 23) && hitboxCheck(F, O, 112, -78, false)) {
        var last = t === 23;
        applyHit(w, F, O, { dmg: 2.8, kb: last ? 7.0 : 1.3, lift: last ? 5.8 : 0, stun: 20, hy: -78, big: last, sp: true });
      }
    } else if (sp === 'shrugWalk') {
      end = 32;
      F.phase = (t >= 3 && t <= 20);
      if (t >= 3 && t <= 18) { F.inv = Math.max(F.inv, 2); F.vx = F.dir * 6.0; }
      else F.vx *= 0.7;
      if (t >= 6 && t <= 18 && !F.hitDone && Math.abs(O.x - F.x) < 72 && Math.abs(O.y - F.y) < 64) {
        F.hitDone = true;
        applyHit(w, F, O, { dmg: 9.5, kb: 5.8, lift: 4.2, stun: 22, hy: -74, big: true, sp: true });
      }
    } else if (sp === 'seeds') {
      end = 34;
      if (t === 6 || t === 10 || t === 14 || t === 18 || t === 22) {
        sfx().shoot();
        spawnProj(w, { owner: F.slot, kind: 'seed', x: F.x + F.dir * 34, y: F.y - 76 + ((t % 3) - 1) * 9, vx: F.dir * 9.2, vy: 0, r: 12, dmg: 2.7, kb: 2.0, stun: 15, sp: true, max: 82 });
      }
    } else if (sp === 'hairFlip') {
      end = 32;
      if (t >= 5 && t <= 15) {
        for (var j = w.projs.length - 1; j >= 0; j--) {
          var p2 = w.projs[j];
          if (p2.owner !== F.slot && !p2.ult && !p2.geyser && Math.abs(p2.x - F.x) < 148) {
            addFx(w, { type: 'spark', x: p2.x, y: p2.y, color: '#b5838d', t: 0, max: 11 });
            w.projs.splice(j, 1);
            sfx().block();
          }
        }
      }
      if (t >= 7 && t <= 15 && !F.hitDone && hitboxCheck(F, O, 138, -84, true)) {
        F.hitDone = true;
        applyHit(w, F, O, { dmg: 9.8, kb: 9.0, lift: 4.0, stun: 22, hy: -84, big: true, sp: true });
      }
    } else if (sp === 'boxTrap') {
      end = 36;
      if (t === 9) {
        sfx().shoot();
        spawnProj(w, { owner: F.slot, kind: 'box', x: F.x + F.dir * 34, y: F.y - 82, vx: F.dir * 6.5, vy: -7.5, grav: 0.36, r: 24, dmg: 7.5, kb: 1.2, stun: 40, boxTrap: true, sp: true });
      }
    } else if (sp === 'bonk') {
      end = 36;
      if (t === 4) { F.vy = -5.8; F.vx = F.dir * 5.4; }
      if (t >= 11 && t <= 18 && !F.hitDone && hitboxCheck(F, O, 126, -84, true)) {
        F.hitDone = true;
        applyHit(w, F, O, { dmg: 11.5, kb: 2.2, lift: 0, stun: 36, hy: -88, big: true, sp: true, bonk: true });
      }
    } else if (sp === 'tangerine') {
      end = 34;
      if (t === 9) {
        sfx().shoot();
        if (F.healCd <= 0) {
          F.hp = Math.min(F.maxHp, F.hp + 5);
          F.healCd = 180;
          addBanner(w, '+5 HP', F.x, F.y - 122, '#72efdd', false);
          addFx(w, { type: 'healSpark', x: F.x, y: F.y - 90, t: 0, max: 20 });
        }
        spawnProj(w, { owner: F.slot, kind: 'tangerine', x: F.x + F.dir * 34, y: F.y - 82, vx: F.dir * 6.5, vy: -6.2, grav: 0.34, bounce: 2, r: 19, dmg: 8.5, kb: 4.8, sp: true });
      }
    } else if (sp === 'peckDash') {
      end = 36;
      if (t >= 5 && t <= 22) F.vx = F.dir * 6.8;
      else F.vx *= 0.72;
      if ((t === 7 || t === 12 || t === 17 || t === 22) && hitboxCheck(F, O, 112, -78, false)) {
        var peckEnd = t === 22;
        applyHit(w, F, O, { dmg: 3.1, kb: peckEnd ? 7.4 : 1.5, lift: peckEnd ? 6.2 : 0, stun: 20, hy: -78, big: peckEnd, sp: true });
      }
    }

    if (t >= end) {
      F.st = F.y < 0 ? 'jump' : 'idle';
      F.mv = null; F.t = 0; F.parryOn = false; F.armorOn = false; F.phase = false;
      if (F.y === 0) faceOpponent(F, O);
    }
  }

  // ==================== 22 CHIÊU RIÊNG 2 (↓←J / ↓→K / E) ====================
  function stepSpecial2(w, F, O) {
    var sp2 = F.char.sp2Id;
    var t = F.t;
    var end = 34;

    if (t % 3 === 0) recordTrail(F, '#72efdd');

    if (sp2 === 'headbutt') {
      // Mặt Xanh: Thiết đầu húc có siêu giáp
      end = 36;
      F.armorOn = (t >= 3 && t <= 18);
      if (t >= 4 && t <= 18) F.vx = F.dir * 8.2;
      else F.vx *= 0.72;
      if (t >= 6 && t <= 18 && !F.hitDone && hitboxCheck(F, O, 108, -82, false)) {
        F.hitDone = true;
        applyHit(w, F, O, { dmg: 11, kb: 9.2, lift: 5.5, stun: 26, hy: -82, big: true, sp: true });
      }
    } else if (sp2 === 'deadpanSnap') {
      // Anh Đơ: Chưởng đẩy khí xóa đạn & thổi bay đối thủ
      end = 30;
      if (t === 8) {
        sfx().hitBig();
        addFx(w, { type: 'ring', x: F.x + F.dir * 45, y: F.y - 78, r: 16, maxR: 135, color: '#ff6b9d', t: 0, max: 16 });
        for (var di = w.projs.length - 1; di >= 0; di--) {
          var dp = w.projs[di];
          if (dp.owner !== F.slot && !dp.ult && !dp.geyser && Math.abs(dp.x - F.x) < 165) {
            dp.owner = F.slot; dp.vx = -dp.vx * 1.2; dp.t = 0;
          }
        }
      }
      if (t >= 7 && t <= 14 && !F.hitDone && hitboxCheck(F, O, 158, -78, true)) {
        F.hitDone = true;
        applyHit(w, F, O, { dmg: 8.5, kb: 10.5, lift: 4.5, stun: 24, hy: -78, big: true, sp: true });
      }
    } else if (sp2 === 'flashStep') {
      // Mèo Chói: Tốc biến sau lưng đối thủ!
      end = 26;
      F.phase = true;
      if (t <= 14) F.inv = Math.max(F.inv, 2);
      if (t === 6) {
        sfx().dash();
        addFx(w, { type: 'ring', x: F.x, y: F.y - 74, r: 8, maxR: 75, color: '#ffe45e', t: 0, max: 14 });
        var behind = O.x - O.dir * 74;
        if (behind < cfg().CLAMP_MIN + 20 || behind > cfg().CLAMP_MAX - 20) behind = O.x + O.dir * 74;
        F.x = clamp(behind, cfg().CLAMP_MIN, cfg().CLAMP_MAX);
        faceOpponent(F, O);
        addFx(w, { type: 'sparkBig', x: F.x, y: F.y - 74, color: '#ffe45e', t: 0, max: 14 });
      }
      if (t >= 11 && t <= 17 && !F.hitDone && hitboxCheck(F, O, 108, -78, false)) {
        F.hitDone = true;
        applyHit(w, F, O, { dmg: 7.5, kb: 3.4, lift: 4.0, stun: 24, hy: -78, sp: true });
      }
    } else if (sp2 === 'tigerUpper') {
      // Mèo Cam: Thăng Long Móc Hàm chống nhảy (bất tử đầu)
      end = 38;
      if (t <= 8) F.inv = Math.max(F.inv, 2);
      if (t === 5) { F.vy = -8.6; F.vx = F.dir * 4.2; }
      if ((t === 6 || t === 13) && hitboxCheck(F, O, 102, -92, true)) {
        applyHit(w, F, O, { dmg: t === 6 ? 5.0 : 6.5, kb: 3.5, lift: t === 13 ? 10.6 : 4.2, stun: 25, hy: -92, big: t === 13, sp: true });
      }
    } else if (sp2 === 'fishSlap') {
      // Mèo Cá: Quất cá tầm xa văng mạnh
      end = 34;
      if (t >= 9 && t <= 16 && !F.hitDone && hitboxCheck(F, O, 178, -78, true)) {
        F.hitDone = true;
        applyHit(w, F, O, { dmg: 10.5, kb: 10.2, lift: 5.5, stun: 25, hy: -78, big: true, sp: true });
      }
    } else if (sp2 === 'cashVault') {
      // Hải Ly: Ném cọc tiền vàng nảy 3 nhịp + cướp nộ
      end = 34;
      if (t === 9) {
        sfx().shoot();
        spawnProj(w, { owner: F.slot, kind: 'cashStack', x: F.x + F.dir * 34, y: F.y - 78, vx: F.dir * 6.4, vy: -6.4, grav: 0.34, bounce: 3, r: 22, dmg: 8.5, kb: 5.0, drainRage: 8, sp: true });
      }
    } else if (sp2 === 'bellySlam') {
      // Mèo Ú: Nhảy đè chấn địa siêu giáp!
      end = 42;
      F.armorOn = (t >= 6 && t <= 24);
      if (t === 4) { F.vy = -8.2; F.vx = F.dir * 5.6; }
      if (t > 12 && F.y === 0 && !F.hitDone) {
        F.hitDone = true;
        w.shake = 10;
        sfx().hitBig();
        addFx(w, { type: 'ring', x: F.x, y: -12, r: 20, maxR: 155, color: '#f4a261', t: 0, max: 18 });
        addFx(w, { type: 'dust', x: F.x, y: 0, t: 0, max: 16 });
        if (hitboxCheck(F, O, 152, -32, false, true)) {
          applyHit(w, F, O, { dmg: 11.5, kb: 7.4, lift: 7.2, lv: 'low', stun: 26, hy: -32, big: true, sp: true });
        }
      }
    } else if (sp2 === 'carrotRocket') {
      // Thỏ Vàng: Tên lửa cà rốt tăng tốc cực gắt!
      end = 32;
      if (t === 8) {
        sfx().shoot();
        spawnProj(w, { owner: F.slot, kind: 'carrot', x: F.x + F.dir * 38, y: F.y - 74, vx: F.dir * 5.2, vy: 0, accel: F.dir * 0.28, r: 22, dmg: 9.2, kb: 6.4, lift: 3.4, sp: true, max: 110 });
      }
    } else if (sp2 === 'sassRing') {
      // Thỏ Hồng: Vòng khịa bung toàn thân đẩy lùi + bỏng cay
      end = 32;
      if (t === 8) {
        sfx().hitBig();
        addFx(w, { type: 'ring', x: F.x, y: F.y - 78, r: 20, maxR: 160, color: '#ff70a6', t: 0, max: 18 });
      }
      if (t >= 8 && t <= 15 && !F.hitDone && hitboxCheck(F, O, 160, -78, true, true)) {
        F.hitDone = true;
        applyHit(w, F, O, { dmg: 9.5, kb: 9.5, lift: 4.8, stun: 24, hy: -78, big: true, sp: true });
      }
    } else if (sp2 === 'feralPounce') {
      // Chó Chi: Nhảy vồ đánh cao phá đỡ ngồi!
      end = 38;
      if (t === 4) { F.vy = -7.2; F.vx = F.dir * 7.8; }
      if (t >= 11 && t <= 22 && !F.hitDone && hitboxCheck(F, O, 106, -54, true)) {
        F.hitDone = true;
        applyHit(w, F, O, { dmg: 10, kb: 5.2, lift: 4.0, lv: 'high', stun: 24, hy: -54, big: true, sp: true });
      }
    } else if (sp2 === 'yarnMine') {
      // Mèo Ba Tư: Đặt bẫy cuộn len nổ dưới sàn!
      end = 30;
      if (t === 9) {
        sfx().shoot();
        spawnProj(w, { owner: F.slot, kind: 'yarn', x: clamp(F.x + F.dir * 72, 48, cfg().STAGE - 48), y: -22, vx: F.dir * 1.4, vy: -3.2, grav: 0.35, bounce: 1, trap: true, r: 26, dmg: 9.5, kb: 4.2, lift: 8.2, lv: 'low', stun: 30, sp: true, max: 280 });
      }
    } else if (sp2 === 'batHomeRun') {
      // Chó Vàng Bonk: Vụt Home Run phản đạn + đánh bay!
      end = 34;
      if (t >= 6 && t <= 16) {
        for (var bi = 0; bi < w.projs.length; bi++) {
          var bp = w.projs[bi];
          if (bp.owner !== F.slot && !bp.ult && !bp.geyser && Math.abs(bp.x - F.x) < 126 && Math.abs(bp.y - (F.y - 76)) < 84) {
            bp.owner = F.slot; bp.vx = -bp.vx * 1.5; bp.dmg = Math.round(bp.dmg * 1.4); bp.t = 0;
            sfx().parry();
            addBanner(w, 'HOME RUN!', F.x, F.y - 138, '#ffb703', true);
          }
        }
      }
      if (t >= 8 && t <= 16 && !F.hitDone && hitboxCheck(F, O, 134, -80, true)) {
        F.hitDone = true;
        applyHit(w, F, O, { dmg: 11.5, kb: 11.5, lift: 7.4, stun: 28, hy: -80, big: true, sp: true, bonk: true });
      }
    } else if (sp2 === 'bambooSlam') {
      // Gấu Trúc: Giáng gậy trúc phóng sóng xung kích dưới đất!
      end = 36;
      F.armorOn = (t >= 4 && t <= 13);
      if (t === 11) {
        sfx().hitBig();
        w.shake = 7;
        addFx(w, { type: 'dust', x: F.x + F.dir * 42, y: 0, t: 0, max: 14 });
        spawnProj(w, { owner: F.slot, kind: 'bambooWave', x: F.x + F.dir * 52, y: -22, vx: F.dir * 8.4, vy: 0, r: 28, dmg: 10, kb: 6.2, lift: 6.4, lv: 'low', stun: 24, sp: true, max: 92 });
      }
    } else if (sp2 === 'knifeFan') {
      // Vịt Mài Dao: Phi 3 con dao hình quạt gây chảy máu!
      end = 32;
      if (t === 9) {
        sfx().shoot();
        [-2.2, 0, 2.2].forEach(function (vyVal) {
          spawnProj(w, { owner: F.slot, kind: 'knife', x: F.x + F.dir * 38, y: F.y - 78, vx: F.dir * 9.6, vy: vyVal, r: 16, dmg: 4.5, kb: 3.4, bleed: true, sp: true, max: 76 });
        });
      }
    } else if (sp2 === 'gritDash') {
      // Chó Rách: Lăn xả xuyên đạn rồi móc ngược!
      end = 36;
      F.phase = (t >= 2 && t <= 14);
      if (t >= 2 && t <= 13) { F.inv = Math.max(F.inv, 2); F.vx = F.dir * 8.2; }
      else F.vx *= 0.72;
      if (t >= 13 && t <= 20 && !F.hitDone && hitboxCheck(F, O, 112, -84, true)) {
        F.hitDone = true;
        applyHit(w, F, O, { dmg: 10, kb: 3.6, lift: 9.2, stun: 26, hy: -84, big: true, sp: true });
      }
    } else if (sp2 === 'trollDecoy') {
      // Que Cười Ẻ: Đặt biển Troll nổ khi đối thủ chạm vào!
      end = 30;
      if (t === 8) {
        sfx().shoot();
        spawnProj(w, { owner: F.slot, kind: 'trollSign', x: clamp(F.x + F.dir * 68, 48, cfg().STAGE - 48), y: -38, vx: 0, vy: 0, trap: true, r: 30, dmg: 10.5, kb: 7.4, lift: 7.4, stun: 28, sp: true, max: 290 });
      }
    } else if (sp2 === 'tongueLash') {
      // Ếch Xanh: Quất lưỡi hồng lôi đối thủ về trước mặt!
      end = 36;
      if (t >= 8 && t <= 16 && !F.hitDone && hitboxCheck(F, O, 255, -80, false)) {
        F.hitDone = true;
        applyHit(w, F, O, { dmg: 8.0, kb: 9.2, pushDir: -F.dir, lift: 3.4, stun: 28, hy: -80, big: true, sp: true });
      }
    } else if (sp2 === 'coffeeSip') {
      // Chill Guy: Uống cà phê đá hồi 8 HP + tăng 15% sát thương trong 5 giây!
      end = 34;
      if (t === 14) {
        sfx().parry();
        F.buffT = 300;
        if (F.healCd <= 0) {
          F.hp = Math.min(F.maxHp, F.hp + 8);
          F.healCd = 240;
          addBanner(w, '+8 HP · CHILL BUFF!', F.x, F.y - 134, '#b48cff', false);
        } else {
          addBanner(w, 'CHILL BUFF +15%!', F.x, F.y - 134, '#b48cff', false);
        }
        addFx(w, { type: 'ring', x: F.x, y: F.y - 76, r: 12, maxR: 92, color: '#b48cff', t: 0, max: 20 });
        addFx(w, { type: 'healSpark', x: F.x, y: F.y - 96, t: 0, max: 24 });
      }
    } else if (sp2 === 'acornBarrage') {
      // Hamster Hai Ngón: Bắn 3 hạt dẻ cầu vồng chống nhảy!
      end = 34;
      if (t === 7 || t === 13 || t === 19) {
        sfx().shoot();
        var spIdx = (t - 7) / 6;
        spawnProj(w, { owner: F.slot, kind: 'acorn', x: F.x + F.dir * 32, y: F.y - 84, vx: F.dir * (5.2 + spIdx * 1.4), vy: -8.2 - spIdx * 0.6, grav: 0.36, bounce: 1, r: 16, dmg: 4.8, kb: 3.4, lift: 3.2, sp: true, max: 120 });
      }
    } else if (sp2 === 'hoofLaunch') {
      // Ngựa Dựa Tường: Đá hậu tung trời phá giáp!
      end = 36;
      if (t >= 4 && t <= 10) F.vx = F.dir * 5.2;
      else F.vx *= 0.72;
      if (t >= 9 && t <= 16 && !F.hitDone && hitboxCheck(F, O, 158, -82, true)) {
        F.hitDone = true;
        applyHit(w, F, O, { dmg: 12.2, kb: 10.6, lift: 9.8, stun: 28, hy: -82, big: true, sp: true, breakArmor: true });
      }
    } else if (sp2 === 'zenGeyser') {
      // Capybara Thờ Ơ: Phun cột suối nước nóng dưới chân đối thủ!
      end = 36;
      if (t === 10) {
        sfx().shoot();
        var gx = clamp(O.x, 60, cfg().STAGE - 60);
        spawnProj(w, { owner: F.slot, kind: 'geyser', x: gx, y: 0, vx: 0, vy: 0, geyser: true, r: 44, dmg: 10.5, kb: 3.2, lift: 10.6, stun: 28, sp: true, max: 44 });
      }
    } else if (sp2 === 'eggBomb') {
      // Gà Trống Gáy Sớm: Quăng trứng vàng nổ tung lông gà!
      end = 34;
      if (t === 9) {
        sfx().shoot();
        spawnProj(w, { owner: F.slot, kind: 'egg', x: F.x + F.dir * 34, y: F.y - 84, vx: F.dir * 6.8, vy: -7.6, grav: 0.36, r: 22, dmg: 10.0, kb: 6.4, lift: 6.8, stun: 28, sp: true, max: 110 });
      }
    }

    if (t >= end) {
      F.st = F.y < 0 ? 'jump' : 'idle';
      F.mv = null; F.t = 0; F.parryOn = false; F.armorOn = false; F.phase = false;
      if (F.y === 0) faceOpponent(F, O);
    }
  }

  // ==================== 22 TUYỆT CHIÊU ĐỘC BẢN (ULTIMATES) ====================
  function stepUltimate(w, F, O) {
    var ult = F.char.ultId;
    var t = F.t;
    var end = 64;

    if (t % 3 === 0) recordTrail(F, F.char.fxColor || '#ff595e');

    if (ult === 'wail') {
      end = 68;
      if (t >= 12 && t <= 54 && (t - 12) % 7 === 0) {
        addFx(w, { type: 'ring', x: F.x, y: F.y - 60, r: 22, maxR: 250, color: '#76c893', t: 0, max: 16 });
        if (Math.abs(O.x - F.x) < 250 && Math.abs(O.y - F.y) < 130) {
          var fin = t >= 47;
          applyHit(w, F, O, { dmg: 5.0, kb: fin ? 8.8 : 2.0, lift: fin ? 8.6 : 2, stun: 24, hy: -72, ult: true, big: fin });
        }
      }
    } else if (ult === 'village') {
      end = 56;
      if (t >= 10 && t <= 45 && (t - 10) % 5 === 0) {
        var idx = Math.floor((t - 10) / 5);
        var startX = F.dir === 1 ? Math.max(10, w.camX - 30) : Math.min(cfg().STAGE - 10, w.camX + 670);
        spawnProj(w, { owner: F.slot, kind: 'runner', variant: idx % 3, x: startX, y: -48 - (idx % 2) * 14, vx: F.dir * (9.8 + (idx % 3)), vy: 0, r: 28, dmg: 4.8, kb: 4.5, lift: 3.8, ult: true, max: 110 });
      }
    } else if (ult === 'laser') {
      end = 62;
      if (t >= 12 && t <= 48 && (t - 12) % 6 === 0) {
        var crouching = (O.st === 'crouch' || (O.st === 'atk' && O.mv === 'sw'));
        if (!crouching && (O.x - F.x) * F.dir > -10) {
          applyHit(w, F, O, { dmg: 5.6, kb: 4.5, lift: t >= 42 ? 6.8 : 1, stun: 24, hy: -92, ult: true, big: true });
        }
      }
    } else if (ult === 'box7') {
      end = 74;
      if (t >= 6 && t <= 20 && !F.lockConfirm) {
        F.vx = F.dir * 9.2;
        if (hitboxCheck(F, O, 102, -76, false)) {
          F.lockConfirm = true; F.vx = 0;
          applyHit(w, F, O, { dmg: 4, kb: 0.8, stun: 34, hy: -76, ult: true });
        }
      } else if (F.lockConfirm) {
        F.vx = F.dir * 1.5;
        if (t === 22 || t === 28 || t === 34 || t === 40 || t === 46 || t === 54) {
          var is7 = t === 54;
          if (hitboxCheck(F, O, 122, -78, true)) {
            applyHit(w, F, O, { dmg: is7 ? 9.8 : 4.0, kb: is7 ? 9.4 : 1.0, lift: is7 ? 9.2 : 0.8, stun: 26, hy: -78, ult: true, big: is7 });
          }
        }
      } else { F.vx *= 0.78; if (t > 36) end = 36; }
    } else if (ult === 'fishSpin') {
      end = 66;
      if (t >= 10 && t <= 52) F.vx = F.dir * 4.4;
      else F.vx *= 0.75;
      if (t >= 12 && t <= 52 && (t - 12) % 7 === 0 && hitboxCheck(F, O, 152, -74, true, true)) {
        var fEnd = t >= 47;
        applyHit(w, F, O, { dmg: 5.2, kb: fEnd ? 9.4 : 2.8, lift: fEnd ? 7.8 : 2, stun: 24, hy: -74, ult: true, big: fEnd });
      }
    } else if (ult === 'moneyRain') {
      end = 60;
      if (t >= 10 && t <= 46 && (t - 10) % 4 === 0) {
        var mx = clamp(O.x + (Math.random() - 0.5) * 190, 40, cfg().STAGE - 40);
        spawnProj(w, { owner: F.slot, kind: 'money', x: mx, y: -310, vx: (Math.random() - 0.5) * 1.4, vy: 7.6, grav: 0.14, r: 24, dmg: 4.5, kb: 2.2, lift: 2.6, ult: true, max: 75 });
      }
    } else if (ult === 'roller') {
      end = 78;
      F.phase = (t >= 8 && t <= 66);
      if (t >= 8 && t <= 66) {
        var pass = Math.floor((t - 8) / 12);
        F.vx = ((pass % 2 === 0) ? F.dir : -F.dir) * 10.6;
        if ((t - 8) % 12 === 3 || (t - 8) % 12 === 7) {
          if (Math.abs(O.x - F.x) < 84 && Math.abs(O.y - F.y) < 84) {
            var lastPass = pass >= 4;
            applyHit(w, F, O, { dmg: 5.8, kb: lastPass ? 8.8 : 3.0, lift: lastPass ? 8.4 : 3, stun: 24, hy: -56, ult: true, big: lastPass });
          }
        }
      } else F.vx *= 0.72;
    } else if (ult === 'truck') {
      end = 56;
      if (t === 10) {
        var tx = F.dir === 1 ? Math.max(10, w.camX - 70) : Math.min(cfg().STAGE - 10, w.camX + 710);
        spawnProj(w, { owner: F.slot, kind: 'truck', x: tx, y: -58, vx: F.dir * 11.2, vy: 0, r: 62, dmg: 7.2, kb: 9.0, lift: 8.0, multiHit: 4, ult: true, max: 95 });
      }
    } else if (ult === 'aura') {
      end = 60;
      if (t === 12 || t === 24 || t === 36 || t === 48) {
        addFx(w, { type: 'ring', x: F.x, y: F.y - 74, r: 24, maxR: 225, color: '#ff70a6', t: 0, max: 16 });
        if (Math.abs(O.x - F.x) < 225 && Math.abs(O.y - F.y) < 135) {
          applyHit(w, F, O, { dmg: 7.2, kb: t === 48 ? 9.6 : 3.5, lift: t === 48 ? 8.2 : 2.5, stun: 24, hy: -74, ult: true, big: true });
        }
      }
    } else if (ult === 'feral') {
      // ĐỘC BẢN CHÓ CHI: Chó điên mất xích — lao cắn lốc xoáy 6 nhịp đảo chiều + hút 8 HP!
      end = 74;
      F.phase = true;
      if (t >= 6 && t <= 20 && !F.lockConfirm) {
        F.vx = F.dir * 10.2;
        if (hitboxCheck(F, O, 110, -74, true)) {
          F.lockConfirm = true; F.vx = 0;
          F.hp = Math.min(F.maxHp, F.hp + 8);
          addBanner(w, '+8 HP CUỒNG NỘ!', F.x, F.y - 135, '#ff595e', false);
          applyHit(w, F, O, { dmg: 4.0, kb: 0.6, stun: 38, hy: -74, ult: true });
        }
      } else if (F.lockConfirm) {
        if (t === 24 || t === 30 || t === 36 || t === 42 || t === 48 || t === 56) {
          var sideF = ((t / 6) % 2 === 0) ? -1 : 1;
          F.x = clamp(O.x + sideF * 58, cfg().CLAMP_MIN, cfg().CLAMP_MAX);
          faceOpponent(F, O);
          var finF = t === 56;
          addFx(w, { type: 'clawMark', x: O.x, y: O.y - 76, color: '#ff595e', dir: F.dir, t: 0, max: 14 });
          applyHit(w, F, O, { dmg: finF ? 9.5 : 4.2, kb: finF ? 9.6 : 0.8, lift: finF ? 9.2 : 1.8, stun: 28, hy: -76, ult: true, big: finF });
        }
      } else { F.vx *= 0.78; if (t > 36) end = 36; }
    } else if (ult === 'slapRush') {
      // ĐỘC BẢN GẤU TRÚC: Giậm đất động đất + 4 bàn tay khổng lồ vả nổ 2 bên má!
      end = 70;
      if (t === 10) {
        w.shake = 12; sfx().hitBig();
        addFx(w, { type: 'ring', x: F.x, y: -12, r: 22, maxR: 260, color: '#ffd21f', t: 0, max: 20 });
        if (Math.abs(O.x - F.x) < 260) {
          F.lockConfirm = true;
          applyHit(w, F, O, { dmg: 4.5, kb: 0.4, lift: 5.5, stun: 38, hy: -60, ult: true, big: true });
        }
      }
      if (t === 22 || t === 32 || t === 42 || t === 54) {
        var isFinalSlap = t === 54;
        var palmSide = (t === 22 || t === 42) ? 1 : -1;
        addFx(w, { type: 'giantPalm', x: O.x, y: O.y - 82, dir: palmSide, big: isFinalSlap, t: 0, max: 18 });
        if (Math.abs(O.x - F.x) < 300) {
          if (isFinalSlap) addBanner(w, 'TỈNH NGỦ CHƯA!', O.x, O.y - 148, '#ffd21f', true);
          applyHit(w, F, O, { dmg: isFinalSlap ? 11.5 : 5.8, kb: isFinalSlap ? 10.8 : 1.0, lift: isFinalSlap ? 9.0 : 2.2, stun: 28, hy: -82, ult: true, big: true });
        }
      }
    } else if (ult === 'knifeRush') {
      end = 68;
      if (t <= 16) {
        F.inv = Math.max(F.inv, 2); F.vx = 0;
        if (t === 8) addFx(w, { type: 'slashX', x: F.x + F.dir * 28, y: F.y - 78, color: '#48cae4', big: true, t: 0, max: 16 });
      } else if (t <= 52) {
        F.vx = F.dir * 7.4;
        if ((t === 20 || t === 27 || t === 34 || t === 41 || t === 48) && hitboxCheck(F, O, 128, -76, true)) {
          var kEnd = t === 48;
          applyHit(w, F, O, { dmg: 5.8, kb: kEnd ? 9.4 : 2.6, lift: kEnd ? 8.2 : 2, stun: 24, hy: -76, ult: true, big: kEnd });
        }
      } else F.vx *= 0.72;
    } else if (ult === 'riceRain') {
      end = 62;
      if (t >= 10 && t <= 46 && (t - 10) % 4 === 0) {
        var rx = clamp(F.x - F.dir * 90 + (Math.random() - 0.5) * 90, 30, cfg().STAGE - 30);
        spawnProj(w, { owner: F.slot, kind: 'rice', x: rx, y: -260 - Math.random() * 50, vx: F.dir * (4.6 + Math.random() * 3.8), vy: 4.6, grav: 0.25, r: 24, dmg: 4.6, kb: 3.5, lift: 3, ult: true, max: 90 });
      }
    } else if (ult === 'lolStorm') {
      end = 66;
      if (t >= 10 && t <= 46 && (t - 10) % 4 === 0) {
        sfx().shoot();
        spawnProj(w, { owner: F.slot, kind: 'lol', x: F.x + F.dir * 34, y: F.y - 74 + ((t % 3) - 1) * 20, vx: F.dir * 8.4, vy: 0, r: 19, dmg: 2.9, kb: 2.2, stun: 18, ult: true, max: 95 });
      }
      if (t === 52) {
        sfx().hitBig();
        spawnProj(w, { owner: F.slot, kind: 'lolBig', x: F.x + F.dir * 42, y: F.y - 80, vx: F.dir * 6.8, vy: 0, r: 44, dmg: 12.0, kb: 9.8, lift: 8.0, stun: 28, ult: true, max: 110 });
      }
    } else if (ult === 'scream') {
      end = 60;
      if (t >= 12 && t <= 44 && (t - 12) % 8 === 0 && hitboxCheck(F, O, 310, -80, true)) {
        var sEnd = t >= 44;
        applyHit(w, F, O, { dmg: 6.4, kb: sEnd ? 10 : 3.5, lift: sEnd ? 7.8 : 2, stun: 24, hy: -80, ult: true, big: true });
      }
    } else if (ult === 'lofiSwap') {
      end = 74; F.phase = true;
      if (t === 10) {
        addFx(w, { type: 'ring', x: F.x, y: F.y - 70, r: 18, maxR: 265, color: '#b48cff', t: 0, max: 24 });
        if (Math.abs(O.x - F.x) < 265) {
          applyHit(w, F, O, { dmg: 3, kb: 0.4, stun: 36, hy: -74, ult: true });
          F.lockConfirm = true;
        }
      }
      if (F.lockConfirm && (t === 22 || t === 34 || t === 46 || t === 58)) {
        var side = (t === 22 || t === 46) ? -1 : 1;
        F.x = clamp(O.x + side * 66, cfg().CLAMP_MIN, cfg().CLAMP_MAX);
        faceOpponent(F, O);
        var lEnd = t === 58;
        applyHit(w, F, O, { dmg: 6.8, kb: lEnd ? 9.5 : 1.2, lift: lEnd ? 8.8 : 1.5, stun: 26, hy: -74, ult: true, big: lEnd });
      }
    } else if (ult === 'camera') {
      end = 68;
      if (t === 8) addBanner(w, '3...', F.x, F.y - 138, '#fff8e4', false);
      if (t === 16) addBanner(w, '2...', F.x, F.y - 138, '#fff8e4', false);
      if (t === 24) addBanner(w, '1... CHỤP!', F.x, F.y - 138, '#ffd21f', true);
      if (t >= 26 && t <= 56 && (t - 26) % 5 === 0) {
        addFx(w, { type: 'cameraFrame', x: O.x, y: O.y - 78, t: 0, max: 14 });
        if ((O.x - F.x) * F.dir > -40 && Math.abs(O.x - F.x) < 360) {
          var cEnd = t >= 56;
          applyHit(w, F, O, { dmg: cEnd ? 8.8 : 3.9, kb: cEnd ? 9.2 : 1.2, lift: cEnd ? 8.2 : 1.5, stun: 24, hy: -78, ult: true, big: cEnd });
        }
      }
    } else if (ult === 'storm') {
      end = 64;
      if (t === 10) spawnProj(w, { owner: F.slot, kind: 'cloud', x: O.x, y: -235, vx: 0, vy: 0, track: true, r: 48, dmg: 19, kb: 6.5, lift: 8.8, ult: true, max: 58 });
    } else if (ult === 'qRain') {
      end = 62;
      if (t >= 10 && t <= 46 && (t - 10) % 6 === 0) {
        var qx = clamp(O.x + (Math.random() - 0.5) * 115, 40, cfg().STAGE - 40);
        spawnProj(w, { owner: F.slot, kind: 'qmark', x: qx, y: -280, vx: 0, vy: 7.4, grav: 0.16, r: 26, dmg: 4.9, kb: 2.5, lift: 3.4, ult: true, max: 75 });
      }
    } else if (ult === 'hornyJail') {
      end = 74;
      if (t === 10 && Math.abs(O.x - F.x) < 260) {
        F.lockConfirm = true;
        F.x = clamp(O.x - F.dir * 72, cfg().CLAMP_MIN, cfg().CLAMP_MAX);
        faceOpponent(F, O);
        applyHit(w, F, O, { dmg: 3.5, kb: 0.4, stun: 46, hy: -80, ult: true, jail: true, bonk: true });
      }
      if (F.lockConfirm && (t === 20 || t === 28 || t === 36 || t === 44 || t === 54)) {
        var bEnd = t === 54;
        applyHit(w, F, O, { dmg: bEnd ? 10 : 4.5, kb: bEnd ? 9.5 : 0.6, lift: bEnd ? 9.0 : 0, stun: 28, hy: -82, ult: true, big: bEnd, bonk: true });
      }
    } else if (ult === 'onsenWave') {
      end = 62;
      if (t === 10) {
        var ox = F.dir === 1 ? Math.max(10, w.camX - 70) : Math.min(cfg().STAGE - 10, w.camX + 710);
        spawnProj(w, { owner: F.slot, kind: 'onsen', x: ox, y: -62, vx: F.dir * 9.8, vy: 0, r: 64, dmg: 7.2, kb: 8.6, lift: 7.6, multiHit: 4, ult: true, max: 105 });
        F.hp = Math.min(F.maxHp, F.hp + 10);
        addBanner(w, '+10 HP · SUỐI NƯỚC NÓNG!', F.x, F.y - 134, '#72efdd', false);
        addFx(w, { type: 'healSpark', x: F.x, y: F.y - 90, t: 0, max: 24 });
      }
    } else if (ult === 'crowBoom') {
      end = 66;
      if (t === 12 || t === 24 || t === 36 || t === 48) {
        addBanner(w, t === 48 ? 'Ò Ó OOO!!!' : 'Ò Ó O!', F.x + F.dir * 60, F.y - 142, '#ffd21f', true);
        addFx(w, { type: 'ring', x: F.x, y: F.y - 84, r: 24, maxR: 350, color: '#ffd21f', t: 0, max: 18 });
        if ((O.x - F.x) * F.dir > -60 && Math.abs(O.x - F.x) < 365) {
          applyHit(w, F, O, { dmg: 7.0, kb: t === 48 ? 10.5 : 3.2, lift: t === 48 ? 8.5 : 2.5, stun: 24, hy: -82, ult: true, big: true });
        }
      }
    }

    if (t >= end) {
      F.st = F.y < 0 ? 'jump' : 'idle';
      F.mv = null; F.t = 0; F.phase = false; F.armorOn = false;
      if (F.y === 0) faceOpponent(F, O);
    }
  }

  function stepFighter(w, F, O, rawIn) {
    var C = cfg();
    var inp = parseInput(F, O, rawIn);

    if (F.inv > 0) F.inv--;
    if (F.flash > 0) F.flash--;
    if (F.boxHead > 0) F.boxHead--;
    if (F.jailT > 0) F.jailT--;
    if (F.comboShow > 0) F.comboShow--;
    if (F.buffT > 0) F.buffT--;
    if (F.healCd > 0) F.healCd--;
    if (F.trailHp > F.hp) F.trailHp = Math.max(F.hp, F.trailHp - 0.45);
    else F.trailHp = F.hp;

    // Nội tại Capybara: đứng yên / đi bộ tự hồi từ từ +1.2 HP/giây
    if (F.char.passive === 'zenRegen' && (F.st === 'idle' || F.st === 'walk') && F.hp < F.maxHp && w.phase === 'fight') {
      F.hp = Math.min(F.maxHp, F.hp + 0.02);
      if (w.frame % 42 === 0) addFx(w, { type: 'healSpark', x: F.x + (Math.random() - 0.5) * 32, y: F.y - 94, t: 0, max: 18 });
    }

    // Hiệu ứng rút máu theo giây (Chảy máu Vịt Mài Dao / Cay Bỏng Thỏ Hồng)
    if (F.dot && w.phase === 'fight' && F.st !== 'ko') {
      F.dot.timer--;
      if (F.dot.timer <= 0) {
        F.dot.ticks--;
        F.dot.timer = F.dot.kind === 'bleed' ? 36 : 42;
        if (F.hp > 1) {
          F.hp = Math.max(1, F.hp - F.dot.dmg);
          F.flash = 4;
          addFx(w, {
            type: 'pixelSpark', x: F.x + (Math.random() - 0.5) * 26, y: F.y - 78,
            vx: (Math.random() - 0.5) * 2, vy: -2.4, sz: 6,
            color: F.dot.kind === 'bleed' ? '#ff3b5c' : '#ff70a6', t: 0, max: 16
          });
        }
        if (F.dot.ticks <= 0) F.dot = null;
      }
    }

    for (var ti = F.trails.length - 1; ti >= 0; ti--) {
      F.trails[ti].life--;
      if (F.trails[ti].life <= 0) F.trails.splice(ti, 1);
    }
    for (var li = F.inputLog.length - 1; li >= 0; li--) {
      F.inputLog[li].t++;
      if (F.inputLog[li].t > 120) F.inputLog.splice(li, 1);
    }

    F.t++;

    if (F.st === 'ko') {
      F.vy += C.GRAVITY; F.x += F.vx; F.y += F.vy;
      if (F.y >= 0) { F.y = 0; F.vy = 0; F.vx *= 0.72; }
      F.x = clamp(F.x, C.CLAMP_MIN, C.CLAMP_MAX);
      return;
    }

    if (F.st === 'hit') {
      F.vy += C.GRAVITY; F.x += F.vx; F.y += F.vy;
      F.vx *= (F.y < 0 ? 0.96 : 0.82);
      if (F.y >= 0) {
        F.y = 0;
        if (F.vy > 4.2 && F.jug > 0) {
          F.vy = 0; F.st = 'down'; F.t = 0; F.jug = 0; F.combo = 0;
          addFx(w, { type: 'dust', x: F.x, y: 0, t: 0, max: 14 });
        } else {
          F.vy = 0;
          if (F.t >= F.stun) { F.st = 'idle'; F.t = 0; F.jug = 0; F.combo = 0; faceOpponent(F, O); }
        }
      }
      F.x = clamp(F.x, C.CLAMP_MIN, C.CLAMP_MAX);
      return;
    }

    if (F.st === 'down') {
      F.vx *= 0.75;
      F.x = clamp(F.x + F.vx, C.CLAMP_MIN, C.CLAMP_MAX);
      if (F.t >= C.KNOCKDOWN_FRAMES) { F.st = 'idle'; F.t = 0; F.inv = C.WAKEUP_INV; faceOpponent(F, O); }
      return;
    }

    if (F.st === 'block') {
      F.vx *= 0.78;
      F.x = clamp(F.x + F.vx, C.CLAMP_MIN, C.CLAMP_MAX);
      if (F.t >= F.stun) { F.st = inp.down ? 'crouch' : 'idle'; F.t = 0; faceOpponent(F, O); }
      return;
    }

    if (F.st === 'dashF' || F.st === 'dashB') {
      if (F.t % 3 === 0) recordTrail(F, F.st === 'dashB' ? '#9fd0ff' : F.char.fxColor);
      F.x = clamp(F.x + F.vx, C.CLAMP_MIN, C.CLAMP_MAX);
      if (F.st === 'dashF') {
        var actDuringDash = popAct(F, function (k) { return k === 'k' || k === 'fk' || k === 'p' || k === 'sp' || k === 'sp2' || k === 'ult'; });
        if (actDuringDash === 'ult' && F.rage >= C.RAGE_MAX) { startMove(w, F, 'ult', O); return; }
        if (actDuringDash === 'sp2') { startMove(w, F, 'sp2', O); return; }
        if (actDuringDash === 'sp') { startMove(w, F, 'sp', O); return; }
        if (actDuringDash === 'k' || actDuringDash === 'fk') { startMove(w, F, 'fk', O); return; }
        if (actDuringDash === 'p') { startMove(w, F, 'p1', O); return; }
      }
      if (F.t >= C.DASH_FRAMES) { F.st = 'idle'; F.t = 0; F.vx = 0; faceOpponent(F, O); }
      return;
    }

    if (F.st === 'atk') {
      if (F.mv === 'sp') {
        stepSpecial(w, F, O);
      } else if (F.mv === 'sp2') {
        stepSpecial2(w, F, O);
      } else if (F.mv === 'ult') {
        stepUltimate(w, F, O);
      } else {
        var m = getMoveData(F, F.mv);
        F.armorOn = !!(m.armor && F.t >= 2 && F.t <= m.a1);
        if (F.mv === 'fk') {
          if (F.t % 3 === 0) recordTrail(F, F.char.fxColor);
          F.vy += C.GRAVITY * 0.75; F.x += F.vx; F.y += F.vy;
          if (F.y >= 0) {
            F.y = 0; F.vy = 0; F.vx *= 0.6;
            if (F.t > 12) F.t = Math.max(F.t, m.end - (F.did ? 4 : 14));
          }
        } else if (m.air) {
          if (m.dive && F.t % 2 === 0) recordTrail(F, F.char.fxColor);
          if (!m.dive) F.vy += C.GRAVITY;
          F.x += F.vx; F.y += F.vy;
          if (F.y >= 0) {
            F.y = 0; F.vy = 0; F.vx = 0; F.st = 'idle'; F.mv = null; F.t = 0;
            F.airJumps = F.maxAirJumps;
            faceOpponent(F, O);
            addFx(w, { type: 'dust', x: F.x, y: 0, t: 0, max: 10 });
            return;
          }
        } else {
          F.vx *= (F.t <= m.a0 ? 0.88 : 0.74);
          F.x += F.vx;
        }

        if (F.t >= m.a0 && F.t <= m.a1 && !F.hitDone) {
          if (hitboxCheck(F, O, m.rx, m.hy, m.tall, false)) {
            F.hitDone = true;
            applyHit(w, F, O, m);
          }
        }

        // Hit-confirm chain, Jump-Cancel & Cancel sang SP1 / SP2 / Ult
        if (F.did && F.t >= m.a0 + 2) {
          if (m.jumpCancel && F.jumpBuf > 0) {
            F.jumpBuf = 0; F.st = 'jump'; F.mv = null; F.t = 0; F.armorOn = false;
            var jMult = F.char.passive === 'frogBounce' ? 1.18 : 1;
            F.vy = C.JUMP_VY * jMult; F.vx = F.dir * C.JUMP_VX; F.y = -2;
            sfx().jump();
            addFx(w, { type: 'dust', x: F.x, y: 0, t: 0, max: 10 });
            return;
          }
          var cancelAct = popAct(F, function (kind) {
            if (kind === 'ult' && F.rage >= C.RAGE_MAX) return true;
            if ((kind === 'sp' || kind === 'sp2') && !m.air) return true;
            if (m.next && m.next[kind]) return true;
            return false;
          });
          if (cancelAct === 'ult') { startMove(w, F, 'ult', O); return; }
          if (cancelAct === 'sp2') { startMove(w, F, 'sp2', O); return; }
          if (cancelAct === 'sp') { startMove(w, F, 'sp', O); return; }
          if (cancelAct && m.next && m.next[cancelAct]) {
            startMove(w, F, m.next[cancelAct], O);
            return;
          }
        }

        if (F.t >= m.end) {
          F.st = F.y < 0 ? 'jump' : 'idle';
          F.mv = null; F.t = 0; F.armorOn = false;
          if (F.y === 0) faceOpponent(F, O);
        }
      }

      if (F.y < 0 && F.mv !== 'fk' && !(F.mv && C.MOVES[F.mv] && C.MOVES[F.mv].air)) {
        F.vy += C.GRAVITY; F.y += F.vy;
        if (F.y >= 0) { F.y = 0; F.vy = 0; F.airJumps = F.maxAirJumps; }
      }
      if (F.mv === 'sp' || F.mv === 'sp2' || F.mv === 'ult') F.x += F.vx;
      F.x = clamp(F.x, C.CLAMP_MIN, C.CLAMP_MAX);
      return;
    }

    if (F.y === 0) {
      faceOpponent(F, O);
      F.airJumps = F.maxAirJumps;
    }

    if (F.y < 0 || F.st === 'jump') {
      // Nhảy 2 lần trên không cho Thỏ Vàng & Gà Trống!
      if (F.jumpBuf > 0 && F.airJumps > 0 && F.t > 5) {
        F.jumpBuf = 0;
        F.airJumps--;
        F.vy = C.JUMP_VY * 0.92;
        F.vx = inp.fwd ? F.dir * (C.JUMP_VX * 1.15) : (inp.back ? -F.dir * C.JUMP_VX : F.vx * 0.8);
        sfx().jump();
        addFx(w, { type: 'ring', x: F.x, y: F.y - 8, r: 10, maxR: 48, color: F.char.fxColor, t: 0, max: 14 });
        addBanner(w, 'NHẢY 2!', F.x, F.y - 110, F.char.fxColor, false);
      }
      var airAct = popAct(F, function (k) { return k === 'p' || k === 'k'; });
      if (airAct === 'p') { startMove(w, F, 'jp', O); return; }
      if (airAct === 'k') { startMove(w, F, 'jk', O); return; }
      F.vy += C.GRAVITY; F.x += F.vx; F.y += F.vy;
      if (F.y >= 0) {
        F.y = 0; F.vy = 0; F.vx = 0; F.st = 'idle'; F.t = 0;
        F.airJumps = F.maxAirJumps;
        faceOpponent(F, O);
        addFx(w, { type: 'dust', x: F.x, y: 0, t: 0, max: 10 });
      }
      F.x = clamp(F.x, C.CLAMP_MIN, C.CLAMP_MAX);
      return;
    }

    var act = popAct(F);
    if (act === 'ult' && F.rage >= C.RAGE_MAX) { startMove(w, F, 'ult', O); return; }
    if (act === 'sp2') { startMove(w, F, 'sp2', O); return; }
    if (act === 'sp') { startMove(w, F, 'sp', O); return; }
    if (act === 'fk') { startMove(w, F, 'fk', O); return; }
    if (act === 'p') { startMove(w, F, inp.down ? 'up' : 'p1', O); return; }
    if (act === 'k') { startMove(w, F, inp.down ? 'sw' : 'k1', O); return; }

    var dashSpdMult = F.char.passive === 'tinyEvade' ? 1.2 : 1;
    if (inp.dashCmd === 1) {
      F.st = 'dashF'; F.t = 0; F.vx = F.dir * C.DASH_FWD_VX * dashSpdMult;
      sfx().dash(); addFx(w, { type: 'dust', x: F.x, y: 0, t: 0, max: 12 });
      return;
    }
    if (inp.dashCmd === -1) {
      var isChill = F.char.passive === 'chillFlow';
      F.st = 'dashB'; F.t = 0; F.vx = -F.dir * Math.abs(C.DASH_BACK_VX) * dashSpdMult;
      F.inv = isChill ? C.BACKDASH_INV * 2 : C.BACKDASH_INV;
      if (isChill && F.healCd <= 0 && F.hp < F.maxHp) {
        F.hp = Math.min(F.maxHp, F.hp + 2);
        F.healCd = 150;
        addBanner(w, '+2 HP CHILL', F.x, F.y - 118, '#b48cff', false);
      }
      sfx().dash(); addFx(w, { type: 'dust', x: F.x, y: 0, t: 0, max: 12 });
      return;
    }

    if (F.jumpBuf > 0) {
      F.jumpBuf = 0; F.st = 'jump'; F.t = 0;
      var jumpMult = F.char.passive === 'frogBounce' ? 1.18 : 1;
      F.vy = C.JUMP_VY * jumpMult;
      F.vx = inp.fwd ? F.dir * C.JUMP_VX : (inp.back ? -F.dir * C.JUMP_VX : 0);
      F.y = -1;
      sfx().jump(); addFx(w, { type: 'dust', x: F.x, y: 0, t: 0, max: 10 });
      return;
    }

    var spdMult = (F.char.passive === 'under30Boost' && F.hp <= F.maxHp * 0.35) ? 1.2 : 1;
    if (inp.down) { F.st = 'crouch'; F.vx = 0; }
    else if (inp.fwd) { F.st = 'walk'; F.vx = F.dir * F.char.spd * spdMult; F.x = clamp(F.x + F.vx, C.CLAMP_MIN, C.CLAMP_MAX); }
    else if (inp.back) { F.st = 'walk'; F.vx = -F.dir * F.char.backSpd * spdMult; F.x = clamp(F.x + F.vx, C.CLAMP_MIN, C.CLAMP_MAX); }
    else { F.st = 'idle'; F.vx = 0; }
  }

  function stepProjectiles(w) {
    var C = cfg();
    for (var i = w.projs.length - 1; i >= 0; i--) {
      var a = w.projs[i];
      if (!a || a.ult || a.geyser || a.trap) continue;
      for (var j = i - 1; j >= 0; j--) {
        var b = w.projs[j];
        if (!b || b.ult || b.geyser || b.trap || a.owner === b.owner) continue;
        if (Math.abs(a.x - b.x) < 28 && Math.abs(a.y - b.y) < 42) {
          addFx(w, { type: 'spark', x: (a.x + b.x) * 0.5, y: (a.y + b.y) * 0.5, t: 0, max: 12 });
          sfx().block();
          w.projs.splice(i, 1); w.projs.splice(j, 1); i--; break;
        }
      }
    }

    for (var k = w.projs.length - 1; k >= 0; k--) {
      var p = w.projs[k];
      p.t++;
      var A = w.f[p.owner], D = w.f[1 - p.owner];

      if (p.track) {
        p.x += (D.x - p.x) * 0.14;
        if ((p.t === 14 || p.t === 24 || p.t === 34) && Math.abs(D.x - p.x) < 66) {
          applyHit(w, A, D, { dmg: 3.5, kb: 1, stun: 18, hy: -74, ult: true });
        }
        if (p.t === 44) {
          p.strike = true; sfx().hitBig(); w.shake = 13;
          if (Math.abs(D.x - p.x) < 86) applyHit(w, A, D, { dmg: 19, kb: 6.5, lift: 9.2, stun: 28, hy: -74, ult: true, big: true });
        }
        if (p.t >= p.max) w.projs.splice(k, 1);
        continue;
      }

      // Cột suối nước nóng của Capybara (cảnh báo 10f rồi phun cột nước cao 190px!)
      if (p.geyser) {
        if (p.t === 12) { sfx().hitBig(); w.shake = 7; }
        if (p.t >= 12 && p.t <= 26 && !p.hitIds[0]) {
          if (Math.abs(D.x - p.x) < p.r + 24 && D.y > -200) {
            p.hitIds[0] = true;
            applyHit(w, A, D, { dmg: p.dmg, kb: p.kb, lift: p.lift, stun: p.stun, hy: -78, sp: true, big: true });
          }
        }
        if (p.t >= p.max) w.projs.splice(k, 1);
        continue;
      }

      if (p.accel) p.vx += p.accel;
      if (p.boomerang && p.t === 22) { p.vx = -p.vx; p.hitIds = {}; }
      if (p.wave) { p.y = p.baseY + Math.sin(p.t * 0.24) * 24; p.r = Math.min(36, 18 + p.t * 0.22); }
      if (p.grav) p.vy += p.grav;
      p.x += p.vx; p.y += p.vy;

      if (p.trap) {
        if (p.y >= -20) { p.y = -20; p.vy = 0; p.vx *= 0.8; }
      } else if (p.y >= -10 && p.bounce > 0) {
        p.y = -10; p.vy = -Math.abs(p.vy) * 0.72; p.bounce--;
      } else if (p.y >= 2 && p.grav > 0 && p.bounce === 0) {
        addFx(w, { type: 'dust', x: p.x, y: 0, t: 0, max: 12 });
        if (p.kind === 'egg') {
          sfx().hitBig();
          addFx(w, { type: 'sparkBig', x: p.x, y: -20, color: '#ffd21f', t: 0, max: 16 });
          if (Math.abs(D.x - p.x) < 78 && D.y > -90) {
            applyHit(w, A, D, { dmg: p.dmg, kb: p.kb, lift: p.lift, stun: p.stun, hy: -34, sp: true, big: true });
          }
        }
        w.projs.splice(k, 1); continue;
      }

      var bodyH = D.st === 'crouch' ? C.BODY_H_CROUCH : C.BODY_H_STAND;
      var dy = Math.abs(p.y - (D.y - bodyH * 0.5));
      var dx = Math.abs(p.x - D.x);
      var hitKey = p.multiHit ? Math.floor(p.t / 7) : 0;
      if (dx < p.r + 26 && dy < p.r + bodyH * 0.5 && !p.hitIds[hitKey]) {
        p.hitIds[hitKey] = true;
        if (p.drainRage) {
          var dr = Math.min(D.rage, p.drainRage);
          D.rage -= dr;
          A.rage = Math.min(C.RAGE_MAX, A.rage + dr * 0.5);
        }
        applyHit(w, A, D, {
          dmg: p.dmg, kb: p.kb, lift: p.lift, stun: p.stun, lv: p.lv,
          hy: p.y - D.y, sp: true, ult: p.ult, big: p.ult || p.r >= 26 || p.trap,
          boxTrap: p.boxTrap, bleed: p.bleed, pushDir: p.vx !== 0 ? (p.vx > 0 ? 1 : -1) : (D.x >= p.x ? 1 : -1)
        });
        if (p.trap || p.kind === 'egg') {
          addFx(w, { type: 'sparkBig', x: p.x, y: p.y, color: A.char.fxColor, t: 0, max: 16 });
        }
        if (!p.multiHit && !p.boomerang && p.kind !== 'runner') { w.projs.splice(k, 1); continue; }
      }
      if (p.t >= p.max || p.x < -120 || p.x > C.STAGE + 120) w.projs.splice(k, 1);
    }
  }

  function resolveSeparation(w) {
    var C = cfg();
    var a = w.f[0], b = w.f[1];
    if (a.st === 'ko' || b.st === 'ko' || a.st === 'down' || b.st === 'down' || a.phase || b.phase) return;
    if (Math.abs(a.y - b.y) > 82) return;

    var dx = b.x - a.x;
    var dist = Math.abs(dx);
    if (dist < C.MIN_SEP) {
      var push = (C.MIN_SEP - dist) * 0.5;
      var sign = dx === 0 ? (a.dir || 1) : (dx > 0 ? 1 : -1);
      a.x = clamp(a.x - sign * push, C.CLAMP_MIN, C.CLAMP_MAX);
      b.x = clamp(b.x + sign * push, C.CLAMP_MIN, C.CLAMP_MAX);
    }

    var maxSpan = Math.min(C.VIEW_W - 80, 560);
    if (Math.abs(b.x - a.x) > maxSpan) {
      var mid = (a.x + b.x) * 0.5;
      var sgn = b.x >= a.x ? 1 : -1;
      a.x = clamp(mid - sgn * maxSpan * 0.5, C.CLAMP_MIN, C.CLAMP_MAX);
      b.x = clamp(mid + sgn * maxSpan * 0.5, C.CLAMP_MIN, C.CLAMP_MAX);
    }
  }

  function updateCamera(w) {
    var C = cfg();
    var mid = (w.f[0].x + w.f[1].x) * 0.5;
    var target = clamp(mid - C.VIEW_W * 0.5, 0, C.STAGE - C.VIEW_W);
    w.camX += (target - w.camX) * 0.16;
  }

  function computeAI(w, slot) {
    var out = { l: false, r: false, u: false, d: false, p: false, k: false, x: false, sp: false, sp2: false };
    var F = w.f[slot], O = w.f[1 - slot], C = cfg();

    if (w.mode === 'train' && slot === 1) {
      if (w.trainGuard) { if (F.dir === 1) out.l = true; else out.r = true; }
      return out;
    }

    var lvCfg = C.AI_LEVELS[clamp(w.diff, 0, 2)];
    var ai = w.ai[slot];
    var dist = Math.abs(O.x - F.x);
    var toO = O.x >= F.x ? 1 : -1;

    if (ai.holdBack > 0) {
      ai.holdBack--;
      if (toO === 1) out.l = true; else out.r = true;
      if (ai.holdDown > 0) { ai.holdDown--; out.d = true; }
      return out;
    }

    var incomingProj = w.projs.some(function (p) { return p.owner !== slot && Math.abs(p.x - F.x) < 125; });
    if ((O.st === 'atk' && dist < 140) || incomingProj) {
      if (Math.random() < lvCfg.guard * 0.18) {
        ai.holdBack = 14 + Math.floor(Math.random() * 10);
        if (O.mv === 'sw') ai.holdDown = ai.holdBack;
        return out;
      }
    }

    if (F.st === 'atk' && F.did && Math.random() < lvCfg.aggro) {
      if (F.rage >= C.RAGE_MAX && Math.random() < lvCfg.ultRate) { out.x = true; return out; }
      if (F.mv === 'p1' || F.mv === 'p2') {
        var cRoll = Math.random();
        if (cRoll < 0.55) out.p = true;
        else if (cRoll < 0.80) out.k = true;
        else if (cRoll < 0.90) out.sp = true;
        else out.sp2 = true;
        return out;
      }
      if (F.mv === 'k1' || F.mv === 'k2') { if (Math.random() < 0.65) out.k = true; else out.sp2 = true; return out; }
    }

    if (ai.cd > 0) {
      ai.cd--;
      if (dist > 105) { if (toO === 1) out.r = true; else out.l = true; }
      return out;
    }

    ai.cd = Math.max(3, Math.floor(lvCfg.react * (0.6 + Math.random() * 0.8)));

    if (F.rage >= C.RAGE_MAX && dist < 300 && Math.random() < lvCfg.ultRate) { out.x = true; return out; }

    if (dist > 148) {
      if (Math.random() < lvCfg.spRate) {
        if (Math.random() < 0.52) out.sp = true; else out.sp2 = true;
      } else if (Math.random() < 0.15) {
        out.u = true; if (toO === 1) out.r = true; else out.l = true;
      } else {
        if (toO === 1) out.r = true; else out.l = true;
      }
      return out;
    }

    if (Math.random() < lvCfg.aggro) {
      var r = Math.random();
      if (r < 0.28) out.p = true;
      else if (r < 0.48) out.k = true;
      else if (r < 0.62) { out.d = true; out.k = true; }
      else if (r < 0.74) { out.d = true; out.p = true; }
      else if (r < 0.87) out.sp = true;
      else out.sp2 = true;
    } else {
      ai.holdBack = 12;
    }
    return out;
  }

  function step(w, in0, in1) {
    w.frame++;
    if (w.shake > 0) w.shake = Math.max(0, w.shake - 0.9);

    for (var i = w.fx.length - 1; i >= 0; i--) {
      var fx = w.fx[i];
      fx.t++;
      if (fx.vx) fx.x += fx.vx;
      if (fx.vy) {
        fx.y += fx.vy;
        if (fx.type === 'sweat' || fx.type === 'waterDrop' || fx.type === 'koStar') fx.vy += 0.22;
        if (fx.type === 'feather') { fx.vy += 0.06; fx.vx *= 0.96; fx.rot += 0.12; }
      }
      if (fx.type === 'healSpark') fx.y -= 1.0;
      if (fx.t >= fx.max) w.fx.splice(i, 1);
    }
    for (var b = w.banners.length - 1; b >= 0; b--) {
      w.banners[b].t++;
      w.banners[b].y -= 0.45;
      if (w.banners[b].t >= w.banners[b].max) w.banners.splice(b, 1);
    }

    if (w.phase === 'vs') {
      w.phaseT--;
      if (w.phaseT <= 0) { w.phase = 'intro'; w.phaseT = 52; sfx().roundStart(); }
      return;
    }
    if (w.phase === 'intro') {
      w.phaseT--; updateCamera(w);
      if (w.phaseT <= 0) w.phase = 'fight';
      return;
    }

    if (w.dark > 0) {
      w.dark--;
      if (w.dark > 20) return;
    }
    if (w.stop > 0) { w.stop--; return; }

    if (w.phase === 'ko') {
      w.phaseT--;
      if (w.frame % 2 === 0) {
        stepFighter(w, w.f[0], w.f[1], {});
        stepFighter(w, w.f[1], w.f[0], {});
      }
      updateCamera(w);
      if (w.phaseT <= 0) finishRound(w);
      return;
    }
    if (w.phase === 'over') return;

    if (w.mode === 'train') {
      var dummy = w.f[1];
      if (dummy.st === 'idle' && dummy.hp < dummy.maxHp && dummy.comboShow <= 0) {
        dummy.hp = Math.min(dummy.maxHp, dummy.hp + 1.8);
      }
    }

    if (w.timerFrames > 0) {
      w.timerFrames--;
      if (w.timerFrames === 0) {
        var r0 = w.f[0].hp / w.f[0].maxHp;
        var r1 = w.f[1].hp / w.f[1].maxHp;
        w.roundWinner = r0 >= r1 ? 0 : 1;
        w.phase = 'ko'; w.phaseT = 65;
        addBanner(w, 'HẾT GIỜ!', 320 + w.camX, -185, '#ffd21f', true);
        sfx().ko();
        return;
      }
    }

    var p1In = in1 || computeAI(w, 1);
    stepFighter(w, w.f[0], w.f[1], in0 || {});
    stepFighter(w, w.f[1], w.f[0], p1In);
    resolveSeparation(w);
    stepProjectiles(w);
    updateCamera(w);
  }

  function finishRound(w) {
    var C = cfg();
    if (w.mode === 'boss') {
      if (w.roundWinner === 0) { w.bossStreak++; w.winner = 0; w.phase = 'bossNext'; }
      else { w.winner = 1; w.phase = 'over'; }
      return;
    }
    if (w.roundWinner === 0 || w.roundWinner === 1) w.wins[w.roundWinner]++;
    if (w.wins[0] >= C.ROUNDS_TO_WIN || w.wins[1] >= C.ROUNDS_TO_WIN) {
      w.winner = w.wins[0] >= C.ROUNDS_TO_WIN ? 0 : 1;
      w.f[w.winner].st = 'win';
      w.phase = 'over';
      sfx().victory();
    } else {
      var next = createWorld({
        mode: w.mode, arena: w.arena, diff: w.diff,
        c0: w.f[0].id, c1: w.f[1].id,
        n0: w.f[0].owner, n1: w.f[1].owner,
        round: w.round + 1, wins: w.wins,
        rage0: w.f[0].rage, rage1: w.f[1].rage, skipVs: true
      });
      Object.assign(w, next);
    }
  }

  return {
    createWorld: createWorld,
    step: step,
    bossStats: bossStats,
    getMoveData: getMoveData
  };
})();
