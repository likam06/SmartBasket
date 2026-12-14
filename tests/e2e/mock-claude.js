// Подмена window.claude для локальных тестов: ИИ отвечает заготовленными данными, без сети
(() => {
  const R = (t, ing, serv = 2, min = 30) => ({ t, min, diff: 1, serv, ing });
  const B = [Object.assign(R('Овсянка с яблоком', [{ i: 'oats', q: 160, u: 'g' }, { i: 'apple', q: 2, u: 'pcs' }, { i: 'sugar', q: 20, u: 'g' }], 2, 15), { ph: 'px1350509' }),
             Object.assign(R('Омлет с помидорами', [{ i: 'eggs', q: 4, u: 'pcs' }, { i: 'tomato', q: 200, u: 'g' }, { i: 'oil', q: 15, u: 'ml' }], 2, 15), { ph: 'px18178737' }),
             Object.assign(R('Гречка с луком', [{ i: 'buckwheat', q: 160, u: 'g' }, { i: 'onion', q: 1, u: 'pcs' }, { i: 'oil', q: 15, u: 'ml' }], 2, 20), { ph: 'px9269369' })];
  const L = [R('Куриный суп с вермишелью', [{ i: 'chicken_thigh', q: 500, u: 'g' }, { i: 'potato', q: 400, u: 'g' }, { i: 'carrot', q: 1, u: 'pcs' }, { i: 'pasta', q: 80, u: 'g' }, { i: 'greens', q: 1, u: 'pcs' }, { i: 'salt', q: 5, u: 'g' }], 4, 50),
             R('Мамалыга с брынзой', [{ i: 'cornmeal', q: 250, u: 'g' }, { i: 'brynza', q: 200, u: 'g' }, { i: 'sour_cream', q: 150, u: 'g' }], 2, 30),
             Object.assign(R('Плов с курицей', [{ i: 'chicken_fillet', q: 500, u: 'g' }, { i: 'rice', q: 300, u: 'g' }, { i: 'carrot', q: 2, u: 'pcs' }, { i: 'onion', q: 1, u: 'pcs' }, { i: 'garlic', q: 30, u: 'g' }, { n: 'Зира', q: 3, u: 'g', p: 400, a: [], kb: [375, 18, 22, 44] }], 4, 60), { ph: 'px9553315' })];
  const D = [R('Тушёная капуста с сосисками', [{ i: 'cabbage', q: 800, u: 'g' }, { i: 'sausages', q: 300, u: 'g' }, { i: 'tomato_paste', q: 40, u: 'g' }], 2, 40),
             Object.assign(R('Рыбные котлеты с пюре', [{ i: 'hake', q: 500, u: 'g' }, { i: 'potato', q: 600, u: 'g' }, { i: 'eggs', q: 1, u: 'pcs' }, { i: 'onion', q: 1, u: 'pcs' }], 2, 45), { ph: 'px5741440' })];
  const days = [...Array(7)].map((_, d) => ({ d, meals: [
    { type: 'breakfast', r: B[d % 3] },
    d % 2 === 0 ? { type: 'lunch', r: L[(d / 2) % 3] } : { type: 'lunch', same: (d - 1) + '-lunch' },
    { type: 'dinner', r: D[d % 2] }] }));
  const PLAN = { days, prices: { oats: 30, apple: 18, sugar: 18, eggs: 2.5, tomato: 35, oil: 32, buckwheat: 28, onion: 12, chicken_thigh: 70, potato: 10, carrot: 12, pasta: 30, greens: 8, salt: 6, cornmeal: 20, brynza: 120, sour_cream: 70, chicken_fillet: 95, rice: 26, garlic: 60, cabbage: 9, sausages: 110, tomato_paste: 60, hake: 90 }, note: 'Суп и плов готовятся на 2 дня, основа — крупы и сезонные овощи.' };
  const log = window.__log = [];
  async function respond(input) {
    const p = typeof input === 'string' ? input : input.map(x => x.content).join('\n---\n');
    log.push(p.slice(0, 80) + (p.includes('Перепиши шаги без этого') ? ' [retry]' : ''));
    if (Array.isArray(input)) return { reply: 'Заменил ужин в среду на более дешёвое блюдо.', actions: [{ replace: { d: 2, type: 'dinner', r: R('Чечевичный суп', [{ i: 'lentils', q: 250, u: 'g' }, { i: 'carrot', q: 1, u: 'pcs' }, { i: 'onion', q: 1, u: 'pcs' }], 2, 35) } }, { prices: { lentils: 30 } }] };
    if (p.startsWith('Ты — диетолог')) return JSON.parse(JSON.stringify(PLAN));
    if (p.includes('нарушают ограничения')) return { replace: [{ d: 2, type: 'lunch', r: R('Фасолевый суп', [{ i: 'beans', q: 250, u: 'g' }, { i: 'potato', q: 300, u: 'g' }, { i: 'carrot', q: 1, u: 'pcs' }], 4, 60) }], prices: { beans: 35 } };
    if (p.includes('дороже бюджета')) return { replace: [{ d: 1, type: 'dinner', r: R('Картофель с капустой', [{ i: 'potato', q: 600, u: 'g' }, { i: 'cabbage', q: 400, u: 'g' }], 2, 30) }], note: 'дешевле' };
    if (p.includes('Подбери 3 разных варианта') || p.includes('Предложи 3 блюда')) return { options: [
      { r: R('Макароны по-флотски', [{ i: 'pasta', q: 300, u: 'g' }, { i: 'mince', q: 300, u: 'g' }, { i: 'onion', q: 1, u: 'pcs' }], 2, 25), why: 'Быстро и сытно' },
      { r: R('Сырники', [{ i: 'cottage', q: 400, u: 'g' }, { i: 'eggs', q: 1, u: 'pcs' }, { i: 'flour', q: 60, u: 'g' }], 2, 25), why: 'Должен быть отфильтрован (молочное)' },
      { r: R('Рагу из кабачков', [{ i: 'zucchini', q: 600, u: 'g' }, { i: 'carrot', q: 1, u: 'pcs' }, { i: 'tomato', q: 2, u: 'pcs' }], 2, 35), why: 'Сезонно и дёшево' }], prices: { mince: 85, zucchini: 15 } };
    // у гречки в шагах «всплывает» яйцо: проверка шагов должна это поймать даже после повторного запроса
    if (p.includes('пошаговый рецепт') && p.includes('«Гречка с луком»')) return { steps: ['Промойте гречку и залейте водой 1:2.', 'Обжарьте лук 5 минут на среднем огне.', 'Подавайте с жареным яйцом.'], tip: '' };
    if (p.includes('пошаговый рецепт')) return { steps: ['Нарежьте овощи кубиком 1 см.', 'Обжарьте лук 5 минут на среднем огне.', 'Добавьте остальное и тушите 20 минут.'], tip: 'Остатки храните в холодильнике до 2 дней.' };
    if (p.includes('замени ингредиент')) return { to: { i: 'chicken_thigh', q: 500, u: 'g' }, why: 'Бёдра дешевле филе и сочнее', price: 70 };
    if (p.includes('чек, ценники')) return { store: 'Linella', date: '2026-12-10', items: [{ i: 'potato', name: 'Картофель', price: 9.5, size: 1 }, { i: 'rice', name: 'Рис круглый 1кг', price: 24.9, size: 1, promo: true, reg: 29.9, until: '2026-12-20' }] };
    return {};
  }
  const sample = async (input, o) => ({ text: JSON.stringify(await respond(input)), truncated: false });
  sample.json = async (input, o) => { const v = await respond(input); const t = JSON.stringify(v); if (o?.onText) { await new Promise(r => setTimeout(r, 50)); o.onText({ text: t.slice(0, t.length / 2), delta: '' }); o.onText({ text: t, delta: '' }); } return v; };
  sample.limits = async () => ({ maxPromptBytes: 262144, images: { maxCount: 4, maxInputBytes: 5e6, mediaTypes: ['image/jpeg', 'image/png'] }, tools: { maxCount: 8 } });
  window.claude = { use: async n => n === 'sample' ? sample : null };
})();
