/* Interactive hundred square: tap to colour, patterns (multiples, odd/even, primes, squares), hide-and-reveal */
(function(){
const S = CT.load('hsq', { start: 1, colour: 0, marks: {}, hidden: {} });
const PAL = ['#FFC845', '#FF8A7F', '#7CD3A4', '#7DBDF5', '#B9A9F7'];
const isPrime = n => { if(n < 2) return false; for(let d = 2; d * d <= n; d++) if(n % d === 0) return false; return true; };
const save = () => CT.save('hsq', S);
let hideMode = false;

function draw(){
  const nums = Array.from({ length: 100 }, (_, i) => i + S.start);
  $('hsGrid').innerHTML = nums.map(n => {
    const c = S.marks[n], h = S.hidden[n];
    return `<button type="button" class="hs-cell${h ? ' hid' : ''}" data-n="${n}" style="${c != null ? `background:${PAL[c]}` : ''}">${h ? '?' : n}</button>`;
  }).join('');
  $('hsGrid').querySelectorAll('.hs-cell').forEach(b => b.addEventListener('click', () => tap(+b.dataset.n)));
  $('hsPal').innerHTML = PAL.map((p, i) => `<button type="button" class="${S.colour === i ? 'on' : ''}" style="background:${p}" data-c="${i}" aria-label="Colour ${i + 1}"></button>`).join('');
  $('hsPal').querySelectorAll('button').forEach(b => b.addEventListener('click', () => { S.colour = +b.dataset.c; save(); draw(); }));
  $('hsHideMode').classList.toggle('on', hideMode);
}
function tap(n){
  if(hideMode){ S.hidden[n] ? delete S.hidden[n] : S.hidden[n] = 1; }
  else if(S.hidden[n]) delete S.hidden[n];                                   // tapping a hidden number reveals it
  else S.marks[n] === S.colour ? delete S.marks[n] : S.marks[n] = S.colour;
  save(); draw();
}
function pattern(test){
  for(let n = S.start; n < S.start + 100; n++) if(test(n)) S.marks[n] = S.colour;
  save(); draw(); CT.track('hundred-pattern');
}
$('hsMult').addEventListener('change', () => { const k = +$('hsMult').value; if(k) pattern(n => n > 0 && n % k === 0); $('hsMult').value = ''; });
$('hsOdd').addEventListener('click', () => pattern(n => n % 2 === 1));
$('hsEven').addEventListener('click', () => pattern(n => n % 2 === 0));
$('hsPrime').addEventListener('click', () => pattern(isPrime));
$('hsSquare').addEventListener('click', () => pattern(n => Number.isInteger(Math.sqrt(n)) && n > 0));
$('hsClear').addEventListener('click', () => { S.marks = {}; S.hidden = {}; save(); draw(); });
$('hsHideRand').addEventListener('click', () => {
  S.hidden = {}; const nums = TT.shuffle(Array.from({ length: 100 }, (_, i) => i + S.start)).slice(0, 15);
  nums.forEach(n => S.hidden[n] = 1); save(); draw(); CT.track('hundred-hide');
});
$('hsHideMode').addEventListener('click', () => { hideMode = !hideMode; draw(); });
$('hsStart').value = S.start; $('hsStart').addEventListener('change', () => { S.start = +$('hsStart').value; S.marks = {}; S.hidden = {}; save(); draw(); });
CT.fullscreen($('fsBtn'), $('stage'));
CT.keys({ f: () => $('fsBtn').click() });
draw();
})();
