import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm';
import { SUPABASE_URL, SUPABASE_KEY } from './config.js';
import * as P from './plan.js?v=35';
import { initI18n, setLang, lang, T } from './i18n.js?v=36';

const $ = id => document.getElementById(id);
initI18n();
document.getElementById('langB').textContent = lang === 'en' ? 'ع' : 'EN';
document.getElementById('langB').addEventListener('click', () => setLang(lang === 'en' ? 'ar' : 'en'));
const show = id => ['loading', 'setup', 'auth', 'app'].forEach(s => $(s).hidden = s !== id);
const n = v => Math.round(v).toLocaleString('en-US');
const n1 = v => (Math.round(v * 10) / 10).toLocaleString('en-US');
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pad = x => String(x).padStart(2, '0');
const dkey = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
const today = () => dkey(new Date());
const parse = k => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); };
const shift = (k, days) => { const d = parse(k); d.setDate(d.getDate() + days); return dkey(d); };
const uuid = () => crypto.randomUUID ? crypto.randomUUID() : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => { const r = Math.random() * 16 | 0; return (c === 'x' ? r : (r & 3 | 8)).toString(16); });
const LS = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
const SS = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { } };
const r1 = v => Math.round((+v || 0) * 10) / 10;
const DAYS = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
const DAYS_S = ['أحد', 'اثنين', 'ثلاثاء', 'أربعاء', 'خميس', 'جمعة', 'سبت'];
const MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
const MEALS = [['b', 'الفطور', '🍳'], ['l', 'الغداء', '🍛'], ['d', 'العشاء', '🥗'], ['s', 'سناك', '🍌']];
const MEAL_NAME = Object.fromEntries(MEALS.map(m => [m[0], m[1]]));
const mealOf = e => e.meal || (() => { const h = new Date(e.created_at).getHours(); return h < 11 ? 'b' : h < 17 ? 'l' : 'd'; })();

