// Synthesised sound: WebAudio only, no audio files.
(function () {
  'use strict';
  var WF = window.WF || (window.WF = {});
  var ctx = null;
  var master = null;
  var muted = false;
  var thrustGain = null;
  var thrustSrc = null;
  var padOn = false;
  // Build the audio graph on the first user gesture (browsers require it).
  function initAudio() {
    if (ctx) return;
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain();
    master.gain.value = 0.5;
    master.connect(ctx.destination);
    startPad();
    startThrustLoop();
  }
  // A slow two-oscillator pad: the hum of deep space.
  function startPad() {
    if (padOn || !ctx) return;
    padOn = true;
    var gain = ctx.createGain();
    gain.gain.value = 0.035;
    gain.connect(master);
    [55, 82.5].forEach(function (freq, idx) {
      var osc = ctx.createOscillator();
      osc.type = idx === 0 ? 'sine' : 'triangle';
      osc.frequency.value = freq;
      osc.connect(gain);
      osc.start();
    });
    var lfo = ctx.createOscillator();
    lfo.frequency.value = 0.07;
    var lfoGain = ctx.createGain();
    lfoGain.gain.value = 0.015;
    lfo.connect(lfoGain);
    lfoGain.connect(gain);
    lfo.start();
  }
  // Looping filtered noise for the engine; gain follows thrust.
  function startThrustLoop() {
    var len = ctx.sampleRate;
    var buf = ctx.createBuffer(1, len, len);
    var data = buf.getChannelData(0);
    var noiseRng = WF.makeRng(7);
    for (var j = 0; j < len; j++) data[j] = noiseRng.next() * 2 - 1;
    var filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 320;
    thrustGain = ctx.createGain();
    thrustGain.gain.value = 0;
    thrustSrc = ctx.createBufferSource();
    thrustSrc.buffer = buf;
    thrustSrc.loop = true;
    thrustSrc.connect(filter);
    filter.connect(thrustGain);
    thrustGain.connect(master);
    thrustSrc.start();
  }
  // One short note: the building block for pings and chimes.
  function tone(freq, dur, type, vol, when) {
    if (!ctx || muted) return;
    var t0 = ctx.currentTime + (when || 0);
    var osc = ctx.createOscillator();
    var gain = ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0, t0);
    gain.gain.linearRampToValueAtTime(vol || 0.15, t0 + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain);
    gain.connect(master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }
  function ping() { tone(880, 0.35, 'sine', 0.18); tone(1318, 0.5, 'sine', 0.12, 0.12); }
  function chime() {
    [523, 659, 784, 1046].forEach(function (f, i) { tone(f, 0.5, 'triangle', 0.14, i * 0.09); });
  }
  function click() { tone(660, 0.08, 'square', 0.08); }
  function setThrust(on) {
    if (thrustGain && ctx) {
      thrustGain.gain.setTargetAtTime(on && !muted ? 0.10 : 0, ctx.currentTime, 0.08);
    }
  }
  function setMuted(m) {
    muted = m;
    if (master) master.gain.value = muted ? 0 : 0.5;
    setThrust(false);
  }
  WF.audio = { init: initAudio, ping: ping, chime: chime, click: click,
    setThrust: setThrust, setMuted: setMuted,
    isMuted: function () { return muted; } };
})();

