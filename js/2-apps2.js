/* NOVA 2.0 apps: Google, Nova Store, Camera, Timer, Converter, and the store's built-in apps.
   Loaded after apps.js, so it can extend the registry and override implementations. */

window.OS = window.OS || {};

/* ---------- extra glyphs ---------- */
Object.assign(ICONS, {
  google: '<span class="gmark">G</span>',
  store: '<path d="M6.2 8.4h11.6l-1 11.2a2 2 0 01-2 1.8H9.2a2 2 0 01-2-1.8z"/><path d="M9 8.4V6.6a3 3 0 016 0v1.8" fill="none" stroke="#fff" stroke-width="1.9" stroke-linecap="round"/>',
  timer: '<circle cx="12" cy="13.4" r="7.6" fill="none" stroke="#fff" stroke-width="1.9"/><path d="M12 9.6v4.2l2.8 1.7" fill="none" stroke="#fff" stroke-width="1.9" stroke-linecap="round"/><path d="M9.4 3h5.2" stroke="#fff" stroke-width="2.2" stroke-linecap="round"/>',
  converter: '<path d="M4 8h13l-3.4-3.4" fill="none" stroke="#fff" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/><path d="M20 16H7l3.4 3.4" fill="none" stroke="#fff" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/>',
  youtube: '<rect x="2.6" y="5.4" width="18.8" height="13.2" rx="4"/><path d="M10.4 9.4l5 2.6-5 2.6z" fill="#fff"/>',
  wiki: '<span class="wmark">W</span>',
  github: '<circle cx="6" cy="6" r="2.6"/><circle cx="6" cy="18" r="2.6"/><circle cx="18" cy="9" r="2.6"/><path d="M6 8.6v6.8M18 11.6c0 3.4-4 2.4-9.6 3.4" fill="none" stroke="#fff" stroke-width="1.7"/>',
  whatsapp: '<path d="M12 3.4c5 0 9 3.3 9 7.4s-4 7.4-9 7.4c-.9 0-1.8-.1-2.6-.3l-3.9 2 .9-3.3C4.3 15.4 3 13.3 3 10.8c0-4.1 4-7.4 9-7.4z"/><path d="M9.4 8.2c.6 2 2.4 3.6 4.4 4.2" fill="none" stroke="rgba(0,0,0,.45)" stroke-width="1.6" stroke-linecap="round"/>',
  x: '<span class="xmark">X</span>',
  pin: '<path d="M12 21s7.4-6 7.4-11A7.4 7.4 0 004.6 10c0 5 7.4 11 7.4 11z"/><circle cx="12" cy="10" r="2.6" fill="rgba(0,0,0,.45)"/>',
  gmail: '<rect x="2.8" y="5.2" width="18.4" height="13.6" rx="2.6" fill="none" stroke="#fff" stroke-width="1.7"/><path d="M3.6 7l8.4 6 8.4-6" fill="none" stroke="#fff" stroke-width="1.7" stroke-linecap="round"/>',
  tiktok: '<path d="M19.2 3.4l-8.4 1.8v10.6a3.1 3.1 0 10-1.9 2.9c1.6 0 2.9-1.3 2.9-2.9V8.6l5.4-1.2v5.9a3.1 3.1 0 10-1.9 2.9c1.6 0 2.9-1.3 2.9-2.9z"/>',
  dice: '<rect x="3.4" y="3.4" width="17.2" height="17.2" rx="4" fill="none" stroke="#fff" stroke-width="1.9"/><circle cx="8.6" cy="8.6" r="1.6"/><circle cx="15.4" cy="8.6" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="8.6" cy="15.4" r="1.6"/><circle cx="15.4" cy="15.4" r="1.6"/>',
  paint: '<path d="M5 15.4l9.6-9.6a2.4 2.4 0 013.4 3.4L8.4 18.8z"/><path d="M4 20.4l3.6-1.2" stroke="#fff" stroke-width="2" stroke-linecap="round"/>',
  flash: '<path d="M13.6 1.8L4.4 13.6h5.2l-1 8.6 9.4-12h-5.2z"/>'
});

