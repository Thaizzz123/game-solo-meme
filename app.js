/* ============================================================================
 * app.js — ĐIỀU KHIỂN MÀN HÌNH, CÁC CHẾ ĐỘ CHƠI, CẢM ỨNG & XƯỞNG TÙY CHỈNH
 * ============================================================================ */

(function () {
  var G = window.GAME;
  var R = G.Renderer;
  var E = G.Engine;
  var A = G.Audio;

  // --- Trạng thái UI ---
  var state = {
    screen: 'home',
    tab: 'vs',
    mode: 'bot', // bot | boss | two | train | tour
    activeSlot: 0,
    pick: ['xanh', 'do'],
    arena: 'cho',
    arenaRandom: false,
    diff: 1,
    world: null,
    rafId: 0,
    animT: 0,
    lastTs: 0,
    accum: 0,
    bossStreak: 0,
    bestBoss: 0,
    tourQueue: [],
    tourRound: 0,
    trainGuard: false,
    trainBox: false
  };

  // --- Trạng thái bàn phím & cảm ứng ---
  var keys = {};
  var touchIn = { l: false, r: false, u: false, d: false, p: false, k: false, x: false, sp: false };

  function $(id) { return document.getElementById(id); }

  function loadStats() {
    try {
      state.bestBoss = parseInt(localStorage.getItem('mdk_best_boss_v1') || '0', 10) || 0;
      var savedNick = localStorage.getItem('mdk_nick_v1');
      if (savedNick) $('nick').value = savedNick;
    } catch (e) {}
    updateHomeHeader();
  }

  function updateHomeHeader() {
    var C = G.CONFIG;
    $('gameTitle').innerHTML = (C.title || 'MEME\nĐỐI KHÁNG').replace(/\n/g, '<br>');
    $('gameSubtitle').textContent = C.subtitle || '';
    $('homeStats').textContent = 'Kỷ lục Đánh Boss: ' + state.bestBoss + ' trùm · 19 Võ sĩ · Chơi thẳng không cần đăng nhập';
  }

  function getNick() {
    var v = ($('nick').value || '').trim();
    return v || 'Tay mơ 99';
  }

  function setScreen(s) {
    state.screen = s;
    document.body.setAttribute('data-s', s);
    if (s === 'fight') {
      resizeFightCanvas();
    }
  }

  // ==================== 1. KHỞI TẠO & CHUYỂN TAB ====================
  function openInfoTab(tab) {
    A.click();
    state.tab = tab;
    setScreen('xem');
    document.querySelectorAll('.tab-btn').forEach(function (b) {
      b.classList.toggle('active', b.dataset.tab === tab);
    });
    document.querySelectorAll('.tab-pane').forEach(function (p) {
      p.classList.toggle('active', p.id === 'tab-' + tab);
    });
    if (tab === 'vs') renderEncyclopedia();
    if (tab === 'mapx') renderArenaShowcase();
    if (tab === 'mod') loadModUI();
  }

  function renderEncyclopedia() {
    var wrap = $('vs');
    wrap.innerHTML = '';
    G.CHARS.forEach(function (ch, idx) {
      var art = document.createElement('article');
      art.className = 'meme-card' + (idx === G.CHARS.length - 1 && G.CHARS.length % 2 === 1 ? ' span-full' : '');
      art.style.background = ch.cardColor || '#ffd21f';

      var cv = document.createElement('canvas');
      cv.width = 180; cv.height = 180;
      var ctx = cv.getContext('2d');
      R.drawCharacter(ctx, ch, 90, 158, 1, 1.05, 'idle', null, idx * 9);

      var info = document.createElement('div');
      info.innerHTML =
        '<h3>' + esc(ch.name) + '</h3>' +
        '<p>' + esc(ch.lore) + '</p>' +
        '<div class="skill-chips">' +
          '<span class="skill-chip">HP ' + ch.hp + '</span>' +
          '<span class="skill-chip">Tốc ' + ch.spd + '</span>' +
          '<span class="skill-chip">↓→J: ' + esc(ch.spName) + '</span>' +
          '<span class="skill-chip">L: ' + esc(ch.ultName) + '</span>' +
        '</div>';

      art.appendChild(cv);
      art.appendChild(info);
      wrap.appendChild(art);
    });
  }

  function renderArenaShowcase() {
    var wrap = $('mapx');
    wrap.innerHTML = '';
    G.ARENAS.forEach(function (ar) {
      var card = document.createElement('div');
      card.className = 'arena-card';
      var cv = document.createElement('canvas');
      cv.width = 360; cv.height = 450;
      var ctx = cv.getContext('2d');
      G.drawArena(ctx, ar.id, 360, 450, 120, 40);

      var note = document.createElement('div');
      note.className = 'arena-note';
      note.textContent = ar.note;

      var lbl = document.createElement('div');
      lbl.className = 'arena-label';
      lbl.textContent = ar.name;

      card.appendChild(cv);
      card.appendChild(note);
      card.appendChild(lbl);
      wrap.appendChild(card);
    });
  }

  // ==================== 2. CHỌN NHÂN VẬT & MAP ====================
  function openSelect(mode) {
    A.click();
    state.mode = mode;
    state.activeSlot = 0;

    var modeNames = {
      bot: 'SOLO VỚI MÁY',
      boss: 'ĐÁNH BOSS LEO THÁP',
      two: '2 NGƯỜI 1 PHÍM',
      train: 'TẬP COMBO',
      tour: 'GIẢI ĐẤU 4 NGƯỜI'
    };
    $('selModeTag').textContent = modeNames[mode] || 'SOLO';
    $('diffSel').classList.toggle('hidden', mode !== 'bot' && mode !== 'tour');

    if (mode === 'boss') {
      state.pick[1] = randomCharId(state.pick[0]);
    }
    buildSelectGrids();
    refreshSelectUI();
    setScreen('select');
  }

  function randomCharId(avoid) {
    var pool = G.CHARS.filter(function (c) { return c.id !== avoid; });
    return (pool[Math.floor(Math.random() * pool.length)] || G.CHARS[0]).id;
  }

  function buildSelectGrids() {
    var grid = $('charGrid');
    grid.innerHTML = '';

    G.CHARS.forEach(function (ch) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'char-tile';
      btn.dataset.cid = ch.id;

      var cv = document.createElement('canvas');
      cv.width = 110; cv.height = 110;
      var ctx = cv.getContext('2d');
      R.drawCharacter(ctx, ch, 55, 102, 1, 0.72, 'idle', null, 5);

      var nameEl = document.createElement('span');
      nameEl.className = 'tile-name';
      nameEl.textContent = ch.name;

      btn.appendChild(cv);
      btn.appendChild(nameEl);
      btn.addEventListener('click', function () {
        A.click();
        state.pick[state.activeSlot] = ch.id;
        if (state.mode === 'two' && state.activeSlot === 0) state.activeSlot = 1;
        refreshSelectUI();
      });
      grid.appendChild(btn);
    });

    // Ô Random thứ 20
    var rnd = document.createElement('button');
    rnd.type = 'button';
    rnd.className = 'char-tile tile-rand';
    rnd.innerHTML = '<div class="qmark">?</div><span class="tile-name">Random</span>';
    rnd.addEventListener('click', function () {
      A.click();
      state.pick[state.activeSlot] = randomCharId(state.pick[1 - state.activeSlot]);
      refreshSelectUI();
    });
    grid.appendChild(rnd);

    // Lưới 4 Map + Random
    var mGrid = $('mapGrid');
    mGrid.innerHTML = '';
    G.ARENAS.forEach(function (ar) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'map-tile';
      btn.dataset.aid = ar.id;
      var cv = document.createElement('canvas');
      cv.width = 160; cv.height = 120;
      G.drawArena(cv.getContext('2d'), ar.id, 160, 120, 100, 10);
      var sp = document.createElement('span');
      sp.textContent = ar.name;
      btn.appendChild(cv);
      btn.appendChild(sp);
      btn.addEventListener('click', function () {
        A.click();
        state.arena = ar.id;
        state.arenaRandom = false;
        refreshSelectUI();
      });
      mGrid.appendChild(btn);
    });

    var mRnd = document.createElement('button');
    mRnd.type = 'button';
    mRnd.className = 'map-tile map-rand';
    mRnd.dataset.aid = 'random';
    mRnd.innerHTML = '<span>RANDOM</span>';
    mRnd.addEventListener('click', function () {
      A.click();
      state.arenaRandom = true;
      state.arena = G.ARENAS[Math.floor(Math.random() * G.ARENAS.length)].id;
      refreshSelectUI();
    });
    mGrid.appendChild(mRnd);
  }

  function refreshSelectUI() {
    var ch0 = G.CHAR_MAP[state.pick[0]] || G.CHARS[0];
    var ch1 = G.CHAR_MAP[state.pick[1]] || G.CHARS[1];

    var p1Owner = state.mode === 'two' ? 'NGƯỜI 1' : getNick().toUpperCase();
    var p2Owner = state.mode === 'two' ? 'NGƯỜI 2' :
                  (state.mode === 'boss' ? 'TRÙM ĐẦU TIÊN' :
                  (state.mode === 'train' ? 'BAO CÁT' :
                  (state.mode === 'tour' ? 'ĐỐI THỦ BÁN KẾT' : 'MÁY')));

    $('owner0').textContent = p1Owner;
    $('owner1').textContent = p2Owner;
    $('desc0').textContent = ch0.name + ': ' + ch0.tagline;
    $('desc1').textContent = ch1.name + ': ' + ch1.tagline;
    $('stats0').textContent = 'HP ' + ch0.hp + ' · Tốc ' + ch0.spd + ' · ' + ch0.spName;
    $('stats1').textContent = 'HP ' + ch1.hp + ' · Tốc ' + ch1.spd + ' · ' + ch1.spName;

    $('p0').classList.toggle('active', state.activeSlot === 0);
    $('p1').classList.toggle('active', state.activeSlot === 1);

    $('pick0').textContent = state.activeSlot === 0 ? 'Đang chọn' : 'Đổi meme';
    $('pick0').className = 'btn btn-full ' + (state.activeSlot === 0 ? 'btn-gold' : 'btn-cream');
    $('pick1').textContent = state.activeSlot === 1 ? 'Đang chọn' : 'Đổi meme';
    $('pick1').className = 'btn btn-full ' + (state.activeSlot === 1 ? 'btn-gold' : 'btn-cream');

    var p1Tag = state.mode === 'two' ? 'P1' : 'BẠN';
    var p2Tag = state.mode === 'two' ? 'P2' : (state.mode === 'boss' ? 'TRÙM' : (state.mode === 'train' ? 'CÁT' : 'MÁY'));

    document.querySelectorAll('#charGrid .char-tile[data-cid]').forEach(function (tile) {
      var cid = tile.dataset.cid;
      var is0 = cid === ch0.id;
      var is1 = cid === ch1.id;
      tile.classList.toggle('p1-picked', is0 && !is1);
      tile.classList.toggle('p2-picked', is1 && !is0);
      tile.classList.toggle('both-picked', is0 && is1);
      tile.querySelectorAll('.tile-badge').forEach(function (b) { b.remove(); });
      if (is0) {
        var b0 = document.createElement('span');
        b0.className = 'tile-badge badge-p1';
        b0.textContent = p1Tag;
        tile.appendChild(b0);
      }
      if (is1) {
        var b1 = document.createElement('span');
        b1.className = 'tile-badge badge-p2';
        b1.textContent = p2Tag;
        tile.appendChild(b1);
      }
    });

    document.querySelectorAll('#mapGrid .map-tile').forEach(function (tile) {
      var aid = tile.dataset.aid;
      var sel = state.arenaRandom ? (aid === 'random') : (aid === state.arena);
      tile.classList.toggle('selected', sel);
    });
  }

  // ==================== 3. KHỞI CHẠY TRẬN ĐẤU ====================
  function startMatch(opts) {
    opts = opts || {};
    A.unlock();
    A.click();
    $('end').classList.add('hidden');

    var arenaId = state.arenaRandom ? G.ARENAS[Math.floor(Math.random() * G.ARENAS.length)].id : state.arena;
    state.diff = parseInt($('diffSel').value || '1', 10);

    var c0 = opts.c0 || state.pick[0];
    var c1 = opts.c1 || state.pick[1];
    var n0 = state.mode === 'two' ? 'Người 1' : getNick();
    var n1 = state.mode === 'two' ? 'Người 2' :
             (state.mode === 'train' ? 'Bao cát' :
             (state.mode === 'boss' ? ('TRÙM ' + G.CHAR_MAP[c1].name.toUpperCase()) :
             (state.mode === 'tour' ? (state.tourRound === 0 ? 'BÁN KẾT: ' + G.CHAR_MAP[c1].name : 'CHUNG KẾT: ' + G.CHAR_MAP[c1].name) : 'Máy')));

    if (!opts.keepProgress) {
      state.bossStreak = 0;
      if (state.mode === 'tour') {
        state.tourRound = 0;
        var rival1 = c1;
        var rival2 = randomCharId(c0);
        if (rival2 === rival1) rival2 = randomCharId(rival1);
        state.tourQueue = [rival1, rival2];
      }
    }

    var isTrain = state.mode === 'train';
    $('bTrainGuard').classList.toggle('hidden', !isTrain);
    $('bTrainRage').classList.toggle('hidden', !isTrain);
    $('bTrainBox').classList.toggle('hidden', !isTrain);

    var tourStrip = $('tourBanner');
    if (state.mode === 'tour') {
      tourStrip.classList.remove('hidden');
      tourStrip.textContent = state.tourRound === 0
        ? 'GIẢI ĐẤU 4 NGƯỜI · VÒNG BÁN KẾT (TRẬN 1/2)'
        : 'GIẢI ĐẤU 4 NGƯỜI · TRẬN CHUNG KẾT TRANH CÚP (TRẬN 2/2)';
    } else {
      tourStrip.classList.add('hidden');
    }

    state.world = E.createWorld({
      mode: state.mode,
      arena: arenaId,
      diff: state.mode === 'tour' ? Math.min(2, state.diff + state.tourRound) : state.diff,
      c0: c0, c1: c1, n0: n0, n1: n1,
      bossStreak: state.bossStreak,
      rage0: opts.carryRage0 || 0,
      trainGuard: state.trainGuard,
      showHitbox: state.trainBox || G.CONFIG.SHOW_HITBOXES,
      skipVs: !!opts.skipVs
    });

    setScreen('fight');
    state.lastTs = performance.now();
    state.accum = 0;
  }

  function resizeFightCanvas() {
    var cv = $('c');
    if (!cv) return;
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    cv.width = Math.floor(window.innerWidth * dpr);
    cv.height = Math.floor(window.innerHeight * dpr);
  }

  function readP1Input() {
    return {
      l: !!keys['KeyA'] || touchIn.l,
      r: !!keys['KeyD'] || touchIn.r,
      u: !!keys['KeyW'] || touchIn.u,
      d: !!keys['KeyS'] || touchIn.d,
      p: !!keys['KeyJ'] || touchIn.p,
      k: !!keys['KeyK'] || touchIn.k,
      x: !!keys['KeyL'] || touchIn.x,
      sp: !!keys['KeyH'] || touchIn.sp
    };
  }

  function readP2Input() {
    if (state.mode !== 'two') return null;
    return {
      l: !!keys['ArrowLeft'],
      r: !!keys['ArrowRight'],
      u: !!keys['ArrowUp'],
      d: !!keys['ArrowDown'],
      p: !!keys['Numpad1'] || !!keys['KeyU'],
      k: !!keys['Numpad2'] || !!keys['KeyI'],
      x: !!keys['Numpad3'] || !!keys['KeyO'],
      sp: !!keys['Numpad0'] || !!keys['KeyP']
    };
  }

  function showEndOverlay(w) {
    var winner = w.f[w.winner];
    $('endTitle').textContent = winner.owner.toUpperCase() + ' THẮNG!';
    $('endQuote').textContent = winner.char.taunt || 'Đánh thế này chán chả buồn khịa.';

    var sub = '';
    var rematchText = 'Tái đấu';
    if (w.mode === 'boss') {
      if (w.bossStreak > state.bestBoss) {
        state.bestBoss = w.bossStreak;
        try { localStorage.setItem('mdk_best_boss_v1', String(state.bestBoss)); } catch (e) {}
        updateHomeHeader();
      }
      sub = 'Bạn đã hạ gục ' + w.bossStreak + ' trùm! (Kỷ lục: ' + state.bestBoss + ' trùm)';
    } else if (w.mode === 'tour') {
      if (w.winner === 0 && state.tourRound === 0) {
        sub = 'Vào CHUNG KẾT rồi! Sẵn sàng đối đầu nhà vô địch bảng kia!';
        rematchText = 'Đánh Chung Kết!';
      } else if (w.winner === 0 && state.tourRound === 1) {
        sub = 'CHÚC MỪNG! BẠN ĐÃ VÔ ĐỊCH GIẢI ĐẤU 4 NGƯỜI!';
        rematchText = 'Giải đấu mới';
      } else {
        sub = 'Bạn đã dừng bước tại giải đấu. Thử phục thù nhé!';
      }
    } else {
      sub = 'Tỉ số hiệp: ' + w.wins[0] + ' - ' + w.wins[1];
    }

    $('endSub').textContent = sub;
    $('bRematch').textContent = rematchText;

    // Vẽ nhân vật thắng giơ 2 tay ăn mừng
    var ec = $('endCanvas');
    var ectx = ec.getContext('2d');
    ectx.clearRect(0, 0, ec.width, ec.height);
    R.drawCharacter(ectx, winner.char, ec.width * 0.5, ec.height - 20, 1, 2.2, 'win', null, 10);

    $('end').classList.remove('hidden');
  }

  // ==================== 4. VÒNG LẶP ANIMATION CHÍNH ====================
  function tick(ts) {
    state.animT++;

    if (state.screen === 'home') {
      renderHomeAnimations();
    } else if (state.screen === 'select') {
      renderSelectPreviews();
    } else if (state.screen === 'fight' && state.world) {
      var dt = Math.min(100, ts - state.lastTs);
      state.lastTs = ts;
      state.accum += dt;
      var stepMs = 1000 / 60;
      while (state.accum >= stepMs) {
        if (state.world.phase !== 'over' && state.world.phase !== 'bossNext') {
          E.step(state.world, readP1Input(), readP2Input());
        }
        state.accum -= stepMs;
      }

      R.renderWorld($('c'), state.world);

      if (state.world.phase === 'bossNext') {
        state.bossStreak = state.world.bossStreak;
        if (state.bossStreak > state.bestBoss) {
          state.bestBoss = state.bossStreak;
          try { localStorage.setItem('mdk_best_boss_v1', String(state.bestBoss)); } catch (e) {}
          updateHomeHeader();
        }
        var nextBoss = randomCharId(state.world.f[1].id);
        startMatch({
          keepProgress: true,
          c0: state.world.f[0].id,
          c1: nextBoss,
          carryRage0: state.world.f[0].rage,
          skipVs: true
        });
      } else if (state.world.phase === 'over' && $('end').classList.contains('hidden')) {
        showEndOverlay(state.world);
      }
    }

    state.rafId = requestAnimationFrame(tick);
  }

  function renderHomeAnimations() {
    var bg = $('homeBg');
    if (bg.width !== bg.clientWidth || bg.height !== bg.clientHeight) {
      bg.width = Math.max(320, bg.clientWidth);
      bg.height = Math.max(240, bg.clientHeight);
    }
    var ctx = bg.getContext('2d');
    G.drawArena(ctx, 'cho', bg.width, bg.height, 140 + Math.sin(state.animT * 0.006) * 60, state.animT);

    // 2 nhân vật đứng hai bên trang chủ giống bản gốc
    var cl = $('heroLeft'), cr = $('heroRight');
    var c0 = G.CHAR_MAP['xanh'] || G.CHARS[0];
    var c1 = G.CHAR_MAP['do'] || G.CHARS[1];
    var lctx = cl.getContext('2d');
    lctx.clearRect(0, 0, cl.width, cl.height);
    R.drawCharacter(lctx, c0, 145, 338, 1, 2.35, 'atk', 'p1', state.animT);

    var rctx = cr.getContext('2d');
    rctx.clearRect(0, 0, cr.width, cr.height);
    R.drawCharacter(rctx, c1, 180, 338, -1, 2.35, 'atk', 'k3', state.animT);
  }

  function renderSelectPreviews() {
    var ch0 = G.CHAR_MAP[state.pick[0]] || G.CHARS[0];
    var ch1 = G.CHAR_MAP[state.pick[1]] || G.CHARS[1];
    var p0 = $('prev0'), p1 = $('prev1');
    var ctx0 = p0.getContext('2d'), ctx1 = p1.getContext('2d');
    ctx0.clearRect(0, 0, p0.width, p0.height);
    ctx1.clearRect(0, 0, p1.width, p1.height);
    R.drawCharacter(ctx0, ch0, p0.width * 0.5, p0.height - 28, 1, 2.0, 'idle', null, state.animT);
    R.drawCharacter(ctx1, ch1, p1.width * 0.5, p1.height - 28, -1, 2.0, 'idle', null, state.animT + 14);
  }

  // ==================== 5. XƯỞNG TÙY CHỈNH (MOD STUDIO) ====================
  function loadModUI() {
    var sel = $('modCharSel');
    var prevVal = sel.value || G.CHARS[0].id;
    sel.innerHTML = '';
    G.CHARS.forEach(function (c) {
      var opt = document.createElement('option');
      opt.value = c.id;
      opt.textContent = c.name + ' (' + c.id + ')';
      sel.appendChild(opt);
    });
    sel.value = G.CHAR_MAP[prevVal] ? prevVal : G.CHARS[0].id;
    fillModCharFields(sel.value);

    var C = G.CONFIG;
    $('modTitle').value = (C.title || '').replace(/\n/g, ' ');
    $('modRoundTime').value = C.ROUND_TIME;
    $('modRoundsWin').value = C.ROUNDS_TO_WIN;
    $('modGravity').value = C.GRAVITY;
    $('modRageGain').value = C.RAGE_GAIN_MULT;
    $('modJuggle').value = C.MAX_JUGGLE;
    $('modGlobalDmg').value = C.GLOBAL_DMG_MULT;
    $('modHitstop').value = C.HITSTOP_MULT;
    $('modShowHitbox').checked = !!C.SHOW_HITBOXES;
  }

  function fillModCharFields(cid) {
    var ch = G.CHAR_MAP[cid] || G.CHARS[0];
    $('modName').value = ch.name;
    $('modColor').value = ch.cardColor || '#ffd21f';
    $('modHp').value = ch.hp;
    $('modSpd').value = ch.spd;
    $('modDmgScale').value = ch.dmgScale || 1;
    $('modTagline').value = ch.tagline;
    $('modSpName').value = ch.spName;
    $('modUltName').value = ch.ultName;
    $('modTaunt').value = ch.taunt;
    drawModPreview(ch);
  }

  function drawModPreview(ch) {
    var cv = $('modCharPreview');
    var ctx = cv.getContext('2d');
    ctx.clearRect(0, 0, cv.width, cv.height);
    R.drawCharacter(ctx, ch, cv.width * 0.5, cv.height - 12, 1, 0.92, 'idle', null, 8);
  }

  function showModToast(msg) {
    $('modToast').textContent = msg;
    setTimeout(function () { if ($('modToast').textContent === msg) $('modToast').textContent = ''; }, 3500);
  }

  function saveModChanges() {
    var cid = $('modCharSel').value;
    var ch = G.CHAR_MAP[cid];
    if (ch) {
      ch.name = $('modName').value.trim() || ch.name;
      ch.cardColor = $('modColor').value || ch.cardColor;
      ch.hp = Math.max(50, Math.min(500, parseInt($('modHp').value, 10) || ch.hp));
      ch.spd = Math.max(1, Math.min(8, parseFloat($('modSpd').value) || ch.spd));
      ch.backSpd = Math.round(ch.spd * 0.84 * 10) / 10;
      ch.dmgScale = Math.max(0.5, Math.min(3, parseFloat($('modDmgScale').value) || 1));
      ch.tagline = $('modTagline').value.trim() || ch.tagline;
      ch.spName = $('modSpName').value.trim() || ch.spName;
      ch.ultName = $('modUltName').value.trim() || ch.ultName;
      ch.taunt = $('modTaunt').value.trim() || ch.taunt;

      var charMap = {};
      G.CHARS.forEach(function (c) {
        charMap[c.id] = {
          name: c.name, cardColor: c.cardColor, hp: c.hp, spd: c.spd, backSpd: c.backSpd,
          dmgScale: c.dmgScale, tagline: c.tagline, spName: c.spName, ultName: c.ultName,
          taunt: c.taunt, avatarImage: c.avatarImage
        };
      });
      try { localStorage.setItem('mdk_custom_chars_v1', JSON.stringify(charMap)); } catch (e) {}
    }

    var C = G.CONFIG;
    var titleInput = $('modTitle').value.trim();
    if (titleInput) {
      var parts = titleInput.split(/\s+/);
      C.title = parts.length > 1 ? parts[0] + '\n' + parts.slice(1).join(' ') : titleInput;
    }
    C.ROUND_TIME = Math.max(20, Math.min(300, parseInt($('modRoundTime').value, 10) || 60));
    C.ROUNDS_TO_WIN = Math.max(1, Math.min(5, parseInt($('modRoundsWin').value, 10) || 2));
    C.GRAVITY = Math.max(0.2, Math.min(1.2, parseFloat($('modGravity').value) || 0.55));
    C.RAGE_GAIN_MULT = Math.max(0.5, Math.min(5, parseFloat($('modRageGain').value) || 1));
    C.MAX_JUGGLE = Math.max(2, Math.min(15, parseInt($('modJuggle').value, 10) || 5));
    C.GLOBAL_DMG_MULT = Math.max(0.5, Math.min(3, parseFloat($('modGlobalDmg').value) || 1));
    C.HITSTOP_MULT = Math.max(0, Math.min(2, parseFloat($('modHitstop').value) || 1));
    C.SHOW_HITBOXES = $('modShowHitbox').checked;

    try {
      localStorage.setItem('mdk_custom_config_v1', JSON.stringify({
        title: C.title, ROUND_TIME: C.ROUND_TIME, ROUNDS_TO_WIN: C.ROUNDS_TO_WIN,
        GRAVITY: C.GRAVITY, RAGE_GAIN_MULT: C.RAGE_GAIN_MULT, MAX_JUGGLE: C.MAX_JUGGLE,
        GLOBAL_DMG_MULT: C.GLOBAL_DMG_MULT, HITSTOP_MULT: C.HITSTOP_MULT, SHOW_HITBOXES: C.SHOW_HITBOXES
      }));
    } catch (e) {}

    updateHomeHeader();
    drawModPreview(ch);
    A.click();
    showModToast('Đã lưu & áp dụng thành công! Vào trận chơi thử ngay!');
  }

  function downloadFile(filename, content) {
    var blob = new Blob([content], { type: 'text/javascript;charset=utf-8' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url; a.download = filename;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
  }

  function exportCharactersFile() {
    var content =
      '/* characters.js — Đã xuất từ Xưởng Tùy Chỉnh */\n' +
      'window.GAME = window.GAME || {};\n' +
      'window.GAME.DEFAULT_CHARACTERS = ' + JSON.stringify(G.CHARS, null, 2) + ';\n' +
      'window.GAME.CHAR_IMAGES = {};\n' +
      'window.GAME.preloadCharImage = ' + G.preloadCharImage.toString() + ';\n' +
      'window.GAME.loadCharacters = ' + G.loadCharacters.toString() + ';\n' +
      'window.GAME.loadCharacters();\n';
    downloadFile('characters.js', content);
    showModToast('Đã tải về characters.js mới — bạn có thể thả đè lên GitHub!');
  }

  function exportConfigFile() {
    var content =
      '/* config.js — Đã xuất từ Xưởng Tùy Chỉnh */\n' +
      'window.GAME = window.GAME || {};\n' +
      'window.GAME.DEFAULT_CONFIG = ' + JSON.stringify(G.CONFIG, null, 2) + ';\n' +
      'window.GAME.cloneDeep = function (o) { return JSON.parse(JSON.stringify(o)); };\n' +
      'window.GAME.loadConfig = ' + G.loadConfig.toString() + ';\n' +
      'window.GAME.loadConfig();\n';
    downloadFile('config.js', content);
    showModToast('Đã tải về config.js mới — bạn có thể thả đè lên GitHub!');
  }

  // ==================== 6. CẢM ỨNG ĐIỆN THOẠI ====================
  function setupTouchControls() {
    var hasTouch = ('ontouchstart' in window) || (navigator.maxTouchPoints > 0);
    if (hasTouch) document.body.classList.add('touch');

    var stick = $('stick'), nub = $('nub');
    var activeId = null;

    function updateStick(cx, cy) {
      var rect = stick.getBoundingClientRect();
      var ox = rect.left + rect.width * 0.5;
      var oy = rect.top + rect.height * 0.5;
      var dx = cx - ox, dy = cy - oy;
      var maxR = 40;
      var dist = Math.hypot(dx, dy);
      if (dist > maxR) { dx = dx / dist * maxR; dy = dy / dist * maxR; }
      nub.style.transform = 'translate(calc(-50% + ' + dx + 'px), calc(-50% + ' + dy + 'px))';
      touchIn.l = dx < -14;
      touchIn.r = dx > 14;
      touchIn.u = dy < -18;
      touchIn.d = dy > 18;
    }

    stick.addEventListener('pointerdown', function (e) {
      activeId = e.pointerId; stick.setPointerCapture(activeId);
      updateStick(e.clientX, e.clientY);
    });
    stick.addEventListener('pointermove', function (e) {
      if (e.pointerId === activeId) updateStick(e.clientX, e.clientY);
    });
    function releaseStick(e) {
      if (e.pointerId !== activeId) return;
      activeId = null;
      nub.style.transform = 'translate(-50%, -50%)';
      touchIn.l = touchIn.r = touchIn.u = touchIn.d = false;
    }
    stick.addEventListener('pointerup', releaseStick);
    stick.addEventListener('pointercancel', releaseStick);

    document.querySelectorAll('.pad-btn').forEach(function (btn) {
      var k = btn.dataset.k;
      btn.addEventListener('pointerdown', function (e) { e.preventDefault(); touchIn[k] = true; });
      btn.addEventListener('pointerup', function () { touchIn[k] = false; });
      btn.addEventListener('pointercancel', function () { touchIn[k] = false; });
      btn.addEventListener('pointerleave', function () { touchIn[k] = false; });
    });
  }

  function esc(s) {
    return String(s || '').replace(/[&<>"']/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
    });
  }

  // ==================== 7. GẮN SỰ KIỆN ====================
  function bindEvents() {
    document.querySelectorAll('.nav-link, .tab-btn').forEach(function (b) {
      b.addEventListener('click', function () { openInfoTab(b.dataset.tab); });
    });
    $('bBackInfo').addEventListener('click', function () { A.click(); setScreen('home'); });
    $('bBackSel').addEventListener('click', function () { A.click(); setScreen('home'); });

    $('bBot').addEventListener('click', function () { openSelect('bot'); });
    $('bBoss').addEventListener('click', function () { openSelect('boss'); });
    $('bTwo').addEventListener('click', function () { openSelect('two'); });
    $('bTrain').addEventListener('click', function () { openSelect('train'); });
    $('bTour').addEventListener('click', function () { openSelect('tour'); });
    $('bMod').addEventListener('click', function () { openInfoTab('mod'); });

    $('nick').addEventListener('input', function () {
      try { localStorage.setItem('mdk_nick_v1', $('nick').value); } catch (e) {}
    });

    $('pick0').addEventListener('click', function () { A.click(); state.activeSlot = 0; refreshSelectUI(); });
    $('pick1').addEventListener('click', function () { A.click(); state.activeSlot = 1; refreshSelectUI(); });
    $('bGo').addEventListener('click', function () { startMatch(); });

    $('bExit').addEventListener('click', function () {
      A.click();
      state.world = null;
      $('end').classList.add('hidden');
      setScreen('select');
    });

    $('bMute').addEventListener('click', function () {
      var m = A.toggle();
      $('bMute').textContent = m ? 'Tắt tiếng' : 'Bật tiếng';
      $('bMute').setAttribute('aria-pressed', String(m));
    });

    $('bTrainGuard').addEventListener('click', function () {
      state.trainGuard = !state.trainGuard;
      if (state.world) state.world.trainGuard = state.trainGuard;
      $('bTrainGuard').textContent = 'Đỡ: ' + (state.trainGuard ? 'Bật' : 'Tắt');
    });
    $('bTrainRage').addEventListener('click', function () {
      if (state.world) {
        state.world.f[0].rage = G.CONFIG.RAGE_MAX;
        state.world.f[1].rage = G.CONFIG.RAGE_MAX;
      }
    });
    $('bTrainBox').addEventListener('click', function () {
      state.trainBox = !state.trainBox;
      if (state.world) state.world.showHitbox = state.trainBox;
      $('bTrainBox').classList.toggle('btn-gold', state.trainBox);
    });

    $('bRematch').addEventListener('click', function () {
      if (state.mode === 'tour' && state.world && state.world.winner === 0 && state.tourRound === 0) {
        state.tourRound = 1;
        startMatch({ keepProgress: true, c0: state.pick[0], c1: state.tourQueue[1] });
      } else {
        startMatch();
      }
    });
    $('bChange').addEventListener('click', function () {
      A.click();
      state.world = null;
      $('end').classList.add('hidden');
      setScreen('select');
    });
    $('bLobby').addEventListener('click', function () {
      A.click();
      state.world = null;
      $('end').classList.add('hidden');
      setScreen('home');
    });

    // Sự kiện Xưởng tùy chỉnh
    $('modCharSel').addEventListener('change', function () { fillModCharFields(this.value); });
    $('modCharImg').addEventListener('change', function (e) {
      var file = e.target.files && e.target.files[0];
      if (!file) return;
      var reader = new FileReader();
      reader.onload = function () {
        var ch = G.CHAR_MAP[$('modCharSel').value];
        if (ch) {
          ch.avatarImage = reader.result;
          G.preloadCharImage(ch);
          setTimeout(function () { drawModPreview(ch); }, 80);
          showModToast('Đã nạp ảnh riêng cho ' + ch.name + ' — nhớ bấm Lưu & Áp dụng!');
        }
      };
      reader.readAsDataURL(file);
    });
    $('btnModClearImg').addEventListener('click', function () {
      var ch = G.CHAR_MAP[$('modCharSel').value];
      if (ch) {
        ch.avatarImage = '';
        delete G.CHAR_IMAGES[ch.id];
        drawModPreview(ch);
        showModToast('Đã xóa ảnh riêng của ' + ch.name + '.');
      }
    });
    $('btnModSave').addEventListener('click', saveModChanges);
    $('btnModExportChars').addEventListener('click', exportCharactersFile);
    $('btnModExportCfg').addEventListener('click', exportConfigFile);
    $('btnModReset').addEventListener('click', function () {
      try {
        localStorage.removeItem('mdk_custom_chars_v1');
        localStorage.removeItem('mdk_custom_config_v1');
      } catch (e) {}
      G.CHAR_IMAGES = {};
      G.loadConfig();
      G.loadCharacters();
      loadModUI();
      updateHomeHeader();
      showModToast('Đã khôi phục toàn bộ chỉ số & nhân vật về mặc định!');
    });

    // Bàn phím
    window.addEventListener('keydown', function (e) {
      if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT')) return;
      keys[e.code] = true;
      if (state.screen === 'fight' && ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].indexOf(e.code) >= 0) {
        e.preventDefault();
      }
    });
    window.addEventListener('keyup', function (e) { keys[e.code] = false; });
    window.addEventListener('blur', function () { keys = {}; });
    window.addEventListener('resize', resizeFightCanvas);
  }

  G.onImageReady = function () {
    if (state.screen === 'xem' && state.tab === 'mod') {
      fillModCharFields($('modCharSel').value);
    }
  };

  // --- Khởi động ---
  loadStats();
  bindEvents();
  setupTouchControls();
  state.rafId = requestAnimationFrame(tick);
})();
