/* ============================================================================
 * engine.js — BỘ MÁY CHIẾN ĐẤU ĐỐI KHÁNG 60FPS NÂNG CẤP (22 VÕ SĨ MEME)
 *
 * Nâng cấp lớn:
 * - Bộ nhận lệnh lịch sử hướng 32-frame (dirHist): nhận chuẩn xác ↓→J, ↓↘→J,
 *   vuốt trái->phải ←→J, đá bay →→K, lướt →→ / ←← và phím tắt H / nút SP.
 * - Bước đà lướt tới (step) khi ra đòn thường giúp nối combo J-J-J, J-J-K, K-K
 *   dính cực mượt không bao giờ bị hụt tầm!
 * - Jump-Cancel sau đòn hất tung (J-J-J hoặc ↓+J) để nhảy lên bồi combo không trung.
 * - Bóng mờ tốc độ (afterimage trails) + hiệu ứng comic (tia đỏ, hạt vuông vàng, giọt mồ hôi).
 * - Đầy đủ 22 Chiêu riêng + 22 Tuyệt chiêu (gồm 3 meme Việt Nam mới).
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
      phase: false,
      lockConfirm: false,
      flash: 0,
      trails: [],
      // Bộ nhớ lệnh hướng & nút đánh
      prev: { l: false, r: false, u: false, d: false, p: false, k: false, x: false, sp: false },
      dirHist: [],   // 32 frame gần nhất: { d, f, b, u }
      inputLog: [],  // 8 ký hiệu gần nhất để hiện ở Tập Combo
      actBuf: [],
      jumpBuf: 0,
      tapDir: 0,
      tapTimer: 0,
      fkReady: 0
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
    if (w.fx.length > 130) w.fx.shift();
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

  function getMoveData(F, mvName) {
    var C = cfg();
    var base = C.MOVES[mvName];
    if (!base) return null;
    var m = Object.assign({}, base);
    if (F.char.q && !m.air && !m.sp && mvName !== 'slap') {
      var q = F.char.q;
      m.a0 = Math.max(2, m.a0 - q.f);
      m.a1 = Math.max(m.a0 + 2, m.a1 - q.f);
      m.end = Math.max(m.a1 + 4, m.end - q.f * 3);
      m.rx = Math.round(m.rx * q.rx);
      m.dmg = m.dmg * q.dmg;
    }
    return m;
  }

  // Kiểm tra tổ hợp ↓→ (kể cả giữ chéo ↘) hoặc vuốt nhanh ←→ trong 28 frame gần nhất!
  function hasSpecialMotion(F) {
    var h = F.dirHist;
    var n = h.length;
    if (n < 2) return false;
    var win = Math.min(n, cfg().WIN_QCF);
    var start = n - win;

    // 1. QCF chuẩn: thấy `d` (↓), rồi cùng lúc hoặc sau đó thấy `f` (↘ hoặc →)
    var sawDown = -1;
    for (var i = start; i < n; i++) {
      if (h[i].d) { sawDown = i; break; }
    }
    if (sawDown >= 0) {
      for (var j = sawDown; j < n; j++) {
        if (h[j].f) return true;
      }
    }

    // 2. Vuốt lùi -> tới (← → J) trong 20 frame gần nhất — cực hợp đánh kiểu vuốt trái-phải!
    var startBF = Math.max(0, n - 20);
    var sawBack = -1;
    for (var b = startBF; b < n; b++) {
      if (h[b].b) { sawBack = b; break; }
    }
    if (sawBack >= 0) {
      for (var f = sawBack + 1; f < n; f++) {
        if (h[f].f) return true;
      }
    }
    return false;
  }

  function parseInput(F, raw) {
    var C = cfg();
    var edge = {
      l: raw.l && !F.prev.l,
      r: raw.r && !F.prev.r,
      u: raw.u && !F.prev.u,
      d: raw.d && !F.prev.d,
      p: raw.p && !F.prev.p,
      k: raw.k && !F.prev.k,
      x: raw.x && !F.prev.x,
      sp: raw.sp && !F.prev.sp
    };

    var fwd = F.dir === 1 ? !!raw.r : !!raw.l;
    var back = F.dir === 1 ? !!raw.l : !!raw.r;
    var fwdEdge = F.dir === 1 ? edge.r : edge.l;
    var backEdge = F.dir === 1 ? edge.l : edge.r;

    // Ghi lịch sử hướng 32 frame
    F.dirHist.push({ d: !!raw.d, f: fwd, b: back, u: !!raw.u });
    if (F.dirHist.length > 32) F.dirHist.shift();

    // Ghi log hiển thị nút bấm (Tập combo)
    if (edge.d && fwd) logInput(F, '↘');
    else if (edge.d) logInput(F, '↓');
    else if (fwdEdge && raw.d) logInput(F, '↘');
    else if (fwdEdge) logInput(F, '→');
    else if (backEdge) logInput(F, '←');
    else if (edge.u) logInput(F, '↑');

    // Nhận lệnh lướt 2 lần (→→ / ←←) & mở cửa sổ Đá bay (→→K)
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

    // Buffer nút đánh (16 frame, lưu tối đa 4 lệnh)
    for (var i = F.actBuf.length - 1; i >= 0; i--) {
      F.actBuf[i].ttl--;
      if (F.actBuf[i].ttl <= 0) F.actBuf.splice(i, 1);
    }
    function pushAct(kind) {
      if (F.actBuf.length >= 4) F.actBuf.shift();
      F.actBuf.push({ kind: kind, ttl: C.BUF_ACTION });
    }

    // Xử lý nút Tuyệt chiêu (L hoặc J+K lúc đầy Nộ)
    if ((edge.x || ((edge.p && raw.k) || (edge.k && raw.p))) && F.rage >= C.RAGE_MAX) {
      pushAct('ult');
      logInput(F, 'L');
    } else if (edge.sp) {
      pushAct('sp');
      logInput(F, 'SP');
    } else {
      if (edge.p) {
        if (hasSpecialMotion(F) && F.y === 0) {
          pushAct('sp');
          F.dirHist = [];
          logInput(F, 'SP!');
        } else {
          pushAct('p');
          logInput(F, 'J');
        }
      }
      if (edge.k) {
        if ((F.fkReady > 0 || F.st === 'dashF') && F.y === 0) {
          pushAct('fk');
          F.fkReady = 0;
          logInput(F, '→→K');
        } else if (hasSpecialMotion(F) && F.y === 0 && !raw.d) {
          // Hỗ trợ thêm ↓→K nếu người chơi nhỡ bấm đá sau khi vuốt!
          pushAct('sp');
          F.dirHist = [];
          logInput(F, 'SP!');
        } else {
          pushAct('k');
          logInput(F, 'K');
        }
      }
    }

    F.prev = { l: !!raw.l, r: !!raw.r, u: !!raw.u, d: !!raw.d, p: !!raw.p, k: !!raw.k, x: !!raw.x, sp: !!raw.sp };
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
    F.trails.push({ x: F.x, y: F.y, dir: F.dir, st: F.st, mv: F.mv, t: F.t, life: 9, color: color || '#ffd21f' });
  }

  function startMove(w, F, mvName) {
    F.st = 'atk';
    F.mv = mvName;
    F.t = 0;
    F.did = false;
    F.hitDone = false;
    F.parryOn = false;
    F.phase = false;
    F.lockConfirm = false;

    if (mvName === 'ult') {
      var C = cfg();
      F.rage = 0;
      F.inv = 28;
      F.vx = 0;
      w.dark = C.ULT_FLASH_FRAMES;
      w.darkOwner = F.slot;
      w.darkTitle = F.char.ultName.toUpperCase() + '!';
      sfx().ult();
      addFx(w, { type: 'ring', x: F.x, y: F.y - 76, r: 14, maxR: 155, color: '#ffd21f', t: 0, max: 22 });
    } else if (mvName === 'fk') {
      F.vx = F.dir * 7.4;
      F.vy = -4.4;
      sfx().whoosh();
      addBanner(w, 'ĐÁ BAY!', F.x, F.y - 135, '#9fd0ff', false);
    } else if (mvName === 'sp') {
      sfx().whoosh();
      addBanner(w, F.char.spName.toUpperCase() + '!', F.x, F.y - 138, '#ffd21f', false);
    } else {
      var m = getMoveData(F, mvName);
      if (m && m.step && F.y === 0) {
        F.vx = F.dir * m.step;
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

    // 1. Mèo Chói Parry
    if (D.parryOn && lv !== 'low' && !isUlt) {
      D.parryOn = false;
      D.rage = Math.min(C.RAGE_MAX, D.rage + 22 * C.RAGE_GAIN_MULT);
      D.inv = 18;
      w.stop = Math.round(10 * C.HITSTOP_MULT);
      sfx().parry();
      addBanner(w, 'PHẢN ĐÒN!', D.x, D.y - 140, '#ffd21f', true);
      addFx(w, { type: 'ring', x: D.x, y: D.y - 80, r: 16, maxR: 105, color: '#ffffff', t: 0, max: 16 });
      startMove(w, D, 'slap');
      A.did = true;
      return true;
    }

    // 2. Đỡ đòn (đứng đỡ mid/high, ngồi đỡ low/mid)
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
      D.rage = Math.min(C.RAGE_MAX, D.rage + 2.8 * C.RAGE_GAIN_MULT);
      if (!isUlt) A.rage = Math.min(C.RAGE_MAX, A.rage + 2.2 * C.RAGE_GAIN_MULT);
      if (isSp) {
        var chip = Math.max(0.5, spec.dmg * C.CHIP_RATIO * A.pow * C.GLOBAL_DMG_MULT);
        D.hp = Math.max(1, D.hp - chip);
      }
      w.stop = Math.round(4 * C.HITSTOP_MULT);
      sfx().block();
      addFx(w, { type: 'block', x: (A.x + D.x) * 0.5, y: D.y + (spec.hy || -74), t: 0, max: 12 });
      A.did = true;
      return true;
    }

    // 3. Giới hạn tung hứng (Juggle < MAX_JUGGLE, Tuyệt chiêu bỏ qua)
    if (D.y < 0 && !isUlt && D.jug >= C.MAX_JUGGLE) return false;

    // 4. Tính sát thương
    var isCounter = (D.st === 'atk' && !D.hitDone);
    if (D.st === 'hit' || D.y < 0) D.combo++;
    else { D.combo = 1; D.comboDmg = 0; }

    var scale = isUlt ? 1 : Math.max(C.COMBO_MIN_SCALE, Math.pow(C.COMBO_DECAY, D.combo - 1));
    var counterM = isCounter ? C.COUNTER_MULT : 1;
    var passiveM = (A.char.passive === 'under30Boost' && A.hp <= A.maxHp * 0.3) ? 1.15 : 1;
    var charScale = A.char.dmgScale || 1;
    var rawDmg = spec.dmg * scale * counterM * A.pow * passiveM * charScale * C.GLOBAL_DMG_MULT;
    var dmg = Math.max(1, Math.round(rawDmg * 10) / 10);

    D.hp = Math.max(0, D.hp - dmg);
    D.comboDmg += dmg;
    D.comboShow = 72;
    D.flash = 8;

    if (!isUlt) A.rage = Math.min(C.RAGE_MAX, A.rage + dmg * 1.08 * C.RAGE_GAIN_MULT);
    D.rage = Math.min(C.RAGE_MAX, D.rage + dmg * 0.96 * C.RAGE_GAIN_MULT);

    var pushDir = spec.pushDir !== undefined ? spec.pushDir : (A.x <= D.x ? 1 : -1);
    D.vx = pushDir * (spec.kb != null ? spec.kb : 3.0);
    if (spec.lift && spec.lift > 0) {
      D.vy = -spec.lift;
      if (D.y === 0) D.y = -2;
      D.jug++;
    } else if (D.y < 0) {
      D.vy = Math.min(D.vy, -4.6);
      D.jug++;
    }

    if (spec.boxTrap) D.boxHead = 62;
    if (spec.jail) D.jailT = 56;

    D.st = 'hit';
    D.t = 0;
    D.stun = spec.stun || 21;
    D.parryOn = false;

    if (isCounter) addBanner(w, 'PHẢN ĐÒN!', D.x, D.y - 142, '#ffd21f', true);
    if (spec.bonk) addBanner(w, 'BONK!', D.x, D.y - 148, '#ff9d2e', true);

    // Hiệu ứng Comic chuẩn game gốc (Starburst vàng-trắng + hạt vuông vàng + tia đỏ + giọt mồ hôi xanh viền đen!)
    var hitX = clamp((A.x + D.x) * 0.5, D.x - 32, D.x + 32);
    var hitY = D.y + (spec.hy || -76);
    var isBig = !!(spec.big || isUlt);
    addFx(w, { type: isBig ? 'sparkBig' : 'spark', x: hitX, y: hitY, t: 0, max: isBig ? 17 : 12 });

    // Hạt vuông vàng văng ra quanh vụ nổ comic
    for (var sq = 0; sq < (isBig ? 7 : 4); sq++) {
      var ang = Math.random() * Math.PI * 2;
      var spd = 2.2 + Math.random() * (isBig ? 4.8 : 3.0);
      addFx(w, { type: 'pixelSpark', x: hitX, y: hitY, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd, sz: isBig ? 6 : 4, t: 0, max: 18 });
    }
    // Tia đỏ tốc độ khi ăn đòn nặng
    if (isBig) {
      for (var rd = 0; rd < 4; rd++) {
        var rAng = (pushDir > 0 ? -0.6 : Math.PI - 0.6) + (Math.random() - 0.5) * 1.1;
        addFx(w, { type: 'redDash', x: hitX, y: hitY, vx: Math.cos(rAng) * 5.2, vy: Math.sin(rAng) * 5.2, ang: rAng, t: 0, max: 13 });
      }
    }
    // Giọt mồ hôi xanh viền đen đậm bay khỏi đầu (y như screenshot gốc!)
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
        D.vy = -8.8; D.vx = pushDir * 6.8;
        w.stop = Math.round(16 * C.HITSTOP_MULT);
        w.shake = 15;
        w.phase = 'ko'; w.phaseT = 95;
        w.roundWinner = A.slot;
        sfx().ko();
        addFx(w, { type: 'ghost', x: D.x, y: D.y - 80, t: 0, max: 85 });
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
      if (dx * A.dir < -22) return false;
      if (Math.abs(dx) > rx) return false;
    } else {
      if (Math.abs(dx) > rx) return false;
    }
    var C = cfg();
    var bodyH = (D.st === 'crouch' || (D.st === 'atk' && D.mv === 'sw')) ? C.BODY_H_CROUCH : C.BODY_H_STAND;
    var topY = D.y - bodyH - 8;
    var botY = D.y + 10;
    var atkY = A.y + hy;
    var pad = tall ? 56 : 38;
    return (atkY + pad >= topY && atkY - pad <= botY);
  }

  function spawnProj(w, p) {
    w.projs.push(Object.assign({
      t: 0, max: 145, r: 20, grav: 0, bounce: 0,
      ult: false, dmg: 8, kb: 4, lift: 0, stun: 21, lv: 'mid',
      hitIds: {}, boomerang: false, wave: false, track: false
    }, p));
  }

  // ==================== 22 CHIÊU RIÊNG (SPECIALS) ====================
  function stepSpecial(w, F, O) {
    var sp = F.char.spId;
    var t = F.t;
    var end = 34;

    if (t % 3 === 0) recordTrail(F, '#ffd21f');

    if (sp === 'brick') {
      if (t === 9) {
        sfx().shoot();
        spawnProj(w, { owner: F.slot, kind: 'brick', x: F.x + F.dir * 34, y: F.y - 84, vx: F.dir * 6.8, vy: -7.4, grav: 0.36, dmg: 9, kb: 5.2, lift: 3.6, sp: true });
      }
    } else if (sp === 'heart') {
      end = 30;
      if (t === 8) {
        sfx().shoot();
        spawnProj(w, { owner: F.slot, kind: 'heart', x: F.x + F.dir * 38, y: F.y - 82, vx: F.dir * 8.0, vy: 0, dmg: 8.5, kb: 4.5, sp: true });
      }
    } else if (sp === 'parry') {
      end = 32;
      F.parryOn = (t >= 3 && t <= 22);
      if (t === 3) addFx(w, { type: 'ring', x: F.x, y: F.y - 82, r: 10, maxR: 54, color: '#ffe47a', t: 0, max: 16 });
    } else if (sp === 'duckHook') {
      end = 32;
      if (t >= 2 && t <= 10) { F.inv = Math.max(F.inv, 2); F.vx = F.dir * 6.6; }
      else F.vx *= 0.72;
      if (t >= 9 && t <= 16 && !F.hitDone && hitboxCheck(F, O, 102, -84, true)) {
        F.hitDone = true;
        applyHit(w, F, O, { dmg: 9.5, kb: 3.2, lift: 8.6, stun: 24, hy: -84, big: true, sp: true });
      }
    } else if (sp === 'longGrab') {
      end = 36;
      if (t >= 8 && t <= 16 && !F.hitDone && hitboxCheck(F, O, 240, -78, false)) {
        F.hitDone = true;
        applyHit(w, F, O, { dmg: 9, kb: 7.8, pushDir: -F.dir, lift: 2.8, stun: 26, hy: -78, big: true, sp: true });
      }
    } else if (sp === 'reflect') {
      end = 32;
      if (t >= 4 && t <= 17) {
        for (var i = 0; i < w.projs.length; i++) {
          var pr = w.projs[i];
          if (pr.owner !== F.slot && !pr.ult && Math.abs(pr.x - F.x) < 96 && Math.abs(pr.y - (F.y - 76)) < 76) {
            pr.owner = F.slot; pr.vx = -pr.vx * 1.28; pr.dmg = Math.round(pr.dmg * 1.3); pr.t = 0;
            sfx().parry();
            addBanner(w, 'DỘI ĐẠN!', F.x, F.y - 132, '#9fd0ff', false);
          }
        }
      }
      if (t >= 7 && t <= 14 && !F.hitDone && hitboxCheck(F, O, 108, -78, false)) {
        F.hitDone = true;
        applyHit(w, F, O, { dmg: 7.5, kb: 8.8, lift: 2.8, stun: 22, hy: -78, sp: true });
      }
    } else if (sp === 'taiyaki') {
      if (t === 9) {
        sfx().shoot();
        spawnProj(w, { owner: F.slot, kind: 'taiyaki', x: F.x + F.dir * 34, y: F.y - 74, vx: F.dir * 5.8, vy: -5.6, grav: 0.34, bounce: 2, dmg: 8.5, kb: 4.5, sp: true });
      }
    } else if (sp === 'spinJump') {
      end = 36;
      if (t === 4) { F.vy = -7.0; F.vx = F.dir * 6.0; }
      if ((t === 9 || t === 17) && hitboxCheck(F, O, 98, -64, true)) {
        applyHit(w, F, O, { dmg: 5.5, kb: 4.2, lift: t === 17 ? 5.8 : 2, stun: 22, hy: -64, sp: true, big: t === 17 });
      }
    } else if (sp === 'pointLong') {
      end = 36;
      if (t >= 8 && t <= 16 && !F.hitDone && hitboxCheck(F, O, 255, -86, false)) {
        F.hitDone = true;
        applyHit(w, F, O, { dmg: 9.5, kb: 6.8, lift: 2.4, stun: 22, hy: -86, big: true, sp: true });
      }
    } else if (sp === 'scooter') {
      end = 38;
      if (t >= 5 && t <= 22) F.vx = F.dir * 7.8;
      else F.vx *= 0.72;
      if (t >= 6 && t <= 22 && !F.hitDone && hitboxCheck(F, O, 102, -56, false)) {
        F.hitDone = true;
        applyHit(w, F, O, { dmg: 10, kb: 6.8, lift: 5.0, stun: 24, hy: -56, big: true, sp: true });
      }
    } else if (sp === 'heavySlap') {
      end = 34;
      if (t >= 4 && t <= 9) F.vx = F.dir * 4.4;
      else F.vx *= 0.7;
      if (t >= 8 && t <= 14 && !F.hitDone && hitboxCheck(F, O, 118, -82, false)) {
        F.hitDone = true;
        applyHit(w, F, O, { dmg: 11.5, kb: 8.2, lift: 4.8, stun: 25, hy: -82, big: true, sp: true });
      }
    } else if (sp === 'slashWave') {
      end = 30;
      if (t === 8) {
        sfx().shoot();
        spawnProj(w, { owner: F.slot, kind: 'slash', x: F.x + F.dir * 38, y: F.y - 74, vx: F.dir * 9.8, vy: 0, r: 24, dmg: 8.5, kb: 5.2, sp: true });
      }
    } else if (sp === 'slipper') {
      end = 32;
      if (t === 9) {
        sfx().shoot();
        spawnProj(w, { owner: F.slot, kind: 'slipper', x: F.x + F.dir * 34, y: F.y - 76, vx: F.dir * 8.4, vy: 0, boomerang: true, dmg: 6, kb: 3.5, sp: true, max: 94 });
      }
    } else if (sp === 'lolWave') {
      end = 32;
      if (t === 9) {
        sfx().shoot();
        spawnProj(w, { owner: F.slot, kind: 'lol', x: F.x + F.dir * 36, y: F.y - 78, vx: F.dir * 5.5, vy: 0, baseY: F.y - 78, wave: true, r: 17, dmg: 9, kb: 5, sp: true, max: 130 });
      }
    } else if (sp === 'rapid5') {
      end = 36;
      if (t <= 6) F.inv = Math.max(F.inv, 2);
      if (t >= 7 && t <= 23) F.vx = F.dir * 2.8;
      else F.vx *= 0.7;
      if ((t === 7 || t === 11 || t === 15 || t === 19 || t === 23) && hitboxCheck(F, O, 108, -78, false)) {
        var last = t === 23;
        applyHit(w, F, O, { dmg: 2.7, kb: last ? 6.8 : 1.3, lift: last ? 5.6 : 0, stun: 20, hy: -78, big: last, sp: true });
      }
    } else if (sp === 'shrugWalk') {
      end = 32;
      F.phase = (t >= 3 && t <= 20);
      if (t >= 3 && t <= 18) { F.inv = Math.max(F.inv, 2); F.vx = F.dir * 5.8; }
      else F.vx *= 0.7;
      if (t >= 6 && t <= 18 && !F.hitDone && Math.abs(O.x - F.x) < 68 && Math.abs(O.y - F.y) < 64) {
        F.hitDone = true;
        applyHit(w, F, O, { dmg: 9.5, kb: 5.8, lift: 4.0, stun: 22, hy: -74, big: true, sp: true });
      }
    } else if (sp === 'seeds') {
      end = 34;
      if (t === 6 || t === 10 || t === 14 || t === 18 || t === 22) {
        sfx().shoot();
        spawnProj(w, { owner: F.slot, kind: 'seed', x: F.x + F.dir * 34, y: F.y - 76 + ((t % 3) - 1) * 9, vx: F.dir * 9.0, vy: 0, r: 12, dmg: 2.6, kb: 2.0, stun: 15, sp: true, max: 82 });
      }
    } else if (sp === 'hairFlip') {
      end = 32;
      if (t >= 5 && t <= 15) {
        for (var j = w.projs.length - 1; j >= 0; j--) {
          var p2 = w.projs[j];
          if (p2.owner !== F.slot && !p2.ult && Math.abs(p2.x - F.x) < 142) {
            addFx(w, { type: 'spark', x: p2.x, y: p2.y, t: 0, max: 11 });
            w.projs.splice(j, 1);
            sfx().block();
          }
        }
      }
      if (t >= 7 && t <= 15 && !F.hitDone && hitboxCheck(F, O, 134, -84, true)) {
        F.hitDone = true;
        applyHit(w, F, O, { dmg: 9.5, kb: 8.8, lift: 3.8, stun: 22, hy: -84, big: true, sp: true });
      }
    } else if (sp === 'boxTrap') {
      end = 36;
      if (t === 9) {
        sfx().shoot();
        spawnProj(w, { owner: F.slot, kind: 'box', x: F.x + F.dir * 34, y: F.y - 82, vx: F.dir * 6.4, vy: -7.5, grav: 0.36, r: 24, dmg: 7.5, kb: 1.2, stun: 40, boxTrap: true, sp: true });
      }
    } else if (sp === 'bonk') {
      // MỚI: Chó Vàng Bonk nhảy đập gậy bóng chày gây choáng cực lâu!
      end = 36;
      if (t === 4) { F.vy = -5.6; F.vx = F.dir * 5.2; }
      if (t >= 11 && t <= 18 && !F.hitDone && hitboxCheck(F, O, 122, -84, true)) {
        F.hitDone = true;
        applyHit(w, F, O, { dmg: 11, kb: 2.2, lift: 0, stun: 34, hy: -88, big: true, sp: true, bonk: true });
      }
    } else if (sp === 'tangerine') {
      // MỚI: Capybara ném quýt nảy + tự hồi 5 HP!
      end = 34;
      if (t === 9) {
        sfx().shoot();
        F.hp = Math.min(F.maxHp, F.hp + 5);
        addBanner(w, '+5 HP', F.x, F.y - 120, '#72efdd', false);
        spawnProj(w, { owner: F.slot, kind: 'tangerine', x: F.x + F.dir * 34, y: F.y - 82, vx: F.dir * 6.4, vy: -6.2, grav: 0.34, bounce: 2, r: 19, dmg: 8.5, kb: 4.8, sp: true });
      }
    } else if (sp === 'peckDash') {
      // MỚI: Gà Trống lao mổ 4 phát tốc độ bàn thờ!
      end = 36;
      if (t >= 5 && t <= 22) F.vx = F.dir * 6.5;
      else F.vx *= 0.72;
      if ((t === 7 || t === 12 || t === 17 || t === 22) && hitboxCheck(F, O, 108, -78, false)) {
        var peckEnd = t === 22;
        applyHit(w, F, O, { dmg: 3.0, kb: peckEnd ? 7.2 : 1.5, lift: peckEnd ? 6.0 : 0, stun: 20, hy: -78, big: peckEnd, sp: true });
      }
    }

    if (t >= end) {
      F.st = F.y < 0 ? 'jump' : 'idle';
      F.mv = null; F.t = 0; F.parryOn = false; F.phase = false;
    }
  }

  // ==================== 22 TUYỆT CHIÊU (ULTIMATES) ====================
  function stepUltimate(w, F, O) {
    var ult = F.char.ultId;
    var t = F.t;
    var end = 64;

    if (t % 3 === 0) recordTrail(F, '#ff595e');

    if (ult === 'wail') {
      end = 68;
      if (t >= 12 && t <= 54 && (t - 12) % 7 === 0) {
        addFx(w, { type: 'ring', x: F.x, y: F.y - 60, r: 22, maxR: 245, color: '#8fd0ff', t: 0, max: 16 });
        if (Math.abs(O.x - F.x) < 245 && Math.abs(O.y - F.y) < 125) {
          var fin = t >= 47;
          applyHit(w, F, O, { dmg: 5.0, kb: fin ? 8.5 : 2.0, lift: fin ? 8.5 : 2, stun: 24, hy: -72, ult: true, big: fin });
        }
      }
    } else if (ult === 'village') {
      end = 56;
      if (t >= 10 && t <= 45 && (t - 10) % 5 === 0) {
        var idx = Math.floor((t - 10) / 5);
        var startX = F.dir === 1 ? Math.max(10, w.camX - 30) : Math.min(cfg().STAGE - 10, w.camX + 670);
        spawnProj(w, { owner: F.slot, kind: 'runner', x: startX, y: -48 - (idx % 2) * 18, vx: F.dir * (9.8 + (idx % 3)), vy: 0, r: 28, dmg: 4.6, kb: 4.5, lift: 3.8, ult: true, max: 110 });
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
        F.vx = F.dir * 9.0;
        if (hitboxCheck(F, O, 98, -76, false)) {
          F.lockConfirm = true; F.vx = 0;
          applyHit(w, F, O, { dmg: 4, kb: 0.8, stun: 34, hy: -76, ult: true });
        }
      } else if (F.lockConfirm) {
        F.vx = F.dir * 1.5;
        if (t === 22 || t === 28 || t === 34 || t === 40 || t === 46 || t === 54) {
          var is7 = t === 54;
          if (hitboxCheck(F, O, 118, -78, true)) {
            applyHit(w, F, O, { dmg: is7 ? 9.5 : 3.9, kb: is7 ? 9.2 : 1.0, lift: is7 ? 9.2 : 0.8, stun: 26, hy: -78, ult: true, big: is7 });
          }
        }
      } else { F.vx *= 0.78; if (t > 36) end = 36; }
    } else if (ult === 'fishSpin') {
      end = 66;
      if (t >= 10 && t <= 52) F.vx = F.dir * 4.2;
      else F.vx *= 0.75;
      if (t >= 12 && t <= 52 && (t - 12) % 7 === 0 && hitboxCheck(F, O, 146, -74, true, true)) {
        var fEnd = t >= 47;
        applyHit(w, F, O, { dmg: 5.2, kb: fEnd ? 9.2 : 2.8, lift: fEnd ? 7.8 : 2, stun: 24, hy: -74, ult: true, big: fEnd });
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
          if (Math.abs(O.x - F.x) < 82 && Math.abs(O.y - F.y) < 84) {
            var lastPass = pass >= 4;
            applyHit(w, F, O, { dmg: 5.8, kb: lastPass ? 8.8 : 3.0, lift: lastPass ? 8.4 : 3, stun: 24, hy: -56, ult: true, big: lastPass });
          }
        }
      } else F.vx *= 0.72;
    } else if (ult === 'truck') {
      end = 56;
      if (t === 10) {
        var tx = F.dir === 1 ? Math.max(10, w.camX - 70) : Math.min(cfg().STAGE - 10, w.camX + 710);
        spawnProj(w, { owner: F.slot, kind: 'truck', x: tx, y: -58, vx: F.dir * 11.0, vy: 0, r: 58, dmg: 7.0, kb: 8.8, lift: 7.8, multiHit: 4, ult: true, max: 95 });
      }
    } else if (ult === 'aura') {
      end = 60;
      if (t === 12 || t === 24 || t === 36 || t === 48) {
        addFx(w, { type: 'ring', x: F.x, y: F.y - 74, r: 24, maxR: 215, color: '#ff82c4', t: 0, max: 16 });
        if (Math.abs(O.x - F.x) < 215 && Math.abs(O.y - F.y) < 135) {
          applyHit(w, F, O, { dmg: 7.2, kb: t === 48 ? 9.5 : 3.5, lift: t === 48 ? 8.2 : 2.5, stun: 24, hy: -74, ult: true, big: true });
        }
      }
    } else if (ult === 'feral' || ult === 'slapRush') {
      end = 70;
      var rushSpd = ult === 'feral' ? 9.4 : 8.0;
      if (t >= 6 && t <= 20 && !F.lockConfirm) {
        F.vx = F.dir * rushSpd;
        if (hitboxCheck(F, O, 102, -74, false)) {
          F.lockConfirm = true; F.vx = 0;
          applyHit(w, F, O, { dmg: 4.5, kb: 1.0, stun: 34, hy: -74, ult: true });
        }
      } else if (F.lockConfirm) {
        F.vx = F.dir * 1.6;
        if (t === 24 || t === 31 || t === 38 || t === 45 || t === 54) {
          var fin2 = t === 54;
          if (hitboxCheck(F, O, 118, -76, true)) {
            applyHit(w, F, O, { dmg: fin2 ? 9.2 : 4.7, kb: fin2 ? 9.2 : 1.1, lift: fin2 ? 8.8 : 1.2, stun: 26, hy: -76, ult: true, big: fin2 });
          }
        }
      } else { F.vx *= 0.78; if (t > 36) end = 36; }
    } else if (ult === 'knifeRush') {
      end = 68;
      if (t <= 16) {
        F.inv = Math.max(F.inv, 2); F.vx = 0;
        if (t === 8) addFx(w, { type: 'sparkBig', x: F.x + F.dir * 28, y: F.y - 78, t: 0, max: 14 });
      } else if (t <= 52) {
        F.vx = F.dir * 7.2;
        if ((t === 20 || t === 27 || t === 34 || t === 41 || t === 48) && hitboxCheck(F, O, 122, -76, true)) {
          var kEnd = t === 48;
          applyHit(w, F, O, { dmg: 5.8, kb: kEnd ? 9.2 : 2.6, lift: kEnd ? 8.2 : 2, stun: 24, hy: -76, ult: true, big: kEnd });
        }
      } else F.vx *= 0.72;
    } else if (ult === 'riceRain') {
      end = 62;
      if (t >= 10 && t <= 46 && (t - 10) % 4 === 0) {
        var rx = clamp(F.x - F.dir * 90 + (Math.random() - 0.5) * 80, 30, cfg().STAGE - 30);
        spawnProj(w, { owner: F.slot, kind: 'rice', x: rx, y: -260 - Math.random() * 50, vx: F.dir * (4.6 + Math.random() * 3.8), vy: 4.6, grav: 0.25, r: 24, dmg: 4.5, kb: 3.5, lift: 3, ult: true, max: 90 });
      }
    } else if (ult === 'lolStorm') {
      end = 66;
      if (t >= 10 && t <= 46 && (t - 10) % 4 === 0) {
        sfx().shoot();
        spawnProj(w, { owner: F.slot, kind: 'lol', x: F.x + F.dir * 34, y: F.y - 74 + ((t % 3) - 1) * 20, vx: F.dir * 8.4, vy: 0, r: 19, dmg: 2.9, kb: 2.2, stun: 18, ult: true, max: 95 });
      }
      if (t === 52) {
        sfx().hitBig();
        spawnProj(w, { owner: F.slot, kind: 'lolBig', x: F.x + F.dir * 42, y: F.y - 80, vx: F.dir * 6.6, vy: 0, r: 42, dmg: 11.5, kb: 9.5, lift: 7.8, stun: 28, ult: true, max: 110 });
      }
    } else if (ult === 'scream') {
      end = 60;
      if (t >= 12 && t <= 44 && (t - 12) % 8 === 0 && hitboxCheck(F, O, 300, -80, true)) {
        var sEnd = t >= 44;
        applyHit(w, F, O, { dmg: 6.4, kb: sEnd ? 10 : 3.5, lift: sEnd ? 7.8 : 2, stun: 24, hy: -80, ult: true, big: true });
      }
    } else if (ult === 'lofiSwap') {
      end = 74; F.phase = true;
      if (t === 10) {
        addFx(w, { type: 'ring', x: F.x, y: F.y - 70, r: 18, maxR: 260, color: '#b48cff', t: 0, max: 24 });
        if (Math.abs(O.x - F.x) < 260) {
          applyHit(w, F, O, { dmg: 3, kb: 0.4, stun: 36, hy: -74, ult: true });
          F.lockConfirm = true;
        }
      }
      if (F.lockConfirm && (t === 22 || t === 34 || t === 46 || t === 58)) {
        var side = (t === 22 || t === 46) ? -1 : 1;
        F.x = clamp(O.x + side * 66, cfg().CLAMP_MIN, cfg().CLAMP_MAX);
        F.dir = O.x >= F.x ? 1 : -1;
        var lEnd = t === 58;
        applyHit(w, F, O, { dmg: 6.8, kb: lEnd ? 9.5 : 1.2, lift: lEnd ? 8.8 : 1.5, stun: 26, hy: -74, ult: true, big: lEnd });
      }
    } else if (ult === 'camera') {
      end = 68;
      if (t === 8) addBanner(w, '3...', F.x, F.y - 138, '#fff8e4', false);
      if (t === 16) addBanner(w, '2...', F.x, F.y - 138, '#fff8e4', false);
      if (t === 24) addBanner(w, '1... CHỤP!', F.x, F.y - 138, '#ffd21f', true);
      if (t >= 26 && t <= 56 && (t - 26) % 5 === 0) {
        addFx(w, { type: 'flash', x: O.x, y: O.y - 78, t: 0, max: 9 });
        if ((O.x - F.x) * F.dir > -40 && Math.abs(O.x - F.x) < 350) {
          var cEnd = t >= 56;
          applyHit(w, F, O, { dmg: cEnd ? 8.5 : 3.9, kb: cEnd ? 9.2 : 1.2, lift: cEnd ? 8.2 : 1.5, stun: 24, hy: -78, ult: true, big: cEnd });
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
      // MỚI: Chó Vàng Bonk nhốt song sắt + 6 phát BONK liên thanh!
      end = 74;
      if (t === 10 && Math.abs(O.x - F.x) < 250) {
        F.lockConfirm = true;
        F.x = clamp(O.x - F.dir * 72, cfg().CLAMP_MIN, cfg().CLAMP_MAX);
        applyHit(w, F, O, { dmg: 3.5, kb: 0.4, stun: 46, hy: -80, ult: true, jail: true, bonk: true });
      }
      if (F.lockConfirm && (t === 20 || t === 28 || t === 36 || t === 44 || t === 54)) {
        var bEnd = t === 54;
        applyHit(w, F, O, { dmg: bEnd ? 10 : 4.5, kb: bEnd ? 9.5 : 0.6, lift: bEnd ? 9.0 : 0, stun: 28, hy: -82, ult: true, big: bEnd, bonk: true });
      }
    } else if (ult === 'onsenWave') {
      // MỚI: Capybara gọi sóng suối nước nóng + mưa quýt!
      end = 60;
      if (t === 10) {
        var ox = F.dir === 1 ? Math.max(10, w.camX - 60) : Math.min(cfg().STAGE - 10, w.camX + 700);
        spawnProj(w, { owner: F.slot, kind: 'onsen', x: ox, y: -58, vx: F.dir * 9.8, vy: 0, r: 58, dmg: 7.2, kb: 8.5, lift: 7.5, multiHit: 4, ult: true, max: 100 });
        F.hp = Math.min(F.maxHp, F.hp + 10);
        addBanner(w, '+10 HP', F.x, F.y - 128, '#72efdd', false);
      }
    } else if (ult === 'crowBoom') {
      // MỚI: Gà Trống Gáy Ò Ó O Sấm Sét toàn sân!
      end = 66;
      if (t === 12 || t === 24 || t === 36 || t === 48) {
        addBanner(w, t === 48 ? 'Ò Ó OOO!!!' : 'Ò Ó O!', F.x + F.dir * 60, F.y - 142, '#ffd21f', true);
        addFx(w, { type: 'ring', x: F.x, y: F.y - 84, r: 24, maxR: 340, color: '#ffd21f', t: 0, max: 18 });
        if ((O.x - F.x) * F.dir > -60 && Math.abs(O.x - F.x) < 360) {
          applyHit(w, F, O, { dmg: 7.0, kb: t === 48 ? 10.5 : 3.2, lift: t === 48 ? 8.5 : 2.5, stun: 24, hy: -82, ult: true, big: true });
        }
      }
    }

    if (t >= end) {
      F.st = F.y < 0 ? 'jump' : 'idle';
      F.mv = null; F.t = 0; F.phase = false;
    }
  }

  function stepFighter(w, F, O, rawIn) {
    var C = cfg();
    var inp = parseInput(F, rawIn);

    if (F.inv > 0) F.inv--;
    if (F.flash > 0) F.flash--;
    if (F.boxHead > 0) F.boxHead--;
    if (F.jailT > 0) F.jailT--;
    if (F.comboShow > 0) F.comboShow--;
    if (F.trailHp > F.hp) F.trailHp = Math.max(F.hp, F.trailHp - 0.45);
    else F.trailHp = F.hp;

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
          if (F.t >= F.stun) { F.st = 'idle'; F.t = 0; F.jug = 0; F.combo = 0; }
        }
      }
      F.x = clamp(F.x, C.CLAMP_MIN, C.CLAMP_MAX);
      return;
    }

    if (F.st === 'down') {
      F.vx *= 0.75;
      F.x = clamp(F.x + F.vx, C.CLAMP_MIN, C.CLAMP_MAX);
      if (F.t >= C.KNOCKDOWN_FRAMES) { F.st = 'idle'; F.t = 0; F.inv = C.WAKEUP_INV; }
      return;
    }

    if (F.st === 'block') {
      F.vx *= 0.78;
      F.x = clamp(F.x + F.vx, C.CLAMP_MIN, C.CLAMP_MAX);
      if (F.t >= F.stun) { F.st = inp.down ? 'crouch' : 'idle'; F.t = 0; }
      return;
    }

    if (F.st === 'dashF' || F.st === 'dashB') {
      if (F.t % 3 === 0) recordTrail(F, F.st === 'dashB' ? '#9fd0ff' : '#ffd21f');
      F.x = clamp(F.x + F.vx, C.CLAMP_MIN, C.CLAMP_MAX);
      if (F.st === 'dashF') {
        var actDuringDash = popAct(F, function (k) { return k === 'k' || k === 'fk' || k === 'p' || k === 'sp' || k === 'ult'; });
        if (actDuringDash === 'ult' && F.rage >= C.RAGE_MAX) { startMove(w, F, 'ult'); return; }
        if (actDuringDash === 'sp') { startMove(w, F, 'sp'); return; }
        if (actDuringDash === 'k' || actDuringDash === 'fk') { startMove(w, F, 'fk'); return; }
        if (actDuringDash === 'p') { startMove(w, F, 'p1'); return; }
      }
      if (F.t >= C.DASH_FRAMES) { F.st = 'idle'; F.t = 0; F.vx = 0; }
      return;
    }

    if (F.st === 'atk') {
      if (F.mv === 'sp') {
        stepSpecial(w, F, O);
      } else if (F.mv === 'ult') {
        stepUltimate(w, F, O);
      } else {
        var m = getMoveData(F, F.mv);
        if (F.mv === 'fk') {
          if (F.t % 3 === 0) recordTrail(F, '#9fd0ff');
          F.vy += C.GRAVITY * 0.75; F.x += F.vx; F.y += F.vy;
          if (F.y >= 0) {
            F.y = 0; F.vy = 0; F.vx *= 0.6;
            if (F.t > 12) F.t = Math.max(F.t, m.end - (F.did ? 4 : 14));
          }
        } else if (m.air) {
          F.vy += C.GRAVITY; F.x += F.vx; F.y += F.vy;
          if (F.y >= 0) { F.y = 0; F.vy = 0; F.vx = 0; F.st = 'idle'; F.mv = null; F.t = 0; return; }
        } else {
          // Giữ bước đà lướt tới nhẹ lúc mới tung đòn để nối combo dính siêu mượt!
          F.vx *= (F.t <= m.a0 ? 0.88 : 0.74);
          F.x += F.vx;
        }

        if (F.t >= m.a0 && F.t <= m.a1 && !F.hitDone) {
          if (hitboxCheck(F, O, m.rx, m.hy, m.tall, false)) {
            F.hitDone = true;
            applyHit(w, F, O, m);
          }
        }

        // Hit-confirm chain, Jump-Cancel sau đòn hất tung & Cancel sang Special / Ult
        if (F.did && F.t >= m.a0 + 2) {
          if (m.jumpCancel && F.jumpBuf > 0) {
            F.jumpBuf = 0; F.st = 'jump'; F.mv = null; F.t = 0;
            F.vy = C.JUMP_VY; F.vx = F.dir * C.JUMP_VX; F.y = -2;
            sfx().jump();
            addFx(w, { type: 'dust', x: F.x, y: 0, t: 0, max: 10 });
            return;
          }
          var cancelAct = popAct(F, function (kind) {
            if (kind === 'ult' && F.rage >= C.RAGE_MAX) return true;
            if (kind === 'sp' && !m.air) return true;
            if (m.next && m.next[kind]) return true;
            return false;
          });
          if (cancelAct === 'ult') { startMove(w, F, 'ult'); return; }
          if (cancelAct === 'sp') { startMove(w, F, 'sp'); return; }
          if (cancelAct && m.next && m.next[cancelAct]) {
            startMove(w, F, m.next[cancelAct]);
            return;
          }
        }

        if (F.t >= m.end) {
          F.st = F.y < 0 ? 'jump' : 'idle';
          F.mv = null; F.t = 0;
        }
      }

      if (F.y < 0 && F.mv !== 'fk' && !(F.mv && C.MOVES[F.mv] && C.MOVES[F.mv].air)) {
        F.vy += C.GRAVITY; F.y += F.vy;
        if (F.y >= 0) { F.y = 0; F.vy = 0; }
      }
      if (F.mv === 'sp' || F.mv === 'ult') F.x += F.vx;
      F.x = clamp(F.x, C.CLAMP_MIN, C.CLAMP_MAX);
      return;
    }

    if (F.y === 0) F.dir = O.x >= F.x ? 1 : -1;

    if (F.y < 0 || F.st === 'jump') {
      var airAct = popAct(F, function (k) { return k === 'p' || k === 'k'; });
      if (airAct === 'p') { startMove(w, F, 'jp'); return; }
      if (airAct === 'k') { startMove(w, F, 'jk'); return; }
      F.vy += C.GRAVITY; F.x += F.vx; F.y += F.vy;
      if (F.y >= 0) {
        F.y = 0; F.vy = 0; F.vx = 0; F.st = 'idle'; F.t = 0;
        addFx(w, { type: 'dust', x: F.x, y: 0, t: 0, max: 10 });
      }
      F.x = clamp(F.x, C.CLAMP_MIN, C.CLAMP_MAX);
      return;
    }

    var act = popAct(F);
    if (act === 'ult' && F.rage >= C.RAGE_MAX) { startMove(w, F, 'ult'); return; }
    if (act === 'sp') { startMove(w, F, 'sp'); return; }
    if (act === 'fk') { startMove(w, F, 'fk'); return; }
    if (act === 'p') { startMove(w, F, inp.down ? 'up' : 'p1'); return; }
    if (act === 'k') { startMove(w, F, inp.down ? 'sw' : 'k1'); return; }

    if (inp.dashCmd === 1) {
      F.st = 'dashF'; F.t = 0; F.vx = F.dir * C.DASH_FWD_VX;
      sfx().dash(); addFx(w, { type: 'dust', x: F.x, y: 0, t: 0, max: 12 });
      return;
    }
    if (inp.dashCmd === -1) {
      F.st = 'dashB'; F.t = 0; F.vx = -F.dir * Math.abs(C.DASH_BACK_VX); F.inv = C.BACKDASH_INV;
      sfx().dash(); addFx(w, { type: 'dust', x: F.x, y: 0, t: 0, max: 12 });
      return;
    }

    if (F.jumpBuf > 0) {
      F.jumpBuf = 0; F.st = 'jump'; F.t = 0;
      F.vy = C.JUMP_VY;
      F.vx = inp.fwd ? F.dir * C.JUMP_VX : (inp.back ? -F.dir * C.JUMP_VX : 0);
      F.y = -1;
      sfx().jump(); addFx(w, { type: 'dust', x: F.x, y: 0, t: 0, max: 10 });
      return;
    }

    if (inp.down) { F.st = 'crouch'; F.vx = 0; }
    else if (inp.fwd) { F.st = 'walk'; F.vx = F.dir * F.char.spd; F.x = clamp(F.x + F.vx, C.CLAMP_MIN, C.CLAMP_MAX); }
    else if (inp.back) { F.st = 'walk'; F.vx = -F.dir * F.char.backSpd; F.x = clamp(F.x + F.vx, C.CLAMP_MIN, C.CLAMP_MAX); }
    else { F.st = 'idle'; F.vx = 0; }
  }

  function stepProjectiles(w) {
    var C = cfg();
    for (var i = w.projs.length - 1; i >= 0; i--) {
      var a = w.projs[i];
      if (!a || a.ult) continue;
      for (var j = i - 1; j >= 0; j--) {
        var b = w.projs[j];
        if (!b || b.ult || a.owner === b.owner) continue;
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
          if (Math.abs(D.x - p.x) < 82) applyHit(w, A, D, { dmg: 19, kb: 6.5, lift: 9.2, stun: 28, hy: -74, ult: true, big: true });
        }
        if (p.t >= p.max) w.projs.splice(k, 1);
        continue;
      }

      if (p.boomerang && p.t === 22) { p.vx = -p.vx; p.hitIds = {}; }
      if (p.wave) { p.y = p.baseY + Math.sin(p.t * 0.24) * 24; p.r = Math.min(36, 17 + p.t * 0.22); }
      if (p.grav) p.vy += p.grav;
      p.x += p.vx; p.y += p.vy;

      if (p.y >= -10 && p.bounce > 0) {
        p.y = -10; p.vy = -Math.abs(p.vy) * 0.72; p.bounce--;
      } else if (p.y >= 2 && p.grav > 0 && p.bounce === 0) {
        addFx(w, { type: 'dust', x: p.x, y: 0, t: 0, max: 10 });
        w.projs.splice(k, 1); continue;
      }

      var bodyH = D.st === 'crouch' ? C.BODY_H_CROUCH : C.BODY_H_STAND;
      var dy = Math.abs(p.y - (D.y - bodyH * 0.5));
      var dx = Math.abs(p.x - D.x);
      var hitKey = p.multiHit ? Math.floor(p.t / 7) : 0;
      if (dx < p.r + 26 && dy < p.r + bodyH * 0.5 && !p.hitIds[hitKey]) {
        p.hitIds[hitKey] = true;
        applyHit(w, A, D, {
          dmg: p.dmg, kb: p.kb, lift: p.lift, stun: p.stun,
          hy: p.y - D.y, sp: true, ult: p.ult, big: p.ult || p.r >= 26,
          boxTrap: p.boxTrap, pushDir: p.vx >= 0 ? 1 : -1
        });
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
    var out = { l: false, r: false, u: false, d: false, p: false, k: false, x: false, sp: false };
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
      if (F.mv === 'p1' || F.mv === 'p2') { if (Math.random() < 0.65) out.p = true; else out.k = true; return out; }
      if (F.mv === 'k1' && Math.random() < 0.6) { out.k = true; return out; }
    }

    if (ai.cd > 0) {
      ai.cd--;
      if (dist > 100) { if (toO === 1) out.r = true; else out.l = true; }
      return out;
    }

    ai.cd = Math.max(3, Math.floor(lvCfg.react * (0.6 + Math.random() * 0.8)));

    if (F.rage >= C.RAGE_MAX && dist < 290 && Math.random() < lvCfg.ultRate) { out.x = true; return out; }

    if (dist > 145) {
      if (Math.random() < lvCfg.spRate) out.sp = true;
      else if (Math.random() < 0.14) { out.u = true; if (toO === 1) out.r = true; else out.l = true; }
      else { if (toO === 1) out.r = true; else out.l = true; }
      return out;
    }

    if (Math.random() < lvCfg.aggro) {
      var r = Math.random();
      if (r < 0.34) out.p = true;
      else if (r < 0.56) out.k = true;
      else if (r < 0.70) { out.d = true; out.k = true; }
      else if (r < 0.82) { out.d = true; out.p = true; }
      else out.sp = true;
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
      if (fx.vy) { fx.y += fx.vy; if (fx.type === 'sweat') fx.vy += 0.24; }
      if (fx.type === 'ghost') fx.y -= 1.2;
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