/* ---------- new base apps ---------- */
const NOVA_APPS = [
  {id:'google',   name:'Google',    web:'https://www.google.com/', g1:'#ffffff', g2:'#e9e9ee', glyph:'#4285f4', icon:'google', light:true, site:'Google'},
  {id:'store',    name:'Nova Store',g1:'#0a84ff', g2:'#5e5ce6', icon:'store'},
  {id:'timer',    name:'المؤقت',    g1:'#2c2c2e', g2:'#000000', icon:'timer'},
  {id:'converter',name:'محوّل',     g1:'#ff9f0a', g2:'#ff6a00', icon:'converter'}
];

/* ---------- Nova Store catalog ---------- */
const STORE_ITEMS = [
  {id:'w-youtube', kind:'web', name:'YouTube', sub:'فيديو وموسيقى', url:'https://www.youtube.com/', g1:'#ff2d55', g2:'#c1003a', icon:'youtube', site:'YouTube'},
  {id:'w-whatsapp',kind:'web', name:'WhatsApp', sub:'ويب واتساب', url:'https://web.whatsapp.com/', g1:'#34c759', g2:'#12a83f', icon:'whatsapp', site:'WhatsApp'},
  {id:'w-wiki',    kind:'web', name:'Wikipedia', sub:'الموسوعة الحرة', url:'https://ar.wikipedia.org/', g1:'#4a4a4d', g2:'#1c1c1e', icon:'wiki', site:'Wikipedia'},
  {id:'w-github',  kind:'web', name:'GitHub', sub:'كود ومشاريع', url:'https://github.com/', g1:'#3a3a3c', g2:'#0c0c0d', icon:'github', site:'GitHub'},
  {id:'w-x',       kind:'web', name:'X', sub:'الأخبار والتغريدات', url:'https://x.com/', g1:'#2c2c2e', g2:'#000000', icon:'x', site:'X'},
  {id:'w-maps',    kind:'web', name:'خرايط جوجل', sub:'الطرق والاتجاهات', url:'https://maps.google.com/', g1:'#5ac8fa', g2:'#0a84ff', icon:'pin', site:'Google Maps'},
  {id:'w-gmail',   kind:'web', name:'Gmail', sub:'البريد', url:'https://mail.google.com/', g1:'#ff6a6a', g2:'#d93025', icon:'gmail', site:'Gmail'},
  {id:'w-tiktok',  kind:'web', name:'TikTok', sub:'فيديوهات قصيرة', url:'https://www.tiktok.com/', g1:'#25f4ee', g2:'#fe2c55', icon:'tiktok', site:'TikTok'},
  {id:'dice',      kind:'app', name:'النرد', sub:'ترمي نرد بشكل عشوائي', g1:'#ff3b30', g2:'#a30000', icon:'dice'},
  {id:'paint',     kind:'app', name:'Paint', sub:'ترسم بإصبعك', g1:'#5e5ce6', g2:'#2d2a8f', icon:'paint'},
  {id:'flash',     kind:'app', name:'كشاف', sub:'شاشة بيضا', g1:'#ffd60a', g2:'#ff9f0a', icon:'flash', glyph:'#000'}
];

const storeById = id => STORE_ITEMS.find(s => s.id === id);

/* every store item also becomes an app, so an installed one can be opened */
STORE_ITEMS.forEach(it => {
  if(appById(it.id)) return;
  ALL_APPS.push({
    id: it.id, name: it.name, g1: it.g1, g2: it.g2, glyph: it.glyph, icon: it.icon,
    web: it.url || null, site: it.site || null, store: true
  });
});
NOVA_APPS.forEach(a => { if(!appById(a.id)) ALL_APPS.push(a); });