let toastT;
const toast = msg => { const t = $('toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 2000); };

// وجبات الخطة: [الاسم، سعرات، بروتين، كارب، دهون، الوجبة المقترحة]
const PLAN = [
  ['فطور البيض (3 بيض + بياض + بطاطس + كوسا)', 360, 31, 13, 18, 'b'],
  ['شيكر الشوفان (شوفان + موزة + سكوب + شيا)', 450, 33, 68, 7, 's'],
  ['غدا رز 150 + دجاج 150 + سلطة', 470, 50, 45, 8, 'l'],
  ['غدا المطعم المصري', 700, 50, 60, 26, 'l'],
  ['3 تمرات + قهوة', 80, 1, 20, 0, 's'],
  ['سطلة الدجاج', 520, 50, 35, 20, 'd'],
  ['مقلاة الكوسا', 500, 47, 30, 20, 'd'],
  ['بول التونة', 480, 33, 45, 17, 'd'],
  ['خضار + دجاج', 480, 47, 35, 16, 'd'],
  ['زبادي يوناني 150 جم', 90, 15, 6, 1, 's'],
  ['سكوب بروتين', 120, 24, 3, 1.5, 's'],
  ['فشار البيت 30 جم', 110, 3, 22, 1, 's'],
  ['بيضة كاملة', 70, 6, 0.5, 5, 'b'],
  ['صدر دجاج 100 جم مطبوخ', 165, 31, 0, 3.6, 'l'],
  ['رز مطبوخ 100 جم', 130, 3, 28, 0.3, 'l'],
  ['بطاطس 100 جم', 85, 2, 19, 0, 'l'],
  ['موزة', 105, 1, 27, 0, 's'],
  ['ملعقة زيت', 120, 0, 0, 14, 'd'],
  ['بيبسي دايت', 0, 0, 0, 0, 's'],
  ['الوجبة الحرة', 900, 35, 100, 38, 'd']
].map(([name, kcal, protein, carbs, fat, meal], i) => ({ id: 'p' + i, name, kcal, protein, carbs, fat, meal, plan: true }));

// ---------- الاتصال ----------
let url = SUPABASE_URL, key = SUPABASE_KEY;
if (!url || !key) { const c = LS('ft-config', null); if (c) { url = c.url; key = c.key; } }
if (!url || !key) {
  show('setup');
  $('setupF').addEventListener('submit', e => { e.preventDefault(); SS('ft-config', { url: $('sUrl').value.trim().replace(/\/+$/, ''), key: $('sKey').value.trim() }); location.reload(); });
  throw new Error('no config');
}
const sb = createClient(url, key, { auth: { persistSession: true, autoRefreshToken: true } });

// ---------- الحالة ----------
let user = null, sel = today(), tab = 'home';
const cache = LS('ft-cache', { entries: {}, weights: {}, quicks: [], goals: {} });
cache.sets ||= {}; cache.water ||= {}; cache.health ||= {}; cache.body ||= {};
cache.goals = { kcal: 2000, protein: 150, carbs: 200, fat: 65, ...cache.goals };
let outbox = LS('ft-outbox', []);
let syncing = false, lastErr = null;
const persist = () => { SS('ft-cache', cache); SS('ft-outbox', outbox); };
const G = () => cache.goals;
const norm = r => ({ ...r, protein: +r.protein || 0, carbs: +r.carbs || 0, fat: +r.fat || 0, kcal: +r.kcal || 0 });

// ---------- المزامنة ----------
const queue = op => { outbox.push(op); persist(); renderSync(); flush(); };
async function runOp(op) {
  let r;
  if (op.op === 'upsert') r = await sb.from(op.t).upsert(op.row, op.conflict ? { onConflict: op.conflict } : undefined);
  else r = await sb.from(op.t).delete().match(op.match);
  if (r.error) throw r.error;
}
async function flush() {
  if (syncing || !user || !outbox.length) { renderSync(); return; }
  syncing = true; renderSync();
  const missing = e => /42P01|PGRST205|PGRST204/.test(e?.code || '') || /does not exist|Could not find the table|schema cache/i.test(e?.message || '');
  let i = 0; lastErr = null;
  while (i < outbox.length) {
    try { await runOp(outbox[i]); outbox.splice(i, 1); persist(); }
    catch (e) {
      lastErr = e; console.warn('sync', e);
      // خطأ من قاعدة البيانات (مو انقطاع نت): لا يوقف باقي الطابور، ونحاول فيه 5 مرات بعدين نشيله
      if (missing(e)) { i++; continue; }
      if (e?.code) { const op = outbox[i]; op.tries = (op.tries || 0) + 1; if (op.tries >= 5) { SS('ft-failed', [...LS('ft-failed', []), { op, err: e.message }].slice(-50)); outbox.splice(i, 1); persist(); } else i++; continue; }
      break;
    }
  }
  syncing = false; renderSync(); if (!outbox.length) renderDiary();
}
function paintSets() {
  const st = $('saveSt'); if (!st) return;
  const day = today(), pend = outbox.filter(o => o.t === 'workout_sets' && (o.row || o.match).day === day);
  let nDone = 0, nPend = 0;
  document.querySelectorAll('#wkList .set.done').forEach(row => {
    const ex = P.WORKOUTS[wkDay].ex[+row.dataset.ex][0], sn = +row.dataset.s;
    const p = pend.some(o => (o.row || o.match).exercise === ex && (o.row || o.match).set_no === sn);
    row.classList.toggle('pend', p); row.querySelector('.ck').textContent = p ? '⏳' : '☁✓';
    nDone++; if (p) nPend++;
  });
  document.querySelectorAll('#wkList .set:not(.done)').forEach(row => { row.classList.remove('pend'); row.querySelector('.ck').textContent = '✓'; });
  st.hidden = !nDone;
  st.className = 'save-st ' + (nPend ? 'warn' : 'ok');
  st.textContent = nPend ? `⏳ ${nPend} جولة ما انحفظت للحين${lastErr ? ' (تأكد من النت، بتنحفظ لحالها لما يرجع)' : '…'}` : `✅ كل جولاتك اليوم محفوظة (${nDone} جولة)`;
}
function renderSync() {
  const s = $('sync');
  s.classList.toggle('pend', !!outbox.length);
  paintSets();
  s.title = outbox.length ? `بانتظار الحفظ (${outbox.length})` + (lastErr ? ': ' + (lastErr.message || lastErr) : '') : 'كل شي محفوظ';
}
function reapplyOne(op) { const o = outbox; outbox = [op]; try { reapplyOutbox(); } finally { outbox = o; } }
function reapplyOutbox() {
  for (const op of outbox) {
    if (op.t === 'food_entries') {
      if (op.op === 'upsert') { const r = op.row; const a = cache.entries[r.day] ||= []; if (!a.some(x => x.id === r.id)) a.push(r); }
      else for (const d in cache.entries) cache.entries[d] = cache.entries[d].filter(x => x.id !== op.match.id);
    } else if (op.t === 'weights') {
      if (op.op === 'upsert') cache.weights[op.row.day] = +op.row.kg; else delete cache.weights[op.match.day];
    } else if (op.t === 'quick_meals') {
      if (op.op === 'upsert') { if (!cache.quicks.some(x => x.id === op.row.id)) cache.quicks.push(op.row); }
      else cache.quicks = cache.quicks.filter(x => x.id !== op.match.id);
    } else if (op.t === 'workout_sets') {
      const d = (op.row || op.match).day, a = cache.sets[d] ||= [];
      const same = x => x.exercise === (op.row || op.match).exercise && x.set_no === (op.row || op.match).set_no;
      cache.sets[d] = a.filter(x => !same(x)); if (op.op === 'upsert') cache.sets[d].push(op.row);
    } else if (op.t === 'water' && op.op === 'upsert') cache.water[op.row.day] = op.row.cups;
    else if (op.t === 'health_daily' && op.op === 'upsert') { const h = cache.health[op.row.day] ||= {}; if (op.row.steps != null) h.steps = op.row.steps; if (op.row.sleep_min != null) h.sleep = op.row.sleep_min; }
    else if (op.t === 'settings') cache.goals = { kcal: op.row.goal_kcal, protein: op.row.goal_protein, carbs: op.row.goal_carbs, fat: op.row.goal_fat };
  }
}
async function load() {
  const from = shift(today(), -45);
  const [e, w, q, s] = await Promise.all([
    sb.from('food_entries').select('*').gte('day', from).order('created_at'),
    sb.from('weights').select('day,kg').gte('day', shift(today(), -180)).order('day'),
    sb.from('quick_meals').select('*').order('created_at'),
    sb.from('settings').select('*').maybeSingle()
  ]);
  const err = e.error || w.error || q.error || s.error;
  if (err) throw err;
  for (const d in cache.entries) if (d >= from) delete cache.entries[d];
  for (const r of e.data) (cache.entries[r.day] ||= []).push(norm(r));
  cache.weights = Object.fromEntries(w.data.map(r => [r.day, +r.kg]));
  cache.quicks = q.data.map(norm);
  if (s.data) cache.goals = { kcal: s.data.goal_kcal, protein: s.data.goal_protein, carbs: s.data.goal_carbs ?? 200, fat: s.data.goal_fat ?? 65 };
  const cut = shift(today(), -90);
  for (const d in cache.entries) if (d < cut) delete cache.entries[d];
  const [ws, wa] = await Promise.all([
    sb.from('workout_sets').select('day,exercise,set_no,kg,reps').gte('day', shift(today(), -120)),
    sb.from('water').select('day,cups').gte('day', shift(today(), -30))
  ]);
  if (!ws.error) { cache.sets = {}; for (const r of ws.data) (cache.sets[r.day] ||= []).push({ ...r, kg: r.kg === null ? null : +r.kg }); }
  if (!wa.error) cache.water = Object.fromEntries(wa.data.map(r => [r.day, r.cups]));
  const hd = await sb.from('health_daily').select('day,steps,sleep_min').gte('day', shift(today(), -60));
  if (!hd.error) cache.health = Object.fromEntries(hd.data.map(r => [r.day, { steps: r.steps, sleep: r.sleep_min }]));
  reapplyOutbox(); persist();
}
async function ensureDay(k) {
  if (cache.entries[k] || k > today()) return;
  const r = await sb.from('food_entries').select('*').eq('day', k).order('created_at');
  if (!r.error) { cache.entries[k] = r.data.map(norm); reapplyOutbox(); render(); }
}

// ---------- الأفعال ----------
function addFood(f, meal, qty = 1) {
  const row = {
    id: uuid(), user_id: user.id, day: sel, meal,
    name: (qty !== 1 ? `${f.name} ×${qty}` : f.name).slice(0, 120),
    kcal: Math.min(9999, Math.round(f.kcal * qty)), protein: Math.min(999, r1(f.protein * qty)),
    carbs: Math.min(999, r1((f.carbs || 0) * qty)), fat: Math.min(999, r1((f.fat || 0) * qty)),
    created_at: new Date().toISOString()
  };
  (cache.entries[sel] ||= []).push(row);
  queue({ op: 'upsert', t: 'food_entries', row });
  render(); toast(`انضاف إلى ${MEAL_NAME[meal]} ✓`);
}
function delFood(id) {
  cache.entries[sel] = (cache.entries[sel] || []).filter(x => x.id !== id);
  const i = outbox.findIndex(o => o.t === 'food_entries' && o.op === 'upsert' && o.row.id === id);
  if (i >= 0 && !(syncing && i === 0)) { outbox.splice(i, 1); persist(); renderSync(); }
  else queue({ op: 'delete', t: 'food_entries', match: { id } });
  persist(); render(); toast('انحذف');
}

// ---------- الرسم ----------
const RING_C = r => 2 * Math.PI * r;
function setRing(arc, r, frac) { const C = RING_C(r); arc.style.strokeDasharray = C; arc.style.strokeDashoffset = C * (1 - Math.max(0, Math.min(1, frac))); }
const sumOf = list => list.reduce((a, i) => ({ k: a.k + i.kcal, p: a.p + i.protein, c: a.c + (i.carbs || 0), f: a.f + (i.fat || 0) }), { k: 0, p: 0, c: 0, f: 0 });
const sum = k => sumOf(cache.entries[k] || []);

function renderHeader() {
  const d = parse(sel), t = today();
  const rel = sel === t ? 'اليوم' : sel === shift(t, -1) ? 'أمس' : DAYS[d.getDay()];
  $('dateL').textContent = `${rel}، ${d.getDate()} ${MONTHS[d.getMonth()]}`;
  $('nextD').disabled = sel >= t;
  const dateNav = tab === 'diary';
  $('prevD').style.visibility = $('nextD').style.visibility = dateNav ? 'visible' : 'hidden';
  if (!dateNav) $('dateL').textContent = { home: 'الرئيسية', workout: 'التمرين', weight: 'الوزن', progress: 'التقدم', plan: 'خطتي', more: 'حسابي' }[tab];
}

function renderDiary() {
  const g = G(), items = cache.entries[sel] || [], s = sumOf(items);
  const left = g.kcal - s.k;
  $('kLeft').textContent = n(Math.abs(left));
  $('kLeftL').textContent = left >= 0 ? 'باقي' : 'زيادة';
  $('kRing').classList.toggle('over', left < 0);
  setRing($('kArc'), 52, s.k / g.kcal);
  $('kGoal').textContent = n(g.kcal); $('kEat').textContent = n(s.k); $('kRem').textContent = (left < 0 ? '−' : '') + n(Math.abs(left));

  const mac = [['بروتين', s.p, g.protein, 'var(--pro)'], ['كارب', s.c, g.carbs, 'var(--carb)'], ['دهون', s.f, g.fat, 'var(--fat)']];
  $('macros').innerHTML = mac.map(([l, v, gl, col]) => {
    const C = RING_C(26), fr = gl ? Math.min(1, v / gl) : 0;
    const rem = gl - v;
    return `<div class="macro"><div class="ring"><svg viewBox="0 0 60 60"><circle class="track" cx="30" cy="30" r="26"/><circle class="arc" cx="30" cy="30" r="26" style="stroke:${col};stroke-dasharray:${C};stroke-dashoffset:${C * (1 - fr)}"/></svg><div class="ring-in"><b>${n(v)}</b></div></div><div class="lbl">${l}</div><div class="sub">${rem >= 0 ? `باقي ${n(rem)} جم` : `زيادة ${n(-rem)} جم`}</div></div>`;
  }).join('');

  const pend = new Set(outbox.filter(o => o.op === 'upsert' && o.t === 'food_entries').map(o => o.row.id));
  $('meals').innerHTML = MEALS.map(([m, name, emo]) => {
    const list = items.filter(e => mealOf(e) === m), ms = sumOf(list);
    return `<div class="card meal"><div class="meal-h"><h2><span>${emo}</span>${name}</h2><b>${list.length ? n(ms.k) : ''}</b></div>
      <ul class="rows">${list.map(e => `<li class="tap" data-e="${e.id}"><div class="t"><div>${esc(e.name)}${pend.has(e.id) ? '<i class="pend-dot" title="لسا ما انحفظ"></i>' : ''}</div><span>بروتين ${n1(e.protein)} · كارب ${n1(e.carbs || 0)} · دهون ${n1(e.fat || 0)}</span></div><div class="k">${n(e.kcal)}</div></li>`).join('')}</ul>
      <button class="add-food" data-add="${m}">+ إضافة أكل</button></div>`;
  }).join('');

  const cups = cache.water[sel] || 0;
  $('cups').innerHTML = Array.from({ length: 9 }, (_, i) => `<button class="cup ${i < cups ? 'on' : ''}" data-cup="${i}" aria-label="علبة ${i + 1}"></button>`).join('');
  $('waterL').textContent = `${n1(cups * 0.33)} من 3 لتر`;
  $('dayTotals').innerHTML = [['السعرات', n(s.k)], ['بروتين', n(s.p) + ' جم'], ['كارب', n(s.c) + ' جم'], ['دهون', n(s.f) + ' جم']].map(([l, v]) => `<div><b>${v}</b><span>${l}</span></div>`).join('');
}

function renderBody() {
  const B = cache.body || {}, ds = Object.keys(B).sort(), last = ds.at(-1), b = last ? B[last] : {};
  $('bWaist').textContent = b.waist != null ? n1(b.waist) : '—';
  $('bFat').textContent = b.fat != null ? n1(b.fat) : '—';
  const prevW = ds.slice(0, -1).reverse().find(d => B[d].waist != null), ch = $('bDelta');
  if (prevW && b.waist != null) { const df = b.waist - B[prevW].waist; ch.hidden = false; ch.textContent = `${df > 0 ? '+' : ''}${n1(df)} سم`; ch.className = 'chip ' + (df <= 0 ? 'down' : 'up'); } else ch.hidden = true;
  $('bList').innerHTML = ds.slice(-6).reverse().map(d => { const x = B[d]; return `<li><span>${parse(d).getDate()} ${MONTHS[parse(d).getMonth()]}</span><b>${x.waist != null ? n1(x.waist) + ' سم' : '—'}</b><b>${x.fat != null ? n1(x.fat) + '%' : '—'}</b>${x.fat_scale != null ? `<span class="mute sm">الميزان ${n1(x.fat_scale)}%</span>` : '<span></span>'}</li>`; }).join('');
}
async function saveBody(day, patch) {
  const { data: { user: u } } = await sb.auth.getUser();
  const body = { ...(u?.user_metadata?.body || {}) };
  body[day] = { ...(body[day] || {}), ...Object.fromEntries(Object.entries(patch).filter(([, v]) => v != null)) };
  const { error } = await sb.auth.updateUser({ data: { body } });
  if (error) throw error;
  cache.body = body; persist();
}
const HEIGHT = 169, MKEYS = [['neck', 'الرقبة'], ['waist', 'الخصر'], ['chest', 'الصدر'], ['shoulders', 'الأكتاف'], ['arm', 'الذراع'], ['thigh', 'الفخذ'], ['hip', 'الورك']];
const navy = (w, nk) => w > nk && nk > 0 ? Math.round((495 / (1.0324 - 0.19077 * Math.log10(w - nk) + 0.15456 * Math.log10(HEIGHT)) - 450) * 10) / 10 : null;
function renderMeasure() {
  const B = cache.body || {}, ds = Object.keys(B).sort().filter(d => MKEYS.some(([k]) => k !== 'waist' && B[d][k] != null));
  const nv = d => B[d].navy ?? navy(B[d].waist, B[d].neck);
  const nd = ds.filter(d => nv(d) != null), ln = nd.at(-1), ch = $('mNavyD');
  $('mNavy').textContent = ln ? n1(nv(ln)) : '—';
  if (nd.length > 1) { const df = nv(ln) - nv(nd.at(-2)); ch.hidden = false; ch.textContent = `${df > 0 ? '+' : ''}${n1(df)}%`; ch.className = 'chip ' + (df <= 0 ? 'down' : 'up'); } else ch.hidden = true;
  const cols = ds.slice(-3);
  $('mTbl').innerHTML = cols.length ? `<table><tr><th></th>${cols.map(d => `<th>${parse(d).getDate()} ${MONTHS[parse(d).getMonth()]}</th>`).join('')}</tr>` +
    MKEYS.map(([k, l]) => `<tr><td>${l}</td>${cols.map(d => `<td>${B[d][k] != null ? n1(B[d][k]) : '—'}</td>`).join('')}</tr>`).join('') +
    `<tr class="m-nv"><td>الدهون %</td>${cols.map(d => `<td>${nv(d) != null ? n1(nv(d)) : '—'}</td>`).join('')}</tr></table>` : '<p class="mute sm">ما فيه قياسات للحين، أول قياس كامل الجمعة الصبح.</p>';
}
$('mF').addEventListener('submit', async e => {
  e.preventDefault();
  const patch = {}; $('mF').querySelectorAll('[data-m]').forEach(i => { const v = parseFloat(i.value); if (v > 0) patch[i.dataset.m] = v; });
  if (!Object.keys(patch).length) return toast('اكتب قياس واحد على الأقل');
  const cur = (cache.body || {})[today()] || {}, w = patch.waist ?? cur.waist, nk = patch.neck ?? cur.neck, f = navy(w, nk);
  if (f != null) patch.navy = f;
  try { await saveBody(today(), patch); $('mF').querySelectorAll('[data-m]').forEach(i => i.value = ''); renderBody(); renderMeasure(); toast('انحفظ ✓'); }
  catch { toast('ما انحفظ، تأكد من النت'); }
});
$('bF').addEventListener('submit', async e => {
  e.preventDefault();
  const w = parseFloat($('bWIn').value), f = parseFloat($('bFIn').value);
  if (!(w > 0) && !(f > 0)) return toast('اكتب الخصر أو الدهون');
  try { await saveBody(today(), { waist: w > 0 ? w : null, fat: f > 0 ? f : null }); $('bWIn').value = $('bFIn').value = ''; renderBody(); toast('انحفظ ✓'); }
  catch { toast('ما انحفظ، تأكد من النت'); }
});
function renderWeight() {
  const W = cache.weights, days = Object.keys(W).sort();
  const last = days.at(-1);
  $('wNow').textContent = last ? n1(W[last]) : '—';
  $('wIn').value = W[today()] ?? '';
  $('wSub').textContent = last ? (last === today() ? 'وزن اليوم' : `آخر تسجيل: ${DAYS[parse(last).getDay()]} ${parse(last).getDate()} ${MONTHS[parse(last).getMonth()]}`) : 'وزّن نفسك كل صباح بعد الحمام وقبل الأكل';
  const chip = $('wDelta');
  const ref = last && days.filter(d => d <= shift(last, -7)).at(-1);
  if (ref) { const df = W[last] - W[ref]; chip.textContent = `${df > 0 ? '+' : ''}${n1(df)} كجم بالأسبوع`; chip.className = 'chip ' + (df <= 0 ? 'down' : 'up'); }
  else { chip.textContent = ''; chip.className = 'chip'; chip.hidden = true; }
  chip.hidden = !ref;

  renderBody(); renderMeasure();
  // الرسم
  const pts = days.filter(d => d >= shift(today(), -30)), svg = $('wChart');
  if (pts.length < 2) svg.innerHTML = `<text x="160" y="85" text-anchor="middle">سجّل وزنك يومين أو أكثر عشان يطلع الرسم</text>`;
  else {
    const vals = pts.map(d => W[d]); let lo = Math.min(...vals), hi = Math.max(...vals);
    if (hi - lo < 1) { lo -= .5; hi += .5; }
    const t0 = parse(pts[0]).getTime(), t1 = parse(pts.at(-1)).getTime();
    const X = d => 300 - (parse(d).getTime() - t0) / (t1 - t0 || 1) * 258, Y = v => 140 - (v - lo) / (hi - lo) * 120;
    const line = pts.map(d => `${X(d).toFixed(1)},${Y(W[d]).toFixed(1)}`).join(' ');
    svg.innerHTML = `<defs><linearGradient id="wg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1736ff" stop-opacity=".22"/><stop offset="1" stop-color="#1736ff" stop-opacity="0"/></linearGradient></defs>
      ${[hi, (hi + lo) / 2, lo].map(v => `<line x1="40" x2="300" y1="${Y(v)}" y2="${Y(v)}" stroke="var(--line)" stroke-width="1"/><text x="2" y="${Y(v) + 4}">${n1(v)}</text>`).join('')}
      <polygon points="${X(pts[0])},140 ${line} ${X(pts.at(-1))},140" fill="url(#wg)" stroke="none"/>
      <polyline points="${line}" stroke="var(--pri)" stroke-width="2.5"/>
      ${pts.map(d => `<circle cx="${X(d)}" cy="${Y(W[d])}" r="3.2" fill="var(--card)" stroke="var(--pri)" stroke-width="2"/>`).join('')}
      <text x="300" y="158" text-anchor="end">${parse(pts[0]).getDate()}/${parse(pts[0]).getMonth() + 1}</text>
      <text x="42" y="158" text-anchor="start">${parse(pts.at(-1)).getDate()}/${parse(pts.at(-1)).getMonth() + 1}</text>`;
  }
  const rev = days.slice().reverse().slice(0, 60);
  $('wList').innerHTML = rev.length ? rev.map((d, i) => {
    const prev = rev[i + 1], df = prev ? W[d] - W[prev] : null, dd = parse(d);
    return `<li><div class="t"><div>${DAYS[dd.getDay()]} ${dd.getDate()} ${MONTHS[dd.getMonth()]}</div>${df !== null ? `<span style="color:${df <= 0 ? 'var(--ok)' : 'var(--over)'}">${df > 0 ? '+' : ''}${n1(df)}</span>` : ''}</div><div class="k">${n1(W[d])} كجم</div><button class="del" data-wd="${d}" aria-label="حذف">✕</button></li>`;
  }).join('') : '<li class="mute">ما فيه أوزان مسجلة.</li>';
}

function renderProgress() {
  const g = G(), days = []; for (let i = 6; i >= 0; i--) days.push(shift(today(), -i));
  const sums = days.map(sum), logged = sums.filter(s => s.k > 0);
  $('stAvgK').textContent = logged.length ? n(logged.reduce((a, s) => a + s.k, 0) / logged.length) : '—';
  $('stAvgP').textContent = logged.length ? n(logged.reduce((a, s) => a + s.p, 0) / logged.length) + ' جم' : '—';
  let streak = 0, d = today(); if (!(cache.entries[d] || []).length) d = shift(d, -1);
  while ((cache.entries[d] || []).length) { streak++; d = shift(d, -1); }
  $('stStreak').textContent = streak;
  const bars = (el, vals, goal, fmt) => {
    const max = Math.max(goal * 1.25, ...vals) || 1;
    const H = 110;
    el.innerHTML = `<div class="gl"></div>` + days.map((x, i) => `<button class="col ${x === today() ? 'today' : ''}" data-d="${x}"><span>${vals[i] ? fmt(vals[i]) : ''}</span><i class="${vals[i] > goal && el.id === 'bars' ? 'ov' : ''}" style="height:${Math.max(3, vals[i] / max * H)}px"></i><span>${DAYS_S[parse(x).getDay()]}</span></button>`).join('');
    const bar = el.querySelector('.col i');
    const base = el.getBoundingClientRect().bottom - bar.getBoundingClientRect().bottom;
    el.querySelector('.gl').style.bottom = (base + goal / max * H) + 'px';
  };
  bars($('bars'), sums.map(s => s.k), g.kcal, n);
  bars($('pbars'), sums.map(s => s.p), g.protein, n);
  $('goalLineL').textContent = `الخط = هدفك ${n(g.kcal)}`;
}


// ---------- الرئيسية ----------
function streakDays() {
  let d = today(), c = 0;
  if (!(cache.entries[d] || []).length) d = shift(d, -1);
  while ((cache.entries[d] || []).length) { c++; d = shift(d, -1); }
  return c;
}
function spark(vals, w = 280, h = 64) {
  if (vals.length < 2) return '';
  const mn = Math.min(...vals) - 0.3, mx = Math.max(...vals) + 0.3, X = i => i / (vals.length - 1) * w, Y = v => h - (v - mn) / (mx - mn) * h;
  const pts = vals.map((v, i) => `${X(i).toFixed(1)},${Y(v).toFixed(1)}`).join(' ');
  return `<svg class="spark" viewBox="0 0 ${w} ${h + 6}" preserveAspectRatio="none"><defs><linearGradient id="sg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--pri)" stop-opacity=".25"/><stop offset="1" stop-color="var(--pri)" stop-opacity="0"/></linearGradient></defs><polygon points="0,${h + 6} ${pts} ${w},${h + 6}" fill="url(#sg)" stroke="none"/><polyline points="${pts}" stroke="var(--pri)" stroke-width="2.5" fill="none"/><circle cx="${X(vals.length - 1)}" cy="${Y(vals[vals.length - 1])}" r="4.5" fill="var(--pri)" stroke="var(--card)" stroke-width="2"/></svg>`;
}
function renderHome() {
  const g = G(), t = today(), items = cache.entries[t] || [], s = sumOf(items), now = new Date(), h = now.getHours();
  const left = g.kcal - s.k, pLeft = g.protein - s.p;
  const hi = h < 12 ? 'صباح الخير' : h < 18 ? 'هلا والله' : 'مساء الخير';
  // التمرين
  const w = P.WORKOUTS[now.getDay()], done = cache.sets[t] || [];
  let wt = 0; if (!w.rest) w.ex.forEach(e => { wt += e[1]; }); const wd = done.length;
  // الوزن
  const wk = Object.keys(cache.weights).sort(), wv = wk.map(k => cache.weights[k]);
  const last = wv[wv.length - 1], first = wv[0];
  const wkAgo = wk.filter(k => k <= shift(t, -7)).pop(), d7 = wkAgo ? last - cache.weights[wkAgo] : null;
  // الأسبوع
  const days = Array.from({ length: 7 }, (_, i) => shift(t, i - 6)), sums = days.map(d => sumOf(cache.entries[d] || []));
  const logged = sums.filter(x => x.k > 0), avg = logged.length ? logged.reduce((a, x) => a + x.k, 0) / logged.length : 0;
  const onT = sums.filter(x => x.k > 0 && x.k <= g.kcal + 100 && x.p >= g.protein * 0.85).length;
  const mx = Math.max(g.kcal * 1.2, ...sums.map(x => x.k));
  const streak = streakDays();
  // الوجبة الجاية
  const nm = h < 11 ? 'b' : h < 16 ? 'l' : h < 21 ? 'd' : 's';
  const opts = PLAN.filter(x => x.meal === nm && x.kcal <= Math.max(150, left + 50)).sort((a, b) => b.protein / b.kcal - a.protein / a.kcal);
  const sug = opts[0];
  const cups = cache.water[t] || 0;
  const fr = Math.min(1, s.k / g.kcal), C = RING_C(70);
  const tip = left < 0 ? 'تعديت هدفك اليوم شوي، عادي. بكرة يوم جديد، والمهم الاستمرار 💪'
    : pLeft > 40 && h >= 15 ? `باقي لك ${n(pLeft)} جم بروتين. خل الوجبة الجاية بروتين عالي.`
    : left < 250 ? 'قربت توصل هدفك، لو جعت خذ شي خفيف مثل زبادي يوناني.'
    : 'ماشي صح 👌 كمّل على نفس الرتم.';
  const hlast = k => { for (let i = 0; i < 3; i++) { const d = shift(t, -i), h = cache.health[d]; if (h && h[k] != null) return { day: d, [k]: h[k] }; } return {}; };
  const hs = hlast('steps'), hz = hlast('sleep');
  $('homeBody').innerHTML = `
  <div class="hero">
    <div class="hero-top"><div><div class="hi">${hi} 👋</div><div class="hd">${DAYS[now.getDay()]}، ${now.getDate()} ${MONTHS[now.getMonth()]}</div></div>
      <div class="streak" title="أيام متتالية سجّلت فيها أكلك">🔥 <b>${streak}</b><span>يوم</span></div></div>
    <div class="hero-main">
      <div class="big-ring"><svg viewBox="0 0 160 160"><circle cx="80" cy="80" r="70" class="bt"/><circle cx="80" cy="80" r="70" class="ba ${left < 0 ? 'over' : ''}" style="stroke-dasharray:${C};stroke-dashoffset:${C * (1 - fr)}"/></svg>
        <div class="br-in"><b>${n(Math.abs(left))}</b><span>${left >= 0 ? 'سعرة باقية' : 'سعرة زيادة'}</span></div></div>
      <div class="hero-stats">
        <div><span>أكلت</span><b>${n(s.k)}</b></div><div><span>الهدف</span><b>${n(g.kcal)}</b></div>
        <div><span>بروتين</span><b>${n(s.p)}<small>/${n(g.protein)}</small></b></div>
      </div>
    </div>
    <div class="mbars">${[['بروتين', s.p, g.protein, 'var(--pro)'], ['كارب', s.c, g.carbs, 'var(--carb)'], ['دهون', s.f, g.fat, 'var(--fat)']].map(([l, v, gl, c]) => `<div class="mb"><div class="mb-h"><span>${l}</span><b>${n(v)} / ${n(gl)} جم</b></div><div class="mb-t"><i style="width:${Math.min(100, v / gl * 100)}%;background:${c}"></i></div></div>`).join('')}</div>
  </div>
  <div class="tip">💡 ${tip}</div>
  <div class="hgrid">
    <button class="card hc go" data-go="workout"><div class="hc-h"><span class="ic">🏋️</span>تمرين اليوم</div>
      ${w.rest ? `<b class="hc-big">راحة 😴</b><span class="mute sm">استرجع وارتاح</span>` : `<b class="hc-big">${esc(w.n)}</b><div class="mb-t"><i style="width:${wt ? Math.min(100, wd / wt * 100) : 0}%;background:var(--ok)"></i></div><span class="mute sm">${wd ? `✅ ${wd} جولة محفوظة اليوم` : `${wt} جولة، يلا نبدأ`}</span>`}</button>
    <div class="card hc"><div class="hc-h"><span class="ic">💧</span>الماي</div><b class="hc-big">${cups}<small> / 9 علب</small></b>
      <div class="drops">${Array.from({ length: 9 }, (_, i) => `<i class="${i < cups ? 'on' : ''}"></i>`).join('')}</div>
      <button class="mini" id="hWater">+ علبة</button></div>
    <button class="card hc go" data-go="weight"><div class="hc-h"><span class="ic">⚖️</span>الوزن</div>
      ${last ? `<b class="hc-big">${n1(last)}<small> كجم</small></b><span class="chg ${d7 == null ? 'neu' : d7 <= 0 ? 'good' : 'bad'}">${d7 != null ? (d7 <= 0 ? '▼ ' : '▲ ') + n1(Math.abs(d7)) + ' هالأسبوع' : 'سجّل كل يوم الصبح'}</span>${first != null && wv.length > 1 ? `<span class="mute sm">من البداية: ${last - first <= 0 ? '−' : '+'}${n1(Math.abs(last - first))} كجم</span>` : ''}` : `<b class="hc-big">—</b><span class="mute sm">سجّل وزنك الصبح</span>`}</button>
    <button class="card hc go" data-go="diary"><div class="hc-h"><span class="ic">🍽️</span>${MEAL_NAME[nm]} الجاي</div>
      ${sug ? `<b class="hc-mid">${esc(sug.name)}</b><span class="mute sm">${n(sug.kcal)} سعرة · ${n(sug.protein)} جم بروتين</span>` : `<b class="hc-mid">شي خفيف</b><span class="mute sm">باقي ${n(Math.max(0, left))} سعرة</span>`}</button>
  </div>
  <div class="hgrid">
    <div class="card hc"><div class="hc-h"><span class="ic">👟</span>الخطوات</div>${hs.steps != null ? `<b class="hc-big">${n(hs.steps)}</b><div class="mb-t"><i style="width:${Math.min(100, hs.steps / 8000 * 100)}%;background:${hs.steps >= 8000 ? 'var(--ok)' : '#f59e0b'}"></i></div><span class="mute sm">${hs.steps >= 8000 ? '✅ وصلت هدف 8,000' : `باقي ${n(8000 - hs.steps)} خطوة`}${hs.day !== t ? ' · ' + DAYS[parse(hs.day).getDay()] : ''}</span>` : `<b class="hc-big">—</b><span class="mute sm">الهدف 8,000 خطوة</span>`}<form class="hin" data-h="steps"><input type="number" inputmode="numeric" min="0" max="100000" placeholder="خطوات اليوم" value="${(cache.health[t] || {}).steps ?? ''}"><button>حفظ</button></form></div>
    <div class="card hc"><div class="hc-h"><span class="ic">😴</span>النوم</div>${hz.sleep != null ? `<b class="hc-big">${Math.floor(hz.sleep / 60)}<small>س</small> ${hz.sleep % 60}<small>د</small></b><div class="mb-t"><i style="width:${Math.min(100, hz.sleep / 420 * 100)}%;background:${hz.sleep >= 420 ? 'var(--ok)' : '#8b5cf6'}"></i></div><span class="mute sm">${hz.sleep >= 420 ? '✅ نوم كافي' : `أقل من 7 ساعات بـ ${n(420 - hz.sleep)} د`}${hz.day !== t ? ' · ' + DAYS[parse(hz.day).getDay()] : ''}</span>` : `<b class="hc-big">—</b><span class="mute sm">الهدف 7 ساعات</span>`}<form class="hin" data-h="sleep"><input type="number" inputmode="decimal" step="0.25" min="0" max="16" placeholder="ساعات نوم البارحة" value="${(cache.health[t] || {}).sleep != null ? r1(cache.health[t].sleep / 60) : ''}"><button>حفظ</button></form></div>
  </div>
  <div class="card wk7"><div class="card-h"><h2>آخر ٧ أيام</h2><span class="mute sm">متوسط ${n(avg)} · ضمن الهدف ${onT}/7</span></div>
    <div class="w7">${days.map((d, i) => `<div class="w7c ${d === t ? 'today' : ''}"><i style="height:${Math.max(4, sums[i].k / mx * 90)}px" class="${sums[i].k > g.kcal + 100 ? 'ov' : sums[i].k ? 'okk' : ''}"></i><span>${DAYS_S[parse(d).getDay()]}</span></div>`).join('')}<div class="w7g" style="bottom:${22 + g.kcal / mx * 90}px"></div></div></div>
  ${wv.length > 1 ? `<button class="card wtrend go" data-go="weight"><div class="card-h"><h2>اتجاه الوزن</h2><span class="mute sm">${wv.length} قياس</span></div>${spark(wv.slice(-30))}</button>` : ''}
  <div class="qa"><button data-go="diary" class="go">🍳 سجّل أكل</button><button data-go="workout" class="go">💪 ابدأ التمرين</button><button data-go="weight" class="go">⚖️ سجّل وزن</button></div>`;
}
$('homeBody').addEventListener('submit', e => {
  const f = e.target.closest('.hin'); if (!f) return; e.preventDefault();
  const v = parseFloat(f.querySelector('input').value), t = today();
  if (!(v >= 0)) { toast('اكتب رقم صحيح'); return; }
  const row = { user_id: user.id, day: t };
  if (f.dataset.h === 'steps') row.steps = Math.min(100000, Math.round(v)); else row.sleep_min = Math.min(960, Math.round(v * 60));
  const h = cache.health[t] ||= {}; if (row.steps != null) h.steps = row.steps; if (row.sleep_min != null) h.sleep = row.sleep_min;
  queue({ op: 'upsert', t: 'health_daily', row, conflict: 'user_id,day' }); persist(); renderHome(); toast('انحفظ ✓');
});
$('homeBody').addEventListener('click', e => {
  const b = e.target.closest('[data-go]'); if (b) { if (b.dataset.go === 'diary') sel = today(); return setTab(b.dataset.go); }
  if (e.target.closest('#hWater')) {
    const t = today(), v = Math.min(9, (cache.water[t] || 0) + 1); cache.water[t] = v;
    queue({ op: 'upsert', t: 'water', row: { user_id: user.id, day: t, cups: v }, conflict: 'user_id,day' }); persist(); renderHome(); toast('💧 تمام، ' + v + ' علب');
  }
});

function renderMore() {
  const g = G();
  $('gK').value = g.kcal; $('gP').value = g.protein; $('gC').value = g.carbs; $('gF').value = g.fat;
  $('who').textContent = user ? user.email : '';
}

function render() {
  renderHeader(); renderSync();
  ({ home: renderHome, diary: renderDiary, workout: renderWorkout, weight: renderWeight, progress: renderProgress, plan: renderPlan, more: renderMore })[tab]();
}

// ---------- التبويبات والتاريخ ----------
function setTab(t) {
  tab = t;
  document.querySelectorAll('.tabbar button').forEach(x => x.classList.toggle('on', x.dataset.tab === t));
  document.querySelectorAll('.page').forEach(p => p.hidden = p.id !== 'pg-' + tab);
  scrollTo(0, 0); render(); savePos();
}
// ---------- حفظ مكانك في الصفحة (لما تطلع لبرنامج ثاني وترجع) ----------
function savePos() { try { localStorage.setItem('ft-pos', JSON.stringify({ tab, y: Math.round(scrollY), t: Date.now() })); } catch { } }
let posT; addEventListener('scroll', () => { clearTimeout(posT); posT = setTimeout(savePos, 250); }, { passive: true });
addEventListener('pagehide', savePos);
document.addEventListener('visibilitychange', () => { if (document.hidden) savePos(); });
// تحديث بالخلفية بدون ما يرجعك فوق، وصفحة التمرين ما تنعاد أبداً وأنت فيها
function softRender() {
  if (tab === 'workout' || document.querySelector('input:focus,textarea:focus')) { renderHeader(); renderSync(); return; }
  const y = scrollY; render(); scrollTo(0, y);
}
document.querySelector('.tabbar').addEventListener('click', e => { const b = e.target.closest('[data-tab]'); if (b) setTab(b.dataset.tab); });
$('gearB').addEventListener('click', () => setTab('more'));
const go = k => { sel = k; render(); ensureDay(k); };
$('prevD').addEventListener('click', () => go(shift(sel, -1)));
$('nextD').addEventListener('click', () => { if (sel < today()) go(shift(sel, 1)); });
$('dateL').addEventListener('click', () => { if (tab === 'diary' && sel !== today()) go(today()); });
$('pg-progress').addEventListener('click', e => {
  const b = e.target.closest('[data-d]'); if (!b) return;
  setTab('diary'); go(b.dataset.d);
});

// ---------- اليوميات ----------
let addMeal = 'b';
$('meals').addEventListener('click', e => {
  const a = e.target.closest('[data-add]');
  if (a) return openAdd(a.dataset.add);
  const li = e.target.closest('[data-e]');
  if (li) { const it = (cache.entries[sel] || []).find(x => x.id === li.dataset.e); if (it) openDetail(it, 'entry'); }
});

function openAdd(meal) {
  addMeal = meal;
  $('addTitle').textContent = 'إضافة إلى ' + MEAL_NAME[meal];
  $('q').value = ''; setSeg('list'); renderFoodList();
  $('addSheet').hidden = false; document.body.style.overflow = 'hidden';
}
function closeAdd() { $('addSheet').hidden = true; document.body.style.overflow = ''; }
$('addSheet').querySelector('[data-close]').addEventListener('click', closeAdd);
const setSeg = s => { document.querySelectorAll('#seg button').forEach(b => b.classList.toggle('on', b.dataset.s === s)); $('sList').hidden = s !== 'list'; $('sNew').hidden = s !== 'new'; };
$('seg').addEventListener('click', e => { const b = e.target.closest('[data-s]'); if (b) { setSeg(b.dataset.s); if (b.dataset.s === 'new') $('nName').focus(); } });

function recentFoods() {
  const seen = new Map();
  Object.keys(cache.entries).sort().reverse().forEach(d => (cache.entries[d] || []).slice().reverse().forEach(e => {
    const base = e.name.replace(/ ×[\d.]+$/, '');
    if (!seen.has(base) && !/ ×[\d.]+$/.test(e.name)) seen.set(base, { id: 'r' + e.id, name: e.name, kcal: e.kcal, protein: e.protein, carbs: e.carbs, fat: e.fat });
  }));
  return [...seen.values()].slice(0, 8);
}
let foodIndex = {};
function renderFoodList() {
  const q = $('q').value.trim().toLowerCase();
  const match = f => !q || f.name.toLowerCase().includes(q);
  const mine = cache.quicks.map(x => ({ ...x, mine: true })).filter(match);
  const planFirst = PLAN.filter(match).sort((a, b) => (b.meal === addMeal) - (a.meal === addMeal));
  const names = new Set([...cache.quicks, ...PLAN].map(f => f.name));
  const recent = q ? [] : recentFoods().filter(f => !names.has(f.name));
  foodIndex = {};
  const row = f => { foodIndex[f.id] = f; return `<li class="tap" data-f="${f.id}"><div class="t"><div>${esc(f.name)}${f.mine ? '<span class="tag">أكلاتي</span>' : ''}</div><span>${n(f.kcal)} سعرة · بروتين ${n1(f.protein)} جم</span></div><button class="plus" data-quick="${f.id}" aria-label="أضف">+</button></li>`; };
  const sec = (t, list) => list.length ? `<li class="sec">${t}</li>` + list.map(row).join('') : '';
  const html = sec('أكلاتي', mine) + sec('آخر شي أكلته', recent) + sec('وجبات خطتي', planFirst);
  $('foodList').innerHTML = html || `<li class="mute">ما لقيت "${esc(q)}". أضفه من "أكل جديد".</li>`;
}
$('q').addEventListener('input', renderFoodList);
$('foodList').addEventListener('click', e => {
  const p = e.target.closest('[data-quick]');
  if (p) { const f = foodIndex[p.dataset.quick]; if (f) { addFood(f, addMeal); closeAdd(); } return; }
  const li = e.target.closest('[data-f]');
  if (li) { const f = foodIndex[li.dataset.f]; if (f) openDetail(f, 'food'); }
});

$('newF').addEventListener('submit', e => {
  e.preventDefault();
  const name = $('nName').value.trim(); if (!name || $('nK').value === '') return;
  const f = { name: name.slice(0, 120), kcal: Math.max(0, Math.min(9999, Math.round(+$('nK').value || 0))), protein: Math.min(999, r1($('nP').value)), carbs: Math.min(999, r1($('nC').value)), fat: Math.min(999, r1($('nF').value)) };
  if ($('nSave').checked) {
    const row = { id: uuid(), user_id: user.id, ...f, created_at: new Date().toISOString() };
    cache.quicks.push(row); queue({ op: 'upsert', t: 'quick_meals', row });
  }
  addFood(f, addMeal);
  ['nName', 'nK', 'nP', 'nC', 'nF'].forEach(id => $(id).value = '');
  closeAdd();
});

// نافذة التفاصيل
let dItem = null, dMode = 'food', qty = 1;
function openDetail(item, mode) {
  dItem = item; dMode = mode; qty = 1;
  $('dName').textContent = item.name;
  $('servRow').hidden = mode !== 'food';
  const acts = $('dActs');
  if (mode === 'food') acts.innerHTML = (item.mine ? '<button class="btn danger" data-act="delq">حذف من أكلاتي</button>' : '') + '<button class="btn" data-act="add">أضف إلى ' + MEAL_NAME[addMeal] + '</button>';
  else acts.innerHTML = '<button class="btn danger" data-act="del">حذف</button><button class="btn ghost" data-act="close">إغلاق</button>';
  updDetail(); $('detail').hidden = false;
}
function updDetail() {
  const q = dMode === 'food' ? qty : 1;
  $('sVal').textContent = n1(q);
  $('dK').textContent = n(dItem.kcal * q);
  $('dMac').innerHTML = `<div class="p"><b>${n1(dItem.protein * q)}</b><span>بروتين جم</span></div><div class="c"><b>${n1((dItem.carbs || 0) * q)}</b><span>كارب جم</span></div><div class="f"><b>${n1((dItem.fat || 0) * q)}</b><span>دهون جم</span></div>`;
}
$('sMinus').addEventListener('click', () => { qty = Math.max(.5, qty - .5); updDetail(); });
$('sPlus').addEventListener('click', () => { qty = Math.min(10, qty + .5); updDetail(); });
$('detail').addEventListener('click', e => {
  if (e.target === $('detail')) { $('detail').hidden = true; return; }
  const b = e.target.closest('[data-act]'); if (!b) return;
  const a = b.dataset.act;
  if (a === 'add') { addFood(dItem, addMeal, qty); $('detail').hidden = true; closeAdd(); }
  else if (a === 'del') { delFood(dItem.id); $('detail').hidden = true; }
  else if (a === 'delq') {
    cache.quicks = cache.quicks.filter(x => x.id !== dItem.id);
    queue({ op: 'delete', t: 'quick_meals', match: { id: dItem.id } });
    $('detail').hidden = true; renderFoodList(); toast('انحذف من أكلاتي');
  } else $('detail').hidden = true;
});

// ---------- الماي ----------
$('cups').addEventListener('click', e => {
  const b = e.target.closest('[data-cup]'); if (!b) return;
  const i = +b.dataset.cup, cur = cache.water[sel] || 0, v = (i + 1 === cur) ? i : i + 1;
  cache.water[sel] = v;
  outbox = outbox.filter(o => !(o.t === 'water' && o.row.day === sel && !(syncing && o === outbox[0])));
  queue({ op: 'upsert', t: 'water', row: { user_id: user.id, day: sel, cups: v }, conflict: 'user_id,day' });
  renderDiary();
});

// ---------- التمرين ----------
let wkDay = (o => o && o.d === new Date().toDateString() ? o.w : new Date().getDay())(LS('ft-wkday', null)), short = LS('ft-short', false);
const exKey = name => name;
function lastFor(name) {
  const t = today();
  const days = Object.keys(cache.sets).filter(d => d < t && cache.sets[d].some(x => x.exercise === name)).sort();
  const d = days.at(-1); if (!d) return null;
  return { d, sets: cache.sets[d].filter(x => x.exercise === name).sort((a, b) => a.set_no - b.set_no) };
}
const fmtSet = x => (x.kg != null ? n1(x.kg) : '—') + '×' + (x.reps ?? '—');
function renderWorkout() {
  const td = new Date().getDay();
  $('wkDays').innerHTML = P.WEEK_ORDER.map(i => { const w = P.WORKOUTS[i]; return `<button data-wd="${i}" class="${i === wkDay ? 'on' : ''} ${i === td ? 'today' : ''} ${w.rest ? 'rest' : ''}"><b>${w.d}</b><span>${w.n}</span></button>`; }).join('');
  $('wkDays').querySelector('.on')?.scrollIntoView({ inline: 'center', block: 'nearest' });
  const w = P.WORKOUTS[wkDay];
  document.querySelectorAll('#energy button').forEach(b => b.classList.toggle('on', (b.dataset.e === 'short') === short));
  const head = document.querySelector('.wk-head');
  if (w.rest) {
    head.hidden = true; $('timer').hidden = true; $('saveSt').hidden = true;
    $('wkList').innerHTML = `<div class="card rest-day"><b>😴</b><h2>${w.d}: راحة</h2><p class="mute">استرجاع العضل يصير بالراحة.</p></div>`;
    $('wkTips').innerHTML = w.tips.map(t => `<li>${esc(t)}</li>`).join(''); return;
  }
  head.hidden = false; $('timer').hidden = false;
  $('wkTitle').textContent = w.t; $('wkTag').hidden = !w.opt;
  $('wkWarm').hidden = !w.w; $('wkWarm').innerHTML = '<b>🔥 ' + esc(P.WARMUP) + '</b>';
  const isToday = wkDay === td, done = cache.sets[today()] || [];
  $('wkList').innerHTML = w.ex.map((e, j) => {
    const off = short && j > 2, last = lastFor(e[0]);
    const rows = Array.from({ length: e[1] }, (_, s) => {
      const d = done.find(x => x.exercise === e[0] && x.set_no === s + 1), prev = last?.sets.find(x => x.set_no === s + 1);
      return `<div class="set ${d ? 'done' : ''}" data-ex="${j}" data-s="${s + 1}"><span class="no">${s + 1}</span>
        <input type="number" inputmode="decimal" step="0.5" min="0" max="500" class="kg" placeholder="${prev?.kg != null ? n1(prev.kg) : 'كجم'}" value="${d?.kg ?? ''}" ${off ? 'disabled' : ''}>
        <input type="number" inputmode="numeric" min="0" max="100" class="reps" placeholder="${prev?.reps ?? e[2]}" value="${d?.reps ?? ''}" ${off ? 'disabled' : ''}>
        <button class="ck" ${off ? 'disabled' : ''} aria-label="خلصت الجولة">✓</button></div>`;
    }).join('');
    const lk = last && [...last.sets].reverse().find(x => x.kg != null);
    return `<div class="card ex ${off ? 'off' : ''}"><h3><span class="exn">${j + 1}</span><span class="exname">${esc(e[0])}</span>${lk ? `<span class="lastkg">${n1(lk.kg)} كجم${lk.reps != null ? ' × ' + lk.reps : ''}</span>` : ''}</h3><div class="demo"><a target="_blank" rel="noopener" href="https://www.youtube.com/results?search_query=${encodeURIComponent((P.EN[e[0]]||e[0])+' exercise form')}">🎥 فيديو الطريقة</a><a target="_blank" rel="noopener" href="https://www.google.com/search?tbm=isch&q=${encodeURIComponent((P.EN[e[0]]||e[0])+' exercise form')}">🖼️ صور</a></div><div class="meta">${e[1]} جولات × ${e[2]} · راحة ${Math.floor(e[3] / 60)}:${pad(e[3] % 60)}</div>
      ${last ? `<div class="last">آخر مرة (${parse(last.d).getDate()}/${parse(last.d).getMonth() + 1}): ${last.sets.map(fmtSet).join(' · ')}</div>` : ''}
      <div class="sets"><div class="set-h"><span>#</span><span>الوزن كجم</span><span>العدات</span><span></span></div>${rows}</div></div>`;
  }).join('') + (isToday ? '' : `<p class="mute sm center">الجولات اللي تشيكها تنحفظ بتاريخ اليوم.</p>`);
  $('wkTips').innerHTML = w.tips.map(t => `<li>${esc(t)}</li>`).join('');
  wkProg(); paintSets();
}
function wkProg() {
  const w = P.WORKOUTS[wkDay]; if (w.rest) return;
  const done = cache.sets[today()] || []; let t = 0, d = 0;
  w.ex.forEach((e, j) => { if (short && j > 2) return; t += e[1]; d += done.filter(x => x.exercise === e[0] && x.set_no <= e[1]).length; });
  $('wkDone').textContent = `${d} / ${t} جولة`; $('wkBar').style.width = (t ? d / t * 100 : 0) + '%';
}
$('wkDays').addEventListener('click', e => { const b = e.target.closest('[data-wd]'); if (b) { wkDay = +b.dataset.wd; SS('ft-wkday', { d: new Date().toDateString(), w: wkDay }); renderWorkout(); } });
$('energy').addEventListener('click', e => { const b = e.target.closest('[data-e]'); if (b) { short = b.dataset.e === 'short'; SS('ft-short', short); renderWorkout(); } });
$('wkList').addEventListener('click', e => {
  const b = e.target.closest('.ck'); if (!b) return;
  const row = b.closest('.set'), ex = P.WORKOUTS[wkDay].ex[+row.dataset.ex], set_no = +row.dataset.s, day = today();
  const a = cache.sets[day] ||= [];
  const idx = a.findIndex(x => x.exercise === ex[0] && x.set_no === set_no);
  if (idx >= 0) {
    a.splice(idx, 1);
    queue({ op: 'delete', t: 'workout_sets', match: { user_id: user.id, day, exercise: ex[0], set_no } });
    row.classList.remove('done');
  } else {
    const kgI = row.querySelector('.kg'), rI = row.querySelector('.reps');
    const prevRow = row.previousElementSibling?.classList.contains('set') ? row.previousElementSibling : null;
    const pick = (inp, cls) => inp.value !== '' ? inp.value : (prevRow?.querySelector(cls).value || inp.placeholder);
    const kgV = pick(kgI, '.kg'), rV = pick(rI, '.reps');
    const kg = isFinite(+kgV) && kgV !== '' ? Math.min(500, r1(kgV)) : null;
    const reps = /^\d+$/.test(String(rV)) ? Math.min(100, +rV) : null;
    if (kg != null) kgI.value = kg; if (reps != null) rI.value = reps;
    const rowD = { user_id: user.id, day, exercise: ex[0], set_no, kg, reps, created_at: new Date().toISOString() };
    a.push(rowD);
    queue({ op: 'upsert', t: 'workout_sets', row: rowD, conflict: 'user_id,day,exercise,set_no' });
    row.classList.add('done'); startTimer(ex[3]);
  }
  persist(); wkProg(); paintSets();
});
// تعديل الوزن/العدات بعد ما تشيك الجولة ينحفظ بعد
$('wkList').addEventListener('change', e => {
  const inp = e.target.closest('.kg,.reps'); if (!inp) return;
  const row = inp.closest('.set');
  if (!row.classList.contains('done')) {
    // إذا عبّى الوزن والعدات، نحفظها على طول كأنه شيّك
    if (row.querySelector('.kg').value !== '' && row.querySelector('.reps').value !== '') row.querySelector('.ck').click();
    return;
  }
  const ex = P.WORKOUTS[wkDay].ex[+row.dataset.ex], set_no = +row.dataset.s, day = today();
  const a = cache.sets[day] ||= [], r = a.find(x => x.exercise === ex[0] && x.set_no === set_no); if (!r) return;
  const kgV = row.querySelector('.kg').value, rV = row.querySelector('.reps').value;
  r.kg = kgV !== '' && isFinite(+kgV) ? Math.min(500, r1(kgV)) : null;
  r.reps = /^\d+$/.test(rV) ? Math.min(100, +rV) : null;
  queue({ op: 'upsert', t: 'workout_sets', row: { user_id: user.id, day, exercise: ex[0], set_no, kg: r.kg, reps: r.reps }, conflict: 'user_id,day,exercise,set_no' });
  persist(); toast('انحفظ التعديل');
});
let tId = null;
// المؤقت يعتمد على وقت النهاية المحفوظ، فيكمل صح حتى لو طلعت من الموقع أو انعاد تحميله
function tick() {
  const t = $('timer'), end = LS('ft-timer', 0), left = Math.max(0, Math.round((end - Date.now()) / 1000));
  if (!end) return;
  $('tNum').textContent = Math.floor(left / 60) + ':' + pad(left % 60);
  if (left <= 0) {
    clearInterval(tId); tId = null; localStorage.removeItem('ft-timer');
    t.classList.remove('go'); t.classList.add('done'); $('tLab').textContent = 'يلا الجولة الجاية 💪';
    if (!document.hidden) navigator.vibrate?.(300);
  } else { t.classList.remove('done'); t.classList.add('go'); $('tLab').textContent = 'ارتاح، لا تستعجل'; }
}
function runTimer() { clearInterval(tId); tick(); if (LS('ft-timer', 0)) tId = setInterval(tick, 500); }
function startTimer(sec) { SS('ft-timer', Date.now() + sec * 1000); runTimer(); }
document.addEventListener('visibilitychange', () => { if (!document.hidden && LS('ft-timer', 0)) runTimer(); });
if (LS('ft-timer', 0) > Date.now()) setTimeout(runTimer, 0); else localStorage.removeItem('ft-timer');
$('tStop').addEventListener('click', () => { clearInterval(tId); localStorage.removeItem('ft-timer'); $('timer').classList.remove('go', 'done'); $('tNum').textContent = '0:00'; $('tLab').textContent = 'مؤقت الراحة يبدأ لما تشيك جولة'; });

// ---------- المدرب ----------
let chatLog = LS('ft-chat', []), chatBusy = false;
const CHIPS = ['كم باقي لي اليوم؟', 'وش أتعشى؟', 'تغديت رز 150 جم ودجاج 150 جم', 'وزني الصبح ', 'شربت 6 علب ماي', 'صدر اليوم: دامبل مائل 22.5 × 8، 8، 7'];
function renderChat() {
  const box = $('msgs');
  box.innerHTML = chatLog.length ? chatLog.map(m => `<div class="bub ${m.role === 'user' ? 'me' : 'ai'}${m.err ? ' err' : ''}">${esc(m.text)}</div>`).join('')
    : '<div class="hello"><b>🤖</b>أنا مدربك. قول لي وش أكلت أو وزنك أو تمرينك وأسجله لك وأقولك كم باقي، أو اسألني أي شي عن خطتك.</div>';
  if (chatBusy) box.insertAdjacentHTML('beforeend', '<div class="bub ai typing">يكتب</div>');
  $('chips').innerHTML = CHIPS.map(c => `<button type="button">${esc(c)}</button>`).join('');
  box.scrollTop = box.scrollHeight;
}
function openChat() { $('chat').hidden = false; document.body.style.overflow = 'hidden'; renderChat(); setTimeout(() => $('chatIn').focus(), 100); }
$('fab').addEventListener('click', openChat);
$('chat').querySelector('[data-close]').addEventListener('click', () => { $('chat').hidden = true; document.body.style.overflow = ''; });
$('chatClear').addEventListener('click', () => { if (confirm(T('تبدأ محادثة جديدة؟ (اللي سجلته يبقى محفوظ)'))) { chatLog = []; SS('ft-chat', chatLog); renderChat(); } });
$('chips').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; $('chatIn').value = b.textContent; $('chatIn').focus(); });
$('chatIn').addEventListener('input', e => { e.target.style.height = 'auto'; e.target.style.height = e.target.scrollHeight + 'px'; });
$('chatIn').addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey && !matchMedia('(pointer:coarse)').matches) { e.preventDefault(); $('chatF').requestSubmit(); } });
$('chatF').addEventListener('submit', async e => {
  e.preventDefault();
  const text = $('chatIn').value.trim(); if (!text || chatBusy) return;
  if (!navigator.onLine) { toast('ما فيه نت'); return; }
  const history = chatLog.filter(m => !m.err).slice(-16).map(m => ({ role: m.role, text: m.text }));
  chatLog.push({ role: 'user', text }); $('chatIn').value = ''; $('chatIn').style.height = 'auto';
  chatBusy = true; renderChat(); $('chatF').querySelector('.send').disabled = true;
  try {
    await flush();
    const { data, error } = await sb.functions.invoke('coach', { body: { message: text, history, now: today() } });
    if (error) throw error;
    chatLog.push({ role: 'assistant', text: data?.reply || 'تم ✓' });
    if (data?.changed) { try { await load(); } catch { } render(); }
  } catch (err) {
    console.warn(err);
    chatLog.push({ role: 'assistant', text: 'ما قدرت أوصل للمدرب، جرب مرة ثانية.', err: true });
  }
  chatLog = chatLog.slice(-60); SS('ft-chat', chatLog);
  chatBusy = false; $('chatF').querySelector('.send').disabled = false; renderChat();
});

