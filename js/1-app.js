/* NOVA 2.0 shell: home pages, folders, search, notifications, lock screen, Control Center. */
(function(){
  'use strict';
  window.addEventListener('error', e => { document.title = 'JSERR: ' + e.message; });

  const q = new URLSearchParams(location.search);
  const SET_KEY = 'nova.settings.v2';
  const HOME_KEY = 'nova.home.v2';
  const NOTIF_KEY = 'nova.notifs.v2';
  const INSTALL_KEY = 'nova.installs.v2';
  const PHOTO_KEY = 'nova.photos.v2';

  const DEFAULTS = {
    dark:false, airplane:false, wifi:true, bluetooth:true, cellular:true,
    wallpaper:'1', brightness:1, volume:0.65, flashlight:false, trueTone:false,
    sounds:true, keyClick:true, ring:'chime', wifiName:'شبكة البيت',
    notif:{store:true, camera:true, photos:true, timer:true, settings:true, system:true}
  };

  const OS = window.OS = window.OS || {};
  let S = JSON.parse(JSON.stringify(DEFAULTS));
  try{ const raw = localStorage.getItem(SET_KEY); if(raw) S = Object.assign(S, JSON.parse(raw)); }catch(e){}
  S.notif = Object.assign({}, DEFAULTS.notif, S.notif || {});
  if(q.get('theme') === 'dark') S.dark = true;
  if(q.get('theme') === 'light') S.dark = false;
  if(q.get('wp')) S.wallpaper = q.get('wp');
  OS.state = S; window.OSSTATE = S;
  function saveState(){ try{ localStorage.setItem(SET_KEY, JSON.stringify(S)); }catch(e){} }
  OS.saveState = saveState;

  const $ = id => document.getElementById(id);
  const screen = $('screen'), wallpaper = $('wallpaper'), home = $('home'), pagesEl = $('homePages');
  const dock = $('dock'), pager = $('pager'), appview = $('appview'), appInner = $('appviewInner');
  const lock = $('lock'), dimmer = $('dimmer'), tint = $('tintLayer');
  const cc = $('cc'), ccScrim = $('ccScrim'), switcher = $('switcher'), swCards = $('switcherCards');
  const sbTime = $('sbTime'), lockTime = $('lockTime'), lockDate = $('lockDate'), lockGreet = $('lockGreet');
  const homeInd = $('homeIndicator'), banners = $('banners'), nc = $('notifCenter'), ncList = $('ncList');
  const lockNotifs = $('lockNotifs'), folderView = $('folderView'), searchPanel = $('searchPanel');
  const searchInput = $('searchInput'), searchList = $('searchList'), bootEl = $('boot');

  const PIN = q.get('clock');
  const NO_ANIM = q.get('anim') === '0';
  if(NO_ANIM) document.documentElement.classList.add('no-anim');

  OS.now = function(){
    const d = new Date();
    if(PIN){ const p = PIN.split(':').map(Number); d.setHours(p[0], p[1], 0, 0); }
    return d;
  };

  /* ---------- storage ---------- */
  function lsGet(k, d){ try{ const r = localStorage.getItem(k); return r ? JSON.parse(r) : d; }catch(e){ return d; } }
  function lsSet(k, v){ try{ localStorage.setItem(k, JSON.stringify(v)); return true; }catch(e){ return false; } }
  OS.lsGet = lsGet; OS.lsSet = lsSet;

  OS.fmtBytes = function(b){
    if(b < 1024) return b + ' B';
    if(b < 1048576) return (b / 1024).toFixed(1) + ' KB';
    return (b / 1048576).toFixed(2) + ' MB';
  };
  OS.storageUsage = function(){
    const groups = [
      {label:'الصور', color:'#ff3b30', keys:[PHOTO_KEY]},
      {label:'ملاحظات وتذكيرات', color:'#ffd60a', keys:['ios.notes.v1','ios.reminders.v1']},
      {label:'إعدادات وتطبيقات', color:'#0a84ff', keys:[SET_KEY, HOME_KEY, INSTALL_KEY, NOTIF_KEY]}
    ];
    let total = 0;
    try{ for(let i = 0; i < localStorage.length; i++){ const k = localStorage.key(i); total += (k.length + (localStorage.getItem(k) || '').length) * 2; } }catch(e){}
    const parts = groups.map(g => {
      let b = 0;
      g.keys.forEach(k => { const v = localStorage.getItem(k); if(v) b += (k.length + v.length) * 2; });
      return {label:g.label, color:g.color, bytes:b};
    });
    return {total, parts};
  };

  /* ---------- photos ---------- */
  OS.photos = function(){ const p = lsGet(PHOTO_KEY, []); return Array.isArray(p) ? p : []; };
  OS.addPhoto = function(data){
    const p = OS.photos();
    if(p.length >= 12) return false;
    p.unshift(data);
    return lsSet(PHOTO_KEY, p);
  };
  OS.clearPhotos = function(){ lsSet(PHOTO_KEY, []); };

  /* ---------- home layout ---------- */
  const DEFAULT_HOME = {
    pages: [
      ['google','store','settings','camera','photos','notes','calendar','reminders','calculator','clock','weather','maps','mail','files','books','health'],
      [{folder:'أدوات', apps:['timer','converter','wallet','stocks']}]
    ],
    dock: ['phone','safari','messages','music']
  };
  let HOME = lsGet(HOME_KEY, null);
  if(!HOME || !Array.isArray(HOME.pages) || !HOME.pages.length) HOME = JSON.parse(JSON.stringify(DEFAULT_HOME));
  if(!Array.isArray(HOME.dock) || !HOME.dock.length) HOME.dock = DEFAULT_HOME.dock.slice();
  OS.home = HOME;
  function saveHome(){ lsSet(HOME_KEY, HOME); }

  let INSTALLED = lsGet(INSTALL_KEY, []);
  if(!Array.isArray(INSTALLED)) INSTALLED = [];
  OS.installed = id => INSTALLED.indexOf(id) > -1;
  const capFor = i => i === 0 ? 16 : 20;

  OS.install = function(id){
    if(OS.installed(id)) return;
    INSTALLED.push(id); lsSet(INSTALL_KEY, INSTALLED);
    let placed = false;
    for(let i = 0; i < HOME.pages.length && !placed; i++){
      if(HOME.pages[i].length < capFor(i)){ HOME.pages[i].push(id); placed = true; }
    }
    if(!placed) HOME.pages.push([id]);
    saveHome(); renderHome();
  };
  OS.uninstall = function(id){
    INSTALLED = INSTALLED.filter(x => x !== id); lsSet(INSTALL_KEY, INSTALLED);
    HOME.pages = HOME.pages.map(pg => pg.filter(it => it !== id));
    saveHome(); renderHome();
  };

  /* ---------- notifications ---------- */
  let NOTIFS = lsGet(NOTIF_KEY, []);
  if(!Array.isArray(NOTIFS)) NOTIFS = [];
  if(!NOTIFS.length && q.get('seed') !== '0'){
    NOTIFS = [{id:'n-welcome', appId:'settings', app:'NOVA', title:'أهلاً يا يوسف', body:'اسحب لتحت للبحث، ومن فوق للإشعارات.', ts:Date.now(), read:false}];
    lsSet(NOTIF_KEY, NOTIFS);
  }
  const saveNotifs = () => lsSet(NOTIF_KEY, NOTIFS);

  OS.notify = function(o){
    const key = o.appId || 'system';
    if(S.notif[key] === false) return;
    const item = {
      id: 'n' + Date.now() + Math.random().toString(36).slice(2, 5),
      appId: o.appId || 'system', app: o.app || 'NOVA',
      title: o.title || 'NOVA', body: o.body || '', ts: Date.now(), read: false
    };
    NOTIFS.unshift(item);
    NOTIFS = NOTIFS.slice(0, 30);
    saveNotifs(); paintLockNotifs(); paintNC(); banner(item);
    if(S.sounds) { try{ tone(1180, 0.09); }catch(e){} }
  };
  OS.clearNotifs = function(){ NOTIFS = []; saveNotifs(); paintLockNotifs(); paintNC(); };

  function notifIcon(n){
    const a = appById(n.appId) || {g1:'#0a84ff', g2:'#0060df', icon:'info'};
    return `<div class="notif__icon" style="--g1:${a.g1};--g2:${a.g2};color:${a.glyph || '#fff'}">${iconMarkup(a)}</div>`;
  }
  function ago(ts){
    const m = Math.round((Date.now() - ts) / 60000);
    if(m < 1) return 'الآن';
    if(m < 60) return m + ' د';
    const h = Math.round(m / 60);
    if(h < 24) return h + ' س';
    return Math.round(h / 24) + ' ي';
  }

  function paintLockNotifs(){
    const list = NOTIFS.slice(0, 3);
    lockNotifs.innerHTML = list.map(n => `<article class="notif">
      ${notifIcon(n)}
      <div class="notif__body"><div class="notif__head"><b>${escapeHTML(n.app)}</b><span>${ago(n.ts)}</span></div>
      <p>${escapeHTML(n.title)}${n.body ? ' · ' + escapeHTML(n.body) : ''}</p></div>
    </article>`).join('');
  }

  function paintNC(){
    if(!ncList) return;
    ncList.innerHTML = NOTIFS.length ? NOTIFS.map(n => `<article class="notif" data-nid="${n.id}">
      ${notifIcon(n)}
      <div class="notif__body"><div class="notif__head"><b>${escapeHTML(n.app)}</b><span>${ago(n.ts)}</span></div>
      <p>${escapeHTML(n.title)}${n.body ? ' · ' + escapeHTML(n.body) : ''}</p></div>
      <button class="notif__x" data-del="${n.id}">✕</button>
    </article>`).join('') : `<div class="nc__empty">مفيش إشعارات.<br>أي حاجة بتحصل في NOVA بتظهر هنا.</div>`;
    ncList.querySelectorAll('[data-nid]').forEach(el2 => el2.addEventListener('click', e => {
      if(e.target.closest('[data-del]')) return;
      const n = NOTIFS.find(x => x.id === el2.dataset.nid);
      closeNC();
      if(n && n.appId && appById(n.appId)) openApp(n.appId, null);
    }));
    ncList.querySelectorAll('[data-del]').forEach(b => b.addEventListener('click', e => {
      e.stopPropagation();
      NOTIFS = NOTIFS.filter(x => x.id !== b.dataset.del);
      saveNotifs(); paintNC(); paintLockNotifs();
    }));
  }

  function banner(n){
    const b = document.createElement('div');
    b.className = 'banner';
    b.innerHTML = `${notifIcon(n)}
      <div class="notif__body"><div class="notif__head"><b>${escapeHTML(n.app)}</b><span>الآن</span></div>
      <p>${escapeHTML(n.title)}${n.body ? ' · ' + escapeHTML(n.body) : ''}</p></div>`;
    banners.appendChild(b);
    const kill = () => { b.classList.add('is-out'); setTimeout(() => b.remove(), 260); };
    const timer = setTimeout(kill, 4600);
    b.addEventListener('click', () => { clearTimeout(timer); kill(); if(n.appId && appById(n.appId)) openApp(n.appId, null); });
  }

  function openNC(){ nc.classList.add('is-open'); paintNC(); }
  function closeNC(){ nc.classList.remove('is-open'); }
  $('ncClose').addEventListener('click', closeNC);
  $('ncClear').addEventListener('click', () => OS.clearNotifs());
  sbTime.parentElement.addEventListener('click', e => { e.stopPropagation(); openNC(); });

  /* ---------- state -> UI ---------- */
  const DARK_APPS = new Set(['calculator','music','camera','paint','flash','google']);
  let currentApp = null;
  const closeHooks = [];
  OS.onAppClose = fn => closeHooks.push(fn);

  function applyState(){
    document.body.classList.toggle('theme-dark', !!S.dark);
    wallpaper.dataset.wp = S.wallpaper;
    dimmer.style.opacity = String((1 - S.brightness) * 0.9);
    if(tint) tint.style.opacity = S.trueTone ? '0.28' : '0';
    syncControlCenter();
    saveState();
  }
  OS.applyState = applyState;

  function statusBarTone(){
    const a = currentApp ? appById(currentApp) : null;
    const darkApp = a && (a.dark || a.web || DARK_APPS.has(a.id));
    document.body.classList.toggle('statusbar-dark', !!currentApp && !darkApp && !S.dark);
  }
  OS.statusBarTone = statusBarTone;

  function syncControlCenter(){
    document.querySelectorAll('[data-toggle]').forEach(t => t.classList.toggle('is-on', !!S[t.dataset.toggle]));
    const b = document.querySelector('[data-slider="brightness"] .cc-slider__fill');
    if(b) b.style.height = Math.round(S.brightness * 100) + '%';
    const v = document.querySelector('[data-slider="volume"] .cc-slider__fill');
    if(v) v.style.height = Math.round(S.volume * 100) + '%';
    const f = document.querySelector('[data-tool="flashlight"]');
    if(f) f.classList.toggle('is-on', !!S.flashlight);
    document.querySelectorAll('[data-lock="flashlight"]').forEach(x => x.classList.toggle('is-on', !!S.flashlight));
    const wifiLabel = document.querySelector('[data-cc-wifi-name]');
    if(wifiLabel) wifiLabel.textContent = S.wifi ? S.wifiName : 'مقفول';
    if(window.playerPaint) window.playerPaint();
  }
  OS.syncControlCenter = syncControlCenter;

  /* ---------- clock ---------- */
  function paintClock(){
    const d = OS.now();
    const hh = d.getHours(), mm = String(d.getMinutes()).padStart(2, '0');
    sbTime.textContent = hh + ':' + mm;
    if(lockTime) lockTime.textContent = hh + ':' + mm;
    if(lockDate) lockDate.textContent = d.toLocaleDateString('en-US', {weekday:'long', month:'long', day:'numeric'});
    if(lockGreet) lockGreet.textContent = (hh >= 5 && hh < 12 ? 'صباح الخير، يوسف' : 'مساء الخير، يوسف');
  }
  paintClock();
  setInterval(paintClock, 5000);

  function paintLockNext(){
    let items = [];
    try{ items = JSON.parse(localStorage.getItem('ios.reminders.v1')) || []; }catch(e){}
    const next = items.filter(i => !i.done)[0];
    const n = $('lockNext'), s = $('lockNextSub');
    if(n) n.textContent = next ? next.text : 'مفيش تذكيرات';
    if(s) s.textContent = next ? 'Reminders' : 'افتح Reminders';
  }

  /* ---------- home ---------- */
  function iconEl(app){
    const b = document.createElement('button');
    b.className = 'appicon';
    b.innerHTML = `<span class="appicon__img" style="--g1:${app.g1};--g2:${app.g2};color:${app.glyph || '#fff'}">${iconMarkup(app)}</span>
      <span class="appicon__label">${escapeHTML(app.name)}</span>`;
    b.addEventListener('click', () => openApp(app.id, b));
    return b;
  }
  function folderEl(item){
    const apps = (item.apps || []).map(appById).filter(Boolean).slice(0, 4);
    const b = document.createElement('button');
    b.className = 'appicon';
    b.innerHTML = `<span class="appicon__img is-folder"><span class="folder-mini">
      ${apps.map(a => `<i style="--g1:${a.g1};--g2:${a.g2};color:${a.glyph || '#fff'}">${iconMarkup(a)}</i>`).join('')}
    </span></span><span class="appicon__label">${escapeHTML(item.folder)}</span>`;
    b.addEventListener('click', () => openFolder(item));
    return b;
  }
  function widgetsEl(){
    const w = document.createElement('div');
    w.className = 'home__widgets';
    w.innerHTML = `
      <button class="widget widget--notes" id="wNotes">
        <div class="widget__head">Notes</div>
        <div class="widget__title" id="wNoteTitle">Notes</div>
        <div class="widget__sub" id="wNoteSub"></div>
      </button>
      <button class="widget widget--music" id="wMusic">
        <div class="widget__top"><div class="widget__art"></div><span data-p="play"></span></div>
        <div class="widget__meta"><b data-p="title"></b><span data-p="artist"></span></div>
      </button>`;
    w.querySelector('#wNotes').addEventListener('click', e => openApp('notes', e.currentTarget));
    w.querySelector('#wMusic').addEventListener('click', e => openApp('music', e.currentTarget));
    return w;
  }
  function paintWidgets(){
    let list = [];
    try{ list = JSON.parse(localStorage.getItem('ios.notes.v1')) || []; }catch(e){}
    if(!list.length) list = window.SEED_NOTES || [];
    const latest = list.slice().sort((x, y) => y.updated - x.updated)[0];
    const t = $('wNoteTitle'), s = $('wNoteSub');
    if(latest && t){ t.textContent = noteTitle(latest.text); s.textContent = noteSnippet(latest.text); }
  }
  OS.paintWidgets = paintWidgets;

  function renderHome(){
    pagesEl.innerHTML = '';
    HOME.pages.forEach((items, pi) => {
      const sec = document.createElement('section');
      sec.className = 'home__page';
      sec.dataset.page = pi;
      if(pi === 0) sec.appendChild(widgetsEl());
      const grid = document.createElement('div');
      grid.className = 'home__grid';
      items.forEach(it => {
        if(it && typeof it === 'object' && it.folder) grid.appendChild(folderEl(it));
        else { const a = appById(it); if(a) grid.appendChild(iconEl(a)); }
      });
      sec.appendChild(grid);
      if(pi > 0 && items.length < 8){
        const hint = document.createElement('div');
        hint.className = 'home__hint';
        hint.textContent = 'اسحب يمين وشمال للصفحات · نزّل تطبيقات من Nova Store';
        sec.appendChild(hint);
      }
      pagesEl.appendChild(sec);
    });
    dock.innerHTML = '';
    HOME.dock.map(appById).filter(Boolean).forEach(a => {
      const el2 = iconEl(a);
      el2.querySelector('.appicon__label').remove();
      dock.appendChild(el2);
    });
    paintPager(); paintWidgets();
    if(window.playerPaint) window.playerPaint();
  }
  OS.renderHome = renderHome;

  function pageIndex(){ return Math.round(pagesEl.scrollLeft / Math.max(1, pagesEl.clientWidth)); }
  function paintPager(){
    pager.innerHTML = HOME.pages.map((_, i) => `<i class="${i === pageIndex() ? 'on' : ''}"></i>`).join('');
  }
  pagesEl.addEventListener('scroll', () => {
    if(pagesEl._t) return;
    pagesEl._t = setTimeout(() => { pagesEl._t = null; paintPager(); }, 90);
  });
  OS.goPage = function(n){
    pagesEl.scrollTo({left: n * pagesEl.clientWidth, behavior: NO_ANIM ? 'auto' : 'smooth'});
  };

  function openFolder(item){
    $('folderName').textContent = item.folder;
    const g = $('folderGrid');
    g.innerHTML = '';
    (item.apps || []).map(appById).filter(Boolean).forEach(a => g.appendChild(iconEl(a)));
    folderView.classList.add('is-open');
  }
  folderView.addEventListener('click', e => { if(e.target === folderView) folderView.classList.remove('is-open'); });

  /* ---------- search ---------- */
  function searchableApps(){
    const seen = new Set(), out = [];
    ALL_APPS.forEach(a => {
      if(seen.has(a.id)) return;
      if(a.store && !OS.installed(a.id)) return;
      seen.add(a.id); out.push(a);
    });
    return out;
  }
  function openSearch(){
    searchPanel.classList.add('is-open');
    searchInput.value = '';
    paintSearch('');
    setTimeout(() => { try{ searchInput.focus(); }catch(e){} }, 120);
  }
  function closeSearch(){ searchPanel.classList.remove('is-open'); searchInput.blur(); }
  function paintSearch(term){
    const t = (term || '').trim().toLowerCase();
    const list = searchableApps().filter(a => !t || a.name.toLowerCase().includes(t) || (a.site || '').toLowerCase().includes(t));
    searchList.innerHTML = list.map(a => `<div class="sres" data-sapp="${a.id}">
      <div class="sres__ico" style="--g1:${a.g1};--g2:${a.g2};color:${a.glyph || '#fff'}">${iconMarkup(a)}</div>
      <div class="sres__meta"><b>${escapeHTML(a.name)}</b><span>${a.web ? 'موقع' : 'تطبيق'}</span></div>
      <span class="sres__tag">${a.web ? 'يفتح في تاب' : 'فتح'}</span>
    </div>`).join('') || `<div class="searchpanel__hint">مفيش تطبيق بالاسم ده.</div>`;
    searchList.querySelectorAll('[data-sapp]').forEach(el2 => el2.addEventListener('click', () => {
      closeSearch(); openApp(el2.dataset.sapp, null);
    }));
  }
  searchInput.addEventListener('input', e => paintSearch(e.target.value));
  $('searchCancel').addEventListener('click', closeSearch);

  /* ---------- app windows ---------- */
  let busy = false;
  let RECENT = [];
  function openApp(id, originEl, opts){
    opts = opts || {};
    const app = appById(id);
    if(!app || busy) return;
    busy = true;
    closeSwitcher(); closeSearch();
    folderView.classList.remove('is-open');
    if(cc.classList.contains('is-open')) closeCC();
    if(nc.classList.contains('is-open')) closeNC();

    if(app.web){
      appInner.innerHTML = '';
      OS.openExternal(app);
    } else {
      const impl = IMPL[id] || IMPL.blank;
      appInner.innerHTML = '';
      try{ impl(appInner, app); }
      catch(err){
        appInner.innerHTML = `<div class="app"><div class="blank"><h2>${app.name}</h2><p>التطبيق ما فتحش.</p></div></div>`;
        console.error(err);
      }
    }

    const sr = screen.getBoundingClientRect();
    let ox = sr.width / 2, oy = sr.height / 2;
    if(originEl){
      const r = originEl.getBoundingClientRect();
      ox = r.left + r.width / 2 - sr.left;
      oy = r.top + r.height / 2 - sr.top;
    }
    appview.style.transformOrigin = ox + 'px ' + oy + 'px';
    appview.classList.remove('is-closing');
    if(NO_ANIM || opts.instant){
      appview.style.transition = 'none';
      appview.classList.add('is-open');
      requestAnimationFrame(() => { appview.style.transition = ''; });
    } else {
      appview.classList.add('is-open');
    }
    currentApp = id;
    document.body.classList.add('in-app');
    home.classList.add('is-dim');
    RECENT = [id].concat(RECENT.filter(x => x !== id)).slice(0, 5);
    statusBarTone();
    setTimeout(() => { busy = false; }, 60);
  }
  OS.openApp = openApp;

  function closeApp(){
    if(!currentApp) return;
    appview.classList.remove('is-open');
    appview.classList.add('is-closing');
    currentApp = null;
    document.body.classList.remove('in-app');
    home.classList.remove('is-dim');
    statusBarTone();
    closeHooks.splice(0).forEach(fn => { try{ fn(); }catch(e){} });
    paintWidgets(); paintLockNext();
    setTimeout(() => { if(!currentApp){ appInner.innerHTML = ''; appview.classList.remove('is-closing'); } }, 420);
  }
  OS.closeApp = closeApp;

  /* ---------- lock screen ---------- */
  function unlock(){
    if(!lock.classList.contains('is-unlocked')){
      lock.classList.add('is-unlocked');
      document.body.classList.remove('is-locked');
      setTimeout(() => lock.classList.add('is-hidden'), 560);
    }
  }
  OS.unlock = unlock;
  let lk = null;
  lock.addEventListener('pointerdown', e => {
    if(e.target.closest('button')) return;
    lk = {y:e.clientY, moved:0};
    lock.style.transition = 'none';
  });
  lock.addEventListener('pointermove', e => {
    if(!lk) return;
    const dy = Math.min(0, e.clientY - lk.y);
    lk.moved = Math.abs(dy);
    lock.style.transform = 'translateY(' + dy + 'px)';
    lock.style.opacity = String(Math.max(0.35, 1 + dy / 500));
  });
  const endLockDrag = e => {
    if(!lk) return;
    const dy = Math.min(0, (e.clientY || 0) - lk.y);
    lock.style.transition = ''; lock.style.transform = ''; lock.style.opacity = '';
    const should = dy < -70 || lk.moved < 6;
    lk = null;
    if(should) unlock();
  };
  lock.addEventListener('pointerup', endLockDrag);
  lock.addEventListener('pointercancel', endLockDrag);
  lock.addEventListener('click', e => { if(!e.target.closest('button')) unlock(); });
  document.querySelectorAll('[data-lock]').forEach(b => b.addEventListener('click', e => {
    e.stopPropagation();
    if(b.dataset.lock === 'flashlight'){ S.flashlight = !S.flashlight; syncControlCenter(); saveState(); }
    else openApp('camera');
  }));

  /* ---------- control center ---------- */
  function openCC(){ cc.classList.add('is-open'); ccScrim.classList.add('is-open'); document.body.classList.add('cc-open'); }
  function closeCC(){ cc.classList.remove('is-open'); ccScrim.classList.remove('is-open'); document.body.classList.remove('cc-open'); }
  OS.openCC = openCC; OS.closeCC = closeCC;
  $('sbRight').addEventListener('click', e => { e.stopPropagation(); cc.classList.contains('is-open') ? closeCC() : openCC(); });
  ccScrim.addEventListener('click', closeCC);
  cc.addEventListener('click', e => {
    const t = e.target.closest('[data-toggle]');
    if(t){ const k = t.dataset.toggle; S[k] = !S[k]; syncControlCenter(); saveState(); return; }
    const tool = e.target.closest('[data-tool]');
    if(tool){
      const k = tool.dataset.tool;
      if(k === 'flashlight'){ S.flashlight = !S.flashlight; syncControlCenter(); saveState(); }
      else if(k === 'calculator'){ closeCC(); openApp('calculator'); }
      else if(k === 'camera'){ closeCC(); openApp('camera'); }
      else if(k === 'timer'){ closeCC(); openApp('clock'); }
      return;
    }
    const m = e.target.closest('[data-media]');
    if(m){
      if(m.dataset.media === 'toggle') window.playerToggle();
      if(m.dataset.media === 'next') window.playerNext(1);
      if(m.dataset.media === 'prev') window.playerNext(-1);
    }
  });
  document.querySelectorAll('.cc-slider').forEach(sl => {
    const set = e => {
      const r = sl.getBoundingClientRect();
      const pct = Math.max(0, Math.min(1, 1 - (e.clientY - r.top) / r.height));
      if(sl.dataset.slider === 'brightness') S.brightness = Math.max(0.25, pct);
      else S.volume = pct;
      syncControlCenter(); saveState();
    };
    sl.addEventListener('pointerdown', e => { sl.setPointerCapture(e.pointerId); set(e); sl._drag = true; });
    sl.addEventListener('pointermove', e => { if(sl._drag) set(e); });
    sl.addEventListener('pointerup', () => { sl._drag = false; });
  });

  /* ---------- top-edge swipe: notifications (left) / control center (right) ---------- */
  let edge = null;
  screen.addEventListener('pointerdown', e => {
    if(e.clientY < 30 && !lock.contains(e.target)) edge = {y:e.clientY, x:e.clientX};
  });
  screen.addEventListener('pointermove', e => {
    if(edge && e.clientY - edge.y > 45){
      const w = screen.getBoundingClientRect().width;
      const left = edge.x < w * 0.45;
      edge = null;
      left ? openNC() : openCC();
    }
  });
  screen.addEventListener('pointerup', () => { edge = null; });
  screen.addEventListener('pointercancel', () => { edge = null; });

  /* ---------- swipe down on the home screen: search ---------- */
  let sd = null;
  home.addEventListener('pointerdown', e => {
    if(document.body.classList.contains('is-locked')) return;
    sd = {y:e.clientY, moved:0};
  });
  home.addEventListener('pointermove', e => {
    if(!sd) return;
    sd.moved = e.clientY - sd.y;
  });
  home.addEventListener('pointerup', () => {
    if(sd && sd.moved > 70) openSearch();
    sd = null;
  });

  /* ---------- app switcher ---------- */
  let lastHomeTap = 0, holdTimer = null;
  function openSwitcher(){
    if(!RECENT.length) return;
    swCards.innerHTML = RECENT.map(id => {
      const a = appById(id);
      return `<div class="sw-card" data-sw="${id}"><b>${escapeHTML(a.name)}</b><div class="sw-card__thumb">
        <span class="sw-card__glyph" style="--g1:${a.g1};--g2:${a.g2};color:${a.glyph || '#fff'}">${iconMarkup(a)}</span></div></div>`;
    }).join('');
    switcher.classList.add('is-open');
    swCards.querySelectorAll('[data-sw]').forEach(c => c.addEventListener('click', () => {
      const id = c.dataset.sw;
      switcher.classList.remove('is-open');
      if(currentApp) closeApp();
      setTimeout(() => openApp(id, null), 60);
    }));
  }
  function closeSwitcher(){ switcher.classList.remove('is-open'); }
  OS.openSwitcher = openSwitcher;

  homeInd.addEventListener('pointerdown', () => {
    holdTimer = setTimeout(() => { holdTimer = null; openSwitcher(); }, 520);
  });
  homeInd.addEventListener('pointerup', () => {
    if(holdTimer){
      clearTimeout(holdTimer); holdTimer = null;
      const now = Date.now();
      if(now - lastHomeTap < 320){ openSwitcher(); lastHomeTap = 0; }
      else { lastHomeTap = now; if(currentApp) closeApp(); }
    }
  });
  homeInd.addEventListener('pointercancel', () => { clearTimeout(holdTimer); holdTimer = null; });
  switcher.addEventListener('click', e => { if(e.target === switcher) closeSwitcher(); });

  /* swipe up from the bottom edge closes an app */
  let sw = null;
  screen.addEventListener('pointerdown', e => {
    if(currentApp && e.clientY > screen.getBoundingClientRect().bottom - 60) sw = e.clientY;
  });
  screen.addEventListener('pointermove', e => {
    if(sw !== null && sw - e.clientY > 55){ sw = null; closeApp(); }
  });
  screen.addEventListener('pointerup', () => { sw = null; });

  /* ---------- keyboard ---------- */
  document.addEventListener('keydown', e => {
    if(e.key === 'Escape'){
      if(searchPanel.classList.contains('is-open')) closeSearch();
      else if(nc.classList.contains('is-open')) closeNC();
      else if(switcher.classList.contains('is-open')) closeSwitcher();
      else if(cc.classList.contains('is-open')) closeCC();
      else if(currentApp) closeApp();
      else if(!lock.classList.contains('is-unlocked')) unlock();
    }
  });

  /* ---------- reset ---------- */
  OS.resetAll = function(){
    try{
      const kill = [];
      for(let i = 0; i < localStorage.length; i++){
        const k = localStorage.key(i);
        if(k && (k.indexOf('nova.') === 0 || k.indexOf('ios.') === 0)) kill.push(k);
      }
      kill.forEach(k => localStorage.removeItem(k));
    }catch(e){}
    S = JSON.parse(JSON.stringify(DEFAULTS));
    OS.state = S; window.OSSTATE = S;
    HOME = JSON.parse(JSON.stringify(DEFAULT_HOME));
    INSTALLED = []; NOTIFS = [];
    saveState(); saveHome(); saveNotifs();
    renderHome(); paintLockNotifs(); paintNC(); applyState();
  };

  /* ---------- boot + deep links ---------- */
  const bootScreen = q.get('screen');
  const bootApp = q.get('app');
  if(q.get('install')){
    q.get('install').split(',').forEach(id => { if(storeById(id)) OS.install(id); });
  }
  if(bootScreen === 'cc') setTimeout(openCC, 30);
  else if(bootScreen === 'notif') setTimeout(openNC, 30);
  else if(bootScreen === 'search') setTimeout(openSearch, 40);
  else if(bootScreen === 'folder'){
    const item = HOME.pages.flat().find(it => it && it.folder);
    if(item) setTimeout(() => openFolder(item), 30);
  }
  else if(bootScreen === 'switcher'){ RECENT = ['calculator','notes','photos','music']; setTimeout(openSwitcher, 30); }
  if(q.get('page')) setTimeout(() => OS.goPage(+q.get('page')), 60);
  if(bootApp) setTimeout(() => openApp(bootApp, null, {instant:NO_ANIM}), 20);
  if(q.get('unlocked') === '1' || bootScreen === 'home' || bootApp || bootScreen === 'cc' || bootScreen === 'notif' || bootScreen === 'search'){
    lock.classList.add('is-unlocked', 'is-hidden');
    document.body.classList.remove('is-locked');
  } else {
    document.body.classList.add('is-locked');
  }

  if(bootEl){
    if(q.get('boot') === '0' || NO_ANIM) bootEl.remove();
    else setTimeout(() => { bootEl.classList.add('is-gone'); setTimeout(() => bootEl.remove(), 600); }, 1150);
  }

  applyState();
  statusBarTone();
  renderHome();
  paintLockNotifs(); paintNC(); paintLockNext();
  if(window.playerPaint) window.playerPaint();
})();