/* ---------- open a real website from inside the OS ---------- */
OS.openExternal = function(app, opts){
  const o = opts || {};
  const label = o.label || app.site || app.name;
  const url = o.url || app.web;
  const hostEl = document.getElementById('appviewInner');
  hostEl.innerHTML = `<div class="app extopen">
    <div class="extopen__card">
      <div class="extopen__ico" style="--g1:${app.g1};--g2:${app.g2};color:${app.glyph || '#fff'}">${iconMarkup(app)}</div>
      <div class="extopen__name">${escapeHTML(label)}</div>
      <div class="extopen__host">${escapeHTML(url.replace(/^https?:\/\//,'').replace(/\/$/,''))}</div>
      <div class="extopen__spinner" id="extSpin"><i></i></div>
      <p class="extopen__msg" id="extMsg">بيتم فتح ${escapeHTML(label)}...</p>
      <a class="extopen__btn" id="extBtn" href="${url}" target="_blank" rel="noopener noreferrer">افتح ${escapeHTML(label)}</a>
      <p class="extopen__hint">المواقع زي Google مش بتسمح إنها تتفتح جوه تطبيق تاني، فهتفتح في تاب جديد والمتصفح هو اللي بيسألك على تسجيل الدخول. لو مفتحتش لوحدها، اضغط الزر.</p>
    </div></div>`;

  const msg = hostEl.querySelector('#extMsg');
  const spin = hostEl.querySelector('#extSpin');
  const btn = hostEl.querySelector('#extBtn');

  let win = null;
  try { win = window.open(url, '_blank'); if(win) { try{ win.opener = null; }catch(e){} } } catch(e){}

  setTimeout(() => {
    if(!document.body.contains(msg)) return;
    let opened = false;
    try { opened = !!(win && !win.closed); } catch(e){ opened = false; }
    if(opened){
      msg.textContent = `${label} اتفتح في تاب جديد`;
      if(spin) spin.style.display = 'none';
      if(btn) btn.classList.add('is-shown');
    } else {
      msg.textContent = 'دوس على الزر لو مفتحش لوحده';
      if(spin) spin.style.display = 'none';
      if(btn) btn.classList.add('is-shown');
    }
  }, 900);
};

/* ---------- Google ---------- */
IMPL.google = function(host){
  OS.openExternal(appById('google'), {label:'Google'});
};

/* ---------- Nova Store ---------- */
IMPL.store = function(host){
  let filter = '';
  let busyId = null;

  function card(it){
    const installed = OS.installed(it.id);
    const opening = busyId === it.id;
    return `<div class="store__card" data-item="${it.id}">
      <div class="store__ico" style="--g1:${it.g1};--g2:${it.g2};color:${it.glyph || '#fff'}">${iconMarkup(it)}</div>
      <div class="store__meta">
        <b>${escapeHTML(it.name)}</b>
        <span>${escapeHTML(it.sub)}</span>
        ${opening ? `<div class="store__prog"><i style="width:0%"></i></div>` : ''}
      </div>
      <button class="store__btn ${installed ? 'is-open' : ''}" data-act="${it.id}">${opening ? '...' : installed ? 'فتح' : 'تثبيت'}</button>
    </div>`;
  }

  function render(){
    const q = filter.trim().toLowerCase();
    const list = STORE_ITEMS.filter(it => !q || it.name.toLowerCase().includes(q) || it.sub.includes(q));
    const web = list.filter(i => i.kind === 'web');
    const apps = list.filter(i => i.kind === 'app');
    host.innerHTML = `<div class="app store">
      ${navBar('Nova Store')}
      <div class="app__body">
        <div class="store__hero"><b>Nova Store</b><p>نزّل تطبيقات NOVA أو افتح مواقع حقيقية في تاب جديد. اللي بتثبته بيظهر على الشاشة الرئيسية.</p></div>
        <div class="store__search">
          <svg viewBox="0 0 24 24"><path d="M10.5 3a7.5 7.5 0 015.9 12.1l4.3 4.3-1.6 1.6-4.3-4.3A7.5 7.5 0 1110.5 3zm0 2.2a5.3 5.3 0 100 10.6 5.3 5.3 0 000-10.6z"/></svg>
          <input id="storeQ" placeholder="دوّر في المتجر" value="${escapeHTML(filter)}">
        </div>
        ${web.length ? `<div class="listhead">مواقع حقيقية</div><div class="list">${web.map(card).join('')}</div>` : ''}
        ${apps.length ? `<div class="listhead">تطبيقات NOVA</div><div class="list">${apps.map(card).join('')}</div>` : ''}
        ${!list.length ? `<div class="notes__empty">مفيش نتايج.</div>` : ''}
        <div style="text-align:center;font-size:11.5px;color:var(--ink3);padding:18px 30px 26px">كل حاجة هنا بتتحفظ على جهازك بس.</div>
      </div></div>`;

    host.querySelector('#storeQ').addEventListener('input', e => {
      filter = e.target.value;
      const pos = e.target.selectionStart;
      render();
      const el = host.querySelector('#storeQ');
      el.focus(); try{ el.setSelectionRange(pos, pos); }catch(err){}
    });

    host.querySelectorAll('[data-act]').forEach(b => b.addEventListener('click', () => {
      const it = storeById(b.dataset.act);
      if(!it) return;
      if(OS.installed(it.id)){ openInstalled(it); return; }
      install(it);
    }));
  }

  function openInstalled(it){
    if(it.kind === 'web'){ OS.openExternal(appById(it.id), {label:it.site || it.name, url:it.url}); return; }
    OS.openApp(it.id);
  }

  function install(it){
    if(busyId) return;
    busyId = it.id;
    render();
    const bar = host.querySelector(`[data-item="${it.id}"] .store__prog i`);
    const btn = host.querySelector(`[data-act="${it.id}"]`);
    let pct = 0;
    const iv = setInterval(() => {
      pct = Math.min(100, pct + 12 + Math.random() * 10);
      if(bar) bar.style.width = pct + '%';
      if(btn) btn.textContent = pct < 70 ? 'تنزيل' : 'تثبيت';
      if(pct >= 100){
        clearInterval(iv);
        busyId = null;
        OS.install(it.id);
        OS.notify({appId:'store', app:'Nova Store', title:'تم التثبيت', body:`${it.name} بقي على الشاشة الرئيسية`});
        render();
      }
    }, 130);
  }

  render();
};

