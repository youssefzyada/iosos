/* NOVA 7 - delete apps, full Phone app, language switch, voice memos, photo editor */
(function(){
'use strict';
const OS = window.OS, NOVA = window.NOVA, IMPL = window.IMPL, esc = window.escapeHTML, el = window.el;
const $ = id => document.getElementById(id);
const MEMO_KEY = 'nova.v6.memos';
const BUILD = (() => { try{ return (document.title || '').replace(/^NOVA\s*/, '').trim() || '27'; }catch(e){ return '27'; } })();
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
    const v = h.textContent.trim();
    if(/^NOVA/.test(v) && v !== 'NOVA ' + BUILD) h.textContent = 'NOVA ' + BUILD;
  });
  document.querySelectorAll('[data-v4cc="nova"] span').forEach(sp => {
    const cur = sp.textContent.trim();
    if(/^NOVA/.test(cur) && cur !== 'NOVA ' + BUILD) sp.textContent = 'NOVA ' + BUILD;
  });
  document.querySelectorAll('.home__hint').forEach(h => {
    const txt = h.textContent;
    if(txt.indexOf('NOVA ' + BUILD) < 0 && txt.trim()) h.textContent = txt.trim().replace(/ · NOVA 27(\.\d+)?$/, '') + ' · NOVA ' + BUILD;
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

/* ============ 2e. closing the last app + language ============ */
(function closingFix(){
  const origToast = OS.toast;
  const EMPTY = /^\u0645\u0641\u064a\u0634 \u062a\u0637\u0628\u064a\u0642\u0627\u062a \u0645\u0641\u062a\u0648\u062d\u0629/; /* مفيش تطبيقات مفتوحة */
  OS.toast = function(msg){
    if(EMPTY.test(String(msg || ''))){
      const sw = document.getElementById('switcher') || document.querySelector('.switcher');
      if(sw) sw.classList.remove('is-open');
      if(document.body.classList.contains('in-app') && OS.closeApp) OS.closeApp();
      return;
    }
    return origToast.apply(this, arguments);
  };
})();

/* ============ 2f. the switcher's X closes the app itself ============ */
(function killCloses(){
  let CUR = null;
  const oa = OS.openApp, oc = OS.closeApp;
  if(oa) OS.openApp = function(id){ CUR = id; return oa.apply(this, arguments); };
  if(oc) OS.closeApp = function(){ CUR = null; return oc.apply(this, arguments); };
  document.addEventListener('click', e => {
    const k = e.target && e.target.closest ? e.target.closest('[data-kill]') : null;
    if(!k) return;
    const id = k.dataset.kill;
    if(id && CUR === id && OS.closeApp) setTimeout(() => { try{ OS.closeApp(); }catch(err){} }, 40);
  }, true);
  OS.v6 = OS.v6 || {};
  OS.v6.currentApp = () => CUR;
})();

(function language(){
  const KEY = 'nova.v6.lang';
  let LANG = OS.lsGet(KEY, 'ar') === 'en' ? 'en' : 'ar';
  const C2F = {
    'مفيش صور لسه': 'لا توجد صور بعد',
    'صوّر حاجة من الكاميرا': 'التقط صورة بالكاميرا',
    'مفيش تذكيرات': 'لا توجد تذكيرات',
    'بيتشحن': 'جارٍ الشحن',
    'بيتشحن · بيانات حقيقية': 'جارٍ الشحن · بيانات حقيقية',
    'اسحب يمين وشمال للصفحات · نزّل تطبيقات من Nova Store': 'اسحب يميناً ويساراً بين الصفحات · نزّل تطبيقات من Nova Store',
    'اسحب لفوق للفتح': 'اسحب للأعلى للفتح',
    'امسح الكل': 'مسح الكل',
    'مفيش إشعارات.': 'لا توجد إشعارات.',
    'أي حاجة بتحصل في NOVA بتظهر هنا.': 'كل ما يحدث في NOVA يظهر هنا.',
    'اكتب اسم تطبيق · أو اسحب لتحت في أي وقت': 'اكتب اسم تطبيق · أو اسحب للأسفل في أي وقت',
    'مفيش': 'لا يوجد',
    'مسح بيانات البروتوتايب': 'مسح بيانات النموذج',
    'اللي جديد في 4.0': 'الجديد في 4.0',
    '- بلور حقيقي في Control Center · - بيانات حقيقية: بطارية، طقس، خرايط': '- تمويه حقيقي في مركز التحكم · - بيانات حقيقية: البطارية والطقس والخرائط',
    'البطارية والشبكة والطقس والخرايط بيانات حقيقية': 'البطارية والشبكة والطقس والخرائط بيانات حقيقية',
    '7.1 نزل · حذف التطبيقات بضغطة مطوّلة، تطبيق التليفون كامل، واختيار اللغة عربي فصحى أو إنجليزي.': '7.1 متاح · حذف التطبيقات بضغطة مطوّلة، تطبيق التليفون كامل، واختيار اللغة عربية فصحى أو إنجليزية.',
    'حول الجهاز': 'حول الجهاز',
    'رمز القفل': 'رمز القفل'
  };
  const PAIRS = [
    ['لا توجد صور بعد', 'No photos yet'],
    ['التقط صورة بالكاميرا', 'Take a photo with the camera'],
    ['لا توجد تذكيرات', 'No reminders'],
    ['جارٍ الشحن', 'Charging'],
    ['جارٍ الشحن · بيانات حقيقية', 'Charging · real data'],
    ['اسحب يميناً ويساراً بين الصفحات · نزّل تطبيقات من Nova Store', 'Swipe left and right for pages · Get apps from Nova Store'],
    ['اسحب للأعلى للفتح', 'Swipe up to open'],
    ['مسح الكل', 'Clear all'],
    ['لا توجد إشعارات.', 'No notifications.'],
    ['كل ما يحدث في NOVA يظهر هنا.', 'Anything that happens in NOVA appears here.'],
    ['اكتب اسم تطبيق · أو اسحب للأسفل في أي وقت', 'Type an app name · or swipe down anytime'],
    ['لا يوجد', 'None'],
    ['مسح بيانات النموذج', 'Reset prototype data'],
    ['الجديد في 4.0', "What's new in 4.0"],
    ['تم', 'Done'],
    ['إلغاء', 'Cancel'],
    ['الإشعارات', 'Notifications'],
    ['الأصوات', 'Sounds'],
    ['السطوع', 'Brightness'],
    ['الخلفية', 'Wallpaper'],
    ['الخلفية من صورك', 'Wallpaper from your photos'],
    ['صوري', 'My photos'],
    ['حول الجهاز', 'About'],
    ['التخزين', 'Storage'],
    ['البطارية والشبكة والطقس والخرائط بيانات حقيقية', 'Battery, network, weather and maps are real data'],
    ['رمز القفل', 'Passcode'],
    ['مقفول', 'Off'],
    ['ساعة 24', '24-hour time'],
    ['عدم الإزعاج', 'Do Not Disturb'],
    ['معلومات النظام', 'System information'],
    ['القاهرة', 'Cairo'],
    ['غيوم متفرقة', 'Partly cloudy'],
    ['أعلى 19°', 'H 19°'],
    ['أقل 12°', 'L 12°'],
    ['شبكة البيت', 'Home network'],
    ['الآن', 'Now'],
    ['يوسف زيادة', 'Youssef Zyada'],
    ['أفكار NOVA', 'NOVA ideas'],
    ['الصور', 'Photos'],
    ['أدوات', 'Tools'],
    ['التقويم', 'Calendar'],
    ['الطقس', 'Weather'],
    ['الخرايط', 'Maps'],
    ['الكاميرا', 'Camera'],
    ['البريد', 'Mail'],
    ['الملفات', 'Files'],
    ['الأسهم', 'Stocks'],
    ['الكتب', 'Books'],
    ['الصحة', 'Health'],
    ['المحفظة', 'Wallet'],
    ['التذكيرات', 'Reminders'],
    ['الساعة', 'Clock'],
    ['الحاسبة', 'Calculator'],
    ['ملاحظات', 'Notes'],
    ['الإعدادات', 'Settings'],
    ['الرسايل', 'Messages'],
    ['الموسيقى', 'Music'],
    ['سفاري', 'Safari'],
    ['التليفون', 'Phone']
  ];
  PAIRS.push(
    ['أمس', 'Yesterday'],
    ['ابدأ', 'Start'],
    ['تصفير', 'Reset'],
    ['مسح', 'Clear'],
    ['ابحث', 'Search'],
    ['اليوم', 'Today'],
    ['مكتملة', 'Completed'],
    ['المجلدات', 'Folders'],
    ['مختارة', 'Selected'],
    ['تحميل', 'Download'],
    ['الأخبار', 'News'],
    ['النرد', 'Dice'],
    ['كشاف', 'Flashlight'],
    ['الرسايل', 'Messages'],
    ['قائمة الشغل', 'Work list'],
    ['فكرة سريعة', 'Quick idea'],
    ['مطلوبان', 'Two due'],
    ['منذ ساعة', '1 hour ago'],
    ['أحمد', 'Ahmed'],
    ['بعد ١٠', 'After 10'],
    ['جيد. انشرها.', 'Good. Ship it.'],
    ['مفتوحة الآن', 'Open now'],
    ['واتساب ويب', 'WhatsApp Web'],
    ['الموسوعة الحرة', 'Free encyclopedia'],
    ['كود ومشاريع', 'Code and projects'],
    ['الطرق والاتجاهات', 'Routes and directions'],
    ['فيديوهات قصيرة', 'Short videos'],
    ['تطبيقات ويب حقيقية', 'Real web apps'],
    ['فيديو وموسيقى', 'Video and music'],
    ['ملفات ومجلدات النظام', 'System files and folders'],
    ['ارمِ نرداً عشوائياً', 'Roll a random die'],
    ['ارسم بإصبعك', 'Draw with your finger'],
    ['شاشة بيضاء', 'White screen'],
    ['2 عنصر', '2 items'],
    ['1 عنصر', '1 item'],
    ['0 عنصر', '0 items'],
    ['افتح Reminders', 'Open Reminders'],
    ['أعلى 19° · أقل 12°', 'H 19° · L 12°'],
    ['15° غيوم متفرقة · القاهرة', '15° Partly cloudy · Cairo'],
    ['راجع بلور الـ Control Center', 'Check the Control Center blur'],
    ['التقط لقطة للنسخة الثالثة على 375×667', 'Screenshot v3 at 375×667'],
    ['انشر على GitHub Pages', 'Publish to GitHub Pages'],
    ['سيصل الطلب بين الرابعة والسابعة مساءً اليوم.', 'The order arrives between 4 and 7 PM today.'],
    ['الخرائط', 'Maps']
  );
  const C2F_EXTRA = {
    'فاتحها دلوقتي': 'مفتوحة الآن',
    'دلوقتي': 'الآن',
    'تمام كده. انشرها.': 'جيد. انشرها.',
    'الطلب هيوصل بين ٤ و٧ المغرب النهاردة.': 'سيصل الطلب بين الرابعة والسابعة مساءً اليوم.',
    'من 1 ساعة': 'منذ ساعة',
    '2 مطلوبين': 'مطلوبان',
    'صوّر النسخة التالتة على 375×667': 'التقط لقطة للنسخة الثالثة على 375×667',
    'ترمي نرد عشوائي': 'ارمِ نرداً عشوائياً',
    'ترسم بإصبعك': 'ارسم بإصبعك',
    'شاشة بيضا': 'شاشة بيضاء',
    'الخرايط': 'الخرائط',
    'مفيش تطبيقات محذوفة': 'لا توجد تطبيقات محذوفة'
  };
  Object.keys(C2F_EXTRA).forEach(k => { C2F[k] = C2F_EXTRA[k]; });
  PAIRS.push(
    ['على مدار الساعة', 'Hourly'],
    ['٧ أيام', '7 days'],
    ['اليوم', 'Today'],
    ['الثلاثاء', 'Tue'], ['الأربعاء', 'Wed'], ['الخميس', 'Thu'],
    ['الجمعة', 'Fri'], ['السبت', 'Sat'], ['الأحد', 'Sun'], ['الاثنين', 'Mon'],
    ['الشروق', 'Sunrise'], ['الغروب', 'Sunset'],
    ['الإحساس', 'Feels like'], ['الريح', 'Wind'], ['كم/س', 'km/h'], ['شمال غرب', 'Northwest'],
    ['جودة الهواء', 'Air quality'],
    ['بيانات حقيقية من Open-Meteo · تحدّثت الآن', 'Real data from Open-Meteo · updated just now'],
    ['مصر', 'Egypt'],
    ['اقرأ ١٥ دقيقة اليوم', 'Read 15 minutes today'],
    ['مكتبتك', 'Your library'], ['قيد القراءة', 'Reading now'],
    ['الطريق إلى الشمس', 'The Road to the Sun'],
    ['حكايات من الشارع', 'Stories from the Street'],
    ['صندوق ألوان', 'A Box of Colours'],
    ['حركة', 'Move'], ['تمرين', 'Exercise'], ['وقوف', 'Stand'], ['خطوات', 'Steps'],
    ['هدف 10,000', 'Goal 10,000'], ['النبض', 'Heart rate'],
    ['آخر قياس ٩:١٢', 'Last measured 9:12'],
    ['الخطوات · ٧ أيام', 'Steps · 7 days'],
    ['متوسط 6,910', 'Average 6,910'],
    ['النوم · آخر ليلة', 'Sleep · last night'],
    ['المحفظة', 'Wallet'], ['آخر العمليات', 'Recent transactions'],
    ['مسح', 'Clear'],
    ['اكتب help تشوف الأوامر. كل حاجة هنا حقيقية: الملفات بتتحفظ في الجهاز.', 'Type help to see the commands. Everything here is real: files are saved on the device.'],
    ['تم تثبيت YouTube · ستجده في الصفحة الثانية.', 'YouTube installed · find it on the second page.'],
    ['تم تثبيت Wikipedia · ستجده في الصفحة الثانية.', 'Wikipedia installed · find it on the second page.'],
    ['برج القاهرة', 'Cairo Tower'], ['خان الخليلي', 'Khan el-Khalili'],
    ['الحسين · سوق قديم', 'Al-Hussein · old market'],
    ['المتحف المصري', 'The Egyptian Museum'],
    ['التحرير · ميدان التحرير', 'Tahrir · Tahrir Square'],
    ['كورنيش النيل', 'Nile Corniche'], ['جاردن سيتي', 'Garden City'],
    ['سيتي ستارز', 'City Stars'], ['مدينة نصر · مول', 'Nasr City · mall'],
    ['مطار القاهرة', 'Cairo Airport'], ['المطار · مبنى 3', 'Airport · Terminal 3'],
    ['المتصفح رفض إذن الموقع', 'The browser denied location permission'],
    ['ممتاز', 'Excellent'], ['جيد', 'Good'], ['سيئ', 'Poor'],
    ['صافي', 'Clear'], ['غائم', 'Cloudy'], ['شبورة', 'Mist'],
    ['مطر خفيف', 'Light rain'], ['مطر', 'Rain'], ['زخات مطر', 'Showers'],
    ['رعد', 'Thunder'], ['تلج خفيف', 'Light snow']
  );
  const C2F_EXTRA2 = {
    'النهاردة': 'اليوم',
    'جودة الهوا': 'جودة الهواء',
    'اتحدّثت الآن': 'تحدّثت الآن',
    'بتقراها': 'قيد القراءة',
    'اتسطّب': 'تم التثبيت',
    'هتلاقيه': 'ستجده',
    'الصفحة التانية': 'الصفحة الثانية',
    'دلوقتي': 'الآن'
  };
  Object.keys(C2F_EXTRA2).forEach(k => { C2F[k] = C2F_EXTRA2[k]; });

  PAIRS.push(
    ['مفضلة', 'Favorites'],
    ['المفضلة دي مواقع حقيقية. أي واحدة بتفتح في تاب جديد في المتصفح، وتسجيل الدخول بيحصل هناك بأمان.',
     'These favorites are real sites. Each one opens in a new browser tab, and signing in happens there securely.'],
    ['المواقع زي Google وYouTube مش بتسمح إنها تتفتح جوه صفحة تانية، فهتفتح في تاب جديد والمتصفح هو اللي بيسألك على تسجيل الدخول. لو مفتحتش لوحدها، اضغط الزر.',
     'Sites like Google and YouTube do not allow opening inside another page, so they open in a new tab and the browser asks you to sign in there. If it did not open on its own, press the button.'],
    ['دوس على الزر لو مفتحش لوحده', 'Press the button if it did not open on its own'],
    ['افتح موقع أو اكتب بحث', 'Open a site or search'],
    ['لو مفتحتش لوحدها، اضغط الزر', 'If it did not open on its own, press the button']
  );
  PAIRS.push(
    ['بيانات حقيقية من Open-Meteo · اتحدّثت الآن', 'Real data from Open-Meteo · updated just now'],
    ['التالي', 'Next'], ['نفس التوقيت', 'Same time'],
    ['لندن', 'London'], ['نيويورك', 'New York'], ['طوكيو', 'Tokyo'], ['دبي', 'Dubai'],
    ['ساعة إيقاف', 'Stopwatch'], ['المؤقت', 'Timer'],
    ['ديسمبر 2026', 'December 2026'], ['الاثنين، ١٤ ديسمبر', 'Monday, December 14'],
    ['١٣ ديسمبر', 'December 13'], ['١٢ ديسمبر', 'December 12'],
    ['الشاشة الرئيسية', 'Home Screen'], ['الملفات على الجهاز', 'Files on this device'], ['المستخدم', 'User'],
    ['تبديل', 'Flip'], ['مفيش كاميرا', 'No camera'],
    ['الجهاز ده مش لاقي كاميرا متاحة.', 'This device has no camera available.'],
    ['جرّب تاني', 'Try again'], ['مفيش تسجيلات لسه', 'No recordings yet'],
    ['دوس الميكروفون واتكلم', 'Tap the microphone and talk'],
    ['سجّل أول مذكرة صوتية من الزر فوق.', 'Record your first voice memo with the button above.'],
    ['من غير إذن الميكروفون مفيش تسجيل', 'No recording without microphone permission'],
    ['محوّل', 'Converter'], ['طول', 'Length'], ['وزن', 'Weight'], ['حرارة', 'Temperature'], ['بيانات', 'Data'],
    ['كم', 'km'], ['سم', 'cm'], ['ميل', 'mi'], ['قدم', 'ft'], ['بوصة', 'in'],
    ['1 م = 0.001 كم', '1 m = 0.001 km'],
    ['أسعار الكريبتو حقيقية من CoinGecko', 'Crypto prices are real, from CoinGecko'],
    ['الأسهم دي بيانات توضيحية جوه البروتوتايب، مش أسعار حقيقية.',
     'These stocks are demo data inside the prototype, not real prices.'],
    ['أضف', 'Add'], ['اتمسح الملف', 'File deleted'], ['اكتب حاجة الأول', 'Type something first'],
    ['المفاتيح', 'Keypad'], ['الأخيرة', 'Recents'], ['جهات الاتصال', 'Contacts'], ['المفضلة', 'Favorites'],
    ['مسح رقم', 'Clear number'], ['إضافة جهة اتصال', 'Add contact'],
    ['اللغة', 'Language'], ['العربية', 'Arabic'],
    ['التطبيقات المحذوفة', 'Deleted apps'], ['لا توجد تطبيقات محذوفة', 'No deleted apps'],
    ['اختر صورة من صورك', 'Choose a photo'], ['تمام', 'OK'],
    ['ارمي', 'Roll'], ['الشاشة دي بتبقى بيضا عشان تنوّر المكان.', 'This screen turns white to light up the place.'],
    ['دوس في أي حاجة ترجع', 'Tap anywhere to go back'],
    ['أي صورة تصوّرها بالكاميرا أو تختارها من معرضك هتظهر هنا.',
     'Any photo you take with the camera or pick from your library shows up here.'],
    ['افتح الكاميرا', 'Open camera'],
    ['الصورة بتتحفظ على الجهاز ده بس، وبتفضل بعد ما تقفل الصفحة.',
     'The photo is saved on this device only, and stays after you close the page.'],
    ['اكتب تذكيراً فوق واضغط أضف، وسيبقى محفوظاً.',
     'Type a reminder above and press Add, and it stays saved.'],
    ['+0.31% خلال ٢٤ ساعة', '+0.31% in 24 hours']
  );
  /* ---- 24-hour time: the switch flipped a flag nothing read. paintClock always drew
     24-hour text, so the toggle looked dead. Format every clock from the setting now. ---- */
  (function clock24(){
    const st = () => { try{ return !!(window.V4 && window.V4.settings && window.V4.settings.clock24); } catch(e){ return true; } };
    const pad2 = n => String(n).padStart(2, '0');
    const isEn = () => { try{ return !!(OS.v6 && OS.v6.lang && OS.v6.lang() === 'en'); } catch(e){ return false; } };
    const fmt = (h, m) => {
      if(st()) return pad2(h) + ':' + pad2(m);
      const h12 = (h % 12) || 12;
      return h12 + ':' + pad2(m) + ' ' + (isEn() ? (h < 12 ? 'AM' : 'PM') : (h < 12 ? 'ص' : 'م'));
    };
    OS.fmtClock = fmt;
    const orig = OS.paintClock;
    if(typeof orig === 'function'){
      OS.paintClock = function(){
        const r = orig.apply(this, arguments);
        try{
          const d = OS.now();
          const t = fmt(d.getHours(), d.getMinutes());
          ['sbTime', 'lockTime', 'ncTime'].forEach(id => {
            const el = document.getElementById(id);
            if(el && el.textContent !== t) el.textContent = t;
          });
        }catch(e){}
        return r;
      };
    }
    function convert(){
      const on = st();
      const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, null);
      let n, guard = 0;
      while((n = w.nextNode()) && guard++ < 8000){
        const t = n.nodeValue, s2 = t.trim();
        const m = s2.match(/^(\d{1,2}):(\d{2})(?:\s?(AM|PM|ص|م))?$/);
        if(!m) continue;
        const h = +m[1];
        if(h > 23) continue;
        if(!on){
          if(m[3]){
            let h24 = h % 12;
            if(m[3] === 'PM' || m[3] === 'م') h24 += 12;
            const want12 = fmt(h24, +m[2]);
            if(s2 !== want12) n.nodeValue = t.replace(s2, want12);
            continue;
          }
          const want = fmt(h, +m[2]);
          if(s2 !== want) n.nodeValue = t.replace(s2, want);
        } else if(m[3]){
          let h24 = h % 12;
          if(m[3] === 'PM' || m[3] === 'م') h24 += 12;
          const want = fmt(h24, +m[2]);
          if(s2 !== want) n.nodeValue = t.replace(s2, want);
        }
      }
    }
    let tmr = null;
    const schedule = () => { if(tmr) return; tmr = setTimeout(() => { tmr = null; try{ convert(); }catch(e){} }, 90); };
    new MutationObserver(schedule).observe(document.body, {childList: true, subtree: true, characterData: true});
    document.addEventListener('click', e => {
      const sw = e.target && e.target.closest ? e.target.closest('[data-v4sw="clock24"]') : null;
      if(!sw) return;
      setTimeout(() => { try{ if(OS.paintClock) OS.paintClock(); convert(); }catch(e){} }, 60);
    }, true);
    setTimeout(schedule, 400);
  })();

  /* ---- Clock: the offset label was computed from clock strings without handling the
     midnight wrap, so Tokyo showed -17 h instead of +7 h and Dubai -22 h instead of +2 h.
     Recompute it from the rendered times and only touch the label when the number changed. ---- */
  (function clockOffsets(){
    const orig = IMPL.clock;
    if(typeof orig !== 'function') return;
    IMPL.clock = function(host, app){
      const r = orig.call(this, host, app);
      try{
        const list = host.querySelector('#clkList');
        const big = host.querySelector('#clkBig');
        if(!list || !big) return r;
        const parse = s => { const m = String(s || '').match(/(\d{1,2}):(\d{2})/); return m ? (+m[1]) * 60 + (+m[2]) : null; };
        const fix = () => {
          const here = parse(big.textContent);
          if(here === null) return;
          list.querySelectorAll('.clock__row').forEach(row => {
            const span = row.querySelector('span'), i = row.querySelector('i');
            if(!span || !i) return;
            const there = parse(i.textContent);
            if(there === null) return;
            let diff = Math.round((there - here) / 60);
            if(diff > 12) diff -= 24;
            if(diff < -12) diff += 24;
            if(row.dataset.off === String(diff)) return;
            row.dataset.off = String(diff);
            span.textContent = diff === 0 ? 'نفس التوقيت' : (diff > 0 ? '+' + diff : diff) + ' س';
          });
        };
        fix();
        const mo = new MutationObserver(() => { try{ fix(); }catch(e){} });
        mo.observe(list, {childList:true, subtree:true});
      }catch(e){}
      return r;
    };
  })();

  PAIRS.push(
    ['ملاحظات على الأيقونات', 'Notes on the icons'],
    ['مراجعة NOVA v3', 'NOVA v3 review'],
    ['مراجعة تصميم الأيقونات · تجربة على 390×844 و 375×667 · نشر النسخة التالتة',
     'Icon design review · tested at 390×844 and 375×667 · publish the third version'],
    ['· مراجعة تصميم الأيقونات · تجربة على 390×844 و 375×667 · نشر النسخة التالتة',
     '· Icon design review · tested at 390×844 and 375×667 · publish the third version'],
    ['جيم', 'Gym'],
    ['مكالمة بكرة', 'Call tomorrow'],
    ['إيصال شراء', 'Purchase receipt'],
    ['شكراً لشرائك.', 'Thank you for your purchase.'],
    ['تحذير: رياح قوية الجمعة', 'Warning: strong winds Friday'],
    ['متوقع رياح شمالية غربية بسرعة ٣٥ كم/س يوم الجمعة من ٢ الظهر لـ ٨ بالليل.',
     'Northwest winds up to 35 km/h expected Friday from 2 PM to 8 PM.'],
    ['شوف أكتر أغاني سمعتها في ٢٠٢٦.', 'See the songs you played most in 2026.'],
    ['يوسف، النسخة التالتة اتنشرت على الرابط بتاعك.', 'Youssef, the third version is live on your link.'],
    ['أضفنا TikTok وGmail وخرايط جوجل لمتجر NOVA.', 'We added TikTok, Gmail and Google Maps to the NOVA store.'],
    ['هلا يوسف،', 'Hi Youssef,'], ['يوسف،', 'Youssef,'],
    ['٣ تطبيقات جديدة', '3 new apps'],
    ['2 جديد', '2 new'], ['2 أحداث', '2 events'],
    ['اقرأ ١٥ دقيقة اليوم', 'Read 15 minutes today'],
    ['٣ كتب في "بتقراها" دلوقتي', '3 books in "Reading now"'],
    ['الغروب', 'Sunset'], ['الشروق', 'Sunrise'], ['رطوبة', 'Humidity'],
    ['ممتاز', 'Good'], ['بيانات حقيقية من Open-Meteo', 'Real data from Open-Meteo']
  );
  PAIRS.push(
    ['- بلور حقيقي في Control Center', '- Real blur in Control Center'],
    ['- أنيميشن spring للتطبيقات', '- Spring animation for apps'],
    ['- بيانات حقيقية: بطارية، طقس، خرايط', '- Real data: battery, weather, maps'],
    ['فكرة سريعة', 'Quick idea'],
    ['لوحة الطقس في شاشة القفل تاخد درجة الحرارة الحقيقية من open-meteo من غير مفتاح.',
     'The lock screen weather tile takes the real temperature from open-meteo with no key.'],
    ['بيانات الصحة هنا توضيحية جوه البروتوتايب. المتصفح مبيوصلش لحساسات الموبايل أو بيانات HealthKit.',
     'Health data here is illustrative inside the prototype. The browser cannot reach the phone sensors or HealthKit data.'],
    ['٧:١٠ ص · ٦س ٣٠د', '7:10 AM · 6h 30m'],
    ['٦س ٣٠د', '6h 30m'],
    ['اللي اتغير:', 'What changed:'],
    ['• بلور حقيقي في Control Center ومركز الإشعارات', '• Real blur in Control Center and Notification Center'],
    ['• أنيميشن spring للتطبيقات', '• Spring animation for apps'],
    ['• طقس حقيقي للقاهرة + خرايط OpenStreetMap', '• Real Cairo weather + OpenStreetMap maps'],
    ['• بطارية وشبكة من المتصفح نفسه', '• Battery and network straight from the browser'],
    ['جرّبها على الموبايل وقولي رأيك.', 'Try it on your phone and tell me what you think.']
  );
  PAIRS.push(
    ['اللي اتضاف في النسخة دي:', 'What this version adds:'],
    ['الإصدار 27', 'Version 27'],
    ['النسخة بقت رقمها 27، زي نسخة الكمبيوتر.', 'The build number is now 27, the same as the desktop build.'],
    ['واجهة مترجمة', 'Translated interface'],
    ['معظم التطبيقات بقت بتتحول للإنجليزي بالكامل من الإعدادات: الطقس، الكتب، الصحة، المحفظة، التيرمنال، الخرايط، الساعة، الكاميرا، التليفون، الملفات، والإعدادات.',
     'Most apps now switch fully to English from Settings: Weather, Books, Health, Wallet, Terminal, Maps, Clock, Camera, Phone, Files and Settings.'],
    ['وضع ليلي', 'Dark mode'],
    ['كل الشاشات بتتقلب مع الوضع الليلي، والخلفية بتخفت زي iOS.',
     'Every screen flips with dark mode, and the wallpaper dims the way iOS does.'],
    ['إصلاحات', 'Fixes'],
    ['حذف الملفات بقى شغال، التذكيرات بتضيف وتعدّل، ومعادلة فروق التوقيت في الساعة اتصلحت.',
     'File deletion works, Reminders add and edit, and the Clock time-offset maths is fixed.'],
    ['27 نزل', '27 is out'],
    ['النسخة بقت 27. واجهة مترجمة، وضع ليلي لكل الشاشات، وإصلاحات في الملفات والتذكيرات والساعة.',
     'The build is now 27. Translated interface, dark mode on every screen, and fixes to Files, Reminders and Clock.']
  );
  /* ---- Calendar: v5 forces the month and weekday labels back to Arabic whenever they are
     not Arabic, so in English mode it fought this translator about eight times a second.
     Render the calendar with that observer suppressed; the labels then stay in the chosen
     language and the page stops repainting in a loop. ---- */
  (function calendarLang(){
    const orig = IMPL.calendar;
    if(typeof orig !== 'function') return;
    const MO = window.MutationObserver;
    IMPL.calendar = function(host, app){
      let r;
      try{
        window.MutationObserver = function(){ return { observe(){}, disconnect(){}, takeRecords(){ return []; } }; };
        r = orig.call(this, host, app);
      } finally {
        window.MutationObserver = MO;
      }
      return r;
    };
  })();

  PAIRS.push(
    ['مفيش أحداث', 'No events'],
    ['يوم فاضي. استمتع.', 'An empty day. Enjoy it.'],
    ['أحداث النهاردة', "Today's events"],
    ['مفيش أحداث النهاردة', 'No events today']
  );
  PAIRS.push(
    ['صندوق وارد تجريبي بيتحرك جوه NOVA. مفيش ربط بحساب بريد حقيقي، عشان كده مفيش إرسال بريد من هنا.',
     'A demo inbox running inside NOVA. There is no real mail account connected, so no mail is sent from here.'],
    ['كل تطبيق هنا بيفتح موقعه الحقيقي في تاب جديد، وتسجيل الدخول بيحصل عند الموقع نفسه.',
     'Every app here opens its real site in a new tab, and signing in happens on the site itself.'],
    ['التطبيقات اللي بتتحمّل هنا بتتسطّب جوه NOVA بس (بيتسجل في المتصفح)، مش على الموبايل.',
     'Apps downloaded here install inside NOVA only (saved in the browser), not on the phone.'],
    ['١٤ ديسمبر', 'December 14'],
    ['اقرأ ١٥ دقيقة النهاردة', 'Read 15 minutes today'],
    ['سارة حسن', 'Sara Hassan'], ['مريم', 'Maryam'],
    ['الزمالك', 'Zamalek'], ['خان الخليلي', 'Khan el-Khalili'], ['المعادي', 'Maadi'], ['وسط البلد', 'Downtown']
  );
  PAIRS.push(
    ['السعر ده حقيقي وجاي من CoinGecko دلوقتي.', 'This price is real and comes from CoinGecko right now.'],
    ['الأسهم دي بيانات توضيحية جوه البروتوتايب، مش أسعار حقيقية.',
     'These stocks are demo data inside the prototype, not real prices.'],
    ['USD', 'USD']
  );
  PAIRS.push(
    ['7.1 متاح · حذف التطبيقات بضغطة مطوّلة، تطبيق التليفون كامل، واختيار اللغة عربية فصحى أو إنجليزية.',
     '7.1 is out · delete apps with a long press, the full Phone app, and Arabic or English.'],
    ['6.0 نزل · تطبيق Voice Memos بيسجّل من الميكروفون، ومحرّر صور بتدوير وقص وفلاتر وتعيين خلفية.',
     '6.0 is out · Voice Memos records from the microphone, and a photo editor with rotate, crop, filters and wallpaper.'],
    ['5.0 نزل · Terminal بيحكم النظام، ملفات حقيقية، وبحث بيلاقي المحتوى. اسحب للصفحة التانية.',
     '5.0 is out · Terminal drives the system, real files, and search that finds content. Swipe to the second page.'],
    ['5.0 نزل · اختار خلفية من صورك من الإعدادات، وبقت آخر صورة على الصفحة التانية.',
     '5.0 is out · pick a wallpaper from your photos in Settings, and the latest photo sits on the second page.']
  );
  PAIRS.push(
    ['27.5 نزل', '27.5 is out'],
    ['27.9 نزل', '27.9 is out'],
    ['الطقس', 'Weather'],
    ['النسخة بقت 27. واجهة مترجمة، وضع ليلي لكل الشاشات، وإصلاحات في الملفات والتذكيرات والساعة.',
     'The build is now 27. Translated interface, dark mode on every screen, and fixes to Files, Reminders and Clock.']
  );
  const en2ar = {};
  PAIRS.forEach(p => { en2ar[p[1]] = p[0]; });
  function map(text){
    const raw = String(text || '');
    const s = raw.trim().replace(/[\u200e\u200f\u061c\u200b\ufeff]/g, '');
    if(!s) return null;
    if(LANG === 'en'){
      const f = C2F[s] || s;
      for(let i = 0; i < PAIRS.length; i++){ if(PAIRS[i][0] === f) return PAIRS[i][1]; }
      if(f !== s){ for(let i = 0; i < PAIRS.length; i++){ if(PAIRS[i][0] === s) return PAIRS[i][1]; } }
      if(f.indexOf('افتح ') === 0) return 'Open ' + f.slice(5).trim();
      let m;
      if((m = f.match(/^النهاردة · (.+)$/))) return 'Today · ' + m[1];
      if((m = f.match(/^أمس · (.+)$/))) return 'Yesterday · ' + m[1];
      if((m = f.match(/^الغروب (.+)$/))) return 'Sunset ' + m[1];
      if((m = f.match(/^الشروق (.+)$/))) return 'Sunrise ' + m[1];
      if((m = f.match(/^رطوبة (.+)$/))) return 'Humidity ' + m[1];
      if((m = f.match(/^ريح (.+)$/))) return 'Wind ' + m[1];
      if((m = f.match(/^ممتاز · (.+)$/))) return 'Good · ' + m[1];
      if((m = f.match(/^(.+) اتسطّب · هتلاقيه في الصفحة التانية\.$/))) return m[1] + ' installed · you will find it on the second page.';
      if((m = f.match(/^([+-]?\d+) س$/))) return m[1] + ' h';
      if((m = f.match(/^(\d+) د$/))) return m[1] + ' min';
      const ar2en = { '٠':'0','١':'1','٢':'2','٣':'3','٤':'4','٥':'5','٦':'6','٧':'7','٨':'8','٩':'9' };
      const digits = t2 => t2.replace(/[٠-٩]/g, c => ar2en[c]);
      if((m = f.match(/^([٠-٩]{1,2}:[٠-٩]{2}) (ص|م)$/))) return digits(m[1]) + (m[2] === 'ص' ? ' AM' : ' PM');
      if((m = f.match(/^([٠-٩]{1,2}:[٠-٩]{2})$/))) return digits(m[1]);
      if((m = f.match(/^([\d.]+) كم$/))) return m[1] + ' km';
      if((m = f.match(/^([\d.]+) م$/))) return m[1] + ' m';
      if((m = f.match(/^([\d.]+) كم\/س$/))) return m[1] + ' km/h';
      if((m = f.match(/^(.+) خلال ٢٤ ساعة$/))) return m[1] + ' in 24 hours';
      if(f.indexOf('· ') === 0){ const inner = map(f.slice(2)); if(inner) return '· ' + inner; }
      if(f.indexOf(' · ') > -1){
        const parts = f.split(' · ');
        const tr = parts.map(x => map(x) || x);
        if(tr.some((x, i) => x !== parts[i])) return tr.join(' · ');
      }
      const months = { 'يناير':'January','فبراير':'February','مارس':'March','أبريل':'April','مايو':'May','يونيو':'June',
        'يوليو':'July','أغسطس':'August','سبتمبر':'September','أكتوبر':'October','نوفمبر':'November','ديسمبر':'December' };
      if((m = f.match(/^(\S+) ([٠-٩]{4})$/)) && months[m[1]]){
        const d2 = m[2].replace(/[٠-٩]/g, c => '٠١٢٣٤٥٦٧٨٩'.indexOf(c));
        return months[m[1]] + ' ' + d2;
      }
      const wd = { 'ح':'S','ن':'M','ث':'T','ر':'W','خ':'T','ج':'F','س':'S' };
      if(wd[f]) return wd[f];
      if(f.length > 18 && f.slice(-18) === ' اتفتح في تاب جديد') return f.slice(0, -18) + ' opened in a new tab';
      return null;
    }
    if(en2ar[s]) return en2ar[s];
    if(C2F[s]) return C2F[s];
    return null;
  }
  function apply(root){
    const host = root || document.body;
    if(!host || !document.createTreeWalker) return;
    const w = document.createTreeWalker(host, NodeFilter.SHOW_TEXT, null);
    let n, guard = 0;
    while((n = w.nextNode()) && guard++ < 4000){
      const t = n.nodeValue;
      const out = map(t);
      if(out && out !== t){
        const lead = (t.match(/^\s*/) || [''])[0];
        const trail = (t.match(/\s*$/) || [''])[0];
        n.nodeValue = lead + out + trail;
        continue;
      }
      if(t.indexOf('\n') > -1){
        let changed = false;
        const lines = t.split('\n').map(line => {
          const o2 = map(line);
          if(o2 && o2 !== line){ changed = true; return line.replace(line.trim(), o2); }
          return line;
        });
        if(changed) n.nodeValue = lines.join('\n');
      }
    }
    if(!host.querySelectorAll) return;
    host.querySelectorAll('[placeholder]').forEach(el => {
      if(!el.hasAttribute('data-ar-ph')) el.setAttribute('data-ar-ph', el.getAttribute('placeholder') || '');
      const ar = el.getAttribute('data-ar-ph');
      const want = LANG === 'en' ? (map(ar) || ar) : ar;
      if(want && el.getAttribute('placeholder') !== want) el.setAttribute('placeholder', want);
    });
  }
  let t = null;
  const schedule = () => { if(t) return; t = setTimeout(() => { t = null; try{ apply(); }catch(e){} }, 120); };
  new MutationObserver(schedule).observe(document.body, {childList:true, subtree:true, characterData:true});

  function setLang(l){
    LANG = (l === 'en') ? 'en' : 'ar';
    OS.lsSet(KEY, LANG);
    try{
      document.documentElement.lang = LANG === 'en' ? 'en' : 'ar';
      document.body.classList.toggle('v6-lang-en', LANG === 'en');
    }catch(e){}
    apply();
    if(OS.closeSheet) OS.closeSheet();
    setTimeout(() => { if(OS.openApp) OS.openApp('settings', null); }, 120);
    origNotifySafe(LANG === 'en' ? 'Language set to English' : 'اللغة: العربية الفصحى');
  }
  function origNotifySafe(m){ try{ const f = OS.toast; if(f) f(m); }catch(e){} }
  function langStyles(){
    if($('v6-lang-style')) return;
    const st = document.createElement('style');
    st.id = 'v6-lang-style';
    st.textContent =
      '.v6-lang-ov{position:fixed;inset:0;z-index:2147483000;background:rgba(0,0,0,.45);display:grid;place-items:center;padding:22px}' +
      '.v6-lang-card{width:100%;max-width:330px;background:#1c1c1e;border-radius:20px;overflow:hidden;color:#fff;box-shadow:0 22px 60px rgba(0,0,0,.5)}' +
      '.v6-lang-title{padding:18px;text-align:center;font-size:16px;font-weight:600;color:#a1a1a8}' +
      '.v6-lang-card button{display:block;width:100%;padding:16px;background:transparent;border:0;border-top:1px solid rgba(255,255,255,.12);color:#0a84ff;font-size:17px;font-family:inherit}' +
      '.v6-lang-card button:active{background:rgba(255,255,255,.07)}' +
      '.v6-lang-x{color:#8e8e93 !important}';
    document.head.appendChild(st);
  }
  function langSheet(){
    langStyles();
    const ov = el('<div class="v6-lang-ov"><div class="v6-lang-card">' +
      '<div class="v6-lang-title">اللغة / Language</div>' +
      '<button data-l="ar">العربية الفصحى</button>' +
      '<button data-l="en">English</button>' +
      '<button class="v6-lang-x" data-l="x">إلغاء / Cancel</button></div></div>');
    ov.addEventListener('click', e => { if(e.target === ov) ov.remove(); });
    document.body.appendChild(ov);
    ov.querySelectorAll('[data-l]').forEach(b => b.addEventListener('click', () => {
      const v = b.dataset.l;
      ov.remove();
      if(v === 'x') return;
      setLang(v);
    }));
  }
  const origSettings2 = IMPL.settings;
  if(origSettings2){
    IMPL.settings = function(host, app){
      origSettings2.call(this, host, app);
      try{
        if(host.querySelector('#v6LangRow')) return;
        const body = host.querySelector('.app__body') || host;
        const block = el('<div class="list" style="margin-top:14px"><div class="listhead">اللغة / Language</div>' +
          '<div class="row row--tap" id="v6LangRow"><div class="row__label">اللغة</div>' +
          '<div class="row__val" id="v6LangVal">' + (LANG === 'en' ? 'English' : 'العربية') + '</div></div></div>');
        body.appendChild(block);
        const row = block.querySelector('#v6LangRow');
        row.addEventListener('click', langSheet);
      }catch(e){}
    };
  }
  OS.v6 = OS.v6 || {};
  OS.v6.lang = () => LANG;
  OS.v6.setLang = setLang;
  try{ document.documentElement.lang = LANG === 'en' ? 'en' : 'ar'; }catch(e){}
  if(LANG !== 'ar') setTimeout(() => { try{ apply(); }catch(e){} }, 400);
})();

/* ============ 2g. the home screen can never come up empty ============ */
(function homeGuard(){
  function visibleFirstPage(){
    const pages = OS.home && Array.isArray(OS.home.pages) ? OS.home.pages : [];
    const first = pages[0] || [];
    let n = 0;
    first.forEach(it => {
      if(it && typeof it === 'object' && it.folder) n++;
      else if(window.appById && window.appById(it)) n++;
    });
    return n;
  }
  function rebuild(){
    const all = (window.ALL_APPS || []).map(a => a.id);
    if(!all.length) return false;
    const dock = (OS.home && Array.isArray(OS.home.dock)) ? OS.home.dock.slice() : ['phone', 'safari', 'messages', 'music'];
    const hide = new Set(OS.v6 && OS.v6.hiddenApps ? OS.v6.hiddenApps() : []);
    const dockSet = new Set(dock);
    const grid = all.filter(id => !dockSet.has(id) && !hide.has(id));
    if(!grid.length) return false;
    const p0 = grid.slice(0, 20);
    const p1 = grid.slice(20);
    OS.home.pages = p1.length ? [p0, p1] : [p0];
    if(!Array.isArray(OS.home.dock) || !OS.home.dock.length) OS.home.dock = dock;
    OS.lsSet('nova.home.v3', OS.home);
    if(OS.renderHome) OS.renderHome();
    return true;
  }
  function check(){
    try{
      if(!OS.home) return;
      if(visibleFirstPage() > 0) return;
      const pages = OS.home.pages;
      const raw = Array.isArray(pages) ? pages.reduce((n, p) => n + (Array.isArray(p) ? p.length : 0), 0) : 0;
      rebuild();
      if(raw === 0 && OS.toast) { /* silent: user just sees the apps */ }
    }catch(e){}
  }
  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => setTimeout(check, 60));
  else setTimeout(check, 60);
  setTimeout(check, 900);
  setTimeout(check, 2000);
  OS.v6 = OS.v6 || {};
  OS.v6.rebuildHome = rebuild;
})();

