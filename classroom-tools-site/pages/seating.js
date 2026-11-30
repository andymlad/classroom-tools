/* Seating plan: rows × columns of desks from a saved class list, random or A–Z, tap two seats to swap, print */
(function(){
const S = CT.load('seating', { rows: 5, cols: 6, gap: 2, front: 'top', plans: {} });   // plans[classId] = array of names (or '') per seat
let sel = null;                                                                       // selected seat index, or 'u:Name' for an unseated child
const total = () => S.rows * S.cols;
const plan = () => (S.plans[CLS.id()] ||= []);

function fit(){      // keep the plan in step with the class list and number of seats
  const names = CLS.names(), p = plan();
  for(let i = 0; i < p.length; i++) if(p[i] && !names.includes(p[i])) p[i] = '';
  p.length = Math.max(p.length, total());
  for(let i = 0; i < p.length; i++) if(p[i] === undefined) p[i] = '';
  if(p.length > total()){ const spill = p.slice(total()).filter(Boolean); p.length = total(); spill.forEach(n => { const e = p.indexOf(''); if(e >= 0) p[e] = n; }); }
}
const unseated = () => { const p = plan(); return CLS.names().filter(n => !p.includes(n)); };

function fill(how){
  const names = CLS.names().slice();
  if(how === 'az') names.sort((a, b) => a.localeCompare(b)); else TT.shuffle(names);
  S.plans[CLS.id()] = Array.from({ length: total() }, (_, i) => names[i] || '');
  sel = null; save(); draw(); CT.track('seating-' + how);
}
const save = () => CT.save('seating', S);

function draw(){
  fit();
  const p = plan(), g = $('spGrid');
  g.style.setProperty('--cols', S.cols);
  let cells = '';
  for(let r = 0; r < S.rows; r++) for(let c = 0; c < S.cols; c++){
    const i = r * S.cols + c, gapR = S.gap && (c + 1) % S.gap === 0 && c < S.cols - 1;
    cells += `<button type="button" class="seat${p[i] ? '' : ' empty'}${sel === i ? ' sel' : ''}${gapR ? ' gapr' : ''}" data-i="${i}">${p[i] ? TT.esc(p[i]) : '<span>empty</span>'}</button>`;
  }
  g.innerHTML = cells;
  $('spStage').classList.toggle('front-bottom', S.front === 'bottom');
  const u = unseated();
  $('spOut').innerHTML = u.length ? `<b>Not seated (${u.length}):</b> ` + u.map(n => `<button type="button" class="u${sel === 'u:' + n ? ' sel' : ''}" data-u="${TT.esc(n)}">${TT.esc(n)}</button>`).join('') + (total() < CLS.names().length ? ' <small>– add more desks to fit everyone</small>' : '') : '';
  $('spInfo').textContent = `${total()} desks · ${CLS.names().length} pupils`;
  g.querySelectorAll('.seat').forEach(b => b.addEventListener('click', () => tap(+b.dataset.i)));
  $('spOut').querySelectorAll('.u').forEach(b => b.addEventListener('click', () => tap('u:' + b.dataset.u)));
}
function tap(x){
  if(sel === null){ sel = x; return draw(); }
  if(sel === x){ sel = null; return draw(); }
  const p = plan(), a = sel, b = x;
  if(typeof a === 'number' && typeof b === 'number') [p[a], p[b]] = [p[b], p[a]];       // swap two desks
  else if(typeof a === 'number' || typeof b === 'number'){                               // seat an unseated child (old occupant becomes unseated)
    const seat = typeof a === 'number' ? a : b, name = (typeof a === 'string' ? a : b).slice(2);
    p[seat] = name;
  }
  sel = null; save(); draw();
}

[['spRows', 'rows'], ['spCols', 'cols'], ['spGap', 'gap'], ['spFront', 'front']].forEach(([id, k]) => {
  $(id).value = S[k];
  $(id).addEventListener('change', () => { S[k] = k === 'front' ? $(id).value : Math.max(k === 'gap' ? 0 : 1, Math.min(12, +$(id).value || 0)); $(id).value = S[k]; save(); draw(); });
});
$('spRandom').addEventListener('click', () => fill('rand'));
$('spAZ').addEventListener('click', () => fill('az'));
$('spClear').addEventListener('click', () => { S.plans[CLS.id()] = []; sel = null; save(); draw(); });
$('spPrint').addEventListener('click', () => window.print());
CLS.onChange(() => { sel = null; draw(); });
CT.fullscreen($('fsBtn'), $('spStage'));
CT.keys({ f: () => $('fsBtn').click() });
draw();
})();