/* ---------- Camera ---------- */
IMPL.camera = function(host){
  let stream = null, facing = 'environment', alive = true;

  host.innerHTML = `<div class="app cam">
    <div class="cam__stage" id="camStage">
      <video id="camVideo" playsinline autoplay muted></video>
      <div class="cam__top">
        <button class="cam__close" id="camClose" aria-label="Close">✕</button>
        <div class="cam__pill"><svg viewBox="0 0 24 24"><rect x="3.4" y="5.4" width="17.2" height="13.2" rx="2.4" fill="none" stroke="#fff" stroke-width="1.7"/><path d="M4.6 17.2l4.6-4.8 3.4 3.1 2.6-2.3 4.2 4z"/></svg>Photos</div>
      </div>
      <div class="cam__msg" id="camMsg" style="display:none"></div>
      <div class="cam__flash" id="camFlash"></div>
    </div>
    <div class="cam__bar">
      <button class="cam__thumb" id="camThumb" aria-label="Photos"><svg viewBox="0 0 24 24" style="width:20px;height:20px;fill:rgba(255,255,255,.6)"><path d="M4 5.4h16v13.2H4z" fill="none" stroke="rgba(255,255,255,.6)" stroke-width="1.6"/><path d="M5 17l4.4-4.6 3.4 3 2.6-2.2L19 17z"/></svg></button>
      <button class="cam__shutter" id="camShutter" aria-label="Take photo"></button>
      <button class="cam__side" id="camFlip" aria-label="Flip camera"><svg viewBox="0 0 24 24"><path d="M12 5.4a6.6 6.6 0 015.6 3.1l1.6-1.6v5.4h-5.4l2-2A4.6 4.6 0 0012 7.4z"/><path d="M12 18.6a6.6 6.6 0 01-5.6-3.1L4.8 17v-5.4h5.4l-2 2A4.6 4.6 0 0012 16.6z"/></svg></button>
    </div></div>`;

  const video = host.querySelector('#camVideo');
  const msgEl = host.querySelector('#camMsg');
  const shutter = host.querySelector('#camShutter');
  const thumb = host.querySelector('#camThumb');

  function paintThumb(){
    const shot = (OS.photos() || [])[0];
    thumb.innerHTML = shot ? `<img src="${shot}" alt="">` : `<svg viewBox="0 0 24 24" style="width:20px;height:20px;fill:rgba(255,255,255,.6)"><path d="M4 5.4h16v13.2H4z" fill="none" stroke="rgba(255,255,255,.6)" stroke-width="1.6"/><path d="M5 17l4.4-4.6 3.4 3 2.6-2.2L19 17z"/></svg>`;
  }
  paintThumb();

  function stop(){
    alive = false;
    if(stream){ stream.getTracks().forEach(t => { try{ t.stop(); }catch(e){} }); stream = null; }
    video.srcObject = null;
  }
  OS.onAppClose(stop);

  function fail(kind){
    shutter.classList.add('is-off');
    msgEl.style.display = 'flex';
    const box = {
      insecure: ['الكاميرا محتاجة HTTPS', 'الصفحة لازم تكون مفتوحة على https عشان المتصفح يسمح بالكاميرا. افتح اللينك من المتصفح عادي وهيشتغل.'],
      denied: ['الإذن مرفوض', 'المتصفح مش سامح بالكاميرا. من إعدادات الموقع في المتصفح اختار Allow للكاميرا، وبعدين اضغط جرّب تاني.'],
      none: ['مفيش كاميرا', 'المتصفح ملقاش كاميرا متاحة على الجهاز ده.'],
      busy: ['الكاميرا مشغولة', 'كاميرا تانية مفتوحة. اقفلها وجرّب تاني.'],
      other: ['الكاميرا ما اشتغلتش', 'حصل خطأ والمتصفح مرجعش الكاميرا. جرّب تاني.']
    }[kind] || ['الكاميرا ما اشتغلتش', 'جرّب تاني.'];
    msgEl.innerHTML = `<h3>${box[0]}</h3><p>${box[1]}</p><button id="camRetry">جرّب تاني</button>`;
    msgEl.querySelector('#camRetry').addEventListener('click', start);
  }

  async function start(){
    msgEl.style.display = 'none';
    shutter.classList.remove('is-off');
    if(!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia){
      fail(location.protocol === 'https:' || location.hostname === 'localhost' ? 'none' : 'insecure');
      return;
    }
    stop();
    alive = true;
    try{
      stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: facing, width: { ideal: 1280 }, height: { ideal: 1706 } },
        audio: false
      });
      if(!alive){ stream.getTracks().forEach(t => t.stop()); return; }
      video.srcObject = stream;
      await video.play().catch(()=>{});
    }catch(err){
      const n = err && err.name;
      fail(n === 'NotAllowedError' || n === 'SecurityError' ? 'denied'
        : n === 'NotFoundError' || n === 'OverconstrainedError' ? 'none'
        : n === 'NotReadableError' ? 'busy' : 'other');
    }
  }

  shutter.addEventListener('click', () => {
    if(!stream) { start(); return; }
    const w = video.videoWidth, h = video.videoHeight;
    if(!w || !h) return;
    const maxW = 1080, scale = Math.min(1, maxW / w);
    const c = document.createElement('canvas');
    c.width = Math.round(w * scale); c.height = Math.round(h * scale);
    const ctx = c.getContext('2d');
    if(facing === 'user'){ ctx.translate(c.width, 0); ctx.scale(-1, 1); }
    ctx.drawImage(video, 0, 0, c.width, c.height);
    const data = c.toDataURL('image/jpeg', 0.78);
    const ok = OS.addPhoto(data);
    const flash = host.querySelector('#camFlash');
    flash.classList.remove('is-on'); void flash.offsetWidth; flash.classList.add('is-on');
    paintThumb();
    OS.notify({appId:'photos', app:'Photos', title: ok ? 'صورة جديدة' : 'الصور مليانة',
      body: ok ? 'الصورة اتحفظت في تطبيق Photos' : 'امسح صور قديمة من Photos الأول'});
  });

  host.querySelector('#camFlip').addEventListener('click', () => {
    facing = facing === 'environment' ? 'user' : 'environment';
    video.style.transform = facing === 'user' ? 'scaleX(-1)' : 'none';
    start();
  });

  thumb.addEventListener('click', () => { stop(); OS.openApp('photos'); });
  host.querySelector('#camClose').addEventListener('click', () => OS.closeApp());
  host.querySelector('.cam__pill').addEventListener('click', () => { stop(); OS.openApp('photos'); });

  start();
};

