#!/usr/bin/env node
/* Проверка переводов: каждая строка интерфейса из app.js и index.html есть в i18n.js на румынском и английском,
   подстановки {0}… совпадают, формы множественного числа на месте. Запуск: node tools/i18n-check.js */
const fs = require('fs'), path = require('path'), vm = require('vm');
const root = path.join(__dirname, '..'), read = f => fs.readFileSync(path.join(root, f), 'utf8');
const ctx = {}; vm.createContext(ctx);
vm.runInContext(read('data.js') + '\n' + read('i18n.js') + '\nthis.I18N = I18N; this.PNAMES = PNAMES; this.L10N = L10N; this.PRODUCTS = PRODUCTS; this.COUNTRIES = COUNTRIES;', ctx);
const { I18N, PNAMES, L10N, PRODUCTS, COUNTRIES } = ctx;

const app = read('app.js'), keys = new Set(), lit = String.raw`'((?:[^'\\]|\\.)*)'`;
const unq = s => JSON.parse('"' + s.replace(/\\'/g, "'").replace(/"/g, '\\"') + '"');
/* tr('…'), plu(n, '…'), tr(x ? '…' : '…'), tr(x || '…') */
for (const re of [String.raw`\btr\(\s*`, String.raw`\bplu\([^,]+,\s*`, String.raw`\btr\([^?)'\n]*\?\s*`, String.raw`\btr\([^?)'\n]*\?\s*'(?:[^'\\]|\\.)*'\s*:\s*`, String.raw`\btr\([^()'\n]*(?:\([^()'\n]*\))?[^()'\n]*\|\|\s*`])
  for (const m of app.matchAll(new RegExp(re + lit, 'g'))) keys.add(unq(m[1]));
/* массивы строк, которые переводятся через .map(s => … tr(s)) */
for (const m of app.matchAll(/\[((?:\s*'[^']*',?)+)\]\.map\((\w+) => [^\n]*?\btr\(\2\)/g)) for (const x of m[1].matchAll(/'([^']*)'/g)) keys.add(x[1]);
for (const m of read('index.html').matchAll(/data-i18n(?:-aria)?="([^"]+)"/g)) keys.add(m[1]);
/* ключи, которые приходят из данных (источники цен, каталог, страны) или выбираются по условию */
['каталог', 'вручную', 'чек', 'фото/чек', 'текст с сайта', 'сайт магазина, акция', 'обычная цена (после акции)', 'поиск в интернете',
 'Официальный сайт kaufland.md, страница акций', 'Цены, введённые владельцем приложения', 'понедельник и четверг утром (Кишинёв)',
 'Подешевело: {0} в {1} — {2} → {3} {4}/{5}', 'Подорожало: {0} в {1} — {2} → {3} {4}/{5}'].forEach(k => keys.add(k));
for (const c of Object.values(COUNTRIES)) { keys.add(c.n); if (c.city) keys.add(c.city); }

let bad = 0;
const ph = s => (s.match(/\{\d\}/g) || []).sort().join();
for (const l of ['ro', 'en']) {
  const miss = [...keys].filter(k => L10N[l][k] == null);
  if (miss.length) { bad += miss.length; console.log(`${l}: нет перевода (${miss.length}):\n  ` + miss.join('\n  ')); }
  for (const [k, v] of Object.entries(L10N[l])) {
    if (ph(k) !== ph(v)) { bad++; console.log(`${l}: подстановки не совпадают: ${k}`); }
    if (k.includes('|') && !v.includes('|')) { bad++; console.log(`${l}: нет форм множественного числа: ${k}`); }
  }
  for (const [id] of PRODUCTS) if (!PNAMES[l][id]) { bad++; console.log(`${l}: нет названия продукта ${id}`); }
  for (const k of Object.keys(I18N.ru)) if (JSON.stringify(Object.keys(I18N.ru[k])) !== JSON.stringify(Object.keys(I18N[l][k] || {}))) { bad++; console.log(`${l}: I18N.${k} — другие ключи`); }
}
const unused = Object.keys(L10N.en).filter(k => !keys.has(k));
if (unused.length) console.log(`Не используются в app.js (${unused.length}):\n  ` + unused.join('\n  '));
console.log(bad ? `Проблем: ${bad}` : `Переводы полные: ${keys.size} строк, ${PRODUCTS.length} продуктов`);
process.exit(bad ? 1 : 0);
