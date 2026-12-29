/* 여행편 화면 — 같은 폴더의 data.js를 읽어 홈, 리포트(여행 중에는 일정), 쓴 돈, 준비물을 그려요.
   여행 전·중에는 다음 일정과 예상 금액을, 집에 도착한 뒤에는 기록과 정산을 보여줘요 */
const T = Object.values(window.TRIP_DATA)[0], DAYS = T.days;
const store = {
  get(k, d){ try{ const v = localStorage.getItem(T.key + k); return v ? JSON.parse(v) : d; }catch(e){ return d; } },
  set(k, v){ try{ localStorage.setItem(T.key + k, JSON.stringify(v)); }catch(e){} }
};
const NOW = tripState(T), OVER = NOW.over, today = !OVER && NOW.i >= 0 && NOW.i < DAYS.length ? NOW.i : -1;
let curDay = Math.max(0, today);
const fold = (title, body, amt = '') => `<details class="fold"><summary>${title}${amt ? `<span class="amt">${amt}</span>` : ''}</summary><div class="in">${body}</div></details>`;
const ledger = rows => `<ul class="ledger">${rows.map(([t, v, small, cls]) => `<li class="${cls || ''}"><span>${esc(t)}${small ? `<small>${esc(small)}</small>` : ''}</span><b>${v}</b></li>`).join('')}</ul>`;

/* ---------- 화면 틀 ---------- */
const TIPS = `<div class="folds">${T.tips.map(([t, h]) => fold(t, h)).join('')}</div>`;
$('#app').innerHTML = `
<section id="tab-home" class="view">
  <div class="topbar"><a class="textbtn back" href="../">가족여행</a><button class="textbtn" type="button" data-theme-toggle>어두운 화면</button></div>
  <h1 style="padding:0">${esc(T.title)}</h1>
  <p class="lead">${T.start.slice(0, 4)}년 ${fmtDate(T.start)} – ${fmtDate(T.end)}, ${DAYS.length - 1}박 ${DAYS.length}일</p>
  <div class="now" id="now"></div>
  <h2>${OVER ? '날짜별 기록' : '날짜별 일정'}</h2><div id="qdays"></div>
  <h2>항공 · 숙소</h2>
  <dl class="facts">${T.flights.map(([k, at, from, to]) => `<dt>${esc(k)}</dt><dd><p><b class="num">${esc(at)}</b> ${esc(from)}</p><p class="muted">${esc(to)}</p></dd>`).join('')}
    <dt>숙소</dt><dd class="withbtn"><div><p><b>${esc(T.hotel.name)}</b></p><p class="muted">${esc(T.hotel.addr)}</p><p class="muted">${esc(T.hotel.near)}</p></div>${mapBtn(T.hotel.q)}</dd></dl>
  ${OVER ? '' : `<h2>이동할 때</h2>${TIPS}`}
  <div style="margin-top:36px;border-top:1px solid var(--line)">${fold('홈 화면에 추가하고 데이터 없이 보기', `<ul class="plain">
    <li>한 번 열어 두면 데이터가 없어도 이야기와 사진이 보여요. 지도만 인터넷이 필요해요.</li>
    <li>아이폰은 Safari 공유 버튼, 안드로이드는 Chrome 메뉴에서 <b>홈 화면에 추가</b>를 누르면 앱처럼 쓸 수 있어요.</li></ul>`)}</div>
</section>
<section id="tab-plan" class="view" hidden>
  <h1>${OVER ? '여행 리포트' : '일정'}</h1>
  <div class="tabs" id="dayBtns" role="tablist" aria-label="날짜"></div>
  <div id="dayView" data-gallery></div>
  <h2>이날 다닌 길</h2>
  <div id="routeMap" class="route-map" role="img" aria-label="하루 동선 지도"><div class="map-fallback" id="mapFallback">지도를 불러오는 중이에요</div></div>
  <div id="dayMoney" style="margin-top:28px;border-top:1px solid var(--line)"></div>
  <div class="daynav" id="dayNav"></div>
  <p style="margin-top:10px"><a class="textbtn" href="../#reports">모든 여행 리포트 보기</a></p>
</section>
<section id="tab-budget" class="view" hidden><h1>${OVER ? '쓴 돈' : '예산'}</h1><div id="money"></div></section>
<section id="tab-check" class="view" hidden>
  <h1>${OVER ? '남은 일과 준비물' : '준비물'}</h1>
  <p class="lead" style="margin-top:0">체크한 내용은 이 기기에만 저장돼요.</p>
  ${OVER ? `<h2>돌아와서 할 일</h2><ul class="check" data-group="todo"></ul><h2>다음 여행 때 쓸 준비물 목록</h2>` : ''}
  <div class="folds" style="margin-top:16px">${T.packs.map(([id, t, l]) => fold(t, `<ul class="check" data-group="${id}"></ul>`, `${l.length}개`)).join('')}</div>
  ${OVER ? `<h2>다음에도 쓸 안내</h2>${TIPS}` : ''}
</section>`;