/* ---------- Timer ---------- */
IMPL.timer = function(host){
  let total = 0, left = 0, tick = null, running = false;
  const R = 92, C = 2 * Math.PI * R;

  host.innerHTML = `<div class="app">
    ${navBar('المؤقت')}
    <div class="app__body">
      <div class="timer">
        <div class="timer__ring">
          <svg viewBox="0 0 200 200"><circle class="bg" cx="100" cy="100" r="${R}"/><circle class="fg" id="tFg" cx="100" cy="100" r="${R}" stroke-dasharray="${C}" stroke-dashoffset="0"/></svg>
          <div class="timer__time" id="tTime">00:00</div>
        </div>
        <div class="timer__btns">
          <button id="tStart" class="primary">ابدأ</button>
          <button id="tReset">تصفير</button>
        </div>
        <div class="timer__presets">
          ${[1,3,5,10,15,25].map(m => `<button data-min="${m}">${m} دقايق</button>`).join('')}
        </div>
      </div>
    </div></div>`;

  const timeEl = host.querySelector('#tTime');
  const fg = host.querySelector('#tFg');
  const startBtn = host.querySelector('#tStart');

  const fmt = s => `${String(Math.floor(s/60)).padStart(2,'0')}:${String(s%60).padStart(2,'0')}`;
  function paint(){
    timeEl.textContent = fmt(Math.ceil(left));
    const pct = total ? left / total : 0;
    fg.setAttribute('stroke-dashoffset', String(C * (1 - pct)));
  }
  function stopTicker(){ if(tick){ clearInterval(tick); tick = null; } running = false; startBtn.textContent = 'ابدأ'; }
  function startTicker(){
    if(!left) return;
    running = true; startBtn.textContent = 'وقّف';
    tick = setInterval(() => {
      left -= 1;
      if(left <= 0){
        stopTicker(); left = 0; paint();
        OS.notify({appId:'timer', app:'المؤقت', title:'خلص الوقت', body:'المؤقت وصل للصفر'});
        return;
      }
      paint();
    }, 1000);
  }

  startBtn.addEventListener('click', () => {
    if(running){ stopTicker(); return; }
    if(!left){ left = 60; total = 60; }
    if(!total) total = left;
    startTicker();
  });
  host.querySelector('#tReset').addEventListener('click', () => { stopTicker(); left = 0; total = 0; paint(); });
  host.querySelectorAll('[data-min]').forEach(b => b.addEventListener('click', () => {
    stopTicker();
    total = left = (+b.dataset.min) * 60;
    paint();
  }));
  OS.onAppClose(() => stopTicker());
  paint();
};

