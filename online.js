/* ============================================================================
 * online.js — ĐẤU ONLINE 2 MÁY (MÃ PHÒNG 6 KÝ TỰ IN HOA + PEERJS + METERED.CA)
 *
 * Kiến trúc:
 * - Mở mục Đấu Online là tự sinh ngay mã phòng 6 ký tự (chữ IN HOA + số) và mở
 *   phòng chờ sẵn; người nào nhập mã của người kia trước sẽ tự động vào phòng.
 * - Dùng PeerJS làm cầu nối ghép mã 6 ký tự + ICE STUN/TURN từ Metered.ca để
 *   xuyên 4G/5G/NAT mượt mà (tự đi thẳng P2P tốn 0 MB TURN khi mạng thoáng).
 * - Chủ phòng (Host) chạy engine 60FPS, Khách (Guest) gửi bitmask nút bấm 9-bit
 *   và nhận bản chụp trạng thái siêu gọn (~6-8 KB/s) + đồng bộ âm thanh arcade.
 * ============================================================================ */

window.GAME = window.GAME || {};

window.GAME.Online = (function () {
  var ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  var cachedIce = null;
  var cachedIceAt = 0;

  var peer = null;
  var conn = null;
  var pendingConn = null;
  var role = '';          // 'host' | 'guest' | ''
  var myCode = '';
  var myNick = 'Tay mơ 99';
  var peerNick = 'Đối thủ';
  var pingMs = 0;
  var routeType = '';     // 'P2P' | 'TURN' | ''
  var callbacks = {};

  var pingTimer = 0;
  var statsTimer = 0;
  var joinTimeout = 0;
  var lastRxTime = 0;
  var closing = false;
  var retryCount = 0;

  // Input sync (Guest -> Host) có latch để không bao giờ rớt đòn bấm nhanh 1 frame
  var remoteHold = 0;
  var remoteLatch = 0;
  var lastSentMask = -1;
  var holdKeepalive = 0;
  var snapFrameTick = 0;

  function r1(n) { return Math.round(n * 10) / 10; }

  function generateCode() {
    var out = '';
    for (var i = 0; i < 6; i++) {
      out += ALPHABET[Math.floor(Math.random() * ALPHABET.length)];
    }
    return out;
  }

  function normalizeCode(str) {
    return String(str || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
  }

  function packInput(inp) {
    if (!inp) return 0;
    return (inp.l ? 1 : 0) |
           (inp.r ? 2 : 0) |
           (inp.u ? 4 : 0) |
           (inp.d ? 8 : 0) |
           (inp.p ? 16 : 0) |
           (inp.k ? 32 : 0) |
           (inp.x ? 64 : 0) |
           (inp.sp ? 128 : 0) |
           (inp.sp2 ? 256 : 0);
  }

  function unpackInput(m) {
    return {
      l: !!(m & 1),
      r: !!(m & 2),
      u: !!(m & 4),
      d: !!(m & 8),
      p: !!(m & 16),
      k: !!(m & 32),
      x: !!(m & 64),
      sp: !!(m & 128),
      sp2: !!(m & 256)
    };
  }

  function packFighter(F) {
    var mr = (F.motionReady && F.motionReady.ttl > 0) ? F.motionReady.kind : '';
    var tr = F.trails.length ? F.trails.slice(-3).map(function (trItem) {
      return [r1(trItem.x), r1(trItem.y), trItem.dir, trItem.st, trItem.mv || '', trItem.t, trItem.life, trItem.color || ''];
    }) : 0;
    return [
      r1(F.x), r1(F.y), F.dir, r1(F.hp), r1(F.trailHp), r1(F.rage),
      F.st, F.mv || '', F.t,
      F.inv, F.flash, F.boxHead, F.jailT, F.armorOn ? 1 : 0, F.buffT,
      F.combo, Math.round(F.comboDmg), F.comboShow,
      mr, tr
    ];
  }

  function packWorld(w, sfxList) {
    var projs = w.projs.length ? w.projs.map(function (p) {
      return [p.kind, r1(p.x), r1(p.y), r1(p.vx || 0), r1(p.r || 16), p.t, p.max || 60, p.variant || 0, p.strike ? 1 : 0];
    }) : 0;
    var fx = w.fx.length ? w.fx.slice(-10).map(function (f) {
      var item = [f.type, r1(f.x), r1(f.y), f.t, f.max, f.color || ''];
      if (f.dir !== 1 || f.big || f.rot || f.sz || f.ang || f.r || f.maxR) {
        item.push(f.dir || 1, f.big ? 1 : 0, r1(f.rot || 0), r1(f.sz || 0), r1(f.ang || 0), r1(f.r || 0), r1(f.maxR || 0));
      }
      return item;
    }) : 0;
    var banners = w.banners.length ? w.banners.map(function (b) {
      return [b.text, r1(b.x), r1(b.y), b.t, b.max, b.color || '#ffd21f', b.big ? 1 : 0];
    }) : 0;
    return {
      t: 's',
      fr: w.frame,
      cx: r1(w.camX),
      sh: r1(w.shake),
      dk: w.dark,
      do: w.darkOwner,
      dt: w.dark > 18 ? (w.darkTitle || '') : '',
      ph: w.phase,
      pt: w.phaseT,
      rd: w.round,
      wn: [w.wins[0], w.wins[1]],
      tm: w.timerFrames,
      wi: w.winner,
      f: [packFighter(w.f[0]), packFighter(w.f[1])],
      p: projs,
      fx: fx,
      bn: banners,
      sx: (sfxList && sfxList.length) ? sfxList : 0
    };
  }

  function applySnapshot(w, s) {
    if (!w || !s) return;
    var roundChanged = (s.rd !== w.round);
    w.frame = s.fr;
    w._tcx = s.cx;
    if (roundChanged || Math.abs(s.cx - w.camX) > 120) w.camX = s.cx;
    w.shake = s.sh;
    w.dark = s.dk;
    w.darkOwner = s.do;
    if (s.dt) w.darkTitle = s.dt;
    w.phase = s.ph;
    w.phaseT = s.pt;
    w.round = s.rd;
    w.wins[0] = s.wn[0];
    w.wins[1] = s.wn[1];
    w.timerFrames = s.tm;
    w.winner = s.wi;

    for (var i = 0; i < 2; i++) {
      var F = w.f[i];
      var d = s.f[i];
      if (!F || !d) continue;
      F._tx = d[0];
      F._ty = d[1];
      if (roundChanged || Math.abs(d[0] - F.x) > 85 || Math.abs(d[1] - F.y) > 85) {
        F.x = d[0];
        F.y = d[1];
      }
      F.dir = d[2];
      F.hp = d[3];
      F.trailHp = d[4];
      F.rage = d[5];
      F.st = d[6];
      F.mv = d[7] || null;
      F.t = d[8];
      F.inv = d[9];
      F.flash = d[10];
      F.boxHead = d[11];
      F.jailT = d[12];
      F.armorOn = !!d[13];
      F.buffT = d[14];
      F.combo = d[15];
      F.comboDmg = d[16];
      F.comboShow = d[17];
      F.motionReady = d[18] ? { kind: d[18], ttl: 10 } : null;
      F.trails = d[19] ? d[19].map(function (tr) {
        return { x: tr[0], y: tr[1], dir: tr[2], st: tr[3], mv: tr[4] || null, t: tr[5], life: tr[6], color: tr[7] };
      }) : [];
    }

    w.projs = s.p ? s.p.map(function (p) {
      return { kind: p[0], x: p[1], y: p[2], vx: p[3], r: p[4], t: p[5], max: p[6], variant: p[7], strike: !!p[8] };
    }) : [];

    w.fx = s.fx ? s.fx.map(function (f) {
      return {
        type: f[0], x: f[1], y: f[2], t: f[3], max: f[4], color: f[5],
        dir: f.length > 6 ? f[6] : 1, big: !!(f[7]), rot: f[8] || 0, sz: f[9] || 0,
        ang: f[10] || 0, r: f[11] || 0, maxR: f[12] || 0
      };
    }) : [];

    w.banners = s.bn ? s.bn.map(function (b) {
      return { text: b[0], x: b[1], y: b[2], t: b[3], max: b[4], color: b[5], big: !!b[6] };
    }) : [];
  }

  function lerpWorld(w) {
    if (!w) return;
    if (typeof w._tcx === 'number') w.camX += (w._tcx - w.camX) * 0.55;
    for (var i = 0; i < 2; i++) {
      var F = w.f[i];
      if (typeof F._tx === 'number') F.x += (F._tx - F.x) * 0.58;
      if (typeof F._ty === 'number') F.y += (F._ty - F.y) * 0.58;
    }
  }

  function getOnlineConfig() {
    return (window.GAME.CONFIG && window.GAME.CONFIG.ONLINE) || {};
  }

  function loadIceServers(done) {
    var cfg = getOnlineConfig();
    var base = (cfg.DEFAULT_STUN || []).slice();
    var staticTurns = cfg.METERED_ICE_SERVERS || [];
    var now = Date.now();

    if (cachedIce && (now - cachedIceAt) < 600000) {
      done(cachedIce);
      return;
    }

    var mergeAndDone = function (extra) {
      var list = base.concat(staticTurns, extra || []);
      cachedIce = list;
      cachedIceAt = Date.now();
      done(list);
    };

    var apiUrl = (cfg.METERED_API_URL || '').trim();
    if (!apiUrl || typeof fetch !== 'function') {
      mergeAndDone([]);
      return;
    }

    var finished = false;
    var timer = setTimeout(function () {
      if (!finished) { finished = true; mergeAndDone([]); }
    }, 4000);

    fetch(apiUrl)
      .then(function (res) { return res.ok ? res.json() : []; })
      .then(function (data) {
        if (finished) return;
        finished = true;
        clearTimeout(timer);
        mergeAndDone(Array.isArray(data) ? data : []);
      })
      .catch(function () {
        if (finished) return;
        finished = true;
        clearTimeout(timer);
        mergeAndDone([]);
      });
  }

  function notifyStatus(kind, text) {
    if (callbacks.onStatus) callbacks.onStatus(kind, text);
  }

  function clearTimers() {
    clearInterval(pingTimer); pingTimer = 0;
    clearInterval(statsTimer); statsTimer = 0;
    clearTimeout(joinTimeout); joinTimeout = 0;
  }

  function inspectRoute() {
    if (!conn || !conn.peerConnection || !conn.peerConnection.getStats) return;
    try {
      conn.peerConnection.getStats(null).then(function (stats) {
        var activePair = null;
        var candidates = {};
        stats.forEach(function (report) {
          if (report.type === 'candidate-pair' && (report.selected || report.nominated) && report.state === 'succeeded') {
            activePair = report;
          } else if (report.type === 'local-candidate' || report.type === 'remote-candidate') {
            candidates[report.id] = report;
          }
        });
        if (activePair) {
          var lc = candidates[activePair.localCandidateId];
          var rc = candidates[activePair.remoteCandidateId];
          var isRelay = (lc && lc.candidateType === 'relay') || (rc && rc.candidateType === 'relay');
          var nextRoute = isRelay ? 'TURN' : 'P2P';
          if (nextRoute !== routeType) {
            routeType = nextRoute;
            if (callbacks.onNetInfo) callbacks.onNetInfo({ pingMs: pingMs, route: routeType });
          }
        }
      }).catch(function () {});
    } catch (e) {}
  }

  function attachConnection(c, asRole) {
    if (conn) {
      try { c.close(); } catch (e) {}
      return;
    }
    clearTimeout(joinTimeout);
    if (pendingConn && pendingConn !== c) {
      try { pendingConn.close(); } catch (e) {}
    }
    pendingConn = null;
    conn = c;
    role = asRole;
    lastRxTime = Date.now();
    pingMs = 0;
    routeType = '';
    resetRemoteInput();

    c.on('data', function (msg) {
      if (!msg || typeof msg !== 'object') return;
      lastRxTime = Date.now();

      if (msg.t === 'ping') {
        send({ t: 'pong', ts: msg.ts });
        return;
      }
      if (msg.t === 'pong') {
        pingMs = Math.max(1, Math.round((Date.now() - msg.ts) * 0.5));
        send({ t: 'rtt', ms: pingMs });
        if (callbacks.onNetInfo) callbacks.onNetInfo({ pingMs: pingMs, route: routeType });
        return;
      }
      if (msg.t === 'rtt') {
        pingMs = msg.ms || 0;
        if (callbacks.onNetInfo) callbacks.onNetInfo({ pingMs: pingMs, route: routeType });
        return;
      }
      if (msg.t === 'in') {
        var m = msg.m | 0;
        remoteLatch |= (m & ~remoteHold);
        remoteHold = m;
        return;
      }
      if (msg.t === 'hello' && msg.nick) {
        peerNick = String(msg.nick).slice(0, 14) || 'Đối thủ';
      }
      if (callbacks.onMessage) callbacks.onMessage(msg);
    });

    c.on('close', function () {
      if (closing) return;
      handlePeerDrop('Đối thủ đã rời phòng hoặc mất kết nối!');
    });

    c.on('error', function () {
      if (closing) return;
      handlePeerDrop('Kết nối phòng bị gián đoạn!');
    });

    // Bắt đầu nhịp tim & đo ping + kiểm tra P2P / TURN
    clearInterval(pingTimer);
    pingTimer = setInterval(function () {
      if (!conn || !conn.open) return;
      if (Date.now() - lastRxTime > 9000) {
        handlePeerDrop('Mất tín hiệu từ đối thủ quá lâu!');
        return;
      }
      if (role === 'host') send({ t: 'ping', ts: Date.now() });
    }, 2000);

    clearInterval(statsTimer);
    statsTimer = setInterval(inspectRoute, 3500);
    setTimeout(inspectRoute, 800);

    if (callbacks.onConnected) callbacks.onConnected({ role: role, code: myCode, peerNick: peerNick });
  }

  function handlePeerDrop(reason) {
    clearTimers();
    if (conn) {
      try { conn.close(); } catch (e) {}
      conn = null;
    }
    role = '';
    resetRemoteInput();
    if (callbacks.onDisconnected) callbacks.onDisconnected(reason);
  }

  var fallbackInjected = false;

  function injectPeerFallback() {
    if (fallbackInjected || typeof document === 'undefined') return;
    fallbackInjected = true;
    var sc = document.createElement('script');
    sc.src = 'https://unpkg.com/peerjs@1.5.4/dist/peerjs.min.js';
    sc.async = true;
    document.head.appendChild(sc);
  }

  function waitForPeerLib(tries, onReady, onFail) {
    if (typeof window.Peer === 'function') { onReady(); return; }
    if (tries === 12) injectPeerFallback();
    if (tries <= 0) { onFail(); return; }
    setTimeout(function () {
      if (!closing) waitForPeerLib(tries - 1, onReady, onFail);
    }, 200);
  }

  function createPeerWithCode(code) {
    destroyPeerOnly();
    myCode = code;
    if (callbacks.onCode) callbacks.onCode(myCode);

    notifyStatus('wait', 'Đang khởi tạo phòng ' + myCode + '...');

    waitForPeerLib(25, function () {
      if (closing) return;
      loadIceServers(function (iceServers) {
      if (closing) return;
      var cfg = getOnlineConfig();
      var prefix = cfg.PEER_PREFIX || 'mdk1-';
      var peerOpts = {
        debug: 0,
        config: { iceServers: iceServers }
      };

      try {
        peer = new window.Peer(prefix + myCode, peerOpts);
      } catch (err) {
        notifyStatus('err', 'Lỗi mở phòng trực tuyến, vui lòng thử lại!');
        return;
      }

      peer.on('open', function () {
        retryCount = 0;
        var hasTurn = iceServers.some(function (s) {
          var u = Array.isArray(s.urls) ? s.urls.join(',') : String(s.urls || '');
          return u.indexOf('turn:') >= 0 || u.indexOf('turns:') >= 0;
        });
        notifyStatus(
          'ready',
          'Phòng sẵn sàng' + (hasTurn ? ' (TURN xuyên 4G đã bật)' : ' (STUN P2P)') + ' — Gửi mã cho bạn bè hoặc nhập mã bên dưới!'
        );
      });

      peer.on('connection', function (incoming) {
        // Nếu đang kết nối đi tới đúng máy này cùng lúc: phân xử theo thứ tự chữ cái mã phòng
        if (conn) {
          try { incoming.close(); } catch (e) {}
          return;
        }
        if (pendingConn && incoming.peer === pendingConn.peer) {
          if (myCode > normalizeCode(incoming.peer.replace(prefix, ''))) {
            try { pendingConn.close(); } catch (e) {}
            pendingConn = null;
          } else {
            try { incoming.close(); } catch (e) {}
            return;
          }
        }
        if (incoming.metadata && incoming.metadata.nick) {
          peerNick = String(incoming.metadata.nick).slice(0, 14) || 'Đối thủ';
        }
        var onOpen = function () { attachConnection(incoming, 'host'); };
        if (incoming.open) onOpen();
        else incoming.on('open', onOpen);
      });

      peer.on('disconnected', function () {
        if (!closing && peer && !peer.destroyed) {
          try { peer.reconnect(); } catch (e) {}
        }
      });

      peer.on('error', function (err) {
        if (closing) return;
        var t = err && err.type;
        if (t === 'unavailable-id' && retryCount < 3) {
          retryCount++;
          createPeerWithCode(generateCode());
          return;
        }
        if (t === 'peer-unavailable') {
          clearTimeout(joinTimeout);
          pendingConn = null;
          notifyStatus('err', 'Không tìm thấy phòng này — kiểm tra lại 6 ký tự nhé!');
          return;
        }
        if (t === 'network' || t === 'server-error' || t === 'socket-error') {
          notifyStatus('err', 'Mất kết nối tới máy chủ ghép phòng — kiểm tra mạng rồi thử lại!');
          return;
        }
        notifyStatus('err', 'Không thể kết nối phòng (' + (t || 'lỗi mạng') + '). Thử lại nhé!');
      });
      });
    }, function () {
      notifyStatus('err', 'Không tải được thư viện kết nối mạng — kiểm tra Internet rồi thử lại!');
    });
  }

  function destroyPeerOnly() {
    clearTimers();
    if (pendingConn) {
      try { pendingConn.close(); } catch (e) {}
      pendingConn = null;
    }
    if (conn) {
      try { conn.close(); } catch (e) {}
      conn = null;
    }
    if (peer) {
      try { peer.destroy(); } catch (e) {}
      peer = null;
    }
    role = '';
    pingMs = 0;
    routeType = '';
    resetRemoteInput();
  }

  function openLobby(nick, cbs) {
    closing = false;
    myNick = String(nick || 'Tay mơ 99').slice(0, 14);
    callbacks = cbs || {};
    retryCount = 0;
    createPeerWithCode(generateCode());
  }

  function regenerateCode() {
    if (conn) return;
    closing = false;
    retryCount = 0;
    createPeerWithCode(generateCode());
  }

  function joinRoom(rawCode) {
    var code = normalizeCode(rawCode);
    if (code.length !== 6) {
      notifyStatus('err', 'Mã phòng phải đủ 6 ký tự (chữ in hoa & số)!');
      return false;
    }
    if (code === myCode) {
      notifyStatus('err', 'Đây là mã phòng của chính bạn — hãy nhập mã máy kia!');
      return false;
    }
    if (!peer || peer.disconnected || peer.destroyed) {
      notifyStatus('err', 'Phòng của bạn chưa sẵn sàng mạng, đợi 1 giây rồi bấm lại nhé!');
      return false;
    }
    if (conn) return false;

    if (pendingConn) {
      try { pendingConn.close(); } catch (e) {}
      pendingConn = null;
    }

    var cfg = getOnlineConfig();
    var prefix = cfg.PEER_PREFIX || 'mdk1-';
    notifyStatus('wait', 'Đang kết nối vào phòng ' + code + '...');

    var out = peer.connect(prefix + code, {
      reliable: true,
      serialization: 'json',
      metadata: { nick: myNick }
    });
    pendingConn = out;

    clearTimeout(joinTimeout);
    joinTimeout = setTimeout(function () {
      if (pendingConn === out && !conn) {
        try { out.close(); } catch (e) {}
        pendingConn = null;
        notifyStatus('err', 'Hết thời gian nối tới phòng ' + code + ' — kiểm tra mạng hoặc mã phòng!');
      }
    }, 9000);

    out.on('open', function () {
      if (conn) {
        try { out.close(); } catch (e) {}
        return;
      }
      myCode = code;
      attachConnection(out, 'guest');
    });

    out.on('error', function () {
      if (pendingConn === out) {
        clearTimeout(joinTimeout);
        pendingConn = null;
        notifyStatus('err', 'Không nối được tới phòng ' + code + '. Thử lại nhé!');
      }
    });

    return true;
  }

  function send(msg) {
    if (!conn || !conn.open) return false;
    try {
      conn.send(msg);
      return true;
    } catch (e) {
      return false;
    }
  }

  function sendInput(mask) {
    if (!conn || !conn.open || role !== 'guest') return;
    if (mask !== lastSentMask) {
      lastSentMask = mask;
      holdKeepalive = 0;
      send({ t: 'in', m: mask });
    } else if (mask !== 0) {
      holdKeepalive++;
      if (holdKeepalive >= 20) {
        holdKeepalive = 0;
        send({ t: 'in', m: mask });
      }
    }
  }

  function sendSnapshot(w, sfxList, force) {
    if (!conn || !conn.open || role !== 'host') return false;
    snapFrameTick++;
    var critical = !!force || w.phase === 'over' || w.phase === 'ko';
    if (!critical && (snapFrameTick % 2 !== 0)) return false;
    if (!critical && conn.dataChannel && conn.dataChannel.bufferedAmount > 8192) return false;
    return send(packWorld(w, sfxList));
  }

  function consumeRemoteInput() {
    var m = remoteHold | remoteLatch;
    remoteLatch = 0;
    return unpackInput(m);
  }

  function resetRemoteInput() {
    remoteHold = 0;
    remoteLatch = 0;
    lastSentMask = -1;
    holdKeepalive = 0;
    snapFrameTick = 0;
  }

  function close() {
    closing = true;
    callbacks = {};
    destroyPeerOnly();
  }

  return {
    generateCode: generateCode,
    normalizeCode: normalizeCode,
    packInput: packInput,
    unpackInput: unpackInput,
    packWorld: packWorld,
    applySnapshot: applySnapshot,
    lerpWorld: lerpWorld,
    openLobby: openLobby,
    regenerateCode: regenerateCode,
    joinRoom: joinRoom,
    send: send,
    sendInput: sendInput,
    sendSnapshot: sendSnapshot,
    consumeRemoteInput: consumeRemoteInput,
    resetRemoteInput: resetRemoteInput,
    close: close,
    isConnected: function () { return !!(conn && conn.open); },
    isHost: function () { return role === 'host' && !!(conn && conn.open); },
    isGuest: function () { return role === 'guest' && !!(conn && conn.open); },
    getInfo: function () {
      return {
        connected: !!(conn && conn.open),
        role: role,
        code: myCode,
        peerNick: peerNick,
        pingMs: pingMs,
        route: routeType
      };
    }
  };
})();