/* ============ 2h. delete apps ============ */
(function deleteApps(){
  const KEY = 'nova.v6.hidden';
  const hidden = () => { const h = OS.lsGet(KEY, []); return Array.isArray(h) ? h : []; };
  const setHidden = h => OS.lsSet(KEY, h);
  const saveHome = () => OS.lsSet('nova.home.v3', OS.home);
  let swallow = false;
  function styles(){
    if($('v7-alert-style')) return;
    const st = document.createElement('style');
    st.id = 'v7-alert-style';
    st.textContent =
      '.v6-del-ov{position:fixed;inset:0;z-index:2147483000;background:rgba(0,0,0,.42);display:grid;place-items:center;padding:22px}' +
      '.v6-alert{width:272px;background:rgba(44,44,46,.98);border-radius:14px;overflow:hidden;color:#fff;text-align:center;box-shadow:0 18px 50px rgba(0,0,0,.55)}' +
      '.v6-alert__title{padding:18px 16px 4px;font-size:16.5px;font-weight:600}' +
      '.v6-alert__msg{padding:0 16px 16px;font-size:13px;line-height:1.55;color:#b0b0b6}' +
      '.v6-alert__btns{display:flex;border-top:1px solid rgba(255,255,255,.14)}' +
      '.v6-alert__btns button{flex:1;padding:13px 4px;background:transparent;border:0;color:#0a84ff;font-size:16.5px;font-family:inherit}' +
      '.v6-alert__btns button+button{border-left:1px solid rgba(255,255,255,.14)}' +
      '.v6-alert__btns button.red{color:#ff453a;font-weight:600}' +
      '.v6-alert__btns button:active{background:rgba(255,255,255,.08)}' +
      'html,body,body *{-webkit-user-select:none;-moz-user-select:none;user-select:none;-webkit-touch-callout:none}' +
      'input,textarea,select,[contenteditable="true"]{-webkit-user-select:text;-moz-user-select:text;user-select:text;-webkit-touch-callout:default}' +
      '.v6-del-card{width:100%;max-width:330px;background:#1c1c1e;border-radius:18px;overflow:hidden;color:#fff}';
    document.head.appendChild(st);
  }
  function close(){ const o = document.querySelector('.v6-del-ov'); if(o) o.remove(); }
  function sheet(html){
    close();
    const ov = el('<div class="v6-del-ov"><div class="v6-del-card">' + html + '</div></div>');
    ov.addEventListener('click', e => { if(e.target === ov) close(); });
    document.body.appendChild(ov);
    return ov;
  }
  function T(ar, en){ return (OS.v6 && OS.v6.lang && OS.v6.lang() === 'en') ? en : ar; }
  function alertBox(title, msg, okLabel, onOk){
    styles();
    close();
    const ov = el('<div class="v6-del-ov"><div class="v6-alert">' +
      '<div class="v6-alert__title">' + title + '</div>' +
      (msg ? '<div class="v6-alert__msg">' + msg + '</div>' : '') +
      '<div class="v6-alert__btns"><button data-a="no">' + T('إلغاء','Cancel') + '</button>' +
      '<button class="red" data-a="yes">' + okLabel + '</button></div></div></div>');
    ov.addEventListener('click', e => { if(e.target === ov) close(); });
    document.body.appendChild(ov);
    ov.querySelector('[data-a="no"]').addEventListener('click', close);
    ov.querySelector('[data-a="yes"]').addEventListener('click', () => { close(); onOk(); });
    return ov;
  }
  function menu(id){
    const app = window.appById(id); if(!app) return;
    if(id === 'settings'){
      alertBox(T('لا يمكن حذف الإعدادات','Settings cannot be deleted'),
        T('الإعدادات هي المكان الذي تسترجع منه التطبيقات المحذوفة.','Settings is where deleted apps are restored from.'),
        T('حسناً','OK'), () => {});
      return;
    }
    alertBox(T('حذف «','Delete “') + esc(app.ar || app.name) + T('»؟','”?'),
      T('هيتم حذف التطبيق من الشاشة الرئيسية. يمكنك استرجاعه من الإعدادات ← التطبيقات المحذوفة.',
        'The app will be removed from the home screen. You can restore it from Settings → Deleted apps.'),
      T('حذف','Delete'), () => remove(id));
  }
  function remove(id){
    const app = window.appById(id);
    const h = hidden(); if(h.indexOf(id) < 0){ h.push(id); setHidden(h); }
    if(OS.uninstall) OS.uninstall(id);
    OS.home.dock = (OS.home.dock || []).filter(x => x !== id);
    OS.home.pages = (OS.home.pages || []).map(p => p.filter(x => x !== id));
    saveHome(); OS.renderHome();
    OS.toast('اتشال ' + (app ? (app.ar || app.name) : 'التطبيق'));
  }
  function restore(id){
    setHidden(hidden().filter(x => x !== id));
    const pages = OS.home.pages || [];
    let placed = false;
    for(let i = 0; i < pages.length && !placed; i++){
      if(pages[i].length < 20){ pages[i].push(id); placed = true; }
    }
    if(!placed) pages.push([id]);
    saveHome(); OS.renderHome();
    const app = window.appById(id);
    OS.toast('رجّعنا ' + (app ? (app.ar || app.name) : 'التطبيق'));
    paintDeleted();
  }
  function paintDeleted(){
    const box = document.getElementById('v6Deleted');
    if(!box) return;
    const list = hidden();
    box.innerHTML = list.length
      ? list.map(id => {
          const a = window.appById(id);
          if(!a) return '';
          return '<div class="row v6-del-row"><div class="row__label">' + esc(a.ar || a.name) + '</div>' +
            '<button class="v6-del-back" data-back="' + id + '">رجّع</button></div>';
        }).join('')
      : '<div class="row"><div class="row__label" style="color:var(--ink2)">مفيش تطبيقات محذوفة</div></div>';
    box.querySelectorAll('[data-back]').forEach(b => b.addEventListener('click', e => {
      e.stopPropagation(); restore(b.dataset.back);
    }));
  }
  const origSettings3 = IMPL.settings;
  if(origSettings3){
    IMPL.settings = function(host, app){
      origSettings3.call(this, host, app);
      try{
        if(host.querySelector('#v6DeletedList')) { paintDeleted(); return; }
        const body = host.querySelector('.app__body') || host;
        const block = el('<div class="list" style="margin-top:14px"><div class="listhead">التطبيقات المحذوفة</div>' +
          '<div id="v6Deleted"></div></div>');
        block.id = 'v6DeletedList';
        body.appendChild(block);
        paintDeleted();
      }catch(e){}
    };
  }
  function bindZones(){
    ['track', 'dock'].forEach(id => {
      const z = $(id);
      if(!z || z.dataset.v6lp) return;
      z.dataset.v6lp = '1';
      let t2 = null, moved = false;
      const stop = () => { if(t2){ clearTimeout(t2); t2 = null; } };
      z.addEventListener('pointerdown', e => {
        const ic = e.target.closest ? e.target.closest('.appicon') : null;
        if(!ic || !ic.dataset.app) return;
        moved = false; stop();
        t2 = setTimeout(() => { t2 = null; if(!moved){ swallow = true; menu(ic.dataset.app); } }, 550);
      }, true);
      z.addEventListener('pointermove', () => { moved = true; stop(); }, true);
      z.addEventListener('pointerup', stop, true);
      z.addEventListener('pointercancel', stop, true);
      z.addEventListener('click', e => {
        if(swallow){ swallow = false; e.stopPropagation(); e.preventDefault(); }
      }, true);
    });
  }
  bindZones();
  new MutationObserver(() => { try{ bindZones(); }catch(e){} }).observe(document.body, {childList:true, subtree:true});
  OS.v6 = OS.v6 || {};
  OS.v6.hiddenApps = hidden;
  OS.v6.restoreApp = restore;
})();

/* ============ 2i. the Phone app and the in-call screen ============ */
(function phoneApp(){
  const navBar = NOVA.navBar;
  const CALLS = 'nova.v7.calls', CONTACTS = 'nova.v7.contacts', FAVS = 'nova.v7.favs';
  const lang = () => (OS.v6 && OS.v6.lang ? OS.v6.lang() : 'ar');
  const t = (ar, en) => (lang() === 'en' ? en : ar);
  const read = (k, d) => { const v = OS.lsGet(k, d); return Array.isArray(v) ? v : d; };
  const write = (k, v) => OS.lsSet(k, v);
  const digits = [['1',''],['2','ABC'],['3','DEF'],['4','GHI'],['5','JKL'],['6','MNO'],['7','PQRS'],['8','TUV'],['9','WXYZ'],['*',''],['0','+'],['#','']];
  let callTimer = null;

  function styles(){
    if($('v7-phone-style')) return;
    const st = document.createElement('style');
    st.id = 'v7-phone-style';
    st.textContent =
      '.v7-tabs{display:flex;gap:6px;padding:6px;margin:8px 14px 4px;background:rgba(120,120,128,.16);border-radius:12px}' +
      '.v7-tabs button{flex:1;padding:9px 4px;border:0;border-radius:9px;background:transparent;color:var(--ink2);font-size:13px;font-family:inherit}' +
      '.v7-tabs button.on{background:rgba(120,120,128,.3);color:var(--ink);font-weight:600}' +
      '.v7-row{display:flex;align-items:center;gap:12px;width:100%;padding:12px 16px;background:transparent;border:0;border-bottom:1px solid rgba(120,120,128,.16);text-align:start;font-family:inherit}' +
      '.v7-row__av{width:38px;height:38px;border-radius:50%;background:linear-gradient(160deg,#5ac8fa,#0a84ff);color:#fff;display:grid;place-items:center;font-weight:600;flex:0 0 auto}' +
      '.v7-row__b{flex:1;min-width:0}' +
      '.v7-row__b b{display:block;font-size:15.5px;color:var(--ink);font-weight:500}' +
      '.v7-row__b span{display:block;font-size:12.5px;color:var(--ink2);margin-top:2px}' +
      '.v7-empty{padding:54px 30px;text-align:center;color:var(--ink2);font-size:13.5px;line-height:1.7}' +
      '.v7-empty b{display:block;font-size:16px;color:var(--ink);margin-bottom:6px}' +
      '.v7-call{position:absolute;inset:0;z-index:50;background:linear-gradient(180deg,#1c1c1e,#0a0a0c);display:flex;flex-direction:column;align-items:center;padding:56px 22px 30px;color:#fff}' +
      '.v7-call__who{font-size:26px;font-weight:600;margin-top:18px;text-align:center}' +
      '.v7-call__st{font-size:14px;color:#a1a1a8;margin-top:6px}' +
      '.v7-call__grid{display:grid;grid-template-columns:repeat(3,1fr);gap:16px;margin:auto 0 22px;width:100%;max-width:320px}' +
      '.v7-call__btn{aspect-ratio:1;border-radius:50%;border:0;background:rgba(255,255,255,.14);color:#fff;font-size:12.5px;display:grid;place-items:center;gap:2px;font-family:inherit;padding:4px}' +
      '.v7-call__btn.on{background:#fff;color:#000}' +
      '.v7-call__end{width:74px;height:74px;border-radius:50%;border:0;background:#ff453a;color:#fff;font-size:13px;font-family:inherit}' +
      '.v7-kp{position:absolute;inset:auto 0 0 0;background:#1c1c1e;border-radius:18px 18px 0 0;padding:14px 18px 26px;display:none;z-index:60}' +
      '.v7-kp.on{display:block}' +
      '.v7-kp__grid{display:grid;grid-template-columns:repeat(3,1fr);gap:12px}' +
      '.v7-kp__grid button{padding:14px 0;border-radius:12px;border:0;background:rgba(255,255,255,.12);color:#fff;font-size:22px;font-family:inherit}' +
      '.v7-kp__done{margin-top:12px;width:100%;padding:12px;border:0;border-radius:12px;background:#0a84ff;color:#fff;font-family:inherit;font-size:15px}';
    document.head.appendChild(st);
  }

  function callLog(){ return read(CALLS, []); }
  function contacts(){ return read(CONTACTS, []); }
  function favs(){ return read(FAVS, []); }

  IMPL.phone = function(host){
    styles();
    let tab = 'keypad', num = '';
    host.innerHTML = '<div class="app" style="position:relative">' + navBar('Phone') +
      '<div class="app__body" id="v7body" style="display:flex;flex-direction:column"></div></div>';
    const body = host.querySelector('#v7body');
    paint();

    function tabs(){
      const items = [['keypad', t('المفاتيح','Keypad')], ['recents', t('الأخيرة','Recents')], ['contacts', t('جهات الاتصال','Contacts')], ['favs', t('المفضلة','Favorites')]];
      return '<div class="v7-tabs">' + items.map(i =>
        '<button data-tab="' + i[0] + '" class="' + (tab === i[0] ? 'on' : '') + '">' + i[1] + '</button>').join('') + '</div>';
    }
    function paint(){
      if(tab === 'keypad') body.innerHTML = tabs() + keypadHtml();
      else if(tab === 'recents') body.innerHTML = tabs() + recentsHtml();
      else if(tab === 'contacts') body.innerHTML = tabs() + contactsHtml();
      else body.innerHTML = tabs() + favsHtml();
      body.querySelectorAll('[data-tab]').forEach(b => b.addEventListener('click', () => { tab = b.dataset.tab; paint(); }));
      if(tab === 'keypad') wireKeypad();
      body.querySelectorAll('[data-callnum]').forEach(b => b.addEventListener('click', () => startCall(b.dataset.callnum, b.dataset.callname || '')));
      const add = body.querySelector('#v7AddContact');
      if(add) add.addEventListener('click', addContactSheet);
      body.querySelectorAll('[data-fav]').forEach(b => b.addEventListener('click', e => {
        e.stopPropagation();
        const id = b.dataset.fav;
        const f = favs();
        const i = f.indexOf(id);
        if(i >= 0) f.splice(i, 1); else f.push(id);
        write(FAVS, f);
        OS.toast(i >= 0 ? t('اتشالت من المفضلة','Removed from favorites') : t('اتضافت للمفضلة','Added to favorites'));
        paint();
      }));
    }
    function keypadHtml(){
      return '<div class="phone__num" id="v7Num">' + (num ? esc(num) : '&nbsp;') + '</div>' +
        '<div class="phone__pad">' + digits.map(k => '<button data-d="' + k[0] + '">' + k[0] + (k[1] ? '<small>' + k[1] + '</small>' : '') + '</button>').join('') + '</div>' +
        '<div class="phone__call"><button id="v7Call" aria-label="call"><svg viewBox="0 0 24 24"><path d="M7 2.6l2.8 4.2-2.1 2.2c1.2 2.5 3.1 4.4 5.6 5.6l2.2-2.1 4.2 2.8-.5 2.6c-.2 1-1.1 1.7-2.1 1.6C11 19.5 5.5 14 4.8 6.9c-.1-1 .6-1.9 1.6-2.1z"/></svg></button></div>' +
        '<div style="display:flex;justify-content:center;gap:10px;padding-bottom:8px">' +
        '<button id="v7Del" style="border:0;background:transparent;color:var(--ink2);font-size:14px;font-family:inherit">' + t('مسح رقم','Delete') + '</button>' +
        '<button id="v7AddFromNum" style="border:0;background:transparent;color:var(--tint);font-size:14px;font-family:inherit">' + t('إضافة جهة اتصال','Add contact') + '</button></div>';
    }
    function wireKeypad(){
      const out = body.querySelector('#v7Num');
      body.querySelectorAll('[data-d]').forEach(b => b.addEventListener('click', () => {
        if(num.length < 18){ num += b.dataset.d; out.innerHTML = esc(num); if(OS.tick) OS.tick(); }
      }));
      body.querySelector('#v7Del').addEventListener('click', () => { num = num.slice(0, -1); out.innerHTML = num ? esc(num) : '&nbsp;'; });
      body.querySelector('#v7AddFromNum').addEventListener('click', () => addContactSheet(num));
      body.querySelector('#v7Call').addEventListener('click', () => {
        if(!num){ OS.toast(t('اكتب رقم أولاً','Type a number first')); return; }
        startCall(num, nameFor(num));
      });
    }
    function nameFor(n){
      const c = contacts().find(x => x.num === n);
      return c ? c.name : '';
    }
    function recentsHtml(){
      const list = callLog();
      if(!list.length) return '<div class="v7-empty"><b>' + t('لا توجد مكالمات','No calls yet') + '</b>' +
        t('كل مكالمة تجريها من هذا التطبيق تظهر هنا.','Every call you make from this app appears here.') + '</div>';
      return '<div>' + list.map((c, i) => {
        const nm = c.name || nameFor(c.num);
        const when = new Date(c.at).toLocaleString(lang() === 'en' ? 'en-GB' : 'ar-EG', {day:'numeric', month:'short', hour:'2-digit', minute:'2-digit'});
        return '<button class="v7-row" data-callnum="' + esc(c.num) + '" data-callname="' + esc(nm) + '">' +
          '<span class="v7-row__av">' + esc((nm || c.num).slice(0, 1)) + '</span>' +
          '<span class="v7-row__b"><b>' + esc(nm || c.num) + '</b><span>' + esc(t('صادرة','Outgoing')) + ' · ' + esc(when) + ' · ' + esc(String(c.secs) + 's') + '</span></span></button>';
      }).join('') + '</div>';
    }
    function contactsHtml(){
      const list = contacts();
      const head = '<div style="padding:12px 16px 4px"><button id="v7AddContact" style="border:0;background:transparent;color:var(--tint);font-size:14.5px;font-family:inherit">+ ' + t('جهة اتصال جديدة','New contact') + '</button></div>';
      if(!list.length) return head + '<div class="v7-empty"><b>' + t('لا توجد جهات اتصال','No contacts') + '</b>' +
        t('أضف جهة اتصال بالاسم والرقم، وبتتخزن على الجهاز.','Add a contact with a name and a number; it is stored on this device.') + '</div>';
      return head + '<div>' + list.map(c => {
        const f = favs().indexOf(c.id) >= 0;
        return '<button class="v7-row" data-callnum="' + esc(c.num) + '" data-callname="' + esc(c.name) + '">' +
          '<span class="v7-row__av">' + esc(c.name.slice(0, 1)) + '</span>' +
          '<span class="v7-row__b"><b>' + esc(c.name) + '</b><span>' + esc(c.num) + '</span></span>' +
          '<span data-fav="' + c.id + '" style="font-size:19px;color:' + (f ? '#ffd60a' : '#8e8e93') + '">★</span></button>';
      }).join('') + '</div>';
    }
    function favsHtml(){
      const f = favs();
      const list = contacts().filter(c => f.indexOf(c.id) >= 0);
      if(!list.length) return '<div class="v7-empty"><b>' + t('لا توجد مفضلة','No favorites') + '</b>' +
        t('افتح جهات الاتصال واضغط النجمة عند أي اسم.','Open Contacts and tap the star beside a name.') + '</div>';
      return '<div>' + list.map(c => '<button class="v7-row" data-callnum="' + esc(c.num) + '" data-callname="' + esc(c.name) + '">' +
        '<span class="v7-row__av">' + esc(c.name.slice(0, 1)) + '</span>' +
        '<span class="v7-row__b"><b>' + esc(c.name) + '</b><span>' + esc(c.num) + '</span></span></button>').join('') + '</div>';
    }
    function addContactSheet(prefill){
      const ov = el('<div class="v6-del-ov"><div class="v6-del-card" style="padding:18px">' +
        '<div style="font-size:16px;font-weight:600;margin-bottom:12px;text-align:center">' + t('جهة اتصال جديدة','New contact') + '</div>' +
        '<input id="v7cn" placeholder="' + t('الاسم','Name') + '" style="width:100%;padding:11px;border-radius:10px;border:0;background:rgba(255,255,255,.12);color:#fff;font-family:inherit;margin-bottom:8px">' +
        '<input id="v7cp" inputmode="tel" value="' + esc(prefill || '') + '" placeholder="' + t('الرقم','Number') + '" style="width:100%;padding:11px;border-radius:10px;border:0;background:rgba(255,255,255,.12);color:#fff;font-family:inherit;margin-bottom:12px">' +
        '<button id="v7csave" style="width:100%;padding:13px;border:0;border-radius:12px;background:#0a84ff;color:#fff;font-family:inherit;font-size:15px">' + t('حفظ','Save') + '</button>' +
        '<button id="v7ccancel" style="width:100%;padding:13px;border:0;border-radius:12px;background:transparent;color:#8e8e93;font-family:inherit;font-size:15px;margin-top:6px">' + t('إلغاء','Cancel') + '</button></div></div>');
      document.body.appendChild(ov);
      ov.querySelector('#v7ccancel').addEventListener('click', () => ov.remove());
      ov.querySelector('#v7csave').addEventListener('click', () => {
        const n = ov.querySelector('#v7cn').value.trim(), p = ov.querySelector('#v7cp').value.trim();
        if(!n || !p){ OS.toast(t('اكتب الاسم والرقم','Enter a name and a number')); return; }
        const list = contacts();
        list.unshift({id: 'c' + Date.now(), name: n, num: p});
        write(CONTACTS, list);
        ov.remove();
        OS.toast(t('اتضافت جهة الاتصال','Contact added'));
        paint();
      });
    }
    function startCall(number, name){
      const ov = el('<div class="v7-call"><div class="v7-call__who">' + esc(name || number) + '</div>' +
        '<div class="v7-call__st" id="v7st">' + t('جارٍ الاتصال…','Calling…') + '</div>' +
        '<div class="v7-call__grid">' +
        ['mute:' + t('كتم','Mute'), 'speaker:' + t('مكبر','Speaker'), 'keypad:' + t('لوحة','Keypad'), 'hold:' + t('تعليق','Hold'), 'add:' + t('إضافة','Add call'), 'contacts:' + t('جهات','Contacts')]
          .map(x => { const p = x.split(':'); return '<button class="v7-call__btn" data-b="' + p[0] + '">' + p[1] + '</button>'; }).join('') +
        '</div>' +
        '<div class="v7-kp" id="v7kp"><div class="v7-kp__grid">' + digits.map(k => '<button data-k="' + k[0] + '">' + k[0] + '</button>').join('') + '</div>' +
        '<button class="v7-kp__done" id="v7kpdone">' + t('تم','Done') + '</button></div>' +
        '<button class="v7-call__end" id="v7end">' + t('إنهاء','End') + '</button></div>');
      host.querySelector('.app').appendChild(ov);
      const st = ov.querySelector('#v7st');
      let secs = 0, connected = false;
      const tmo = setTimeout(() => { connected = true; st.textContent = '00:00'; }, 1200);
      callTimer = setInterval(() => {
        if(!connected) return;
        secs++;
        const m = String(Math.floor(secs / 60)).padStart(2, '0'), s2 = String(secs % 60).padStart(2, '0');
        st.textContent = m + ':' + s2;
      }, 1000);
      const state = {mute:false, speaker:false, hold:false};
      ov.querySelectorAll('[data-b]').forEach(b => b.addEventListener('click', () => {
        const k = b.dataset.b;
        if(k === 'keypad'){ ov.querySelector('#v7kp').classList.toggle('on'); return; }
        if(k === 'contacts'){ OS.toast(t('جهات الاتصال متاحة بعد المكالمة','Contacts are available after the call')); return; }
        if(k === 'add'){ OS.toast(t('مكالمة تانية غير مدعومة على هذا الجهاز','A second call is not supported on this device')); return; }
        state[k] = !state[k];
        b.classList.toggle('on', state[k]);
        if(k === 'hold') st.textContent = state.hold ? t('معلّقة','On hold') : (connected ? st.textContent : t('جارٍ الاتصال…','Calling…'));
        OS.toast((k === 'mute' ? t('الميكروفون','Microphone') : k === 'speaker' ? t('مكبر الصوت','Speaker') : t('المكالمة','Call')) + ': ' + (state[k] ? t('مفعّل','on') : t('مغلق','off')));
      }));
      ov.querySelector('#v7kpdone').addEventListener('click', () => ov.querySelector('#v7kp').classList.remove('on'));
      ov.querySelector('#v7end').addEventListener('click', () => {
        clearTimeout(tmo); clearInterval(callTimer); callTimer = null;
        const log = callLog();
        log.unshift({num: number, name: name || '', at: Date.now(), secs: secs});
        write(CALLS, log.slice(0, 50));
        ov.remove();
        num = '';
        tab = 'recents';
        paint();
        OS.toast(t('انتهت المكالمة','Call ended'));
      });
    }
  };
})();

