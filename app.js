/* ============================================================================
 * app.js — ĐIỀU KHIỂN MÀN HÌNH, CẢM ỨNG VUỐT & XƯỞNG TÙY CHỈNH (TỰ TÁCH NỀN)
 * ============================================================================ */

(function () {
  var G = window.GAME;
  var R = G.Renderer;
  var E = G.Engine;
  var A = G.Audio;

  var state = {
    screen: 'home',
    tab: 'vs',
    mode: 'bot',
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

  var keys = {};
  var touchIn = { l: false, r: false, u: false, d: false, p: false, k: false, x: false };
  var touchLatch = { l: false, r: false, u: false, d: false, p: false, k: false, x: false };

  G.isTouch = function () { return document.body.classList.contains('touch'); };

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
    $('homeStats').textContent = 'Kỷ lục Đánh Boss: ' + state.bestBoss + ' trùm · ' + G.CHARS.length + ' Võ sĩ · Chơi thẳng không cần đăng nhập';
  }

  function getNick() {
    var v = ($('nick').value || '').trim();
    return v || 'Tay mơ 99';
  }

  function setScreen(s) {
    state.screen = s;
    document.body.setAttribute('data-s', s);
    if (s === 'fight') resizeFightCanvas();
  }

  // ==================== 1. TAB THÔNG TIN ====================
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
      cv.width = 200; cv.height = 200;
      var ctx = cv.getContext('2d');
      R.drawCharacter(ctx, ch, 100, 186, 1, 0.92, 'idle', null, idx * 9);

      var badgeHtml = ch.isNew ? ' <span class="skill-chip" style="background:#ffd21f">MỚI VN</span>' : '';
      var archHtml = ch.archetype ? ' <span class="skill-chip" style="background:#1a0f0d;color:#ffd21f">' + esc(ch.archetype) + '</span>' : '';
      var info = document.createElement('div');
      info.innerHTML =
        '<h3>' + esc(ch.name) + badgeHtml + archHtml + '</h3>' +
        '<p>' + esc(ch.lore) + '</p>' +
        (ch.passiveName ? '<p class="card-passive"><strong>Nội tại · ' + esc(ch.passiveName) + ':</strong> ' + esc(ch.passiveDesc || '') + '</p>' : '') +
        (ch.comboGuide ? '<p class="card-combo"><strong>Combo mẫu:</strong> ' + esc(ch.comboGuide) + '</p>' : '') +
        '<div class="skill-chips">' +
          '<span class="skill-chip">HP ' + ch.hp + '</span>' +
          '<span class="skill-chip">Tốc ' + ch.spd + '</span>' +
          '<span class="skill-chip">H (↓→J): ' + esc(ch.spName) + '</span>' +
          '<span class="skill-chip">E (↓←J): ' + esc(ch.sp2Name || 'Chiêu 2') + '</span>' +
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
      cv.width = 400; cv.height = 500;
      G.drawArena(cv.getContext('2d'), ar.id, 400, 500, 160, 40);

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

    if (mode === 'boss') state.pick[1] = randomCharId(state.pick[0]);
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
      cv.width = 120; cv.height = 120;
      R.drawCharacter(cv.getContext('2d'), ch, 60, 114, 1, 0.58, 'idle', null, 5);

      var nameEl = document.createElement('span');
      nameEl.className = 'tile-name';
      nameEl.textContent = ch.name;

      btn.appendChild(cv);
      if (ch.isNew) {
        var nb = document.createElement('span');
        nb.className = 'badge-new';
        nb.textContent = 'MỚI';
        btn.appendChild(nb);
      }
      btn.appendChild(nameEl);
      btn.addEventListener('click', function () {
        A.click();
        state.pick[state.activeSlot] = ch.id;
        if (state.mode === 'two' && state.activeSlot === 0) state.activeSlot = 1;
        refreshSelectUI();
      });
      grid.appendChild(btn);
    });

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

    var mGrid = $('mapGrid');
    mGrid.innerHTML = '';
    G.ARENAS.forEach(function (ar) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'map-tile';
      btn.dataset.aid = ar.id;
      var cv = document.createElement('canvas');
      cv.width = 180; cv.height = 130;
      G.drawArena(cv.getContext('2d'), ar.id, 180, 130, 120, 10);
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
    $('desc0').innerHTML = '<strong>' + esc(ch0.name) + '</strong>' + (ch0.archetype ? ' <span class="arch-tag">' + esc(ch0.archetype) + '</span>' : '') + '<br>' + esc(ch0.passiveName ? ('★ ' + ch0.passiveName + ': ' + ch0.passiveDesc) : ch0.tagline);
    $('desc1').innerHTML = '<strong>' + esc(ch1.name) + '</strong>' + (ch1.archetype ? ' <span class="arch-tag">' + esc(ch1.archetype) + '</span>' : '') + '<br>' + esc(ch1.passiveName ? ('★ ' + ch1.passiveName + ': ' + ch1.passiveDesc) : ch1.tagline);
    var isT = G.isTouch();
    var sp1Lbl = isT ? '↓→Đấm: ' : 'H: ';
    var sp2Lbl = isT ? '↓←Đấm: ' : 'E: ';
    var ultLbl = isT ? 'Nộ: ' : 'L: ';
    $('stats0').innerHTML =
      '<span>HP ' + ch0.hp + ' · Tốc ' + ch0.spd + '</span>' +
      '<span>' + sp1Lbl + esc(ch0.spName) + ' · ' + sp2Lbl + esc(ch0.sp2Name || '') + ' · ' + ultLbl + esc(ch0.ultName) + '</span>' +
      (ch0.comboGuide ? '<span class="combo-hint">Combo: ' + esc(ch0.comboGuide) + '</span>' : '');
    $('stats1').innerHTML =
      '<span>HP ' + ch1.hp + ' · Tốc ' + ch1.spd + '</span>' +
      '<span>' + sp1Lbl + esc(ch1.spName) + ' · ' + sp2Lbl + esc(ch1.sp2Name || '') + ' · ' + ultLbl + esc(ch1.ultName) + '</span>' +
      (ch1.comboGuide ? '<span class="combo-hint">Combo: ' + esc(ch1.comboGuide) + '</span>' : '');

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
      var is0 = cid === ch0.id, is1 = cid === ch1.id;
      tile.classList.toggle('p1-picked', is0 && !is1);
      tile.classList.toggle('p2-picked', is1 && !is0);
      tile.classList.toggle('both-picked', is0 && is1);
      tile.querySelectorAll('.tile-badge').forEach(function (b) { b.remove(); });
      if (is0) { var b0 = document.createElement('span'); b0.className = 'tile-badge badge-p1'; b0.textContent = p1Tag; tile.appendChild(b0); }
      if (is1) { var b1 = document.createElement('span'); b1.className = 'tile-badge badge-p2'; b1.textContent = p2Tag; tile.appendChild(b1); }
    });

    document.querySelectorAll('#mapGrid .map-tile').forEach(function (tile) {
      var aid = tile.dataset.aid;
      tile.classList.toggle('selected', state.arenaRandom ? (aid === 'random') : (aid === state.arena));
    });
  }

  // ==================== 3. TRẬN ĐẤU ====================
  function startMatch(opts) {
    opts = opts || {};
    A.unlock(); A.click();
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
        var rival1 = c1, rival2 = randomCharId(c0);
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
      mode: state.mode, arena: arenaId,
      diff: state.mode === 'tour' ? Math.min(2, state.diff + state.tourRound) : state.diff,
      c0: c0, c1: c1, n0: n0, n1: n1,
      bossStreak: state.bossStreak, rage0: opts.carryRage0 || 0,
      trainGuard: state.trainGuard,
      showHitbox: state.trainBox || G.CONFIG.SHOW_HITBOXES,
      skipVs: !!opts.skipVs
    });

    var p1Char = G.CHAR_MAP[c0] || G.CHARS[0];
    if ($('padHint')) {
      $('padHint').textContent = '↓→ ĐẤM: ' + p1Char.spName + '  |  ↓← ĐẤM: ' + (p1Char.sp2Name || 'Chiêu 2');
    }
    if ($('padUlt')) {
      $('padUlt').classList.remove('ready');
    }

    setScreen('fight');
    state.lastTs = performance.now();
    state.accum = 0;
  }

  function resizeFightCanvas() {
    var cv = $('c');
    if (!cv) return;
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    var vw = window.visualViewport ? window.visualViewport.width : window.innerWidth;
    var vh = window.visualViewport ? window.visualViewport.height : window.innerHeight;
    cv.width = Math.floor(vw * dpr);
    cv.height = Math.floor(vh * dpr);
  }

  function readP1Input() {
    var out = {
      l: !!keys['KeyA'] || touchIn.l || touchLatch.l,
      r: !!keys['KeyD'] || touchIn.r || touchLatch.r,
      u: !!keys['KeyW'] || touchIn.u || touchLatch.u,
      d: !!keys['KeyS'] || touchIn.d || touchLatch.d,
      p: !!keys['KeyJ'] || touchIn.p || touchLatch.p,
      k: !!keys['KeyK'] || touchIn.k || touchLatch.k,
      x: !!keys['KeyL'] || touchIn.x || touchLatch.x,
      sp: !!keys['KeyH'],
      sp2: !!keys['KeyE']
    };
    touchLatch.l = touchLatch.r = touchLatch.u = touchLatch.d = false;
    touchLatch.p = touchLatch.k = touchLatch.x = false;
    return out;
  }

  function readP2Input() {
    if (state.mode !== 'two') return null;
    return {
      l: !!keys['ArrowLeft'], r: !!keys['ArrowRight'],
      u: !!keys['ArrowUp'], d: !!keys['ArrowDown'],
      p: !!keys['Numpad1'] || !!keys['KeyU'],
      k: !!keys['Numpad2'] || !!keys['KeyI'],
      x: !!keys['Numpad3'] || !!keys['KeyO'],
      sp: !!keys['Numpad0'] || !!keys['KeyP'],
      sp2: !!keys['Numpad4'] || !!keys['BracketLeft']
    };
  }

  function showEndOverlay(w) {
    var winner = w.f[w.winner];
    $('endTitle').textContent = winner.owner.toUpperCase() + ' THẮNG!';
    $('endQuote').textContent = winner.char.taunt || 'Đánh thế này chán chả buồn khịa.';

    var sub = '', rematchText = 'Tái đấu';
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

    var ec = $('endCanvas');
    var ectx = ec.getContext('2d');
    ectx.clearRect(0, 0, ec.width, ec.height);
    R.drawCharacter(ectx, winner.char, ec.width * 0.5, ec.height - 10, 1, 1.55, 'win', null, 10);
    $('end').classList.remove('hidden');
  }

  // ==================== 4. VÒNG LẶP ANIMATION ====================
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

      // Cập nhật trạng thái nút NỘ & viền sáng cần gạt khi đã nạp đúng hướng chiêu (↓→ / ↓←)!
      var ultBtn = $('padUlt');
      if (ultBtn && G.isTouch()) {
        var f0 = state.world.f[0];
        var rPct = Math.min(100, Math.floor((f0.rage / G.CONFIG.RAGE_MAX) * 100));
        var isFull = rPct >= 100;
        ultBtn.classList.toggle('ready', isFull);
        var sm = ultBtn.querySelector('small');
        if (sm) sm.textContent = isFull ? 'XẢ NGAY!' : (rPct + '%');
        var stEl = $('stick');
        if (stEl) {
          var mr = f0.motionReady && f0.motionReady.ttl > 0 ? f0.motionReady.kind : '';
          stEl.classList.toggle('armed-sp1', mr === 'sp');
          stEl.classList.toggle('armed-sp2', mr === 'sp2');
        }
      }

      if (state.world.phase === 'bossNext') {
        state.bossStreak = state.world.bossStreak;
        if (state.bossStreak > state.bestBoss) {
          state.bestBoss = state.bossStreak;
          try { localStorage.setItem('mdk_best_boss_v1', String(state.bestBoss)); } catch (e) {}
          updateHomeHeader();
        }
        startMatch({
          keepProgress: true,
          c0: state.world.f[0].id,
          c1: randomCharId(state.world.f[1].id),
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
    G.drawArena(bg.getContext('2d'), 'cho', bg.width, bg.height, 140 + Math.sin(state.animT * 0.006) * 55, state.animT);

    // 2 nhân vật vẽ tay sắc nét đứng 2 bên trang chủ cực chiến!
    var cl = $('heroLeft'), cr = $('heroRight');
    var c0 = G.CHAR_MAP['xanh'] || G.CHARS[0];
    var c1 = G.CHAR_MAP['do'] || G.CHARS[1];
    var lctx = cl.getContext('2d');
    lctx.clearRect(0, 0, cl.width, cl.height);
    R.drawCharacter(lctx, c0, 145, 342, 1, 1.72, 'atk', 'p1', state.animT);

    var rctx = cr.getContext('2d');
    rctx.clearRect(0, 0, cr.width, cr.height);
    R.drawCharacter(rctx, c1, 175, 342, -1, 1.72, 'atk', 'k3', state.animT);
  }

  function renderSelectPreviews() {
    var ch0 = G.CHAR_MAP[state.pick[0]] || G.CHARS[0];
    var ch1 = G.CHAR_MAP[state.pick[1]] || G.CHARS[1];
    var p0 = $('prev0'), p1 = $('prev1');
    var ctx0 = p0.getContext('2d'), ctx1 = p1.getContext('2d');
    ctx0.clearRect(0, 0, p0.width, p0.height);
    ctx1.clearRect(0, 0, p1.width, p1.height);
    R.drawCharacter(ctx0, ch0, p0.width * 0.5, p0.height - 18, 1, 1.55, 'idle', null, state.animT);
    R.drawCharacter(ctx1, ch1, p1.width * 0.5, p1.height - 18, -1, 1.55, 'idle', null, state.animT + 14);
  }

  // ==================== 5. XƯỞNG TÙY CHỈNH + TỰ TÁCH NỀN PINTEREST ====================
  function stripBackgroundFromDataUrl(dataUrl, callback) {
    var img = new Image();
    img.onload = function () {
      var w = Math.min(900, img.width), h = Math.round(img.height * (w / Math.max(1, img.width)));
      var cv = document.createElement('canvas');
      cv.width = w; cv.height = h;
      var ctx = cv.getContext('2d');
      ctx.drawImage(img, 0, 0, w, h);
      var idata = ctx.getImageData(0, 0, w, h);
      var d = idata.data;
      // Lấy mẫu màu nền ở 4 góc ảnh (trắng Pinterest hoặc xanh chroma)
      var corners = [0, (w - 1) * 4, ((h - 1) * w) * 4, ((h - 1) * w + (w - 1)) * 4];
      var br = 0, bg = 0, bb = 0;
      corners.forEach(function (ci) { br += d[ci]; bg += d[ci + 1]; bb += d[ci + 2]; });
      br /= 4; bg /= 4; bb /= 4;

      var isGreenBg = (bg > 130 && bg - Math.max(br, bb) > 45);
      var isWhiteBg = (br > 225 && bg > 225 && bb > 225);

      for (var i = 0; i < d.length; i += 4) {
        var r = d[i], g = d[i + 1], b = d[i + 2];
        if (isGreenBg) {
          var dom = g - Math.max(r, b);
          if (g > 110 && dom > 50) d[i + 3] = 0;
          else if (g > 90 && dom > 22) { d[i + 3] = Math.round((50 - dom) / 28 * 255); d[i + 1] = Math.min(g, Math.max(r, b) + 6); }
        } else if (isWhiteBg) {
          var dist = Math.abs(r - br) + Math.abs(g - bg) + Math.abs(b - bb);
          if (dist < 42) d[i + 3] = 0;
          else if (dist < 76) d[i + 3] = Math.round((dist - 42) / 34 * 255);
        } else {
          var d2 = Math.abs(r - br) + Math.abs(g - bg) + Math.abs(b - bb);
          if (d2 < 36) d[i + 3] = 0;
        }
      }
      ctx.putImageData(idata, 0, 0);
      callback(cv.toDataURL('image/webp', 0.88));
    };
    img.src = dataUrl;
  }

  function loadModUI() {
    var sel = $('modCharSel');
    var prevVal = sel.value || G.CHARS[0].id;
    sel.innerHTML = '';
    G.CHARS.forEach(function (c) {
      var opt = document.createElement('option');
      opt.value = c.id;
      opt.textContent = c.name + ' (' + c.id + ')' + (c.spriteSheet ? ' ★HD' : '');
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
    if ($('modSp2Name')) $('modSp2Name').value = ch.sp2Name || '';
    $('modUltName').value = ch.ultName;
    $('modTaunt').value = ch.taunt;
    $('modIsSheet').checked = !!ch.avatarIsSheet;
    drawModPreview(ch);
  }

  function drawModPreview(ch) {
    var cv = $('modCharPreview');
    var ctx = cv.getContext('2d');
    ctx.clearRect(0, 0, cv.width, cv.height);
    R.drawCharacter(ctx, ch, cv.width * 0.5, cv.height - 8, 1, 0.72, 'idle', null, 8);
  }

  function showModToast(msg) {
    $('modToast').textContent = msg;
    setTimeout(function () { if ($('modToast').textContent === msg) $('modToast').textContent = ''; }, 3800);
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
      if ($('modSp2Name')) ch.sp2Name = $('modSp2Name').value.trim() || ch.sp2Name;
      ch.ultName = $('modUltName').value.trim() || ch.ultName;
      ch.taunt = $('modTaunt').value.trim() || ch.taunt;
      ch.avatarIsSheet = $('modIsSheet').checked;

      var charMap = {};
      G.CHARS.forEach(function (c) {
        charMap[c.id] = {
          name: c.name, cardColor: c.cardColor, hp: c.hp, spd: c.spd, backSpd: c.backSpd,
          dmgScale: c.dmgScale, tagline: c.tagline, spName: c.spName, sp2Name: c.sp2Name, ultName: c.ultName,
          taunt: c.taunt, avatarImage: c.avatarImage, avatarIsSheet: !!c.avatarIsSheet
        };
      });
      try { localStorage.setItem('mdk_custom_chars_v2', JSON.stringify(charMap)); } catch (e) {}
    }

    var C = G.CONFIG;
    var titleInput = $('modTitle').value.trim();
    if (titleInput) {
      var parts = titleInput.split(/\s+/);
      C.title = parts.length > 1 ? parts[0] + '\n' + parts.slice(1).join(' ') : titleInput;
    }
    C.ROUND_TIME = Math.max(20, Math.min(300, parseInt($('modRoundTime').value, 10) || 60));
    C.ROUNDS_TO_WIN = Math.max(1, Math.min(5, parseInt($('modRoundsWin').value, 10) || 2));
    C.GRAVITY = Math.max(0.2, Math.min(1.2, parseFloat($('modGravity').value) || 0.54));
    C.RAGE_GAIN_MULT = Math.max(0.5, Math.min(5, parseFloat($('modRageGain').value) || 1));
    C.MAX_JUGGLE = Math.max(2, Math.min(15, parseInt($('modJuggle').value, 10) || 5));
    C.GLOBAL_DMG_MULT = Math.max(0.5, Math.min(3, parseFloat($('modGlobalDmg').value) || 1));
    C.HITSTOP_MULT = Math.max(0, Math.min(2, parseFloat($('modHitstop').value) || 1));
    C.SHOW_HITBOXES = $('modShowHitbox').checked;

    try {
      localStorage.setItem('mdk_custom_config_v2', JSON.stringify({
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
      'window.GAME.SPRITE_SHEETS = {};\n' +
      'window.GAME.preloadCharAssets = ' + G.preloadCharAssets.toString() + ';\n' +
      'window.GAME.preloadCharImage = window.GAME.preloadCharAssets;\n' +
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

  // ==================== 6. CẢM ỨNG ARCADE 8 HƯỚNG + 3 NÚT ĐẤM / ĐÁ / NỘ ====================
  function setupTouchControls() {
    var forceTouch = (window.location.search || '').indexOf('touch=1') >= 0;
    var hasTouch = forceTouch || ('ontouchstart' in window) || (navigator.maxTouchPoints > 0) ||
                   (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) ||
                   (window.innerWidth <= 820 && window.innerHeight > window.innerWidth);
    if (hasTouch) {
      document.body.classList.add('touch');
      if ($('pad')) $('pad').setAttribute('aria-hidden', 'false');
    }
    window.addEventListener('touchstart', function enableTouchOnce() {
      document.body.classList.add('touch');
      if ($('pad')) $('pad').setAttribute('aria-hidden', 'false');
      if (state.screen === 'fight') resizeFightCanvas();
    }, { passive: true, once: true });

    var stick = $('stick'), nub = $('nub');
    var dirU = stick.querySelector('.dir-u');
    var dirD = stick.querySelector('.dir-d');
    var dirL = stick.querySelector('.dir-l');
    var dirR = stick.querySelector('.dir-r');
    var activeId = null;

    function syncDirVisuals() {
      if (dirU) dirU.classList.toggle('on', touchIn.u);
      if (dirD) dirD.classList.toggle('on', touchIn.d);
      if (dirL) dirL.classList.toggle('on', touchIn.l);
      if (dirR) dirR.classList.toggle('on', touchIn.r);
    }

    function updateStick(cx, cy) {
      var rect = stick.getBoundingClientRect();
      var ox = rect.left + rect.width * 0.5, oy = rect.top + rect.height * 0.5;
      var dx = cx - ox, dy = cy - oy;
      var maxR = rect.width * 0.34;
      var dist = Math.hypot(dx, dy);
      var clampedX = dx, clampedY = dy;
      if (dist > maxR) {
        clampedX = dx / dist * maxR;
        clampedY = dy / dist * maxR;
      }
      nub.style.transform = 'translate(calc(-50% + ' + clampedX + 'px), calc(-50% + ' + clampedY + 'px))';

      var dead = Math.max(12, rect.width * 0.105);
      if (dist < dead) {
        touchIn.l = touchIn.r = touchIn.u = touchIn.d = false;
      } else {
        // 8 hướng góc mượt giúp xoay ↓↘→ / ↓↙← ra chiêu cực nhạy!
        var deg = Math.atan2(dy, dx) * (180 / Math.PI);
        touchIn.r = (deg > -62 && deg < 68);
        touchIn.l = (deg > 112 || deg < -118);
        touchIn.d = (deg > 22 && deg < 158);
        touchIn.u = (deg < -32 && deg > -148);
        if (touchIn.r) touchLatch.r = true;
        if (touchIn.l) touchLatch.l = true;
        if (touchIn.d) touchLatch.d = true;
        if (touchIn.u) touchLatch.u = true;
      }
      syncDirVisuals();
    }

    stick.addEventListener('pointerdown', function (e) {
      e.preventDefault();
      A.unlock();
      activeId = e.pointerId;
      try { stick.setPointerCapture(activeId); } catch (err) {}
      updateStick(e.clientX, e.clientY);
    });
    stick.addEventListener('pointermove', function (e) {
      if (e.pointerId === activeId) {
        e.preventDefault();
        updateStick(e.clientX, e.clientY);
      }
    });
    function releaseStick(e) {
      if (e.pointerId !== activeId) return;
      activeId = null;
      nub.style.transform = 'translate(-50%, -50%)';
      touchIn.l = touchIn.r = touchIn.u = touchIn.d = false;
      syncDirVisuals();
    }
    stick.addEventListener('pointerup', releaseStick);
    stick.addEventListener('pointercancel', releaseStick);
    stick.addEventListener('lostpointercapture', releaseStick);

    // Đa điểm chuẩn cho 3 nút ĐẤM / ĐÁ / NỘ
    document.querySelectorAll('.pad-btn').forEach(function (btn) {
      var k = btn.dataset.k;
      var held = new Set();
      function setDown(pid) {
        held.add(pid);
        touchIn[k] = true;
        touchLatch[k] = true;
        btn.classList.add('pressed');
      }
      function setUp(pid) {
        held.delete(pid);
        if (held.size === 0) {
          touchIn[k] = false;
          btn.classList.remove('pressed');
        }
      }
      btn.addEventListener('pointerdown', function (e) {
        e.preventDefault();
        A.unlock();
        try { btn.setPointerCapture(e.pointerId); } catch (err) {}
        setDown(e.pointerId);
      });
      btn.addEventListener('pointerup', function (e) { setUp(e.pointerId); });
      btn.addEventListener('pointercancel', function (e) { setUp(e.pointerId); });
      btn.addEventListener('lostpointercapture', function (e) { setUp(e.pointerId); });
    });

    window.addEventListener('blur', function () {
      touchIn.l = touchIn.r = touchIn.u = touchIn.d = touchIn.p = touchIn.k = touchIn.x = false;
      activeId = null;
      nub.style.transform = 'translate(-50%, -50%)';
      syncDirVisuals();
      document.querySelectorAll('.pad-btn.pressed').forEach(function (b) { b.classList.remove('pressed'); });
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
      A.click(); state.world = null; $('end').classList.add('hidden'); setScreen('select');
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
      if (state.world) { state.world.f[0].rage = G.CONFIG.RAGE_MAX; state.world.f[1].rage = G.CONFIG.RAGE_MAX; }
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
      } else startMatch();
    });
    $('bChange').addEventListener('click', function () {
      A.click(); state.world = null; $('end').classList.add('hidden'); setScreen('select');
    });
    $('bLobby').addEventListener('click', function () {
      A.click(); state.world = null; $('end').classList.add('hidden'); setScreen('home');
    });

    $('modCharSel').addEventListener('change', function () { fillModCharFields(this.value); });
    $('modCharImg').addEventListener('change', function (e) {
      var file = e.target.files && e.target.files[0];
      if (!file) return;
      var reader = new FileReader();
      reader.onload = function () {
        var ch = G.CHAR_MAP[$('modCharSel').value];
        if (!ch) return;
        var applyUrl = function (finalUrl) {
          ch.avatarImage = finalUrl;
          ch.avatarIsSheet = $('modIsSheet').checked;
          G.preloadCharAssets(ch);
          setTimeout(function () { drawModPreview(ch); }, 90);
          showModToast('Đã nạp & tách nền ảnh cho ' + ch.name + ' — nhớ bấm Lưu & Áp dụng!');
        };
        if ($('modAutoCut').checked) stripBackgroundFromDataUrl(reader.result, applyUrl);
        else applyUrl(reader.result);
      };
      reader.readAsDataURL(file);
    });
    $('btnModClearImg').addEventListener('click', function () {
      var ch = G.CHAR_MAP[$('modCharSel').value];
      if (ch) {
        ch.avatarImage = ''; ch.avatarIsSheet = false;
        delete G.CHAR_IMAGES[ch.id];
        drawModPreview(ch);
        showModToast('Đã xóa ảnh riêng của ' + ch.name + ' (quay về sprite gốc).');
      }
    });
    $('btnModSave').addEventListener('click', saveModChanges);
    $('btnModExportChars').addEventListener('click', exportCharactersFile);
    $('btnModExportCfg').addEventListener('click', exportConfigFile);
    $('btnModReset').addEventListener('click', function () {
      try {
        localStorage.removeItem('mdk_custom_chars_v2');
        localStorage.removeItem('mdk_custom_config_v2');
      } catch (e) {}
      G.CHAR_IMAGES = {};
      G.loadConfig();
      G.loadCharacters();
      loadModUI();
      updateHomeHeader();
      showModToast('Đã khôi phục toàn bộ chỉ số & nhân vật về mặc định!');
    });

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
    window.addEventListener('orientationchange', function () { setTimeout(resizeFightCanvas, 120); });
    if (window.visualViewport) window.visualViewport.addEventListener('resize', resizeFightCanvas);
  }

  // Tự động vẽ lại thẻ nhân vật & sàn đấu ngay khi ảnh .webp tải xong
  var refreshDebounce = 0;
  G.onAssetLoaded = function () {
    clearTimeout(refreshDebounce);
    refreshDebounce = setTimeout(function () {
      if (state.screen === 'select') { buildSelectGrids(); refreshSelectUI(); }
      else if (state.screen === 'xem') {
        if (state.tab === 'vs') renderEncyclopedia();
        else if (state.tab === 'mapx') renderArenaShowcase();
        else if (state.tab === 'mod') fillModCharFields($('modCharSel').value);
      }
    }, 60);
  };

  loadStats();
  bindEvents();
  setupTouchControls();
  state.rafId = requestAnimationFrame(tick);
})();
