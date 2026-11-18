/* Mini whiteboard: pens, highlighter, straight lines, rubber, backgrounds, undo/redo, save as picture.
   Strokes are kept as points scaled to the board's width, so the drawing survives resizing and full screen. */
(function(){
  const S = CT.load('wboard', { bg: 'plain', tool: 'pen', col: 'ink', size: 2, fill: false, strokes: [] });
  // More shapes: corner points inside the box you drag out (0–1 across, 0–1 down), or a regular polygon / star
  const MORE = { rtri: [[0, 0], [0, 1], [1, 1]], rhombus: [[.5, 0], [1, .5], [.5, 1], [0, .5]], kite: [[.5, 0], [1, .32], [.5, 1], [0, .32]],
    para: [[.28, 0], [1, 0], [.72, 1], [0, 1]], trap: [[.25, 0], [.75, 0], [1, 1], [0, 1]], pent: 5, hex: 6, hept: 7, oct: 8, star: 'star', semi: 'semi' };
  const SHAPES = ['line', 'rect', 'ellipse', 'tri', 'arrow', ...Object.keys(MORE)];   // drawn from where you press to where you let go
  const CLOSED = SHAPES.filter(t => t !== 'line' && t !== 'arrow');
  const COLS = { ink: '#14323a', blue: '#1f6fd1', red: '#e0412f', green: '#1d9b57', orange: '#f08a00', purple: '#7b52d6' };
  const SIZES = [3, 6, 11, 20];          // thousandths of the board width
  const wrap = $('wbWrap'), bgC = $('wbBg'), mainC = $('wbCanvas'), liveC = $('wbLive');
  const bg = bgC.getContext('2d'), ctx = mainC.getContext('2d'), live = liveC.getContext('2d');
  let W = 1, H = 1, dpr = 1, cur = null, redo = [], saveT = null, tooBig = false;
  const dark = () => S.bg === 'chalk';
  const colour = c => c === 'ink' ? (dark() ? '#ffffff' : COLS.ink) : (COLS[c] || c);

  function save(){
    clearTimeout(saveT);
    saveT = setTimeout(() => { const j = JSON.stringify(S); tooBig = j.length > 2.5e6; $('wbNote').hidden = !tooBig; if(!tooBig) CT.save('wboard', S); }, 500);
  }

  // ---------- drawing ----------
  function width(st){ const base = SIZES[st.s] || 6; return (st.t === 'hl' ? base * 3 : st.t === 'rub' ? base * 4 : base) * W / 1000; }
  function path(c, st){
    const p = st.p, n = p.length / 2, X = i => p[i * 2] * W, Y = i => p[i * 2 + 1] * W;
    c.beginPath();
    if(SHAPES.includes(st.t) && st.t !== 'line'){
      const x0 = X(0), y0 = Y(0); let x1 = X(n - 1), y1 = Y(n - 1);
      if(st.q && st.t !== 'arrow'){ const d = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)); x1 = x0 + Math.sign(x1 - x0 || 1) * d; y1 = y0 + Math.sign(y1 - y0 || 1) * d; }   // Shift: square / circle
      if(st.t === 'rect'){ c.rect(Math.min(x0, x1), Math.min(y0, y1), Math.abs(x1 - x0), Math.abs(y1 - y0)); return; }
      if(st.t === 'ellipse'){ c.ellipse((x0 + x1) / 2, (y0 + y1) / 2, Math.abs(x1 - x0) / 2 + .01, Math.abs(y1 - y0) / 2 + .01, 0, 0, 7); return; }
      if(st.t === 'tri'){ const t = Math.min(y0, y1), b = Math.max(y0, y1); c.moveTo((x0 + x1) / 2, t); c.lineTo(Math.max(x0, x1), b); c.lineTo(Math.min(x0, x1), b); c.closePath(); return; }   // always points up
      if(MORE[st.t]){
        const L = Math.min(x0, x1), T = Math.min(y0, y1), w = Math.abs(x1 - x0), h = Math.abs(y1 - y0), m = MORE[st.t];
        if(Array.isArray(m)){ m.forEach(([u, v], i) => i ? c.lineTo(L + u * w, T + v * h) : c.moveTo(L + u * w, T + v * h)); c.closePath(); return; }
        if(m === 'semi'){ const r = st.q ? w / 2 : h; c.ellipse(L + w / 2, T + r, w / 2 + .01, r + .01, 0, Math.PI, 2 * Math.PI); c.closePath(); return; }   // Shift = perfect semicircle
        const n = m === 'star' ? 10 : m;
        for(let i = 0; i < n; i++){
          const a = -Math.PI / 2 + i * 2 * Math.PI / n, r = m === 'star' && i % 2 ? .42 : 1;
          const px = L + w / 2 + Math.cos(a) * r * w / 2, py = T + h / 2 + Math.sin(a) * r * h / 2;
          i ? c.lineTo(px, py) : c.moveTo(px, py);
        }
        c.closePath(); return;
      }
      if(st.t === 'arrow'){
        const a = Math.atan2(y1 - y0, x1 - x0), h = Math.max(14, width(st) * 3.2);
        c.moveTo(x0, y0); c.lineTo(x1, y1);
        c.moveTo(x1 - h * Math.cos(a - .45), y1 - h * Math.sin(a - .45)); c.lineTo(x1, y1); c.lineTo(x1 - h * Math.cos(a + .45), y1 - h * Math.sin(a + .45)); return;
      }
    }
    if(st.t === 'line' || n < 3){ c.moveTo(X(0), Y(0)); c.lineTo(X(n - 1) + (n === 1 ? .01 : 0), Y(n - 1)); return; }
    c.moveTo(X(0), Y(0));
    for(let i = 1; i < n - 1; i++) c.quadraticCurveTo(X(i), Y(i), (X(i) + X(i + 1)) / 2, (Y(i) + Y(i + 1)) / 2);
    c.lineTo(X(n - 1), Y(n - 1));
  }
  function stroke(c, st){
    c.save(); c.lineCap = 'round'; c.lineJoin = 'round'; c.lineWidth = width(st);
    c.globalCompositeOperation = st.t === 'rub' ? 'destination-out' : 'source-over';
    c.globalAlpha = st.t === 'hl' ? .35 : 1;
    c.strokeStyle = st.t === 'rub' ? '#000' : colour(st.c);
    path(c, st);
    if(st.f && CLOSED.includes(st.t)){ c.save(); c.globalAlpha = .28; c.fillStyle = colour(st.c); c.fill(); c.restore(); }
    c.stroke(); c.restore();
  }
  function redrawAll(){ ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H); S.strokes.forEach(st => stroke(ctx, st)); }
  function drawBg(c, w, h){
    c.save(); c.fillStyle = dark() ? '#1f3b36' : '#ffffff'; c.fillRect(0, 0, w, h);
    const line = (y, col, lw, dash) => { c.beginPath(); c.setLineDash(dash || []); c.strokeStyle = col; c.lineWidth = lw; c.moveTo(0, y); c.lineTo(w, y); c.stroke(); };
    if(S.bg === 'lines'){ const g = w / 22; for(let y = g * 1.5; y < h; y += g) line(y, '#bcd7e6', 1.2); }
    if(S.bg === 'squares'){ const g = w / 32; c.strokeStyle = '#d4e3e1'; c.lineWidth = 1;
      for(let x = g; x < w; x += g){ c.beginPath(); c.moveTo(x, 0); c.lineTo(x, h); c.stroke(); } for(let y = g; y < h; y += g) line(y, '#d4e3e1', 1); }
    if(S.bg === 'hand'){ const u = w / 46;   // handwriting lines: top, dashed middle, baseline, tail
      for(let y = u * 1.5; y + u * 3 < h; y += u * 5){ line(y, '#c9dbe8', 1); line(y + u, '#9fc0d8', 1, [6, 6]); line(y + u * 2, '#4f87b0', 1.6); line(y + u * 3, '#c9dbe8', 1); } }
    if(S.bg === 'dots'){ const g = w / 32; c.fillStyle = '#9fb7b4'; for(let x = g; x < w; x += g) for(let y = g; y < h; y += g){ c.beginPath(); c.arc(x, y, 1.6, 0, 7); c.fill(); } }
    if(S.bg === 'chalk'){ const g = c.createRadialGradient(w * .5, h * .45, 0, w * .5, h * .45, Math.max(w, h) * .7); g.addColorStop(0, 'rgba(255,255,255,.06)'); g.addColorStop(1, 'rgba(0,0,0,.12)'); c.fillStyle = g; c.fillRect(0, 0, w, h); }
    c.restore();
  }
  function resize(){
    const r = wrap.getBoundingClientRect(); dpr = Math.min(2, window.devicePixelRatio || 1);
    W = Math.max(1, r.width); H = Math.max(1, r.height);
    [bgC, mainC, liveC].forEach(c => { c.width = Math.round(W * dpr); c.height = Math.round(H * dpr); });
    bg.setTransform(dpr, 0, 0, dpr, 0, 0); drawBg(bg, W, H); live.setTransform(dpr, 0, 0, dpr, 0, 0); redrawAll();
  }
  new ResizeObserver(resize).observe(wrap);

  // ---------- pointer ----------
  const pos = e => { const r = mainC.getBoundingClientRect(); return [+((e.clientX - r.left) / W).toFixed(4), +((e.clientY - r.top) / W).toFixed(4)]; };
  function showLive(e){
    live.clearRect(0, 0, W, H);
    if(cur && cur.t !== 'rub') stroke(live, cur);
    if(S.tool === 'rub' && e){ const r = mainC.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
      live.beginPath(); live.arc(x, y, width({ t: 'rub', s: S.size }) / 2, 0, 7); live.strokeStyle = dark() ? '#fff' : '#14323a'; live.lineWidth = 1.5; live.setLineDash([4, 3]); live.stroke(); live.setLineDash([]); }
  }
  liveC.addEventListener('pointerdown', e => {
    if(e.button > 0) return;
    e.preventDefault(); liveC.setPointerCapture(e.pointerId);
    const [x, y] = pos(e); cur = { t: S.tool, c: S.col, s: S.size, p: [x, y] };
    if(CLOSED.includes(S.tool) && S.fill) cur.f = 1;
    if(cur.t === 'rub'){ ctx.setTransform(dpr, 0, 0, dpr, 0, 0); stroke(ctx, cur); }
    showLive(e);
  });
  liveC.addEventListener('pointermove', e => {
    if(!cur){ if(S.tool === 'rub') showLive(e); return; }
    const evs = e.getCoalescedEvents ? e.getCoalescedEvents() : [e];
    for(const ev of (evs.length ? evs : [e])){
      const [x, y] = pos(ev), p = cur.p;
      if(SHAPES.includes(cur.t)){ p.length = 2; p.push(x, y); if(e.shiftKey) cur.q = 1; else delete cur.q; continue; }
      const dx = x - p[p.length - 2], dy = y - p[p.length - 1];
      if(dx * dx + dy * dy < 0.0000015) continue;                 // skip tiny wobbles
      p.push(x, y);
      if(cur.t === 'rub'){ ctx.save(); ctx.setTransform(dpr, 0, 0, dpr, 0, 0); stroke(ctx, { ...cur, p: p.slice(-4) }); ctx.restore(); }
    }
    showLive(e);
  });
  const end = e => {
    if(!cur) return;
    if(cur.t !== 'rub'){ ctx.setTransform(dpr, 0, 0, dpr, 0, 0); stroke(ctx, cur); }
    S.strokes.push(cur); cur = null; redo = []; showLive(e); save(); buttons();
  };
  liveC.addEventListener('pointerup', end); liveC.addEventListener('pointercancel', end);
  liveC.addEventListener('pointerleave', () => { if(!cur) live.clearRect(0, 0, W, H); });

  // ---------- controls ----------
  function buttons(){
    document.querySelectorAll('#wbTools [data-tool],#wbShapes [data-tool]').forEach(b => b.classList.toggle('on', b.dataset.tool === S.tool));
    $('wbMore').value = MORE[S.tool] ? S.tool : ''; $('wbMore').classList.toggle('on', !!MORE[S.tool]);
    $('wbFill').classList.toggle('on', !!S.fill); $('wbFill').setAttribute('aria-pressed', S.fill ? 'true' : 'false');
    document.querySelectorAll('#wbCols [data-c]').forEach(b => { b.classList.toggle('on', b.dataset.c === S.col); if(b.dataset.c === 'ink') b.style.background = colour('ink'); });
    document.querySelectorAll('#wbSizes [data-s]').forEach(b => b.classList.toggle('on', +b.dataset.s === S.size));
    $('wbUndo').disabled = !S.strokes.length; $('wbRedo').disabled = !redo.length;
    $('wbBgSel').value = S.bg; wrap.classList.toggle('rub', S.tool === 'rub');
  }
  const pickTool = e => { const b = e.target.closest('[data-tool]'); if(b){ S.tool = b.dataset.tool; save(); buttons(); } };
  $('wbTools').addEventListener('click', pickTool); $('wbShapes').addEventListener('click', pickTool);
  $('wbFill').addEventListener('click', () => { S.fill = !S.fill; if(!CLOSED.includes(S.tool)) S.tool = 'rect'; save(); buttons(); });
  $('wbMore').addEventListener('change', () => { if($('wbMore').value){ S.tool = $('wbMore').value; save(); buttons(); CT.track('whiteboard-shape-' + S.tool); } else buttons(); });
  $('wbCols').addEventListener('click', e => { const b = e.target.closest('[data-c]'); if(b){ S.col = b.dataset.c; if(S.tool === 'rub') S.tool = 'pen'; save(); buttons(); } });
  $('wbSizes').addEventListener('click', e => { const b = e.target.closest('[data-s]'); if(b){ S.size = +b.dataset.s; save(); buttons(); } });
  $('wbBgSel').addEventListener('change', () => { S.bg = $('wbBgSel').value; save(); resize(); buttons(); CT.track('whiteboard-bg-' + S.bg); });
  const undo = () => { if(S.strokes.length){ redo.push(S.strokes.pop()); redrawAll(); save(); buttons(); } };
  const again = () => { if(redo.length){ S.strokes.push(redo.pop()); redrawAll(); save(); buttons(); } };
  $('wbUndo').addEventListener('click', undo); $('wbRedo').addEventListener('click', again);
  const clr = $('wbClear');
  clr.addEventListener('click', () => {
    if(!S.strokes.length) return;
    if(!clr.classList.contains('sure')){ clr.classList.add('sure'); clr.textContent = 'Wipe the board?'; setTimeout(() => { clr.classList.remove('sure'); clr.textContent = '🧽 Wipe'; }, 3500); return; }
    clr.classList.remove('sure'); clr.textContent = '🧽 Wipe';
    redo = S.strokes.slice().reverse(); S.strokes = []; redrawAll(); save(); buttons(); CT.track('whiteboard-wipe');
  });
  $('wbSave').addEventListener('click', () => {
    const c = document.createElement('canvas'); c.width = mainC.width; c.height = mainC.height;
    const x = c.getContext('2d'); x.setTransform(dpr, 0, 0, dpr, 0, 0); drawBg(x, W, H); x.setTransform(1, 0, 0, 1, 0, 0); x.drawImage(mainC, 0, 0);
    const a = document.createElement('a'); a.download = 'whiteboard-' + new Date().toISOString().slice(0, 10) + '.png'; a.href = c.toDataURL('image/png');
    document.body.appendChild(a); a.click(); a.remove(); CT.track('whiteboard-save');
  });
  CT.fullscreen($('fsBtn'), $('stage'));
  document.addEventListener('keydown', e => {
    const t = e.target.tagName; if(t === 'INPUT' || t === 'SELECT' || t === 'TEXTAREA') return;
    if((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z'){ e.preventDefault(); e.shiftKey ? again() : undo(); }
    else if((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y'){ e.preventDefault(); again(); }
  });
  CT.keys({ f: () => $('fsBtn').click(), p: () => { S.tool = 'pen'; buttons(); }, h: () => { S.tool = 'hl'; buttons(); }, l: () => { S.tool = 'line'; buttons(); }, e: () => { S.tool = 'rub'; buttons(); },
    r: () => { S.tool = 'rect'; buttons(); }, c: () => { S.tool = 'ellipse'; buttons(); }, t: () => { S.tool = 'tri'; buttons(); }, a: () => { S.tool = 'arrow'; buttons(); } });
  buttons(); resize();
})();