// ---------- الخطة ----------
function renderPlan() {
  if ($('planBody').dataset.done) return;
  const sec = (title, body, open) => `<details class="card" ${open ? 'open' : ''}><summary>${title}</summary><div class="in">${body}</div></details>`;
  const ck = LS('ft-check', []);
  $('planBody').innerHTML =
    `<p class="mute sm" style="margin:0 4px 10px">${esc(P.GOAL_LINE)}</p>` +
    `<div class="p-targets">${P.TARGETS.map(([b, s]) => `<div><b>${b}</b><span>${s}</span></div>`).join('')}</div>` +
    sec('👨‍🍳 اقتراحات طبخات', P.RECIPE_CATS.map(([c, ic]) => { const rs = P.RECIPES.map((r, i) => [r, i]).filter(([r]) => r[8] === c || (c.startsWith('سريع') && r[9])); return rs.length ? `<h3 class="rc-cat">${ic} ${c}</h3>` + rs.map(([r, i]) => `<details class="sub-card rc"><summary><b>${esc(r[0])}</b><span class="mute sm">${r[2]} سعرة · ${r[3]} جم بروتين</span></summary><div class="rc-in"><b class="sm">المقادير</b><ul>${r[6].map(x => `<li>${esc(x)}</li>`).join('')}</ul><b class="sm">الطريقة</b><ol>${r[7].map(x => `<li>${esc(x)}</li>`).join('')}</ol><button class="btn rc-add" data-rc="${i}">➕ سجّلها لليوم</button></div></details>`).join('') : ''; }).join('') + `<p class="note">الأرقام لحصة وحدة. اضغط "سجّلها لليوم" بعد ما تاكلها.</p>`, true) +
    sec('🏋️ جدول التمرين', `<table class="tbl">${P.WEEK_ORDER.map(i => `<tr><td>${P.WORKOUTS[i].d}</td><td>${esc(P.WORKOUTS[i].t || 'راحة')}</td></tr>`).join('')}</table><p class="note">تسجّل أوزانك وعداتك من صفحة التمرين تحت.</p>`, true) +
    sec('🍽 يوم أكل من أكلك', `<p class="mute">${esc(P.MEAL_NOTE)}</p><div class="tl">${P.MEAL_DAY.map(m => `<div class="it"><div class="tm">${m[0]}<small>${m[1]}</small></div><div>${esc(m[2])}<div class="k">~${m[3]} سعرة · ${m[4]} جم بروتين</div></div></div>`).join('')}</div><p class="note">${esc(P.DRINKS_NOTE)}</p>`) +
    sec('🥗 قوالب العشا', P.DINNERS.map(d => `<div class="sub-card"><b>${d[0]}</b><span class="mute sm">${d[1]}</span><div>${esc(d[2])}</div></div>`).join('') + `<p class="note">${esc(P.DINNER_NOTE)}</p>`) +
    sec('🦾 كتف مرتاح بعد العملية', `<p>${esc(P.SHOULDER.intro)}</p>${P.SHOULDER.rules.map(r => `<div class="sub-card"><b>${r[0]}</b>${esc(r[1])}</div>`).join('')}<table class="tbl" style="margin-top:10px"><tr><td><b>بدل هذا</b></td><td><b>سوّ هذا</b></td></tr>${P.SHOULDER.swaps.map(r => `<tr><td>${esc(r[0])}</td><td>${esc(r[1])}</td></tr>`).join('')}</table>`) +
    sec('📈 التدرج وكسر الثبات', `<p>${esc(P.PROGRESSION.intro)}</p><table class="tbl"><tr><td><b>الحين</b></td><td><b>الجديد</b></td></tr>${P.PROGRESSION.rows.map(r => `<tr><td>${r[0]}</td><td>${r[1]}</td></tr>`).join('')}</table>`) +
    sec('⚡ الطاقة والنوم', P.ENERGY.map(r => `<div class="sub-card"><b>${r[0]} · ${r[1]}</b>${esc(r[2])}</div>`).join('')) +
    sec('💊 المكملات', P.SUPPS.map(r => `<div class="sub-card"><b><span class="pill ${r[3]}">${r[0]}</span>${r[1]}</b>${esc(r[2])}</div>`).join('') + `<div class="sub-card"><b>ديلود مخطط</b>${esc(P.DELOAD)}</div>`) +
    sec('📋 المتابعة كل جمعة', `<ul class="chk-list">${P.CHECKIN.list.map((c, i) => `<li><label><input type="checkbox" data-ck="${i}" ${ck[i] ? 'checked' : ''}>${c}</label></li>`).join('')}</ul><table class="tbl" style="margin-top:12px"><tr><td><b>اللي يصير</b></td><td><b>وش تسوي</b></td></tr>${P.CHECKIN.rules.map(r => `<tr><td>${r[0]}</td><td>${r[1]}</td></tr>`).join('')}</table>`) +
    `<p class="mute sm center" style="margin:14px 8px">${esc(P.DISCLAIMER)}</p>`;
  $('planBody').dataset.done = 1;
  $('planBody').addEventListener('click', e => { const b = e.target.closest('[data-rc]'); if (!b) return; const r = P.RECIPES[+b.dataset.rc]; sel = today(); addFood({ name: r[0].replace(/\s*\S*\p{Extended_Pictographic}\S*$/u, '').trim(), kcal: r[2], protein: r[3], carbs: r[4], fat: r[5] }, r[1]); });
  $('planBody').addEventListener('change', e => { const c = e.target.closest('[data-ck]'); if (!c) return; const a = LS('ft-check', []); a[+c.dataset.ck] = c.checked; SS('ft-check', a); });
}

