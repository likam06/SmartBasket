/* SmartBasket AI — логика приложения */
{
'use strict';
const T = I18N.ru, MT = T.meals, DAYS = T.days, DS = T.ds, UN = T.units, TAGN = T.tags;
const P = PRODUCTS.map(([id, n, c, u, pk, l, t, col, w, al]) => ({ id, n, c, u, pk, l: !!l, t: t ? t.split(' ') : [], col, w: w || 0, al: al || '' }));
const PM = Object.fromEntries(P.map(p => [p.id, p]));
const ALGS = ['gluten', 'milk', 'egg', 'peanut', 'nuts', 'fish', 'shellfish', 'soy', 'sesame', 'celery', 'mustard'];
const STAPLES = ['salt', 'spices', 'oil', 'sugar', 'flour', 'vinegar', 'tomato_paste', 'rice', 'pasta', 'buckwheat'];
const MEALK = ['breakfast', 'lunch', 'dinner', 'snack'];
const CURS = ['MDL', 'RON', 'UAH', 'EUR', 'USD'];
/* Ключевые слова для проверки ингредиентов, которых нет в справочнике (страховка поверх тегов) */
const KW = {
  gluten: /пшени|мук[аиоу]|хлеб|батон|багет|макарон|спагетти|лапш|вермишел|булгур|манн|манк|кускус|ячне|ячмен|перлов|ржан|лаваш|сухар|панировк|печенье|тесто|пельмен|вареник|овсян|пицц|тортилья/,
  milk: /молок|молоч|сливк|сливоч|сыр|творог|творож|кефир|сметан|йогурт|брынз|ряженк|моцарел|пармезан|сгущ|лактоз|сыворот|рикотт|маскарпоне/,
  egg: /яйц|яичн|майонез|желтк/,
  peanut: /арахис/,
  nuts: /орех|миндал|фундук|кешью|фисташ|пекан|нутелл/,
  fish: /рыб|хек|минта|лосос|с[её]мг|тунец|тунц|скумбр|сельд|треск|горбуш|кильк|шпрот|анчоус|форел|карп|судак|пикш|икра|икры/,
  shellfish: /кревет|миди|кальмар|краб|морепродукт|осьмин|устриц|омар/,
  soy: /соев|(^|[^а-яё])соя|тофу|эдамам/,
  sesame: /кунжут|тахин|хумус/,
  celery: /сельдере/,
  mustard: /горчиц|майонез/,
  meat: /мяс|куриц|курин|цыпл|свин|говя|телят|баран|ягн[её]н|индейк|индюш|фарш|колбас|сосиск|сардельк|ветчин|бекон|(^|[^а-яё])сало|печ[её]нк|печень(?!е)|утк[аиу]|гусь|гусин|кролик|грудинк|окорок|пельмен/,
  honey: /(^|[^а-яё])м[её]д/
};

/* ---------- утилиты ---------- */
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pad = n => String(n).padStart(2, '0');
const isoD = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const parseD = s => { const [y, m, d] = String(s || '').split('-').map(Number); return new Date(y || 1970, (m || 1) - 1, d || 1); };
const today = () => isoD(new Date());
const addDays = (s, n) => { const d = parseD(s); d.setDate(d.getDate() + n); return isoD(d); };
const monday = () => { const x = new Date(); x.setHours(0, 0, 0, 0); x.setDate(x.getDate() - (x.getDay() + 6) % 7); return isoD(x); };
const fmtD = (s, o) => parseD(s).toLocaleDateString('ru-RU', o || { day: 'numeric', month: 'short' });
const daysBetween = (a, b) => Math.round((parseD(b) - parseD(a)) / 864e5);
const isDate = s => /^\d{4}-\d{2}-\d{2}$/.test(String(s || ''));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const clone = o => o == null ? o : JSON.parse(JSON.stringify(o));
const num = (n, d = 0) => ((+n || 0) === 0 ? 0 : +n).toLocaleString('ru-RU', { maximumFractionDigits: d });
const cur = () => CURS.includes(S.profile?.cur) ? S.profile.cur : 'MDL';
const C = () => COUNTRIES[S.profile?.country] || COUNTRIES.OT;
const money = n => num(Math.round(+n || 0)) + '\u00a0' + cur();
const money2 = n => num(n, 2) + '\u00a0' + cur();
const moneyC = (n, c) => num(Math.round(+n || 0)) + '\u00a0' + (CURS.includes(c) ? c : cur());
const unitOf = k => PM[k]?.u || S.prices[Object.keys(S.prices).find(x => x.startsWith(k + '|'))]?.u || 'kg';
const plural = (n, f) => { const a = Math.abs(n) % 100, b = a % 10; return f[a > 10 && a < 20 ? 2 : b === 1 ? 0 : b >= 2 && b <= 4 ? 1 : 2]; };
const ICON = {
  swap: '<svg class="i" viewBox="0 0 24 24"><path d="M4 8h14l-4-4M20 16H6l4 4"/></svg>',
  heart: '<svg class="i" viewBox="0 0 24 24"><path d="M12 20s-7-4.4-9.3-8.6A5.2 5.2 0 0 1 12 6.3a5.2 5.2 0 0 1 9.3 5.1C19 15.6 12 20 12 20z"/></svg>'
};

/* ---------- состояние ---------- */
const DEF = () => ({ profile: null, stores: [], customStores: [], pantry: {}, settings: { mode: 'cheap', penalty: 30, theme: 'system', group: 'store' },
  prices: {}, alerts: [], est: {}, plan: null, checks: {}, paid: {}, hist: [], favs: [] });
let S = DEF();
const U = { onb: 0, draft: null, day: 0, seg: 'list', chat: [], busy: null, undo: [], opts: null, optCtx: null, rev: null, pending: null, notes: '', tbl: 'list' };
let AI = null, AIimg = null, AItools = false, DL = null, col = null, cloud = 'connecting';
/* Общие данные (только чтение): каталог цен магазинов, который обновляет служебный ИИ‑агент, и библиотека фото блюд */
let CAT = {}, CATMETA = null, CATSTATE = 'loading', PHOTOS = [], PHM = {};
const VT = document.documentElement.getAttribute('data-theme');

function norm() {
  const d = DEF();
  for (const k of Object.keys(d)) if (S[k] == null) S[k] = d[k];
  S.settings = { ...d.settings, ...S.settings };
  if (S.profile) {
    const p = S.profile;
    p.meals = (p.meals || []).filter(m => MEALK.includes(m)); if (!p.meals.length) p.meals = ['breakfast', 'lunch', 'dinner'];
    p.persons = Math.max(1, Math.min(12, +p.persons || 2)); p.alg = (p.alg || []).filter(a => ALGS.includes(a));
    p.budget = Math.max(0, +p.budget || 0); if (!CURS.includes(p.cur)) p.cur = C().cur;
    if (!T.diets.some(x => x[0] === p.diet)) p.diet = 'any';
  }
  S.hist.sort((a, b) => String(b.start).localeCompare(String(a.start)));
}

/* ---------- хранение: аккаунт Claude (db) + кэш в браузере ---------- */
const DOCS = {
  state: () => ({ profile: S.profile, stores: S.stores, customStores: S.customStores, pantry: S.pantry, settings: S.settings }),
  plan: () => ({ plan: S.plan, checks: S.checks, paid: S.paid, est: S.est }),
  prices: () => ({ prices: S.prices, alerts: S.alerts })
};
const LK = 'smartbasket.v1', LKC = 'smartbasket.shared.v1';
function localSave() { try { localStorage.setItem(LK, JSON.stringify({ state: DOCS.state(), plan: DOCS.plan(), prices: DOCS.prices(), hist: S.hist, favs: S.favs })); } catch {} }
function localLoad() {
  try { const o = JSON.parse(localStorage.getItem(LK) || 'null'); if (!o) return false; Object.assign(S, o.state, o.plan, o.prices); S.hist = o.hist || []; S.favs = o.favs || []; return true; } catch { return false; }
}
const W = {};
function save(...docs) {
  localSave(); if (!col) return;
  for (const d of docs) { const w = W[d] || (W[d] = {}); clearTimeout(w.t); w.t = setTimeout(() => flush(d), 600); }
}
async function flush(d) {
  if (!col) return; const w = W[d] || (W[d] = {});
  if (w.busy) { w.again = 1; return; }
  w.busy = 1;
  try { await col.doc(d).set(clone(DOCS[d]())); } catch (e) { dbErr(e); }
  w.busy = 0; if (w.again) { w.again = 0; flush(d); }
}
async function writeDoc(id, data) { localSave(); if (!col) return; try { await col.doc(id).set(clone(data)); } catch (e) { dbErr(e); } }
async function delDoc(id) { localSave(); if (!col) return; try { await col.doc(id).delete(); } catch (e) { dbErr(e); } }
function dbErr(e) {
  const c = e?.code;
  if (c === 'quota_exceeded') toast('Хранилище заполнено: удалите старые недели в истории');
  else if (c === 'revoked' || c === 'not_granted' || c === 'invalid_argument') { col = null; cloud = 'local'; syncLabel(); toast('Не удалось сохранить в аккаунт — данные сохраняются в браузере'); }
}
async function connect() {
  const cl = window.claude;
  if (!cl?.use) { cloud = 'local'; CATSTATE = Object.keys(CAT).length ? 'cache' : 'none'; syncLabel(); render(); return; }
  let db = null, user = null;
  try { [db, user] = await Promise.all([cl.use('db'), cl.use('user')]); } catch {}
  if (db) loadShared(db); else { CATSTATE = Object.keys(CAT).length ? 'cache' : 'none'; render(); }
  let id = null; try { id = user ? await user.id() : null; } catch {}
  if (!db || !id) { cloud = 'local'; syncLabel(); return; }
  const c = db.collection('data/users/' + id);
  const tm = setTimeout(() => { if (cloud === 'connecting') { cloud = 'slow'; syncLabel(); } }, 10000);
  try {
    const snap = await c.get(); clearTimeout(tm);
    if (snap.empty) {
      if (snap.metadata?.fromCache) { cloud = 'local'; syncLabel(); return; }
      col = c; cloud = 'cloud';
      if (S.profile) { for (const k of Object.keys(DOCS)) flush(k); for (const h of S.hist) writeDoc('h_' + h.id, h); for (const f of S.favs) writeDoc('f_' + f.id, f); }
    } else {
      const keepUI = !!S.profile;
      S = DEF(); S.hist = []; S.favs = [];
      for (const d of snap.docs) {
        const v = d.data(); if (!v) continue;
        if (d.id === 'state' || d.id === 'plan' || d.id === 'prices') Object.assign(S, clone(v));
        else if (d.id.startsWith('h_')) S.hist.push(clone(v));
        else if (d.id.startsWith('f_')) S.favs.push(clone(v));
      }
      norm(); col = c; cloud = 'cloud'; localSave();
      if (!keepUI && S.profile) U.day = dayIdx();
    }
  } catch { clearTimeout(tm); cloud = 'local'; }
  render();
}
function setShared(cats, meta, lib) {
  CAT = {};
  for (const d of cats || []) if (d && typeof d.store === 'string' && d.items && typeof d.items === 'object') CAT[d.store.slice(0, 40)] = d;
  CATMETA = meta && typeof meta === 'object' ? meta : null;
  PHOTOS = (Array.isArray(lib?.items) ? lib.items : []).filter(p => p && /^[\w-]{2,40}$/.test(p.id) && /^\/_blob\/[\w-]+$/.test(p.u || '')).slice(0, 500);
  PHM = Object.fromEntries(PHOTOS.map(p => [p.id, p]));
}
function localShared() {
  try { const o = JSON.parse(localStorage.getItem(LKC) || 'null'); if (o) setShared(o.cat, o.meta, o.lib); } catch {}
}
async function loadShared(db) {
  const tm = setTimeout(() => { if (CATSTATE === 'loading') { CATSTATE = 'slow'; render(); } }, 10000);
  try {
    const [cs, ps] = await Promise.all([db.collection('catalog').get(), db.doc('photos/library').get()]);
    clearTimeout(tm);
    if (cs.empty && cs.metadata?.fromCache) { CATSTATE = Object.keys(CAT).length ? 'cache' : 'none'; render(); return; }
    const docs = cs.docs.map(d => ({ id: d.id, v: clone(d.data()) }));
    const lib = ps.exists ? clone(ps.data()) : (ps.metadata?.fromCache ? { items: PHOTOS } : null);
    setShared(docs.filter(d => d.id !== '_meta').map(d => d.v), docs.find(d => d.id === '_meta')?.v, lib);
    CATSTATE = 'ok';
    try { localStorage.setItem(LKC, JSON.stringify({ cat: Object.values(CAT), meta: CATMETA, lib: { items: PHOTOS } })); } catch {}
  } catch { clearTimeout(tm); CATSTATE = Object.keys(CAT).length ? 'cache' : 'none'; }
  render();
}
async function connectAI() {
  const cl = window.claude;
  try { AI = cl?.use ? await cl.use('sample') : null; } catch { AI = null; }
  if (AI) { try { const l = await AI.limits(); AIimg = l?.images || null; AItools = !!l?.tools; } catch {} }
  render();
}
function syncLabel() {
  const el = $('#sync'); if (!el) return;
  el.textContent = { cloud: 'Сохранено в аккаунте', local: 'Сохранено в этом браузере', slow: 'Хранилище отвечает медленно', connecting: 'Подключение…' }[cloud] || '';
}

/* ---------- иллюстрации блюд ---------- */
function hash(s) { let h = 2166136261; for (const ch of String(s)) { h ^= ch.codePointAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
function rng(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const f1 = n => Math.round(n * 10) / 10;
function blob(cx, cy, r, R, sq = .78) {
  const n = 8, pts = [];
  for (let k = 0; k < n; k++) { const a = k / n * Math.PI * 2 + R(); const rr = r * (0.8 + R() * 0.34); pts.push([cx + Math.cos(a) * rr, cy + Math.sin(a) * rr * sq]); }
  const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  const s = mid(pts[n - 1], pts[0]); let d = `M${f1(s[0])} ${f1(s[1])}`;
  for (let k = 0; k < n; k++) { const m = mid(pts[k], pts[(k + 1) % n]); d += `Q${f1(pts[k][0])} ${f1(pts[k][1])} ${f1(m[0])} ${f1(m[1])}`; }
  return d + 'Z';
}
const SKIP_ART = ['salt', 'spices', 'oil', 'olive_oil', 'sugar', 'vinegar', 'soy_sauce'];
function plate(r) {
  const h = hash(r ? r.t : 'empty'), R = rng(h), bg = `var(--pb${h % 5})`;
  let food = '';
  if (r) {
    const items = r.ing.filter(x => !SKIP_ART.includes(x.i)).map(x => { const p = PM[x.i]; return { c: p?.col || '#c8a27a', w: toBase(p, x.q, x.u) * (p?.u === 'pcs' ? (p.w || .1) : 1), i: x.i }; })
      .sort((a, b) => b.w - a.w).slice(0, 5);
    const spots = [[94, 82, 27], [124, 70, 17], [118, 98, 16], [70, 66, 15], [72, 98, 14]];
    items.forEach((it, k) => {
      const [cx, cy, rr] = spots[k]; const d = blob(cx, cy, rr, R);
      food += `<path d="${d}" fill="#000" opacity=".16" transform="translate(2 3)"/><path d="${d}" fill="${it.c}"/><path d="${blob(cx - rr * .3, cy - rr * .32, rr * .42, R)}" fill="#fff" opacity=".28"/>`;
      for (let j = 0; j < 4; j++) food += `<ellipse cx="${f1(cx + (R() - .5) * rr)}" cy="${f1(cy + (R() - .5) * rr * .6)}" rx="1.6" ry="1.1" fill="#000" opacity=".13"/>`;
    });
    if (r.ing.some(x => x.i === 'greens')) for (let j = 0; j < 6; j++) { const x = 70 + R() * 60, y = 64 + R() * 34; food += `<ellipse cx="${f1(x)}" cy="${f1(y)}" rx="3.4" ry="1.6" transform="rotate(${Math.round(R() * 180)} ${f1(x)} ${f1(y)})" fill="#3d8a33"/>`; }
  }
  return `<svg class="plate" viewBox="0 0 200 150" role="img" aria-label="${esc(r ? 'Иллюстрация блюда: ' + r.t : 'Пустая тарелка')}"><rect width="200" height="150" fill="${bg}"/>
<ellipse cx="106" cy="90" rx="74" ry="52" fill="#000" opacity=".13"/><ellipse cx="100" cy="80" rx="74" ry="52" fill="#fbfaf6"/><ellipse cx="100" cy="82" rx="56" ry="38" fill="#efebe2"/>
<path d="M33 70 A74 52 0 0 1 118 28.6" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round"/>${food}
<g fill="var(--metal)"><rect x="184" y="44" width="5" height="78" rx="2.5"/><rect x="180" y="26" width="2" height="22" rx="1"/><rect x="185.5" y="26" width="2" height="22" rx="1"/><rect x="191" y="26" width="2" height="22" rx="1"/><path d="M180 44h13v4a6 6 0 0 1-13 0z"/><path d="M12 24c6 4 7 26 6 40h-5z"/><rect x="12.5" y="62" width="5" height="62" rx="2.5"/></g></svg>`;
}
/* Фото блюда из библиотеки (Pexels) с подписью автора; без подходящего фото — иллюстрация */
function photoOf(r) {
  const p = r && r.ph ? PHM[r.ph] : null; if (!p) return null;
  const f = forb(); if ((p.tg || []).some(t => f.has(t))) return null;
  return p;
}
function pic(r, link) {
  const p = photoOf(r); if (!p) return plate(r);
  const by = esc(p.by || 'автор не указан');
  const cr = link && /^https:\/\//.test(p.pg || '') ? `<a class="cr" href="${esc(p.pg)}" target="_blank" rel="noopener noreferrer">Фото: ${by} / Pexels</a>` : `<span class="cr">Фото: ${by} / Pexels</span>`;
  return `<span class="ph">${plate(r)}<img src="${esc(p.u)}" alt="${esc(r.t)}" loading="lazy" decoding="async">${cr}</span>`;
}
function basket() {
  return `<svg viewBox="0 0 320 240" role="img" aria-label="Корзина с продуктами"><ellipse cx="164" cy="224" rx="124" ry="11" fill="#000" opacity=".2"/>
<path d="M74 122C82 22 238 22 246 122" fill="none" stroke="#7a4d22" stroke-width="13" stroke-linecap="round"/><path d="M76 118C85 30 233 30 242 118" fill="none" stroke="#c48a4f" stroke-width="4" stroke-linecap="round"/>
<g transform="rotate(-26 128 92)"><rect x="66" y="78" width="128" height="28" rx="14" fill="#d18f45"/><rect x="72" y="80" width="116" height="9" rx="4.5" fill="#f3c98a" opacity=".85"/><path d="M94 84l9 17M122 84l9 17M150 84l9 17" stroke="#a8682b" stroke-width="3.5" stroke-linecap="round"/></g>
<rect x="200" y="56" width="42" height="72" fill="#f7f6f0"/><path d="M200 56l21-18 21 18z" fill="#e4e2d8"/><rect x="200" y="56" width="13" height="72" fill="#000" opacity=".07"/><rect x="204" y="80" width="34" height="20" rx="2" fill="#1d6fb0"/><rect x="209" y="86" width="20" height="3" fill="#fff" opacity=".8"/>
<path d="M132 118c-6-24 10-38 22-30 2-16 24-16 26 2 14-6 24 10 14 28z" fill="#3f8f3a"/><path d="M140 112c0-14 8-20 16-16" fill="none" stroke="#7cc46a" stroke-width="3" stroke-linecap="round"/>
<circle cx="182" cy="116" r="23" fill="#e8432e"/><path d="M182 116m-23 0a23 23 0 0 0 40 15" fill="#000" opacity=".12"/><ellipse cx="174" cy="106" rx="7" ry="4.5" fill="#fff" opacity=".35"/><path d="M182 94l4 5 6-2-4 5 3 5-6-2-4 4 0-5-6-2 6-2z" fill="#2f7a2a"/>
<circle cx="104" cy="120" r="19" fill="#c8312b"/><ellipse cx="98" cy="111" rx="5" ry="3.4" fill="#fff" opacity=".35"/><path d="M104 102c1-6 4-8 7-9" stroke="#5a3a1a" stroke-width="3" fill="none" stroke-linecap="round"/>
<path d="M50 120H270L248 216H72z" fill="#b8793d"/><path d="M204 132H266L248 216H196z" fill="#000" opacity=".13"/>
<path d="M48 116H272L268 136H52z" fill="#8a5a2b"/><path d="M52 118H268" stroke="#c48a4f" stroke-width="3"/>
<path d="M62 158H258M68 184H252M72 206H247" stroke="#8a5a2b" stroke-width="4" opacity=".7"/><path d="M96 136l6 80M130 136l3 80M164 136v80M198 136l-3 80M232 136l-6 80" stroke="#8a5a2b" stroke-width="3" opacity=".45"/></svg>`;
}

/* ---------- продукты, единицы, ограничения ---------- */
const ik = x => x.i ? x.i : 'n:' + String(x.n || '').toLowerCase().trim();
const ingName = x => x.i && PM[x.i] ? PM[x.i].n : String(x.n || '');
const nameOfKey = k => PM[k]?.n || Object.values(S.prices).find(e => e.k === k)?.n || k.replace(/^n:/, '');
function toBase(p, q, u) {
  q = +q || 0;
  if (!p) return u === 'pcs' ? q : q / 1000;
  if (p.u === 'pcs') return u === 'pcs' ? q : q / 1000 / (p.w || 0.1);
  if (u === 'pcs') return q * (p.w || 0.1);
  return q / 1000;
}
const baseUnit = x => PM[x.i] ? PM[x.i].u : (x.u === 'pcs' ? 'pcs' : x.u === 'ml' ? 'l' : 'kg');
function fq(q, u) {
  if (u === 'kg') return q < 1 ? num(Math.max(10, Math.round(q * 100) * 10)) + ' г' : num(q, 2) + ' кг';
  if (u === 'l') return q < 1 ? num(Math.max(10, Math.round(q * 100) * 10)) + ' мл' : num(q, 2) + ' л';
  return num(Math.ceil(q - 1e-6)) + ' шт';
}
function fqi(x) {
  if (x.u === 'pcs') return num(x.q, 1) + ' шт';
  if (x.q >= 1000) return num(x.q / 1000, 2) + (x.u === 'ml' ? ' л' : ' кг');
  return num(x.q) + (x.u === 'ml' ? ' мл' : ' г');
}
/* КБЖУ: граммы ингредиента и пищевая ценность блюда */
function gramsOf(x) {
  const p = PM[x.i];
  if (!p) return x.u === 'pcs' ? x.q * (+x.w || 100) : x.q;
  const b = toBase(p, x.q, x.u);
  if (p.u === 'pcs') return b * (p.w || 0.1) * 1000;
  if (p.u === 'l') return b * 1000 * (DENS[p.id] || 1);
  return b * 1000;
}
function nutr(r) {
  const t = [0, 0, 0, 0], miss = [];
  for (const x of r.ing) {
    const n = x.i ? NUTR[x.i] : (Array.isArray(x.kb) && x.kb.length === 4 ? x.kb : null);
    if (!n) { miss.push(ingName(x)); continue; }
    const g = gramsOf(x) / 100; for (let j = 0; j < 4; j++) t[j] += (+n[j] || 0) * g;
  }
  const s = Math.max(1, r.serv || 1);
  return { all: t, one: t.map(v => v / s), miss };
}
const kcal1 = r => Math.round(nutr(r).one[0]);
function forb() { const s = new Set(S.profile?.alg || []); (DIET_FORB[S.profile?.diet] || []).forEach(t => s.add(t)); return s; }
function stems() {
  return (S.profile?.dislikes || '').toLowerCase().split(/[,;\n]+/).map(w => w.trim()).filter(w => w.length >= 3)
    .map(w => w.length > 5 ? w.slice(0, -2) : w.length > 4 ? w.slice(0, -1) : w);
}
function ingTags(x) {
  const p = PM[x.i], s = new Set(p ? p.t : []);
  (Array.isArray(x.a) ? x.a : []).forEach(t => s.add(String(t)));
  const nm = (ingName(x) + ' ' + (p?.al || '')).toLowerCase();
  for (const t in KW) if (KW[t].test(nm)) s.add(t);
  return s;
}
function check(r) {
  const f = forb(), st = stems(), bad = [];
  for (const x of r.ing) {
    const tg = ingTags(x), nm = (ingName(x) + ' ' + (PM[x.i]?.al || '')).toLowerCase();
    for (const t of f) if (tg.has(t)) bad.push(`${ingName(x)}: ${TAGN[t] || t}`);
    for (const s of st) if (nm.includes(s)) bad.push(`${ingName(x)}: в списке нелюбимых`);
  }
  const tl = String(r.t || '').toLowerCase();
  for (const s of st) if (tl.includes(s)) bad.push(`название содержит «${s}»`);
  return [...new Set(bad)];
}
function normR(r) {
  if (!r || typeof r !== 'object') return null;
  return fixPh(normR0(r));
}
function normR0(r) {
  const ing = (Array.isArray(r.ing) ? r.ing : []).map(x => {
    if (!x || typeof x !== 'object') return null;
    const known = x.i && PM[x.i];
    const o = { i: known ? x.i : null, n: known ? '' : String(x.n || x.i || '').slice(0, 60), q: Math.abs(+x.q) || 0, u: ['g', 'ml', 'pcs'].includes(x.u) ? x.u : 'g',
      p: Math.abs(+x.p) || 0, a: Array.isArray(x.a) ? x.a.map(String).slice(0, 10) : [] };
    if (!known && Array.isArray(x.kb) && x.kb.length === 4 && x.kb.every(v => +v >= 0 && +v < 1000)) o.kb = x.kb.map(v => Math.round(+v * 10) / 10);
    if (!known && o.u === 'pcs' && +x.w > 0 && +x.w < 5000) o.w = +x.w;
    return o;
  }).filter(x => x && (x.i || x.n) && x.q > 0);
  if (!ing.length) return null;
  return { id: uid(), t: String(r.t || 'Блюдо').slice(0, 90), ph: typeof r.ph === 'string' && PHM[r.ph] ? r.ph : null, min: Math.min(600, Math.abs(+r.min) || 30), diff: [1, 2, 3].includes(+r.diff) ? +r.diff : 2,
    serv: Math.max(1, Math.min(30, +r.serv || S.profile.persons)), ing, phc: PHOTOS.length, steps: Array.isArray(r.steps) ? r.steps.map(String).slice(0, 14) : null,
    tip: r.tip ? String(r.tip).slice(0, 300) : '', tags: Array.isArray(r.tags) ? r.tags.map(String).slice(0, 4) : [] };
}
/* Фото должно показывать это блюдо: мясное или рыбное фото не ставим к блюду без мяса или рыбы */
function photoFits(r, id) {
  const p = PHM[id]; if (!p) return false;
  const have = new Set(r.ing.flatMap(x => [...ingTags(x)])), ids = new Set(r.ing.map(x => x.i).filter(Boolean));
  if (['meat', 'fish'].some(t => (p.tg || []).includes(t) && !have.has(t))) return false;
  /* need: основные продукты с фото, каждая группа — «любой из» */
  return (Array.isArray(p.need) ? p.need : []).every(g => (Array.isArray(g) ? g : [g]).some(id => ids.has(id)));
}
function fixPh(r) { if (r && r.ph && !photoFits(r, r.ph)) r.ph = null; return r; }
function mergeEst(prices, recipes) {
  const d = today();
  if (prices && typeof prices === 'object') for (const [k, v] of Object.entries(prices)) if (PM[k] && +v > 0) S.est[k] = { v: +v, d };
  for (const r of recipes || []) for (const x of r.ing) if (!x.i && x.p > 0) S.est[ik(x)] = { v: x.p, d };
}

/* ---------- цены и расчёт корзины ---------- */
/* Цена из общего каталога магазина (обновляет служебный агент) в формате записи цены */
function catEntry(k, s) {
  const c = CAT[s], x = c?.items?.[k];
  if (!x || !PM[k] || !(+x.price > 0) || !(+x.size > 0)) return null;
  const e = { k, n: null, u: PM[k].u, s, price: +x.price, size: +x.size, promo: !!x.promo, reg: +x.reg > 0 ? +x.reg : null,
    until: isDate(x.until) ? x.until : null, from: isDate(x.from) ? x.from : null, date: isDate(x.date) ? x.date : (isDate(c.updated) ? c.updated : today()),
    src: String(x.src || 'каталог').slice(0, 60), url: /^https:\/\//.test(x.url || '') ? String(x.url) : '', pname: String(x.name || '').slice(0, 120), cat: true };
  if (e.promo && e.from && e.from > today()) { if (!e.reg) return null; e.soon = { price: e.price, from: e.from }; e.price = e.reg; e.promo = false; }
  /* акция закончилась: берём обычную цену магазина из той же карточки, если она была указана, иначе цену не показываем */
  if (e.promo && e.until && e.until < today()) { if (!e.reg) return null; e.price = e.reg; e.promo = false; e.src = 'обычная цена (после акции)'; }
  return e;
}
/* Действующая цена товара в магазине: из каталога или своя (из чека, ценника) — берётся более свежая */
function pe(k, s) {
  const u = S.prices[k + '|' + s], c = catEntry(k, s);
  if (u && c) return String(u.date) >= c.date ? u : c;
  return u || c;
}
const catKeys = s => Object.keys(CAT[s]?.items || {}).filter(k => catEntry(k, s));
function entryUnit(e) {
  let price = +e.price, expired = false;
  if (e.promo && e.until && e.until < today()) { expired = true; if (e.reg) price = +e.reg; }
  return { price, size: +e.size || 1, up: price / (+e.size || 1), expired, promo: !!e.promo && !expired };
}
function offer(k, s, need) {
  const e = pe(k, s); if (!e) return null;
  const u = entryUnit(e), loose = PM[k]?.l;
  let cost, packs = 0;
  if (loose || need <= 0) cost = Math.max(0, need) * u.up;
  else { packs = Math.max(1, Math.ceil(need / u.size - 1e-6)); cost = packs * u.price; }
  return { s, cost, packs, size: u.size, up: u.up, e, promo: u.promo, expired: u.expired, old: daysBetween(e.date, today()) > 14 };
}
const estUp = k => S.est[k]?.v || 0;
function estCost(k, need) {
  const p = PM[k], up = estUp(k);
  if (!p || p.l) return need * up;
  const pk = p.pk || 1; return Math.ceil(need / pk - 1e-6) * pk * up;
}
function bestUp(k) {
  let b = null;
  for (const s of S.stores) { const e = pe(k, s); if (e) { const u = entryUnit(e).up; if (!b || u < b.up) b = { up: u, ok: true, s }; } }
  return b || { up: estUp(k), ok: false, none: !S.est[k] };
}
function rCost(r) {
  let c = 0, est = false;
  for (const x of r.ing) { const b = bestUp(ik(x)); c += toBase(PM[x.i], x.q, x.u) * b.up; if (!b.ok) est = true; }
  return { c, est };
}
function forEachMeal(fn) { const pl = S.plan; if (!pl) return; for (let d = 0; d < 7; d++) for (const t of pl.meals) fn(d, t, pl.days[d]?.m?.[t] || {}); }
function slotR(d, t) {
  const s = S.plan?.days[d]?.m?.[t]; if (!s) return { r: null };
  if (s.same) { const [dd, tt] = s.same.split('-'); const o = S.plan.days[+dd]?.m?.[tt]; return { r: o?.r || null, left: true, from: s.same }; }
  return { r: s.r || null, err: s.err };
}
const refs = (d, t) => { let n = 0; forEachMeal((dd, tt, s) => { if (s.same === d + '-' + t) n++; }); return n; };
function buildList() {
  const m = {};
  forEachMeal((d, t, s) => {
    const r = s.r; if (!r) return;
    for (const x of r.ing) {
      const k = ik(x), p = PM[x.i];
      const it = m[k] || (m[k] = { k, p, n: ingName(x), u: baseUnit(x), cat: p ? p.c : 'other', need: 0, uses: [] });
      it.need += toBase(p, x.q, x.u); it.uses.push(DS[d] + ' · ' + r.t);
    }
  });
  const L = Object.values(m);
  for (const it of L) {
    const pn = S.pantry[it.k];
    it.have = pn ? (pn.q == null ? it.need : Math.min(it.need, +pn.q || 0)) : 0;
    it.buy = Math.max(0, it.need - it.have); if (it.buy < 1e-6) it.buy = 0;
    it.offers = {}; for (const s of S.stores) { const o = offer(it.k, s, it.buy); if (o) it.offers[s] = o; }
    it.est = estCost(it.k, it.buy); it.noEst = !S.est[it.k];
  }
  return L;
}
function combos(arr, k) { const out = []; const go = (st, acc) => { if (acc.length === k) { out.push(acc.slice()); return; } for (let i = st; i < arr.length; i++) { acc.push(arr[i]); go(i + 1, acc); acc.pop(); } }; go(0, []); return out; }
function evalCombo(L, c) {
  let total = 0, known = 0, n = 0; const pick = {};
  for (const it of L) {
    if (it.buy <= 0) continue; n++;
    let b = null; for (const s of c) { const o = it.offers[s]; if (o && (!b || o.cost < b.cost)) b = o; }
    if (b) { total += b.cost; known++; pick[it.k] = b; } else { total += it.est; pick[it.k] = { s: null, cost: it.est, est: true }; }
  }
  const used = [...new Set(Object.values(pick).map(x => x.s).filter(Boolean))];
  return { c, total, known, n, pick, used };
}
function optimizeStores(L, mode) {
  const st = S.stores;
  if (mode !== 'conv' || st.length < 2) return [evalCombo(L, st)];
  const pen = +S.settings.penalty || 0, all = [];
  for (let k = 1; k <= Math.min(3, st.length); k++) for (const c of combos(st, k)) all.push(evalCombo(L, c));
  for (const r of all) r.score = r.total + pen * Math.max(0, r.used.length - 1);
  all.sort((a, b) => a.score - b.score || b.known - a.known);
  return all;
}
let _calc = null;
function calc() { if (_calc) return _calc; const L = buildList(); const R = optimizeStores(L, S.settings.mode)[0]; return (_calc = { L, R }); }
const dirty = () => { _calc = null; };
function spent(L, R) { let s = 0; for (const it of L) if (S.checks[it.k]) s += S.paid[it.k] != null ? +S.paid[it.k] : (R.pick[it.k]?.cost || 0); return s; }
function dayIdx() { if (!S.plan) return Math.min(6, (new Date().getDay() + 6) % 7); const k = daysBetween(S.plan.start, today()); return k >= 0 && k < 7 ? k : 0; }

/* ---------- интерфейс: общие элементы ---------- */
let toastT;
function toast(msg, undo) {
  const t = $('#toast'); t.textContent = '';
  const s = document.createElement('span'); s.textContent = msg; t.append(s);
  if (undo) { const b = document.createElement('button'); b.className = 'btn sm'; b.dataset.a = 'undo'; b.textContent = 'Отменить'; t.append(b); }
  t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), undo ? 8000 : 4000);
}
let sheetClose = null;
function sheet(html, onClose, keep) {
  const pn = $('.panel'), top = pn.scrollTop, open = !$('#sheet').hidden;
  $('#sheetBody').innerHTML = html; $('#sheet').hidden = false; sheetClose = onClose || null;
  if (keep && open) { pn.scrollTop = top; return; }
  pn.scrollTop = 0;
  setTimeout(() => ($('#sheetBody [autofocus]') || $('#sheetBody h2'))?.focus?.(), 40);
}
function closeSheet() { $('#sheet').hidden = true; $('#sheetBody').innerHTML = ''; const f = sheetClose; sheetClose = null; f?.(); }
function busy(title, sub) {
  const ctl = new AbortController(); U.busy = { ctl };
  sheet(`<div class="busy"><h2 tabindex="-1">${esc(title)}</h2><p id="bsub" class="mut">${esc(sub || 'Claude думает…')}</p><div class="meter"><i id="bbar" style="width:4%"></i></div><button class="btn" data-a="close">Остановить</button></div>`);
  return ctl;
}
function prog(f, txt) { const b = $('#bbar'); if (b) b.style.width = Math.max(4, Math.round(f * 100)) + '%'; if (txt != null) { const s = $('#bsub'); if (s) s.textContent = txt; } }
function unbusy() { if (U.busy) { U.busy = null; closeSheet(); } }
function snap() { U.undo.push(clone({ plan: S.plan, est: S.est, budget: S.profile.budget, pantry: S.pantry })); if (U.undo.length > 12) U.undo.shift(); }
function aiErr(e) {
  const c = e?.code;
  if (['not_granted', 'sampling_disabled', 'not_declared', 'capability_disabled', 'capability_removed'].includes(c)) { AI = null; render(); return 'ИИ недоступен: доступ к Claude не разрешён для этой страницы.'; }
  if (c === 'images_unavailable') { AIimg = null; return 'Отправка фото недоступна в этом окне.'; }
  if (c === 'rate_limited') return e.reason === 'usage_limit' ? 'Достигнут лимит использования Claude. Попробуйте позже.' : 'Слишком много запросов подряд. Подождите минуту.';
  if (c === 'cancelled') return '';
  if (c === 'invalid_json') return 'Не удалось разобрать ответ ИИ. Попробуйте ещё раз или упростите запрос.';
  if (c === 'refused') return 'ИИ отказался выполнить запрос. Переформулируйте его.';
  if (c === 'session_expired') return 'Сессия истекла — войдите в Claude снова.';
  if (c === 'image_rejected') return 'Фото не подошло: выберите JPEG или PNG поменьше.';
  if (c === 'prompt_too_large') return 'Слишком много данных для одного запроса.';
  return 'Не удалось связаться с ИИ. Повторите попытку.';
}
async function ask(prompt, o = {}) {
  if (!AI) { toast('ИИ недоступен в этом окне'); throw { code: 'cancelled' }; }
  const ctl = busy(o.title, o.sub);
  const opts = { signal: ctl.signal, cache: false, modelTier: o.tier || 'default',
    onText: ({ text }) => {
      if (o.expect) { const n = (text.match(o.expect.re) || []).length; prog(Math.min(.97, .04 + n / o.expect.n * .93), o.expect.fmt(Math.min(n, o.expect.n))); }
      else prog(Math.min(.95, .1 + text.length / (o.len || 2500)), 'Получаю ответ…');
    } };
  if (o.images) opts.images = o.images;
  try { return await AI.json(prompt, opts); }
  catch (e) { unbusy(); const m = aiErr(e); if (m) toast(m); throw e; }
}

/* ---------- промпты ---------- */
const RFMT = `Формат рецепта r: {"t":"название","ph":"id фото или null","min":30,"diff":1,"serv":3,"ing":[{"i":"id из каталога","q":300,"u":"g"},{"n":"продукт не из каталога","q":5,"u":"g","p":цена за 1 кг/л/шт,"a":["теги аллергенов"],"kb":[ккал,белки,жиры,углеводы на 100 г],"w":вес 1 шт в г (только если u="pcs")}],"tags":["коротко"]}. u: "g", "ml" или "pcs". diff: 1 легко, 2 средне, 3 сложно. Теги: gluten, milk, egg, peanut, nuts, fish, shellfish, soy, sesame, celery, mustard, meat, honey.`;
/* Библиотека фото: только фото, на которых нет запрещённого пользователю */
function photoList() { const f = forb(); return PHOTOS.filter(p => !(p.tg || []).some(t => f.has(t))); }
function ctxPhotos() {
  const L = photoList(); if (!L.length) return '';
  return `Фото блюд (id — блюдо: что на фото; обязательные продукты):\n${L.map(p => `${p.id} — ${p.t}: ${p.d || ''}${Array.isArray(p.need) && p.need.length ? '; нужно: ' + p.need.map(g => (Array.isArray(g) ? g : [g]).join(' или ')).join(', ') : ''}`).join('\n')}
Правила фото: "ph" ставь, только если блюдо — то же самое, что на фото; тогда название и рецепт должны соответствовать фото: те же основные продукты и подача (гарнир, соус, посыпка — по возможности, без запрещённых продуктов). Не ставь фото к похожему, но другому блюду — лучше "ph":null.`;
}
function ctxProfile() {
  const p = S.profile, f = [...forb()];
  return [`Страна: ${C().n}${p.city ? ', город ' + p.city : ''}. Валюта: ${cur()}.`, `Едоков: ${p.persons}.`,
    `Тип питания: ${T.diets.find(x => x[0] === p.diet)?.[1] || 'обычное'}.`,
    `СТРОГО ЗАПРЕЩЕНО (аллергии и тип питания) в любом виде, включая соусы и готовые продукты: ${f.length ? f.map(t => TAGN[t]).join(', ') : 'нет'}.`,
    `Не любят / не использовать: ${p.dislikes || 'нет'}.`, p.notes ? `Пожелания семьи: ${p.notes}.` : '',
    `Язык названий и рецептов: ${T.langs[p.lang || 'ru']}.`].filter(Boolean).join('\n');
}
const ctxCatalog = () => P.map(p => `${p.id} — ${p.n} (${UN[p.u]})`).join('\n');
function ctxPrices() {
  const out = [];
  for (const k of new Set([...Object.values(S.prices).map(e => e.k), ...S.stores.flatMap(catKeys)])) {
    const b = bestUp(k); if (!b.ok) continue;
    const e = pe(k, b.s), u = entryUnit(e);
    out.push(`${k}: ${num(b.up, 2)} ${cur()}/${UN[unitOf(k)]} (${b.s}${u.promo ? ', акция' + (e.until ? ' до ' + e.until : '') : ''})`);
  }
  return out.slice(0, 90).join('\n');
}
const ctxPantry = () => Object.values(S.pantry).map(x => `${x.k.startsWith('n:') ? x.n : x.k}: ${x.q == null ? 'достаточно' : fq(x.q, x.u)}`).join('; ') || 'ничего';
const ctxTail = () => `Каталог (id — название — единица цены):\n${ctxCatalog()}\nПодтверждённые цены (каталоги магазинов и данные пользователя; лучшие в выбранных магазинах):\n${ctxPrices() || 'пока нет'}\nДома уже есть: ${ctxPantry()}\n${ctxPhotos()}`;
function planPrompt(o) {
  const p = S.profile, ms = p.meals, N = p.persons;
  return `Ты — диетолог и эксперт по экономному семейному питанию. Составь меню на 7 дней: d=0 понедельник … d=6 воскресенье.
${ctxProfile()}
Недельный бюджет на все покупки: ${p.budget} ${cur()}. Стоимость продуктов для меню с учётом упаковок — не больше ${Math.round(p.budget * 0.9)} ${cur()}.
Приёмы пищи каждый день: ${ms.map(m => MT[m] + ' (' + m + ')').join(', ')}.
${o.notes ? 'Пожелания на эту неделю: ' + o.notes : ''}
Правила:
1. Каждое блюдо — на ${N} порц. (serv=${N}); количества ингредиентов — на все порции.
2. Ради экономии обед или ужин можно готовить сразу на 2 приёма: тогда serv=${N * 2}, а в следующем слоте вместо r укажи "same":"<d>-<type>" исходного блюда. Не больше 4 таких повторов в неделю.
3. Бери продукты из каталога по id. Если нужного продукта нет в каталоге — укажи "n", "p" и "a".
4. В первую очередь используй то, что уже есть дома, и подтверждённые дешёвые цены и акции.
5. Для каждого использованного id без подтверждённой цены дай в "prices" примерную текущую розничную цену за 1 кг / 1 л / 1 шт в ${cur()} (${C().n}${p.city ? ', ' + p.city : ''}). Пользователь увидит её как оценку.
6. Разнообразие: одно блюдо не чаще 2 раз в неделю (не считая "same"). Учитывай местную кухню и сезон (${fmtD(today(), { month: 'long' })}).
7. Запрещённые продукты недопустимы ни в каком виде.
8. Где уместно, выбирай блюда из списка фото (ставь их "ph"), но не в ущерб бюджету, ограничениям и разнообразию.
9. Для продуктов не из каталога укажи "kb" — КБЖУ на 100 г; меню должно быть сбалансированным по калориям для семьи.
${RFMT}
Ответь ТОЛЬКО JSON:
{"days":[{"d":0,"meals":[{"type":"${ms[0]}","r":{...}},{"type":"${ms[ms.length - 1]}","same":"0-${ms.includes('lunch') ? 'lunch' : ms[0]}"}]}],"prices":{"id":цена},"note":"1–2 предложения: как меню экономит бюджет"}
В каждом дне должны быть все приёмы пищи: ${ms.join(', ')}.
${ctxTail()}`;
}
function rowsByCost() { const rows = []; forEachMeal((d, t, s) => { if (s.r) rows.push({ d, t, title: s.r.t, cost: Math.round(rCost(s.r).c), serv: s.r.serv, refs: refs(d, t) }); }); return rows.sort((a, b) => b.cost - a.cost); }
const servNote = (d, t) => { const n = refs(d, t), N = S.profile.persons; return n ? `serv=${N * (1 + n)} (блюдо готовится и на ${n} следующий приём)` : `serv=${N}`; };

/* ---------- генерация и изменение меню ---------- */
function parsePlan(res, o) {
  const ms = S.profile.meals, days = [...Array(7)].map(() => ({ m: {} }));
  for (const d of (Array.isArray(res?.days) ? res.days : [])) {
    const di = +d?.d; if (!(di >= 0 && di < 7)) continue;
    for (const m of (Array.isArray(d.meals) ? d.meals : [])) {
      if (!m || !ms.includes(m.type)) continue;
      if (m.same && /^[0-6]-(breakfast|lunch|dinner|snack)$/.test(m.same)) days[di].m[m.type] = { same: m.same };
      else { const r = normR(m.r); if (r) days[di].m[m.type] = { r }; }
    }
  }
  for (let d = 0; d < 7; d++) for (const t of ms) {
    const s = days[d].m[t]; if (!s?.same) continue;
    const [dd, tt] = s.same.split('-'); const src = days[+dd].m[tt];
    if (!src?.r || +dd > d || (+dd === d && ms.indexOf(tt) >= ms.indexOf(t))) days[d].m[t] = { r: null };
  }
  return { id: uid(), start: o.week === 'next' ? addDays(monday(), 7) : monday(), created: today(), persons: S.profile.persons, meals: ms.slice(),
    budget: S.profile.budget, cur: cur(), note: String(res?.note || '').slice(0, 400), days };
}
const recipesOf = pl => pl.days.flatMap(d => Object.values(d.m).map(s => s.r).filter(Boolean));
async function fixBad() {
  const bad = []; forEachMeal((d, t, s) => { if (s.r) { const v = check(s.r); if (v.length) bad.push({ d, t, r: s.r, v }); } });
  if (!bad.length) return;
  let res = null;
  try {
    res = await ask(`Эти блюда нарушают ограничения пользователя, их нужно заменить:\n${bad.map(b => `${b.d}-${b.t}: «${b.r.t}» — ${b.v.join('; ')}; ${servNote(b.d, b.t)}`).join('\n')}
Подбери замену каждому (тот же приём пищи), бюджетно и без запрещённых продуктов.
${ctxProfile()}
${RFMT}
Ответь ТОЛЬКО JSON: {"replace":[{"d":0,"type":"dinner","r":{...}}],"prices":{"id":цена}}
${ctxTail()}`, { title: 'Проверяю ограничения', sub: `Заменяю блюда с запрещёнными продуктами: ${bad.length}` });
  } catch {}
  const got = {};
  for (const x of (Array.isArray(res?.replace) ? res.replace : [])) { const r = normR(x?.r); if (r && !check(r).length) got[x.d + '-' + x.type] = r; }
  for (const b of bad) { const r = got[b.d + '-' + b.t]; if (r) setSlot(b.d, b.t, r); else S.plan.days[b.d].m[b.t] = { r: null, err: 'Блюдо убрано: ' + b.v[0] }; }
  mergeEst(res?.prices, Object.values(got));
}
async function generate(o) {
  const n = 7 * S.profile.meals.length; let res;
  try {
    res = await ask(planPrompt(o), { title: 'Составляю меню на неделю', sub: 'Claude подбирает блюда под бюджет, вкусы и ограничения. Обычно 1–2 минуты.',
      expect: { re: /"type"/g, n, fmt: k => `Готово блюд: ${k} из ${n}` } });
  } catch { return; }
  const pl = parsePlan(res, o);
  if (!recipesOf(pl).length) { unbusy(); toast('ИИ вернул пустое меню. Попробуйте ещё раз.'); return; }
  if (S.plan) snap();
  mergeEst(res.prices, recipesOf(pl));
  S.plan = pl; S.checks = {}; S.paid = {}; U.day = dayIdx();
  await fixBad();
  dirty();
  if (calc().R.total > S.profile.budget * 1.03) await optimizeBudget(true);
  unbusy(); save('plan'); location.hash = '#plan'; render();
  toast('Меню на неделю готово', U.undo.length > 0);
}
async function optimizeBudget(inner) {
  dirty(); const { R } = calc(), B = +S.profile.budget, over = R.total - B;
  if (over <= 0) { if (!inner) toast('Корзина уже укладывается в бюджет'); return; }
  const rows = rowsByCost(); let res;
  try {
    res = await ask(`Меню на неделю дороже бюджета. Бюджет ${B} ${cur()}, корзина ≈ ${Math.round(R.total)} ${cur()}; нужно сэкономить не меньше ${Math.round(over * 1.1)} ${cur()}.
Блюда недели с оценкой стоимости (дорогие сверху; d-type: блюдо ≈ стоимость):
${rows.map(x => `${x.d}-${x.t}: «${x.title}» ≈ ${x.cost}${x.refs ? ` (готовится на ${1 + x.refs} приёма, serv=${x.serv})` : ''}`).join('\n')}
Замени 2–6 самых дорогих блюд на заметно более дешёвые, сытные и разные. serv = ${S.profile.persons}, а для блюд на несколько приёмов — как указано.
${ctxProfile()}
${RFMT}
Ответь ТОЛЬКО JSON: {"replace":[{"d":2,"type":"dinner","r":{...}}],"prices":{"id":цена},"note":"что изменилось"}
${ctxTail()}`, { title: 'Подгоняю меню под бюджет', sub: `Нужно сэкономить ≈ ${money(over)}` });
  } catch { return; }
  if (!inner) snap();
  const rs = [];
  for (const x of (Array.isArray(res?.replace) ? res.replace : [])) {
    const d = +x?.d, t = x?.type; if (!(d >= 0 && d < 7) || !S.plan.meals.includes(t) || S.plan.days[d].m[t]?.same) continue;
    const r = normR(x.r); if (!r || check(r).length) continue;
    setSlot(d, t, r); rs.push(r);
  }
  mergeEst(res?.prices, rs); dirty();
  if (!inner) { unbusy(); save('plan'); render(); toast(rs.length ? `Заменено блюд: ${rs.length}. Корзина ≈ ${money(calc().R.total)}` : 'Не удалось подобрать замену', rs.length > 0); }
}
function optionsPrompt(head) {
  const titles = []; forEachMeal((d, t, s) => { if (s.r) titles.push(s.r.t); });
  return `${head}
Другие блюда недели (не повторяй): ${[...new Set(titles)].join('; ') || 'нет'}.
${ctxProfile()}
${RFMT}
Ответь ТОЛЬКО JSON: {"options":[{"r":{...},"why":"чем хорош вариант, одной фразой"}],"prices":{"id":цена за 1 кг/л/шт для id без подтверждённой цены}}
${ctxTail()}`;
}
function takeOptions(res) {
  const out = [];
  for (const o of (Array.isArray(res?.options) ? res.options : [])) { const r = normR(o?.r); if (r && !check(r).length) out.push({ r, why: String(o.why || '').slice(0, 200) }); }
  mergeEst(res?.prices, out.map(o => o.r)); dirty();
  return out;
}
async function replaceSlot(d, t, want) {
  const cr = slotR(d, t).r, cc = cr ? Math.round(rCost(cr).c) : 0, cheap = /дешев/i.test(want);
  let res;
  try {
    res = await ask(optionsPrompt(`Подбери 3 разных варианта блюда для слота: ${DAYS[d]}, ${MT[t]}. ${cr ? `Сейчас: «${cr.t}» ≈ ${cc} ${cur()}.` : 'Слот пустой.'}
Пожелание: ${want}. ${servNote(d, t)}.
Бюджет недели ${S.profile.budget} ${cur()}, корзина сейчас ≈ ${Math.round(calc().R.total)} ${cur()}. ${cheap && cr ? 'Каждый вариант должен быть заметно дешевле текущего.' : cr ? 'По возможности не дороже текущего блюда.' : ''}`),
    { title: 'Подбираю замену', sub: `${DAYS[d]}, ${MT[t].toLowerCase()}: ${want}` });
  } catch { return; }
  U.opts = takeOptions(res); U.optCtx = { d, t, was: cc };
  unbusy(); showOptions();
}
async function pantryIdeas() {
  if (!Object.keys(S.pantry).length) { toast('Сначала добавьте продукты в раздел «Дома»'); U.seg = 'pantry'; location.hash = '#list'; render(); return; }
  let res;
  try {
    res = await ask(optionsPrompt(`Предложи 3 блюда, которые можно приготовить в основном из того, что уже есть дома, докупив минимум. serv=${S.profile.persons}. В "why" напиши, что придётся докупить.`),
      { title: 'Ищу рецепты из того, что есть', sub: 'Claude смотрит, что у вас дома' });
  } catch { return; }
  U.opts = takeOptions(res); U.optCtx = { free: true }; unbusy(); showOptions();
}
function showOptions() {
  const o = U.opts, c = U.optCtx;
  if (!o?.length) { toast('Подходящих вариантов без запрещённых продуктов не нашлось. Попробуйте ещё раз.'); return; }
  const slot = c.free ? slotPicker('o') : '';
  sheet(`<h2 tabindex="-1">${c.free ? 'Что приготовить из того, что есть' : `Замена: ${esc(DAYS[c.d])}, ${esc(MT[c.t].toLowerCase())}`}</h2>${slot}
${o.map((x, i) => { const rc = rCost(x.r); const dl = c.free ? '' : c.was ? Math.round(rc.c - c.was) : 0;
    return `<div class="opt"><button class="mc-img" data-a="optRecipe" data-i="${i}" aria-label="Рецепт: ${esc(x.r.t)}">${pic(x.r)}</button><div><h3>${esc(x.r.t)}</h3>
<p class="meta">${x.r.min} мин · ${T.diff[x.r.diff]} · ${x.r.serv} порц. · ${num(kcal1(x.r))} ккал/порц.</p><p class="cost">${costPer(x.r, rc.c)}${rc.est ? ' <span class="badge b-est">оценка</span>' : ''}${dl ? ` <span class="badge ${dl < 0 ? 'b-ok' : 'b-promo'}">${dl < 0 ? '−' : '+'}${money(Math.abs(dl))}</span>` : ''}</p>
${x.why ? `<p class="sm mut">${esc(x.why)}</p>` : ''}<div class="acts"><button class="btn pri sm" data-a="pickOpt" data-i="${i}">${c.free ? 'Поставить в план' : 'Выбрать'}</button><button class="btn sm" data-a="optRecipe" data-i="${i}">Рецепт</button><button class="btn sm" data-a="favOpt" data-i="${i}">В избранное</button></div></div></div>`; }).join('')}`);
}
function slotPicker(p) {
  return `<div class="grid2"><label class="f"><span>День</span><select id="${p}-day">${DAYS.map((d, i) => `<option value="${i}" ${i === U.day ? 'selected' : ''}>${d}</option>`).join('')}</select></label>
<label class="f"><span>Приём пищи</span><select id="${p}-meal">${(S.plan?.meals || S.profile.meals).map(m => `<option value="${m}" ${m === 'dinner' ? 'selected' : ''}>${MT[m]}</option>`).join('')}</select></label></div>`;
}
function ensurePlan() {
  if (S.plan) return;
  S.plan = { id: uid(), start: monday(), created: today(), persons: S.profile.persons, meals: S.profile.meals.slice(), budget: S.profile.budget, cur: cur(), note: '', days: [...Array(7)].map(() => ({ m: {} })) };
}
function setSlot(d, t, r) {
  const n = refs(d, t);
  if (n && r.serv < S.profile.persons * (1 + n)) forEachMeal((dd, tt, s) => { if (s.same === d + '-' + t) S.plan.days[dd].m[tt] = { r: null }; });
  S.plan.days[d].m[t] = { r };
}
function putInPlan(r, d, t) {
  ensurePlan(); snap();
  const nr = clone(r); nr.id = uid(); setSlot(d, t, nr);
  save('plan'); U.day = d; render();
}
/* Подбор фото к блюдам, составленным до появления фото в библиотеке */
function needPh() { const out = []; if (!PHOTOS.length) return out; forEachMeal((d, t, s) => { if (s.r && !s.r.ph && (s.r.phc || 0) < PHOTOS.length) out.push(s.r); }); return out; }
async function matchPhotos() {
  const rs = needPh(); if (!rs.length) return;
  let res;
  try {
    res = await ask(`Подбери фото к блюдам. Фото подходит, только если на нём то же самое блюдо (а не просто похожее).
Блюда (n — название: основные продукты):
${rs.map((r, n) => `${n} — ${r.t}: ${r.ing.slice(0, 6).map(ingName).join(', ')}`).join('\n')}
${ctxPhotos()}
Ответь ТОЛЬКО JSON: {"m":[{"n":0,"ph":"id фото или null"}]}`, { title: 'Подбираю фото к блюдам', sub: `Блюд без фото: ${rs.length}`, tier: 'quick', len: 600 });
  } catch { return; }
  let k = 0; const ok = new Set(photoList().map(p => p.id));
  for (const x of (Array.isArray(res?.m) ? res.m : [])) { const r = rs[+x?.n]; if (r && ok.has(x.ph) && photoFits(r, x.ph)) { r.ph = x.ph; k++; } }
  for (const r of rs) r.phc = PHOTOS.length;
  unbusy(); save('plan'); render(); toast(k ? `Фото подобраны: ${k}` : 'Подходящих фото в библиотеке пока нет — у этих блюд остаются иллюстрации');
}
const LOADING = new Set(), ERR = new Map();
async function loadSteps(r, after) {
  if (r.steps || !AI || LOADING.has(r.id)) return;
  LOADING.add(r.id); ERR.delete(r.id);
  try {
    const ph = photoOf(r);
    const res = await AI.json(`Напиши пошаговый рецепт «${r.t}» на ${r.serv} порц.${ph ? `\nНа фото к рецепту: ${ph.d}. Рецепт должен давать именно это блюдо и такую подачу (без запрещённых продуктов).` : ''}
${ctxProfile()}
Ингредиенты (используй только их, количества уже рассчитаны):
${r.ing.map(x => '- ' + ingName(x) + ' — ' + fqi(x)).join('\n')}
Ответь ТОЛЬКО JSON: {"steps":["шаг","…"],"tip":"короткий совет: хранение, остатки или экономия"}. 4–8 конкретных шагов: нарезка, время, огонь или температура.`, { modelTier: 'quick' });
    if (Array.isArray(res?.steps) && res.steps.length) { r.steps = res.steps.map(String).slice(0, 14); r.tip = String(res.tip || '').slice(0, 300); }
  } catch (e) { const m = aiErr(e); if (m) ERR.set(r.id, m); }
  LOADING.delete(r.id); after?.();
}

/* ---------- рецепт ---------- */
const stepsHTML = r => `<ol class="steps">${r.steps.map(s => `<li><span>${esc(s)}</span></li>`).join('')}</ol>${r.tip ? `<p class="note" style="margin-top:14px">${esc(r.tip)}</p>` : ''}`;
function safeLine() {
  const f = [...forb()];
  return f.length ? `<p class="sm mut">Проверено по ограничениям, исключено: ${f.map(t => TAGN[t]).join(', ')}. Состав готовых продуктов сверяйте с упаковкой.</p>` : '';
}
function nutrHTML(r) {
  const n = nutr(r), o = n.one, a = n.all;
  return `<div class="kbju" role="group" aria-label="КБЖУ на порцию"><div><b>${num(Math.round(o[0]))}</b><span>ккал</span></div><div><b>${num(o[1])}</b><span>белки, г</span></div><div><b>${num(o[2])}</b><span>жиры, г</span></div><div><b>${num(o[3])}</b><span>углеводы, г</span></div></div>
<p class="sm mut" style="margin:6px 0 0">КБЖУ на 1 порцию. Всё блюдо: ${num(Math.round(a[0]))} ккал · Б ${num(a[1])} · Ж ${num(a[2])} · У ${num(a[3])} г. Расчёт по средним справочным данным для сырых продуктов${n.miss.length ? `; без учёта: ${esc(n.miss.join(', '))}` : ''}.</p>`;
}
const costPer = (r, c) => `≈ ${money(c)} · ${money(c / Math.max(1, r.serv))}/порц.`;
const isFav = r => S.favs.some(f => f.r.t.toLowerCase() === r.t.toLowerCase());
function recipeHTML(r, ctx) {
  const costs = r.ing.map(x => toBase(PM[x.i], x.q, x.u) * bestUp(ik(x)).up), mx = costs.indexOf(Math.max(...costs)), rc = rCost(r);
  const inPlan = ctx.d != null;
  let acts = '';
  if (inPlan) acts = `<button class="btn" data-a="replace" data-d="${ctx.d}" data-t="${ctx.t}">Заменить блюдо</button><button class="btn" data-a="fav" data-d="${ctx.d}" data-t="${ctx.t}" aria-pressed="${isFav(r)}">${ICON.heart}${isFav(r) ? 'В избранном' : 'В избранное'}</button>`;
  else if (ctx.fav) acts = `${slotPicker('f')}<button class="btn pri" data-a="favToPlan" data-id="${esc(ctx.fav)}">Поставить в план</button><button class="btn" data-a="favDel" data-id="${esc(ctx.fav)}">Убрать из избранного</button>`;
  else if (ctx.opt != null) acts = `<button class="btn pri" data-a="pickOpt" data-i="${ctx.opt}">Выбрать это блюдо</button><button class="btn" data-a="backOpts">Назад к вариантам</button>`;
  return `<div class="rc"><div class="rc-img">${pic(r, true)}</div>
<p class="mt" style="color:var(--gk);font-weight:700;margin:12px 0 2px">${inPlan ? esc(DAYS[ctx.d] + ' · ' + MT[ctx.t]) : 'Рецепт'}</p>
<h2 tabindex="-1" style="margin:0 0 6px">${esc(r.t)}</h2>
<p class="meta">${r.min} мин · ${T.diff[r.diff]} · ${r.serv} ${plural(r.serv, ['порция', 'порции', 'порций'])}</p>
<div class="rc-cost"><div><b>≈ ${money(rc.c)}</b><span>всё блюдо</span></div><div><b>≈ ${money(rc.c / r.serv)}</b><span>1 порция</span></div>${rc.est ? '<span class="badge b-est">есть оценки цен</span>' : '<span class="badge b-ok">цены подтверждены</span>'}</div>
${nutrHTML(r)}
${safeLine()}
<h3 style="margin-top:16px">Ингредиенты</h3>
<ul class="ing">${r.ing.map((x, i) => `<li><span>${esc(ingName(x))}</span><span class="mut">${fqi(x)}</span><span>≈ ${money(costs[i])}</span>${inPlan && AI ? (costs[i] > 0 ? `<button class="btn ic ${i === mx ? 'hot' : ''}" data-a="swap" data-d="${ctx.d}" data-t="${ctx.t}" data-i="${i}" aria-label="Заменить дешевле: ${esc(ingName(x))}" title="Заменить дешевле">${ICON.swap}</button>` : '<span></span>') : ''}</li>`).join('')}</ul>
${inPlan && AI && costs[mx] > 0 ? `<p class="sm" style="margin-top:10px">Дороже всего — ${esc(ingName(r.ing[mx]))}, ≈ ${money(costs[mx])}. <button class="btn sm hot" data-a="swap" data-d="${ctx.d}" data-t="${ctx.t}" data-i="${mx}">Найти дешевле</button></p>` : ''}
<h3 style="margin-top:18px">Приготовление</h3>
<div id="steps">${r.steps ? stepsHTML(r) : ERR.has(r.id) ? `<p class="mut">${esc(ERR.get(r.id))}</p>` : AI ? '<p class="mut">Claude пишет пошаговый рецепт…</p>' : '<p class="mut">Пошаговый рецепт появится, когда ИИ будет доступен.</p>'}</div>
<div class="acts" style="margin-top:18px">${acts}</div></div>`;
}
function openRecipe(r, ctx, onSteps) {
  sheet(recipeHTML(r, ctx));
  if (!r.steps && AI) loadSteps(r, () => { onSteps?.(); const el = $('#steps'); if (el && !$('#sheet').hidden) el.innerHTML = r.steps ? stepsHTML(r) : `<p class="mut">${esc(ERR.get(r.id) || 'Не удалось получить рецепт.')}</p>`; });
}

/* ---------- экраны ---------- */
const V = {};
function mealCard(d, t, big) {
  const { r, left, err, from } = slotR(d, t);
  if (!r) return `<article class="mc empty-slot"><div class="mc-img">${plate(null)}</div><div><p class="mt">${MT[t]}</p><h3>${err ? 'Блюдо убрано' : 'Блюдо не выбрано'}</h3>${err ? `<p class="sm mut">${esc(err)}</p>` : ''}
${AI ? `<div class="acts"><button class="btn sm pri" data-a="replace" data-d="${d}" data-t="${t}">Подобрать блюдо</button></div>` : ''}</div></article>`;
  const rc = rCost(r), fv = isFav(r);
  const rd = left ? from.split('-') : [d, t];
  return `<article class="mc"><button class="mc-img" data-a="recipe" data-d="${rd[0]}" data-t="${rd[1]}" aria-label="Рецепт: ${esc(r.t)}">${pic(r)}</button><div>
<p class="mt">${MT[t]}${left ? ' · остатки' : ''}</p><h3>${esc(r.t)}</h3>
<p class="meta">${left ? `приготовлено: ${DS[+rd[0]]}, ${MT[rd[1]].toLowerCase()} · ${num(kcal1(r))} ккал/порц.` : `${r.min} мин · ${T.diff[r.diff]} · ${r.serv} порц. · ${num(kcal1(r))} ккал/порц.`}</p>
<p class="cost">${left ? '<span class="badge b-ok">без доп. затрат</span>' : `${costPer(r, rc.c)}${rc.est ? ' <span class="badge b-est">оценка</span>' : ''}`}</p>
${big ? `<div class="acts"><button class="btn sm" data-a="recipe" data-d="${rd[0]}" data-t="${rd[1]}">Рецепт</button>${AI ? `<button class="btn sm" data-a="replace" data-d="${d}" data-t="${t}">Заменить</button>` : ''}<button class="btn sm ic" data-a="fav" data-d="${rd[0]}" data-t="${rd[1]}" aria-pressed="${fv}" aria-label="${fv ? 'Убрать из избранного' : 'В избранное'}">${ICON.heart}</button></div>` : ''}
</div></article>`;
}
/* Акции из каталога в выбранных магазинах — показываются как уведомления */
function catAlerts() {
  const out = [];
  for (const s of S.stores) for (const k of catKeys(s)) {
    const e = catEntry(k, s); if (!e.promo || (e.until && e.until < today())) continue;
    out.push({ id: 'c|' + k + '|' + s, k, type: 'promo', d: e.date, text: `Акция: ${PM[k].n} в ${s} — ${num(e.price, 2)} ${cur()}${e.reg ? ` вместо ${num(e.reg, 2)}` : ''}${e.until ? `, до ${fmtD(e.until)}` : ''}` });
  }
  return out;
}
function dayNutr(d) {
  if (!S.plan) return '';
  const t = [0, 0, 0, 0]; let c = 0, n = 0;
  for (const m of S.plan.meals) { const { r } = slotR(d, m); if (!r) continue; n++; const o = nutr(r).one; for (let j = 0; j < 4; j++) t[j] += o[j]; c += rCost(r).c / Math.max(1, r.serv); }
  if (!n) return '';
  return `<p class="daykb"><b>${num(Math.round(t[0]))} ккал</b> на человека за день · Б ${num(t[1])} · Ж ${num(t[2])} · У ${num(t[3])} г · ≈ ${money(c)} на человека</p>`;
}
function aiNote() {
  if (AI) return '';
  return `<p class="note">ИИ‑функции (меню, замены, ассистент, разбор чеков) работают, когда страница открыта в Claude и вы разрешили ей обращаться к Claude.</p>`;
}
V.home = () => {
  const p = S.profile, { L, R } = calc(), B = +p.budget || 0, tot = S.plan ? R.total : 0, sp = spent(L, R), left = B - sp, over = tot - B;
  const nBuy = L.filter(it => it.buy > 0).length, nEst = L.filter(it => it.buy > 0 && R.pick[it.k]?.est).length;
  const di = dayIdx(), inWeek = S.plan && daysBetween(S.plan.start, today()) >= 0 && daysBetween(S.plan.start, today()) < 7;
  let hp = `<figure class="hero-pic" style="margin:0">${basket()}</figure>`;
  if (S.plan) {
    const t = ['dinner', 'lunch', 'breakfast', 'snack'].find(m => slotR(di, m).r);
    if (t) { const r = slotR(di, t).r; hp = `<figure class="hero-pic" style="margin:0"><button class="mc-img" data-a="recipe" data-d="${slotR(di, t).left ? slotR(di, t).from.split('-')[0] : di}" data-t="${slotR(di, t).left ? slotR(di, t).from.split('-')[1] : t}" aria-label="Рецепт">${pic(r)}</button><figcaption>${inWeek ? 'Сегодня' : DAYS[di]} · ${MT[t].toLowerCase()}: ${esc(r.t)}</figcaption></figure>`; }
  }
  const dayCosts = S.plan ? [...Array(7)].map((_, d) => { let c = 0; for (const t of S.plan.meals) { const s = S.plan.days[d].m[t]; if (s?.r) c += rCost(s.r).c; } return c; }) : [];
  const mxd = Math.max(1, ...dayCosts);
  const myKeys = new Set(L.map(it => it.k));
  const al = [...catAlerts(), ...S.alerts].sort((a, b) => (myKeys.has(b.k) - myKeys.has(a.k))).slice(0, 8);
  return `<section class="hero"><div class="wrap"><div>
<p class="lead">Недельный бюджет${p.name ? ' · ' + esc(p.name) : ''}</p>
<p class="big">${num(B)} <small>${cur()}</small></p>
<div class="meter" role="img" aria-label="Корзина ${Math.round(tot)} и потрачено ${Math.round(sp)} из ${B}"><i class="${over > 0 ? 'm-over' : 'm-plan'}" style="width:${B ? Math.min(100, tot / B * 100) : 0}%"></i><i class="m-sp" style="width:${B ? Math.min(100, sp / B * 100) : 0}%"></i></div>
<dl class="kpi"><div><dt>Корзина по плану</dt><dd>${money(tot)}</dd></div><div><dt>Потрачено</dt><dd>${money(sp)}</dd></div><div><dt>Осталось</dt><dd>${money(left)}</dd></div></dl>
${!S.plan ? `<button class="btn pri" data-a="genSheet">Составить меню на неделю</button>`
    : `${over > 0 ? `<p class="warn">Корзина больше бюджета на ${money(over)}</p>` : `<p class="okl">Укладываемся в бюджет, запас ${money(-over)}</p>`}
<div class="row">${over > 0 && AI ? '<button class="btn pri" data-a="optimize">Уложить в бюджет</button>' : ''}<a class="btn on-g" href="#list">Список покупок · ${nBuy}</a></div>`}
</div>${hp}</div></section>
<div class="wrap">${aiNote()}
${S.plan ? `<h2>${inWeek ? 'Сегодня, ' + fmtD(today(), { weekday: 'long', day: 'numeric', month: 'long' }) : DAYS[di] + ', ' + fmtD(addDays(S.plan.start, di), { day: 'numeric', month: 'long' })}</h2>
<div class="meals">${S.plan.meals.map(t => mealCard(di, t, false)).join('')}</div>
<h2>Стоимость блюд по дням</h2><div class="bars">${dayCosts.map((c, d) => `<div class="bar ${d === di ? 'cur' : ''}"><span>${DS[d]}</span><div class="track"><i style="width:${c / mxd * 100}%"></i></div><b>${money(c)}</b></div>`).join('')}</div>
<p class="sm mut" style="margin-top:10px">${nBuy ? `Цены подтверждены для ${nBuy - nEst} из ${nBuy} товаров списка, остальные — оценка ИИ. ` : ''}<a href="#stores">Каталог цен и разница по магазинам</a></p>`
    : `<h2>Как это работает</h2><div class="bars">${['Профиль, бюджет и магазины — готово', 'ИИ составляет меню на 7 дней под бюджет и ограничения', 'Список покупок собирается сам: с учётом того, что есть дома', 'Цены из чеков, ценников и каталогов сравниваются по магазинам'].map((s, i) => `<div class="bar ${i === 0 ? 'cur' : ''}"><span>${i + 1}</span><div class="sm">${s}</div><b></b></div>`).join('')}</div>`}
<h2>Ассистент</h2>
<div class="card"><form class="ask" data-form="askHome"><input id="ask-home" placeholder="Например: замени ужин в среду на что-нибудь дешевле" aria-label="Сообщение ассистенту" ${AI ? '' : 'disabled'}><button class="btn g" ${AI ? '' : 'disabled'}>Спросить</button></form>
<div class="chips" style="margin-top:10px">${['Замени ужин в среду на что-нибудь дешевле', 'Сделай вторник вегетарианским', 'Что приготовить из остатков?'].map(s => `<button class="chip" data-a="askChip" data-q="${esc(s)}" ${AI ? '' : 'disabled'}>${esc(s)}</button>`).join('')}</div>
${U.chat.length ? `<p style="margin:12px 0 0"><button class="btn sm" data-a="chat">Открыть переписку (${U.chat.length})</button></p>` : ''}</div>
<h2>Акции и изменения цен</h2>
${al.length ? `<ul class="alerts">${al.map(a => `<li><i class="dot ${esc(a.type)}"></i><div>${esc(a.text)}<br><span class="sm mut">${fmtD(a.d)}${myKeys.has(a.k) ? ' · в вашем списке' : ''}</span></div></li>`).join('')}</ul>`
    : '<p class="mut">Здесь появятся акции из каталога ваших магазинов и изменения цен, которые вы добавите: из чека, ценника, листовки или вручную.</p>'}
</div>`;
};
V.plan = () => {
  if (!S.plan) return `<div class="wrap"><h1>План питания</h1>${aiNote()}<p class="mut">Меню ещё не составлено. Укажите параметры недели — ИИ подберёт 7 дней блюд под бюджет ${money(S.profile.budget)}.</p>
<button class="btn pri" data-a="genSheet" ${AI ? '' : 'disabled'}>Составить меню на неделю</button>
${S.hist.length ? `<p style="margin-top:14px"><button class="btn" data-a="repeat" data-id="${esc(S.hist[0].id)}">Повторить прошлую неделю</button></p>` : ''}
${S.favs.length ? `<h2>Избранное</h2>${favList()}` : ''}</div>`;
  const pl = S.plan, d = U.day, td = daysBetween(pl.start, today());
  const days = DS.map((s, i) => `<button data-a="day" data-d="${i}" aria-pressed="${i === d}" class="${i === td ? 'today' : ''}">${s}<small>${fmtD(addDays(pl.start, i), { day: 'numeric' })}</small></button>`).join('');
  return `<div class="wrap"><h1>План питания</h1>
<p class="mut">${fmtD(pl.start, { day: 'numeric', month: 'long' })} – ${fmtD(addDays(pl.start, 6), { day: 'numeric', month: 'long' })} · ${pl.persons} чел. · ${pl.meals.map(m => MT[m].toLowerCase()).join(', ')}</p>
${aiNote()}${pl.note ? `<p class="note">${esc(pl.note)}</p>` : ''}
<div class="row" style="margin:0 0 16px">${AI ? `<button class="btn pri" data-a="genSheet">Новое меню</button><button class="btn" data-a="optimize">Уложить в бюджет</button><button class="btn" data-a="pantryIdeas">Из того, что есть</button>${needPh().length ? `<button class="btn" data-a="matchPhotos">Подобрать фото к блюдам · ${needPh().length}</button>` : ''}` : ''}</div>
<div class="days" role="group" aria-label="День недели">${days}</div>
<h2 style="margin-top:4px">${DAYS[d]}</h2>${dayNutr(d)}
<div class="meals plan-grid">${pl.meals.map(t => mealCard(d, t, true)).join('')}</div>
${safeLine()}</div>`;
};
function genSheet() {
  const p = S.profile, wd = (new Date().getDay() + 6) % 7;
  sheet(`<h2 tabindex="-1">Новое меню на неделю</h2>${S.plan ? '<p class="sm mut">Текущее меню будет заменено — это можно отменить.</p>' : ''}
<label class="f"><span>Неделя</span><select id="g-week"><option value="this" ${wd < 4 ? 'selected' : ''}>Эта неделя (с ${fmtD(monday())})</option><option value="next" ${wd >= 4 ? 'selected' : ''}>Следующая неделя (с ${fmtD(addDays(monday(), 7))})</option></select></label>
<div class="f"><span class="lbl">Едоков</span><div class="stepper"><button class="btn" data-a="gPers" data-v="-1" aria-label="Меньше">−</button><b id="g-pers">${p.persons}</b><button class="btn" data-a="gPers" data-v="1" aria-label="Больше">+</button></div></div>
<div class="f"><span class="lbl">Приёмы пищи</span><div class="chips">${MEALK.map(m => `<button class="chip" data-a="gMeal" data-m="${m}" aria-pressed="${p.meals.includes(m)}">${MT[m]}</button>`).join('')}</div></div>
<label class="f"><span>Бюджет на неделю, ${cur()}</span><input id="g-budget" type="number" inputmode="numeric" min="0" value="${p.budget}"></label>
<label class="f"><span>Пожелания на эту неделю</span><textarea id="g-notes" rows="2" placeholder="Например: больше супов, рыба два раза, без жареного">${esc(U.notes)}</textarea></label>
<p class="sm mut">Учитываются: ${esc(T.diets.find(x => x[0] === p.diet)?.[1] || '')} питание${forb().size ? ', запрещено: ' + [...forb()].map(t => TAGN[t]).join(', ') : ''}${p.dislikes ? ', не любите: ' + esc(p.dislikes) : ''}; продукты дома: ${Object.keys(S.pantry).length}.</p>
<button class="btn pri wide" data-a="gen">Составить меню</button>`);
}
function itemQty(it, pk) {
  if (it.buy <= 0) return 'есть дома';
  if (pk && !pk.est && pk.packs) return pk.packs > 1 && !(it.u === 'pcs' && pk.size === 1) ? `${pk.packs} уп. × ${fq(pk.size, it.u)}` : fq(pk.size * pk.packs, it.u);
  const p = PM[it.k];
  if (p && !p.l) { const n = Math.ceil(it.buy / (p.pk || 1) - 1e-6); return n > 1 && !(it.u === 'pcs' && p.pk === 1) ? `${n} уп. × ${fq(p.pk, it.u)}` : fq(p.pk * n, it.u); }
  return fq(it.buy, it.u);
}
function priceBadge(it, pk) {
  if (it.buy <= 0) return '';
  if (!pk || pk.est) return it.noEst ? '<span class="badge b-old">нет цены</span>' : `<span class="badge b-est" title="Оценка ИИ от ${fmtD(S.est[it.k].d)}">оценка ИИ</span>`;
  if (pk.promo) return `<span class="badge b-promo">${esc(pk.s)} · акция</span>`;
  return `<span class="badge ${pk.old || pk.expired ? 'b-old' : 'b-ok'}">${esc(pk.s)}${pk.old ? ' · ' + fmtD(pk.e.date) : ''}</span>`;
}
V.list = () => {
  const seg = `<div class="seg" role="group" aria-label="Раздел"><button data-a="seg" data-v="list" aria-pressed="${U.seg === 'list'}">Список покупок</button><button data-a="seg" data-v="pantry" aria-pressed="${U.seg === 'pantry'}">Дома есть · ${Object.keys(S.pantry).length}</button></div>`;
  if (U.seg === 'pantry') return pantryView(seg);
  if (!S.plan) return `<div class="wrap"><h1>Покупки</h1>${seg}<p class="mut" style="margin-top:16px">Список соберётся автоматически, когда будет меню на неделю.</p><a class="btn pri" href="#plan">К плану питания</a></div>`;
  const { L, R } = calc(), B = +S.profile.budget, sp = spent(L, R), buyL = L.filter(it => it.buy > 0), est = buyL.filter(it => R.pick[it.k]?.est).length;
  const g = S.settings.group, groups = {};
  for (const it of L) { const pk = R.pick[it.k]; const key = it.buy <= 0 ? 'Уже есть дома' : g === 'store' ? (pk?.s || 'Цена не подтверждена') : (T.cats[it.cat] || 'Другое'); (groups[key] = groups[key] || []).push(it); }
  const order = Object.keys(groups).sort((a, b) => (a === 'Уже есть дома') - (b === 'Уже есть дома') || (a === 'Цена не подтверждена') - (b === 'Цена не подтверждена') || a.localeCompare(b, 'ru'));
  const done = buyL.filter(it => S.checks[it.k]).length;
  return `<div class="wrap"><h1>Покупки</h1>${seg}
<div class="sum" style="margin-top:16px"><div class="${R.total > B ? 'over' : ''}"><b>${money(R.total)}</b><span>корзина из ${money(B)}</span></div><div><b>${money(sp)}</b><span>потрачено · куплено ${done} из ${buyL.length}</span></div></div>
<div class="row" style="margin:0 0 6px"><div class="seg" role="group" aria-label="Режим"><button data-a="mode" data-v="cheap" aria-pressed="${S.settings.mode !== 'conv'}">Макс. экономия</button><button data-a="mode" data-v="conv" aria-pressed="${S.settings.mode === 'conv'}">Меньше магазинов</button></div>
<div class="seg" role="group" aria-label="Группировка"><button data-a="group" data-v="store" aria-pressed="${g === 'store'}">По магазинам</button><button data-a="group" data-v="cat" aria-pressed="${g === 'cat'}">По отделам</button></div></div>
${S.settings.mode === 'conv' && R.used.length ? `<p class="sm mut">Маршрут: ${R.used.map(esc).join(' + ')}.</p>` : ''}
<p class="sm mut">${est ? `Подтверждено ${buyL.length - est} из ${buyL.length} цен; ${est} ${plural(est, ['цена', 'цены', 'цен'])} — оценка ИИ, не подтверждена магазином. <a href="#stores">Добавьте цены</a> из чека или ценника — список пересчитается.` : 'Все цены подтверждены: каталог магазинов или ваши данные.'}</p>
${order.map(k => { const its = groups[k]; const sum = its.reduce((s, it) => s + (it.buy > 0 ? (R.pick[it.k]?.cost || 0) : 0), 0);
    return `<div class="grp"><h3><span>${esc(k)}</span><span>${sum ? money(sum) : ''}</span></h3>${its.sort((a, b) => a.n.localeCompare(b.n, 'ru')).map(it => { const pk = R.pick[it.k], ck = !!S.checks[it.k], paid = S.paid[it.k];
      return `<div class="li ${ck ? 'done' : ''} ${it.buy <= 0 ? 'zero' : ''}">${it.buy > 0 ? `<label class="ck"><input type="checkbox" data-c="check" data-k="${esc(it.k)}" ${ck ? 'checked' : ''} aria-label="Куплено: ${esc(it.n)}"></label>` : '<span></span>'}
<button class="li-b" data-a="item" data-k="${esc(it.k)}"><b>${esc(it.n)}</b><span class="sm mut">${itemQty(it, pk)}${it.have > 0 && it.buy > 0 ? ' · дома ' + fq(it.have, it.u) : ''}</span></button>
<div class="li-p">${it.buy > 0 ? `<b>${paid != null ? money(paid) : (pk && !pk.est) || !it.noEst ? money(pk?.cost || 0) : '—'}</b>${paid != null ? '<span class="badge b-ok">оплачено</span>' : priceBadge(it, pk)}` : ''}</div></div>`; }).join('')}</div>`; }).join('')}
<div class="row" style="margin-top:22px"><button class="btn" data-a="copyList">Копировать список</button>${DL ? '<button class="btn" data-a="csvList">Скачать CSV</button>' : ''}<button class="btn g" data-a="finishWeek">Завершить неделю</button></div></div>`;
};
function prodOpts(sel, withCustom) {
  return (withCustom ? `<option value="" ${!sel ? 'selected' : ''}>— свой товар —</option>` : '') + Object.entries(T.cats).map(([c, cn]) => { const ps = P.filter(p => p.c === c); return ps.length ? `<optgroup label="${cn}">${ps.map(p => `<option value="${p.id}" ${p.id === sel ? 'selected' : ''}>${esc(p.n)}</option>`).join('')}</optgroup>` : ''; }).join('');
}
function pantryView(seg) {
  const items = Object.values(S.pantry).sort((a, b) => a.n.localeCompare(b.n, 'ru'));
  return `<div class="wrap"><h1>Покупки</h1>${seg}
<h2>Уже есть дома</h2><p class="sm mut">Эти продукты вычитаются из списка покупок, а ИИ старается использовать их в меню.</p>
${items.length ? `<ul class="hl">${items.map(x => `<li><span><b>${esc(x.n)}</b> <span class="mut">${x.q == null ? 'достаточно' : fq(x.q, x.u)}</span></span><button class="btn sm" data-a="panDel" data-k="${esc(x.k)}">Убрать</button></li>`).join('')}</ul>` : '<p class="mut">Пока ничего не добавлено.</p>'}
<h2>Добавить</h2>
<form class="card" data-form="panAdd"><div class="grid2"><label class="f"><span>Продукт</span><select id="pa-k">${prodOpts('', true)}</select></label>
<label class="f"><span>Или свой продукт</span><input id="pa-n" placeholder="Например: аджика"></label>
<label class="f"><span>Количество</span><input id="pa-q" type="number" inputmode="decimal" min="0" step="any" placeholder="Пусто — достаточно"></label>
<label class="f"><span>Единица</span><select id="pa-u"><option value="g">г</option><option value="ml">мл</option><option value="pcs">шт</option></select></label></div>
<button class="btn g">Добавить</button></form>
<p class="lbl" style="margin-top:16px">Быстро добавить</p><div class="chips">${STAPLES.filter(k => !S.pantry[k]).map(k => `<button class="chip" data-a="panQuick" data-k="${k}">${esc(PM[k].n)}</button>`).join('')}</div>
${AI ? '<p style="margin-top:18px"><button class="btn pri" data-a="pantryIdeas">Что приготовить из этого</button></p>' : ''}</div>`;
}
function catInfo() {
  const st = Object.keys(CAT), m = CATMETA, upd = m?.updated || st.map(s => CAT[s].updated).filter(isDate).sort().pop();
  if (CATSTATE === 'loading') return '<p class="mut">Загружаю каталог цен магазинов…</p>';
  if (!st.length) return `<div class="card sm">${CATSTATE === 'none' ? 'Каталог цен доступен, когда приложение открыто в Claude под вашим аккаунтом.' : CATSTATE === 'slow' ? 'Каталог отвечает медленно — попробуйте открыть раздел позже.' : 'В каталоге пока нет цен.'}</div>`;
  const mine = C().stores.filter(s => !CAT[s]);
  return `<div class="card catinfo"><p><b>Каталог обновляется автоматически 2 раза в неделю</b>${m?.schedule ? ` (${esc(m.schedule)})` : ''}. ${isDate(upd) ? `Последнее обновление: ${fmtD(upd, { day: 'numeric', month: 'long' })}.` : ''}${CATSTATE === 'cache' ? ' Показана сохранённая копия.' : ''}</p>
<ul>${st.map(s => { const ks = catKeys(s), pr = ks.map(k => catEntry(k, s)).filter(e => e.promo && !(e.until && e.until < today())), un = pr.map(e => e.until).filter(Boolean).sort()[0];
    return `<li><b>${esc(s)}</b> — ${ks.length} ${plural(ks.length, ['цена', 'цены', 'цен'])}${pr.length ? `, из них акций: ${pr.length}${un ? ` (до ${fmtD(un)})` : ''}` : ''} · ${esc(CAT[s].method || 'источник указан у каждой цены')}${S.stores.includes(s) ? '' : ` <button class="btn sm" data-a="tStore" data-s="${esc(s)}">Добавить в мои магазины</button>`}</li>`; }).join('')}</ul>
${mine.length ? `<p class="sm mut">Нет открытых данных: ${mine.map(esc).join(', ')}. Их цены добавляйте из чека или ценника — сравнение учтёт их сразу.</p>` : ''}
<p class="sm mut">Цены собирает служебный ИИ‑агент: с официальных сайтов магазинов и через поиск в интернете. У каждой цены есть источник и дата; придуманных цен в каталоге нет.</p></div>`;
}
function storeView() {
  const cand = [...new Set([...S.stores, ...Object.keys(CAT)])];
  if (!cand.length) return '';
  const cs = cand.includes(U.cs) ? U.cs : (S.stores.find(s => CAT[s]) || cand[0]);
  const { L } = calc(), inList = new Set(L.filter(it => it.buy > 0).map(it => it.k));
  const keys = [...new Set([...catKeys(cs), ...Object.values(S.prices).filter(e => e.s === cs).map(e => e.k), ...inList])];
  const others = S.stores.filter(s => s !== cs);
  const rows = keys.map(k => {
    const h = pe(k, cs), hu = h ? entryUnit(h) : null;
    let b = null; for (const s of others) { const e = pe(k, s); if (e) { const u = entryUnit(e); if (!b || u.up < b.u.up) b = { s, e, u }; } }
    return { k, h, hu, b, d: hu && b ? (hu.up - b.u.up) / b.u.up * 100 : null, list: inList.has(k) };
  }).filter(x => x.h || x.list).sort((a, b) => (b.list - a.list) || (!!b.h - !!a.h) || nameOfKey(a.k).localeCompare(nameOfKey(b.k), 'ru'));
  const cheaper = rows.filter(x => x.d != null && x.d < -0.5).length, dearer = rows.filter(x => x.d != null && x.d > 0.5).length;
  return `<div class="chips" role="group" aria-label="Магазин">${cand.map(s => `<button class="chip" data-a="cs" data-s="${esc(s)}" aria-pressed="${s === cs}">${esc(s)}${catKeys(s).length ? ` · ${catKeys(s).length}` : ''}</button>`).join('')}</div>
${others.length ? `<p class="sm mut" style="margin:10px 0">${esc(cs)} против других ваших магазинов (${others.map(esc).join(', ')}): дешевле — ${cheaper}, дороже — ${dearer}${rows.some(x => x.h && x.d == null) ? ', по остальным нет цены для сравнения' : ''}.</p>` : `<p class="sm mut" style="margin:10px 0">Выберите ещё магазины, чтобы видеть разницу в ценах.</p>`}
${rows.length ? `<ul class="sv">${rows.map(x => `<li><div class="sv-n"><b>${esc(nameOfKey(x.k))}</b>${x.list ? ' <span class="badge b-ok">в списке</span>' : ''}${x.h?.pname ? `<small>${esc(x.h.pname)}</small>` : ''}</div>
<div class="sv-p">${x.h ? `<button class="cell" data-a="entry" data-k="${esc(x.k)}" data-s="${esc(cs)}"><b>${money2(x.hu.up)}/${UN[unitOf(x.k)]}</b>${x.hu.promo ? ` <span class="badge b-promo">акция${x.h.until ? ' до ' + fmtD(x.h.until) : ''}</span>` : ''}${x.hu.expired ? ' <span class="badge b-old">акция истекла</span>' : ''}<small>${fmtD(x.h.date)} · ${esc(x.h.cat ? 'каталог' : x.h.src)}</small></button>` : `<button class="cell mut" data-a="addPrice" data-k="${esc(x.k)}" data-s="${esc(cs)}">нет данных · + цена</button>`}</div>
<div class="sv-o">${x.b ? `У других: <button class="lnk" data-a="entry" data-k="${esc(x.k)}" data-s="${esc(x.b.s)}">${esc(x.b.s)} — ${money2(x.b.u.up)}/${UN[unitOf(x.k)]}${x.b.u.promo ? ', акция' : ''}</button>${x.d == null ? '' : Math.abs(x.d) < 0.5 ? ' · одинаково' : ` <span class="badge ${x.d < 0 ? 'b-ok' : 'b-promo'}">здесь ${x.d < 0 ? 'дешевле' : 'дороже'} на ${num(Math.abs(x.d))}%</span>`}` : `<span class="mut">${others.length ? 'В других ваших магазинах цены нет' : ''}</span>`}</div></li>`).join('')}</ul>` : `<p class="mut">Для ${esc(cs)} пока нет цен.</p>`}`;
}
V.stores = () => {
  const all = [...new Set([...C().stores, ...S.customStores, ...S.stores, ...Object.keys(CAT)])];
  const { L } = calc(), buyL = L.filter(it => it.buy > 0);
  let cmp = '';
  if (buyL.length && S.stores.length) {
    const rows = S.stores.map(s => ({ lbl: s, r: evalCombo(L, [s]) }));
    if (S.stores.length > 1) { rows.push({ lbl: 'Все выбранные (макс. экономия)', r: evalCombo(L, S.stores) }); const cv = optimizeStores(L, 'conv')[0]; rows.push({ lbl: 'Меньше магазинов: ' + (cv.used.length ? cv.used : cv.c).join(' + '), r: cv }); }
    const anyKnown = rows.some(x => x.r.known);
    const mx = Math.max(...rows.map(x => x.r.total), 1), best = Math.min(...rows.map(x => x.r.total));
    cmp = anyKnown ? `<div class="bars cmp">${rows.map(x => `<div class="bar ${x.r.total === best ? 'best' : ''}"><span>${esc(x.lbl)}<small>цены известны: ${x.r.known} из ${x.r.n}</small></span><div class="track"><i style="width:${x.r.total / mx * 100}%"></i></div><b>${money(x.r.total)}${x.r.total > best + .5 ? `<small>+${money(x.r.total - best)}</small>` : ''}</b></div>`).join('')}</div>
<p class="sm mut" style="margin-top:8px">Где цены нет, подставлена оценка ИИ. Чем больше подтверждённых цен, тем точнее сравнение.</p>`
      : '<p class="mut">Сравнение появится, когда у товаров из списка будут цены хотя бы в одном магазине.</p>';
  } else cmp = `<p class="mut">${!S.stores.length ? 'Выберите магазины выше.' : 'Сначала составьте меню — тогда здесь будет сравнение корзины по магазинам.'}</p>`;
  const keys = U.tbl === 'list' ? buyL.map(it => it.k) : [...new Set([...Object.values(S.prices).filter(e => S.stores.includes(e.s)).map(e => e.k), ...S.stores.flatMap(catKeys)])];
  const tbl = keys.length && S.stores.length ? `<div class="scroll"><table><thead><tr><th>Товар</th>${S.stores.map(s => `<th>${esc(s)}</th>`).join('')}</tr></thead><tbody>${keys.sort((a, b) => nameOfKey(a).localeCompare(nameOfKey(b), 'ru')).map(k => {
    const cells = S.stores.map(s => { const e = pe(k, s); return e ? { s, e, u: entryUnit(e) } : null; });
    const mn = Math.min(...cells.filter(Boolean).map(c => c.u.up));
    return `<tr><td>${esc(nameOfKey(k))}${S.est[k] ? `<small>оценка ИИ: ${money2(S.est[k].v)}/${UN[unitOf(k)]}</small>` : ''}</td>${cells.map((c, i) => c ? `<td class="${c.u.up === mn && cells.filter(Boolean).length > 1 ? 'best' : ''}"><button class="cell" data-a="entry" data-k="${esc(k)}" data-s="${esc(S.stores[i])}">${money2(c.u.up)}/${UN[unitOf(k)]}${c.u.promo ? ' <span class="badge b-promo">акция</span>' : ''}<small>${fmtD(c.e.date)} · ${esc(c.e.cat ? 'каталог' : c.e.src)}</small></button></td>` : `<td><button class="cell mut" data-a="addPrice" data-k="${esc(k)}" data-s="${esc(S.stores[i])}">+ цена</button></td>`).join('')}</tr>`; }).join('')}</tbody></table></div>`
    : `<p class="mut">${U.tbl === 'list' ? 'Нет товаров в списке покупок.' : 'Цен пока нет.'}</p>`;
  return `<div class="wrap"><h1>Магазины и цены</h1>
<p class="mut">Выберите, где вы покупаете. Сравнение и список покупок учитывают только эти магазины.</p>
<div class="chips">${all.map(s => `<button class="chip" data-a="tStore" data-s="${esc(s)}" aria-pressed="${S.stores.includes(s)}">${esc(s)}</button>`).join('')}</div>
<form class="ask" data-form="addStore" style="margin-top:10px;max-width:460px"><input id="new-store" placeholder="Другой магазин или рынок" aria-label="Название магазина"><button class="btn">Добавить</button></form>
<h2>Каталог цен магазинов</h2>${catInfo()}
<h2>Цены в магазине и разница с другими</h2>${storeView()}
<h2>Где выгоднее купить корзину</h2>${cmp}
${S.stores.length > 1 ? `<label class="f" style="max-width:320px;margin-top:14px"><span>Цена лишней поездки в магазин, ${cur()}</span><input type="number" inputmode="numeric" min="0" data-f="settings.penalty" data-t="num" value="${S.settings.penalty}"></label>` : ''}
<h2>Добавить свои цены</h2>
<p class="sm mut">Для магазинов без открытых данных и для обычных (не акционных) цен добавьте цены сами — с датой и источником. Если ваша цена новее каталожной, используется ваша. Неподтверждённые цены всегда помечены как оценка.</p>
<div class="row">${AIimg ? '<label class="btn pri" for="photo-in">Фото чека, ценника или листовки</label><input id="photo-in" type="file" accept="image/*" multiple hidden data-c="photo">' : ''}${AI ? '<button class="btn" data-a="textImport">Вставить текст с сайта</button>' : ''}<button class="btn" data-a="csvImport">Импорт CSV</button><button class="btn" data-a="addPrice">Ввести цену вручную</button></div>
<h2>Все цены по магазинам</h2>
<div class="seg" role="group" aria-label="Какие товары" style="margin-bottom:10px"><button data-a="tbl" data-v="list" aria-pressed="${U.tbl === 'list'}">Из списка покупок</button><button data-a="tbl" data-v="all" aria-pressed="${U.tbl === 'all'}">Все цены</button></div>
${tbl}</div>`;
};
function favList() {
  return `<ul class="fl">${S.favs.map(f => `<li><button class="mc-img" data-a="favOpen" data-id="${esc(f.id)}" aria-label="Рецепт: ${esc(f.r.t)}">${pic(f.r)}</button><div><b>${esc(f.r.t)}</b><p class="meta">${f.r.min} мин · ${costPer(f.r, rCost(f.r).c)} · ${num(kcal1(f.r))} ккал/порц.</p><button class="btn sm" data-a="favOpen" data-id="${esc(f.id)}">Открыть</button></div></li>`).join('')}</ul>`;
}
function statsHTML() {
  const h = S.hist.slice(0, 8).reverse();
  if (!h.length) return '<p class="mut">История появится, когда вы завершите первую неделю в разделе «Покупки».</p>';
  const mx = Math.max(1, ...h.map(x => Math.max(+x.spent || 0, +x.budget || 0))), avg = h.reduce((s, x) => s + (+x.spent || 0), 0) / h.length;
  const [last, prev] = S.hist, ch = prev && prev.spent ? (last.spent - prev.spent) / prev.spent * 100 : null;
  return `<div class="kpis"><div><b>${moneyC(avg, last.cur)}</b><span>в среднем за неделю</span></div>${ch != null ? `<div><b class="${ch > 0 ? 'up' : 'down'}">${ch > 0 ? '+' : '−'}${num(Math.abs(ch))}%</b><span>последняя неделя к предыдущей</span></div>` : ''}</div>
<div class="bars">${h.map(x => `<div class="bar ${x.spent > x.budget ? 'hi' : ''}"><span>${fmtD(x.start)}</span><div class="track"><i style="width:${(+x.spent || 0) / mx * 100}%"></i><b class="mk" style="left:${(+x.budget || 0) / mx * 100}%"></b></div><b>${moneyC(x.spent, x.cur)}</b></div>`).join('')}</div>
<p class="sm mut">Красная отметка — бюджет недели.</p>
<ul class="hl">${S.hist.map(x => `<li><span><b>${fmtD(x.start)} – ${fmtD(x.end)}</b><br><span class="sm mut">потрачено ${moneyC(x.spent, x.cur)} из ${moneyC(x.budget, x.cur)} · покупок ${x.bought}</span></span><span class="row"><button class="btn sm" data-a="hView" data-id="${esc(x.id)}">Открыть</button><button class="btn sm" data-a="repeat" data-id="${esc(x.id)}">Повторить</button></span></li>`).join('')}</ul>`;
}
V.profile = () => {
  const p = S.profile, cs = Object.entries(COUNTRIES);
  return `<div class="wrap"><h1>${esc(p.name || 'Профиль')}</h1>
<p class="mut">${esc(C().n)}${p.city ? ', ' + esc(p.city) : ''} · ${cloud === 'cloud' ? 'данные хранятся приватно в вашем аккаунте Claude: вход и регистрация — через него' : 'данные хранятся только в этом браузере'}</p>
<h2>Семья и питание</h2>
<div class="grid2"><label class="f"><span>Имя</span><input id="p-name" data-f="profile.name" value="${esc(p.name)}"></label>
<div class="f"><span class="lbl">Человек в семье</span><div class="stepper"><button class="btn" data-a="pPers" data-v="-1" aria-label="Меньше">−</button><b>${p.persons}</b><button class="btn" data-a="pPers" data-v="1" aria-label="Больше">+</button></div></div></div>
<div class="f"><span class="lbl">Приёмы пищи</span><div class="chips">${MEALK.map(m => `<button class="chip" data-a="pMeal" data-m="${m}" aria-pressed="${p.meals.includes(m)}">${MT[m]}</button>`).join('')}</div></div>
<div class="f"><span class="lbl">Тип питания</span><div class="chips">${T.diets.map(([k, n]) => `<button class="chip" data-a="pDiet" data-v="${k}" aria-pressed="${p.diet === k}">${n}</button>`).join('')}</div></div>
<h2>Аллергии и ограничения</h2>
<div class="f"><span class="lbl">Аллергии и непереносимости — такие блюда не попадут в меню</span><div class="chips">${ALGS.map(a => `<button class="chip warn" data-a="pAlg" data-v="${a}" aria-pressed="${p.alg.includes(a)}">${TAGN[a]}</button>`).join('')}</div></div>
<label class="f"><span>Не любим и не используем (через запятую)</span><textarea id="p-dis" rows="2" data-f="profile.dislikes" placeholder="Например: печень, грибы, кинза">${esc(p.dislikes)}</textarea></label>
<label class="f"><span>Пожелания к меню</span><textarea id="p-notes" rows="2" data-f="profile.notes" placeholder="Например: детям без острого, побольше супов">${esc(p.notes)}</textarea></label>
<h2>Бюджет и регион</h2>
<div class="f"><span class="lbl">Бюджет на неделю</span><div class="chips">${C().budgets.map(b => `<button class="chip" data-a="pBudget" data-v="${b}" aria-pressed="${+p.budget === b}">${num(b)} ${cur()}</button>`).join('')}</div></div>
<div class="grid2"><label class="f"><span>Своя сумма</span><input id="p-budget" type="number" inputmode="numeric" min="0" data-f="profile.budget" data-t="num" value="${p.budget}"></label>
<label class="f"><span>Валюта</span><select id="p-cur" data-f="profile.cur">${CURS.map(c => `<option ${c === cur() ? 'selected' : ''}>${c}</option>`).join('')}</select></label>
<label class="f"><span>Страна</span><select id="p-country" data-f="profile.country">${cs.map(([k, c]) => `<option value="${k}" ${k === p.country ? 'selected' : ''}>${c.n}</option>`).join('')}</select></label>
<label class="f"><span>Город</span><input id="p-city" data-f="profile.city" value="${esc(p.city)}"></label></div>
<p><a class="btn" href="#stores">Магазины: ${S.stores.length ? S.stores.map(esc).join(', ') : 'не выбраны'}</a></p>
<h2>История и статистика расходов</h2>${statsHTML()}
<h2>Избранные рецепты</h2>${S.favs.length ? favList() : '<p class="mut">Отмечайте блюда сердечком в плане — они появятся здесь.</p>'}
<h2>Настройки</h2>
<div class="grid2"><label class="f"><span>Тема</span><select id="p-theme" data-f="settings.theme"><option value="system" ${S.settings.theme === 'system' ? 'selected' : ''}>Как в системе</option><option value="light" ${S.settings.theme === 'light' ? 'selected' : ''}>Светлая</option><option value="dark" ${S.settings.theme === 'dark' ? 'selected' : ''}>Тёмная</option></select></label>
<label class="f"><span>Язык рецептов</span><select id="p-lang" data-f="profile.lang">${Object.entries(T.langs).map(([k, n]) => `<option value="${k}" ${k === (p.lang || 'ru') ? 'selected' : ''}>${n}</option>`).join('')}</select></label></div>
<p class="sm mut">Интерфейс пока на русском; румынский и английский подключаются отдельными словарями.</p>
<div class="row" style="margin-top:10px"><button class="btn" data-a="exportData">Копировать мои данные (JSON)</button><button class="btn" data-a="resetAsk">Удалить все данные</button></div></div>`;
};

/* ---------- онбординг ---------- */
const newDraft = () => ({ name: '', country: 'MD', city: COUNTRIES.MD.city, cur: 'MDL', persons: 2, meals: ['breakfast', 'lunch', 'dinner'], diet: 'any', alg: [], dislikes: '', stores: [], custom: [], budget: 1000, staples: [] });
V.onb = () => {
  const s = U.onb, D = U.draft, c = COUNTRIES[D.country] || COUNTRIES.OT;
  const dots = `<div class="dots" aria-label="Шаг ${s + 1} из 5">${[0, 1, 2, 3, 4].map(i => `<i class="${i <= s ? 'on' : ''}"></i>`).join('')}</div>`;
  let body = '';
  if (s === 0) body = `<h1>Питаемся вкусно и в рамках бюджета</h1><p class="mut">Задайте бюджет и предпочтения — SmartBasket AI составит меню на неделю и покажет, что, где и почём купить.</p>
<p class="sm mut">${cloud === 'cloud' ? 'Отдельная регистрация не нужна: профиль сохранится приватно в вашем аккаунте Claude.' : cloud === 'local' ? 'Профиль сохранится в этом браузере.' : 'Подключаю хранилище аккаунта…'}</p>
<label class="f"><span>Как вас зовут</span><input id="o-name" data-d="name" value="${esc(D.name)}" autocomplete="given-name"></label>
<div class="grid2"><label class="f"><span>Страна</span><select id="o-country" data-d="country">${Object.entries(COUNTRIES).map(([k, x]) => `<option value="${k}" ${k === D.country ? 'selected' : ''}>${x.n}</option>`).join('')}</select></label>
<label class="f"><span>Город</span><input id="o-city" data-d="city" value="${esc(D.city)}"></label></div>`;
  if (s === 1) body = `<h1>Семья и питание</h1>
<div class="f"><span class="lbl">Сколько человек едят</span><div class="stepper"><button class="btn" data-a="dPers" data-v="-1" aria-label="Меньше">−</button><b>${D.persons}</b><button class="btn" data-a="dPers" data-v="1" aria-label="Больше">+</button></div></div>
<div class="f"><span class="lbl">Какие приёмы пищи планировать</span><div class="chips">${MEALK.map(m => `<button class="chip" data-a="dArr" data-k="meals" data-v="${m}" aria-pressed="${D.meals.includes(m)}">${MT[m]}</button>`).join('')}</div></div>
<div class="f"><span class="lbl">Тип питания</span><div class="chips">${T.diets.map(([k, n]) => `<button class="chip" data-a="dDiet" data-v="${k}" aria-pressed="${D.diet === k}">${n}</button>`).join('')}</div></div>`;
  if (s === 2) body = `<h1>Аллергии и ограничения</h1><p class="mut">Блюда с этими продуктами не попадут в меню: приложение проверяет каждый ингредиент.</p>
<div class="f"><span class="lbl">Аллергии и непереносимости</span><div class="chips">${ALGS.map(a => `<button class="chip warn" data-a="dArr" data-k="alg" data-v="${a}" aria-pressed="${D.alg.includes(a)}">${TAGN[a]}</button>`).join('')}</div></div>
<label class="f"><span>Не любите или не хотите видеть в рецептах</span><textarea id="o-dis" rows="3" data-d="dislikes" placeholder="Например: печень, грибы, кинза">${esc(D.dislikes)}</textarea></label>`;
  if (s === 3) body = `<h1>Где вы покупаете продукты</h1><p class="mut">Можно выбрать несколько — приложение сравнит цены и подскажет, где выгоднее.</p>
<div class="chips">${[...new Set([...c.stores, ...D.custom])].map(x => `<button class="chip" data-a="dArr" data-k="stores" data-v="${esc(x)}" aria-pressed="${D.stores.includes(x)}">${esc(x)}</button>`).join('')}</div>
<form class="ask" data-form="dStore" style="margin-top:12px;max-width:460px"><input id="o-store" placeholder="Другой магазин или рынок" aria-label="Название магазина"><button class="btn">Добавить</button></form>`;
  if (s === 4) body = `<h1>Бюджет на неделю</h1>
<div class="f"><div class="chips">${c.budgets.map(b => `<button class="chip" data-a="dBudget" data-v="${b}" aria-pressed="${+D.budget === b}">${num(b)} ${esc(D.cur)}</button>`).join('')}</div></div>
<div class="grid2"><label class="f"><span>Своя сумма</span><input id="o-budget" type="number" inputmode="numeric" min="0" data-d="budget" value="${esc(D.budget)}"></label>
<label class="f"><span>Валюта</span><select id="o-cur" data-d="cur">${CURS.map(x => `<option ${x === D.cur ? 'selected' : ''}>${x}</option>`).join('')}</select></label></div>
<div class="f"><span class="lbl">Что обычно уже есть дома</span><div class="chips">${STAPLES.map(k => `<button class="chip" data-a="dArr" data-k="staples" data-v="${k}" aria-pressed="${D.staples.includes(k)}">${esc(PM[k].n)}</button>`).join('')}</div></div>`;
  return `<div class="wrap" style="max-width:640px">${dots}${body}<div class="onb-nav">${s ? '<button class="btn" data-a="onbBack">Назад</button>' : '<span></span>'}<button class="btn pri" data-a="onbNext">${s === 4 ? 'Готово' : 'Далее'}</button></div></div>`;
};

/* ---------- рендер ---------- */
let themed = false;
function applyTheme() {
  const t = S.settings.theme, el = document.documentElement;
  if (t === 'light' || t === 'dark') { el.dataset.theme = t; themed = true; }
  else if (themed) { if (VT) el.dataset.theme = VT; else delete el.dataset.theme; themed = false; }
}
function render() {
  dirty(); applyTheme();
  const v = $('#view'), a = document.activeElement, fid = a && v.contains(a) ? a.id : null;
  const fval = fid && 'value' in a ? a.value : null, sel = fid && typeof a.selectionStart === 'number' ? [a.selectionStart, a.selectionEnd] : null;
  let r = S.profile ? (location.hash.slice(1) || 'home') : 'onb';
  if (!V[r] || (r === 'onb' && S.profile)) r = 'home';
  if (!S.profile && !U.draft) U.draft = newDraft();
  try { v.innerHTML = V[r](); } catch (e) { console.error(e); v.innerHTML = `<div class="wrap"><p class="note">Ошибка отображения: ${esc(e.message)}</p></div>`; }
  $$('#tabs a').forEach(x => x.setAttribute('aria-current', x.getAttribute('href') === '#' + r ? 'page' : 'false'));
  $('#tabs').hidden = r === 'onb'; syncLabel();
  if (fid) { const el = document.getElementById(fid); if (el) { if (fval != null && el.type !== 'checkbox' && el.type !== 'file') el.value = fval; el.focus(); if (sel) try { el.setSelectionRange(...sel); } catch {} } }
}

/* ---------- действия ---------- */
const A = {};
A.close = () => { if (U.busy) U.busy.ctl.abort(); closeSheet(); };
A.undo = () => { const s = U.undo.pop(); if (!s) return; S.plan = s.plan; S.est = s.est; S.profile.budget = s.budget; S.pantry = s.pantry; save('plan', 'state'); render(); toast('Изменение отменено'); };
A.genSheet = () => AI ? genSheet() : toast('ИИ недоступен в этом окне');
A.gPers = (d) => { const p = S.profile; p.persons = Math.max(1, Math.min(12, p.persons + +d.v)); $('#g-pers').textContent = p.persons; save('state'); };
A.gMeal = (d, el) => { const m = S.profile.meals, i = m.indexOf(d.m); if (i >= 0 && m.length > 1) m.splice(i, 1); else if (i < 0) m.push(d.m); S.profile.meals = MEALK.filter(x => m.includes(x)); el.setAttribute('aria-pressed', S.profile.meals.includes(d.m)); save('state'); };
A.gen = () => {
  const b = +$('#g-budget').value; if (b > 0) S.profile.budget = b;
  U.notes = $('#g-notes').value.trim(); const week = $('#g-week').value; save('state'); closeSheet();
  generate({ week, notes: U.notes });
};
A.optimize = () => optimizeBudget(false);
A.pantryIdeas = () => pantryIdeas();
A.matchPhotos = () => matchPhotos();
A.day = d => { U.day = +d.d; render(); };
A.recipe = d => { const { r } = slotR(+d.d, d.t); if (r) openRecipe(r, { d: +d.d, t: d.t }, () => save('plan')); };
A.replace = d => {
  if (!AI) return toast('ИИ недоступен в этом окне');
  const { r } = slotR(+d.d, d.t);
  sheet(`<h2 tabindex="-1">Заменить: ${esc(DAYS[+d.d])}, ${esc(MT[d.t].toLowerCase())}</h2>${r ? `<p class="mut">Сейчас: ${esc(r.t)} · ≈ ${money(rCost(r).c)}</p>` : ''}
<div class="chips" style="margin:0 0 14px">${['Дешевле', 'Быстрее в готовке', 'Сытнее', 'Другое блюдо', 'Из того, что есть дома'].map(s => `<button class="chip" data-a="repGo" data-d="${d.d}" data-t="${d.t}" data-w="${s}">${s}</button>`).join('')}</div>
<form class="ask" data-form="repFree" data-d="${d.d}" data-t="${d.t}"><input id="rep-text" placeholder="Своё пожелание: например, с курицей и рисом" aria-label="Пожелание к замене"><button class="btn pri">Подобрать</button></form>`);
};
A.repGo = d => { closeSheet(); replaceSlot(+d.d, d.t, d.w.toLowerCase()); };
A.pickOpt = d => {
  const o = U.opts?.[+d.i]; if (!o) return; const c = U.optCtx;
  let dd = c.d, tt = c.t;
  if (c.free) { const ds = $('#o-day'), ms = $('#o-meal'); dd = ds ? +ds.value : U.day; tt = ms ? ms.value : (S.plan?.meals || S.profile.meals)[0]; }
  closeSheet(); putInPlan(o.r, dd, tt); toast(`«${o.r.t}» — ${DAYS[dd].toLowerCase()}, ${MT[tt].toLowerCase()}`, true);
};
A.optRecipe = d => { const o = U.opts?.[+d.i]; if (o) openRecipe(o.r, { opt: +d.i }); };
A.backOpts = () => showOptions();
A.favOpt = (d, el) => { const o = U.opts?.[+d.i]; if (!o) return; addFav(o.r); el.textContent = 'В избранном'; el.disabled = true; };
function addFav(r) { if (isFav(r)) return; const f = { id: uid(), r: clone(r), d: today() }; S.favs.unshift(f); writeDoc('f_' + f.id, f); }
A.fav = (d, el) => {
  const { r } = slotR(+d.d, d.t); if (!r) return;
  const f = S.favs.find(x => x.r.t.toLowerCase() === r.t.toLowerCase());
  if (f) { S.favs = S.favs.filter(x => x !== f); delDoc('f_' + f.id); toast('Убрано из избранного'); } else { addFav(r); toast('Добавлено в избранное'); }
  if (!$('#sheet').hidden) { el.setAttribute('aria-pressed', !f); el.lastChild.textContent = f ? 'В избранное' : 'В избранном'; }
  render();
};
A.favOpen = d => { const f = S.favs.find(x => x.id === d.id); if (f) openRecipe(f.r, { fav: f.id }, () => writeDoc('f_' + f.id, f)); };
A.favToPlan = d => { const f = S.favs.find(x => x.id === d.id); if (!f) return; const dd = +$('#f-day').value, tt = $('#f-meal').value; closeSheet(); putInPlan(f.r, dd, tt); toast(`«${f.r.t}» добавлено в план`, true); };
A.favDel = d => { S.favs = S.favs.filter(x => x.id !== d.id); delDoc('f_' + d.id); closeSheet(); render(); };
A.swap = async d => {
  const r = S.plan.days[+d.d].m[d.t]?.r, x = r?.ing[+d.i]; if (!x) return;
  const cost = toBase(PM[x.i], x.q, x.u) * bestUp(ik(x)).up; let res;
  try {
    res = await ask(`В рецепте «${r.t}» (${r.serv} порц.) замени ингредиент «${ingName(x)}» (${fqi(x)}, ≈ ${Math.round(cost)} ${cur()}) на более дешёвый аналог, чтобы блюдо осталось вкусным.
Остальные ингредиенты: ${r.ing.filter(y => y !== x).map(ingName).join(', ')}.
${ctxProfile()}
Ответь ТОЛЬКО JSON: {"to":{"i":"id из каталога","q":300,"u":"g"},"why":"кратко","price":цена нового продукта за 1 кг/л/шт, если у него нет подтверждённой цены}. Если продукта нет в каталоге — {"n":"название","q":…,"u":…,"p":цена,"a":[теги аллергенов]}.
${ctxTail()}`, { title: 'Ищу дешёвую замену', sub: `${ingName(x)} в блюде «${r.t}»`, tier: 'quick' });
  } catch { return; }
  unbusy();
  const nr = normR({ t: r.t, ing: [res?.to] }); const nx = nr?.ing[0];
  if (!nx) return toast('Замену подобрать не удалось');
  if (nx.i && +res.price > 0 && !bestUp(nx.i).ok) S.est[nx.i] = { v: +res.price, d: today() };
  if (!nx.i && nx.p > 0) S.est[ik(nx)] = { v: nx.p, d: today() };
  const bad = check({ t: '', ing: [nx] });
  if (bad.length) return toast('Предложенная замена нарушает ограничения: ' + bad[0]);
  const nc = toBase(PM[nx.i], nx.q, nx.u) * bestUp(ik(nx)).up;
  U.pending = { d: +d.d, t: d.t, i: +d.i, nx };
  sheet(`<h2 tabindex="-1">Замена ингредиента</h2><p><b>${esc(ingName(x))}</b>, ${fqi(x)} → <b>${esc(ingName(nx))}</b>, ${fqi(nx)}</p>
<p class="cost">${nc < cost ? `<span class="badge b-ok">экономия ≈ ${money(cost - nc)}</span>` : `<span class="badge b-promo">не дешевле: +${money(nc - cost)}</span>`}</p>
${res.why ? `<p class="mut">${esc(res.why)}</p>` : ''}<div class="acts"><button class="btn pri" data-a="swapApply">Заменить</button><button class="btn" data-a="recipe" data-d="${d.d}" data-t="${d.t}">Отмена</button></div>`);
};
A.swapApply = () => {
  const p = U.pending; if (!p) return; const r = S.plan.days[p.d].m[p.t]?.r; if (!r) return;
  snap(); r.ing[p.i] = p.nx; r.steps = null; r.tip = ''; fixPh(r); U.pending = null; save('plan'); render();
  openRecipe(r, { d: p.d, t: p.t }, () => save('plan')); toast('Ингредиент заменён, рецепт пересчитан', true);
};
A.seg = d => { U.seg = d.v; render(); };
A.mode = d => { S.settings.mode = d.v; save('state'); render(); };
A.group = d => { S.settings.group = d.v; save('state'); render(); };
A.tbl = d => { U.tbl = d.v; render(); };
A.cs = d => { U.cs = d.s; render(); };
A.check = (d, el) => { if (el.checked) S.checks[d.k] = 1; else { delete S.checks[d.k]; delete S.paid[d.k]; } save('plan'); render(); };
A.item = d => {
  const { L, R } = calc(), it = L.find(x => x.k === d.k); if (!it) return;
  const pk = R.pick[it.k], offs = Object.values(it.offers).sort((a, b) => a.cost - b.cost);
  sheet(`<h2 tabindex="-1">${esc(it.n)}</h2>
<p class="mut">Нужно на неделю: ${fq(it.need, it.u)}${it.have ? ` · дома ${fq(it.have, it.u)}` : ''} · купить: ${itemQty(it, pk)}</p>
<p class="lbl">Используется в блюдах</p><ul class="sm" style="margin:0 0 14px">${[...new Set(it.uses)].map(u => `<li>${esc(u)}</li>`).join('')}</ul>
<p class="lbl">Цены в ваших магазинах</p>
${offs.length ? `<div class="scroll"><table><thead><tr><th>Магазин</th><th>За ${UN[it.u]}</th><th>Итого</th><th>Обновлено</th></tr></thead><tbody>${offs.map(o => `<tr><td>${esc(o.s)}${o.promo ? ' <span class="badge b-promo">акция</span>' : ''}${o.expired ? ' <span class="badge b-old">акция истекла</span>' : ''}</td><td>${money2(o.up)}</td><td><b>${money(o.cost)}</b></td><td>${fmtD(o.e.date)} · ${esc(o.e.src)}</td></tr>`).join('')}</tbody></table></div>` : '<p class="sm mut">Подтверждённых цен пока нет.</p>'}
${S.est[it.k] ? `<p class="sm"><span class="badge b-est">оценка ИИ</span> ${money2(S.est[it.k].v)} за ${UN[it.u]} · от ${fmtD(S.est[it.k].d)} · не подтверждена магазином</p>` : ''}
${it.buy > 0 ? `<form class="card" data-form="paid" data-k="${esc(it.k)}" style="margin-top:14px"><label class="f"><span>Сколько заплатили фактически, ${cur()}</span><input id="paid-v" type="number" inputmode="decimal" step="any" min="0" value="${S.paid[it.k] ?? ''}"></label>
<div class="grid2"><label class="f"><span>Магазин</span><select id="paid-s">${[...new Set([...S.stores, ...S.customStores])].map(s => `<option ${s === pk?.s ? 'selected' : ''}>${esc(s)}</option>`).join('')}</select></label>
<label class="f"><span>Купили, ${UN[it.u]}</span><input id="paid-q" type="number" inputmode="decimal" step="any" min="0" value="${+(pk?.packs ? pk.packs * pk.size : it.buy).toFixed(3)}"></label></div>
<label class="inl"><input type="checkbox" id="paid-save" checked> Сохранить как цену магазина (из чека)</label><button class="btn g" style="margin-top:8px">Отметить купленным</button></form>` : ''}
<div class="acts" style="margin-top:14px"><button class="btn" data-a="addPrice" data-k="${esc(it.k)}">Добавить цену</button><button class="btn" data-a="haveHome" data-k="${esc(it.k)}">Это уже есть дома</button></div>`);
};
A.haveHome = d => {
  const it = calc().L.find(x => x.k === d.k); if (!it) return;
  snap(); S.pantry[it.k] = { k: it.k, n: it.n, q: null, u: it.u }; save('state'); closeSheet(); render(); toast(`«${it.n}» отмечено как есть дома`, true);
};
A.panDel = d => { snap(); delete S.pantry[d.k]; save('state'); render(); };
A.panQuick = d => { S.pantry[d.k] = { k: d.k, n: PM[d.k].n, q: null, u: PM[d.k].u }; save('state'); render(); };
A.tStore = d => { const i = S.stores.indexOf(d.s); if (i >= 0) S.stores.splice(i, 1); else S.stores.push(d.s); save('state'); render(); };
A.entry = d => {
  const [k, s] = d.k != null ? [d.k, d.s] : String(d.id || '').split('|');
  const e = pe(k, s); if (!e) return; const u = entryUnit(e), own = S.prices[k + '|' + s], un = UN[unitOf(k)];
  const src = e.cat ? `каталог магазина · ${e.url ? `<a href="${esc(e.url)}" target="_blank" rel="noopener noreferrer">${esc(e.src)}</a>` : esc(e.src)}` : esc(e.src);
  sheet(`<h2 tabindex="-1">${esc(nameOfKey(k))}</h2><p class="mut">${esc(s)}${e.pname ? ' · ' + esc(e.pname) : ''}</p>
<p class="cost">${money2(e.price)} за ${num(e.size, 3)} ${un} · ${money2(u.up)}/${un}${e.promo ? ` <span class="badge ${u.expired ? 'b-old' : 'b-promo'}">${u.expired ? 'акция истекла' : 'акция'}${e.until ? ' до ' + fmtD(e.until) : ''}</span>` : ''}</p>
<p class="sm mut">Обновлено ${fmtD(e.date, { day: 'numeric', month: 'long', year: 'numeric' })} · источник: ${src}${e.reg ? ` · без скидки ${money2(e.reg)}` : ''}${e.soon ? ` · с ${fmtD(e.soon.from)} акция ${money2(e.soon.price)}` : ''}</p>
${e.cat ? '<p class="sm mut">Цены каталога обновляются автоматически два раза в неделю. Если в магазине цена другая — добавьте свою: она заменит каталожную, пока каталог не обновится.</p>' : ''}
${!e.cat && e.hist?.length ? `<p class="lbl">История цены</p><ul class="sm">${e.hist.map(h => `<li>${fmtD(h.date)}: ${money2(h.price / h.size)}/${un}</li>`).join('')}</ul>` : ''}
<div class="acts" style="margin-top:14px"><button class="btn" data-a="addPrice" data-k="${esc(k)}" data-s="${esc(s)}">${e.cat ? 'Добавить свою цену' : 'Обновить цену'}</button>${own ? `<button class="btn" data-a="entryDel" data-id="${esc(k + '|' + s)}">${e.cat ? 'Удалить мою старую цену' : 'Удалить'}</button>` : ''}</div>`);
};
A.entryDel = d => { delete S.prices[d.id]; save('prices'); closeSheet(); render(); };
function reviewSheet(title, keep) {
  const R = U.rev, stores = [...new Set([...S.stores, ...S.customStores, ...(R.store ? [R.store] : [])])];
  sheet(`<h2 tabindex="-1">${esc(title)}</h2>
<div class="grid2"><label class="f"><span>Магазин</span><select id="rv-store" data-rv="store"><option value="">— выберите —</option>${stores.map(s => `<option ${s === R.store ? 'selected' : ''}>${esc(s)}</option>`).join('')}</select></label>
<label class="f"><span>Дата цен</span><input id="rv-date" type="date" data-rv="date" value="${esc(R.date)}"></label></div>
${R.items.length ? '' : '<p class="mut">Товары с ценами не найдены.</p>'}
${R.items.map((x, i) => `<div class="rv"><label class="inl wide2"><input type="checkbox" data-rv="${i}.on" ${x.on ? 'checked' : ''}> ${esc(x.name || PM[x.i]?.n || 'Товар')}</label>
<label class="wide2">Товар в справочнике<select data-rv="${i}.i">${prodOpts(x.i, true)}</select></label>
${x.i ? '' : `<label class="wide2">Название своего товара<input data-rv="${i}.name" value="${esc(x.name)}"></label>`}
<label>Цена, ${cur()}<input type="number" inputmode="decimal" step="any" min="0" data-rv="${i}.price" value="${esc(x.price)}"></label>
<label>Количество, ${UN[PM[x.i]?.u || x.u || 'kg']}<input type="number" inputmode="decimal" step="any" min="0" data-rv="${i}.size" value="${esc(x.size)}"></label>
${x.i ? '' : `<label>Единица<select data-rv="${i}.u">${['kg', 'l', 'pcs'].map(u => `<option value="${u}" ${u === (x.u || 'kg') ? 'selected' : ''}>${UN[u]}</option>`).join('')}</select></label>`}
<label class="inl"><input type="checkbox" data-rv="${i}.promo" ${x.promo ? 'checked' : ''}> Акция</label>
${x.promo ? `<label>Цена без скидки<input type="number" inputmode="decimal" step="any" min="0" data-rv="${i}.reg" value="${esc(x.reg ?? '')}"></label><label>Акция до<input type="date" data-rv="${i}.until" value="${esc(x.until ?? '')}"></label>` : ''}</div>`).join('')}
<div class="acts"><button class="btn pri" data-a="saveRev">Сохранить цены</button>${R.manual ? '<button class="btn" data-a="revAdd">Ещё товар</button>' : ''}</div>`, null, keep);
}
A.addPrice = d => {
  const k = d.k || '', p = PM[k];
  U.rev = { store: d.s || S.stores[0] || '', date: today(), src: 'вручную', manual: true,
    items: [{ on: true, i: p ? k : '', name: p ? '' : (k ? nameOfKey(k) : ''), price: '', size: p ? (p.l ? 1 : p.pk) : 1, u: p?.u || 'kg', promo: false }] };
  reviewSheet('Добавить цену');
};
A.revAdd = () => { U.rev.items.push({ on: true, i: '', name: '', price: '', size: 1, u: 'kg', promo: false }); reviewSheet('Добавить цену', true); };
A.saveRev = () => {
  const R = U.rev; if (!R) return;
  const store = ($('#rv-store')?.value || '').trim(); if (!store) return toast('Выберите магазин');
  let n = 0;
  for (const x of R.items) {
    if (!x.on || !(+x.price > 0)) continue;
    const k = x.i && PM[x.i] ? x.i : x.name ? 'n:' + x.name.toLowerCase().trim() : null; if (!k) continue;
    upsertPrice({ k, n: PM[k] ? null : x.name.trim(), u: PM[k] ? PM[k].u : (x.u || 'kg'), s: store, price: +x.price, size: +x.size || 1, promo: x.promo, reg: +x.reg || null, until: isDate(x.until) ? x.until : null, date: isDate(R.date) ? R.date : today(), src: R.src });
    n++;
  }
  if (!S.stores.includes(store)) { S.stores.push(store); if (!C().stores.includes(store) && !S.customStores.includes(store)) S.customStores.push(store); save('state'); }
  save('prices'); U.rev = null; closeSheet(); render(); toast(n ? `Сохранено цен: ${n}` : 'Нечего сохранять: укажите цены');
};
function pushAlert(text, type, k) { S.alerts.unshift({ id: uid(), text, type, k, d: today() }); S.alerts = S.alerts.slice(0, 30); }
function upsertPrice(x) {
  const id = x.k + '|' + x.s, old = S.prices[id];
  const e = { k: x.k, n: x.n || null, u: x.u, s: x.s, price: +x.price, size: +x.size || 1, promo: !!x.promo, reg: x.reg ? +x.reg : null, until: x.until || null, date: x.date || today(), src: x.src || 'вручную',
    hist: old ? [{ price: old.price, size: old.size, date: old.date }, ...(old.hist || [])].slice(0, 5) : [] };
  S.prices[id] = e;
  const nm = x.n || PM[x.k]?.n || x.k, un = UN[x.u] || '';
  if (old) { const a = old.price / old.size, b = e.price / e.size; if (a > 0 && Math.abs(b - a) / a >= 0.03) pushAlert(`${b < a ? 'Подешевело' : 'Подорожало'}: ${nm} в ${x.s} — ${num(a, 2)} → ${num(b, 2)} ${cur()}/${un}`, b < a ? 'down' : 'up', x.k); }
  if (e.promo && !(e.until && e.until < today()) && (!old || !old.promo || old.price !== e.price)) pushAlert(`Акция: ${nm} в ${x.s} — ${num(e.price, 2)} ${cur()}${e.until ? ', до ' + fmtD(e.until) : ''}`, 'promo', x.k);
}
function matchProd(name) {
  const s = String(name || '').toLowerCase(); if (PM[s]) return s;
  let best = null, bl = 0;
  for (const p of P) for (const w of (p.n + ' ' + p.al).toLowerCase().split(/[\s,()/.%]+/)) {
    if (w.length < 4) continue; const st = w.slice(0, Math.max(4, w.length - 2));
    if (s.includes(st) && st.length > bl) { best = p.id; bl = st.length; }
  }
  return best;
}
async function parseImport(src, text, files) {
  let res;
  try {
    res = await ask(`${src === 'фото' ? 'На фото' : 'В тексте ниже'} — чек, ценники, листовка акций или страница каталога продуктового магазина (${C().n}, валюта ${cur()}).
Извлеки товары с ценами. Не выдумывай: пропускай товары, цену которых нельзя прочитать точно.
Для каждого товара подбери id из каталога, если это тот же продукт (марка не важна), иначе "i": null.
size — количество в упаковке в единицах цены каталога (кг, л или шт); для весового товара в чеке — купленный вес, а price — сумма за этот вес.
promo=true, если указана скидка или акция; reg — цена без скидки; until — дата окончания акции (YYYY-MM-DD), если видна.
Ответь ТОЛЬКО JSON: {"store":"название магазина или null","date":"YYYY-MM-DD или null","items":[{"i":"milk","name":"Молоко 2,5% 1 л","price":17.9,"size":1,"promo":false,"reg":null,"until":null}]}
Каталог (id — название — единица):
${ctxCatalog()}
${text ? '\nТекст:\n' + text.slice(0, 30000) : ''}`, { title: 'Читаю цены', sub: src === 'фото' ? 'Claude распознаёт фото' : 'Claude разбирает текст', images: files, len: 1500 });
  } catch { return; }
  const known = [...S.stores, ...S.customStores, ...C().stores];
  const st = res?.store ? known.find(s => String(res.store).toLowerCase().includes(s.toLowerCase())) || String(res.store).slice(0, 40) : '';
  U.rev = { store: st, date: isDate(res?.date) && res.date <= today() ? res.date : today(), src: src === 'фото' ? 'фото/чек' : 'текст с сайта',
    items: (Array.isArray(res?.items) ? res.items : []).filter(x => x && +x.price > 0).slice(0, 80).map(x => ({ on: true, i: PM[x.i] ? x.i : '', name: String(x.name || '').slice(0, 80), price: +x.price, size: +x.size || 1, u: PM[x.i]?.u || 'kg', promo: !!x.promo, reg: +x.reg || null, until: isDate(x.until) ? x.until : null })) };
  unbusy(); reviewSheet('Проверьте цены');
}
A.photo = async (d, el) => {
  const fs = [...(el.files || [])].slice(0, AIimg?.maxCount || 1); el.value = '';
  if (fs.length) parseImport('фото', '', fs);
};
A.textImport = () => sheet(`<h2 tabindex="-1">Текст с сайта или из листовки</h2><p class="sm mut">Скопируйте на сайте магазина список товаров с ценами (или текст акционной листовки) и вставьте сюда.</p>
<form data-form="textImp"><label class="f"><span>Текст</span><textarea id="ti-text" rows="8" autofocus></textarea></label><button class="btn pri">Распознать цены</button></form>`);
A.csvImport = () => sheet(`<h2 tabindex="-1">Импорт прайс-листа CSV</h2>
<p class="sm mut">Столбцы через точку с запятой: магазин; товар; цена; количество; акция (да/нет); цена без скидки; акция до (ГГГГ-ММ-ДД). Первая строка может быть заголовком.</p>
<pre class="card sm" style="white-space:pre-wrap">магазин;товар;цена;количество;акция;цена_без_скидки;до
Linella;Молоко 2,5% 1 л;17.90;1;нет;;
Kaufland;Рис 1 кг;24.50;1;да;29.90;2026-12-20</pre>
<p class="sm mut">Пример формата, не реальные цены.</p>
<form data-form="csvImp"><label class="f"><span>Файл</span><input id="csv-file" type="file" accept=".csv,text/csv,text/plain"></label><label class="f"><span>Или вставьте строки</span><textarea id="csv-text" rows="5"></textarea></label><button class="btn pri">Загрузить</button></form>`);
function parseCSV(text) {
  const lines = text.split(/\r?\n/).map(l => l.trim()).filter(Boolean); if (!lines.length) return [];
  const sep = (lines[0].match(/;/g) || []).length >= (lines[0].match(/,/g) || []).length ? ';' : ',';
  const rows = lines.map(l => l.split(sep).map(c => c.trim().replace(/^"|"$/g, '')));
  const head = rows[0].map(h => h.toLowerCase()), hasHead = head.some(h => /магаз|товар|цена|store|product|price/.test(h));
  const f = re => head.findIndex(h => re.test(h));
  const m = hasHead ? { s: f(/магаз|store/), n: f(/товар|product|назв/), p: f(/^цена$|^price$|цена(?!_без)/), q: f(/кол|size|qty|вес/), pr: f(/акци|promo/), r: f(/без|reg/), u: f(/^до$|until/) } : { s: 0, n: 1, p: 2, q: 3, pr: 4, r: 5, u: 6 };
  const nf = v => parseFloat(String(v || '').replace(',', '.').replace(/[^\d.]/g, ''));
  return rows.slice(hasHead ? 1 : 0).map(r => ({ store: r[m.s] || '', name: r[m.n] || '', price: nf(r[m.p]), size: nf(r[m.q]) || 1, promo: /^(1|да|yes|true|акция)$/i.test(r[m.pr] || ''), reg: nf(r[m.r]) || null, until: isDate(r[m.u]) ? r[m.u] : null }))
    .filter(x => x.name && x.price > 0);
}
function csvToRev(rows) {
  const stores = [...new Set(rows.map(r => r.store).filter(Boolean))], first = stores[0] || S.stores[0] || '';
  const mine = rows.filter(r => !r.store || r.store === stores[0]).slice(0, 150);
  U.rev = { store: first, date: today(), src: 'CSV', items: mine.map(x => { const i = matchProd(x.name) || ''; return { on: true, i, name: x.name, price: x.price, size: x.size, u: PM[i]?.u || 'kg', promo: x.promo, reg: x.reg, until: x.until }; }) };
  reviewSheet(stores.length > 1 ? `Проверьте цены: ${first} (строки других магазинов загрузите отдельным файлом)` : 'Проверьте цены');
}
A.copyList = async () => {
  const { L, R } = calc(), by = {};
  for (const it of L.filter(x => x.buy > 0)) { const s = R.pick[it.k]?.s || 'Без цены'; (by[s] = by[s] || []).push(`${S.checks[it.k] ? '✓' : '☐'} ${it.n} — ${itemQty(it, R.pick[it.k])}${R.pick[it.k]?.cost ? ' — ' + money(R.pick[it.k].cost) : ''}`); }
  const txt = `Список покупок (${fmtD(S.plan.start)} – ${fmtD(addDays(S.plan.start, 6))}), итого ≈ ${money(R.total)}\n\n` + Object.entries(by).map(([s, a]) => s + ':\n' + a.join('\n')).join('\n\n');
  try { await navigator.clipboard.writeText(txt); toast('Список скопирован'); } catch { sheet(`<h2 tabindex="-1">Список покупок</h2><p class="sm mut">Выделите и скопируйте текст:</p><textarea rows="14" readonly>${esc(txt)}</textarea>`); }
};
A.csvList = async () => {
  const { L, R } = calc(), q = v => `"${String(v).replace(/"/g, '""')}"`;
  const rows = [['Товар', 'Купить', 'Магазин', 'Цена', 'Источник цены', 'Куплено'].map(q).join(';'), ...L.filter(x => x.buy > 0).map(it => { const pk = R.pick[it.k]; return [it.n, itemQty(it, pk), pk?.s || '', Math.round(pk?.cost || 0), pk?.est ? 'оценка ИИ' : pk?.e ? `${pk.e.src}, ${pk.e.date}` : '', S.checks[it.k] ? 'да' : ''].map(q).join(';'); })];
  try { await DL.save({ filename: `smartbasket-${S.plan.start}.csv`, data: '\ufeff' + rows.join('\n') }); } catch (e) { if (e?.code !== 'cancelled') toast('Не удалось скачать файл'); }
};
A.finishWeek = () => {
  const { L, R } = calc(), sp = spent(L, R), n = L.filter(it => it.buy > 0 && S.checks[it.k]).length;
  sheet(`<h2 tabindex="-1">Завершить неделю?</h2><p>В историю попадут меню и покупки: отмечено ${n} из ${L.filter(it => it.buy > 0).length}, потрачено ${money(sp)} из ${money(S.profile.budget)}.</p>
<p class="sm mut">Потом можно составить новое меню или повторить эту неделю.</p><div class="acts"><button class="btn g" data-a="finishGo">Завершить</button><button class="btn" data-a="close">Отмена</button></div>`);
};
A.finishGo = () => {
  const { L, R } = calc(), pl = S.plan, sp = spent(L, R);
  const h = { id: uid(), start: pl.start, end: addDays(pl.start, 6), budget: +S.profile.budget, cur: cur(), planned: Math.round(R.total), spent: Math.round(sp),
    bought: L.filter(it => it.buy > 0 && S.checks[it.k]).length, plan: clone(pl),
    list: L.filter(it => it.buy > 0).map(it => ({ n: it.n, q: itemQty(it, R.pick[it.k]), cost: Math.round(S.paid[it.k] ?? R.pick[it.k]?.cost ?? 0), s: R.pick[it.k]?.s || '', ok: !!S.checks[it.k] })) };
  S.hist.unshift(h); writeDoc('h_' + h.id, h);
  S.plan = null; S.checks = {}; S.paid = {}; U.undo = []; save('plan'); closeSheet(); location.hash = '#home'; render(); toast('Неделя сохранена в истории');
};
A.repeat = d => {
  const h = S.hist.find(x => x.id === d.id); if (!h?.plan) return;
  closeSheet(); if (S.plan) snap();
  S.plan = clone(h.plan); S.plan.id = uid(); S.plan.start = monday(); S.plan.created = today(); S.checks = {}; S.paid = {}; U.day = dayIdx();
  save('plan'); location.hash = '#plan'; render(); toast('Меню прошлой недели повторено', U.undo.length > 0);
};
A.hView = d => {
  const h = S.hist.find(x => x.id === d.id); if (!h) return;
  sheet(`<h2 tabindex="-1">${fmtD(h.start)} – ${fmtD(h.end)}</h2><p class="mut">Бюджет ${moneyC(h.budget, h.cur)} · план ${moneyC(h.planned, h.cur)} · потрачено ${moneyC(h.spent, h.cur)}</p>
<p class="lbl">Меню</p><ul class="sm">${h.plan.days.map((dd, i) => `<li><b>${DS[i]}:</b> ${h.plan.meals.map(m => dd.m[m]?.r?.t ? esc(dd.m[m].r.t) : dd.m[m]?.same ? 'остатки' : '—').join(' · ')}</li>`).join('')}</ul>
<p class="lbl" style="margin-top:12px">Покупки</p><ul class="sm">${(h.list || []).map(x => `<li>${x.ok ? '✓' : '☐'} ${esc(x.n)} — ${esc(x.q)} — ${moneyC(x.cost, h.cur)}${x.s ? ' · ' + esc(x.s) : ''}</li>`).join('')}</ul>
<div class="acts" style="margin-top:14px"><button class="btn pri" data-a="repeat" data-id="${esc(h.id)}">Повторить эту неделю</button><button class="btn" data-a="hDel" data-id="${esc(h.id)}">Удалить из истории</button></div>`);
};
A.hDel = d => { S.hist = S.hist.filter(x => x.id !== d.id); delDoc('h_' + d.id); closeSheet(); render(); };
A.pPers = d => { S.profile.persons = Math.max(1, Math.min(12, S.profile.persons + +d.v)); save('state'); render(); };
A.pMeal = d => { const m = S.profile.meals, i = m.indexOf(d.m); if (i >= 0 && m.length > 1) m.splice(i, 1); else if (i < 0) m.push(d.m); S.profile.meals = MEALK.filter(x => m.includes(x)); save('state'); render(); };
A.pDiet = d => { S.profile.diet = d.v; save('state'); render(); };
A.pAlg = d => { const a = S.profile.alg, i = a.indexOf(d.v); if (i >= 0) a.splice(i, 1); else a.push(d.v); save('state'); render(); if (i < 0 && S.plan) flagPlan(); };
A.pBudget = d => { S.profile.budget = +d.v; save('state'); render(); };
function flagPlan() { let n = 0; forEachMeal((d, t, s) => { if (s.r && check(s.r).length) n++; }); if (n) toast(`В текущем меню ${n} блюд нарушают новые ограничения — замените их или составьте меню заново`); }
A.exportData = async () => {
  const txt = JSON.stringify({ app: 'SmartBasket AI', exported: today(), ...DOCS.state(), ...DOCS.plan(), ...DOCS.prices(), hist: S.hist, favs: S.favs }, null, 1);
  try { await navigator.clipboard.writeText(txt); toast('Данные скопированы в буфер обмена'); } catch { sheet(`<h2 tabindex="-1">Ваши данные</h2><textarea rows="14" readonly>${esc(txt)}</textarea>`); }
};
A.resetAsk = () => sheet(`<h2 tabindex="-1">Удалить все данные?</h2><p>Профиль, меню, цены, историю и избранное нельзя будет восстановить.</p><div class="acts"><button class="btn pri" data-a="resetGo">Удалить</button><button class="btn" data-a="close">Отмена</button></div>`);
A.resetGo = async () => {
  const ids = ['state', 'plan', 'prices', ...S.hist.map(h => 'h_' + h.id), ...S.favs.map(f => 'f_' + f.id)];
  S = DEF(); U.draft = newDraft(); U.onb = 0; U.undo = []; U.chat = []; try { localStorage.removeItem(LK); } catch {}
  closeSheet(); location.hash = ''; render();
  if (col) for (const id of ids) { try { await col.doc(id).delete(); } catch {} }
};
/* онбординг */
A.dPers = d => { U.draft.persons = Math.max(1, Math.min(12, U.draft.persons + +d.v)); render(); };
A.dArr = d => { const a = U.draft[d.k], i = a.indexOf(d.v); if (i >= 0) { if (!(d.k === 'meals' && a.length === 1)) a.splice(i, 1); } else a.push(d.v); if (d.k === 'meals') U.draft.meals = MEALK.filter(x => a.includes(x)); render(); };
A.dDiet = d => { U.draft.diet = d.v; render(); };
A.dBudget = d => { U.draft.budget = +d.v; render(); };
A.onbBack = () => { U.onb = Math.max(0, U.onb - 1); render(); };
A.onbNext = () => {
  const D = U.draft;
  if (U.onb === 3 && !D.stores.length) return toast('Выберите хотя бы один магазин или добавьте свой');
  if (U.onb < 4) { U.onb++; render(); $('#view').scrollTop = 0; return; }
  if (!(+D.budget > 0)) return toast('Укажите бюджет на неделю');
  S.profile = { name: D.name.trim(), country: D.country, city: D.city.trim(), cur: D.cur, persons: D.persons, meals: D.meals.slice(), diet: D.diet, alg: D.alg.slice(), dislikes: D.dislikes.trim(), notes: '', budget: +D.budget, lang: 'ru' };
  S.stores = D.stores.slice(); S.customStores = D.custom.slice();
  for (const k of D.staples) S.pantry[k] = { k, n: PM[k].n, q: null, u: PM[k].u };
  norm(); save('state'); location.hash = '#plan'; render();
};

/* ---------- ассистент ---------- */
function chatSheet() {
  sheet(`<h2 tabindex="-1">Ассистент</h2><div class="chat" id="chat">${U.chat.map(m => `<div class="msg ${m.role === 'user' ? 'u' : 'a'}">${esc(m.show ?? m.content)}${m.done ? `<span class="done">${esc(m.done)}</span>` : ''}</div>`).join('')}</div>
<form class="ask" data-form="askChat"><input id="ask-chat" placeholder="Напишите, что изменить в меню" aria-label="Сообщение ассистенту" autofocus><button class="btn g">Отправить</button></form>`);
  const p = $('.panel'); p.scrollTop = p.scrollHeight;
}
A.chat = () => chatSheet();
A.askChip = d => sendChat(d.q);
async function sendChat(text) {
  text = String(text || '').trim(); if (!text || !AI) return;
  U.chat.push({ role: 'user', content: text });
  const { L, R } = calc(), di = dayIdx();
  const menu = []; forEachMeal((d, t, s) => { if (s.r) menu.push(`${d}-${t}: «${s.r.t}» ≈ ${Math.round(rCost(s.r).c)}`); else if (s.same) menu.push(`${d}-${t}: остатки ${s.same}`); });
  const rules = `Ты — ассистент приложения SmartBasket AI: планирование питания семьи и покупок. Отвечай кратко, по-русски, дружелюбно.
Ты можешь менять меню. Ответь ТОЛЬКО JSON: {"reply":"текст для пользователя","actions":[…]}.
Действия:
- {"replace":{"d":0,"type":"dinner","r":{рецепт}}} — заменить блюдо (d: 0 понедельник … 6 воскресенье);
- {"budget":1200} — изменить недельный бюджет;
- {"pantry":[{"i":"id","q":500,"u":"g"}]} — отметить, что продукт есть дома (q=null — достаточно);
- {"prices":{"id":цена}} — оценки цен за 1 кг/л/шт для продуктов без подтверждённой цены.
Если менять ничего не нужно — "actions": []. Не обещай того, чего нет в действиях.
Сегодня ${DAYS[(new Date().getDay() + 6) % 7].toLowerCase()}, ${today()}. Неделя меню начинается ${S.plan?.start || '—'}.
${RFMT}
${ctxProfile()}
Бюджет: ${S.profile.budget} ${cur()}. Корзина ≈ ${Math.round(R.total)} ${cur()}. Потрачено ${Math.round(spent(L, R))} ${cur()}. Приёмы пищи: ${(S.plan?.meals || S.profile.meals).join(', ')}.
Меню (d-type: блюдо ≈ стоимость):
${menu.join('\n') || 'меню ещё нет'}
${ctxTail()}`;
  const turns = [{ role: 'user', content: rules }, ...U.chat.slice(-10).map(m => ({ role: m.role, content: m.content }))];
  if (turns[1]?.role === 'assistant') turns.splice(1, 1);
  chatSheet(); const box = $('#chat'); const pend = document.createElement('div'); pend.className = 'msg a'; pend.textContent = 'Думаю…'; box.append(pend);
  let res;
  try { res = await AI.json(turns, { cache: false, onText: () => { pend.textContent = 'Пишу ответ…'; } }); }
  catch (e) { const m = aiErr(e); U.chat.push({ role: 'assistant', content: m || 'Остановлено.' }); if (!$('#sheet').hidden) chatSheet(); return; }
  const done = []; let changed = false, snapped = false;
  const sn = () => { if (!snapped) { snap(); snapped = true; } };
  for (const a of (Array.isArray(res?.actions) ? res.actions : [])) {
    if (a?.prices) mergeEst(a.prices);
    if (a?.replace && S.plan) {
      const d = +a.replace.d, t = a.replace.type, r = normR(a.replace.r);
      if (!(d >= 0 && d < 7) || !S.plan.meals.includes(t) || !r) continue;
      const bad = check(r); if (bad.length) { done.push(`Не применено «${r.t}»: ${bad[0]}`); continue; }
      const was = slotR(d, t).r; sn(); setSlot(d, t, r); mergeEst(null, [r]); changed = true;
      dirty(); const nc = rCost(r).c, oc = was ? rCost(was).c : 0;
      done.push(`${DS[d]}, ${MT[t].toLowerCase()}: «${r.t}»${was ? ` (${nc < oc ? '−' : '+'}${money(Math.abs(nc - oc))})` : ''}`);
    }
    if (+a?.budget > 0) { sn(); S.profile.budget = +a.budget; changed = true; done.push(`Бюджет: ${money(a.budget)}`); }
    if (Array.isArray(a?.pantry)) for (const x of a.pantry) { const p = PM[x?.i]; if (!p) continue; sn(); S.pantry[p.id] = { k: p.id, n: p.n, q: x.q == null ? null : toBase(p, x.q, x.u), u: p.u }; changed = true; done.push(`Дома: ${p.n}`); }
  }
  const reply = String(res?.reply || 'Готово.').slice(0, 2000);
  U.chat.push({ role: 'assistant', content: JSON.stringify(res).slice(0, 4000), show: reply, done: done.length ? 'Изменения: ' + done.join('; ') : '' });
  if (changed) { save('plan', 'state'); render(); }
  if (!$('#sheet').hidden) chatSheet();
  if (changed) toast('Ассистент изменил меню', true);
}

/* ---------- формы и события ---------- */
const FORMS = {
  askHome: () => { const v = $('#ask-home').value; $('#ask-home').value = ''; sendChat(v); },
  askChat: () => { const v = $('#ask-chat').value; sendChat(v); },
  repFree: f => { const v = $('#rep-text').value.trim(); if (!v) return; closeSheet(); replaceSlot(+f.dataset.d, f.dataset.t, v); },
  addStore: () => { const v = $('#new-store').value.trim().slice(0, 40); if (!v) return; if (!S.customStores.includes(v) && !C().stores.includes(v)) S.customStores.push(v); if (!S.stores.includes(v)) S.stores.push(v); save('state'); render(); },
  dStore: () => { const v = $('#o-store').value.trim().slice(0, 40); if (!v) return; const D = U.draft; if (!D.custom.includes(v)) D.custom.push(v); if (!D.stores.includes(v)) D.stores.push(v); render(); },
  panAdd: () => {
    const k0 = $('#pa-k').value, nm = $('#pa-n').value.trim(), q = $('#pa-q').value, u = $('#pa-u').value;
    const p = PM[k0]; if (!p && !nm) return toast('Выберите продукт или впишите название');
    const k = p ? p.id : 'n:' + nm.toLowerCase();
    S.pantry[k] = { k, n: p ? p.n : nm, q: q === '' ? null : toBase(p, +q, u), u: p ? p.u : (u === 'pcs' ? 'pcs' : u === 'ml' ? 'l' : 'kg') };
    save('state'); render(); toast('Добавлено в «Дома есть»');
  },
  paid: f => {
    const k = f.dataset.k, v = $('#paid-v').value, s = $('#paid-s')?.value, q = +$('#paid-q').value;
    S.checks[k] = 1; if (v !== '') S.paid[k] = +v; else delete S.paid[k];
    if (v !== '' && +v > 0 && s && q > 0 && $('#paid-save').checked) { upsertPrice({ k, n: PM[k] ? null : nameOfKey(k), u: unitOf(k), s, price: +v, size: q, date: today(), src: 'чек' }); save('prices'); }
    save('plan'); closeSheet(); render(); toast('Отмечено как купленное');
  },
  textImp: () => { const t = $('#ti-text').value.trim(); if (!t) return; parseImport('текст', t); },
  csvImp: async () => {
    const f = $('#csv-file').files?.[0]; let t = $('#csv-text').value;
    if (f) { try { t = await f.text(); } catch { return toast('Не удалось прочитать файл'); } }
    const rows = parseCSV(t || ''); if (!rows.length) return toast('Не нашёл строк с ценами — проверьте формат');
    csvToRev(rows);
  }
};
document.addEventListener('submit', e => { const f = e.target.closest('form[data-form]'); if (!f) return; e.preventDefault(); FORMS[f.dataset.form]?.(f); });
document.addEventListener('click', e => {
  const el = e.target.closest('[data-a]'); if (!el || el.disabled) return;
  const fn = A[el.dataset.a]; if (!fn) return;
  if (el.tagName === 'BUTTON' || el.tagName === 'A' || el.classList.contains('scrim')) e.preventDefault();
  fn({ ...el.dataset }, el, e);
});
document.addEventListener('input', e => {
  const el = e.target;
  if (el.dataset.d != null && U.draft) { U.draft[el.dataset.d] = el.value; }
});
document.addEventListener('change', e => {
  const el = e.target;
  if (el.dataset.c) { A[el.dataset.c]?.({ ...el.dataset }, el, e); return; }
  if (el.dataset.d != null && U.draft) {
    U.draft[el.dataset.d] = el.value;
    if (el.dataset.d === 'country') { const c = COUNTRIES[el.value]; U.draft.cur = c.cur; U.draft.city = c.city; U.draft.stores = []; U.draft.budget = c.budgets[1]; render(); }
    if (el.dataset.d === 'cur') render();
    return;
  }
  if (el.dataset.rv != null && U.rev) {
    const [i, k] = el.dataset.rv.split('.');
    if (k == null) { U.rev[i] = el.value; return; }
    const it = U.rev.items[+i]; it[k] = el.type === 'checkbox' ? el.checked : el.value;
    const p = PM[el.value];
    if (k === 'i') { it.u = p?.u || it.u; if (p && !it.name) it.name = p.n; if (p && U.rev.manual) it.size = p.l ? 1 : p.pk; }
    if (k === 'i' || k === 'promo') reviewSheet($('#sheetBody h2')?.textContent || 'Проверьте цены', true);
    return;
  }
  if (el.dataset.f) {
    const [o, k] = el.dataset.f.split('.'); let v = el.value;
    if (el.dataset.t === 'num') v = Math.max(0, +v || 0);
    S[o][k] = v;
    if (o === 'profile' && k === 'country') { const c = COUNTRIES[v] || COUNTRIES.OT; S.profile.cur = c.cur; S.profile.city = c.city; }
    if (o === 'profile' && k === 'dislikes' && S.plan) flagPlan();
    save('state'); render();
  }
});
document.addEventListener('keydown', e => { if (e.key === 'Escape' && !$('#sheet').hidden) A.close(); });
window.addEventListener('hashchange', () => { $('#view').scrollTop = 0; render(); });

/* ---------- запуск ---------- */
localLoad(); localShared(); norm(); U.day = dayIdx(); render();
/* Фото не загрузилось — остаётся иллюстрация блюда */
document.addEventListener('error', e => { const t = e.target; if (t?.tagName === 'IMG' && t.parentElement?.classList.contains('ph')) { t.parentElement.querySelector('.cr')?.remove(); t.remove(); } }, true);
connect(); connectAI();
(async () => { try { DL = window.claude?.use ? await window.claude.use('downloads') : null; } catch { DL = null; } if (DL) render(); })();
}
