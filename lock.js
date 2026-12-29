/* 비밀번호 화면 — tools/build.mjs가 암호화해서 내보낸 사이트에서만 써요.
   비밀번호로 만든 열쇠로 여행 내용과 사진을 이 기기 안에서 풀어요. 비밀번호와 열쇠는 어디로도 보내지 않아요.
   열쇠는 이 기기에 저장해서 한 번만 입력하면 돼요. 비밀번호가 바뀌면 다시 물어봐요 */
(() => {
  const me = document.currentScript, {salt, rounds, data, app} = me.dataset, root = new URL('.', me.src).href, KEEP = 'family-trip-key';
  const toB64 = u => btoa(String.fromCharCode(...u)), fromB64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
  const saved = {get(){ try{ return localStorage.getItem(KEEP); }catch(e){ return null; } }, set(v){ try{ v ? localStorage.setItem(KEEP, v) : localStorage.removeItem(KEEP); }catch(e){} }};
  const load = async file => { const r = await fetch(root + file); if (!r.ok) throw new TypeError('network'); return new Uint8Array(await r.arrayBuffer()); };
  const open = (key, b) => crypto.subtle.decrypt({name:'AES-GCM', iv:b.subarray(0, 12)}, key, b.subarray(12));

  /* 비밀번호 → 열쇠. 띄어쓰기는 상관없어요 */
  async function keyFrom(password){
    const pw = new TextEncoder().encode(password.normalize('NFC').replace(/\s+/g, ''));
    const base = await crypto.subtle.importKey('raw', pw, 'PBKDF2', false, ['deriveBits']);
    return new Uint8Array(await crypto.subtle.deriveBits({name:'PBKDF2', hash:'SHA-256', salt:fromB64(salt), iterations:+rounds}, base, 512)).slice(0, 32);
  }
  async function unlock(raw){
    const key = await crypto.subtle.importKey('raw', raw, 'AES-GCM', false, ['decrypt']);
    const trips = {}, files = {}, urls = {};
    for (const f of data.split(',')){
      const d = JSON.parse(new TextDecoder().decode(await open(key, await load(f))));
      trips[d.path] = d.trip; Object.assign(files, d.files);
    }
    window.TRIP_DATA = trips;
    photoURL = path => { const f = files[new URL(path, location.href).href.slice(root.length)];
      return urls[f] ||= load(f).then(b => open(key, b)).then(b => URL.createObjectURL(new Blob([b], {type:'image/jpeg'}))).catch(e => { delete urls[f]; throw e; }); };
    saved.set(toB64(raw));
    const s = document.createElement('script'); s.src = root + app;
    await new Promise((ok, no) => { s.onload = ok; s.onerror = () => no(new TypeError('network')); document.body.append(s); });
    document.body.classList.remove('locked'); $('.lock')?.remove();
    ($('#tab-home') || $('main')).insertAdjacentHTML('beforeend', '<p style="margin-top:28px"><button type="button" class="textbtn" data-lock>이 기기에서 잠그기</button></p>');
  }
  const why = e => e.name === 'OperationError' ? '비밀번호가 달라요. 다시 확인해 주세요.' : '불러오지 못했어요. 인터넷 연결을 확인하고 다시 눌러 주세요.';

  /* 한글을 바로 입력할 수 있게 글자가 보이는 칸을 써요 (비밀번호 칸은 한글 자판이 막히는 기기가 있어요) */
  function ask(msg = ''){
    document.body.insertAdjacentHTML('afterbegin', `<form class="lock"><img src="${root}icon-180.png" alt=""><h1>가족여행</h1><label for="pw">가족 비밀번호를 입력하면 열려요. 이 기기에서는 한 번만 입력하면 돼요.</label>
      <input id="pw" type="text" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="go" required><button class="btn">열기</button><p role="alert">${msg}</p></form>`);
    const form = $('.lock'), b = $('button', form), out = $('p', form);
    form.onsubmit = async e => {
      e.preventDefault(); b.disabled = true; b.textContent = '여는 중'; out.textContent = '';
      try { await unlock(await keyFrom($('#pw').value)); }
      catch(err){ out.textContent = why(err); b.disabled = false; b.textContent = '열기'; }
    };
  }
  document.addEventListener('click', e => { if (e.target.closest('[data-lock]')){ saved.set(null); location.reload(); } });

  if (!window.crypto?.subtle) return ask('이 브라우저에서는 열 수 없어요. 최신 Safari나 Chrome으로 열어 주세요.');
  const k = saved.get();
  if (!k) return ask();
  unlock(fromB64(k)).catch(e => { if (e.name === 'OperationError'){ saved.set(null); ask('비밀번호가 바뀌었어요. 새 비밀번호를 입력해 주세요.'); } else ask(why(e)); });
})();
