/* Фон: кілька шарів частинок, що повільно пливуть, мерехтять і зсуваються за курсором (паралакс). */
(() => {
  const cv = document.getElementById('fx'), ctx = cv.getContext('2d');
  const AQUA = [159,223,236];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let W, H, DPR, parts = [], bokeh = [];
  const mouse = {x:0, y:0, tx:0, ty:0};

  // м'який «світляк» як спрайт — дешевше за shadowBlur
  function sprite(r, a){
    const c = document.createElement('canvas'); c.width = c.height = r*2;
    const g = c.getContext('2d'), gr = g.createRadialGradient(r,r,0,r,r,r);
    gr.addColorStop(0,`rgba(${AQUA},${a})`); gr.addColorStop(.35,`rgba(${AQUA},${a*.35})`); gr.addColorStop(1,`rgba(${AQUA},0)`);
    g.fillStyle = gr; g.fillRect(0,0,r*2,r*2); return c;
  }
  const glow = sprite(32, 1), soft = sprite(128, .5);

  const rnd = (a,b) => a + Math.random()*(b-a);

  function resize(){
    DPR = Math.min(devicePixelRatio || 1, 2);
    W = cv.clientWidth; H = cv.clientHeight;
    cv.width = W*DPR; cv.height = H*DPR; ctx.setTransform(DPR,0,0,DPR,0,0);
    const n = Math.round(W*H/(+cv.dataset.density || 2600));                 // ~450 на 1440×810
    parts = Array.from({length:n}, () => {
      const d = Math.pow(Math.random(), 1.4);       // більшість — далекі й дрібні
      return {
        x: rnd(0,W), y: rnd(0,H), d,
        r: .45 + d*1.7,
        vx: rnd(-.06,.06) + .03*d, vy: rnd(-.12,-.02)*(.4+d),
        a: .35 + d*.65, tw: rnd(.4,1.6), ph: rnd(0,6.28),
        spark: Math.random() < .09                  // деякі — з ореолом
      };
    });
    bokeh = Array.from({length:9}, () => ({x:rnd(0,W), y:rnd(0,H), s:rnd(.6,1.6), vx:rnd(-.05,.05), vy:rnd(-.05,.05), a:rnd(.04,.1), ph:rnd(0,6.28)}));
  }

  function frame(t){
    t *= .001;
    mouse.x += (mouse.tx - mouse.x)*.04; mouse.y += (mouse.ty - mouse.y)*.04;
    ctx.clearRect(0,0,W,H);
    ctx.globalCompositeOperation = 'lighter';

    // великі розмиті плями глибини
    for (const b of bokeh){
      if (!reduce){ b.x += b.vx; b.y += b.vy; }
      if (b.x < -200) b.x = W+200; if (b.x > W+200) b.x = -200;
      if (b.y < -200) b.y = H+200; if (b.y > H+200) b.y = -200;
      const s = 256*b.s;
      ctx.globalAlpha = b.a*(.7 + .3*Math.sin(t*.3 + b.ph));
      ctx.drawImage(soft, b.x - s/2 - mouse.x*8, b.y - s/2 - mouse.y*8, s, s);
    }

    // дрібні частинки
    for (const p of parts){
      if (!reduce){ p.x += p.vx; p.y += p.vy; p.x += Math.sin(t*.5 + p.ph)*.05*p.d; }
      if (p.y < -10){ p.y = H+10; p.x = rnd(0,W); }
      if (p.x < -10) p.x = W+10; if (p.x > W+10) p.x = -10;
      const px = p.x - mouse.x*36*p.d, py = p.y - mouse.y*24*p.d;
      const a = p.a*(.55 + .45*Math.sin(t*p.tw*2 + p.ph));
      if (p.spark){
        const s = 10 + p.d*18;
        ctx.globalAlpha = a*.7; ctx.drawImage(glow, px - s/2, py - s/2, s, s);
      }
      ctx.globalAlpha = a;
      ctx.fillStyle = p.d > .75 ? '#E9F7FA' : `rgb(${AQUA})`;
      ctx.beginPath(); ctx.arc(px, py, p.r, 0, 6.283); ctx.fill();
    }
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    requestAnimationFrame(frame);
  }

  addEventListener('resize', resize);
  addEventListener('pointermove', e => { mouse.tx = e.clientX/W - .5; mouse.ty = e.clientY/H - .5; });
  resize(); requestAnimationFrame(frame);
})();
