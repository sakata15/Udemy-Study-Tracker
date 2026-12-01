const CACHE_NAME = 'udemy-tracker-auto-cache';
const ASSETS = [
  './',
  './index.html',
  './css/style.css',
  './js/app.js',
  './js/storage.js',
  './js/ui.js',
  './manifest.json'
];

// インストール時に最低限のファイルをキャッシュし、待機せず即座に有効化
self.addEventListener('install', event => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache => cache.addAll(ASSETS))
  );
});

// 古いバージョンのキャッシュがあれば自動削除して制御を引き継ぐ
self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(key => key !== CACHE_NAME).map(key => caches.delete(key)))
    ).then(() => self.clients.claim())
  );
});

// ネットワーク優先（オンラインなら常に最新を取得＆キャッシュ更新、オフライン時のみキャッシュを使用）
self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return;

  event.respondWith(
    fetch(event.request)
      .then(networkResponse => {
        const cloned = networkResponse.clone();
        caches.open(CACHE_NAME).then(cache => cache.put(event.request, cloned));
        return networkResponse;
      })
      .catch(() => caches.match(event.request))
  );
});