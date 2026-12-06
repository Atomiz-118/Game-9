'use strict';
if (typeof QUESTIONS === 'undefined') {
  document.getElementById('screen').innerHTML = '<div class="err" role="alert"><h2>خطا</h2><p>فایل questions.js بارگذاری نشد. آن را کنار index.html بگذار.</p></div>';
  throw new Error('questions.js not loaded (QUESTIONS undefined)');
}
/* NEBULA – quiz, hangar, persistence, minigame bridge. Question data comes from questions.js (QUESTIONS), untouched. */
const KEY = 'nebula.save.v1', MUTE_KEY = 'nebula.mute';
const CFG = { battleEvery: 5, lives: 3, baseTime: 20, comboAt: 3, comboCoins: 1, battleBonusRate: .1 }; // mini-game/combo rewards live here, not in question points
const SHIPS = {
  vanguard: { fa: 'متعادل', name: 'VANGUARD', stats: { speed: 3, fire: 3, power: 3, armor: 3, control: 3 } },
  comet:    { fa: 'تند و چابک', name: 'COMET',    stats: { speed: 5, fire: 4, power: 2, armor: 2, control: 4 } },
  aegis:    { fa: 'زره‌دار', name: 'AEGIS',    stats: { speed: 2, fire: 2, power: 4, armor: 5, control: 3 } },
};
const LABELS = { speed: 'سرعت', fire: 'نرخ شلیک', power: 'قدرت', armor: 'زره', control: 'کنترل' };
const $ = s => document.querySelector(s), scr = $('#screen'), hudEl = $('#hud');
const fa = n => Number(n).toLocaleString('fa-IR');
const N = QUESTIONS.length;

/* ---------- persistence ---------- */
const fresh = () => ({ ship: null, i: 0, score: 0, bonus: 0, coins: 0, lives: CFG.lives, shield: 0, combo: 0, pending: false, done: 0, over: false });
let S = load();
function load() { try { const s = JSON.parse(localStorage.getItem(KEY)); return s && typeof s === 'object' ? { ...fresh(), ...s } : fresh(); } catch { return fresh(); } }
function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch {} }

/* ---------- sound ---------- */
let muted = localStorage.getItem(MUTE_KEY) === '1', ac;
function beep(f, d = .12) {
  if (muted) return;
  try { ac = ac || new AudioContext(); const o = ac.createOscillator(), g = ac.createGain();
    o.type = 'square'; o.frequency.value = f; g.gain.value = .05; o.connect(g).connect(ac.destination); o.start(); o.stop(ac.currentTime + d); } catch {}
}
function paintMute() { const b = $('#mute'); b.textContent = muted ? '🔇' : '🔊'; b.setAttribute('aria-pressed', muted); const sd = document.getElementById('snd'); if (sd) sd.textContent = muted ? '🔇 صدا خاموش' : '🔊 صدا روشن'; }
$('#mute').onclick = () => { muted = !muted; localStorage.setItem(MUTE_KEY, muted ? '1' : '0'); paintMute(); };
paintMute();

/* ---------- starfield (3 parallax layers, density scales with screen, idle during battle) ---------- */
(function stars() {
  const c = $('#stars'), x = c.getContext('2d'), still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let w, h, P = [];
  const size = () => { w = c.width = innerWidth; h = c.height = innerHeight; P = Array.from({ length: Math.min(120, Math.round(w * h / 9000)) }, (_, k) => ({ x: Math.random() * w, y: Math.random() * h, z: 1 + k % 3 })); };
  const draw = () => {
    if (!still) requestAnimationFrame(draw);
    if (document.hidden || document.getElementById('battle')) return;
    x.clearRect(0, 0, w, h);
    for (const p of P) { x.fillStyle = ['#3de8ff', '#8b5cf6', '#fff'][p.z - 1]; x.globalAlpha = .3 + p.z * .2; x.fillRect(p.x, p.y, p.z, p.z); if (!still) { p.y += p.z * .25; if (p.y > h) p.y = 0; } }
  };
  addEventListener('resize', () => { size(); if (still) draw(); }); size(); draw();
})();