/* ---------- 홈 ---------- */
const PLACES = new Set(DAYS.flatMap(d => d.items.filter(x => x.ll).map(x => x.ll.join()))).size; // 두 번 간 곳은 한 번만 세요
const mins = t => { const m = /^(\d{1,2}):(\d\d)$/.exec(t || ''); return m ? +m[1]*60 + +m[2] : null; };
const nextStop = i => { const n = new Date(), m = n.getHours()*60 + n.getMinutes(); return DAYS[i].items.find(x => x.name && mins(x.t) > m); };
function renderNow(){
  const btns = (day, label, q) => `<div class="acts"><button type="button" class="btn main" data-day="${day}">${label}</button>${mapBtn(q)}</div>`;
  let h;
  if (OVER) h = `<p class="w" style="margin:0">잘 다녀왔어요</p><p class="d">${DAYS.length}일 동안 ${PLACES}곳에 들러 사진 ${photosOf(T).length}장을 남겼어요.<br>여행 전체 비용은 약 ${manwon(sumWon(FAMILY))}이에요.</p>${btns(0, '첫날부터 보기')}`;
  else if (NOW.i < 0) h = `<p class="k">출발까지</p><p class="t">${-NOW.i}일</p><p class="w">${esc(T.flights[0][1])} ${esc(T.flights[0][2])}</p>${btns(0, '1일차 일정')}`;
  else {
    let d = today, s = nextStop(d), k = `${d+1}일차 · 다음 일정`;
    if (!s && DAYS[d+1]){ d++; s = DAYS[d].items.find(x => x.name && mins(x.t)); k = '오늘 일정 끝 · 내일 첫 일정'; }
    h = s ? `<p class="k">${k}</p><p class="t num">${esc(s.t)}</p><p class="w">${esc(s.name)}</p>${s.text ? `<p class="d">${esc(s.text)}</p>` : ''}${btns(d, d === today ? '오늘 일정 전체' : '내일 일정 전체', s.q)}`
      : `<p class="k">${today+1}일차</p><p class="w">오늘 일정을 모두 마쳤어요</p>${btns(today, '오늘 일정 전체')}`;
  }
  $('#now').innerHTML = h;
  $('#qdays').innerHTML = DAYS.map((d, n) => `<button type="button" class="dayrow" data-day="${n}">${d.cover ? `<img data-src="${thumb('', d.cover)}" alt=""${d.coverAt ? ` style="object-position:${d.coverAt}"` : ''}>` : ''}<span><small>${n+1}일차 · ${d.date} (${d.dow})${n === today ? ' <span class="hot">오늘</span>' : ''}</small><b>${esc(d.title)}</b></span></button>`).join('');
  showPhotos($('#qdays'));
}

