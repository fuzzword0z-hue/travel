// 오프라인 지원: 한 번 열어두면 데이터가 없어도 페이지와 사진이 보여요.
// 새 여행편을 추가하면 TRIPS에 폴더 이름을 넣어요. 파일을 고치면 CACHE 숫자를 올려요.
const CACHE = 'family-trip-v88';
const TRIPS = ['fukuoka'];
importScripts(...TRIPS.map(t => `./${t}/data.js`));
const FILES = ['./', './index.html', './common.css?v=4', './common.js?v=5', './home.js?v=1', './trip.css?v=1', './trip.js?v=2', './manifest.webmanifest', './icon.svg', './icon-180.png', './icon-192.png', './icon-512.png', './og-image.jpg',
  ...TRIPS.flatMap(t => [`./${t}/`, `./${t}/index.html`, `./${t}/data.js`])];
// 목록에 보이는 작은 사진은 전부, 원본은 카드에 쓰는 대표 사진만 미리 받아요 (나머지 원본은 크게 본 것만 남아요)
const PHOTOS = Object.entries(self.TRIP_DATA).flatMap(([path, t]) => [`./${path}photos/${t.photo}.jpg`,
  ...t.days.flatMap(d => d.items.flatMap(x => (x.photos || []).map(p => `./${path}photos/t/${p.src}.jpg`)))]);

self.addEventListener('install', e => {
  // 사진 몇 장을 못 받아도 페이지는 새 버전으로 바뀌어요. 못 받은 사진은 볼 때 다시 받아요
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES).then(() => Promise.allSettled(PHOTOS.map(p => c.add(p))))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// 사진은 저장한 것부터(바뀌지 않으니까), 나머지는 네트워크부터 받고 안 되면 저장한 것으로
self.addEventListener('fetch', e => {
  const req = e.request;
  const url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin) return;
  const load = () => fetch(req).then(res => {
    if (res.ok){ const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
    return res;
  });
  if (url.pathname.includes('/photos/')) return e.respondWith(caches.match(req).then(r => r || load()));
  const trip = TRIPS.find(t => url.pathname.includes(`/${t}/`));
  e.respondWith(load().catch(() => caches.match(req).then(r => r || (req.mode === 'navigate' ? caches.match(trip ? `./${trip}/index.html` : './index.html') : Response.error()))));
});
