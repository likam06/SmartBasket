// Проверка румынского и английского интерфейса в браузере (Playwright, ширина телефона 400 px).
// Браузер на румынском → приложение само открывается на румынском; потом язык переключается в профиле на английский и обратно.
// В каждом разделе и в основных окнах не должно остаться русского текста интерфейса
// (русскими остаются только ответы подменного ИИ: названия блюд, шаги рецептов).
// Запуск из корня репозитория: node tests/e2e/i18n.js   (скриншоты — в tests/e2e/out/)
const { chromium } = require('playwright');
const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '../..');
const out = path.join(__dirname, 'out');
const port = +process.env.PORT || 8766;
const lib = JSON.parse(fs.readFileSync(path.join(root, 'seed/photos.json'), 'utf8'));
const cat = JSON.parse(fs.readFileSync(path.join(root, 'seed/catalog_kaufland.json'), 'utf8'));
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=', 'base64');

const fails = [];
const check = (ok, what, got) => { console.log((ok ? 'ok   ' : 'FAIL ') + what + (got !== undefined ? ' → ' + JSON.stringify(got) : '')); if (!ok) fails.push(what); };

/* Русский текст на экране, кроме того, что написал подменный ИИ */
async function russianLeft(pg, scope) {
  return pg.evaluate(sel => {
    const st = JSON.parse(localStorage.getItem('smartbasket.v1') || '{}'), ai = new Set();
    const addR = r => { if (!r) return; ai.add(r.t); (r.ing || []).forEach(x => x.n && ai.add(x.n)); (r.steps || []).forEach(s => ai.add(s)); if (r.tip) ai.add(r.tip); };
    for (const d of st.plan?.plan?.days || []) for (const m of Object.values(d.m || {})) addR(m.r);
    if (st.plan?.plan?.note) ai.add(st.plan.plan.note);
    for (const f of st.favs || []) addR(f.r);
    /* сравнение без учёта регистра: свои ингредиенты в списке покупок пишутся строчными */
    const list = [...ai].filter(Boolean).map(a => a.toLowerCase()).sort((a, b) => b.length - a.length), left = [];
    const roots = [...document.querySelectorAll(sel)];
    for (const r of roots) {
      const w = document.createTreeWalker(r, NodeFilter.SHOW_TEXT);
      for (let n; (n = w.nextNode());) {
        let t = n.textContent.toLowerCase(); if (!/[а-яё]/.test(t)) continue;
        const el = n.parentElement; if (el.closest('option[lang], [lang="ru"]') || el.offsetParent === null && !el.closest('#sheet:not([hidden])')) continue;
        if (el.closest('.msg') && !el.closest('.done')) continue; /* сообщения в чате пишут пользователь и ИИ */
        for (const a of list) t = t.split(a).join('');
        if (/[а-яё]/.test(t)) left.push(n.textContent.trim().slice(0, 80));
      }
      for (const el of r.querySelectorAll('[aria-label], [placeholder], [title], [alt]'))
        for (const at of ['aria-label', 'placeholder', 'title', 'alt']) {
          let t = (el.getAttribute(at) || '').toLowerCase(); if (!/[а-яё]/.test(t)) continue;
          for (const a of list) t = t.split(a).join('');
          if (/[а-яё]/.test(t)) left.push(`[${at}] ` + el.getAttribute(at).slice(0, 80));
        }
    }
    return [...new Set(left)];
  }, scope);
}