/* ---------- 돈 계산 (금액은 모두 data.js 한 곳에서) ---------- */
const spendOf = d => [...d.items.flatMap(x => x.spend || []), ...(d.spend || [])];
const sumY = l => l.reduce((s, x) => s + (x.y || 0), 0);
const won = n => Math.round(n).toLocaleString('ko-KR') + '원';
const manwon = n => (Math.round(n / 1000) / 10).toLocaleString('ko-KR') + '만원';
const inWon = s => s.won ?? s.y * T.rate.v / 100, sumWon = l => l.reduce((s, x) => s + inWon(x), 0);
const LOCAL = DAYS.flatMap((d, i) => spendOf(d).map(s => ({...s, day:i})));
const FAMILY = [...LOCAL, ...T.costs].filter(s => !s.own), PAID = FAMILY.filter(s => s.y && !s.est), EST = FAMILY.filter(s => s.est);
function renderMoney(){
  const all = sumWon(FAMILY), cats = T.cats.map(([id, name]) => { const l = FAMILY.filter(s => s.cat === id); return {name, l, w:sumWon(l)}; });
  const maxCat = Math.max(...cats.map(c => c.w), 1);
  const total = big => `<p class="${big ? 'big' : 'mid'}">약 ${manwon(all)}</p><p class="muted">1인당 ${manwon(all / T.people)}, 100엔 ${T.rate.v}원으로 계산 (${esc(T.rate.note)})</p>
    <div class="folds" style="margin-top:20px">${cats.map(c => `<details class="fold cat"><summary><span>${c.name} <span class="pc">${Math.round(c.w / all * 100)}%</span></span><span class="amt">${won(c.w)}</span><span class="share"><i style="width:${c.w / maxCat * 100}%"></i></span></summary>
      <div class="in">${ledger(c.l.map(s => [s.what, s.won ? won(s.won) : (s.est ? '약 ' : '') + yen(s.y), `${s.day >= 0 ? `${s.day + 1}일차, ` : ''}${s.by}`]))}</div></details>`).join('')}</div>`;

  const days = DAYS.map((_, i) => [PAID, EST].map(l => sumY(l.filter(s => s.day === i)))), maxDay = Math.max(...days.map(([a, b]) => a + b), 1);
  const fund = sumY(PAID.filter(s => T.fund.cards.includes(s.by))), others = [...new Set(PAID.map(s => s.by))].filter(b => !T.fund.cards.includes(b));
  const japan = big => `<p class="${big ? 'big' : 'mid'}">${yen(sumY(PAID))}</p><p class="muted">약 ${won(sumWon(PAID))}</p>
    <div style="margin-top:14px">${days.map(([a, b], i) => `<button type="button" class="perday" data-day="${i}"><span>${i+1}일차 <span class="muted">${DAYS[i].date}</span></span><span class="bar">${a ? `<i style="width:${a / maxDay * 100}%"></i>` : ''}${b ? `<i class="est" style="width:${b / maxDay * 100}%"></i>` : ''}</span><b>${yen(a + b)}</b></button>`).join('')}</div>
    <div style="margin-top:14px">${ledger([['공용 충전금에서', yen(fund)], ...others.map(b => [b + (b === '토스' ? ' 카드로' : '로'), yen(sumY(PAID.filter(s => s.by === b)))])])}</div>`;

  const charged = T.fund.charged.reduce((s, x) => s + x[1], 0), left = T.fund.left.reduce((s, x) => s + x[1], 0), est = sumY(EST);
  const settle = `<p class="muted">충전한 ${yen(charged)} 중 ${yen(fund)}을 썼어요.</p>
    ${ledger([...T.fund.left.map(([t, v]) => [t, yen(v)]), ['합계', yen(left), '', 'sum'], ...(est ? [[OVER ? '아직 청구 안 된 지하철 요금' : '앞으로 쓸 돈 (예상)', '약 ' + yen(est)], ['빼고 남는 돈', '약 ' + yen(left - est), '', 'sum']] : [])])}
    ${T.fund.note ? `<p class="muted" style="margin-top:8px">${esc(T.fund.note)}</p>` : ''}`;
  const own = LOCAL.filter(s => s.own);
  $('#money').innerHTML = (OVER ? `<p class="muted" style="font-size:16px">여행 전체 비용</p>${total(true)}<h2>일본에서 쓴 돈</h2>${japan()}<h2>공용 충전금에 남은 돈</h2>${settle}`
      : `<p class="muted" style="font-size:16px">지금까지 일본에서 쓴 돈</p>${japan(true)}<h2>공용 충전금에 남은 돈</h2>${settle}<h2>여행 전체 비용</h2>${total()}`)
    + (own.length ? `<div style="margin-top:36px;border-top:1px solid var(--line)">${fold(esc(T.own.title), `${ledger(own.map(s => [s.what, yen(s.y), `${s.day+1}일차`]))}<p class="muted" style="margin-top:8px">${esc(T.own.note)}</p>`, yen(sumY(own)))}</div>` : '');
}

