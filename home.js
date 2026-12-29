/* 첫 화면 — 여행편마다 있는 data.js를 읽어 카드와 여행 리포트를 그려요 */
$('#who').textContent = `${Object.values(window.TRIP_DATA)[0].who}. 우리 가족 여행 모음`;
const TRIPS = Object.entries(window.TRIP_DATA).map(([path, t]) => ({path, ...t, s:tripState(t)})).sort((a,b) => dateOf(b.start) - dateOf(a.start));
const now = new Date(), when = t => `${fmtDate(t.start)} – ${fmtDate(t.end)}`;

/* ---------- 여행편 ---------- */
function card(t){
  const {i, days, over} = t.s, [cls, st] = over ? ['', '다녀왔어요'] : i < 0 ? ['', `${-i}일 남았어요`] : ['hot', `여행 중 · ${i+1}일차`];
  return `<a class="trip" href="${esc(t.path)}"><img data-src="${esc(`${t.path}photos/${t.photo}.jpg`)}" alt="">
    <span class="tag ${cls}">${st}</span><h2>${esc(t.title)}</h2>
    <p>${when(t)}, ${days-1}박 ${days}일</p><p class="muted">${t.tags.map(esc).join(' · ')}</p>
    <span class="btn go">${over ? '여행 돌아보기' : '일정 보기'}</span></a>`;
}
const up = TRIPS.filter(t => !t.s.over).reverse(), past = TRIPS.filter(t => t.s.over);
$('#viewTrips').innerHTML = up.map(card).join('') + (up.length && past.length ? '<h2>다녀온 여행</h2>' : '') + past.map(card).join('')
  + (up.length ? '' : '<p class="empty">다음 여행을 계획하면 맨 위에 생겨요.</p>');

/* ---------- 여행 리포트 (사진첩) ----------
   날짜별로 사진만 모아요. 이야기, 지도, 쓴 돈은 여행편 화면에 있어요. 최근 여행이 먼저, 첫 번째만 펼쳐요 */
function albumHTML(d, base){
  const all = d.items.flatMap(x => x.photos || []), pic = p => photoHTML(p, base), trio = all.filter(p => p.trio);
  return `<div class="pics album">${all.map(p => p === trio[0] ? `<div class="trio">${trio.map(pic).join('')}</div>` : p.trio ? '' : pic(p)).join('')}</div>`;
}
const REPORTS = TRIPS.filter(t => photosOf(t).length);
$('#viewReports').innerHTML = REPORTS.map((t, ri) => `<details class="fold rep" ${ri === 0 ? 'open' : ''}>
    <summary><img data-src="${esc(thumb(t.path, t.photo))}" alt="">
      <span><span class="rt">${esc(t.title)}</span><span class="muted">${when(t)}<br>사진 ${photosOf(t).length}장</span></span></summary>
    <div data-gallery>${t.days.map((d,i) => `<section class="day"><span class="tag">${i+1}일차, ${d.date} (${d.dow})</span><h2>${esc(d.title)}</h2>
        ${albumHTML(d, t.path)}<p class="more"><a class="textbtn" href="${esc(t.path)}#day${i+1}">${i+1}일차 이야기 보기</a></p></section>`).join('')}
    </div></details>`).join('') || '<p class="empty">여행을 다녀오면 사진이 여기에 모여요.</p>';

showPhotos(document);

const showSeg = (rep, push) => {
  if (push && rep === !$('#viewReports').hidden) return;
  $('#viewTrips').hidden = rep; $('#viewReports').hidden = !rep;
  $('#segTrips').setAttribute('aria-selected', !rep); $('#segReports').setAttribute('aria-selected', rep);
  if (push) history.pushState(null, '', rep ? '#reports' : location.pathname + location.search);
};
$('#segTrips').onclick = () => showSeg(false, true);
$('#segReports').onclick = () => showSeg(true, true);
const fromHash = () => showSeg(location.hash === '#reports');
addEventListener('popstate', fromHash); fromHash();
/* 켜 둔 채 날짜가 바뀌면 새로 열어요 */
document.addEventListener('visibilitychange', () => { if (!document.hidden && new Date().toDateString() !== now.toDateString()) location.reload(); });

if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
