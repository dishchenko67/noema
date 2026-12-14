/* B — MINDS IN MOTION
   Жива мережа: вузли пливуть, близькі з'єднуються. «Думки» (імпульси) біжать по зв'язках і підсвічують вузли.
   Курсор — теж вузол. Клік — хвиля й пачка думок з найближчого вузла. */
(() => {
  const cv = document.getElementById('viz'), ctx = cv.getContext('2d');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const AQ = '159,223,236';
  let W, H, DPR, CX, CY, D, nodes = [], pulses = [], waves = [], links = 0, lastSpawn = 0;
  const mouse = {x:-9999, y:-9999};
  const mn = document.getElementById('mn'), ml = document.getElementById('ml'), mt = document.getElementById('mt');

  const glow = (() => {
    const c = document.createElement('canvas'), r = 32; c.width = c.height = r*2;
    const g = c.getContext('2d'), gr = g.createRadialGradient(r,r,0,r,r,r);
    gr.addColorStop(0,`rgba(${AQ},1)`); gr.addColorStop(.3,`rgba(${AQ},.35)`); gr.addColorStop(1,`rgba(${AQ},0)`);
    g.fillStyle = gr; g.fillRect(0,0,r*2,r*2); return c;
  })();
  // «Тихі зони»: під дрібним текстом мережа майже гасне, щоб текст читався
  const QUIET = '.side, #meta, .by, .made, .about, footer', PAD = 26, FALL = 80, MIN = .1;
  let zones = [];
  function measure(){
    zones = [...document.querySelectorAll(QUIET)].map(el => {
      const r = el.getBoundingClientRect();
      return {l:r.left - PAD, r:r.right + PAD, t:r.top - PAD, b:r.bottom + PAD};
    });
  }
  function fade(x, y){
    let f = 1;
    for (const z of zones){
      const dx = Math.max(z.l - x, 0, x - z.r), dy = Math.max(z.t - y, 0, y - z.b);
      if (dx > FALL || dy > FALL) continue;
      const k = Math.min(1, Math.hypot(dx, dy)/FALL), v = MIN + (1 - MIN)*k*k*(3 - 2*k);
      if (v < f) f = v;
    }
    return f;
  }
  const gauss = () => (Math.random()+Math.random()+Math.random()+Math.random()-2)/2;

  function resize(){
    DPR = Math.min(devicePixelRatio || 1, 2);
    W = cv.clientWidth; H = cv.clientHeight;
    cv.width = W*DPR; cv.height = H*DPR; ctx.setTransform(DPR,0,0,DPR,0,0);
    const narrow = W < 860;
    CX = W*(narrow ? .5 : .56); CY = H*(narrow ? .42 : .5);
    D = Math.max(90, Math.min(W,H)*.16);
    const n = Math.round(W*H/5200);
    nodes = Array.from({length:n}, (_, i) => {
      const core = i < n*.72;                               // ядро щільніше в центрі
      const hx = core ? CX + gauss()*W*.36 : Math.random()*W;
      const hy = core ? CY + gauss()*H*.6 : Math.random()*H;
      return {hx, hy, x:hx, y:hy, ph:Math.random()*6.28, sp:.2 + Math.random()*.5, amp:10 + Math.random()*26, e:0, nb:[]};
    });
  }

  function nearest(x, y){
    let best = null, bd = 1e9;
    for (const n of nodes){ const d = (n.x-x)**2 + (n.y-y)**2; if (d < bd){ bd = d; best = n; } }
    return best;
  }
  function spawn(from, hops){
    if (!from || !from.nb.length) return;
    const to = from.nb[Math.random()*from.nb.length|0];
    pulses.push({a:from, b:to, k:0, hops, sp:.03 + Math.random()*.03});
  }

  function frame(ms){
    const t = ms*.001;
    ctx.clearRect(0,0,W,H);
    ctx.globalCompositeOperation = 'lighter';

    // рух вузлів
    for (const n of nodes){
      if (!reduce){
        n.x = n.hx + Math.sin(t*n.sp + n.ph)*n.amp;
        n.y = n.hy + Math.cos(t*n.sp*.8 + n.ph*1.3)*n.amp;
      }
      n.e *= .965; n.nb.length = 0; n.f = fade(n.x, n.y);
    }

    // зв'язки: 3 відра прозорості → 3 штрихи замість тисяч
    const buckets = [[],[],[]]; links = 0;
    for (let i = 0; i < nodes.length; i++){
      const a = nodes[i];
      for (let j = i+1; j < nodes.length; j++){
        const b = nodes[j], dx = a.x-b.x, dy = a.y-b.y;
        if (Math.abs(dx) > D || Math.abs(dy) > D) continue;
        const d = Math.hypot(dx,dy);
        if (d > D) continue;
        a.nb.push(b); b.nb.push(a); links++;
        const q = Math.min(a.f, b.f, fade((a.x+b.x)/2, (a.y+b.y)/2));
        const s = (1 - d/D + Math.max(a.e, b.e)*.8)*q;
        if (s < .08) continue;
        buckets[s > .75 ? 2 : s > .4 ? 1 : 0].push(a, b);
      }
    }
    const alph = [.07, .16, .38];
    ctx.lineWidth = 1;
    buckets.forEach((arr, k) => {
      ctx.strokeStyle = `rgba(${AQ},${alph[k]})`; ctx.beginPath();
      for (let i = 0; i < arr.length; i += 2){ ctx.moveTo(arr[i].x, arr[i].y); ctx.lineTo(arr[i+1].x, arr[i+1].y); }
      ctx.stroke();
    });

    // курсор як вузол
    if (mouse.x > -999){
      ctx.strokeStyle = `rgba(${AQ},.45)`; ctx.beginPath();
      for (const n of nodes){
        const d = Math.hypot(n.x-mouse.x, n.y-mouse.y);
        if (d < D*1.4){ ctx.moveTo(mouse.x, mouse.y); ctx.lineTo(n.x, n.y); n.e = Math.max(n.e, (1 - d/(D*1.4))*.6); }
      }
      ctx.stroke();
      ctx.globalAlpha = .8; ctx.drawImage(glow, mouse.x-14, mouse.y-14, 28, 28); ctx.globalAlpha = 1;
    }

    // імпульси-думки
    if (!reduce && t - lastSpawn > .22 && pulses.length < 40){ lastSpawn = t; spawn(nodes[Math.random()*nodes.length|0], 4 + Math.random()*6|0); }
    for (let i = pulses.length - 1; i >= 0; i--){
      const p = pulses[i]; p.k += p.sp;
      const x = p.a.x + (p.b.x - p.a.x)*p.k, y = p.a.y + (p.b.y - p.a.y)*p.k;
      ctx.globalAlpha = fade(x, y);
      ctx.strokeStyle = `rgba(233,247,250,.55)`; ctx.beginPath();
      const k0 = Math.max(0, p.k - .35);
      ctx.moveTo(p.a.x + (p.b.x-p.a.x)*k0, p.a.y + (p.b.y-p.a.y)*k0); ctx.lineTo(x, y); ctx.stroke();
      ctx.drawImage(glow, x-9, y-9, 18, 18); ctx.globalAlpha = 1;
      if (p.k >= 1){
        p.b.e = 1; pulses.splice(i, 1);
        if (p.hops > 0) spawn(p.b, p.hops - 1);
      }
    }

    // хвилі від кліку
    for (let i = waves.length - 1; i >= 0; i--){
      const w = waves[i]; w.r += 7; w.a *= .955;
      ctx.strokeStyle = `rgba(${AQ},${w.a})`; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.arc(w.x, w.y, w.r, 0, 6.283); ctx.stroke(); ctx.lineWidth = 1;
      for (const n of nodes){ const d = Math.hypot(n.x-w.x, n.y-w.y); if (Math.abs(d - w.r) < 10) n.e = Math.max(n.e, w.a*1.6); }
      if (w.a < .02) waves.splice(i, 1);
    }

    // вузли
    ctx.fillStyle = `rgb(${AQ})`;
    for (const n of nodes){
      const r = 1.1 + n.e*2.2;
      ctx.globalAlpha = (.55 + n.e*.45)*n.f;
      ctx.beginPath(); ctx.arc(n.x, n.y, r, 0, 6.283); ctx.fill();
      if (n.e > .15){ const s = 10 + n.e*26; ctx.globalAlpha = n.e*.8*n.f; ctx.drawImage(glow, n.x-s/2, n.y-s/2, s, s); }
    }
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    requestAnimationFrame(frame);
  }

  setInterval(() => { mn.textContent = nodes.length; ml.textContent = links; mt.textContent = pulses.length; }, 250);
  addEventListener('resize', () => { resize(); measure(); });
  // тексти з'являються з анімацією — міряємо після неї
  measure(); document.fonts.ready.then(measure); setTimeout(measure, 2600);
  addEventListener('pointermove', e => { mouse.x = e.clientX; mouse.y = e.clientY; });
  document.documentElement.addEventListener('pointerleave', () => { mouse.x = mouse.y = -9999; });
  addEventListener('click', e => {
    if (e.target.closest('a')) return;
    waves.push({x:e.clientX, y:e.clientY, r:4, a:.5});
    const n = nearest(e.clientX, e.clientY);
    for (let i = 0; i < 8; i++) spawn(n, 7);
  });
  resize(); requestAnimationFrame(frame);
})();