/* ---------- screens ---------- */
let mode = 'menu', cur, opts, ai, locked, raf, paused = false, left, lastT, selI = 1;
const NAME_KEY = 'nebula.name', REC_KEY = 'nebula.records', CREDIT = ''; // CREDIT: designer name shown under the menu, empty = hidden
const EX = [['می‌روم', 'مضارع اخباری'], ['می‌نویسد', 'مضارع اخباری'], ['می‌خوانیم', 'مضارع اخباری']];
const SHIP_SVG = '<svg viewBox="0 0 40 48" aria-hidden="true"><path d="M20 2 38 44 20 36 2 44Z" fill="#f6c34a"/><circle cx="20" cy="27" r="4" fill="#1b1456"/></svg>';
const say = t => { $('#live').textContent = t; };
const stage = () => Math.floor(Math.min(S.i, N - 1) / CFG.battleEvery) + 1;
const recs = () => { try { return JSON.parse(localStorage.getItem(REC_KEY)) || []; } catch { return []; } };
function addRecord() { if (S.rec) return; S.rec = true; save(); const r = recs(); r.push({ s: S.score + S.bonus, st: stage() }); r.sort((x, y) => y.s - x.s); try { localStorage.setItem(REC_KEY, JSON.stringify(r.slice(0, 5))); } catch {} }
const dlg = $('#dlg');
dlg.addEventListener('close', () => { paused = false; });
function modal(title, html, noClose) { dlg.innerHTML = `<h2>${title}</h2><div class="mb">${html}</div>${noClose ? '' : '<button class="mbtn" id="dx">بستن</button>'}`; if (!noClose) $('#dx').onclick = () => dlg.close(); if (!dlg.open) dlg.showModal(); }
function hud() { $('#reset').hidden = true; hudEl.innerHTML = ''; }
$('#reset').onclick = () => newGame();
function menu() {
  cancelAnimationFrame(raf); mode = 'menu'; scr.className = 'menu';
  const [w, l] = EX[Math.random() * EX.length | 0], name = localStorage.getItem(NAME_KEY) || 'بازیکن';
  const can = S.ship && SHIPS[S.ship] && !S.over && S.i > 0 && S.i < N, best = Math.max(0, ...recs().map(r => r.s));
  scr.innerHTML = `<div class="mh"><h1 class="mt">آموزش فعل مضارع</h1><p class="ms">فارسی پایهٔ هشتم · بازی مرحله‌به‌مرحله</p></div>
    <div class="hero"><strong>${w}</strong><span>${l}</span></div>
    <div class="mc"><div class="mrow"><button class="mbtn" id="nm">${name}</button><div class="mbtn chip">بهترین: ${fa(best)}</div></div>
      <button class="mbtn go" id="new">🚀 شروع بازی</button>
      ${can ? `<button class="mbtn cont" id="cont">▶ ادامه: مرحله ${fa(stage())} ${fa(S.score + S.bonus)} امتیاز</button>` : ''}
      <div class="mrow"><button class="mbtn" id="rec">🏆 رکوردها</button><button class="mbtn" id="help">❓ راهنما</button></div>
      <div class="mrow"><button class="mbtn" id="shr">📤 اشتراک‌گذاری</button><button class="mbtn" id="dl">⤓ دانلود بازی</button></div>
      <button class="mbtn" id="snd"></button></div>
    <div class="mship" aria-hidden="true">${SHIP_SVG}</div>${CREDIT ? `<p class="cred">طراح: <b>${CREDIT}</b></p>` : ''}`;
  paintMute();
  $('#nm').onclick = () => { const n = prompt('نام بازیکن؟', name); if (n && n.trim()) { localStorage.setItem(NAME_KEY, n.trim().slice(0, 16)); menu(); } };
  $('#new').onclick = () => { if (S.ship && S.i > 0 && !S.over && !confirm('پیشرفت فعلی پاک می‌شود. بازی جدید شروع شود؟')) return; localStorage.removeItem(KEY); S = fresh(); hangar(); };
  if (can) $('#cont').onclick = next;
  $('#rec').onclick = () => { const r = recs(); modal('رکوردها', r.length ? `<ol>${r.map(x => `<li>${fa(x.s)} امتیاز · مرحله ${fa(x.st)}</li>`).join('')}</ol>` : 'هنوز رکوردی ثبت نشده.'); };
  $('#help').onclick = () => modal('راهنما', `<p>هر سؤال سه گزینه دارد؛ روی گزینهٔ درست بزن تا سفینه به سمتش شلیک کند (کلیدهای ۱ تا ۳ هم کار می‌کنند).</p><p>جواب درست امتیاز می‌دهد: مصدر ۱۰، بن ماضی ۱۵، بن مضارع ۲۰.</p><p>جواب غلط یا تمام‌شدن زمان یک جان کم می‌کند. بعد از هر ۵ سؤال یک نبرد فضایی داری.</p>`);
  $('#shr').onclick = () => { const url = location.href.split('#')[0]; if (navigator.share) navigator.share({ title: 'آموزش فعل مضارع', url }).catch(() => {}); else (navigator.clipboard ? navigator.clipboard.writeText(url).catch(() => {}) : Promise.resolve()).then(() => modal('اشتراک‌گذاری', `پیوند بازی:<br><bdi dir="ltr">${url}</bdi>`)); };
  $('#dl').onclick = () => deferred ? deferred.prompt() : modal('دانلود بازی', /iphone|ipad|ipod/i.test(navigator.userAgent) ? 'در سافاری دکمهٔ اشتراک‌گذاری (مربع با فلش) را بزن و «Add to Home Screen» را انتخاب کن.' : 'از منوی مرورگر (⋮) گزینهٔ «نصب برنامه» یا «افزودن به صفحهٔ اصلی» را بزن.');
  $('#snd').onclick = () => $('#mute').click();
}
let deferred; addEventListener('beforeinstallprompt', e => { e.preventDefault(); deferred = e; });
function hangar() {
  mode = 'hangar'; scr.className = 'hangar'; hud();
  const ids = Object.keys(SHIPS); let sel = Math.max(0, ids.indexOf(S.ship));
  scr.innerHTML = `<h1>NEBULA</h1><div class="hg"><h2 id="pick">سفینه‌ات را انتخاب کن</h2>
    <div class="ships" role="radiogroup" aria-labelledby="pick">${ids.map(id => `<button class="shipbtn" role="radio" aria-checked="false"><strong>${SHIPS[id].name}</strong><span>${SHIPS[id].fa}</span></button>`).join('')}</div>
    <div class="panel" id="panel" aria-live="polite"></div><button id="go" class="btn">شروع ماموریت</button></div>`;
  const cards = [...scr.querySelectorAll('.shipbtn')];
  const pick = (i, focus) => { sel = (i + ids.length) % ids.length; cards.forEach((c, k) => c.setAttribute('aria-checked', k === sel));
    $('#panel').innerHTML = Object.entries(SHIPS[ids[sel]].stats).map(([k, v]) => `<div class="stat"><span>${LABELS[k]}</span><i style="--v:${v * 20}%"></i><b>${fa(v)}</b></div>`).join('');
    if (focus) cards[sel].focus(); };
  cards.forEach((c, k) => c.onclick = () => pick(k)); pick(sel);
  hangar.move = d => pick(sel + d, true);
  hangar.go = () => { S = { ...fresh(), ship: ids[sel] }; S.shield = Math.max(0, SHIPS[S.ship].stats.armor - 3); save(); next(); };
  $('#go').onclick = hangar.go;
}
function placeShip(i) { selI = i; const l = scr.querySelectorAll('.lane')[i], p = $('#ship'); if (l && p) p.style.left = (l.offsetLeft + l.offsetWidth / 2) + 'px'; }
addEventListener('resize', () => { if (mode === 'quiz') placeShip(selI); });
function qhud() {
  $('#pl').textContent = `مرحله ${fa(stage())} · سؤال ${fa(S.i % CFG.battleEvery + 1)}/${fa(CFG.battleEvery)}`;
  $('#sc').textContent = fa(S.score + S.bonus); $('#sl').textContent = S.combo >= CFG.comboAt ? `⚡ کومبو ${fa(S.combo)}` : 'امتیاز';
  $('#hp').innerHTML = '♥'.repeat(Math.max(S.lives, 0)) + `<span class="sh">${'♥'.repeat(S.shield)}</span>`;
}
function next() {
  if (S.over || S.i >= N) return end();
  if (S.pending) return battle();
  mode = 'quiz'; locked = false; paused = false; cur = QUESTIONS[S.i]; scr.className = 'quiz';
  const correct = cur.options[cur.answer]; opts = [...cur.options];
  for (let k = opts.length - 1; k > 0; k--) { const j = Math.random() * (k + 1) | 0; [opts[k], opts[j]] = [opts[j], opts[k]]; }
  ai = opts.indexOf(correct); hud();
  scr.innerHTML = `<div class="qtop"><div class="r"><button id="pz" aria-label="توقف">II</button><span class="pill" id="pl"></span></div><div class="sc"><b id="sc"></b><small id="sl"></small></div><div class="hp" id="hp" aria-label="جان"></div></div>
    <div id="bar" role="progressbar" aria-label="زمان باقی‌مانده"><i></i></div>
    <div class="q"><h2>${cur.q.replace(/«([^»]+)»/, '«<mark>$1</mark>»')}</h2></div>
    <div class="field"><div class="lanes">${opts.map((o, k) => `<div class="lane"><button class="opt" data-i="${k}">${o}<kbd>${fa(k + 1)}</kbd></button></div>`).join('')}</div><div class="shipw" id="ship">${SHIP_SVG}</div></div>`;
  scr.querySelectorAll('.opt').forEach(b => b.onclick = () => choose(+b.dataset.i));
  $('#pz').onclick = () => { paused = true; modal('توقف', '<button class="mbtn cont" id="rs">▶ ادامه</button><button class="mbtn" id="mn">🏠 منوی اصلی</button>', true); $('#rs').onclick = () => dlg.close(); $('#mn').onclick = () => { dlg.close(); menu(); }; };
  qhud(); placeShip(1); say(cur.q); timer();
}
function choose(i) {
  if (locked || paused || mode !== 'quiz') return; locked = true; cancelAnimationFrame(raf);
  scr.querySelectorAll('.lane')[i].classList.add('sel'); placeShip(i); beep(520, .08);
  setTimeout(() => { locked = false; if (mode === 'quiz') answer(i); }, 300);
}
function timer() {
  left = (CFG.baseTime + (SHIPS[S.ship].stats.control - 3) * 2) * 1000; const total = left, bar = $('#bar i'); lastT = performance.now();
  const tick = t => { if (!paused) left -= t - lastT; lastT = t; bar.style.transform = `scaleX(${Math.max(left / total, 0)})`; if (left <= 0) return answer(-1); raf = requestAnimationFrame(tick); };
  raf = requestAnimationFrame(tick);
}
function answer(i) {
  if (locked) return; locked = true; cancelAnimationFrame(raf);
  const ok = i === ai, b = [...scr.querySelectorAll('.opt')];
  b[ai].classList.add('ok'); if (!ok && b[i]) b[i].classList.add('bad');
  if (ok) { S.score += cur.points; S.combo++; if (S.combo >= CFG.comboAt) { S.coins += CFG.comboCoins; S.bonus += SHIPS[S.ship].stats.power; } beep(660); say('درست'); }
  else { S.combo = 0; S.shield > 0 ? S.shield-- : S.lives--; scr.classList.add('shake'); beep(180, .25); say('نادرست'); }
  qhud(); S.i++;
  if (S.lives <= 0) S.over = true;
  else if (S.i % CFG.battleEvery === 0 && S.i > S.done && S.i < N) S.pending = true;
  save(); setTimeout(() => { scr.classList.remove('shake'); next(); }, 1100);
}
function end() {
  mode = 'end'; scr.className = 'end'; const win = !S.over; addRecord();
  scr.innerHTML = `<h1>NEBULA</h1><h2>${win ? 'ماموریت موفق بود!' : 'سفینه از دست رفت'}</h2>
    <p>امتیاز سؤال‌ها: ${fa(S.score)}<br>امتیاز جایزه: ${fa(S.bonus)}<br>سکه: ${fa(S.coins)}</p><button id="again" class="mbtn go">🚀 بازی جدید</button><button id="home" class="mbtn">🏠 منوی اصلی</button>`;
  $('#again').onclick = () => newGame(true); $('#home').onclick = menu; $('#again').focus();
}
function newGame(skipAsk) { if (skipAsk !== true && !confirm('پیشرفت فعلی پاک می‌شود. بازی جدید شروع شود؟')) return; cancelAnimationFrame(raf); localStorage.removeItem(KEY); S = fresh(); hangar(); }
function fatal(msg) { mode = 'end'; scr.className = 'end'; scr.innerHTML = `<div class="err" role="alert"><h2>خطا</h2><p>${msg}</p></div><button class="mbtn" id="home">🏠 منوی اصلی</button>`; $('#home').onclick = menu; }

