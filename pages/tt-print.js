/* Printable times tables: 12×12 grid (filled / blank / gaps), single tables 1–12, random practice sheets with answers */
(function(){
const S = CT.load('ttprint', { type: 'grid', size: 12, fill: 'full', tables: [2, 3, 4, 5], answers: true, ops: 'x', count: 30, name: true });
let seed = Date.now();
// Opened from the online test ("Print a paper version"): ?sheet&tables=2,5,10&ops=m
(function(){
  const q = new URLSearchParams(location.search); if(!q.has('sheet')) return;
  const t = (q.get('tables') || '').split(',').map(Number).filter(n => n >= 1 && n <= 12);
  S.type = 'sheet'; if(t.length) S.tables.splice(0, S.tables.length, ...t);
  if(['x', 'd', 'm', 'g', 'a'].includes(q.get('ops'))) S.ops = q.get('ops');
  const c = +q.get('count'); if([20, 30, 40, 60].includes(c)) S.count = c;
  CT.save('ttprint', S); history.replaceState(null, '', location.pathname);
})();
// Missing number questions: 3 × ? = 12, ? × 4 = 12 and ? ÷ 4 = 3
const gap = TT.gap;
const area = $('printArea');

function opts(){
  document.querySelectorAll('#tpTypes button').forEach(b => b.classList.toggle('on', b.dataset.t === S.type));
  let h = '';
  if(S.type === 'grid') h = `<div class="grid-fields tp-o"><label class="field">Grid size<select id="tpSize"><option value="12">12 × 12</option><option value="10">10 × 10</option></select></label>
      <label class="field">Answers<select id="tpFill"><option value="full">All filled in</option><option value="gaps">Random gaps (quiz)</option><option value="blank">Blank – fill it in</option></select></label></div>`;
  else {
    h = `<h2 class="sec">Which times tables?</h2><div class="chips tt-tables" id="ttTables"></div><div class="grid-fields tp-o">`;
    if(S.type === 'tables') h += `<label class="field">Answers<select id="tpAns"><option value="1">Show answers</option><option value="0">Leave blank to fill in</option></select></label>`;
    else h += `<label class="field">Questions<select id="tpOps"><option value="x">Multiplication ×</option><option value="d">Division ÷</option><option value="m">Mixed × and ÷</option><option value="g">Missing numbers (3 × ? = 12)</option><option value="a">All types mixed</option></select></label>
      <label class="field">How many<select id="tpCount"><option>20</option><option>30</option><option>40</option><option>60</option></select></label>`;
    h += `<label class="field">Name &amp; date line<select id="tpName"><option value="1">Yes</option><option value="0">No</option></select></label></div>`;
  }
  $('tpOpts').innerHTML = h;
  const bind = (id, k, num) => { const el = $(id); if(!el) return; el.value = typeof S[k] === 'boolean' ? (S[k] ? '1' : '0') : S[k];
    el.addEventListener('change', () => { S[k] = typeof S[k] === 'boolean' ? el.value === '1' : num ? +el.value : el.value; CT.save('ttprint', S); draw(); }); };
  bind('tpSize', 'size', true); bind('tpFill', 'fill'); bind('tpAns', 'answers'); bind('tpOps', 'ops'); bind('tpCount', 'count', true); bind('tpName', 'name');
  if($('ttTables')) TT.tableChips($('ttTables'), S.tables, () => { CT.save('ttprint', S); draw(); });
  $('tpNew').hidden = !(S.type === 'sheet' || (S.type === 'grid' && S.fill === 'gaps'));
}

// repeatable random numbers so “New questions” changes the sheet but redrawing doesn't
function rng(){ let s = seed % 2147483647; return () => (s = s * 16807 % 2147483647) / 2147483647; }
const nameLine = () => S.name ? '<div class="pt-name"><span>Name: ____________________</span><span>Date: ____________</span></div>' : '';

function draw(){
  let h = '';
  $('tpNew').hidden = !(S.type === 'sheet' || (S.type === 'grid' && S.fill === 'gaps'));
  if(S.type === 'grid'){
    const n = S.size, r = rng();
    h = `<h2 class="pt-title">${n} × ${n} times tables grid</h2><table class="pt-grid s${n}"><tr><th>×</th>${Array.from({ length: n }, (_, c) => `<th>${c + 1}</th>`).join('')}</tr>` +
      Array.from({ length: n }, (_, a) => `<tr><th>${a + 1}</th>${Array.from({ length: n }, (_, b) => {
        const v = (a + 1) * (b + 1), show = S.fill === 'full' || (S.fill === 'gaps' && r() > .35);
        return `<td class="${a === b ? 'sq' : ''}">${show ? v : ''}</td>`; }).join('')}</tr>`).join('') + '</table>';
  } else if(S.type === 'tables'){
    if(!S.tables.length) h = '<p class="lbl">Choose at least one table.</p>';
    else h = nameLine() + `<div class="pt-cards">${S.tables.map(t => `<div class="pt-card"><h3>${t} times table</h3>${Array.from({ length: 12 }, (_, k) =>
      `<div class="pt-row"><span>${k + 1} × ${t} =</span><b>${S.answers ? (k + 1) * t : ''}</b></div>`).join('')}</div>`).join('')}</div>`;
  } else {
    if(!S.tables.length) h = '<p class="lbl">Choose at least one table.</p>';
    else {
      const r = rng(), pool = [];
      S.tables.forEach(t => { for(let n = 1; n <= 12; n++){
        if(['x', 'm', 'a'].includes(S.ops)) pool.push(TT.fact(t, n, 'x'));
        if(['d', 'm', 'a'].includes(S.ops)) pool.push(TT.fact(t, n, 'd'));
        if(S.ops === 'g') for(let k = 0; k < 3; k++) pool.push(gap(t, n, k));
        if(S.ops === 'a') pool.push(gap(t, n, (t + n) % 3));
      } });
      const qs = []; let bag = [];
      while(qs.length < S.count){ if(!bag.length){ bag = pool.slice(); for(let i = bag.length - 1; i > 0; i--){ const j = Math.floor(r() * (i + 1)); [bag[i], bag[j]] = [bag[j], bag[i]]; } } qs.push(bag.pop()); }
      const list = ans => `<ol class="pt-qs">${qs.map(q => q.gap
        ? `<li class="gap"><span>${q.text.replace('?', `<b>${ans ? q.answer : ''}</b>`)}</span></li>`
        : `<li><span>${q.text} =</span><b>${ans ? q.answer : ''}</b></li>`).join('')}</ol>`;
      h = nameLine() + `<h2 class="pt-title">${S.ops === 'g' ? 'Missing numbers' : 'Times tables practice'} – ${TT.esc(TT.label(S.tables))}</h2>${list(false)}
        <div class="pt-break"></div><h2 class="pt-title pt-anstitle">Answers</h2>${list(true)}`;
    }
  }
  area.innerHTML = h;
}

document.querySelectorAll('#tpTypes button').forEach(b => b.addEventListener('click', () => { S.type = b.dataset.t; CT.save('ttprint', S); opts(); draw(); }));
$('tpNew').addEventListener('click', () => { seed = Date.now(); draw(); });
$('tpPrint').addEventListener('click', () => { CT.track('print-' + S.type); window.print(); });
CT.fullscreen($('fsBtn'), $('stage'));
CT.keys({ f: () => $('fsBtn').click() });
opts(); draw();
})();