/* ---------- 리포트 · 일정 ---------- */
/* 한 장이면 중요한 곳(big)은 크게, 아니면 설명 옆에 작게. trio:true인 세 장은 자르지 않고 나란히 놓아요 */
function photosHTML(list, big){
  if (!list) return '';
  const trio = list.filter(p => p.trio), rest = list.filter(p => !p.trio);
  const box = (cls, l) => l.length ? `<div class="pics ${cls}">${l.map(p => photoHTML(p, '')).join('')}</div>` : '';
  return box('trio', trio) + box(rest.length > 1 ? 'pair' : big && !trio.length ? 'one' : 'side', rest);
}
/* 하루 이야기: 들른 곳마다 시각, 이야기, 쓴 돈, 사진을 한자리에. 번호는 지도 핀과 같고, next는 다음 일정이에요 */
const paidHTML = l => l.map(s => `<p class="paid"><b>${s.est ? '예상 ' : ''}${yen(s.y)}</b> ${l.length > 1 ? esc(s.what) + ', ' : ''}${esc(s.by)}${s.own ? ' (개인 지출)' : ''}</p>`).join('');
function storyHTML(d, next){
  let n = 0;
  return `${d.intro ? `<p class="intro">${esc(d.intro)}</p>` : ''}<ol class="story">${d.items.map(x => {
    const time = x.t ? `<time>${esc(x.t)}</time>` : '', paid = x.spend ? paidHTML(x.spend) : '';
    if (x.move) return `<li class="mv"><div>${time}</div><div><p><b>${esc(x.move)}</b> ${esc(x.text)}</p>${paid}</div></li>`;
    return `<li class="${x.key ? 'key' : ''} ${x === next ? 'next' : ''}"><div>${time}${x.ll ? `<span class="pin" aria-hidden="true">${++n}</span>` : ''}</div>
      <div><div class="hd"><h3>${x === next ? '<span class="lab">다음 일정</span>' : ''}${esc(x.name)}</h3>${mapBtn(x.q)}</div>${x.text ? `<p>${esc(x.text)}</p>` : ''}${paid}</div>${photosHTML(x.photos, x.key)}</li>`; }).join('')}</ol>`;
}
function renderDay(){
  const d = DAYS[curDay], l = spendOf(d), fam = l.filter(s => !s.own), own = l.filter(s => s.own), rows = x => ledger(x.map(s => [s.what, (s.est ? '예상 ' : '') + yen(s.y), s.by]));
  $('#dayBtns').innerHTML = DAYS.map((x, i) => `<button type="button" role="tab" data-i="${i}" aria-selected="${i === curDay}">${i+1}일차<small>${x.date}</small></button>`).join('');
  $('#dayView').innerHTML = `<div class="dayhead"><span class="tag ${curDay === today ? 'hot' : ''}">${curDay === today ? '오늘, ' : ''}${d.date} (${d.dow})</span><h2>${esc(d.title)}</h2></div>
    ${storyHTML(d, curDay === today ? nextStop(today) : null)}`;
  $('#dayMoney').innerHTML = fold('이날 쓴 돈', `${rows(fam)}${own.length ? `<p class="sub">개인 지출 (가족 예산과 별도)</p>${rows(own)}` : ''}${d.note ? `<p class="muted" style="margin-top:10px">${esc(d.note)}</p>` : ''}`, yen(sumY(fam)))
    + (T.sources ? fold('정보 출처', `<ul class="plain">${T.sources.map(([t, u]) => `<li><a href="${u}" target="_blank" rel="noopener">${esc(t)}</a></li>`).join('')}</ul><p class="muted" style="margin-top:10px">지도 © OpenStreetMap 기여자. 핀 위치는 대략적이에요.</p>`) : '');
  $('#dayNav').innerHTML = DAYS[curDay+1] ? `<button type="button" class="btn" data-day="${curDay+1}">${curDay+2}일차 이어서 보기</button>` : `<button type="button" class="btn" data-tab="budget">${OVER ? '쓴 돈 보기' : '예산 보기'}</button>`;
  showPhotos($('#dayView')); drawMap();
}
$('#dayBtns').addEventListener('click', e => { const b = e.target.closest('[data-i]'); if (!b) return;
  curDay = +b.dataset.i; renderDay(); history.replaceState(null, '', hashOf('plan'));
  const el = $('#dayBtns'), top = $('#dayView').offsetTop - el.offsetHeight; if (window.scrollY > top) window.scrollTo(0, top); $(`[data-i="${curDay}"]`, el).focus({preventScroll:true}); });

