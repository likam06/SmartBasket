/* Economly — логика приложения */
{
'use strict';
/* ---------- язык интерфейса: ru (исходный), ro, en ---------- */
const LANGS = ['ru', 'ro', 'en'], LOC = { ru: 'ru-RU', ro: 'ro-MD', en: 'en-GB' };
let LANG = 'ru', T = I18N.ru, MT, DAYS, DS, UN, TAGN;
/* Перевод: ключ — русская строка; {0}, {1} — подстановки. Нет перевода — остаётся русский текст */
const trL = (l, s) => l === 'ru' ? s : (L10N[l]?.[s] ?? s);
function tr(s, ...a) { const r = trL(LANG, s); return a.length ? r.replace(/\{(\d)\}/g, (_, i) => a[+i]) : r; }
/* Множественное число: формы через «|» — ru: 1|2|5, ro: 1|2–19|20+, en: 1|много */
const PR = {};
function plu(n, key) { const f = tr(key).split('|'), c = (PR[LANG] || (PR[LANG] = new Intl.PluralRules(LOC[LANG]))).select(n); return f[c === 'one' ? 0 : c === 'few' ? 1 : f.length - 1] || f[0]; }
const lcDay = s => LANG === 'en' ? s : s.toLowerCase();
function detectLang() {
  try { for (const l of navigator.languages || [navigator.language]) { const x = String(l).slice(0, 2).toLowerCase(); if (LANGS.includes(x)) return x; if (x === 'uk' || x === 'be') return 'ru'; } } catch {}
  return 'ru';
}
const P = PRODUCTS.map(([id, n, c, u, pk, l, t, col, w, al]) => ({ id, n, ru: n, c, u, pk, l: !!l, t: t ? t.split(' ') : [], col, w: w || 0,
  /* синонимы на всех языках: для поиска товаров в чеках и проверки нелюбимых продуктов */
  al: al || '', nm: [n, PNAMES.ro[id], PNAMES.en[id], al].filter(Boolean).join(' ').toLowerCase() }));
const PM = Object.fromEntries(P.map(p => [p.id, p]));
function applyLang(l) {
  LANG = LANGS.includes(l) ? l : 'ru'; T = I18N[LANG] || I18N.ru;
  MT = T.meals; DAYS = T.days; DS = T.ds; UN = T.units; TAGN = T.tags;
  for (const p of P) p.n = PNAMES[LANG]?.[p.id] || p.ru;
  document.documentElement.lang = LANG;
  document.querySelectorAll('[data-i18n]').forEach(el => { el.textContent = tr(el.dataset.i18n); });
  document.querySelectorAll('[data-i18n-aria]').forEach(el => { el.setAttribute('aria-label', tr(el.dataset.i18nAria)); });
}
applyLang(detectLang());
const ALGS = ['gluten', 'milk', 'egg', 'peanut', 'nuts', 'fish', 'shellfish', 'soy', 'sesame', 'celery', 'mustard'];
const STAPLES = ['salt', 'spices', 'oil', 'sugar', 'flour', 'vinegar', 'tomato_paste', 'rice', 'pasta', 'buckwheat'];
const MEALK = ['breakfast', 'lunch', 'dinner', 'snack'];
const CURS = ['MDL', 'RON', 'UAH', 'EUR', 'USD'];
/* Ключевые слова для проверки ингредиентов, которых нет в справочнике (страховка поверх тегов).
   Русский, румынский (без диакритики — текст приводится через fold) и английский */
const KW = {
  gluten: /пшени|мук[аиоу]|хлеб|батон|багет|макарон|спагетти|лапш|вермишел|булгур|манн|манк|кускус|ячне|ячмен|перлов|ржан|лаваш|сухар|панировк|печенье|тесто|пельмен|вареник|овсян|пицц|тортилья|grau|faina|paine|spaghet|macaroan|taitei|fidea|paste fainoase|lasagn|biscuit|aluat|(^|[^a-z])gris|(^|[^a-z])orz([^a-z]|$)|secara|cuscus|pesmet|ovaz|coltunas|placint|clatit|wheat|flour|bread|(^|[^a-z])pasta(?! de)|noodle|vermicell|couscous|barley|(^|[^a-z])rye([^a-z]|$)|semolina|crumb|cookie|dough|cracker|(^|[^a-z])oats?([^a-z]|$)|oatmeal|dumpling|(^|[^a-z])pita|crouton|pastry|tortilla|pizza|bulgur|lavas/,
  milk: /молок|молоч|сливк|сливоч|сыр|творог|творож|кефир|сметан|йогурт|брынз|ряженк|моцарел|пармезан|сгущ|лактоз|сыворот|рикотт|маскарпоне|lapte|lact|smantan|(^|[^a-z])unt([^a-z]|$)|branz|cascaval|iaurt|chefir|frisca|(^|[^a-z])cas([^a-z]|$)|mozzarel|parmez|(^|[^a-z])zer([^a-z]|$)|ricott|mascarpon|milk|dairy|cream|(?<!peanut |nut )butter|cheese|yogh?urt|kefir|(^|[^a-z])curd|whey|lactose|ghee|feta|cheddar/,
  egg: /яйц|яичн|майонез|желтк|(^|[^a-z])ou(a|l|le|ale)?([^a-z]|$)|maionez|galbenus|omlet|(^|[^a-z])eggs?|mayo|yolk|omelet|meringue/,
  peanut: /арахис|arahid|peanut/,
  nuts: /орех|миндал|фундук|кешью|фисташ|пекан|нутелл|(^|[^a-z])nuc[ai]?([^a-z]|$)|migdal|(^|[^a-z])alun|caju|fistic|pecan|nutella|walnut|almond|hazelnut|cashew|pistach|macadamia|(^|[^a-z])nuts?([^a-z]|$)/,
  fish: /рыб|хек|минта|лосос|с[её]мг|тунец|тунц|скумбр|сельд|треск|горбуш|кильк|шпрот|анчоус|форел|карп|судак|пикш|икра|икры|peste|(^|[^a-z])cod([^a-z]|$)|merluciu|hering|somon|(^|[^a-z])ton([^a-z]|$)|macrou|scrumbi|pastrav|(^|[^a-z])crap([^a-z]|$)|salau|ansoa|hamsi|sardin|icre|calcan|fish|hake|pollock|salmon|tuna|mackerel|herring|trout|(^|[^a-z])carp([^a-z]|$)|anchov|sprat|caviar|(^|[^a-z])roe([^a-z]|$)|tilapia|haddock|halibut/,
  shellfish: /кревет|миди|кальмар|краб|морепродукт|осьмин|устриц|омар|crevet|midii|calamar|(^|[^a-z])crab|fructe de mare|caracati|stridi|homar|shrimp|prawn|mussel|squid|lobster|oyster|(^|[^a-z])clams?([^a-z]|$)|scallop|octopus|seafood/,
  soy: /соев|(^|[^а-яё])соя|тофу|эдамам|(^|[^a-z])soia|tofu|edamame|(^|[^a-z])soy|tempeh|(^|[^a-z])miso([^a-z]|$)/,
  sesame: /кунжут|тахин|хумус|susan|tahini|humus|sesame|hummus/,
  celery: /сельдере|telin|celery|celeriac/,
  mustard: /горчиц|майонез|mustar|maionez|mustard|mayo/,
  meat: /мяс|куриц|курин|цыпл|свин|говя|телят|баран|ягн[её]н|индейк|индюш|фарш|колбас|сосиск|сардельк|ветчин|бекон|(^|[^а-яё])сало|печ[её]нк|печень(?!е)|утк[аиу]|гусь|гусин|кролик|грудинк|окорок|пельмен|carne|(^|[^a-z])pui([^a-z]|$)|porc|(^|[^a-z])vita|vitel|(^|[^a-z])miel|oaie|curcan|tocatur|carnat|crenvurst|sunca|bacon|slanin|ficat|(^|[^a-z])rata([^a-z]|$)|gasca|iepure|mititei|(^|[^a-z])mici([^a-z]|$)|salam|pastram|untura|meat|chicken|pork|beef|(^|[^a-z])veal|(^|[^a-z])lamb([^a-z]|$)|mutton|turkey|(^|[^a-z])mince|sausage|(^|[^a-z])ham([^a-z]|$)|(^|[^a-z])lard|liver|(^|[^a-z])duck|goose|rabbit|salami|pepperoni|prosciutto|chorizo|brisket|steak|meatball|frankfurter|gelatin/,
  honey: /(^|[^а-яё])м[её]д|miere|honey/
};
/* Нижний регистр и румынские буквы без диакритики (ă â î ș ț, включая ş ţ) */
const fold = s => String(s || '').toLowerCase().replace(/[ăâ]/g, 'a').replace(/î/g, 'i').replace(/[șş]/g, 's').replace(/[țţ]/g, 't');

/* ---------- утилиты ---------- */
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pad = n => String(n).padStart(2, '0');
const isoD = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const parseD = s => { const [y, m, d] = String(s || '').split('-').map(Number); return new Date(y || 1970, (m || 1) - 1, d || 1); };
const today = () => isoD(new Date());
const addDays = (s, n) => { const d = parseD(s); d.setDate(d.getDate() + n); return isoD(d); };
const monday = () => { const x = new Date(); x.setHours(0, 0, 0, 0); x.setDate(x.getDate() - (x.getDay() + 6) % 7); return isoD(x); };
const fmtD = (s, o) => parseD(s).toLocaleDateString(LOC[LANG], o || { day: 'numeric', month: 'short' });
const daysBetween = (a, b) => Math.round((parseD(b) - parseD(a)) / 864e5);
const isDate = s => /^\d{4}-\d{2}-\d{2}$/.test(String(s || ''));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const clone = o => o == null ? o : JSON.parse(JSON.stringify(o));
const num = (n, d = 0) => ((+n || 0) === 0 ? 0 : +n).toLocaleString(LOC[LANG], { maximumFractionDigits: d });
const lcmp = (a, b) => String(a).localeCompare(String(b), LOC[LANG]);
const cur = () => CURS.includes(S.profile?.cur) ? S.profile.cur : 'MDL';
const C = () => COUNTRIES[S.profile?.country] || COUNTRIES.OT;
const money = n => num(Math.round(+n || 0)) + '\u00a0' + cur();
const money2 = n => num(n, 2) + '\u00a0' + cur();
const moneyC = (n, c) => num(Math.round(+n || 0)) + '\u00a0' + (CURS.includes(c) ? c : cur());
const unitOf = k => PM[k]?.u || S.prices[Object.keys(S.prices).find(x => x.startsWith(k + '|'))]?.u || 'kg';
const ICON = {
  swap: '<svg class="i" viewBox="0 0 24 24"><path d="M4 8h14l-4-4M20 16H6l4 4"/></svg>',
  heart: '<svg class="i" viewBox="0 0 24 24"><path d="M12 20s-7-4.4-9.3-8.6A5.2 5.2 0 0 1 12 6.3a5.2 5.2 0 0 1 9.3 5.1C19 15.6 12 20 12 20z"/></svg>',
  clock: '<svg class="i" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
  flame: '<svg class="i" viewBox="0 0 24 24"><path d="M12 21c-3.9 0-7-2.8-7-6.6 0-3.4 2.4-5.6 4-7.9.4 1.9 1.4 3 2.6 3.6C11.4 7 12.6 4.6 15 3c-.2 2.6 1 4.6 2.4 6.4a7.3 7.3 0 0 1 1.6 5C19 18.2 15.9 21 12 21z"/></svg>',
  serv: '<svg class="i" viewBox="0 0 24 24"><circle cx="9" cy="8" r="3.2"/><path d="M3.5 19c.7-3.2 2.8-5 5.5-5s4.8 1.8 5.5 5"/><path d="M16 5.2a3 3 0 0 1 0 5.6M17.5 14.3c1.6.7 2.6 2.3 3 4.7"/></svg>',
  repeat: '<svg class="i" viewBox="0 0 24 24"><path d="M17 3l3 3-3 3"/><path d="M4 12v-2a4 4 0 0 1 4-4h12"/><path d="M7 21l-3-3 3-3"/><path d="M20 12v2a4 4 0 0 1-4 4H4"/></svg>',
  leaf: '<svg class="i" viewBox="0 0 24 24"><path d="M5 20c0-9 5.5-15 15-15 0 9.5-6 15-14 15z"/><path d="M5 20c3.5-4.5 7-7.3 10.5-9"/></svg>',
  tag: '<svg class="i" viewBox="0 0 24 24"><path d="M20.6 13.4l-7.2 7.2a2 2 0 0 1-2.8 0L3 13V3h10l7.6 7.6a2 2 0 0 1 0 2.8z"/><circle cx="7.5" cy="7.5" r="1.4"/></svg>',
  box: '<svg class="i" viewBox="0 0 24 24"><path d="M3 7.5l9-4.5 9 4.5v9L12 21l-9-4.5z"/><path d="M3 7.5l9 4.5 9-4.5M12 12v9"/></svg>',
  globe: '<svg class="i" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.6 3.8 5.6 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.6-3.8-9S9.5 5.6 12 3z"/></svg>',
  chev: '<svg class="i chev" viewBox="0 0 24 24"><path d="M6 9l6 6 6-6"/></svg>',
  ok: '<svg class="i" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M8 12.5l2.6 2.5L16 9.5"/></svg>',
  warn: '<svg class="i" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 7.5V13M12 16.5v.01"/></svg>',
  flag: '<svg class="i" viewBox="0 0 24 24"><path d="M5 21V4M5 4h11l-2 4 2 4H5"/></svg>',
  spark: '<svg class="i" viewBox="0 0 24 24"><path d="M11 3l1.9 5.1L18 10l-5.1 1.9L11 17l-1.9-5.1L4 10l5.1-1.9z"/><path d="M18.5 15l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8z"/></svg>'
};

/* ---------- состояние ---------- */
const DEF = () => ({ profile: null, stores: [], customStores: [], pantry: {}, settings: { mode: 'cheap', penalty: 30, theme: 'system', group: 'store' },
  prices: {}, alerts: [], est: {}, plan: null, checks: {}, paid: {}, hist: [], favs: [] });
let S = DEF();
const U = { onb: 0, draft: null, day: 0, seg: 'list', chat: [], busy: null, undo: [], opts: null, optCtx: null, rev: null, pending: null, notes: '', tbl: 'list' };
let AI = null, AIimg = null, AItools = false, DL = null, col = null, cloud = 'connecting', DB = null, UID = null;
/* Общие данные (только чтение): каталог цен магазинов, который обновляет служебный ИИ‑агент, и библиотека фото блюд */
let CAT = {}, CATMETA = null, CATSTATE = 'loading', PHOTOS = [], PHM = {}, CATID = {};
/* Владелец приложения: видит раздел «Управление». ASSETS — загрузка файлов (есть только у владельца и редакторов) */
let OWNER = false, ASSETS = null;
/* Настройки интерфейса для всех пользователей (config/app): акцентный цвет, объявление на главной,
   магазины и варианты бюджета по странам. Их меняет владелец в разделе «Управление» */
let CFG = null;
const COUNTRIES0 = clone(COUNTRIES), ACC0 = '#245C46';
function setAccent(ac) {
  const st = document.documentElement.style;
  if (ac) { st.setProperty('--pri', `light-dark(${ac}, color-mix(in srgb, ${ac} 45%, #ffffff))`); st.setProperty('--pri-l', `light-dark(color-mix(in srgb, ${ac} 11%, #ffffff), color-mix(in srgb, ${ac} 22%, #121413))`); }
  else { st.removeProperty('--pri'); st.removeProperty('--pri-l'); }
}
function applyConfig(c) {
  CFG = c && typeof c === 'object' ? c : null;
  for (const [k, d] of Object.entries(COUNTRIES0)) {
    const o = CFG?.countries?.[k] || {};
    const b = Array.isArray(o.budgets) ? o.budgets.map(Number).filter(x => x > 0 && x < 1e6).slice(0, 6) : [];
    const st = Array.isArray(o.stores) ? o.stores.map(x => String(x).trim().slice(0, 40)).filter(Boolean).slice(0, 20) : null;
    COUNTRIES[k].budgets = b.length >= 2 ? b : d.budgets.slice();
    COUNTRIES[k].stores = st && (st.length || !d.stores.length) ? st : d.stores.slice();
  }
  setAccent(/^#[0-9a-f]{6}$/i.test(CFG?.accent || '') ? CFG.accent : null);
}
function cfgNotice() {
  const n = CFG?.notice; if (!n || (n.until && n.until < today())) return '';
  const t = String(n[LANG] || n.ru || '').trim();
  return t ? `<p class="note g">${esc(t)}</p>` : '';
}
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
/* Ключи хранилища остались от рабочего названия SmartBasket: их смена стёрла бы сохранённые данные */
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
  if (c === 'quota_exceeded') toast(tr('Хранилище заполнено: удалите старые недели в истории'));
  else if (c === 'revoked' || c === 'not_granted' || c === 'invalid_argument') { col = null; cloud = 'local'; syncLabel(); toast(tr('Не удалось сохранить в аккаунт — данные сохраняются в браузере')); }
}
async function connect() {
  const cl = window.claude;
  if (!cl?.use) { cloud = 'local'; CATSTATE = Object.keys(CAT).length ? 'cache' : 'none'; syncLabel(); render(); return; }
  let db = null, user = null;
  try { [db, user] = await Promise.all([cl.use('db'), cl.use('user')]); } catch {}
  if (db) loadShared(db); else { CATSTATE = Object.keys(CAT).length ? 'cache' : 'none'; render(); }
  try { OWNER = !!(await user?.isOwner?.()); } catch { OWNER = false; }
  if (OWNER) { try { ASSETS = await cl.use('assets'); } catch { ASSETS = null; } render(); }
  let id = null; try { id = user ? await user.id() : null; } catch {}
  if (!db || !id) { cloud = 'local'; syncLabel(); return; }
  DB = db; UID = id; flushReports();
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
  try { const o = JSON.parse(localStorage.getItem(LKC) || 'null'); if (o) { setShared(o.cat, o.meta, o.lib); CATID = o.ids || {}; applyConfig(o.cfg); } } catch {}
}
function cacheShared() { try { localStorage.setItem(LKC, JSON.stringify({ cat: Object.values(CAT), ids: CATID, meta: CATMETA, lib: { items: PHOTOS }, cfg: CFG })); } catch {} }
async function loadShared(db) {
  const tm = setTimeout(() => { if (CATSTATE === 'loading') { CATSTATE = 'slow'; render(); } }, 10000);
  try {
    const [cs, ps, cf] = await Promise.all([db.collection('catalog').get(), db.doc('photos/library').get(), db.doc('config/app').get().catch(() => null)]);
    clearTimeout(tm);
    if (cs.empty && cs.metadata?.fromCache) { CATSTATE = Object.keys(CAT).length ? 'cache' : 'none'; render(); return; }
    const docs = cs.docs.map(d => ({ id: d.id, v: clone(d.data()) }));
    const lib = ps.exists ? clone(ps.data()) : (ps.metadata?.fromCache ? { items: PHOTOS } : null);
    setShared(docs.filter(d => d.id !== '_meta').map(d => d.v), docs.find(d => d.id === '_meta')?.v, lib);
    CATID = Object.fromEntries(docs.filter(d => d.id !== '_meta' && typeof d.v?.store === 'string').map(d => [d.v.store.slice(0, 40), d.id]));
    if (cf && !cf.metadata?.fromCache) applyConfig(cf.exists ? clone(cf.data()) : null);
    CATSTATE = 'ok'; cacheShared();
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
  const t = { cloud: tr('Сохранено в аккаунте'), local: tr('Сохранено в этом браузере'), slow: tr('Хранилище отвечает медленно'), connecting: tr('Подключение…') }[cloud] || '';
  el.dataset.s = cloud; el.title = t; el.innerHTML = t ? `<i aria-hidden="true"></i><span class="stxt">${esc(t)}</span>` : '';
}

/* ---------- иллюстрации блюд ---------- */
function hash(s) { let h = 2166136261; for (const ch of String(s)) { h ^= ch.codePointAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
const SKIP_ART = ['salt', 'spices', 'oil', 'olive_oil', 'sugar', 'vinegar', 'soy_sauce'];
/* Запасная картинка, когда фото нет: спокойный фон, контур тарелки и цвета главных ингредиентов */
function plate(r) {
  const h = hash(r ? r.t : 'empty'), bg = `var(--pb${h % 5})`;
  let dots = '';
  if (r) {
    const cols = r.ing.filter(x => !SKIP_ART.includes(x.i)).map(x => { const p = PM[x.i]; return { c: p?.col || '#c8a27a', w: toBase(p, x.q, x.u) * (p?.u === 'pcs' ? (p.w || .1) : 1) }; })
      .sort((a, b) => b.w - a.w).slice(0, 4);
    const at = [[-17, -5], [-2, 11], [13, -7], [3, -18]];
    cols.forEach((it, k) => { const [dx, dy] = at[k]; dots += `<circle cx="${100 + dx}" cy="${75 + dy}" r="${[12, 10, 9, 7][k]}" fill="${it.c}" opacity=".8"/>`; });
  }
  return `<svg class="plate" viewBox="0 0 200 150" preserveAspectRatio="xMidYMid slice" role="img" aria-label="${esc(r ? tr('Иллюстрация блюда: {0}', r.t) : tr('Пустая тарелка'))}"><rect width="200" height="150" fill="${bg}"/>
<circle cx="100" cy="77" r="42" fill="#000" opacity=".05"/><circle cx="100" cy="75" r="42" fill="var(--plate)"/><circle cx="100" cy="75" r="31" fill="none" stroke="currentColor" stroke-opacity=".08" stroke-width="1.5"/>${dots}</svg>`;
}
/* Фото блюда из библиотеки (Pexels) с подписью автора; без подходящего фото — иллюстрация */
function photoOf(r) {
  const p = r && r.ph ? PHM[r.ph] : null; if (!p) return null;
  const f = forb(); if ((p.tg || []).some(t => f.has(t))) return null;
  return p;
}
function pic(r, link) {
  const p = photoOf(r); if (!p) return `<span class="ph">${plate(r)}</span>`;
  const by = esc(p.by || tr('автор не указан'));
  const cr = link && /^https:\/\//.test(p.pg || '') ? `<a class="cr" href="${esc(p.pg)}" target="_blank" rel="noopener noreferrer">${tr('Фото: {0} / Pexels', by)}</a>` : `<span class="cr">${tr('Фото: {0} / Pexels', by)}</span>`;
  return `<span class="ph">${plate(r)}<img src="${esc(p.u)}" alt="${esc(r.t)}" loading="lazy" decoding="async">${cr}</span>`;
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
  if (u === 'kg') return q < 1 ? num(Math.max(10, Math.round(q * 100) * 10)) + ' ' + UN.g : num(q, 2) + ' ' + UN.kg;
  if (u === 'l') return q < 1 ? num(Math.max(10, Math.round(q * 100) * 10)) + ' ' + UN.ml : num(q, 2) + ' ' + UN.l;
  return num(Math.ceil(q - 1e-6)) + ' ' + UN.pcs;
}
function fqi(x) {
  if (x.u === 'pcs') return num(x.q, 1) + ' ' + UN.pcs;
  if (x.q >= 1000) return num(x.q / 1000, 2) + ' ' + (x.u === 'ml' ? UN.l : UN.kg);
  return num(x.q) + ' ' + (x.u === 'ml' ? UN.ml : UN.g);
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
  return fold(S.profile?.dislikes).split(/[,;\n]+/).map(w => w.trim()).filter(w => w.length >= 3)
    .map(w => w.length > 5 ? w.slice(0, -2) : w.length > 4 ? w.slice(0, -1) : w);
}
function ingTags(x) {
  const p = PM[x.i], s = new Set(p ? p.t : []);
  (Array.isArray(x.a) ? x.a : []).forEach(t => s.add(String(t)));
  /* для товара из справочника — его русское название и синонимы (как раньше), для своего ингредиента — название на любом языке */
  const nm = fold(p ? p.ru + ' ' + p.al : ingName(x));
  for (const t in KW) if (KW[t].test(nm)) s.add(t);
  return s;
}
function check(r) {
  const f = forb(), st = stems(), bad = [];
  for (const x of r.ing) {
    const tg = ingTags(x), nm = fold(ingName(x) + ' ' + (PM[x.i]?.nm || ''));
    for (const t of f) if (tg.has(t)) bad.push(`${ingName(x)}: ${TAGN[t] || t}`);
    for (const s of st) if (nm.includes(s)) bad.push(tr('{0}: в списке нелюбимых', ingName(x)));
  }
  const tl = fold(r.t);
  for (const s of st) if (tl.includes(s)) bad.push(tr('название содержит «{0}»', s));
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
  return { id: uid(), t: String(r.t || tr('Блюдо')).slice(0, 90), ph: typeof r.ph === 'string' && PHM[r.ph] ? r.ph : null, min: Math.min(600, Math.abs(+r.min) || 30), diff: [1, 2, 3].includes(+r.diff) ? +r.diff : 2,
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
/* Источник цены для показа: служебные значения переводятся, своё название остаётся как есть */
const srcName = e => e.cat ? tr('каталог') : tr(e.src || 'вручную');
/* Описание источника каталога пишет агент по-русски: без перевода на другом языке показываем сайт магазина */
function catMethod(c) {
  const m = c?.method; if (m && (LANG === 'ru' || L10N[LANG]?.[m])) return tr(m);
  try { if (c?.url) return new URL(c.url).host; } catch {}
  return tr('источник указан у каждой цены');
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
  if (undo) { const b = document.createElement('button'); b.className = 'btn sm'; b.dataset.a = 'undo'; b.textContent = tr('Отменить'); t.append(b); }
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
  sheet(`<div class="busy"><h2 tabindex="-1">${esc(title)}</h2><p id="bsub" class="mut">${esc(sub || tr('Claude думает…'))}</p><div class="meter"><i id="bbar" style="width:4%"></i></div><button class="btn" data-a="close">${tr('Остановить')}</button></div>`);
  return ctl;
}
function prog(f, txt) { const b = $('#bbar'); if (b) b.style.width = Math.max(4, Math.round(f * 100)) + '%'; if (txt != null) { const s = $('#bsub'); if (s) s.textContent = txt; } }
function unbusy() { if (U.busy) { U.busy = null; closeSheet(); } }
function snap() { U.undo.push(clone({ plan: S.plan, est: S.est, budget: S.profile.budget, pantry: S.pantry })); if (U.undo.length > 12) U.undo.shift(); }
function aiErr(e) {
  const c = e?.code;
  if (['not_granted', 'sampling_disabled', 'not_declared', 'capability_disabled', 'capability_removed'].includes(c)) { AI = null; render(); return tr('ИИ недоступен: доступ к Claude не разрешён для этой страницы.'); }
  if (c === 'images_unavailable') { AIimg = null; return tr('Отправка фото недоступна в этом окне.'); }
  if (c === 'rate_limited') return e.reason === 'usage_limit' ? tr('Достигнут лимит использования Claude. Попробуйте позже.') : tr('Слишком много запросов подряд. Подождите минуту.');
  if (c === 'cancelled') return '';
  if (c === 'invalid_json') return tr('Не удалось разобрать ответ ИИ. Попробуйте ещё раз или упростите запрос.');
  if (c === 'refused') return tr('ИИ отказался выполнить запрос. Переформулируйте его.');
  if (c === 'session_expired') return tr('Сессия истекла — войдите в Claude снова.');
  if (c === 'image_rejected') return tr('Фото не подошло: выберите JPEG или PNG поменьше.');
  if (c === 'prompt_too_large') return tr('Слишком много данных для одного запроса.');
  return tr('Не удалось связаться с ИИ. Повторите попытку.');
}
async function ask(prompt, o = {}) {
  if (!AI) { toast(tr('ИИ недоступен в этом окне')); throw { code: 'cancelled' }; }
  const ctl = busy(o.title, o.sub);
  const opts = { signal: ctl.signal, cache: false, modelTier: o.tier || 'default',
    onText: ({ text }) => {
      if (o.expect) { const n = (text.match(o.expect.re) || []).length; prog(Math.min(.97, .04 + n / o.expect.n * .93), o.expect.fmt(Math.min(n, o.expect.n))); }
      else prog(Math.min(.95, .1 + text.length / (o.len || 2500)), tr('Получаю ответ…'));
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
    `Язык всех текстов для пользователя — названий блюд, шагов, советов, пояснений и ответов: ${LRU[p.lang] || LRU[LANG]}. Пиши на этом языке, даже если инструкции ниже на русском.`].filter(Boolean).join('\n');
}
/* Название языка для инструкций ИИ */
const LRU = { ru: 'русский', ro: 'румынский (limba română)', en: 'английский (English)' };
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
${ctxTail()}`, { title: tr('Проверяю ограничения'), sub: tr('Заменяю блюда с запрещёнными продуктами: {0}', bad.length) });
  } catch {}
  const got = {};
  for (const x of (Array.isArray(res?.replace) ? res.replace : [])) { const r = normR(x?.r); if (r && !check(r).length) got[x.d + '-' + x.type] = r; }
  for (const b of bad) { const r = got[b.d + '-' + b.t]; if (r) setSlot(b.d, b.t, r); else S.plan.days[b.d].m[b.t] = { r: null, err: tr('Блюдо убрано: {0}', b.v[0]) }; }
  mergeEst(res?.prices, Object.values(got));
}
async function generate(o) {
  const n = 7 * S.profile.meals.length; let res;
  try {
    res = await ask(planPrompt(o), { title: tr('Составляю меню на неделю'), sub: tr('Claude подбирает блюда под бюджет, вкусы и ограничения. Обычно 1–2 минуты.'),
      expect: { re: /"type"/g, n, fmt: k => tr('Готово блюд: {0} из {1}', k, n) } });
  } catch { return; }
  const pl = parsePlan(res, o);
  if (!recipesOf(pl).length) { unbusy(); toast(tr('ИИ вернул пустое меню. Попробуйте ещё раз.')); return; }
  if (S.plan) snap();
  mergeEst(res.prices, recipesOf(pl));
  S.plan = pl; S.checks = {}; S.paid = {}; U.day = dayIdx();
  await fixBad();
  dirty();
  if (calc().R.total > S.profile.budget * 1.03) await optimizeBudget(true);
  unbusy(); save('plan'); location.hash = '#plan'; render();
  toast(tr('Меню на неделю готово'), U.undo.length > 0);
}
async function optimizeBudget(inner) {
  dirty(); const { R } = calc(), B = +S.profile.budget, over = R.total - B;
  if (over <= 0) { if (!inner) toast(tr('Корзина уже укладывается в бюджет')); return; }
  const rows = rowsByCost(); let res;
  try {
    res = await ask(`Меню на неделю дороже бюджета. Бюджет ${B} ${cur()}, корзина ≈ ${Math.round(R.total)} ${cur()}; нужно сэкономить не меньше ${Math.round(over * 1.1)} ${cur()}.
Блюда недели с оценкой стоимости (дорогие сверху; d-type: блюдо ≈ стоимость):
${rows.map(x => `${x.d}-${x.t}: «${x.title}» ≈ ${x.cost}${x.refs ? ` (готовится на ${1 + x.refs} приёма, serv=${x.serv})` : ''}`).join('\n')}
Замени 2–6 самых дорогих блюд на заметно более дешёвые, сытные и разные. serv = ${S.profile.persons}, а для блюд на несколько приёмов — как указано.
${ctxProfile()}
${RFMT}
Ответь ТОЛЬКО JSON: {"replace":[{"d":2,"type":"dinner","r":{...}}],"prices":{"id":цена},"note":"что изменилось"}
${ctxTail()}`, { title: tr('Подгоняю меню под бюджет'), sub: tr('Нужно сэкономить ≈ {0}', money(over)) });
  } catch { return; }
  if (!inner) snap();
  const rs = [];
  for (const x of (Array.isArray(res?.replace) ? res.replace : [])) {
    const d = +x?.d, t = x?.type; if (!(d >= 0 && d < 7) || !S.plan.meals.includes(t) || S.plan.days[d].m[t]?.same) continue;
    const r = normR(x.r); if (!r || check(r).length) continue;
    setSlot(d, t, r); rs.push(r);
  }
  mergeEst(res?.prices, rs); dirty();
  if (!inner) { unbusy(); save('plan'); render(); toast(rs.length ? tr('Заменено блюд: {0}. Корзина ≈ {1}', rs.length, money(calc().R.total)) : tr('Не удалось подобрать замену'), rs.length > 0); }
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
  const cr = slotR(d, t).r, cc = cr ? Math.round(rCost(cr).c) : 0, cheap = /дешев|ieftin|cheap/i.test(want);
  let res;
  try {
    res = await ask(optionsPrompt(`Подбери 3 разных варианта блюда для слота: ${DAYS[d]}, ${MT[t]}. ${cr ? `Сейчас: «${cr.t}» ≈ ${cc} ${cur()}.` : 'Слот пустой.'}
Пожелание: ${want}. ${servNote(d, t)}.
Бюджет недели ${S.profile.budget} ${cur()}, корзина сейчас ≈ ${Math.round(calc().R.total)} ${cur()}. ${cheap && cr ? 'Каждый вариант должен быть заметно дешевле текущего.' : cr ? 'По возможности не дороже текущего блюда.' : ''}`),
    { title: tr('Подбираю замену'), sub: `${DAYS[d]}, ${MT[t].toLowerCase()}: ${want}` });
  } catch { return; }
  U.opts = takeOptions(res); U.optCtx = { d, t, was: cc };
  unbusy(); showOptions();
}
async function pantryIdeas() {
  if (!Object.keys(S.pantry).length) { toast(tr('Сначала добавьте продукты в раздел «Дома»')); U.seg = 'pantry'; location.hash = '#list'; render(); return; }
  let res;
  try {
    res = await ask(optionsPrompt(`Предложи 3 блюда, которые можно приготовить в основном из того, что уже есть дома, докупив минимум. serv=${S.profile.persons}. В "why" напиши, что придётся докупить.`),
      { title: tr('Ищу рецепты из того, что есть'), sub: tr('Claude смотрит, что у вас дома') });
  } catch { return; }
  U.opts = takeOptions(res); U.optCtx = { free: true }; unbusy(); showOptions();
}
function showOptions() {
  const o = U.opts, c = U.optCtx;
  if (!o?.length) { toast(tr('Подходящих вариантов без запрещённых продуктов не нашлось. Попробуйте ещё раз.')); return; }
  const slot = c.free ? slotPicker('o') : '';
  sheet(`<h2 tabindex="-1">${c.free ? tr('Что приготовить из того, что есть') : tr('Замена: {0}, {1}', esc(DAYS[c.d]), esc(MT[c.t].toLowerCase()))}</h2>${slot}
${o.map((x, i) => { const rc = rCost(x.r); const dl = c.free ? '' : c.was ? Math.round(rc.c - c.was) : 0;
    return `<div class="opt"><button class="mc-img" data-a="optRecipe" data-i="${i}" aria-label="${tr('Рецепт: {0}', esc(x.r.t))}">${pic(x.r)}</button><div><h3>${esc(x.r.t)}</h3>
<p class="meta">${metaCard(x.r)}</p><p class="cost">${costCard(x.r, rc.c)}${rc.est ? `<span class="badge b-est">${tr('оценка')}</span>` : ''}${dl ? ` <span class="badge ${dl < 0 ? 'b-ok' : 'b-promo'}">${dl < 0 ? '−' : '+'}${money(Math.abs(dl))}</span>` : ''}</p>
${x.why ? `<p class="sm mut">${esc(x.why)}</p>` : ''}<div class="acts"><button class="btn pri sm" data-a="pickOpt" data-i="${i}">${c.free ? tr('Поставить в план') : tr('Выбрать')}</button><button class="btn sm" data-a="optRecipe" data-i="${i}">${tr('Рецепт')}</button><button class="btn sm" data-a="favOpt" data-i="${i}">${tr('В избранное')}</button></div></div></div>`; }).join('')}`);
}
function slotPicker(p) {
  return `<div class="grid2"><label class="f"><span>${tr('День')}</span><select id="${p}-day">${DAYS.map((d, i) => `<option value="${i}" ${i === U.day ? 'selected' : ''}>${d}</option>`).join('')}</select></label>
<label class="f"><span>${tr('Приём пищи')}</span><select id="${p}-meal">${(S.plan?.meals || S.profile.meals).map(m => `<option value="${m}" ${m === 'dinner' ? 'selected' : ''}>${MT[m]}</option>`).join('')}</select></label></div>`;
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
Ответь ТОЛЬКО JSON: {"m":[{"n":0,"ph":"id фото или null"}]}`, { title: tr('Подбираю фото к блюдам'), sub: tr('Блюд без фото: {0}', rs.length), tier: 'quick', len: 600 });
  } catch { return; }
  let k = 0; const ok = new Set(photoList().map(p => p.id));
  for (const x of (Array.isArray(res?.m) ? res.m : [])) { const r = rs[+x?.n]; if (r && ok.has(x.ph) && photoFits(r, x.ph)) { r.ph = x.ph; k++; } }
  for (const r of rs) r.phc = PHOTOS.length;
  unbusy(); save('plan'); render(); toast(k ? tr('Фото подобраны: {0}', k) : tr('Подходящих фото в библиотеке пока нет — у этих блюд остаются иллюстрации'));
}
const LOADING = new Set(), ERR = new Map();
async function loadSteps(r, after) {
  if (r.steps || !AI || LOADING.has(r.id)) return;
  LOADING.add(r.id); ERR.delete(r.id);
  try {
    const ph = photoOf(r), ban = [...[...forb()].map(t => TAGN[t]), (S.profile?.dislikes || '').trim()].filter(Boolean);
    const q = `Напиши пошаговый рецепт «${r.t}» на ${r.serv} порц.${ph ? `\nНа фото к рецепту: ${ph.d}. Рецепт должен давать именно это блюдо и такую подачу (без запрещённых продуктов).` : ''}
${ctxProfile()}
Ингредиенты (используй только их, количества уже рассчитаны):
${r.ing.map(x => '- ' + ingName(x) + ' — ' + fqi(x)).join('\n')}
Ответь ТОЛЬКО JSON: {"steps":["шаг","…"],"tip":"короткий совет: хранение, остатки или экономия"}. 4–8 конкретных шагов: нарезка, время, огонь или температура.${ban.length ? `
Не упоминай, не добавляй и не предлагай как замену или украшение: ${ban.join(', ')}.` : ''}`;
    const okS = x => Array.isArray(x?.steps) && x.steps.length;
    let res = await AI.json(q, { modelTier: 'quick' });
    const bad = okS(res) ? checkText(stepsText(res)) : [];
    /* в шагах всплыл запрещённый продукт — просим переписать один раз; если не вышло, рецепт покажет предупреждение */
    if (bad.length) { try { const again = await AI.json(q + `\nВ прошлом варианте упоминалось: ${bad.join(', ')}. Перепиши шаги без этого.`, { modelTier: 'quick' }); if (okS(again) && !checkText(stepsText(again)).length) res = again; } catch {} }
    if (okS(res)) { r.steps = res.steps.map(String).slice(0, 14); r.tip = String(res.tip || '').slice(0, 300); }
  } catch (e) { const m = aiErr(e); if (m) ERR.set(r.id, m); }
  LOADING.delete(r.id); after?.();
}

/* ---------- рецепт ---------- */
const stepsHTML = r => { const w = checkText(stepsText(r)); return `${w.length ? `<p class="note bad" role="alert">${ICON.warn}<span>${tr('В шагах рецепта упоминается то, что вы исключили: {0}. Не добавляйте это или замените блюдо.', esc(w.join(', ')))}</span></p>` : ''}<ol class="steps">${r.steps.map(s => `<li><span>${esc(s)}</span></li>`).join('')}</ol>${r.tip ? `<p class="note" style="margin-top:14px">${esc(r.tip)}</p>` : ''}`; };
/* Предупреждение на каждом рецепте: ИИ может ошибаться, при аллергии состав сверяют с упаковкой */
function safeLine() {
  const f = [...forb()];
  return `<p class="aiwarn">${ICON.warn}<span>${f.length ? tr('Блюдо проверено по вашим ограничениям: {0}.', f.map(t => TAGN[t]).join(', ')) + ' ' : ''}${tr('Рецепт составил ИИ, он может ошибаться. При аллергии сверяйте состав продуктов с упаковкой.')}</span></p>`;
}
/* Повторная проверка текста шагов и совета: запрещённые ограничениями и нелюбимые продукты не должны в нём упоминаться */
function checkText(txt) {
  const t = fold(txt), bad = [];
  for (const k of forb()) if (KW[k]?.test(t)) bad.push(TAGN[k] || k);
  for (const w of stems()) if (t.includes(w)) bad.push(w);
  return [...new Set(bad)];
}
const stepsText = x => [...(x?.steps || []), x?.tip || ''].join(' \n ');
function nutrHTML(r) {
  const n = nutr(r), o = n.one, a = n.all;
  return `<div class="kbju" role="group" aria-label="${tr('КБЖУ на порцию')}"><div><b>${num(Math.round(o[0]))}</b><span>${tr('ккал')}</span></div><div><b>${num(o[1])}</b><span>${tr('белки, г')}</span></div><div><b>${num(o[2])}</b><span>${tr('жиры, г')}</span></div><div><b>${num(o[3])}</b><span>${tr('углеводы, г')}</span></div></div>
<p class="sm mut" style="margin:6px 0 0">${tr('КБЖУ на 1 порцию. Всё блюдо: {0} ккал · Б {1} · Ж {2} · У {3} г. Расчёт по средним справочным данным для сырых продуктов', num(Math.round(a[0])), num(a[1]), num(a[2]), num(a[3]))}${n.miss.length ? tr('; без учёта: {0}', esc(n.miss.join(', '))) : ''}.</p>`;
}
const isFav = r => S.favs.some(f => f.r.t.toLowerCase() === r.t.toLowerCase());
function recipeHTML(r, ctx) {
  const costs = r.ing.map(x => toBase(PM[x.i], x.q, x.u) * bestUp(ik(x)).up), mx = costs.indexOf(Math.max(...costs)), rc = rCost(r);
  const inPlan = ctx.d != null;
  let acts = '';
  if (inPlan) acts = `<button class="btn" data-a="replace" data-d="${ctx.d}" data-t="${ctx.t}">${tr('Заменить блюдо')}</button><button class="btn" data-a="fav" data-d="${ctx.d}" data-t="${ctx.t}" aria-pressed="${isFav(r)}">${ICON.heart}${isFav(r) ? tr('В избранном') : tr('В избранное')}</button>`;
  else if (ctx.fav) acts = `${slotPicker('f')}<button class="btn pri" data-a="favToPlan" data-id="${esc(ctx.fav)}">${tr('Поставить в план')}</button><button class="btn" data-a="favDel" data-id="${esc(ctx.fav)}">${tr('Убрать из избранного')}</button>`;
  else if (ctx.opt != null) acts = `<button class="btn pri" data-a="pickOpt" data-i="${ctx.opt}">${tr('Выбрать это блюдо')}</button><button class="btn" data-a="backOpts">${tr('Назад к вариантам')}</button>`;
  return `<div class="rc"><div class="rc-img">${pic(r, true)}</div>
<p class="mt" style="color:var(--pri);font-weight:700;margin:16px 0 4px">${inPlan ? esc(DAYS[ctx.d] + ' · ' + MT[ctx.t]) : tr('Рецепт')}</p>
<h2 tabindex="-1" style="margin:0 0 6px">${esc(r.t)}</h2>
<p class="meta">${r.min} ${tr('мин')} · ${T.diff[r.diff]} · ${r.serv} ${plu(r.serv, 'порция|порции|порций')}</p>
<div class="rc-cost"><div><b>≈ ${money(rc.c)}</b><span>${tr('всё блюдо')}</span></div><div><b>≈ ${money(rc.c / r.serv)}</b><span>${tr('1 порция')}</span></div>${rc.est ? `<span class="badge b-est">${tr('есть оценки цен')}</span>` : `<span class="badge b-ok">${tr('цены подтверждены')}</span>`}</div>
${nutrHTML(r)}
${safeLine()}
<h3 style="margin-top:16px">${tr('Ингредиенты')}</h3>
<ul class="ing">${r.ing.map((x, i) => `<li><span>${esc(ingName(x))}</span><span class="mut">${fqi(x)}</span><span>≈ ${money(costs[i])}</span>${inPlan && AI ? (costs[i] > 0 ? `<button class="btn ic ${i === mx ? 'hot' : ''}" data-a="swap" data-d="${ctx.d}" data-t="${ctx.t}" data-i="${i}" aria-label="${tr('Заменить дешевле: {0}', esc(ingName(x)))}" title="${tr('Заменить дешевле')}">${ICON.swap}</button>` : '<span></span>') : ''}</li>`).join('')}</ul>
${inPlan && AI && costs[mx] > 0 ? `<p class="sm" style="margin-top:10px">${tr('Дороже всего — {0}, ≈ {1}.', esc(ingName(r.ing[mx])), money(costs[mx]))} <button class="btn sm hot" data-a="swap" data-d="${ctx.d}" data-t="${ctx.t}" data-i="${mx}">${tr('Найти дешевле')}</button></p>` : ''}
<h3 style="margin-top:18px">${tr('Приготовление')}</h3>
<div id="steps">${r.steps ? stepsHTML(r) : ERR.has(r.id) ? `<p class="mut">${esc(ERR.get(r.id))}</p>` : AI ? `<p class="mut">${tr('Claude пишет пошаговый рецепт…')}</p>` : `<p class="mut">${tr('Пошаговый рецепт появится, когда ИИ будет доступен.')}</p>`}</div>
<div class="acts" style="margin-top:18px">${acts}</div>
<p class="replink">${r.flag ? `${ICON.flag}<span>${tr('Вы пожаловались на этот рецепт: {0}', esc((WHYN[r.flag] || WHYN.other)().toLowerCase()))}</span>` : `<button class="lnk" data-a="report">${ICON.flag}${tr('Пожаловаться на рецепт')}</button>`}</p></div>`;
}
function openRecipe(r, ctx, onSteps) {
  U.cur = { r, ctx, on: onSteps };
  sheet(recipeHTML(r, ctx));
  if (!r.steps && AI) loadSteps(r, () => { onSteps?.(); const el = $('#steps'); if (el && !$('#sheet').hidden) el.innerHTML = r.steps ? stepsHTML(r) : `<p class="mut">${esc(ERR.get(r.id) || tr('Не удалось получить рецепт.'))}</p>`; });
}

/* ---------- экраны ---------- */
const V = {};
/* Время, порции и калории — строкой с иконками */
const metaCard = r => `<span>${ICON.clock}${r.min} ${tr('мин')}</span><span>${ICON.serv}${r.serv} ${tr('порц.')}</span><span>${ICON.flame}${num(kcal1(r))} ${tr('ккал/порц.')}</span>`;
const costCard = (r, c) => `<span class="pp">≈ ${money(c / Math.max(1, r.serv))}<small>/${tr('порц.')}</small></span><span>${money(c)} · ${tr('всё блюдо')}</span>`;
/* То же блюдо уже стоит раньше на неделе (не остатки, а приготовление заново) — первый такой день */
function firstSame(d, t, r) {
  const n = r.t.toLowerCase(); let f = null;
  forEachMeal((dd, tt, sl) => { if (f == null && sl.r && (dd < d || (dd === d && S.plan.meals.indexOf(tt) < S.plan.meals.indexOf(t))) && sl.r.t.toLowerCase() === n) f = dd; });
  return f;
}
function mealCard(d, t, big) {
  const { r, left, err, from } = slotR(d, t);
  if (!r) return `<article class="mc empty-slot"><div class="mc-img">${pic(null)}</div><div class="mc-b"><p class="mt">${MT[t]}</p><h3>${err ? tr('Блюдо убрано') : tr('Блюдо не выбрано')}</h3>${err ? `<p class="sm mut">${esc(err)}</p>` : ''}
${AI ? `<div class="acts"><button class="btn sm pri" data-a="replace" data-d="${d}" data-t="${t}">${tr('Подобрать блюдо')}</button></div>` : ''}</div></article>`;
  const rc = rCost(r), fv = isFav(r);
  const rd = left ? from.split('-') : [d, t], go = `data-a="recipe" data-d="${rd[0]}" data-t="${rd[1]}"`, again = left ? null : firstSame(d, t, r);
  return `<article class="mc${left ? ' left' : ''}"><button class="mc-img" ${go} tabindex="-1" aria-hidden="true">${pic(r)}</button>${left ? `<span class="tag">${ICON.repeat}${tr('Из остатков')}</span>` : ''}<div class="mc-b">
<p class="mt">${MT[t]}${again != null ? ` <span class="rep">· ${tr('готовим снова, как в {0}', DS[again])}</span>` : ''}</p><h3><button class="mc-t" ${go} aria-label="${tr('Рецепт: {0}', esc(r.t))}">${esc(r.t)}</button></h3>
<p class="meta">${left ? `<span>${ICON.repeat}${tr('приготовлено: {0}, {1}', DS[+rd[0]], MT[rd[1]].toLowerCase())}</span><span>${ICON.flame}${num(kcal1(r))} ${tr('ккал/порц.')}</span>` : metaCard(r)}</p>
<p class="cost">${left ? `<span class="badge b-ok">${tr('без доп. затрат')}</span>` : `${costCard(r, rc.c)}${rc.est ? `<span class="badge b-est">${tr('оценка')}</span>` : ''}`}</p>
${big ? `<div class="acts"><button class="btn sm" ${go}>${tr('Рецепт')}</button>${AI ? `<button class="btn sm" data-a="replace" data-d="${d}" data-t="${t}">${ICON.swap}${tr('Заменить')}</button>` : ''}<button class="btn sm ic" data-a="fav" data-d="${rd[0]}" data-t="${rd[1]}" aria-pressed="${fv}" aria-label="${fv ? tr('Убрать из избранного') : tr('В избранное')}">${ICON.heart}</button></div>` : ''}
</div></article>`;
}
/* Акции из каталога в выбранных магазинах — показываются как уведомления */
function catAlerts() {
  const out = [];
  for (const s of S.stores) for (const k of catKeys(s)) {
    const e = catEntry(k, s); if (!e.promo || (e.until && e.until < today())) continue;
    out.push({ id: 'c|' + k + '|' + s, k, s, type: 'promo', d: e.date, p: e.price, reg: e.reg, until: e.until, c: cur() });
  }
  return out;
}
function dayNutr(d) {
  if (!S.plan) return '';
  const t = [0, 0, 0, 0]; let c = 0, n = 0;
  for (const m of S.plan.meals) { const { r } = slotR(d, m); if (!r) continue; n++; const o = nutr(r).one; for (let j = 0; j < 4; j++) t[j] += o[j]; c += rCost(r).c / Math.max(1, r.serv); }
  if (!n) return '';
  return `<p class="daykb">${tr('<b>{0} ккал</b> на человека за день · Б {1} · Ж {2} · У {3} г · ≈ {4} на человека', num(Math.round(t[0])), num(t[1]), num(t[2]), num(t[3]), money(c))}</p>`;
}
function aiNote() {
  if (AI) return '';
  return `<p class="note">${tr('ИИ‑функции (меню, замены, ассистент, разбор чеков) работают, когда страница открыта в Claude и вы разрешили ей обращаться к Claude.')}</p>`;
}
/* Полоса дней недели: общая для главной и плана */
function dayStrip(pl, sel) {
  const td = daysBetween(pl.start, today());
  return `<div class="days" role="group" aria-label="${tr('День недели')}">${DS.map((s, i) => `<button data-a="day" data-d="${i}" aria-pressed="${i === sel}" class="${i === td ? 'today' : ''}">${s}<small>${fmtD(addDays(pl.start, i), { day: 'numeric' })}</small></button>`).join('')}</div>`;
}
/* Умные подсказки: каждая ведёт в уже существующее действие приложения */
function suggestions(over) {
  const out = [], off = AI ? '' : 'disabled', tile = (cls, attrs, ic, b, sub) => `<button class="sg ${cls}" ${attrs}><span class="si">${ic}</span><b>${b}</b><span>${sub}</span></button>`;
  if (S.plan) out.push(tile('', `data-a="askChip" data-q="${esc(tr('Что приготовить из остатков?'))}" ${off}`, ICON.leaf, tr('Использовать остатки'), tr('Блюда из того, что осталось после готовки')));
  const promos = catAlerts().length;
  out.push(S.plan && over > 0 && AI ? tile('w', 'data-a="optimize"', ICON.tag, tr('Сэкономить на этой неделе'), tr('Корзина больше бюджета на {0}', money(over)))
    : `<a class="sg w" href="#stores"><span class="si">${ICON.tag}</span><b>${tr('Сэкономить на этой неделе')}</b><span>${promos ? tr('Акций в ваших магазинах: {0}', promos) : tr('Сравните цены в ваших магазинах')}</span></a>`);
  let ex = null;
  forEachMeal((d, t, sl) => { if (!sl.r) return; const c = rCost(sl.r).c / Math.max(1, sl.r.serv); if (!ex || c > ex.c) ex = { d, t, r: sl.r, c }; });
  if (ex) out.push(tile('r', `data-a="replace" data-d="${ex.d}" data-t="${ex.t}" ${off}`, ICON.swap, tr('Заменить дорогое блюдо'), `${esc(ex.r.t)} · ${money(ex.c)}/${tr('порц.')}`));
  const n = Object.keys(S.pantry).length;
  out.push(tile('', `data-a="pantryIdeas" ${off}`, ICON.box, tr('Рецепты из того, что есть'), n ? tr('Продуктов дома: {0}', n) : tr('Отметьте продукты дома в разделе «Покупки»')));
  return `<div class="sugg">${out.join('')}</div>`;
}
/* Главная: блюдо дня крупно, остальные приёмы пищи — строками */
function homeMeals(d) {
  let feat = false;
  return S.plan.meals.map(t => {
    const { r, left, err, from } = slotR(d, t);
    if (!r) return `<div class="mini empty-slot"><div class="mc-img">${pic(null)}</div><div><p class="k">${MT[t]}</p><h3>${err ? tr('Блюдо убрано') : tr('Блюдо не выбрано')}</h3></div>${AI ? `<button class="btn sm" data-a="replace" data-d="${d}" data-t="${t}">${tr('Подобрать блюдо')}</button>` : '<span></span>'}</div>`;
    const rd = left ? from.split('-') : [d, t], go = `data-a="recipe" data-d="${rd[0]}" data-t="${rd[1]}"`, again = left ? null : firstSame(d, t, r);
    const k = `${MT[t]} · ${left ? tr('Из остатков') : `${r.min} ${tr('мин')}`} · ${num(kcal1(r))} ${tr('ккал')}${again != null ? ` <span class="rep">· ${tr('готовим снова, как в {0}', DS[again])}</span>` : ''}`;
    const pp = left ? `<div class="prc"><b>0 ${cur()}</b><span>${tr('без доп. затрат')}</span></div>`
      : `<div class="prc"><b>${money(rCost(r).c / Math.max(1, r.serv))}</b><span>${tr('за порцию')}</span></div>`;
    const title = `<h3><button class="mc-t" ${go} aria-label="${tr('Рецепт: {0}', esc(r.t))}">${esc(r.t)}</button></h3>`;
    if (!feat && !left) { feat = true; return `<article class="feat"><button class="mc-img" ${go} tabindex="-1" aria-hidden="true">${pic(r)}</button><div class="fr"><div><p class="k">${k}</p>${title}</div>${pp}</div></article>`; }
    return `<article class="mini"><button class="mc-img" ${go} tabindex="-1" aria-hidden="true">${pic(r)}</button><div><p class="k">${k}</p>${title}</div>${pp}</article>`;
  }).join('');
}
V.home = () => {
  const p = S.profile, { L, R } = calc(), B = +p.budget || 0, tot = S.plan ? R.total : 0, sp = spent(L, R), left = B - sp, over = tot - B;
  const nBuy = L.filter(it => it.buy > 0).length, nEst = L.filter(it => it.buy > 0 && R.pick[it.k]?.est).length;
  const d = U.day, td = S.plan ? daysBetween(S.plan.start, today()) : -1;
  const dayCosts = S.plan ? [...Array(7)].map((_, dd) => { let c = 0; for (const t of S.plan.meals) { const s = S.plan.days[dd].m[t]; if (s?.r) c += rCost(s.r).c; } return c; }) : [];
  const mxd = Math.max(1, ...dayCosts);
  const myKeys = new Set(L.map(it => it.k));
  const al = [...catAlerts(), ...S.alerts].sort((a, b) => (myKeys.has(b.k) - myKeys.has(a.k))).slice(0, 8);
  return `<div class="wrap">
<div class="hello"><p class="eyebrow">${fmtD(today(), { weekday: 'long', day: 'numeric', month: 'long' })}</p><h1>${p.name ? tr('Привет, {0}!', esc(p.name)) : tr('Привет!')}</h1></div>
${cfgNotice()}
<section class="bud" aria-label="${tr('Недельный бюджет')}">
<p class="lbl">${tr('Осталось на неделю')}</p>
<p class="big${left < 0 ? ' over' : ''}">${num(Math.round(left)).replace(/\s/g, '<i class="ts"></i>')}<small>${tr('{0} из {1}', cur(), num(B))}</small></p>
<div class="meter" role="img" aria-label="${tr('Корзина {0} и потрачено {1} из {2}', Math.round(tot), Math.round(sp), B)}"><i class="${over > 0 ? 'm-over' : 'm-plan'}" style="width:${B ? Math.min(100, tot / B * 100) : 0}%"></i><i class="m-sp" style="width:${B ? Math.min(100, sp / B * 100) : 0}%"></i></div>
<div class="bstats"><div><span>${tr('Потрачено')}</span><b>${money(sp)}</b></div><div><span>${tr('Корзина по плану')}</span><b>${money(tot)}</b></div><div><span>${over > 0 ? tr('Перерасход') : tr('Запас')}</span><b${over > 0 ? ' class="over"' : ''}>${money(Math.abs(over))}</b></div></div>
${!S.plan ? `<button class="btn pri wide" data-a="genSheet">${ICON.spark}${tr('Составить меню на неделю')}</button>`
    : `<div class="bfoot">${over > 0 ? `<span class="status over">${ICON.warn}${tr('Корзина больше бюджета на {0}', money(over))}</span>` : `<span class="status">${ICON.ok}${tr('Укладываемся в бюджет, запас {0}', money(-over))}</span>`}
<span class="row">${over > 0 && AI ? `<button class="btn pri sm" data-a="optimize">${tr('Уложить в бюджет')}</button>` : ''}<a class="golink" href="#list">${tr('Список покупок')} · ${nBuy} →</a></span></div>`}
</section>
${aiNote()}
${S.plan ? `<div class="shead"><h2>${d === td ? tr('Сегодня') : DAYS[d]}</h2><a href="#plan">${tr('Вся неделя')} →</a></div>
${dayStrip(S.plan, d)}
${homeMeals(d)}
${dayNutr(d)}` : ''}
<div class="shead"><h2>${tr('Можно лучше')}</h2></div>
${suggestions(over)}
${S.plan ? `<h2>${tr('Стоимость блюд по дням')}</h2><div class="bars">${dayCosts.map((c, dd) => `<div class="bar ${dd === d ? 'cur' : ''}"><span>${DS[dd]}</span><div class="track"><i style="width:${c / mxd * 100}%"></i></div><b>${money(c)}</b></div>`).join('')}</div>
<p class="sm mut" style="margin:14px 0 0">${nBuy ? tr('Цены подтверждены для {0} из {1} товаров списка, остальные — оценка ИИ.', nBuy - nEst, nBuy) + ' ' : ''}<a href="#stores">${tr('Каталог цен и разница по магазинам')}</a></p>`
    : `<h2>${tr('Как это работает')}</h2><div class="bars steps-how">${[tr('Профиль, бюджет и магазины — готово'), tr('ИИ составляет меню на 7 дней под бюджет и ограничения'), tr('Список покупок собирается сам: с учётом того, что есть дома'), tr('Цены из чеков, ценников и каталогов сравниваются по магазинам')].map((s, i) => `<div class="bar ${i === 0 ? 'cur' : ''}"><span>${i + 1}</span><div class="sm">${s}</div><b></b></div>`).join('')}</div>`}
<h2>${tr('Ассистент')}</h2>
<div class="assist"><form class="ask" data-form="askHome"><input id="ask-home" placeholder="${tr('Например: замени ужин в среду на что-нибудь дешевле')}" aria-label="${tr('Сообщение ассистенту')}" ${AI ? '' : 'disabled'}><button class="btn g" ${AI ? '' : 'disabled'}>${tr('Спросить')}</button></form>
<div class="chips">${[tr('Замени ужин в среду на что-нибудь дешевле'), tr('Сделай вторник вегетарианским'), tr('Что приготовить из остатков?')].map(s => `<button class="chip" data-a="askChip" data-q="${esc(s)}" ${AI ? '' : 'disabled'}>${esc(s)}</button>`).join('')}</div>
${U.chat.length ? `<p style="margin:0"><button class="btn sm" data-a="chat">${tr('Открыть переписку ({0})', U.chat.length)}</button></p>` : ''}</div>
<h2>${tr('Акции и изменения цен')}</h2>
${al.length ? `<ul class="alerts">${al.map(a => `<li><i class="dot ${esc(a.type)}"></i><div>${esc(alertText(a))}<br><span class="sm mut">${fmtD(a.d)}${myKeys.has(a.k) ? ' · ' + tr('в вашем списке') : ''}</span></div></li>`).join('')}</ul>`
    : `<p class="mut">${tr('Здесь появятся акции из каталога ваших магазинов и изменения цен, которые вы добавите: из чека, ценника, листовки или вручную.')}</p>`}
</div>`;
};
V.plan = () => {
  if (!S.plan) return `<div class="wrap"><h1>${tr('План питания')}</h1>${aiNote()}<p class="mut">${tr('Меню ещё не составлено. Укажите параметры недели — ИИ подберёт 7 дней блюд под бюджет {0}.', money(S.profile.budget))}</p>
<button class="btn pri" data-a="genSheet" ${AI ? '' : 'disabled'}>${tr('Составить меню на неделю')}</button>
${S.hist.length ? `<p style="margin-top:14px"><button class="btn" data-a="repeat" data-id="${esc(S.hist[0].id)}">${tr('Повторить прошлую неделю')}</button></p>` : ''}
${S.favs.length ? `<h2>${tr('Избранное')}</h2>${favList()}` : ''}</div>`;
  const pl = S.plan, d = U.day;
  return `<div class="wrap"><h1>${tr('План питания')}</h1>
<p class="mut">${fmtD(pl.start, { day: 'numeric', month: 'long' })} – ${fmtD(addDays(pl.start, 6), { day: 'numeric', month: 'long' })} · ${pl.persons} ${tr('чел.')} · ${pl.meals.map(m => MT[m].toLowerCase()).join(', ')}</p>
${aiNote()}${pl.note ? `<p class="note">${esc(pl.note)}</p>` : ''}
<div class="row" style="margin:0 0 18px">${AI ? `<button class="btn pri" data-a="genSheet">${ICON.spark}${tr('Новое меню')}</button><button class="btn" data-a="optimize">${tr('Уложить в бюджет')}</button><button class="btn" data-a="pantryIdeas">${tr('Из того, что есть')}</button>${needPh().length ? `<button class="btn" data-a="matchPhotos">${tr('Подобрать фото к блюдам')} · ${needPh().length}</button>` : ''}` : ''}</div>
${dayStrip(pl, d)}
<h2 style="margin-top:8px">${DAYS[d]}</h2>${dayNutr(d)}
<div class="meals plan-grid">${pl.meals.map(t => mealCard(d, t, true)).join('')}</div>
${safeLine()}</div>`;
};
function genSheet() {
  const p = S.profile, wd = (new Date().getDay() + 6) % 7;
  sheet(`<h2 tabindex="-1">${tr('Новое меню на неделю')}</h2>${S.plan ? `<p class="sm mut">${tr('Текущее меню будет заменено — это можно отменить.')}</p>` : ''}
<label class="f"><span>${tr('Неделя')}</span><select id="g-week"><option value="this" ${wd < 4 ? 'selected' : ''}>${tr('Эта неделя (с {0})', fmtD(monday()))}</option><option value="next" ${wd >= 4 ? 'selected' : ''}>${tr('Следующая неделя (с {0})', fmtD(addDays(monday(), 7)))}</option></select></label>
<div class="f"><span class="lbl">${tr('Едоков')}</span><div class="stepper"><button class="btn" data-a="gPers" data-v="-1" aria-label="${tr('Меньше')}">−</button><b id="g-pers">${p.persons}</b><button class="btn" data-a="gPers" data-v="1" aria-label="${tr('Больше')}">+</button></div></div>
<div class="f"><span class="lbl">${tr('Приёмы пищи')}</span><div class="chips">${MEALK.map(m => `<button class="chip" data-a="gMeal" data-m="${m}" aria-pressed="${p.meals.includes(m)}">${MT[m]}</button>`).join('')}</div></div>
<label class="f"><span>${tr('Бюджет на неделю, {0}', cur())}</span><input id="g-budget" type="number" inputmode="numeric" min="0" value="${p.budget}"></label>
<label class="f"><span>${tr('Пожелания на эту неделю')}</span><textarea id="g-notes" rows="2" placeholder="${tr('Например: больше супов, рыба два раза, без жареного')}">${esc(U.notes)}</textarea></label>
<p class="sm mut">${tr('Учитываются: питание — {0}', esc(T.diets.find(x => x[0] === p.diet)?.[1] || ''))}${forb().size ? '; ' + tr('запрещено: {0}', [...forb()].map(t => TAGN[t]).join(', ')) : ''}${p.dislikes ? '; ' + tr('не любите: {0}', esc(p.dislikes)) : ''}; ${tr('продукты дома: {0}', Object.keys(S.pantry).length)}.</p>
<button class="btn pri wide" data-a="gen">${tr('Составить меню')}</button>`);
}
function itemQty(it, pk) {
  if (it.buy <= 0) return tr('есть дома');
  if (pk && !pk.est && pk.packs) return pk.packs > 1 && !(it.u === 'pcs' && pk.size === 1) ? `${pk.packs} ${tr('уп.')} × ${fq(pk.size, it.u)}` : fq(pk.size * pk.packs, it.u);
  const p = PM[it.k];
  if (p && !p.l) { const n = Math.ceil(it.buy / (p.pk || 1) - 1e-6); return n > 1 && !(it.u === 'pcs' && p.pk === 1) ? `${n} ${tr('уп.')} × ${fq(p.pk, it.u)}` : fq(p.pk * n, it.u); }
  return fq(it.buy, it.u);
}
function priceBadge(it, pk) {
  if (it.buy <= 0) return '';
  if (!pk || pk.est) return it.noEst ? `<span class="badge b-old">${tr('нет цены')}</span>` : `<span class="badge b-est" title="${tr('Оценка ИИ от {0}', fmtD(S.est[it.k].d))}">${tr('оценка ИИ')}</span>`;
  if (pk.promo) return `<span class="badge b-promo">${esc(pk.s)} · ${tr('акция')}</span>`;
  return `<span class="badge ${pk.old || pk.expired ? 'b-old' : 'b-ok'}">${esc(pk.s)}${pk.old ? ' · ' + fmtD(pk.e.date) : ''}</span>`;
}
V.list = () => {
  const seg = `<div class="seg" role="group" aria-label="${tr('Раздел')}"><button data-a="seg" data-v="list" aria-pressed="${U.seg === 'list'}">${tr('Список покупок')}</button><button data-a="seg" data-v="pantry" aria-pressed="${U.seg === 'pantry'}">${tr('Дома есть')} · ${Object.keys(S.pantry).length}</button></div>`;
  if (U.seg === 'pantry') return pantryView(seg);
  if (!S.plan) return `<div class="wrap"><h1>${tr('Покупки')}</h1>${seg}<p class="mut" style="margin-top:16px">${tr('Список соберётся автоматически, когда будет меню на неделю.')}</p><a class="btn pri" href="#plan">${tr('К плану питания')}</a></div>`;
  const { L, R } = calc(), B = +S.profile.budget, sp = spent(L, R), buyL = L.filter(it => it.buy > 0), est = buyL.filter(it => R.pick[it.k]?.est).length;
  const g = S.settings.group, groups = {};
  const HOME = tr('Уже есть дома'), NOP = tr('Цена не подтверждена');
  for (const it of L) { const pk = R.pick[it.k]; const key = it.buy <= 0 ? HOME : g === 'store' ? (pk?.s || NOP) : (T.cats[it.cat] || T.cats.other); (groups[key] = groups[key] || []).push(it); }
  const order = Object.keys(groups).sort((a, b) => (a === HOME) - (b === HOME) || (a === NOP) - (b === NOP) || lcmp(a, b));
  const done = buyL.filter(it => S.checks[it.k]).length;
  return `<div class="wrap"><h1>${tr('Покупки')}</h1>${seg}
<div class="sum" style="margin-top:16px"><div class="${R.total > B ? 'over' : ''}"><b>${money(R.total)}</b><span>${tr('корзина из {0}', money(B))}</span><div class="meter" aria-hidden="true"><i class="${R.total > B ? 'm-over' : 'm-plan'}" style="width:${B ? Math.min(100, R.total / B * 100) : 0}%"></i></div></div><div><b>${money(sp)}</b><span>${tr('потрачено · куплено {0} из {1}', done, buyL.length)}</span><div class="meter" role="img" aria-label="${tr('куплено {0} из {1}', done, buyL.length)}"><i class="m-sp" style="width:${buyL.length ? done / buyL.length * 100 : 0}%"></i></div></div></div>
<div class="row" style="margin:0 0 6px"><div class="seg" role="group" aria-label="${tr('Режим')}"><button data-a="mode" data-v="cheap" aria-pressed="${S.settings.mode !== 'conv'}">${tr('Макс. экономия')}</button><button data-a="mode" data-v="conv" aria-pressed="${S.settings.mode === 'conv'}">${tr('Меньше магазинов')}</button></div>
<div class="seg" role="group" aria-label="${tr('Группировка')}"><button data-a="group" data-v="store" aria-pressed="${g === 'store'}">${tr('По магазинам')}</button><button data-a="group" data-v="cat" aria-pressed="${g === 'cat'}">${tr('По отделам')}</button></div></div>
${S.settings.mode === 'conv' && R.used.length ? `<p class="sm mut">${tr('Маршрут: {0}.', R.used.map(esc).join(' + '))}</p>` : ''}
<p class="sm mut">${est ? tr('Подтверждено {0} из {1} цен; {2} — оценка ИИ, не подтверждена магазином. <a href="#stores">Добавьте цены</a> из чека или ценника — список пересчитается.', buyL.length - est, buyL.length, `${est} ${plu(est, 'цена|цены|цен')}`) : tr('Все цены подтверждены: каталог магазинов или ваши данные.')}</p>
${order.map(k => { const its = groups[k]; const sum = its.reduce((s, it) => s + (it.buy > 0 ? (R.pick[it.k]?.cost || 0) : 0), 0);
    return `<div class="grp"><h3><span>${esc(k)}</span><span>${sum ? money(sum) : ''}</span></h3>${its.sort((a, b) => lcmp(a.n, b.n)).map(it => { const pk = R.pick[it.k], ck = !!S.checks[it.k], paid = S.paid[it.k];
      return `<div class="li ${ck ? 'done' : ''} ${it.buy <= 0 ? 'zero' : ''}">${it.buy > 0 ? `<label class="ck"><input type="checkbox" data-c="check" data-k="${esc(it.k)}" ${ck ? 'checked' : ''} aria-label="${tr('Куплено: {0}', esc(it.n))}"></label>` : '<span></span>'}
<button class="li-b" data-a="item" data-k="${esc(it.k)}"><b>${esc(it.n)}</b><span class="sm mut">${itemQty(it, pk)}${it.have > 0 && it.buy > 0 ? ' · ' + tr('дома {0}', fq(it.have, it.u)) : ''}</span></button>
<div class="li-p">${it.buy > 0 ? `<b>${paid != null ? money(paid) : (pk && !pk.est) || !it.noEst ? money(pk?.cost || 0) : '—'}</b>${paid != null ? `<span class="badge b-ok">${tr('оплачено')}</span>` : priceBadge(it, pk)}` : ''}</div></div>`; }).join('')}</div>`; }).join('')}
<div class="row" style="margin-top:22px"><button class="btn" data-a="copyList">${tr('Копировать список')}</button>${DL ? `<button class="btn" data-a="csvList">${tr('Скачать CSV')}</button>` : ''}<button class="btn g" data-a="finishWeek">${tr('Завершить неделю')}</button></div></div>`;
};
function prodOpts(sel, withCustom) {
  return (withCustom ? `<option value="" ${!sel ? 'selected' : ''}>${tr('— свой товар —')}</option>` : '') + Object.entries(T.cats).map(([c, cn]) => { const ps = P.filter(p => p.c === c).sort((a, b) => lcmp(a.n, b.n)); return ps.length ? `<optgroup label="${cn}">${ps.map(p => `<option value="${p.id}" ${p.id === sel ? 'selected' : ''}>${esc(p.n)}</option>`).join('')}</optgroup>` : ''; }).join('');
}
function pantryView(seg) {
  const items = Object.values(S.pantry).map(x => ({ ...x, n: PM[x.k]?.n || x.n })).sort((a, b) => lcmp(a.n, b.n));
  return `<div class="wrap"><h1>${tr('Покупки')}</h1>${seg}
<h2>${tr('Уже есть дома')}</h2><p class="sm mut">${tr('Эти продукты вычитаются из списка покупок, а ИИ старается использовать их в меню.')}</p>
${items.length ? `<ul class="hl">${items.map(x => `<li><span><b>${esc(x.n)}</b> <span class="mut">${x.q == null ? tr('достаточно') : fq(x.q, x.u)}</span></span><button class="btn sm" data-a="panDel" data-k="${esc(x.k)}">${tr('Убрать')}</button></li>`).join('')}</ul>` : `<p class="mut">${tr('Пока ничего не добавлено.')}</p>`}
<h2>${tr('Добавить')}</h2>
<form class="card" data-form="panAdd"><div class="grid2"><label class="f"><span>${tr('Продукт')}</span><select id="pa-k">${prodOpts('', true)}</select></label>
<label class="f"><span>${tr('Или свой продукт')}</span><input id="pa-n" placeholder="${tr('Например: аджика')}"></label>
<label class="f"><span>${tr('Количество')}</span><input id="pa-q" type="number" inputmode="decimal" min="0" step="any" placeholder="${tr('Пусто — достаточно')}"></label>
<label class="f"><span>${tr('Единица')}</span><select id="pa-u"><option value="g">${UN.g}</option><option value="ml">${UN.ml}</option><option value="pcs">${UN.pcs}</option></select></label></div>
<button class="btn g">${tr('Добавить')}</button></form>
<p class="lbl" style="margin-top:16px">${tr('Быстро добавить')}</p><div class="chips">${STAPLES.filter(k => !S.pantry[k]).map(k => `<button class="chip" data-a="panQuick" data-k="${k}">${esc(PM[k].n)}</button>`).join('')}</div>
${AI ? `<p style="margin-top:18px"><button class="btn pri" data-a="pantryIdeas">${tr('Что приготовить из этого')}</button></p>` : ''}</div>`;
}
function catInfo() {
  const st = Object.keys(CAT), m = CATMETA, upd = m?.updated || st.map(s => CAT[s].updated).filter(isDate).sort().pop();
  if (CATSTATE === 'loading') return `<p class="mut">${tr('Загружаю каталог цен магазинов…')}</p>`;
  if (!st.length) return `<div class="card sm">${CATSTATE === 'none' ? tr('Каталог цен доступен, когда приложение открыто в Claude под вашим аккаунтом.') : CATSTATE === 'slow' ? tr('Каталог отвечает медленно — попробуйте открыть раздел позже.') : tr('В каталоге пока нет цен.')}</div>`;
  const mine = C().stores.filter(s => !CAT[s]);
  return `<div class="card catinfo"><p><b>${tr('Каталог обновляется автоматически 2 раза в неделю')}</b>${m?.schedule ? ` (${esc(tr(m.schedule))})` : ''}. ${isDate(upd) ? tr('Последнее обновление: {0}.', fmtD(upd, { day: 'numeric', month: 'long' })) : ''}${CATSTATE === 'cache' ? ' ' + tr('Показана сохранённая копия.') : ''}</p>
<ul>${st.map(s => { const ks = catKeys(s), pr = ks.map(k => catEntry(k, s)).filter(e => e.promo && !(e.until && e.until < today())), un = pr.map(e => e.until).filter(Boolean).sort()[0];
    return `<li><b>${esc(s)}</b> — ${ks.length} ${plu(ks.length, 'цена|цены|цен')}${pr.length ? ', ' + tr('из них акций: {0}', pr.length) + (un ? ` (${tr('до {0}', fmtD(un))})` : '') : ''} · ${esc(catMethod(CAT[s]))}${S.stores.includes(s) ? '' : ` <button class="btn sm" data-a="tStore" data-s="${esc(s)}">${tr('Добавить в мои магазины')}</button>`}</li>`; }).join('')}</ul>
${mine.length ? `<p class="sm mut">${tr('Нет открытых данных: {0}. Их цены добавляйте из чека или ценника — сравнение учтёт их сразу.', mine.map(esc).join(', '))}</p>` : ''}
<p class="sm mut">${tr('Цены собирает служебный ИИ‑агент: с официальных сайтов магазинов и через поиск в интернете. У каждой цены есть источник и дата; придуманных цен в каталоге нет.')}</p></div>`;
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
  }).filter(x => x.h || x.list).sort((a, b) => (b.list - a.list) || (!!b.h - !!a.h) || lcmp(nameOfKey(a.k), nameOfKey(b.k)));
  const cheaper = rows.filter(x => x.d != null && x.d < -0.5).length, dearer = rows.filter(x => x.d != null && x.d > 0.5).length;
  return `<div class="chips" role="group" aria-label="${tr('Магазин')}">${cand.map(s => `<button class="chip" data-a="cs" data-s="${esc(s)}" aria-pressed="${s === cs}">${esc(s)}${catKeys(s).length ? ` · ${catKeys(s).length}` : ''}</button>`).join('')}</div>
${others.length ? `<p class="sm mut" style="margin:10px 0">${tr('{0} против других ваших магазинов ({1}): дешевле — {2}, дороже — {3}', esc(cs), others.map(esc).join(', '), cheaper, dearer)}${rows.some(x => x.h && x.d == null) ? tr(', по остальным нет цены для сравнения') : ''}.</p>` : `<p class="sm mut" style="margin:10px 0">${tr('Выберите ещё магазины, чтобы видеть разницу в ценах.')}</p>`}
${rows.length ? `<ul class="sv">${rows.map(x => `<li><div class="sv-n"><b>${esc(nameOfKey(x.k))}</b>${x.list ? ` <span class="badge b-ok">${tr('в списке')}</span>` : ''}${x.h?.pname ? `<small>${esc(x.h.pname)}</small>` : ''}</div>
<div class="sv-p">${x.h ? `<button class="cell" data-a="entry" data-k="${esc(x.k)}" data-s="${esc(cs)}"><b>${money2(x.hu.up)}/${UN[unitOf(x.k)]}</b>${x.hu.promo ? ` <span class="badge b-promo">${tr('акция')}${x.h.until ? ' ' + tr('до {0}', fmtD(x.h.until)) : ''}</span>` : ''}${x.hu.expired ? ` <span class="badge b-old">${tr('акция истекла')}</span>` : ''}<small>${fmtD(x.h.date)} · ${esc(srcName(x.h))}</small></button>` : `<button class="cell mut" data-a="addPrice" data-k="${esc(x.k)}" data-s="${esc(cs)}">${tr('нет данных · + цена')}</button>`}</div>
<div class="sv-o">${x.b ? `${tr('У других:')} <button class="lnk" data-a="entry" data-k="${esc(x.k)}" data-s="${esc(x.b.s)}">${esc(x.b.s)} — ${money2(x.b.u.up)}/${UN[unitOf(x.k)]}${x.b.u.promo ? ', ' + tr('акция') : ''}</button>${x.d == null ? '' : Math.abs(x.d) < 0.5 ? ' · ' + tr('одинаково') : ` <span class="badge ${x.d < 0 ? 'b-ok' : 'b-promo'}">${x.d < 0 ? tr('здесь дешевле на {0}%', num(Math.abs(x.d))) : tr('здесь дороже на {0}%', num(Math.abs(x.d)))}</span>`}` : `<span class="mut">${others.length ? tr('В других ваших магазинах цены нет') : ''}</span>`}</div></li>`).join('')}</ul>` : `<p class="mut">${tr('Для {0} пока нет цен.', esc(cs))}</p>`}`;
}
V.stores = () => {
  const all = [...new Set([...C().stores, ...S.customStores, ...S.stores, ...Object.keys(CAT)])];
  const { L } = calc(), buyL = L.filter(it => it.buy > 0);
  let cmp = '';
  if (buyL.length && S.stores.length) {
    const rows = S.stores.map(s => ({ lbl: s, r: evalCombo(L, [s]) }));
    if (S.stores.length > 1) { rows.push({ lbl: tr('Все выбранные (макс. экономия)'), r: evalCombo(L, S.stores) }); const cv = optimizeStores(L, 'conv')[0]; rows.push({ lbl: tr('Меньше магазинов: {0}', (cv.used.length ? cv.used : cv.c).join(' + ')), r: cv }); }
    const anyKnown = rows.some(x => x.r.known);
    const mx = Math.max(...rows.map(x => x.r.total), 1), best = Math.min(...rows.map(x => x.r.total));
    cmp = anyKnown ? `<div class="card"><div class="bars cmp">${rows.map(x => `<div class="bar ${x.r.total === best ? 'best' : ''}"><span>${esc(x.lbl)}${x.r.total === best && rows.length > 1 && x.r.n && x.r.known === x.r.n ? ` <span class="badge b-ok">${tr('выгоднее всего')}</span>` : ''}<small>${tr('цены известны: {0} из {1}', x.r.known, x.r.n)}</small></span><div class="track"><i style="width:${x.r.total / mx * 100}%"></i></div><b>${money(x.r.total)}${x.r.total > best + .5 ? `<small>+${money(x.r.total - best)}</small>` : ''}</b></div>`).join('')}</div>
<p class="sm mut" style="margin:12px 0 0">${tr('Где цены нет, подставлена оценка ИИ. Чем больше подтверждённых цен, тем точнее сравнение.')}</p></div>`
      : `<p class="mut">${tr('Сравнение появится, когда у товаров из списка будут цены хотя бы в одном магазине.')}</p>`;
  } else cmp = `<p class="mut">${!S.stores.length ? tr('Выберите магазины выше.') : tr('Сначала составьте меню — тогда здесь будет сравнение корзины по магазинам.')}</p>`;
  const keys = U.tbl === 'list' ? buyL.map(it => it.k) : [...new Set([...Object.values(S.prices).filter(e => S.stores.includes(e.s)).map(e => e.k), ...S.stores.flatMap(catKeys)])];
  const tbl = keys.length && S.stores.length ? `<div class="scroll"><table><thead><tr><th>${tr('Товар')}</th>${S.stores.map(s => `<th>${esc(s)}</th>`).join('')}</tr></thead><tbody>${keys.sort((a, b) => lcmp(nameOfKey(a), nameOfKey(b))).map(k => {
    const cells = S.stores.map(s => { const e = pe(k, s); return e ? { s, e, u: entryUnit(e) } : null; });
    const mn = Math.min(...cells.filter(Boolean).map(c => c.u.up));
    return `<tr><td>${esc(nameOfKey(k))}${S.est[k] ? `<small>${tr('оценка ИИ')}: ${money2(S.est[k].v)}/${UN[unitOf(k)]}</small>` : ''}</td>${cells.map((c, i) => c ? `<td class="${c.u.up === mn && cells.filter(Boolean).length > 1 ? 'best' : ''}"><button class="cell" data-a="entry" data-k="${esc(k)}" data-s="${esc(S.stores[i])}">${money2(c.u.up)}/${UN[unitOf(k)]}${c.u.promo ? ` <span class="badge b-promo">${tr('акция')}</span>` : ''}<small>${fmtD(c.e.date)} · ${esc(srcName(c.e))}</small></button></td>` : `<td><button class="cell mut" data-a="addPrice" data-k="${esc(k)}" data-s="${esc(S.stores[i])}">${tr('+ цена')}</button></td>`).join('')}</tr>`; }).join('')}</tbody></table></div>`
    : `<p class="mut">${U.tbl === 'list' ? tr('Нет товаров в списке покупок.') : tr('Цен пока нет.')}</p>`;
  return `<div class="wrap"><h1>${tr('Магазины и цены')}</h1>
<p class="mut">${tr('Выберите, где вы покупаете. Сравнение и список покупок учитывают только эти магазины.')}</p>
<div class="chips">${all.map(s => `<button class="chip" data-a="tStore" data-s="${esc(s)}" aria-pressed="${S.stores.includes(s)}">${esc(s)}</button>`).join('')}</div>
<form class="ask" data-form="addStore" style="margin-top:10px;max-width:460px"><input id="new-store" placeholder="${tr('Другой магазин или рынок')}" aria-label="${tr('Название магазина')}"><button class="btn">${tr('Добавить')}</button></form>
<h2>${tr('Каталог цен магазинов')}</h2>${catInfo()}
<h2>${tr('Цены в магазине и разница с другими')}</h2>${storeView()}
<h2>${tr('Где выгоднее купить корзину')}</h2>${cmp}
${S.stores.length > 1 ? `<label class="f" style="max-width:320px;margin-top:14px"><span>${tr('Цена лишней поездки в магазин, {0}', cur())}</span><input type="number" inputmode="numeric" min="0" data-f="settings.penalty" data-t="num" value="${S.settings.penalty}"></label>` : ''}
<h2>${tr('Добавить свои цены')}</h2>
<p class="sm mut">${tr('Для магазинов без открытых данных и для обычных (не акционных) цен добавьте цены сами — с датой и источником. Если ваша цена новее каталожной, используется ваша. Неподтверждённые цены всегда помечены как оценка.')}</p>
<div class="row">${AIimg ? `<label class="btn pri" for="photo-in">${tr('Фото чека, ценника или листовки')}</label><input id="photo-in" type="file" accept="image/*" multiple hidden data-c="photo">` : ''}${AI ? `<button class="btn" data-a="textImport">${tr('Вставить текст с сайта')}</button>` : ''}<button class="btn" data-a="csvImport">${tr('Импорт CSV')}</button><button class="btn" data-a="addPrice">${tr('Ввести цену вручную')}</button></div>
<h2>${tr('Все цены по магазинам')}</h2>
<div class="seg" role="group" aria-label="${tr('Какие товары')}" style="margin-bottom:10px"><button data-a="tbl" data-v="list" aria-pressed="${U.tbl === 'list'}">${tr('Из списка покупок')}</button><button data-a="tbl" data-v="all" aria-pressed="${U.tbl === 'all'}">${tr('Все цены')}</button></div>
${tbl}</div>`;
};
function favList() {
  return `<ul class="fl">${S.favs.map(f => `<li><button class="mc-img" data-a="favOpen" data-id="${esc(f.id)}" aria-label="${tr('Рецепт: {0}', esc(f.r.t))}">${pic(f.r)}</button><div><b>${esc(f.r.t)}</b><p class="meta">${metaCard(f.r)}</p><p class="cost" style="margin:0 0 8px">${costCard(f.r, rCost(f.r).c)}</p><button class="btn sm" data-a="favOpen" data-id="${esc(f.id)}">${tr('Открыть')}</button></div></li>`).join('')}</ul>`;
}
function statsHTML() {
  const h = S.hist.slice(0, 8).reverse();
  if (!h.length) return `<p class="mut">${tr('История появится, когда вы завершите первую неделю в разделе «Покупки».')}</p>`;
  const mx = Math.max(1, ...h.map(x => Math.max(+x.spent || 0, +x.budget || 0))), avg = h.reduce((s, x) => s + (+x.spent || 0), 0) / h.length;
  const [last, prev] = S.hist, ch = prev && prev.spent ? (last.spent - prev.spent) / prev.spent * 100 : null;
  return `<div class="kpis"><div><b>${moneyC(avg, last.cur)}</b><span>${tr('в среднем за неделю')}</span></div>${ch != null ? `<div><b class="${ch > 0 ? 'up' : 'down'}">${ch > 0 ? '+' : '−'}${num(Math.abs(ch))}%</b><span>${tr('последняя неделя к предыдущей')}</span></div>` : ''}</div>
<div class="bars">${h.map(x => `<div class="bar ${x.spent > x.budget ? 'hi' : ''}"><span>${fmtD(x.start)}</span><div class="track"><i style="width:${(+x.spent || 0) / mx * 100}%"></i><b class="mk" style="left:${(+x.budget || 0) / mx * 100}%"></b></div><b>${moneyC(x.spent, x.cur)}</b></div>`).join('')}</div>
<p class="sm mut">${tr('Красная отметка — бюджет недели.')}</p>
<ul class="hl">${S.hist.map(x => `<li><span><b>${fmtD(x.start)} – ${fmtD(x.end)}</b><br><span class="sm mut">${tr('потрачено {0} из {1} · покупок {2}', moneyC(x.spent, x.cur), moneyC(x.budget, x.cur), x.bought)}</span></span><span class="row"><button class="btn sm" data-a="hView" data-id="${esc(x.id)}">${tr('Открыть')}</button><button class="btn sm" data-a="repeat" data-id="${esc(x.id)}">${tr('Повторить')}</button></span></li>`).join('')}</ul>`;
}
V.profile = () => {
  const p = S.profile, cs = Object.entries(COUNTRIES);
  return `<div class="wrap"><div class="phead"><span class="ava" aria-hidden="true">${esc((p.name || '•').trim().charAt(0).toUpperCase() || '•')}</span><div><h1>${esc(p.name || tr('Профиль'))}</h1>
<p class="mut sm">${esc(tr(C().n))}${p.city ? ', ' + esc(p.city) : ''} · ${cloud === 'cloud' ? tr('данные хранятся приватно в вашем аккаунте Claude: вход и регистрация — через него') : tr('данные хранятся только в этом браузере')}</p></div></div>
<section class="psec"><h2>${tr('Семья и питание')}</h2>
<div class="grid2"><label class="f"><span>${tr('Имя')}</span><input id="p-name" data-f="profile.name" value="${esc(p.name)}"></label>
<div class="f"><span class="lbl">${tr('Человек в семье')}</span><div class="stepper"><button class="btn" data-a="pPers" data-v="-1" aria-label="${tr('Меньше')}">−</button><b>${p.persons}</b><button class="btn" data-a="pPers" data-v="1" aria-label="${tr('Больше')}">+</button></div></div></div>
<div class="f"><span class="lbl">${tr('Приёмы пищи')}</span><div class="chips">${MEALK.map(m => `<button class="chip" data-a="pMeal" data-m="${m}" aria-pressed="${p.meals.includes(m)}">${MT[m]}</button>`).join('')}</div></div>
<div class="f"><span class="lbl">${tr('Тип питания')}</span><div class="chips">${T.diets.map(([k, n]) => `<button class="chip" data-a="pDiet" data-v="${k}" aria-pressed="${p.diet === k}">${n}</button>`).join('')}</div></div>
</section><section class="psec"><h2>${tr('Аллергии и ограничения')}</h2>
<div class="f"><span class="lbl">${tr('Аллергии и непереносимости — такие блюда не попадут в меню')}</span><div class="chips">${ALGS.map(a => `<button class="chip warn" data-a="pAlg" data-v="${a}" aria-pressed="${p.alg.includes(a)}">${TAGN[a]}</button>`).join('')}</div></div>
<label class="f"><span>${tr('Не любим и не используем (через запятую)')}</span><textarea id="p-dis" rows="2" data-f="profile.dislikes" placeholder="${tr('Например: печень, грибы, кинза')}">${esc(p.dislikes)}</textarea></label>
<label class="f"><span>${tr('Пожелания к меню')}</span><textarea id="p-notes" rows="2" data-f="profile.notes" placeholder="${tr('Например: детям без острого, побольше супов')}">${esc(p.notes)}</textarea></label>
</section><section class="psec"><h2>${tr('Бюджет и регион')}</h2>
<div class="f"><span class="lbl">${tr('Бюджет на неделю')}</span><div class="chips">${C().budgets.map(b => `<button class="chip" data-a="pBudget" data-v="${b}" aria-pressed="${+p.budget === b}">${num(b)} ${cur()}</button>`).join('')}</div></div>
<div class="grid2"><label class="f"><span>${tr('Своя сумма')}</span><input id="p-budget" type="number" inputmode="numeric" min="0" data-f="profile.budget" data-t="num" value="${p.budget}"></label>
<label class="f"><span>${tr('Валюта')}</span><select id="p-cur" data-f="profile.cur">${CURS.map(c => `<option ${c === cur() ? 'selected' : ''}>${c}</option>`).join('')}</select></label>
<label class="f"><span>${tr('Страна')}</span><select id="p-country" data-f="profile.country">${cs.map(([k, c]) => `<option value="${k}" ${k === p.country ? 'selected' : ''}>${tr(c.n)}</option>`).join('')}</select></label>
<label class="f"><span>${tr('Город')}</span><input id="p-city" data-f="profile.city" value="${esc(p.city)}"></label></div>
<p><a class="btn" href="#stores">${tr('Магазины: {0}', S.stores.length ? S.stores.map(esc).join(', ') : tr('не выбраны'))}</a></p></section>
<section class="psec"><h2>${tr('История и статистика расходов')}</h2>${statsHTML()}</section>
<h2>${tr('Избранные рецепты')}</h2>${S.favs.length ? favList() : `<p class="mut">${tr('Отмечайте блюда сердечком в плане — они появятся здесь.')}</p>`}
<section class="psec" style="margin-top:24px"><h2>${tr('Настройки')}</h2>
<div class="grid2"><label class="f"><span>${tr('Язык интерфейса')}</span><select id="p-ui" data-c="uiLang">${LANGS.map(k => `<option value="${k}" ${k === LANG ? 'selected' : ''}>${I18N.ru.langs[k]}</option>`).join('')}</select></label>
<label class="f"><span>${tr('Язык рецептов и ответов ИИ')}</span><select id="p-lang" data-f="profile.lang">${LANGS.map(k => `<option value="${k}" ${k === (p.lang || LANG) ? 'selected' : ''}>${I18N.ru.langs[k]}</option>`).join('')}</select></label>
<label class="f"><span>${tr('Тема')}</span><select id="p-theme" data-f="settings.theme"><option value="system" ${S.settings.theme === 'system' ? 'selected' : ''}>${tr('Как в системе')}</option><option value="light" ${S.settings.theme === 'light' ? 'selected' : ''}>${tr('Светлая')}</option><option value="dark" ${S.settings.theme === 'dark' ? 'selected' : ''}>${tr('Тёмная')}</option></select></label></div>
<p class="sm mut">${tr('Уже составленные меню и рецепты остаются на том языке, на котором их написал ИИ; новые будут на выбранном языке.')}</p>
<div class="row" style="margin:10px 0 14px"><button class="btn" data-a="exportData">${tr('Копировать мои данные (JSON)')}</button><button class="btn hot" data-a="resetAsk">${tr('Удалить все данные')}</button></div></section>
${OWNER ? `<section class="psec"><h2>${tr('Управление приложением')}</h2><p class="sm mut">${tr('Фото блюд, цены магазинов, жалобы на ответы ИИ и настройки интерфейса для всех пользователей. Этот раздел видите только вы.')}</p>
<p><a class="btn" href="#admin">${tr('Открыть управление')}</a></p></section>` : ''}</div>`;
};

/* ---------- онбординг ---------- */
const newDraft = () => ({ name: '', country: 'MD', city: tr(COUNTRIES.MD.city), cur: 'MDL', persons: 2, meals: ['breakfast', 'lunch', 'dinner'], diet: 'any', alg: [], dislikes: '', stores: [], custom: [], budget: 1000, staples: [] });
V.onb = () => {
  const s = U.onb, D = U.draft, c = COUNTRIES[D.country] || COUNTRIES.OT;
  const dots = `<div class="dots" aria-label="${tr('Шаг {0} из {1}', s + 1, 5)}">${[0, 1, 2, 3, 4].map(i => `<i class="${i <= s ? 'on' : ''}"></i>`).join('')}</div>`;
  let body = '';
  if (s === 0) body = `<div class="chips" role="group" aria-label="${tr('Язык интерфейса')}" style="margin-bottom:14px">${LANGS.map(k => `<button class="chip" data-a="uiLang" data-v="${k}" aria-pressed="${k === LANG}" lang="${k}">${I18N.ru.langs[k]}</button>`).join('')}</div>
<h1>${tr('Питаемся вкусно и в рамках бюджета')}</h1><p class="mut">${tr('Задайте бюджет и предпочтения — Economly составит меню на неделю и покажет, что, где и почём купить.')}</p>
<p class="sm mut">${cloud === 'cloud' ? tr('Отдельная регистрация не нужна: профиль сохранится приватно в вашем аккаунте Claude.') : cloud === 'local' ? tr('Профиль сохранится в этом браузере.') : tr('Подключаю хранилище аккаунта…')}</p>
<label class="f"><span>${tr('Как вас зовут')}</span><input id="o-name" data-d="name" value="${esc(D.name)}" autocomplete="given-name"></label>
<div class="grid2"><label class="f"><span>${tr('Страна')}</span><select id="o-country" data-d="country">${Object.entries(COUNTRIES).map(([k, x]) => `<option value="${k}" ${k === D.country ? 'selected' : ''}>${tr(x.n)}</option>`).join('')}</select></label>
<label class="f"><span>${tr('Город')}</span><input id="o-city" data-d="city" value="${esc(D.city)}"></label></div>`;
  if (s === 1) body = `<h1>${tr('Семья и питание')}</h1>
<div class="f"><span class="lbl">${tr('Сколько человек едят')}</span><div class="stepper"><button class="btn" data-a="dPers" data-v="-1" aria-label="${tr('Меньше')}">−</button><b>${D.persons}</b><button class="btn" data-a="dPers" data-v="1" aria-label="${tr('Больше')}">+</button></div></div>
<div class="f"><span class="lbl">${tr('Какие приёмы пищи планировать')}</span><div class="chips">${MEALK.map(m => `<button class="chip" data-a="dArr" data-k="meals" data-v="${m}" aria-pressed="${D.meals.includes(m)}">${MT[m]}</button>`).join('')}</div></div>
<div class="f"><span class="lbl">${tr('Тип питания')}</span><div class="chips">${T.diets.map(([k, n]) => `<button class="chip" data-a="dDiet" data-v="${k}" aria-pressed="${D.diet === k}">${n}</button>`).join('')}</div></div>`;
  if (s === 2) body = `<h1>${tr('Аллергии и ограничения')}</h1><p class="mut">${tr('Блюда с этими продуктами не попадут в меню: приложение проверяет каждый ингредиент.')}</p>
<div class="f"><span class="lbl">${tr('Аллергии и непереносимости')}</span><div class="chips">${ALGS.map(a => `<button class="chip warn" data-a="dArr" data-k="alg" data-v="${a}" aria-pressed="${D.alg.includes(a)}">${TAGN[a]}</button>`).join('')}</div></div>
<label class="f"><span>${tr('Не любите или не хотите видеть в рецептах')}</span><textarea id="o-dis" rows="3" data-d="dislikes" placeholder="${tr('Например: печень, грибы, кинза')}">${esc(D.dislikes)}</textarea></label>`;
  if (s === 3) body = `<h1>${tr('Где вы покупаете продукты')}</h1><p class="mut">${tr('Можно выбрать несколько — приложение сравнит цены и подскажет, где выгоднее.')}</p>
<div class="chips">${[...new Set([...c.stores, ...D.custom])].map(x => `<button class="chip" data-a="dArr" data-k="stores" data-v="${esc(x)}" aria-pressed="${D.stores.includes(x)}">${esc(x)}</button>`).join('')}</div>
<form class="ask" data-form="dStore" style="margin-top:12px;max-width:460px"><input id="o-store" placeholder="${tr('Другой магазин или рынок')}" aria-label="${tr('Название магазина')}"><button class="btn">${tr('Добавить')}</button></form>`;
  if (s === 4) body = `<h1>${tr('Бюджет на неделю')}</h1>
<div class="f"><div class="chips">${c.budgets.map(b => `<button class="chip" data-a="dBudget" data-v="${b}" aria-pressed="${+D.budget === b}">${num(b)} ${esc(D.cur)}</button>`).join('')}</div></div>
<div class="grid2"><label class="f"><span>${tr('Своя сумма')}</span><input id="o-budget" type="number" inputmode="numeric" min="0" data-d="budget" value="${esc(D.budget)}"></label>
<label class="f"><span>${tr('Валюта')}</span><select id="o-cur" data-d="cur">${CURS.map(x => `<option ${x === D.cur ? 'selected' : ''}>${x}</option>`).join('')}</select></label></div>
<div class="f"><span class="lbl">${tr('Что обычно уже есть дома')}</span><div class="chips">${STAPLES.map(k => `<button class="chip" data-a="dArr" data-k="staples" data-v="${k}" aria-pressed="${D.staples.includes(k)}">${esc(PM[k].n)}</button>`).join('')}</div></div>`;
  return `<div class="wrap onb">${dots}${body}<div class="onb-nav">${s ? `<button class="btn" data-a="onbBack">${tr('Назад')}</button>` : '<span></span>'}<button class="btn pri" data-a="onbNext">${s === 4 ? tr('Готово') : tr('Далее')}</button></div></div>`;
};

/* ---------- рендер ---------- */
/* Выбор языка в шапке главной: кнопка с кодом языка и меню из трёх языков */
function langSel() {
  const lbl = tr('Язык интерфейса');
  return `<button class="langbtn" data-a="langMenu" aria-haspopup="menu" aria-expanded="false" aria-label="${lbl}: ${I18N.ru.langs[LANG]}" title="${lbl}">${ICON.globe}<span>${LANG.toUpperCase()}</span>${ICON.chev}</button>
<div class="langmenu" role="menu" aria-label="${lbl}">${LANGS.map(k => `<button role="menuitemradio" aria-checked="${k === LANG}" data-a="uiLang" data-v="${k}" lang="${k}">${I18N.ru.langs[k]}<small>${k.toUpperCase()}</small></button>`).join('')}</div>`;
}
function langMenu(open) {
  const w = $('#lang'); if (!w || !w.firstElementChild) return;
  w.classList.toggle('open', open); w.querySelector('.langbtn').setAttribute('aria-expanded', open);
  if (open) w.querySelector('[aria-checked=true]')?.focus();
}
let themed = false;
function applyTheme() {
  const t = S.settings.theme, el = document.documentElement;
  if (t === 'light' || t === 'dark') { el.dataset.theme = t; themed = true; }
  else if (themed) { if (VT) el.dataset.theme = VT; else delete el.dataset.theme; themed = false; }
}
function render() {
  if (S.settings.lang && S.settings.lang !== LANG) applyLang(S.settings.lang);
  dirty(); applyTheme();
  const v = $('#view'), a = document.activeElement, fid = a && v.contains(a) ? a.id : null;
  const fval = fid && 'value' in a ? a.value : null, sel = fid && typeof a.selectionStart === 'number' ? [a.selectionStart, a.selectionEnd] : null;
  let r = S.profile ? (location.hash.slice(1) || 'home') : 'onb';
  if (!V[r] || (r === 'onb' && S.profile)) r = 'home';
  if (!S.profile && !U.draft) U.draft = newDraft();
  try { v.innerHTML = V[r](); } catch (e) { console.error(e); v.innerHTML = `<div class="wrap"><p class="note">${tr('Ошибка отображения: {0}', esc(e.message))}</p></div>`; }
  $$('#tabs a').forEach(x => x.setAttribute('aria-current', x.getAttribute('href') === '#' + r ? 'page' : 'false'));
  $('#tabs').hidden = r === 'onb'; syncLabel();
  const ls = $('#lang'); if (ls) { ls.classList.remove('open'); ls.innerHTML = r === 'home' ? langSel() : ''; }
  if (fid) { const el = document.getElementById(fid); if (el) { if (fval != null && el.type !== 'checkbox' && el.type !== 'file') el.value = fval; el.focus(); if (sel) try { el.setSelectionRange(...sel); } catch {} } }
}

/* ---------- действия ---------- */
const A = {};
A.close = () => { if (U.busy) U.busy.ctl.abort(); closeSheet(); };
A.undo = () => { const s = U.undo.pop(); if (!s) return; S.plan = s.plan; S.est = s.est; S.profile.budget = s.budget; S.pantry = s.pantry; save('plan', 'state'); render(); toast(tr('Изменение отменено')); };
A.genSheet = () => AI ? genSheet() : toast(tr('ИИ недоступен в этом окне'));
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
  if (!AI) return toast(tr('ИИ недоступен в этом окне'));
  const { r } = slotR(+d.d, d.t);
  sheet(`<h2 tabindex="-1">${tr('Заменить: {0}, {1}', esc(DAYS[+d.d]), esc(MT[d.t].toLowerCase()))}</h2>${r ? `<p class="mut">${tr('Сейчас: {0}', esc(r.t))} · ≈ ${money(rCost(r).c)}</p>` : ''}
<div class="chips" style="margin:0 0 14px">${['Дешевле', 'Быстрее в готовке', 'Сытнее', 'Другое блюдо', 'Из того, что есть дома'].map(s => `<button class="chip" data-a="repGo" data-d="${d.d}" data-t="${d.t}" data-w="${esc(tr(s))}">${tr(s)}</button>`).join('')}</div>
<form class="ask" data-form="repFree" data-d="${d.d}" data-t="${d.t}"><input id="rep-text" placeholder="${tr('Своё пожелание: например, с курицей и рисом')}" aria-label="${tr('Пожелание к замене')}"><button class="btn pri">${tr('Подобрать')}</button></form>`);
};
A.repGo = d => { closeSheet(); replaceSlot(+d.d, d.t, d.w.toLowerCase()); };
A.pickOpt = d => {
  const o = U.opts?.[+d.i]; if (!o) return; const c = U.optCtx;
  let dd = c.d, tt = c.t;
  if (c.free) { const ds = $('#o-day'), ms = $('#o-meal'); dd = ds ? +ds.value : U.day; tt = ms ? ms.value : (S.plan?.meals || S.profile.meals)[0]; }
  closeSheet(); putInPlan(o.r, dd, tt); toast(`${tr('«{0}»', o.r.t)} — ${lcDay(DAYS[dd])}, ${MT[tt].toLowerCase()}`, true);
};
A.optRecipe = d => { const o = U.opts?.[+d.i]; if (o) openRecipe(o.r, { opt: +d.i }); };
A.backOpts = () => showOptions();
A.favOpt = (d, el) => { const o = U.opts?.[+d.i]; if (!o) return; addFav(o.r); el.textContent = tr('В избранном'); el.disabled = true; };
function addFav(r) { if (isFav(r)) return; const f = { id: uid(), r: clone(r), d: today() }; S.favs.unshift(f); writeDoc('f_' + f.id, f); }
A.fav = (d, el) => {
  const { r } = slotR(+d.d, d.t); if (!r) return;
  const f = S.favs.find(x => x.r.t.toLowerCase() === r.t.toLowerCase());
  if (f) { S.favs = S.favs.filter(x => x !== f); delDoc('f_' + f.id); toast(tr('Убрано из избранного')); } else { addFav(r); toast(tr('Добавлено в избранное')); }
  if (!$('#sheet').hidden) { el.setAttribute('aria-pressed', !f); el.lastChild.textContent = f ? tr('В избранное') : tr('В избранном'); }
  render();
};
A.favOpen = d => { const f = S.favs.find(x => x.id === d.id); if (f) openRecipe(f.r, { fav: f.id }, () => writeDoc('f_' + f.id, f)); };
A.favToPlan = d => { const f = S.favs.find(x => x.id === d.id); if (!f) return; const dd = +$('#f-day').value, tt = $('#f-meal').value; closeSheet(); putInPlan(f.r, dd, tt); toast(tr('«{0}» добавлено в план', f.r.t), true); };
A.favDel = d => { S.favs = S.favs.filter(x => x.id !== d.id); delDoc('f_' + d.id); closeSheet(); render(); };
A.swap = async d => {
  const r = S.plan.days[+d.d].m[d.t]?.r, x = r?.ing[+d.i]; if (!x) return;
  const cost = toBase(PM[x.i], x.q, x.u) * bestUp(ik(x)).up; let res;
  try {
    res = await ask(`В рецепте «${r.t}» (${r.serv} порц.) замени ингредиент «${ingName(x)}» (${fqi(x)}, ≈ ${Math.round(cost)} ${cur()}) на более дешёвый аналог, чтобы блюдо осталось вкусным.
Остальные ингредиенты: ${r.ing.filter(y => y !== x).map(ingName).join(', ')}.
${ctxProfile()}
Ответь ТОЛЬКО JSON: {"to":{"i":"id из каталога","q":300,"u":"g"},"why":"кратко","price":цена нового продукта за 1 кг/л/шт, если у него нет подтверждённой цены}. Если продукта нет в каталоге — {"n":"название","q":…,"u":…,"p":цена,"a":[теги аллергенов]}.
${ctxTail()}`, { title: tr('Ищу дешёвую замену'), sub: tr('{0} в блюде «{1}»', ingName(x), r.t), tier: 'quick' });
  } catch { return; }
  unbusy();
  const nr = normR({ t: r.t, ing: [res?.to] }); const nx = nr?.ing[0];
  if (!nx) return toast(tr('Замену подобрать не удалось'));
  if (nx.i && +res.price > 0 && !bestUp(nx.i).ok) S.est[nx.i] = { v: +res.price, d: today() };
  if (!nx.i && nx.p > 0) S.est[ik(nx)] = { v: nx.p, d: today() };
  const bad = check({ t: '', ing: [nx] });
  if (bad.length) return toast(tr('Предложенная замена нарушает ограничения: {0}', bad[0]));
  const nc = toBase(PM[nx.i], nx.q, nx.u) * bestUp(ik(nx)).up;
  U.pending = { d: +d.d, t: d.t, i: +d.i, nx };
  sheet(`<h2 tabindex="-1">${tr('Замена ингредиента')}</h2><p><b>${esc(ingName(x))}</b>, ${fqi(x)} → <b>${esc(ingName(nx))}</b>, ${fqi(nx)}</p>
<p class="cost">${nc < cost ? `<span class="badge b-ok">${tr('экономия ≈ {0}', money(cost - nc))}</span>` : `<span class="badge b-promo">${tr('не дешевле: +{0}', money(nc - cost))}</span>`}</p>
${res.why ? `<p class="mut">${esc(res.why)}</p>` : ''}<div class="acts"><button class="btn pri" data-a="swapApply">${tr('Заменить')}</button><button class="btn" data-a="recipe" data-d="${d.d}" data-t="${d.t}">${tr('Отмена')}</button></div>`);
};
A.swapApply = () => {
  const p = U.pending; if (!p) return; const r = S.plan.days[p.d].m[p.t]?.r; if (!r) return;
  snap(); r.ing[p.i] = p.nx; r.steps = null; r.tip = ''; fixPh(r); U.pending = null; save('plan'); render();
  openRecipe(r, { d: p.d, t: p.t }, () => save('plan')); toast(tr('Ингредиент заменён, рецепт пересчитан'), true);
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
<p class="mut">${tr('Нужно на неделю: {0}', fq(it.need, it.u))}${it.have ? ' · ' + tr('дома {0}', fq(it.have, it.u)) : ''} · ${tr('купить: {0}', itemQty(it, pk))}</p>
<p class="lbl">${tr('Используется в блюдах')}</p><ul class="sm" style="margin:0 0 14px">${[...new Set(it.uses)].map(u => `<li>${esc(u)}</li>`).join('')}</ul>
<p class="lbl">${tr('Цены в ваших магазинах')}</p>
${offs.length ? `<div class="scroll"><table><thead><tr><th>${tr('Магазин')}</th><th>${tr('За {0}', UN[it.u])}</th><th>${tr('Итого')}</th><th>${tr('Обновлено')}</th></tr></thead><tbody>${offs.map(o => `<tr><td>${esc(o.s)}${o.promo ? ` <span class="badge b-promo">${tr('акция')}</span>` : ''}${o.expired ? ` <span class="badge b-old">${tr('акция истекла')}</span>` : ''}</td><td>${money2(o.up)}</td><td><b>${money(o.cost)}</b></td><td>${fmtD(o.e.date)} · ${esc(srcName(o.e))}</td></tr>`).join('')}</tbody></table></div>` : `<p class="sm mut">${tr('Подтверждённых цен пока нет.')}</p>`}
${S.est[it.k] ? `<p class="sm"><span class="badge b-est">${tr('оценка ИИ')}</span> ${tr('{0} за {1} · от {2} · не подтверждена магазином', money2(S.est[it.k].v), UN[it.u], fmtD(S.est[it.k].d))}</p>` : ''}
${it.buy > 0 ? `<form class="card" data-form="paid" data-k="${esc(it.k)}" style="margin-top:14px"><label class="f"><span>${tr('Сколько заплатили фактически, {0}', cur())}</span><input id="paid-v" type="number" inputmode="decimal" step="any" min="0" value="${S.paid[it.k] ?? ''}"></label>
<div class="grid2"><label class="f"><span>${tr('Магазин')}</span><select id="paid-s">${[...new Set([...S.stores, ...S.customStores])].map(s => `<option ${s === pk?.s ? 'selected' : ''}>${esc(s)}</option>`).join('')}</select></label>
<label class="f"><span>${tr('Купили, {0}', UN[it.u])}</span><input id="paid-q" type="number" inputmode="decimal" step="any" min="0" value="${+(pk?.packs ? pk.packs * pk.size : it.buy).toFixed(3)}"></label></div>
<label class="inl"><input type="checkbox" id="paid-save" checked> ${tr('Сохранить как цену магазина (из чека)')}</label><button class="btn g" style="margin-top:8px">${tr('Отметить купленным')}</button></form>` : ''}
<div class="acts" style="margin-top:14px"><button class="btn" data-a="addPrice" data-k="${esc(it.k)}">${tr('Добавить цену')}</button><button class="btn" data-a="haveHome" data-k="${esc(it.k)}">${tr('Это уже есть дома')}</button></div>`);
};
A.haveHome = d => {
  const it = calc().L.find(x => x.k === d.k); if (!it) return;
  snap(); S.pantry[it.k] = { k: it.k, n: it.n, q: null, u: it.u }; save('state'); closeSheet(); render(); toast(tr('«{0}» отмечено как есть дома', it.n), true);
};
A.panDel = d => { snap(); delete S.pantry[d.k]; save('state'); render(); };
A.panQuick = d => { S.pantry[d.k] = { k: d.k, n: PM[d.k].n, q: null, u: PM[d.k].u }; save('state'); render(); };
A.tStore = d => { const i = S.stores.indexOf(d.s); if (i >= 0) S.stores.splice(i, 1); else S.stores.push(d.s); save('state'); render(); };
A.entry = d => {
  const [k, s] = d.k != null ? [d.k, d.s] : String(d.id || '').split('|');
  const e = pe(k, s); if (!e) return; const u = entryUnit(e), own = S.prices[k + '|' + s], un = UN[unitOf(k)];
  const src = e.cat ? `${tr('каталог магазина')} · ${e.url ? `<a href="${esc(e.url)}" target="_blank" rel="noopener noreferrer">${esc(tr(e.src))}</a>` : esc(tr(e.src))}` : esc(srcName(e));
  sheet(`<h2 tabindex="-1">${esc(nameOfKey(k))}</h2><p class="mut">${esc(s)}${e.pname ? ' · ' + esc(e.pname) : ''}</p>
<p class="cost">${tr('{0} за {1} {2}', money2(e.price), num(e.size, 3), un)} · ${money2(u.up)}/${un}${e.promo ? ` <span class="badge ${u.expired ? 'b-old' : 'b-promo'}">${u.expired ? tr('акция истекла') : tr('акция')}${e.until ? ' ' + tr('до {0}', fmtD(e.until)) : ''}</span>` : ''}</p>
<p class="sm mut">${tr('Обновлено {0}', fmtD(e.date, { day: 'numeric', month: 'long', year: 'numeric' }))} · ${tr('источник: {0}', src)}${e.reg ? ' · ' + tr('без скидки {0}', money2(e.reg)) : ''}${e.soon ? ' · ' + tr('с {0} акция {1}', fmtD(e.soon.from), money2(e.soon.price)) : ''}</p>
${e.cat ? `<p class="sm mut">${tr('Цены каталога обновляются автоматически два раза в неделю. Если в магазине цена другая — добавьте свою: она заменит каталожную, пока каталог не обновится.')}</p>` : ''}
${!e.cat && e.hist?.length ? `<p class="lbl">${tr('История цены')}</p><ul class="sm">${e.hist.map(h => `<li>${fmtD(h.date)}: ${money2(h.price / h.size)}/${un}</li>`).join('')}</ul>` : ''}
<div class="acts" style="margin-top:14px"><button class="btn" data-a="addPrice" data-k="${esc(k)}" data-s="${esc(s)}">${e.cat ? tr('Добавить свою цену') : tr('Обновить цену')}</button>${own ? `<button class="btn" data-a="entryDel" data-id="${esc(k + '|' + s)}">${e.cat ? tr('Удалить мою старую цену') : tr('Удалить')}</button>` : ''}</div>`);
};
A.entryDel = d => { delete S.prices[d.id]; save('prices'); closeSheet(); render(); };
function reviewSheet(title, keep) {
  const R = U.rev, stores = [...new Set([...S.stores, ...S.customStores, ...(R.store ? [R.store] : [])])];
  sheet(`<h2 tabindex="-1">${esc(title)}</h2>
<div class="grid2"><label class="f"><span>${tr('Магазин')}</span><select id="rv-store" data-rv="store"><option value="">${tr('— выберите —')}</option>${stores.map(s => `<option ${s === R.store ? 'selected' : ''}>${esc(s)}</option>`).join('')}</select></label>
<label class="f"><span>${tr('Дата цен')}</span><input id="rv-date" type="date" data-rv="date" value="${esc(R.date)}"></label></div>
${R.items.length ? '' : `<p class="mut">${tr('Товары с ценами не найдены.')}</p>`}
${R.items.map((x, i) => `<div class="rv"><label class="inl wide2"><input type="checkbox" data-rv="${i}.on" ${x.on ? 'checked' : ''}> ${esc(x.name || PM[x.i]?.n || tr('Товар'))}</label>
<label class="wide2">${tr('Товар в справочнике')}<select data-rv="${i}.i">${prodOpts(x.i, true)}</select></label>
${x.i ? '' : `<label class="wide2">${tr('Название своего товара')}<input data-rv="${i}.name" value="${esc(x.name)}"></label>`}
<label>${tr('Цена, {0}', cur())}<input type="number" inputmode="decimal" step="any" min="0" data-rv="${i}.price" value="${esc(x.price)}"></label>
<label>${tr('Количество, {0}', UN[PM[x.i]?.u || x.u || 'kg'])}<input type="number" inputmode="decimal" step="any" min="0" data-rv="${i}.size" value="${esc(x.size)}"></label>
${x.i ? '' : `<label>${tr('Единица')}<select data-rv="${i}.u">${['kg', 'l', 'pcs'].map(u => `<option value="${u}" ${u === (x.u || 'kg') ? 'selected' : ''}>${UN[u]}</option>`).join('')}</select></label>`}
<label class="inl"><input type="checkbox" data-rv="${i}.promo" ${x.promo ? 'checked' : ''}> ${tr('Акция')}</label>
${x.promo ? `<label>${tr('Цена без скидки')}<input type="number" inputmode="decimal" step="any" min="0" data-rv="${i}.reg" value="${esc(x.reg ?? '')}"></label><label>${tr('Акция до')}<input type="date" data-rv="${i}.until" value="${esc(x.until ?? '')}"></label>` : ''}</div>`).join('')}
<div class="acts"><button class="btn pri" data-a="saveRev">${tr('Сохранить цены')}</button>${R.manual ? `<button class="btn" data-a="revAdd">${tr('Ещё товар')}</button>` : ''}</div>`, null, keep);
}
A.addPrice = d => {
  const k = d.k || '', p = PM[k];
  U.rev = { store: d.s || S.stores[0] || '', date: today(), src: 'вручную', manual: true,
    items: [{ on: true, i: p ? k : '', name: p ? '' : (k ? nameOfKey(k) : ''), price: '', size: p ? (p.l ? 1 : p.pk) : 1, u: p?.u || 'kg', promo: false }] };
  reviewSheet(tr('Добавить цену'));
};
A.revAdd = () => { U.rev.items.push({ on: true, i: '', name: '', price: '', size: 1, u: 'kg', promo: false }); reviewSheet(tr('Добавить цену'), true); };
A.saveRev = () => {
  const R = U.rev; if (!R) return;
  const store = ($('#rv-store')?.value || '').trim(); if (!store) return toast(tr('Выберите магазин'));
  let n = 0;
  for (const x of R.items) {
    if (!x.on || !(+x.price > 0)) continue;
    const k = x.i && PM[x.i] ? x.i : x.name ? 'n:' + x.name.toLowerCase().trim() : null; if (!k) continue;
    upsertPrice({ k, n: PM[k] ? null : x.name.trim(), u: PM[k] ? PM[k].u : (x.u || 'kg'), s: store, price: +x.price, size: +x.size || 1, promo: x.promo, reg: +x.reg || null, until: isDate(x.until) ? x.until : null, date: isDate(R.date) ? R.date : today(), src: R.src });
    n++;
  }
  if (!S.stores.includes(store)) { S.stores.push(store); if (!C().stores.includes(store) && !S.customStores.includes(store)) S.customStores.push(store); save('state'); }
  save('prices'); U.rev = null; closeSheet(); render(); toast(n ? tr('Сохранено цен: {0}', n) : tr('Нечего сохранять: укажите цены'));
};
/* Уведомления хранятся данными, а текст собирается при показе — на текущем языке интерфейса */
function pushAlert(a) { S.alerts.unshift({ id: uid(), d: today(), c: cur(), ...a }); S.alerts = S.alerts.slice(0, 30); }
function alertText(a) {
  if (!a.type || (a.p == null && a.text)) return a.text || '';
  const nm = PM[a.k]?.n || a.n || nameOfKey(a.k), c = a.c || cur();
  if (a.type === 'promo') return tr('Акция: {0} в {1} — {2}', nm, a.s, `${num(a.p, 2)} ${c}`) + (a.reg ? ' ' + tr('вместо {0}', num(a.reg, 2)) : '') + (a.until ? ', ' + tr('до {0}', fmtD(a.until)) : '');
  return tr(a.type === 'down' ? 'Подешевело: {0} в {1} — {2} → {3} {4}/{5}' : 'Подорожало: {0} в {1} — {2} → {3} {4}/{5}', nm, a.s, num(a.a, 2), num(a.p, 2), c, UN[a.u] || '');
}
function upsertPrice(x) {
  const id = x.k + '|' + x.s, old = S.prices[id];
  const e = { k: x.k, n: x.n || null, u: x.u, s: x.s, price: +x.price, size: +x.size || 1, promo: !!x.promo, reg: x.reg ? +x.reg : null, until: x.until || null, date: x.date || today(), src: x.src || 'вручную',
    hist: old ? [{ price: old.price, size: old.size, date: old.date }, ...(old.hist || [])].slice(0, 5) : [] };
  S.prices[id] = e;
  const n = PM[x.k] ? null : (x.n || x.k);
  if (old) { const a = old.price / old.size, b = e.price / e.size; if (a > 0 && Math.abs(b - a) / a >= 0.03) pushAlert({ type: b < a ? 'down' : 'up', k: x.k, n, s: x.s, a, p: b, u: x.u }); }
  if (e.promo && !(e.until && e.until < today()) && (!old || !old.promo || old.price !== e.price)) pushAlert({ type: 'promo', k: x.k, n, s: x.s, p: e.price, reg: e.reg, until: e.until });
}
function matchProd(name) {
  const s = fold(name); if (PM[s]) return s;
  let best = null, bl = 0;
  for (const p of P) for (const w of fold(p.nm).split(/[\s,()/.%]+/)) {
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
${text ? '\nТекст:\n' + text.slice(0, 30000) : ''}`, { title: tr('Читаю цены'), sub: src === 'фото' ? tr('Claude распознаёт фото') : tr('Claude разбирает текст'), images: files, len: 1500 });
  } catch { return; }
  const known = [...S.stores, ...S.customStores, ...C().stores];
  const st = res?.store ? known.find(s => String(res.store).toLowerCase().includes(s.toLowerCase())) || String(res.store).slice(0, 40) : '';
  U.rev = { store: st, date: isDate(res?.date) && res.date <= today() ? res.date : today(), src: src === 'фото' ? 'фото/чек' : 'текст с сайта',
    items: (Array.isArray(res?.items) ? res.items : []).filter(x => x && +x.price > 0).slice(0, 80).map(x => ({ on: true, i: PM[x.i] ? x.i : '', name: String(x.name || '').slice(0, 80), price: +x.price, size: +x.size || 1, u: PM[x.i]?.u || 'kg', promo: !!x.promo, reg: +x.reg || null, until: isDate(x.until) ? x.until : null })) };
  unbusy(); reviewSheet(tr('Проверьте цены'));
}
A.photo = async (d, el) => {
  const fs = [...(el.files || [])].slice(0, AIimg?.maxCount || 1); el.value = '';
  if (fs.length) parseImport('фото', '', fs);
};
A.textImport = () => sheet(`<h2 tabindex="-1">${tr('Текст с сайта или из листовки')}</h2><p class="sm mut">${tr('Скопируйте на сайте магазина список товаров с ценами (или текст акционной листовки) и вставьте сюда.')}</p>
<form data-form="textImp"><label class="f"><span>${tr('Текст')}</span><textarea id="ti-text" rows="8" autofocus></textarea></label><button class="btn pri">${tr('Распознать цены')}</button></form>`);
A.csvImport = () => sheet(`<h2 tabindex="-1">${tr('Импорт прайс-листа CSV')}</h2>
<p class="sm mut">${tr('Столбцы через точку с запятой: магазин; товар; цена; количество; акция (да/нет); цена без скидки; акция до (ГГГГ-ММ-ДД). Первая строка может быть заголовком.')}</p>
<pre class="card sm" style="white-space:pre-wrap">${esc(tr('магазин;товар;цена;количество;акция;цена_без_скидки;до\nLinella;Молоко 2,5% 1 л;17.90;1;нет;;\nKaufland;Рис 1 кг;24.50;1;да;29.90;2026-12-20'))}</pre>
<p class="sm mut">${tr('Пример формата, не реальные цены.')}</p>
<form data-form="csvImp"><label class="f"><span>${tr('Файл')}</span><input id="csv-file" type="file" accept=".csv,text/csv,text/plain"></label><label class="f"><span>${tr('Или вставьте строки')}</span><textarea id="csv-text" rows="5"></textarea></label><button class="btn pri">${tr('Загрузить')}</button></form>`);
function parseCSV(text) {
  const lines = text.split(/\r?\n/).map(l => l.trim()).filter(Boolean); if (!lines.length) return [];
  const sep = (lines[0].match(/;/g) || []).length >= (lines[0].match(/,/g) || []).length ? ';' : ',';
  const rows = lines.map(l => l.split(sep).map(c => c.trim().replace(/^"|"$/g, '')));
  const head = rows[0].map(h => h.toLowerCase()), hasHead = head.some(h => /магаз|товар|цена|magazin|produs|pret|preț|store|shop|product|price/.test(h));
  const f = re => head.findIndex(h => re.test(h));
  const m = hasHead ? { s: f(/магаз|magazin|store|shop/), n: f(/товар|produs|product|назв|denumir|name/), p: f(/^цена$|^pre[tț]$|^price$|цена(?!_без)|^pre[tț](?!_)/), q: f(/кол|cantit|size|qty|вес|greut/), pr: f(/акци|promo/), r: f(/без|f[aă]r[aă]|reg/), u: f(/^до$|p[aâ]n[aă]|until/) } : { s: 0, n: 1, p: 2, q: 3, pr: 4, r: 5, u: 6 };
  const nf = v => parseFloat(String(v || '').replace(',', '.').replace(/[^\d.]/g, ''));
  return rows.slice(hasHead ? 1 : 0).map(r => ({ store: r[m.s] || '', name: r[m.n] || '', price: nf(r[m.p]), size: nf(r[m.q]) || 1, promo: /^(1|да|yes|true|акция|da|promo|promo[tț]ie)$/i.test(r[m.pr] || ''), reg: nf(r[m.r]) || null, until: isDate(r[m.u]) ? r[m.u] : null }))
    .filter(x => x.name && x.price > 0);
}
function csvToRev(rows) {
  const stores = [...new Set(rows.map(r => r.store).filter(Boolean))], first = stores[0] || S.stores[0] || '';
  const mine = rows.filter(r => !r.store || r.store === stores[0]).slice(0, 150);
  U.rev = { store: first, date: today(), src: 'CSV', items: mine.map(x => { const i = matchProd(x.name) || ''; return { on: true, i, name: x.name, price: x.price, size: x.size, u: PM[i]?.u || 'kg', promo: x.promo, reg: x.reg, until: x.until }; }) };
  reviewSheet(stores.length > 1 ? tr('Проверьте цены: {0} (строки других магазинов загрузите отдельным файлом)', first) : tr('Проверьте цены'));
}
A.copyList = async () => {
  const { L, R } = calc(), by = {};
  for (const it of L.filter(x => x.buy > 0)) { const s = R.pick[it.k]?.s || tr('Без цены'); (by[s] = by[s] || []).push(`${S.checks[it.k] ? '✓' : '☐'} ${it.n} — ${itemQty(it, R.pick[it.k])}${R.pick[it.k]?.cost ? ' — ' + money(R.pick[it.k].cost) : ''}`); }
  const txt = tr('Список покупок ({0} – {1}), итого ≈ {2}', fmtD(S.plan.start), fmtD(addDays(S.plan.start, 6)), money(R.total)) + '\n\n' + Object.entries(by).map(([s, a]) => s + ':\n' + a.join('\n')).join('\n\n');
  try { await navigator.clipboard.writeText(txt); toast(tr('Список скопирован')); } catch { sheet(`<h2 tabindex="-1">${tr('Список покупок')}</h2><p class="sm mut">${tr('Выделите и скопируйте текст:')}</p><textarea rows="14" readonly>${esc(txt)}</textarea>`); }
};
A.csvList = async () => {
  const { L, R } = calc(), q = v => `"${String(v).replace(/"/g, '""')}"`;
  const rows = [['Товар', 'Купить', 'Магазин', 'Цена', 'Источник цены', 'Куплено'].map(h => q(tr(h))).join(';'), ...L.filter(x => x.buy > 0).map(it => { const pk = R.pick[it.k]; return [it.n, itemQty(it, pk), pk?.s || '', Math.round(pk?.cost || 0), pk?.est ? tr('оценка ИИ') : pk?.e ? `${srcName(pk.e)}, ${pk.e.date}` : '', S.checks[it.k] ? tr('да') : ''].map(q).join(';'); })];
  try { await DL.save({ filename: `economly-${S.plan.start}.csv`, data: '\ufeff' + rows.join('\n') }); } catch (e) { if (e?.code !== 'cancelled') toast(tr('Не удалось скачать файл')); }
};
A.finishWeek = () => {
  const { L, R } = calc(), sp = spent(L, R), n = L.filter(it => it.buy > 0 && S.checks[it.k]).length;
  sheet(`<h2 tabindex="-1">${tr('Завершить неделю?')}</h2><p>${tr('В историю попадут меню и покупки: отмечено {0} из {1}, потрачено {2} из {3}.', n, L.filter(it => it.buy > 0).length, money(sp), money(S.profile.budget))}</p>
<p class="sm mut">${tr('Потом можно составить новое меню или повторить эту неделю.')}</p><div class="acts"><button class="btn g" data-a="finishGo">${tr('Завершить')}</button><button class="btn" data-a="close">${tr('Отмена')}</button></div>`);
};
A.finishGo = () => {
  const { L, R } = calc(), pl = S.plan, sp = spent(L, R);
  const h = { id: uid(), start: pl.start, end: addDays(pl.start, 6), budget: +S.profile.budget, cur: cur(), planned: Math.round(R.total), spent: Math.round(sp),
    bought: L.filter(it => it.buy > 0 && S.checks[it.k]).length, plan: clone(pl),
    list: L.filter(it => it.buy > 0).map(it => ({ n: it.n, q: itemQty(it, R.pick[it.k]), cost: Math.round(S.paid[it.k] ?? R.pick[it.k]?.cost ?? 0), s: R.pick[it.k]?.s || '', ok: !!S.checks[it.k] })) };
  S.hist.unshift(h); writeDoc('h_' + h.id, h);
  S.plan = null; S.checks = {}; S.paid = {}; U.undo = []; save('plan'); closeSheet(); location.hash = '#home'; render(); toast(tr('Неделя сохранена в истории'));
};
A.repeat = d => {
  const h = S.hist.find(x => x.id === d.id); if (!h?.plan) return;
  closeSheet(); if (S.plan) snap();
  S.plan = clone(h.plan); S.plan.id = uid(); S.plan.start = monday(); S.plan.created = today(); S.checks = {}; S.paid = {}; U.day = dayIdx();
  save('plan'); location.hash = '#plan'; render(); toast(tr('Меню прошлой недели повторено'), U.undo.length > 0);
};
A.hView = d => {
  const h = S.hist.find(x => x.id === d.id); if (!h) return;
  sheet(`<h2 tabindex="-1">${fmtD(h.start)} – ${fmtD(h.end)}</h2><p class="mut">${tr('Бюджет {0} · план {1} · потрачено {2}', moneyC(h.budget, h.cur), moneyC(h.planned, h.cur), moneyC(h.spent, h.cur))}</p>
<p class="lbl">${tr('Меню')}</p><ul class="sm">${h.plan.days.map((dd, i) => `<li><b>${DS[i]}:</b> ${h.plan.meals.map(m => dd.m[m]?.r?.t ? esc(dd.m[m].r.t) : dd.m[m]?.same ? tr('остатки') : '—').join(' · ')}</li>`).join('')}</ul>
<p class="lbl" style="margin-top:12px">${tr('Покупки')}</p><ul class="sm">${(h.list || []).map(x => `<li>${x.ok ? '✓' : '☐'} ${esc(x.n)} — ${esc(x.q)} — ${moneyC(x.cost, h.cur)}${x.s ? ' · ' + esc(x.s) : ''}</li>`).join('')}</ul>
<div class="acts" style="margin-top:14px"><button class="btn pri" data-a="repeat" data-id="${esc(h.id)}">${tr('Повторить эту неделю')}</button><button class="btn" data-a="hDel" data-id="${esc(h.id)}">${tr('Удалить из истории')}</button></div>`);
};
A.hDel = d => { S.hist = S.hist.filter(x => x.id !== d.id); delDoc('h_' + d.id); closeSheet(); render(); };
A.pPers = d => { S.profile.persons = Math.max(1, Math.min(12, S.profile.persons + +d.v)); save('state'); render(); };
A.pMeal = d => { const m = S.profile.meals, i = m.indexOf(d.m); if (i >= 0 && m.length > 1) m.splice(i, 1); else if (i < 0) m.push(d.m); S.profile.meals = MEALK.filter(x => m.includes(x)); save('state'); render(); };
A.pDiet = d => { S.profile.diet = d.v; save('state'); render(); };
A.pAlg = d => { const a = S.profile.alg, i = a.indexOf(d.v); if (i >= 0) a.splice(i, 1); else a.push(d.v); save('state'); render(); if (i < 0 && S.plan) flagPlan(); };
A.pBudget = d => { S.profile.budget = +d.v; save('state'); render(); };
function flagPlan() { let n = 0; forEachMeal((d, t, s) => { if (s.r && check(s.r).length) n++; }); if (n) toast(tr('Блюд в текущем меню, которые нарушают новые ограничения: {0}. Замените их или составьте меню заново', n)); }
A.exportData = async () => {
  const txt = JSON.stringify({ app: 'Economly', exported: today(), ...DOCS.state(), ...DOCS.plan(), ...DOCS.prices(), hist: S.hist, favs: S.favs }, null, 1);
  try { await navigator.clipboard.writeText(txt); toast(tr('Данные скопированы в буфер обмена')); } catch { sheet(`<h2 tabindex="-1">${tr('Ваши данные')}</h2><textarea rows="14" readonly>${esc(txt)}</textarea>`); }
};
A.resetAsk = () => sheet(`<h2 tabindex="-1">${tr('Удалить все данные?')}</h2><p>${tr('Профиль, меню, цены, историю и избранное нельзя будет восстановить.')}</p><div class="acts"><button class="btn pri" data-a="resetGo">${tr('Удалить')}</button><button class="btn" data-a="close">${tr('Отмена')}</button></div>`);
A.resetGo = async () => {
  const ids = ['state', 'plan', 'prices', ...S.hist.map(h => 'h_' + h.id), ...S.favs.map(f => 'f_' + f.id)];
  S = DEF(); U.draft = newDraft(); U.onb = 0; U.undo = []; U.chat = []; try { localStorage.removeItem(LK); } catch {}
  closeSheet(); location.hash = ''; render();
  if (col) for (const id of ids) { try { await col.doc(id).delete(); } catch {} }
};
/* Язык интерфейса. Язык рецептов следует за ним, если пользователь не выбрал другой */
function setUiLang(l) {
  if (!LANGS.includes(l)) return; const old = LANG;
  applyLang(l); S.settings.lang = l; $('#toast').classList.remove('on'); /* подсказка на прежнем языке больше не нужна */
  const p = S.profile, swapCity = o => { const c = COUNTRIES[o.country]; if (c && o.city === trL(old, c.city)) o.city = tr(c.city); };
  if (p) { if (!p.lang || p.lang === old) p.lang = l; swapCity(p); }
  if (U.draft) swapCity(U.draft);
  dirty(); save('state'); render();
}
A.uiLang = (d, el) => setUiLang(d.v || el.value);
A.langMenu = () => langMenu(!$('#lang').classList.contains('open'));
/* онбординг */
A.dPers = d => { U.draft.persons = Math.max(1, Math.min(12, U.draft.persons + +d.v)); render(); };
A.dArr = d => { const a = U.draft[d.k], i = a.indexOf(d.v); if (i >= 0) { if (!(d.k === 'meals' && a.length === 1)) a.splice(i, 1); } else a.push(d.v); if (d.k === 'meals') U.draft.meals = MEALK.filter(x => a.includes(x)); render(); };
A.dDiet = d => { U.draft.diet = d.v; render(); };
A.dBudget = d => { U.draft.budget = +d.v; render(); };
A.onbBack = () => { U.onb = Math.max(0, U.onb - 1); render(); };
A.onbNext = () => {
  const D = U.draft;
  if (U.onb === 3 && !D.stores.length) return toast(tr('Выберите хотя бы один магазин или добавьте свой'));
  if (U.onb < 4) { U.onb++; render(); $('#view').scrollTop = 0; return; }
  if (!(+D.budget > 0)) return toast(tr('Укажите бюджет на неделю'));
  S.profile = { name: D.name.trim(), country: D.country, city: D.city.trim(), cur: D.cur, persons: D.persons, meals: D.meals.slice(), diet: D.diet, alg: D.alg.slice(), dislikes: D.dislikes.trim(), notes: '', budget: +D.budget, lang: LANG };
  S.stores = D.stores.slice(); S.customStores = D.custom.slice();
  for (const k of D.staples) S.pantry[k] = { k, n: PM[k].n, q: null, u: PM[k].u };
  norm(); save('state'); location.hash = '#plan'; render();
};

