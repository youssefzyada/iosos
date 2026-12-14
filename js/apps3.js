/* NOVA 3 - Mail, Files, Stocks, Books, Health, Wallet */
(function(){
'use strict';
const IMPL = window.IMPL;
const esc = window.escapeHTML;
const el = window.el;
const navBar = window.NOVA.navBar;
const fmtBytes = window.NOVA.fmtBytes;

/* ---------- Mail ---------- */
const MAILS = [
  {id:'m1', from:'Instinct', addr:'hello@instinct.app', sub:'NOVA v3 is live', when:'9:41',
   body:'يوسف، النسخة التالتة اتنشرت على الرابط بتاعك.\n\nاللي اتغير:\n• بلور حقيقي في Control Center ومركز الإشعارات\n• أنيميشن spring للتطبيقات\n• طقس حقيقي للقاهرة + خرايط OpenStreetMap\n• بطارية وشبكة من المتصفح نفسه\n\nجرّبها على الموبايل وقولي رأيك.', unread:true, g:['#0a84ff','#0060df']},
  {id:'m2', from:'Sara Hassan', addr:'sara.h@studio.co', sub:'ملاحظات على الأيقونات', when:'8:12',
   body:'هلا يوسف،\n\nشوفت الأيقونات الجديدة. التدرجات واللمعة فوق خلوها شكلها رسمي أكتر بكتير من الـ glyphs المسطحة.\n\nملاحظة واحدة: أيقونة الصور يتيمه في الليل شوية، ممكن نرفع السطوع ٥٪.\n\nسارة', unread:true, g:['#ff9f0a','#ff6a00']},
  {id:'m3', from:'GitHub', addr:'noreply@github.com', sub:'[youssefzyada/iosos] Deploy succeeded', when:'7:58',
   body:'Your site is live at https://youssefzyada.github.io/iosos/\n\nBuild: main @ 10d61ab\nStatus: success', unread:false, g:['#3a3a3c','#0c0c0d']},
  {id:'m4', from:'Nova Store', addr:'store@nova.os', sub:'٣ تطبيقات جديدة', when:'أمس',
   body:'أضفنا TikTok وGmail وخرايط جوجل لمتجر NOVA.\n\nكلهم بيفتحوا في تاب جديد في المتصفح، وتسجيل الدخول بيحصل هناك بأمان.', unread:false, g:['#0a84ff','#5e5ce6']},
  {id:'m5', from:'Ahmed Mostafa', addr:'a.mostafa@mail.eg', sub:'مكالمة بكرة', when:'أمس',
   body:'يوسف،\n\nينفع نتكلم بكرة ١٠ الصبح عن الديمو؟ محتاج أشوف النسخة الجديدة قبل العرض.\n\nأحمد', unread:false, g:['#34c759','#0f9d58']},
  {id:'m6', from:'Apple', addr:'no_reply@apple.com', sub:'إيصال شراء', when:'١٤ ديسمبر',
   body:'شكراً لشرائك.\n\nالمنتج: iCloud+ 50GB\nالمبلغ: 0.99 USD\nالتاريخ: 14 ديسمبر 2026\n\nده إيصال تجريبي جوه NOVA.', unread:false, g:['#8e8e93','#5c5c61']},
  {id:'m7', from:'Cairo Weather', addr:'alerts@wx.eg', sub:'تحذير: رياح قوية الجمعة', when:'١٣ ديسمبر',
   body:'متوقع رياح شمالية غربية بسرعة ٣٥ كم/س يوم الجمعة من ٢ الظهر لـ ٨ بالليل.\n\nخد حذرك لو راكب موتوسيكل.', unread:false, g:['#5ec8ff','#0a7cff']},
  {id:'m8', from:'Spotify', addr:'no-reply@spotify.com', sub:'Your 2026 wrapped', when:'١٢ ديسمبر',
   body:'شوف أكتر أغاني سمعتها في ٢٠٢٦.', unread:false, g:['#32d74b','#0a8a2f']}
];
IMPL.mail = function(host){
  function list(){
    const unread = MAILS.filter(m => m.unread).length;
    host.innerHTML = '<div class="app">' + navBar('Mail', {big:true, right:'<span style="font-size:17px;color:var(--tint)">' + (unread ? unread + ' جديد' : 'تحديث') + '</span>'}) +
      '<div class="app__body"><div class="listhead" style="padding-top:4px">Inbox · ' + MAILS.length + '</div>' +
      '<div class="list">' + MAILS.map(m => '<button class="mail__row ' + (m.unread ? 'is-unread' : '') + '" data-m="' + m.id + '">' +
        (m.unread ? '<span class="mail__dot"></span>' : '') +
        '<div class="mail__av" style="--g1:' + m.g[0] + ';--g2:' + m.g[1] + '">' + esc(m.from.slice(0, 1)) + '</div>' +
        '<div class="mail__meta"><div class="mail__top"><b>' + esc(m.from) + '</b><span>' + esc(m.when) + '</span></div>' +
        '<div class="mail__sub">' + esc(m.sub) + '</div><div class="mail__snip">' + esc(m.body.split('\n')[0]) + '</div></div></button>').join('') + '</div>' +
      '<div class="settings-note">صندوق وارد تجريبي بيتحرك جوه NOVA. مفيش ربط بحساب بريد حقيقي، عشان كده مفيش إرسال بريد من هنا.</div></div></div>';
    host.querySelectorAll('[data-m]').forEach(b => b.addEventListener('click', () => open(b.dataset.m)));
    host.querySelector('.navbar__btn--right').addEventListener('click', () => { window.OS.toast('الصندوق محدّث'); });
  }
  function open(id){
    const m = MAILS.find(x => x.id === id);
    m.unread = false;
    const p = el('<div class="app app--push">' + navBar('', {back:true}) +
      '<div class="app__body"><div class="mail__hdr"><b>' + esc(m.sub) + '</b>' +
      '<div>' + esc(m.from) + ' · ' + esc(m.addr) + '</div><div>' + esc(m.when) + '</div></div>' +
      '<div class="mail__body">' + esc(m.body) + '</div>' +
      '<div class="mail__tools"><button class="store__btn" style="flex:1;height:38px" data-reply>رد</button>' +
      '<button class="store__btn" style="flex:1;height:38px;background:var(--fill);color:var(--ink)" data-arch>أرشفة</button></div></div></div>');
    host.appendChild(p);
    p.querySelector('[data-back]').addEventListener('click', () => { p.remove(); list(); });
    p.querySelector('[data-reply]').addEventListener('click', () => window.OS.toast('الرد محتاج حساب بريد متصل'));
    p.querySelector('[data-arch]').addEventListener('click', () => { p.remove(); list(); window.OS.toast('اتأرشف'); });
  }
  list();
};

/* ---------- Files (real localStorage) ---------- */
IMPL.files = function(host){
  let tab = 'all';
  function render(){
    const st = window.LIVE.storage();
    const photoCount = (() => { try{ return JSON.parse(localStorage.getItem('nova.photos.v2') || '[]').length; }catch(e){ return 0; } })();
    const notes = (() => { try{ return JSON.parse(localStorage.getItem('ios.notes.v1') || '[]').length; }catch(e){ return 0; } })();
    const files = st.items.map(it => ({
      key:it.key, bytes:it.bytes,
      name: it.key.replace(/^nova\./, '').replace(/^ios\./, '') + '.json',
      kind: it.key.indexOf('photos') > -1 ? 'photos' : it.key.indexOf('notes') > -1 ? 'notes' : it.key.indexOf('reminders') > -1 ? 'rem' : it.key.indexOf('settings') > -1 ? 'gear' : 'doc',
      where: it.key.indexOf('nova.photos') === 0 ? 'iCloud Drive' : 'On My Phone'
    }));
    const shown = files.filter(f => tab === 'all' || (tab === 'cloud' ? f.where === 'iCloud Drive' : f.where === 'On My Phone'));
    const groups = {};
    shown.forEach(f => { (groups[f.where] = groups[f.where] || []).push(f); });
    host.innerHTML = '<div class="app">' + navBar('Files', {big:true}) +
      '<div class="app__body">' +
      '<div class="files__seg"><button data-t="all" class="' + (tab === 'all' ? 'on' : '') + '">الكل</button>' +
      '<button data-t="cloud" class="' + (tab === 'cloud' ? 'on' : '') + '">iCloud Drive</button>' +
      '<button data-t="local" class="' + (tab === 'local' ? 'on' : '') + '">On My Phone</button></div>' +
      '<div class="hl__card" style="margin-top:2px"><div style="display:flex;justify-content:space-between;font-size:13px">' +
      '<span style="color:var(--ink2)">مستخدم</span><b dir="ltr" style="unicode-bidi:isolate">' + fmtBytes(st.total) + ' / 5 MB</b></div>' +
      '<div class="storage-bar" style="margin:8px 0 0"><i style="width:' + Math.min(100, st.total / 5242880 * 100).toFixed(1) + '%;background:#0a84ff"></i></div></div>' +
      Object.keys(groups).map(g => '<div class="listhead">' + g + '</div><div class="list">' + groups[g].map(f =>
        '<button class="file-row" data-f="' + esc(f.key) + '"><span class="ic"><svg viewBox="0 0 24 24">' +
        (f.kind === 'photos' ? '<path d="M4 5.5A2.5 2.5 0 016.5 3h11A2.5 2.5 0 0120 5.5v13a2.5 2.5 0 01-2.5 2.5h-11A2.5 2.5 0 014 18.5z"/><circle cx="9" cy="10" r="1.8" fill="#fff"/><path d="M5 17l5-4.4 4 3.2 3-2.2 2 1.8" stroke="#fff" stroke-width="1.6" fill="none"/>' :
         f.kind === 'notes' ? '<rect x="5" y="3" width="14" height="18" rx="2.5"/>' :
         f.kind === 'rem' ? '<circle cx="7" cy="8" r="2"/><circle cx="7" cy="16" r="2"/><rect x="11" y="7" width="8" height="2" rx="1"/><rect x="11" y="15" width="6" height="2" rx="1"/>' :
         f.kind === 'gear' ? '<circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" stroke-width="2.4"/><circle cx="12" cy="12" r="3"/>' :
         '<path d="M6 3h8l4 4v14a1 1 0 01-1 1H6a1 1 0 01-1-1V4a1 1 0 011-1z"/>') +
        '</svg></span><span><b>' + esc(f.name) + '</b><span>' + f.where + '</span></span><em>' + fmtBytes(f.bytes) + '</em></button>').join('') + '</div>').join('') +
      '<div class="listhead">مكتبة الصور</div><div class="list"><button class="file-row" data-info="photos"><span class="ic"><svg viewBox="0 0 24 24"><path d="M4 5.5A2.5 2.5 0 016.5 3h11A2.5 2.5 0 0120 5.5v13a2.5 2.5 0 01-2.5 2.5h-11A2.5 2.5 0 014 18.5z"/></svg></span>' +
      '<span><b>Photos</b><span>' + photoCount + ' صورة حقيقية</span></span><em>' + photoCount + '</em></button>' +
      '<button class="file-row" data-info="notes"><span class="ic"><svg viewBox="0 0 24 24"><rect x="5" y="3" width="14" height="18" rx="2.5"/></svg></span>' +
      '<span><b>Notes</b><span>' + notes + ' ملاحظة</span></span><em>' + notes + '</em></button></div>' +
      '<div class="settings-note">الملفات دي هي مفاتيح <b>localStorage</b> الحقيقية في المتصفح، بأحجامها الحقيقية بالبايت. دوس على أي ملف تشوف محتواه.</div>' +
      '</div></div>';
    host.querySelectorAll('[data-t]').forEach(b => b.addEventListener('click', () => { tab = b.dataset.t; render(); }));
    host.querySelectorAll('[data-f]').forEach(b => b.addEventListener('click', () => {
      const k = b.dataset.f;
      let v = '';
      try{ v = localStorage.getItem(k) || ''; }catch(e){}
      let pretty = v;
      try{ pretty = JSON.stringify(JSON.parse(v), null, 1); }catch(e){}
      window.OS.sheet('<div class="sheet__grab"></div><h3>' + esc(k) + '</h3><p>' + fmtBytes((k.length + v.length) * 2) + '</p>' +
        '<pre style="white-space:pre-wrap;word-break:break-word;font-size:11.5px;line-height:1.5;max-height:44vh;overflow:auto;margin:12px 0 0;color:rgba(255,255,255,.8)">' + esc(pretty.slice(0, 4000)) + '</pre>' +
        '<div class="sheet__btns"><button data-close>تم</button></div>');
    }));
    host.querySelectorAll('[data-info]').forEach(b => b.addEventListener('click', () => {
      const k = b.dataset.info;
      window.OS.openApp(k === 'photos' ? 'photos' : 'notes', null);
    }));
  }
  render();
};

/* ---------- Stocks (real crypto + demo equities) ---------- */
const EQUITY = [
  {sym:'AAPL', name:'Apple', px:284.31, chg:1.24, seed:3},
  {sym:'MSFT', name:'Microsoft', px:512.88, chg:-0.42, seed:7},
  {sym:'NVDA', name:'NVIDIA', px:196.04, chg:2.87, seed:11},
  {sym:'TSLA', name:'Tesla', px:441.62, chg:-1.85, seed:5},
  {sym:'^CASE30', name:'EGX 30', px:38214.7, chg:0.63, seed:9},
  {sym:'^GSPC', name:'S&P 500', px:6842.19, chg:0.31, seed:13}
];
function spark(seed, up){
  const n = 26, pts = [];
  let v = 50;
  for(let i = 0; i < n; i++){
    v += Math.sin((i + seed) * 1.7) * 6 + Math.sin((i + seed) * 0.6) * 4 + (up ? 0.9 : -0.7);
    pts.push(Math.max(6, Math.min(94, v)));
  }
  const d = pts.map((p, i) => (i ? 'L' : 'M') + (i / (n - 1) * 100).toFixed(1) + ' ' + (100 - p).toFixed(1)).join(' ');
  const col = up ? '#32d74b' : '#ff453a';
  return '<svg viewBox="0 0 100 100" preserveAspectRatio="none"><path d="' + d + '" fill="none" stroke="' + col + '" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke"/></svg>';
}
IMPL.stocks = function(host){
  const L = window.LIVE;
  function render(){
    if(!host.isConnected) return;
    const crypto = (L.crypto || []).map((c, i) => ({
      sym:{bitcoin:'BTC', ethereum:'ETH', solana:'SOL', binancecoin:'BNB'}[c.id] || c.id.slice(0, 4).toUpperCase(),
      name:{bitcoin:'Bitcoin', ethereum:'Ethereum', solana:'Solana', binancecoin:'BNB'}[c.id] || c.id,
      px:c.usd, chg:c.chg || 0, real:true, seed:i * 4 + 2
    }));
    const rows = crypto.concat(EQUITY);
    host.innerHTML = '<div class="stk"><div class="stk__head"><h1>Stocks</h1>' +
      '<p>' + (crypto.length ? 'أسعار الكريبتو حقيقية من CoinGecko' : 'بيتم تحميل الأسعار...') + '</p></div>' +
      '<div class="stk__list">' + rows.map(r => {
        const up = r.chg >= 0;
        return '<button class="stk__row" data-s="' + esc(r.sym) + '"><div class="stk__sym"><b>' + esc(r.sym) + '</b><span>' + esc(r.name) + '</span></div>' +
          '<div class="stk__spark">' + spark(r.seed, up) + '</div>' +
          '<div class="stk__px"><b>' + (r.px >= 1000 ? r.px.toLocaleString('en-US', {maximumFractionDigits:0}) : r.px.toFixed(2)) + '</b>' +
          '<span class="' + (up ? 'up' : 'down') + '">' + (up ? '+' : '') + r.chg.toFixed(2) + '%' + (r.real ? '<i class="stk__badge">LIVE</i>' : '') + '</span></div></button>';
      }).join('') + '</div></div>';
    host.querySelectorAll('[data-s]').forEach(b => b.addEventListener('click', () => {
      const r = rows.find(x => x.sym === b.dataset.s);
      window.OS.sheet('<div class="sheet__grab"></div><h3>' + esc(r.sym) + ' · ' + esc(r.name) + '</h3>' +
        '<p style="font-size:30px;color:#fff;margin-top:8px">' + (r.px >= 1000 ? r.px.toLocaleString('en-US', {maximumFractionDigits:0}) : r.px.toFixed(2)) + ' USD</p>' +
        '<p class="' + (r.chg >= 0 ? 'up' : 'down') + '" style="font-size:14px">' + (r.chg >= 0 ? '+' : '') + r.chg.toFixed(2) + '% خلال ٢٤ ساعة</p>' +
        '<div class="stk__chart">' + spark(r.seed, r.chg >= 0) + '</div>' +
        '<p style="margin-top:10px">' + (r.real ? 'السعر ده حقيقي وجاي من CoinGecko دلوقتي.' : 'الأسهم دي بيانات توضيحية جوه البروتوتايب، مش أسعار حقيقية.') + '</p>' +
        '<div class="sheet__btns"><button data-close>تم</button></div>');
    }));
  }
  render();
  L.loadCrypto();
  L.on(render);
};

/* ---------- Books ---------- */
const BOOKS = [
  {t:'الطريق إلى الشمس', a:'يوسف زيادة', g:['#ffb457','#d95d00'], txt:['كانت الشمس بتغيب ورا المباني، والنور بيتسرب بينها زي خيوط دهب. وقف على الكوبري وافتكر أول مرة شاف فيها القاهرة من فوق.','المدينة مش بتنام، بس بتغيّر إيقاعها. من دوشة النهار لهدوء الفجر اللي بيبان فيه النيل كأنه مرايا.','كتب في نوتة صغيرة: "أي حاجة كبيرة بتبدأ بحاجة صغيرة، وأنا لسه في الأول".']},
  {t:'Midnight Signals', a:'Neon Cairo', g:['#7a1fff','#0b1a4a'], txt:['The city hummed at 3 a.m. and the radio found a station that should not exist.','Static, then a voice reading numbers in a language she almost understood.','She wrote them down. That was the mistake.']},
  {t:'حكايات من الشارع', a:'سارة حسن', g:['#34c759','#0a5c33'], txt:['في الشارع اللي ورا الجامع، فيه راجل بيبيع كنافة كل يوم بعد العصر.','الناس بتقف في طابور من غير ما حد يزق. كله عارف إن الكنافة بتخلص في نص ساعة.','حكايات صغيرة، بس هي اللي بتفضل في الدماغ.']},
  {t:'The Quiet Algorithm', a:'A. Mostafa', g:['#5e5ce6','#1a1750'], txt:['Every system has a moment where it chooses to be simple.','Most engineers never find it. They keep adding.','The ones who find it delete more than they write.']},
  {t:'صندوق ألوان', a:'مريم', g:['#ff2d55','#5c0722'], txt:['فيه صندوق في أوضة جدتي مليان ألوان خشب، كل واحد قصير من كتر الاستخدام.','لما بسألها ليه مش بتشتري جديد، بتقول: "الألوان القصيرة دي اللي رسمت بيها أحلى حاجة".','']},
  {t:'Cairo at 40°', a:'Nile Delta', g:['#ffd60a','#c17a00'], txt:['August is not a month here, it is a decision you make every morning.','Walk before nine or do not walk at all.','The city is honest about it. So are the people.']}
];
IMPL.books = function(host){
  host.innerHTML = '<div class="app">' + navBar('Books', {big:true}) + '<div class="app__body">' +
    '<div class="books__hero"><div><b>اقرأ ١٥ دقيقة النهاردة</b><span>٣ كتب في "بتقراها" دلوقتي</span></div></div>' +
    '<div class="listhead">مكتبتك</div><div class="books__shelf">' + BOOKS.map((b, i) =>
      '<button class="book" data-b="' + i + '"><div class="book__cov" style="background:linear-gradient(150deg,' + b.g[0] + ',' + b.g[1] + ')">' +
      '<b>' + esc(b.t) + '</b><span>' + esc(b.a) + '</span></div><p>' + esc(b.t) + '</p><span>' + esc(b.a) + '</span></button>').join('') + '</div>' +
    '<div class="listhead">بتقراها</div><div class="list">' +
    BOOKS.slice(0, 2).map((b, i) => '<button class="row row--tap" data-b="' + i + '"><div class="row__ico" style="--g1:' + b.g[0] + ';--g2:' + b.g[1] + '"></div>' +
      '<div class="row__label">' + esc(b.t) + '</div><div class="row__val">' + (i ? '12%' : '34%') + '</div></button>').join('') + '</div></div></div>';
  host.querySelectorAll('[data-b]').forEach(b => b.addEventListener('click', () => read(+b.dataset.b)));
  function read(i){
    const b = BOOKS[i];
    const p = el('<div class="reader">' + navBar('', {back:true}) +
      '<div class="reader__body"><h2>' + esc(b.t) + '</h2><div style="font-size:12.5px;color:var(--ink2);margin-bottom:16px">' + esc(b.a) + '</div>' +
      b.txt.map(t => '<p>' + esc(t) + '</p>').join('') +
      '<p style="color:var(--ink3);font-size:13px">— نهاية المقتطف —</p></div></div>');
    host.appendChild(p);
    p.querySelector('[data-back]').addEventListener('click', () => p.remove());
  }
};

/* ---------- Health ---------- */
IMPL.health = function(host){
  const ring = (r, pct, col, w) => {
    const c = 2 * Math.PI * r;
    return '<circle cx="52" cy="52" r="' + r + '" fill="none" stroke="' + col + '" stroke-opacity=".18" stroke-width="' + w + '"/>' +
      '<circle cx="52" cy="52" r="' + r + '" fill="none" stroke="' + col + '" stroke-width="' + w + '" stroke-linecap="round" ' +
      'stroke-dasharray="' + c.toFixed(1) + '" stroke-dashoffset="' + (c * (1 - pct)).toFixed(1) + '" transform="rotate(-90 52 52)"/>';
  };
  const bars = (seed, n) => {
    let out = '';
    for(let i = 0; i < n; i++){
      const h = 18 + Math.abs(Math.sin((i + seed) * 1.3)) * 60;
      out += '<rect x="' + (i * 8 + 2) + '" y="' + (72 - h) + '" width="5" height="' + h + '" rx="2.5" fill="url(#hgrad)"/>';
    }
    return out;
  };
  host.innerHTML = '<div class="app hl">' + navBar('Health', {big:true}) + '<div class="app__body">' +
    '<div class="hl__card"><div class="hl__rings"><svg viewBox="0 0 104 104">' +
    ring(44, 0.78, '#ff2d55', 9) + ring(32, 0.62, '#a4f55c', 9) + ring(20, 0.91, '#5ee0ff', 9) + '</svg>' +
    '<div class="hl__legend"><div><span><i style="background:#ff2d55"></i>حركة</span><b>412/520</b></div>' +
    '<div><span><i style="background:#a4f55c"></i>تمرين</span><b>19/30</b></div>' +
    '<div><span><i style="background:#5ee0ff"></i>وقوف</span><b>11/12</b></div></div></div></div>' +
    '<div class="hl__row" style="margin:0 14px"><div class="hl__stat"><h6><svg viewBox="0 0 24 24"><path d="M13 2L4 14h6l-1 8 9-12h-6z"/></svg>خطوات</h6><b>7,842</b><p>هدف 10,000</p></div>' +
    '<div class="hl__stat"><h6><svg viewBox="0 0 24 24"><path d="M12 20S4 14.6 4 9.4A4.4 4.4 0 0112 7a4.4 4.4 0 018 2.4C20 14.6 12 20 12 20z"/></svg>النبض</h6><b>68<small>bpm</small></b><p>آخر قياس ٩:١٢</p></div></div>' +
    '<div class="hl__card"><div style="display:flex;justify-content:space-between;font-size:13px;margin-bottom:6px"><b>الخطوات · ٧ أيام</b><span style="color:var(--ink2)">متوسط 6,910</span></div>' +
    '<div class="hl__chart"><svg viewBox="0 0 100 76" preserveAspectRatio="none"><defs><linearGradient id="hgrad" x1="0" y1="1" x2="0" y2="0">' +
    '<stop offset="0" stop-color="#ff2d55" stop-opacity=".45"/><stop offset="1" stop-color="#ff2d55"/></linearGradient></defs>' + bars(3, 7) + '</svg></div></div>' +
    '<div class="hl__card"><div style="font-size:13px;font-weight:600;margin-bottom:8px">النوم · آخر ليلة</div>' +
    '<div style="display:flex;gap:3px;height:26px;border-radius:7px;overflow:hidden">' +
    '<i style="flex:1.2;background:#5e5ce6"></i><i style="flex:2.4;background:#3a3a9e"></i><i style="flex:1.4;background:#5e5ce6"></i><i style="flex:2;background:#3a3a9e"></i><i style="flex:1;background:#5e5ce6"></i></div>' +
    '<div style="display:flex;justify-content:space-between;font-size:11px;color:var(--ink2);margin-top:6px"><span>١٢:٤٠ ص</span><span>٧:١٠ ص · ٦س ٣٠د</span></div></div>' +
    '<div class="hl__note">بيانات الصحة هنا توضيحية جوه البروتوتايب. المتصفح مبيوصلش لحساسات الموبايل أو بيانات HealthKit.</div>' +
    '</div></div>';
};

/* ---------- Wallet ---------- */
IMPL.wallet = function(host){
  const TX = [
    {n:'Uber', s:'النهاردة · ٩:٠٤', v:'-84.00', ic:'U'},
    {n:'Starbucks', s:'النهاردة · ٨:١٢', v:'-115.00', ic:'S'},
    {n:'Instinct', s:'أمس · ٦:٣٠', v:'+12,000.00', ic:'I'},
    {n:'Vodafone', s:'أمس · ١١:٠٥', v:'-250.00', ic:'V'},
    {n:'Talabat', s:'١٣ ديسمبر · ٩:٤٠', v:'-312.50', ic:'T'}
  ];
  host.innerHTML = '<div class="wl"><div class="wl__head"><h1>Wallet</h1></div>' +
    '<div class="wl__stack">' +
    '<div class="wl__card c3"><div class="wl__brand"><b>Instinct</b></div><div class="wl__num">•••• 4417</div>' +
    '<div class="wl__foot"><span>YOUSSEF ZYADA</span><span>09/29</span></div></div>' +
    '<div class="wl__card c2"><div class="wl__brand"><b>NOVA Card</b></div><div class="wl__num">•••• 8820</div>' +
    '<div class="wl__foot"><span>YOUSSEF ZYADA</span><span>04/28</span></div></div>' +
    '<div class="wl__card c1"><div class="wl__brand"><b>NOVA Card</b><span class="wl__chip"></span></div>' +
    '<div class="wl__num">•••• 2210</div><div class="wl__foot"><span>YOUSSEF ZYADA</span><span>11/30</span></div></div>' +
    '</div>' +
    '<div class="wl__tx"><h5>آخر العمليات</h5>' + TX.map(t =>
      '<div class="wl__t"><div class="ic">' + t.ic + '</div><div><b>' + esc(t.n) + '</b><span>' + esc(t.s) + '</span></div>' +
      '<em class="' + (t.v[0] === '+' ? 'up' : '') + '">' + t.v + '</em></div>').join('') +
    '<div style="padding:14px 16px 0;font-size:11px;color:rgba(255,255,255,.32);line-height:1.7">الكروت والعمليات دي توضيحية. Apple Pay الحقيقي محتاج NFC وتفويض من البنك، ومش ممكن من صفحة ويب.</div></div></div>';
};
})();
/* NOVA 3 - Phone, Messages, Safari, Nova Store, Camera, Timer, Converter, Paint, Dice, Flash */
(function(){
'use strict';
const IMPL = window.IMPL;
const esc = window.escapeHTML;
const el = window.el;
const navBar = window.NOVA.navBar;
const OS = () => window.OS;

/* ---------- store catalog + web apps ---------- */
const STORE = [
  {id:'w-youtube', kind:'web', name:'YouTube', ar:'فيديو وموسيقى', url:'https://www.youtube.com/', g1:'#ff2d55', g2:'#c1003a', icon:'youtube', site:'YouTube'},
  {id:'w-whatsapp',kind:'web', name:'WhatsApp', ar:'واتساب ويب', url:'https://web.whatsapp.com/', g1:'#34c759', g2:'#12a83f', icon:'whatsapp', site:'WhatsApp'},
  {id:'w-wiki',    kind:'web', name:'Wikipedia', ar:'الموسوعة الحرة', url:'https://ar.wikipedia.org/', g1:'#4a4a4d', g2:'#1c1c1e', icon:'wiki', site:'Wikipedia'},
  {id:'w-github',  kind:'web', name:'GitHub', ar:'كود ومشاريع', url:'https://github.com/', g1:'#3a3a3c', g2:'#0c0c0d', icon:'github', site:'GitHub'},
  {id:'w-x',       kind:'web', name:'X', ar:'الأخبار', url:'https://x.com/', g1:'#2c2c30', g2:'#000000', icon:'x', site:'X'},
  {id:'w-maps',    kind:'web', name:'Google Maps', ar:'الطرق والاتجاهات', url:'https://maps.google.com/', g1:'#5ac8fa', g2:'#0a84ff', icon:'pin', site:'Google Maps'},
  {id:'w-gmail',   kind:'web', name:'Gmail', ar:'البريد', url:'https://mail.google.com/', g1:'#ffffff', g2:'#ececf0', icon:'gmail', site:'Gmail'},
  {id:'w-tiktok',  kind:'web', name:'TikTok', ar:'فيديوهات قصيرة', url:'https://www.tiktok.com/', g1:'#1c1c1e', g2:'#000000', icon:'tiktok', site:'TikTok'},
  {id:'dice',      kind:'app', name:'النرد', ar:'ترمي نرد عشوائي', g1:'#ff3b30', g2:'#a30000', icon:'dice'},
  {id:'paint',     kind:'app', name:'Paint', ar:'ترسم بإصبعك', g1:'#7a5cff', g2:'#2d2a8f', icon:'paint'},
  {id:'flash',     kind:'app', name:'كشاف', ar:'شاشة بيضا', g1:'#ffd60a', g2:'#ff9f0a', icon:'flash'}
];
STORE.forEach(it => {
  if(window.appById(it.id)) return;
  window.ALL_APPS.push({id:it.id, name:it.name, ar:it.ar, g1:it.g1, g2:it.g2, icon:it.icon, web:it.url || null, site:it.site || null, store:true, glyph:'#fff'});
});
if(!window.appById('google')) window.ALL_APPS.push({id:'google', name:'Google', ar:'جوجل', g1:'#ffffff', g2:'#ececf0', icon:'google', light:true, web:'https://www.google.com/', site:'Google'});
const storeById = id => STORE.find(s => s.id === id);
window.NOVA.STORE = STORE;

/* ---------- external site splash ---------- */
window.OS.openExternal = function(app, opts){
  const o = opts || {};
  const label = o.label || app.site || app.name;
  const url = o.url || app.web;
  const hostEl = document.getElementById('appInner');
  hostEl.innerHTML = '<div class="app extopen"><div class="extopen__card">' +
    '<div class="extopen__ico" style="--g1:' + app.g1 + ';--g2:' + app.g2 + '">' + window.iconArt(app) + '</div>' +
    '<div class="extopen__name">' + esc(label) + '</div>' +
    '<div class="extopen__host">' + esc(String(url).replace(/^https?:\/\//, '').replace(/\/$/, '')) + '</div>' +
    '<div class="extopen__spinner" id="extSpin"><i></i></div>' +
    '<p class="extopen__msg" id="extMsg">بيتم فتح ' + esc(label) + '...</p>' +
    '<a class="extopen__btn" id="extBtn" href="' + url + '" target="_blank" rel="noopener noreferrer">افتح ' + esc(label) + '</a>' +
    '<p class="extopen__hint">المواقع زي Google وYouTube مش بتسمح إنها تتفتح جوه صفحة تانية، فهتفتح في تاب جديد والمتصفح هو اللي بيسألك على تسجيل الدخول. لو مفتحتش لوحدها، اضغط الزر.</p>' +
    '</div></div>';
  const msg = hostEl.querySelector('#extMsg'), spin = hostEl.querySelector('#extSpin'), btn = hostEl.querySelector('#extBtn');
  let win = null;
  try{ win = window.open(url, '_blank'); if(win){ try{ win.opener = null; }catch(e){} } }catch(e){}
  setTimeout(() => {
    if(!document.body.contains(msg)) return;
    let opened = false;
    try{ opened = !!(win && !win.closed); }catch(e){}
    msg.textContent = opened ? label + ' اتفتح في تاب جديد' : 'دوس على الزر لو مفتحش لوحده';
    if(spin) spin.style.display = 'none';
    if(btn) btn.classList.add('is-shown');
  }, 900);
};

/* ---------- Nova Store ---------- */
IMPL.store = function(host){
  let filter = '';
  function render(){
    const items = STORE.filter(it => !filter || it.name.toLowerCase().indexOf(filter) > -1 || it.ar.indexOf(filter) > -1);
    host.innerHTML = '<div class="app store">' + navBar('Nova Store', {big:true}) +
      '<div class="app__body"><div class="store__hero"><b>تطبيقات ويب حقيقية</b>' +
      '<p>كل تطبيق هنا بيفتح موقعه الحقيقي في تاب جديد، وتسجيل الدخول بيحصل عند الموقع نفسه.</p></div>' +
      '<div class="store__search"><svg viewBox="0 0 24 24"><path d="M10.5 3a7.5 7.5 0 015.9 12.1l4.3 4.3-1.6 1.6-4.3-4.3A7.5 7.5 0 1110.5 3zm0 2.2a5.3 5.3 0 100 10.6 5.3 5.3 0 000-10.6z"/></svg>' +
      '<input id="storeQ" placeholder="دوّر على تطبيق" value="' + esc(filter) + '"></div>' +
      '<div class="listhead" style="padding-top:8px">' + (filter ? 'نتايج البحث' : 'مختارة') + '</div>' +
      '<div class="list">' + (items.length ? items.map(it => {
        const on = OS().installed(it.id);
        return '<div class="store__card"><div class="store__ico" style="--g1:' + it.g1 + ';--g2:' + it.g2 + '">' + window.iconArt(it) + '</div>' +
          '<div class="store__meta"><b>' + esc(it.name) + '</b><span>' + esc(it.ar) + '</span>' +
          '<div class="store__prog" data-prog="' + it.id + '" style="display:none"><i></i></div></div>' +
          '<button class="store__btn ' + (on ? 'is-open' : '') + '" data-get="' + it.id + '">' + (on ? 'فتح' : 'تحميل') + '</button></div>';
      }).join('') : '<div class="row"><div class="row__label" style="color:var(--ink2)">مفيش نتايج</div></div>') + '</div>' +
      '<div class="settings-note">التطبيقات اللي بتتحمّل هنا بتتسطّب جوه NOVA بس (بيتسجل في المتصفح)، مش على الموبايل.</div></div></div>';
    host.querySelector('#storeQ').addEventListener('input', e => { filter = e.target.value.toLowerCase(); render(); });
    host.querySelectorAll('[data-get]').forEach(b => b.addEventListener('click', () => {
      const id = b.dataset.get;
      if(OS().installed(id)){
        const it = storeById(id);
        if(it.kind === 'web') OS().openExternal(window.appById(id), {url:it.url, label:it.name});
        else OS().openApp(id, null);
        return;
      }
      const bar = host.querySelector('[data-prog="' + id + '"]');
      const fill = bar.querySelector('i');
      bar.style.display = 'block';
      b.textContent = '...';
      let p = 0;
      const iv = setInterval(() => {
        p += 8 + Math.random() * 14;
        fill.style.width = Math.min(100, p) + '%';
        if(p >= 100){
          clearInterval(iv);
          OS().install(id);
          bar.style.display = 'none';
          b.textContent = 'فتح'; b.classList.add('is-open');
          OS().notify({appId:'store', app:'Nova Store', title:it_name(id) + ' اتسطّب', body:'هتلاقيه في الصفحة التانية.'});
        }
      }, 110);
    }));
  }
  function it_name(id){ const s = storeById(id); return s ? s.name : 'التطبيق'; }
  render();
};

/* ---------- Camera (real getUserMedia) ---------- */
IMPL.camera = function(host){
  host.innerHTML = '<div class="app cam"><div class="cam__stage">' +
    '<video id="camVid" playsinline muted autoplay></video>' +
    '<div class="cam__flash" id="camFlash"></div>' +
    '<div class="cam__top"><button class="cam__close" id="camClose">✕</button>' +
    '<button class="cam__pill" id="camSwitch"><svg viewBox="0 0 24 24"><path d="M4 8.4a8 8 0 0113.6-2.2M20 15.6A8 8 0 016.4 17.8" fill="none" stroke="#fff" stroke-width="2"/><path d="M17.6 2.6v4h-4M6.4 21.4v-4h4" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round"/></svg>تبديل</button></div>' +
    '<div class="cam__msg" id="camMsg" style="display:none"></div></div>' +
    '<div class="cam__bar"><div class="cam__thumb" id="camThumb"></div>' +
    '<button class="cam__shutter is-off" id="camShoot" aria-label="Capture"></button>' +
    '<button class="cam__side" id="camGrid" aria-label="Photos"><svg viewBox="0 0 24 24"><rect x="3" y="3" width="8" height="8" rx="2"/><rect x="13" y="3" width="8" height="8" rx="2"/><rect x="3" y="13" width="8" height="8" rx="2"/><rect x="13" y="13" width="8" height="8" rx="2"/></svg></button></div></div>';
  const vid = host.querySelector('#camVid'), msg = host.querySelector('#camMsg'), shoot = host.querySelector('#camShoot');
  let stream = null, facing = 'environment';
  const last = window.OS.photos()[0];
  if(last) host.querySelector('#camThumb').innerHTML = '<img src="' + last + '" alt="">';
  function stop(){ if(stream){ stream.getTracks().forEach(t => t.stop()); stream = null; } }
  function fail(title, text, canRetry){
    msg.style.display = 'flex';
    msg.innerHTML = '<h3>' + title + '</h3><p>' + text + '</p>' + (canRetry ? '<button id="camRetry">جرّب تاني</button>' : '');
    shoot.classList.add('is-off');
    const r = msg.querySelector('#camRetry');
    if(r) r.addEventListener('click', start);
  }
  function start(){
    msg.style.display = 'none';
    if(!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia){
      return fail('الكاميرا مش متاحة', 'المتصفح ده مبيوفرش وصول للكاميرا من صفحة ويب. جرّب Chrome أو Safari على HTTPS.', false);
    }
    stop();
    navigator.mediaDevices.getUserMedia({video:{facingMode:facing, width:{ideal:1280}, height:{ideal:1707}}, audio:false})
      .then(s => {
        stream = s;
        vid.srcObject = s;
        vid.play().catch(() => {});
        shoot.classList.remove('is-off');
      })
      .catch(err => {
        const n = err && err.name;
        if(n === 'NotAllowedError') fail('الإذن مرفوض', 'المتصفح رفض إذن الكاميرا. من إعدادات الموقع في المتصفح، اسمح بالكاميرا وجرّب تاني.', true);
        else if(n === 'NotFoundError' || n === 'OverconstrainedError') fail('مفيش كاميرا', 'الجهاز ده مش لاقي كاميرا متاحة.', true);
        else if(n === 'NotReadableError') fail('الكاميرا مشغولة', 'تطبيق تاني بيستخدم الكاميرا. اقفله وجرّب تاني.', true);
        else fail('مقدرتش أفتح الكاميرا', 'حصل خطأ: ' + (n || 'unknown') + '. جرّب تاني.', true);
      });
  }
  shoot.addEventListener('click', () => {
    if(!stream) return;
    const c = document.createElement('canvas');
    const w = vid.videoWidth || 720, h = vid.videoHeight || 960;
    const scale = Math.min(1, 720 / Math.max(w, h));
    c.width = Math.round(w * scale); c.height = Math.round(h * scale);
    c.getContext('2d').drawImage(vid, 0, 0, c.width, c.height);
    const url = c.toDataURL('image/jpeg', 0.72);
    window.OS.addPhoto(url);
    const fl = host.querySelector('#camFlash');
    fl.classList.remove('is-on'); void fl.offsetWidth; fl.classList.add('is-on');
    host.querySelector('#camThumb').innerHTML = '<img src="' + url + '" alt="">';
    window.OS.notify({appId:'photos', app:'Photos', title:'صورة جديدة', body:'اتحفظت في مكتبة الصور.'});
    window.OS.tick(1600);
  });
  host.querySelector('#camSwitch').addEventListener('click', () => { facing = facing === 'environment' ? 'user' : 'environment'; start(); });
  host.querySelector('#camClose').addEventListener('click', () => window.OS.closeApp());
  host.querySelector('#camGrid').addEventListener('click', () => window.OS.openApp('photos', null));
  window.OS.onAppClose(stop);
  start();
};

/* ---------- Timer ---------- */
IMPL.timer = function(host){
  let total = 300, left = 300, iv = null;
  host.innerHTML = '<div class="app">' + navBar('المؤقت') + '<div class="app__body"><div class="timer">' +
    '<div class="timer__ring"><svg viewBox="0 0 200 200"><circle class="bg" cx="100" cy="100" r="92"/><circle class="fg" id="tmFg" cx="100" cy="100" r="92"/></svg>' +
    '<div class="timer__time" id="tmOut">5:00</div></div>' +
    '<div class="timer__btns"><button id="tmStart" class="primary">ابدأ</button><button id="tmReset">تصفير</button></div>' +
    '<div class="timer__presets">' + [1, 3, 5, 10, 15, 25].map(m => '<button data-min="' + m + '">' + m + ' د</button>').join('') + '</div>' +
    '</div></div></div>';
  const out = host.querySelector('#tmOut'), fg = host.querySelector('#tmFg'), C = 2 * Math.PI * 92;
  fg.style.strokeDasharray = C;
  const draw = () => {
    out.textContent = Math.floor(left / 60) + ':' + String(left % 60).padStart(2, '0');
    fg.style.strokeDashoffset = C * (1 - left / total);
  };
  const stop = () => { clearInterval(iv); iv = null; host.querySelector('#tmStart').textContent = 'ابدأ'; window.OS.island(null); };
  host.querySelector('#tmStart').addEventListener('click', () => {
    if(iv){ stop(); return; }
    host.querySelector('#tmStart').textContent = 'وقف';
    iv = setInterval(() => {
      left--;
      if(left <= 0){
        stop(); left = total; draw();
        window.OS.notify({appId:'timer', app:'المؤقت', title:'خلص الوقت', body:'المؤقت وصل للصفر.'});
        window.OS.playRing(window.OS.state.ring);
        return;
      }
      draw();
      window.OS.island({title:'المؤقت', sub:'شغال', kind:'timer', text:Math.floor(left / 60) + ':' + String(left % 60).padStart(2, '0'), art:['#ff9f0a','#ff6a00','#3a1208']});
    }, 1000);
  });
  host.querySelector('#tmReset').addEventListener('click', () => { stop(); left = total; draw(); });
  host.querySelectorAll('[data-min]').forEach(b => b.addEventListener('click', () => {
    stop(); total = left = (+b.dataset.min) * 60; draw();
  }));
  window.OS.onAppClose(stop);
  draw();
};

/* ---------- Converter ---------- */
IMPL.converter = function(host){
  const UNITS = {
    length:{label:'طول', u:{م:1, كم:1000, سم:0.01, ميل:1609.34, قدم:0.3048, بوصة:0.0254}},
    weight:{label:'وزن', u:{كجم:1, جم:0.001, طن:1000, رطل:0.453592, أونصة:0.0283495}},
    temp:{label:'حرارة', special:true, u:{'°م':1, '°ف':1, 'كلفن':1}},
    data:{label:'بيانات', u:{'ميجا':1, 'جيجا':1024, 'كيلو':1/1024, 'تيرا':1048576}}
  };
  let cat = 'length', from = 'م', to = 'كم', val = 1;
  function conv(v){
    if(cat === 'temp'){
      const c = from === '°م' ? v : from === '°ف' ? (v - 32) * 5 / 9 : v - 273.15;
      return to === '°م' ? c : to === '°ف' ? c * 9 / 5 + 32 : c + 273.15;
    }
    const u = UNITS[cat].u;
    return v * u[from] / u[to];
  }
  function render(){
    const keys = Object.keys(UNITS[cat].u);
    if(keys.indexOf(from) < 0) from = keys[0];
    if(keys.indexOf(to) < 0) to = keys[1] || keys[0];
    host.innerHTML = '<div class="app">' + navBar('محوّل') + '<div class="app__body"><div class="conv">' +
      '<div class="conv__row">' + Object.keys(UNITS).map(k => '<button class="store__btn" data-cat="' + k + '" style="flex:1;' + (k === cat ? 'background:var(--tint);color:#fff' : '') + '">' + UNITS[k].label + '</button>').join('') + '</div>' +
      '<div class="conv__field"><input id="cvIn" type="number" inputmode="decimal" value="' + val + '"><span>' + esc(from) + '</span></div>' +
      '<div class="conv__row">' + '<select id="cvFrom">' + keys.map(k => '<option ' + (k === from ? 'selected' : '') + '>' + k + '</option>').join('') + '</select>' +
      '<select id="cvTo">' + keys.map(k => '<option ' + (k === to ? 'selected' : '') + '>' + k + '</option>').join('') + '</select></div>' +
      '<div class="conv__field" style="background:var(--bg2)"><input id="cvOut" readonly value=""><span>' + esc(to) + '</span></div>' +
      '<div style="font-size:12px;color:var(--ink2);padding:6px 2px">' + esc(val + ' ' + from + ' = ' + (Math.round(conv(val) * 1e6) / 1e6) + ' ' + to) + '</div>' +
      '</div></div></div>';
    const out = host.querySelector('#cvOut');
    out.value = Math.round(conv(val) * 1e6) / 1e6;
    host.querySelector('#cvIn').addEventListener('input', e => { val = parseFloat(e.target.value) || 0; out.value = Math.round(conv(val) * 1e6) / 1e6; });
    host.querySelector('#cvFrom').addEventListener('change', e => { from = e.target.value; render(); });
    host.querySelector('#cvTo').addEventListener('change', e => { to = e.target.value; render(); });
    host.querySelectorAll('[data-cat]').forEach(b => b.addEventListener('click', () => { cat = b.dataset.cat; render(); }));
  }
  render();
};

/* ---------- Paint ---------- */
IMPL.paint = function(host){
  const COLORS = ['#111111','#ff3b30','#ff9f0a','#ffd60a','#34c759','#0a84ff','#5e5ce6','#ff2d55','#ffffff'];
  let color = '#111111', size = 4;
  host.innerHTML = '<div class="app paint"><div class="paint__canvas"><canvas id="pCanvas"></canvas></div>' +
    '<div class="paint__bar">' + COLORS.map((c, i) => '<button class="paint__sw ' + (i === 0 ? 'is-on' : '') + '" data-c="' + c + '" style="background:' + c + '"></button>').join('') +
    '<button id="pClear" style="color:#fff;font-size:12px;margin-left:auto;white-space:nowrap">مسح</button></div></div>';
  const cv = host.querySelector('#pCanvas');
  const ctx = cv.getContext('2d');
  const fit = () => {
    const r = cv.getBoundingClientRect();
    const img = ctx.getImageData ? null : null;
    cv.width = Math.max(1, Math.round(r.width * 2));
    cv.height = Math.max(1, Math.round(r.height * 2));
    ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, cv.width, cv.height);
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  };
  setTimeout(fit, 40);
  let drawing = false, last = null;
  const pos = e => { const r = cv.getBoundingClientRect(); return {x:(e.clientX - r.left) * (cv.width / r.width), y:(e.clientY - r.top) * (cv.height / r.height)}; };
  cv.addEventListener('pointerdown', e => { drawing = true; last = pos(e); cv.setPointerCapture(e.pointerId); });
  cv.addEventListener('pointermove', e => {
    if(!drawing) return;
    const p = pos(e);
    ctx.strokeStyle = color; ctx.lineWidth = size * 2;
    ctx.beginPath(); ctx.moveTo(last.x, last.y); ctx.lineTo(p.x, p.y); ctx.stroke();
    last = p;
  });
  const up = () => { drawing = false; };
  cv.addEventListener('pointerup', up);
  cv.addEventListener('pointercancel', up);
  host.querySelectorAll('[data-c]').forEach(b => b.addEventListener('click', () => {
    color = b.dataset.c;
    host.querySelectorAll('[data-c]').forEach(x => x.classList.remove('is-on'));
    b.classList.add('is-on');
  }));
  host.querySelector('#pClear').addEventListener('click', () => { ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, cv.width, cv.height); });
};

/* ---------- Dice ---------- */
IMPL.dice = function(host){
  host.innerHTML = '<div class="app"><div class="dice"><div class="dice__row"><div class="die" id="d1">⚀</div><div class="die" id="d2">⚁</div></div>' +
    '<button id="dRoll">ارمي</button><div style="font-size:13px;opacity:.6" id="dSum"></div></div></div>';
  const F = ['⚀','⚁','⚂','⚃','⚄','⚅'];
  host.querySelector('#dRoll').addEventListener('click', () => {
    const d1 = host.querySelector('#d1'), d2 = host.querySelector('#d2');
    d1.classList.add('rolling'); d2.classList.add('rolling');
    let n = 0;
    const iv = setInterval(() => {
      if(!host.isConnected || !host.querySelector('#dSum')){ clearInterval(iv); return; }
      d1.textContent = F[Math.floor(Math.random() * 6)];
      d2.textContent = F[Math.floor(Math.random() * 6)];
      if(++n > 7){
        clearInterval(iv);
        d1.classList.remove('rolling'); d2.classList.remove('rolling');
        const a = 1 + Math.floor(Math.random() * 6), b = 1 + Math.floor(Math.random() * 6);
        if(!host.isConnected) return;
        d1.textContent = F[a - 1]; d2.textContent = F[b - 1];
        const sum = host.querySelector('#dSum');
        if(sum) sum.textContent = 'المجموع ' + (a + b);
        window.OS.tick(700);
      }
    }, 70);
  });
};

/* ---------- Flash ---------- */
IMPL.flash = function(host){
  host.innerHTML = '<div class="flash">الشاشة دي بتبقى بيضا عشان تنوّر المكان.<br>دوس في أي حاجة ترجع.</div>';
  host.querySelector('.flash').addEventListener('click', () => window.OS.closeApp());
};

/* ---------- Phone ---------- */
IMPL.phone = function(host){
  const keys = [['1',''],['2','ABC'],['3','DEF'],['4','GHI'],['5','JKL'],['6','MNO'],['7','PQRS'],['8','TUV'],['9','WXYZ'],['*',''],['0','+'],['#','']];
  host.innerHTML = '<div class="app">' + navBar('Phone') + '<div class="app__body" style="display:flex;flex-direction:column">' +
    '<div class="phone__num" id="phNum">&nbsp;</div>' +
    '<div class="phone__pad">' + keys.map(k => '<button data-d="' + k[0] + '">' + k[0] + (k[1] ? '<small>' + k[1] + '</small>' : '') + '</button>').join('') + '</div>' +
    '<div class="phone__call"><button id="phCall" aria-label="Call"><svg viewBox="0 0 24 24"><path d="M7 2.6l2.8 4.2-2.1 2.2c1.2 2.5 3.1 4.4 5.6 5.6l2.2-2.1 4.2 2.8-.5 2.6c-.2 1-1.1 1.7-2.1 1.6C11 19.5 5.5 14 4.8 6.9c-.1-1 .6-1.9 1.6-2.1z"/></svg></button></div>' +
    '<div id="phMsg" style="text-align:center;font-size:13px;color:var(--ink2);min-height:20px;padding:0 24px"></div>' +
    '</div></div>';
  let num = '';
  const out = host.querySelector('#phNum');
  host.querySelectorAll('[data-d]').forEach(b => b.addEventListener('click', () => {
    if(num.length < 18){ num += b.dataset.d; out.innerHTML = num; window.OS.tick(); }
  }));
  host.querySelector('#phCall').addEventListener('click', () => {
    const m = host.querySelector('#phMsg');
    if(!num){ m.textContent = 'اكتب رقم الأول.'; return; }
    m.innerHTML = 'بيفتح تطبيق التليفون... <a href="tel:' + encodeURIComponent(num) + '" style="color:var(--tint)">اتصل بـ ' + esc(num) + '</a>';
  });
};

/* ---------- Messages ---------- */
const THREADS = [
  {n:'Instinct', i:'I', g:['#0a84ff','#0060df'], when:'دلوقتي',
   msgs:[['in','النسخة التالتة جاهزة على الرابط.', '9:38'],['in','جرّب البلور في Control Center واسحب من فوق يمين.', '9:39'],['out','فاتحها دلوقتي', '9:40']]},
  {n:'Sara Hassan', i:'S', g:['#ff9f0a','#ff6a00'], when:'8:12',
   msgs:[['in','الأيقونات شكلها أحسن بكتير.', '8:10'],['out','عدّلت اللمعة فوق، شوفيها تاني', '8:11'],['in','تمام كده. انشرها.', '8:12']]},
  {n:'أحمد', i:'أ', g:['#34c759','#0f9d58'], when:'أمس',
   msgs:[['in','ينفع نتكلم بكرة الصبح؟', 'أمس'],['out','بعد ١٠', 'أمس']]},
  {n:'Delivery', i:'D', g:['#5e5ce6','#2d2a8f'], when:'أمس',
   msgs:[['in','الطلب هيوصل بين ٤ و٧ المغرب النهاردة.', 'أمس']]}
];
IMPL.messages = function(host){
  function list(){
    host.innerHTML = '<div class="app">' + navBar('Messages', {big:true, right:'<span style="font-size:24px;line-height:1">✎</span>'}) +
      '<div class="app__body">' + THREADS.map((t, i) => '<button class="msg__thread" data-th="' + i + '">' +
        '<div class="msg__av" style="--g1:' + t.g[0] + ';--g2:' + t.g[1] + '">' + esc(t.i) + '</div>' +
        '<div class="msg__meta"><b>' + esc(t.n) + '</b><p>' + esc(t.msgs[t.msgs.length - 1][1]) + '</p></div>' +
        '<div class="msg__when">' + esc(t.when) + '</div></button>').join('') + '</div></div>';
    host.querySelectorAll('[data-th]').forEach(b => b.addEventListener('click', () => open(+b.dataset.th)));
  }
  function open(i){
    const t = THREADS[i];
    const p = el('<div class="app app--push">' + navBar(t.n, {back:true}) +
      '<div class="bubbles" id="bub">' + t.msgs.map(m => '<div class="bubble ' + m[0] + '">' + esc(m[1]) + '</div>').join('') + '</div>' +
      '<div class="composer"><input id="msgIn" placeholder="iMessage"><button id="msgSend"><svg viewBox="0 0 24 24"><path d="M3 20.5l18-8.5-18-8.5v6.6l12 1.9-12 1.9z"/></svg></button></div></div>');
    host.appendChild(p);
    const bub = p.querySelector('#bub'), inp = p.querySelector('#msgIn');
    bub.scrollTop = bub.scrollHeight;
    p.querySelector('[data-back]').addEventListener('click', () => { p.remove(); list(); });
    const send = () => {
      const v = inp.value.trim();
      if(!v) return;
      t.msgs.push(['out', v, 'الآن']);
      bub.insertAdjacentHTML('beforeend', '<div class="bubble out">' + esc(v) + '</div>');
      inp.value = '';
      bub.scrollTop = bub.scrollHeight;
      setTimeout(() => {
        const reply = ['تم', 'ماشي', 'هشوف وأرد عليك', 'أوكي 👍'][Math.floor(Math.random() * 4)];
        t.msgs.push(['in', reply, 'الآن']);
        bub.insertAdjacentHTML('beforeend', '<div class="bubble in">' + reply + '</div>');
        bub.scrollTop = bub.scrollHeight;
      }, 1100);
    };
    p.querySelector('#msgSend').addEventListener('click', send);
    inp.addEventListener('keydown', e => { if(e.key === 'Enter') send(); });
    setTimeout(() => inp.focus(), 120);
  }
  list();
};

/* ---------- Safari ---------- */
IMPL.safari = function(host){
  const FAVS = [
    ['Google','https://www.google.com/','#ffffff','#ececf0','google','#4285f4'],
    ['YouTube','https://www.youtube.com/','#ff2d55','#c1003a','youtube','#fff'],
    ['Wikipedia','https://ar.wikipedia.org/','#4a4a4d','#1c1c1e','wiki','#fff'],
    ['GitHub','https://github.com/','#3a3a3c','#0c0c0d','github','#fff'],
    ['WhatsApp','https://web.whatsapp.com/','#34c759','#12a83f','whatsapp','#fff'],
    ['Maps','https://www.openstreetmap.org/','#8ed8a0','#2fb8a0','pin','#fff'],
    ['Gmail','https://mail.google.com/','#ffffff','#ececf0','gmail','#4285f4'],
    ['X','https://x.com/','#1c1c1e','#000000','x','#fff']
  ];
  host.innerHTML = '<div class="app">' + navBar('Safari') + '<div class="app__body">' +
    '<div class="safari__bar"><svg viewBox="0 0 24 24"><path d="M10.5 3a7.5 7.5 0 015.9 12.1l4.3 4.3-1.6 1.6-4.3-4.3A7.5 7.5 0 1110.5 3zm0 2.2a5.3 5.3 0 100 10.6 5.3 5.3 0 000-10.6z"/></svg>' +
    '<input id="safQ" placeholder="افتح موقع أو اكتب بحث" autocomplete="off"></div>' +
    '<div class="listhead" style="padding-top:4px">مفضلة</div>' +
    '<div class="safari__favs">' + FAVS.map((f, i) => '<button class="safari__fav" data-fav="' + i + '"><div style="--g1:' + f[2] + ';--g2:' + f[3] + ';color:' + f[5] + '">' + window.iconArt({icon:f[4]}) + '</div>' + f[0] + '</button>').join('') + '</div>' +
    '<div class="safari__note">المفضلة دي مواقع حقيقية. أي واحدة بتفتح في تاب جديد في المتصفح، وتسجيل الدخول بيحصل هناك بأمان.</div>' +
    '</div></div>';
  host.querySelectorAll('[data-fav]').forEach(b => b.addEventListener('click', () => {
    const f = FAVS[+b.dataset.fav];
    window.OS.openExternal({name:f[0], g1:f[2], g2:f[3], icon:f[4], glyph:f[5], site:f[0]}, {url:f[1], label:f[0]});
  }));
  host.querySelector('#safQ').addEventListener('keydown', e => {
    if(e.key !== 'Enter') return;
    let v = e.target.value.trim();
    if(!v) return;
    let url = v;
    if(!/^https?:\/\//i.test(v)){
      url = /\./.test(v) && !/\s/.test(v) ? 'https://' + v : 'https://duckduckgo.com/?q=' + encodeURIComponent(v);
    }
    window.OS.openExternal({name:'Safari', g1:'#4fb8ff', g2:'#0a63e0', icon:'safari', glyph:'#fff', site:'Safari'}, {url:url, label:url.replace(/^https?:\/\//, '').slice(0, 40)});
  });
};
})();
