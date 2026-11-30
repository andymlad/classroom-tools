/* Back up / restore everything this site keeps on the device (class lists, seating plans, jobs, scores…).
   Any page can add buttons:  data-backup="export" | "import" | "wipe"  and a  data-backup-msg  element for messages. */
const BK = (function(){
  const PREFIX = 'ct-', APP = 'classroom-tools';
  const NAMES = { classes: 'Class lists', picker: 'Name picker', seating: 'Seating plans', jobs: 'Classroom jobs', score: 'Scoreboard',
    tttest: 'Times tables test settings', ttmiss: 'Times tables – tricky facts', ttbest: 'Times tables – best scores', tclock: 'Teaching clock',
    hsq: 'Hundred square', nline: 'Number line', dice: 'Dice and spinner', wboard: 'Whiteboard drawing', phonics: 'Phonics settings',
    groups: 'Group generator', noise: 'Noise meter settings', fund: 'Fundraising thermometer', ttprint: 'Printable tables settings' };
  const keys = () => { const out = []; try { for(let i = 0; i < localStorage.length; i++){ const k = localStorage.key(i); if(k && k.startsWith(PREFIX)) out.push(k); } } catch(e) {} return out.sort(); };
  const label = k => NAMES[k.slice(PREFIX.length)] || k.slice(PREFIX.length);
  const today = () => new Date().toISOString().slice(0, 10);
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const msgs = () => document.querySelectorAll('[data-backup-msg]');
  function say(html, kind){ msgs().forEach(m => { m.innerHTML = html; m.className = 'bk-msg ' + (kind || ''); m.hidden = !html; }); }

  function exportAll(){
    const data = {}; keys().forEach(k => { data[k.slice(PREFIX.length)] = localStorage.getItem(k); });
    if(!Object.keys(data).length){ say('Nothing saved on this device yet.', 'no'); return; }
    const blob = new Blob([JSON.stringify({ app: APP, version: 1, saved: new Date().toISOString(), data }, null, 1)], { type: 'application/json' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `classroom-tools-backup-${today()}.json`;
    document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
    say(`✅ Backup saved to your downloads – <b>${a.download}</b>. Open it on another computer with <b>Restore</b>.`, 'ok');
    if(window.CT && CT.track) CT.track('backup-export');
  }

  let pending = null;
  function readFile(file){
    if(!file) return;
    if(file.size > 8e6){ say('That file is too big to be a Classroom Tools backup.', 'no'); return; }
    const r = new FileReader();
    r.onload = () => {
      let j; try { j = JSON.parse(r.result); } catch(e) { j = null; }
      if(!j || j.app !== APP || !j.data || typeof j.data !== 'object'){ say('That isn’t a Classroom Tools backup file.', 'no'); return; }
      const items = Object.keys(j.data).filter(k => /^[a-z0-9_-]{1,30}$/i.test(k) && typeof j.data[k] === 'string');
      if(!items.length){ say('That backup is empty.', 'no'); return; }
      pending = { items, data: j.data };
      const when = j.saved ? new Date(j.saved).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }) : '';
      say(`Restore this backup${when ? ' from <b>' + esc(when) + '</b>' : ''}? It has: ${items.map(k => esc(NAMES[k] || k)).join(', ')}.<br>Anything with the same name on this device will be replaced.
        <span class="bk-btns"><button type="button" class="small-btn go" data-bk-yes>Yes, restore</button><button type="button" class="small-btn" data-bk-no>Cancel</button></span>`, 'ask');
    };
    r.readAsText(file);
  }
  function restore(){
    if(!pending) return;
    try { pending.items.forEach(k => localStorage.setItem(PREFIX + k, pending.data[k])); }
    catch(e) { say('Sorry – this browser wouldn’t let us save the backup (it may be full or in private mode).', 'no'); return; }
    if(window.CT && CT.track) CT.track('backup-import');
    say('✅ Restored. Reloading…', 'ok'); pending = null; setTimeout(() => location.reload(), 700);
  }
  let wipeArmed = null;
  function wipe(btn){
    if(btn.dataset.sure !== '1'){ btn.dataset.sure = '1'; btn.dataset.txt = btn.textContent; btn.textContent = 'Tap again to delete everything'; btn.classList.add('sure');
      clearTimeout(wipeArmed); wipeArmed = setTimeout(() => { btn.dataset.sure = ''; btn.textContent = btn.dataset.txt; btn.classList.remove('sure'); }, 4000); return; }
    keys().forEach(k => { try { localStorage.removeItem(k); } catch(e) {} });
    btn.dataset.sure = ''; btn.textContent = btn.dataset.txt; btn.classList.remove('sure');
    say('🗑 Everything saved by Classroom Tools on this device has been deleted.', 'ok'); list();
  }
  // Optional list of what's saved (privacy page)
  function list(){
    const box = document.querySelector('[data-backup-list]'); if(!box) return;
    const ks = keys();
    box.innerHTML = ks.length ? '<ul>' + ks.map(k => `<li><b>${esc(label(k))}</b> <span>${Math.max(1, Math.round((localStorage.getItem(k) || '').length / 1024))} KB</span></li>`).join('') + '</ul>'
      : '<p>Nothing is saved on this device at the moment.</p>';
  }

  // one hidden file picker for the whole page
  const input = document.createElement('input'); input.type = 'file'; input.accept = '.json,application/json'; input.hidden = true;
  input.addEventListener('change', () => { readFile(input.files[0]); input.value = ''; });
  document.body.appendChild(input);
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-backup],[data-bk-yes],[data-bk-no]'); if(!b) return;
    if(b.hasAttribute('data-bk-yes')) return restore();
    if(b.hasAttribute('data-bk-no')){ pending = null; return say(''); }
    const a = b.dataset.backup;
    if(a === 'export') exportAll(); else if(a === 'import'){ say(''); input.click(); } else if(a === 'wipe') wipe(b);
  });
  list();
  return { exportAll, readFile, keys };
})();
