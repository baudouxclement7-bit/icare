// Story engine: 11 sticky chapters, words revealed by scroll OR synced to the voice, auto "film" mode.
(() => {
  const nrm = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]/g, '');
  const story = document.getElementById('story');
  const fx = document.getElementById('fx'), fxc = fx.getContext('2d');
  const rail = document.getElementById('rail'), railDot = document.getElementById('railDot');
  const autoBtn = document.getElementById('autoBtn');
  let W = innerWidth, H = innerHeight, DPR = Math.min(devicePixelRatio || 1, 2);

  // ---- assign voice words to shots ----
  const words = []; TIMING.forEach((ph, p) => ph.forEach(([w, t]) => words.push({ w, t, p })));
  let ptr = 0;
  SHOTS.forEach((s, k) => {
    s.idx = k; s.items = [];
    s.lines.forEach((ln, li) => ln.text.split(' ').forEach(tok => {
      const w = words[ptr];
      if (!w || nrm(w.w) !== nrm(tok)) console.error('token mismatch', tok, w);
      const emph = [...w.w].filter(c => /\p{L}/u.test(c)).length > 1 && w.w === w.w.toUpperCase();
      s.items.push({ li, tok, t: w.t, p: w.p, emph }); ptr++;
    }));
    s.p = s.items[0].p; s.t0 = s.items[0].t;
  });

  // ---- build DOM ----
  const chapters = TIMING.map((_, p) => ({ p, D: DURS[p], shots: SHOTS.filter(s => s.p === p) }));
  const fontCss = (k, size) => { const f = FONTS[k]; return `${f.style || 'normal'} ${f.weight} ${f.stretch ? '' : ''}${size}px "${f.family}"`; };
  chapters.forEach(ch => {
    const sec = document.createElement('section'); sec.className = 'chapter'; ch.el = sec;
    const stage = document.createElement('div'); stage.className = 'stage'; ch.stage = stage; sec.appendChild(stage);
    const num = document.createElement('div'); num.className = 'chapnum'; num.textContent = `${String(ch.p + 1).padStart(2, '0')} / 11`; stage.appendChild(num);
    const ts = document.createElement('button'); ts.className = 'tapsound'; ts.textContent = '🔊 Activer la voix'; ts.onclick = () => startFilm(ch.p); stage.appendChild(ts);
    ch.shots.forEach(s => {
      const d = document.createElement('div'); d.className = `shot ${s.kind}`; s.el = d;
      if (s.bg) d.style.setProperty('--bg', s.bg);
      if (s.kind === 'paint') {
        const im = new Image(); im.className = 'bgimg'; im.decoding = 'async'; im.src = `img/${s.img}.webp`; im.alt = ''; s.imgEl = im; d.appendChild(im);
        im.onload = () => kb(s, 0);
      }
      if (s.kind === 'inset') {
        s.strips = [];
        for (let r = 0; r < 9; r++) { const st = document.createElement('div'); st.className = 'strip'; st.style.top = `${r * 12 - 3}svh`; st.textContent = (s.key + '   ').repeat(8); d.appendChild(st); s.strips.push(st); }
        const fr = document.createElement('div'); fr.className = 'frame'; const im = new Image(); im.src = `img/${s.img}.webp`; im.alt = ''; fr.appendChild(im); d.appendChild(fr);
      }
      const wc = document.createElement('div'); wc.className = 'words'; s.wordsEl = wc; d.appendChild(wc);
      s.lineEls = s.lines.map(ln => { const le = document.createElement('div'); le.className = 'line'; wc.appendChild(le); return le; });
      s.items.forEach(it => {
        const sp = document.createElement('span'); sp.className = 'w'; sp.textContent = it.tok; it.el = sp;
        const ln = s.lines[it.li], f = FONTS[ln.f];
        sp.style.fontFamily = `"${f.family}"`; sp.style.fontWeight = f.weight; if (f.style) sp.style.fontStyle = f.style; if (f.stretch) sp.style.fontStretch = f.stretch;
        if (ln.fg === 'gold') sp.classList.add('gold'); else sp.style.color = ln.fg;
        s.lineEls[it.li].appendChild(sp);
      });
      stage.appendChild(d);
    });
    story.appendChild(sec);
  });

  // ---- layout: fit each line ----
  const mctx = document.createElement('canvas').getContext('2d');
  function layout() {
    W = innerWidth; H = innerHeight; DPR = Math.min(devicePixelRatio || 1, 2);
    fx.width = W * DPR; fx.height = H * DPR;
    const sc = H / 1920, maxW = Math.min(W * 0.9, H * 0.62);
    chapters.forEach(ch => { ch.el.style.height = `${Math.round(H + Math.max(ch.D * 0.42, 1.3) * H)}px`; });
    SHOTS.forEach(s => {
      let k = 1;
      for (let pass = 0; pass < 3; pass++) {
        let total = 0;
        s.lineEls.forEach((le, li) => {
          const ln = s.lines[li], f = FONTS[ln.f];
          mctx.font = `${f.style || 'normal'} ${f.weight} 100px "${f.family}"`;
          let w100 = mctx.measureText(ln.text).width; if (f.stretch === '125%') w100 *= 1.22; if (f.stretch === '75%') w100 *= 0.8;
          const capH = /[a-zà-ü]/.test(ln.text) && ln.text !== ln.text.toUpperCase() ? 0.62 : 0.72;
          const size = Math.min(ln.cap * sc * k / capH, maxW / w100 * 100 * 0.97);
          le.style.fontSize = `${size}px`; le._size = size; total += size * 1.02;
        });
        const maxh = (s.kind === 'card' ? 1050 : 760) * sc;
        if (total <= maxh) break; k *= maxh / total;
      }
      s.lineEls.forEach(le => {
        const ln = s.lines[s.lineEls.indexOf(le)], sz = le._size, off = Math.max(3, sz / 22);
        le.querySelectorAll('.w').forEach(sp => {
          const glow = `0 ${sz / 14}px ${sz / 5}px rgba(0,0,0,.5)`;
          if (ln.fg === 'gold') sp.style.filter = ln.sh ? `drop-shadow(${off}px ${off}px 0 ${ln.sh}) drop-shadow(${glow})` : `drop-shadow(${glow})`;
          else sp.style.textShadow = (ln.sh ? `${off}px ${off}px 0 ${ln.sh}, ` : '') + glow;
        });
      });
      const ty = (s.ty || { paint: 1440, card: 960, inset: 1460 }[s.kind]) * sc;
      s.wordsEl.style.top = `${ty}px`; s.wordsEl.style.transform = 'translateY(-50%)';
      if (s.imgEl && s.imgEl.naturalWidth) kb(s, s._u || 0);
    });
  }

  function kb(s, u) {
    const im = s.imgEl; if (!im || !im.naturalWidth) return;
    s._u = u;
    const iw = im.naturalWidth, ih = im.naturalHeight, [fx0, fy0, z0, fx1, fy1, z1] = s.kb;
    const e = u * u * (3 - 2 * u) * 0.85 + u * 0.15;
    const fxx = fx0 + (fx1 - fx0) * e, fyy = fy0 + (fy1 - fy0) * e, z = z0 + (z1 - z0) * e;
    let ch = z * ih, cw = ch * W / H; if (cw > iw) { cw = iw; ch = cw * H / W; }
    const x0 = Math.min(Math.max(fxx * iw - cw / 2, 0), iw - cw), y0 = Math.min(Math.max(fyy * ih - ch / 2, 0), ih - ch);
    const scl = W / cw;
    im.style.width = iw + 'px'; im.style.height = ih + 'px';
    im.style.transform = `translate3d(${-x0 * scl}px, ${-y0 * scl}px, 0) scale(${scl})`;
  }

  // ---- state ----
  let soundOn = false, film = false, filmIdx = 0, filmPhase = 'seek', filmSeekStart = 0, userHold = 0;
  const played = new Set();
  function chapterMetrics(ch) {
    const r = ch.el.getBoundingClientRect(); const span = r.height - H;
    return { top: r.top + scrollY, span, u: Math.min(Math.max(-r.top / span, 0), 1), visible: r.top < H && r.bottom > 0, pinned: r.top <= 1 && r.bottom >= H - 1 };
  }
  const U0 = 0.04, U1 = 0.9;
  function setShot(ch, s, now) {
    if (ch.cur === s) return;
    if (ch.cur) ch.cur.el.classList.remove('on');
    ch.cur = s; s.el.classList.add('on'); s.since = now; s.fxSeed = Math.random() * 1000;
  }
  function reveal(ch, T, now) {
    let last = ch.shots[0];
    ch.shots.forEach(s => s.items.forEach(it => {
      const on = it.t <= T;
      if (on && !it.on) {
        it.on = true; it.el.classList.add(it.emph ? 'slam' : 'on');
        if (it.emph && ch.inView) { slam(ch, it); }
      } else if (!on && it.on) { it.on = false; it.el.classList.remove('on', 'slam'); }
      if (it.on && s.t0 <= T) last = s;
    }));
    ch.shots.forEach(s => { if (s.t0 <= T) last = s; });
    setShot(ch, last, now);
  }
  function slam(ch, it) {
    ch.stage.classList.remove('shake'); void ch.stage.offsetWidth; ch.stage.classList.add('shake');
    AU.sfx.slam();
    const r = it.el.getBoundingClientRect(), sr = ch.stage.getBoundingClientRect();
    for (let k = 0; k < 2; k++) {
      const e = it.el.cloneNode(true); e.className = 'echo' + (it.el.classList.contains('gold') ? ' gold' : ''); e.style.fontSize = getComputedStyle(it.el.parentNode).fontSize;
      e.style.left = (r.left - sr.left + r.width / 2) + 'px'; e.style.top = (r.top - sr.top + r.height / 2) + 'px'; e.style.animationDelay = (k * 0.09) + 's';
      e.style.lineHeight = 1; e.style.whiteSpace = 'nowrap'; e.style.zIndex = 2;
      ch.stage.appendChild(e); setTimeout(() => e.remove(), 700);
    }
    if (navigator.vibrate) navigator.vibrate(18);
  }

  // ---- generated FX (drawn in design space 1080x1920) ----
  const feathers = Array.from({ length: 12 }, () => ({ x: Math.random(), y: Math.random(), s: 0.6 + Math.random() * 0.6, ph: Math.random() * 6.3, v: 0.6 + Math.random() * 0.6 }));
  const drops = Array.from({ length: 14 }, () => ({ x: Math.random(), t0: Math.random() * 1.2, s: 0.6 + Math.random() * 0.7, y0: Math.random() }));
  function drawFeather(c, x, y, size, rot, col) {
    c.save(); c.translate(x, y); c.rotate(rot); c.fillStyle = col; c.beginPath();
    c.moveTo(0, -size * 0.5); c.bezierCurveTo(size * 0.22, -size * 0.3, size * 0.2, size * 0.25, 0, size * 0.48); c.bezierCurveTo(-size * 0.26, size * 0.2, -size * 0.2, -size * 0.32, 0, -size * 0.5); c.fill();
    c.strokeStyle = 'rgba(0,0,0,.35)'; c.lineWidth = size * 0.025; c.beginPath(); c.moveTo(0, -size * 0.45); c.quadraticCurveTo(size * 0.04, 0, 0, size * 0.62); c.stroke(); c.restore();
  }
  function drawWings(c, cx, cy, size, flap, col) {
    for (const side of [-1, 1]) {
      c.save(); c.translate(cx + side * size * 0.03, cy); c.scale(side, 1); c.rotate(-0.25 * flap);
      for (let r = 0; r < 3; r++) {
        const n = 9 - r * 2;
        for (let k = 0; k < n; k++) {
          const v = k / (n - 1), a = -(4 + v * 62) * Math.PI / 180, Lw = size * (0.46 - 0.12 * r) * (0.62 + 0.38 * Math.pow(1 - v, 0.6));
          const ex = Lw * Math.cos(a), ey = Lw * Math.sin(a) + size * 0.05 * (1 - v), wd = size * (0.034 + 0.01 * r);
          const nn = Math.hypot(ey, ex) || 1, nx = -ey / nn * wd, ny = ex / nn * wd, mx = ex * 0.55, my = ey * 0.55;
          const g = c.createLinearGradient(0, 0, ex, ey); g.addColorStop(0, '#b8701c'); g.addColorStop(0.5, col); g.addColorStop(1, '#fff6cf');
          c.fillStyle = g; c.globalAlpha = 0.9 - r * 0.12;
          c.beginPath(); c.moveTo(0, 0); c.lineTo(mx + nx, my + ny); c.lineTo(ex, ey); c.lineTo(mx - nx, my - ny); c.closePath(); c.fill();
        }
      }
      c.restore();
    }
    c.globalAlpha = 1;
  }
  function drawSun(c, cx, cy, size, rot) {
    const g = c.createRadialGradient(cx, cy, 0, cx, cy, size * 0.75); g.addColorStop(0, 'rgba(255,240,180,.9)'); g.addColorStop(0.35, 'rgba(255,200,60,.5)'); g.addColorStop(1, 'rgba(255,120,20,0)');
    c.fillStyle = g; c.beginPath(); c.arc(cx, cy, size * 0.75, 0, 7); c.fill();
    c.save(); c.translate(cx, cy); c.rotate(rot); c.fillStyle = '#FFD54A';
    for (let k = 0; k < 16; k++) { const a = k / 16 * Math.PI * 2, r0 = size * 0.3, r1 = size * (k % 2 ? 0.41 : 0.48); c.beginPath(); c.moveTo(r0 * Math.cos(a - 0.09), r0 * Math.sin(a - 0.09)); c.lineTo(r1 * Math.cos(a), r1 * Math.sin(a)); c.lineTo(r0 * Math.cos(a + 0.09), r0 * Math.sin(a + 0.09)); c.fill(); }
    c.beginPath(); c.arc(0, 0, size * 0.24, 0, 7); c.fill(); c.restore();
  }
  function drawDrop(c, x, y, size, sy, col) {
    c.save(); c.translate(x, y); c.scale(1, sy); c.fillStyle = col; c.beginPath(); c.moveTo(0, -size * 0.46);
    c.bezierCurveTo(size * 0.1, -size * 0.2, size * 0.3, 0, size * 0.28, size * 0.16); c.arc(0, size * 0.16, size * 0.28, 0, Math.PI); c.bezierCurveTo(-size * 0.3, 0, -size * 0.1, -size * 0.2, 0, -size * 0.46); c.fill();
    c.fillStyle = 'rgba(255,255,255,.5)'; c.beginPath(); c.ellipse(-size * 0.09, size * 0.12, size * 0.05, size * 0.08, 0, 0, 7); c.fill(); c.restore();
  }
  function drawArrow(c, x, y, size, up, col) {
    c.save(); c.translate(x, y); if (!up) c.rotate(Math.PI); c.fillStyle = col; c.beginPath();
    const s = size; c.moveTo(0, -s * .45); c.lineTo(-s * .38, -s * .02); c.lineTo(-s * .14, -s * .02); c.lineTo(-s * .14, s * .45); c.lineTo(s * .14, s * .45); c.lineTo(s * .14, -s * .02); c.lineTo(s * .38, -s * .02); c.closePath(); c.fill(); c.restore();
  }
  function drawFx(now) {
    const c = fxc; c.setTransform(DPR, 0, 0, DPR, 0, 0); c.clearRect(0, 0, W, H);
    const ch = chapters.find(ch => ch.inView && ch.pinned); if (!ch || !ch.cur || !ch.cur.fx) return;
    const s = ch.cur, u = (now - s.since) / 1000, k = H / 1920, ox = (W - 1080 * k) / 2;
    c.translate(ox, 0); c.scale(k, k);
    const [type, col] = s.fx, ap = Math.min(u / 0.25, 1);
    c.globalAlpha = ap;
    if (type === 'wings') drawWings(c, 540, 560 - 20 * Math.sin(u * 7), 760 * (0.7 + 0.3 * Math.min(u / 0.3, 1)), Math.sin(u * 7), '#FFD54A');
    if (type === 'sun') drawSun(c, 540, 640, 900 * (0.8 + 0.2 * Math.min(u / 0.3, 1)) * (1 + 0.03 * Math.sin(u * 5)), u * 0.6);
    if (type === 'waves') for (let row = 0; row < 3; row++) { c.strokeStyle = row % 2 ? '#8CC8FF' : '#1D5FA8'; c.lineWidth = 10; c.beginPath(); for (let x = -40; x <= 1120; x += 12) { const y = 1480 + row * 110 + 26 * Math.sin(x / 1080 * 6 * Math.PI + row + u * (1.6 + row * 0.3)); x === -40 ? c.moveTo(x, y) : c.lineTo(x, y); } c.stroke(); }
    if (type === 'feathersFall' || type === 'feathersBlow') feathers.forEach((f, i) => {
      let x, y; if (type === 'feathersFall') { y = ((f.y * 2200 + u * 260 * f.v) % 2300) - 200; x = f.x * 1080 + 60 * Math.sin(u * 2 + f.ph); }
      else { y = 1500 - ((f.y * 1700 + u * 220 * f.v) % 1800); x = f.x * 1080 + 140 * Math.sin(u * 0.9 + f.ph); }
      drawFeather(c, x, y, 190 * f.s, Math.sin(u * 1.6 + f.ph) * 0.8 + f.ph, col);
    });
    if (type === 'drip' || type === 'melt') drops.forEach(d => {
      const kk = ((u + d.t0) % 2.2); const y = (type === 'drip' ? -120 + d.y0 * 300 : 60 + d.y0 * 200) + 0.5 * 1500 * kk * kk;
      drawDrop(c, d.x * 1080, y, 120 * d.s, type === 'melt' ? 1 + 0.5 * Math.min(kk * 2, 1) : 1.15, col);
    });
    if (type === 'arrows') { drawArrow(c, 540, 300 - 50 * Math.min(u / 0.6, 1), 230, true, '#FFD54A'); drawArrow(c, 540, 1640 + 50 * Math.min(u / 0.6, 1), 230, false, '#8CC8FF'); }
    c.globalAlpha = 1;
  }

  // ---- film (auto-scroll synced to the voice) ----
  function setFilm(on) {
    film = on; autoBtn.hidden = !soundOn; autoBtn.textContent = on ? '❚❚' : '▶';
    if (!on) AU.stopVoice();
  }
  async function startFilm(from) {
    if (!soundOn) { await AU.unlock(); soundOn = true; document.body.classList.remove('silent'); AU.startMusic(0.5); }
    played.clear(); filmIdx = from; filmPhase = 'seek'; filmSeekStart = performance.now(); setFilm(true);
  }
  window.ICARE = { startFilm, chapters };
  autoBtn.onclick = () => { if (film) setFilm(false); else { const i = chapters.findIndex(c => c.inView && c.pinned); startFilm(Math.max(0, i)); } };
  ['touchstart', 'wheel', 'keydown'].forEach(ev => addEventListener(ev, e => {
    if (!film) return; if (e.target.closest && e.target.closest('#autoBtn')) return;
    if (performance.now() - filmSeekStart < 250) return;
    setFilm(false);
  }, { passive: true }));

  document.getElementById('btnSound').onclick = async () => { await AU.unlock(); soundOn = true; document.body.classList.remove('silent'); AU.startMusic(0.5); startFilm(0); };
  document.getElementById('btnSilent').onclick = () => { document.body.classList.add('silent'); chapters[0].el.scrollIntoView({ behavior: 'smooth' }); };
  document.body.classList.add('silent');

  let scrollTarget = null;
  function filmStep(now) {
    if (!film) return;
    const ch = chapters[filmIdx]; if (!ch) { setFilm(false); return; }
    const m = chapterMetrics(ch);
    if (filmPhase === 'seek') {
      scrollTarget = m.top + U0 * m.span;
      if (Math.abs(scrollY - scrollTarget) < 4 && AU.voiceReady(ch.p)) { AU.playVoice(ch.p); played.add(ch.p); filmPhase = 'play'; }
    } else {
      const t = AU.voiceTime(ch.p);
      scrollTarget = m.top + (U0 + Math.min(Math.max(t / ch.D, 0), 1) * (U1 - U0)) * m.span;
      if (t > ch.D + 0.35) {
        filmIdx++; filmPhase = 'seek';
        if (filmIdx >= chapters.length) { setFilm(false); document.getElementById('gameIntro').scrollIntoView({ behavior: 'smooth' }); }
      }
    }
    if (scrollTarget !== null && film) {
      const d = scrollTarget - scrollY, step = filmPhase === 'seek' ? Math.sign(d) * Math.min(Math.abs(d), Math.max(6, Math.abs(d) * 0.12)) : d * 0.25;
      filmSeekStart = now; window.scrollTo(0, scrollY + step);
    }
  }

  // ---- main loop ----
  function frame(now) {
    filmStep(now);
    let railY = null;
    chapters.forEach((ch, i) => {
      const m = chapterMetrics(ch); ch.inView = m.visible; ch.pinned = m.pinned;
      if (!m.visible) { if (ch.wasVisible) { ch.wasVisible = false; played.delete(ch.p); if (AU.voicePlaying(ch.p) && !film) AU.stopVoice(); } return; }
      ch.wasVisible = true;
      const scrollT = Math.min(Math.max((m.u - U0) / (U1 - U0), 0), 1) * ch.D;
      if (soundOn && !film && m.pinned && m.u > 0.02 && m.u < 0.85 && !played.has(ch.p)) { if (AU.playVoice(ch.p)) played.add(ch.p); }
      const vt = AU.voicePlaying(ch.p) ? AU.voiceTime(ch.p) : -1;
      const T = film && i === filmIdx && filmPhase === 'play' ? Math.max(vt, 0) - 0.02 : Math.max(scrollT, vt);
      reveal(ch, film && filmPhase === 'seek' && i === filmIdx ? -1 : T, now);
      const s = ch.cur;
      if (s && s.kind === 'paint') { const dur = Math.max(1.5, (s.items[s.items.length - 1].t - s.t0) + 1.2); kb(s, Math.min((now - s.since) / 1000 / dur, 1)); }
      if (s && s.kind === 'inset') s.strips.forEach((st, r) => { st.style.transform = `translate3d(${((r % 2 ? 1 : -1) * ((now / 1000) * 60 + r * 90)) % 400}px,0,0)`; });
      if (m.pinned) { const a0 = ALT[i], a1 = ALT[Math.min(i + 1, 10)]; railY = a0 + (a1 - a0) * Math.pow(m.u, 2); }
    });
    rail.classList.toggle('on', railY !== null);
    if (railY !== null) railDot.style.top = `${(1 - railY) * 100}%`;
    drawFx(now);
    requestAnimationFrame(frame);
  }
  const ready = document.fonts ? Promise.all(['400 100px Anton', '900 100px Archivo', '800 100px Cinzel', '800 100px "Bodoni Moda"', '900 100px "Bodoni Moda"', 'italic 500 100px "Bodoni Moda"'].map(f => document.fonts.load(f).catch(() => 0))).then(() => document.fonts.ready) : Promise.resolve();
  ready.then(() => { layout(); requestAnimationFrame(frame); });
  // decode every painting up-front so the first cut to it never janks
  addEventListener('load', () => { document.querySelectorAll('.shot img').forEach((im, i) => setTimeout(() => im.decode && im.decode().catch(() => 0), 60 * i)); });
  addEventListener('resize', () => { clearTimeout(layout._t); layout._t = setTimeout(layout, 120); });
})();
