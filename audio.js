/* ============================================================================
 * audio.js — BỘ TỔNG HỢP ÂM THANH ARCADE (WEB AUDIO API, KHÔNG CẦN FILE MP3)
 * ============================================================================ */

window.GAME = window.GAME || {};

window.GAME.Audio = (function () {
  var ctx = null;
  var muted = false;
  var listener = null;

  function emit(name) {
    if (listener) listener(name);
  }

  function ensure() {
    if (muted) return null;
    if (!ctx) {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === 'suspended') {
      ctx.resume().catch(function () {});
    }
    return ctx;
  }

  function tone(freq0, freq1, dur, type, vol, delay) {
    var c = ensure();
    if (!c) return;
    var now = c.currentTime + (delay || 0);
    var o = c.createOscillator();
    var g = c.createGain();
    o.type = type || 'square';
    o.frequency.setValueAtTime(freq0, now);
    if (freq1 && freq1 !== freq0) {
      o.frequency.exponentialRampToValueAtTime(Math.max(20, freq1), now + dur);
    }
    g.gain.setValueAtTime(vol || 0.12, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + dur);
    o.connect(g);
    g.connect(c.destination);
    o.start(now);
    o.stop(now + dur + 0.02);
  }

  function noise(dur, vol, highpass) {
    var c = ensure();
    if (!c) return;
    var bufLen = Math.max(1, Math.floor(c.sampleRate * dur));
    var buf = c.createBuffer(1, bufLen, c.sampleRate);
    var data = buf.getChannelData(0);
    for (var i = 0; i < bufLen; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / bufLen);
    }
    var src = c.createBufferSource();
    src.buffer = buf;
    var filter = c.createBiquadFilter();
    filter.type = highpass ? 'highpass' : 'lowpass';
    filter.frequency.value = highpass || 950;
    var g = c.createGain();
    g.gain.setValueAtTime(vol || 0.16, c.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + dur);
    src.connect(filter);
    filter.connect(g);
    g.connect(c.destination);
    src.start();
  }

  return {
    isMuted: function () { return muted; },
    setMuted: function (v) { muted = !!v; },
    setListener: function (fn) { listener = typeof fn === 'function' ? fn : null; },
    toggle: function () { muted = !muted; if (!muted) this.click(); return muted; },
    unlock: function () { ensure(); },

    click: function () { tone(520, 740, 0.055, 'triangle', 0.09); },
    whoosh: function () { emit('whoosh'); noise(0.08, 0.08, 1200); tone(320, 140, 0.07, 'sine', 0.05); },
    hitLight: function () { emit('hitLight'); noise(0.08, 0.20, 300); tone(210, 75, 0.09, 'square', 0.14); },
    hitBig: function () { emit('hitBig'); noise(0.16, 0.28, 180); tone(160, 44, 0.18, 'sawtooth', 0.18); tone(95, 38, 0.22, 'triangle', 0.16); },
    block: function () { emit('block'); tone(420, 280, 0.07, 'triangle', 0.12); noise(0.05, 0.10, 1800); },
    parry: function () { emit('parry'); tone(880, 1320, 0.14, 'sine', 0.16); tone(1320, 1760, 0.18, 'triangle', 0.12, 0.05); },
    jump: function () { emit('jump'); tone(190, 420, 0.11, 'sine', 0.08); },
    dash: function () { emit('dash'); noise(0.10, 0.11, 900); tone(260, 520, 0.08, 'triangle', 0.06); },
    shoot: function () { emit('shoot'); tone(620, 240, 0.12, 'sawtooth', 0.10); },
    ult: function () {
      emit('ult');
      tone(180, 620, 0.28, 'sawtooth', 0.15);
      tone(360, 880, 0.34, 'triangle', 0.12, 0.08);
      noise(0.28, 0.15, 600);
    },
    ko: function () {
      emit('ko');
      noise(0.35, 0.30, 120);
      tone(190, 42, 0.48, 'sawtooth', 0.22);
      tone(120, 30, 0.55, 'sine', 0.20, 0.06);
    },
    roundStart: function () {
      emit('roundStart');
      tone(440, 440, 0.10, 'square', 0.10);
      tone(660, 660, 0.16, 'square', 0.12, 0.12);
    },
    victory: function () {
      emit('victory');
      tone(523, 523, 0.12, 'square', 0.11, 0.00);
      tone(659, 659, 0.12, 'square', 0.11, 0.12);
      tone(784, 784, 0.14, 'square', 0.12, 0.24);
      tone(1046, 1046, 0.32, 'triangle', 0.14, 0.38);
    }
  };
})();
