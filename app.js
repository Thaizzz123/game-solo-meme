/* ============================================================================
 * app.js — ĐIỀU KHIỂN MÀN HÌNH, CẢM ỨNG VUỐT & VÒNG LẶP TRẬN ĐẤU
 * ============================================================================ */

(function () {
  var G = window.GAME;
  var R = G.Renderer;
  var E = G.Engine;
  var A = G.Audio;
  var O = G.Online;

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
    trainBox: false,
    onlineReady: [false, false],
    onlineRematch: [false, false],
    onlinePeerNick: 'Đối thủ',
    onlineSfx: [],
    netToastTimer: 0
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

  function showNetToast(msg) {
    var el = $('netToast');
    if (!el) return;
    clearTimeout(state.netToastTimer);
    el.textContent = msg;
    el.classList.remove('hidden');
    state.netToastTimer = setTimeout(function () { el.classList.add('hidden'); }, 3400);
  }

  function updateOnlineModeTag() {
    if (state.mode !== 'online') return;
    var info = O.getInfo();
    var parts = ['PHÒNG ' + (info.code || '------')];
    if (info.route) parts.push(info.route);
    if (info.pingMs > 0) parts.push(info.pingMs + 'ms');
    $('selModeTag').textContent = parts.join(' · ');
  }

  function returnOnlineToSelect() {
    A.setListener(null);
    state.world = null;
    state.onlineReady = [false, false];
    state.onlineRematch = [false, false];
    $('end').classList.add('hidden');
    refreshSelectUI();
    updateOnlineModeTag();
    setScreen('select');
  }

  function launchOnlineMatch() {
    if (!O.isHost()) return;
    var arenaId = state.arenaRandom ? G.ARENAS[Math.floor(Math.random() * G.ARENAS.length)].id : state.arena;
    var n0 = getNick();
    var n1 = state.onlinePeerNick || 'Đối thủ';
    state.onlineReady = [false, false];
    state.onlineRematch = [false, false];
    O.send({
      t: 'start',
      c0: state.pick[0],
      c1: state.pick[1],
      arena: arenaId,
      n0: n0,
      n1: n1
    });
    startMatch({ c0: state.pick[0], c1: state.pick[1], arena: arenaId, n0: n0, n1: n1 });
  }

  function toggleOnlineReady() {
    if (state.mode !== 'online' || !O.isConnected()) return;
    var mySlot = O.isHost() ? 0 : 1;
    state.onlineReady[mySlot] = !state.onlineReady[mySlot];
    O.send({ t: 'ready', ready: state.onlineReady[mySlot] });
    refreshSelectUI();
    if (O.isHost() && state.onlineReady[0] && state.onlineReady[1]) {
      launchOnlineMatch();
    }
  }

  function openOnlineLobby() {
    A.click();
    A.setListener(null);
    if (!O) {
      showNetToast('Không tải được module Online — vui lòng tải lại trang (Ctrl+F5)!');
      return;
    }
    O.close();
    state.mode = 'online';
    state.world = null;
    state.onlineReady = [false, false];
    state.onlineRematch = [false, false];
    $('end').classList.add('hidden');
    $('roomCodeInput').value = '';
    setScreen('online');

    O.openLobby(getNick(), {
      onCode: function (code) {
        $('myRoomCode').textContent = code;
      },
      onStatus: function (kind, text) {
        var box = $('onlineStatus');
        if (box) box.dataset.state = kind;
        var txt = $('onlineStatusText');
        if (txt) txt.textContent = text;
      },
      onConnected: function (info) {
        A.roundStart();
        state.onlineReady = [false, false];
        state.onlineRematch = [false, false];
        state.onlinePeerNick = info.peerNick || 'Đối thủ';
        O.send({
          t: 'hello',
          nick: getNick(),
          pick: info.role === 'host' ? state.pick.slice() : null,
          arena: info.role === 'host' ? state.arena : null,
          arenaRandom: info.role === 'host' ? state.arenaRandom : false
        });
        openSelect('online');
        showNetToast('Đã ghép phòng ' + info.code + ' thành công!');
      },
      onNetInfo: function () {
        updateOnlineModeTag();
      },
      onMessage: function (msg) {
        var peerSlot = O.isHost() ? 1 : 0;
        if (msg.t === 'hello') {
          if (msg.nick) state.onlinePeerNick = String(msg.nick).slice(0, 14) || 'Đối thủ';
          if (O.isGuest()) {
            if (Array.isArray(msg.pick) && msg.pick.length === 2) {
              if (G.CHAR_MAP[msg.pick[0]]) state.pick[0] = msg.pick[0];
              if (G.CHAR_MAP[msg.pick[1]]) state.pick[1] = msg.pick[1];
            }
            if (msg.arena) state.arena = msg.arena;
            state.arenaRandom = !!msg.arenaRandom;
          }
          refreshSelectUI();
          updateOnlineModeTag();
        } else if (msg.t === 'pick') {
          if (G.CHAR_MAP[msg.char]) {
            state.pick[peerSlot] = msg.char;
            state.onlineReady[peerSlot] = false;
            refreshSelectUI();
          }
        } else if (msg.t === 'arena') {
          if (msg.arena) state.arena = msg.arena;
          state.arenaRandom = !!msg.rand;
          refreshSelectUI();
        } else if (msg.t === 'ready') {
          state.onlineReady[peerSlot] = !!msg.ready;
          refreshSelectUI();
          if (O.isHost() && state.onlineReady[0] && state.onlineReady[1]) {
            launchOnlineMatch();
          }
        } else if (msg.t === 'start') {
          state.onlineReady = [false, false];
          state.onlineRematch = [false, false];
          state.pick[0] = msg.c0;
          state.pick[1] = msg.c1;
          state.arena = msg.arena;
          startMatch({ c0: msg.c0, c1: msg.c1, arena: msg.arena, n0: msg.n0, n1: msg.n1 });
        } else if (msg.t === 's') {
          if (state.screen === 'fight' && state.world && O.isGuest()) {
            O.applySnapshot(state.world, msg);
            if (msg.sx && msg.sx.length) {
              for (var si = 0; si < msg.sx.length; si++) {
                var fn = A[msg.sx[si]];
                if (typeof fn === 'function') fn.call(A);
              }
            }
          }
        } else if (msg.t === 'rematch') {
          state.onlineRematch[peerSlot] = true;
          if (!$('end').classList.contains('hidden')) {
            var myS = O.isHost() ? 0 : 1;
            $('bRematch').textContent = state.onlineRematch[myS] ? 'Đang bắt đầu...' : 'Tái đấu (Đối thủ đã sẵn sàng!)';
          }
          if (O.isHost() && state.onlineRematch[0] && state.onlineRematch[1]) {
            launchOnlineMatch();
          }
        } else if (msg.t === 'toSelect') {
          returnOnlineToSelect();
        } else if (msg.t === 'leave') {
          A.setListener(null);
          O.close();
          state.world = null;
          $('end').classList.add('hidden');
          showNetToast('Đối thủ đã rời phòng!');
          openOnlineLobby();
        }
      },
      onDisconnected: function (reason) {
        A.setListener(null);
        state.world = null;
        $('end').classList.add('hidden');
        showNetToast(reason || 'Mất kết nối phòng!');
        if (state.mode === 'online' && state.screen !== 'home') {
          openOnlineLobby();
        }
      }
    });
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
    if (mode !== 'online') A.click();
    state.mode = mode;
    state.activeSlot = (mode === 'online' && O.isGuest()) ? 1 : 0;

    var modeNames = {
      bot: 'SOLO VỚI MÁY',
      boss: 'ĐÁNH BOSS LEO THÁP',
      two: '2 NGƯỜI 1 PHÍM',
      train: 'TẬP COMBO',
      tour: 'GIẢI ĐẤU 4 NGƯỜI',
      online: 'ĐẤU ONLINE'
    };
    $('selModeTag').textContent = modeNames[mode] || 'SOLO';
    if (mode === 'online') updateOnlineModeTag();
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
        if (state.mode === 'online') {
          var mySlot = O.isHost() ? 0 : 1;
          state.pick[mySlot] = ch.id;
          state.onlineReady[mySlot] = false;
          O.send({ t: 'pick', char: ch.id });
          O.send({ t: 'ready', ready: false });
        } else {
          state.pick[state.activeSlot] = ch.id;
          if (state.mode === 'two' && state.activeSlot === 0) state.activeSlot = 1;
        }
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
      if (state.mode === 'online') {
        var mySlot = O.isHost() ? 0 : 1;
        var picked = randomCharId(state.pick[1 - mySlot]);
        state.pick[mySlot] = picked;
        state.onlineReady[mySlot] = false;
        O.send({ t: 'pick', char: picked });
        O.send({ t: 'ready', ready: false });
      } else {
        state.pick[state.activeSlot] = randomCharId(state.pick[1 - state.activeSlot]);
      }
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
        if (state.mode === 'online') O.send({ t: 'arena', arena: state.arena, rand: false });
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
      if (state.mode === 'online') O.send({ t: 'arena', arena: state.arena, rand: true });
      refreshSelectUI();
    });
    mGrid.appendChild(mRnd);
  }

  function refreshSelectUI() {
    var ch0 = G.CHAR_MAP[state.pick[0]] || G.CHARS[0];
    var ch1 = G.CHAR_MAP[state.pick[1]] || G.CHARS[1];

    var isOnline = state.mode === 'online';
    var p1Owner = isOnline ? (O.isHost() ? getNick().toUpperCase() : state.onlinePeerNick.toUpperCase()) :
                  (state.mode === 'two' ? 'NGƯỜI 1' : getNick().toUpperCase());
    var p2Owner = isOnline ? (O.isGuest() ? getNick().toUpperCase() : state.onlinePeerNick.toUpperCase()) :
                  (state.mode === 'two' ? 'NGƯỜI 2' :
                  (state.mode === 'boss' ? 'TRÙM ĐẦU TIÊN' :
                  (state.mode === 'train' ? 'BAO CÁT' :
                  (state.mode === 'tour' ? 'ĐỐI THỦ BÁN KẾT' : 'MÁY'))));

    $('owner0').textContent = p1Owner;
    $('owner1').textContent = p2Owner;
    $('char0').textContent = ch0.name;
    $('char1').textContent = ch1.name;

    if (isOnline) {
      var mySlot = O.isHost() ? 0 : 1;
      var r0 = state.onlineReady[0], r1 = state.onlineReady[1];
      $('p0').classList.toggle('active', mySlot === 0);
      $('p1').classList.toggle('active', mySlot === 1);
      $('pick0').textContent = r0 ? 'Đã sẵn sàng ✓' : (mySlot === 0 ? 'Đang chọn (Bạn)' : 'Đang chọn...');
      $('pick0').className = 'btn btn-full ' + (r0 ? 'btn-online' : (mySlot === 0 ? 'btn-gold' : 'btn-cream'));
      $('pick1').textContent = r1 ? 'Đã sẵn sàng ✓' : (mySlot === 1 ? 'Đang chọn (Bạn)' : 'Đang chọn...');
      $('pick1').className = 'btn btn-full ' + (r1 ? 'btn-online' : (mySlot === 1 ? 'btn-gold' : 'btn-cream'));

      var myReady = state.onlineReady[mySlot];
      var peerReady = state.onlineReady[1 - mySlot];
      $('bGo').textContent = myReady ? 'ĐÃ SẴN SÀNG ✓ (CHỜ ĐỐI THỦ)' : (peerReady ? 'CHIẾN LUÔN!' : 'SẴN SÀNG!');
      $('bGo').className = 'btn btn-go ' + (myReady ? 'btn-cream' : 'btn-gold');
    } else {
      $('p0').classList.toggle('active', state.activeSlot === 0);
      $('p1').classList.toggle('active', state.activeSlot === 1);
      $('pick0').textContent = state.activeSlot === 0 ? 'Đang chọn' : 'Đổi meme';
      $('pick0').className = 'btn btn-full ' + (state.activeSlot === 0 ? 'btn-gold' : 'btn-cream');
      $('pick1').textContent = state.activeSlot === 1 ? 'Đang chọn' : 'Đổi meme';
      $('pick1').className = 'btn btn-full ' + (state.activeSlot === 1 ? 'btn-gold' : 'btn-cream');
      $('bGo').textContent = 'CHIẾN LUÔN!';
      $('bGo').className = 'btn btn-gold btn-go';
    }

    var p1Tag = (state.mode === 'two' || isOnline) ? 'P1' : 'BẠN';
    var p2Tag = (state.mode === 'two' || isOnline) ? 'P2' : (state.mode === 'boss' ? 'TRÙM' : (state.mode === 'train' ? 'CÁT' : 'MÁY'));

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

    var arenaId = opts.arena || (state.arenaRandom ? G.ARENAS[Math.floor(Math.random() * G.ARENAS.length)].id : state.arena);
    state.diff = parseInt($('diffSel').value || '1', 10);

    var c0 = opts.c0 || state.pick[0];
    var c1 = opts.c1 || state.pick[1];
    var n0 = opts.n0 || (state.mode === 'two' ? 'Người 1' : getNick());
    var n1 = opts.n1 || (state.mode === 'two' ? 'Người 2' :
             (state.mode === 'train' ? 'Bao cát' :
             (state.mode === 'boss' ? ('TRÙM ' + G.CHAR_MAP[c1].name.toUpperCase()) :
             (state.mode === 'tour' ? (state.tourRound === 0 ? 'BÁN KẾT: ' + G.CHAR_MAP[c1].name : 'CHUNG KẾT: ' + G.CHAR_MAP[c1].name) : 'Máy'))));

    if (state.mode === 'online') {
      state.onlineRematch = [false, false];
      state.onlineSfx = [];
      O.resetRemoteInput();
      if (O.isHost()) {
        A.setListener(function (name) { state.onlineSfx.push(name); });
      } else {
        A.setListener(null);
      }
    } else {
      A.setListener(null);
    }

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
      showHitbox: state.trainBox,
      skipVs: !!opts.skipVs
    });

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
    var allowArrows = (state.mode !== 'two');
    var out = {
      l: !!keys['KeyA'] || (allowArrows && !!keys['ArrowLeft']) || touchIn.l || touchLatch.l,
      r: !!keys['KeyD'] || (allowArrows && !!keys['ArrowRight']) || touchIn.r || touchLatch.r,
      u: !!keys['KeyW'] || (allowArrows && !!keys['ArrowUp']) || touchIn.u || touchLatch.u,
      d: !!keys['KeyS'] || (allowArrows && !!keys['ArrowDown']) || touchIn.d || touchLatch.d,
      p: !!keys['KeyJ'] || (allowArrows && (!!keys['Numpad1'] || !!keys['KeyU'])) || touchIn.p || touchLatch.p,
      k: !!keys['KeyK'] || (allowArrows && (!!keys['Numpad2'] || !!keys['KeyI'])) || touchIn.k || touchLatch.k,
      x: !!keys['KeyL'] || (allowArrows && (!!keys['Numpad3'] || !!keys['KeyO'])) || touchIn.x || touchLatch.x,
      sp: !!keys['KeyH'] || (allowArrows && (!!keys['Numpad0'] || !!keys['KeyP'])),
      sp2: !!keys['KeyE'] || (allowArrows && (!!keys['Numpad4'] || !!keys['BracketLeft']))
    };
    touchLatch.l = touchLatch.r = touchLatch.u = touchLatch.d = false;
    touchLatch.p = touchLatch.k = touchLatch.x = false;
    return out;
  }

  function readP2Input() {
    if (state.mode === 'online') return O ? O.consumeRemoteInput() : null;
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

  function readGuestInput() {
    var out = {
      l: !!keys['KeyA'] || !!keys['ArrowLeft'] || touchIn.l || touchLatch.l,
      r: !!keys['KeyD'] || !!keys['ArrowRight'] || touchIn.r || touchLatch.r,
      u: !!keys['KeyW'] || !!keys['ArrowUp'] || touchIn.u || touchLatch.u,
      d: !!keys['KeyS'] || !!keys['ArrowDown'] || touchIn.d || touchLatch.d,
      p: !!keys['KeyJ'] || !!keys['Numpad1'] || !!keys['KeyU'] || touchIn.p || touchLatch.p,
      k: !!keys['KeyK'] || !!keys['Numpad2'] || !!keys['KeyI'] || touchIn.k || touchLatch.k,
      x: !!keys['KeyL'] || !!keys['Numpad3'] || !!keys['KeyO'] || touchIn.x || touchLatch.x,
      sp: !!keys['KeyH'] || !!keys['Numpad0'] || !!keys['KeyP'],
      sp2: !!keys['KeyE'] || !!keys['Numpad4'] || !!keys['BracketLeft']
    };
    touchLatch.l = touchLatch.r = touchLatch.u = touchLatch.d = false;
    touchLatch.p = touchLatch.k = touchLatch.x = false;
    return out;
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
      if (state.mode === 'online' && O.isGuest()) {
        if (state.world.phase !== 'over') {
          O.sendInput(O.packInput(readGuestInput()));
        }
        O.lerpWorld(state.world);
        R.renderWorld($('c'), state.world);
      } else {
        var dt = Math.min(100, ts - state.lastTs);
        state.lastTs = ts;
        state.accum += dt;
        var stepMs = 1000 / 60;
        var prevPhase = state.world.phase;
        var prevRound = state.world.round;
        while (state.accum >= stepMs) {
          if (state.world.phase !== 'over' && state.world.phase !== 'bossNext') {
            E.step(state.world, readP1Input(), readP2Input());
          }
          state.accum -= stepMs;
        }
        if (state.mode === 'online' && O.isHost()) {
          var forceSync = (state.world.phase !== prevPhase) || (state.world.round !== prevRound) || (state.world.phase === 'over');
          if (O.sendSnapshot(state.world, state.onlineSfx, forceSync)) {
            state.onlineSfx = [];
          }
        }
        R.renderWorld($('c'), state.world);
      }

      // Cập nhật trạng thái nút NỘ & viền sáng cần gạt (Khách đọc f[1], Chủ phòng/Offline đọc f[0])
      var ultBtn = $('padUlt');
      if (ultBtn && G.isTouch()) {
        var myFighter = (state.mode === 'online' && O.isGuest()) ? state.world.f[1] : state.world.f[0];
        var rPct = Math.min(100, Math.floor((myFighter.rage / G.CONFIG.RAGE_MAX) * 100));
        var isFull = rPct >= 100;
        ultBtn.classList.toggle('ready', isFull);
        var sm = ultBtn.querySelector('small');
        if (sm) sm.textContent = isFull ? 'XẢ NGAY!' : (rPct + '%');
        var stEl = $('stick');
        if (stEl) {
          var mr = myFighter.motionReady && myFighter.motionReady.ttl > 0 ? myFighter.motionReady.kind : '';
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

  // ==================== 5. CẢM ỨNG ARCADE 8 HƯỚNG + 3 NÚT ĐẤM / ĐÁ / NỘ ====================
  function setupTouchControls() {
    var forceTouch = (window.location.search || '').indexOf('touch=1') >= 0;
    var coarsePtr = !!(window.matchMedia && (window.matchMedia('(pointer: coarse)').matches || window.matchMedia('(hover: none)').matches));
    var narrowPortrait = (window.innerWidth <= 820 && window.innerHeight > window.innerWidth);
    var hasTouch = forceTouch || coarsePtr || narrowPortrait;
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
    $('bBackOnline').addEventListener('click', function () {
      A.click(); if (O) O.close(); setScreen('home');
    });
    $('bBackSel').addEventListener('click', function () {
      A.click();
      if (state.mode === 'online') {
        O.send({ t: 'leave' });
        O.close();
      }
      setScreen('home');
    });

    $('bBot').addEventListener('click', function () { openSelect('bot'); });
    $('bBoss').addEventListener('click', function () { openSelect('boss'); });
    $('bOnline').addEventListener('click', function () { openOnlineLobby(); });
    $('bTwo').addEventListener('click', function () { openSelect('two'); });
    $('bTrain').addEventListener('click', function () { openSelect('train'); });
    $('bTour').addEventListener('click', function () { openSelect('tour'); });

    $('bCopyCode').addEventListener('click', function () {
      A.click();
      var code = ($('myRoomCode').textContent || '').trim();
      if (!code || code === '------') return;
      var done = function () { showNetToast('Đã sao chép mã phòng: ' + code); };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(code).then(done).catch(done);
      } else {
        var ta = document.createElement('textarea');
        ta.value = code; document.body.appendChild(ta); ta.select();
        try { document.execCommand('copy'); } catch (e) {}
        ta.remove(); done();
      }
    });
    $('bNewCode').addEventListener('click', function () {
      A.click();
      O.regenerateCode();
    });
    $('roomCodeInput').addEventListener('input', function () {
      var clean = O.normalizeCode(this.value);
      if (this.value !== clean) this.value = clean;
    });
    $('roomCodeInput').addEventListener('keydown', function (e) {
      if (e.key === 'Enter') {
        e.preventDefault();
        $('bJoinRoom').click();
      }
    });
    $('bJoinRoom').addEventListener('click', function () {
      A.click();
      var clean = O.normalizeCode($('roomCodeInput').value);
      $('roomCodeInput').value = clean;
      O.joinRoom(clean);
    });

    $('nick').addEventListener('input', function () {
      try { localStorage.setItem('mdk_nick_v1', $('nick').value); } catch (e) {}
    });

    $('pick0').addEventListener('click', function () {
      A.click();
      if (state.mode === 'online') { if (O.isHost()) toggleOnlineReady(); return; }
      state.activeSlot = 0; refreshSelectUI();
    });
    $('pick1').addEventListener('click', function () {
      A.click();
      if (state.mode === 'online') { if (O.isGuest()) toggleOnlineReady(); return; }
      state.activeSlot = 1; refreshSelectUI();
    });
    $('bGo').addEventListener('click', function () {
      if (state.mode === 'online') { A.click(); toggleOnlineReady(); return; }
      startMatch();
    });

    $('bExit').addEventListener('click', function () {
      A.click();
      if (state.mode === 'online') {
        O.send({ t: 'toSelect' });
        returnOnlineToSelect();
        return;
      }
      A.setListener(null);
      state.world = null; $('end').classList.add('hidden'); setScreen('select');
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
      if (state.mode === 'online') {
        A.click();
        var myS = O.isHost() ? 0 : 1;
        state.onlineRematch[myS] = true;
        O.send({ t: 'rematch' });
        $('bRematch').textContent = state.onlineRematch[1 - myS] ? 'Đang bắt đầu...' : 'Chờ đối thủ tái đấu...';
        if (O.isHost() && state.onlineRematch[0] && state.onlineRematch[1]) {
          launchOnlineMatch();
        }
        return;
      }
      if (state.mode === 'tour' && state.world && state.world.winner === 0 && state.tourRound === 0) {
        state.tourRound = 1;
        startMatch({ keepProgress: true, c0: state.pick[0], c1: state.tourQueue[1] });
      } else startMatch();
    });
    $('bChange').addEventListener('click', function () {
      A.click();
      if (state.mode === 'online') {
        O.send({ t: 'toSelect' });
        returnOnlineToSelect();
        return;
      }
      A.setListener(null);
      state.world = null; $('end').classList.add('hidden'); setScreen('select');
    });
    $('bLobby').addEventListener('click', function () {
      A.click();
      A.setListener(null);
      if (state.mode === 'online') {
        O.send({ t: 'leave' });
        O.close();
      }
      state.world = null; $('end').classList.add('hidden'); setScreen('home');
    });

    window.addEventListener('beforeunload', function () { if (O) O.close(); });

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
      }
    }, 60);
  };

  loadStats();
  bindEvents();
  setupTouchControls();
  state.rafId = requestAnimationFrame(tick);
})();