/* ---------- minigame bridge (postMessage) ---------- */
let frame = null;
const ORIGIN = location.origin === 'null' ? '*' : location.origin; // file:// has an opaque origin
async function battle() {
  mode = 'battle'; cancelAnimationFrame(raf);
  if (/^https?:$/.test(location.protocol)) {
    try { if (!(await fetch('minigame.html', { method: 'HEAD', cache: 'no-store' })).ok) throw 0; }
    catch { return fatal('فایل ضروری minigame.html پیدا نشد. آن را کنار index.html بگذار و صفحه را دوباره باز کن.'); }
  }
  if (frame) return;
  frame = document.createElement('iframe'); frame.id = 'battle'; frame.title = 'نبرد فضایی'; frame.src = 'minigame.html';
  frame.onload = () => frame && frame.contentWindow.postMessage({ type: 'startBattle', ship: S.ship, stats: SHIPS[S.ship].stats, score: S.score + S.bonus, coins: S.coins, round: S.i / CFG.battleEvery }, ORIGIN);
  document.body.append(frame); say('نبرد فضایی شروع شد');
}
addEventListener('message', e => {
  if (mode !== 'battle' || !frame || e.source !== frame.contentWindow) return;
  if (ORIGIN !== '*' && e.origin !== ORIGIN) return;
  const d = e.data; if (!d || d.type !== 'battleComplete') return;
  const r = d.result || d, n = v => Math.min(Math.max(Number(v) | 0, 0), 100000);
  S.coins += n(r.coins); S.bonus += Math.round(n(r.bonus) * CFG.battleBonusRate); S.done = S.i; S.pending = false; save();
  frame.remove(); frame = null; next();
});

/* ---------- keyboard ---------- */
addEventListener('keydown', e => {
  if (mode === 'quiz' && /^[1-3]$/.test(e.key)) choose(+e.key - 1);
  else if (mode === 'hangar') { if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') hangar.move(1); else if (e.key === 'ArrowRight' || e.key === 'ArrowUp') hangar.move(-1); else if (e.key === 'Enter' && document.activeElement.className.includes('ship')) hangar.go(); }
});

/* ---------- boot: resume saved run ---------- */
menu();
if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