/* ---------- Unit converter ---------- */
IMPL.converter = function(host){
  const GROUPS = {
    'الطول': {u:['متر','سنتيمتر','كيلومتر','ميل','قدم','بوصة'], f:[1,0.01,1000,1609.344,0.3048,0.0254]},
    'الوزن': {u:['كيلو','جرام','باوند','أونصة'], f:[1,1000,0.45359237,0.028349523]},
    'الحرارة': {u:['مئوية','فهرنهايت'], f:null},
    'البيانات': {u:['ميجابايت','جيجابايت','كيلوبايت'], f:[1,1024,1/1024]}
  };
  let group = 'الطول', from = 0, to = 1;

  host.innerHTML = `<div class="app">
    ${navBar('محوّل')}
    <div class="app__body"><div class="conv">
      <div class="conv__row"><select id="cGroup">${Object.keys(GROUPS).map(g => `<option>${g}</option>`).join('')}</select></div>
      <div class="conv__field"><input id="cIn" type="number" inputmode="decimal" value="1"><span id="cFromUnit"></span></div>
      <div class="conv__row"><select id="cFrom"></select><span style="align-self:center;color:var(--ink2)">←</span><select id="cTo"></select></div>
      <div class="conv__field" style="background:var(--fill)"><input id="cOut" readonly value="0"><span id="cToUnit"></span></div>
      <div class="settings-note" style="padding-left:0;padding-right:0">الأرقام بتتحسب على طول وانت بتكتب.</div>
    </div></div></div>`;

  const gSel = host.querySelector('#cGroup'), fSel = host.querySelector('#cFrom'), tSel = host.querySelector('#cTo');
  const inp = host.querySelector('#cIn'), out = host.querySelector('#cOut');

  function fillUnits(){
    const u = GROUPS[group].u;
    fSel.innerHTML = u.map((x,i) => `<option value="${i}">${x}</option>`).join('');
    tSel.innerHTML = fSel.innerHTML;
    from = 0; to = Math.min(1, u.length - 1);
    fSel.value = '0'; tSel.value = String(to);
    convert();
  }
  function convert(){
    const g = GROUPS[group];
    const v = parseFloat(inp.value) || 0;
    let r;
    if(group === 'الحرارة'){
      const a = from === 0 ? v : (v - 32) * 5/9;
      r = to === 0 ? a : a * 9/5 + 32;
    } else {
      r = v * g.f[from] / g.f[to];
    }
    out.value = (Math.round(r * 1e6) / 1e6).toString();
    host.querySelector('#cFromUnit').textContent = g.u[from];
    host.querySelector('#cToUnit').textContent = g.u[to];
  }
  gSel.addEventListener('change', () => { group = gSel.value; fillUnits(); });
  fSel.addEventListener('change', () => { from = +fSel.value; convert(); });
  tSel.addEventListener('change', () => { to = +tSel.value; convert(); });
  inp.addEventListener('input', convert);
  fillUnits();
};

