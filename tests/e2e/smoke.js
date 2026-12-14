// Сквозная проверка Economly в браузере (Playwright, ширина телефона 400 px).
// ИИ и база артефакта подменены (mock-claude.js, mock-db.js), каталог и фото берутся из seed/.
// Запуск из корня репозитория: node tests/e2e/smoke.js   (скриншоты — в tests/e2e/out/)
const { chromium } = require('playwright');
const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '../..');
const out = path.join(__dirname, 'out');
const port = +process.env.PORT || 8765;
const lib = JSON.parse(fs.readFileSync(path.join(root, 'seed/photos.json'), 'utf8'));
const cat = JSON.parse(fs.readFileSync(path.join(root, 'seed/catalog_kaufland.json'), 'utf8'));
// вместо фото из хранилища артефакта — картинка 1×1, чтобы не хранить снимки в репозитории
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=', 'base64');

const fails = [];
const check = (ok, what, got) => { console.log((ok ? 'ok   ' : 'FAIL ') + what + (got !== undefined ? ' → ' + JSON.stringify(got) : '')); if (!ok) fails.push(what); };

(async () => {
  fs.mkdirSync(out, { recursive: true });
  const srv = spawn('python3', ['-m', 'http.server', String(port), '--bind', '127.0.0.1'], { cwd: root, stdio: 'ignore' });
  let b;
  try {
    await new Promise(r => setTimeout(r, 800));
    b = await chromium.launch();
    const ctx = await b.newContext({ viewport: { width: 400, height: 860 }, deviceScaleFactor: 1, locale: 'ru-RU' }); // язык интерфейса берётся из языка браузера
    // «сегодня» в браузере = дата каталога из seed/, чтобы акции в нём не считались истёкшими
    await ctx.clock.setFixedTime(new Date(cat.updated + 'T10:00:00'));
    const pg = await ctx.newPage(); const errs = [];
    pg.on('pageerror', e => errs.push('pageerror: ' + e.message));
    pg.on('console', m => { if (m.type() === 'error' && !/ERR_FAILED/.test(m.text())) errs.push('console: ' + m.text()); });
    await ctx.addInitScript({ path: path.join(__dirname, 'mock-claude.js') });
    await ctx.addInitScript({ path: path.join(__dirname, 'mock-db.js') });
    await ctx.addInitScript(([c, l]) => { if (!localStorage.getItem('__mockdb')) localStorage.setItem('__mockdb', JSON.stringify({ 'catalog/kaufland': c, 'catalog/_meta': { updated: c.updated, schedule: 'пн и чт утром' }, 'photos/library': l })); }, [cat, lib]);
    await ctx.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort());
    await ctx.route('**/_blob/**', r => r.fulfill({ body: PNG, contentType: 'image/png' }));

    await pg.goto(`http://127.0.0.1:${port}/index.html`); await pg.waitForTimeout(500);
    // регистрация: имя, магазины Linella + Kaufland
    await pg.fill('#o-name', 'Анна'); for (let i = 0; i < 3; i++) await pg.click('text=Далее');
    await pg.click('button.chip:has-text("Linella")'); await pg.click('button.chip:has-text("Kaufland")');
    await pg.click('text=Далее'); await pg.click('text=Готово');
    // меню на неделю
    await pg.click('button:has-text("Составить меню на неделю")'); await pg.click('button[data-a=gen]');
    await pg.waitForTimeout(2000);
    await pg.click('button[data-a=day][data-d="1"]'); await pg.waitForTimeout(500);
    await pg.screenshot({ path: path.join(out, 'plan.png'), fullPage: true });
    const tue = await pg.$$eval('.plan-grid .ph img', e => e.map(x => x.alt));
    check(tue.includes('Омлет с помидорами'), 'фото у омлета во вторник', tue);
    const kb = await pg.textContent('.daykb').catch(() => '');
    check(/ккал на человека/.test(kb), 'КБЖУ за день', kb);
    const costs = await pg.$$eval('.plan-grid .cost', e => e.map(x => x.textContent.trim()));
    check(costs.some(c => /порц/.test(c)), 'цена блюда и порции на карточке', costs[0]);
    const tag = await pg.textContent('.plan-grid .mc .tag').catch(() => '');
    check(/Из остатков/.test(tag) && /приготовлено: Пн/.test(await pg.textContent('.plan-grid .mc.left .meta').catch(() => '')), 'обед из остатков помечен', tag);
    const plan = await pg.evaluate(() => JSON.parse(localStorage.getItem('smartbasket.v1')).plan.plan.days);
    check(plan[0].m.breakfast.r.ph == null, 'фото с мясом не дано овсянке');
    check(plan[4].m.lunch.r.ph == null, 'фото плова с говядиной не дано плову с курицей');

    // рецепт: подпись автора, КБЖУ, стоимость
    await pg.click('.plan-grid .mc:has-text("Омлет") button[data-a=recipe] >> nth=0'); await pg.waitForTimeout(500);
    await pg.screenshot({ path: path.join(out, 'recipe.png') });
    const cr = await pg.textContent('#sheet .cr').catch(() => '');
    const href = await pg.getAttribute('#sheet a.cr', 'href').catch(() => '');
    check(/^Фото: .+ \/ Pexels$/.test(cr.trim()) && /^https:\/\/www\.pexels\.com\/photo\//.test(href), 'подпись автора со ссылкой на Pexels', cr);
    check(/ккал/.test(await pg.textContent('#sheet .kbju').catch(() => '')), 'КБЖУ в рецепте');
    const rc = await pg.textContent('#sheet .rc-cost').catch(() => '');
    check(/всё блюдо/.test(rc) && /1 порция/.test(rc), 'стоимость блюда и порции рядом', rc);
    // предупреждение об ИИ и жалоба на рецепт
    check(/составил ИИ/.test(await pg.textContent('#sheet .aiwarn').catch(() => '')), 'предупреждение об ИИ и аллергенах в рецепте');
    await pg.click('#sheet button[data-a=report]'); await pg.click('#sheet [data-a=repWhy][data-v=wrong]');
    await pg.fill('#rep-note', 'Слишком мало помидоров'); await pg.click('#sheet [data-a=repSend]'); await pg.waitForTimeout(300);
    const flagged = await pg.textContent('#sheet .replink').catch(() => '');
    const reps = await pg.evaluate(() => JSON.parse(localStorage.getItem('__mockdb'))['reports/u1']);
    const r0 = reps?.items?.[0];
    check(/Вы пожаловались/.test(flagged) && r0?.content?.t === 'Омлет с помидорами' && r0.why === 'wrong' && r0.note === 'Слишком мало помидоров' && !('restrictions' in r0) && !JSON.stringify(r0).includes('Анна'),
      'жалоба на рецепт сохранена без личных данных', reps?.items?.length);
    await pg.click('#sheet .x');

    // главная: подсказки ведут в действия, выбор языка в шапке есть только на главной
    check(!(await pg.$('#lang .langbtn')), 'на плане нет выбора языка в шапке');
    await pg.click('nav a[href="#home"]'); await pg.waitForTimeout(300);
    const sg = await pg.$$eval('.sugg .sg', e => e.map(x => x.dataset.a || x.getAttribute('href')));
    check(['askChip', '#stores', 'replace', 'pantryIdeas'].every(a => sg.includes(a)), 'умные подсказки на главной', sg);
    await pg.click('#lang .langbtn'); await pg.click('#lang [data-v=en]'); await pg.waitForTimeout(300);
    const tabsEn = await pg.$$eval('#tabs a span', e => e.map(x => x.textContent));
    check(tabsEn[0] === 'Home' && /EN/.test(await pg.textContent('#lang .langbtn')), 'выбор языка в шапке главной', tabsEn);
    await pg.click('#lang .langbtn'); await pg.click('#lang [data-v=ru]'); await pg.waitForTimeout(300);

    // ассистент: ответ ИИ можно отметить флажком
    await pg.fill('#ask-home', 'Замени ужин в среду на что-нибудь дешевле'); await pg.press('#ask-home', 'Enter'); await pg.waitForTimeout(600);
    await pg.click('#chat .mflag[data-a=reportMsg]'); await pg.click('#sheet [data-a=repWhy][data-v=offensive]'); await pg.click('#sheet [data-a=repSend]'); await pg.waitForTimeout(300);
    const cflag = await pg.textContent('#chat span.mflag').catch(() => '');
    const reps2 = await pg.evaluate(() => JSON.parse(localStorage.getItem('__mockdb'))['reports/u1']?.items || []);
    check(/Жалоба отправлена/.test(cflag) && reps2.length === 2 && reps2[0].kind === 'chat' && /ужин в среду/.test(reps2[0].content.text), 'жалоба на ответ ассистента', reps2.map(x => x.kind));
    await pg.click('#sheet .x');

    // магазины: каталог и разница цен
    await pg.click('nav a[href="#stores"]'); await pg.waitForTimeout(300);
    await pg.screenshot({ path: path.join(out, 'stores.png'), fullPage: true });
    check(/Каталог обновляется автоматически/.test(await pg.textContent('.catinfo').catch(() => '')), 'блок каталога цен');
    await pg.click('button[data-a=addPrice] >> text=Ввести цену вручную');
    await pg.selectOption('#sheetBody select[data-rv="0.i"]', 'milk'); await pg.waitForTimeout(100);
    await pg.selectOption('#rv-store', 'Linella');
    await pg.fill('#sheetBody input[data-rv="0.price"]', '21.5'); await pg.click('button[data-a=saveRev]'); await pg.waitForTimeout(300);
    await pg.click('button[data-a=cs][data-s="Kaufland"]'); await pg.waitForTimeout(200);
    const rows = await pg.$$eval('.sv li', rs => rs.map(r => r.innerText.replace(/\s+/g, ' ')));
    check(rows.some(r => /Яйца .*MDL\/шт.*акция/.test(r)), 'цена из каталога Kaufland с акцией', rows.find(r => /Яйца/.test(r)));
    check(rows.some(r => /Молоко.*дешевле/.test(r)), 'разница с Linella по молоку', rows.find(r => /Молоко/.test(r)));
    await pg.evaluate(() => document.querySelector('.sv').scrollIntoView());
    await pg.screenshot({ path: path.join(out, 'store-view.png') });

    // аллергия на яйца прячет фото омлета
    await pg.click('nav a[href="#profile"]'); await pg.click('button.chip:has-text("яйца")'); await pg.waitForTimeout(200);
    await pg.click('nav a[href="#plan"]'); await pg.click('button[data-a=day][data-d="1"]'); await pg.waitForTimeout(300);
    const tue2 = await pg.$$eval('.plan-grid .ph img', e => e.map(x => x.alt));
    check(!tue2.includes('Омлет с помидорами'), 'фото омлета скрыто при аллергии на яйца', tue2);
    // повторная проверка шагов: яйцо в шагах гречки при аллергии на яйца
    await pg.click('button[data-a=day][data-d="2"]'); await pg.waitForTimeout(200);
    await pg.click('.plan-grid .mc:has-text("Гречка") button[data-a=recipe] >> nth=0'); await pg.waitForTimeout(800);
    const bad = await pg.textContent('#steps .note.bad').catch(() => '');
    const tries = await pg.evaluate(() => window.__log.filter(x => x.includes('пошаговый рецепт «Гречка')));
    check(/яйца/.test(bad) && tries.some(x => x.endsWith('[retry]')), 'яйцо в шагах при аллергии: повторный запрос и предупреждение', [bad.slice(0, 50), tries.length]);
    await pg.screenshot({ path: path.join(out, 'recipe-warn.png') });
    await pg.click('#sheet .x');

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