/* 지도 (Leaflet · OpenStreetMap) — 지도가 화면 가까이 왔을 때만 불러와요 */
let lmap = null, mapLayer = null, mapAsked = false;
function loadLeaflet(){
  if (mapAsked) return; mapAsked = true;
  const at = 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min';
  document.head.append(Object.assign(document.createElement('link'), {rel:'stylesheet', href:at + '.css'}),
    Object.assign(document.createElement('script'), {src:at + '.js', onload:drawMap, onerror:() => { $('#mapFallback').textContent = '지도를 불러오지 못했어요. 인터넷이 되면 다시 열어 주세요. 장소마다 있는 지도 버튼도 쓸 수 있어요.'; }}));
}
function drawMap(){
  if (!window.L || $('#tab-plan').hidden) return;
  const pts = DAYS[curDay].items.filter(x => x.ll);
  if (!lmap){
    $('#mapFallback').remove();
    lmap = L.map('routeMap', {scrollWheelZoom:false});
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {maxZoom:18, attribution:'© OpenStreetMap'}).addTo(lmap);
  }
  if (mapLayer) mapLayer.remove();
  mapLayer = L.layerGroup().addTo(lmap);
  L.polyline(pts.map(s => s.ll), {color:'#1f2f4d', weight:3, opacity:.7}).addTo(mapLayer);
  pts.forEach((s, i) => L.marker(s.ll, {icon:L.divIcon({className:'', html:`<span class="pin">${i+1}</span>`, iconSize:[24,24], iconAnchor:[12,12]})}).bindTooltip(`${i+1}. ${s.name}`).addTo(mapLayer));
  lmap.invalidateSize(); lmap.fitBounds(L.latLngBounds(pts.map(s => s.ll)).pad(0.15));
}
new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) loadLeaflet(); }, {rootMargin:'400px'}).observe($('#routeMap'));

/* ---------- 준비물 ---------- */
const checked = store.get('checked', {}), GROUPS = {todo:T.todo, ...Object.fromEntries(T.packs.map(([id, , l]) => [id, l]))};
$$('.check').forEach(ul => { const g = ul.dataset.group;
  ul.innerHTML = GROUPS[g].map(([t, d]) => `<li><label><input type="checkbox" data-k="${esc(g + ':' + t)}" ${checked[g + ':' + t] ? 'checked' : ''}><span><span class="ct">${esc(t)}</span><span class="cd">${esc(d)}</span></span></label></li>`).join(''); });
document.addEventListener('change', e => { const k = e.target.dataset.k; if (k){ checked[k] = e.target.checked; store.set('checked', checked); } });

/* ---------- 아래 메뉴 ----------
   주소 뒤 #이 화면을 정해요: #home #day1…#day4 #budget #check. 예전 주소 #plan, #ideas도 리포트로 열려요 */
