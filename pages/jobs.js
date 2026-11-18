/* Classroom jobs rota.
   The rota is a ring of places (`order`) – a child's name or an empty place. Job k is done by order[(k + offset) % places].
   "Next week" adds 1 to offset, so everyone moves on one job (and the ones without a job come round in turn).
   Dragging or tapping just swaps two places in the ring. */
(function(){
  const DEFAULT = ['🚶 Line leader', '🚪 Door holder', '📋 Register monitor', '💡 Lights monitor', '📚 Book monitor', '✏️ Pencil monitor',
    '🧹 Tidy-up captain', '🌱 Plant waterer', '✉️ Messenger', '🧽 Board cleaner', '🍎 Fruit monitor', '📅 Calendar helper'].join('\n');
  const S = CT.load('jobs', { jobs: DEFAULT, per: {} });
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const save = () => CT.save('jobs', S);
  let sel = null;                                          // place index picked by a tap

  const jobs = () => S.jobs.split(/\r?\n/).map(s => s.trim()).filter(Boolean).slice(0, 40).map(line => {
    const m = line.match(/^(\p{Extended_Pictographic}[️‍\p{Extended_Pictographic}]*)\s*(.+)$/u);
    return m ? { e: m[1], n: m[2] } : { e: '⭐', n: line };
  });
  function state(){                                        // keep the ring in step with the class list and jobs list
    const id = CLS.id(), names = CLS.names(), m = jobs().length;
    const st = S.per[id] || (S.per[id] = { order: [], offset: 0 });
    st.order = st.order.map(x => x !== null && !names.includes(x) ? null : x);
    names.forEach(n => { if(!st.order.includes(n)){ const gap = st.order.indexOf(null); gap >= 0 ? st.order[gap] = n : st.order.push(n); } });
    while(st.order.length < Math.max(m, names.length)) st.order.push(null);
    st.offset = st.order.length ? st.offset % st.order.length : 0;
    return st;
  }
  // after the class or jobs list is edited, drop empty places that aren't needed any more
  function compact(){
    const st = state(), need = Math.max(jobs().length, st.order.filter(x => x !== null).length, 1);
    for(let i = st.order.length - 1; i >= 0 && st.order.length > need; i--) if(st.order[i] === null) st.order.splice(i, 1);
    st.offset = st.offset % st.order.length; save();
  }
  function layout(){
    const st = state(), J = jobs(), P = st.order.length, onJob = new Set();
    const cards = J.map((j, k) => { const idx = P ? (k + st.offset) % P : -1; onJob.add(idx); return { ...j, idx, child: idx >= 0 ? st.order[idx] : null }; });
    const off = st.order.map((c, idx) => ({ c, idx })).filter(x => x.c !== null && !onJob.has(x.idx));
    return { st, cards, off, onJob };
  }
  function draw(){
    const { st, cards, off } = layout(), kids = st.order.filter(x => x !== null).length;
    $('jbBoard').innerHTML = cards.map(j => `<div class="jb-card${j.child ? '' : ' empty'}" data-idx="${j.idx}">
      <i>${j.e}</i><b>${esc(j.n)}</b>${j.child ? `<span class="jb-name${sel === j.idx ? ' sel' : ''}" data-drag="${j.idx}" role="button" tabindex="0">${esc(j.child)}</span>` : '<span class="jb-drop">drop a name here</span>'}</div>`).join('')
      || '<p class="hint">Add some jobs under “Pupils and jobs”.</p>';
    $('jbOffList').innerHTML = off.map(o => `<span class="jb-name u${sel === o.idx ? ' sel' : ''}" data-drag="${o.idx}" role="button" tabindex="0">${esc(o.c)}</span>`).join('') || '<span class="jb-none">Everyone has a job</span>';
    const P = st.order.length;
    $('jbInfo').textContent = `${cards.length} job${cards.length === 1 ? '' : 's'} · ${kids} pupil${kids === 1 ? '' : 's'}` + (P > 1 && kids ? ` · week ${st.offset + 1} of ${P}, then it starts again` : '');
    $('jbTitle').textContent = CLS.cur().name + ' – classroom jobs';
    $('jbSum').textContent = `– ${kids} pupil${kids === 1 ? '' : 's'}, ${cards.length} job${cards.length === 1 ? '' : 's'}`;
    $('jbJobCount').textContent = `${cards.length} job${cards.length === 1 ? '' : 's'}`;
  }
  function swap(a, b){
    const o = S.per[CLS.id()].order; if(a === b || a < 0 || b < 0 || a >= o.length || b >= o.length) return;
    [o[a], o[b]] = [o[b], o[a]]; save(); CT.track('jobs-swap');
  }
  // a free place that isn't on a job (for "No job this week"); adds one if needed
  function offPlace(){
    const { st, onJob } = layout(); let i = st.order.findIndex((x, idx) => x === null && !onJob.has(idx));
    if(i < 0){ st.order.push(null); i = st.order.length - 1; }
    return i;
  }

  // ---------- tap to swap ----------
  function tap(idx){
    if(sel === null){ sel = idx; return draw(); }
    if(sel !== idx) swap(sel, idx);
    sel = null; draw();
  }
  // tapping an empty job or the "no job" box while a name is picked moves it there
  function tapTarget(e){
    if(sel === null) return false;
    const card = e.target.closest('.jb-card.empty'); if(card){ swap(sel, +card.dataset.idx); sel = null; draw(); return true; }
    if(e.target.closest('#jbOff') && !e.target.closest('[data-drag]')){ const { onJob } = layout(); if(onJob.has(sel)) swap(sel, offPlace()); sel = null; draw(); return true; }
    return false;
  }

  // ---------- drag (mouse, pen and touch) ----------
  let drag = null;
  const stage = $('jbStage');
  stage.addEventListener('pointerdown', e => {
    const n = e.target.closest('[data-drag]'); if(!n || e.button > 0) return;
    drag = { idx: +n.dataset.drag, el: n, x: e.clientX, y: e.clientY, ghost: null, over: null, id: e.pointerId };
  });
  const target = (x, y) => {
    const el = document.elementFromPoint(x, y); if(!el) return null;
    const card = el.closest('.jb-card'); if(card && stage.contains(card)) return { el: card, idx: +card.dataset.idx };
    const off = el.closest('#jbOff'); if(off) return { el: off, idx: 'off' };
    return null;
  };
  // scroll the page (or the full-screen board) while a name is held near the top or bottom edge
  function autoScroll(){
    if(!drag || !drag.ghost) return;
    const fs = document.fullscreenElement === stage || stage.classList.contains('fake-fs');
    const top = fs ? stage.getBoundingClientRect().top : 0, bottom = fs ? stage.getBoundingClientRect().bottom : innerHeight, edge = 70;
    let dy = 0;
    if(drag.cy < top + edge) dy = -Math.ceil((top + edge - drag.cy) / 5);
    else if(drag.cy > bottom - edge) dy = Math.ceil((drag.cy - bottom + edge) / 5);
    if(dy){ fs ? stage.scrollBy(0, dy) : window.scrollBy(0, dy); hover(drag.cx, drag.cy); }
    drag.raf = requestAnimationFrame(autoScroll);
  }
  function hover(x, y){
    const t = target(x, y);
    if(drag.over && (!t || t.el !== drag.over)) drag.over.classList.remove('over');
    if(t){ t.el.classList.add('over'); drag.over = t.el; } else drag.over = null;
  }
  document.addEventListener('pointermove', e => {
    if(!drag || e.pointerId !== drag.id) return;
    drag.cx = e.clientX; drag.cy = e.clientY;
    if(!drag.ghost){
      if(Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 6) return;
      drag.ghost = drag.el.cloneNode(true); drag.ghost.className = 'jb-ghost'; (document.fullscreenElement || document.body).appendChild(drag.ghost);
      drag.el.classList.add('dragging'); sel = null; stage.querySelectorAll('.sel').forEach(x => x.classList.remove('sel'));
      drag.raf = requestAnimationFrame(autoScroll);
    }
    e.preventDefault();
    drag.ghost.style.transform = `translate(${e.clientX}px, ${e.clientY}px) translate(-50%, -60%)`;
    hover(e.clientX, e.clientY);
  }, { passive: false });
  const finish = e => {
    if(!drag || e.pointerId !== drag.id) return;
    const d = drag; drag = null; cancelAnimationFrame(d.raf);
    if(d.over) d.over.classList.remove('over');
    if(!d.ghost){ tap(d.idx); return; }                    // no movement = a tap
    d.ghost.remove(); d.el.classList.remove('dragging');
    const t = e.type === 'pointerup' ? target(e.clientX, e.clientY) : null;
    if(t){
      if(t.idx === 'off'){ const { onJob } = layout(); if(onJob.has(d.idx)) swap(d.idx, offPlace()); }
      else swap(d.idx, t.idx);
    }
    draw();
  };
  document.addEventListener('pointerup', finish); document.addEventListener('pointercancel', finish);
  stage.addEventListener('click', e => { if(!e.target.closest('[data-drag]')) tapTarget(e); });
  stage.addEventListener('keydown', e => { const n = e.target.closest('[data-drag]'); if(n && (e.key === 'Enter' || e.key === ' ')){ e.preventDefault(); tap(+n.dataset.drag); } });

  // ---------- buttons ----------
  $('jbNext').addEventListener('click', () => { const st = state(); if(st.order.length){ st.offset = (st.offset + 1) % st.order.length; sel = null; save(); draw(); CT.track('jobs-next'); } });
  $('jbBack').addEventListener('click', () => { const st = state(); if(st.order.length){ st.offset = (st.offset - 1 + st.order.length) % st.order.length; sel = null; save(); draw(); } });
  $('jbShuffle').addEventListener('click', () => { const st = state(); compact(); st.order = TT.shuffle(st.order); st.offset = 0; sel = null; save(); draw(); CT.track('jobs-shuffle'); });
  $('jbPrint').addEventListener('click', () => { CT.track('jobs-print'); window.print(); });
  $('jbJobs').value = S.jobs;
  $('jbJobs').addEventListener('input', () => { S.jobs = $('jbJobs').value; sel = null; compact(); draw(); });
  const def = $('jbDefault');
  def.addEventListener('click', () => {
    if(!def.classList.contains('sure')){ def.classList.add('sure'); def.textContent = 'Replace your jobs list?'; setTimeout(() => { def.classList.remove('sure'); def.textContent = '↺ Starter jobs'; }, 3500); return; }
    def.classList.remove('sure'); def.textContent = '↺ Starter jobs'; S.jobs = DEFAULT; $('jbJobs').value = DEFAULT; compact(); draw();
  });
  CLS.onChange(() => { sel = null; compact(); draw(); });
  // open the setup panel until there's a class list to work with
  $('jbSetup').open = !CLS.names().length;
  CT.fullscreen($('fsBtn'), stage);
  CT.keys({ f: () => $('fsBtn').click(), n: () => $('jbNext').click(), escape: () => { sel = null; draw(); } });
  draw();
  window.JOBS = { layout };
})();