/* ---------- store apps ---------- */
IMPL.dice = function(host){
  host.innerHTML = `<div class="app dice">
    ${navBar('النرد', {dark:true})}
    <div class="app__body dice">
      <div class="dice__row"><div class="die" id="d1">1</div><div class="die" id="d2">1</div></div>
      <div style="font-size:15px;opacity:.7" id="dSum">المجموع: 2</div>
      <button id="dRoll">ارمي</button>
    </div></div>`;
  const d1 = host.querySelector('#d1'), d2 = host.querySelector('#d2'), sum = host.querySelector('#dSum');
  host.querySelector('#dRoll').addEventListener('click', () => {
    d1.classList.add('rolling'); d2.classList.add('rolling');
    let n = 0;
    const iv = setInterval(() => {
      d1.textContent = 1 + Math.floor(Math.random()*6);
      d2.textContent = 1 + Math.floor(Math.random()*6);
      sum.textContent = `المجموع: ${(+d1.textContent) + (+d2.textContent)}`;
      if(++n > 6){ clearInterval(iv); d1.classList.remove('rolling'); d2.classList.remove('rolling'); }
    }, 70);
  });
};

IMPL.paint = function(host){
  host.innerHTML = `<div class="app paint">
    ${navBar('Paint', {dark:true})}
    <div class="paint__canvas"><canvas id="pCanvas"></canvas></div>
    <div class="paint__bar">
      ${['#111','#ff3b30','#ff9f0a','#34c759','#0a84ff','#5e5ce6'].map((c,i) => `<button class="paint__sw ${i===0?'is-on':''}" data-c="${c}" style="background:${c}"></button>`).join('')}
      <div style="flex:1"></div>
      <button style="color:#fff;font-size:14px" id="pClear">امسح</button>
    </div></div>`;
  const cv = host.querySelector('#pCanvas');
  const ctx = cv.getContext('2d');
  let color = '#111', drawing = false, lx = 0, ly = 0;

  function size(){
    const r = cv.parentElement.getBoundingClientRect();
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const data = cv.width ? cv.toDataURL() : null;
    cv.width = Math.round(r.width * dpr); cv.height = Math.round(r.height * dpr);
    ctx.scale(dpr, dpr);
    ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, r.width, r.height);
    if(data){ const img = new Image(); img.onload = () => ctx.drawImage(img, 0, 0, r.width, r.height); img.src = data; }
  }
  setTimeout(size, 30);

  const pos = e => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  cv.addEventListener('pointerdown', e => { drawing = true; [lx, ly] = pos(e); cv.setPointerCapture(e.pointerId); });
  cv.addEventListener('pointermove', e => {
    if(!drawing) return;
    const [x, y] = pos(e);
    ctx.strokeStyle = color; ctx.lineWidth = 4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(lx, ly); ctx.lineTo(x, y); ctx.stroke();
    lx = x; ly = y;
  });
  cv.addEventListener('pointerup', () => { drawing = false; });
  cv.addEventListener('pointercancel', () => { drawing = false; });
  host.querySelectorAll('[data-c]').forEach(b => b.addEventListener('click', () => {
    color = b.dataset.c;
    host.querySelectorAll('[data-c]').forEach(x => x.classList.remove('is-on'));
    b.classList.add('is-on');
  }));
  host.querySelector('#pClear').addEventListener('click', () => {
    const r = cv.getBoundingClientRect();
    ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, r.width, r.height);
  });
};

IMPL.flash = function(host){
  host.innerHTML = `<div class="app"><div class="flash">الشاشة دي كشاف.<br>اضغط براحتك على الشاشة ترجع.</div></div>`;
  host.querySelector('.flash').addEventListener('click', () => OS.closeApp());
};
