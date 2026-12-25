// Audio: WebAudio voice playback (works on iOS after one tap) + synthesized music & SFX (no samples).
const AU = (() => {
  let ctx = null, master, musicBus, voiceBus, sfxBus, comp;
  const buffers = [];
  let voiceSrc = null, voiceIdx = -1, voiceStart = 0;
  let enabled = false, musicNodes = null, windNode = null, windGain = null;

  function init() {
    if (ctx) return ctx;
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    comp = ctx.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 3;
    master = ctx.createGain(); master.gain.value = 0.9;
    master.connect(comp); comp.connect(ctx.destination);
    musicBus = ctx.createGain(); musicBus.gain.value = 0.0; musicBus.connect(master);
    voiceBus = ctx.createGain(); voiceBus.gain.value = 1.0; voiceBus.connect(master);
    sfxBus = ctx.createGain(); sfxBus.gain.value = 0.55; sfxBus.connect(master);
    return ctx;
  }
  async function unlock() {
    init();
    // iPhone silent switch mutes Web Audio unless the page holds a "playback" audio session
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) {}
    try { if (!window.__keepAlive) { const el = new Audio('audio/silence.mp3'); el.loop = true; el.setAttribute('playsinline', ''); el.volume = 0.01; window.__keepAlive = el; el.play().catch(() => 0); } } catch (e) {}
    if (ctx.state !== 'running') await Promise.race([ctx.resume(), new Promise(r => setTimeout(r, 400))]);
    // iOS: play a silent buffer inside the gesture
    const b = ctx.createBuffer(1, 1, 22050), s = ctx.createBufferSource(); s.buffer = b; s.connect(ctx.destination); s.start(0);
    enabled = true;
    loadVoices();
  }
  async function loadVoices() {
    for (let i = 0; i < 11; i++) {
      if (buffers[i]) continue;
      try {
        const r = await fetch(`audio/p${i + 1}.mp3`); const a = await r.arrayBuffer();
        buffers[i] = await new Promise((res, rej) => ctx.decodeAudioData(a, res, rej));
      } catch (e) { console.warn('voice', i, e); }
    }
  }
  function playVoice(i) {
    if (!enabled || !buffers[i]) return false;
    stopVoice();
    const s = ctx.createBufferSource(); s.buffer = buffers[i]; s.connect(voiceBus); s.start();
    voiceSrc = s; voiceIdx = i; voiceStart = ctx.currentTime;
    duck(true);
    s.onended = () => { if (voiceSrc === s) { voiceSrc = null; duck(false); } };
    return true;
  }
  function stopVoice() { if (voiceSrc) { try { voiceSrc.stop(); } catch (e) {} voiceSrc = null; duck(false); } }
  function voiceTime(i) { return (voiceIdx === i && ctx) ? ctx.currentTime - voiceStart : -1; }
  function voicePlaying(i) { return voiceSrc && voiceIdx === i; }
  function voiceReady(i) { return !!buffers[i]; }
  function duck(on) { if (!musicBus) return; musicBus.gain.setTargetAtTime(musicLevel * (on ? 0.45 : 1), ctx.currentTime, 0.15); }

  // ---------- generative score: slow epic pad + pulse, A minor ----------
  let musicLevel = 0, musicTimer = null, step = 0;
  const CHORDS = [[57, 60, 64, 69], [53, 57, 60, 65], [48, 55, 60, 64], [55, 59, 62, 67]]; // Am F C G
  const mtof = m => 440 * Math.pow(2, (m - 69) / 12);
  function pad(notes, t, dur) {
    const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 900; f.Q.value = 0.4;
    const g = ctx.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.06, t + 1.2); g.gain.setTargetAtTime(0, t + dur - 0.6, 0.5);
    f.frequency.setValueAtTime(500, t); f.frequency.linearRampToValueAtTime(1400, t + dur * 0.5); f.frequency.linearRampToValueAtTime(600, t + dur);
    f.connect(g); g.connect(musicBus);
    notes.forEach((n, k) => {
      [-6, 6].forEach(det => {
        const o = ctx.createOscillator(); o.type = k === 0 ? 'triangle' : 'sawtooth'; o.frequency.value = mtof(n - (k === 0 ? 12 : 0)); o.detune.value = det;
        o.connect(f); o.start(t); o.stop(t + dur + 0.5);
      });
    });
  }
  function pluck(n, t, v = 0.08) {
    const o = ctx.createOscillator(), g = ctx.createGain(), f = ctx.createBiquadFilter();
    o.type = 'triangle'; o.frequency.value = mtof(n); f.type = 'lowpass'; f.frequency.value = 2600;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 0.01); g.gain.exponentialRampToValueAtTime(0.001, t + 0.9);
    o.connect(f); f.connect(g); g.connect(musicBus); o.start(t); o.stop(t + 1);
  }
  function kick(t, v = 0.5) {
    const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.setValueAtTime(110, t); o.frequency.exponentialRampToValueAtTime(40, t + 0.25);
    g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.35); o.connect(g); g.connect(musicBus); o.start(t); o.stop(t + 0.4);
  }
  let intensity = 0; // 0 calm .. 1 driving
  function startMusic(level = 0.55) {
    if (!enabled) return;
    musicLevel = level; musicBus.gain.setTargetAtTime(level, ctx.currentTime, 0.8);
    if (musicTimer) return;
    let next = ctx.currentTime + 0.1; const BAR = 3.2;
    musicTimer = setInterval(() => {
      while (next < ctx.currentTime + 1.5) {
        const ch = CHORDS[step % 4]; pad(ch, next, BAR + 0.4);
        const arp = [0, 2, 1, 3, 2, 1, 3, 2];
        for (let k = 0; k < 8; k++) if (intensity > 0.25 || k % 2 === 0) pluck(ch[arp[k]] + 12, next + k * BAR / 8, 0.035 + 0.03 * intensity);
        if (intensity > 0.5) for (let k = 0; k < 4; k++) kick(next + k * BAR / 4, 0.25 * intensity);
        next += BAR; step++;
      }
    }, 300);
  }
  function setMusic(level, inten) { if (!enabled) return; musicLevel = level; if (inten !== undefined) intensity = inten; musicBus.gain.setTargetAtTime(voiceSrc ? level * 0.45 : level, ctx.currentTime, 0.6); }

  // ---------- SFX ----------
  let noiseBuf = null;
  function noise() {
    if (noiseBuf) return noiseBuf;
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate); const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; return noiseBuf;
  }
  function burst({ type = 'bandpass', f0 = 800, f1 = 300, q = 1, dur = 0.25, v = 0.4 }) {
    if (!enabled) return;
    const t = ctx.currentTime, s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = noise(); f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(Math.max(f1, 30), t + dur);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 0.02); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    s.connect(f); f.connect(g); g.connect(sfxBus); s.start(t, Math.random()); s.stop(t + dur + 0.05);
  }
  const sfx = {
    flap() { burst({ f0: 1400, f1: 260, q: 0.8, dur: 0.22, v: 0.35 }); },
    whoosh() { burst({ f0: 300, f1: 2400, q: 0.6, dur: 0.45, v: 0.3 }); },
    sizzle() { burst({ type: 'highpass', f0: 5000, f1: 3000, q: 0.5, dur: 0.18, v: 0.12 }); },
    splash() { burst({ type: 'lowpass', f0: 2400, f1: 200, q: 0.3, dur: 0.9, v: 0.7 }); },
    hit() { if (!enabled) return; kickTo(sfxBus); burst({ f0: 600, f1: 120, q: 2, dur: 0.3, v: 0.4 }); },
    slam() { if (!enabled) return; const t = ctx.currentTime; const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(90, t); o.frequency.exponentialRampToValueAtTime(38, t + 0.3); g.gain.setValueAtTime(0.32, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.4); o.connect(g); g.connect(sfxBus); o.start(t); o.stop(t + 0.45); },
    chime() { if (!enabled) return; const t = ctx.currentTime;[76, 81, 88].forEach((n, k) => { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'sine'; o.frequency.value = mtof(n); g.gain.setValueAtTime(0, t + k * 0.06); g.gain.linearRampToValueAtTime(0.12, t + k * 0.06 + 0.01); g.gain.exponentialRampToValueAtTime(0.001, t + k * 0.06 + 0.5); o.connect(g); g.connect(sfxBus); o.start(t + k * 0.06); o.stop(t + k * 0.06 + 0.6); }); },
    win() { if (!enabled) return; const t = ctx.currentTime;[69, 72, 76, 81, 84].forEach((n, k) => { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'triangle'; o.frequency.value = mtof(n); g.gain.setValueAtTime(0, t + k * 0.09); g.gain.linearRampToValueAtTime(0.13, t + k * 0.09 + 0.01); g.gain.exponentialRampToValueAtTime(0.001, t + k * 0.09 + 0.8); o.connect(g); g.connect(sfxBus); o.start(t + k * 0.09); o.stop(t + k * 0.09 + 0.9); }); },
  };
  function kickTo(bus) { const t = ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.setValueAtTime(140, t); o.frequency.exponentialRampToValueAtTime(45, t + 0.2); g.gain.setValueAtTime(0.6, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.3); o.connect(g); g.connect(bus); o.start(t); o.stop(t + 0.32); }
  function wind(level) {
    if (!enabled) return;
    if (!windNode) {
      windNode = ctx.createBufferSource(); windNode.buffer = noise(); windNode.loop = true;
      const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 500; f.Q.value = 0.5; windNode._f = f;
      windGain = ctx.createGain(); windGain.gain.value = 0; windNode.connect(f); f.connect(windGain); windGain.connect(sfxBus); windNode.start();
    }
    windGain.gain.setTargetAtTime(level * 0.35, ctx.currentTime, 0.2); windNode._f.frequency.setTargetAtTime(350 + level * 700, ctx.currentTime, 0.3);
  }
  // capture hook (used to record the teaser): records exactly what the page plays
  let rec = null, chunks = [];
  function recordStart() { const d = ctx.createMediaStreamDestination(); comp.connect(d); chunks = []; rec = new MediaRecorder(d.stream); rec.ondataavailable = e => chunks.push(e.data); rec.start(); return performance.now(); }
  function recordStop() { return new Promise(res => { rec.onstop = () => { const fr = new FileReader(); fr.onload = () => res(fr.result); fr.readAsDataURL(new Blob(chunks, { type: rec.mimeType })); }; rec.stop(); }); }
  return { recordStart, recordStop, unlock, playVoice, stopVoice, voiceTime, voicePlaying, voiceReady, startMusic, setMusic, sfx, wind, get enabled() { return enabled; }, get ctx() { return ctx; } };
})();
