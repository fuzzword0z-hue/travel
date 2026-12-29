/* 가족여행 공용 기능 — 화면 밝기, 하루 이야기·사진, 사진 크게 보기 */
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

/* 하루 이야기: '7:50 …'처럼 시각으로 시작하면 왼쪽에 시각을 따로 보여줘요 */
const diaryHTML = list => `<ul class="diary">${(list || []).map(x => {
  const m = x.match(/^(\d{1,2}:\d\d) (.+)$/);
  return m ? `<li><time>${m[1]}</time><span>${esc(m[2])}</span></li>` : `<li><span class="full">${esc(x)}</span></li>`; }).join('')}</ul>`;
/* 사진: base는 여행편 폴더 경로. 목록에는 photos/t/의 작은 사진을 써요.
   tall:true인 세로 사진은 잇달아 놓으면 한 줄에 3장씩, 자르지 않고 나란히 보여줘요 */
const photoHTML = (p, base) => `<figure><button type="button" data-full="${esc(base + p.src)}" data-cap="${esc(p.cap)}" aria-label="${esc(p.cap)} 크게 보기"><img loading="lazy" src="${esc(base + p.src.replace('photos/', 'photos/t/'))}" alt=""></button><figcaption>${esc(p.cap)}</figcaption></figure>`;
const photosHTML = (list, base='') => !list || !list.length ? '' : `<div class="photos">${list.map((p, i) => {
  const open = p.tall && !(list[i-1] || {}).tall, close = p.tall && !(list[i+1] || {}).tall;
  return (open ? '<div class="trio">' : '') + photoHTML(p, base) + (close ? '</div>' : ''); }).join('')}</div>`;

/* 사진 크게 보기: 같은 [data-gallery] 안의 사진을 넘겨 봐요 */
let lb = null, shots = [], shot = 0;
function showShot(n){
  shot = (n + shots.length) % shots.length;
  const {full, cap} = shots[shot].dataset;
  $('img', lb).src = full; $('img', lb).alt = cap; $('.cap', lb).textContent = cap; $('.no', lb).textContent = `${shot + 1} / ${shots.length}`;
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