// ---------- الوزن ----------
$('wF').addEventListener('submit', e => {
  e.preventDefault();
  const kg = r1($('wIn').value);
  if (!(kg >= 30 && kg <= 300)) { toast('اكتب وزن صحيح'); return; }
  const day = today();
  cache.weights[day] = kg;
  queue({ op: 'upsert', t: 'weights', row: { user_id: user.id, day, kg }, conflict: 'user_id,day' });
  render(); toast(`انحفظ ${n1(kg)} كجم ✓`); $('wIn').blur();
});
$('wList').addEventListener('click', e => {
  const b = e.target.closest('[data-wd]'); if (!b) return;
  const day = b.dataset.wd;
  if (!confirm(T(`تحذف وزن ${n1(cache.weights[day])} كجم؟`))) return;
  delete cache.weights[day];
  queue({ op: 'delete', t: 'weights', match: { user_id: user.id, day } });
  render();
});

// ---------- الحساب ----------
$('goalF').addEventListener('submit', e => {
  e.preventDefault();
  const g = { kcal: Math.round(+$('gK').value), protein: Math.round(+$('gP').value), carbs: Math.round(+$('gC').value), fat: Math.round(+$('gF').value) };
  cache.goals = g;
  queue({ op: 'upsert', t: 'settings', row: { user_id: user.id, goal_kcal: g.kcal, goal_protein: g.protein, goal_carbs: g.carbs, goal_fat: g.fat }, conflict: 'user_id' });
  toast('انحفظت الأهداف ✓');
});
$('pwF').addEventListener('submit', async e => {
  e.preventDefault();
  const err = $('pwErr'), btn = e.submitter || $('pwF').querySelector('button');
  err.style.color = ''; err.textContent = '';
  const oldP = $('pwOld').value, p1 = $('pwNew').value, p2 = $('pwNew2').value;
  if (p1.length < 8) { err.textContent = 'كلمة المرور الجديدة لازم 8 أحرف أو أكثر'; return; }
  if (p1 !== p2) { err.textContent = 'الجديدة وتأكيدها مو نفس الشي'; return; }
  if (p1 === oldP) { err.textContent = 'الجديدة نفس الحالية'; return; }
  btn.disabled = true;
  try {
    const chk = await sb.auth.signInWithPassword({ email: user.email, password: oldP });
    if (chk.error) { err.textContent = /invalid/i.test(chk.error.message) ? 'كلمة المرور الحالية غلط' : 'ما قدرت أتحقق: ' + chk.error.message; return; }
    const { error } = await sb.auth.updateUser({ password: p1 });
    if (error) { err.textContent = /weak|short|least/i.test(error.message) ? 'كلمة المرور ضعيفة، جرب وحدة أقوى' : 'ما تغيرت: ' + error.message; return; }
    $('pwF').reset(); err.style.color = 'var(--ok)'; err.textContent = 'تغيرت كلمة المرور ✓'; toast('تغيرت كلمة المرور ✓');
  } catch { err.textContent = 'تأكد من النت وجرب مرة ثانية'; }
  finally { btn.disabled = false; }
});
$('outB').addEventListener('click', async () => {
  if (!confirm(T(outbox.length ? 'فيه بيانات ما انحفظت للحين. تطلع؟' : 'تسجيل خروج؟'))) return;
  await sb.auth.signOut(); location.reload();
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
  } catch { toast('ما قدرت أنزل النسخة، تأكد من النت'); }
});

