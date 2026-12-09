import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm';
import { SUPABASE_URL, SUPABASE_KEY } from './config.js';

const $ = id => document.getElementById(id);
const show = id => ['loading', 'setup', 'auth', 'app'].forEach(s => $(s).hidden = s !== id);
const n = v => Math.round(v).toLocaleString('en-US');
const n1 = v => (Math.round(v * 10) / 10).toLocaleString('en-US');
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pad = x => String(x).padStart(2, '0');
const dkey = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
const today = () => dkey(new Date());
const parse = k => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); };
const shift = (k, days) => { const d = parse(k); d.setDate(d.getDate() + days); return dkey(d); };
const hm = t => { const d = new Date(t); return d.getHours() + ':' + pad(d.getMinutes()); };
const uuid = () => crypto.randomUUID ? crypto.randomUUID() : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => { const r = Math.random() * 16 | 0; return (c === 'x' ? r : (r & 3 | 8)).toString(16); });
const LS = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
const SS = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { } };
const DAYS = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
const DAYS_S = ['أحد', 'اثنين', 'ثلاثاء', 'أربعاء', 'خميس', 'جمعة', 'سبت'];

let toastT;
const toast = msg => { const t = $('toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 2200); };

// وجبات الخطة
const PLAN = [
  ['فطور البيض', 360, 31], ['شيكر الشوفان', 450, 33], ['غدا رز + دجاج', 470, 50], ['غدا المطعم المصري', 700, 50],
  ['3 تمرات + قهوة', 80, 1], ['سطلة الدجاج', 520, 50], ['مقلاة الكوسا', 500, 47], ['بول التونة', 480, 33],
  ['خضار + دجاج', 480, 47], ['زبادي يوناني 150 جم', 90, 15], ['سكوب بروتين', 120, 24], ['فشار البيت 30 جم', 110, 3],
  ['بيضة كاملة', 70, 6], ['صدر دجاج 100 جم مطبوخ', 165, 31], ['رز مطبوخ 100 جم', 130, 3], ['بطاطس 100 جم', 85, 2],
  ['موزة', 105, 1], ['ملعقة زيت', 120, 0], ['بيبسي دايت', 0, 0], ['الوجبة الحرة', 900, 35]
];

// ---------- إعداد الاتصال ----------
let url = SUPABASE_URL, key = SUPABASE_KEY;
if (!url || !key) { const c = LS('ft-config', null); if (c) { url = c.url; key = c.key; } }
if (!url || !key) {
  show('setup');
  $('setupF').addEventListener('submit', e => {
    e.preventDefault();
    SS('ft-config', { url: $('sUrl').value.trim().replace(/\/+$/, ''), key: $('sKey').value.trim() });
    location.reload();
  });
  throw new Error('no config');
}
const sb = createClient(url, key, { auth: { persistSession: true, autoRefreshToken: true } });

// ---------- الحالة ----------
let user = null;
let sel = today();
const cache = LS('ft-cache', { entries: {}, weights: {}, quicks: [], goals: { kcal: 2000, protein: 150 } });
let outbox = LS('ft-outbox', []);
let syncing = false, lastErr = null;
const persist = () => { SS('ft-cache', cache); SS('ft-outbox', outbox); };
const goals = () => cache.goals;

// ---------- المزامنة: كل تعديل يدخل طابور ويتحفظ محلياً لين يوصل السيرفر ----------
const queue = op => { outbox.push(op); persist(); renderSync(); flush(); };

async function runOp(op) {
  let r;
  if (op.op === 'upsert') r = await sb.from(op.t).upsert(op.row, op.conflict ? { onConflict: op.conflict } : undefined);
  else if (op.op === 'delete') r = await sb.from(op.t).delete().match(op.match);
  if (r.error) throw r.error;
}

async function flush() {
  if (syncing || !user || !outbox.length) { renderSync(); return; }
  syncing = true; renderSync();
  try {
    while (outbox.length) {
      await runOp(outbox[0]);
      outbox.shift(); persist();
    }
    lastErr = null;
  } catch (e) {
    lastErr = e; console.warn('sync', e);
  }
  syncing = false; renderSync();
}

function renderSync() {
  const s = $('sync');
  if (!outbox.length) { s.textContent = 'محفوظ ✓'; s.classList.remove('pend'); s.title = 'كل شي محفوظ في قاعدة البيانات'; }
  else { s.textContent = syncing ? 'يحفظ…' : `بانتظار الحفظ (${outbox.length})`; s.classList.add('pend'); s.title = lastErr ? String(lastErr.message || lastErr) : ''; }
}

// إعادة تطبيق التعديلات اللي ما وصلت السيرفر بعد فوق بيانات السيرفر
function reapplyOutbox() {
  for (const op of outbox) {
    if (op.t === 'food_entries') {
      if (op.op === 'upsert') { const r = op.row; const a = cache.entries[r.day] ||= []; if (!a.some(x => x.id === r.id)) a.push(r); }
      else for (const d in cache.entries) cache.entries[d] = cache.entries[d].filter(x => x.id !== op.match.id);
    } else if (op.t === 'weights' && op.op === 'upsert') cache.weights[op.row.day] = +op.row.kg;
    else if (op.t === 'quick_meals') {
      if (op.op === 'upsert') { if (!cache.quicks.some(x => x.id === op.row.id)) cache.quicks.push(op.row); }
      else cache.quicks = cache.quicks.filter(x => x.id !== op.match.id);
    } else if (op.t === 'settings') cache.goals = { kcal: op.row.goal_kcal, protein: op.row.goal_protein };
  }
}

async function load(from) {
  from ||= shift(today(), -45);
  const [e, w, q, s] = await Promise.all([
    sb.from('food_entries').select('id,day,name,kcal,protein,created_at').gte('day', from).order('created_at'),
    sb.from('weights').select('day,kg').gte('day', shift(today(), -120)).order('day'),
    sb.from('quick_meals').select('id,name,kcal,protein,created_at').order('created_at'),
    sb.from('settings').select('goal_kcal,goal_protein').maybeSingle()
  ]);
  const err = e.error || w.error || q.error || s.error;
  if (err) throw err;
  for (const d in cache.entries) if (d >= from) delete cache.entries[d];
  for (const r of e.data) (cache.entries[r.day] ||= []).push({ ...r, protein: +r.protein });
  cache.weights = Object.fromEntries(w.data.map(r => [r.day, +r.kg]));
  cache.quicks = q.data.map(r => ({ ...r, protein: +r.protein }));
  if (s.data) cache.goals = { kcal: s.data.goal_kcal, protein: s.data.goal_protein };
  // نخلي الكاش المحلي آخر 90 يوم بس
  const cut = shift(today(), -90);
  for (const d in cache.entries) if (d < cut) delete cache.entries[d];
  reapplyOutbox();
  persist();
}

async function ensureDay(k) {
  if (cache.entries[k] || k > today()) return;
  const r = await sb.from('food_entries').select('id,day,name,kcal,protein,created_at').eq('day', k).order('created_at');
  if (!r.error) { cache.entries[k] = r.data.map(x => ({ ...x, protein: +x.protein })); reapplyOutbox(); render(); }
}

// ---------- الأفعال ----------
function addFood(name, kcal, protein) {
  kcal = Math.max(0, Math.min(9999, Math.round(+kcal || 0)));
  protein = Math.max(0, Math.min(999, Math.round((+protein || 0) * 10) / 10));
  const row = { id: uuid(), user_id: user.id, day: sel, name: name.slice(0, 120), kcal, protein, created_at: new Date().toISOString() };
  (cache.entries[sel] ||= []).push(row);
  queue({ op: 'upsert', t: 'food_entries', row });
  render();
  toast(`انضاف: ${name}`);
}

function delFood(id) {
  const a = cache.entries[sel] || [];
  cache.entries[sel] = a.filter(x => x.id !== id);
  const i = outbox.findIndex(o => o.t === 'food_entries' && o.op === 'upsert' && o.row.id === id);
  if (i >= 0 && !(syncing && i === 0)) { outbox.splice(i, 1); persist(); renderSync(); }
  else queue({ op: 'delete', t: 'food_entries', match: { id } });
  persist(); render();
}

// ---------- الرسم ----------
const R = 84, C = 2 * Math.PI * R;
$('rsvg').innerHTML = `<circle cx="100" cy="100" r="${R}" fill="none" stroke="var(--co2)" stroke-width="16"/><circle id="rArc" cx="100" cy="100" r="${R}" fill="none" stroke="var(--co)" stroke-width="16" stroke-linecap="round" transform="rotate(-90 100 100)" stroke-dasharray="${C}" stroke-dashoffset="${C}" style="transition:stroke-dashoffset .6s"/>`;

const sum = k => (cache.entries[k] || []).reduce((a, i) => ({ k: a.k + i.kcal, p: a.p + i.protein }), { k: 0, p: 0 });

function render() {
  const G = goals(), isToday = sel === today();
  const d = parse(sel);
  $('dateL').textContent = (isToday ? 'اليوم · ' : sel === shift(today(), -1) ? 'أمس · ' : '') + DAYS[d.getDay()] + ' ' + d.getDate() + '/' + (d.getMonth() + 1);
  $('nextD').disabled = isToday; $('nextD').style.opacity = isToday ? .35 : 1;
  $('backT').style.display = isToday ? 'none' : 'block';
  $('logH').textContent = isToday ? 'أكل اليوم' : 'أكل ' + DAYS[d.getDay()];

  const items = cache.entries[sel] || [];
  const { k, p } = sum(sel);
  const left = G.kcal - k;
  $('left').textContent = n(Math.abs(left));
  $('leftL').textContent = left >= 0 ? 'سعرة باقية' : 'سعرة زيادة';
  $('ring').classList.toggle('over', left < 0);
  const arc = $('rArc');
  arc.style.stroke = left < 0 ? 'var(--or)' : 'var(--co)';
  arc.setAttribute('stroke-dashoffset', C * (1 - Math.min(1, k / G.kcal)));
  $('eat').textContent = n(k); $('goalK').textContent = n(G.kcal); $('cnt').textContent = items.length;
  $('pEat').textContent = n(p); $('goalP').textContent = n(G.protein);
  $('pBar').style.width = Math.min(100, p / G.protein * 100) + '%';
  $('pBar').classList.toggle('done', p >= G.protein);
  $('pMsg').textContent = p >= G.protein ? 'وصلت هدف البروتين 💪' : `باقي ${n(G.protein - p)} جم بروتين`;

  const pendIds = new Set(outbox.filter(o => o.op === 'upsert').map(o => o.row.id));
  $('log').innerHTML = items.length ? items.map(i => `<li><span class="tm">${hm(i.created_at)}</span><span>${esc(i.name)}${pendIds.has(i.id) ? ' <span class="pend" title="لسا ما انحفظ">●</span>' : ''}</span><span class="v"><b>${n(i.kcal)}</b> · ${n1(i.protein)} جم</span><button class="x" data-id="${i.id}" aria-label="احذف ${esc(i.name)}">✕</button></li>`).join('')
    : `<li style="display:block" class="mute">${isToday ? 'ما سجلت شي اليوم. ابدأ بفطورك.' : 'ما فيه أكل مسجل هذا اليوم.'}</li>`;

  // الأزرار السريعة
  const plan = PLAN.map((q, i) => `<button data-p="${i}">${esc(q[0])}<small>${q[1]} سعرة · ${q[2]} جم</small></button>`);
  const mine = cache.quicks.map(q => `<button class="mine" data-q="${q.id}">${esc(q.name)}<small>${n(q.kcal)} سعرة · ${n1(q.protein)} جم</small><span class="rm" data-rm="${q.id}">✕</span></button>`);
  $('qa').innerHTML = mine.concat(plan).join('');

  // آخر 7 أيام
  const days = []; for (let i = 6; i >= 0; i--) days.push(shift(today(), -i));
  const logged = days.filter(x => (cache.entries[x] || []).length);
  const av = logged.length ? logged.reduce((a, x) => { const s = sum(x); return { k: a.k + s.k, p: a.p + s.p }; }, { k: 0, p: 0 }) : null;
  $('avg').textContent = av ? `المتوسط (${logged.length} أيام مسجلة): ${n(av.k / logged.length)} سعرة · ${n(av.p / logged.length)} جم بروتين` : 'ما فيه أيام مسجلة للحين.';
  const max = Math.max(G.kcal * 1.3, ...days.map(x => sum(x).k));
  $('hist').innerHTML = days.map(x => { const t = sum(x).k; return `<button data-d="${x}" class="${x === sel ? 'sel' : ''}" title="${n(t)} سعرة"><span>${t ? n(t) : ''}</span><i class="${t > G.kcal ? 'ov' : ''}" style="height:${t / max * 80}%"></i><span>${DAYS_S[parse(x).getDay()]}</span></button>`; }).join('');

  renderWeight();
  renderSync();
}

function renderWeight() {
  const W = cache.weights;
  const wd = Object.keys(W).sort();
  $('wIn').value = W[sel] ?? '';
  $('wIn').placeholder = wd.length ? `آخر وزن ${n1(W[wd.at(-1)])} كجم` : 'الوزن كجم';
  const last = wd.filter(d => d <= sel).at(-1);
  // التغير عن قبل أسبوع تقريباً
  if (last) {
    const ref = wd.filter(d => d <= shift(last, -7)).at(-1);
    if (ref) { const df = W[last] - W[ref]; $('wDelta').textContent = `${df > 0 ? '+' : ''}${n1(df)} كجم عن قبل أسبوع`; $('wDelta').style.color = df <= 0 ? 'var(--ok)' : 'var(--or)'; }
    else $('wDelta').textContent = '';
  } else $('wDelta').textContent = '';
  // رسم آخر 30 يوم
  const pts = wd.filter(d => d >= shift(today(), -30));
  const sp = $('spark');
  if (pts.length < 2) { sp.innerHTML = ''; sp.style.display = 'none'; }
  else {
    sp.style.display = 'block';
    const vals = pts.map(d => W[d]), lo = Math.min(...vals) - .3, hi = Math.max(...vals) + .3;
    const t0 = parse(pts[0]).getTime(), t1 = parse(pts.at(-1)).getTime() || t0 + 1;
    const xy = pts.map(d => [290 - (parse(d).getTime() - t0) / (t1 - t0 || 1) * 280, 62 - (W[d] - lo) / (hi - lo) * 54]);
    sp.innerHTML = `<polyline fill="none" stroke="var(--co)" stroke-width="2.5" stroke-linejoin="round" vector-effect="non-scaling-stroke" points="${xy.map(p => p.join(',')).join(' ')}"/>` + xy.map(p => `<circle cx="${p[0]}" cy="${p[1]}" r="3" fill="var(--or)"/>`).join('');
  }
  const first = wd.find(d => d >= shift(today(), -30));
  $('wInfo').textContent = pts.length >= 2 ? `آخر 30 يوم: من ${n1(W[first])} إلى ${n1(W[wd.at(-1)])} كجم` : (wd.length ? '' : 'وزّن نفسك كل صباح بعد الحمام وقبل الأكل.');
}

// ---------- الأحداث ----------
$('qa').addEventListener('click', e => {
  const rm = e.target.closest('[data-rm]');
  if (rm) {
    const id = rm.dataset.rm; const q = cache.quicks.find(x => x.id === id);
    if (q && confirm(`تحذف زر "${q.name}"؟`)) {
      cache.quicks = cache.quicks.filter(x => x.id !== id);
      queue({ op: 'delete', t: 'quick_meals', match: { id } }); render();
    }
    return;
  }
  if ($('qa').classList.contains('edit')) return;
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.p) { const q = PLAN[+b.dataset.p]; addFood(q[0], q[1], q[2]); }
  else { const q = cache.quicks.find(x => x.id === b.dataset.q); if (q) addFood(q.name, q.kcal, q.protein); }
});
$('editQ').addEventListener('click', () => {
  const on = $('qa').classList.toggle('edit');
  $('editQ').textContent = on ? 'تم' : 'تعديل';
  if (on && !cache.quicks.length) toast('الأزرار اللي تحفظها أنت تقدر تحذفها من هنا');
});

$('addF').addEventListener('submit', e => {
  e.preventDefault();
  const name = $('fName').value.trim(); if (!name || $('fKcal').value === '') return;
  const kcal = $('fKcal').value, pro = $('fPro').value;
  if ($('fSave').checked) {
    const row = { id: uuid(), user_id: user.id, name: name.slice(0, 120), kcal: Math.round(+kcal || 0), protein: Math.round((+pro || 0) * 10) / 10, created_at: new Date().toISOString() };
    cache.quicks.push(row); queue({ op: 'upsert', t: 'quick_meals', row });
  }
  addFood(name, kcal, pro);
  $('fName').value = $('fKcal').value = $('fPro').value = ''; $('fSave').checked = false;
});

$('log').addEventListener('click', e => { const b = e.target.closest('.x'); if (b) delFood(b.dataset.id); });

$('wF').addEventListener('submit', e => {
  e.preventDefault();
  const kg = Math.round(+$('wIn').value * 10) / 10;
  if (!(kg >= 30 && kg <= 300)) { toast('اكتب وزن صحيح'); return; }
  cache.weights[sel] = kg;
  queue({ op: 'upsert', t: 'weights', row: { user_id: user.id, day: sel, kg }, conflict: 'user_id,day' });
  render(); toast(`انحفظ الوزن ${n1(kg)} كجم`); $('wIn').blur();
});

const go = k => { sel = k; render(); ensureDay(k); };
$('prevD').addEventListener('click', () => go(shift(sel, -1)));
$('nextD').addEventListener('click', () => { if (sel < today()) go(shift(sel, 1)); });
$('backT').addEventListener('click', () => go(today()));
$('hist').addEventListener('click', e => { const b = e.target.closest('[data-d]'); if (b) go(b.dataset.d); });

$('menuB').addEventListener('click', () => { $('gK').value = goals().kcal; $('gP').value = goals().protein; $('who').textContent = user.email; $('menu').showModal(); });
$('menu').addEventListener('close', async () => {
  const v = $('menu').returnValue;
  if (v === 'save') {
    const kcal = Math.round(+$('gK').value), protein = Math.round(+$('gP').value);
    if (kcal >= 800 && kcal <= 6000 && protein >= 20 && protein <= 400) {
      cache.goals = { kcal, protein };
      queue({ op: 'upsert', t: 'settings', row: { user_id: user.id, goal_kcal: kcal, goal_protein: protein }, conflict: 'user_id' });
      render(); toast('انحفظت الأهداف');
    }
  } else if (v === 'out') {
    if (outbox.length && !confirm('فيه بيانات ما انحفظت للحين. تطلع؟ (بتنحفظ أول ما تدخل مرة ثانية من نفس الجهاز)')) return;
    await sb.auth.signOut(); location.reload();
  }
});

$('expB').addEventListener('click', async () => {
  toast('يجهز النسخة…');
  const all = async t => { let rows = [], i = 0; for (; ;) { const r = await sb.from(t).select('*').range(i, i + 999); if (r.error) throw r.error; rows = rows.concat(r.data); if (r.data.length < 1000) return rows; i += 1000; } };
  try {
    const data = { exported_at: new Date().toISOString(), food_entries: await all('food_entries'), weights: await all('weights'), quick_meals: await all('quick_meals'), settings: await all('settings') };
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 1)], { type: 'application/json' }));
    a.download = `food-backup-${today()}.json`; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  } catch (e) { toast('ما قدرت أنزل النسخة، تأكد من النت'); }
});

