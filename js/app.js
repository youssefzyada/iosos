/* Instinct OS shell: home screen, lock screen, app windows, Control Center. */
(function(){
  window.addEventListener('error', e => { document.title = 'JSERR: ' + e.message; });
  const q = new URLSearchParams(location.search);
  const SET_KEY = 'ios.settings.v1';
  const DEFAULTS = {dark:false, airplane:false, wifi:true, bluetooth:true, wallpaper:'1', brightness:1, volume:0.65, flashlight:false};

  const OS = window.OS = {};
  let S = Object.assign({}, DEFAULTS);
  try{ const raw = localStorage.getItem(SET_KEY); if(raw) S = Object.assign(S, JSON.parse(raw)); }catch(e){}
  if(q.get('theme') === 'dark') S.dark = true;
  if(q.get('theme') === 'light') S.dark = false;
  if(q.get('wp')) S.wallpaper = q.get('wp');
  OS.state = S;
  window.OSSTATE = S;
  const saveState = () => { try{ localStorage.setItem(SET_KEY, JSON.stringify(S)); }catch(e){} };

  const screen   = document.getElementById('screen');
  const wallpaper= document.getElementById('wallpaper');
  const home     = document.getElementById('home');
  const homeGrid = document.getElementById('homeGrid');
  const dock     = document.getElementById('dock');
  const appview  = document.getElementById('appview');
  const appInner = document.getElementById('appviewInner');
  const lock     = document.getElementById('lock');
  const dimmer   = document.getElementById('dimmer');
  const cc       = document.getElementById('cc');
  const ccScrim  = document.getElementById('ccScrim');
  const switcher = document.getElementById('switcher');
  const swCards  = document.getElementById('switcherCards');
  const sbTime   = document.getElementById('sbTime');
  const lockTime = document.getElementById('lockTime');
  const lockDate = document.getElementById('lockDate');
  const lockGreet= document.getElementById('lockGreet');
  const homeInd  = document.getElementById('homeIndicator');

  const PIN = q.get('clock');
  const NO_ANIM = q.get('anim') === '0';
  if(NO_ANIM) document.documentElement.classList.add('no-anim');

  OS.now = function(){
    const d = new Date();
    if(PIN){ const [h,m] = PIN.split(':').map(Number); d.setHours(h, m, 0, 0); }
    return d;
  };

  /* ---------- state -> UI ---------- */
  const DARK_APPS = new Set(['calculator','music']);
  let currentApp = null;
  const closeHooks = [];
  OS.onAppClose = fn => closeHooks.push(fn);

  function applyState(){
    document.body.classList.toggle('theme-dark', !!S.dark);
    wallpaper.dataset.wp = S.wallpaper;
    dimmer.style.opacity = String((1 - S.brightness) * 0.9);
    if(cc) syncControlCenter();
    saveState();
  }
  OS.applyState = applyState;

  function statusBarTone(){
    const inApp = !!currentApp;
    const lightApp = inApp && !DARK_APPS.has(currentApp);
    const dark = lightApp && !S.dark;
    document.body.classList.toggle('statusbar-dark', dark);
  }
  OS.statusBarTone = statusBarTone;

  function syncControlCenter(){
    document.querySelectorAll('[data-toggle]').forEach(t => t.classList.toggle('is-on', !!S[t.dataset.toggle]));
    const b = document.querySelector('[data-slider="brightness"] .cc-slider__fill');
    if(b) b.style.height = Math.round(S.brightness*100) + '%';
    const v = document.querySelector('[data-slider="volume"] .cc-slider__fill');
    if(v) v.style.height = Math.round(S.volume*100) + '%';
    const f = document.querySelector('[data-tool="flashlight"]');
    if(f) f.classList.toggle('is-on', !!S.flashlight);
    document.querySelectorAll('[data-lock="flashlight"]').forEach(x => x.classList.toggle('is-on', !!S.flashlight));
    if(window.playerPaint) window.playerPaint();
  }
  OS.syncControlCenter = syncControlCenter;

  OS.resetData = function(){
    ['ios.notes.v1','ios.reminders.v1'].forEach(k => { try{ localStorage.removeItem(k); }catch(e){} });
    S = Object.assign({}, DEFAULTS); OS.state = S; window.OSSTATE = S; applyState();
  };

  /* ---------- clock in status bar / lock screen ---------- */
  function paintClock(){
    const d = OS.now();
    const hh = d.getHours(), mm = String(d.getMinutes()).padStart(2,'0');
    sbTime.textContent = `${hh}:${mm}`;
    if(lockTime) lockTime.textContent = `${hh}:${mm}`;
    if(lockDate) lockDate.textContent = d.toLocaleDateString('en-US',{weekday:'long',month:'long',day:'numeric'});
    if(lockGreet) lockGreet.textContent = (hh >= 5 && hh < 12 ? 'صباح الخير، يوسف' : hh >= 12 && hh < 18 ? 'مساء الخير، يوسف' : 'مساء الخير، يوسف');
  }
  paintClock();
  setInterval(paintClock, 5000);

  /* ---------- home screen ---------- */
  function iconEl(app, inDock){
    const b = document.createElement('button');
    b.className = 'appicon';
    b.dataset.app = app.id;
    b.innerHTML = `<span class="appicon__img" style="--g1:${app.g1};--g2:${app.g2};color:${app.glyph || '#fff'}">${iconMarkup(app)}</span>
                   ${inDock ? '' : `<span class="appicon__label">${app.name}</span>`}`;
    b.addEventListener('click', () => openApp(app.id, b));
    return b;
  }
  APPS.forEach(a => homeGrid.appendChild(iconEl(a, false)));

  /* home screen widgets (Notes = latest local note, Music = live player state) */
  const homeWidgets = document.getElementById('homeWidgets');
  homeWidgets.innerHTML = `
    <button class="widget widget--notes" id="wNotes">
      <div class="widget__head">Notes</div>
      <div class="widget__title" id="wNoteTitle">Notes</div>
      <div class="widget__sub" id="wNoteSub"></div>
    </button>
    <button class="widget widget--music" id="wMusic">
      <div class="widget__top">
        <div class="widget__art"></div>
        <span data-p="play"></span>
      </div>
      <div class="widget__meta"><b data-p="title"></b><span data-p="artist"></span></div>
    </button>`;
  function paintWidgets(){
    let list = [];
    try{ list = JSON.parse(localStorage.getItem('ios.notes.v1')) || []; }catch(e){}
    if(!list.length) list = (window.SEED_NOTES || []);
    const latest = list.slice().sort((x,y)=>y.updated-x.updated)[0];
    const tEl = document.getElementById('wNoteTitle'), sEl = document.getElementById('wNoteSub');
    if(latest && tEl){
      tEl.textContent = noteTitle(latest.text);
      sEl.textContent = noteSnippet(latest.text);
    }
  }
  OS.paintWidgets = paintWidgets;
  paintWidgets();
  document.getElementById('wNotes').addEventListener('click', () => openApp('notes', document.getElementById('wNotes')));
  document.getElementById('wMusic').addEventListener('click', () => openApp('music', document.getElementById('wMusic')));
  DOCK.forEach(a => dock.appendChild(iconEl(a, true)));

  /* ---------- app windows ---------- */
  let busy = false;
  function openApp(id, originEl, opts={}){
    const app = appById(id);
    if(!app || busy) return;
    busy = true;
    closeSwitcher();
    if(cc.classList.contains('is-open')) closeCC();
    const impl = IMPL[id] || IMPL.blank;
    appInner.innerHTML = '';
    appInner.style.background = '';
    try{ impl(appInner, app); }catch(err){ appInner.innerHTML = `<div class="app"><div class="blank"><h2>${app.name}</h2><p>This app failed to load.</p></div></div>`; console.error(err); }

    const sr = screen.getBoundingClientRect();
    let ox = sr.width/2, oy = sr.height/2;
    if(originEl){
      const r = originEl.getBoundingClientRect();
      ox = r.left + r.width/2 - sr.left;
      oy = r.top + r.height/2 - sr.top;
    }
    appview.style.transformOrigin = `${ox}px ${oy}px`;
    appview.classList.remove('is-closing');
    if(NO_ANIM || opts.instant){
      appview.style.transition = 'none';
      appview.classList.add('is-open');
      requestAnimationFrame(()=>{ appview.style.transition = ''; });
    } else {
      appview.classList.add('is-open');
    }
    currentApp = id;
    document.body.classList.add('in-app');
    home.classList.add('is-dim');
    if(!RECENT.includes(id)) RECENT.unshift(id); else { RECENT = [id].concat(RECENT.filter(x => x !== id)); }
    RECENT = RECENT.slice(0,5);
    statusBarTone();
    setTimeout(()=>{ busy = false; }, 60);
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
    if(OS.paintWidgets) OS.paintWidgets();
    setTimeout(()=>{ if(!currentApp){ appInner.innerHTML = ''; appview.classList.remove('is-closing'); } }, 420);
  }
  OS.closeApp = closeApp;

  /* ---------- lock screen ---------- */
  function unlock(){
    if(!lock.classList.contains('is-unlocked')){
      lock.classList.add('is-unlocked');
      document.body.classList.remove('is-locked');
      setTimeout(()=> lock.classList.add('is-hidden'), 560);
    }
  }
  function relock(){
    lock.classList.remove('is-hidden');
    document.body.classList.add('is-locked');
    requestAnimationFrame(()=> lock.classList.remove('is-unlocked'));
  }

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
    lock.style.transform = `translateY(${dy}px)`;
    lock.style.opacity = String(Math.max(0.35, 1 + dy/500));
  });
  const endLockDrag = e => {
    if(!lk) return;
    const dy = Math.min(0, (e.clientY||0) - lk.y);
    lock.style.transition = '';
    lock.style.transform = '';
    lock.style.opacity = '';
    const shouldUnlock = dy < -70 || lk.moved < 6;
    lk = null;
    if(shouldUnlock) unlock();
  };
  lock.addEventListener('pointerup', endLockDrag);
  lock.addEventListener('pointercancel', endLockDrag);
  lock.addEventListener('click', e => { if(e.target.closest('button')) return; unlock(); });
  document.querySelectorAll('[data-lock]').forEach(b => b.addEventListener('click', e => {
    e.stopPropagation();
    if(b.dataset.lock === 'flashlight'){ S.flashlight = !S.flashlight; syncControlCenter(); saveState(); }
    else openApp('camera');
  }));

  /* ---------- control center ---------- */
  function openCC(){ cc.classList.add('is-open'); ccScrim.classList.add('is-open'); document.body.classList.add('cc-open'); }
  function closeCC(){ cc.classList.remove('is-open'); ccScrim.classList.remove('is-open'); document.body.classList.remove('cc-open'); }
  OS.openCC = openCC;
  OS.closeCC = closeCC;
  document.getElementById('sbRight').addEventListener('click', e => { e.stopPropagation(); cc.classList.contains('is-open') ? closeCC() : openCC(); });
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

  /* swipe down from the top edge to open Control Center */
  let edge = null;
  screen.addEventListener('pointerdown', e => {
    if(e.clientY < 26 && !lock.contains(e.target)){ edge = e.clientY; }
  });
  screen.addEventListener('pointermove', e => {
    if(edge !== null && e.clientY - edge > 40){ edge = null; openCC(); }
  });
  screen.addEventListener('pointerup', () => { edge = null; });

  /* ---------- app switcher ---------- */
  let RECENT = [];
  let lastHomeTap = 0, holdTimer = null;
  function openSwitcher(){
    if(!RECENT.length){ return; }
    swCards.innerHTML = RECENT.map(id => {
      const a = appById(id);
      return `<div class="sw-card" data-sw="${id}"><b>${a.name}</b><div class="sw-card__thumb"><span class="sw-card__glyph" style="--g1:${a.g1};--g2:${a.g2};color:${a.glyph || '#fff'}">${iconMarkup(a)}</span></div></div>`;
    }).join('');
    switcher.classList.add('is-open');
    swCards.querySelectorAll('[data-sw]').forEach(c => c.addEventListener('click', () => {
      const id = c.dataset.sw;
      switcher.classList.remove('is-open');
      if(currentApp) closeApp();
      setTimeout(()=> openApp(id, null), 60);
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
      if(switcher.classList.contains('is-open')) closeSwitcher();
      else if(cc.classList.contains('is-open')) closeCC();
      else if(currentApp) closeApp();
      else if(!lock.classList.contains('is-unlocked')) unlock();
    }
    if(e.key === 'ArrowDown' && (e.metaKey || e.ctrlKey)) openCC();
  });

  /* ---------- deep links (used for screenshots and for demoing) ---------- */
  const bootScreen = q.get('screen');
  const bootApp = q.get('app');
  if(bootScreen === 'cc'){ setTimeout(openCC, 30); }
  else if(bootScreen === 'switcher'){ RECENT = ['calculator','notes','photos','music']; setTimeout(openSwitcher, 30); }
  if(bootApp){ setTimeout(()=> openApp(bootApp, null, {instant: NO_ANIM}), 20); }
  if(bootScreen === 'lock'){ /* default state */ }
  if(q.get('unlocked') === '1'){ lock.classList.add('is-unlocked','is-hidden'); document.body.classList.remove('is-locked'); }
  else { document.body.classList.add('is-locked'); }

  applyState();
  statusBarTone();
  window.playerPaint && window.playerPaint();
})();