/* ============ 2j. settings switches always take effect ============ */
(function switchGuard(){
  document.addEventListener('click', e => {
    const sw = e.target && e.target.closest ? e.target.closest('[data-switch]') : null;
    if(!sw) return;
    const key = sw.dataset.switch;
    if(!key) return;
    const before = !!OS.state[key];
    setTimeout(() => {
      try{
        if(!!OS.state[key] === before){
          OS.state[key] = !before;
          sw.classList.toggle('is-on', !before);
          if(OS.applyState) OS.applyState();
        } else {
          sw.classList.toggle('is-on', !!OS.state[key]);
        }
      }catch(err){}
    }, 0);
  }, true);
  /* keep the dark theme applied on every state change and on boot */
  const origApply = OS.applyState;
  if(origApply){
    OS.applyState = function(){
      const r = origApply.apply(this, arguments);
      try{ document.body.classList.toggle('theme-dark', !!OS.state.dark); }catch(e){}
      return r;
    };
  }
  setTimeout(() => { try{ if(OS.state.dark && OS.applyState) OS.applyState(); }catch(e){} }, 600);
})();

/* ============ 2l. Files and Reminders: real data, real editing ============ */
(function filesAndReminders(){
  const navBar = NOVA.navBar;
  const T = (ar, en) => ((OS.v6 && OS.v6.lang && OS.v6.lang() === 'en') ? en : ar);
  const fmt = n => n < 1024 ? n + ' B' : (n < 1048576 ? (n / 1024).toFixed(1) + ' KB' : (n / 1048576).toFixed(2) + ' MB');

  function allKeys(){
    const out = [];
    try{
      for(let i = 0; i < localStorage.length; i++){
        const k = localStorage.key(i);
        if(!k || k.indexOf('nova.') !== 0 && k.indexOf('ios.') !== 0) continue;
        const v = localStorage.getItem(k) || '';
        out.push({key: k, bytes: (k.length + v.length) * 2, value: v});
      }
    }catch(e){}
    return out.sort((a, b) => b.bytes - a.bytes);
  }
  function label(k){
    if(/photos/.test(k)) return T('الصور', 'Photos');
    if(/notes/.test(k)) return T('ملاحظات', 'Notes');
    if(/reminder/.test(k)) return T('التذكيرات', 'Reminders');
    if(/settings/.test(k)) return T('الإعدادات', 'Settings');
    if(/home/.test(k)) return T('الشاشة الرئيسية', 'Home screen');
    if(/memos/.test(k)) return T('Voice Memos', 'Voice Memos');
    if(/calls|contacts/.test(k)) return T('التليفون', 'Phone');
    if(/hidden/.test(k)) return T('تطبيقات محذوفة', 'Deleted apps');
    return k.replace(/^nova\./, '').replace(/^ios\./, '');
  }
  IMPL.files = function(host){
    function render(){
      const items = allKeys();
      const total = items.reduce((n, x) => n + x.bytes, 0);
      const rows = items.map(f => '<div class="file-row" data-k="' + esc(f.key) + '">' +
        '<span class="ic"><svg viewBox="0 0 24 24"><path d="M6 3h8l4 4v14a1 1 0 01-1 1H6a1 1 0 01-1-1V4a1 1 0 011-1z"/></svg></span>' +
        '<span class="file-row__t"><b>' + esc(label(f.key)) + '</b><span dir="ltr">' + esc(f.key) + '</span></span><em>' + fmt(f.bytes) + '</em>' +
        '<button class="file-row__x" data-delkey="' + esc(f.key) + '">✕</button></div>').join('');
      host.innerHTML = '<div class="app">' + navBar('Files', {big:true}) + '<div class="app__body">' +
        '<div class="hl__card" style="margin:10px 14px 4px"><div style="display:flex;justify-content:space-between;font-size:13px">' +
        '<span style="color:var(--ink2)">' + T('المستخدم', 'Used') + '</span><b dir="ltr" style="unicode-bidi:isolate">' + fmt(total) + ' / 5 MB</b></div>' +
        '<div class="storage-bar" style="margin:8px 0 0"><i style="width:' + Math.min(100, total / 5242880 * 100).toFixed(1) + '%;background:#0a84ff"></i></div></div>' +
        (items.length
          ? '<div class="listhead">' + T('الملفات على الجهاز', 'Files on this device') + '</div><div class="list">' + rows + '</div>'
          : '<div class="v7-empty"><b>' + T('لا توجد ملفات', 'No files') + '</b>' +
            T('كل ما تحفظه في NOVA — صور، ملاحظات، تذكيرات، إعدادات — يظهر هنا بحجمه الحقيقي.', 'Everything NOVA stores — photos, notes, reminders, settings — appears here with its real size.') + '</div>') +
        '<div class="settings-note">' + T('هذه مفاتيح التخزين الحقيقية في المتصفح، بأحجامها الحقيقية. اضغط أي ملف لعرض محتواه.', 'These are the real browser storage keys, with their real sizes. Tap a file to see its content.') + '</div>' +
        '</div></div>';
      host.querySelectorAll('[data-delkey]').forEach(b => b.addEventListener('click', e => {
        e.stopPropagation();
        const k2 = b.dataset.delkey;
        try{ localStorage.removeItem(k2); }catch(err){}
        OS.toast(T('اتمسح الملف', 'File deleted'));
        render();
      }));
      host.querySelectorAll('[data-k]').forEach(b => b.addEventListener('click', () => {
        const k = b.dataset.k;
        let v = '';
        try{ v = localStorage.getItem(k) || ''; }catch(e){}
        let pretty = v;
        try{ pretty = JSON.stringify(JSON.parse(v), null, 1); }catch(e){}
        OS.sheet('<div class="sheet__grab"></div><h3>' + esc(label(k)) + '</h3>' +
          '<p dir="ltr" style="font-size:12px;opacity:.6">' + esc(k) + ' · ' + fmt((k.length + v.length) * 2) + '</p>' +
          '<pre style="white-space:pre-wrap;word-break:break-word;font-size:11.5px;line-height:1.5;max-height:42vh;overflow:auto;margin:10px 0 0;color:rgba(255,255,255,.85)">' + esc(pretty.slice(0, 3000)) + '</pre>' +
          '<div class="sheet__btns"><button data-close>' + T('تم', 'Done') + '</button></div>');
        const del = document.getElementById('sheet').querySelector('[data-del]');
        if(del) del.addEventListener('click', () => {
          const key = del.dataset.del;
          try{ localStorage.removeItem(key); }catch(e){}
          OS.closeSheet(); OS.toast(T('اتمسح الملف', 'File deleted')); render();
        });
      }));
    }
    render();
  };

  const RK = 'nova.v7.reminders';
  const readR = () => { const v = OS.lsGet(RK, []); return Array.isArray(v) ? v : []; };
  const saveR = v => OS.lsSet(RK, v);
  IMPL.reminders = function(host){
    function render(){
      const list = readR();
      const open = list.filter(r => !r.done), done = list.filter(r => r.done);
      const row = (r, i) => '<div class="row v7-rem-row" data-i="' + i + '">' +
        '<button class="v7-rem-check ' + (r.done ? 'on' : '') + '" data-t="' + i + '"></button>' +
        '<div class="row__label" style="' + (r.done ? 'text-decoration:line-through;color:var(--ink2)' : '') + '">' + esc(r.text) + '</div>' +
        '<button class="v7-rem-x" data-x="' + i + '">✕</button></div>';
      host.innerHTML = '<div class="app">' + navBar('Reminders', {big:true, right:'<span style="font-size:24px">＋</span>'}) +
        '<div class="app__body">' +
        '<div class="v7-rem-add"><input id="v7RemIn" placeholder="' + T('تذكير جديد', 'New reminder') + '"><button id="v7RemAdd">' + T('أضف', 'Add') + '</button></div>' +
        (!list.length
          ? '<div class="v7-empty"><b>' + T('لا توجد تذكيرات', 'No reminders') + '</b>' + T('اكتب تذكيراً فوق واضغط أضف، وسيبقى محفوظاً.', 'Type a reminder above and press Add; it stays saved.') + '</div>'
          : (open.length ? '<div class="listhead">' + T('المطلوب', 'To do') + '</div><div class="list">' + open.map(r => row(r, list.indexOf(r))).join('') + '</div>' : '') +
            (done.length ? '<div class="listhead">' + T('تم', 'Completed') + '</div><div class="list">' + done.map(r => row(r, list.indexOf(r))).join('') + '</div>' : '')) +
        '</div></div>';
      const inp = host.querySelector('#v7RemIn');
      const add = () => {
        const v = inp.value.trim();
        if(!v){ OS.toast(T('اكتب حاجة الأول', 'Type something first')); return; }
        const l = readR(); l.unshift({text: v, done: false, at: Date.now()}); saveR(l); render();
        OS.toast(T('اتضاف', 'Added'));
      };
      host.querySelector('#v7RemAdd').addEventListener('click', add);
      inp.addEventListener('keydown', e => { if(e.key === 'Enter') add(); });
      host.querySelectorAll('[data-t]').forEach(b => b.addEventListener('click', () => {
        const l = readR(); const i = +b.dataset.t;
        if(l[i]){ l[i].done = !l[i].done; saveR(l); render(); }
      }));
      host.querySelectorAll('[data-x]').forEach(b => b.addEventListener('click', e => {
        e.stopPropagation();
        const l = readR(); l.splice(+b.dataset.x, 1); saveR(l); render();
        OS.toast(T('اتمسح', 'Deleted'));
      }));
      const plus = host.querySelector('.navbar__btn--right');
      if(plus) plus.addEventListener('click', () => { const i2 = host.querySelector('#v7RemIn'); if(i2) i2.focus(); });
    }
    render();
  };
  const st = document.createElement('style');
  st.textContent = '.file-row{display:flex;align-items:center;gap:10px;width:100%;padding:11px 14px;background:transparent;border:0;border-bottom:1px solid var(--sep);text-align:start;font-family:inherit}' + '.file-row__t{flex:1;min-width:0}' + '.file-row__t b{display:block;font-size:15px;color:var(--ink)}' + '.file-row__t span{display:block;font-size:11.5px;color:var(--ink2);overflow:hidden;text-overflow:ellipsis}' + '.file-row__x{border:0;background:transparent;color:var(--ink3);font-size:15px;padding:6px}' + '.v7-rem-add{display:flex;gap:8px;padding:10px 14px}' +
    '.v7-rem-add input{flex:1;padding:11px 12px;border-radius:10px;border:0;background:var(--fill);color:var(--ink);font-family:inherit}' +
    '.v7-rem-add button{padding:11px 16px;border-radius:10px;border:0;background:#0a84ff;color:#fff;font-family:inherit}' +
    '.v7-rem-row{display:flex;align-items:center;gap:12px;padding:12px 16px;border-bottom:1px solid var(--sep)}' +
    '.v7-rem-check{width:24px;height:24px;border-radius:50%;border:1.8px solid var(--ink3);background:transparent;flex:0 0 auto}' +
    '.v7-rem-check.on{background:#0a84ff;border-color:#0a84ff}' +
    '.v7-rem-x{border:0;background:transparent;color:var(--ink3);font-size:15px;padding:4px 6px}';
  document.head.appendChild(st);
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
function v7SheetHtml(){
  const BUILD = (document.title || '').replace(/^NOVA\s*/, '') || '27';
  return '<div class="v4-sheet v5-new"><div class="sheet__grab"></div><h3>NOVA ' + BUILD + '</h3>' +
    '<p>اللي اتضاف في النسخة دي:</p>' +
    '<div class="v5-new__row"><b>الإصدار 27</b><span>النسخة بقت رقمها 27، زي نسخة الكمبيوتر.</span></div>' +
    '<div class="v5-new__row"><b>واجهة مترجمة</b><span>معظم التطبيقات بقت بتتحول للإنجليزي بالكامل من الإعدادات: الطقس، الكتب، الصحة، المحفظة، التيرمنال، الخرايط، الساعة، الكاميرا، التليفون، الملفات، والإعدادات.</span></div>' +
    '<div class="v5-new__row"><b>وضع ليلي</b><span>كل الشاشات بتتقلب مع الوضع الليلي، والخلفية بتخفت زي iOS.</span></div>' +
    '<div class="v5-new__row"><b>إصلاحات</b><span>حذف الملفات بقى شغال، التذكيرات بتضيف وتعدّل، ومعادلة فروق التوقيت في الساعة اتصلحت.</span></div>' +
    '<div class="v5-new__row"><b>حذف التطبيقات</b><span>اضغط مطوّل على أي أيقونة، اختار حذف التطبيق، وأكّد. بيرجع تاني من الإعدادات ← التطبيقات المحذوفة.</span></div>' +
    '<div class="v5-new__row"><b>تطبيق التليفون</b><span>مفاتيح، مكالمات أخيرة، جهات اتصال ومفضلة. وشاشة مكالمة فيها كتم ومكبر ولوحة وتعليق وإنهاء، وكلها شغالة.</span></div>' +
    '<div class="v5-new__row"><b>اللغة</b><span>من الإعدادات: العربية الفصحى أو English، والاختيار بيفضل محفوظ.</span></div>' +
    '<div class="v5-new__row"><b>من 6.0</b><span>Voice Memos بيسجّل من الميكروفون، ومحرّر صور بتدوير وقص وفلاتر وتعيين خلفية.</span></div>' +
    '<button class="v4-done" data-close="1">تمام</button></div>';
}
function whatsNew6(){
  OS.sheet(v7SheetHtml());
}
(function onlyV7Sheet(){
  const orig = OS.sheet;
  if(!orig) return;
  OS.sheet = function(html){
    if(/NOVA\s*[45]\.0/.test(String(html || ''))) return orig.call(this, v7SheetHtml());
    return orig.apply(this, arguments);
  };
})();
document.addEventListener('click', e => {
  const r = e.target.closest('[data-v4open="new"]');
  if(!r) return;
  e.preventDefault(); e.stopPropagation();
  whatsNew6();
}, true);
(function version(){
  const sub = document.querySelector('.boot__sub');
  if(sub) sub.textContent = 'الإصدار ' + BUILD;
})();

function start(){
  try{ placeMemos(); }catch(e){}
  try{ addEditorButton(); ensurePhotoWidget(); }catch(e){}
  if(!V.welcome7){
    V.welcome7 = true; saveV();
    setTimeout(() => OS.notify({appId:'phone', app:'NOVA ' + BUILD, title: BUILD + ' نزل', body:'النسخة بقت ' + BUILD + '. واجهة مترجمة، وضع ليلي لكل الشاشات، وإصلاحات في الملفات والتذكيرات والساعة.'}), 2800);
  }
}
/* ============ 2k. dark mode dims the wallpaper like iOS does ============ */
(function darkWallpaper(){
  const st = document.createElement('style');
  st.textContent = '.v6-dark-dim{position:absolute;inset:0;z-index:3;background:rgba(0,0,0,.34);opacity:0;pointer-events:none;transition:opacity .35s ease}' +
    'body.theme-dark .v6-dark-dim{opacity:1}';
  document.head.appendChild(st);
  function add(){
    const wp = document.getElementById('wallpaper');
    if(!wp || wp.querySelector('.v6-dark-dim')) return;
    const d = document.createElement('div');
    d.className = 'v6-dark-dim';
    wp.appendChild(d);
  }
  add();
  setTimeout(add, 500);
  new MutationObserver(() => { try{ add(); }catch(e){} }).observe(document.body, {childList:true, subtree:true});
})();

/* ============ 2m. long English day names must not collide with the glyph ============ */
(function wxLayout(){
  const st = document.createElement('style');
  st.textContent = '.wx__day b{min-width:0;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}' +
    'body.v6-lang-en .wx__day b{font-size:12px;letter-spacing:0}' +
    '.wx__day{column-gap:6px}';
  document.head.appendChild(st);
})();

/* ============ 8d. lock screen: type, scrim, status row, grouped notifications ============ */
(function lockScreen(){
  const st = document.createElement('style');
  st.id = 'v6-lock-style';
  st.textContent = `
  .lock__scrim{position:absolute;inset:0;pointer-events:none;z-index:0;
    background:linear-gradient(180deg,rgba(0,0,0,.46) 0%,rgba(0,0,0,.14) 24%,rgba(0,0,0,.04) 46%,rgba(0,0,0,.26) 74%,rgba(0,0,0,.6) 100%);}
  .lock > *{position:relative;z-index:1;}
  .lock__sbar{display:flex;align-items:center;justify-content:flex-end;gap:5px;height:14px;font-size:11px;font-weight:600;opacity:.92;margin-bottom:2px;}
  .lock__sbar svg{display:block;height:11px;width:auto;fill:currentColor;}
  .lock__sbar .lock__batt{display:flex;align-items:center;gap:3px;font-variant-numeric:tabular-nums;}
  .lock__date{font-size:13px;font-weight:600;letter-spacing:.07em;text-transform:uppercase;opacity:.86;}
  .lock__time{font-size:clamp(54px,9.4vh,78px);font-weight:600;letter-spacing:-.045em;line-height:1;
    white-space:nowrap;text-shadow:0 12px 44px rgba(0,0,0,.5),0 2px 6px rgba(0,0,0,.28);}
  .lock__wx{margin-top:7px;opacity:.88;}
  .lock__notifs{margin-top:clamp(10px,2vh,18px);gap:9px;}
  .lngroup{background:linear-gradient(180deg,rgba(255,255,255,.17),rgba(255,255,255,.09));
    border-radius:20px;padding:8px 12px 4px;
    -webkit-backdrop-filter:blur(24px) saturate(180%);backdrop-filter:blur(24px) saturate(180%);
    box-shadow:inset 0 .5px 0 rgba(255,255,255,.3),inset 0 0 0 .5px rgba(255,255,255,.12),0 10px 24px rgba(0,0,0,.18);}
  .lngroup__h{display:flex;align-items:center;justify-content:space-between;font-size:11px;font-weight:700;
    letter-spacing:.05em;text-transform:uppercase;opacity:.78;margin:2px 0 3px;}
  .lngroup .notif{background:none!important;box-shadow:none!important;-webkit-backdrop-filter:none!important;backdrop-filter:none!important;
    border-radius:0;border-top:1px solid rgba(255,255,255,.12);padding:7px 0!important;margin:0!important;}
  .lngroup .notif:first-of-type{border-top:0;}
  .lngroup .notif__head span{opacity:.7;}
  .lock__empty{display:flex;align-items:center;justify-content:center;gap:7px;margin-top:clamp(14px,3vh,26px);
    font-size:12.5px;font-weight:500;opacity:.62;}
  .lock__empty svg{width:14px;height:14px;fill:currentColor;opacity:.8;}
  .lock__hint{font-size:12px;font-weight:500;opacity:.62;}
  .lock.is-unlocked{transform:translateY(-9%) scale(1.045);opacity:0;filter:blur(6px);
    transition:transform .58s var(--spring),opacity .4s ease,filter .45s ease;}
  `;
  document.head.appendChild(st);

  const lock = document.getElementById('lock');
  if(!lock) return;

  if(!lock.querySelector('.lock__scrim')){
    const sc = document.createElement('div'); sc.className = 'lock__scrim';
    lock.insertBefore(sc, lock.firstChild);
  }
  const top = lock.querySelector('.lock__top');
  const sb = lock.querySelector('.lock__sbar');
  if(sb) sb.remove();
  if(false && top && !top.querySelector('.lock__sbar')){
    const bar = document.createElement('div'); bar.className = 'lock__sbar';
    bar.innerHTML =
      '<svg viewBox="0 0 18 12"><rect x="0" y="8" width="3" height="4" rx="1"/><rect x="4.5" y="5.6" width="3" height="6.4" rx="1"/><rect x="9" y="3.2" width="3" height="8.8" rx="1"/><rect x="13.5" y="1" width="3" height="11" rx="1"/></svg>' +
      '<svg viewBox="0 0 16 12"><path d="M8 10.6a1.4 1.4 0 100-2.8 1.4 1.4 0 000 2.8zM8 5.2c1.5 0 2.9.6 3.9 1.6l1.2-1.2A7.4 7.4 0 008 3.4a7.4 7.4 0 00-5.1 2.2l1.2 1.2A5.5 5.5 0 018 5.2zM8 1.6c2.5 0 4.8 1 6.5 2.6l1.2-1.2A11.2 11.2 0 008 0 11.2 11.2 0 00.3 3l1.2 1.2A9.3 9.3 0 018 1.6z"/></svg>' +
      '<span class="lock__batt"><span class="lock__battpct">--</span><svg viewBox="0 0 26 12"><rect x="0.5" y="0.5" width="21" height="11" rx="3" fill="none" stroke="currentColor" stroke-width="1" opacity=".55"/><rect x="2.2" y="2.2" width="15" height="7.6" rx="1.6"/><path d="M23.4 4.2v3.6c1-.3 1.4-.9 1.4-1.8s-.4-1.5-1.4-1.8z" opacity=".55"/></svg></span>';
    top.insertBefore(bar, top.firstChild);
  }

  const WX_EN = {
    'صافي':'Clear','صافي غالباً':'Mostly clear','غيوم متفرقة':'Partly cloudy','غائم':'Cloudy',
    'شبورة':'Fog','شبورة متجمدة':'Freezing fog','رذاذ خفيف':'Light drizzle','رذاذ':'Drizzle',
    'رذاذ كثيف':'Heavy drizzle','رذاذ متجمد':'Freezing drizzle','مطر خفيف':'Light rain','مطر':'Rain',
    'مطر غزير':'Heavy rain','مطر متجمد':'Freezing rain','ثلج خفيف':'Light snow','ثلج':'Snow',
    'ثلج كثيف':'Heavy snow','حبيبات ثلج':'Snow grains','زخات مطر':'Rain showers','زخات قوية':'Heavy showers',
    'زخات عنيفة':'Violent showers','زخات ثلج':'Snow showers','عاصفة رعدية':'Thunderstorm',
    'رعد وحبيبات':'Thunder and hail','غير معروف':'Unknown'
  };
  function paintWx(){
    const host = document.getElementById('lockWx');
    if(!host) return;
    const w = window.LIVE && window.LIVE.wx;
    if(!w) return;
    const span = host.querySelector('span');
    if(!span) return;
    const en = (function(){ try{ return OS.v6.lang() === 'en'; }catch(e){ return false; } })();
    let label = '';
    try{ label = window.LIVE.codeLabel(w.code); }catch(e){}
    if(en) label = WX_EN[label] || label;
    const city = en ? 'Cairo' : 'القاهرة';
    const want = w.temp + '° ' + label + ' · ' + city;
    if(span.textContent.trim() !== want) span.textContent = want;
  }

  function syncStatus(){
    const pct = document.getElementById('lwBattPct');
    const out = lock.querySelector('.lock__battpct');
    if(out && pct && out.textContent !== pct.textContent) out.textContent = pct.textContent;
  }

  function paintDate(){
    const el = document.getElementById('lockDate');
    if(!el) return;
    const d = OS.now();
    const en = (function(){ try{ return OS.v6.lang() === 'en'; }catch(e){ return false; } })();
    const txt = en
      ? d.toLocaleDateString('en-US', {weekday:'long', month:'long', day:'numeric'})
      : d.toLocaleDateString('ar-EG', {weekday:'long', day:'numeric', month:'long'});
    if(el.textContent !== txt) el.textContent = txt;
  }

  function paintNotifs(){
    const host = document.getElementById('lockNotifs');
    if(!host) return;
    const items = [...host.querySelectorAll('.notif')];
    if(!items.length){
      if(!host.querySelector('.lock__empty')){
        host.innerHTML = '<div class="lock__empty"><svg viewBox="0 0 24 24"><path d="M12 22a2.4 2.4 0 002.4-2.2H9.6A2.4 2.4 0 0012 22zm7-5.4l-1.6-1.7V9.6a5.4 5.4 0 00-4.1-5.2V3.6a1.3 1.3 0 10-2.6 0v.8A5.4 5.4 0 006.6 9.6v5.3L5 16.6V18h14z"/></svg>' +
          '<span data-empty>لا توجد إشعارات جديدة</span></div>';
      }
      const sp = host.querySelector('[data-empty]');
      const en = (function(){ try{ return OS.v6.lang() === 'en'; }catch(e){ return false; } })();
      const want = en ? 'No new notifications' : 'لا توجد إشعارات جديدة';
      if(sp && sp.textContent !== want) sp.textContent = want;
      return;
    }
    if(host.querySelector('.lngroup')) return;
    const groups = new Map();
    items.slice(0, 5).forEach(n => {
      const app = (n.querySelector('.notif__head b') || {}).textContent || '';
      if(!groups.has(app)) groups.set(app, []);
      groups.get(app).push(n);
    });
    const frag = document.createDocumentFragment();
    let shown = 0;
    groups.forEach((list, app) => {
      if(shown >= 3) return;
      shown++;
      const wrap = document.createElement('div'); wrap.className = 'lngroup';
      const head = document.createElement('div'); head.className = 'lngroup__h';
      head.innerHTML = '<span></span><span></span>';
      head.firstChild.textContent = app;
      head.lastChild.textContent = list.length > 1 ? String(list.length) : '';
      wrap.appendChild(head);
      list.slice(0, 2).forEach(n => wrap.appendChild(n));
      frag.appendChild(wrap);
    });
    host.innerHTML = '';
    host.appendChild(frag);
  }

  let busy = false;
  const refresh = () => {
    if(busy) return;
    busy = true;
    try { syncStatus(); paintDate(); paintWx(); paintNotifs(); } catch(e){} finally { busy = false; }
  };
  const mo = new MutationObserver(() => { setTimeout(refresh, 0); });
  try{
    new MutationObserver(() => { setTimeout(refresh, 30); }).observe(document.documentElement, {attributes: true, attributeFilter: ['lang']});
  }catch(e){}
  const nh = document.getElementById('lockNotifs');
  if(nh) mo.observe(nh, {childList: true});
  const bh = document.getElementById('lwBattPct');
  if(bh) mo.observe(bh, {childList: true, characterData: true, subtree: true});
  setInterval(refresh, 3000);
  setTimeout(refresh, 300);
  const origPaint = OS.paintClock;
  if(typeof origPaint === 'function'){
    OS.paintClock = function(){ const r = origPaint.apply(this, arguments); setTimeout(refresh, 0); return r; };
  }
  if(OS.v6 && typeof OS.v6.onLang === 'function'){ try{ OS.v6.onLang(refresh); }catch(e){} }
  else { setInterval(paintDate, 4000); }
})();

/* ============ 8d2. account: real sign in, sign out, create, delete ============ */
(function account(){
  const AKEY = 'nova.account';
  const SKEY = 'nova.session';
  const rd = (k) => { try{ return JSON.parse(localStorage.getItem(k) || 'null'); } catch(e){ return null; } };
  const wr = (k, v) => { try{ localStorage.setItem(k, JSON.stringify(v)); } catch(e){} };
  const del = (k) => { try{ localStorage.removeItem(k); } catch(e){} };
  const T = (ar, en) => { try{ return OS.v6.lang() === 'en' ? en : ar; } catch(e){ return ar; } };
  const hex = buf => [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
  async function hash(pw, salt){
    if(!(window.crypto && crypto.subtle)) return 'plain:' + salt + ':' + pw;
    const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(salt + ':' + pw));
    return hex(buf);
  }
  const api = {
    get: () => rd(AKEY),
    session: () => rd(SKEY),
    signedIn(){ const a = rd(AKEY), s2 = rd(SKEY); return !!(a && s2 && s2.email === a.email); },
    async create(name, email, pw){
      const salt = Math.random().toString(36).slice(2, 10);
      wr(AKEY, { name, email, salt, hash: await hash(pw, salt), since: Date.now() });
      wr(SKEY, { email, ts: Date.now() });
      return true;
    },
    async signIn(email, pw){
      const a = rd(AKEY);
      if(!a || a.email.toLowerCase() !== String(email).toLowerCase()) return 'no-account';
      const h = await hash(pw, a.salt);
      if(h !== a.hash) return 'bad-password';
      wr(SKEY, { email: a.email, ts: Date.now() });
      return 'ok';
    },
    signOut(){ del(SKEY); },
    remove(){ del(AKEY); del(SKEY); }
  };
  OS.account = api;

  function paintProfile(){
    const a = api.get(), signed = api.signedIn();
    const name = signed && a ? a.name : T('بدون حساب', 'No account');
    document.querySelectorAll('.profile__meta b').forEach(el => { if(el.textContent !== name) el.textContent = name; });
    const sub = document.querySelector('.profile__meta span');
    if(sub){
      const want = signed && a ? a.email : 'NOVA ID · iCloud · Media';
      if(sub.textContent !== want) sub.textContent = want;
    }
  }
  OS.nvPaintProfile = paintProfile;

  const fmtDate = ts => { try{ return new Date(ts).toLocaleDateString(T('ar-EG','en-GB'), {year:'numeric', month:'long', day:'numeric'}); } catch(e){ return ''; } };

  OS.nvRenderAccount = function(openPage){
    const a = api.get(), signed = api.signedIn();
    const row = (l, v) => '<div class="row"><div class="row__label">' + l + '</div><div class="row__val">' + v + '</div></div>';
    const btn = (id, label, bg) => '<div style="padding:10px 12px"><button id="' + id + '" style="width:100%;padding:13px;border-radius:12px;background:' + bg + ';color:#fff;font-weight:600;font-size:15px">' + label + '</button></div>';
    if(signed && a){
      openPage(T('الحساب', 'Account'),
        '<div class="list" style="margin-top:12px">' +
          row(T('الاسم', 'Name'), a.name) +
          row(T('الإيميل', 'Email'), a.email) +
          row(T('عضو من', 'Member since'), fmtDate(a.since)) +
          row(T('الجهاز', 'Device'), 'NOVA (Web)') +
        '</div>' +
        btn('nvSignOut2', T('تسجيل الخروج', 'Sign Out'), '#0a84ff') +
        btn('nvDelete2', T('حذف الحساب', 'Delete Account'), '#ff453a') +
        '<div class="settings-note">' + T('الحساب محفوظ على الجهاز ده بس. مفيش سيرفر، ومفيش بيانات بتطلع من المتصفح.', 'The account is stored on this device only. There is no server, and nothing leaves the browser.') + '</div>',
        (body, back) => {
          body.querySelector('#nvSignOut2').addEventListener('click', () => {
            OS.novaAlert({ title: T('تسجيل الخروج', 'Sign Out'),
              msg: T('هتخرج من الحساب وترجع لشاشة القفل. كل حاجة على الجهاز هتفضل زي ما هي.', 'You will be signed out and taken to the lock screen. Everything on the device stays as it is.'),
              actions: [{ label: T('إلغاء','Cancel') }, { label: T('اخرج','Sign Out'), danger: true, run: () => {
                api.signOut(); paintProfile();
                const lk = document.getElementById('lock');
                if(lk){ lk.classList.remove('is-unlocked','is-hidden'); document.body.classList.add('is-locked'); }
                OS.toast(T('اتسجل الخروج', 'Signed out'));
                try{ OS.openApp('settings', null); }catch(e){}
              } }] });
          });
          body.querySelector('#nvDelete2').addEventListener('click', () => {
            OS.novaAlert({ title: T('حذف الحساب', 'Delete Account'),
              msg: T('هيتشال حساب "' + a.name + '" من الجهاز ده نهائي. الصور والملفات والتطبيقات هتفضل.', 'The account "' + a.name + '" will be removed from this device for good. Photos, files and apps stay.'),
              actions: [{ label: T('إلغاء','Cancel') }, { label: T('احذف','Delete'), danger: true, run: () => {
                api.remove(); paintProfile();
                OS.toast(T('اتحذف الحساب', 'Account deleted'));
                try{ OS.openApp('settings', null); }catch(e){}
              } }] });
          });
        });
      return;
    }
    const hasAccount = !!a;
    openPage(T('تسجيل الدخول', 'Sign In'),
      '<div class="list" style="margin-top:12px">' +
        '<div class="row"><div class="row__label">' + T('الإيميل', 'Email') + '</div><div class="row__val"><input id="nvEmail" inputmode="email" autocomplete="username" style="width:170px;text-align:end" value="' + (hasAccount ? a.email : '') + '"></div></div>' +
        '<div class="row"><div class="row__label">' + T('كلمة السر', 'Password') + '</div><div class="row__val"><input id="nvPass" type="password" autocomplete="current-password" style="width:150px;text-align:end"></div></div>' +
      '</div>' +
      btn('nvSignIn', T('تسجيل الدخول', 'Sign In'), '#0a84ff') +
      btn('nvCreate', hasAccount ? T('حساب تاني', 'Use another account') : T('إنشاء حساب', 'Create account'), '#3a3d46') +
      '<div class="settings-note">' + T('الحساب محفوظ على الجهاز ده بس، وكلمة السر بتتحفظ مشفّرة (SHA-256). مفيش سيرفر.', 'The account lives on this device only, and the password is stored hashed (SHA-256). There is no server.') + '</div>',
      (body, back) => {
        const email = () => (body.querySelector('#nvEmail').value || '').trim();
        const pass = () => body.querySelector('#nvPass').value || '';
        body.querySelector('#nvSignIn').addEventListener('click', async () => {
          if(!hasAccount){ OS.toast(T('مفيش حساب على الجهاز، اعمل حساب الأول', 'No account on this device yet, create one first')); return; }
          const r = await api.signIn(email(), pass());
          if(r === 'ok'){ paintProfile(); OS.toast(T('أهلاً ' + (api.get() || {}).name, 'Welcome back, ' + (api.get() || {}).name)); try{ OS.openApp('settings', null); }catch(e){} }
          else if(r === 'bad-password'){ OS.toast(T('كلمة السر غلط', 'Wrong password')); }
          else { OS.toast(T('مفيش حساب بالإيميل ده', 'No account with that email')); }
        });
        body.querySelector('#nvCreate').addEventListener('click', () => createPage(openPage));
      });
  };

  function createPage(openPage){
    const row = (l, v) => '<div class="row"><div class="row__label">' + l + '</div><div class="row__val">' + v + '</div></div>';
    openPage(T('إنشاء حساب', 'Create Account'),
      '<div class="list" style="margin-top:12px">' +
        '<div class="row"><div class="row__label">' + T('الاسم', 'Name') + '</div><div class="row__val"><input id="nvNewName" autocomplete="name" style="width:160px;text-align:end"></div></div>' +
        '<div class="row"><div class="row__label">' + T('الإيميل', 'Email') + '</div><div class="row__val"><input id="nvNewEmail" inputmode="email" autocomplete="email" style="width:170px;text-align:end"></div></div>' +
        '<div class="row"><div class="row__label">' + T('كلمة السر', 'Password') + '</div><div class="row__val"><input id="nvNewPass" type="password" autocomplete="new-password" style="width:150px;text-align:end"></div></div>' +
      '</div>' +
      '<div style="padding:10px 12px"><button id="nvCreateGo" style="width:100%;padding:13px;border-radius:12px;background:#0a84ff;color:#fff;font-weight:600;font-size:15px">' + T('إنشاء', 'Create') + '</button></div>' +
      '<div class="settings-note">' + T('كلمة السر ٤ حروف على الأقل. بتتحفظ مشفّرة على الجهاز ده بس.', 'The password needs at least 4 characters. It is stored hashed on this device only.') + '</div>',
      (body) => {
        body.querySelector('#nvCreateGo').addEventListener('click', async () => {
          const n = (body.querySelector('#nvNewName').value || '').trim();
          const e2 = (body.querySelector('#nvNewEmail').value || '').trim();
          const p2 = body.querySelector('#nvNewPass').value || '';
          if(!n){ OS.toast(T('اكتب الاسم', 'Type a name')); return; }
          if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e2)){ OS.toast(T('الإيميل مش صح', 'That email is not valid')); return; }
          if(p2.length < 4){ OS.toast(T('كلمة السر ٤ حروف على الأقل', 'Password needs at least 4 characters')); return; }
          await api.create(n, e2, p2);
          paintProfile();
          OS.toast(T('الحساب اتعمل، أهلاً ' + n, 'Account created, welcome ' + n));
          try{ OS.openApp('settings', null); }catch(err){}
        });
      });
  }

  setTimeout(paintProfile, 900);
  setInterval(paintProfile, 2500);
})();

