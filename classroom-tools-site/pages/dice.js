/* Classroom dice and spinner: 1–6 dice (dots or numbers, d4–d100), and a spinner with your own words or numbers */
(function(){
const S = CT.load('dice', { tab: 'dice', n: 2, sides: 6, sound: true, items: 'Red\nBlue\nGreen\nYellow', removeWinner: false });
let rolling = false, spinning = false, rot = 0, hist = [];
const COLS = ['#FF5A4E', '#36A9F5', '#2BB673', '#F5B800', '#8E7CF0', '#FF9C33', '#FF6FA8', '#16A3A3', '#8CC63F', '#2F4FA6', '#B07A4E', '#7D8B91'];
const save = () => CT.save('dice', S);
const PIPS = { 1: [5], 2: [1, 9], 3: [1, 5, 9], 4: [1, 3, 7, 9], 5: [1, 3, 5, 7, 9], 6: [1, 3, 4, 6, 7, 9] };
const face = v => S.sides === 6 ? `<div class="die d6">${Array.from({ length: 9 }, (_, i) => `<i class="${PIPS[v].includes(i + 1) ? 'p' : ''}"></i>`).join('')}</div>` : `<div class="die dn"><b>${v}</b><small>d${S.sides}</small></div>`;

function tabs(){
  document.querySelectorAll('#dsTabs button').forEach(b => b.classList.toggle('on', b.dataset.t === S.tab));
  $('dsDice').hidden = S.tab !== 'dice'; $('dsSpin').hidden = S.tab !== 'spin';
  if(S.tab === 'spin') wheel();
}
// ---------- dice ----------
function showDice(vals){ $('dsRoll').innerHTML = vals.map(face).join(''); }
function roll(){
  if(rolling) return; rolling = true; CT.unlock(); CT.track('dice-' + S.sides);
  const final = Array.from({ length: S.n }, () => TT.rand(S.sides) + 1);
  let k = 0;
  const step = () => {
    showDice(Array.from({ length: S.n }, () => TT.rand(S.sides) + 1)); $('dsRoll').classList.add('shake2');
    if(S.sound) CT.beep(200 + TT.rand(300), .03, .1, 0, 'square');
    if(++k < 10) return setTimeout(step, 45 + k * 12);
    $('dsRoll').classList.remove('shake2'); showDice(final);
    const sum = final.reduce((a, b) => a + b, 0);
    $('dsTotal').textContent = S.n > 1 ? `Total: ${sum}` : '';
    hist.unshift(S.n > 1 ? `${final.join(' + ')} = ${sum}` : final[0]); hist = hist.slice(0, 8);
    $('dsHist').innerHTML = hist.length > 1 ? 'Earlier: ' + hist.slice(1).map(h => `<span>${h}</span>`).join('') : '';
    if(S.sound) CT.beep(880, .12, .14);
    rolling = false;
  };
  step();
}
// ---------- spinner ----------
const items = () => S.items.split(/\r?\n/).map(s => s.trim()).filter(Boolean).slice(0, 24);
function wheel(){
  const it = items(), n = Math.max(it.length, 1), R = 150, cx = 160, cy = 160;
  let h = '';
  it.forEach((t, i) => {
    const a0 = i / n * 2 * Math.PI, a1 = (i + 1) / n * 2 * Math.PI, mid = (a0 + a1) / 2, large = a1 - a0 > Math.PI ? 1 : 0;
    const p = a => `${cx + R * Math.sin(a)} ${cy - R * Math.cos(a)}`;
    h += n === 1 ? `<circle cx="${cx}" cy="${cy}" r="${R}" fill="${COLS[0]}"/>` : `<path d="M${cx} ${cy} L${p(a0)} A${R} ${R} 0 ${large} 1 ${p(a1)} Z" fill="${COLS[i % COLS.length]}" stroke="#fff" stroke-width="2"/>`;
    const tx = cx + R * .62 * Math.sin(mid), ty = cy - R * .62 * Math.cos(mid), deg = mid * 180 / Math.PI;
    h += `<text x="${tx}" y="${ty}" transform="rotate(${deg > 180 ? deg + 90 : deg - 90} ${tx} ${ty})" class="sp-t" style="font-size:${n > 12 ? 11 : n > 8 ? 13 : 16}px">${TT.esc(t.length > 14 ? t.slice(0, 13) + '…' : t)}</text>`;
  });
  if(!it.length) h = `<circle cx="${cx}" cy="${cy}" r="${R}" fill="#e6eeec"/><text x="${cx}" y="${cy}" class="sp-t" fill="#5d7379">Add some options</text>`;
  $('spWheel').innerHTML = h; $('spWheel').style.transform = `rotate(${rot}deg)`;
}
function spin(){
  const it = items(); if(spinning || it.length < 2) return;
  spinning = true; CT.unlock(); CT.track('spinner');
  const n = it.length, win = TT.rand(n), seg = 360 / n;
  // pointer is at the top: rotate so the middle of the winning slice ends under it (plus a little wobble)
  const within = (TT.rand(60) + 20) / 100 * seg;
  const targetMod = (360 - (win * seg + within)) % 360;
  rot = rot + 360 * (5 + TT.rand(3)) + ((targetMod - rot % 360) + 360) % 360;
  const w = $('spWheel'); w.style.transition = 'transform 4.2s cubic-bezier(.12,.66,.12,1)'; w.style.transform = `rotate(${rot}deg)`;
  $('spResult').textContent = '…';
  let ticks = 0; const tk = setInterval(() => { if(S.sound) CT.beep(1200, .02, .06); if(++ticks > 30) clearInterval(tk); }, 120);
  setTimeout(() => {
    clearInterval(tk); spinning = false; $('spResult').textContent = it[win]; if(S.sound) CT.play('tada');
    if(S.removeWinner){ const all = S.items.split(/\r?\n/); const idx = all.findIndex(s => s.trim() === it[win]); if(idx >= 0) all.splice(idx, 1); S.items = all.join('\n'); $('spItems').value = S.items; save(); setTimeout(() => { w.style.transition = 'none'; wheel(); }, 1200); }
  }, 4300);
}

document.querySelectorAll('#dsTabs button').forEach(b => b.addEventListener('click', () => { S.tab = b.dataset.t; save(); tabs(); }));
$('dsN').value = S.n; $('dsN').addEventListener('change', () => { S.n = +$('dsN').value; save(); showDice(Array(S.n).fill(1).map((_, i) => Math.min(S.sides, i + 1))); $('dsTotal').textContent = ''; });
$('dsSides').value = S.sides; $('dsSides').addEventListener('change', () => { S.sides = +$('dsSides').value; save(); showDice(Array(S.n).fill(1).map((_, i) => Math.min(S.sides, i + 1))); $('dsTotal').textContent = ''; });
$('dsSound').checked = S.sound; $('dsSound').addEventListener('change', () => { S.sound = $('dsSound').checked; save(); });
$('dsGo').addEventListener('click', roll); $('dsRoll').addEventListener('click', roll);
$('spItems').value = S.items; $('spItems').addEventListener('input', () => { S.items = $('spItems').value; save(); wheel(); });
$('spRemove').checked = S.removeWinner; $('spRemove').addEventListener('change', () => { S.removeWinner = $('spRemove').checked; save(); });
document.querySelectorAll('[data-sp]').forEach(b => b.addEventListener('click', () => {
  const p = { nums: Array.from({ length: 10 }, (_, i) => i + 1).join('\n'), cols: 'Red\nBlue\nGreen\nYellow\nPurple\nOrange', yes: 'Yes\nNo', abc: 'A\nB\nC\nD' }[b.dataset.sp];
  S.items = p; $('spItems').value = p; save(); wheel();
}));
$('spGo').addEventListener('click', spin); $('spWheel').addEventListener('click', spin);
CT.fullscreen($('fsBtn'), $('stage'));
CT.keys({ f: () => $('fsBtn').click(), Space: () => S.tab === 'dice' ? roll() : spin() });
showDice(Array(S.n).fill(1).map((_, i) => Math.min(S.sides, i + 1))); tabs();
})();
