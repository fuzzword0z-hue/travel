/* 암호화한 사이트 내보내기
   사용법: TRIP_PASSWORD='비밀번호' node tools/build.mjs 내보낼폴더
   여행 내용(data.js)과 사진은 암호화하고, 화면 코드와 아이콘은 그대로 복사해요. 공개 저장소에는 내보낸 폴더만 올려요.
   같은 비밀번호로 다시 내보내면 바뀌지 않은 사진은 똑같은 파일이 나와서 새로 올라가지 않아요 */
import fs from 'node:fs';
import path from 'node:path';
import {createHmac, createHash, pbkdf2Sync, createCipheriv} from 'node:crypto';
import vm from 'node:vm';

const SRC = path.resolve(import.meta.dirname, '..'), OUT = path.resolve(process.argv[2] || ''), PW = process.env.TRIP_PASSWORD;
if (!process.argv[2] || !PW) throw new Error("사용법: TRIP_PASSWORD='비밀번호' node tools/build.mjs 내보낼폴더");
if (OUT === SRC || SRC.startsWith(OUT + path.sep)) throw new Error('원본 폴더로는 내보낼 수 없어요');
if (PW.replace(/\s/g, '').length < 8) throw new Error('비밀번호가 너무 짧아요. 관련 없는 단어 서너 개를 붙여 주세요');

const TRIPS = ['fukuoka/'], ROUNDS = 1000000;
const SALT = Buffer.from('RT1z0GFHsd74yE/XEkCFgA==', 'base64'); // 비밀이 아니에요. 바꾸면 모든 기기에서 비밀번호를 다시 물어봐요
const keys = pbkdf2Sync(PW.normalize('NFC').replace(/\s+/g, ''), SALT, ROUNDS, 64, 'sha256'), KEY = keys.subarray(0, 32), NAMING = keys.subarray(32);
const mac = (...parts) => { const h = createHmac('sha256', NAMING); for (const p of parts){ const b = Buffer.from(p); h.update(String(b.length) + ':').update(b); } return h.digest(); };
const seal = (name, plain) => { const iv = mac('iv', name, plain).subarray(0, 12), c = createCipheriv('aes-256-gcm', KEY, iv);
  return Buffer.concat([iv, c.update(plain), c.final(), c.getAuthTag()]); };
const read = f => fs.readFileSync(path.join(SRC, f)), short = b => createHash('sha256').update(b).digest('hex').slice(0, 10);
const out = {}, put = (f, b) => { out[f] = Buffer.from(b); };

/* 여행 내용과 사진 */
const small = [], all = [];
for (const t of TRIPS){
  const box = {}; box.self = box; vm.runInNewContext(read(t + 'data.js'), box);
  const trip = JSON.parse(JSON.stringify(box.TRIP_DATA[t])), files = {};
  const names = [...new Set([trip.photo, ...trip.days.flatMap(d => [d.cover, ...d.items.flatMap(x => (x.photos || []).map(p => p.src))])])].filter(Boolean);
  for (const n of names) for (const dir of ['photos/', 'photos/t/']){
    const f = `${t}${dir}${n}.jpg`, b = read(f), hidden = `p/${mac('name', f, b).toString('hex').slice(0, 24)}.bin`;
    put(hidden, seal(f, b)); files[f] = hidden; all.push('./' + hidden);
    if (dir === 'photos/t/' || n === trip.photo) small.push('./' + hidden);
  }
  put(t + 'data.bin', seal(t + 'data', Buffer.from(JSON.stringify({path:t, trip, files}))));
}

/* 화면 코드와 아이콘 */
const code = ['common.css', 'common.js', 'trip.css', 'trip.js', 'home.js', 'lock.js'], pics = ['icon.svg', 'icon-180.png', 'icon-192.png', 'icon-512.png', 'og-image.jpg', 'manifest.webmanifest'];
for (const f of [...code, ...pics]) put(f, read(f));
const ver = Object.fromEntries(code.map(f => [f, `${f}?v=${short(out[f])}`]));
const page = (f, up, data, app) => {
  let h = String(read(f)).replace(/<!--(?!\[)[\s\S]*?-->\n?/g, '').replace(/((?:\.\.\/)?)([a-z]+\.(?:css|js))\?v=\d+/g, (_, u, n) => u + ver[n]);
  h = h.replace(/(<script src="(?:[a-z-]+\/)?data\.js"><\/script>\n)+<script src="[^"]+"><\/script>/, `<script src="${up}${ver['lock.js']}" data-salt="${SALT.toString('base64')}" data-rounds="${ROUNDS}" data-data="${data}" data-app="${ver[app]}"></script>`)
    .replace('<body>', '<body class="locked">');
  if (!h.includes('data-salt') || /data\.js"/.test(h) || !h.includes('class="locked"')) throw new Error(f + ': 비밀번호 화면을 넣지 못했어요');
  put(f, h);
};
page('index.html', '', TRIPS.map(t => t + 'data.bin').join(), 'home.js');
for (const t of TRIPS) page(t + 'index.html', '../', t + 'data.bin', 'trip.js');

const files = ['./', './index.html', ...code.map(f => './' + ver[f]), ...pics.map(f => './' + f), ...TRIPS.flatMap(t => [`./${t}`, `./${t}index.html`, `./${t}data.bin`])];
const version = short(Object.keys(out).sort().map(f => f + short(out[f])).join());
put('sw.js', String(read('tools/sw.js')).replace('__VERSION__', version).replace('__FILES__', JSON.stringify(files)).replace('__SMALL__', JSON.stringify(small)).replace('__ALL__', JSON.stringify(all)).replace('__TRIPS__', JSON.stringify(TRIPS)));
put('.nojekyll', ''); put('README.md', '# 가족여행\n\n가족만 보는 여행 기록이에요. 내용과 사진은 비밀번호로 암호화돼 있어요.\n');

/* 새 파일을 쓰고, 예전 빌드에만 있던 파일은 지워요 (.git은 그대로) */
const old = fs.existsSync(OUT) ? fs.readdirSync(OUT, {recursive:true, withFileTypes:true}).filter(x => x.isFile()).map(x => path.relative(OUT, path.join(x.parentPath, x.name))).filter(f => !f.startsWith('.git' + path.sep)) : [];
if (old.length && !old.includes('sw.js')) throw new Error(OUT + '에 다른 파일이 있어요. 빈 폴더나 지난번에 내보낸 폴더를 써 주세요');
for (const f of old) if (!(f in out)) fs.rmSync(path.join(OUT, f));
for (const [f, b] of Object.entries(out)){ const p = path.join(OUT, f); fs.mkdirSync(path.dirname(p), {recursive:true}); fs.writeFileSync(p, b); }
console.log(`내보냄: 파일 ${Object.keys(out).length}개, 사진 ${all.length}개, 버전 ${version}`);
