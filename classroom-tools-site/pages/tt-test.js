/* Times tables test: pick tables, timed or untimed, MTC practice, missed facts + trickiest facts on this device */
(function(){
const S = CT.load('tttest', { tables: [2, 5, 10], ops: 'x', count: 20, secs: 0, order: 'r' });
const MISS = CT.load('ttmiss', {});            // key -> times missed, kept on this device
const stage = $('stage'), setup = $('ttSetup'), result = $('ttResult');
let Q = [], i = 0, typed = '', right = 0, missed = [], running = false, qStart = 0, tStart = 0, timer = null, locked = false, mtc = false;

TT.tableChips($('ttTables'), S.tables, () => { CT.save('tttest', S); });
[['ttOps', 'ops'], ['ttCount', 'count'], ['ttSecs', 'secs'], ['ttOrder', 'order']].forEach(([id, k]) => {
  $(id).value = S[k];
  $(id).addEventListener('change', () => { S[k] = k === 'count' || k === 'secs' ? +$(id).value : $(id).value; CT.save('tttest', S); });
});

function tricky(){
  const top = Object.entries(MISS).sort((a, b) => b[1] - a[1]).slice(0, 8);
  $('ttTricky').innerHTML = top.length ? `<div class="tricky"><b>Your trickiest facts on this device:</b> ${top.map(([k, n]) => `<span>${k[0] === 'g' ? TT.esc(keyToFact(k).text) : TT.esc(k.replace('×', ' × ').replace('÷', ' ÷ '))} <small>✗${n}</small></span>`).join('')}
    <button class="small-btn" id="ttTrickyGo" type="button">Practise these</button><button class="small-btn" id="ttTrickyClr" type="button">Clear</button></div>` : '';
  if(!top.length) return;
  $('ttTrickyGo').addEventListener('click', () => start(top.map(([k]) => keyToFact(k)), false));
  $('ttTrickyClr').addEventListener('click', () => { Object.keys(MISS).forEach(k => delete MISS[k]); CT.save('ttmiss', MISS); tricky(); });
}
const keyToFact = k => { const g = k.match(/^g(\d):(\d+):(\d+)$/); if(g) return TT.gap(+g[2], +g[3], +g[1]);
  const m = k.match(/^(\d+)([×÷])(\d+)$/); return m[2] === '×' ? TT.fact(+m[3], +m[1], 'x') : TT.fact(+m[3], +m[1] / +m[3], 'd'); };
tricky();

TT.keypad($('ttPad'), key);
TT.keyboard(() => running, key);
function key(k){
  if(!running || locked) return;
  if(k === 'del') typed = typed.slice(0, -1);
  else if(k === 'ok'){ if(typed !== '') answer(false); return; }
  else if(typed.length < 4) typed += k;
  $('ttAns').textContent = typed || ' ';
  if($('ttGap')) $('ttGap').textContent = typed || '?';
}

function start(list, isMtc){
  if(!list.length){ alertTables(); return; }
  Q = list; i = 0; right = 0; missed = []; mtc = !!isMtc; running = true;
  setup.hidden = true; result.hidden = true; stage.hidden = false;
  stage.scrollIntoView({ block: 'start', behavior: 'smooth' });
  CT.unlock(); CT.awake(true); tStart = performance.now();
  CT.track('times-test' + (mtc ? '-mtc' : ''));
  ask();
}
function alertTables(){ $('ttTables').classList.add('shake'); setTimeout(() => $('ttTables').classList.remove('shake'), 500); }

const limit = () => mtc ? 6 : S.secs;
function ask(){
  locked = false; typed = '';
  const q = Q[i];
  $('ttProg').textContent = `Question ${i + 1} of ${Q.length}`;
  $('ttScoreLive').textContent = mtc ? '' : `✓ ${right}`;
  if(q.gap) $('ttQ').innerHTML = TT.esc(q.text).replace('?', '<span class="tt-gap" id="ttGap">?</span>'); else $('ttQ').textContent = q.text + ' =';
  stage.classList.toggle('gapq', !!q.gap);
  $('ttAns').textContent = ' '; $('ttFb').textContent = ''; $('ttFb').className = 'tt-feedback';
  stage.classList.remove('right', 'wrong');
  const L = limit();
  $('ttBarWrap').hidden = !L;
  qStart = performance.now();
  clearInterval(timer);
  if(L){
    timer = setInterval(() => {
      const f = 1 - (performance.now() - qStart) / (L * 1000);
      $('ttBar').style.width = Math.max(0, f * 100) + '%';
      $('ttBar').style.background = CT.colourFor(f);
      if(f <= 0){ clearInterval(timer); answer(true); }
    }, 50);
  }
}

function answer(timedOut){
  if(locked) return;
  locked = true; clearInterval(timer);
  const q = Q[i], ok = !timedOut && +typed === q.answer;
  if(ok){ right++; stage.classList.add('right'); $('ttFb').textContent = mtc ? '' : '✓ Correct!'; if(!mtc) TT.good(); }
  else {
    missed.push({ q, given: timedOut ? null : typed });
    MISS[q.key] = (MISS[q.key] || 0) + 1; CT.save('ttmiss', MISS);
    if(!mtc){ stage.classList.add('wrong'); $('ttFb').innerHTML = (timedOut ? '⏰ Out of time – ' : '✗ ') + TT.show(q, q.answer); TT.bad(); }
  }
  // MTC moves on without saying right or wrong, like the real check (3 second pause)
  const wait = mtc ? 3000 : ok ? 650 : 1700;
  setTimeout(() => { i++; i < Q.length ? ask() : finish(); }, wait);
}

function finish(){
  running = false; clearInterval(timer); CT.awake(false);
  const secs = (performance.now() - tStart) / 1000, pct = Math.round(right / Q.length * 100);
  stage.hidden = true; result.hidden = false;
  const stars = pct === 100 ? '🏆' : pct >= 90 ? '⭐⭐⭐' : pct >= 70 ? '⭐⭐' : pct >= 40 ? '⭐' : '💪';
  const msg = pct === 100 ? 'Perfect score!' : pct >= 90 ? 'Brilliant!' : pct >= 70 ? 'Great work!' : pct >= 40 ? 'Good effort – keep practising!' : 'Keep going – practice makes perfect!';
  result.innerHTML = `<div class="tt-res">
    <div class="tt-stars">${stars}</div><div class="tt-big">${right} / ${Q.length}</div><div class="tt-msg">${msg}</div>
    <div class="tt-meta">${pct}% · ${CT.fmt(secs, { floor: true })} · ${(secs / Q.length).toFixed(1)} s per question${mtc ? ' · MTC practice' : ''}</div>
    ${missed.length ? `<h3>To practise (${missed.length})</h3><div class="tt-missed">${missed.map(m => `<span>${TT.show(m.q, m.q.answer)}${m.given === null ? ' <small>⏰</small>' : ` <small>you said ${TT.esc(m.given)}</small>`}</span>`).join('')}</div>` : '<p class="tt-msg">No mistakes at all – try a harder set of tables!</p>'}
    <div class="ctrl">${missed.length ? '<button class="btn go" id="ttRetryMissed" type="button">Practise the ones I missed</button>' : ''}<button class="btn ${missed.length ? 'ghost' : 'go'}" id="ttAgain" type="button">Try again</button><button class="btn ghost" id="ttChange" type="button">Change tables</button></div></div>`;
  if(pct >= 90) confetti();
  if(missed.length) $('ttRetryMissed').addEventListener('click', () => start(TT.shuffle(missed.map(m => m.q)), false));
  $('ttAgain').addEventListener('click', () => mtc ? startMtc() : startNormal());
  $('ttChange').addEventListener('click', () => { result.hidden = true; setup.hidden = false; tricky(); setup.scrollIntoView({ block: 'start', behavior: 'smooth' }); });
  CT.track('times-test-done');
}

function confetti(){
  const cols = ['#FFC845', '#FF6B5B', '#2BB673', '#137a80', '#8E7CF0'];
  for(let k = 0; k < 60; k++){
    const c = document.createElement('i'); c.className = 'confetti';
    c.style.left = TT.rand(100) + 'vw'; c.style.background = cols[k % cols.length]; c.style.animationDelay = (TT.rand(800) / 1000) + 's';
    document.body.appendChild(c); setTimeout(() => c.remove(), 3500);
  }
}

const startNormal = () => start(TT.questions(S.tables, S.ops, S.count, S.order === 'i'), false);
// Like the real check: 25 multiplication questions from the 2–12 tables (no ×1), with the 6, 7, 8, 9 and 12 times tables asked more often
const startMtc = () => start(TT.questions([2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 6, 7, 8, 9, 12], 'x', 80, false).filter(q => q.a !== 1).slice(0, 25), true);
$('ttStart').addEventListener('click', startNormal);
$('ttMtc').addEventListener('click', startMtc);
if($('ttMtc2')) $('ttMtc2').addEventListener('click', startMtc);   // big button on the MTC practice page
$('ttQuit').addEventListener('click', () => { running = false; clearInterval(timer); CT.awake(false); stage.hidden = true; setup.hidden = false; tricky(); });
CT.fullscreen($('fsBtn'), stage);
CT.keys({ f: () => !stage.hidden && $('fsBtn').click() });
})();

// "Print a paper version" opens the practice sheet with the same tables and question type
(function(){
  const a = document.getElementById('ttPaper'); if(!a) return;
  const go = () => { const st = CT.load('tttest', {}); const c = [20, 30, 40, 60].reduce((b, n) => Math.abs(n - (st.count || 30)) < Math.abs(b - (st.count || 30)) ? n : b, 30);
    a.href = `/printable-times-tables/?sheet&tables=${(st.tables || [2, 5, 10]).join(',')}&ops=${st.ops || 'x'}&count=${c}`; };
  a.addEventListener('pointerdown', go); a.addEventListener('focus', go); a.addEventListener('click', () => { go(); CT.track('tt-print-paper'); });
  go();
})();
