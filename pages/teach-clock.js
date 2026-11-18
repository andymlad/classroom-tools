/* Teaching clock: drag the hands (geared like a real clock), digital + words, quiz modes */
(function(){
const S = CT.load('tclock', { m: 195, snap: 5, digital: '12', words: true, mins: false, colours: true });   // m = minutes since midnight (0–1439)
const svg = $('tcFace'), NS = 'http://www.w3.org/2000/svg';
let mode = 'free', target = null, drag = null, revealed = true;

// ---------- draw the face once ----------
(function face(){
  let h = '<circle cx="150" cy="150" r="146" fill="#0F5257"/><circle cx="150" cy="150" r="138" fill="#fff"/>';
  h += '<g id="tcQuarters">' + [0, 90, 180, 270].map(a => `<path d="M150 150 L${150 + 136 * Math.sin(a * Math.PI / 180)} ${150 - 136 * Math.cos(a * Math.PI / 180)} A136 136 0 0 1 ${150 + 136 * Math.sin((a + 90) * Math.PI / 180)} ${150 - 136 * Math.cos((a + 90) * Math.PI / 180)} Z" fill="${['#fff7d6', '#e7f6ee', '#e8f2fb', '#fdeceb'][a / 90]}"/>`).join('') + '</g>';
  for(let i = 0; i < 60; i++){
    const a = i * 6 * Math.PI / 180, big = i % 5 === 0, r1 = big ? 118 : 126;
    h += `<line x1="${150 + r1 * Math.sin(a)}" y1="${150 - r1 * Math.cos(a)}" x2="${150 + 134 * Math.sin(a)}" y2="${150 - 134 * Math.cos(a)}" stroke="#14323a" stroke-width="${big ? 3.5 : 1.3}" stroke-linecap="round"/>`;
  }
  for(let n = 1; n <= 12; n++){ const a = n * 30 * Math.PI / 180; h += `<text x="${150 + 98 * Math.sin(a)}" y="${150 - 98 * Math.cos(a)}" class="tc-n">${n}</text>`; }
  h += '<g id="tcMins">' + Array.from({ length: 12 }, (_, i) => { const a = i * 30 * Math.PI / 180; return `<text x="${150 + 160 * Math.sin(a)}" y="${150 - 160 * Math.cos(a)}" class="tc-m">${String(i * 5).padStart(2, '0')}</text>`; }).join('') + '</g>';
  h += '<g id="tcHour" class="tc-hand"><line x1="150" y1="168" x2="150" y2="88" stroke="#0F5257" stroke-width="12" stroke-linecap="round"/><circle cx="150" cy="88" r="16" fill="transparent"/></g>';
  h += '<g id="tcMin" class="tc-hand"><line x1="150" y1="170" x2="150" y2="34" stroke="#FF6B5B" stroke-width="7" stroke-linecap="round"/><circle cx="150" cy="40" r="18" fill="transparent"/></g>';
  h += '<circle cx="150" cy="150" r="9" fill="#FFC845" stroke="#14323a" stroke-width="2"/>';
  svg.innerHTML = h;
})();

const NUM = ['twelve', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'];
const MINW = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'quarter', 'sixteen', 'seventeen', 'eighteen', 'nineteen', 'twenty',
  'twenty-one', 'twenty-two', 'twenty-three', 'twenty-four', 'twenty-five', 'twenty-six', 'twenty-seven', 'twenty-eight', 'twenty-nine', 'half'];
function words(m){
  const h = Math.floor(m / 60) % 12, mm = m % 60;
  if(mm === 0) return `${NUM[h]} o’clock`;
  const unit = n => (n === 15 || n === 30) ? '' : n % 5 === 0 ? '' : n === 1 ? ' minute' : ' minutes';
  if(mm <= 30) return `${MINW[mm]}${unit(mm)} past ${NUM[h]}`;
  const to = 60 - mm; return `${MINW[to]}${unit(to)} to ${NUM[(h + 1) % 12]}`;
}
function digital(m){
  const h24 = Math.floor(m / 60) % 24, mm = String(m % 60).padStart(2, '0');
  if(S.digital === '24') return `${String(h24).padStart(2, '0')}:${mm}`;
  return `${h24 % 12 || 12}:${mm} <small>${h24 < 12 ? 'am' : 'pm'}</small>`;
}
function paint(){
  const m = S.m, mm = m % 60;
  $('tcMin').setAttribute('transform', `rotate(${mm * 6} 150 150)`);
  $('tcHour').setAttribute('transform', `rotate(${(m % 720) / 2} 150 150)`);
  $('tcMins').style.display = S.mins ? '' : 'none';
  $('tcQuarters').style.display = S.colours ? '' : 'none';
  const hide = mode !== 'free' && !revealed;
  $('tcDigital').innerHTML = hide || S.digital === 'off' ? '' : digital(m);
  $('tcWords').textContent = hide || !S.words ? '' : words(m);
}
const set = m => { S.m = ((Math.round(m) % 1440) + 1440) % 1440; paint(); CT.save('tclock', S); };

// ---------- dragging (minute hand moves the hour hand too, like a real clock) ----------
function angleAt(e){
  const r = svg.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * 360 - 180, y = (e.clientY - r.top) / r.height * 360 - 180;   // viewBox -30 -30 360 360
  return (Math.atan2(x, -y) * 180 / Math.PI + 360) % 360;
}
svg.addEventListener('pointerdown', e => {
  const t = e.target.closest('.tc-hand'); if(!t) return;
  drag = t.id; svg.setPointerCapture(e.pointerId); e.preventDefault(); CT.track('teach-clock-drag');
});
svg.addEventListener('pointermove', e => {
  if(!drag) return;
  const a = angleAt(e);
  if(drag === 'tcMin'){
    let nm = Math.round(a / 6 / S.snap) * S.snap % 60;
    const old = S.m % 60, base = S.m - old;
    let m = base + nm;
    if(old > 45 && nm < 15) m += 60;            // dragged forwards past 12: next hour
    else if(old < 15 && nm > 45) m -= 60;       // dragged backwards past 12: previous hour
    set(m);
  } else {
    const half = S.m >= 720 ? 720 : 0;           // keep am/pm while dragging the hour hand
    let m = Math.round(a * 2 / S.snap) * S.snap;
    set(half + (m % 720));
  }
});
['pointerup', 'pointercancel'].forEach(ev => svg.addEventListener(ev, () => { drag = null; }));

// ---------- buttons ----------
document.querySelectorAll('[data-step]').forEach(b => b.addEventListener('click', () => set(S.m + +b.dataset.step)));
$('tcNow').addEventListener('click', () => { const d = new Date(); set(d.getHours() * 60 + d.getMinutes()); });
const randTime = () => { const step = Math.max(S.snap, 5); return (Math.floor(Math.random() * (1440 / step)) * step); };
$('tcRand').addEventListener('click', () => set(randTime()));

function setMode(m){
  mode = m; revealed = m === 'free'; target = null;
  document.querySelectorAll('#tcModes button').forEach(b => b.classList.toggle('on', b.dataset.m === m));
  $('tcQuiz').innerHTML = '';
  if(m === 'read'){ set(randTime()); quizRead(); }
  if(m === 'set'){ quizSet(); }
  paint(); CT.track('teach-clock-' + m);
}
function quizRead(){
  $('tcQuiz').innerHTML = '<div class="tc-ask">What time does the clock show?</div><div class="ctrl"><button class="btn dark" id="tcReveal" type="button">Show the answer</button><button class="btn ghost" id="tcNext" type="button">Next time ➜</button></div>';
  $('tcReveal').addEventListener('click', () => { revealed = true; paint(); CT.play('pip'); });
  $('tcNext').addEventListener('click', () => { revealed = false; set(randTime()); });
}
function quizSet(){
  target = randTime(); revealed = true;
  const ask = Math.random() < .5 ? words(target) : digital(target).replace(/<[^>]+>/g, '');
  $('tcQuiz').innerHTML = `<div class="tc-ask">Set the clock to <b>${ask}</b></div><div class="tc-res" id="tcRes"></div><div class="ctrl"><button class="btn go" id="tcCheck" type="button">✓ Check</button><button class="btn ghost" id="tcNext" type="button">New time ➜</button></div>`;
  set(S.m - S.m % 60);          // start on an o’clock so it isn't already right
  $('tcCheck').addEventListener('click', () => {
    const ok = S.m % 720 === target % 720;
    $('tcRes').textContent = ok ? '✓ Well done – that’s right!' : '✗ Not quite – try again';
    $('tcRes').className = 'tc-res ' + (ok ? 'ok' : 'no'); ok ? CT.play('tada') : CT.play('warn');
  });
  $('tcNext').addEventListener('click', quizSet);
}
document.querySelectorAll('#tcModes button').forEach(b => b.addEventListener('click', () => setMode(b.dataset.m)));

[['tcSnap', 'snap', true], ['tcDigitalSel', 'digital'], ['tcWordsOn', 'words', false, true], ['tcMinsOn', 'mins', false, true], ['tcColOn', 'colours', false, true]].forEach(([id, k, num, chk]) => {
  const el = $(id); if(chk) el.checked = S[k]; else el.value = S[k];
  el.addEventListener('change', () => { S[k] = chk ? el.checked : num ? +el.value : el.value; CT.save('tclock', S); paint(); });
});
CT.fullscreen($('fsBtn'), $('stage'));
CT.keys({ f: () => $('fsBtn').click(), arrowright: () => set(S.m + S.snap), arrowleft: () => set(S.m - S.snap) });
paint();
})();
