export function initMagnetDock() {
  const st = document.getElementById('mf-st');
  const row = document.getElementById('mf-row');
  const bs = Array.from(row.querySelectorAll('.mf-b'));
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const P = { on: false, x: 0, y: 0 };
  let raf = 0;

  const D = bs.map((b) => ({
    b,
    f: b.firstElementChild,
    i: b.querySelector('.mf-i'),
    rx: 0,
    ry: 0,
    r: 25,
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
  }));

  function seats() {
    const s = st.getBoundingClientRect();
    D.forEach((d) => {
      const r = d.b.getBoundingClientRect();
      d.rx = r.left + r.width / 2 - s.left - d.x;
      d.ry = r.top + r.height / 2 - s.top - d.y;
      d.r = r.width / 2;
    });
  }

  function frame() {
    raf = 0;
    const R = 85;
    let moving = false;
    const tx = [];
    const ty = [];

    for (let i = 0; i < D.length; i++) {
      const d = D[i];
      let gx = 0;
      let gy = 0;
      if (P.on) {
        const dx = P.x - d.rx;
        const dy = P.y - d.ry;
        const dist = Math.hypot(dx, dy);
        if (dist < R + d.r) {
          const pull = Math.pow(1 - Math.min(1, dist / (R + d.r)), 1.4);
          const cap = d.r * 0.25;
          gx = dx * pull * 0.25;
          gy = dy * pull * 0.25;
          const m = Math.hypot(gx, gy);
          if (m > cap) {
            gx *= cap / m;
            gy *= cap / m;
          }
        }
      }
      tx[i] = gx;
      ty[i] = gy;
    }

    for (let i = 0; i < D.length; i++) {
      const d = D[i];
      let nx = 0;
      let ny = 0;
      let n = 0;
      if (i > 0) { nx += D[i - 1].x; ny += D[i - 1].y; n++; }
      if (i < D.length - 1) { nx += D[i + 1].x; ny += D[i + 1].y; n++; }
      const goalX = tx[i] + (n ? nx / n : 0) * 0.18;
      const goalY = ty[i] + (n ? ny / n : 0) * 0.18;
      d.vx = (d.vx + (goalX - d.x) * 0.09) * 0.8;
      d.vy = (d.vy + (goalY - d.y) * 0.09) * 0.8;
      d.x += d.vx;
      d.y += d.vy;
      if (Math.abs(d.vx) + Math.abs(d.vy) > 0.02 || Math.abs(d.x - goalX) + Math.abs(d.y - goalY) > 0.05) {
        moving = true;
      }
      d.b.style.transform = `translate(${d.x.toFixed(2)}px,${d.y.toFixed(2)}px)`;
      d.i.style.transform = `translate(${(d.x * 0.3).toFixed(2)}px,${(d.y * 0.3).toFixed(2)}px)`;
      d.f.style.setProperty('--l', Math.min(1, Math.hypot(d.x, d.y) / (d.r * 0.25)).toFixed(3));
    }
    if (moving || P.on) raf = requestAnimationFrame(frame);
  }

  function wake() {
    if (!reduce && !raf) raf = requestAnimationFrame(frame);
  }

  st.addEventListener('pointermove', (e) => {
    const s = st.getBoundingClientRect();
    P.x = e.clientX - s.left;
    P.y = e.clientY - s.top;
    P.on = true;
    wake();
  });
  st.addEventListener('pointerleave', () => {
    P.on = false;
    wake();
  });

  bs.forEach((b) => {
    b.addEventListener('click', () => {
      b.classList.remove('mf-hit');
      void b.offsetWidth;
      b.classList.add('mf-hit');
    });
    b.addEventListener('animationend', () => b.classList.remove('mf-hit'));
  });

  window.addEventListener('resize', () => {
    seats();
    wake();
  });
  seats();
}
