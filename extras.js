// Hero sky, Bruegel hunt, outro answers, credits.
(() => {
  // ---------- hero sky ----------
  const cv = document.getElementById('heroSky'), c = cv.getContext('2d');
  let W, H, DPR;
  const rs = () => { DPR = Math.min(devicePixelRatio || 1, 2); W = cv.clientWidth; H = cv.clientHeight; cv.width = W * DPR; cv.height = H * DPR; };
  rs(); addEventListener('resize', rs);
  const fea = Array.from({ length: 14 }, () => ({ x: Math.random(), y: Math.random(), s: 6 + Math.random() * 12, v: 0.02 + Math.random() * 0.05, ph: Math.random() * 6 }));
  const birds = Array.from({ length: 5 }, (_, i) => ({ x: Math.random(), y: 0.2 + Math.random() * 0.25, v: 0.015 + Math.random() * 0.02, ph: Math.random() * 6 }));
  let heroVisible = true;
  new IntersectionObserver(e => { heroVisible = e[0].isIntersecting; }).observe(document.getElementById('hero'));
  function draw(now) {
    requestAnimationFrame(draw); if (!heroVisible) return;
    const t = now / 1000; c.setTransform(DPR, 0, 0, DPR, 0, 0); c.clearRect(0, 0, W, H);
    const sx = W * 0.72, sy = H * 0.2, R = Math.min(W, H) * 0.13;
    const g = c.createRadialGradient(sx, sy, 0, sx, sy, R * 5); g.addColorStop(0, 'rgba(255,250,220,1)'); g.addColorStop(0.12, 'rgba(255,220,120,.9)'); g.addColorStop(0.35, 'rgba(255,140,40,.25)'); g.addColorStop(1, 'rgba(255,100,20,0)');
    c.fillStyle = g; c.fillRect(0, 0, W, H);
    c.save(); c.translate(sx, sy); c.rotate(t * 0.05);
    for (let k = 0; k < 24; k++) { c.rotate(Math.PI * 2 / 24); c.fillStyle = `rgba(255,230,160,${0.06 + 0.05 * Math.sin(t + k)})`; c.beginPath(); c.moveTo(-R * 0.15, R); c.lineTo(0, R * (6 + Math.sin(t * 0.7 + k * 1.7))); c.lineTo(R * 0.15, R); c.fill(); }
    c.restore();
    // birds
    c.strokeStyle = 'rgba(20,10,25,.7)'; c.lineWidth = 2; c.lineCap = 'round';
    birds.forEach(b => { const x = ((b.x + t * b.v) % 1.2 - 0.1) * W, y = b.y * H + Math.sin(t + b.ph) * 8, f = Math.sin(t * 7 + b.ph) * 5; c.beginPath(); c.moveTo(x - 10, y - f); c.quadraticCurveTo(x - 4, y - 6, x, y); c.quadraticCurveTo(x + 4, y - 6, x + 10, y - f); c.stroke(); });
    // falling feathers
    fea.forEach(f => {
      const y = ((f.y + t * f.v) % 1.1 - 0.05) * H, x = f.x * W + Math.sin(t * 0.8 + f.ph) * 30, r = Math.sin(t + f.ph) * 0.9;
      c.save(); c.translate(x, y); c.rotate(r); c.fillStyle = 'rgba(255,240,210,.75)'; c.beginPath(); c.moveTo(0, -f.s); c.bezierCurveTo(f.s * .45, -f.s * .6, f.s * .4, f.s * .5, 0, f.s); c.bezierCurveTo(-f.s * .5, f.s * .4, -f.s * .4, -f.s * .6, 0, -f.s); c.fill(); c.restore();
    });
    // Icarus silhouette climbing toward the sun (backlit)
    {
      const P = 16, u = (t % P) / P, e = u * u * (3 - 2 * u);
      const x0 = W * 0.08, y0 = H * 0.78, x1 = sx - R * 0.2, y1 = sy + R * 0.25;
      const x = x0 + (x1 - x0) * e, y = y0 + (y1 - y0) * e - Math.sin(u * Math.PI) * H * 0.06;
      const sc = Math.min(W, H) / 900 * (2.7 - 1.5 * e), a = Math.min(1, u * 6) * Math.min(1, (1 - u) * 5);
      c.save(); c.translate(x, y); c.rotate(-0.55 + 0.1 * Math.sin(t)); c.scale(sc, sc); c.globalAlpha = a * 0.92; c.fillStyle = '#1b0b0e';
      const fl = Math.sin(t * 5.5), ky = Math.cos(0.6 + fl * 0.9);
      const wingS = (dx, al) => { c.globalAlpha = a * al; for (let k = 0; k < 9; k++) { const v = k / 8, bx = -18 * v + dx, by = -70 * ky * v, len = 30 + 40 * v; c.save(); c.translate(bx - len * 0.45, by); c.beginPath(); c.ellipse(0, 0, len / 2, 5 + 2 * (1 - v), 0.12, 0, 7); c.fill(); c.restore(); } };
      wingS(6, 0.7);
      c.globalAlpha = a * 0.92; c.beginPath(); c.ellipse(0, 2, 20, 7, 0, 0, 7); c.fill(); c.beginPath(); c.arc(25, -4, 7.5, 0, 7); c.fill();
      c.lineWidth = 5; c.lineCap = 'round'; c.strokeStyle = '#1b0b0e'; c.beginPath(); c.moveTo(-14, 4); c.quadraticCurveTo(-28, 9, -40, 7 + 3 * Math.sin(t * 4)); c.stroke(); c.beginPath(); c.moveTo(12, 0); c.quadraticCurveTo(24, -6, 34, -10); c.stroke();
      wingS(0, 0.92);
      c.restore(); c.globalAlpha = 1;
    }
    // sea line
    const hz = H * 0.86; const sg = c.createLinearGradient(0, hz, 0, H); sg.addColorStop(0, 'rgba(15,42,74,.0)'); sg.addColorStop(0.2, 'rgba(15,42,74,.85)'); sg.addColorStop(1, '#070b18'); c.fillStyle = sg; c.fillRect(0, hz - 10, W, H - hz + 10);
    c.strokeStyle = 'rgba(255,190,110,.35)'; c.lineWidth = 1.5;
    for (let r = 0; r < 3; r++) { c.beginPath(); for (let x = 0; x <= W; x += 8) { const y = hz + 10 + r * 16 + 3 * Math.sin(x / 30 + t * (1 + r * 0.4)); x ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke(); }
  }
  requestAnimationFrame(draw);

  // ---------- Bruegel: find Icarus ----------
  const find = document.getElementById('find'), msg = document.getElementById('findmsg'), mark = document.getElementById('tapmark');
  const TARGET = [0.855, 0.745]; let tries = 0, found = false;
  const HINTS = ['Pas là. Regarde du côté de l\'eau.', 'Plus près du bateau…', 'En bas à droite, sous le navire. Cherche des jambes.', 'Juste au-dessus de l\'oiseau perché sur la branche… presque !'];
  find.addEventListener('click', e => {
    if (found) return;
    const r = find.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
    mark.style.left = `${x * 100}%`; mark.style.top = `${y * 100}%`; mark.classList.remove('on'); void mark.offsetWidth; mark.classList.add('on');
    const d = Math.hypot((x - TARGET[0]) * 1.6, y - TARGET[1]);
    if (d < 0.075) {
      found = true; find.classList.add('found'); AU.sfx.splash(); setTimeout(() => AU.sfx.win(), 600);
      msg.textContent = tries ? `Trouvé en ${tries + 1} essais.` : 'Du premier coup. Œil de faucon.';
      setTimeout(() => { document.getElementById('reveal').hidden = false; }, 1300);
    } else { msg.textContent = HINTS[Math.min(tries, HINTS.length - 1)]; tries++; AU.sfx.flap(); }
  });

  // ---------- outro ----------
  const ans = document.getElementById('answer');
  const A = {
    haut: 'Alors retiens la première moitié : l\'ambition, oui — mais garde un œil sur la cire. Icare n\'a pas échoué parce qu\'il a rêvé, mais parce qu\'il a oublié la chaleur.',
    jamais: 'Alors retiens l\'autre moitié, celle que tout le monde oublie : voler trop bas aussi, ça noie. Dédale avait prévenu dans les deux sens. Décolle.',
  };
  document.querySelectorAll('#outro [data-a]').forEach(b => b.onclick = () => { ans.textContent = A[b.dataset.a]; AU.sfx.chime(); });

  // ---------- credits ----------
  document.getElementById('creditList').innerHTML = CREDITS.map(([a, l]) => `<li>${a} — <b>${l}</b></li>`).join('');
})();