/* ---------- жалобы на ответы ИИ ----------
   Жалоба уходит в базу приложения (reports/<id пользователя>): её видит только владелец приложения.
   Вне аккаунта жалоба ждёт в браузере и отправляется при следующем подключении. */
const WHYN = { allergen: () => tr('Опасно при аллергии или ограничениях'), unsafe: () => tr('Небезопасное приготовление'), wrong: () => tr('Ошибка в рецепте или количествах'), offensive: () => tr('Неуместный или оскорбительный текст'), other: () => tr('Другое') };
const RLK = 'economly.reports';
const repQueue = () => { try { const a = JSON.parse(localStorage.getItem(RLK) || '[]'); return Array.isArray(a) ? a : []; } catch { return []; } };
async function sendReport(rep) {
  const q = [rep, ...repQueue()].slice(0, 30);
  if (DB && UID) {
    try {
      const ref = DB.doc('reports/' + UID), sn = await ref.get(), old = sn.exists ? (clone(sn.data()).items || []) : [];
      const ids = new Set(q.map(x => x.id));
      await ref.set({ items: [...q, ...old.filter(x => !ids.has(x?.id))].slice(0, 40), updated: today() });
      try { localStorage.removeItem(RLK); } catch {}
      return true;
    } catch {}
  }
  try { localStorage.setItem(RLK, JSON.stringify(q)); } catch {}
  return false;
}
function flushReports() { const q = repQueue(); if (q.length) { try { localStorage.removeItem(RLK); } catch {} const [a, ...b] = q; try { localStorage.setItem(RLK, JSON.stringify(b)); } catch {} sendReport(a); } }
function repHTML() {
  const R = U.rep, hasF = forb().size > 0;
  return `<h2 tabindex="-1">${tr('Пожаловаться на ответ ИИ')}</h2><p class="mut sm" style="margin-top:-6px">${esc(R.title)}</p>
<div class="f"><span class="lbl">${tr('Что не так')}</span><div class="chips" role="radiogroup" aria-label="${tr('Что не так')}">${Object.entries(WHYN).map(([k, n]) => `<button class="chip" role="radio" data-a="repWhy" data-v="${k}" aria-checked="${R.why === k}" aria-pressed="${R.why === k}">${n()}</button>`).join('')}</div></div>
<label class="f"><span>${tr('Подробности (необязательно)')}</span><textarea id="rep-note" rows="3" maxlength="500" placeholder="${tr('Например: в шагах есть орехи, хотя у нас аллергия')}">${esc(R.note)}</textarea></label>
${hasF ? `<label class="inl" style="margin:0 0 10px"><input type="checkbox" id="rep-alg" ${R.alg ? 'checked' : ''}> ${tr('Приложить мои ограничения по питанию, чтобы было понятно, в чём ошибка')}</label>` : ''}
<p class="sm mut">${tr('К жалобе приложится текст этого ответа ИИ. Имя и другие данные профиля не отправляются.')}</p>
<div class="acts"><button class="btn pri" data-a="repSend" ${R.why ? '' : 'disabled'}>${tr('Отправить жалобу')}</button><button class="btn" data-a="repCancel">${tr('Отмена')}</button></div>`;
}
A.report = () => {
  const c = U.cur; if (!c) return;
  U.rep = { kind: 'recipe', title: c.r.t, why: null, note: '', alg: false, r: c.r, ctx: c.ctx, on: c.on, back: () => openRecipe(c.r, c.ctx, c.on) };
  sheet(repHTML());
};
A.reportMsg = d => {
  const m = U.chat[+d.i]; if (!m) return;
  U.rep = { kind: 'chat', title: tr('Ответ ассистента'), why: null, note: '', alg: false, m, back: chatSheet };
  sheet(repHTML());
};
A.repWhy = d => { const R = U.rep; if (!R) return; R.why = d.v; R.note = $('#rep-note')?.value || ''; R.alg = !!$('#rep-alg')?.checked; sheet(repHTML(), null, true); $(`[data-a=repWhy][data-v="${d.v}"]`)?.focus(); };
A.repCancel = () => U.rep?.back ? U.rep.back() : closeSheet();
A.repSend = async () => {
  const R = U.rep; if (!R?.why) return;
  R.note = String($('#rep-note')?.value || '').trim().slice(0, 500); R.alg = !!$('#rep-alg')?.checked;
  const rec = R.kind === 'recipe' ? R.r : null;
  const rep = { id: uid(), at: new Date().toISOString(), kind: R.kind, why: R.why, note: R.note, lang: LANG, rlang: S.profile?.lang || LANG,
    content: rec ? { t: rec.t, serv: rec.serv, ing: rec.ing.map(x => ingName(x) + ' — ' + fqi(x)), steps: rec.steps || [], tip: rec.tip || '' } : { text: String(R.m.show ?? R.m.content).slice(0, 4000) },
    ...(R.alg ? { restrictions: [...forb()] } : {}) };
  const btn = $('[data-a=repSend]'); if (btn) btn.disabled = true;
  const sent = await sendReport(rep);
  if (rec) { rec.flag = R.why; R.on?.(); } else R.m.flag = R.why;
  const msg = sent ? tr('Спасибо! Жалоба отправлена, мы проверим этот ответ.') : tr('Спасибо! Жалоба сохранена и отправится, когда приложение подключится к аккаунту.');
  U.rep = null;
  if (rec && R.ctx?.d != null && AI && ['allergen', 'unsafe', 'offensive'].includes(R.why))
    return sheet(`<h2 tabindex="-1">${tr('Жалоба принята')}</h2><p>${msg}</p><p>${tr('Заменить «{0}» на другое блюдо?', esc(rec.t))}</p>
<div class="acts"><button class="btn pri" data-a="replace" data-d="${R.ctx.d}" data-t="${R.ctx.t}">${tr('Заменить блюдо')}</button><button class="btn" data-a="close">${tr('Не сейчас')}</button></div>`);
  if (R.kind === 'chat') { chatSheet(); toast(msg); return; }
  R.back(); toast(msg);
};

