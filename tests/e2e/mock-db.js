// Подмена базы артефакта (window.claude.use("db")) на localStorage для локальных тестов
(() => {
  const K = '__mockdb';
  const load = () => JSON.parse(localStorage.getItem(K) || '{}');
  const put = o => localStorage.setItem(K, JSON.stringify(o));
  const snapDoc = (id, v) => ({ id, exists: v != null, data: () => v ? Object.freeze(JSON.parse(JSON.stringify(v))) : undefined, metadata: { fromCache: false } });
  const db = {
    doc: path => ({ get: async () => snapDoc(path.split('/').pop(), load()[path]), set: async v => { const o = load(); o[path] = JSON.parse(JSON.stringify(v)); put(o); }, delete: async () => { const o = load(); delete o[path]; put(o); } }),
    collection: path => ({
      get: async () => { const o = load(); const docs = Object.entries(o).filter(([k]) => k.startsWith(path + '/')).map(([k, v]) => snapDoc(k.slice(path.length + 1), v)); return { docs, empty: !docs.length, size: docs.length, metadata: { fromCache: false } }; },
      doc: id => ({ set: async v => { const o = load(); o[path + '/' + id] = v; put(o); }, delete: async () => { const o = load(); delete o[path + '/' + id]; put(o); } })
    })
  };
  const prev = window.claude.use;
  // владелец приложения — если в localStorage стоит __owner (так тест раздела «Управление» входит как владелец)
  const owner = () => localStorage.getItem('__owner') === '1';
  const user = { id: async () => 'u1', isOwner: async () => owner() };
  // загрузка файлов: записывает id в __assets, чтобы тест видел загрузку и удаление
  const list = () => JSON.parse(localStorage.getItem('__assets') || '[]');
  const assets = {
    upload: async b => { const id = 'a' + Date.now().toString(16); localStorage.setItem('__assets', JSON.stringify([...list(), { id, size: b.size, type: b.type }])); return { id, url: '/_blob/' + id, sizeBytes: b.size, contentType: b.type }; },
    delete: async id => localStorage.setItem('__assets', JSON.stringify(list().filter(x => x.id !== id))),
    list: async () => ({ assets: list(), usage: {} })
  };
  window.claude = { use: async n => n === 'db' ? db : n === 'user' ? user : n === 'assets' ? (owner() ? assets : null) : prev(n) };
})();
