/* Random name picker: fair (crypto) random, drumroll shuffle, no repeats until everyone has had a turn */
(function(){
const S = CT.load('picker', { noRepeat: true, sound: true, fast: false, used: {} });   // used[classId] = names already picked
let busy = false;
const used = () => (S.used[CLS.id()] ||= []);
const pool = () => { const all = CLS.names(); if(!S.noRepeat) return all; const u = used(); return all.filter(n => !u.includes(n)); };

function status(){
  const all = CLS.names(), left = pool();
  $('npLeft').textContent = !all.length ? 'Add some names below to get started' : S.noRepeat ? `${left.length} of ${all.length} still to be picked` : `${all.length} names`;
  const u = used().filter(n => all.includes(n));
  $('npDone').innerHTML = S.noRepeat && u.length ? 'Already picked: ' + u.map(n => `<span>${TT.esc(n)}</span>`).join('') : '';
  $('npPick').disabled = !all.length;
}

function pick(){
  if(busy) return;
  const all = CLS.names(); if(!all.length) { $('clNames').focus(); return; }
  let p = pool();
  if(!p.length){ S.used[CLS.id()] = []; p = all.slice(); $('npName').textContent = '🔄 Everyone’s had a turn!'; }
  const chosen = p[TT.rand(p.length)];
  CT.unlock(); CT.track('name-pick');
  const done = () => {
    busy = false; const el = $('npName'); el.textContent = chosen; el.classList.remove('spin'); el.classList.add('chosen');
    if(S.sound) CT.play('tada');
    if(S.noRepeat){ used().push(chosen); CT.save('picker', S); }
    status(); sparkle();
  };
  if(S.fast) return done();
  busy = true; const el = $('npName'); el.classList.remove('chosen'); el.classList.add('spin');
  // shuffle through names, slowing down like a drumroll
  let t = 0, k = 0; const steps = 22, show = all.length > 1 ? all : [chosen];
  const step = () => {
    el.textContent = show[(TT.rand(show.length) + k++) % show.length];
    if(S.sound) CT.beep(500 + k * 18, .04, .07, 0, 'triangle');
    if(k >= steps) return setTimeout(done, 160);
    t = 30 + k * k * 0.35; setTimeout(step, t);
  };
  step();
}
function sparkle(){
  const st = $('stage'), cols = ['#FFC845', '#FF6B5B', '#2BB673', '#36A9F5', '#8E7CF0'];
  for(let i = 0; i < 26; i++){ const s = document.createElement('i'); s.className = 'spark'; s.style.setProperty('--x', (TT.rand(200) - 100) + 'px'); s.style.setProperty('--y', (TT.rand(160) - 120) + 'px'); s.style.background = cols[i % 5]; st.appendChild(s); setTimeout(() => s.remove(), 900); }
}

[['npNoRepeat', 'noRepeat'], ['npSound', 'sound'], ['npFast', 'fast']].forEach(([id, k]) => { $(id).checked = S[k]; $(id).addEventListener('change', () => { S[k] = $(id).checked; CT.save('picker', S); status(); }); });
$('npPick').addEventListener('click', pick);
$('npReset').addEventListener('click', () => { S.used[CLS.id()] = []; CT.save('picker', S); $('npName').textContent = 'Ready?'; $('npName').classList.remove('chosen'); status(); });
CLS.onChange(status);
CT.fullscreen($('fsBtn'), $('stage'));
CT.keys({ Space: pick, f: () => $('fsBtn').click() });
status();
})();