(async () => {
  fs.mkdirSync(out, { recursive: true });
  const srv = spawn('python3', ['-m', 'http.server', String(port), '--bind', '127.0.0.1'], { cwd: root, stdio: 'ignore' });
  let b;
  try {
    await new Promise(r => setTimeout(r, 800));
    b = await chromium.launch();
    const ctx = await b.newContext({ viewport: { width: 400, height: 860 }, deviceScaleFactor: 1, locale: 'ro-RO' });
    await ctx.clock.setFixedTime(new Date(cat.updated + 'T10:00:00'));
    const pg = await ctx.newPage(); const errs = [];
    pg.on('pageerror', e => errs.push('pageerror: ' + e.message));
    pg.on('console', m => { if (m.type() === 'error' && !/ERR_FAILED/.test(m.text())) errs.push('console: ' + m.text()); });
    await ctx.addInitScript({ path: path.join(__dirname, 'mock-claude.js') });
    await ctx.addInitScript({ path: path.join(__dirname, 'mock-db.js') });
    await ctx.addInitScript(([c, l]) => { if (!localStorage.getItem('__mockdb')) localStorage.setItem('__mockdb', JSON.stringify({ 'catalog/kaufland': c, 'catalog/_meta': { updated: c.updated, schedule: 'понедельник и четверг утром (Кишинёв)' }, 'photos/library': l })); }, [cat, lib]);
    await ctx.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort());
    await ctx.route('**/_blob/**', r => r.fulfill({ body: PNG, contentType: 'image/png' }));

    const tour = async (l, words) => {
      for (const [route, word] of Object.entries(words)) {
        await pg.evaluate(r => { location.hash = '#' + r; }, route); await pg.waitForTimeout(350);
        await pg.screenshot({ path: path.join(out, `${l}-${route}.png`), fullPage: true });
        const txt = await pg.textContent('#view');
        check(txt.includes(word), `${l}: раздел ${route} переведён («${word}»)`);
        const left = await russianLeft(pg, '#view, #tabs');
        check(!left.length, `${l}: в разделе ${route} нет русского текста`, left.length ? left : undefined);
        const w = await pg.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.clientWidth]);
        check(w[0] <= w[1], `${l}: ${route} без горизонтальной прокрутки`, w[0] > w[1] ? w : undefined);
      }
    };
    const sheetCheck = async (l, name) => {
      await pg.waitForTimeout(300);
      await pg.screenshot({ path: path.join(out, `${l}-sheet-${name}.png`) });
      const left = await russianLeft(pg, '#sheet');
      check(!left.length, `${l}: окно «${name}» без русского текста`, left.length ? left : undefined);
      await pg.click('#sheet .x'); await pg.waitForTimeout(150);
    };

    // румынский — из языка браузера
    await pg.goto(`http://127.0.0.1:${port}/index.html`); await pg.waitForTimeout(500);
    check(await pg.getAttribute('html', 'lang') === 'ro', 'язык браузера ro → интерфейс на румынском');
    check(/Mâncăm gustos/.test(await pg.textContent('#view')), 'приветствие на румынском');
    await pg.screenshot({ path: path.join(out, 'ro-onb.png'), fullPage: true });
    check(!(await russianLeft(pg, '#view')).length, 'ro: первый шаг регистрации без русского текста', await russianLeft(pg, '#view'));
    await pg.fill('#o-name', 'Ana');
    for (let i = 0; i < 3; i++) { await pg.click('button[data-a=onbNext]'); await pg.waitForTimeout(100); check(!(await russianLeft(pg, '#view')).length, `ro: шаг регистрации ${i + 2} без русского текста`, await russianLeft(pg, '#view')); }
    await pg.click('button.chip:has-text("Linella")'); await pg.click('button.chip:has-text("Kaufland")');
    await pg.click('button[data-a=onbNext]'); await pg.waitForTimeout(100);
    check(!(await russianLeft(pg, '#view')).length, 'ro: шаг бюджета без русского текста', await russianLeft(pg, '#view'));
    await pg.click('button[data-a=onbNext]'); await pg.waitForTimeout(200);
    const prof = await pg.evaluate(() => JSON.parse(localStorage.getItem('smartbasket.v1')).state.profile);
    check(prof.lang === 'ro' && prof.city === 'Chișinău', 'рецепты на румынском, город по-румынски', [prof.lang, prof.city]);

    await pg.click('button[data-a=genSheet] >> nth=0'); await pg.waitForTimeout(200);
    check(!(await russianLeft(pg, '#sheet')).length, 'ro: окно нового меню без русского текста', await russianLeft(pg, '#sheet'));
    await pg.click('button[data-a=gen]'); await pg.waitForTimeout(2000);
    await tour('ro', { home: 'Rămas pentru săptămână', plan: 'Planul de mese', list: 'Cumpărături', stores: 'Magazine și prețuri', profile: 'Limba interfeței' });

    // рецепт: подпись фото, КБЖУ, стоимость
    await pg.evaluate(() => { location.hash = '#plan'; }); await pg.waitForTimeout(200);
    await pg.click('button[data-a=day][data-d="1"]'); await pg.waitForTimeout(200);
    await pg.click('.plan-grid .mc:has-text("Омлет") button[data-a=recipe] >> nth=0'); await pg.waitForTimeout(600);
    const cr = (await pg.textContent('#sheet .cr').catch(() => '')).trim();
    check(/^Foto: .+ \/ Pexels$/.test(cr), 'ro: подпись автора фото', cr);
    const rc = await pg.textContent('#sheet .rc-cost').catch(() => '');
    check(/tot felul/.test(rc) && /1 porție/.test(rc), 'ro: стоимость блюда и порции', rc);
    check(/Valori nutritive/.test(await pg.textContent('#sheet')), 'ro: КБЖУ в рецепте');
    await sheetCheck('ro', 'рецепт');
    await pg.click('button[data-a=replace] >> nth=0'); await sheetCheck('ro', 'замена блюда');
    await pg.evaluate(() => { location.hash = '#list'; }); await pg.waitForTimeout(200);
    await pg.click('[data-a=item] >> nth=0'); await sheetCheck('ro', 'товар в списке');
    await pg.evaluate(() => { location.hash = '#stores'; }); await pg.waitForTimeout(200);
    await pg.click('button[data-a=csvImport]'); await sheetCheck('ro', 'импорт CSV');
    await pg.click('button[data-a=addPrice] >> nth=0'); await sheetCheck('ro', 'добавить цену');
    await pg.click('[data-a=entry] >> nth=0'); await sheetCheck('ro', 'цена магазина');
    await pg.evaluate(() => { location.hash = '#home'; }); await pg.waitForTimeout(200);
    await pg.click('button[data-a=chat] >> nth=0').catch(() => pg.click('[data-a=askChip] >> nth=0'));
    await pg.waitForTimeout(300); await sheetCheck('ro', 'ассистент');

    // переключение на английский в профиле
    await pg.evaluate(() => { location.hash = '#profile'; }); await pg.waitForTimeout(200);
    await pg.selectOption('#p-ui', 'en'); await pg.waitForTimeout(300);
    const tabs = await pg.$$eval('#tabs a span', e => e.map(x => x.textContent));
    check(JSON.stringify(tabs) === JSON.stringify(['Home', 'Plan', 'Shopping', 'Stores', 'Profile']), 'en: нижнее меню', tabs);
    const prof2 = await pg.evaluate(() => JSON.parse(localStorage.getItem('smartbasket.v1')).state);
    check(prof2.settings.lang === 'en' && prof2.profile.lang === 'en' && prof2.profile.city === 'Chișinău', 'en: язык сохранён, язык рецептов следует за интерфейсом', [prof2.settings.lang, prof2.profile.lang, prof2.profile.city]);
    await tour('en', { home: 'Left this week', plan: 'Meal plan', list: 'Shopping', stores: 'Stores and prices', profile: 'Interface language' });
    await pg.evaluate(() => { location.hash = '#list'; }); await pg.waitForTimeout(200);
    await pg.click('[data-a=item] >> nth=0'); await sheetCheck('en', 'item');
    await pg.evaluate(() => { location.hash = '#stores'; }); await pg.waitForTimeout(200);
    await pg.click('[data-a=entry] >> nth=0'); await sheetCheck('en', 'store price');

    // язык сохраняется после перезагрузки
    await pg.reload(); await pg.waitForTimeout(800);
    check(await pg.getAttribute('html', 'lang') === 'en' && (await pg.textContent('#tabs')).includes('Shopping'), 'en: язык сохраняется после перезагрузки');

    // обратно на русский
    await pg.evaluate(() => { location.hash = '#profile'; }); await pg.waitForTimeout(200);
    await pg.selectOption('#p-ui', 'ru'); await pg.waitForTimeout(300);
    check((await pg.textContent('#tabs')).includes('Главная') && /Язык интерфейса/.test(await pg.textContent('#view')), 'ru: обратно на русский');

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
