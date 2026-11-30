/* Shared times tables helpers: table picker chips, question maker, on-screen number pad, fair random numbers */
const TT = {};
TT.rand = n => { const a = new Uint32Array(1); crypto.getRandomValues(a); return a[0] % n; };
TT.shuffle = arr => { for(let i = arr.length - 1; i > 0; i--){ const j = TT.rand(i + 1); [arr[i], arr[j]] = [arr[j], arr[i]]; } return arr; };
TT.esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// Chips for 1–12 plus All / None. onChange(selectedArray)
TT.tableChips = (box, selected, onChange) => {
  const draw = () => {
    box.innerHTML = Array.from({ length: 12 }, (_, i) => i + 1).map(n => `<button type="button" data-n="${n}" class="${selected.includes(n) ? 'on' : ''}">${n}×</button>`).join('') +
      '<button type="button" data-n="all" class="tt-all">All</button><button type="button" data-n="none" class="tt-all">Clear</button>';
    box.querySelectorAll('button').forEach(b => b.addEventListener('click', () => {
      const v = b.dataset.n;
      if(v === 'all') selected.splice(0, selected.length, ...Array.from({ length: 12 }, (_, i) => i + 1));
      else if(v === 'none') selected.splice(0, selected.length);
      else { const n = +v, i = selected.indexOf(n); i < 0 ? selected.push(n) : selected.splice(i, 1); selected.sort((a, b) => a - b); }
      draw(); onChange(selected);
    }));
  };
  draw();
};

// One fact: { a, b, op:'x'|'d', text, answer, key }
TT.fact = (t, n, op) => op === 'd'
  ? { a: t * n, b: t, op, text: `${t * n} ÷ ${t}`, answer: n, key: `${t * n}÷${t}` }
  : { a: n, b: t, op, text: `${n} × ${t}`, answer: n * t, key: `${n}×${t}` };

// Missing number fact, k = 0: n × ? = nt   1: ? × t = nt   2: ? ÷ t = n
TT.gap = (t, n, k) => k === 0 ? { op: 'g', text: `${n} × ? = ${n * t}`, answer: t, gap: 1, key: `g0:${t}:${n}` }
  : k === 1 ? { op: 'g', text: `? × ${t} = ${n * t}`, answer: n, gap: 1, key: `g1:${t}:${n}` }
  : { op: 'g', text: `? ÷ ${t} = ${n}`, answer: n * t, gap: 1, key: `g2:${t}:${n}` };
// The whole fact with the answer in bold, e.g. "3 × <b>4</b> = 12" or "12 ÷ 3 = <b>4</b>"
TT.show = (q, ans) => q.gap ? TT.esc(q.text).replace('?', `<b>${ans}</b>`) : `${TT.esc(q.text)} = <b>${ans}</b>`;
// Build a list of questions. ops: 'x' | 'd' | 'm' | 'g' (missing numbers) | 'a' (all). inOrder: 1×t, 2×t … for each table.
TT.questions = (tables, ops, count, inOrder, maxN) => {
  maxN = maxN || 12;
  const pool = [];
  tables.forEach(t => { for(let n = 1; n <= maxN; n++){
    if(ops === 'x' || ops === 'm' || ops === 'a') pool.push(TT.fact(t, n, 'x'));
    if(ops === 'd' || ops === 'm' || ops === 'a') pool.push(TT.fact(t, n, 'd'));
    if(ops === 'g') for(let k = 0; k < 3; k++) pool.push(TT.gap(t, n, k));
    if(ops === 'a') pool.push(TT.gap(t, n, (t + n) % 3));
  } });
  if(!pool.length) return [];
  if(inOrder){ const out = []; while(out.length < count) out.push(...pool); return out.slice(0, count); }
  // Draw without repeats where possible; refill the pool if more questions are needed than facts
  const out = []; let bag = [];
  while(out.length < count){
    if(!bag.length) bag = TT.shuffle(pool.slice());
    const q = bag.pop();
    if(out.length && out[out.length - 1].key === q.key && bag.length) { bag.unshift(q); continue; }
    out.push(q);
  }
  return out;
};

// On-screen number pad. onKey('0'-'9' | 'del' | 'ok')
TT.keypad = (box, onKey) => {
  box.innerHTML = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'del', '0', 'ok'].map(k =>
    `<button type="button" data-k="${k}" class="${k === 'ok' ? 'ok' : k === 'del' ? 'del' : ''}" aria-label="${k === 'del' ? 'Delete' : k === 'ok' ? 'Enter' : k}">${k === 'del' ? '⌫' : k === 'ok' ? '✓' : k}</button>`).join('');
  box.querySelectorAll('button').forEach(b => b.addEventListener('pointerdown', e => { e.preventDefault(); onKey(b.dataset.k); }));
};
// Physical keyboard -> same keys (ignored while typing in a box)
TT.keyboard = (isActive, onKey) => document.addEventListener('keydown', e => {
  if(!isActive() || e.ctrlKey || e.metaKey || e.altKey || /INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) return;
  if(/^[0-9]$/.test(e.key)){ e.preventDefault(); onKey(e.key); }
  else if(e.key === 'Backspace'){ e.preventDefault(); onKey('del'); }
  else if(e.key === 'Enter'){ e.preventDefault(); onKey('ok'); }
});

// Small sound effects
TT.good = () => { CT.unlock(); CT.beep(880, .12, .18); CT.beep(1320, .18, .12, .08); };
TT.bad = () => { CT.unlock(); CT.beep(220, .25, .16, 0, 'square'); };

// Menu button for small screens (shared header)
TT.label = tables => tables.length === 12 ? 'all tables' : tables.length ? tables.map(t => t + '×').join(' ') : 'no tables';
