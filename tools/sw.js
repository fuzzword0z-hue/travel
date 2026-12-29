// 오프라인 지원 (tools/build.mjs가 목록을 채워요). 저장하는 것은 모두 암호화된 파일이에요.
const CACHE = 'family-trip-__VERSION__', PHOTOS = 'family-photos';
const FILES = __FILES__, SMALL = __SMALL__, ALL = __ALL__;
const TRIPS = __TRIPS__;

self.addEventListener('install', e => {
  const pages = caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, {cache:'reload'}))));
  // 사진 이름은 내용이 바뀌면 함께 바뀌어요. 이미 받은 사진은 다시 받지 않아요
  const photos = caches.open(PHOTOS).then(c => Promise.allSettled(SMALL.map(async f => await c.match(f) || c.add(f))));
  e.waitUntil(pages.then(() => photos).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith('family-') && k !== CACHE && k !== PHOTOS) await caches.delete(k);
  const c = await caches.open(PHOTOS), keep = new Set(ALL.map(f => new URL(f, location).href));
  for (const r of await c.keys()) if (!keep.has(r.url)) await c.delete(r);
  await self.clients.claim();
})()));

self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url), photo = url.pathname.includes('/p/');
  if (req.method !== 'GET' || url.origin !== location.origin) return;
  const load = () => fetch(req).then(res => {
    if (res.ok){ const copy = res.clone(); caches.open(photo ? PHOTOS : CACHE).then(c => c.put(req, copy)); }
    return res;
  });
  if (photo) return e.respondWith(caches.match(req).then(r => r || load()));
  const trip = TRIPS.find(t => url.pathname.includes(`/${t}`));
  e.respondWith(load().catch(() => caches.match(req).then(r => r || (req.mode === 'navigate' ? caches.match(`./${trip || ''}index.html`) : Response.error()))));
});
