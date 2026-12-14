/* NOVA 6 - voice memos (real mic), photo editor, tidy home */
(function(){
'use strict';
const OS = window.OS, NOVA = window.NOVA, IMPL = window.IMPL, esc = window.escapeHTML, el = window.el;
const $ = id => document.getElementById(id);
const MEMO_KEY = 'nova.v6.memos';
const V = OS.lsGet('nova.v6.state', {}) || {};
const saveV = () => OS.lsSet('nova.v6.state', V);

/* ============ 0. only v6 announces itself ============ */
(function(){
  try{
    const orig = OS.notify;
    OS.notify = function(o){
      if(o && /NOVA\s*5/.test(String(o.app || '')) && /5\.0/.test(String(o.title || ''))) return;
      return orig.apply(OS, arguments);
    };
  }catch(e){}
})();

/* ============ 1. Voice Memos ============ */
function memos(){ const m = OS.lsGet(MEMO_KEY, []); return Array.isArray(m) ? m : []; }
function saveMemos(m){ return OS.lsSet(MEMO_KEY, m); }
function fmtDur(s){ s = Math.max(0, Math.round(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); }
function pickMime(){
  const list = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg'];
  for(const m of list){ try{ if(window.MediaRecorder && MediaRecorder.isTypeSupported(m)) return m; }catch(e){} }
  return '';
}

IMPL.memos = function(host){
  let rec = null, stream = null, chunks = [], t0 = 0, tick = null, playing = null;
  host.innerHTML = '<div class="app memos">' +
    '<div class="memos__head"><h1>Voice Memos</h1><p id="memosSub">' + (memos().length ? memos().length + ' تسجيل محفوظ' : 'مفيش تسجيلات لسه') + '</p></div>' +
    '<div class="memos__stage"><div class="memos__wave" id="memosWave"></div>' +
      '<div class="memos__time" id="memosTime">0:00</div>' +
      '<button class="memos__rec" id="memosRec" aria-label="Record"><i></i></button>' +
      '<div class="memos__hint" id="memosHint">دوس الميكروفون واتكلم</div></div>' +
    '<div class="memos__list" id="memosList"></div>' +
    '</div>';
  const list = host.querySelector('#memosList');
  const sub = host.querySelector('#memosSub');
  const timeEl = host.querySelector('#memosTime');
  const hint = host.querySelector('#memosHint');
  const recBtn = host.querySelector('#memosRec');
  const wave = host.querySelector('#memosWave');

  for(let i = 0; i < 28; i++){
    const b = document.createElement('i');
    b.style.height = (14 + Math.round(Math.random() * 26)) + '%';
    wave.appendChild(b);
  }
  const bars = [...wave.children];

  function paint(){
    const m = memos();
    sub.textContent = m.length ? m.length + ' تسجيل محفوظ' : 'مفيش تسجيلات لسه';
    list.innerHTML = m.length ? m.map(x =>
      '<div class="memos__row" data-memo="' + x.id + '">' +
        '<button class="memos__play" data-play="' + x.id + '" aria-label="play">▶</button>' +
        '<div class="memos__meta"><b>' + esc(x.name || 'تسجيل') + '</b><span>' + fmtDur(x.dur) + ' · ' + new Date(x.ts).toLocaleTimeString('ar-EG', {hour:'2-digit', minute:'2-digit'}) + '</span></div>' +
        '<button class="memos__del" data-del="' + x.id + '" aria-label="delete">✕</button>' +
      '</div>').join('') : '<div class="memos__empty">سجّل أول مذكرة صوتية من الزر فوق.</div>';
    list.querySelectorAll('[data-play]').forEach(b => b.addEventListener('click', () => play(b.dataset.play, b)));
    list.querySelectorAll('[data-del]').forEach(b => b.addEventListener('click', () => {
      saveMemos(memos().filter(x => x.id !== b.dataset.del));
      paint();
      OS.toast('اتمسح');
    }));
  }
  function play(id, btn){
    const m = memos().find(x => x.id === id);
    if(!m) return;
    if(playing){ playing.pause(); playing = null; }
    if(btn.dataset.on === '1'){ btn.dataset.on = '0'; btn.textContent = '▶'; return; }
    const a = new Audio(m.data);
    playing = a;
    btn.dataset.on = '1'; btn.textContent = '❚❚';
    a.onended = () => { btn.dataset.on = '0'; btn.textContent = '▶'; };
    a.play().catch(() => OS.toast('مش قادر يشغّل التسجيل'));
  }
  async function start(){
    if(!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || !window.MediaRecorder){
      hint.textContent = 'المتصفح ده مش بيدعم التسجيل';
      return;
    }
    try{
      stream = await navigator.mediaDevices.getUserMedia({audio: true});
    }catch(e){
      hint.textContent = 'لازم تسمح للميكروفون من إعدادات المتصفح';
      OS.toast('من غير إذن الميكروفون مفيش تسجيل');
      return;
    }
    const mime = pickMime();
    try{ rec = mime ? new MediaRecorder(stream, {mimeType: mime}) : new MediaRecorder(stream); }
    catch(e){ rec = new MediaRecorder(stream); }
    chunks = [];
    rec.ondataavailable = e => { if(e.data && e.data.size) chunks.push(e.data); };
    rec.onstop = () => {
      const ms = Date.now() - t0;
      const blob = new Blob(chunks, {type: (rec && rec.mimeType) || 'audio/webm'});
      if(stream){ stream.getTracks().forEach(t => t.stop()); stream = null; }
      if(ms < 700 || !blob.size){ hint.textContent = 'التسجيل كان قصير جداً'; paintIdle(); return; }
      const rd = new FileReader();
      rd.onload = () => {
        const all = memos();
        all.unshift({id: 'm' + Date.now(), ts: Date.now(), dur: ms / 1000, mime: blob.type, name: 'تسجيل ' + (all.length + 1), data: rd.result});
        if(!saveMemos(all.slice(0, 12))) OS.toast('مساحة التخزين اتملّت');
        paint();
        paintIdle();
        OS.toast('اتحفظ التسجيل');
      };
      rd.readAsDataURL(blob);
    };
    rec.start();
    t0 = Date.now();
    recBtn.classList.add('is-rec');
    hint.textContent = 'بيسجّل... دوس تاني عشان توقف';
    tick = setInterval(() => {
      timeEl.textContent = fmtDur((Date.now() - t0) / 1000);
      bars.forEach(b => { b.style.height = (12 + Math.round(Math.random() * 70)) + '%'; });
      if(Date.now() - t0 > 60000) stop();
    }, 160);
  }
  function paintIdle(){
    recBtn.classList.remove('is-rec');
    if(tick){ clearInterval(tick); tick = null; }
    timeEl.textContent = '0:00';
    bars.forEach(b => { b.style.height = (14 + Math.round(Math.random() * 26)) + '%'; });
    if(!hint.textContent || /بيسجّل/.test(hint.textContent)) hint.textContent = 'دوس الميكروفون واتكلم';
  }
  function stop(){
    if(rec && rec.state !== 'inactive'){ rec.stop(); }
    rec = null;
  }
  recBtn.addEventListener('click', () => { if(rec) stop(); else start(); });
  paint();
  paintIdle();
  host.addEventListener('DOMNodeRemoved', () => { stop(); });
};

const MEMO_APP = {id:'memos', name:'Voice Memos', ar:'مذكرات صوتية', g1:'#ff5f6d', g2:'#c2185b', icon:'memos', dark:true};
if(!window.appById('memos')){
  NOVA.ICON.memos = () => '<rect x="2.4" y="2.4" width="19.2" height="19.2" rx="4.4" fill="#1b1b20"/>' +
    '<rect x="9.6" y="5.6" width="4.8" height="9.2" rx="2.4" fill="#ff6b81"/>' +
    '<path d="M7.4 12.2a4.6 4.6 0 009.2 0" fill="none" stroke="#ff6b81" stroke-width="1.6" stroke-linecap="round"/>' +
    '<path d="M12 16.8v2.2" stroke="#ff6b81" stroke-width="1.6" stroke-linecap="round"/>';
  NOVA.ALL_APPS.push(MEMO_APP);
  NOVA.APPS.push(MEMO_APP);
}

/* ============ 2. Photo editor ============ */
let edState = null;
function openEditor(src){
  const ov = el('<div class="v6-ed">' +
    '<div class="v6-ed__top"><button class="v6-ed__x" data-x="1">✕</button><span>تحرير الصورة</span></div>' +
    '<div class="v6-ed__stage"><canvas id="v6cv"></canvas></div>' +
    '<div class="v6-ed__bar">' +
      '<button data-act="rot">تدوير</button>' +
      '<button data-act="crop">قص مربع</button>' +
      '<button data-act="filter">فلتر</button>' +
      '<button data-act="save" class="is-main">تعيين خلفية</button>' +
    '</div></div>');
  document.body.appendChild(ov);
  const cv = ov.querySelector('#v6cv');
  const img = new Image();
  edState = {rot: 0, crop: false, filter: 0};
  const FILTERS = ['none', 'warm', 'cool', 'bw', 'vivid'];
  function draw(){
    const ctx = cv.getContext('2d');
    const w0 = img.naturalWidth, h0 = img.naturalHeight;
    const rot = edState.rot % 360;
    const swap = rot === 90 || rot === 270;
    let sw = swap ? h0 : w0, sh = swap ? w0 : h0;
    if(edState.crop){
      const s = Math.min(sw, sh);
      sw = s; sh = s;
    }
    const maxW = Math.min(window.innerWidth - 24, 900);
    const maxH = window.innerHeight * 0.6;
    const k = Math.min(maxW / sw, maxH / sh, 1);
    cv.width = Math.round(sw * k);
    cv.height = Math.round(sh * k);
    ctx.save();
    ctx.clearRect(0, 0, cv.width, cv.height);
    ctx.translate(cv.width / 2, cv.height / 2);
    ctx.rotate(rot * Math.PI / 180);
    const f = FILTERS[edState.filter];
    ctx.filter = f === 'warm' ? 'sepia(.35) saturate(1.2)' : f === 'cool' ? 'hue-rotate(-18deg) saturate(1.1)'
      : f === 'bw' ? 'grayscale(1)' : f === 'vivid' ? 'saturate(1.5) contrast(1.08)' : 'none';
    const dw = swap ? cv.height : cv.width;
    const dh = swap ? cv.width : cv.height;
    ctx.drawImage(img, -dw / 2, -dh / 2, dw, dh);
    ctx.restore();
  }
  img.onload = draw;
  img.src = src;
  ov.addEventListener('click', e => {
    const b = e.target.closest('[data-act],[data-x]');
    if(!b) return;
    if(b.dataset.x){ ov.remove(); edState = null; return; }
    const a = b.dataset.act;
    if(a === 'rot'){ edState.rot = (edState.rot + 90) % 360; draw(); }
    else if(a === 'crop'){ edState.crop = !edState.crop; b.classList.toggle('is-on', edState.crop); draw(); }
    else if(a === 'filter'){ edState.filter = (edState.filter + 1) % FILTERS.length; draw(); OS.toast(FILTERS[edState.filter]); }
    else if(a === 'save'){
      let out;
      try{ out = cv.toDataURL('image/jpeg', 0.9); }catch(err){ OS.toast('مش قادر أحفظ الصورة'); return; }
      const done = () => { ov.remove(); edState = null; };
      if(OS.setWallpaper) OS.setWallpaper(out).then(done); else done();
    }
  });
}
/* add an edit button to the Photos viewer */
function addEditorButton(){
  const bar = document.querySelector('.photo-view__bar');
  if(!bar || bar.querySelector('[data-v6edit]')) return;
  const b = el('<button data-v6edit="1">تحرير</button>');
  b.addEventListener('click', e => {
    e.stopPropagation();
    const img = document.querySelector('.photo-view__img img');
    if(!img){ OS.toast('الصور المولّدة مش ملف حقيقي'); return; }
    openEditor(img.src);
  });
  bar.insertBefore(b, bar.lastElementChild);
}
function relabel(){
  document.querySelectorAll('.listhead').forEach(h => {
    if(h.textContent.trim() === 'NOVA 5') h.textContent = 'NOVA 6';
  });
}
new MutationObserver(() => { try{ addEditorButton(); relabel(); ensurePhotoWidget(); }catch(e){} })
  .observe(document.body, {childList: true, subtree: true});

/* ============ 2b. Photos: real photos only, no demo scenes ============ */
(function realPhotos(){
  const navBar = NOVA.navBar;
  function styles(){
    if($('v6-ph-style')) return;
    const st = document.createElement('style');
    st.id = 'v6-ph-style';
    st.textContent = '.v6-ph-empty{padding:56px 26px;text-align:center;color:var(--ink2)}' +
      '.v6-ph-empty__ico{font-size:46px;line-height:1;opacity:.5;margin-bottom:14px}' +
      '.v6-ph-empty__t{font-size:19px;font-weight:600;color:var(--ink);margin-bottom:8px}' +
      '.v6-ph-empty__s{font-size:13.5px;line-height:1.7;margin-bottom:20px}' +
      '.v6-ph-empty .v5-btn{display:inline-block;width:auto;padding:11px 22px}' +
      '.v6-ph-count{padding:0 14px 8px;font-size:12px;color:var(--ink2)}';
    document.head.appendChild(st);
  }
  IMPL.photos = function(host){
    styles();
    const mine = (OS.photos() || []);
    let body;
    if(!mine.length){
      body = '<div class="app__body v6-ph-empty">' +
        '<div class="v6-ph-empty__ico">🖼</div>' +
        '<div class="v6-ph-empty__t">مفيش صور لسه</div>' +
        '<div class="v6-ph-empty__s">أي صورة تصوّرها بالكاميرا أو تختارها من معرضك هتظهر هنا.</div>' +
        '<button class="v5-btn v5-btn--main" data-v6cam="1">افتح الكاميرا</button>' +
      '</div>';
    } else {
      body = '<div class="app__body"><div class="v6-ph-count">' + mine.length + ' صورة</div>' +
        '<div class="photos__grid">' + mine.map((src, i) =>
          '<button class="photos__cell" data-shot="' + i + '"><img src="' + src + '" alt=""></button>').join('') +
        '</div></div>';
    }
    host.innerHTML = '<div class="app">' + navBar('Photos', {big:true}) + body + '</div>';
    const cam = host.querySelector('[data-v6cam]');
    if(cam) cam.addEventListener('click', () => OS.openApp('camera', null));
    host.querySelectorAll('[data-shot]').forEach(b => b.addEventListener('click', () => view(+b.dataset.shot)));

    function view(i){
      const p = el('<div class="photo-view"><div class="photo-view__stage"><div class="photo-view__slide">' +
        '<div class="photo-view__img is-photo"><img src="' + mine[i] + '" alt=""></div></div></div>' +
        '<div class="photo-view__bar"><button data-close>رجوع</button>' +
        '<span class="photo-view__count">' + (i + 1) + ' من ' + mine.length + '</span>' +
        '<button data-setwp="1">خلفية</button></div></div>');
      host.appendChild(p);
      p.querySelector('[data-close]').addEventListener('click', () => p.remove());
      p.querySelector('[data-setwp]').addEventListener('click', e => {
        e.stopPropagation();
        const src = mine[i];
        const before = OS.photos().slice();
        if(!OS.setWallpaper){ OS.toast('مش متاح'); return; }
        OS.setWallpaper(src).then(() => {
          const now = OS.photos();
          if(now.length > before.length && now[0] === src && before.indexOf(src) >= 0){
            OS.lsSet('nova.photos.v2', now.slice(1));
          }
          p.remove();
          OS.toast('الخلفية اتغيّرت');
        }).catch(() => OS.toast('مش قادر أطبّق الصورة'));
      });
      let x0 = null;
      const stage = p.querySelector('.photo-view__stage');
      stage.addEventListener('pointerdown', e => { x0 = e.clientX; });
      stage.addEventListener('pointerup', e => {
        if(x0 === null) return;
        const dx = e.clientX - x0; x0 = null;
        if(Math.abs(dx) > 40 && mine.length > 1){
          p.remove(); view((i + (dx < 0 ? 1 : mine.length - 1)) % mine.length);
        }
      });
    }
  };
})();

/* ============ 2d. Stocks: render inside the normal app shell ============ */
(function stocksFix(){
  const navBar = NOVA.navBar;
  const EQ = [
    {sym:'AAPL', name:'Apple', px:284.31, chg:1.24, seed:3},
    {sym:'MSFT', name:'Microsoft', px:512.88, chg:-0.42, seed:7},
    {sym:'NVDA', name:'NVIDIA', px:196.04, chg:2.87, seed:11},
    {sym:'TSLA', name:'Tesla', px:441.62, chg:-1.85, seed:5},
    {sym:'^CASE30', name:'EGX 30', px:38214.7, chg:0.63, seed:9},
    {sym:'^GSPC', name:'S&P 500', px:6842.19, chg:0.31, seed:13}
  ];
  const NAMES = {bitcoin:'Bitcoin', ethereum:'Ethereum', solana:'Solana', binancecoin:'BNB'};
  const SYMS = {bitcoin:'BTC', ethereum:'ETH', solana:'SOL', binancecoin:'BNB'};
  function spark(seed, up){
    const n = 26, pts = [];
    let v = 50;
    for(let i = 0; i < n; i++){
      v += Math.sin((i + seed) * 1.7) * 6 + Math.sin((i + seed) * 0.6) * 4 + (up ? 0.9 : -0.7);
      pts.push(Math.max(6, Math.min(94, v)));
    }
    const d = pts.map((q, i) => (i ? 'L' : 'M') + (i / (n - 1) * 100).toFixed(1) + ' ' + (100 - q).toFixed(1)).join(' ');
    return '<svg viewBox="0 0 100 100" preserveAspectRatio="none"><path d="' + d + '" fill="none" stroke="' +
      (up ? '#32d74b' : '#ff453a') + '" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke"/></svg>';
  }
  const money = v => (typeof v === 'number' && isFinite(v)) ? (v >= 1000 ? v.toLocaleString('en-US', {maximumFractionDigits:0}) : v.toFixed(2)) : '--';
  IMPL.stocks = function(host){
    const L = window.LIVE || {};
    function rows(){
      const crypto = (L.crypto || []).map((c, i) => ({
        sym: SYMS[c.id] || String(c.id || '').slice(0, 4).toUpperCase(),
        name: NAMES[c.id] || c.id,
        px: c.usd, chg: c.chg || 0, real: true, seed: i * 4 + 2
      }));
      return crypto.concat(EQ);
    }
    function render(){
      if(!host.isConnected) return;
      const list = rows();
      const live = (L.crypto || []).length > 0;
      host.innerHTML = '<div class="app">' + navBar('Stocks', {big:true}) +
        '<div class="app__body"><div class="stk"><div class="stk__head"><h1>Stocks</h1>' +
        '<p>' + (live ? 'أسعار الكريبتو حقيقية من CoinGecko' : 'بيتم تحميل الأسعار...') + '</p></div>' +
        '<div class="stk__list">' + list.map(r => {
          const up = (r.chg || 0) >= 0;
          return '<button class="stk__row" data-s="' + esc(r.sym) + '"><div class="stk__sym"><b>' + esc(r.sym) + '</b><span>' + esc(r.name) + '</span></div>' +
            '<div class="stk__spark">' + spark(r.seed, up) + '</div>' +
            '<div class="stk__px"><b>' + money(r.px) + '</b>' +
            '<span class="' + (up ? 'up' : 'down') + '">' + (up ? '+' : '') + (r.chg || 0).toFixed(2) + '%' +
            (r.real ? '<i class="stk__badge">LIVE</i>' : '') + '</span></div></button>';
        }).join('') + '</div></div></div></div>';
      host.querySelectorAll('[data-s]').forEach(b => b.addEventListener('click', () => {
        const r = list.find(x => x.sym === b.dataset.s);
        if(!r) return;
        OS.sheet('<div class="sheet__grab"></div><h3>' + esc(r.sym) + ' · ' + esc(r.name) + '</h3>' +
          '<p style="font-size:30px;color:#fff;margin-top:8px">' + money(r.px) + ' USD</p>' +
          '<p class="' + ((r.chg || 0) >= 0 ? 'up' : 'down') + '" style="font-size:14px">' +
          ((r.chg || 0) >= 0 ? '+' : '') + (r.chg || 0).toFixed(2) + '% خلال ٢٤ ساعة</p>' +
          '<div class="stk__chart">' + spark(r.seed, (r.chg || 0) >= 0) + '</div>' +
          '<p style="margin-top:10px">' + (r.real ? 'السعر ده حقيقي وجاي من CoinGecko دلوقتي.' : 'الأسهم دي بيانات توضيحية جوه البروتوتايب، مش أسعار حقيقية.') + '</p>' +
          '<div class="sheet__btns"><button data-close>تم</button></div>');
      }));
    }
    try{ render(); }catch(e){}
    try{ if(L.loadCrypto) L.loadCrypto(); }catch(e){}
    try{ if(L.on) L.on(() => { try{ render(); }catch(e){} }); }catch(e){}
  };
})();

/* ============ 3. home placement ============ */
/* renderHome() rebuilds page two, which drops the v5 photo widget; put it back */
function ensurePhotoWidget(){
  const track = $('track');
  if(!track) return;
  const page = track.querySelectorAll('.home__page')[1];
  if(!page || page.querySelector('#v5PhotoW')) return;
  const box = page.querySelector('.v4-w');
  if(!box) return;
  const shots = OS.photos() || [];
  const last = shots[0];
  const w = el('<div class="v5-w" id="v5PhotoW"><button class="v5-w__card" id="v5PhotoCard">' +
    (last ? '<div class="v5-w__img" style="background-image:url(\'' + last + '\')"></div>'
          : '<div class="v5-w__img v5-w__img--empty"><span>مفيش صور لسه</span></div>') +
    '<div class="v5-w__meta"><b>الصور</b><span>' + (shots.length ? shots.length + ' صورة من كاميرتك' : 'صوّر حاجة من الكاميرا') + '</span></div>' +
    '</button></div>');
  box.appendChild(w);
  const card = w.querySelector('#v5PhotoCard');
  if(card) card.addEventListener('click', () => OS.openApp('photos', null));
}
function placeMemos(){
  const HOME = OS.home;
  if(!HOME || !Array.isArray(HOME.pages)) return;
  if(HOME.pages.flat().indexOf('memos') < 0){
    if(HOME.pages.length > 1 && HOME.pages[1].length < 11) HOME.pages[1].push('memos');
    else HOME.pages.push(['memos']);
    try{ OS.lsSet('nova.home.v3', HOME); }catch(e){}
  }
  if(OS.renderHome) OS.renderHome();
  setTimeout(ensurePhotoWidget, 120);
}

/* ============ 4. what's new + version ============ */
function whatsNew6(){
  OS.sheet('<div class="v4-sheet v5-new"><div class="sheet__grab"></div><h3>NOVA 6.0</h3>' +
    '<p>اللي اتضاف فوق 5.0:</p>' +
    '<div class="v5-new__row"><b>Voice Memos</b><span>تطبيق جديد بيسجّل بصوتك فعلاً من ميكروفون التلفون، وبيتشغّل جوه التطبيق. التسجيل بيتحفظ على جهازك.</span></div>' +
    '<div class="v5-new__row"><b>محرّر صور</b><span>من Photos ← تحرير: تدوير، قص مربع، فلتر، وبعدها تعيينها خلفية على طول.</span></div>' +
    '<div class="v5-new__row"><b>تنظيم أحسن</b><span>الأيقونات الجديدة بتتحط على الصفحة التانية لوحدها، مفيش زحمة على الأولى.</span></div>' +
    '<button class="v4-done" data-close="1">تمام</button></div>');
}
document.addEventListener('click', e => {
  const r = e.target.closest('[data-v4open="new"]');
  if(!r) return;
  e.preventDefault(); e.stopPropagation();
  whatsNew6();
}, true);
(function version(){
  const sub = document.querySelector('.boot__sub');
  if(sub) sub.textContent = 'الإصدار 6.0';
})();

function start(){
  try{ placeMemos(); }catch(e){}
  try{ addEditorButton(); ensurePhotoWidget(); }catch(e){}
  if(!V.welcome6){
    V.welcome6 = true; saveV();
    setTimeout(() => OS.notify({appId:'memos', app:'NOVA 6', title:'6.0 نزل', body:'تطبيق Voice Memos بيسجّل بصوتك، ومحرّر صور جديد في Photos.'}), 2800);
  }
}
if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
else start();
setTimeout(start, 1000);
})();
