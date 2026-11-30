/* Random group generator: by number of groups or by group size, shared out evenly, colourful cards */
(function(){
const S = CT.load('groups', { mode: 'n', num: 4, names: 'num', last: null });
const COLS = [['Red', '#FF5A4E'], ['Blue', '#36A9F5'], ['Green', '#2BB673'], ['Yellow', '#F5B800'], ['Purple', '#8E7CF0'], ['Orange', '#FF9C33'], ['Pink', '#FF6FA8'], ['Teal', '#16A3A3'],
  ['Lime', '#8CC63F'], ['Navy', '#2F4FA6'], ['Brown', '#B07A4E'], ['Grey', '#7D8B91']];
const ANI = ['🦊 Foxes', '🐼 Pandas', '🦁 Lions', '🐬 Dolphins', '🦉 Owls', '🐢 Turtles', '🐝 Bees', '🦒 Giraffes', '🐧 Penguins', '🐯 Tigers', '🦋 Butterflies', '🐨 Koalas'];
const PLAN = ['☿️ Mercury', '♀️ Venus', '🌍 Earth', '🔴 Mars', '🪐 Jupiter', '🪐 Saturn', '🔵 Uranus', '🔷 Neptune', '🌑 Pluto', '☀️ Sun', '🌙 Moon', '☄️ Comet'];
let groups = null;

function label(i){
  const k = i % 12, extra = i >= 12 ? ' ' + (Math.floor(i / 12) + 1) : '';
  if(S.names === 'col') return COLS[k][0] + extra;
  if(S.names === 'ani') return ANI[k] + extra;
  if(S.names === 'planet') return PLAN[k] + extra;
  return 'Group ' + (i + 1);
}
function syncOpts(){
  $('ggMode').value = S.mode; $('ggNum').value = S.num; $('ggNames').value = S.names;
  $('ggNumLbl').firstChild.textContent = S.mode === 'n' ? 'How many groups' : 'People in each group';
}
function make(){
  const all = CLS.names();
  if(all.length < 2){ $('ggOut').innerHTML = '<p class="lbl">Add at least two names to make groups.</p>'; return; }
  const shuffled = TT.shuffle(all.slice());
  let n = S.mode === 'n' ? S.num : Math.ceil(all.length / Math.max(1, S.num));
  n = Math.max(1, Math.min(n, all.length));
  groups = Array.from({ length: n }, () => []);
  shuffled.forEach((name, i) => groups[i % n].push(name));       // sizes never differ by more than one
  TT.shuffle(groups);
  draw(); CT.track('groups'); CT.unlock(); CT.beep(660, .1, .12); CT.beep(990, .14, .1, .08);
}
function draw(){
  if(!groups) return;
  $('ggOut').innerHTML = groups.map((g, i) => `<div class="gg-card" style="--c:${COLS[i % 12][1]};--d:${(i * .06).toFixed(2)}s"><h3>${TT.esc(label(i))} <small>${g.length}</small></h3><ul>${g.map(n => `<li>${TT.esc(n)}</li>`).join('')}</ul></div>`).join('');
  $('ggOut').style.setProperty('--cols', Math.min(groups.length, groups.length > 6 ? 4 : 3));
}
function text(){ return groups ? groups.map((g, i) => label(i) + ': ' + g.join(', ')).join('\n') : ''; }

$('ggMode').addEventListener('change', () => { S.mode = $('ggMode').value; S.num = S.mode === 'n' ? 4 : 3; CT.save('groups', S); syncOpts(); });
$('ggNum').addEventListener('change', () => { S.num = Math.max(1, Math.min(30, +$('ggNum').value || 1)); CT.save('groups', S); syncOpts(); });
$('ggNames').addEventListener('change', () => { S.names = $('ggNames').value; CT.save('groups', S); draw(); });
$('ggGo').addEventListener('click', make);
$('ggCopy').addEventListener('click', async () => {
  if(!groups) return;
  try { await navigator.clipboard.writeText(text()); $('ggCopy').textContent = '✓ Copied'; } catch(e) { $('ggCopy').textContent = 'Copy failed'; }
  setTimeout(() => $('ggCopy').textContent = '📋 Copy', 2000);
});
$('ggPrint').addEventListener('click', () => { if(groups) window.print(); });
CT.fullscreen($('fsBtn'), $('stage'));
CT.keys({ f: () => $('fsBtn').click(), Space: make });
syncOpts();
})();