window.addEventListener('online', flush);
document.addEventListener('visibilitychange', () => { if (!document.hidden && user) { flush(); load().then(softRender).catch(() => { }); } });
setInterval(flush, 30000);
let lastDay = today();
setInterval(() => { if (today() !== lastDay) { if (sel === lastDay) sel = today(); lastDay = today(); softRender(); } }, 60000);

// ---------- صندوق الوارد (اللي يسجّله Claude من الشات) ----------
const hk = location.hash.match(/k=([A-Za-z0-9_-]{43})/);
if (hk) { localStorage.setItem('ft-inbox-key', hk[1]); history.replaceState(null, '', location.pathname); }
const b64 = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
let pulling = false;
async function pullInbox() {
  if (pulling || !user) return; pulling = true;
  try {
    const { data: { user: u } } = await sb.auth.getUser();
    const meta = u?.user_metadata || {};
    let k = localStorage.getItem('ft-inbox-key') || meta.inbox_key;
    if (!k) return;
    if (meta.inbox_key !== k) await sb.auth.updateUser({ data: { inbox_key: k } });
    localStorage.setItem('ft-inbox-key', k);
    const res = await fetch('inbox.enc?t=' + Date.now(), { cache: 'no-store' });
    if (!res.ok) return;
    const { iv, ct } = await res.json();
    const ck = await crypto.subtle.importKey('raw', b64(k), 'AES-GCM', false, ['decrypt']);
    const box = JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b64(iv) }, ck, b64(ct))));
    // نسجّل العملية "منتهية" بس بعد ما تنحفظ فعلاً في قاعدة البيانات (مو بس في طابور الجهاز)
    if (meta.body && JSON.stringify(meta.body) !== JSON.stringify(cache.body)) { cache.body = meta.body; persist(); if (tab === 'weight') { renderBody(); renderMeasure(); } }
    const DONE = 'inbox_ok', CUT = '2026-12-15';
    const first = !Array.isArray(meta[DONE]);
    const done = new Set(meta[DONE] || []);
    const dayOf = o => (o.row || o.match || {}).day;
    if (first) for (const o of box.ops || []) if (dayOf(o) && dayOf(o) < CUT) done.add(o.id);
    const fresh = (box.ops || []).filter(o => !done.has(o.id));
    if (!fresh.length) { if (first) await sb.auth.updateUser({ data: { [DONE]: [...done] } }); return; }
    const toOp = o => o.t === 'delete' ? { op: 'delete', t: o.table, match: { ...o.match, user_id: user.id } }
      : { op: 'upsert', t: o.t, row: { ...o.row, user_id: user.id }, conflict: { weights: 'user_id,day', water: 'user_id,day', health_daily: 'user_id,day', workout_sets: 'user_id,day,exercise,set_no' }[o.t] };
    let n = 0;
    for (const o of fresh) {
      if (o.t === 'body') { try { await saveBody(o.row.day, o.row); done.add(o.id); n++; } catch (e) { console.warn('inbox body', e); break; } continue; }
      const op = toOp(o);
      try { await runOp(op); done.add(o.id); n++; outbox = outbox.filter(x => !(x.t === op.t && x.row?.id && x.row.id === op.row?.id)); }
      catch (e) { console.warn('inbox op', o.id, e); break; }
      reapplyOne(op);
    }
    const keep = (box.ops || []).map(o => o.id).filter(id => done.has(id));
    await sb.auth.updateUser({ data: { [DONE]: keep } });
    persist(); softRender();
    if (n) toast(`تمت إضافة ${n} سجل من Claude`);
  } catch (e) { console.warn('inbox', e); } finally { pulling = false; }
}
document.addEventListener('visibilitychange', () => { if (!document.hidden && user) pullInbox(); });
setInterval(() => { if (!document.hidden && user) pullInbox(); }, 60000);
// ---------- الدخول ----------
$('authF').addEventListener('submit', async e => {
  e.preventDefault(); $('aErr').textContent = '';
  const { error } = await sb.auth.signInWithPassword({ email: $('aEmail').value.trim(), password: $('aPass').value });
  if (error) $('aErr').textContent = /invalid/i.test(error.message) ? 'الإيميل أو كلمة المرور غلط' : 'ما قدرت أدخل: ' + error.message;
});
async function start(session) {
  user = session.user;
  if (LS('ft-user', null) !== user.id) { outbox = outbox.filter(o => (o.row?.user_id ?? user.id) === user.id); cache.entries = {}; cache.weights = {}; cache.quicks = []; SS('ft-user', user.id); }
  const pos = LS('ft-pos', null), back = pos && Date.now() - pos.t < 3 * 3600e3;
  if (back && pos.tab) { tab = pos.tab; document.querySelectorAll('.tabbar button').forEach(x => x.classList.toggle('on', x.dataset.tab === tab)); document.querySelectorAll('.page').forEach(p => p.hidden = p.id !== 'pg-' + tab); }
  show('app'); render(); if (back) scrollTo(0, pos.y);
  try { await load(); } catch { toast('أشتغل من النسخة المحلية، بيحفظ لما يرجع النت'); }
  { const y = scrollY; render(); scrollTo(0, back && y < 5 ? pos.y : y); } flush(); pullInbox();
}
let started = false;
sb.auth.onAuthStateChange((ev, session) => {
  if (session && !started) { started = true; setTimeout(() => start(session)); }
  else if (!session && !started) show('auth');
});

// ---------- تحديث تلقائي لما ينزل إصدار جديد ----------
const MY_V = (import.meta.url.match(/[?&]v=(\d+)/) || [])[1];
async function checkUpdate() {
  try {
    const h = await (await fetch('index.html?t=' + Date.now(), { cache: 'no-store' })).text();
    const v = (h.match(/app\.js\?v=(\d+)/) || [])[1];
    if (v && MY_V && +v > +MY_V) { newV = v; showUpd(); }
  } catch { }
}
// ما نعيد تحميل الصفحة من نفسنا وأنت شغّال؛ يطلع زر صغير وتضغطه وقت ما تبي
let newV = null;
function showUpd() {
  if ($('updB')) return;
  const b = document.createElement('button'); b.id = 'updB'; b.className = 'upd-b'; b.textContent = '🔄 فيه تحديث جديد، اضغط';
  b.onclick = () => { savePos(); location.replace(location.pathname + '?v=' + newV); };
  document.body.appendChild(b);
}
document.addEventListener('visibilitychange', () => { if (!document.hidden) checkUpdate(); });
setTimeout(checkUpdate, 3000);