/* ---------- ассистент ---------- */
function chatSheet() {
  sheet(`<h2 tabindex="-1">${tr('Ассистент')}</h2><div class="chat" id="chat">${U.chat.map((m, i) => `<div class="msg ${m.role === 'user' ? 'u' : 'a'}">${esc(m.show ?? m.content)}${m.done ? `<span class="done">${esc(m.done)}</span>` : ''}${m.role === 'assistant' && m.ai ? (m.flag ? `<span class="mflag">${ICON.flag}${tr('Жалоба отправлена')}</span>` : `<button class="mflag" data-a="reportMsg" data-i="${i}" aria-label="${tr('Пожаловаться на этот ответ')}" title="${tr('Пожаловаться на этот ответ')}">${ICON.flag}</button>`) : ''}</div>`).join('')}</div>
<form class="ask" data-form="askChat"><input id="ask-chat" placeholder="${tr('Напишите, что изменить в меню')}" aria-label="${tr('Сообщение ассистенту')}" autofocus><button class="btn g">${tr('Отправить')}</button></form>
<p class="sm mut" style="margin:8px 0 0">${tr('Ответы ИИ могут содержать ошибки. Неуместный или опасный ответ можно отметить флажком.')}</p>`);
  const p = $('.panel'); p.scrollTop = p.scrollHeight;
}
A.chat = () => chatSheet();
A.askChip = d => sendChat(d.q);
async function sendChat(text) {
  text = String(text || '').trim(); if (!text || !AI) return;
  U.chat.push({ role: 'user', content: text });
  const { L, R } = calc(), di = dayIdx();
  const menu = []; forEachMeal((d, t, s) => { if (s.r) menu.push(`${d}-${t}: «${s.r.t}» ≈ ${Math.round(rCost(s.r).c)}`); else if (s.same) menu.push(`${d}-${t}: остатки ${s.same}`); });
  const rules = `Ты — ассистент приложения Economly: планирование питания семьи и покупок. Отвечай кратко и дружелюбно, на языке: ${LRU[LANG]} (на том языке, на котором пишет пользователь, если он пишет на другом).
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
  chatSheet(); const box = $('#chat'); const pend = document.createElement('div'); pend.className = 'msg a'; pend.textContent = tr('Думаю…'); box.append(pend);
  let res;
  try { res = await AI.json(turns, { cache: false, onText: () => { pend.textContent = tr('Пишу ответ…'); } }); }
  catch (e) { const m = aiErr(e); U.chat.push({ role: 'assistant', content: m || tr('Остановлено.') }); if (!$('#sheet').hidden) chatSheet(); return; }
  const done = []; let changed = false, snapped = false;
  const sn = () => { if (!snapped) { snap(); snapped = true; } };
  for (const a of (Array.isArray(res?.actions) ? res.actions : [])) {
    if (a?.prices) mergeEst(a.prices);
    if (a?.replace && S.plan) {
      const d = +a.replace.d, t = a.replace.type, r = normR(a.replace.r);
      if (!(d >= 0 && d < 7) || !S.plan.meals.includes(t) || !r) continue;
      const bad = check(r); if (bad.length) { done.push(tr('Не применено «{0}»: {1}', r.t, bad[0])); continue; }
      const was = slotR(d, t).r; sn(); setSlot(d, t, r); mergeEst(null, [r]); changed = true;
      dirty(); const nc = rCost(r).c, oc = was ? rCost(was).c : 0;
      done.push(`${DS[d]}, ${MT[t].toLowerCase()}: ${tr('«{0}»', r.t)}${was ? ` (${nc < oc ? '−' : '+'}${money(Math.abs(nc - oc))})` : ''}`);
    }
    if (+a?.budget > 0) { sn(); S.profile.budget = +a.budget; changed = true; done.push(tr('Бюджет: {0}', money(a.budget))); }
    if (Array.isArray(a?.pantry)) for (const x of a.pantry) { const p = PM[x?.i]; if (!p) continue; sn(); S.pantry[p.id] = { k: p.id, n: p.n, q: x.q == null ? null : toBase(p, x.q, x.u), u: p.u }; changed = true; done.push(tr('Дома: {0}', p.n)); }
  }
  const reply = String(res?.reply || tr('Готово.')).slice(0, 2000);
  U.chat.push({ role: 'assistant', ai: true, content: JSON.stringify(res).slice(0, 4000), show: reply, done: done.length ? tr('Изменения: {0}', done.join('; ')) : '' });
  if (changed) { save('plan', 'state'); render(); }
  if (!$('#sheet').hidden) chatSheet();
  if (changed) toast(tr('Ассистент изменил меню'), true);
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
    const p = PM[k0]; if (!p && !nm) return toast(tr('Выберите продукт или впишите название'));
    const k = p ? p.id : 'n:' + nm.toLowerCase();
    S.pantry[k] = { k, n: p ? p.n : nm, q: q === '' ? null : toBase(p, +q, u), u: p ? p.u : (u === 'pcs' ? 'pcs' : u === 'ml' ? 'l' : 'kg') };
    save('state'); render(); toast(tr('Добавлено в «Дома есть»'));
  },
  paid: f => {
    const k = f.dataset.k, v = $('#paid-v').value, s = $('#paid-s')?.value, q = +$('#paid-q').value;
    S.checks[k] = 1; if (v !== '') S.paid[k] = +v; else delete S.paid[k];
    if (v !== '' && +v > 0 && s && q > 0 && $('#paid-save').checked) { upsertPrice({ k, n: PM[k] ? null : nameOfKey(k), u: unitOf(k), s, price: +v, size: q, date: today(), src: 'чек' }); save('prices'); }
    save('plan'); closeSheet(); render(); toast(tr('Отмечено как купленное'));
  },
  textImp: () => { const t = $('#ti-text').value.trim(); if (!t) return; parseImport('текст', t); },
  csvImp: async () => {
    const f = $('#csv-file').files?.[0]; let t = $('#csv-text').value;
    if (f) { try { t = await f.text(); } catch { return toast(tr('Не удалось прочитать файл')); } }
    const rows = parseCSV(t || ''); if (!rows.length) return toast(tr('Не нашёл строк с ценами — проверьте формат'));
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
    if (el.dataset.d === 'country') { const c = COUNTRIES[el.value]; U.draft.cur = c.cur; U.draft.city = tr(c.city); U.draft.stores = []; U.draft.budget = c.budgets[1]; render(); }
    if (el.dataset.d === 'cur') render();
    return;
  }
  if (el.dataset.rv != null && U.rev) {
    const [i, k] = el.dataset.rv.split('.');
    if (k == null) { U.rev[i] = el.value; return; }
    const it = U.rev.items[+i]; it[k] = el.type === 'checkbox' ? el.checked : el.value;
    const p = PM[el.value];
    if (k === 'i') { it.u = p?.u || it.u; if (p && !it.name) it.name = p.n; if (p && U.rev.manual) it.size = p.l ? 1 : p.pk; }
    if (k === 'i' || k === 'promo') reviewSheet($('#sheetBody h2')?.textContent || tr('Проверьте цены'), true);
    return;
  }
  if (el.dataset.f) {
    const [o, k] = el.dataset.f.split('.'); let v = el.value;
    if (el.dataset.t === 'num') v = Math.max(0, +v || 0);
    S[o][k] = v;
    if (o === 'profile' && k === 'country') { const c = COUNTRIES[v] || COUNTRIES.OT; S.profile.cur = c.cur; S.profile.city = tr(c.city); }
    if (o === 'profile' && k === 'dislikes' && S.plan) flagPlan();
    save('state'); render();
  }
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && $('#lang')?.classList.contains('open')) { langMenu(false); $('#lang .langbtn')?.focus(); return; }
  if (e.key === 'Escape' && !$('#sheet').hidden) A.close();
});
document.addEventListener('click', e => { if (!e.target.closest('#lang') && $('#lang')?.classList.contains('open')) langMenu(false); }, true);
window.addEventListener('hashchange', () => { $('#view').scrollTop = 0; render(); });

/* ---------- раздел «Управление» (только владелец приложения) ----------
   Фото блюд, общий каталог цен, жалобы на ответы ИИ и настройки интерфейса для всех пользователей.
   Раздел показывается только владельцу артефакта (user.isOwner()); записывать в catalog, photos, config
   и moderation правила базы тоже разрешают только владельцу. Тексты раздела только на русском:
   им пользуется один человек — владелец. */
const ADM = { tab: 'photos', store: null, reps: null, done: {}, repShow: 'new', loading: false, err: null, cfgDraft: null };
const ADM_TABS = [['photos', 'Фото блюд'], ['prices', 'Цены'], ['reports', 'Жалобы'], ['ui', 'Интерфейс']];
const okUrl = s => !s || /^https:\/\/\S+$/.test(s);
const errText = e => e?.code === 'permission_denied' ? 'нет прав на запись' : (e?.message || String(e || 'ошибка'));
const slugId = s => String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '') || 's' + uid();
/* Прочитать свежую версию документа перед записью: копия из кэша могла устареть */
async function freshDoc(path) {
  const sn = await DB.doc(path).get();
  if (sn.metadata?.fromCache) throw new Error('нет связи с базой, попробуйте ещё раз');
  return sn.exists ? clone(sn.data()) : null;
}
async function libWrite(fn) {
  const cur = (await freshDoc('photos/library')) || { items: [] };
  cur.items = fn(Array.isArray(cur.items) ? cur.items : []).slice(0, 500); cur.updated = today();
  await DB.doc('photos/library').set(cur);
  setShared(Object.values(CAT), CATMETA, cur); cacheShared();
}
async function catWrite(store, fn) {
  const id = CATID[store] || slugId(store), cur = (await freshDoc('catalog/' + id)) || { store, country: S.profile?.country || 'MD', method: 'Цены, введённые владельцем приложения', items: {} };
  cur.items = fn(cur.items && typeof cur.items === 'object' ? cur.items : {}); cur.updated = today();
  await DB.doc('catalog/' + id).set(cur);
  CATID[store] = id; CAT[store] = cur; cacheShared();
}
/* Большие фото с телефона уменьшаются до 1600 px по длинной стороне */
async function shrink(f) {
  try {
    const bm = await createImageBitmap(f), k = Math.min(1, 1600 / Math.max(bm.width, bm.height));
    if (k === 1 && f.size < 1.5e6) return f;
    const c = document.createElement('canvas'); c.width = Math.round(bm.width * k); c.height = Math.round(bm.height * k);
    c.getContext('2d').drawImage(bm, 0, 0, c.width, c.height);
    return await new Promise(r => c.toBlob(b => r(b || f), 'image/jpeg', .85));
  } catch { return f; }
}
/* «свёкла, свинина / говядина» → ['beet', ['pork', 'beef']] */
function parseNeed(s) {
  const idx = {}; for (const x of P) { idx[x.ru.toLowerCase()] = x.id; idx[x.n.toLowerCase()] = x.id; idx[x.id] = x.id; }
  /* «свинина» → «Свинина (лопатка, окорок)»: начало названия, если подходит ровно один продукт */
  const pfx = n => { const m = [...new Set(P.filter(x => [x.ru, x.n].some(v => v.toLowerCase().startsWith(n))).map(x => x.id))]; return m.length === 1 ? m[0] : null; };
  const bad = [], need = [];
  /* запятые внутри скобок — часть названия: «Зелень (укроп, петрушка)» */
  for (const part of String(s).split(/,(?![^()]*\))/).map(x => x.trim()).filter(Boolean)) {
    const g = part.split('/').map(x => x.trim().toLowerCase()).filter(Boolean).map(n => idx[n] || pfx(n) || (bad.push(n), null)).filter(Boolean);
    if (g.length) need.push(g.length === 1 ? g[0] : g);
  }
  return { need, bad };
}
const needText = need => (Array.isArray(need) ? need : []).map(g => (Array.isArray(g) ? g : [g]).map(id => PM[id]?.ru || id).join(' / ')).join(', ');

V.admin = () => {
  if (!OWNER) return `<div class="wrap"><h1>Управление</h1><p class="mut">Этот раздел доступен только владельцу приложения.</p><p><a class="btn" href="#home">${tr('Главная')}</a></p></div>`;
  const nNew = ADM.reps ? ADM.reps.filter(r => !ADM.done[r.key]).length : 0;
  const body = { photos: admPhotos, prices: admPrices, reports: admReports, ui: admUI }[ADM.tab] || admPhotos;
  return `<div class="wrap adm"><a class="golink sm" href="#profile">← ${tr('Профиль')}</a>
<h1 style="margin-top:16px">Управление</h1><p class="mut">Раздел видите только вы. Изменения здесь сразу видят все пользователи приложения.</p>
<div class="seg" role="tablist">${ADM_TABS.map(([k, n]) => `<button role="tab" data-a="admTab" data-v="${k}" aria-selected="${ADM.tab === k}" aria-pressed="${ADM.tab === k}">${n}${k === 'reports' && nNew ? ` · ${nNew}` : ''}</button>`).join('')}</div>
${body()}</div>`;
};
A.admTab = d => { ADM.tab = d.v; render(); };

/* фото блюд */
function admPhotos() {
  return `<div class="row" style="margin:0 0 12px"><button class="btn pri" data-a="admPhAdd" ${ASSETS ? '' : 'disabled'}>Добавить фото</button></div>
${ASSETS ? '' : '<p class="note">Загрузка файлов здесь недоступна: откройте приложение на claude.ai под аккаунтом владельца.</p>'}
<p class="sm mut">В библиотеке ${PHOTOS.length} фото. ИИ подбирает их к блюдам по названию, описанию и обязательным продуктам. Отмечайте, что есть на фото: фото с мясом, рыбой, яйцами и т. п. не показывается тем, кому эти продукты нельзя.</p>
<ul class="admlist">${PHOTOS.map(p => `<li><span class="mc-img"><span class="ph"><img src="${esc(p.u)}" alt="" loading="lazy"></span></span><div><b>${esc(p.t)}</b><span class="sm mut">${esc(p.d || '')}</span>
<span class="sm mut">${p.by ? 'Фото: ' + esc(p.by) : 'Автор не указан'}${(p.tg || []).length ? ' · ' + p.tg.map(t => esc(TAGN[t] || t)).join(', ') : ''}</span></div>
<div class="acts"><button class="btn sm" data-a="admPhEdit" data-id="${esc(p.id)}">Изменить</button><button class="btn sm hot" data-a="admPhDel" data-id="${esc(p.id)}">Удалить</button></div></li>`).join('')}</ul>`;
}
function phForm(p) {
  const isNew = !p; p = p || { t: '', d: '', k: [], tg: [], by: '', pg: '', need: [] };
  return `<h2 tabindex="-1">${isNew ? 'Новое фото блюда' : 'Фото: ' + esc(p.t)}</h2>
${isNew ? '<label class="f"><span>Файл с фото (большие фото уменьшаются до 1600 px)</span><input type="file" id="ph-file" accept="image/jpeg,image/png,image/webp"></label>'
    : `<div class="rc-img" style="margin:0 0 18px"><span class="ph"><img src="${esc(p.u)}" alt=""></span></div>`}
<label class="f"><span>Блюдо</span><input id="ph-t" maxlength="60" value="${esc(p.t)}" placeholder="Например: Голубцы"></label>
<label class="f"><span>Что видно на фото</span><textarea id="ph-d" rows="2" maxlength="200" placeholder="Например: голубцы в томатном соусе со сметаной">${esc(p.d)}</textarea></label>
<label class="f"><span>Другие названия блюда через запятую</span><input id="ph-k" maxlength="200" value="${esc((p.k || []).join(', '))}" placeholder="голубцы, сарма"></label>
<div class="f"><span class="lbl">Что есть на фото (для аллергий и ограничений)</span><div class="chips">${Object.keys(TAGN).map(t => `<button class="chip" data-a="phTag" data-v="${t}" aria-pressed="${(p.tg || []).includes(t)}">${esc(TAGN[t])}</button>`).join('')}</div></div>
<label class="f"><span>Обязательные продукты через запятую, «или» — через /</span><input id="ph-need" maxlength="300" value="${esc(needText(p.need))}" placeholder="капуста белокочанная, свинина / говядина"></label>
<div class="grid2"><label class="f"><span>Автор фото</span><input id="ph-by" maxlength="80" value="${esc(p.by)}" placeholder="Имя фотографа"></label>
<label class="f"><span>Страница фото</span><input id="ph-pg" maxlength="300" value="${esc(p.pg)}" placeholder="https://www.pexels.com/photo/…"></label></div>
<p class="sm mut">Берите свои фото или фото со свободной лицензией (например, Pexels). Автор показывается мелким шрифтом внизу фото.</p>
<div class="acts"><button class="btn pri" data-a="admPhSave" data-id="${isNew ? '' : esc(p.id)}">${isNew ? 'Загрузить' : 'Сохранить'}</button><button class="btn" data-a="close">${tr('Отмена')}</button></div>`;
}
A.admPhAdd = () => sheet(phForm(null));
A.admPhEdit = d => { const p = PHM[d.id]; if (p) sheet(phForm(p)); };
A.phTag = (d, el) => el.setAttribute('aria-pressed', el.getAttribute('aria-pressed') !== 'true');
A.admPhSave = async (d, btn) => {
  const t = $('#ph-t').value.trim(); if (!t) return toast('Укажите название блюда');
  const { need, bad } = parseNeed($('#ph-need').value); if (bad.length) return toast('Не нашёл продукты: ' + bad.join(', '));
  const pg = $('#ph-pg').value.trim(); if (!okUrl(pg)) return toast('Ссылка должна начинаться с https://');
  const f = d.id ? null : $('#ph-file').files?.[0];
  if (!d.id && !f) return toast('Выберите файл с фото');
  const fields = { t, d: $('#ph-d').value.trim(), k: [...new Set($('#ph-k').value.split(',').map(x => x.trim().toLowerCase()).filter(Boolean))].slice(0, 8),
    tg: $$('#sheetBody [data-a=phTag][aria-pressed=true]').map(b => b.dataset.v), by: $('#ph-by').value.trim(), pg, need };
  const label = btn.textContent; btn.disabled = true; btn.textContent = d.id ? 'Сохраняю…' : 'Загружаю…';
  try {
    let item = null;
    if (f) { const up = await ASSETS.upload(await shrink(f)); item = { id: 'up' + uid(), u: '/_blob/' + up.id, ok: 'owner', ...fields }; }
    await libWrite(items => item ? [item, ...items] : items.map(x => x.id === d.id ? { ...x, ...fields } : x));
    closeSheet(); toast(item ? 'Фото добавлено в библиотеку' : 'Фото сохранено'); render();
  } catch (e) { btn.disabled = false; btn.textContent = label; toast('Не удалось сохранить: ' + errText(e)); }
};
A.admPhDel = d => {
  const p = PHM[d.id]; if (!p) return;
  sheet(`<h2 tabindex="-1">Удалить фото «${esc(p.t)}»?</h2><p>Фото пропадёт у всех пользователей. У блюд, к которым оно было подобрано, появится заглушка.</p>
<div class="acts"><button class="btn hot" data-a="admPhDelOk" data-id="${esc(p.id)}">Удалить</button><button class="btn" data-a="close">${tr('Отмена')}</button></div>`);
};
A.admPhDelOk = async (d, btn) => {
  const p = PHM[d.id]; if (!p) return; btn.disabled = true;
  try {
    await libWrite(items => items.filter(x => x.id !== d.id));
    if (ASSETS) try { await ASSETS.delete(p.u.split('/').pop()); } catch {}
    closeSheet(); toast('Фото удалено'); render();
  } catch (e) { btn.disabled = false; toast('Не удалось удалить: ' + errText(e)); }
};

/* цены магазинов */
function admPrices() {
  const stores = [...new Set([...Object.keys(CAT), ...C().stores, ...S.stores])];
  const st = ADM.store = stores.includes(ADM.store) ? ADM.store : (Object.keys(CAT)[0] || stores[0]);
  const doc = CAT[st], cu = COUNTRIES[doc?.country]?.cur || cur(), runs = (CATMETA?.runs || []).slice(0, 5);
  const items = Object.entries(doc?.items || {}).sort(([a], [b]) => lcmp(PM[a]?.n || a, PM[b]?.n || b));
  return `<h2 style="margin-top:0">Отчёты агента цен</h2>
${CATMETA ? `<p class="sm mut">Расписание: ${esc(CATMETA.schedule || '—')} · последний запуск ${esc(CATMETA.updated || '—')}</p>
<ul class="admrep">${runs.map(r => `<li><p class="k">${esc(r.date)} · ${Object.entries(r.stores || {}).map(([s, n]) => esc(s) + ': ' + (+n || 0)).join(', ')}</p><p class="sm">${esc(r.note || '')}</p></li>`).join('')}</ul>` : '<p class="mut">Агент ещё не запускался.</p>'}
<h2>Цены в каталоге</h2>
<div class="chips" style="margin:0 0 14px">${stores.map(s => `<button class="chip" data-a="admStore" data-v="${esc(s)}" aria-pressed="${s === st}">${esc(s)}${CAT[s] ? ` · ${Object.keys(CAT[s].items || {}).length}` : ''}</button>`).join('')}</div>
<p class="sm mut">${doc ? `Обновлено ${esc(doc.updated || '—')}.` : 'Для этого магазина в каталоге пока нет цен.'} Цены, которые вы вводите здесь, видят все пользователи. Агент их не удаляет и заменяет только более свежей ценой с официального сайта магазина.</p>
<div class="row" style="margin:0 0 12px"><button class="btn pri" data-a="admPrAdd">Добавить цену</button></div>
<ul class="admpr">${items.map(([k, e]) => `<li><div><b>${esc(PM[k]?.n || k)}</b><span class="sm mut">${esc(e.name || '')}</span><span class="sm mut">${esc(e.date || '')}${e.by === 'owner' ? ' · введено вами' : ' · агент'}</span></div>
<div class="li-p"><b>${num(e.price, 2)} ${esc(cu)}</b><span class="sm mut">за ${num(e.size, 3)} ${esc(UN[PM[k]?.u] || '')}</span>${e.promo ? `<span class="badge b-promo">акция${e.until ? ' до ' + esc(fmtD(e.until)) : ''}</span>` : ''}</div>
<div class="acts"><button class="btn sm" data-a="admPrEdit" data-k="${esc(k)}">Изменить</button><button class="btn sm hot" data-a="admPrDel" data-k="${esc(k)}">Удалить</button></div></li>`).join('')}</ul>`;
}
function prForm(k, e) {
  const isNew = !k; e = e || { price: '', size: '', promo: false, name: '', url: '' };
  return `<h2 tabindex="-1">${isNew ? 'Новая цена' : esc(PM[k]?.n || k)} · ${esc(ADM.store)}</h2>
${isNew ? `<label class="f"><span>Продукт</span><select id="pr-k">${prodOpts(null)}</select></label>` : ''}
<div class="grid2"><label class="f"><span>Цена</span><input id="pr-price" type="number" inputmode="decimal" step="0.01" min="0" value="${esc(e.price)}"></label>
<label class="f"><span>За сколько: кг, л или штук</span><input id="pr-size" type="number" inputmode="decimal" step="0.001" min="0" value="${esc(e.size)}" placeholder="например 0.9"></label></div>
<label class="f"><span>Название у магазина и фасовка</span><input id="pr-name" maxlength="120" value="${esc(e.name)}"></label>
<label class="inl"><input type="checkbox" id="pr-promo" ${e.promo ? 'checked' : ''}> Акция</label>
<div class="grid2"><label class="f"><span>Цена без акции</span><input id="pr-reg" type="number" inputmode="decimal" step="0.01" min="0" value="${esc(e.reg ?? '')}"></label>
<label class="f"><span>Акция до</span><input id="pr-until" type="date" value="${esc(e.until || '')}"></label></div>
<label class="f"><span>Где проверить цену</span><input id="pr-url" maxlength="300" value="${esc(e.url || '')}" placeholder="https://…"></label>
<div class="acts"><button class="btn pri" data-a="admPrSave" data-k="${esc(k || '')}">Сохранить</button><button class="btn" data-a="close">${tr('Отмена')}</button></div>`;
}
A.admStore = d => { ADM.store = d.v; render(); };
A.admPrAdd = () => sheet(prForm(null));
A.admPrEdit = d => { const e = CAT[ADM.store]?.items?.[d.k]; if (e) sheet(prForm(d.k, e)); };
A.admPrSave = async (d, btn) => {
  const k = d.k || $('#pr-k').value; if (!PM[k]) return toast('Выберите продукт');
  const price = +$('#pr-price').value, size = +$('#pr-size').value;
  if (!(price > 0) || !(size > 0)) return toast('Укажите цену и количество больше нуля');
  const url = $('#pr-url').value.trim(); if (!okUrl(url)) return toast('Ссылка должна начинаться с https://');
  const promo = $('#pr-promo').checked, reg = +$('#pr-reg').value, until = $('#pr-until').value;
  if (promo && until && until < today()) return toast('Дата окончания акции уже прошла');
  const old = d.k ? CAT[ADM.store]?.items?.[d.k] : null;
  const e = { price: Math.round(price * 100) / 100, size, promo, ...(promo && reg > 0 ? { reg: Math.round(reg * 100) / 100 } : {}), ...(promo && old?.from ? { from: old.from } : {}), ...(promo && until ? { until } : {}),
    name: $('#pr-name').value.trim(), ...(url ? { url } : {}), date: today(), src: 'вручную', by: 'owner' };
  btn.disabled = true;
  try { await catWrite(ADM.store, items => ({ ...items, [k]: e })); closeSheet(); toast('Цена сохранена'); render(); }
  catch (err) { btn.disabled = false; toast('Не удалось сохранить: ' + errText(err)); }
};
A.admPrDel = async (d, btn) => {
  btn.disabled = true;
  try { await catWrite(ADM.store, items => { const o = { ...items }; delete o[d.k]; return o; }); toast('Цена удалена из каталога'); render(); }
  catch (err) { btn.disabled = false; toast('Не удалось удалить: ' + errText(err)); }
};

/* жалобы на ответы ИИ */
async function admLoadReps() {
  ADM.loading = true; ADM.err = null;
  try {
    const [cs, ms] = await Promise.all([DB.collection('reports').get(), DB.doc('moderation/reports').get()]);
    ADM.done = ms.exists ? (clone(ms.data()).done || {}) : {};
    const out = [];
    for (const d of cs.docs) for (const it of (d.data()?.items || [])) if (it && it.id) out.push({ ...clone(it), u: d.id, key: d.id + ':' + it.id });
    ADM.reps = out.sort((a, b) => String(b.at).localeCompare(String(a.at)));
  } catch (e) { ADM.err = errText(e); ADM.reps = ADM.reps || []; }
  ADM.loading = false;
  if (location.hash === '#admin') render();
}
function admReports() {
  if (!ADM.reps) { if (!ADM.loading && DB) admLoadReps(); return `<p class="mut">${DB ? 'Загружаю жалобы…' : 'Нет связи с базой приложения.'}</p>`; }
  const nNew = ADM.reps.filter(r => !ADM.done[r.key]).length, L = ADM.reps.filter(r => (ADM.repShow === 'new') === !ADM.done[r.key]);
  const body = r => r.content?.ing ? `<ul>${r.content.ing.map(x => `<li>${esc(x)}</li>`).join('')}</ul>${(r.content.steps || []).length ? `<ol>${r.content.steps.map(x => `<li>${esc(x)}</li>`).join('')}</ol>` : ''}${r.content.tip ? `<p>${esc(r.content.tip)}</p>` : ''}`
    : `<p style="white-space:pre-wrap">${esc(r.content?.text || '')}</p>`;
  return `<div class="row" style="justify-content:space-between;margin:0 0 8px"><div class="seg"><button data-a="admRepShow" data-v="new" aria-pressed="${ADM.repShow === 'new'}">Новые · ${nNew}</button><button data-a="admRepShow" data-v="done" aria-pressed="${ADM.repShow === 'done'}">Разобранные · ${ADM.reps.length - nNew}</button></div>
<button class="btn sm" data-a="admRepLoad">Обновить</button></div>
${ADM.err ? `<p class="note bad">Не удалось загрузить жалобы: ${esc(ADM.err)}</p>` : ''}
<p class="sm mut">Жалобы приходят без имени и профиля: только ответ ИИ, причина и комментарий. Номер пользователя нужен, чтобы видеть повторные жалобы от одного человека.</p>
${L.length ? `<ul class="admrep">${L.map(r => `<li><p class="k">${esc(fmtD(String(r.at).slice(0, 10)))} · ${r.kind === 'recipe' ? 'рецепт' : 'ответ ассистента'} · язык ${esc(r.rlang || r.lang || '—')} · пользователь ${hash(r.u).toString(36).slice(0, 5)}</p>
<h3>${esc(WHYN[r.why]?.() || r.why)}</h3><p><b>${esc(r.content?.t || 'Ответ ассистента')}</b>${r.note ? ` — «${esc(r.note)}»` : ''}</p>
${r.restrictions?.length ? `<p class="sm mut">Ограничения пользователя: ${r.restrictions.map(t => esc(TAGN[t] || t)).join(', ')}</p>` : ''}
<details><summary class="sm">Что ответил ИИ</summary><div class="sm">${body(r)}</div></details>
<div class="acts"><button class="btn sm" data-a="admRepDone" data-k="${esc(r.key)}">${ADM.done[r.key] ? 'Вернуть в новые' : 'Разобрано'}</button></div></li>`).join('')}</ul>`
    : `<p class="mut">${ADM.repShow === 'new' ? 'Новых жалоб нет.' : 'Разобранных жалоб пока нет.'}</p>`}`;
}
A.admRepShow = d => { ADM.repShow = d.v; render(); };
A.admRepLoad = () => { if (DB && !ADM.loading) { admLoadReps(); render(); } };
A.admRepDone = async (d, btn) => {
  btn.disabled = true;
  try {
    const m = (await freshDoc('moderation/reports')) || {}, done = m.done || {}, keys = new Set(ADM.reps.map(r => r.key));
    if (done[d.k]) delete done[d.k]; else done[d.k] = today();
    for (const k of Object.keys(done)) if (!keys.has(k)) delete done[k];
    await DB.doc('moderation/reports').set({ done, updated: today() }); ADM.done = done; render();
  } catch (e) { btn.disabled = false; toast('Не удалось сохранить: ' + errText(e)); }
};

/* настройки интерфейса для всех пользователей: config/app */
function admUI() {
  const c = ADM.cfgDraft || (ADM.cfgDraft = clone(CFG) || {}), ac = c.accent || ACC0;
  return `<h2 style="margin-top:0">Акцентный цвет</h2>
<p class="sm mut">Цвет цен, состояния «в бюджете» и отметки текущего раздела. В тёмной теме берётся светлый оттенок этого цвета.</p>
<div class="row"><input type="color" id="cfg-accent" value="${esc(ac)}" data-c="cfgAccent" aria-label="Акцентный цвет"><span class="n sm" id="cfg-ac">${esc(ac)}</span><button class="btn sm" data-a="cfgAccentReset">Исходный зелёный</button></div>
<h2>Объявление на главной</h2>
<p class="sm mut">Короткий текст над бюджетом у всех пользователей. Если для языка текста нет, показывается русский. Пустые поля — объявления нет.</p>
${LANGS.map(l => `<label class="f"><span>${I18N.ru.langs[l]}</span><textarea id="cfg-n-${l}" rows="2" maxlength="300">${esc(c.notice?.[l] || '')}</textarea></label>`).join('')}
<label class="f" style="max-width:260px"><span>Показывать до (необязательно)</span><input type="date" id="cfg-until" value="${esc(c.notice?.until || '')}"></label>
<h2>Магазины и бюджеты по странам</h2>
<p class="sm mut">Что предлагается при регистрации и в профиле. Пользователь всё равно может добавить свой магазин и ввести любую сумму.</p>
${Object.entries(COUNTRIES0).map(([k, d]) => { const o = c.countries?.[k] || {}; return `<div class="psec"><h3 style="margin:0 0 12px">${esc(d.n)} · ${esc(d.cur)}</h3>
<label class="f"><span>Магазины через запятую</span><textarea id="cfg-s-${k}" rows="2">${esc((o.stores || d.stores).join(', '))}</textarea></label>
<label class="f"><span>Варианты бюджета на неделю через запятую</span><input id="cfg-b-${k}" value="${esc((o.budgets || d.budgets).join(', '))}"></label></div>`; }).join('')}
<div class="acts" style="margin-top:20px"><button class="btn pri" data-a="cfgSave">Сохранить для всех</button><button class="btn" data-a="cfgReset">Вернуть исходные настройки</button></div>`;
}
A.cfgAccent = (d, el) => { ADM.cfgDraft.accent = el.value; setAccent(el.value); $('#cfg-ac').textContent = el.value; };
A.cfgAccentReset = () => { ADM.cfgDraft.accent = null; setAccent(null); $('#cfg-accent').value = ACC0; $('#cfg-ac').textContent = ACC0; };
A.cfgSave = async (d, btn) => {
  const c = {}, ac = ADM.cfgDraft?.accent;
  if (/^#[0-9a-f]{6}$/i.test(ac || '') && ac.toLowerCase() !== ACC0.toLowerCase()) c.accent = ac.toLowerCase();
  const n = {}; for (const l of LANGS) { const t = $('#cfg-n-' + l).value.trim().slice(0, 300); if (t) n[l] = t; }
  const until = $('#cfg-until').value; if (Object.keys(n).length) c.notice = { ...n, ...(until ? { until } : {}) };
  const cs = {};
  for (const [k, df] of Object.entries(COUNTRIES0)) {
    const stores = [...new Set($('#cfg-s-' + k).value.split(',').map(s => s.trim().slice(0, 40)).filter(Boolean))].slice(0, 20);
    const budgets = [...new Set($('#cfg-b-' + k).value.split(/[,;]/).map(s => +s.replace(/\s/g, '')).filter(x => x > 0 && x < 1e6))].sort((a, b) => a - b).slice(0, 6);
    if (budgets.length < 2) return toast(`${df.n}: нужно хотя бы два варианта бюджета`);
    if (df.stores.length && !stores.length) return toast(`${df.n}: нужен хотя бы один магазин`);
    const o = {};
    if (stores.join('|') !== df.stores.join('|')) o.stores = stores;
    if (budgets.join('|') !== df.budgets.join('|')) o.budgets = budgets;
    if (Object.keys(o).length) cs[k] = o;
  }
  if (Object.keys(cs).length) c.countries = cs;
  c.updated = today(); btn.disabled = true;
  try { await DB.doc('config/app').set(c); applyConfig(c); cacheShared(); ADM.cfgDraft = null; toast('Сохранено: изменения видят все пользователи'); render(); }
  catch (e) { btn.disabled = false; toast('Не удалось сохранить: ' + errText(e)); }
};
A.cfgReset = () => sheet(`<h2 tabindex="-1">Вернуть исходные настройки?</h2><p>Акцентный цвет, объявление, магазины и бюджеты станут такими, как были при запуске приложения.</p>
<div class="acts"><button class="btn hot" data-a="cfgResetOk">Вернуть</button><button class="btn" data-a="close">${tr('Отмена')}</button></div>`);
A.cfgResetOk = async (d, btn) => {
  btn.disabled = true;
  try { await DB.doc('config/app').set({ updated: today() }); applyConfig(null); cacheShared(); ADM.cfgDraft = null; closeSheet(); toast('Настройки возвращены к исходным'); render(); }
  catch (e) { btn.disabled = false; toast('Не удалось сохранить: ' + errText(e)); }
};

/* ---------- запуск ---------- */
localLoad(); localShared(); norm(); U.day = dayIdx(); render();
/* Фото не загрузилось — остаётся иллюстрация блюда */
document.addEventListener('error', e => { const t = e.target; if (t?.tagName === 'IMG' && t.parentElement?.classList.contains('ph')) { t.parentElement.querySelector('.cr')?.remove(); t.remove(); } }, true);
connect(); connectAI();
(async () => { try { DL = window.claude?.use ? await window.claude.use('downloads') : null; } catch { DL = null; } if (DL) render(); })();
}
