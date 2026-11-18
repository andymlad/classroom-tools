/* Number line: any start/end/step (negatives and decimals), tap two points to draw a jump, hide-and-reveal numbers */
(function(){
const S = CT.load('nline', { from: 0, to: 20, step: 1, label: 1, jumps: [], hidden: {} });
const NS = 'http://www.w3.org/2000/svg';
let first = null, hideMode = false;
const save = () => CT.save('nline', S);
const dec = () => { const s = String(S.step); return s.includes('.') ? s.split('.')[1].length : 0; };
const fmt = v => (+v.toFixed(dec())).toLocaleString('en-GB', { maximumFractionDigits: dec() });
const ticks = () => { const out = [], n = Math.round((S.to - S.from) / S.step); for(let i = 0; i <= n; i++) out.push(+(S.from + i * S.step).toFixed(dec())); return out; };

function draw(){
  const T = ticks(), W = 1000, pad = 40, H = 230, y = 170, x = v => pad + (v - S.from) / (S.to - S.from) * (W - 2 * pad);
  let h = `<line x1="${pad - 20}" y1="${y}" x2="${W - pad + 20}" y2="${y}" stroke="#14323a" stroke-width="4" stroke-linecap="round"/>`;
  h += `<path d="M${pad - 22} ${y} l12 -8 v16 z M${W - pad + 22} ${y} l-12 -8 v16 z" fill="#14323a"/>`;
  const placed = []; let top = 0;
  S.jumps.forEach(([a, b]) => {
    const xa = x(a), xb = x(b), mid = (xa + xb) / 2, d = +(b - a).toFixed(dec()), lo = Math.min(xa, xb), hi = Math.max(xa, xb);
    let hgt = Math.min(130, 30 + (hi - lo) * .35);
    placed.forEach(p => { if(lo < p.hi - 2 && hi > p.lo + 2) hgt = Math.max(hgt, p.hgt + 34); });   // stack over earlier jumps it overlaps
    placed.push({ lo, hi, hgt }); top = Math.max(top, hgt);
    h += `<path d="M${xa} ${y - 8} Q${mid} ${y - hgt * 2} ${xb} ${y - 8}" fill="none" stroke="${d >= 0 ? '#FF6B5B' : '#137a80'}" stroke-width="4"/>`;
    h += `<path d="M${xb} ${y - 8} l${d >= 0 ? -12 : 12} -8 l${d >= 0 ? 2 : -2} 12 z" fill="${d >= 0 ? '#FF6B5B' : '#137a80'}"/>`;
    h += `<text x="${mid}" y="${y - hgt - 6}" class="nl-jump" fill="${d >= 0 ? '#c2412f' : '#0F5257'}">${d >= 0 ? '+' : '−'}${fmt(Math.abs(d))}</text>`;
  });
  T.forEach((v, i) => {
    const big = i % S.label === 0, hid = S.hidden[v];
    h += `<g class="nl-t${first === v ? ' sel' : ''}" data-v="${v}"><rect x="${x(v) - 14}" y="${y - 40}" width="28" height="90" fill="transparent"/>`;
    h += `<line x1="${x(v)}" y1="${y - (big ? 14 : 8)}" x2="${x(v)}" y2="${y + (big ? 14 : 8)}" stroke="#14323a" stroke-width="${big ? 3 : 2}"/>`;
    if(first === v) h += `<circle cx="${x(v)}" cy="${y}" r="9" fill="#FFC845" stroke="#14323a" stroke-width="2"/>`;
    if(big || hid) h += `<text x="${x(v)}" y="${y + 40}" class="nl-n${hid ? ' hid' : ''}">${hid ? '?' : fmt(v)}</text>`;
    h += '</g>';
  });
  const extra = Math.max(0, top - 140); $('nlSvg').setAttribute('viewBox', `0 ${-extra} ${W} ${H + extra}`); $('nlSvg').innerHTML = h;
  $('nlSvg').querySelectorAll('.nl-t').forEach(g => g.addEventListener('click', () => tap(+g.dataset.v)));
  $('nlHideMode').classList.toggle('on', hideMode);
  $('nlHint').textContent = hideMode ? 'Tap numbers to hide or show them.' : first !== null ? `Now tap where the jump from ${fmt(first)} lands.` : 'Tap a number, then another, to draw a jump.';
}
function tap(v){
  if(hideMode){ S.hidden[v] ? delete S.hidden[v] : S.hidden[v] = 1; save(); return draw(); }
  if(S.hidden[v]){ delete S.hidden[v]; save(); return draw(); }
  if(first === null){ first = v; return draw(); }
  if(first !== v){ S.jumps.push([first, v]); if(S.jumps.length > 20) S.jumps.shift(); CT.unlock(); CT.beep(700, .1, .12); CT.track('number-line-jump'); }
  first = null; save(); draw();
}
function apply(){
  let f = +$('nlFrom').value, t = +$('nlTo').value, s = Math.abs(+$('nlStep').value) || 1;
  if(!(t > f)) t = f + s * 10;
  while((t - f) / s > 60) s *= 2;                          // keep it readable: at most 60 steps
  S.from = f; S.to = t; S.step = s; S.label = +$('nlLabel').value || 1; S.jumps = []; S.hidden = {}; first = null;
  $('nlFrom').value = f; $('nlTo').value = t; $('nlStep').value = s; save(); draw();
}
['nlFrom', 'nlTo', 'nlStep', 'nlLabel'].forEach(id => $(id).addEventListener('change', apply));
$('nlFrom').value = S.from; $('nlTo').value = S.to; $('nlStep').value = S.step; $('nlLabel').value = S.label;
document.querySelectorAll('[data-preset]').forEach(b => b.addEventListener('click', () => {
  const [f, t, s, l] = b.dataset.preset.split(',').map(Number);
  $('nlFrom').value = f; $('nlTo').value = t; $('nlStep').value = s; $('nlLabel').value = l; apply();
}));
$('nlClear').addEventListener('click', () => { S.jumps = []; S.hidden = {}; first = null; save(); draw(); });
$('nlUndo').addEventListener('click', () => { S.jumps.pop(); save(); draw(); });
$('nlHideMode').addEventListener('click', () => { hideMode = !hideMode; first = null; draw(); });
CT.fullscreen($('fsBtn'), $('stage'));
CT.keys({ f: () => $('fsBtn').click() });
draw();
})();
