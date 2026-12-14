// Раздел «Управление» (только владелец): фото блюд, цены каталога, жалобы на ИИ, настройки интерфейса.
// База и загрузка файлов подменены (mock-db.js): владелец — когда в localStorage стоит __owner.
// Запуск из корня репозитория: node tests/e2e/admin.js
const { chromium } = require('playwright');
const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '../..');
const port = +process.env.PORT || 8767;
const lib = JSON.parse(fs.readFileSync(path.join(root, 'seed/photos.json'), 'utf8'));
const cat = JSON.parse(fs.readFileSync(path.join(root, 'seed/catalog_kaufland.json'), 'utf8'));
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=', 'base64');
// жалоба другого пользователя, как её пишет приложение (reports/<id>)
const report = { items: [{ id: 'r1', at: cat.updated + 'T09:00:00.000Z', kind: 'recipe', why: 'allergen', note: 'В шагах орехи', lang: 'ru', rlang: 'ru',
  content: { t: 'Салат с орехами', serv: 2, ing: ['Грецкие орехи — 50 г'], steps: ['Посыпьте орехами.'], tip: '' }, restrictions: ['nuts'] }], updated: cat.updated };

const fails = [];
const check = (ok, what, got) => { console.log((ok ? 'ok   ' : 'FAIL ') + what + (got !== undefined ? ' → ' + JSON.stringify(got) : '')); if (!ok) fails.push(what); };

async function start(b, owner) {
  const ctx = await b.newContext({ viewport: { width: 400, height: 860 }, deviceScaleFactor: 1, locale: 'ru-RU' });
  await ctx.clock.setFixedTime(new Date(cat.updated + 'T10:00:00'));
  await ctx.addInitScript({ path: path.join(__dirname, 'mock-claude.js') });
  await ctx.addInitScript({ path: path.join(__dirname, 'mock-db.js') });
  await ctx.addInitScript(([c, l, r, o]) => {
    if (o) localStorage.setItem('__owner', '1');
    if (!localStorage.getItem('__mockdb')) localStorage.setItem('__mockdb', JSON.stringify({ 'catalog/kaufland': c, 'catalog/_meta': { updated: c.updated, schedule: 'пн и чт утром', runs: [{ date: c.updated, stores: { Kaufland: 13 }, note: 'Kaufland без изменений' }] }, 'photos/library': l, 'reports/u2': r }));
  }, [cat, lib, report, owner]);
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort());
  await ctx.route('**/_blob/**', r => r.fulfill({ body: PNG, contentType: 'image/png' }));
  const pg = await ctx.newPage(), errs = [];
  pg.on('pageerror', e => errs.push('pageerror: ' + e.message));
  pg.on('console', m => { if (m.type() === 'error' && !/ERR_FAILED/.test(m.text())) errs.push('console: ' + m.text()); });
  await pg.goto(`http://127.0.0.1:${port}/index.html`); await pg.waitForTimeout(500);
  await pg.fill('#o-name', 'Анна'); for (let i = 0; i < 3; i++) await pg.click('text=Далее');
  await pg.click('button.chip:has-text("Linella")'); await pg.click('button.chip:has-text("Kaufland")');
  await pg.click('text=Далее'); await pg.click('text=Готово'); await pg.waitForTimeout(300);
  return { ctx, pg, errs };
}
const dbDoc = (pg, k) => pg.evaluate(k => JSON.parse(localStorage.getItem('__mockdb'))[k] ?? null, k);
const go = async (pg, h) => { await pg.evaluate(h => { location.hash = h; }, h); await pg.waitForTimeout(300); };