/* ============ 8e. reset, account: erase, delete, add, sign out ============ */
(function resetAccount(){
  const ACC = 'nova.account';
  const getAcc = () => { try{ return JSON.parse(localStorage.getItem(ACC) || 'null'); } catch(e){ return null; } };
  const setAcc = a => { try{ localStorage.setItem(ACC, JSON.stringify(a)); } catch(e){} };
  const isEn = () => { try{ return OS.v6.lang() === 'en'; } catch(e){ return false; } };
  const T = (ar, en) => isEn() ? en : ar;

  const st = document.createElement('style');
  st.textContent = `
  .nv-ov{position:fixed;inset:0;z-index:2147483000;display:grid;place-items:center;padding:26px;
    background:rgba(0,0,0,.42);-webkit-backdrop-filter:blur(3px);backdrop-filter:blur(3px);}
  .nv-alert{width:100%;max-width:286px;border-radius:16px;overflow:hidden;text-align:center;color:#fff;
    background:rgba(44,44,48,.94);-webkit-backdrop-filter:blur(24px) saturate(180%);backdrop-filter:blur(24px) saturate(180%);
    box-shadow:0 30px 70px rgba(0,0,0,.55);font-family:inherit;}
  .nv-alert__body{padding:18px 18px 14px;}
  .nv-alert__body b{display:block;font-size:16.5px;font-weight:600;letter-spacing:-.01em;}
  .nv-alert__body p{margin:6px 0 0;font-size:12.8px;line-height:1.42;opacity:.82;}
  .nv-alert__body input{width:100%;margin-top:9px;padding:10px 11px;border-radius:10px;border:0;
    background:rgba(255,255,255,.13);color:#fff;font:inherit;font-size:14px;}
  .nv-alert__acts{display:flex;border-top:.5px solid rgba(255,255,255,.16);}
  .nv-alert__acts button{flex:1;padding:13px 8px;font:inherit;font-size:16px;color:#0a84ff;background:none;border:0;}
  .nv-alert__acts button+button{border-left:.5px solid rgba(255,255,255,.16);}
  .nv-alert__acts button.is-danger{color:#ff453a;font-weight:600;}
  .nv-alert__acts button.is-bold{font-weight:600;}
  .nv-alert__acts button:active{background:rgba(255,255,255,.07);}
  `;
  document.head.appendChild(st);

  function box(opt){
    const ov = document.createElement('div'); ov.className = 'nv-ov';
    ov.innerHTML = '<div class="nv-alert" role="alertdialog" aria-modal="true"><div class="nv-alert__body"><b></b><p></p><div class="nv-extra"></div></div><div class="nv-alert__acts"></div></div>';
    ov.querySelector('b').textContent = opt.title;
    ov.querySelector('p').textContent = opt.msg || '';
    if(opt.extra) ov.querySelector('.nv-extra').innerHTML = opt.extra;
    const acts = ov.querySelector('.nv-alert__acts');
    (opt.actions || []).forEach(a => {
      const b = document.createElement('button');
      b.textContent = a.label;
      if(a.danger) b.className = 'is-danger';
      b.addEventListener('click', () => { ov.remove(); try{ if(a.run) a.run(ov); }catch(e){} });
      acts.appendChild(b);
    });
    document.body.appendChild(ov);
    return ov;
  }

  function paintProfile(){
    const a = getAcc();
    const name = a && a.name ? a.name : T('بدون حساب', 'No account');
    document.querySelectorAll('.profile__meta b').forEach(el => {
      if(el.textContent !== name) el.textContent = name;
    });
  }

  function eraseAll(){
    box({
      title: T('مسح كل المحتوى والإعدادات', 'Erase All Content and Settings'),
      msg: T('هيتشال كل حاجة على الجهاز ده: التطبيقات اللي نزّلتها، الصور، الملفات، التذكيرات، الملاحظات، الإعدادات والحساب. مفيش رجوع بعد كده.',
              'This removes everything on this device: downloaded apps, photos, files, reminders, notes, settings and the account. It cannot be undone.'),
      actions: [
        { label: T('إلغاء', 'Cancel') },
        { label: T('امسح', 'Erase'), danger: true, run: () => {
            try{ localStorage.clear(); }catch(e){}
            location.reload();
          } }
      ]
    });
  }

  function deleteAccount(){
    const a = getAcc();
    if(!a){
      box({ title: T('مفيش حساب', 'No account'),
            msg: T('الجهاز ده مش مسجّل بحساب دلوقتي.', 'This device is not signed in to an account.'),
            actions: [{ label: T('تمام', 'OK'), bold: true }] });
      return;
    }
    box({
      title: T('حذف الحساب', 'Delete Account'),
      msg: T('هيتشال حساب "' + a.name + '" من الجهاز ده. الصور والملفات والتطبيقات هتفضل زي ما هي، وأي حساب تاني تقدر تضيفه بعدها.',
              'The account "' + a.name + '" will be removed from this device. Photos, files and apps stay where they are, and you can add another account after.'),
      actions: [
        { label: T('إلغاء', 'Cancel') },
        { label: T('احذف', 'Delete'), danger: true, run: () => {
            try{ localStorage.removeItem(ACC); }catch(e){}
            paintProfile();
            OS.toast(T('اتحذف الحساب من الجهاز', 'Account removed from this device'));
          } }
      ]
    });
  }

  function addAccount(){
    const a = getAcc();
    const ov = box({
      title: T('إضافة حساب', 'Add Account'),
      msg: T('اكتب الاسم والإيميل اللي عايز الجهاز يشتغل بيهم.', 'Enter the name and email this device should use.'),
      extra: '<input id="nvAccName" placeholder="' + T('الاسم', 'Name') + '" autocomplete="off">' +
             '<input id="nvAccMail" placeholder="' + T('الإيميل', 'Email') + '" inputmode="email" autocomplete="off">',
      actions: [
        { label: T('إلغاء', 'Cancel') },
        { label: T('أضف', 'Add'), bold: true, run: (host) => {
            const n = (host.querySelector('#nvAccName').value || '').trim();
            const m = (host.querySelector('#nvAccMail').value || '').trim();
            if(!n){ OS.toast(T('اكتب اسم الأول', 'Type a name first')); return; }
            setAcc({ name: n, email: m || (n.replace(/\s+/g, '.').toLowerCase() + '@nova.id') });
            paintProfile();
            OS.toast(T('الحساب اتضاف', 'Account added'));
            try{ if(OS.openApp) OS.openApp('settings', null); }catch(e){}
            setTimeout(paintProfile, 60);
          } }
      ]
    });
    if(a && a.name){ ov.querySelector('#nvAccName').value = ''; }
    setTimeout(() => { const i = ov.querySelector('#nvAccName'); if(i) i.focus(); }, 60);
  }

  function signOut(){
    box({
      title: T('تسجيل الخروج', 'Sign Out'),
      msg: T('هتخرج من الحساب وترجع لشاشة القفل. كل حاجة على الجهاز هتفضل زي ما هي.',
              'You will be signed out and taken to the lock screen. Everything on the device stays as it is.'),
      actions: [
        { label: T('إلغاء', 'Cancel') },
        { label: T('اخرج', 'Sign Out'), danger: true, run: () => {
            try{ localStorage.setItem('nova.signedout', '1'); }catch(e){}
            const lk = document.getElementById('lock');
            if(lk){ lk.classList.remove('is-unlocked', 'is-hidden'); document.body.classList.add('is-locked'); }
            OS.toast(T('اتسجل الخروج', 'Signed out'));
          } }
      ]
    });
  }

  const CHEV = '<svg class="row__chev" viewBox="0 0 8 13"><path d="M1.4 1l5 5.5-5 5.5"/></svg>';
  const ROWS = () => {
    const signed = (function(){ try{ return OS.account && OS.account.signedIn(); }catch(e){ return false; } })();
    const rows = [];
    rows.push({ id: 'nvAccRow', label: signed ? T('الحساب', 'Account') : T('تسجيل الدخول', 'Sign In'),
      run: () => { try{ OS.openApp('settings', null); const r = document.querySelector('#appview .row.profile, #appview .row[data-open=account]'); if(r) r.click(); }catch(e){} } });
    rows.push({ id: 'nvErase', label: T('مسح كل المحتوى والإعدادات', 'Erase All Content and Settings'), danger: true, run: eraseAll });
    return rows;
  };

  function inject(host){
    if(!host || host.querySelector('#nvResetGroup')) return;
    const head = document.createElement('div');
    head.className = 'listhead'; head.id = 'nvResetGroup';
    head.textContent = T('عام', 'General');
    const list = document.createElement('div');
    list.className = 'list list--grouped';
    const ver = document.createElement('div');
    ver.className = 'row';
    ver.innerHTML = '<div class="row__label">' + T('الإصدار', 'Version') + '</div><div class="row__val">' + BUILD + '</div>';
    list.appendChild(ver);
    ROWS().forEach(r => {
      const row = document.createElement('div');
      row.className = 'row row--tap';
      row.id = r.id;
      row.innerHTML = '<div class="row__ico" style="--g1:' + (r.danger ? '#ff453a' : '#0a84ff') + '">' +
        '<svg viewBox="0 0 24 24"><path d="M12 2.6l8 3.2v6.1c0 4.6-3.2 8.1-8 9.5-4.8-1.4-8-4.9-8-9.5V5.8z" fill="none" stroke="#fff" stroke-width="1.8"/></svg></div>' +
        '<div class="row__label"' + (r.danger ? ' style="color:#ff453a"' : '') + '>' + r.label + '</div>' + CHEV;
      row.addEventListener('click', () => { try{ r.run(); }catch(e){} });
      list.appendChild(row);
    });
    const anchor = host.querySelector('#v5WpRow') || host.querySelector('.listhead');
    if(anchor && anchor.parentElement){ anchor.parentElement.appendChild(head); anchor.parentElement.appendChild(list); }
    else { host.querySelector('.app__body, .app__inner, .app')?.appendChild(head); }
    paintProfile();
  }

  const origSettings = IMPL.settings;
  if(typeof origSettings === 'function'){
    IMPL.settings = function(host, app){
      const r = origSettings.call(this, host, app);
      try{ inject(host); }catch(e){}
      return r;
    };
  }
  setTimeout(() => { try{ paintProfile(); }catch(e){} }, 800);
  OS.novaAlert = box;
})();

/* ============ 8f. settings: the brightness slider never reached the state ============ */
(function settingsFixups(){
  document.addEventListener('input', e => {
    const el = e.target;
    if(!el || !el.dataset || el.dataset.range !== 'brightness') return;
    try{
      const v = Math.min(1, Math.max(0.25, (+el.value) / 100));
      if(OS.state) OS.state.brightness = v;
      if(OS.applyState) OS.applyState();
    }catch(err){}
  }, true);
  // the version row follows whatever the build actually is
  const build = () => {
    try{
      const m = (document.title || '').match(/(\d+(?:\.\d+)?)\s*$/);
      return m ? m[1] : '';
    }catch(e){ return ''; }
  };
  const paint = () => {
    const v = build();
    if(!v) return;
    document.querySelectorAll('.row').forEach(r => {
      const l = r.querySelector('.row__label');
      const val = r.querySelector('.row__val');
      if(l && val && (l.textContent === 'Version' || l.textContent === 'الإصدار')) {
        if(val.textContent !== v) val.textContent = v;
      }
    });
  };
  setInterval(paint, 2000);
  setTimeout(paint, 900);
})();

/* ============ 8g. settings rows: v4 rewrites the body with innerHTML, which
   destroys every handler apps.js bound. Re-attach them here with real pages. ============ */
(function settingsRows(){
  const T = (ar, en) => { try{ return OS.v6.lang() === 'en' ? en : ar; } catch(e){ return ar; } };
  const S = () => window.OS.state;
  const save = () => { try{ OS.saveState(); }catch(e){} };
  const apply = () => { try{ OS.applyState(); OS.syncCC && OS.syncCC(); }catch(e){} };
  const esc = t => String(t == null ? '' : t).replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));

  function openPage(title, html, wire){
    const host = document.querySelector('#appview');
    if(!host) return;
    const app = host.querySelector('.app');
    if(!app) return;
    const body = app.querySelector('.app__body');
    if(!body) return;
    const bar = app.querySelector('.navbar');
    const oldTitle = bar ? bar.querySelector('h1') : null;
    const oldHtml = body.innerHTML;
    body.innerHTML = html;
    if(oldTitle) oldTitle.textContent = title;
    const nb = bar ? bar.querySelector('.navbar__btn') : null;
    if(nb){
      nb.style.cursor = 'pointer';
      nb.dataset.nvBack = '1';
    }
    if(wire) wire(body, () => { body.innerHTML = oldHtml; if(oldTitle) oldTitle.textContent = 'Settings'; OS.openApp('settings', null); });
  }

  const row = (label, val) => '<div class="row"><div class="row__label">' + label + '</div><div class="row__val">' + val + '</div></div>';
  const sw = (on, id) => '<div class="switch ' + (on ? 'is-on' : '') + '" data-nvsw="' + id + '"></div>';
  const note = t => '<div class="settings-note">' + t + '</div>';
  const list = inner => '<div class="list" style="margin-top:12px">' + inner + '</div>';

  OS.nvOpenPage = openPage;
  const PAGES = {
    account: () => { if(OS.nvRenderAccount && OS.nvOpenPage) OS.nvRenderAccount(OS.nvOpenPage); },

    wifi: () => openPage('Wi-Fi',
      list('<div class="row"><div class="row__label">Wi-Fi</div>' + sw(!!S().wifi, 'wifi') + '</div>' +
        '<div class="row"><div class="row__label">' + T('اسم الشبكة', 'Network name') + '</div><div class="row__val"><input id="nvWifiName" style="width:130px;text-align:end" value="' + esc(S().wifiName || 'Wi-Fi') + '"></div></div>') +
      note(T('المتصفح مبيسمحش لأي صفحة تقرا اسم الشبكة الحقيقي. الحالة تحت جاية من navigator.onLine وده حقيقي.', 'The browser does not let a page read the real network name. The status below comes from navigator.onLine, which is real.')) +
      list(row(T('الحالة', 'Status'), (navigator.onLine ? T('متصل', 'Connected') : T('مقفول', 'Offline'))) + row(T('نوع الاتصال', 'Connection'), (navigator.connection && navigator.connection.effectiveType) || '—')),
      (body) => {
        body.querySelector('[data-nvsw="wifi"]').addEventListener('click', e => { S().wifi = !S().wifi; e.currentTarget.classList.toggle('is-on', S().wifi); save(); apply(); });
        body.querySelector('#nvWifiName').addEventListener('input', e => { S().wifiName = e.target.value || 'Wi-Fi'; save(); apply(); });
      }),

    cell: () => openPage('Cellular',
      list(row(T('الحالة', 'Status'), (navigator.onLine ? T('متصل بالإنترنت', 'Online') : T('مقفول', 'Offline'))) +
        row(T('نوع الشبكة', 'Network type'), (navigator.connection && navigator.connection.effectiveType) || T('غير معروف', 'Unknown')) +
        row(T('الطيران', 'Airplane'), S().airplane ? T('مفعّل', 'On') : T('مقفول', 'Off')) ) +
      note(T('نوع الشبكة جاي من navigator.connection، وده أقصى حاجة المتصفح بيسمح بيها.', 'The network type comes from navigator.connection, the most a browser will expose.'))),

    notif: () => openPage(T('الإشعارات', 'Notifications'),
      '<div class="listhead">' + T('السماح بالإشعارات', 'Allow notifications') + '</div>' +
      list([['store','Nova Store'],['camera','Camera'],['photos','Photos'],['timer',T('المؤقت','Timer')],['settings','System'],['weather','Weather']]
        .map(a => '<div class="row"><div class="row__label">' + a[1] + '</div>' + sw(S().notif[a[0]] !== false, 'n_' + a[0]) + '</div>').join('')) +
      note(T('الإشعارات دي جوه NOVA بس. إشعارات النظام الحقيقية محتاجة خدمة Push، ومش متاحة لصفحة على GitHub Pages.', 'These notifications are inside NOVA only. Real system notifications need a push service, which a GitHub Pages page cannot use.')),
      (body) => {
        body.querySelectorAll('[data-nvsw^="n_"]').forEach(el => el.addEventListener('click', () => {
          const k = el.dataset.nvsw.slice(2);
          S().notif[k] = S().notif[k] === false;
          el.classList.toggle('is-on', S().notif[k] !== false);
          save();
        }));
      }),

    sounds: () => openPage(T('الأصوات', 'Sounds'),
      list('<div class="row"><div class="row__label">' + T('أصوات النظام', 'System sounds') + '</div>' + sw(S().sounds !== false, 'sounds') + '</div>') +
      note(T('بيتحكم في نغمة الأصوات جوه NOVA.', 'Controls the sound feedback inside NOVA.')),
      (body) => {
        body.querySelector('[data-nvsw="sounds"]').addEventListener('click', e => {
          S().sounds = S().sounds === false;
          e.currentTarget.classList.toggle('is-on', S().sounds !== false);
          save();
        });
      }),

    wallpaper: () => openPage(T('الخلفية', 'Wallpaper'),
      '<div class="listhead">' + T('اختار خلفية', 'Choose a wallpaper') + '</div>' +
      list(['Aurora','Sunset','Graphite','Lagoon','Sand','Midnight','Nova'].map((w, i) =>
        '<div class="row row--tap" data-nvwp="' + (i + 1) + '"><div class="row__label">' + w + '</div><div class="row__val">' + ((+S().wallpaper || 1) === i + 1 ? '✓' : '') + '</div></div>').join('')),
      (body) => {
        body.querySelectorAll('[data-nvwp]').forEach(r => r.addEventListener('click', () => {
          S().wallpaper = +r.dataset.nvwp; save(); apply();
          body.querySelectorAll('[data-nvwp] .row__val').forEach(v => v.textContent = '');
          r.querySelector('.row__val').textContent = '✓';
          OS.toast(T('اتغيرت الخلفية', 'Wallpaper changed'));
        }));
      }),

    about: () => openPage(T('حول الجهاز', 'About'),
      list(row(T('الاسم', 'Name'), 'NOVA') +
        row(T('الإصدار', 'Version'), (document.title || '').replace(/^NOVA\s*/, '') || '27') +
        row(T('الجهاز', 'Device'), 'NOVA (Web)') +
        row(T('الشاشة', 'Screen'), window.innerWidth + ' × ' + window.innerHeight) +
        row(T('اللغة', 'Language'), T('العربية', 'English')) +
        row(T('المتصفح', 'Browser'), (navigator.userAgent.match(/(Chrome|Safari|Firefox|Edg)\/[\d.]+/) || ['—'])[0])) +
      note(T('البطارية والشبكة والطقس والخرايط بيانات حقيقية.', 'Battery, network, weather and maps are real data.'))),

    storage: () => {
      const items = Object.keys(localStorage).map(k => {
        const v = localStorage.getItem(k) || '';
        return { k, bytes: (k.length + v.length) * 2 };
      }).sort((a, b) => b.bytes - a.bytes);
      const total = items.reduce((n, i) => n + i.bytes, 0);
      openPage(T('التخزين', 'Storage'),
        list(row(T('المستخدم', 'Used'), (total / 1024).toFixed(1) + ' KB')) +
        '<div class="listhead">' + T('مفاتيح محفوظة', 'Saved keys') + '</div>' +
        list(items.slice(0, 12).map(i => row('<span style="font-size:13px">' + esc(i.k) + '</span>', (i.bytes / 1024).toFixed(1) + ' KB')).join('')) +
        note(T('ده كل اللي NOVA محفوظ في المتصفح دلوقتي.', 'This is everything NOVA has stored in the browser right now.')));
    },

    reset: () => openPage(T('مسح بيانات البروتوتايب', 'Reset prototype data'),
      list(row(T('المسح', 'Reset'), '')) +
      note(T('هيتشال كل حاجة محفوظة ويرجع الجهاز جديد.', 'Everything saved will be removed and the device starts fresh.')) +
      '<div style="padding:12px"><button id="nvResetGo" style="width:100%;padding:13px;border-radius:12px;background:#ff453a;color:#fff;font-weight:600">' + T('امسح كل حاجة', 'Erase everything') + '</button></div>',
      (body) => {
        body.querySelector('#nvResetGo').addEventListener('click', () => {
          if(OS.novaAlert){
            OS.novaAlert({ title: T('مسح البيانات', 'Erase data'),
              msg: T('هيتشال كل حاجة محفوظة على الجهاز ده. مفيش رجوع.', 'Everything saved on this device will be removed. It cannot be undone.'),
              actions: [{ label: T('إلغاء', 'Cancel') }, { label: T('امسح', 'Erase'), danger: true, run: () => { try{ localStorage.clear(); }catch(e){} location.reload(); } }] });
          }
        });
      })
  };

  document.addEventListener('click', e => {
    const r = e.target && e.target.closest ? e.target.closest('#appview .row[data-open]') : null;
    if(!r) return;
    const key = r.dataset.open;
    if(!PAGES[key]) return;
    e.stopPropagation();
    e.preventDefault();
    try{ PAGES[key](); }catch(err){}
  }, true);

  document.addEventListener('click', e => {
    const b = e.target && e.target.closest ? e.target.closest('.navbar__btn') : null;
    if(!b || !b.dataset.nvBack) return;
    b.dataset.nvBack = '';
    try{ OS.openApp('settings', null); }catch(err){}
  }, true);
})();

