// 오프라인 지원: 한 번 열어두면 데이터가 없어도 페이지와 사진이 보여요.
// 새 여행편을 추가하면 TRIPS에 폴더 이름을 넣어요. 파일을 고치면 CACHE 숫자를 올려요.
// 사진은 ALBUM에 따로 두어 다시 받지 않아요. 사진을 바꿀 때는 파일 이름도 새로 지어요.
const CACHE = 'family-trip-v91', ALBUM = 'family-photos';
const TRIPS = ['fukuoka'];
importScripts(...TRIPS.map(t => `./${t}/data.js`));
const FILES = ['./', './index.html', './common.css?v=6', './common.js?v=7', './home.js?v=2', './trip.css?v=2', './trip.js?v=3', './manifest.webmanifest', './icon.svg', './icon-180.png', './icon-192.png', './icon-512.png', './og-image.jpg',
  ...TRIPS.flatMap(t => [`./${t}/`, `./${t}/index.html`, `./${t}/data.js`])];
// 목록에 보이는 작은 사진은 전부, 원본은 카드에 쓰는 대표 사진만 미리 받아요 (나머지 원본은 크게 본 것만 남아요)
const PHOTOS = Object.entries(self.TRIP_DATA).flatMap(([path, t]) => [`./${path}photos/${t.photo}.jpg`,
  ...t.days.flatMap(d => d.items.flatMap(x => (x.photos || []).map(p => `./${path}photos/t/${p.src}.jpg`)))]);

self.addEventListener('install', e => {
  const pages = caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, {cache:'reload'}))));
  // 없는 사진만 받아요. 몇 장을 못 받아도 페이지는 새 버전으로 바뀌고, 못 받은 사진은 볼 때 받아요
  const photos = caches.open(ALBUM).then(c => Promise.allSettled(PHOTOS.map(async p => await c.match(p) || c.add(p))));
  e.waitUntil(pages.then(() => photos).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith('family-') && k !== CACHE && k !== ALBUM) await caches.delete(k);
  // 이제 쓰지 않는 사진은 지워요 (크게 본 원본도 이름으로 찾아요)
  const c = await caches.open(ALBUM), keep = new Set(PHOTOS.map(p => p.split('/').pop()));
  for (const r of await c.keys()) if (!keep.has(r.url.split('/').pop())) await c.delete(r);
  await self.clients.claim();
})()));

// 사진은 저장한 것부터(바뀌지 않으니까), 나머지는 네트워크부터 받고 안 되면 저장한 것으로
self.addEventListener('fetch', e => {
  const req = e.request;
  const url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin) return;
  const photo = url.pathname.includes('/photos/');
  const load = () => fetch(req).then(res => {
    if (res.ok){ const copy = res.clone(); caches.open(photo ? ALBUM : CACHE).then(c => c.put(req, copy)); }
    return res;
  });
  if (photo) return e.respondWith(caches.match(req).then(r => r || load()));
  const trip = TRIPS.find(t => url.pathname.includes(`/${t}/`));
  e.respondWith(load().catch(() => caches.match(req).then(r => r || (req.mode === 'navigate' ? caches.match(trip ? `./${trip}/index.html` : './index.html') : Response.error()))));
});
