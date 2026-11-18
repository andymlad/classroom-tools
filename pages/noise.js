/* Classroom noise meter: microphone volume only (never recorded), gauge + faces, too-loud alarm */
(function(){
const S = CT.load('noise', { sens: 5, limit: 75, alarm: 'off', style: 'both' });
let ctx = null, stream = null, an = null, buf = null, raf = 0, level = 0, loudSince = 0, lastAlarm = 0, loudCount = 0, wasLoud = false;
const R = 120, CX = 150, CY = 150;
const pt = v => { const a = Math.PI * (1 - v / 100); return [CX + R * Math.cos(a), CY - R * Math.sin(a)]; };
const arc = (from, to) => { const [x1, y1] = pt(from), [x2, y2] = pt(to); return `M${x1.toFixed(1)} ${y1.toFixed(1)} A${R} ${R} 0 0 1 ${x2.toFixed(1)} ${y2.toFixed(1)}`; };
const amber = () => Math.max(10, S.limit - 20);

function zones(){
  $('nmArcG').setAttribute('d', arc(0, amber())); $('nmArcA').setAttribute('d', arc(amber(), S.limit)); $('nmArcR').setAttribute('d', arc(S.limit, 100));
  const st = $('stage'); st.dataset.style = S.style;
}
function show(v){
  $('nmNeedle').setAttribute('transform', `rotate(${(v / 100 * 180 - 90).toFixed(1)} ${CX} ${CY})`);
  $('nmLevel').style.width = v + '%';
  const z = v >= S.limit ? 'red' : v >= amber() ? 'amber' : 'green';
  const st = $('stage'); st.dataset.zone = z;
  $('nmFace').textContent = z === 'red' ? '😣' : z === 'amber' ? '😐' : '😊';
  $('nmLabel').textContent = z === 'red' ? 'Too loud!' : z === 'amber' ? 'Getting loud…' : 'Nice and quiet';
  $('nmLevel').style.background = z === 'red' ? 'var(--t-end)' : z === 'amber' ? 'var(--t-warn)' : 'var(--leaf)';
}

function loop(){
  an.getFloatTimeDomainData(buf);
  let sum = 0; for(let i = 0; i < buf.length; i++) sum += buf[i] * buf[i];
  const rms = Math.sqrt(sum / buf.length), db = 20 * Math.log10(rms + 1e-8);      // about -100 (silent) to 0 (very loud)
  // sensitivity 1..10 moves the range: higher = reacts to quieter sounds
  const floor = -78 + (S.sens - 5) * -3.5, span = 52;
  const target = Math.max(0, Math.min(100, (db - floor) / span * 100));
  level += (target - level) * (target > level ? .35 : .08);                        // rise fast, fall gently
  show(level);
  const now = performance.now();
  if(level >= S.limit){
    if(!loudSince) loudSince = now;
    if(!wasLoud && now - loudSince > 1500){ wasLoud = true; loudCount++; $('nmCount').textContent = `Too loud ${loudCount} time${loudCount === 1 ? '' : 's'} this session`; }
    if(S.alarm !== 'off' && now - loudSince > 2000 && now - lastAlarm > 6000){ lastAlarm = now; CT.play(S.alarm === 'bell' ? 'warn' : 'soft'); }
  } else if(level < amber()){ loudSince = 0; wasLoud = false; }
  raf = requestAnimationFrame(loop);
}

async function start(){
  try {
    stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
  } catch(e) {
    $('nmLabel').textContent = '🎙️ Microphone blocked – allow it in your browser’s address bar, then try again'; return;
  }
  CT.unlock(); ctx = actx || new (window.AudioContext || window.webkitAudioContext)(); if(ctx.state === 'suspended') await ctx.resume();
  const src = ctx.createMediaStreamSource(stream);
  an = ctx.createAnalyser(); an.fftSize = 2048; buf = new Float32Array(an.fftSize); src.connect(an);
  $('nmStart').textContent = '⏹ Stop'; $('nmStart').classList.remove('go'); $('nmStart').classList.add('dark');
  CT.awake(true); CT.track('noise-meter'); loudCount = 0; $('nmCount').textContent = '';
  loop();
}
function stop(){
  cancelAnimationFrame(raf); raf = 0;
  if(stream) stream.getTracks().forEach(t => t.stop()); stream = null;
  level = 0; show(0); delete $('stage').dataset.zone;
  $('nmFace').textContent = '🎙️'; $('nmLabel').textContent = 'Press Start to listen';
  $('nmStart').textContent = '🎙️ Start'; $('nmStart').classList.add('go'); $('nmStart').classList.remove('dark');
  CT.awake(false);
}
$('nmStart').addEventListener('click', () => stream ? stop() : start());
[['nmSens', 'sens', true], ['nmLimit', 'limit', true], ['nmAlarm', 'alarm'], ['nmStyle', 'style']].forEach(([id, k, num]) => {
  $(id).value = S[k];
  $(id).addEventListener('input', () => { S[k] = num ? +$(id).value : $(id).value; CT.save('noise', S); zones(); if(!stream) show(0); });
});
if(!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia){ $('nmLabel').textContent = 'Sorry – this browser can’t use the microphone'; $('nmStart').disabled = true; }
CT.fullscreen($('fsBtn'), $('stage'));
CT.keys({ f: () => $('fsBtn').click(), Space: () => $('nmStart').click() });
zones(); show(0); delete $('stage').dataset.zone; $('nmFace').textContent = '🎙️'; $('nmLabel').textContent = 'Press Start to listen';
})();
