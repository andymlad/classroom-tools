/* Saved class lists, shared by the name picker and group generator (kept on this device only) */
const CLS = (function(){
  const D = CT.load('classes', { lists: [{ id: 'c1', name: 'My class', names: '' }], cur: 'c1' });
  if(!D.lists.length) D.lists.push({ id: 'c1', name: 'My class', names: '' });
  if(!D.lists.some(l => l.id === D.cur)) D.cur = D.lists[0].id;
  const subs = [];
  const save = () => CT.save('classes', D);
  const cur = () => D.lists.find(l => l.id === D.cur);
  // "# Name" = away today: kept in the list but left out
  const names = () => cur().names.split(/\r?\n/).map(s => s.trim()).filter(s => s && !s.startsWith('#'));
  const changed = () => subs.forEach(f => f());

  function fill(){
    $('clSel').innerHTML = D.lists.map(l => `<option value="${l.id}">${TT_esc(l.name)}</option>`).join('');
    $('clSel').value = D.cur; $('clNames').value = cur().names; count();
    $('clDel').disabled = D.lists.length < 2;
  }
  function count(){
    const all = cur().names.split(/\r?\n/).map(s => s.trim()).filter(Boolean), away = all.filter(s => s.startsWith('#')).length;
    $('clCount').textContent = `${all.length - away} name${all.length - away === 1 ? '' : 's'}` + (away ? ` · ${away} away (#)` : '');
  }
  const TT_esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  $('clSel').addEventListener('change', () => { D.cur = $('clSel').value; save(); fill(); changed(); });
  $('clNames').addEventListener('input', () => { cur().names = $('clNames').value; save(); count(); changed(); });
  // New / rename use a small inline box (pop-up prompts are blocked in some browsers)
  let formMode = null;
  const openForm = (mode, val) => { formMode = mode; $('clForm').hidden = false; $('clFormIn').value = val; $('clFormIn').placeholder = mode === 'new' ? 'Name of the new class, e.g. 4B' : 'New name'; $('clFormIn').focus(); $('clFormIn').select(); };
  $('clNew').addEventListener('click', () => openForm('new', 'Class ' + (D.lists.length + 1)));
  $('clRen').addEventListener('click', () => openForm('ren', cur().name));
  $('clFormX').addEventListener('click', () => { $('clForm').hidden = true; });
  $('clForm').addEventListener('submit', e => {
    e.preventDefault(); const n = $('clFormIn').value.trim().slice(0, 40); $('clForm').hidden = true; if(!n) return;
    if(formMode === 'new'){ const id = 'c' + Date.now().toString(36); D.lists.push({ id, name: n, names: '' }); D.cur = id; save(); fill(); changed(); $('clNames').focus(); }
    else { cur().name = n; save(); fill(); }
  });
  const del = $('clDel');
  del.addEventListener('click', () => {
    if(D.lists.length < 2) return;
    if(!del.classList.contains('sure')){ del.classList.add('sure'); del.textContent = 'Delete ' + cur().name + '?'; setTimeout(() => { del.classList.remove('sure'); del.textContent = '🗑 Delete'; }, 4000); return; }
    D.lists = D.lists.filter(l => l.id !== D.cur); D.cur = D.lists[0].id; del.classList.remove('sure'); del.textContent = '🗑 Delete'; save(); fill(); changed();
  });
  $('clShuffle').addEventListener('click', () => {
    cur().names = cur().names.split(/\r?\n/).map(s => s.trim()).filter(Boolean).sort((a, b) => a.replace(/^#/, '').localeCompare(b.replace(/^#/, ''))).join('\n'); save(); fill(); changed();
  });
  fill();
  return { names, cur, onChange: f => subs.push(f), id: () => D.cur };
})();
