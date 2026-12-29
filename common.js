/* 가족여행 공용 기능 — 화면 밝기, 여행 날짜 계산, 하루 이야기와 사진, 사진 크게 보기 */
const $ = (s, el=document) => el.querySelector(s);
const $$ = (s, el=document) => [...el.querySelectorAll(s)];
const esc = s => String(s).replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));

/* 화면 밝기 (모든 여행편이 같은 설정을 써요) */
const isDark = () => (document.documentElement.dataset.theme || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light')) === 'dark';
try { const t = JSON.parse(localStorage.getItem('fuk26:theme')); if (t) document.documentElement.dataset.theme = t; } catch(e) {}
const labelTheme = () => $$('[data-theme-toggle]').forEach(b => b.textContent = isDark() ? '밝은 화면' : '어두운 화면');
document.addEventListener('DOMContentLoaded', labelTheme);
document.addEventListener('click', e => {
  if (!e.target.closest('[data-theme-toggle]')) return;
  const next = isDark() ? 'light' : 'dark';
  document.documentElement.dataset.theme = next;
  try { localStorage.setItem('fuk26:theme', JSON.stringify(next)); } catch(err) {}
  labelTheme();
});

const yen = n => '¥' + Math.round(n).toLocaleString('ja-JP');
const mapBtn = q => q ? `<a class="btn" target="_blank" rel="noopener" href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}">지도</a>` : '';

/* 여행이 지금 어디쯤인지 — i: 며칠째(0 = 1일차, 음수 = 출발 전), over: 집에 도착할 시각이 지났는지 */
const dateOf = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const gap = (a, b) => Math.round((b - a) / 86400000);
const tripState = t => { const n = new Date(), today = new Date(n.getFullYear(), n.getMonth(), n.getDate());
  return {i:gap(dateOf(t.start), today), days:gap(dateOf(t.start), dateOf(t.end)) + 1, over:n >= new Date(`${t.end}T${t.endTime || '23:59'}`)}; };
const fmtDate = s => { const d = dateOf(s); return `${d.getMonth()+1}월 ${d.getDate()}일(${'일월화수목금토'[d.getDay()]})`; };
const photosOf = t => t.days.flatMap(d => d.items.flatMap(x => x.photos || []));

/* 사진: 목록에는 photos/t/의 작은 사진을, 크게 볼 때는 photos/의 원본을 써요.
   한 장이면 중요한 곳(big)은 크게, 아니면 설명 옆에 작게. trio:true인 세 장은 자르지 않고 나란히 놓아요 */
/* 사진 주소. 잠근 사이트에서는 lock.js가 암호를 풀어 주는 함수로 바꿔요 */
let photoURL = path => Promise.resolve(path);
/* data-src 사진은 화면 가까이 왔을 때 불러와요. 화면을 새로 그리면 showPhotos를 불러요 */
const near = new IntersectionObserver(es => es.forEach(e => { if (!e.isIntersecting) return;
  near.unobserve(e.target); photoURL(e.target.dataset.src).then(u => { e.target.src = u; }, () => {}); }), {rootMargin:'800px'});
const showPhotos = root => $$('img[data-src]:not([src])', root).forEach(im => near.observe(im));
addEventListener('online', () => showPhotos(document));
const thumb = (base, src) => `${base}photos/t/${src}.jpg`;
const photoHTML = (p, base) => `<figure class="${p.tall ? 'tall' : ''}"><button type="button" data-full="${esc(`${base}photos/${p.src}.jpg`)}" data-cap="${esc(p.cap)}" aria-label="${esc(p.cap)} 크게 보기"><img data-src="${esc(thumb(base, p.src))}" alt=""></button><figcaption>${esc(p.cap)}</figcaption></figure>`;
function photosHTML(list, base, big){
  if (!list) return '';
  const trio = list.filter(p => p.trio), rest = list.filter(p => !p.trio);
  const box = (cls, l) => l.length ? `<div class="pics ${cls}">${l.map(p => photoHTML(p, base)).join('')}</div>` : '';
  return box('trio', trio) + box(rest.length > 1 ? 'pair' : big && !trio.length ? 'one' : 'side', rest);
}

/* 하루 이야기: 들른 곳마다 시각, 이야기, 사진을 한자리에. money: 쓴 돈 표시, pins: 지도 번호, next: 다음 일정 강조 */
const paidHTML = l => l.map(s => `<p class="paid"><b>${s.est ? '예상 ' : ''}${yen(s.y)}</b> ${l.length > 1 ? esc(s.what) + ', ' : ''}${esc(s.by)}${s.own ? ' (개인 지출)' : ''}</p>`).join('');
function storyHTML(d, base, {money, pins, next} = {}){
  let n = 0;
  return `${d.intro ? `<p class="intro">${esc(d.intro)}</p>` : ''}<ol class="story">${d.items.map(x => {
    const time = x.t ? `<time>${esc(x.t)}</time>` : '', paid = money && x.spend ? paidHTML(x.spend) : '';
    if (x.move) return `<li class="mv"><div>${time}</div><div><p><b>${esc(x.move)}</b> ${esc(x.text)}</p>${paid}</div></li>`;
    return `<li class="${x.key ? 'key' : ''} ${x === next ? 'next' : ''}"><div>${time}${pins && x.ll ? `<span class="pin" aria-hidden="true">${++n}</span>` : ''}</div>
      <div><div class="hd"><h3>${x === next ? '<span class="lab">다음 일정</span>' : ''}${esc(x.name)}</h3>${money ? mapBtn(x.q) : ''}</div>${x.text ? `<p>${esc(x.text)}</p>` : ''}${paid}</div>${photosHTML(x.photos, base, x.key)}</li>`; }).join('')}</ol>`;
}

/* 사진 크게 보기: 같은 [data-gallery] 안의 사진을 넘겨 봐요 */
let lb = null, shots = [], shot = 0;
function showShot(n){
  shot = (n + shots.length) % shots.length;
  const {full, cap} = shots[shot].dataset;
  const im = $('img', lb), at = shot, put = u => { if (at === shot) im.src = u; };
  im.removeAttribute('src'); // 원본을 못 받으면(오프라인) 저장해 둔 작은 사진으로
  const small = () => photoURL(full.replace('photos/', 'photos/t/')).then(put, () => {});
  im.onerror = () => { im.onerror = null; small(); };
  photoURL(full).then(put, small);
  im.alt = cap; $('.cap', lb).textContent = cap; $('.no', lb).textContent = `${shot + 1} / ${shots.length}`;
}
function makeLightbox(){
  lb = document.createElement('dialog'); lb.className = 'lb'; lb.setAttribute('aria-label', '사진 크게 보기');
  lb.innerHTML = '<div class="in"><div class="bar"><span class="no num"></span><button type="button" data-close>닫기</button></div><div class="stage"><img alt=""></div><div><p class="cap"></p><div class="nav"><button type="button" data-step="-1">이전</button><button type="button" data-step="1">다음</button></div></div></div>';
  document.body.append(lb);
  lb.addEventListener('click', e => { if (e.target.closest('[data-close]')) lb.close(); const s = e.target.closest('[data-step]'); if (s) showShot(shot + +s.dataset.step); });
  lb.addEventListener('keydown', e => { if (e.key === 'ArrowLeft') showShot(shot - 1); if (e.key === 'ArrowRight') showShot(shot + 1); });
  // 닫기 버튼으로 닫으면 열 때 넣은 방문 기록도 함께 지워요
  lb.addEventListener('close', () => { if (history.state && history.state.photo) history.back(); });
  let x0 = null; const st = $('.stage', lb);
  st.addEventListener('touchstart', e => { x0 = e.touches.length === 1 ? e.touches[0].clientX : null; }, {passive:true});
  st.addEventListener('touchend', e => { if (x0 === null) return; const d = e.changedTouches[0].clientX - x0; x0 = null; if (Math.abs(d) > 50) showShot(shot + (d < 0 ? 1 : -1)); });
}
document.addEventListener('click', e => {
  const b = e.target.closest('[data-full]'); if (!b) return;
  if (!lb) makeLightbox();
  shots = $$('[data-full]', b.closest('[data-gallery]') || document); showShot(shots.indexOf(b));
  history.pushState({photo:true}, ''); lb.showModal();
});
/* 뒤로가기를 누르면 페이지를 나가지 않고 사진만 닫아요 */
addEventListener('popstate', () => { if (lb && lb.open) lb.close(); });
