/* Times tables games: 60-second challenge (type answers) and balloon pop (multiple choice, 3 lives) */
(function(){
const S = CT.load('ttgame', { mode: 'race', tables: [2, 3, 4, 5, 10], ops: 'x', sound: 'on' });
const BEST = CT.load('ttbest', {});
const stage = $('stage'), setup = $('tgSetup'), result = $('tgResult');
const DESC = { race: 'Answer as many as you can in 60 seconds. Five in a row = 🔥 streak!', pop: 'Pop the balloon with the right answer before the fuse runs out. Three lives ❤️❤️❤️' };
let running = false, score = 0, streak = 0, bestStreak = 0, q = null, typed = '', endAt = 0, raf = 0, lives = 3, asked = 0, fuseEnd = 0, locked = false;
const bestKey = () => `${S.mode}|${S.ops}|${S.tables.join(',')}`;
const snd = fn => { if(S.sound === 'on') fn(); };

function modes(){
  document.querySelectorAll('#tgModes button').forEach(b => b.classList.toggle('on', b.dataset.m === S.mode));
  $('tgDesc').textContent = DESC[S.mode];
  const b = BEST[bestKey()];
  $('tgBest').innerHTML = b ? `<p class="tg-bestline">🏅 Your best for ${TT.esc(TT.label(S.tables))}${S.ops === 'x' ? '' : S.ops === 'd' ? ' (÷)' : ' (mixed)'}: <b>${b}</b></p>` : '';
}
document.querySelectorAll('#tgModes button').forEach(b => b.addEventListener('click', () => { S.mode = b.dataset.m; CT.save('ttgame', S); modes(); }));
TT.tableChips($('ttTables'), S.tables, () => { CT.save('ttgame', S); modes(); });
$('tgOps').value = S.ops; $('tgOps').addEventListener('change', () => { S.ops = $('tgOps').value; CT.save('ttgame', S); modes(); });
$('tgSound').value = S.sound; $('tgSound').addEventListener('change', () => { S.sound = $('tgSound').value; CT.save('ttgame', S); });
modes();

let bag = [];
function next(){
  if(!bag.length) bag = TT.questions(S.tables, S.ops, 40, false);
  q = bag.pop(); asked++;
}

// ---------- 60-second challenge ----------
function raceUI(){
  $('tgPlay').innerHTML = '<div class="tt-ans" id="tgAns"> </div><div class="keypad" id="tgPad"></div>';
  TT.keypad($('tgPad'), raceKey);
}
function raceKey(k){
  if(!running || S.mode !== 'race') return;
  if(k === 'del') typed = typed.slice(0, -1);
  else if(k === 'ok'){ if(typed !== '') raceCheck(); return; }
  else if(typed.length < 4){ typed += k; if(+typed === q.answer){ raceCheck(); return; } }   // right answers go straight through
  $('tgAns').textContent = typed || ' ';
}
function raceCheck(){
  if(+typed === q.answer){
    score++; streak++; bestStreak = Math.max(bestStreak, streak); snd(TT.good);
    stage.classList.remove('wrong'); stage.classList.add('right'); setTimeout(() => stage.classList.remove('right'), 220);
    $('tgFb').textContent = streak >= 5 && streak % 5 === 0 ? `🔥 ${streak} in a row!` : streak >= 5 ? `🔥 ${streak}` : '';
  } else {
    streak = 0; snd(TT.bad); stage.classList.add('wrong'); setTimeout(() => stage.classList.remove('wrong'), 300);
    $('tgFb').innerHTML = `${TT.esc(q.text)} = <b>${q.answer}</b>`;
  }
  typed = ''; next(); paintRace();
}
function paintRace(){ $('tgQ').textContent = q.text + ' ='; $('tgAns').textContent = ' '; $('tgScore').textContent = `⭐ ${score}`; }
function raceTick(){
  const left = Math.max(0, (endAt - performance.now()) / 1000);
  $('tgLeft').textContent = `⏱️ ${Math.ceil(left)}s`;
  $('tgLeft').classList.toggle('hurry', left <= 10);
  if(left <= 0) return finish();
  raf = requestAnimationFrame(raceTick);
}

// ---------- Balloon pop ----------
const BCOLS = ['#FF6B5B', '#36A9F5', '#FFC845', '#2BB673', '#8E7CF0', '#FF9C33'];
function choices(){
  const a = q.answer, set = new Set([a]);
  const near = q.op === 'x' ? [q.a * (q.b + 1), q.a * (q.b - 1), (q.a + 1) * q.b, (q.a - 1) * q.b, a + 1, a - 1, a + 10, a - 10, a + 2]
                            : [a + 1, a - 1, a + 2, a - 2, q.b, a + 10];
  TT.shuffle(near).forEach(n => { if(set.size < 4 && n > 0 && n !== a) set.add(n); });
  while(set.size < 4) set.add(a + set.size + 3);
  return TT.shuffle([...set]);
}
function popRound(){
  if(!running) return;
  locked = false; next();
  $('tgQ').textContent = q.text + ' = ?';
  $('tgScore').textContent = `⭐ ${score}`;
  $('tgLeft').textContent = '❤️'.repeat(lives) + '🤍'.repeat(3 - lives);
  const cols = TT.shuffle(BCOLS.slice());
  $('tgPlay').innerHTML = '<div class="fuse"><i id="tgFuse"></i></div><div class="balloons">' + choices().map((n, k) =>
    `<button type="button" class="balloon" style="--c:${cols[k]};--d:${(k * .37).toFixed(2)}s" data-n="${n}"><span>${n}</span></button>`).join('') + '</div>';
  $('tgPlay').querySelectorAll('.balloon').forEach(b => b.addEventListener('click', () => pick(b)));
  fuseEnd = performance.now() + Math.max(4, 9 - Math.floor(score / 5)) * 1000;   // gets a little faster as you score
  const total = fuseEnd - performance.now();
  cancelAnimationFrame(raf);
  const tick = () => {
    if(!running || locked) return;
    const f = (fuseEnd - performance.now()) / total;
    $('tgFuse').style.width = Math.max(0, f * 100) + '%'; $('tgFuse').style.background = CT.colourFor(f);
    if(f <= 0) return miss(null);
    raf = requestAnimationFrame(tick);
  };
  raf = requestAnimationFrame(tick);
}
function pick(b){
  if(locked || !running) return;
  if(+b.dataset.n === q.answer){
    locked = true; score++; b.classList.add('pop'); snd(() => { CT.unlock(); CT.beep(1400, .06, .25, 0, 'square'); TT.good(); });
    $('tgFb').textContent = ['Pop! 🎉', 'Yes! ⭐', 'Brilliant! 💥', 'Correct! 🎈'][score % 4];
    setTimeout(popRound, 650);
  } else miss(b);
}
function miss(b){
  locked = true; lives--; snd(TT.bad);
  if(b) b.classList.add('wobble');
  $('tgPlay').querySelectorAll('.balloon').forEach(x => { if(+x.dataset.n === q.answer) x.classList.add('glow'); });
  $('tgFb').innerHTML = (b ? '✗ ' : '⏰ Too slow – ') + `${TT.esc(q.text)} = <b>${q.answer}</b>`;
  $('tgLeft').textContent = '❤️'.repeat(Math.max(0, lives)) + '🤍'.repeat(3 - Math.max(0, lives));
  setTimeout(() => lives <= 0 ? finish() : popRound(), 1500);
}

// ---------- start / finish ----------
function start(){
  if(!S.tables.length){ $('ttTables').classList.add('shake'); setTimeout(() => $('ttTables').classList.remove('shake'), 500); return; }
  running = true; score = 0; streak = 0; bestStreak = 0; lives = 3; asked = 0; typed = ''; bag = [];
  setup.hidden = true; result.hidden = true; stage.hidden = false; $('tgFb').textContent = '';
  stage.dataset.mode = S.mode;
  stage.scrollIntoView({ block: 'start', behavior: 'smooth' });
  CT.unlock(); CT.awake(true); CT.track('times-game-' + S.mode);
  if(S.mode === 'race'){ raceUI(); next(); paintRace(); endAt = performance.now() + 60000; raf = requestAnimationFrame(raceTick); }
  else popRound();
}
function finish(){
  running = false; cancelAnimationFrame(raf); CT.awake(false);
  const k = bestKey(), old = BEST[k] || 0, isBest = score > old;
  if(isBest){ BEST[k] = score; CT.save('ttbest', BEST); }
  stage.hidden = true; result.hidden = false;
  const medal = score >= 30 ? '🏆' : score >= 20 ? '🥇' : score >= 12 ? '🥈' : score >= 5 ? '🥉' : '🎈';
  result.innerHTML = `<div class="tt-res"><div class="tt-stars">${medal}</div><div class="tt-big">${score}</div>
    <div class="tt-msg">${isBest && old ? '🎉 New best score!' : isBest ? 'Your first score – now beat it!' : `Your best is ${old}`}</div>
    <div class="tt-meta">${S.mode === 'race' ? `60-second challenge · best streak 🔥 ${bestStreak}` : `Balloon pop · ${score} popped`} · ${TT.esc(TT.label(S.tables))}</div>
    <div class="ctrl"><button class="btn go" id="tgAgain" type="button">Play again</button><button class="btn ghost" id="tgChange" type="button">Change game</button></div></div>`;
  if(isBest && score) { snd(() => CT.play('tada')); confetti(); }
  $('tgAgain').addEventListener('click', start);
  $('tgChange').addEventListener('click', () => { result.hidden = true; setup.hidden = false; modes(); });
}
function confetti(){
  const cols = ['#FFC845', '#FF6B5B', '#2BB673', '#137a80', '#8E7CF0'];
  for(let k = 0; k < 60; k++){ const c = document.createElement('i'); c.className = 'confetti'; c.style.left = TT.rand(100) + 'vw'; c.style.background = cols[k % cols.length]; c.style.animationDelay = (TT.rand(800) / 1000) + 's'; document.body.appendChild(c); setTimeout(() => c.remove(), 3500); }
}
$('tgStart').addEventListener('click', start);
$('tgQuit').addEventListener('click', () => { running = false; cancelAnimationFrame(raf); CT.awake(false); stage.hidden = true; setup.hidden = false; modes(); });
TT.keyboard(() => running && S.mode === 'race', raceKey);
document.addEventListener('keydown', e => {   // balloon pop: keys 1–4 pick a balloon
  if(!running || S.mode !== 'pop' || !/^[1-4]$/.test(e.key)) return;
  const b = $('tgPlay').querySelectorAll('.balloon')[+e.key - 1]; if(b) pick(b);
});
CT.fullscreen($('fsBtn'), stage);
CT.keys({ f: () => !stage.hidden && $('fsBtn').click() });
})();
