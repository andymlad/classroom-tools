/* Phonics flashcards (sounds, tricky words, real and alien words) and a word builder with sound buttons.
   Phases follow the familiar Letters and Sounds order used in many UK schools. */
(function(){
  const P = {
    2: { sounds: 's sun|a ant|t tap|p pig|i ink|n net|m map|d dog|g gap|o on|c cat|k kit|ck duck|e egg|u up|r red|h hat|b bat|f fan|ff off|l leg|ll bell|ss kiss',
         tricky: 'the to I no go into',
         real: 'sat pat tap pin tin man dig dog cat kit kick peck sock rug red hug bag fan doll hill mess puff sun net mud',
         alien: 'tep sab pim dop gat nid mog kep rud hib fod lun bup tus' },
    3: { sounds: 'j jam|v van|w web|x box|y yes|z zip|zz buzz|qu quick|ch chip|sh shop|th thin|ng ring|ai rain|ee feet|igh night|oa boat|oo moon|oo book|ar farm|or fork|ur hurt|ow cow|oi coin|ear hear|air fair|ure sure|er letter',
         tricky: 'he she we me be was you they all are my her',
         real: 'jam van wet box yes zip buzz quiz chip shop thin ring rain feet night boat moon book farm fork hurt cow coin hear fair letter',
         alien: 'jox vang wem yoth quab chim shup thep roing ait deek figh voap joob narp forb murt zear' },
    4: { sounds: '', tricky: 'said have like so do some come were there little one when out what',
         real: 'frog stop jump milk tent crab drink spend plan black hand lost swim trip sniff chest shrimp',
         alien: 'blint strom glemp frap snib prult clom twesp' },
    5: { sounds: 'ay day|ou cloud|ie tie|ea eat|oy toy|ir girl|ue blue|aw saw|wh when|ph phone|ew new|oe toe|au haul|ey money|a-e make|e-e these|i-e like|o-e home|u-e cube',
         tricky: 'oh their people Mr Mrs looked called asked could',
         real: 'day play cloud out pie tie eat sea toy boy girl bird blue true saw paw when phone new few toe snake these kite home cube',
         alien: 'blay poud zie meap groy chirt splue cawp whob phen snew proe jaud brey dake zede mipe glone smube' }
  };
  const SPLIT = /([aeiou])([^aeiou])e$/;          // words with a split digraph (make, these…)
  const S = CT.load('phonics', { tab: 'cards', phases: [2], set: 'sounds', shuffle: true, example: true, auto: 0, buttons: true, word: [] });
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const save = () => CT.save('phonics', S);
  const sounds = phs => phs.flatMap(ph => P[ph].sounds ? P[ph].sounds.split('|').map(s => { const [g, w] = s.split(' '); return { g, w, ph }; }) : []);
  const words = (phs, set) => phs.flatMap(ph => P[ph][set] ? P[ph][set].split(' ').map(w => ({ g: w, ph })) : []);

  // ---------- speech (for whole words – single sounds are better said by the teacher) ----------
  let voice = null;
  const pickVoice = () => { const v = speechSynthesis.getVoices(); voice = v.find(x => /en-GB/i.test(x.lang)) || v.find(x => /^en/i.test(x.lang)) || null; };
  if('speechSynthesis' in window){ pickVoice(); speechSynthesis.onvoiceschanged = pickVoice; }
  function speak(t){
    if(!('speechSynthesis' in window) || !t) return;
    speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(t); u.lang = 'en-GB'; u.rate = .8; if(voice) u.voice = voice; speechSynthesis.speak(u);
  }

  // ---------- shared phase chips ----------
  function phaseChips(){
    $('phPhases').innerHTML = [2, 3, 4, 5].map(n => `<button type="button" data-ph="${n}" class="${S.phases.includes(n) ? 'on' : ''}">Phase ${n}</button>`).join('');
  }
  $('phPhases').addEventListener('click', e => {
    const b = e.target.closest('[data-ph]'); if(!b) return; const n = +b.dataset.ph;
    S.phases = S.phases.includes(n) ? S.phases.filter(x => x !== n) : [...S.phases, n].sort();
    if(!S.phases.length) S.phases = [n];
    save(); phaseChips(); deal(); tiles();
  });

  // ---------- flashcards ----------
  let deck = [], i = 0, autoT = null;
  function deal(){
    deck = S.set === 'sounds' ? sounds(S.phases) : words(S.phases, S.set);
    if(S.shuffle) deck = TT.shuffle(deck);
    i = 0; card();
  }
  function card(){
    const c = deck[i], box = $('phCard');
    document.querySelectorAll('#phSets [data-set]').forEach(b => b.classList.toggle('on', b.dataset.set === S.set));
    $('phExampleL').hidden = S.set !== 'sounds';
    if(!c){
      box.innerHTML = `<div class="ph-empty">${S.set === 'sounds' && S.phases.join() === '4' ? 'Phase 4 has no new sounds – it’s about blending longer words. Try <b>Real words</b> or <b>Alien words</b>.' : 'Nothing here – pick another phase.'}</div>`;
      $('phCount').textContent = ''; $('phSay').hidden = true; return;
    }
    const alien = S.set === 'alien', long = c.g.length > 4;
    box.className = 'ph-card' + (alien ? ' alien' : '') + (long ? ' long' : '');
    box.innerHTML = (alien ? '<span class="ph-badge">👽 alien word</span>' : '') +
      `<span class="ph-g">${esc(c.g)}</span>` + (S.set === 'sounds' && S.example && c.w ? `<span class="ph-w">${esc(c.w)}</span>` : '') + `<span class="ph-ph">Phase ${c.ph}</span>`;
    box.classList.remove('flip'); void box.offsetWidth; box.classList.add('flip');
    $('phCount').textContent = `${i + 1} of ${deck.length}`;
    $('phSay').hidden = !(S.set === 'tricky' || S.set === 'real');
  }
  const step = d => { if(!deck.length) return; i = (i + d + deck.length) % deck.length; if(d > 0 && i === 0 && S.shuffle) deal(); else card(); CT.track('phonics-card'); };
  function auto(){ clearInterval(autoT); if(S.auto) autoT = setInterval(() => step(1), S.auto * 1000); }
  $('phSets').addEventListener('click', e => { const b = e.target.closest('[data-set]'); if(b){ S.set = b.dataset.set; save(); deal(); } });
  $('phPrev').addEventListener('click', () => { step(-1); auto(); });
  $('phNext').addEventListener('click', () => { step(1); auto(); });
  $('phCard').addEventListener('click', () => { step(1); auto(); });
  $('phSay').addEventListener('click', e => { e.stopPropagation(); deck[i] && speak(deck[i].g); });
  $('phShuffle').checked = S.shuffle; $('phShuffle').addEventListener('change', () => { S.shuffle = $('phShuffle').checked; save(); deal(); });
  $('phExample').checked = S.example; $('phExample').addEventListener('change', () => { S.example = $('phExample').checked; save(); card(); });
  $('phAuto').value = String(S.auto); $('phAuto').addEventListener('change', () => { S.auto = +$('phAuto').value; save(); auto(); });

  // ---------- word builder ----------
  const builderSet = () => { const seen = new Set(); return sounds(S.phases.length ? [2, 3, 5].filter(p => p <= Math.max(...S.phases)) : [2]).filter(s => !s.g.includes('-') && !seen.has(s.g) && seen.add(s.g)); };
  function parse(word){                                   // split a word into the graphemes children know (longest first)
    const gs = builderSet().map(s => s.g).sort((a, b) => b.length - a.length), out = []; let k = 0;
    while(k < word.length){ const g = gs.find(x => word.startsWith(x, k)) || word[k]; out.push(g); k += g.length; }
    return out;
  }
  function tiles(){
    const set = builderSet(), single = set.filter(s => s.g.length === 1), multi = set.filter(s => s.g.length > 1);
    const vowel = g => /^[aeiou]/.test(g) && !['qu'].includes(g);
    const t = s => `<button type="button" class="pb-t${vowel(s.g) ? ' v' : ''}" data-g="${esc(s.g)}">${esc(s.g)}</button>`;
    $('pbTiles').innerHTML = `<div class="pb-row">${single.map(t).join('')}</div>` + (multi.length ? `<div class="pb-row multi">${multi.map(t).join('')}</div>` : '');
  }
  function word(){
    $('pbWord').classList.toggle('btns', S.buttons);
    $('pbWord').innerHTML = S.word.length ? S.word.map((g, k) => `<span class="pb-g${g.length > 1 ? ' di' : ''}" data-k="${k}">${esc(g)}</span>`).join('') : '<span class="pb-hint">Tap the sounds to build a word</span>';
  }
  $('pbTiles').addEventListener('click', e => { const b = e.target.closest('[data-g]'); if(!b || S.word.length >= 10) return; S.word.push(b.dataset.g); save(); word(); });
  $('pbWord').addEventListener('click', e => { const g = e.target.closest('[data-k]'); if(g){ S.word.splice(+g.dataset.k, 1); save(); word(); } });
  $('pbBack').addEventListener('click', () => { S.word.pop(); save(); word(); });
  $('pbClear').addEventListener('click', () => { S.word = []; save(); word(); });
  $('pbSay').addEventListener('click', () => speak(S.word.join('')));
  $('pbRand').addEventListener('click', () => {
    const ok = words(S.phases, 'real').map(w => w.g).filter(w => !SPLIT.test(w)); if(!ok.length) return;   // split digraphs can't be built from tiles
    S.word = parse(TT.shuffle(ok)[0]); save(); word(); CT.track('phonics-random-word');
  });
  $('pbButtons').checked = S.buttons; $('pbButtons').addEventListener('change', () => { S.buttons = $('pbButtons').checked; save(); word(); });

  // ---------- tabs, full screen, keys ----------
  function tab(){
    document.querySelectorAll('#phTabs [data-t]').forEach(b => b.classList.toggle('on', b.dataset.t === S.tab));
    $('phCards').hidden = S.tab !== 'cards'; $('phBuild').hidden = S.tab !== 'build';
    $('phCardOpts').hidden = S.tab !== 'cards';
    if(S.tab !== 'cards') clearInterval(autoT); else auto();
  }
  $('phTabs').addEventListener('click', e => { const b = e.target.closest('[data-t]'); if(b){ S.tab = b.dataset.t; save(); tab(); } });
  CT.fullscreen($('fsBtn'), $('stage'));
  CT.keys({ f: () => $('fsBtn').click(), arrowright: () => S.tab === 'cards' && (step(1), auto()), arrowleft: () => S.tab === 'cards' && (step(-1), auto()),
    Space: () => S.tab === 'cards' ? (step(1), auto()) : null, backspace: () => S.tab === 'build' && $('pbBack').click() });
  phaseChips(); deal(); tiles(); word(); tab();
  window.PHONICS = { P, parse };
})();
