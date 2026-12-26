// 오프라인 지원: 한 번 열어두면 데이터가 없어도 페이지가 열려요.
// 새 여행편을 추가하면 아래 TRIPS에 폴더 이름을 넣고 CACHE 버전을 올려주세요.
const CACHE = 'family-trip-v53';
const TRIPS = ['fukuoka'];
const FILES = ['./', './index.html', './manifest.webmanifest', './icon.svg', './og-image.jpg',
  ...TRIPS.flatMap(t => [`./${t}/`, `./${t}/index.html`]), './fukuoka/photos/d1-nakasu-night.jpg', './fukuoka/photos/d1-ichiran.jpg', './fukuoka/photos/d1-penguin-bakery.jpg'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// 네트워크 우선: 온라인이면 최신 내용을 받고 캐시를 갱신, 오프라인이면 캐시에서 열기
self.addEventListener('fetch', e => {
  const req = e.request;
  const url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin) return;
  const trip = TRIPS.find(t => url.pathname.includes(`/${t}/`));
  e.respondWith(
    fetch(req)
      .then(res => {
        const copy = res.clone();
        caches.open(CACHE).then(c => c.put(req, copy));
        return res;
      })
      .catch(() => caches.match(req).then(r => r || caches.match(trip ? `./${trip}/index.html` : './index.html')))
  );
});