/* ============ 8h. NOVA Search: real search inside the app, links open in Safari ============ */
(function novaSearch(){
  const T = (ar, en) => { try{ return OS.v6.lang() === 'en' ? en : ar; } catch(e){ return ar; } };
  const MAG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.4 15.4L21 21"/></svg>';
  const esc = t => String(t == null ? '' : t).replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const strip = h => String(h || '').replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim();

  function openExternal(url){
    try{ window.open(url, '_blank', 'noopener'); }catch(e){}
    try{ OS.toast(T('اتفتح في تاب جديد', 'Opened in a new tab')); }catch(e){}
  }

  async function search(q){
    const lang = (function(){ try{ return OS.v6.lang() === 'en' ? 'en' : 'ar'; }catch(e){ return 'en'; } })();
    const out = { q, results: [], answer: null, error: null };
    try{
      const ddg = await fetch('https://api.duckduckgo.com/?q=' + encodeURIComponent(q) + '&format=json&no_html=1&skip_disambig=1');
      if(ddg.ok){
        const j = await ddg.json();
        if(j.AbstractText){
          out.answer = { text: j.AbstractText, url: j.AbstractURL || '', source: j.AbstractSource || 'DuckDuckGo' };
        }
        (j.RelatedTopics || []).slice(0, 4).forEach(t => {
          if(t.Text && t.FirstURL) out.results.push({ title: t.Text.split(' - ')[0].slice(0, 90), snippet: t.Text.slice(0, 160), url: t.FirstURL, source: 'DuckDuckGo' });
        });
      }
    }catch(e){}
    try{
      const w = await fetch('https://' + lang + '.wikipedia.org/w/api.php?action=query&list=search&srsearch=' +
        encodeURIComponent(q) + '&format=json&origin=*&srlimit=6');
      if(w.ok){
        const j = await w.json();
        ((j.query && j.query.search) || []).forEach(r => {
          out.results.push({
            title: r.title,
            snippet: strip(r.snippet).slice(0, 170),
            url: 'https://' + lang + '.wikipedia.org/wiki/' + encodeURIComponent(r.title.replace(/ /g, '_')),
            source: 'Wikipedia'
          });
        });
      }
    }catch(e){ out.error = 'wiki'; }
    return out;
  }

  IMPL.novaSearch = function(host){
    host.innerHTML = '<div class="app"><div class="navbar navbar--big"><div class="navbar__top">' +
      '<div class="navbar__btn"></div><div class="navbar__btn navbar__btn--right"></div></div><h1>NOVA Search</h1></div>' +
      '<div class="app__body" style="background:var(--bg2)">' +
        '<div style="padding:12px 14px 4px"><div style="display:flex;gap:8px;align-items:center;background:var(--card);border-radius:14px;padding:10px 12px">' +
          '<span style="width:18px;height:18px;opacity:.5;flex:0 0 auto">' + MAG + '</span>' +
          '<input id="nvq" placeholder="' + T('ابحث في الويب', 'Search the web') + '" autocomplete="off" style="flex:1;border:0;background:transparent;color:var(--ink);font-size:15px">' +
          '<button id="nvgo" style="color:#0a84ff;font-weight:600;font-size:14px">' + T('ابحث', 'Go') + '</button>' +
        '</div></div>' +
        '<div id="nvOut" style="padding:8px 14px 24px"></div>' +
      '</div></div>';

    const q = host.querySelector('#nvq'), go = host.querySelector('#nvgo'), out = host.querySelector('#nvOut');

    const hint = () => {
      out.innerHTML = '<div style="margin-top:26px;text-align:center;opacity:.6;font-size:13px;line-height:1.7">' +
        T('اكتب أي حاجة فوق. النتايج بتظهر هنا، وأي لينك بيفتح في تاب جديد.', 'Type anything above. Results show up here, and any link opens in a new tab.') + '</div>' +
        '<div style="display:flex;gap:8px;margin-top:18px;flex-wrap:wrap;justify-content:center">' +
          ['القاهرة', 'NOVA', 'أخبار التكنولوجيا'].map(t => '<button data-q="' + t + '" style="padding:8px 12px;border-radius:20px;background:var(--fill);font-size:13px">' + t + '</button>').join('') +
        '</div>';
      out.querySelectorAll('[data-q]').forEach(b => b.addEventListener('click', () => { q.value = b.dataset.q; run(); }));
    };

    const render = (res) => {
      let html = '';
      if(res.answer){
        html += '<div class="list" style="margin-bottom:12px"><div class="row" style="display:block;padding:12px">' +
          '<div style="font-size:12px;opacity:.6;margin-bottom:4px">' + esc(res.answer.source) + '</div>' +
          '<div style="font-size:14.5px;line-height:1.55">' + esc(res.answer.text) + '</div></div></div>';
      }
      if(res.results.length){
        html += '<div class="listhead">' + T('نتايج', 'Results') + ' · ' + res.results.length + '</div><div class="list">' +
          res.results.map((r, i) => '<div class="row row--tap" data-i="' + i + '" style="display:block;padding:12px">' +
            '<div style="font-size:15px;font-weight:600;color:#0a84ff">' + esc(r.title) + '</div>' +
            '<div style="font-size:12.5px;opacity:.72;line-height:1.5;margin-top:3px">' + esc(r.snippet) + '</div>' +
            '<div style="font-size:11px;opacity:.45;margin-top:4px">' + esc(r.source) + '</div></div>').join('') + '</div>';
      } else if(!res.answer){
        html += '<div style="margin-top:20px;text-align:center;opacity:.6;font-size:13px">' + T('مفيش نتايج للبحث ده.', 'No results for that search.') + '</div>';
      }
      html += '<div style="padding:16px 0 8px"><button id="nvGoogle" style="width:100%;padding:13px;border-radius:12px;background:var(--card);font-weight:600;font-size:14.5px">' +
        T('افتح في جوجل', 'Open in Google') + '</button></div>';
      out.innerHTML = html;
      out.querySelectorAll('[data-i]').forEach(el => el.addEventListener('click', () => {
        const r = res.results[+el.dataset.i];
        if(r) openExternal(r.url);
      }));
      const g = out.querySelector('#nvGoogle');
      if(g) g.addEventListener('click', () => openExternal('https://www.google.com/search?q=' + encodeURIComponent(res.q)));
    };

    const run = async () => {
      const term = (q.value || '').trim();
      if(!term) return;
      out.innerHTML = '<div style="margin-top:26px;text-align:center;opacity:.6;font-size:13px">' + T('بيدوّر…', 'Searching…') + '</div>';
      const res = await search(term);
      render(res);
    };

    go.addEventListener('click', run);
    q.addEventListener('keydown', e => { if(e.key === 'Enter'){ e.preventDefault(); run(); } });
    hint();
  };
(function(){
'use strict';
const OS = window.OS, NOVA = window.NOVA, IMPL = window.IMPL, esc = window.escapeHTML, el = window.el;
const $ = id => document.getElementById(id);
const MEMO_KEY = 'nova.v6.memos';
const BUILD = (() => { try{ return (document.title || '').replace(/^NOVA\s*/, '').trim() || '27'; }catch(e){ return '27'; } })();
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
    const v = h.textContent.trim();
    if(/^NOVA/.test(v) && v !== 'NOVA ' + BUILD) h.textContent = 'NOVA ' + BUILD;
  });
  document.querySelectorAll('[data-v4cc="nova"] span').forEach(sp => {
    const cur = sp.textContent.trim();
    if(/^NOVA/.test(cur) && cur !== 'NOVA ' + BUILD) sp.textContent = 'NOVA ' + BUILD;
  });
  document.querySelectorAll('.home__hint').forEach(h => {
    const txt = h.textContent;
    if(txt.indexOf('NOVA ' + BUILD) < 0 && txt.trim()) h.textContent = txt.trim().replace(/ · NOVA 27(\.\d+)?$/, '') + ' · NOVA ' + BUILD;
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

/* ============ 2e. closing the last app + language ============ */
(function closingFix(){
  const origToast = OS.toast;
  const EMPTY = /^\u0645\u0641\u064a\u0634 \u062a\u0637\u0628\u064a\u0642\u0627\u062a \u0645\u0641\u062a\u0648\u062d\u0629/; /* مفيش تطبيقات مفتوحة */
  OS.toast = function(msg){
    if(EMPTY.test(String(msg || ''))){
      const sw = document.getElementById('switcher') || document.querySelector('.switcher');
      if(sw) sw.classList.remove('is-open');
      if(document.body.classList.contains('in-app') && OS.closeApp) OS.closeApp();
      return;
    }
    return origToast.apply(this, arguments);
  };
})();

/* ============ 2f. the switcher's X closes the app itself ============ */
(function killCloses(){
  let CUR = null;
  const oa = OS.openApp, oc = OS.closeApp;
  if(oa) OS.openApp = function(id){ CUR = id; return oa.apply(this, arguments); };
  if(oc) OS.closeApp = function(){ CUR = null; return oc.apply(this, arguments); };
  document.addEventListener('click', e => {
    const k = e.target && e.target.closest ? e.target.closest('[data-kill]') : null;
    if(!k) return;
    const id = k.dataset.kill;
    if(id && CUR === id && OS.closeApp) setTimeout(() => { try{ OS.closeApp(); }catch(err){} }, 40);
  }, true);
  OS.v6 = OS.v6 || {};
  OS.v6.currentApp = () => CUR;
})();

(function language(){
  const KEY = 'nova.v6.lang';
  let LANG = OS.lsGet(KEY, 'ar') === 'en' ? 'en' : 'ar';
  const C2F = {
    'مفيش صور لسه': 'لا توجد صور بعد',
    'صوّر حاجة من الكاميرا': 'التقط صورة بالكاميرا',
    'مفيش تذكيرات': 'لا توجد تذكيرات',
    'بيتشحن': 'جارٍ الشحن',
    'بيتشحن · بيانات حقيقية': 'جارٍ الشحن · بيانات حقيقية',
    'اسحب يمين وشمال للصفحات · نزّل تطبيقات من Nova Store': 'اسحب يميناً ويساراً بين الصفحات · نزّل تطبيقات من Nova Store',
    'اسحب لفوق للفتح': 'اسحب للأعلى للفتح',
    'امسح الكل': 'مسح الكل',
    'مفيش إشعارات.': 'لا توجد إشعارات.',
    'أي حاجة بتحصل في NOVA بتظهر هنا.': 'كل ما يحدث في NOVA يظهر هنا.',
    'اكتب اسم تطبيق · أو اسحب لتحت في أي وقت': 'اكتب اسم تطبيق · أو اسحب للأسفل في أي وقت',
    'مفيش': 'لا يوجد',
    'مسح بيانات البروتوتايب': 'مسح بيانات النموذج',
    'اللي جديد في 4.0': 'الجديد في 4.0',
    '- بلور حقيقي في Control Center · - بيانات حقيقية: بطارية، طقس، خرايط': '- تمويه حقيقي في مركز التحكم · - بيانات حقيقية: البطارية والطقس والخرائط',
    'البطارية والشبكة والطقس والخرايط بيانات حقيقية': 'البطارية والشبكة والطقس والخرائط بيانات حقيقية',
    '7.1 نزل · حذف التطبيقات بضغطة مطوّلة، تطبيق التليفون كامل، واختيار اللغة عربي فصحى أو إنجليزي.': '7.1 متاح · حذف التطبيقات بضغطة مطوّلة، تطبيق التليفون كامل، واختيار اللغة عربية فصحى أو إنجليزية.',
    'حول الجهاز': 'حول الجهاز',
    'رمز القفل': 'رمز القفل'
  };
  const PAIRS = [
    ['لا توجد صور بعد', 'No photos yet'],
    ['التقط صورة بالكاميرا', 'Take a photo with the camera'],
    ['لا توجد تذكيرات', 'No reminders'],
    ['جارٍ الشحن', 'Charging'],
    ['جارٍ الشحن · بيانات حقيقية', 'Charging · real data'],
    ['اسحب يميناً ويساراً بين الصفحات · نزّل تطبيقات من Nova Store', 'Swipe left and right for pages · Get apps from Nova Store'],
    ['اسحب للأعلى للفتح', 'Swipe up to open'],
    ['مسح الكل', 'Clear all'],
    ['لا توجد إشعارات.', 'No notifications.'],
    ['كل ما يحدث في NOVA يظهر هنا.', 'Anything that happens in NOVA appears here.'],
    ['اكتب اسم تطبيق · أو اسحب للأسفل في أي وقت', 'Type an app name · or swipe down anytime'],
    ['لا يوجد', 'None'],
    ['مسح بيانات النموذج', 'Reset prototype data'],
    ['الجديد في 4.0', "What's new in 4.0"],
    ['تم', 'Done'],
    ['إلغاء', 'Cancel'],
    ['الإشعارات', 'Notifications'],
    ['الأصوات', 'Sounds'],
    ['السطوع', 'Brightness'],
    ['الخلفية', 'Wallpaper'],
    ['الخلفية من صورك', 'Wallpaper from your photos'],
    ['صوري', 'My photos'],
    ['حول الجهاز', 'About'],
    ['التخزين', 'Storage'],
    ['البطارية والشبكة والطقس والخرائط بيانات حقيقية', 'Battery, network, weather and maps are real data'],
    ['رمز القفل', 'Passcode'],
    ['مقفول', 'Off'],
    ['ساعة 24', '24-hour time'],
    ['عدم الإزعاج', 'Do Not Disturb'],
    ['معلومات النظام', 'System information'],
    ['القاهرة', 'Cairo'],
    ['غيوم متفرقة', 'Partly cloudy'],
    ['أعلى 19°', 'H 19°'],
    ['أقل 12°', 'L 12°'],
    ['شبكة البيت', 'Home network'],
    ['الآن', 'Now'],
    ['يوسف زيادة', 'Youssef Zyada'],
    ['أفكار NOVA', 'NOVA ideas'],
    ['الصور', 'Photos'],
    ['أدوات', 'Tools'],
    ['التقويم', 'Calendar'],
    ['الطقس', 'Weather'],
    ['الخرايط', 'Maps'],
    ['الكاميرا', 'Camera'],
    ['البريد', 'Mail'],
    ['الملفات', 'Files'],
    ['الأسهم', 'Stocks'],
    ['الكتب', 'Books'],
    ['الصحة', 'Health'],
    ['المحفظة', 'Wallet'],
    ['التذكيرات', 'Reminders'],
    ['الساعة', 'Clock'],
    ['الحاسبة', 'Calculator'],
    ['ملاحظات', 'Notes'],
    ['الإعدادات', 'Settings'],
    ['الرسايل', 'Messages'],
    ['الموسيقى', 'Music'],
    ['سفاري', 'Safari'],
    ['التليفون', 'Phone']
  ];
  PAIRS.push(
    ['أمس', 'Yesterday'],
    ['ابدأ', 'Start'],
    ['تصفير', 'Reset'],
    ['مسح', 'Clear'],
    ['ابحث', 'Search'],
    ['اليوم', 'Today'],
    ['مكتملة', 'Completed'],
    ['المجلدات', 'Folders'],
    ['مختارة', 'Selected'],
    ['تحميل', 'Download'],
    ['الأخبار', 'News'],
    ['النرد', 'Dice'],
    ['كشاف', 'Flashlight'],
    ['الرسايل', 'Messages'],
    ['قائمة الشغل', 'Work list'],
    ['فكرة سريعة', 'Quick idea'],
    ['مطلوبان', 'Two due'],
    ['منذ ساعة', '1 hour ago'],
    ['أحمد', 'Ahmed'],
    ['بعد ١٠', 'After 10'],
    ['جيد. انشرها.', 'Good. Ship it.'],
    ['مفتوحة الآن', 'Open now'],
    ['واتساب ويب', 'WhatsApp Web'],
    ['الموسوعة الحرة', 'Free encyclopedia'],
    ['كود ومشاريع', 'Code and projects'],
    ['الطرق والاتجاهات', 'Routes and directions'],
    ['فيديوهات قصيرة', 'Short videos'],
    ['تطبيقات ويب حقيقية', 'Real web apps'],
    ['فيديو وموسيقى', 'Video and music'],
    ['ملفات ومجلدات النظام', 'System files and folders'],
    ['ارمِ نرداً عشوائياً', 'Roll a random die'],
    ['ارسم بإصبعك', 'Draw with your finger'],
    ['شاشة بيضاء', 'White screen'],
    ['2 عنصر', '2 items'],
    ['1 عنصر', '1 item'],
    ['0 عنصر', '0 items'],
    ['افتح Reminders', 'Open Reminders'],
    ['أعلى 19° · أقل 12°', 'H 19° · L 12°'],
    ['15° غيوم متفرقة · القاهرة', '15° Partly cloudy · Cairo'],
    ['راجع بلور الـ Control Center', 'Check the Control Center blur'],
    ['التقط لقطة للنسخة الثالثة على 375×667', 'Screenshot v3 at 375×667'],
    ['انشر على GitHub Pages', 'Publish to GitHub Pages'],
    ['سيصل الطلب بين الرابعة والسابعة مساءً اليوم.', 'The order arrives between 4 and 7 PM today.'],
    ['الخرائط', 'Maps']
  );
  const C2F_EXTRA = {
    'فاتحها دلوقتي': 'مفتوحة الآن',
    'دلوقتي': 'الآن',
    'تمام كده. انشرها.': 'جيد. انشرها.',
    'الطلب هيوصل بين ٤ و٧ المغرب النهاردة.': 'سيصل الطلب بين الرابعة والسابعة مساءً اليوم.',
    'من 1 ساعة': 'منذ ساعة',
    '2 مطلوبين': 'مطلوبان',
    'صوّر النسخة التالتة على 375×667': 'التقط لقطة للنسخة الثالثة على 375×667',
    'ترمي نرد عشوائي': 'ارمِ نرداً عشوائياً',
    'ترسم بإصبعك': 'ارسم بإصبعك',
    'شاشة بيضا': 'شاشة بيضاء',
    'الخرايط': 'الخرائط',
    'مفيش تطبيقات محذوفة': 'لا توجد تطبيقات محذوفة'
  };
  Object.keys(C2F_EXTRA).forEach(k => { C2F[k] = C2F_EXTRA[k]; });
  PAIRS.push(
    ['على مدار الساعة', 'Hourly'],
    ['٧ أيام', '7 days'],
    ['اليوم', 'Today'],
    ['الثلاثاء', 'Tue'], ['الأربعاء', 'Wed'], ['الخميس', 'Thu'],
    ['الجمعة', 'Fri'], ['السبت', 'Sat'], ['الأحد', 'Sun'], ['الاثنين', 'Mon'],
    ['الشروق', 'Sunrise'], ['الغروب', 'Sunset'],
    ['الإحساس', 'Feels like'], ['الريح', 'Wind'], ['كم/س', 'km/h'], ['شمال غرب', 'Northwest'],
    ['جودة الهواء', 'Air quality'],
    ['بيانات حقيقية من Open-Meteo · تحدّثت الآن', 'Real data from Open-Meteo · updated just now'],
    ['مصر', 'Egypt'],
    ['اقرأ ١٥ دقيقة اليوم', 'Read 15 minutes today'],
    ['مكتبتك', 'Your library'], ['قيد القراءة', 'Reading now'],
    ['الطريق إلى الشمس', 'The Road to the Sun'],
    ['حكايات من الشارع', 'Stories from the Street'],
    ['صندوق ألوان', 'A Box of Colours'],
    ['حركة', 'Move'], ['تمرين', 'Exercise'], ['وقوف', 'Stand'], ['خطوات', 'Steps'],
    ['هدف 10,000', 'Goal 10,000'], ['النبض', 'Heart rate'],
    ['آخر قياس ٩:١٢', 'Last measured 9:12'],
    ['الخطوات · ٧ أيام', 'Steps · 7 days'],
    ['متوسط 6,910', 'Average 6,910'],
    ['النوم · آخر ليلة', 'Sleep · last night'],
    ['المحفظة', 'Wallet'], ['آخر العمليات', 'Recent transactions'],
    ['مسح', 'Clear'],
    ['اكتب help تشوف الأوامر. كل حاجة هنا حقيقية: الملفات بتتحفظ في الجهاز.', 'Type help to see the commands. Everything here is real: files are saved on the device.'],
    ['تم تثبيت YouTube · ستجده في الصفحة الثانية.', 'YouTube installed · find it on the second page.'],
    ['تم تثبيت Wikipedia · ستجده في الصفحة الثانية.', 'Wikipedia installed · find it on the second page.'],
    ['برج القاهرة', 'Cairo Tower'], ['خان الخليلي', 'Khan el-Khalili'],
    ['الحسين · سوق قديم', 'Al-Hussein · old market'],
    ['المتحف المصري', 'The Egyptian Museum'],
    ['التحرير · ميدان التحرير', 'Tahrir · Tahrir Square'],
    ['كورنيش النيل', 'Nile Corniche'], ['جاردن سيتي', 'Garden City'],
    ['سيتي ستارز', 'City Stars'], ['مدينة نصر · مول', 'Nasr City · mall'],
    ['مطار القاهرة', 'Cairo Airport'], ['المطار · مبنى 3', 'Airport · Terminal 3'],
    ['المتصفح رفض إذن الموقع', 'The browser denied location permission'],
    ['ممتاز', 'Excellent'], ['جيد', 'Good'], ['سيئ', 'Poor'],
    ['صافي', 'Clear'], ['غائم', 'Cloudy'], ['شبورة', 'Mist'],
    ['مطر خفيف', 'Light rain'], ['مطر', 'Rain'], ['زخات مطر', 'Showers'],
    ['رعد', 'Thunder'], ['تلج خفيف', 'Light snow']
  );
  const C2F_EXTRA2 = {
    'النهاردة': 'اليوم',
    'جودة الهوا': 'جودة الهواء',
    'اتحدّثت الآن': 'تحدّثت الآن',
    'بتقراها': 'قيد القراءة',
    'اتسطّب': 'تم التثبيت',
    'هتلاقيه': 'ستجده',
    'الصفحة التانية': 'الصفحة الثانية',
    'دلوقتي': 'الآن'
  };
  Object.keys(C2F_EXTRA2).forEach(k => { C2F[k] = C2F_EXTRA2[k]; });

  PAIRS.push(
    ['مفضلة', 'Favorites'],
    ['المفضلة دي مواقع حقيقية. أي واحدة بتفتح في تاب جديد في المتصفح، وتسجيل الدخول بيحصل هناك بأمان.',
     'These favorites are real sites. Each one opens in a new browser tab, and signing in happens there securely.'],
    ['المواقع زي Google وYouTube مش بتسمح إنها تتفتح جوه صفحة تانية، فهتفتح في تاب جديد والمتصفح هو اللي بيسألك على تسجيل الدخول. لو مفتحتش لوحدها، اضغط الزر.',
     'Sites like Google and YouTube do not allow opening inside another page, so they open in a new tab and the browser asks you to sign in there. If it did not open on its own, press the button.'],
    ['دوس على الزر لو مفتحش لوحده', 'Press the button if it did not open on its own'],
    ['افتح موقع أو اكتب بحث', 'Open a site or search'],
    ['لو مفتحتش لوحدها، اضغط الزر', 'If it did not open on its own, press the button']
  );
  PAIRS.push(
    ['بيانات حقيقية من Open-Meteo · اتحدّثت الآن', 'Real data from Open-Meteo · updated just now'],
    ['التالي', 'Next'], ['نفس التوقيت', 'Same time'],
    ['لندن', 'London'], ['نيويورك', 'New York'], ['طوكيو', 'Tokyo'], ['دبي', 'Dubai'],
    ['ساعة إيقاف', 'Stopwatch'], ['المؤقت', 'Timer'],
    ['ديسمبر 2026', 'December 2026'], ['الاثنين، ١٤ ديسمبر', 'Monday, December 14'],
    ['١٣ ديسمبر', 'December 13'], ['١٢ ديسمبر', 'December 12'],
    ['الشاشة الرئيسية', 'Home Screen'], ['الملفات على الجهاز', 'Files on this device'], ['المستخدم', 'User'],
    ['تبديل', 'Flip'], ['مفيش كاميرا', 'No camera'],
    ['الجهاز ده مش لاقي كاميرا متاحة.', 'This device has no camera available.'],
    ['جرّب تاني', 'Try again'], ['مفيش تسجيلات لسه', 'No recordings yet'],
    ['دوس الميكروفون واتكلم', 'Tap the microphone and talk'],
    ['سجّل أول مذكرة صوتية من الزر فوق.', 'Record your first voice memo with the button above.'],
    ['من غير إذن الميكروفون مفيش تسجيل', 'No recording without microphone permission'],
    ['محوّل', 'Converter'], ['طول', 'Length'], ['وزن', 'Weight'], ['حرارة', 'Temperature'], ['بيانات', 'Data'],
    ['كم', 'km'], ['سم', 'cm'], ['ميل', 'mi'], ['قدم', 'ft'], ['بوصة', 'in'],
    ['1 م = 0.001 كم', '1 m = 0.001 km'],
    ['أسعار الكريبتو حقيقية من CoinGecko', 'Crypto prices are real, from CoinGecko'],
    ['الأسهم دي بيانات توضيحية جوه البروتوتايب، مش أسعار حقيقية.',
     'These stocks are demo data inside the prototype, not real prices.'],
    ['أضف', 'Add'], ['اتمسح الملف', 'File deleted'], ['اكتب حاجة الأول', 'Type something first'],
    ['المفاتيح', 'Keypad'], ['الأخيرة', 'Recents'], ['جهات الاتصال', 'Contacts'], ['المفضلة', 'Favorites'],
    ['مسح رقم', 'Clear number'], ['إضافة جهة اتصال', 'Add contact'],
    ['اللغة', 'Language'], ['العربية', 'Arabic'],
    ['التطبيقات المحذوفة', 'Deleted apps'], ['لا توجد تطبيقات محذوفة', 'No deleted apps'],
    ['اختر صورة من صورك', 'Choose a photo'], ['تمام', 'OK'],
    ['ارمي', 'Roll'], ['الشاشة دي بتبقى بيضا عشان تنوّر المكان.', 'This screen turns white to light up the place.'],
    ['دوس في أي حاجة ترجع', 'Tap anywhere to go back'],
    ['أي صورة تصوّرها بالكاميرا أو تختارها من معرضك هتظهر هنا.',
     'Any photo you take with the camera or pick from your library shows up here.'],
    ['افتح الكاميرا', 'Open camera'],
    ['الصورة بتتحفظ على الجهاز ده بس، وبتفضل بعد ما تقفل الصفحة.',
     'The photo is saved on this device only, and stays after you close the page.'],
    ['اكتب تذكيراً فوق واضغط أضف، وسيبقى محفوظاً.',
     'Type a reminder above and press Add, and it stays saved.'],
    ['+0.31% خلال ٢٤ ساعة', '+0.31% in 24 hours']
  );
  /* ---- 24-hour time: the switch flipped a flag nothing read. paintClock always drew
     24-hour text, so the toggle looked dead. Format every clock from the setting now. ---- */
  (function clock24(){
    const st = () => { try{ return !!(window.V4 && window.V4.settings && window.V4.settings.clock24); } catch(e){ return true; } };
    const pad2 = n => String(n).padStart(2, '0');
    const isEn = () => { try{ return !!(OS.v6 && OS.v6.lang && OS.v6.lang() === 'en'); } catch(e){ return false; } };
    const fmt = (h, m) => {
      if(st()) return pad2(h) + ':' + pad2(m);
      const h12 = (h % 12) || 12;
      return h12 + ':' + pad2(m) + ' ' + (isEn() ? (h < 12 ? 'AM' : 'PM') : (h < 12 ? 'ص' : 'م'));
    };
    OS.fmtClock = fmt;
    const orig = OS.paintClock;
    if(typeof orig === 'function'){
      OS.paintClock = function(){
        const r = orig.apply(this, arguments);
        try{
          const d = OS.now();
          const t = fmt(d.getHours(), d.getMinutes());
          ['sbTime', 'lockTime', 'ncTime'].forEach(id => {
            const el = document.getElementById(id);
            if(el && el.textContent !== t) el.textContent = t;
          });
        }catch(e){}
        return r;
      };
    }
    function convert(){
      const on = st();
      const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, null);
      let n, guard = 0;
      while((n = w.nextNode()) && guard++ < 8000){
        const t = n.nodeValue, s2 = t.trim();
        const m = s2.match(/^(\d{1,2}):(\d{2})(?:\s?(AM|PM|ص|م))?$/);
        if(!m) continue;
        const h = +m[1];
        if(h > 23) continue;
        if(!on){
          if(m[3]){
            let h24 = h % 12;
            if(m[3] === 'PM' || m[3] === 'م') h24 += 12;
            const want12 = fmt(h24, +m[2]);
            if(s2 !== want12) n.nodeValue = t.replace(s2, want12);
            continue;
          }
          const want = fmt(h, +m[2]);
          if(s2 !== want) n.nodeValue = t.replace(s2, want);
        } else if(m[3]){
          let h24 = h % 12;
          if(m[3] === 'PM' || m[3] === 'م') h24 += 12;
          const want = fmt(h24, +m[2]);
          if(s2 !== want) n.nodeValue = t.replace(s2, want);
        }
      }
    }
    let tmr = null;
    const schedule = () => { if(tmr) return; tmr = setTimeout(() => { tmr = null; try{ convert(); }catch(e){} }, 90); };
    new MutationObserver(schedule).observe(document.body, {childList: true, subtree: true, characterData: true});
    document.addEventListener('click', e => {
      const sw = e.target && e.target.closest ? e.target.closest('[data-v4sw="clock24"]') : null;
      if(!sw) return;
      setTimeout(() => { try{ if(OS.paintClock) OS.paintClock(); convert(); }catch(e){} }, 60);
    }, true);
    setTimeout(schedule, 400);
  })();

  /* ---- Clock: the offset label was computed from clock strings without handling the
     midnight wrap, so Tokyo showed -17 h instead of +7 h and Dubai -22 h instead of +2 h.
     Recompute it from the rendered times and only touch the label when the number changed. ---- */
  (function clockOffsets(){
    const orig = IMPL.clock;
    if(typeof orig !== 'function') return;
    IMPL.clock = function(host, app){
      const r = orig.call(this, host, app);
      try{
        const list = host.querySelector('#clkList');
        const big = host.querySelector('#clkBig');
        if(!list || !big) return r;
        const parse = s => { const m = String(s || '').match(/(\d{1,2}):(\d{2})/); return m ? (+m[1]) * 60 + (+m[2]) : null; };
        const fix = () => {
          const here = parse(big.textContent);
          if(here === null) return;
          list.querySelectorAll('.clock__row').forEach(row => {
            const span = row.querySelector('span'), i = row.querySelector('i');
            if(!span || !i) return;
            const there = parse(i.textContent);
            if(there === null) return;
            let diff = Math.round((there - here) / 60);
            if(diff > 12) diff -= 24;
            if(diff < -12) diff += 24;
            if(row.dataset.off === String(diff)) return;
            row.dataset.off = String(diff);
            span.textContent = diff === 0 ? 'نفس التوقيت' : (diff > 0 ? '+' + diff : diff) + ' س';
          });
        };
        fix();
        const mo = new MutationObserver(() => { try{ fix(); }catch(e){} });
        mo.observe(list, {childList:true, subtree:true});
      }catch(e){}
      return r;
    };
  })();

  PAIRS.push(
    ['ملاحظات على الأيقونات', 'Notes on the icons'],
    ['مراجعة NOVA v3', 'NOVA v3 review'],
    ['مراجعة تصميم الأيقونات · تجربة على 390×844 و 375×667 · نشر النسخة التالتة',
     'Icon design review · tested at 390×844 and 375×667 · publish the third version'],
    ['· مراجعة تصميم الأيقونات · تجربة على 390×844 و 375×667 · نشر النسخة التالتة',
     '· Icon design review · tested at 390×844 and 375×667 · publish the third version'],
    ['جيم', 'Gym'],
    ['مكالمة بكرة', 'Call tomorrow'],
    ['إيصال شراء', 'Purchase receipt'],
    ['شكراً لشرائك.', 'Thank you for your purchase.'],
    ['تحذير: رياح قوية الجمعة', 'Warning: strong winds Friday'],
    ['متوقع رياح شمالية غربية بسرعة ٣٥ كم/س يوم الجمعة من ٢ الظهر لـ ٨ بالليل.',
     'Northwest winds up to 35 km/h expected Friday from 2 PM to 8 PM.'],
    ['شوف أكتر أغاني سمعتها في ٢٠٢٦.', 'See the songs you played most in 2026.'],
    ['يوسف، النسخة التالتة اتنشرت على الرابط بتاعك.', 'Youssef, the third version is live on your link.'],
    ['أضفنا TikTok وGmail وخرايط جوجل لمتجر NOVA.', 'We added TikTok, Gmail and Google Maps to the NOVA store.'],
    ['هلا يوسف،', 'Hi Youssef,'], ['يوسف،', 'Youssef,'],
    ['٣ تطبيقات جديدة', '3 new apps'],
    ['2 جديد', '2 new'], ['2 أحداث', '2 events'],
    ['اقرأ ١٥ دقيقة اليوم', 'Read 15 minutes today'],
    ['٣ كتب في "بتقراها" دلوقتي', '3 books in "Reading now"'],
    ['الغروب', 'Sunset'], ['الشروق', 'Sunrise'], ['رطوبة', 'Humidity'],
    ['ممتاز', 'Good'], ['بيانات حقيقية من Open-Meteo', 'Real data from Open-Meteo']
  );
  PAIRS.push(
    ['- بلور حقيقي في Control Center', '- Real blur in Control Center'],
    ['- أنيميشن spring للتطبيقات', '- Spring animation for apps'],
    ['- بيانات حقيقية: بطارية، طقس، خرايط', '- Real data: battery, weather, maps'],
    ['فكرة سريعة', 'Quick idea'],
    ['لوحة الطقس في شاشة القفل تاخد درجة الحرارة الحقيقية من open-meteo من غير مفتاح.',
     'The lock screen weather tile takes the real temperature from open-meteo with no key.'],
    ['بيانات الصحة هنا توضيحية جوه البروتوتايب. المتصفح مبيوصلش لحساسات الموبايل أو بيانات HealthKit.',
     'Health data here is illustrative inside the prototype. The browser cannot reach the phone sensors or HealthKit data.'],
    ['٧:١٠ ص · ٦س ٣٠د', '7:10 AM · 6h 30m'],
    ['٦س ٣٠د', '6h 30m'],
    ['اللي اتغير:', 'What changed:'],
    ['• بلور حقيقي في Control Center ومركز الإشعارات', '• Real blur in Control Center and Notification Center'],
    ['• أنيميشن spring للتطبيقات', '• Spring animation for apps'],
    ['• طقس حقيقي للقاهرة + خرايط OpenStreetMap', '• Real Cairo weather + OpenStreetMap maps'],
    ['• بطارية وشبكة من المتصفح نفسه', '• Battery and network straight from the browser'],
    ['جرّبها على الموبايل وقولي رأيك.', 'Try it on your phone and tell me what you think.']
  );
  PAIRS.push(
    ['اللي اتضاف في النسخة دي:', 'What this version adds:'],
    ['الإصدار 27', 'Version 27'],
    ['النسخة بقت رقمها 27، زي نسخة الكمبيوتر.', 'The build number is now 27, the same as the desktop build.'],
    ['واجهة مترجمة', 'Translated interface'],
    ['معظم التطبيقات بقت بتتحول للإنجليزي بالكامل من الإعدادات: الطقس، الكتب، الصحة، المحفظة، التيرمنال، الخرايط، الساعة، الكاميرا، التليفون، الملفات، والإعدادات.',
     'Most apps now switch fully to English from Settings: Weather, Books, Health, Wallet, Terminal, Maps, Clock, Camera, Phone, Files and Settings.'],
    ['وضع ليلي', 'Dark mode'],
    ['كل الشاشات بتتقلب مع الوضع الليلي، والخلفية بتخفت زي iOS.',
     'Every screen flips with dark mode, and the wallpaper dims the way iOS does.'],
    ['إصلاحات', 'Fixes'],
    ['حذف الملفات بقى شغال، التذكيرات بتضيف وتعدّل، ومعادلة فروق التوقيت في الساعة اتصلحت.',
     'File deletion works, Reminders add and edit, and the Clock time-offset maths is fixed.'],
    ['27 نزل', '27 is out'],
    ['النسخة بقت 27. واجهة مترجمة، وضع ليلي لكل الشاشات، وإصلاحات في الملفات والتذكيرات والساعة.',
     'The build is now 27. Translated interface, dark mode on every screen, and fixes to Files, Reminders and Clock.']
  );
  /* ---- Calendar: v5 forces the month and weekday labels back to Arabic whenever they are
     not Arabic, so in English mode it fought this translator about eight times a second.
     Render the calendar with that observer suppressed; the labels then stay in the chosen
     language and the page stops repainting in a loop. ---- */
  (function calendarLang(){
    const orig = IMPL.calendar;
    if(typeof orig !== 'function') return;
    const MO = window.MutationObserver;
    IMPL.calendar = function(host, app){
      let r;
      try{
        window.MutationObserver = function(){ return { observe(){}, disconnect(){}, takeRecords(){ return []; } }; };
        r = orig.call(this, host, app);
      } finally {
        window.MutationObserver = MO;
      }
      return r;
    };
  })();

  PAIRS.push(
    ['مفيش أحداث', 'No events'],
    ['يوم فاضي. استمتع.', 'An empty day. Enjoy it.'],
    ['أحداث النهاردة', "Today's events"],
    ['مفيش أحداث النهاردة', 'No events today']
  );
  PAIRS.push(
    ['صندوق وارد تجريبي بيتحرك جوه NOVA. مفيش ربط بحساب بريد حقيقي، عشان كده مفيش إرسال بريد من هنا.',
     'A demo inbox running inside NOVA. There is no real mail account connected, so no mail is sent from here.'],
    ['كل تطبيق هنا بيفتح موقعه الحقيقي في تاب جديد، وتسجيل الدخول بيحصل عند الموقع نفسه.',
     'Every app here opens its real site in a new tab, and signing in happens on the site itself.'],
    ['التطبيقات اللي بتتحمّل هنا بتتسطّب جوه NOVA بس (بيتسجل في المتصفح)، مش على الموبايل.',
     'Apps downloaded here install inside NOVA only (saved in the browser), not on the phone.'],
    ['١٤ ديسمبر', 'December 14'],
    ['اقرأ ١٥ دقيقة النهاردة', 'Read 15 minutes today'],
    ['سارة حسن', 'Sara Hassan'], ['مريم', 'Maryam'],
    ['الزمالك', 'Zamalek'], ['خان الخليلي', 'Khan el-Khalili'], ['المعادي', 'Maadi'], ['وسط البلد', 'Downtown']
  );
  PAIRS.push(
    ['السعر ده حقيقي وجاي من CoinGecko دلوقتي.', 'This price is real and comes from CoinGecko right now.'],
    ['الأسهم دي بيانات توضيحية جوه البروتوتايب، مش أسعار حقيقية.',
     'These stocks are demo data inside the prototype, not real prices.'],
    ['USD', 'USD']
  );
  PAIRS.push(
    ['7.1 متاح · حذف التطبيقات بضغطة مطوّلة، تطبيق التليفون كامل، واختيار اللغة عربية فصحى أو إنجليزية.',
     '7.1 is out · delete apps with a long press, the full Phone app, and Arabic or English.'],
    ['6.0 نزل · تطبيق Voice Memos بيسجّل من الميكروفون، ومحرّر صور بتدوير وقص وفلاتر وتعيين خلفية.',
     '6.0 is out · Voice Memos records from the microphone, and a photo editor with rotate, crop, filters and wallpaper.'],
    ['5.0 نزل · Terminal بيحكم النظام، ملفات حقيقية، وبحث بيلاقي المحتوى. اسحب للصفحة التانية.',
     '5.0 is out · Terminal drives the system, real files, and search that finds content. Swipe to the second page.'],
    ['5.0 نزل · اختار خلفية من صورك من الإعدادات، وبقت آخر صورة على الصفحة التانية.',
     '5.0 is out · pick a wallpaper from your photos in Settings, and the latest photo sits on the second page.']
  );
  PAIRS.push(
    ['27.5 نزل', '27.5 is out'],
    ['27.9 نزل', '27.9 is out'],
    ['الطقس', 'Weather'],
    ['النسخة بقت 27. واجهة مترجمة، وضع ليلي لكل الشاشات، وإصلاحات في الملفات والتذكيرات والساعة.',
     'The build is now 27. Translated interface, dark mode on every screen, and fixes to Files, Reminders and Clock.']
  );
  const en2ar = {};
  PAIRS.forEach(p => { en2ar[p[1]] = p[0]; });
  function map(text){
    const raw = String(text || '');
    const s = raw.trim().replace(/[\u200e\u200f\u061c\u200b\ufeff]/g, '');
    if(!s) return null;
    if(LANG === 'en'){
      const f = C2F[s] || s;
      for(let i = 0; i < PAIRS.length; i++){ if(PAIRS[i][0] === f) return PAIRS[i][1]; }
      if(f !== s){ for(let i = 0; i < PAIRS.length; i++){ if(PAIRS[i][0] === s) return PAIRS[i][1]; } }
      if(f.indexOf('افتح ') === 0) return 'Open ' + f.slice(5).trim();
      let m;
      if((m = f.match(/^النهاردة · (.+)$/))) return 'Today · ' + m[1];
      if((m = f.match(/^أمس · (.+)$/))) return 'Yesterday · ' + m[1];
      if((m = f.match(/^الغروب (.+)$/))) return 'Sunset ' + m[1];
      if((m = f.match(/^الشروق (.+)$/))) return 'Sunrise ' + m[1];
      if((m = f.match(/^رطوبة (.+)$/))) return 'Humidity ' + m[1];
      if((m = f.match(/^ريح (.+)$/))) return 'Wind ' + m[1];
      if((m = f.match(/^ممتاز · (.+)$/))) return 'Good · ' + m[1];
      if((m = f.match(/^(.+) اتسطّب · هتلاقيه في الصفحة التانية\.$/))) return m[1] + ' installed · you will find it on the second page.';
      if((m = f.match(/^([+-]?\d+) س$/))) return m[1] + ' h';
      if((m = f.match(/^(\d+) د$/))) return m[1] + ' min';
      const ar2en = { '٠':'0','١':'1','٢':'2','٣':'3','٤':'4','٥':'5','٦':'6','٧':'7','٨':'8','٩':'9' };
      const digits = t2 => t2.replace(/[٠-٩]/g, c => ar2en[c]);
      if((m = f.match(/^([٠-٩]{1,2}:[٠-٩]{2}) (ص|م)$/))) return digits(m[1]) + (m[2] === 'ص' ? ' AM' : ' PM');
      if((m = f.match(/^([٠-٩]{1,2}:[٠-٩]{2})$/))) return digits(m[1]);
      if((m = f.match(/^([\d.]+) كم$/))) return m[1] + ' km';
      if((m = f.match(/^([\d.]+) م$/))) return m[1] + ' m';
      if((m = f.match(/^([\d.]+) كم\/س$/))) return m[1] + ' km/h';
      if((m = f.match(/^(.+) خلال ٢٤ ساعة$/))) return m[1] + ' in 24 hours';
      if(f.indexOf('· ') === 0){ const inner = map(f.slice(2)); if(inner) return '· ' + inner; }
      if(f.indexOf(' · ') > -1){
        const parts = f.split(' · ');
        const tr = parts.map(x => map(x) || x);
        if(tr.some((x, i) => x !== parts[i])) return tr.join(' · ');
      }
      const months = { 'يناير':'January','فبراير':'February','مارس':'March','أبريل':'April','مايو':'May','يونيو':'June',
        'يوليو':'July','أغسطس':'August','سبتمبر':'September','أكتوبر':'October','نوفمبر':'November','ديسمبر':'December' };
      if((m = f.match(/^(\S+) ([٠-٩]{4})$/)) && months[m[1]]){
        const d2 = m[2].replace(/[٠-٩]/g, c => '٠١٢٣٤٥٦٧٨٩'.indexOf(c));
        return months[m[1]] + ' ' + d2;
      }
      const wd = { 'ح':'S','ن':'M','ث':'T','ر':'W','خ':'T','ج':'F','س':'S' };
      if(wd[f]) return wd[f];
      if(f.length > 18 && f.slice(-18) === ' اتفتح في تاب جديد') return f.slice(0, -18) + ' opened in a new tab';
      return null;
    }
    if(en2ar[s]) return en2ar[s];
    if(C2F[s]) return C2F[s];
    return null;
  }
  function apply(root){
    const host = root || document.body;
    if(!host || !document.createTreeWalker) return;
    const w = document.createTreeWalker(host, NodeFilter.SHOW_TEXT, null);
    let n, guard = 0;
    while((n = w.nextNode()) && guard++ < 4000){
      const t = n.nodeValue;
      const out = map(t);
      if(out && out !== t){
        const lead = (t.match(/^\s*/) || [''])[0];
        const trail = (t.match(/\s*$/) || [''])[0];
        n.nodeValue = lead + out + trail;
        continue;
      }
      if(t.indexOf('\n') > -1){
        let changed = false;
        const lines = t.split('\n').map(line => {
          const o2 = map(line);
          if(o2 && o2 !== line){ changed = true; return line.replace(line.trim(), o2); }
          return line;
        });
        if(changed) n.nodeValue = lines.join('\n');
      }
    }
    if(!host.querySelectorAll) return;
    host.querySelectorAll('[placeholder]').forEach(el => {
      if(!el.hasAttribute('data-ar-ph')) el.setAttribute('data-ar-ph', el.getAttribute('placeholder') || '');
      const ar = el.getAttribute('data-ar-ph');
      const want = LANG === 'en' ? (map(ar) || ar) : ar;
      if(want && el.getAttribute('placeholder') !== want) el.setAttribute('placeholder', want);
    });
  }
  let t = null;
  const schedule = () => { if(t) return; t = setTimeout(() => { t = null; try{ apply(); }catch(e){} }, 120); };
  new MutationObserver(schedule).observe(document.body, {childList:true, subtree:true, characterData:true});

  function setLang(l){
    LANG = (l === 'en') ? 'en' : 'ar';
    OS.lsSet(KEY, LANG);
    try{
      document.documentElement.lang = LANG === 'en' ? 'en' : 'ar';
      document.body.classList.toggle('v6-lang-en', LANG === 'en');
    }catch(e){}
    apply();
    if(OS.closeSheet) OS.closeSheet();
    setTimeout(() => { if(OS.openApp) OS.openApp('settings', null); }, 120);
    origNotifySafe(LANG === 'en' ? 'Language set to English' : 'اللغة: العربية الفصحى');
  }
  function origNotifySafe(m){ try{ const f = OS.toast; if(f) f(m); }catch(e){} }
  function langStyles(){
    if($('v6-lang-style')) return;
    const st = document.createElement('style');
    st.id = 'v6-lang-style';
    st.textContent =
      '.v6-lang-ov{position:fixed;inset:0;z-index:2147483000;background:rgba(0,0,0,.45);display:grid;place-items:center;padding:22px}' +
      '.v6-lang-card{width:100%;max-width:330px;background:#1c1c1e;border-radius:20px;overflow:hidden;color:#fff;box-shadow:0 22px 60px rgba(0,0,0,.5)}' +
      '.v6-lang-title{padding:18px;text-align:center;font-size:16px;font-weight:600;color:#a1a1a8}' +
      '.v6-lang-card button{display:block;width:100%;padding:16px;background:transparent;border:0;border-top:1px solid rgba(255,255,255,.12);color:#0a84ff;font-size:17px;font-family:inherit}' +
      '.v6-lang-card button:active{background:rgba(255,255,255,.07)}' +
      '.v6-lang-x{color:#8e8e93 !important}';
    document.head.appendChild(st);
  }
  function langSheet(){
    langStyles();
    const ov = el('<div class="v6-lang-ov"><div class="v6-lang-card">' +
      '<div class="v6-lang-title">اللغة / Language</div>' +
      '<button data-l="ar">العربية الفصحى</button>' +
      '<button data-l="en">English</button>' +
      '<button class="v6-lang-x" data-l="x">إلغاء / Cancel</button></div></div>');
    ov.addEventListener('click', e => { if(e.target === ov) ov.remove(); });
    document.body.appendChild(ov);
    ov.querySelectorAll('[data-l]').forEach(b => b.addEventListener('click', () => {
      const v = b.dataset.l;
      ov.remove();
      if(v === 'x') return;
      setLang(v);
    }));
  }
  const origSettings2 = IMPL.settings;
  if(origSettings2){
    IMPL.settings = function(host, app){
      origSettings2.call(this, host, app);
      try{
        if(host.querySelector('#v6LangRow')) return;
        const body = host.querySelector('.app__body') || host;
        const block = el('<div class="list" style="margin-top:14px"><div class="listhead">اللغة / Language</div>' +
          '<div class="row row--tap" id="v6LangRow"><div class="row__label">اللغة</div>' +
          '<div class="row__val" id="v6LangVal">' + (LANG === 'en' ? 'English' : 'العربية') + '</div></div></div>');
        body.appendChild(block);
        const row = block.querySelector('#v6LangRow');
        row.addEventListener('click', langSheet);
      }catch(e){}
    };
  }
  OS.v6 = OS.v6 || {};
  OS.v6.lang = () => LANG;
  OS.v6.setLang = setLang;
  try{ document.documentElement.lang = LANG === 'en' ? 'en' : 'ar'; }catch(e){}
  if(LANG !== 'ar') setTimeout(() => { try{ apply(); }catch(e){} }, 400);
})();

/* ============ 2g. the home screen can never come up empty ============ */
(function homeGuard(){
  function visibleFirstPage(){
    const pages = OS.home && Array.isArray(OS.home.pages) ? OS.home.pages : [];
    const first = pages[0] || [];
    let n = 0;
    first.forEach(it => {
      if(it && typeof it === 'object' && it.folder) n++;
      else if(window.appById && window.appById(it)) n++;
    });
    return n;
  }
  function rebuild(){
    const all = (window.ALL_APPS || []).map(a => a.id);
    if(!all.length) return false;
    const dock = (OS.home && Array.isArray(OS.home.dock)) ? OS.home.dock.slice() : ['phone', 'safari', 'messages', 'music'];
    const hide = new Set(OS.v6 && OS.v6.hiddenApps ? OS.v6.hiddenApps() : []);
    const dockSet = new Set(dock);
    const grid = all.filter(id => !dockSet.has(id) && !hide.has(id));
    if(!grid.length) return false;
    const p0 = grid.slice(0, 20);
    const p1 = grid.slice(20);
    OS.home.pages = p1.length ? [p0, p1] : [p0];
    if(!Array.isArray(OS.home.dock) || !OS.home.dock.length) OS.home.dock = dock;
    OS.lsSet('nova.home.v3', OS.home);
    if(OS.renderHome) OS.renderHome();
    return true;
  }
  function check(){
    try{
      if(!OS.home) return;
      if(visibleFirstPage() > 0) return;
      const pages = OS.home.pages;
      const raw = Array.isArray(pages) ? pages.reduce((n, p) => n + (Array.isArray(p) ? p.length : 0), 0) : 0;
      rebuild();
      if(raw === 0 && OS.toast) { /* silent: user just sees the apps */ }
    }catch(e){}
  }
  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => setTimeout(check, 60));
  else setTimeout(check, 60);
  setTimeout(check, 900);
  setTimeout(check, 2000);
  OS.v6 = OS.v6 || {};
  OS.v6.rebuildHome = rebuild;
})();

/* ============ 2h. delete apps ============ */
(function deleteApps(){
  const KEY = 'nova.v6.hidden';
  const hidden = () => { const h = OS.lsGet(KEY, []); return Array.isArray(h) ? h : []; };
  const setHidden = h => OS.lsSet(KEY, h);
  const saveHome = () => OS.lsSet('nova.home.v3', OS.home);
  let swallow = false;
  function styles(){
    if($('v7-alert-style')) return;
    const st = document.createElement('style');
    st.id = 'v7-alert-style';
    st.textContent =
      '.v6-del-ov{position:fixed;inset:0;z-index:2147483000;background:rgba(0,0,0,.42);display:grid;place-items:center;padding:22px}' +
      '.v6-alert{width:272px;background:rgba(44,44,46,.98);border-radius:14px;overflow:hidden;color:#fff;text-align:center;box-shadow:0 18px 50px rgba(0,0,0,.55)}' +
      '.v6-alert__title{padding:18px 16px 4px;font-size:16.5px;font-weight:600}' +
      '.v6-alert__msg{padding:0 16px 16px;font-size:13px;line-height:1.55;color:#b0b0b6}' +
      '.v6-alert__btns{display:flex;border-top:1px solid rgba(255,255,255,.14)}' +
      '.v6-alert__btns button{flex:1;padding:13px 4px;background:transparent;border:0;color:#0a84ff;font-size:16.5px;font-family:inherit}' +
      '.v6-alert__btns button+button{border-left:1px solid rgba(255,255,255,.14)}' +
      '.v6-alert__btns button.red{color:#ff453a;font-weight:600}' +
      '.v6-alert__btns button:active{background:rgba(255,255,255,.08)}' +
      'html,body,body *{-webkit-user-select:none;-moz-user-select:none;user-select:none;-webkit-touch-callout:none}' +
      'input,textarea,select,[contenteditable="true"]{-webkit-user-select:text;-moz-user-select:text;user-select:text;-webkit-touch-callout:default}' +
      '.v6-del-card{width:100%;max-width:330px;background:#1c1c1e;border-radius:18px;overflow:hidden;color:#fff}';
    document.head.appendChild(st);
  }
  function close(){ const o = document.querySelector('.v6-del-ov'); if(o) o.remove(); }
  function sheet(html){
    close();
    const ov = el('<div class="v6-del-ov"><div class="v6-del-card">' + html + '</div></div>');
    ov.addEventListener('click', e => { if(e.target === ov) close(); });
    document.body.appendChild(ov);
    return ov;
  }
  function T(ar, en){ return (OS.v6 && OS.v6.lang && OS.v6.lang() === 'en') ? en : ar; }
  function alertBox(title, msg, okLabel, onOk){
    styles();
    close();
    const ov = el('<div class="v6-del-ov"><div class="v6-alert">' +
      '<div class="v6-alert__title">' + title + '</div>' +
      (msg ? '<div class="v6-alert__msg">' + msg + '</div>' : '') +
      '<div class="v6-alert__btns"><button data-a="no">' + T('إلغاء','Cancel') + '</button>' +
      '<button class="red" data-a="yes">' + okLabel + '</button></div></div></div>');
    ov.addEventListener('click', e => { if(e.target === ov) close(); });
    document.body.appendChild(ov);
    ov.querySelector('[data-a="no"]').addEventListener('click', close);
    ov.querySelector('[data-a="yes"]').addEventListener('click', () => { close(); onOk(); });
    return ov;
  }
  function menu(id){
    const app = window.appById(id); if(!app) return;
    if(id === 'settings'){
      alertBox(T('لا يمكن حذف الإعدادات','Settings cannot be deleted'),
        T('الإعدادات هي المكان الذي تسترجع منه التطبيقات المحذوفة.','Settings is where deleted apps are restored from.'),
        T('حسناً','OK'), () => {});
      return;
    }
    alertBox(T('حذف «','Delete “') + esc(app.ar || app.name) + T('»؟','”?'),
      T('هيتم حذف التطبيق من الشاشة الرئيسية. يمكنك استرجاعه من الإعدادات ← التطبيقات المحذوفة.',
        'The app will be removed from the home screen. You can restore it from Settings → Deleted apps.'),
      T('حذف','Delete'), () => remove(id));
  }
  function remove(id){
    const app = window.appById(id);
    const h = hidden(); if(h.indexOf(id) < 0){ h.push(id); setHidden(h); }
    if(OS.uninstall) OS.uninstall(id);
    OS.home.dock = (OS.home.dock || []).filter(x => x !== id);
    OS.home.pages = (OS.home.pages || []).map(p => p.filter(x => x !== id));
    saveHome(); OS.renderHome();
    OS.toast('اتشال ' + (app ? (app.ar || app.name) : 'التطبيق'));
  }
  function restore(id){
    setHidden(hidden().filter(x => x !== id));
    const pages = OS.home.pages || [];
    let placed = false;
    for(let i = 0; i < pages.length && !placed; i++){
      if(pages[i].length < 20){ pages[i].push(id); placed = true; }
    }
    if(!placed) pages.push([id]);
    saveHome(); OS.renderHome();
    const app = window.appById(id);
    OS.toast('رجّعنا ' + (app ? (app.ar || app.name) : 'التطبيق'));
    paintDeleted();
  }
  function paintDeleted(){
    const box = document.getElementById('v6Deleted');
    if(!box) return;
    const list = hidden();
    box.innerHTML = list.length
      ? list.map(id => {
          const a = window.appById(id);
          if(!a) return '';
          return '<div class="row v6-del-row"><div class="row__label">' + esc(a.ar || a.name) + '</div>' +
            '<button class="v6-del-back" data-back="' + id + '">رجّع</button></div>';
        }).join('')
      : '<div class="row"><div class="row__label" style="color:var(--ink2)">مفيش تطبيقات محذوفة</div></div>';
    box.querySelectorAll('[data-back]').forEach(b => b.addEventListener('click', e => {
      e.stopPropagation(); restore(b.dataset.back);
    }));
  }
  const origSettings3 = IMPL.settings;
  if(origSettings3){
    IMPL.settings = function(host, app){
      origSettings3.call(this, host, app);
      try{
        if(host.querySelector('#v6DeletedList')) { paintDeleted(); return; }
        const body = host.querySelector('.app__body') || host;
        const block = el('<div class="list" style="margin-top:14px"><div class="listhead">التطبيقات المحذوفة</div>' +
          '<div id="v6Deleted"></div></div>');
        block.id = 'v6DeletedList';
        body.appendChild(block);
        paintDeleted();
      }catch(e){}
    };
  }
  function bindZones(){
    ['track', 'dock'].forEach(id => {
      const z = $(id);
      if(!z || z.dataset.v6lp) return;
      z.dataset.v6lp = '1';
      let t2 = null, moved = false;
      const stop = () => { if(t2){ clearTimeout(t2); t2 = null; } };
      z.addEventListener('pointerdown', e => {
        const ic = e.target.closest ? e.target.closest('.appicon') : null;
        if(!ic || !ic.dataset.app) return;
        moved = false; stop();
        t2 = setTimeout(() => { t2 = null; if(!moved){ swallow = true; menu(ic.dataset.app); } }, 550);
      }, true);
      z.addEventListener('pointermove', () => { moved = true; stop(); }, true);
      z.addEventListener('pointerup', stop, true);
      z.addEventListener('pointercancel', stop, true);
      z.addEventListener('click', e => {
        if(swallow){ swallow = false; e.stopPropagation(); e.preventDefault(); }
      }, true);
    });
  }
  bindZones();
  new MutationObserver(() => { try{ bindZones(); }catch(e){} }).observe(document.body, {childList:true, subtree:true});
  OS.v6 = OS.v6 || {};
  OS.v6.hiddenApps = hidden;
  OS.v6.restoreApp = restore;
})();

/* ============ 2i. the Phone app and the in-call screen ============ */
(function phoneApp(){
  const navBar = NOVA.navBar;
  const CALLS = 'nova.v7.calls', CONTACTS = 'nova.v7.contacts', FAVS = 'nova.v7.favs';
  const lang = () => (OS.v6 && OS.v6.lang ? OS.v6.lang() : 'ar');
  const t = (ar, en) => (lang() === 'en' ? en : ar);
  const read = (k, d) => { const v = OS.lsGet(k, d); return Array.isArray(v) ? v : d; };
  const write = (k, v) => OS.lsSet(k, v);
  const digits = [['1',''],['2','ABC'],['3','DEF'],['4','GHI'],['5','JKL'],['6','MNO'],['7','PQRS'],['8','TUV'],['9','WXYZ'],['*',''],['0','+'],['#','']];
  let callTimer = null;

  function styles(){
    if($('v7-phone-style')) return;
    const st = document.createElement('style');
    st.id = 'v7-phone-style';
    st.textContent =
      '.v7-tabs{display:flex;gap:6px;padding:6px;margin:8px 14px 4px;background:rgba(120,120,128,.16);border-radius:12px}' +
      '.v7-tabs button{flex:1;padding:9px 4px;border:0;border-radius:9px;background:transparent;color:var(--ink2);font-size:13px;font-family:inherit}' +
      '.v7-tabs button.on{background:rgba(120,120,128,.3);color:var(--ink);font-weight:600}' +
      '.v7-row{display:flex;align-items:center;gap:12px;width:100%;padding:12px 16px;background:transparent;border:0;border-bottom:1px solid rgba(120,120,128,.16);text-align:start;font-family:inherit}' +
      '.v7-row__av{width:38px;height:38px;border-radius:50%;background:linear-gradient(160deg,#5ac8fa,#0a84ff);color:#fff;display:grid;place-items:center;font-weight:600;flex:0 0 auto}' +
      '.v7-row__b{flex:1;min-width:0}' +
      '.v7-row__b b{display:block;font-size:15.5px;color:var(--ink);font-weight:500}' +
      '.v7-row__b span{display:block;font-size:12.5px;color:var(--ink2);margin-top:2px}' +
      '.v7-empty{padding:54px 30px;text-align:center;color:var(--ink2);font-size:13.5px;line-height:1.7}' +
      '.v7-empty b{display:block;font-size:16px;color:var(--ink);margin-bottom:6px}' +
      '.v7-call{position:absolute;inset:0;z-index:50;background:linear-gradient(180deg,#1c1c1e,#0a0a0c);display:flex;flex-direction:column;align-items:center;padding:56px 22px 30px;color:#fff}' +
      '.v7-call__who{font-size:26px;font-weight:600;margin-top:18px;text-align:center}' +
      '.v7-call__st{font-size:14px;color:#a1a1a8;margin-top:6px}' +
      '.v7-call__grid{display:grid;grid-template-columns:repeat(3,1fr);gap:16px;margin:auto 0 22px;width:100%;max-width:320px}' +
      '.v7-call__btn{aspect-ratio:1;border-radius:50%;border:0;background:rgba(255,255,255,.14);color:#fff;font-size:12.5px;display:grid;place-items:center;gap:2px;font-family:inherit;padding:4px}' +
      '.v7-call__btn.on{background:#fff;color:#000}' +
      '.v7-call__end{width:74px;height:74px;border-radius:50%;border:0;background:#ff453a;color:#fff;font-size:13px;font-family:inherit}' +
      '.v7-kp{position:absolute;inset:auto 0 0 0;background:#1c1c1e;border-radius:18px 18px 0 0;padding:14px 18px 26px;display:none;z-index:60}' +
      '.v7-kp.on{display:block}' +
      '.v7-kp__grid{display:grid;grid-template-columns:repeat(3,1fr);gap:12px}' +
      '.v7-kp__grid button{padding:14px 0;border-radius:12px;border:0;background:rgba(255,255,255,.12);color:#fff;font-size:22px;font-family:inherit}' +
      '.v7-kp__done{margin-top:12px;width:100%;padding:12px;border:0;border-radius:12px;background:#0a84ff;color:#fff;font-family:inherit;font-size:15px}';
    document.head.appendChild(st);
  }

  function callLog(){ return read(CALLS, []); }
  function contacts(){ return read(CONTACTS, []); }
  function favs(){ return read(FAVS, []); }

  IMPL.phone = function(host){
    styles();
    let tab = 'keypad', num = '';
    host.innerHTML = '<div class="app" style="position:relative">' + navBar('Phone') +
      '<div class="app__body" id="v7body" style="display:flex;flex-direction:column"></div></div>';
    const body = host.querySelector('#v7body');
    paint();

    function tabs(){
      const items = [['keypad', t('المفاتيح','Keypad')], ['recents', t('الأخيرة','Recents')], ['contacts', t('جهات الاتصال','Contacts')], ['favs', t('المفضلة','Favorites')]];
      return '<div class="v7-tabs">' + items.map(i =>
        '<button data-tab="' + i[0] + '" class="' + (tab === i[0] ? 'on' : '') + '">' + i[1] + '</button>').join('') + '</div>';
    }
    function paint(){
      if(tab === 'keypad') body.innerHTML = tabs() + keypadHtml();
      else if(tab === 'recents') body.innerHTML = tabs() + recentsHtml();
      else if(tab === 'contacts') body.innerHTML = tabs() + contactsHtml();
      else body.innerHTML = tabs() + favsHtml();
      body.querySelectorAll('[data-tab]').forEach(b => b.addEventListener('click', () => { tab = b.dataset.tab; paint(); }));
      if(tab === 'keypad') wireKeypad();
      body.querySelectorAll('[data-callnum]').forEach(b => b.addEventListener('click', () => startCall(b.dataset.callnum, b.dataset.callname || '')));
      const add = body.querySelector('#v7AddContact');
      if(add) add.addEventListener('click', addContactSheet);
      body.querySelectorAll('[data-fav]').forEach(b => b.addEventListener('click', e => {
        e.stopPropagation();
        const id = b.dataset.fav;
        const f = favs();
        const i = f.indexOf(id);
        if(i >= 0) f.splice(i, 1); else f.push(id);
        write(FAVS, f);
        OS.toast(i >= 0 ? t('اتشالت من المفضلة','Removed from favorites') : t('اتضافت للمفضلة','Added to favorites'));
        paint();
      }));
    }
    function keypadHtml(){
      return '<div class="phone__num" id="v7Num">' + (num ? esc(num) : '&nbsp;') + '</div>' +
        '<div class="phone__pad">' + digits.map(k => '<button data-d="' + k[0] + '">' + k[0] + (k[1] ? '<small>' + k[1] + '</small>' : '') + '</button>').join('') + '</div>' +
        '<div class="phone__call"><button id="v7Call" aria-label="call"><svg viewBox="0 0 24 24"><path d="M7 2.6l2.8 4.2-2.1 2.2c1.2 2.5 3.1 4.4 5.6 5.6l2.2-2.1 4.2 2.8-.5 2.6c-.2 1-1.1 1.7-2.1 1.6C11 19.5 5.5 14 4.8 6.9c-.1-1 .6-1.9 1.6-2.1z"/></svg></button></div>' +
        '<div style="display:flex;justify-content:center;gap:10px;padding-bottom:8px">' +
        '<button id="v7Del" style="border:0;background:transparent;color:var(--ink2);font-size:14px;font-family:inherit">' + t('مسح رقم','Delete') + '</button>' +
        '<button id="v7AddFromNum" style="border:0;background:transparent;color:var(--tint);font-size:14px;font-family:inherit">' + t('إضافة جهة اتصال','Add contact') + '</button></div>';
    }
    function wireKeypad(){
      const out = body.querySelector('#v7Num');
      body.querySelectorAll('[data-d]').forEach(b => b.addEventListener('click', () => {
        if(num.length < 18){ num += b.dataset.d; out.innerHTML = esc(num); if(OS.tick) OS.tick(); }
      }));
      body.querySelector('#v7Del').addEventListener('click', () => { num = num.slice(0, -1); out.innerHTML = num ? esc(num) : '&nbsp;'; });
      body.querySelector('#v7AddFromNum').addEventListener('click', () => addContactSheet(num));
      body.querySelector('#v7Call').addEventListener('click', () => {
        if(!num){ OS.toast(t('اكتب رقم أولاً','Type a number first')); return; }
        startCall(num, nameFor(num));
      });
    }
    function nameFor(n){
      const c = contacts().find(x => x.num === n);
      return c ? c.name : '';
    }
    function recentsHtml(){
      const list = callLog();
      if(!list.length) return '<div class="v7-empty"><b>' + t('لا توجد مكالمات','No calls yet') + '</b>' +
        t('كل مكالمة تجريها من هذا التطبيق تظهر هنا.','Every call you make from this app appears here.') + '</div>';
      return '<div>' + list.map((c, i) => {
        const nm = c.name || nameFor(c.num);
        const when = new Date(c.at).toLocaleString(lang() === 'en' ? 'en-GB' : 'ar-EG', {day:'numeric', month:'short', hour:'2-digit', minute:'2-digit'});
        return '<button class="v7-row" data-callnum="' + esc(c.num) + '" data-callname="' + esc(nm) + '">' +
          '<span class="v7-row__av">' + esc((nm || c.num).slice(0, 1)) + '</span>' +
          '<span class="v7-row__b"><b>' + esc(nm || c.num) + '</b><span>' + esc(t('صادرة','Outgoing')) + ' · ' + esc(when) + ' · ' + esc(String(c.secs) + 's') + '</span></span></button>';
      }).join('') + '</div>';
    }
    function contactsHtml(){
      const list = contacts();
      const head = '<div style="padding:12px 16px 4px"><button id="v7AddContact" style="border:0;background:transparent;color:var(--tint);font-size:14.5px;font-family:inherit">+ ' + t('جهة اتصال جديدة','New contact') + '</button></div>';
      if(!list.length) return head + '<div class="v7-empty"><b>' + t('لا توجد جهات اتصال','No contacts') + '</b>' +
        t('أضف جهة اتصال بالاسم والرقم، وبتتخزن على الجهاز.','Add a contact with a name and a number; it is stored on this device.') + '</div>';
      return head + '<div>' + list.map(c => {
        const f = favs().indexOf(c.id) >= 0;
        return '<button class="v7-row" data-callnum="' + esc(c.num) + '" data-callname="' + esc(c.name) + '">' +
          '<span class="v7-row__av">' + esc(c.name.slice(0, 1)) + '</span>' +
          '<span class="v7-row__b"><b>' + esc(c.name) + '</b><span>' + esc(c.num) + '</span></span>' +
          '<span data-fav="' + c.id + '" style="font-size:19px;color:' + (f ? '#ffd60a' : '#8e8e93') + '">★</span></button>';
      }).join('') + '</div>';
    }
    function favsHtml(){
      const f = favs();
      const list = contacts().filter(c => f.indexOf(c.id) >= 0);
      if(!list.length) return '<div class="v7-empty"><b>' + t('لا توجد مفضلة','No favorites') + '</b>' +
        t('افتح جهات الاتصال واضغط النجمة عند أي اسم.','Open Contacts and tap the star beside a name.') + '</div>';
      return '<div>' + list.map(c => '<button class="v7-row" data-callnum="' + esc(c.num) + '" data-callname="' + esc(c.name) + '">' +
        '<span class="v7-row__av">' + esc(c.name.slice(0, 1)) + '</span>' +
        '<span class="v7-row__b"><b>' + esc(c.name) + '</b><span>' + esc(c.num) + '</span></span></button>').join('') + '</div>';
    }
    function addContactSheet(prefill){
      const ov = el('<div class="v6-del-ov"><div class="v6-del-card" style="padding:18px">' +
        '<div style="font-size:16px;font-weight:600;margin-bottom:12px;text-align:center">' + t('جهة اتصال جديدة','New contact') + '</div>' +
        '<input id="v7cn" placeholder="' + t('الاسم','Name') + '" style="width:100%;padding:11px;border-radius:10px;border:0;background:rgba(255,255,255,.12);color:#fff;font-family:inherit;margin-bottom:8px">' +
        '<input id="v7cp" inputmode="tel" value="' + esc(prefill || '') + '" placeholder="' + t('الرقم','Number') + '" style="width:100%;padding:11px;border-radius:10px;border:0;background:rgba(255,255,255,.12);color:#fff;font-family:inherit;margin-bottom:12px">' +
        '<button id="v7csave" style="width:100%;padding:13px;border:0;border-radius:12px;background:#0a84ff;color:#fff;font-family:inherit;font-size:15px">' + t('حفظ','Save') + '</button>' +
        '<button id="v7ccancel" style="width:100%;padding:13px;border:0;border-radius:12px;background:transparent;color:#8e8e93;font-family:inherit;font-size:15px;margin-top:6px">' + t('إلغاء','Cancel') + '</button></div></div>');
      document.body.appendChild(ov);
      ov.querySelector('#v7ccancel').addEventListener('click', () => ov.remove());
      ov.querySelector('#v7csave').addEventListener('click', () => {
        const n = ov.querySelector('#v7cn').value.trim(), p = ov.querySelector('#v7cp').value.trim();
        if(!n || !p){ OS.toast(t('اكتب الاسم والرقم','Enter a name and a number')); return; }
        const list = contacts();
        list.unshift({id: 'c' + Date.now(), name: n, num: p});
        write(CONTACTS, list);
        ov.remove();
        OS.toast(t('اتضافت جهة الاتصال','Contact added'));
        paint();
      });
    }
    function startCall(number, name){
      const ov = el('<div class="v7-call"><div class="v7-call__who">' + esc(name || number) + '</div>' +
        '<div class="v7-call__st" id="v7st">' + t('جارٍ الاتصال…','Calling…') + '</div>' +
        '<div class="v7-call__grid">' +
        ['mute:' + t('كتم','Mute'), 'speaker:' + t('مكبر','Speaker'), 'keypad:' + t('لوحة','Keypad'), 'hold:' + t('تعليق','Hold'), 'add:' + t('إضافة','Add call'), 'contacts:' + t('جهات','Contacts')]
          .map(x => { const p = x.split(':'); return '<button class="v7-call__btn" data-b="' + p[0] + '">' + p[1] + '</button>'; }).join('') +
        '</div>' +
        '<div class="v7-kp" id="v7kp"><div class="v7-kp__grid">' + digits.map(k => '<button data-k="' + k[0] + '">' + k[0] + '</button>').join('') + '</div>' +
        '<button class="v7-kp__done" id="v7kpdone">' + t('تم','Done') + '</button></div>' +
        '<button class="v7-call__end" id="v7end">' + t('إنهاء','End') + '</button></div>');
      host.querySelector('.app').appendChild(ov);
      const st = ov.querySelector('#v7st');
      let secs = 0, connected = false;
      const tmo = setTimeout(() => { connected = true; st.textContent = '00:00'; }, 1200);
      callTimer = setInterval(() => {
        if(!connected) return;
        secs++;
        const m = String(Math.floor(secs / 60)).padStart(2, '0'), s2 = String(secs % 60).padStart(2, '0');
        st.textContent = m + ':' + s2;
      }, 1000);
      const state = {mute:false, speaker:false, hold:false};
      ov.querySelectorAll('[data-b]').forEach(b => b.addEventListener('click', () => {
        const k = b.dataset.b;
        if(k === 'keypad'){ ov.querySelector('#v7kp').classList.toggle('on'); return; }
        if(k === 'contacts'){ OS.toast(t('جهات الاتصال متاحة بعد المكالمة','Contacts are available after the call')); return; }
        if(k === 'add'){ OS.toast(t('مكالمة تانية غير مدعومة على هذا الجهاز','A second call is not supported on this device')); return; }
        state[k] = !state[k];
        b.classList.toggle('on', state[k]);
        if(k === 'hold') st.textContent = state.hold ? t('معلّقة','On hold') : (connected ? st.textContent : t('جارٍ الاتصال…','Calling…'));
        OS.toast((k === 'mute' ? t('الميكروفون','Microphone') : k === 'speaker' ? t('مكبر الصوت','Speaker') : t('المكالمة','Call')) + ': ' + (state[k] ? t('مفعّل','on') : t('مغلق','off')));
      }));
      ov.querySelector('#v7kpdone').addEventListener('click', () => ov.querySelector('#v7kp').classList.remove('on'));
      ov.querySelector('#v7end').addEventListener('click', () => {
        clearTimeout(tmo); clearInterval(callTimer); callTimer = null;
        const log = callLog();
        log.unshift({num: number, name: name || '', at: Date.now(), secs: secs});
        write(CALLS, log.slice(0, 50));
        ov.remove();
        num = '';
        tab = 'recents';
        paint();
        OS.toast(t('انتهت المكالمة','Call ended'));
      });
    }
  };
})();

/* ============ 2j. settings switches always take effect ============ */
(function switchGuard(){
  document.addEventListener('click', e => {
    const sw = e.target && e.target.closest ? e.target.closest('[data-switch]') : null;
    if(!sw) return;
    const key = sw.dataset.switch;
    if(!key) return;
    const before = !!OS.state[key];
    setTimeout(() => {
      try{
        if(!!OS.state[key] === before){
          OS.state[key] = !before;
          sw.classList.toggle('is-on', !before);
          if(OS.applyState) OS.applyState();
        } else {
          sw.classList.toggle('is-on', !!OS.state[key]);
        }
      }catch(err){}
    }, 0);
  }, true);
  /* keep the dark theme applied on every state change and on boot */
  const origApply = OS.applyState;
  if(origApply){
    OS.applyState = function(){
      const r = origApply.apply(this, arguments);
      try{ document.body.classList.toggle('theme-dark', !!OS.state.dark); }catch(e){}
      return r;
    };
  }
  setTimeout(() => { try{ if(OS.state.dark && OS.applyState) OS.applyState(); }catch(e){} }, 600);
})();

/* ============ 2l. Files and Reminders: real data, real editing ============ */
(function filesAndReminders(){
  const navBar = NOVA.navBar;
  const T = (ar, en) => ((OS.v6 && OS.v6.lang && OS.v6.lang() === 'en') ? en : ar);
  const fmt = n => n < 1024 ? n + ' B' : (n < 1048576 ? (n / 1024).toFixed(1) + ' KB' : (n / 1048576).toFixed(2) + ' MB');

  function allKeys(){
    const out = [];
    try{
      for(let i = 0; i < localStorage.length; i++){
        const k = localStorage.key(i);
        if(!k || k.indexOf('nova.') !== 0 && k.indexOf('ios.') !== 0) continue;
        const v = localStorage.getItem(k) || '';
        out.push({key: k, bytes: (k.length + v.length) * 2, value: v});
      }
    }catch(e){}
    return out.sort((a, b) => b.bytes - a.bytes);
  }
  function label(k){
    if(/photos/.test(k)) return T('الصور', 'Photos');
    if(/notes/.test(k)) return T('ملاحظات', 'Notes');
    if(/reminder/.test(k)) return T('التذكيرات', 'Reminders');
    if(/settings/.test(k)) return T('الإعدادات', 'Settings');
    if(/home/.test(k)) return T('الشاشة الرئيسية', 'Home screen');
    if(/memos/.test(k)) return T('Voice Memos', 'Voice Memos');
    if(/calls|contacts/.test(k)) return T('التليفون', 'Phone');
    if(/hidden/.test(k)) return T('تطبيقات محذوفة', 'Deleted apps');
    return k.replace(/^nova\./, '').replace(/^ios\./, '');
  }
  IMPL.files = function(host){
    function render(){
      const items = allKeys();
      const total = items.reduce((n, x) => n + x.bytes, 0);
      const rows = items.map(f => '<div class="file-row" data-k="' + esc(f.key) + '">' +
        '<span class="ic"><svg viewBox="0 0 24 24"><path d="M6 3h8l4 4v14a1 1 0 01-1 1H6a1 1 0 01-1-1V4a1 1 0 011-1z"/></svg></span>' +
        '<span class="file-row__t"><b>' + esc(label(f.key)) + '</b><span dir="ltr">' + esc(f.key) + '</span></span><em>' + fmt(f.bytes) + '</em>' +
        '<button class="file-row__x" data-delkey="' + esc(f.key) + '">✕</button></div>').join('');
      host.innerHTML = '<div class="app">' + navBar('Files', {big:true}) + '<div class="app__body">' +
        '<div class="hl__card" style="margin:10px 14px 4px"><div style="display:flex;justify-content:space-between;font-size:13px">' +
        '<span style="color:var(--ink2)">' + T('المستخدم', 'Used') + '</span><b dir="ltr" style="unicode-bidi:isolate">' + fmt(total) + ' / 5 MB</b></div>' +
        '<div class="storage-bar" style="margin:8px 0 0"><i style="width:' + Math.min(100, total / 5242880 * 100).toFixed(1) + '%;background:#0a84ff"></i></div></div>' +
        (items.length
          ? '<div class="listhead">' + T('الملفات على الجهاز', 'Files on this device') + '</div><div class="list">' + rows + '</div>'
          : '<div class="v7-empty"><b>' + T('لا توجد ملفات', 'No files') + '</b>' +
            T('كل ما تحفظه في NOVA — صور، ملاحظات، تذكيرات، إعدادات — يظهر هنا بحجمه الحقيقي.', 'Everything NOVA stores — photos, notes, reminders, settings — appears here with its real size.') + '</div>') +
        '<div class="settings-note">' + T('هذه مفاتيح التخزين الحقيقية في المتصفح، بأحجامها الحقيقية. اضغط أي ملف لعرض محتواه.', 'These are the real browser storage keys, with their real sizes. Tap a file to see its content.') + '</div>' +
        '</div></div>';
      host.querySelectorAll('[data-delkey]').forEach(b => b.addEventListener('click', e => {
        e.stopPropagation();
        const k2 = b.dataset.delkey;
        try{ localStorage.removeItem(k2); }catch(err){}
        OS.toast(T('اتمسح الملف', 'File deleted'));
        render();
      }));
      host.querySelectorAll('[data-k]').forEach(b => b.addEventListener('click', () => {
        const k = b.dataset.k;
        let v = '';
        try{ v = localStorage.getItem(k) || ''; }catch(e){}
        let pretty = v;
        try{ pretty = JSON.stringify(JSON.parse(v), null, 1); }catch(e){}
        OS.sheet('<div class="sheet__grab"></div><h3>' + esc(label(k)) + '</h3>' +
          '<p dir="ltr" style="font-size:12px;opacity:.6">' + esc(k) + ' · ' + fmt((k.length + v.length) * 2) + '</p>' +
          '<pre style="white-space:pre-wrap;word-break:break-word;font-size:11.5px;line-height:1.5;max-height:42vh;overflow:auto;margin:10px 0 0;color:rgba(255,255,255,.85)">' + esc(pretty.slice(0, 3000)) + '</pre>' +
          '<div class="sheet__btns"><button data-close>' + T('تم', 'Done') + '</button></div>');
        const del = document.getElementById('sheet').querySelector('[data-del]');
        if(del) del.addEventListener('click', () => {
          const key = del.dataset.del;
          try{ localStorage.removeItem(key); }catch(e){}
          OS.closeSheet(); OS.toast(T('اتمسح الملف', 'File deleted')); render();
        });
      }));
    }
    render();
  };

  const RK = 'nova.v7.reminders';
  const readR = () => { const v = OS.lsGet(RK, []); return Array.isArray(v) ? v : []; };
  const saveR = v => OS.lsSet(RK, v);
  IMPL.reminders = function(host){
    function render(){
      const list = readR();
      const open = list.filter(r => !r.done), done = list.filter(r => r.done);
      const row = (r, i) => '<div class="row v7-rem-row" data-i="' + i + '">' +
        '<button class="v7-rem-check ' + (r.done ? 'on' : '') + '" data-t="' + i + '"></button>' +
        '<div class="row__label" style="' + (r.done ? 'text-decoration:line-through;color:var(--ink2)' : '') + '">' + esc(r.text) + '</div>' +
        '<button class="v7-rem-x" data-x="' + i + '">✕</button></div>';
      host.innerHTML = '<div class="app">' + navBar('Reminders', {big:true, right:'<span style="font-size:24px">＋</span>'}) +
        '<div class="app__body">' +
        '<div class="v7-rem-add"><input id="v7RemIn" placeholder="' + T('تذكير جديد', 'New reminder') + '"><button id="v7RemAdd">' + T('أضف', 'Add') + '</button></div>' +
        (!list.length
          ? '<div class="v7-empty"><b>' + T('لا توجد تذكيرات', 'No reminders') + '</b>' + T('اكتب تذكيراً فوق واضغط أضف، وسيبقى محفوظاً.', 'Type a reminder above and press Add; it stays saved.') + '</div>'
          : (open.length ? '<div class="listhead">' + T('المطلوب', 'To do') + '</div><div class="list">' + open.map(r => row(r, list.indexOf(r))).join('') + '</div>' : '') +
            (done.length ? '<div class="listhead">' + T('تم', 'Completed') + '</div><div class="list">' + done.map(r => row(r, list.indexOf(r))).join('') + '</div>' : '')) +
        '</div></div>';
      const inp = host.querySelector('#v7RemIn');
      const add = () => {
        const v = inp.value.trim();
        if(!v){ OS.toast(T('اكتب حاجة الأول', 'Type something first')); return; }
        const l = readR(); l.unshift({text: v, done: false, at: Date.now()}); saveR(l); render();
        OS.toast(T('اتضاف', 'Added'));
      };
      host.querySelector('#v7RemAdd').addEventListener('click', add);
      inp.addEventListener('keydown', e => { if(e.key === 'Enter') add(); });
      host.querySelectorAll('[data-t]').forEach(b => b.addEventListener('click', () => {
        const l = readR(); const i = +b.dataset.t;
        if(l[i]){ l[i].done = !l[i].done; saveR(l); render(); }
      }));
      host.querySelectorAll('[data-x]').forEach(b => b.addEventListener('click', e => {
        e.stopPropagation();
        const l = readR(); l.splice(+b.dataset.x, 1); saveR(l); render();
        OS.toast(T('اتمسح', 'Deleted'));
      }));
      const plus = host.querySelector('.navbar__btn--right');
      if(plus) plus.addEventListener('click', () => { const i2 = host.querySelector('#v7RemIn'); if(i2) i2.focus(); });
    }
    render();
  };
  const st = document.createElement('style');
  st.textContent = '.file-row{display:flex;align-items:center;gap:10px;width:100%;padding:11px 14px;background:transparent;border:0;border-bottom:1px solid var(--sep);text-align:start;font-family:inherit}' + '.file-row__t{flex:1;min-width:0}' + '.file-row__t b{display:block;font-size:15px;color:var(--ink)}' + '.file-row__t span{display:block;font-size:11.5px;color:var(--ink2);overflow:hidden;text-overflow:ellipsis}' + '.file-row__x{border:0;background:transparent;color:var(--ink3);font-size:15px;padding:6px}' + '.v7-rem-add{display:flex;gap:8px;padding:10px 14px}' +
    '.v7-rem-add input{flex:1;padding:11px 12px;border-radius:10px;border:0;background:var(--fill);color:var(--ink);font-family:inherit}' +
    '.v7-rem-add button{padding:11px 16px;border-radius:10px;border:0;background:#0a84ff;color:#fff;font-family:inherit}' +
    '.v7-rem-row{display:flex;align-items:center;gap:12px;padding:12px 16px;border-bottom:1px solid var(--sep)}' +
    '.v7-rem-check{width:24px;height:24px;border-radius:50%;border:1.8px solid var(--ink3);background:transparent;flex:0 0 auto}' +
    '.v7-rem-check.on{background:#0a84ff;border-color:#0a84ff}' +
    '.v7-rem-x{border:0;background:transparent;color:var(--ink3);font-size:15px;padding:4px 6px}';
  document.head.appendChild(st);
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
function v7SheetHtml(){
  const BUILD = (document.title || '').replace(/^NOVA\s*/, '') || '27';
  return '<div class="v4-sheet v5-new"><div class="sheet__grab"></div><h3>NOVA ' + BUILD + '</h3>' +
    '<p>اللي اتضاف في النسخة دي:</p>' +
    '<div class="v5-new__row"><b>الإصدار 27</b><span>النسخة بقت رقمها 27، زي نسخة الكمبيوتر.</span></div>' +
    '<div class="v5-new__row"><b>واجهة مترجمة</b><span>معظم التطبيقات بقت بتتحول للإنجليزي بالكامل من الإعدادات: الطقس، الكتب، الصحة، المحفظة، التيرمنال، الخرايط، الساعة، الكاميرا، التليفون، الملفات، والإعدادات.</span></div>' +
    '<div class="v5-new__row"><b>وضع ليلي</b><span>كل الشاشات بتتقلب مع الوضع الليلي، والخلفية بتخفت زي iOS.</span></div>' +
    '<div class="v5-new__row"><b>إصلاحات</b><span>حذف الملفات بقى شغال، التذكيرات بتضيف وتعدّل، ومعادلة فروق التوقيت في الساعة اتصلحت.</span></div>' +
    '<div class="v5-new__row"><b>حذف التطبيقات</b><span>اضغط مطوّل على أي أيقونة، اختار حذف التطبيق، وأكّد. بيرجع تاني من الإعدادات ← التطبيقات المحذوفة.</span></div>' +
    '<div class="v5-new__row"><b>تطبيق التليفون</b><span>مفاتيح، مكالمات أخيرة، جهات اتصال ومفضلة. وشاشة مكالمة فيها كتم ومكبر ولوحة وتعليق وإنهاء، وكلها شغالة.</span></div>' +
    '<div class="v5-new__row"><b>اللغة</b><span>من الإعدادات: العربية الفصحى أو English، والاختيار بيفضل محفوظ.</span></div>' +
    '<div class="v5-new__row"><b>من 6.0</b><span>Voice Memos بيسجّل من الميكروفون، ومحرّر صور بتدوير وقص وفلاتر وتعيين خلفية.</span></div>' +
    '<button class="v4-done" data-close="1">تمام</button></div>';
}
function whatsNew6(){
  OS.sheet(v7SheetHtml());
}
(function onlyV7Sheet(){
  const orig = OS.sheet;
  if(!orig) return;
  OS.sheet = function(html){
    if(/NOVA\s*[45]\.0/.test(String(html || ''))) return orig.call(this, v7SheetHtml());
    return orig.apply(this, arguments);
  };
})();
document.addEventListener('click', e => {
  const r = e.target.closest('[data-v4open="new"]');
  if(!r) return;
  e.preventDefault(); e.stopPropagation();
  whatsNew6();
}, true);
(function version(){
  const sub = document.querySelector('.boot__sub');
  if(sub) sub.textContent = 'الإصدار ' + BUILD;
})();

function start(){
  try{ placeMemos(); }catch(e){}
  try{ addEditorButton(); ensurePhotoWidget(); }catch(e){}
  if(!V.welcome7){
    V.welcome7 = true; saveV();
    setTimeout(() => OS.notify({appId:'phone', app:'NOVA ' + BUILD, title: BUILD + ' نزل', body:'النسخة بقت ' + BUILD + '. واجهة مترجمة، وضع ليلي لكل الشاشات، وإصلاحات في الملفات والتذكيرات والساعة.'}), 2800);
  }
}
/* ============ 2k. dark mode dims the wallpaper like iOS does ============ */
(function darkWallpaper(){
  const st = document.createElement('style');
  st.textContent = '.v6-dark-dim{position:absolute;inset:0;z-index:3;background:rgba(0,0,0,.34);opacity:0;pointer-events:none;transition:opacity .35s ease}' +
    'body.theme-dark .v6-dark-dim{opacity:1}';
  document.head.appendChild(st);
  function add(){
    const wp = document.getElementById('wallpaper');
    if(!wp || wp.querySelector('.v6-dark-dim')) return;
    const d = document.createElement('div');
    d.className = 'v6-dark-dim';
    wp.appendChild(d);
  }
  add();
  setTimeout(add, 500);
  new MutationObserver(() => { try{ add(); }catch(e){} }).observe(document.body, {childList:true, subtree:true});
})();

/* ============ 2m. long English day names must not collide with the glyph ============ */
(function wxLayout(){
  const st = document.createElement('style');
  st.textContent = '.wx__day b{min-width:0;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}' +
    'body.v6-lang-en .wx__day b{font-size:12px;letter-spacing:0}' +
    '.wx__day{column-gap:6px}';
  document.head.appendChild(st);
})();

/* ============ 8d. lock screen: type, scrim, status row, grouped notifications ============ */
(function lockScreen(){
  const st = document.createElement('style');
  st.id = 'v6-lock-style';
  st.textContent = `
  .lock__scrim{position:absolute;inset:0;pointer-events:none;z-index:0;
    background:linear-gradient(180deg,rgba(0,0,0,.46) 0%,rgba(0,0,0,.14) 24%,rgba(0,0,0,.04) 46%,rgba(0,0,0,.26) 74%,rgba(0,0,0,.6) 100%);}
  .lock > *{position:relative;z-index:1;}
  .lock__sbar{display:flex;align-items:center;justify-content:flex-end;gap:5px;height:14px;font-size:11px;font-weight:600;opacity:.92;margin-bottom:2px;}
  .lock__sbar svg{display:block;height:11px;width:auto;fill:currentColor;}
  .lock__sbar .lock__batt{display:flex;align-items:center;gap:3px;font-variant-numeric:tabular-nums;}
  .lock__date{font-size:13px;font-weight:600;letter-spacing:.07em;text-transform:uppercase;opacity:.86;}
  .lock__time{font-size:clamp(54px,9.4vh,78px);font-weight:600;letter-spacing:-.045em;line-height:1;
    white-space:nowrap;text-shadow:0 12px 44px rgba(0,0,0,.5),0 2px 6px rgba(0,0,0,.28);}
  .lock__wx{margin-top:7px;opacity:.88;}
  .lock__notifs{margin-top:clamp(10px,2vh,18px);gap:9px;}
  .lngroup{background:linear-gradient(180deg,rgba(255,255,255,.17),rgba(255,255,255,.09));
    border-radius:20px;padding:8px 12px 4px;
    -webkit-backdrop-filter:blur(24px) saturate(180%);backdrop-filter:blur(24px) saturate(180%);
    box-shadow:inset 0 .5px 0 rgba(255,255,255,.3),inset 0 0 0 .5px rgba(255,255,255,.12),0 10px 24px rgba(0,0,0,.18);}
  .lngroup__h{display:flex;align-items:center;justify-content:space-between;font-size:11px;font-weight:700;
    letter-spacing:.05em;text-transform:uppercase;opacity:.78;margin:2px 0 3px;}
  .lngroup .notif{background:none!important;box-shadow:none!important;-webkit-backdrop-filter:none!important;backdrop-filter:none!important;
    border-radius:0;border-top:1px solid rgba(255,255,255,.12);padding:7px 0!important;margin:0!important;}
  .lngroup .notif:first-of-type{border-top:0;}
  .lngroup .notif__head span{opacity:.7;}
  .lock__empty{display:flex;align-items:center;justify-content:center;gap:7px;margin-top:clamp(14px,3vh,26px);
    font-size:12.5px;font-weight:500;opacity:.62;}
  .lock__empty svg{width:14px;height:14px;fill:currentColor;opacity:.8;}
  .lock__hint{font-size:12px;font-weight:500;opacity:.62;}
  .lock.is-unlocked{transform:translateY(-9%) scale(1.045);opacity:0;filter:blur(6px);
    transition:transform .58s var(--spring),opacity .4s ease,filter .45s ease;}
  `;
  document.head.appendChild(st);

  const lock = document.getElementById('lock');
  if(!lock) return;

  if(!lock.querySelector('.lock__scrim')){
    const sc = document.createElement('div'); sc.className = 'lock__scrim';
    lock.insertBefore(sc, lock.firstChild);
  }
  const top = lock.querySelector('.lock__top');
  const sb = lock.querySelector('.lock__sbar');
  if(sb) sb.remove();
  if(false && top && !top.querySelector('.lock__sbar')){
    const bar = document.createElement('div'); bar.className = 'lock__sbar';
    bar.innerHTML =
      '<svg viewBox="0 0 18 12"><rect x="0" y="8" width="3" height="4" rx="1"/><rect x="4.5" y="5.6" width="3" height="6.4" rx="1"/><rect x="9" y="3.2" width="3" height="8.8" rx="1"/><rect x="13.5" y="1" width="3" height="11" rx="1"/></svg>' +
      '<svg viewBox="0 0 16 12"><path d="M8 10.6a1.4 1.4 0 100-2.8 1.4 1.4 0 000 2.8zM8 5.2c1.5 0 2.9.6 3.9 1.6l1.2-1.2A7.4 7.4 0 008 3.4a7.4 7.4 0 00-5.1 2.2l1.2 1.2A5.5 5.5 0 018 5.2zM8 1.6c2.5 0 4.8 1 6.5 2.6l1.2-1.2A11.2 11.2 0 008 0 11.2 11.2 0 00.3 3l1.2 1.2A9.3 9.3 0 018 1.6z"/></svg>' +
      '<span class="lock__batt"><span class="lock__battpct">--</span><svg viewBox="0 0 26 12"><rect x="0.5" y="0.5" width="21" height="11" rx="3" fill="none" stroke="currentColor" stroke-width="1" opacity=".55"/><rect x="2.2" y="2.2" width="15" height="7.6" rx="1.6"/><path d="M23.4 4.2v3.6c1-.3 1.4-.9 1.4-1.8s-.4-1.5-1.4-1.8z" opacity=".55"/></svg></span>';
    top.insertBefore(bar, top.firstChild);
  }

  const WX_EN = {
    'صافي':'Clear','صافي غالباً':'Mostly clear','غيوم متفرقة':'Partly cloudy','غائم':'Cloudy',
    'شبورة':'Fog','شبورة متجمدة':'Freezing fog','رذاذ خفيف':'Light drizzle','رذاذ':'Drizzle',
    'رذاذ كثيف':'Heavy drizzle','رذاذ متجمد':'Freezing drizzle','مطر خفيف':'Light rain','مطر':'Rain',
    'مطر غزير':'Heavy rain','مطر متجمد':'Freezing rain','ثلج خفيف':'Light snow','ثلج':'Snow',
    'ثلج كثيف':'Heavy snow','حبيبات ثلج':'Snow grains','زخات مطر':'Rain showers','زخات قوية':'Heavy showers',
    'زخات عنيفة':'Violent showers','زخات ثلج':'Snow showers','عاصفة رعدية':'Thunderstorm',
    'رعد وحبيبات':'Thunder and hail','غير معروف':'Unknown'
  };
  function paintWx(){
    const host = document.getElementById('lockWx');
    if(!host) return;
    const w = window.LIVE && window.LIVE.wx;
    if(!w) return;
    const span = host.querySelector('span');
    if(!span) return;
    const en = (function(){ try{ return OS.v6.lang() === 'en'; }catch(e){ return false; } })();
    let label = '';
    try{ label = window.LIVE.codeLabel(w.code); }catch(e){}
    if(en) label = WX_EN[label] || label;
    const city = en ? 'Cairo' : 'القاهرة';
    const want = w.temp + '° ' + label + ' · ' + city;
    if(span.textContent.trim() !== want) span.textContent = want;
  }

  function syncStatus(){
    const pct = document.getElementById('lwBattPct');
    const out = lock.querySelector('.lock__battpct');
    if(out && pct && out.textContent !== pct.textContent) out.textContent = pct.textContent;
  }

  function paintDate(){
    const el = document.getElementById('lockDate');
    if(!el) return;
    const d = OS.now();
    const en = (function(){ try{ return OS.v6.lang() === 'en'; }catch(e){ return false; } })();
    const txt = en
      ? d.toLocaleDateString('en-US', {weekday:'long', month:'long', day:'numeric'})
      : d.toLocaleDateString('ar-EG', {weekday:'long', day:'numeric', month:'long'});
    if(el.textContent !== txt) el.textContent = txt;
  }

  function paintNotifs(){
    const host = document.getElementById('lockNotifs');
    if(!host) return;
    const items = [...host.querySelectorAll('.notif')];
    if(!items.length){
      if(!host.querySelector('.lock__empty')){
        host.innerHTML = '<div class="lock__empty"><svg viewBox="0 0 24 24"><path d="M12 22a2.4 2.4 0 002.4-2.2H9.6A2.4 2.4 0 0012 22zm7-5.4l-1.6-1.7V9.6a5.4 5.4 0 00-4.1-5.2V3.6a1.3 1.3 0 10-2.6 0v.8A5.4 5.4 0 006.6 9.6v5.3L5 16.6V18h14z"/></svg>' +
          '<span data-empty>لا توجد إشعارات جديدة</span></div>';
      }
      const sp = host.querySelector('[data-empty]');
      const en = (function(){ try{ return OS.v6.lang() === 'en'; }catch(e){ return false; } })();
      const want = en ? 'No new notifications' : 'لا توجد إشعارات جديدة';
      if(sp && sp.textContent !== want) sp.textContent = want;
      return;
    }
    if(host.querySelector('.lngroup')) return;
    const groups = new Map();
    items.slice(0, 5).forEach(n => {
      const app = (n.querySelector('.notif__head b') || {}).textContent || '';
      if(!groups.has(app)) groups.set(app, []);
      groups.get(app).push(n);
    });
    const frag = document.createDocumentFragment();
    let shown = 0;
    groups.forEach((list, app) => {
      if(shown >= 3) return;
      shown++;
      const wrap = document.createElement('div'); wrap.className = 'lngroup';
      const head = document.createElement('div'); head.className = 'lngroup__h';
      head.innerHTML = '<span></span><span></span>';
      head.firstChild.textContent = app;
      head.lastChild.textContent = list.length > 1 ? String(list.length) : '';
      wrap.appendChild(head);
      list.slice(0, 2).forEach(n => wrap.appendChild(n));
      frag.appendChild(wrap);
    });
    host.innerHTML = '';
    host.appendChild(frag);
  }

  let busy = false;
  const refresh = () => {
    if(busy) return;
    busy = true;
    try { syncStatus(); paintDate(); paintWx(); paintNotifs(); } catch(e){} finally { busy = false; }
  };
  const mo = new MutationObserver(() => { setTimeout(refresh, 0); });
  try{
    new MutationObserver(() => { setTimeout(refresh, 30); }).observe(document.documentElement, {attributes: true, attributeFilter: ['lang']});
  }catch(e){}
  const nh = document.getElementById('lockNotifs');
  if(nh) mo.observe(nh, {childList: true});
  const bh = document.getElementById('lwBattPct');
  if(bh) mo.observe(bh, {childList: true, characterData: true, subtree: true});
  setInterval(refresh, 3000);
  setTimeout(refresh, 300);
  const origPaint = OS.paintClock;
  if(typeof origPaint === 'function'){
    OS.paintClock = function(){ const r = origPaint.apply(this, arguments); setTimeout(refresh, 0); return r; };
  }
  if(OS.v6 && typeof OS.v6.onLang === 'function'){ try{ OS.v6.onLang(refresh); }catch(e){} }
  else { setInterval(paintDate, 4000); }
})();

/* ============ 8d2. account: real sign in, sign out, create, delete ============ */
(function account(){
  const AKEY = 'nova.account';
  const SKEY = 'nova.session';
  const rd = (k) => { try{ return JSON.parse(localStorage.getItem(k) || 'null'); } catch(e){ return null; } };
  const wr = (k, v) => { try{ localStorage.setItem(k, JSON.stringify(v)); } catch(e){} };
  const del = (k) => { try{ localStorage.removeItem(k); } catch(e){} };
  const T = (ar, en) => { try{ return OS.v6.lang() === 'en' ? en : ar; } catch(e){ return ar; } };
  const hex = buf => [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
  async function hash(pw, salt){
    if(!(window.crypto && crypto.subtle)) return 'plain:' + salt + ':' + pw;
    const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(salt + ':' + pw));
    return hex(buf);
  }
  const api = {
    get: () => rd(AKEY),
    session: () => rd(SKEY),
    signedIn(){ const a = rd(AKEY), s2 = rd(SKEY); return !!(a && s2 && s2.email === a.email); },
    async create(name, email, pw){
      const salt = Math.random().toString(36).slice(2, 10);
      wr(AKEY, { name, email, salt, hash: await hash(pw, salt), since: Date.now() });
      wr(SKEY, { email, ts: Date.now() });
      return true;
    },
    async signIn(email, pw){
      const a = rd(AKEY);
      if(!a || a.email.toLowerCase() !== String(email).toLowerCase()) return 'no-account';
      const h = await hash(pw, a.salt);
      if(h !== a.hash) return 'bad-password';
      wr(SKEY, { email: a.email, ts: Date.now() });
      return 'ok';
    },
    signOut(){ del(SKEY); },
    remove(){ del(AKEY); del(SKEY); }
  };
  OS.account = api;

  function paintProfile(){
    const a = api.get(), signed = api.signedIn();
    const name = signed && a ? a.name : T('بدون حساب', 'No account');
    document.querySelectorAll('.profile__meta b').forEach(el => { if(el.textContent !== name) el.textContent = name; });
    const sub = document.querySelector('.profile__meta span');
    if(sub){
      const want = signed && a ? a.email : 'NOVA ID · iCloud · Media';
      if(sub.textContent !== want) sub.textContent = want;
    }
  }
  OS.nvPaintProfile = paintProfile;

  const fmtDate = ts => { try{ return new Date(ts).toLocaleDateString(T('ar-EG','en-GB'), {year:'numeric', month:'long', day:'numeric'}); } catch(e){ return ''; } };

  OS.nvRenderAccount = function(openPage){
    const a = api.get(), signed = api.signedIn();
    const row = (l, v) => '<div class="row"><div class="row__label">' + l + '</div><div class="row__val">' + v + '</div></div>';
    const btn = (id, label, bg) => '<div style="padding:10px 12px"><button id="' + id + '" style="width:100%;padding:13px;border-radius:12px;background:' + bg + ';color:#fff;font-weight:600;font-size:15px">' + label + '</button></div>';
    if(signed && a){
      openPage(T('الحساب', 'Account'),
        '<div class="list" style="margin-top:12px">' +
          row(T('الاسم', 'Name'), a.name) +
          row(T('الإيميل', 'Email'), a.email) +
          row(T('عضو من', 'Member since'), fmtDate(a.since)) +
          row(T('الجهاز', 'Device'), 'NOVA (Web)') +
        '</div>' +
        btn('nvSignOut2', T('تسجيل الخروج', 'Sign Out'), '#0a84ff') +
        btn('nvDelete2', T('حذف الحساب', 'Delete Account'), '#ff453a') +
        '<div class="settings-note">' + T('الحساب محفوظ على الجهاز ده بس. مفيش سيرفر، ومفيش بيانات بتطلع من المتصفح.', 'The account is stored on this device only. There is no server, and nothing leaves the browser.') + '</div>',
        (body, back) => {
          body.querySelector('#nvSignOut2').addEventListener('click', () => {
            OS.novaAlert({ title: T('تسجيل الخروج', 'Sign Out'),
              msg: T('هتخرج من الحساب وترجع لشاشة القفل. كل حاجة على الجهاز هتفضل زي ما هي.', 'You will be signed out and taken to the lock screen. Everything on the device stays as it is.'),
              actions: [{ label: T('إلغاء','Cancel') }, { label: T('اخرج','Sign Out'), danger: true, run: () => {
                api.signOut(); paintProfile();
                const lk = document.getElementById('lock');
                if(lk){ lk.classList.remove('is-unlocked','is-hidden'); document.body.classList.add('is-locked'); }
                OS.toast(T('اتسجل الخروج', 'Signed out'));
                try{ OS.openApp('settings', null); }catch(e){}
              } }] });
          });
          body.querySelector('#nvDelete2').addEventListener('click', () => {
            OS.novaAlert({ title: T('حذف الحساب', 'Delete Account'),
              msg: T('هيتشال حساب "' + a.name + '" من الجهاز ده نهائي. الصور والملفات والتطبيقات هتفضل.', 'The account "' + a.name + '" will be removed from this device for good. Photos, files and apps stay.'),
              actions: [{ label: T('إلغاء','Cancel') }, { label: T('احذف','Delete'), danger: true, run: () => {
                api.remove(); paintProfile();
                OS.toast(T('اتحذف الحساب', 'Account deleted'));
                try{ OS.openApp('settings', null); }catch(e){}
              } }] });
          });
        });
      return;
    }
    const hasAccount = !!a;
    openPage(T('تسجيل الدخول', 'Sign In'),
      '<div class="list" style="margin-top:12px">' +
        '<div class="row"><div class="row__label">' + T('الإيميل', 'Email') + '</div><div class="row__val"><input id="nvEmail" inputmode="email" autocomplete="username" style="width:170px;text-align:end" value="' + (hasAccount ? a.email : '') + '"></div></div>' +
        '<div class="row"><div class="row__label">' + T('كلمة السر', 'Password') + '</div><div class="row__val"><input id="nvPass" type="password" autocomplete="current-password" style="width:150px;text-align:end"></div></div>' +
      '</div>' +
      btn('nvSignIn', T('تسجيل الدخول', 'Sign In'), '#0a84ff') +
      btn('nvCreate', hasAccount ? T('حساب تاني', 'Use another account') : T('إنشاء حساب', 'Create account'), '#3a3d46') +
      '<div class="settings-note">' + T('الحساب محفوظ على الجهاز ده بس، وكلمة السر بتتحفظ مشفّرة (SHA-256). مفيش سيرفر.', 'The account lives on this device only, and the password is stored hashed (SHA-256). There is no server.') + '</div>',
      (body, back) => {
        const email = () => (body.querySelector('#nvEmail').value || '').trim();
        const pass = () => body.querySelector('#nvPass').value || '';
        body.querySelector('#nvSignIn').addEventListener('click', async () => {
          if(!hasAccount){ OS.toast(T('مفيش حساب على الجهاز، اعمل حساب الأول', 'No account on this device yet, create one first')); return; }
          const r = await api.signIn(email(), pass());
          if(r === 'ok'){ paintProfile(); OS.toast(T('أهلاً ' + (api.get() || {}).name, 'Welcome back, ' + (api.get() || {}).name)); try{ OS.openApp('settings', null); }catch(e){} }
          else if(r === 'bad-password'){ OS.toast(T('كلمة السر غلط', 'Wrong password')); }
          else { OS.toast(T('مفيش حساب بالإيميل ده', 'No account with that email')); }
        });
        body.querySelector('#nvCreate').addEventListener('click', () => createPage(openPage));
      });
  };

  function createPage(openPage){
    const row = (l, v) => '<div class="row"><div class="row__label">' + l + '</div><div class="row__val">' + v + '</div></div>';
    openPage(T('إنشاء حساب', 'Create Account'),
      '<div class="list" style="margin-top:12px">' +
        '<div class="row"><div class="row__label">' + T('الاسم', 'Name') + '</div><div class="row__val"><input id="nvNewName" autocomplete="name" style="width:160px;text-align:end"></div></div>' +
        '<div class="row"><div class="row__label">' + T('الإيميل', 'Email') + '</div><div class="row__val"><input id="nvNewEmail" inputmode="email" autocomplete="email" style="width:170px;text-align:end"></div></div>' +
        '<div class="row"><div class="row__label">' + T('كلمة السر', 'Password') + '</div><div class="row__val"><input id="nvNewPass" type="password" autocomplete="new-password" style="width:150px;text-align:end"></div></div>' +
      '</div>' +
      '<div style="padding:10px 12px"><button id="nvCreateGo" style="width:100%;padding:13px;border-radius:12px;background:#0a84ff;color:#fff;font-weight:600;font-size:15px">' + T('إنشاء', 'Create') + '</button></div>' +
      '<div class="settings-note">' + T('كلمة السر ٤ حروف على الأقل. بتتحفظ مشفّرة على الجهاز ده بس.', 'The password needs at least 4 characters. It is stored hashed on this device only.') + '</div>',
      (body) => {
        body.querySelector('#nvCreateGo').addEventListener('click', async () => {
          const n = (body.querySelector('#nvNewName').value || '').trim();
          const e2 = (body.querySelector('#nvNewEmail').value || '').trim();
          const p2 = body.querySelector('#nvNewPass').value || '';
          if(!n){ OS.toast(T('اكتب الاسم', 'Type a name')); return; }
          if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e2)){ OS.toast(T('الإيميل مش صح', 'That email is not valid')); return; }
          if(p2.length < 4){ OS.toast(T('كلمة السر ٤ حروف على الأقل', 'Password needs at least 4 characters')); return; }
          await api.create(n, e2, p2);
          paintProfile();
          OS.toast(T('الحساب اتعمل، أهلاً ' + n, 'Account created, welcome ' + n));
          try{ OS.openApp('settings', null); }catch(err){}
        });
      });
  }

  setTimeout(paintProfile, 900);
  setInterval(paintProfile, 2500);
})();

/* ============ 8e. reset, account: erase, delete, add, sign out ============ */
(function resetAccount(){
  const ACC = 'nova.account';
  const getAcc = () => { try{ return JSON.parse(localStorage.getItem(ACC) || 'null'); } catch(e){ return null; } };
  const setAcc = a => { try{ localStorage.setItem(ACC, JSON.stringify(a)); } catch(e){} };
  const isEn = () => { try{ return OS.v6.lang() === 'en'; } catch(e){ return false; } };
  const T = (ar, en) => isEn() ? en : ar;

  const st = document.createElement('style');
  st.textContent = `
  .nv-ov{position:fixed;inset:0;z-index:2147483000;display:grid;place-items:center;padding:26px;
    background:rgba(0,0,0,.42);-webkit-backdrop-filter:blur(3px);backdrop-filter:blur(3px);}
  .nv-alert{width:100%;max-width:286px;border-radius:16px;overflow:hidden;text-align:center;color:#fff;
    background:rgba(44,44,48,.94);-webkit-backdrop-filter:blur(24px) saturate(180%);backdrop-filter:blur(24px) saturate(180%);
    box-shadow:0 30px 70px rgba(0,0,0,.55);font-family:inherit;}
  .nv-alert__body{padding:18px 18px 14px;}
  .nv-alert__body b{display:block;font-size:16.5px;font-weight:600;letter-spacing:-.01em;}
  .nv-alert__body p{margin:6px 0 0;font-size:12.8px;line-height:1.42;opacity:.82;}
  .nv-alert__body input{width:100%;margin-top:9px;padding:10px 11px;border-radius:10px;border:0;
    background:rgba(255,255,255,.13);color:#fff;font:inherit;font-size:14px;}
  .nv-alert__acts{display:flex;border-top:.5px solid rgba(255,255,255,.16);}
  .nv-alert__acts button{flex:1;padding:13px 8px;font:inherit;font-size:16px;color:#0a84ff;background:none;border:0;}
  .nv-alert__acts button+button{border-left:.5px solid rgba(255,255,255,.16);}
  .nv-alert__acts button.is-danger{color:#ff453a;font-weight:600;}
  .nv-alert__acts button.is-bold{font-weight:600;}
  .nv-alert__acts button:active{background:rgba(255,255,255,.07);}
  `;
  document.head.appendChild(st);

  function box(opt){
    const ov = document.createElement('div'); ov.className = 'nv-ov';
    ov.innerHTML = '<div class="nv-alert" role="alertdialog" aria-modal="true"><div class="nv-alert__body"><b></b><p></p><div class="nv-extra"></div></div><div class="nv-alert__acts"></div></div>';
    ov.querySelector('b').textContent = opt.title;
    ov.querySelector('p').textContent = opt.msg || '';
    if(opt.extra) ov.querySelector('.nv-extra').innerHTML = opt.extra;
    const acts = ov.querySelector('.nv-alert__acts');
    (opt.actions || []).forEach(a => {
      const b = document.createElement('button');
      b.textContent = a.label;
      if(a.danger) b.className = 'is-danger';
      b.addEventListener('click', () => { ov.remove(); try{ if(a.run) a.run(ov); }catch(e){} });
      acts.appendChild(b);
    });
    document.body.appendChild(ov);
    return ov;
  }

  function paintProfile(){
    const a = getAcc();
    const name = a && a.name ? a.name : T('بدون حساب', 'No account');
    document.querySelectorAll('.profile__meta b').forEach(el => {
      if(el.textContent !== name) el.textContent = name;
    });
  }

  function eraseAll(){
    box({
      title: T('مسح كل المحتوى والإعدادات', 'Erase All Content and Settings'),
      msg: T('هيتشال كل حاجة على الجهاز ده: التطبيقات اللي نزّلتها، الصور، الملفات، التذكيرات، الملاحظات، الإعدادات والحساب. مفيش رجوع بعد كده.',
              'This removes everything on this device: downloaded apps, photos, files, reminders, notes, settings and the account. It cannot be undone.'),
      actions: [
        { label: T('إلغاء', 'Cancel') },
        { label: T('امسح', 'Erase'), danger: true, run: () => {
            try{ localStorage.clear(); }catch(e){}
            location.reload();
          } }
      ]
    });
  }

  function deleteAccount(){
    const a = getAcc();
    if(!a){
      box({ title: T('مفيش حساب', 'No account'),
            msg: T('الجهاز ده مش مسجّل بحساب دلوقتي.', 'This device is not signed in to an account.'),
            actions: [{ label: T('تمام', 'OK'), bold: true }] });
      return;
    }
    box({
      title: T('حذف الحساب', 'Delete Account'),
      msg: T('هيتشال حساب "' + a.name + '" من الجهاز ده. الصور والملفات والتطبيقات هتفضل زي ما هي، وأي حساب تاني تقدر تضيفه بعدها.',
              'The account "' + a.name + '" will be removed from this device. Photos, files and apps stay where they are, and you can add another account after.'),
      actions: [
        { label: T('إلغاء', 'Cancel') },
        { label: T('احذف', 'Delete'), danger: true, run: () => {
            try{ localStorage.removeItem(ACC); }catch(e){}
            paintProfile();
            OS.toast(T('اتحذف الحساب من الجهاز', 'Account removed from this device'));
          } }
      ]
    });
  }

  function addAccount(){
    const a = getAcc();
    const ov = box({
      title: T('إضافة حساب', 'Add Account'),
      msg: T('اكتب الاسم والإيميل اللي عايز الجهاز يشتغل بيهم.', 'Enter the name and email this device should use.'),
      extra: '<input id="nvAccName" placeholder="' + T('الاسم', 'Name') + '" autocomplete="off">' +
             '<input id="nvAccMail" placeholder="' + T('الإيميل', 'Email') + '" inputmode="email" autocomplete="off">',
      actions: [
        { label: T('إلغاء', 'Cancel') },
        { label: T('أضف', 'Add'), bold: true, run: (host) => {
            const n = (host.querySelector('#nvAccName').value || '').trim();
            const m = (host.querySelector('#nvAccMail').value || '').trim();
            if(!n){ OS.toast(T('اكتب اسم الأول', 'Type a name first')); return; }
            setAcc({ name: n, email: m || (n.replace(/\s+/g, '.').toLowerCase() + '@nova.id') });
            paintProfile();
            OS.toast(T('الحساب اتضاف', 'Account added'));
            try{ if(OS.openApp) OS.openApp('settings', null); }catch(e){}
            setTimeout(paintProfile, 60);
          } }
      ]
    });
    if(a && a.name){ ov.querySelector('#nvAccName').value = ''; }
    setTimeout(() => { const i = ov.querySelector('#nvAccName'); if(i) i.focus(); }, 60);
  }

  function signOut(){
    box({
      title: T('تسجيل الخروج', 'Sign Out'),
      msg: T('هتخرج من الحساب وترجع لشاشة القفل. كل حاجة على الجهاز هتفضل زي ما هي.',
              'You will be signed out and taken to the lock screen. Everything on the device stays as it is.'),
      actions: [
        { label: T('إلغاء', 'Cancel') },
        { label: T('اخرج', 'Sign Out'), danger: true, run: () => {
            try{ localStorage.setItem('nova.signedout', '1'); }catch(e){}
            const lk = document.getElementById('lock');
            if(lk){ lk.classList.remove('is-unlocked', 'is-hidden'); document.body.classList.add('is-locked'); }
            OS.toast(T('اتسجل الخروج', 'Signed out'));
          } }
      ]
    });
  }

  const CHEV = '<svg class="row__chev" viewBox="0 0 8 13"><path d="M1.4 1l5 5.5-5 5.5"/></svg>';
  const ROWS = () => {
    const signed = (function(){ try{ return OS.account && OS.account.signedIn(); }catch(e){ return false; } })();
    const rows = [];
    rows.push({ id: 'nvAccRow', label: signed ? T('الحساب', 'Account') : T('تسجيل الدخول', 'Sign In'),
      run: () => { try{ OS.openApp('settings', null); const r = document.querySelector('#appview .row.profile, #appview .row[data-open=account]'); if(r) r.click(); }catch(e){} } });
    rows.push({ id: 'nvErase', label: T('مسح كل المحتوى والإعدادات', 'Erase All Content and Settings'), danger: true, run: eraseAll });
    return rows;
  };

  function inject(host){
    if(!host || host.querySelector('#nvResetGroup')) return;
    const head = document.createElement('div');
    head.className = 'listhead'; head.id = 'nvResetGroup';
    head.textContent = T('عام', 'General');
    const list = document.createElement('div');
    list.className = 'list list--grouped';
    const ver = document.createElement('div');
    ver.className = 'row';
    ver.innerHTML = '<div class="row__label">' + T('الإصدار', 'Version') + '</div><div class="row__val">' + BUILD + '</div>';
    list.appendChild(ver);
    ROWS().forEach(r => {
      const row = document.createElement('div');
      row.className = 'row row--tap';
      row.id = r.id;
      row.innerHTML = '<div class="row__ico" style="--g1:' + (r.danger ? '#ff453a' : '#0a84ff') + '">' +
        '<svg viewBox="0 0 24 24"><path d="M12 2.6l8 3.2v6.1c0 4.6-3.2 8.1-8 9.5-4.8-1.4-8-4.9-8-9.5V5.8z" fill="none" stroke="#fff" stroke-width="1.8"/></svg></div>' +
        '<div class="row__label"' + (r.danger ? ' style="color:#ff453a"' : '') + '>' + r.label + '</div>' + CHEV;
      row.addEventListener('click', () => { try{ r.run(); }catch(e){} });
      list.appendChild(row);
    });
    const anchor = host.querySelector('#v5WpRow') || host.querySelector('.listhead');
    if(anchor && anchor.parentElement){ anchor.parentElement.appendChild(head); anchor.parentElement.appendChild(list); }
    else { host.querySelector('.app__body, .app__inner, .app')?.appendChild(head); }
    paintProfile();
  }

  const origSettings = IMPL.settings;
  if(typeof origSettings === 'function'){
    IMPL.settings = function(host, app){
      const r = origSettings.call(this, host, app);
      try{ inject(host); }catch(e){}
      return r;
    };
  }
  setTimeout(() => { try{ paintProfile(); }catch(e){} }, 800);
  OS.novaAlert = box;
})();

/* ============ 8f. settings: the brightness slider never reached the state ============ */
(function settingsFixups(){
  document.addEventListener('input', e => {
    const el = e.target;
    if(!el || !el.dataset || el.dataset.range !== 'brightness') return;
    try{
      const v = Math.min(1, Math.max(0.25, (+el.value) / 100));
      if(OS.state) OS.state.brightness = v;
      if(OS.applyState) OS.applyState();
    }catch(err){}
  }, true);
  // the version row follows whatever the build actually is
  const build = () => {
    try{
      const m = (document.title || '').match(/(\d+(?:\.\d+)?)\s*$/);
      return m ? m[1] : '';
    }catch(e){ return ''; }
  };
  const paint = () => {
    const v = build();
    if(!v) return;
    document.querySelectorAll('.row').forEach(r => {
      const l = r.querySelector('.row__label');
      const val = r.querySelector('.row__val');
      if(l && val && (l.textContent === 'Version' || l.textContent === 'الإصدار')) {
        if(val.textContent !== v) val.textContent = v;
      }
    });
  };
  setInterval(paint, 2000);
  setTimeout(paint, 900);
})();

/* ============ 8g. settings rows: v4 rewrites the body with innerHTML, which
   destroys every handler apps.js bound. Re-attach them here with real pages. ============ */
(function settingsRows(){
  const T = (ar, en) => { try{ return OS.v6.lang() === 'en' ? en : ar; } catch(e){ return ar; } };
  const S = () => window.OS.state;
  const save = () => { try{ OS.saveState(); }catch(e){} };
  const apply = () => { try{ OS.applyState(); OS.syncCC && OS.syncCC(); }catch(e){} };
  const esc = t => String(t == null ? '' : t).replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));

  function openPage(title, html, wire){
    const host = document.querySelector('#appview');
    if(!host) return;
    const app = host.querySelector('.app');
    if(!app) return;
    const body = app.querySelector('.app__body');
    if(!body) return;
    const bar = app.querySelector('.navbar');
    const oldTitle = bar ? bar.querySelector('h1') : null;
    const oldHtml = body.innerHTML;
    body.innerHTML = html;
    if(oldTitle) oldTitle.textContent = title;
    const nb = bar ? bar.querySelector('.navbar__btn') : null;
    if(nb){
      nb.style.cursor = 'pointer';
      nb.dataset.nvBack = '1';
    }
    if(wire) wire(body, () => { body.innerHTML = oldHtml; if(oldTitle) oldTitle.textContent = 'Settings'; OS.openApp('settings', null); });
  }

  const row = (label, val) => '<div class="row"><div class="row__label">' + label + '</div><div class="row__val">' + val + '</div></div>';
  const sw = (on, id) => '<div class="switch ' + (on ? 'is-on' : '') + '" data-nvsw="' + id + '"></div>';
  const note = t => '<div class="settings-note">' + t + '</div>';
  const list = inner => '<div class="list" style="margin-top:12px">' + inner + '</div>';

  OS.nvOpenPage = openPage;
  const PAGES = {
    account: () => { if(OS.nvRenderAccount && OS.nvOpenPage) OS.nvRenderAccount(OS.nvOpenPage); },

    wifi: () => openPage('Wi-Fi',
      list('<div class="row"><div class="row__label">Wi-Fi</div>' + sw(!!S().wifi, 'wifi') + '</div>' +
        '<div class="row"><div class="row__label">' + T('اسم الشبكة', 'Network name') + '</div><div class="row__val"><input id="nvWifiName" style="width:130px;text-align:end" value="' + esc(S().wifiName || 'Wi-Fi') + '"></div></div>') +
      note(T('المتصفح مبيسمحش لأي صفحة تقرا اسم الشبكة الحقيقي. الحالة تحت جاية من navigator.onLine وده حقيقي.', 'The browser does not let a page read the real network name. The status below comes from navigator.onLine, which is real.')) +
      list(row(T('الحالة', 'Status'), (navigator.onLine ? T('متصل', 'Connected') : T('مقفول', 'Offline'))) + row(T('نوع الاتصال', 'Connection'), (navigator.connection && navigator.connection.effectiveType) || '—')),
      (body) => {
        body.querySelector('[data-nvsw="wifi"]').addEventListener('click', e => { S().wifi = !S().wifi; e.currentTarget.classList.toggle('is-on', S().wifi); save(); apply(); });
        body.querySelector('#nvWifiName').addEventListener('input', e => { S().wifiName = e.target.value || 'Wi-Fi'; save(); apply(); });
      }),

    cell: () => openPage('Cellular',
      list(row(T('الحالة', 'Status'), (navigator.onLine ? T('متصل بالإنترنت', 'Online') : T('مقفول', 'Offline'))) +
        row(T('نوع الشبكة', 'Network type'), (navigator.connection && navigator.connection.effectiveType) || T('غير معروف', 'Unknown')) +
        row(T('الطيران', 'Airplane'), S().airplane ? T('مفعّل', 'On') : T('مقفول', 'Off')) ) +
      note(T('نوع الشبكة جاي من navigator.connection، وده أقصى حاجة المتصفح بيسمح بيها.', 'The network type comes from navigator.connection, the most a browser will expose.'))),

    notif: () => openPage(T('الإشعارات', 'Notifications'),
      '<div class="listhead">' + T('السماح بالإشعارات', 'Allow notifications') + '</div>' +
      list([['store','Nova Store'],['camera','Camera'],['photos','Photos'],['timer',T('المؤقت','Timer')],['settings','System'],['weather','Weather']]
        .map(a => '<div class="row"><div class="row__label">' + a[1] + '</div>' + sw(S().notif[a[0]] !== false, 'n_' + a[0]) + '</div>').join('')) +
      note(T('الإشعارات دي جوه NOVA بس. إشعارات النظام الحقيقية محتاجة خدمة Push، ومش متاحة لصفحة على GitHub Pages.', 'These notifications are inside NOVA only. Real system notifications need a push service, which a GitHub Pages page cannot use.')),
      (body) => {
        body.querySelectorAll('[data-nvsw^="n_"]').forEach(el => el.addEventListener('click', () => {
          const k = el.dataset.nvsw.slice(2);
          S().notif[k] = S().notif[k] === false;
          el.classList.toggle('is-on', S().notif[k] !== false);
          save();
        }));
      }),

    sounds: () => openPage(T('الأصوات', 'Sounds'),
      list('<div class="row"><div class="row__label">' + T('أصوات النظام', 'System sounds') + '</div>' + sw(S().sounds !== false, 'sounds') + '</div>') +
      note(T('بيتحكم في نغمة الأصوات جوه NOVA.', 'Controls the sound feedback inside NOVA.')),
      (body) => {
        body.querySelector('[data-nvsw="sounds"]').addEventListener('click', e => {
          S().sounds = S().sounds === false;
          e.currentTarget.classList.toggle('is-on', S().sounds !== false);
          save();
        });
      }),

    wallpaper: () => openPage(T('الخلفية', 'Wallpaper'),
      '<div class="listhead">' + T('اختار خلفية', 'Choose a wallpaper') + '</div>' +
      list(['Aurora','Sunset','Graphite','Lagoon','Sand','Midnight','Nova'].map((w, i) =>
        '<div class="row row--tap" data-nvwp="' + (i + 1) + '"><div class="row__label">' + w + '</div><div class="row__val">' + ((+S().wallpaper || 1) === i + 1 ? '✓' : '') + '</div></div>').join('')),
      (body) => {
        body.querySelectorAll('[data-nvwp]').forEach(r => r.addEventListener('click', () => {
          S().wallpaper = +r.dataset.nvwp; save(); apply();
          body.querySelectorAll('[data-nvwp] .row__val').forEach(v => v.textContent = '');
          r.querySelector('.row__val').textContent = '✓';
          OS.toast(T('اتغيرت الخلفية', 'Wallpaper changed'));
        }));
      }),

    about: () => openPage(T('حول الجهاز', 'About'),
      list(row(T('الاسم', 'Name'), 'NOVA') +
        row(T('الإصدار', 'Version'), (document.title || '').replace(/^NOVA\s*/, '') || '27') +
        row(T('الجهاز', 'Device'), 'NOVA (Web)') +
        row(T('الشاشة', 'Screen'), window.innerWidth + ' × ' + window.innerHeight) +
        row(T('اللغة', 'Language'), T('العربية', 'English')) +
        row(T('المتصفح', 'Browser'), (navigator.userAgent.match(/(Chrome|Safari|Firefox|Edg)\/[\d.]+/) || ['—'])[0])) +
      note(T('البطارية والشبكة والطقس والخرايط بيانات حقيقية.', 'Battery, network, weather and maps are real data.'))),

    storage: () => {
      const items = Object.keys(localStorage).map(k => {
        const v = localStorage.getItem(k) || '';
        return { k, bytes: (k.length + v.length) * 2 };
      }).sort((a, b) => b.bytes - a.bytes);
      const total = items.reduce((n, i) => n + i.bytes, 0);
      openPage(T('التخزين', 'Storage'),
        list(row(T('المستخدم', 'Used'), (total / 1024).toFixed(1) + ' KB')) +
        '<div class="listhead">' + T('مفاتيح محفوظة', 'Saved keys') + '</div>' +
        list(items.slice(0, 12).map(i => row('<span style="font-size:13px">' + esc(i.k) + '</span>', (i.bytes / 1024).toFixed(1) + ' KB')).join('')) +
        note(T('ده كل اللي NOVA محفوظ في المتصفح دلوقتي.', 'This is everything NOVA has stored in the browser right now.')));
    },

    reset: () => openPage(T('مسح بيانات البروتوتايب', 'Reset prototype data'),
      list(row(T('المسح', 'Reset'), '')) +
      note(T('هيتشال كل حاجة محفوظة ويرجع الجهاز جديد.', 'Everything saved will be removed and the device starts fresh.')) +
      '<div style="padding:12px"><button id="nvResetGo" style="width:100%;padding:13px;border-radius:12px;background:#ff453a;color:#fff;font-weight:600">' + T('امسح كل حاجة', 'Erase everything') + '</button></div>',
      (body) => {
        body.querySelector('#nvResetGo').addEventListener('click', () => {
          if(OS.novaAlert){
            OS.novaAlert({ title: T('مسح البيانات', 'Erase data'),
              msg: T('هيتشال كل حاجة محفوظة على الجهاز ده. مفيش رجوع.', 'Everything saved on this device will be removed. It cannot be undone.'),
              actions: [{ label: T('إلغاء', 'Cancel') }, { label: T('امسح', 'Erase'), danger: true, run: () => { try{ localStorage.clear(); }catch(e){} location.reload(); } }] });
          }
        });
      })
  };

  document.addEventListener('click', e => {
    const r = e.target && e.target.closest ? e.target.closest('#appview .row[data-open]') : null;
    if(!r) return;
    const key = r.dataset.open;
    if(!PAGES[key]) return;
    e.stopPropagation();
    e.preventDefault();
    try{ PAGES[key](); }catch(err){}
  }, true);

  document.addEventListener('click', e => {
    const b = e.target && e.target.closest ? e.target.closest('.navbar__btn') : null;
    if(!b || !b.dataset.nvBack) return;
    b.dataset.nvBack = '';
    try{ OS.openApp('settings', null); }catch(err){}
  }, true);
})();