(async () => {
  const srv = spawn('python3', ['-m', 'http.server', String(port), '--bind', '127.0.0.1'], { cwd: root, stdio: 'ignore' });
  let b;
  try {
    await new Promise(r => setTimeout(r, 800));
    b = await chromium.launch();

    // обычный пользователь: ссылки нет, раздел закрыт
    { const { ctx, pg } = await start(b, false);
      await go(pg, '#profile'); check(!(await pg.$('a[href="#admin"]')), 'у обычного пользователя в профиле нет ссылки на управление');
      await go(pg, '#admin'); check(/только владельцу/.test(await pg.textContent('#view')), 'обычному пользователю раздел не открывается');
      await ctx.close(); }

    const { pg, errs } = await start(b, true);
    await go(pg, '#profile'); check(!!(await pg.$('a[href="#admin"]')), 'у владельца в профиле есть ссылка на управление');
    await pg.click('a[href="#admin"]'); await pg.waitForTimeout(300);
    check((await pg.$$('.admlist li')).length === lib.items.length, 'фото: показана вся библиотека', (await pg.$$('.admlist li')).length);

    // новое фото: файл, название, что на фото, обязательные продукты, автор
    await pg.click('button[data-a=admPhAdd]');
    await pg.setInputFiles('#ph-file', { name: 'golubtsy.png', mimeType: 'image/png', buffer: PNG });
    await pg.fill('#ph-t', 'Голубцы'); await pg.fill('#ph-d', 'голубцы в томатном соусе');
    await pg.fill('#ph-k', 'голубцы, сарма'); await pg.fill('#ph-need', 'капуста белокочанная, свинина / говядина');
    await pg.click('#sheetBody [data-a=phTag][data-v=meat]'); await pg.fill('#ph-by', 'Тестовый автор'); await pg.fill('#ph-pg', 'http://example.com');
    await pg.click('button[data-a=admPhSave]'); await pg.waitForTimeout(200);
    check(!(await pg.isHidden('#sheet')), 'ссылка не https — фото не сохраняется');
    await pg.fill('#ph-pg', 'https://www.pexels.com/photo/1/');
    await pg.click('button[data-a=admPhSave]'); await pg.waitForTimeout(500);
    let L = (await dbDoc(pg, 'photos/library')).items, np = L[0];
    check(L.length === lib.items.length + 1 && np.t === 'Голубцы' && /^\/_blob\/a/.test(np.u), 'фото загружено и добавлено в библиотеку', np && { t: np.t, u: np.u });
    check(JSON.stringify(np.need) === JSON.stringify(['cabbage', ['pork', 'beef']]) && np.tg.includes('meat') && np.by === 'Тестовый автор', 'у фото сохранены продукты, отметка «мясо» и автор', { need: np.need, tg: np.tg });
    // изменить и удалить
    await pg.click(`button[data-a=admPhEdit][data-id="${np.id}"]`); await pg.fill('#ph-t', 'Голубцы со сметаной');
    await pg.click('button[data-a=admPhSave]'); await pg.waitForTimeout(400);
    L = (await dbDoc(pg, 'photos/library')).items;
    check(L.find(x => x.id === np.id)?.t === 'Голубцы со сметаной' && L.find(x => x.id === np.id)?.u === np.u, 'название фото изменено, файл тот же');
    await pg.click(`button[data-a=admPhDel][data-id="${np.id}"]`); await pg.click('button[data-a=admPhDelOk]'); await pg.waitForTimeout(400);
    L = (await dbDoc(pg, 'photos/library')).items;
    const assets = await pg.evaluate(() => JSON.parse(localStorage.getItem('__assets') || '[]'));
    check(L.length === lib.items.length && !assets.length, 'фото удалено из библиотеки вместе с файлом', { n: L.length, assets });

    // цены: исправить цену Kaufland, добавить цену Linella, удалить
    await pg.click('button[data-a=admTab][data-v=prices]'); await pg.waitForTimeout(200);
    check(/Kaufland без изменений/.test(await pg.textContent('#view')), 'видны отчёты агента цен');
    const k0 = Object.keys(cat.items)[0];
    await pg.click(`button[data-a=admPrEdit][data-k="${k0}"]`); await pg.fill('#pr-price', '77.5'); await pg.click('button[data-a=admPrSave]'); await pg.waitForTimeout(400);
    const kd = await dbDoc(pg, 'catalog/kaufland');
    check(kd.items[k0].price === 77.5 && kd.items[k0].by === 'owner' && kd.items[k0].from === cat.items[k0].from && Object.keys(kd.items).length === Object.keys(cat.items).length, 'цена Kaufland исправлена, остальные позиции на месте', kd.items[k0]);
    await pg.click('button[data-a=admStore][data-v="Linella"]'); await pg.click('button[data-a=admPrAdd]');
    await pg.selectOption('#pr-k', 'rice'); await pg.fill('#pr-price', '24.9'); await pg.fill('#pr-size', '1'); await pg.click('button[data-a=admPrSave]'); await pg.waitForTimeout(400);
    const ld = await dbDoc(pg, 'catalog/linella');
    check(ld?.store === 'Linella' && ld.items.rice?.price === 24.9, 'создан каталог Linella с ценой риса', ld);
    await go(pg, '#stores'); check(/24,9/.test(await pg.textContent('#view')), 'цена Linella видна в разделе «Магазины»');
    await go(pg, '#admin');
    await pg.click('button[data-a=admPrDel][data-k="rice"]'); await pg.waitForTimeout(400);
    check(!(await dbDoc(pg, 'catalog/linella')).items.rice, 'цена удалена из каталога');

    // жалобы: видна, отмечается разобранной
    await pg.click('button[data-a=admTab][data-v=reports]'); await pg.waitForTimeout(500);
    const rt = await pg.textContent('#view');
    check(/Салат с орехами/.test(rt) && /Опасно при аллергии/.test(rt) && /орехи/.test(rt), 'жалоба видна с причиной и ограничениями');
    await pg.click('button[data-a=admRepDone]'); await pg.waitForTimeout(400);
    check(!!(await dbDoc(pg, 'moderation/reports'))?.done?.['u2:r1'] && /Новых жалоб нет/.test(await pg.textContent('#view')), 'жалоба отмечена разобранной');

    // интерфейс: объявление, бюджеты, цвет
    await pg.click('button[data-a=admTab][data-v=ui]'); await pg.waitForTimeout(200);
    await pg.fill('#cfg-n-ru', 'Скидки недели уже в каталоге'); await pg.fill('#cfg-b-MD', '300, 600, 900');
    await pg.evaluate(() => { const i = document.querySelector('#cfg-accent'); i.value = '#8a3b12'; i.dispatchEvent(new Event('change', { bubbles: true })); });
    await pg.click('button[data-a=cfgSave]'); await pg.waitForTimeout(400);
    const cf = await dbDoc(pg, 'config/app');
    check(cf?.notice?.ru === 'Скидки недели уже в каталоге' && JSON.stringify(cf.countries?.MD?.budgets) === '[300,600,900]' && cf.accent === '#8a3b12' && !cf.countries?.MD?.stores, 'настройки сохранены в config/app', cf);
    await go(pg, '#home'); check(/Скидки недели уже в каталоге/.test(await pg.textContent('#view')), 'объявление видно на главной');
    const pri = await pg.evaluate(() => getComputedStyle(document.querySelector('.note.g')).color);
    check(pri === 'rgb(138, 59, 18)', 'новый акцентный цвет применён', pri);
    await go(pg, '#profile'); check(/300 MDL/.test(await pg.textContent('#view')), 'в профиле новые варианты бюджета');
    await go(pg, '#admin'); await pg.click('button[data-a=cfgReset]'); await pg.click('button[data-a=cfgResetOk]'); await pg.waitForTimeout(400);
    await go(pg, '#profile'); check(/1\s000\sMDL/.test(await pg.textContent('#view')) && !(await dbDoc(pg, 'config/app')).notice, 'исходные настройки возвращены');

    const w = await pg.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.clientWidth]);
    check(w[0] <= w[1], 'нет горизонтальной прокрутки на 400 px', w);
    check(!errs.length, 'нет ошибок на странице', errs);
  } catch (e) {
    check(false, 'сценарий прошёл без исключений', String(e.message || e).split('\n')[0]);
  } finally {
    if (b) await b.close();
    srv.kill();
  }
  console.log(fails.length ? `\nНе прошло: ${fails.length}` : '\nВсё прошло');
  process.exit(fails.length ? 1 : 0);
})();
