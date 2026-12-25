// "À toi de voler" — tap to flap between the sun and the sea. Everything is drawn in code.
(() => {
  const el = document.getElementById('game'), cv = document.getElementById('gameCanvas'), c = cv.getContext('2d');
  const $ = id => document.getElementById(id);
  const hudDist = $('hudDist'), mWax = $('mWax'), mWet = $('mWet'), gmsg = $('gmsg'), gover = $('gover');
  let W, H, DPR, running = false, state = 'idle', last = 0, raf = 0;
  const BEST_KEY = 'icare_best';
  const AUTOP = /autopilot/.test(location.search);
  const best = () => +localStorage.getItem(BEST_KEY) || 0;
  const showBest = () => { const b = best(); $('bestLine').textContent = b ? `Record : ${b} m` : ''; };
  showBest();

  function resize() { DPR = Math.min(devicePixelRatio || 1, 2); W = innerWidth; H = innerHeight; cv.width = W * DPR; cv.height = H * DPR; }

  // ---------- world ----------
  let P, D, gulls, pickups, parts, clouds, isles, dist, speed, t, shake, nextGull, nextPick, msgQ, sunLine, seaLine, follow, lastReason, msgShown;
  // Ovid, Metamorphoses VIII.220-222: Samos on the left (Delos and Paros behind), Lebinthos on the right, and Calymne rich in honey
  const MILES = [[60, 'Dédale : « Suis-moi. Pas trop haut. »'], [220, 'La Crète s\'éloigne…'], [420, 'Délos et Paros derrière toi'], [650, 'Samos, sur ta gauche'],
    [900, 'Lébinthos, sur ta droite'], [1200, 'Calymné, l\'île au miel'], [1600, 'Tu as dépassé Icare.'], [2200, 'Même Dédale est impressionné.'], [3000, 'Légende.']];
  function reset() {
    resize();
    P = { x: W * 0.3, y: H * 0.5, vy: 0, wax: 1, wet: 0, flap: 0, inv: 0, dead: false, rot: 0 };
    D = { x: W * 0.58, y: H * 0.45, flap: 0 };
    gulls = []; pickups = []; parts = []; dist = 0; speed = 230; t = 0; shake = 0; nextGull = 2.6; nextPick = 1.4; msgQ = MILES.slice(); follow = 0; msgShown = 0;
    clouds = Array.from({ length: 9 }, (_, i) => ({ x: Math.random() * W * 1.5, y: H * (0.12 + Math.random() * 0.55), s: 0.5 + Math.random(), z: 0.15 + Math.random() * 0.5 }));
    isles = Array.from({ length: 5 }, (_, i) => mkIsle(i * W * 0.45 + Math.random() * W * 0.3));
  }
  function mkIsle(x) { const w = 120 + Math.random() * 260, pts = []; for (let k = 0; k <= 12; k++) pts.push(Math.pow(Math.sin(k / 12 * Math.PI), 0.7) * (18 + Math.random() * 30) * (w / 250)); return { x, w, pts }; }

  function flap() {
    if (state === 'ready') { state = 'play'; msg(''); }
    if (state !== 'play') return;
    P.vy = -470 * (1 - P.wet * 0.38); P.flap = 1; AU.sfx.flap();
    for (let k = 0; k < 3; k++) parts.push({ x: P.x - 10, y: P.y + 6, vx: -80 - Math.random() * 80, vy: 40 + Math.random() * 60, life: 0.5, kind: 'air' });
  }
  el.addEventListener('pointerdown', e => { if (e.target.closest('button')) return; e.preventDefault(); flap(); });
  addEventListener('keydown', e => { if (running && (e.code === 'Space' || e.code === 'ArrowUp')) { e.preventDefault(); flap(); } });

  let msgTimer = 0;
  function msg(s, dur = 2.2) { gmsg.textContent = s; gmsg.classList.toggle('on', !!s); msgTimer = dur; }

  // ---------- loop ----------
  function step(dt) {
    t += dt;
    const k = Math.min(dist / 2600, 1);
    sunLine = H * (0.2 + 0.1 * k); seaLine = H * (0.8 - 0.08 * k);
    if (AUTOP && state === 'ready' && t > 1.2) flap();
    if (AUTOP && state === 'play' && P.y > D.y + 8 && P.vy > 40) flap();
    if (state === 'play' || state === 'dying') {
      speed = 230 + 200 * k; dist += speed * dt / 6;
      // physics
      P.vy += (1300 + 900 * P.wet) * dt; P.y += P.vy * dt; P.flap = Math.max(0, P.flap - dt * 4);
      if (P.y < 18) { P.y = 18; P.vy = Math.max(P.vy, 0); }
      P.rot += ((Math.max(-0.6, Math.min(0.9, P.vy / 700))) - P.rot) * Math.min(1, dt * 10);
      P.inv = Math.max(0, P.inv - dt);
      if (state === 'play') {
        // heat
        if (P.y < sunLine) { const heat = 1 - P.y / sunLine; P.wax -= (0.22 + 0.55 * heat) * dt; if (Math.random() < dt * 20) { AU.sfx.sizzle(); parts.push({ x: P.x + (Math.random() - .5) * 40, y: P.y, vx: -speed * 0.4, vy: 120 + Math.random() * 80, life: 1.4, kind: 'drop' }); } }
        else P.wax -= 0.008 * dt;
        // spray
        if (P.y > seaLine) { P.wet = Math.min(1, P.wet + (0.32 + 0.6 * (P.y - seaLine) / (H - seaLine)) * dt); if (Math.random() < dt * 25) parts.push({ x: P.x + (Math.random() - .5) * 50, y: H * 0.93, vx: -speed * 0.5, vy: -200 - Math.random() * 200, life: 0.9, kind: 'spray' }); }
        else P.wet = Math.max(0, P.wet - 0.07 * dt);
        // follow Daedalus bonus
        const near = Math.abs(P.y - D.y) < 70; follow = near ? Math.min(1, follow + dt * 2) : Math.max(0, follow - dt * 2);
        if (near) dist += speed * dt / 6 * 0.5;
        if (P.wax <= 0) die('haut'); else if (P.wet >= 1) die('bas'); else if (P.y > H * 0.935) die('mer');
        if (msgQ.length && dist >= msgQ[0][0]) { msg(msgQ.shift()[1]); AU.sfx.chime(); msgShown++; }
      } else { P.vy += 600 * dt; if (Math.random() < dt * 30) parts.push({ x: P.x, y: P.y, vx: -60 + Math.random() * 120, vy: -60 - Math.random() * 100, life: 1.5, kind: 'feather' }); if (P.y > H * 0.94) { splash(); endGame(); } }
      // Daedalus: smooth path through the safe band
      const mid = (sunLine + seaLine) / 2, amp = (seaLine - sunLine) * 0.28;
      D.y += ((mid + amp * Math.sin(t * 0.45) * Math.cos(t * 0.17)) - D.y) * Math.min(1, dt * 1.5); D.flap = (Math.sin(t * 7) + 1) / 2;
      // spawns
      nextGull -= dt; nextPick -= dt;
      if (nextGull <= 0) { const n = k > 0.4 && Math.random() < 0.4 ? 2 : 1; for (let i = 0; i < n; i++) gulls.push({ x: W + 40 + i * 60, y: sunLine + Math.random() * (seaLine - sunLine), ph: Math.random() * 6, v: 60 + Math.random() * 90 + 80 * k, amp: 20 + Math.random() * 40 }); nextGull = Math.max(0.8, 2.4 - 1.5 * k) * (0.6 + Math.random() * 0.8); }
      if (nextPick <= 0) { const wax = Math.random() < 0.55; pickups.push({ x: W + 30, y: wax ? H * (0.15 + Math.random() * 0.35) : H * (0.45 + Math.random() * 0.35), kind: wax ? 'wax' : 'feather', ph: Math.random() * 6 }); nextPick = 1.6 + Math.random() * 1.6; }
      gulls.forEach(g => { g.x -= (speed + g.v) * dt; g.y0 = g.y0 ?? g.y; g.y = g.y0 + Math.sin(t * 2 + g.ph) * g.amp; });
      pickups.forEach(p => { p.x -= speed * dt; });
      if (state === 'play') {
        gulls.forEach(g => { if (!g.hit && P.inv <= 0 && Math.hypot(g.x - P.x, g.y - P.y) < 34) { g.hit = true; P.wax -= 0.22; P.inv = 1.1; P.vy = 120; shake = 0.45; AU.sfx.hit(); for (let i = 0; i < 10; i++) parts.push({ x: P.x, y: P.y, vx: -100 + Math.random() * 200, vy: -150 + Math.random() * 200, life: 1.3, kind: 'feather' }); if (navigator.vibrate) navigator.vibrate(60); } });
        pickups.forEach(p => { if (!p.got && Math.hypot(p.x - P.x, p.y - P.y) < 40) { p.got = true; AU.sfx.chime(); if (p.kind === 'wax') P.wax = Math.min(1, P.wax + 0.25); else P.wet = Math.max(0, P.wet - 0.35); for (let i = 0; i < 12; i++) { const a = Math.random() * 6.3; parts.push({ x: p.x, y: p.y, vx: Math.cos(a) * 160, vy: Math.sin(a) * 160, life: 0.6, kind: 'spark', col: p.kind === 'wax' ? '#FFD54A' : '#fff' }); } } });
      }
      gulls = gulls.filter(g => g.x > -60); pickups = pickups.filter(p => p.x > -40 && !p.got);
    }
    clouds.forEach(cl => { cl.x -= (speed * cl.z) * dt * (state === 'ready' ? 0.4 : 1); if (cl.x < -250 * cl.s) { cl.x = W + 200; cl.y = H * (0.12 + Math.random() * 0.55); } });
    isles.forEach(is => { is.x -= speed * 0.08 * dt * (state === 'ready' ? 0.4 : 1); if (is.x + is.w < 0) Object.assign(is, mkIsle(W + Math.random() * W * 0.6)); });
    parts.forEach(p => { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += (p.kind === 'feather' ? 60 : p.kind === 'air' ? 0 : 700) * dt; p.life -= dt; p.rot = (p.rot || 0) + dt * 3; });
    parts = parts.filter(p => p.life > 0);
    shake = Math.max(0, shake - dt);
    if (msgTimer > 0) { msgTimer -= dt; if (msgTimer <= 0 && state === 'play') gmsg.classList.remove('on'); }
    // HUD + audio
    hudDist.textContent = Math.floor(dist);
    mWax.style.width = `${Math.max(0, P.wax) * 100}%`; mWet.style.width = `${P.wet * 100}%`;
    mWax.parentNode.classList.toggle('warn', P.wax < 0.3); mWet.parentNode.classList.toggle('warn', P.wet > 0.7);
    AU.wind(state === 'play' ? 0.4 + Math.min(1, Math.abs(P.vy) / 600) * 0.6 : 0.15);
  }

  function die(reason) { if (state !== 'play') return; lastReason = reason; state = 'dying'; shake = 0.4; AU.sfx.whoosh(); msg(reason === 'haut' ? 'La cire fond…' : reason === 'bas' ? 'Tes ailes sont trop lourdes…' : '', 3); }
  function splash() { AU.sfx.splash(); for (let i = 0; i < 40; i++) parts.push({ x: P.x + (Math.random() - .5) * 30, y: H * 0.93, vx: (Math.random() - .5) * 300, vy: -200 - Math.random() * 450, life: 1.2, kind: 'spray' }); shake = 0.6; }
  function endGame() {
    if (state === 'over') return; state = 'over';
    const d = Math.floor(dist), b = best(), rec = d > b; if (rec) localStorage.setItem(BEST_KEY, d);
    $('goKicker').textContent = rec && b ? 'Nouveau record' : 'Fin du vol';
    $('goTitle').innerHTML = lastReason === 'haut' ? 'TROP <em>haut.</em>' : 'TROP <em>bas.</em>';
    $('goText').textContent = lastReason === 'haut' ? 'Le soleil a fait fondre la cire. Exactement comme Icare.' : lastReason === 'bas' ? "L'écume a alourdi tes plumes. La moitié du conseil qu'on oublie toujours." : 'Tu as touché la mer. Elle porte déjà le nom de quelqu\'un…';
    $('goDist').textContent = d; $('goBest').textContent = `Record : ${Math.max(d, b)} m`;
    setTimeout(() => { gover.hidden = false; if (rec) AU.sfx.win(); }, 500);
    gmsg.classList.remove('on'); showBest();
  }

  // ---------- drawing ----------
  function figure(x, y, rot, flapAmt, wax, old, alpha = 1) {
    c.save(); c.translate(x, y); c.rotate(rot); c.globalAlpha = alpha;
    const sc = Math.min(W, H) / 330; c.scale(sc, sc);
    const phi = flapAmt > 0.02 ? 0.25 + Math.PI * 0.85 * (1 - flapAmt) : (old ? 0.35 + 1.2 * (1 + Math.sin(t * 6)) / 2 : 0.75 + 0.22 * Math.sin(t * 3.2));
    wing(false, phi, wax, old);
    const skin = old ? '#b98a62' : '#efc39c', skinD = old ? '#8f6646' : '#c9926a';
    // legs
    c.strokeStyle = skinD; c.lineCap = 'round'; c.lineWidth = 5;
    c.beginPath(); c.moveTo(-14, 4); c.quadraticCurveTo(-28, 8, -40, 6 + 2 * Math.sin(t * 5)); c.stroke();
    c.strokeStyle = skin; c.beginPath(); c.moveTo(-14, 6); c.quadraticCurveTo(-27, 12, -39, 13 + 2 * Math.sin(t * 5 + 1)); c.stroke();
    // torso
    const tg = c.createLinearGradient(0, -8, 0, 9); tg.addColorStop(0, skin); tg.addColorStop(1, skinD);
    c.fillStyle = tg; c.beginPath(); c.ellipse(2, 2, 19, 7.5, -0.04, 0, 7); c.fill();
    // arm reaching forward
    c.strokeStyle = skin; c.lineWidth = 4.5; c.beginPath(); c.moveTo(12, 0); c.quadraticCurveTo(24, 6, 33, 4); c.stroke();
    // cloth
    c.fillStyle = old ? '#6b4a2a' : '#d6283a';
    c.beginPath(); c.moveTo(-12, -3); c.lineTo(-2, -5); c.lineTo(-4, 9); c.quadraticCurveTo(-20 - 6 * Math.sin(t * 9), 16, -34 - 4 * Math.sin(t * 7), 11 + 4 * Math.sin(t * 9)); c.quadraticCurveTo(-22, 6, -12, -3); c.fill();
    // head
    c.fillStyle = skin; c.beginPath(); c.arc(25, -5, 7.5, 0, 7); c.fill();
    c.fillStyle = old ? '#e2ddd3' : '#3a2414';
    c.beginPath(); c.arc(24, -7, 7.8, Math.PI * 0.95, Math.PI * 2.0); c.quadraticCurveTo(22, -2, 16, -2); c.fill();
    if (old) { c.beginPath(); c.moveTo(28, -1); c.quadraticCurveTo(33, 6, 26, 9); c.quadraticCurveTo(22, 4, 24, -1); c.fill(); }
    wing(true, phi, wax, old);
    c.restore(); c.globalAlpha = 1;
  }
  // side view wing: bone from shoulder to tip, feathers trailing backwards; phi 0 = fully up, PI = fully down
  function wing(near, phi, wax, old) {
    c.save(); c.translate(4, -3);
    if (!near) { c.translate(4, -3); c.globalAlpha *= 0.72; }
    const span = 66, ky = Math.cos(phi), n = 11, keep = Math.max(3, Math.round(n * (0.3 + 0.7 * Math.max(0, wax))));
    const tipX = -span * 0.32, tipY = -span * ky;
    for (let k = n - 1; k >= 0; k--) {
      if (k >= keep) continue;
      const v = k / (n - 1), bx = tipX * v + 2 * (1 - v), by = tipY * v;
      const len = span * (0.34 + 0.5 * v) * (near ? 1 : 0.92), dir = Math.PI - 0.12 + (ky > 0 ? 0.35 : -0.35) * v * 0.6;
      c.save(); c.translate(bx + Math.cos(dir) * len * 0.45, by + Math.sin(dir) * len * 0.45); c.rotate(dir);
      const g = c.createLinearGradient(-len / 2, 0, len / 2, 0);
      if (old) { g.addColorStop(0, '#e9e1d2'); g.addColorStop(1, '#8a735a'); } else { g.addColorStop(0, '#fffaf0'); g.addColorStop(0.55, '#ffe7a8'); g.addColorStop(1, '#d99a3a'); }
      c.fillStyle = g; c.beginPath(); c.ellipse(0, 0, len / 2, 4.6 + 2 * (1 - v), 0, 0, 7); c.fill();
      c.strokeStyle = 'rgba(90,50,10,.35)'; c.lineWidth = 0.9; c.beginPath(); c.moveTo(-len / 2, 0); c.lineTo(len / 2, 0); c.stroke();
      c.restore();
    }
    c.strokeStyle = old ? '#7a6248' : '#c98b2b'; c.lineWidth = 4; c.lineCap = 'round';
    c.beginPath(); c.moveTo(2, 0); c.quadraticCurveTo(tipX * 0.4 + 4, tipY * 0.55 - 4 * Math.sign(ky || 1), tipX * (keep / n), tipY * (keep / n)); c.stroke();
    c.restore();
  }
  function gull(x, y, ph) {
    const f = Math.sin(t * 9 + ph) * 10; c.strokeStyle = '#1b1b24'; c.lineWidth = 3.2; c.lineCap = 'round';
    c.beginPath(); c.moveTo(x - 22, y - f); c.quadraticCurveTo(x - 10, y - 12 - f * 0.4, x, y); c.quadraticCurveTo(x + 10, y - 12 - f * 0.4, x + 22, y - f); c.stroke();
    c.fillStyle = '#f4f1ea'; c.beginPath(); c.ellipse(x, y + 1, 6, 3, 0, 0, 7); c.fill();
  }
  function drop(x, y, s, col) {
    c.fillStyle = col; c.beginPath(); c.moveTo(x, y - s); c.bezierCurveTo(x + s * 0.3, y - s * 0.4, x + s * 0.65, y, x + s * 0.6, y + s * 0.3); c.arc(x, y + s * 0.3, s * 0.6, 0, Math.PI); c.bezierCurveTo(x - s * 0.65, y, x - s * 0.3, y - s * 0.4, x, y - s); c.fill();
  }
  function feather(x, y, s, rot, col) {
    c.save(); c.translate(x, y); c.rotate(rot); c.fillStyle = col; c.beginPath(); c.moveTo(0, -s); c.bezierCurveTo(s * 0.45, -s * 0.6, s * 0.4, s * 0.5, 0, s); c.bezierCurveTo(-s * 0.5, s * 0.4, -s * 0.4, -s * 0.6, 0, -s); c.fill();
    c.strokeStyle = 'rgba(0,0,0,.25)'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(0, -s * 0.9); c.lineTo(0, s * 1.2); c.stroke(); c.restore();
  }
  function draw() {
    c.setTransform(DPR, 0, 0, DPR, 0, 0);
    if (shake > 0) c.translate((Math.random() - .5) * 18 * shake, (Math.random() - .5) * 18 * shake);
    const heat = Math.max(0, 1 - P.y / Math.max(sunLine * 1.6, 1));
    // sky
    const g = c.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, `rgb(${255},${Math.round(150 - 40 * heat)},${Math.round(60 - 30 * heat)})`); g.addColorStop(0.22, '#f6b26b'); g.addColorStop(0.5, '#8fb8d8'); g.addColorStop(0.8, '#5d8fbf'); g.addColorStop(1, '#1d3c66');
    c.fillStyle = g; c.fillRect(-20, -20, W + 40, H + 40);
    // sun
    const sx = W * 0.78, sy = -H * 0.02, sr = Math.min(W, H) * (0.16 + 0.05 * heat);
    const sg = c.createRadialGradient(sx, sy, 0, sx, sy, sr * 4); sg.addColorStop(0, 'rgba(255,255,230,1)'); sg.addColorStop(0.18, 'rgba(255,230,120,.95)'); sg.addColorStop(0.4, `rgba(255,150,40,${0.35 + 0.4 * heat})`); sg.addColorStop(1, 'rgba(255,120,30,0)');
    c.fillStyle = sg; c.fillRect(-20, -20, W + 40, H * 0.7);
    c.save(); c.translate(sx, sy); c.rotate(t * 0.15); c.fillStyle = `rgba(255,236,150,${0.25 + 0.3 * heat})`;
    for (let k = 0; k < 14; k++) { c.rotate(Math.PI * 2 / 14); c.beginPath(); c.moveTo(-sr * 0.12, sr); c.lineTo(0, sr * (2.4 + 0.3 * Math.sin(t * 2 + k))); c.lineTo(sr * 0.12, sr); c.fill(); }
    c.restore();
    // heat band
    const hb = c.createLinearGradient(0, 0, 0, sunLine); hb.addColorStop(0, 'rgba(255,90,20,.42)'); hb.addColorStop(1, 'rgba(255,90,20,0)'); c.fillStyle = hb; c.fillRect(-20, -20, W + 40, sunLine + 20);
    c.setLineDash([6, 10]); c.strokeStyle = 'rgba(255,240,200,.35)'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(0, sunLine); c.lineTo(W, sunLine); c.moveTo(0, seaLine); c.lineTo(W, seaLine); c.stroke(); c.setLineDash([]);
    // clouds
    clouds.forEach(cl => { c.fillStyle = `rgba(255,248,240,${0.35 + cl.z * 0.5})`; const s = cl.s * 70; c.beginPath(); c.ellipse(cl.x, cl.y, s * 1.6, s * 0.45, 0, 0, 7); c.ellipse(cl.x - s * 0.6, cl.y + 4, s, s * 0.35, 0, 0, 7); c.ellipse(cl.x + s * 0.5, cl.y - s * 0.15, s * 0.8, s * 0.4, 0, 0, 7); c.fill(); });
    // islands on horizon
    const hz = H * 0.9; c.fillStyle = '#3f5f80';
    isles.forEach(is => { c.beginPath(); c.moveTo(is.x, hz); is.pts.forEach((h, k) => c.lineTo(is.x + is.w * k / 12, hz - h)); c.lineTo(is.x + is.w, hz); c.fill(); });
    // spray band
    const sb = c.createLinearGradient(0, seaLine, 0, H); sb.addColorStop(0, 'rgba(200,230,255,0)'); sb.addColorStop(1, 'rgba(200,230,255,.35)'); c.fillStyle = sb; c.fillRect(-20, seaLine, W + 40, H - seaLine + 20);
    // sea
    const sea = c.createLinearGradient(0, hz, 0, H); sea.addColorStop(0, '#2c6aa8'); sea.addColorStop(1, '#0b2a4d'); c.fillStyle = sea; c.fillRect(-20, hz, W + 40, H - hz + 20);
    for (let r = 0; r < 4; r++) { c.strokeStyle = `rgba(255,255,255,${0.12 + r * 0.06})`; c.lineWidth = 2 + r; c.beginPath(); for (let x = -20; x <= W + 20; x += 10) { const y = hz + 8 + r * (H - hz) / 4 + 5 * Math.sin(x / 40 + t * (2 + r) + r); x === -20 ? c.moveTo(x, y) : c.lineTo(x, y); } c.stroke(); }
    // pickups
    pickups.forEach(p => { const bob = Math.sin(t * 3 + p.ph) * 6; c.save(); c.shadowColor = p.kind === 'wax' ? '#ffcc33' : '#fff'; c.shadowBlur = 18; if (p.kind === 'wax') drop(p.x, p.y + bob, 13, '#ffcf4a'); else feather(p.x, p.y + bob, 14, 0.5 + Math.sin(t * 2 + p.ph) * 0.3, '#fffdf6'); c.restore(); });
    // Daedalus + guide line
    if (state !== 'idle') {
      if (follow > 0.05) { c.strokeStyle = `rgba(255,230,160,${0.45 * follow})`; c.lineWidth = 2; c.setLineDash([3, 6]); c.beginPath(); c.moveTo(P.x + 20, P.y); c.lineTo(D.x - 30, D.y); c.stroke(); c.setLineDash([]); c.font = '800 11px Archivo'; c.fillStyle = `rgba(255,240,200,${follow})`; c.fillText('SUIS DÉDALE ×1,5', D.x - 50, D.y - 62); }
      figure(D.x, D.y, Math.sin(t * 0.9) * 0.08, D.flap, 1, true, 0.92);
    }
    gulls.forEach(gg => gull(gg.x, gg.y, gg.ph));
    // player
    if (!(P.inv > 0 && Math.floor(t * 16) % 2)) figure(P.x, P.y, P.rot, P.flap, P.wax, false);
    // particles
    parts.forEach(p => {
      const a = Math.max(0, Math.min(1, p.life * 2));
      if (p.kind === 'drop') { c.globalAlpha = a; drop(p.x, p.y, 4, '#ffb84a'); }
      else if (p.kind === 'feather') { c.globalAlpha = a; feather(p.x, p.y, 7, p.rot, '#fff3d6'); }
      else if (p.kind === 'spray') { c.globalAlpha = a * 0.8; c.fillStyle = '#e8f4ff'; c.beginPath(); c.arc(p.x, p.y, 3, 0, 7); c.fill(); }
      else if (p.kind === 'spark') { c.globalAlpha = a; c.fillStyle = p.col; c.beginPath(); c.arc(p.x, p.y, 2.5, 0, 7); c.fill(); }
      else if (p.kind === 'air') { c.globalAlpha = a * 0.5; c.strokeStyle = '#fff'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(p.x + 14, p.y - 2); c.stroke(); }
    });
    c.globalAlpha = 1;
    // heat vignette
    if (heat > 0.1) { const v = c.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.3, W / 2, H / 2, Math.max(W, H) * 0.75); v.addColorStop(0, 'rgba(255,80,0,0)'); v.addColorStop(1, `rgba(255,80,0,${0.45 * heat})`); c.fillStyle = v; c.fillRect(0, 0, W, H); }
    if (P.wet > 0.4) { c.fillStyle = `rgba(20,60,120,${(P.wet - 0.4) * 0.45})`; c.fillRect(0, 0, W, H); }
    if (state === 'ready') {
      c.fillStyle = 'rgba(0,0,0,.35)'; c.fillRect(0, 0, W, H); const bd = c.createLinearGradient(0, H * 0.26, 0, H * 0.46); bd.addColorStop(0, 'rgba(10,15,35,0)'); bd.addColorStop(0.5, 'rgba(10,15,35,.55)'); bd.addColorStop(1, 'rgba(10,15,35,0)'); c.fillStyle = bd; c.fillRect(0, H * 0.26, W, H * 0.2);
      c.textAlign = 'center'; c.fillStyle = '#fff'; c.font = `italic 600 ${Math.min(W * 0.075, 34)}px "Bodoni Moda"`; c.fillText('Ni trop haut… ni trop bas.', W / 2, H * 0.36);
      c.font = `800 ${Math.min(W * 0.04, 16)}px Archivo`; c.fillStyle = 'rgba(255,255,255,.85)'; c.fillText('TAPE POUR BATTRE DES AILES', W / 2, H * 0.36 + 40);
      c.fillText('↑ soleil : la cire fond      écume : ailes lourdes ↓', W / 2, H * 0.36 + 66); c.textAlign = 'left';
      P.y = H * 0.5 + Math.sin(t * 3) * 10; P.flap = (Math.sin(t * 6) + 1) / 2;
    }
  }
  function loop(now) {
    if (!running) return;
    const dt = Math.min(0.033, (now - last) / 1000 || 0); last = now;
    step(dt); draw(); raf = requestAnimationFrame(loop);
  }
  async function open() {
    if (!AU.enabled) await AU.unlock();
    AU.stopVoice(); AU.startMusic(0.42); AU.setMusic(0.42, 0.8);
    el.hidden = false; document.body.classList.add('locked'); gover.hidden = true;
    reset(); state = 'ready'; running = true; last = performance.now(); raf = requestAnimationFrame(loop);
  }
  function close() { running = false; cancelAnimationFrame(raf); el.hidden = true; document.body.classList.remove('locked'); AU.wind(0); AU.setMusic(0.35, 0.3); document.getElementById('bruegel').scrollIntoView({ behavior: 'smooth' }); }
  $('btnPlay').onclick = open;
  $('btnAgain').onclick = () => { gover.hidden = true; reset(); state = 'ready'; };
  $('btnQuit').onclick = close;
  $('btnShare').onclick = async () => {
    const d = $('goDist').textContent, text = `J'ai volé ${d} m avant que ${lastReason === 'haut' ? 'le soleil fasse fondre mes ailes' : 'la mer m\'avale'}. Tu fais mieux qu'Icare ?`;
    const url = location.href.split('#')[0] + '#gameIntro';
    try { if (navigator.share) await navigator.share({ title: 'ICARE', text, url }); else { await navigator.clipboard.writeText(text + ' ' + url); $('btnShare').textContent = 'Lien copié !'; } } catch (e) {}
  };
  addEventListener('resize', () => { if (running) { const oy = P.y / H; resize(); P.y = oy * H; P.x = W * 0.3; D.x = W * 0.58; } });
  window.ICARE_GAME = { open, close, get state() { return state; }, get dist() { return dist; } };
})();