/* ============ 8h. NOVA Search: real search inside the app, links open in Safari ============ */
(function novaSearch(){
  const T = (ar, en) => { try{ return OS.v6.lang() === 'en' ? en : ar; } catch(e){ return ar; } };
  const MAG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.4 15.4L21 21"/></svg>';
  const esc = t => String(t == null ? '' : t).replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const strip = h => String(h || '').replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim();

  function openExternal(url){
    try{ window.open(url, '_blank', 'noopener'); }catch(e){}
    try{ OS.toast(T('اتفتح في تاب جديد', 'Opened in a new tab')); }catch(e){}
  }

  async function search(q){
    const lang = (function(){ try{ return OS.v6.lang() === 'en' ? 'en' : 'ar'; }catch(e){ return 'en'; } })();
    const out = { q, results: [], answer: null, error: null };
    try{
      const ddg = await fetch('https://api.duckduckgo.com/?q=' + encodeURIComponent(q) + '&format=json&no_html=1&skip_disambig=1');
      if(ddg.ok){
        const j = await ddg.json();
        if(j.AbstractText){
          out.answer = { text: j.AbstractText, url: j.AbstractURL || '', source: j.AbstractSource || 'DuckDuckGo' };
        }
        (j.RelatedTopics || []).slice(0, 4).forEach(t => {
          if(t.Text && t.FirstURL) out.results.push({ title: t.Text.split(' - ')[0].slice(0, 90), snippet: t.Text.slice(0, 160), url: t.FirstURL, source: 'DuckDuckGo' });
        });
      }
    }catch(e){}
    try{
      const w = await fetch('https://' + lang + '.wikipedia.org/w/api.php?action=query&list=search&srsearch=' +
        encodeURIComponent(q) + '&format=json&origin=*&srlimit=6');
      if(w.ok){
        const j = await w.json();
        ((j.query && j.query.search) || []).forEach(r => {
          out.results.push({
            title: r.title,
            snippet: strip(r.snippet).slice(0, 170),
            url: 'https://' + lang + '.wikipedia.org/wiki/' + encodeURIComponent(r.title.replace(/ /g, '_')),
            source: 'Wikipedia'
          });
        });
      }
    }catch(e){ out.error = 'wiki'; }
    return out;
  }

  IMPL.novaSearch = function(host){
    host.innerHTML = '<div class="app"><div class="navbar navbar--big"><div class="navbar__top">' +
      '<div class="navbar__btn"></div><div class="navbar__btn navbar__btn--right"></div></div><h1>NOVA Search</h1></div>' +
      '<div class="app__body" style="background:var(--bg2)">' +
        '<div style="padding:12px 14px 4px"><div style="display:flex;gap:8px;align-items:center;background:var(--card);border-radius:14px;padding:10px 12px">' +
          '<span style="width:18px;height:18px;opacity:.5;flex:0 0 auto">' + MAG + '</span>' +
          '<input id="nvq" placeholder="' + T('ابحث في الويب', 'Search the web') + '" autocomplete="off" style="flex:1;border:0;background:transparent;color:var(--ink);font-size:15px">' +
          '<button id="nvgo" style="color:#0a84ff;font-weight:600;font-size:14px">' + T('ابحث', 'Go') + '</button>' +
        '</div></div>' +
        '<div id="nvOut" style="padding:8px 14px 24px"></div>' +
      '</div></div>';

    const q = host.querySelector('#nvq'), go = host.querySelector('#nvgo'), out = host.querySelector('#nvOut');

    const hint = () => {
      out.innerHTML = '<div style="margin-top:26px;text-align:center;opacity:.6;font-size:13px;line-height:1.7">' +
        T('اكتب أي حاجة فوق. النتايج بتظهر هنا، وأي لينك بيفتح في تاب جديد.', 'Type anything above. Results show up here, and any link opens in a new tab.') + '</div>' +
        '<div style="display:flex;gap:8px;margin-top:18px;flex-wrap:wrap;justify-content:center">' +
          ['القاهرة', 'NOVA', 'أخبار التكنولوجيا'].map(t => '<button data-q="' + t + '" style="padding:8px 12px;border-radius:20px;background:var(--fill);font-size:13px">' + t + '</button>').join('') +
        '</div>';
      out.querySelectorAll('[data-q]').forEach(b => b.addEventListener('click', () => { q.value = b.dataset.q; run(); }));
    };

    const render = (res) => {
      let html = '';
      if(res.answer){
        html += '<div class="list" style="margin-bottom:12px"><div class="row" style="display:block;padding:12px">' +
          '<div style="font-size:12px;opacity:.6;margin-bottom:4px">' + esc(res.answer.source) + '</div>' +
          '<div style="font-size:14.5px;line-height:1.55">' + esc(res.answer.text) + '</div></div></div>';
      }
      if(res.results.length){
        html += '<div class="listhead">' + T('نتايج', 'Results') + ' · ' + res.results.length + '</div><div class="list">' +
          res.results.map((r, i) => '<div class="row row--tap" data-i="' + i + '" style="display:block;padding:12px">' +
            '<div style="font-size:15px;font-weight:600;color:#0a84ff">' + esc(r.title) + '</div>' +
            '<div style="font-size:12.5px;opacity:.72;line-height:1.5;margin-top:3px">' + esc(r.snippet) + '</div>' +
            '<div style="font-size:11px;opacity:.45;margin-top:4px">' + esc(r.source) + '</div></div>').join('') + '</div>';
      } else if(!res.answer){
        html += '<div style="margin-top:20px;text-align:center;opacity:.6;font-size:13px">' + T('مفيش نتايج للبحث ده.', 'No results for that search.') + '</div>';
      }
      html += '<div style="padding:16px 0 8px"><button id="nvGoogle" style="width:100%;padding:13px;border-radius:12px;background:var(--card);font-weight:600;font-size:14.5px">' +
        T('افتح في جوجل', 'Open in Google') + '</button></div>';
      out.innerHTML = html;
      out.querySelectorAll('[data-i]').forEach(el => el.addEventListener('click', () => {
        const r = res.results[+el.dataset.i];
        if(r) openExternal(r.url);
      }));
      const g = out.querySelector('#nvGoogle');
      if(g) g.addEventListener('click', () => openExternal('https://www.google.com/search?q=' + encodeURIComponent(res.q)));
    };

    const run = async () => {
      const term = (q.value || '').trim();
      if(!term) return;
      out.innerHTML = '<div style="margin-top:26px;text-align:center;opacity:.6;font-size:13px">' + T('بيدوّر…', 'Searching…') + '</div>';
      const res = await search(term);
      render(res);
    };

    go.addEventListener('click', run);
    q.addEventListener('keydown', e => { if(e.key === 'Enter'){ e.preventDefault(); run(); } });
    hint();
  };

  /* register NOVA Search as a real app so the home grid and OS.openApp handle it */
  const APP = {id:'novaSearch', name:'NOVA Search', ar:'NOVA Search', g1:'#0a84ff', g2:'#5e5ce6', icon:'search'};
  try{
    const ic = window.NOVA && NOVA.ICON;
    if(ic && !ic.search) ic.search = () => '<circle cx="10.5" cy="10.5" r="6.6" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round"/><path d="M15.4 15.4L20.6 20.6" stroke="#fff" stroke-width="2.2" stroke-linecap="round"/>';
  }catch(e){}
  try{
    if(window.NOVA && NOVA.ALL_APPS && !NOVA.ALL_APPS.some(a => a && a.id === 'novaSearch')){ NOVA.ALL_APPS.push(APP); NOVA.APPS.push(APP); }
  }catch(e){}
  function ensureHome(){
    try{
      const H = OS.home;
      if(!H || !Array.isArray(H.pages) || !H.pages.length) return;
      if(H.pages.some(p => Array.isArray(p) && p.indexOf('novaSearch') >= 0)) return;
      H.pages[0].push('novaSearch');
      try{ if(OS.lsSet) OS.lsSet('nova.home.v3', H); }catch(e){}
      try{ if(OS.renderHome) OS.renderHome(); }catch(e){}
    }catch(e){}
  }
  setTimeout(ensureHome, 700);
})();

/* ============ 9. an app can never open blank or crash silently ============ */
(function appSafetyNet(){
  const navBar = NOVA.navBar;
  const T = (ar, en) => ((OS.v6 && OS.v6.lang && OS.v6.lang() === 'en') ? en : ar);
  Object.keys(IMPL).forEach(k => {
    const orig = IMPL[k];
    if(typeof orig !== 'function' || orig.__v6safe) return;
    const wrapped = function(host){
      try{
        return orig.apply(this, arguments);
      }catch(e){
        try{
          const a = window.appById(k);
          const name = a ? a.name : k;
          if(host && host.innerHTML !== undefined){
            host.innerHTML = '<div class="app">' + navBar(name, {big:true}) +
              '<div class="app__body"><div class="v7-empty"><b>' + T('تعذّر فتح هذا التطبيق', 'This app could not open') + '</b>' +
              T('حدث خطأ داخلي. اخرج وارجع تاني، ولو المشكلة فضلت قول ليّ.', 'An internal error happened. Close and reopen; if it persists, tell me.') +
              '</div></div></div>';
          }
        }catch(err){}
      }
    };
    wrapped.__v6safe = true;
    IMPL[k] = wrapped;
  });
})();

if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
else start();
setTimeout(start, 1000);
})();
