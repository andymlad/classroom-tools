/* Team scoreboard / house points: 2–8 teams, tap to score, undo, two-tap reset, saved on this device */
(function(){
const COLS = ['#FF5A4E', '#36A9F5', '#2BB673', '#F5B800', '#8E7CF0', '#FF9C33', '#FF6FA8', '#16A3A3'];
const PRESETS = { teams: ['Red', 'Blue', 'Green', 'Yellow', 'Purple', 'Orange', 'Pink', 'Teal'], houses: ['Oak', 'Ash', 'Elm', 'Beech', 'Willow', 'Birch', 'Rowan', 'Hazel'] };
const S = CT.load('score', { teams: PRESETS.teams.slice(0, 4).map((n, i) => ({ name: n, score: 0, col: COLS[i] })), step: 1, sound: true });
let undo = [];
const save = () => CT.save('score', S);

function draw(){
  const max = Math.max(...S.teams.map(t => t.score)), lead = S.teams.filter(t => t.score === max).length === 1 && max > 0;
  $('sbBoard').style.setProperty('--n', S.teams.length);
  $('sbBoard').innerHTML = S.teams.map((t, i) => `<div class="sb-team${lead && t.score === max ? ' lead' : ''}" style="--c:${t.col}">
    <input class="sb-name" data-i="${i}" value="${TT.esc(t.name)}" maxlength="18" aria-label="Team name">
    <button type="button" class="sb-score" data-i="${i}" data-d="1" aria-label="Add point to ${TT.esc(t.name)}">${t.score}</button>
    <div class="sb-btns"><button type="button" data-i="${i}" data-d="-1" aria-label="Take a point away">−</button><button type="button" data-i="${i}" data-d="${S.step}" class="plus">+${S.step}</button></div></div>`).join('');
  $('sbBoard').querySelectorAll('[data-d]').forEach(b => b.addEventListener('click', () => add(+b.dataset.i, +b.dataset.d)));
  $('sbBoard').querySelectorAll('.sb-name').forEach(inp => inp.addEventListener('change', () => { S.teams[+inp.dataset.i].name = inp.value.trim() || 'Team'; save(); }));
  $('sbCount').value = S.teams.length; $('sbUndo').disabled = !undo.length;
}
function add(i, d){
  const t = S.teams[i]; if(t.score + d < 0) return;
  undo.push([i, d]); if(undo.length > 50) undo.shift();
  t.score += d; save(); draw();
  const el = $('sbBoard').querySelectorAll('.sb-score')[i]; el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump');
  if(S.sound){ CT.unlock(); d > 0 ? CT.beep(880 + Math.min(t.score, 20) * 20, .12, .16) : CT.beep(300, .15, .12); }
  CT.track('scoreboard');
}
$('sbUndo').addEventListener('click', () => { const u = undo.pop(); if(!u) return; S.teams[u[0]].score -= u[1]; save(); draw(); });
const rs = $('sbReset');
rs.addEventListener('click', () => {
  if(!rs.classList.contains('sure')){ rs.classList.add('sure'); rs.textContent = 'Reset all scores?'; setTimeout(() => { rs.classList.remove('sure'); rs.textContent = '↺ Reset scores'; }, 4000); return; }
  S.teams.forEach(t => t.score = 0); undo = []; rs.classList.remove('sure'); rs.textContent = '↺ Reset scores'; save(); draw();
});
$('sbCount').addEventListener('change', () => {
  const n = Math.max(2, Math.min(8, +$('sbCount').value));
  while(S.teams.length < n){ const i = S.teams.length; S.teams.push({ name: PRESETS.teams[i], score: 0, col: COLS[i] }); }
  S.teams.length = n; save(); draw();
});
$('sbStep').value = S.step; $('sbStep').addEventListener('change', () => { S.step = +$('sbStep').value; save(); draw(); });
$('sbSound').checked = S.sound; $('sbSound').addEventListener('change', () => { S.sound = $('sbSound').checked; save(); });
document.querySelectorAll('[data-preset]').forEach(b => b.addEventListener('click', () => { const names = PRESETS[b.dataset.preset]; S.teams.forEach((t, i) => t.name = names[i]); save(); draw(); }));
CT.fullscreen($('fsBtn'), $('stage'));
CT.keys({ f: () => $('fsBtn').click(), ...Object.fromEntries([1, 2, 3, 4, 5, 6, 7, 8].map(n => [String(n), () => S.teams[n - 1] && add(n - 1, S.step)])) });
draw();
})();