const ICONS = {home:'<path d="M4 11l8-7 8 7v9h-5.500v-6h-5v6H4z"/>', plan:OVER ? '<rect x="4" y="5" width="16" height="14" rx="2"/><path d="M4 16l4.500-4.500 4 4 2.500-2.500 5 5"/><path d="M15.500 9.200h.01"/>' : '<rect x="4" y="5.500" width="16" height="14.500" rx="2"/><path d="M4 10.500h16M8.500 3.500v4M15.500 3.500v4"/>',
  budget:'<path d="M17 8V6.500a1.500 1.500 0 0 0-1.500-1.500H5.500a1.500 1.500 0 0 0 0 3H18.500a1.500 1.500 0 0 1 1.500 1.500v8a1.500 1.500 0 0 1-1.500 1.500h-13A1.500 1.500 0 0 1 4 17.500v-11"/><path d="M16 13.500h.01"/>', check:'<path d="M4.500 7l1.500 1.500L9 5.500M4.500 16l1.500 1.500 3-3M13 7.500h6.500M13 16.500h6.500"/>'};
const TABS = {home:'홈', plan:OVER ? '리포트' : '일정', budget:OVER ? '쓴 돈' : '예산', check:'준비물'};
$('#nav').innerHTML = `<div role="tablist">${Object.entries(TABS).map(([id, t]) => `<button type="button" role="tab" data-tab="${id}" aria-controls="tab-${id}"><svg viewBox="0 0 24 24" aria-hidden="true">${ICONS[id]}</svg>${t}</button>`).join('')}</div>`;
const hashOf = id => '#' + (id === 'plan' ? 'day' + (curDay + 1) : id);
let curView = null; const scrolls = {};
/* push: 사용자가 눌러서 옮길 때 true — 방문 기록에 남아서 뒤로가기를 누르면 이전 화면으로 돌아가요 */
function showView(id, push){
  if (!TABS[id]) id = 'home';
  const same = id === curView;
  if (!same && curView) scrolls[curView] = window.scrollY;
  $$('#nav button').forEach(x => x.setAttribute('aria-selected', x.dataset.tab === id));
  Object.keys(TABS).forEach(v => $('#tab-' + v).hidden = v !== id);
  if (location.hash !== hashOf(id)) history[push ? 'pushState' : 'replaceState'](null, '', hashOf(id));
  if (push) window.scrollTo(0, 0); else if (!same && curView) window.scrollTo(0, scrolls[id] || 0);
  curView = id;
  if (id === 'plan') drawMap();
}
function openHash(){
  const h = location.hash.slice(1), m = /^day(\d+)$/.exec(h);
  if (m && DAYS[m[1] - 1] && curDay !== m[1] - 1){ curDay = m[1] - 1; renderDay(); }
  showView(m || h === 'ideas' ? 'plan' : h);
}
document.addEventListener('click', e => {
  const d = e.target.closest('[data-day]'), t = e.target.closest('[data-tab]');
  if (d){ curDay = +d.dataset.day; renderDay(); showView('plan', true); }
  if (t) showView(t.dataset.tab, true);
});
document.title = `${T.title} · 가족여행`; labelTheme();
renderNow(); renderMoney(); renderDay(); openHash();
addEventListener('popstate', openHash);

/* 켜 둔 채 시간이 지나도 맞게: 다음 일정이 바뀌면 다시 그리고, 날짜가 바뀌거나 여행이 끝나면 새로 열어요 */
let seenNext = today >= 0 ? nextStop(today) : null;
function refresh(){
  if (document.hidden || OVER) return;
  const s = tripState(T);
  if (s.i !== NOW.i || s.over) return location.reload();
  const n = today >= 0 ? nextStop(today) : null;
  if (n !== seenNext){ seenNext = n; renderNow(); if (curDay === today) renderDay(); }
}
document.addEventListener('visibilitychange', refresh); setInterval(refresh, 60000);

/* 오프라인 지원 */
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('../sw.js', {scope:'../'}).catch(() => {});