window.addEventListener('online', flush);
document.addEventListener('visibilitychange', () => { if (!document.hidden && user) { flush(); load().then(render).catch(() => { }); } });
setInterval(flush, 30000);
let lastDay = today();
setInterval(() => { if (today() !== lastDay) { if (sel === lastDay) sel = today(); lastDay = today(); render(); } }, 60000);

// ---------- الدخول ----------
$('authF').addEventListener('submit', async e => {
  e.preventDefault(); $('aErr').textContent = '';
  const { error } = await sb.auth.signInWithPassword({ email: $('aEmail').value.trim(), password: $('aPass').value });
  if (error) $('aErr').textContent = /invalid/i.test(error.message) ? 'الإيميل أو كلمة المرور غلط' : 'ما قدرت أدخل: ' + error.message;
});

async function start(session) {
  user = session.user;
  // لو الجهاز فيه بيانات من حساب ثاني نمسحها
  if (LS('ft-user', null) !== user.id) { outbox = outbox.filter(o => (o.row?.user_id ?? user.id) === user.id); cache.entries = {}; cache.weights = {}; cache.quicks = []; SS('ft-user', user.id); }
  show('app'); render();
  try { await load(); } catch (e) { toast('أشتغل من النسخة المحلية، بيحفظ لما يرجع النت'); }
  render(); flush();
}

let started = false;
sb.auth.onAuthStateChange((ev, session) => {
  if (session && !started) { started = true; setTimeout(() => start(session)); }
  else if (!session && !started) show('auth');
});
