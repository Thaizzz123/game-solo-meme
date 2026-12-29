/* ============================================================================
 * engine.js — BỘ MÁY CHIẾN ĐẤU ĐỐI KHÁNG 60FPS (DETERMINISTIC) + AI 3 CẤP ĐỘ
 * Bao gồm: Vật lý sân đấu, Input Buffer, Combo/Cancel, Nộ, Đỡ trên/dưới,
 * Phản đòn, Đẩy lùi, Tung hứng và đủ 19 chiêu riêng + 19 tuyệt chiêu.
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
      hitMask: 0,
      inv: 0,
      stun: 0,
      jug: 0,
      combo: 0,
      comboDmg: 0,
      comboShow: 0,
      boxHead: 0,
      parryOn: false,
      phase: false,
      lockConfirm: false,
      ultLockTarget: false,
      // Input parser states
      prev: { l: false, r: false, u: false, d: false, p: false, k: false, x: false, sp: false },
      actBuf: [],
      jumpBuf: 0,
      qcfStage: 0,
      qcfTimer: 0,
      tapDir: 0,
      tapTimer: 0,
      fkReady: 0,
      flash: 0
    };
  }

  function createWorld(opts) {
    var C = cfg();
    var ch0 = window.GAME.CHAR_MAP[opts.c0] || window.GAME.CHARS[0];
    var ch1 = window.GAME.CHAR_MAP[opts.c1] || window.GAME.CHARS[1];
    var isBoss = opts.mode === 'boss';
    var isTrain = opts.mode === 'train';
    var bInfo = isBoss ? bossStats(opts.bossStreak || 0) : null;

    var f0 = makeFighter(0, ch0, 320, 1, opts.n0 || 'Người 1', {
      carryRage: opts.rage0 || 0
    });
    var f1 = makeFighter(1, ch1, 680, -1, opts.n1 || (isBoss ? ('TRÙM ' + ch1.name.toUpperCase()) : 'Máy'), {
      carryRage: opts.rage1 || 0,
      hpOverride: bInfo ? bInfo.hp : null,
      pow: bInfo ? bInfo.pow : 1
    });

    return {
      mode: opts.mode || 'bot', // bot | boss | two | train | tour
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
      phase: opts.skipVs ? 'intro' : 'vs', // vs | intro | fight | ko | over
      phaseT: opts.skipVs ? 56 : 75,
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
    return { cd: 12, plan: 'approach', planT: 20, holdBack: 0, holdDown: 0 };
  }

  function addFx(w, fx) {
    if (w.fx.length > 90) w.fx.shift();
    w.fx.push(fx);
  }

  function addBanner(w, text, x, y, color, big) {
    w.banners.push({ text: text, x: x, y: y, color: color || '#ffd21f', big: !!big, t: 0, max: big ? 48 : 34 });
  }

  function getMoveData(F, mvName) {
    var C = cfg();
    var base = C.MOVES[mvName];
    if (!base) return null;
    var m = Object.assign({}, base);
    // Áp dụng bonus tốc độ/tầm/sát thương riêng của nhân vật (chỉ đòn thường trên mặt đất)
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

    var fwd = F.dir === 1 ? raw.r : raw.l;
    var back = F.dir === 1 ? raw.l : raw.r;
    var fwdEdge = F.dir === 1 ? edge.r : edge.l;
    var backEdge = F.dir === 1 ? edge.l : edge.r;

    // QCF (↓ -> →) detection window (28f)
    if (F.qcfTimer > 0) F.qcfTimer--;
    else F.qcfStage = 0;

    if (raw.d) {
      F.qcfStage = 1;
      F.qcfTimer = C.WIN_QCF;
    } else if (F.qcfStage === 1 && fwd) {
      F.qcfStage = 2;
      F.qcfTimer = C.WIN_QCF;
    }

    // Double-tap dash & flying kick (→→K)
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

    // Jump buffer (3f)
    if (edge.u) F.jumpBuf = C.BUF_JUMP;
    else if (F.jumpBuf > 0) F.jumpBuf--;

    // Action buffer (14f, up to 4)
    for (var i = F.actBuf.length - 1; i >= 0; i--) {
      F.actBuf[i].ttl--;
      if (F.actBuf[i].ttl <= 0) F.actBuf.splice(i, 1);
    }

    function pushAct(kind) {
      if (F.actBuf.length >= 4) F.actBuf.shift();
      F.actBuf.push({ kind: kind, ttl: C.BUF_ACTION });
    }

    // J+K cùng lúc khi đầy nộ cũng kích hoạt Tuyệt chiêu
    if ((edge.x || ((edge.p && raw.k) || (edge.k && raw.p))) && F.rage >= C.RAGE_MAX) {
      pushAct('ult');
    } else if (edge.x && F.rage >= C.RAGE_MAX) {
      pushAct('ult');
    } else if (edge.sp) {
      pushAct('sp');
    } else {
      if (edge.p) {
        if (F.qcfStage === 2 && F.qcfTimer > 0) {
          pushAct('sp');
          F.qcfStage = 0; F.qcfTimer = 0;
        } else {
          pushAct('p');
        }
      }
      if (edge.k) {
        if (F.fkReady > 0 && F.y === 0) {
          pushAct('fk');
          F.fkReady = 0;
        } else {
          pushAct('k');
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

  function startMove(w, F, mvName) {
    F.st = 'atk';
    F.mv = mvName;
    F.t = 0;
    F.did = false;
    F.hitDone = false;
    F.hitMask = 0;
    F.parryOn = false;
    F.phase = false;
    F.lockConfirm = false;
    F.ultLockTarget = false;

    if (mvName === 'ult') {
      var C = cfg();
      F.rage = 0;
      F.inv = 26;
      F.vx = 0;
      w.dark = C.ULT_FLASH_FRAMES;
      w.darkOwner = F.slot;
      w.darkTitle = F.char.ultName.toUpperCase() + '!';
      sfx().ult();
      addFx(w, { type: 'ring', x: F.x, y: F.y - 65, r: 10, maxR: 135, color: '#ffd21f', t: 0, max: 22 });
    } else if (mvName === 'fk') {
      F.vx = F.dir * 6.8;
      F.vy = -4.2;
      sfx().whoosh();
    } else if (mvName === 'sp') {
      sfx().whoosh();
    } else {
      sfx().whoosh();
    }
  }

  function applyHit(w, A, D, spec) {
    var C = cfg();
    if (D.st === 'ko' || D.st === 'down') return false;
    if (D.inv > 0 && !spec.ignoreInv) return false;

    var isUlt = !!spec.ult;
    var isSp = !!spec.sp || isUlt;
    var lv = spec.lv || 'mid';

    // 1. Kiểm tra Mèo Chói Parry (chặn mọi đòn trừ quét thấp & tuyệt chiêu)
    if (D.parryOn && lv !== 'low' && !isUlt) {
      D.parryOn = false;
      D.rage = Math.min(C.RAGE_MAX, D.rage + 22 * C.RAGE_GAIN_MULT);
      D.inv = 18;
      w.stop = Math.round(10 * C.HITSTOP_MULT);
      sfx().parry();
      addBanner(w, 'PHẢN ĐÒN!', D.x, D.y - 125, '#ffd21f', true);
      addFx(w, { type: 'ring', x: D.x, y: D.y - 72, r: 14, maxR: 92, color: '#ffffff', t: 0, max: 16 });
      startMove(w, D, 'slap');
      A.did = true;
      return true;
    }

    // 2. Kiểm tra Đỡ đòn (giữ lùi; đòn low cần ngồi đỡ, đòn high trên không cần đứng đỡ)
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
      D.vx = -D.dir * Math.min(5.5, (spec.kb || 3) * 0.72);
      D.rage = Math.min(C.RAGE_MAX, D.rage + 2.5 * C.RAGE_GAIN_MULT);
      if (!isUlt) A.rage = Math.min(C.RAGE_MAX, A.rage + 2.0 * C.RAGE_GAIN_MULT);
      if (isSp) {
        var chip = Math.max(0.5, spec.dmg * C.CHIP_RATIO * A.pow * C.GLOBAL_DMG_MULT);
        D.hp = Math.max(1, D.hp - chip);
      }
      w.stop = Math.round(4 * C.HITSTOP_MULT);
      sfx().block();
      addFx(w, { type: 'block', x: (A.x + D.x) * 0.5, y: D.y + (spec.hy || -68), t: 0, max: 12 });
      A.did = true;
      return true;
    }

    // 3. Kiểm tra giới hạn tung hứng trên không (Juggle < 5, Tuyệt chiêu bỏ qua)
    if (D.y < 0 && !isUlt && D.jug >= C.MAX_JUGGLE) {
      return false;
    }

    // 4. Tính sát thương (Combo scaling + Counter Hit + Chó Rách passive + Boss pow)
    var isCounter = (D.st === 'atk' && !D.hitDone);
    if (D.st === 'hit' || D.y < 0) {
      D.combo++;
    } else {
      D.combo = 1;
      D.comboDmg = 0;
    }

    var scale = isUlt ? 1 : Math.max(C.COMBO_MIN_SCALE, Math.pow(C.COMBO_DECAY, D.combo - 1));
    var counterM = isCounter ? C.COUNTER_MULT : 1;
    var passiveM = (A.char.passive === 'under30Boost' && A.hp <= A.maxHp * 0.3) ? 1.15 : 1;
    var charScale = A.char.dmgScale || 1;
    var rawDmg = spec.dmg * scale * counterM * A.pow * passiveM * charScale * C.GLOBAL_DMG_MULT;
    var dmg = Math.max(1, Math.round(rawDmg * 10) / 10);

    D.hp = Math.max(0, D.hp - dmg);
    D.comboDmg += dmg;
    D.comboShow = 65;
    D.flash = 8;

    // Nộ (Rage)
    if (!isUlt) A.rage = Math.min(C.RAGE_MAX, A.rage + dmg * 1.05 * C.RAGE_GAIN_MULT);
    D.rage = Math.min(C.RAGE_MAX, D.rage + dmg * 0.95 * C.RAGE_GAIN_MULT);

    // Đẩy lùi & hất tung
    var pushDir = spec.pushDir !== undefined ? spec.pushDir : (A.x <= D.x ? 1 : -1);
    D.vx = pushDir * (spec.kb != null ? spec.kb : 3.2);
    if (spec.lift && spec.lift > 0) {
      D.vy = -spec.lift;
      if (D.y === 0) D.y = -2;
      D.jug++;
    } else if (D.y < 0) {
      D.vy = Math.min(D.vy, -4.4);
      D.jug++;
    }

    if (spec.boxTrap) {
      D.boxHead = 58;
    }

    // Trạng thái bị đánh hoặc KO
    D.st = 'hit';
    D.t = 0;
    D.stun = spec.stun || 20;
    D.parryOn = false;

    if (isCounter) {
      addBanner(w, 'PHẢN ĐÒN!', D.x, D.y - 122, '#ffd21f', true);
    }

    var hitX = clamp((A.x + D.x) * 0.5, D.x - 28, D.x + 28);
    var hitY = D.y + (spec.hy || -68);
    addFx(w, { type: spec.big || isUlt ? 'sparkBig' : 'spark', x: hitX, y: hitY, t: 0, max: spec.big ? 16 : 11 });
    for (var s = 0; s < (spec.big ? 5 : 3); s++) {
      addFx(w, {
        type: 'sweat', x: D.x, y: D.y - 80,
        vx: pushDir * (1.8 + Math.random() * 3.5), vy: -2.5 - Math.random() * 3.2,
        t: 0, max: 22
      });
    }

    if (D.hp <= 0) {
      if (w.mode === 'train') {
        D.hp = D.maxHp;
      } else {
        D.st = 'ko';
        D.t = 0;
        D.vy = -8.5;
        D.vx = pushDir * 6.5;
        w.stop = Math.round(16 * C.HITSTOP_MULT);
        w.shake = 14;
        w.phase = 'ko';
        w.phaseT = 95;
        w.roundWinner = A.slot;
        sfx().ko();
        addFx(w, { type: 'ghost', x: D.x, y: D.y - 70, t: 0, max: 85 });
        addBanner(w, 'HẠ GỤC!', 320 + w.camX, -180, '#ffd21f', true);
        A.did = true;
        return true;
      }
    }

    w.stop = Math.round((spec.big || isUlt ? 9 : 6) * C.HITSTOP_MULT);
    w.shake = spec.big || isUlt ? 8 : 3;
    if (spec.big || isUlt) sfx().hitBig();
    else sfx().hitLight();
    A.did = true;
    return true;
  }

  function hitboxCheck(A, D, rx, hy, tall, bothSides) {
    var dx = D.x - A.x;
    if (!bothSides) {
      if (dx * A.dir < -18) return false;
      if (Math.abs(dx) > rx) return false;
    } else {
      if (Math.abs(dx) > rx) return false;
    }
    var C = cfg();
    var bodyH = (D.st === 'crouch' || (D.st === 'atk' && D.mv === 'sw')) ? C.BODY_H_CROUCH : C.BODY_H_STAND;
    var topY = D.y - bodyH;
    var botY = D.y + 8;
    var atkY = A.y + hy;
    var pad = tall ? 52 : 34;
    return (atkY + pad >= topY && atkY - pad <= botY);
  }

  function spawnProj(w, p) {
    w.projs.push(Object.assign({
      t: 0, max: 140, r: 18, grav: 0, bounce: 0,
      ult: false, dmg: 8, kb: 4, lift: 0, stun: 20, lv: 'mid',
      hitIds: {}, boomerang: false, wave: false, track: false
    }, p));
  }

  // ==================== 19 CHIÊU RIÊNG (SPECIALS) ====================
  function stepSpecial(w, F, O) {
    var sp = F.char.spId;
    var t = F.t;
    var end = 34;

    if (sp === 'brick') {
      end = 34;
      if (t === 10) {
        sfx().shoot();
        spawnProj(w, { owner: F.slot, kind: 'brick', x: F.x + F.dir * 32, y: F.y - 76, vx: F.dir * 6.5, vy: -7.2, grav: 0.36, dmg: 9, kb: 5, lift: 3.5, sp: true });
      }
    } else if (sp === 'heart') {
      end = 32;
      if (t === 9) {
        sfx().shoot();
        spawnProj(w, { owner: F.slot, kind: 'heart', x: F.x + F.dir * 34, y: F.y - 74, vx: F.dir * 7.6, vy: 0, dmg: 8, kb: 4.5, sp: true });
      }
    } else if (sp === 'parry') {
      end = 32;
      F.parryOn = (t >= 3 && t <= 21);
      if (t === 3) addFx(w, { type: 'ring', x: F.x, y: F.y - 74, r: 8, maxR: 48, color: '#ffe47a', t: 0, max: 16 });
    } else if (sp === 'duckHook') {
      end = 32;
      if (t >= 2 && t <= 10) { F.inv = Math.max(F.inv, 2); F.vx = F.dir * 6.2; }
      else F.vx *= 0.72;
      if (t >= 9 && t <= 15 && !F.hitDone) {
        if (hitboxCheck(F, O, 92, -80, true)) {
          F.hitDone = true;
          applyHit(w, F, O, { dmg: 9, kb: 3.2, lift: 8.2, stun: 22, hy: -80, big: true, sp: true });
        }
      }
    } else if (sp === 'longGrab') {
      end = 38;
      if (t >= 8 && t <= 16 && !F.hitDone) {
        if (hitboxCheck(F, O, 231, -74, false)) {
          F.hitDone = true;
          applyHit(w, F, O, { dmg: 9, kb: 7.4, pushDir: -F.dir, lift: 2.5, stun: 26, hy: -74, big: true, sp: true });
        }
      }
    } else if (sp === 'reflect') {
      end = 32;
      if (t >= 4 && t <= 16) {
        for (var i = 0; i < w.projs.length; i++) {
          var pr = w.projs[i];
          if (pr.owner !== F.slot && !pr.ult && Math.abs(pr.x - F.x) < 88 && Math.abs(pr.y - (F.y - 68)) < 68) {
            pr.owner = F.slot;
            pr.vx = -pr.vx * 1.25;
            pr.dmg = Math.round(pr.dmg * 1.3);
            pr.t = 0;
            sfx().parry();
            addBanner(w, 'DỘI ĐẠN!', F.x, F.y - 120, '#9fd0ff', false);
          }
        }
      }
      if (t >= 7 && t <= 13 && !F.hitDone) {
        if (hitboxCheck(F, O, 100, -72, false)) {
          F.hitDone = true;
          applyHit(w, F, O, { dmg: 7, kb: 8.5, lift: 2.5, stun: 20, hy: -72, sp: true });
        }
      }
    } else if (sp === 'taiyaki') {
      end = 34;
      if (t === 10) {
        sfx().shoot();
        spawnProj(w, { owner: F.slot, kind: 'taiyaki', x: F.x + F.dir * 30, y: F.y - 68, vx: F.dir * 5.6, vy: -5.4, grav: 0.34, bounce: 2, dmg: 8, kb: 4.5, sp: true });
      }
    } else if (sp === 'spinJump') {
      end = 36;
      if (t === 4) { F.vy = -6.8; F.vx = F.dir * 5.6; }
      if ((t === 9 || t === 17) && hitboxCheck(F, O, 88, -58, true)) {
        applyHit(w, F, O, { dmg: 5.5, kb: 4, lift: t === 17 ? 5.5 : 2, stun: 20, hy: -58, sp: true, big: t === 17 });
      }
    } else if (sp === 'pointLong') {
      end = 36;
      if (t >= 9 && t <= 16 && !F.hitDone) {
        if (hitboxCheck(F, O, 250, -82, false)) {
          F.hitDone = true;
          applyHit(w, F, O, { dmg: 9, kb: 6.5, lift: 2, stun: 22, hy: -82, big: true, sp: true });
        }
      }
    } else if (sp === 'scooter') {
      end = 38;
      if (t >= 5 && t <= 22) F.vx = F.dir * 7.4;
      else F.vx *= 0.72;
      if (t >= 6 && t <= 22 && !F.hitDone) {
        if (hitboxCheck(F, O, 94, -52, false)) {
          F.hitDone = true;
          applyHit(w, F, O, { dmg: 10, kb: 6.5, lift: 4.8, stun: 22, hy: -52, big: true, sp: true });
        }
      }
    } else if (sp === 'heavySlap') {
      end = 34;
      if (t >= 4 && t <= 9) F.vx = F.dir * 3.8;
      else F.vx *= 0.7;
      if (t >= 8 && t <= 13 && !F.hitDone) {
        if (hitboxCheck(F, O, 108, -76, false)) {
          F.hitDone = true;
          applyHit(w, F, O, { dmg: 11, kb: 7.8, lift: 4.5, stun: 24, hy: -76, big: true, sp: true });
        }
      }
    } else if (sp === 'slashWave') {
      end = 30;
      if (t === 8) {
        sfx().shoot();
        spawnProj(w, { owner: F.slot, kind: 'slash', x: F.x + F.dir * 36, y: F.y - 68, vx: F.dir * 9.5, vy: 0, r: 22, dmg: 8, kb: 5, sp: true });
      }
    } else if (sp === 'slipper') {
      end = 32;
      if (t === 9) {
        sfx().shoot();
        spawnProj(w, { owner: F.slot, kind: 'slipper', x: F.x + F.dir * 32, y: F.y - 70, vx: F.dir * 8.2, vy: 0, boomerang: true, dir0: F.dir, dmg: 6, kb: 3.5, sp: true, max: 92 });
      }
    } else if (sp === 'lolWave') {
      end = 32;
      if (t === 9) {
        sfx().shoot();
        spawnProj(w, { owner: F.slot, kind: 'lol', x: F.x + F.dir * 34, y: F.y - 72, vx: F.dir * 5.2, vy: 0, baseY: F.y - 72, wave: true, r: 16, dmg: 9, kb: 5, sp: true, max: 130 });
      }
    } else if (sp === 'rapid5') {
      end = 36;
      if (t <= 6) F.inv = Math.max(F.inv, 2);
      if (t >= 7 && t <= 23) F.vx = F.dir * 2.2;
      else F.vx *= 0.7;
      if ((t === 7 || t === 11 || t === 15 || t === 19 || t === 23) && hitboxCheck(F, O, 96, -72, false)) {
        var last = t === 23;
        applyHit(w, F, O, { dmg: 2.6, kb: last ? 6.5 : 1.4, lift: last ? 5.2 : 0, stun: 18, hy: -72, big: last, sp: true });
      }
    } else if (sp === 'shrugWalk') {
      end = 32;
      F.phase = (t >= 3 && t <= 20);
      if (t >= 3 && t <= 18) { F.inv = Math.max(F.inv, 2); F.vx = F.dir * 5.4; }
      else F.vx *= 0.7;
      if (t >= 6 && t <= 18 && !F.hitDone && Math.abs(O.x - F.x) < 62 && Math.abs(O.y - F.y) < 60) {
        F.hitDone = true;
        applyHit(w, F, O, { dmg: 9, kb: 5.5, lift: 3.8, stun: 22, hy: -68, big: true, sp: true });
      }
    } else if (sp === 'seeds') {
      end = 34;
      if (t === 6 || t === 10 || t === 14 || t === 18 || t === 22) {
        sfx().shoot();
        spawnProj(w, { owner: F.slot, kind: 'seed', x: F.x + F.dir * 32, y: F.y - 70 + ((t % 3) - 1) * 8, vx: F.dir * 8.8, vy: 0, r: 10, dmg: 2.5, kb: 2.2, stun: 14, sp: true, max: 80 });
      }
    } else if (sp === 'hairFlip') {
      end = 32;
      if (t >= 5 && t <= 15) {
        for (var j = w.projs.length - 1; j >= 0; j--) {
          var p2 = w.projs[j];
          if (p2.owner !== F.slot && !p2.ult && Math.abs(p2.x - F.x) < 135) {
            addFx(w, { type: 'spark', x: p2.x, y: p2.y, t: 0, max: 10 });
            w.projs.splice(j, 1);
            sfx().block();
          }
        }
      }
      if (t >= 7 && t <= 14 && !F.hitDone) {
        if (hitboxCheck(F, O, 126, -78, true)) {
          F.hitDone = true;
          applyHit(w, F, O, { dmg: 9, kb: 8.5, lift: 3.5, stun: 22, hy: -78, big: true, sp: true });
        }
      }
    } else if (sp === 'boxTrap') {
      end = 36;
      if (t === 10) {
        sfx().shoot();
        spawnProj(w, { owner: F.slot, kind: 'box', x: F.x + F.dir * 32, y: F.y - 76, vx: F.dir * 6.0, vy: -7.5, grav: 0.36, r: 22, dmg: 7, kb: 1.2, stun: 38, boxTrap: true, sp: true });
      }
    }

    if (t >= end) {
      F.st = F.y < 0 ? 'jump' : 'idle';
      F.mv = null; F.t = 0; F.parryOn = false; F.phase = false;
    }
  }

  // ==================== 19 TUYỆT CHIÊU (ULTIMATES) ====================
  function stepUltimate(w, F, O) {
    var ult = F.char.ultId;
    var t = F.t;
    var end = 64;

    if (ult === 'wail') {
      end = 68;
      if (t >= 12 && t <= 54 && (t - 12) % 7 === 0) {
        addFx(w, { type: 'ring', x: F.x, y: F.y - 54, r: 20, maxR: 235, color: '#8fd0ff', t: 0, max: 16 });
        if (Math.abs(O.x - F.x) < 235 && Math.abs(O.y - F.y) < 120) {
          var fin = t >= 47;
          applyHit(w, F, O, { dmg: 4.8, kb: fin ? 8 : 2.2, lift: fin ? 8 : 2, stun: 24, hy: -68, ult: true, big: fin });
        }
      }
    } else if (ult === 'village') {
      end = 56;
      if (t >= 10 && t <= 45 && (t - 10) % 5 === 0) {
        var idx = Math.floor((t - 10) / 5);
        var startX = F.dir === 1 ? Math.max(10, w.camX - 30) : Math.min(cfg().STAGE - 10, w.camX + 670);
        spawnProj(w, { owner: F.slot, kind: 'runner', x: startX, y: -44 - (idx % 2) * 18, vx: F.dir * (9.5 + (idx % 3)), vy: 0, r: 26, dmg: 4.5, kb: 4.5, lift: 3.5, ult: true, max: 110 });
      }
    } else if (ult === 'laser') {
      end = 62;
      if (t >= 12 && t <= 48 && (t - 12) % 6 === 0) {
        // Tia sáng ngang đầu — ngồi xuống sẽ né được!
        var crouching = (O.st === 'crouch' || (O.st === 'atk' && O.mv === 'sw'));
        if (!crouching && (O.x - F.x) * F.dir > -10) {
          applyHit(w, F, O, { dmg: 5.5, kb: 4.5, lift: t >= 42 ? 6.5 : 1, stun: 24, hy: -88, ult: true, big: true });
        }
      }
    } else if (ult === 'box7') {
      end = 74;
      if (t >= 6 && t <= 18 && !F.lockConfirm) {
        F.vx = F.dir * 8.6;
        if (hitboxCheck(F, O, 88, -72, false)) {
          F.lockConfirm = true;
          F.vx = 0;
          applyHit(w, F, O, { dmg: 4, kb: 0.8, lift: 0, stun: 34, hy: -72, ult: true });
        }
      } else if (F.lockConfirm) {
        F.vx = F.dir * 1.4;
        if (t === 22 || t === 28 || t === 34 || t === 40 || t === 46 || t === 54) {
          var is7 = t === 54;
          if (hitboxCheck(F, O, 108, -74, true)) {
            applyHit(w, F, O, { dmg: is7 ? 9.5 : 3.8, kb: is7 ? 9 : 1.0, lift: is7 ? 9 : 0.8, stun: 26, hy: -74, ult: true, big: is7 });
          }
        }
      } else {
        F.vx *= 0.78;
        if (t > 36) end = 36;
      }
    } else if (ult === 'fishSpin') {
      end = 66;
      if (t >= 10 && t <= 52) F.vx = F.dir * 3.8;
      else F.vx *= 0.75;
      if (t >= 12 && t <= 52 && (t - 12) % 7 === 0) {
        if (hitboxCheck(F, O, 138, -68, true, true)) {
          var fEnd = t >= 47;
          applyHit(w, F, O, { dmg: 5.0, kb: fEnd ? 9 : 2.8, lift: fEnd ? 7.5 : 2, stun: 24, hy: -68, ult: true, big: fEnd });
        }
      }
    } else if (ult === 'moneyRain') {
      end = 60;
      if (t >= 10 && t <= 46 && (t - 10) % 4 === 0) {
        var mx = clamp(O.x + (Math.random() - 0.5) * 190, 40, cfg().STAGE - 40);
        spawnProj(w, { owner: F.slot, kind: 'money', x: mx, y: -310, vx: (Math.random() - 0.5) * 1.4, vy: 7.4, grav: 0.14, r: 22, dmg: 4.5, kb: 2.2, lift: 2.5, ult: true, max: 75 });
      }
    } else if (ult === 'roller') {
      end = 78;
      F.phase = (t >= 8 && t <= 66);
      if (t >= 8 && t <= 66) {
        var pass = Math.floor((t - 8) / 12);
        var moveDir = (pass % 2 === 0) ? F.dir : -F.dir;
        F.vx = moveDir * 10.2;
        if ((t - 8) % 12 === 3 || (t - 8) % 12 === 7) {
          if (Math.abs(O.x - F.x) < 76 && Math.abs(O.y - F.y) < 78) {
            var lastPass = pass >= 4;
            applyHit(w, F, O, { dmg: 5.8, kb: lastPass ? 8.5 : 3.2, lift: lastPass ? 8 : 3, stun: 24, hy: -52, ult: true, big: lastPass });
          }
        }
      } else F.vx *= 0.72;
    } else if (ult === 'truck') {
      end = 56;
      if (t === 10) {
        var tx = F.dir === 1 ? Math.max(10, w.camX - 70) : Math.min(cfg().STAGE - 10, w.camX + 710);
        spawnProj(w, { owner: F.slot, kind: 'truck', x: tx, y: -56, vx: F.dir * 10.8, vy: 0, r: 54, dmg: 6.8, kb: 8.5, lift: 7.5, multiHit: 4, ult: true, max: 95 });
      }
    } else if (ult === 'aura') {
      end = 60;
      if (t === 12 || t === 24 || t === 36 || t === 48) {
        addFx(w, { type: 'ring', x: F.x, y: F.y - 68, r: 22, maxR: 205, color: '#ff82c4', t: 0, max: 16 });
        if (Math.abs(O.x - F.x) < 205 && Math.abs(O.y - F.y) < 130) {
          applyHit(w, F, O, { dmg: 7.2, kb: t === 48 ? 9.5 : 3.5, lift: t === 48 ? 8 : 2.5, stun: 24, hy: -68, ult: true, big: true });
        }
      }
    } else if (ult === 'feral' || ult === 'slapRush') {
      end = 70;
      var rushSpd = ult === 'feral' ? 9.0 : 7.6;
      if (t >= 6 && t <= 20 && !F.lockConfirm) {
        F.vx = F.dir * rushSpd;
        if (hitboxCheck(F, O, 94, -68, false)) {
          F.lockConfirm = true; F.vx = 0;
          applyHit(w, F, O, { dmg: 4.5, kb: 1.0, stun: 34, hy: -68, ult: true });
        }
      } else if (F.lockConfirm) {
        F.vx = F.dir * 1.6;
        if (t === 24 || t === 31 || t === 38 || t === 45 || t === 54) {
          var fin2 = t === 54;
          if (hitboxCheck(F, O, 112, -72, true)) {
            applyHit(w, F, O, { dmg: fin2 ? 9.0 : 4.6, kb: fin2 ? 9.2 : 1.1, lift: fin2 ? 8.5 : 1.2, stun: 26, hy: -72, ult: true, big: fin2 });
          }
        }
      } else {
        F.vx *= 0.78;
        if (t > 36) end = 36;
      }
    } else if (ult === 'knifeRush') {
      end = 68;
      if (t <= 16) {
        F.inv = Math.max(F.inv, 2);
        F.vx = 0;
        if (t === 8) addFx(w, { type: 'sparkBig', x: F.x + F.dir * 26, y: F.y - 72, t: 0, max: 14 });
      } else if (t <= 52) {
        F.vx = F.dir * 6.8;
        if (t === 20 || t === 27 || t === 34 || t === 41 || t === 48) {
          if (hitboxCheck(F, O, 115, -72, true)) {
            var kEnd = t === 48;
            applyHit(w, F, O, { dmg: 5.8, kb: kEnd ? 9 : 2.6, lift: kEnd ? 8 : 2, stun: 24, hy: -72, ult: true, big: kEnd });
          }
        }
      } else F.vx *= 0.72;
    } else if (ult === 'riceRain') {
      end = 62;
      if (t >= 10 && t <= 46 && (t - 10) % 4 === 0) {
        var rx = clamp(F.x - F.dir * 90 + (Math.random() - 0.5) * 80, 30, cfg().STAGE - 30);
        spawnProj(w, { owner: F.slot, kind: 'rice', x: rx, y: -260 - Math.random() * 50, vx: F.dir * (4.5 + Math.random() * 3.8), vy: 4.5, grav: 0.25, r: 22, dmg: 4.4, kb: 3.5, lift: 3, ult: true, max: 90 });
      }
    } else if (ult === 'lolStorm') {
      end = 66;
      if (t >= 10 && t <= 46 && (t - 10) % 4 === 0) {
        sfx().shoot();
        spawnProj(w, { owner: F.slot, kind: 'lol', x: F.x + F.dir * 34, y: F.y - 68 + ((t % 3) - 1) * 20, vx: F.dir * 8.2, vy: 0, r: 18, dmg: 2.8, kb: 2.2, stun: 18, ult: true, max: 95 });
      }
      if (t === 52) {
        sfx().hitBig();
        spawnProj(w, { owner: F.slot, kind: 'lolBig', x: F.x + F.dir * 42, y: F.y - 74, vx: F.dir * 6.4, vy: 0, r: 40, dmg: 11, kb: 9.5, lift: 7.5, stun: 28, ult: true, max: 110 });
      }
    } else if (ult === 'scream') {
      end = 60;
      if (t >= 12 && t <= 44 && (t - 12) % 8 === 0) {
        if (hitboxCheck(F, O, 290, -76, true)) {
          var sEnd = t >= 44;
          applyHit(w, F, O, { dmg: 6.2, kb: sEnd ? 10 : 3.5, lift: sEnd ? 7.5 : 2, stun: 24, hy: -76, ult: true, big: true });
        }
      }
    } else if (ult === 'lofiSwap') {
      end = 74;
      F.phase = true;
      if (t === 10) {
        addFx(w, { type: 'ring', x: F.x, y: F.y - 64, r: 18, maxR: 250, color: '#b48cff', t: 0, max: 24 });
        if (Math.abs(O.x - F.x) < 250) {
          applyHit(w, F, O, { dmg: 3, kb: 0.4, stun: 36, hy: -68, ult: true });
          F.lockConfirm = true;
        }
      }
      if (F.lockConfirm && (t === 22 || t === 34 || t === 46 || t === 58)) {
        var side = (t === 22 || t === 46) ? -1 : 1;
        F.x = clamp(O.x + side * 66, cfg().CLAMP_MIN, cfg().CLAMP_MAX);
        F.dir = O.x >= F.x ? 1 : -1;
        var lEnd = t === 58;
        applyHit(w, F, O, { dmg: 6.8, kb: lEnd ? 9.5 : 1.2, lift: lEnd ? 8.5 : 1.5, stun: 26, hy: -70, ult: true, big: lEnd });
      }
    } else if (ult === 'camera') {
      end = 68;
      if (t === 8) addBanner(w, '3...', F.x, F.y - 126, '#fff8e4', false);
      if (t === 16) addBanner(w, '2...', F.x, F.y - 126, '#fff8e4', false);
      if (t === 24) addBanner(w, '1... CHỤP!', F.x, F.y - 126, '#ffd21f', true);
      if (t >= 26 && t <= 56 && (t - 26) % 5 === 0) {
        addFx(w, { type: 'flash', x: O.x, y: O.y - 72, t: 0, max: 9 });
        if ((O.x - F.x) * F.dir > -40 && Math.abs(O.x - F.x) < 340) {
          var cEnd = t >= 56;
          applyHit(w, F, O, { dmg: cEnd ? 8 : 3.8, kb: cEnd ? 9 : 1.2, lift: cEnd ? 8 : 1.5, stun: 24, hy: -72, ult: true, big: cEnd });
        }
      }
    } else if (ult === 'storm') {
      end = 64;
      if (t === 10) {
        spawnProj(w, { owner: F.slot, kind: 'cloud', x: O.x, y: -230, vx: 0, vy: 0, track: true, r: 46, dmg: 18, kb: 6, lift: 8.5, ult: true, max: 58 });
      }
    } else if (ult === 'qRain') {
      end = 62;
      if (t >= 10 && t <= 46 && (t - 10) % 6 === 0) {
        var qx = clamp(O.x + (Math.random() - 0.5) * 110, 40, cfg().STAGE - 40);
        spawnProj(w, { owner: F.slot, kind: 'qmark', x: qx, y: -280, vx: 0, vy: 7.2, grav: 0.16, r: 24, dmg: 4.8, kb: 2.5, lift: 3.2, ult: true, max: 75 });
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
    if (F.comboShow > 0) F.comboShow--;
    if (F.trailHp > F.hp) F.trailHp = Math.max(F.hp, F.trailHp - 0.45);
    else F.trailHp = F.hp;

    F.t++;

    // Đang bị hạ gục (KO)
    if (F.st === 'ko') {
      F.vy += C.GRAVITY;
      F.x += F.vx;
      F.y += F.vy;
      if (F.y >= 0) { F.y = 0; F.vy = 0; F.vx *= 0.72; }
      F.x = clamp(F.x, C.CLAMP_MIN, C.CLAMP_MAX);
      return;
    }

    // Đang ăn đòn / bị choáng
    if (F.st === 'hit') {
      F.vy += C.GRAVITY;
      F.x += F.vx;
      F.y += F.vy;
      F.vx *= (F.y < 0 ? 0.96 : 0.82);
      if (F.y >= 0) {
        F.y = 0;
        if (F.vy > 4.2 && F.jug > 0) {
          // Té ngã xuống sàn -> Knockdown
          F.vy = 0;
          F.st = 'down';
          F.t = 0;
          F.jug = 0;
          F.combo = 0;
          addFx(w, { type: 'dust', x: F.x, y: 0, t: 0, max: 14 });
        } else {
          F.vy = 0;
          if (F.t >= F.stun) {
            F.st = 'idle'; F.t = 0; F.jug = 0; F.combo = 0;
          }
        }
      }
      F.x = clamp(F.x, C.CLAMP_MIN, C.CLAMP_MAX);
      return;
    }

    // Nằm sàn -> bật dậy bất tử
    if (F.st === 'down') {
      F.vx *= 0.75;
      F.x = clamp(F.x + F.vx, C.CLAMP_MIN, C.CLAMP_MAX);
      if (F.t >= C.KNOCKDOWN_FRAMES) {
        F.st = 'idle'; F.t = 0; F.inv = C.WAKEUP_INV;
      }
      return;
    }

    // Đỡ đòn
    if (F.st === 'block') {
      F.vx *= 0.78;
      F.x = clamp(F.x + F.vx, C.CLAMP_MIN, C.CLAMP_MAX);
      if (F.t >= F.stun) {
        F.st = inp.down ? 'crouch' : 'idle';
        F.t = 0;
      }
      return;
    }

    // Lướt tới / lùi né
    if (F.st === 'dashF' || F.st === 'dashB') {
      F.x = clamp(F.x + F.vx, C.CLAMP_MIN, C.CLAMP_MAX);
      if (F.st === 'dashF') {
        var actDuringDash = popAct(F, function (k) { return k === 'k' || k === 'fk' || k === 'ult'; });
        if (actDuringDash === 'ult') { startMove(w, F, 'ult'); return; }
        if (actDuringDash === 'k' || actDuringDash === 'fk') { startMove(w, F, 'fk'); return; }
      }
      if (F.t >= C.DASH_FRAMES) {
        F.st = 'idle'; F.t = 0; F.vx = 0;
      }
      return;
    }

    // Đang ra đòn (Normal / Special / Ult)
    if (F.st === 'atk') {
      if (F.mv === 'sp') {
        stepSpecial(w, F, O);
      } else if (F.mv === 'ult') {
        stepUltimate(w, F, O);
      } else {
        var m = getMoveData(F, F.mv);
        if (F.mv === 'fk') {
          F.vy += C.GRAVITY * 0.75;
          F.x += F.vx; F.y += F.vy;
          if (F.y >= 0) {
            F.y = 0; F.vy = 0; F.vx *= 0.6;
            if (F.t > 12) F.t = Math.max(F.t, m.end - (F.did ? 4 : 14));
          }
        } else if (m.air) {
          F.vy += C.GRAVITY;
          F.x += F.vx; F.y += F.vy;
          if (F.y >= 0) {
            F.y = 0; F.vy = 0; F.vx = 0;
            F.st = 'idle'; F.mv = null; F.t = 0;
            return;
          }
        } else {
          F.vx *= 0.75;
          F.x += F.vx;
        }

        // Gây sát thương trong khung active
        if (F.t >= m.a0 && F.t <= m.a1 && !F.hitDone) {
          if (hitboxCheck(F, O, m.rx, m.hy, m.tall, false)) {
            F.hitDone = true;
            applyHit(w, F, O, m);
          }
        }

        // Hit-confirm chain & cancel sang Special / Ult
        if (F.did && !m.air) {
          var cancelAct = popAct(F, function (kind) {
            if (kind === 'ult' && F.rage >= C.RAGE_MAX) return true;
            if (kind === 'sp' && !m.noSpCancel) return true;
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

      // Trọng lực cho các chiêu đặc biệt nhảy lên
      if (F.y < 0 && F.mv !== 'fk' && !(F.mv && C.MOVES[F.mv] && C.MOVES[F.mv].air)) {
        F.vy += C.GRAVITY;
        F.y += F.vy;
        if (F.y >= 0) { F.y = 0; F.vy = 0; }
      }
      if (F.mv === 'sp' || F.mv === 'ult') {
        F.x += F.vx;
      }
      F.x = clamp(F.x, C.CLAMP_MIN, C.CLAMP_MAX);
      return;
    }

    // Tự quay mặt về phía đối thủ khi đang đứng / đi / ngồi
    if (F.y === 0) {
      F.dir = O.x >= F.x ? 1 : -1;
    }

    // Đang trên không (Jump)
    if (F.y < 0 || F.st === 'jump') {
      var airAct = popAct(F, function (k) { return k === 'p' || k === 'k'; });
      if (airAct === 'p') { startMove(w, F, 'jp'); return; }
      if (airAct === 'k') { startMove(w, F, 'jk'); return; }
      F.vy += C.GRAVITY;
      F.x += F.vx; F.y += F.vy;
      if (F.y >= 0) {
        F.y = 0; F.vy = 0; F.vx = 0; F.st = 'idle'; F.t = 0;
        addFx(w, { type: 'dust', x: F.x, y: 0, t: 0, max: 10 });
      }
      F.x = clamp(F.x, C.CLAMP_MIN, C.CLAMP_MAX);
      return;
    }

    // Nhận lệnh ra đòn từ trạng thái tự do trên mặt đất
    var act = popAct(F);
    if (act === 'ult' && F.rage >= C.RAGE_MAX) { startMove(w, F, 'ult'); return; }
    if (act === 'sp') { startMove(w, F, 'sp'); return; }
    if (act === 'fk') { startMove(w, F, 'fk'); return; }
    if (act === 'p') { startMove(w, F, inp.down ? 'up' : 'p1'); return; }
    if (act === 'k') { startMove(w, F, inp.down ? 'sw' : 'k1'); return; }

    // Lướt tới / Lùi né
    if (inp.dashCmd === 1) {
      F.st = 'dashF'; F.t = 0; F.vx = F.dir * C.DASH_FWD_VX;
      sfx().dash();
      addFx(w, { type: 'dust', x: F.x, y: 0, t: 0, max: 12 });
      return;
    }
    if (inp.dashCmd === -1) {
      F.st = 'dashB'; F.t = 0; F.vx = -F.dir * Math.abs(C.DASH_BACK_VX); F.inv = C.BACKDASH_INV;
      sfx().dash();
      addFx(w, { type: 'dust', x: F.x, y: 0, t: 0, max: 12 });
      return;
    }

    // Nhảy
    if (F.jumpBuf > 0) {
      F.jumpBuf = 0;
      F.st = 'jump'; F.t = 0;
      F.vy = C.JUMP_VY;
      F.vx = inp.fwd ? F.dir * C.JUMP_VX : (inp.back ? -F.dir * C.JUMP_VX : 0);
      F.y = -1;
      sfx().jump();
      addFx(w, { type: 'dust', x: F.x, y: 0, t: 0, max: 10 });
      return;
    }

    // Ngồi / Đi bộ / Đứng im
    if (inp.down) {
      F.st = 'crouch'; F.vx = 0;
    } else if (inp.fwd) {
      F.st = 'walk'; F.vx = F.dir * F.char.spd;
      F.x = clamp(F.x + F.vx, C.CLAMP_MIN, C.CLAMP_MAX);
    } else if (inp.back) {
      F.st = 'walk'; F.vx = -F.dir * F.char.backSpd;
      F.x = clamp(F.x + F.vx, C.CLAMP_MIN, C.CLAMP_MAX);
    } else {
      F.st = 'idle'; F.vx = 0;
    }
  }

  function stepProjectiles(w) {
    var C = cfg();
    // 1. Đạn thường của 2 bên đụng nhau thì triệt tiêu
    for (var i = w.projs.length - 1; i >= 0; i--) {
      var a = w.projs[i];
      if (!a || a.ult) continue;
      for (var j = i - 1; j >= 0; j--) {
        var b = w.projs[j];
        if (!b || b.ult || a.owner === b.owner) continue;
        if (Math.abs(a.x - b.x) < 26 && Math.abs(a.y - b.y) < 40) {
          addFx(w, { type: 'spark', x: (a.x + b.x) * 0.5, y: (a.y + b.y) * 0.5, t: 0, max: 12 });
          sfx().block();
          w.projs.splice(i, 1);
          w.projs.splice(j, 1);
          i--;
          break;
        }
      }
    }

    // 2. Cập nhật vị trí & va chạm
    for (var k = w.projs.length - 1; k >= 0; k--) {
      var p = w.projs[k];
      p.t++;
      var A = w.f[p.owner];
      var D = w.f[1 - p.owner];

      if (p.track) {
        // Đám mây Suy của Ngựa Dựa Tường bám trên đầu rồi giáng sét
        p.x += (D.x - p.x) * 0.14;
        if (p.t === 14 || p.t === 24 || p.t === 34) {
          if (Math.abs(D.x - p.x) < 62) {
            applyHit(w, A, D, { dmg: 3.5, kb: 1, stun: 18, hy: -70, ult: true });
          }
        }
        if (p.t === 44) {
          p.strike = true;
          sfx().hitBig();
          w.shake = 12;
          if (Math.abs(D.x - p.x) < 76) {
            applyHit(w, A, D, { dmg: 18, kb: 6.5, lift: 9, stun: 28, hy: -70, ult: true, big: true });
          }
        }
        if (p.t >= p.max) w.projs.splice(k, 1);
        continue;
      }

      if (p.boomerang) {
        if (p.t === 22) { p.vx = -p.vx; p.hitIds = {}; }
      }
      if (p.wave) {
        p.y = p.baseY + Math.sin(p.t * 0.24) * 24;
        p.r = Math.min(34, 16 + p.t * 0.22);
      }
      if (p.grav) p.vy += p.grav;
      p.x += p.vx;
      p.y += p.vy;

      if (p.y >= -10 && p.bounce > 0) {
        p.y = -10;
        p.vy = -Math.abs(p.vy) * 0.72;
        p.bounce--;
      } else if (p.y >= 2 && p.grav > 0 && p.bounce === 0) {
        addFx(w, { type: 'dust', x: p.x, y: 0, t: 0, max: 10 });
        w.projs.splice(k, 1);
        continue;
      }

      // Kiểm tra chạm đối thủ
      var bodyH = D.st === 'crouch' ? C.BODY_H_CROUCH : C.BODY_H_STAND;
      var dy = Math.abs(p.y - (D.y - bodyH * 0.5));
      var dx = Math.abs(p.x - D.x);
      var hitKey = p.multiHit ? Math.floor(p.t / 7) : 0;
      if (dx < p.r + 24 && dy < p.r + bodyH * 0.5 && !p.hitIds[hitKey]) {
        p.hitIds[hitKey] = true;
        applyHit(w, A, D, {
          dmg: p.dmg, kb: p.kb, lift: p.lift, stun: p.stun,
          hy: p.y - D.y, sp: true, ult: p.ult, big: p.ult || p.r >= 26,
          boxTrap: p.boxTrap, pushDir: p.vx >= 0 ? 1 : -1
        });
        if (!p.multiHit && !p.boomerang && p.kind !== 'runner') {
          w.projs.splice(k, 1);
          continue;
        }
      }

      if (p.t >= p.max || p.x < -120 || p.x > C.STAGE + 120) {
        w.projs.splice(k, 1);
      }
    }
  }

  function resolveSeparation(w) {
    var C = cfg();
    var a = w.f[0], b = w.f[1];
    if (a.st === 'ko' || b.st === 'ko' || a.st === 'down' || b.st === 'down') return;
    if (a.phase || b.phase) return;
    if (Math.abs(a.y - b.y) > 76) return;

    var dx = b.x - a.x;
    var dist = Math.abs(dx);
    if (dist < C.MIN_SEP) {
      var push = (C.MIN_SEP - dist) * 0.5;
      var sign = dx === 0 ? (a.dir || 1) : (dx > 0 ? 1 : -1);
      a.x = clamp(a.x - sign * push, C.CLAMP_MIN, C.CLAMP_MAX);
      b.x = clamp(b.x + sign * push, C.CLAMP_MIN, C.CLAMP_MAX);
    }

    // Giới hạn độ giãn tối đa của camera (max tether 560px)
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

  // ==================== AI 3 CẤP ĐỘ ====================
  function computeAI(w, slot) {
    var out = { l: false, r: false, u: false, d: false, p: false, k: false, x: false, sp: false };
    var F = w.f[slot];
    var O = w.f[1 - slot];
    var C = cfg();

    if (w.mode === 'train' && slot === 1) {
      if (w.trainGuard) {
        if (F.dir === 1) out.l = true; else out.r = true;
      }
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

    // Phản xạ đỡ khi đối thủ đang ra đòn hoặc có đạn bay tới
    var incomingProj = w.projs.some(function (p) { return p.owner !== slot && Math.abs(p.x - F.x) < 120; });
    if ((O.st === 'atk' && dist < 135) || incomingProj) {
      if (Math.random() < lvCfg.guard * 0.18) {
        ai.holdBack = 14 + Math.floor(Math.random() * 10);
        if (O.mv === 'sw') ai.holdDown = ai.holdBack;
        return out;
      }
    }

    // Nối combo khi vừa đánh trúng
    if (F.st === 'atk' && F.did && Math.random() < lvCfg.aggro) {
      if (F.rage >= C.RAGE_MAX && Math.random() < lvCfg.ultRate) { out.x = true; return out; }
      if (F.mv === 'p1' || F.mv === 'p2') {
        if (Math.random() < 0.65) out.p = true; else out.k = true;
        return out;
      }
      if (F.mv === 'k1' && Math.random() < 0.6) { out.k = true; return out; }
    }

    if (ai.cd > 0) {
      ai.cd--;
      // Giữ chuyển động tiếp cận mượt mà
      if (dist > 95) {
        if (toO === 1) out.r = true; else out.l = true;
      }
      return out;
    }

    ai.cd = Math.max(3, Math.floor(lvCfg.react * (0.6 + Math.random() * 0.8)));

    // Đầy nộ thì ưu tiên xả Tuyệt chiêu
    if (F.rage >= C.RAGE_MAX && dist < 280 && Math.random() < lvCfg.ultRate) {
      out.x = true;
      return out;
    }

    // Tầm xa: dùng Chiêu riêng hoặc áp sát / nhảy
    if (dist > 140) {
      if (Math.random() < lvCfg.spRate) {
        out.sp = true;
      } else if (Math.random() < 0.14) {
        out.u = true;
        if (toO === 1) out.r = true; else out.l = true;
      } else {
        if (toO === 1) out.r = true; else out.l = true;
      }
      return out;
    }

    // Tầm gần: ra đòn đa dạng
    if (Math.random() < lvCfg.aggro) {
      var r = Math.random();
      if (r < 0.34) out.p = true;
      else if (r < 0.56) out.k = true;
      else if (r < 0.70) { out.d = true; out.k = true; }
      else if (r < 0.82) { out.d = true; out.p = true; }
      else out.sp = true;
    } else {
      // Lùi giữ khoảng cách
      ai.holdBack = 12;
    }
    return out;
  }

  // ==================== VÒNG LẶP 1 FRAME (60Hz) ====================
  function step(w, in0, in1) {
    w.frame++;
    if (w.shake > 0) w.shake = Math.max(0, w.shake - 0.9);

    // Cập nhật FX & Banners ngay cả khi hitstop
    for (var i = w.fx.length - 1; i >= 0; i--) {
      var fx = w.fx[i];
      fx.t++;
      if (fx.vx) fx.x += fx.vx;
      if (fx.vy) { fx.y += fx.vy; if (fx.type === 'sweat') fx.vy += 0.22; }
      if (fx.type === 'ghost') fx.y -= 1.2;
      if (fx.t >= fx.max) w.fx.splice(i, 1);
    }
    for (var b = w.banners.length - 1; b >= 0; b--) {
      w.banners[b].t++;
      w.banners[b].y -= 0.45;
      if (w.banners[b].t >= w.banners[b].max) w.banners.splice(b, 1);
    }

    // Màn giới thiệu VS & HIỆP X
    if (w.phase === 'vs') {
      w.phaseT--;
      if (w.phaseT <= 0) {
        w.phase = 'intro';
        w.phaseT = 56;
        sfx().roundStart();
      }
      return;
    }
    if (w.phase === 'intro') {
      w.phaseT--;
      updateCamera(w);
      if (w.phaseT <= 0) w.phase = 'fight';
      return;
    }

    // Chớp tối khi xả Tuyệt chiêu
    if (w.dark > 0) {
      w.dark--;
      if (w.dark > 20) return; // Đóng băng ngắn lúc hiện cắt cảnh tên tuyệt chiêu
    }

    if (w.stop > 0) {
      w.stop--;
      return;
    }

    if (w.phase === 'ko') {
      w.phaseT--;
      // Cho nhân vật bị KO rơi xuống sàn
      if (w.frame % 2 === 0) {
        stepFighter(w, w.f[0], w.f[1], {});
        stepFighter(w, w.f[1], w.f[0], {});
      }
      updateCamera(w);
      if (w.phaseT <= 0) {
        finishRound(w);
      }
      return;
    }

    if (w.phase === 'over') return;

    // Training Mode: tự hồi máu bao cát khi hết combo
    if (w.mode === 'train') {
      var dummy = w.f[1];
      if (dummy.st === 'idle' && dummy.hp < dummy.maxHp && dummy.comboShow <= 0) {
        dummy.hp = Math.min(dummy.maxHp, dummy.hp + 1.8);
      }
    }

    // Đếm giờ hiệp đấu
    if (w.timerFrames > 0) {
      w.timerFrames--;
      if (w.timerFrames === 0) {
        var r0 = w.f[0].hp / w.f[0].maxHp;
        var r1 = w.f[1].hp / w.f[1].maxHp;
        w.roundWinner = r0 >= r1 ? 0 : 1;
        w.phase = 'ko';
        w.phaseT = 65;
        addBanner(w, 'HẾT GIỜ!', 320 + w.camX, -180, '#ffd21f', true);
        sfx().ko();
        return;
      }
    }

    // Bước mô phỏng 2 đấu thủ + đạn + đẩy thân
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
      if (w.roundWinner === 0) {
        w.bossStreak++;
        w.winner = 0; // App sẽ tự chuyển sang trùm kế tiếp
        w.phase = 'bossNext';
      } else {
        w.winner = 1;
        w.phase = 'over';
      }
      return;
    }

    if (w.roundWinner === 0 || w.roundWinner === 1) {
      w.wins[w.roundWinner]++;
    }
    if (w.wins[0] >= C.ROUNDS_TO_WIN || w.wins[1] >= C.ROUNDS_TO_WIN) {
      w.winner = w.wins[0] >= C.ROUNDS_TO_WIN ? 0 : 1;
      w.f[w.winner].st = 'win';
      w.phase = 'over';
      sfx().victory();
    } else {
      // Sang hiệp tiếp theo, giữ nguyên Nộ còn dư!
      var rage0 = w.f[0].rage;
      var rage1 = w.f[1].rage;
      var next = createWorld({
        mode: w.mode, arena: w.arena, diff: w.diff,
        c0: w.f[0].id, c1: w.f[1].id,
        n0: w.f[0].owner, n1: w.f[1].owner,
        round: w.round + 1, wins: w.wins,
        rage0: rage0, rage1: rage1, skipVs: true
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
