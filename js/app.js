/* NOVA 3 - OS shell: home, gestures, lock screen, Control Center, notifications, switcher */
(function(){
'use strict';
const q = new URLSearchParams(location.search);
const $ = id => document.getElementById(id);
const esc = window.escapeHTML;
const el = window.el;
const NO_ANIM = q.get('anim') === '0';
const PIN = q.get('clock');
if(NO_ANIM) document.documentElement.classList.add('no-anim');

const KEYS = {set:'nova.settings.v3', home:'nova.home.v3', notif:'nova.notifs.v3', inst:'nova.installs.v3', photos:'nova.photos.v2'};
const DEFAULTS = {
  dark:false, airplane:false, wifi:true, bluetooth:true, cell:true, wallpaper:'1',
  brightness:1, volume:0.6, flashlight:false, trueTone:false,
  sounds:true, keyClick:true, ring:'chime', wifiName:'شبكة البيت',
  notif:{store:true, camera:true, photos:true, timer:true, settings:true, system:true, weather:true}
};
const OS = window.OS = window.OS || {};
let S = JSON.parse(JSON.stringify(DEFAULTS));
try{ const raw = localStorage.getItem(KEYS.set); if(raw) S = Object.assign(S, JSON.parse(raw)); }catch(e){}
S.notif = Object.assign({}, DEFAULTS.notif, S.notif || {});
if(q.get('theme') === 'dark') S.dark = true;
if(q.get('theme') === 'light') S.dark = false;
if(q.get('wp')) S.wallpaper = q.get('wp');
OS.state = S;

const lsGet = (k, d) => { try{ const r = localStorage.getItem(k); return r ? JSON.parse(r) : d; }catch(e){ return d; } };
const lsSet = (k, v) => { try{ localStorage.setItem(k, JSON.stringify(v)); return true; }catch(e){ return false; } };
OS.lsGet = lsGet; OS.lsSet = lsSet;
const saveState = () => lsSet(KEYS.set, S);
OS.saveState = saveState;

OS.now = () => {
  const d = new Date();
  if(PIN){ const p = PIN.split(':').map(Number); d.setHours(p[0], p[1], 0, 0); }
  return d;
};

/* ---------- dom ---------- */
const screen = $('screen'), wallpaper = $('wallpaper'), home = $('home'), track = $('track');
const dock = $('dock'), pager = $('pager'), appview = $('appview'), appInner = $('appInner');
const lock = $('lock'), dimmer = $('dimmer'), tint = $('tintLayer');
const cc = $('cc'), ccScrim = $('ccScrim'), switcher = $('switcher'), swCards = $('switcherCards');
const sbTime = $('sbTime'), lockTime = $('lockTime'), lockDate = $('lockDate');
const homebar = $('homebar'), banners = $('banners'), nc = $('notifCenter'), ncList = $('ncList');
const lockNotifs = $('lockNotifs'), folderView = $('folderView'), searchPanel = $('searchPanel');
const searchInput = $('searchInput'), searchList = $('searchList'), bootEl = $('boot'), islandEl = $('island');
const islandLive = $('islandLive'), sheetWrap = $('sheetWrap'), sheetEl = $('sheet');

/* ---------- toast ---------- */
let toastEl = null;
OS.toast = function(msg){
  if(!toastEl){ toastEl = document.createElement('div'); toastEl.className = 'toast'; screen.appendChild(toastEl); }
  toastEl.textContent = msg;
  toastEl.classList.add('is-on');
  clearTimeout(toastEl._t);
  toastEl._t = setTimeout(() => toastEl.classList.remove('is-on'), 1900);
};

/* ---------- sound ---------- */
let actx = null;
function ctx(){
  if(!actx){
    const C = window.AudioContext || window.webkitAudioContext;
    if(!C) return null;
    actx = new C();
  }
  if(actx.state === 'suspended') actx.resume();
  return actx;
}
OS.tick = function(freq){
  if(!S.sounds || !S.keyClick) return;
  const c = ctx(); if(!c) return;
  const o = c.createOscillator(), g = c.createGain();
  o.type = 'sine'; o.frequency.value = freq || 1320;
  g.gain.setValueAtTime(0.0001, c.currentTime);
  g.gain.exponentialRampToValueAtTime(0.05, c.currentTime + 0.006);
  g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + 0.08);
  o.connect(g); g.connect(c.destination); o.start(); o.stop(c.currentTime + 0.09);
};
OS.playRing = function(kind){
  const c = ctx(); if(!c) return;
  const seq = kind === 'pulse' ? [[660, 0], [880, 0.12], [660, 0.24]]
    : kind === 'bell' ? [[1046, 0], [1568, 0.16], [1046, 0.34], [784, 0.5]]
    : [[880, 0], [1174, 0.14], [1568, 0.28]];
  seq.forEach(([f, t]) => {
    const o = c.createOscillator(), g = c.createGain();
    o.type = 'triangle'; o.frequency.value = f;
    const at = c.currentTime + t;
    g.gain.setValueAtTime(0.0001, at);
    g.gain.exponentialRampToValueAtTime(0.07, at + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, at + 0.42);
    o.connect(g); g.connect(c.destination); o.start(at); o.stop(at + 0.45);
  });
};

/* ---------- photos ---------- */
OS.photos = () => { const p = lsGet(KEYS.photos, []); return Array.isArray(p) ? p : []; };
OS.addPhoto = d => { const p = OS.photos(); p.unshift(d); return lsSet(KEYS.photos, p.slice(0, 40)); };
OS.clearPhotos = () => lsSet(KEYS.photos, []);

/* ---------- home layout ---------- */
const DEFAULT_HOME = {
  pages:[
    ['google','store','settings','camera','photos','notes','calendar','reminders','calculator','clock','weather','maps','mail','files','books','health'],
    [{folder:'أدوات', apps:['timer','converter','wallet','stocks']}]
  ],
  dock:['phone','safari','messages','music']
};
let HOME = lsGet(KEYS.home, null);
if(!HOME || !Array.isArray(HOME.pages) || !HOME.pages.length) HOME = JSON.parse(JSON.stringify(DEFAULT_HOME));
if(!Array.isArray(HOME.dock) || !HOME.dock.length) HOME.dock = DEFAULT_HOME.dock.slice();
OS.home = HOME;
const saveHome = () => lsSet(KEYS.home, HOME);

let INSTALLED = lsGet(KEYS.inst, []);
if(!Array.isArray(INSTALLED)) INSTALLED = [];
OS.installed = id => INSTALLED.indexOf(id) > -1;
OS.install = function(id){
  if(OS.installed(id)) return;
  INSTALLED.push(id); lsSet(KEYS.inst, INSTALLED);
  let placed = false;
  for(let i = 0; i < HOME.pages.length && !placed; i++){
    if(HOME.pages[i].length < 20){ HOME.pages[i].push(id); placed = true; }
  }
  if(!placed) HOME.pages.push([id]);
  saveHome(); renderHome();
};
OS.uninstall = function(id){
  INSTALLED = INSTALLED.filter(x => x !== id); lsSet(KEYS.inst, INSTALLED);
  HOME.pages = HOME.pages.map(p => p.filter(x => x !== id));
  saveHome(); renderHome();
};

/* ---------- notifications ---------- */
let NOTIFS = lsGet(KEYS.notif, []);
if(!Array.isArray(NOTIFS)) NOTIFS = [];
if(!NOTIFS.length && q.get('seed') !== '0'){
  NOTIFS = [
    {id:'n1', appId:'weather', app:'Weather', title:'القاهرة · 19°', body:'صافي لحد الليل، الحرارة بتقل لـ 13°.', ts:Date.now() - 60e3, read:false},
    {id:'n2', appId:'store', app:'Nova Store', title:'NOVA v3 اتنشر', body:'البلور والأنيميشن والبيانات الحقيقية شغالين.', ts:Date.now() - 900e3, read:false},
    {id:'n3', appId:'photos', app:'Photos', title:'ذكرى من السنة اللي فاتت', body:'١٢ صورة من ديسمبر ٢٠٢٥.', ts:Date.now() - 5400e3, read:true}
  ];
  lsSet(KEYS.notif, NOTIFS);
}
const saveNotifs = () => lsSet(KEYS.notif, NOTIFS);
OS.notify = function(o){
  const key = o.appId || 'system';
  if(S.notif[key] === false) return;
  const item = {id:'n' + Date.now() + Math.random().toString(36).slice(2, 5), appId:o.appId || 'system', app:o.app || 'NOVA',
    title:o.title || 'NOVA', body:o.body || '', ts:Date.now(), read:false};
  NOTIFS.unshift(item); NOTIFS = NOTIFS.slice(0, 40);
  saveNotifs(); paintLockNotifs(); paintNC(); banner(item);
  if(S.sounds) OS.tick(1180);
};
OS.clearNotifs = () => { NOTIFS = []; saveNotifs(); paintLockNotifs(); paintNC(); };

function notifIcon(n){
  const a = window.appById(n.appId) || {g1:'#0a84ff', g2:'#0060df', icon:'settings', glyph:'#fff'};
  return '<div class="notif__icon" style="--g1:' + a.g1 + ';--g2:' + a.g2 + ';--glyph:' + (a.glyph || '#fff') + '">' + window.iconArt(a) + '</div>';
}
function ago(ts){
  const m = Math.round((Date.now() - ts) / 60000);
  if(m < 1) return 'الآن';
  if(m < 60) return m + ' د';
  const h = Math.round(m / 60);
  if(h < 24) return h + ' س';
  return Math.round(h / 24) + ' ي';
}
function notifHTML(n, withX){
  return '<article class="notif" data-nid="' + n.id + '">' + notifIcon(n) +
    '<div class="notif__body"><div class="notif__head"><b>' + esc(n.app) + '</b><span>' + ago(n.ts) + '</span></div>' +
    '<p>' + esc(n.title) + (n.body ? ' · ' + esc(n.body) : '') + '</p></div>' +
    (withX ? '<button class="notif__x" data-del="' + n.id + '">✕</button>' : '') + '</article>';
}
function paintLockNotifs(){ lockNotifs.innerHTML = NOTIFS.slice(0, 3).map(n => notifHTML(n, false)).join(''); }
function paintNC(){
  ncList.innerHTML = NOTIFS.length ? NOTIFS.map(n => notifHTML(n, true)).join('')
    : '<div class="nc__empty">مفيش إشعارات.<br>أي حاجة بتحصل في NOVA بتظهر هنا.</div>';
  ncList.querySelectorAll('[data-del]').forEach(b => b.addEventListener('click', e => {
    e.stopPropagation();
    NOTIFS = NOTIFS.filter(x => x.id !== b.dataset.del);
    saveNotifs(); paintNC(); paintLockNotifs();
  }));
  ncList.querySelectorAll('[data-nid]').forEach(a => a.addEventListener('click', () => {
    const n = NOTIFS.find(x => x.id === a.dataset.nid);
    closeNC();
    if(n && window.appById(n.appId)) openApp(n.appId, null);
  }));
}
function banner(n){
  const b = document.createElement('div');
  b.className = 'banner';
  b.innerHTML = notifIcon(n) + '<div class="notif__body"><div class="notif__head"><b>' + esc(n.app) + '</b><span>الآن</span></div>' +
    '<p>' + esc(n.title) + (n.body ? ' · ' + esc(n.body) : '') + '</p></div>';
  banners.appendChild(b);
  const kill = () => { b.classList.add('is-out'); setTimeout(() => b.remove(), 260); };
  const t = setTimeout(kill, 4400);
  b.addEventListener('click', () => { clearTimeout(t); kill(); if(window.appById(n.appId)) openApp(n.appId, null); });
}

/* ---------- island ---------- */
let islandState = null;
OS.island = function(o){
  if(!o){ islandEl.classList.remove('is-live'); islandState = null; return; }
  islandState = o;
  const art = o.art ? '<span class="island__art" style="background:linear-gradient(150deg,' + o.art[0] + ',' + o.art[1] + ' 60%,' + o.art[2] + ')"></span>' : '';
  const wave = o.kind === 'wave' ? '<span class="island__wave"><i></i><i></i><i></i><i></i></span>' : '';
  const timer = o.kind === 'timer' ? '<span class="island__timer">' + esc(o.text || '') + '</span>' : '';
  islandLive.innerHTML = art + '<span class="island__txt"><b>' + esc(o.title || '') + '</b>' + (o.sub ? '<span>' + esc(o.sub) + '</span>' : '') + '</span>' + wave + timer;
  islandEl.classList.add('is-live');
};

/* ---------- state -> UI ---------- */
const DARK_APPS = new Set(['calculator','music','camera','paint','flash','stocks','wallet']);
let currentApp = null, lastOrigin = null;
const closeHooks = [];
OS.onAppClose = fn => closeHooks.push(fn);

function applyState(){
  document.body.classList.toggle('theme-dark', !!S.dark);
  wallpaper.dataset.wp = S.wallpaper;
  dimmer.style.opacity = String((1 - S.brightness) * 0.9);
  tint.style.opacity = S.trueTone ? '0.26' : '0';
  syncCC(); saveState();
}
OS.applyState = applyState;

function statusBarTone(){
  const a = currentApp ? window.appById(currentApp) : null;
  const dark = a && (a.dark || a.web || DARK_APPS.has(a.id));
  document.body.classList.toggle('statusbar-dark', !!currentApp && !dark && !S.dark);
}
OS.statusBarTone = statusBarTone;

function syncCC(){
  document.querySelectorAll('[data-toggle]').forEach(t => t.classList.toggle('is-on', !!S[t.dataset.toggle]));
  const b = document.querySelector('[data-slider="brightness"] .cc-slider__fill');
  if(b) b.style.height = Math.round(S.brightness * 100) + '%';
  const v = document.querySelector('[data-slider="volume"] .cc-slider__fill');
  if(v) v.style.height = Math.round(S.volume * 100) + '%';
  const f = document.querySelector('[data-tool="flashlight"]');
  if(f) f.classList.toggle('is-on', !!S.flashlight);
  document.querySelectorAll('[data-lock="flashlight"]').forEach(x => x.classList.toggle('is-on', !!S.flashlight));
  const w = $('ccWifiLabel');
  if(w) w.textContent = S.airplane ? 'Airplane' : (!window.LIVE.net.online ? 'Wi-Fi Off' : (S.wifiName || 'Wi-Fi'));
  if(OS.paintPlayer) OS.paintPlayer();
}
OS.syncCC = syncCC;

/* ---------- status bar / clock ---------- */
function paintBattery(){
  const B = window.LIVE.batt;
  const fill = $('battFill'), pct = $('battPct'), wrap = $('battEl');
  const bar = $('lwBattBar'), lwPct = $('lwBattPct'), tag = $('lwBattTag'), sub = $('lwBattSub');
  if(!B.supported){
    if(pct) pct.textContent = '';
    if(fill) fill.style.width = '100%';
    if(lwPct) lwPct.textContent = '—';
    if(bar) bar.style.width = '0%';
    if(tag) tag.textContent = '';
    if(sub) sub.textContent = 'البطارية مش متاحة على المتصفح ده';
    return;
  }
  const pc = Math.round(B.level * 100);
  if(fill) fill.style.width = pc + '%';
  if(pct) pct.textContent = pc;
  if(wrap){ wrap.classList.toggle('is-low', pc <= 20 && !B.charging); wrap.classList.toggle('is-charging', B.charging); }
  if(bar){ bar.style.width = pc + '%'; bar.parentElement.classList.toggle('is-low', pc <= 20 && !B.charging); }
  if(lwPct) lwPct.textContent = pc + '%';
  if(tag) tag.textContent = B.charging ? '⚡' : '';
  if(sub) sub.textContent = B.charging ? 'بيتشحن · بيانات حقيقية' : 'بيانات حقيقية من الجهاز';
}
function paintClock(){
  const d = OS.now();
  const hh = d.getHours(), mm = String(d.getMinutes()).padStart(2, '0');
  sbTime.textContent = hh + ':' + mm;
  if(lockTime) lockTime.textContent = hh + ':' + mm;
  if(lockDate) lockDate.textContent = d.toLocaleDateString('en-US', {weekday:'long', month:'long', day:'numeric'});
  const ncT = $('ncTime'); if(ncT) ncT.textContent = hh + ':' + mm;
  const w = window.LIVE.wx;
  const lw = $('lockWx');
  if(lw){
    lw.innerHTML = w ? window.LIVE.wxIcon(w.code, w.isDay) + '<span>' + w.temp + '° ' + window.LIVE.codeLabel(w.code) + ' · القاهرة</span>' : '';
  }
}
OS.paintClock = paintClock;

function paintLockNext(){
  const items = lsGet('ios.reminders.v1', []) || [];
  const next = items.filter(i => !i.done)[0];
  const n = $('lwNextTitle'), s = $('lwNextSub');
  if(n) n.textContent = next ? next.text : 'مفيش تذكيرات';
  if(s) s.textContent = next ? 'اليوم' : 'افتح Reminders';
}

/* ---------- home ---------- */
function iconEl(app){
  const b = document.createElement('button');
  b.className = 'appicon';
  b.dataset.app = app.id;
  b.innerHTML = '<span class="appicon__img" style="--g1:' + app.g1 + ';--g2:' + app.g2 + ';color:' + (app.glyph || '#fff') + '">' + window.iconArt(app) + '</span>' +
    '<span class="appicon__label">' + esc(app.name) + '</span>';
  b.addEventListener('click', () => openApp(app.id, b));
  b.addEventListener('pointerdown', () => document.body.classList.add('dock-press'));
  b.addEventListener('pointerup', () => document.body.classList.remove('dock-press'));
  b.addEventListener('pointercancel', () => document.body.classList.remove('dock-press'));
  return b;
}
function folderEl(item){
  const apps = (item.apps || []).map(window.appById).filter(Boolean).slice(0, 4);
  const b = document.createElement('button');
  b.className = 'appicon';
  b.innerHTML = '<span class="appicon__img is-folder"><span class="folder-mini">' +
    apps.map(a => '<i style="--g1:' + a.g1 + ';--g2:' + a.g2 + ';color:' + (a.glyph || '#fff') + '">' + window.iconArt(a) + '</i>').join('') +
    '</span></span><span class="appicon__label">' + esc(item.folder) + '</span>';
  b.addEventListener('click', () => openFolder(item));
  return b;
}
function widgetsEl(){
  const w = document.createElement('div');
  w.className = 'home__widgets';
  w.innerHTML = '<button class="widget" id="wNotes"><div class="widget__head">Notes</div>' +
    '<div class="widget__title" id="wNoteTitle">Notes</div><div class="widget__sub" id="wNoteSub"></div></button>' +
    '<button class="widget widget--music" id="wMusic"><div class="widget__top"><div class="widget__art"></div><span data-p="play"></span></div>' +
    '<div class="widget__meta"><b data-p="title"></b><span data-p="artist"></span></div></button>';
  w.querySelector('#wNotes').addEventListener('click', e => openApp('notes', e.currentTarget));
  w.querySelector('#wMusic').addEventListener('click', e => openApp('music', e.currentTarget));
  return w;
}
function paintWidgets(){
  let list = lsGet('ios.notes.v1', []);
  if(!list || !list.length) list = [
    {text:'أفكار NOVA\n- بلور حقيقي في Control Center\n- بيانات حقيقية: بطارية، طقس، خرايط', updated:Date.now() - 3600e3}
  ];
  const latest = list.slice().sort((a, b) => b.updated - a.updated)[0];
  const t = $('wNoteTitle'), s = $('wNoteSub');
  if(latest && t){ t.textContent = String(latest.text).split('\n')[0].slice(0, 40); s.textContent = String(latest.text).split('\n').slice(1).filter(Boolean).join(' · ').slice(0, 70) || 'ملاحظة'; }
  if(OS.paintPlayer) OS.paintPlayer();
}
OS.paintWidgets = paintWidgets;

function renderHome(){
  track.innerHTML = '';
  HOME.pages.forEach((items, pi) => {
    const sec = document.createElement('section');
    sec.className = 'home__page' + (items.length < 8 ? ' is-sparse' : '');
    sec.dataset.page = pi;
    if(pi === 0) sec.appendChild(widgetsEl());
    const grid = document.createElement('div');
    grid.className = 'home__grid';
    items.forEach(it => {
      if(it && typeof it === 'object' && it.folder) grid.appendChild(folderEl(it));
      else { const a = window.appById(it); if(a) grid.appendChild(iconEl(a)); }
    });
    sec.appendChild(grid);
    if(pi > 0 && items.length < 6){
      const hint = document.createElement('div');
      hint.className = 'home__hint';
      hint.textContent = 'اسحب يمين وشمال للصفحات · نزّل تطبيقات من Nova Store';
      sec.appendChild(hint);
    }
    track.appendChild(sec);
  });
  dock.innerHTML = '';
  HOME.dock.map(window.appById).filter(Boolean).forEach(a => {
    const e = iconEl(a);
    const l = e.querySelector('.appicon__label'); if(l) l.remove();
    dock.appendChild(e);
  });
  goPage(Math.min(page, HOME.pages.length - 1), true);
  paintPager(); paintWidgets();
}
OS.renderHome = renderHome;

function paintPager(){
  pager.innerHTML = HOME.pages.map((_, i) => '<i class="' + (i === page ? 'on' : '') + '"></i>').join('');
}
let page = 0;
function goPage(n, instant){
  page = Math.max(0, Math.min(HOME.pages.length - 1, n));
  track.style.transition = instant || NO_ANIM ? 'none' : 'transform .52s cubic-bezier(.32,.9,.28,1)';
  track.style.transform = 'translate3d(' + (-page * 100) + '%,0,0)';
  parallax(0);
  paintPager();
}
OS.goPage = goPage;
function parallax(dxPx){
  const w = track.clientWidth || 1;
  const off = (-page * w - dxPx) / w;
  wallpaper.style.transform = 'translate3d(' + (-off * 10).toFixed(2) + 'px,0,0) scale(1.02)';
}

/* pager drag with rubber band + momentum */
let drag = null;
track.addEventListener('pointerdown', e => {
  if(e.target.closest('.widget')) return;
  drag = {x:e.clientX, y:e.clientY, dx:0, axis:null, t:Date.now(), vx:0};
  track.style.transition = 'none';
});
track.addEventListener('pointermove', e => {
  if(!drag) return;
  const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
  if(!drag.axis){
    if(Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(dy)) drag.axis = 'x';
    else if(Math.abs(dy) > 10) drag.axis = 'y';
  }
  if(drag.axis !== 'x') return;
  e.preventDefault();
  const w = track.clientWidth;
  let d = dx;
  const min = -(HOME.pages.length - 1) * w;
  const base = -page * w;
  if(base + d > 0) d = (0 - base) + (d - (0 - base)) * 0.34;
  if(base + d < min) d = (min - base) + (d - (min - base)) * 0.34;
  drag.dx = d;
  drag.vx = dx - (drag.last || 0); drag.last = dx;
  track.style.transform = 'translate3d(' + (base + d) + 'px,0,0)';
  parallax(d);
});
function endDrag(){
  if(!drag) return;
  const dx = drag.dx || 0, vx = drag.vx || 0;
  const w = track.clientWidth;
  const wasAxis = drag.axis;
  drag = null;
  if(wasAxis !== 'x') return;
  let target = page;
  if(dx < -w * 0.22 || vx < -26) target = page + 1;
  else if(dx > w * 0.22 || vx > 26) target = page - 1;
  goPage(target);
}
track.addEventListener('pointerup', endDrag);
track.addEventListener('pointercancel', endDrag);
track.addEventListener('pointerleave', endDrag);

/* ---------- folder ---------- */
function openFolder(item){
  $('folderName').textContent = item.folder;
  const g = $('folderGrid');
  g.innerHTML = '';
  (item.apps || []).map(window.appById).filter(Boolean).forEach(a => g.appendChild(iconEl(a)));
  folderView.classList.add('is-open');
}
folderView.addEventListener('click', e => { if(e.target === folderView) folderView.classList.remove('is-open'); });

/* ---------- search ---------- */
function searchable(){
  const seen = new Set(), out = [];
  window.ALL_APPS.forEach(a => {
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
  setTimeout(() => { try{ searchInput.focus(); }catch(e){} }, 140);
}
function closeSearch(){ searchPanel.classList.remove('is-open'); searchInput.blur(); }
function paintSearch(term){
  const t = (term || '').trim().toLowerCase();
  const list = searchable().filter(a => !t || a.name.toLowerCase().indexOf(t) > -1 || (a.ar || '').indexOf(t) > -1);
  searchList.innerHTML = list.map(a => '<div class="sres" data-sapp="' + a.id + '">' +
    '<div class="sres__ico" style="--g1:' + a.g1 + ';--g2:' + a.g2 + ';--glyph:' + (a.glyph || '#fff') + '">' + window.iconArt(a) + '</div>' +
    '<div class="sres__meta"><b>' + esc(a.name) + '</b><span>' + (a.web ? 'موقع' : 'تطبيق') + '</span></div>' +
    '<span class="sres__tag">' + (a.web ? 'تاب جديد' : 'فتح') + '</span></div>').join('')
    || '<div class="searchpanel__hint">مفيش تطبيق بالاسم ده.</div>';
  searchList.querySelectorAll('[data-sapp]').forEach(x => x.addEventListener('click', () => {
    closeSearch(); openApp(x.dataset.sapp, null);
  }));
}
searchInput.addEventListener('input', e => paintSearch(e.target.value));
$('searchCancel').addEventListener('click', closeSearch);

/* ---------- app windows ---------- */
let busy = false;
let RECENT = [];
function originRect(originEl){
  const sr = screen.getBoundingClientRect();
  if(!originEl){
    const w = sr.width * 0.42, h = w;
    return {l:(sr.width - w) / 2, t:(sr.height - h) / 2, r:(sr.width + w) / 2, b:(sr.height + h) / 2, rad:18};
  }
  const img = originEl.querySelector('.appicon__img') || originEl;
  const r = img.getBoundingClientRect();
  return {l:r.left - sr.left, t:r.top - sr.top, r:r.right - sr.left, b:r.bottom - sr.top, rad:parseFloat(getComputedStyle(img).borderRadius) || 14};
}
function setClip(o){
  appview.style.clipPath = 'inset(' + o.t + 'px ' + (screen.clientWidth - o.r) + 'px ' + (screen.clientHeight - o.b) + 'px ' + o.l + 'px round ' + o.rad + 'px)';
}
function openApp(id, originEl, opts){
  opts = opts || {};
  const app = window.appById(id);
  if(!app || busy) return;
  busy = true;
  closeSwitcher(); closeSearch(); folderView.classList.remove('is-open');
  if(cc.classList.contains('is-open')) closeCC();
  if(nc.classList.contains('is-open')) closeNC();

  if(app.web){ appInner.innerHTML = ''; window.OS.openExternal(app); }
  else {
    const impl = window.IMPL[id] || window.IMPL.blank;
    appInner.innerHTML = '';
    try{ impl(appInner, app); }
    catch(err){
      appInner.innerHTML = '<div class="app"><div class="blank"><h2>' + esc(app.name) + '</h2><p>التطبيق ما فتحش.</p></div></div>';
      document.title = 'JSERR ' + (err && err.message);
      console.error(err);
    }
  }
  const o = originRect(originEl);
  lastOrigin = {o:o, id:id};
  appview.classList.remove('is-closing');
  appview.style.transition = 'none';
  appview.style.clipPath = 'inset(' + o.t + 'px ' + (screen.clientWidth - o.r) + 'px ' + (screen.clientHeight - o.b) + 'px ' + o.l + 'px round ' + o.rad + 'px)';
  appview.style.opacity = '0';
  void appview.offsetWidth;
  appview.classList.add('is-open');
  if(NO_ANIM || opts.instant){
    appview.style.clipPath = 'inset(0 0 0 0 round 0px)';
    appview.style.opacity = '1';
    appview.style.transition = '';
  } else {
    appview.style.transition = 'clip-path .52s cubic-bezier(.32,.92,.24,1),opacity .18s ease';
    requestAnimationFrame(() => {
      appview.style.clipPath = 'inset(0 0 0 0 round 0px)';
      appview.style.opacity = '1';
    });
  }
  currentApp = id;
  document.body.classList.add('in-app');
  home.classList.add('is-dim');
  RECENT = [id].concat(RECENT.filter(x => x !== id)).slice(0, 6);
  statusBarTone();
  setTimeout(() => { busy = false; }, 80);
}
OS.openApp = openApp;

function closeApp(){
  if(!currentApp) return;
  const o = lastOrigin ? lastOrigin.o : originRect(null);
  if(NO_ANIM){
    appview.classList.remove('is-open');
    appview.style.opacity = '0';
  } else {
    appview.style.transition = 'clip-path .42s cubic-bezier(.4,0,.2,1),opacity .3s ease .1s';
    appview.style.clipPath = 'inset(' + o.t + 'px ' + (screen.clientWidth - o.r) + 'px ' + (screen.clientHeight - o.b) + 'px ' + o.l + 'px round ' + o.rad + 'px)';
    appview.style.opacity = '0';
    setTimeout(() => { if(!currentApp) appview.classList.remove('is-open'); }, 420);
  }
  currentApp = null;
  document.body.classList.remove('in-app');
  home.classList.remove('is-dim');
  statusBarTone();
  closeHooks.splice(0).forEach(fn => { try{ fn(); }catch(e){} });
  paintWidgets(); paintLockNext();
  OS.island(null);
  setTimeout(() => { if(!currentApp){ appInner.innerHTML = ''; appview.classList.remove('is-closing'); } }, 460);
}
OS.closeApp = closeApp;

/* ---------- lock ---------- */
function unlock(){
  if(lock.classList.contains('is-unlocked')) return;
  lock.classList.add('is-unlocked');
  document.body.classList.remove('is-locked');
  home.style.transform = '';
  setTimeout(() => lock.classList.add('is-hidden'), 640);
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
  const d = dy * (dy < -160 ? 0.6 : 1);
  lock.style.transform = 'translateY(' + d + 'px)';
  lock.style.opacity = String(Math.max(0.3, 1 + dy / 460));
  home.style.transform = 'scale(' + (1.06 - Math.min(0.06, -dy / 1400)).toFixed(3) + ')';
});
function endLock(){
  if(!lk) return;
  const dy = lk.moved;
  lock.style.transition = ''; lock.style.transform = ''; lock.style.opacity = '';
  const tap = dy < 6;
  lk = null;
  if(dy > 66 || tap) unlock();
  else home.style.transform = '';
}
lock.addEventListener('pointerup', endLock);
lock.addEventListener('pointercancel', endLock);
document.querySelectorAll('[data-lock]').forEach(b => b.addEventListener('click', e => {
  e.stopPropagation();
  if(b.dataset.lock === 'flashlight'){ S.flashlight = !S.flashlight; syncCC(); saveState(); }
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
  if(t){ const k = t.dataset.toggle; S[k] = !S[k]; syncCC(); saveState(); return; }
  const tool = e.target.closest('[data-tool]');
  if(tool){
    const k = tool.dataset.tool;
    if(k === 'flashlight'){ S.flashlight = !S.flashlight; syncCC(); saveState(); }
    else if(k === 'calculator'){ closeCC(); openApp('calculator'); }
    else if(k === 'camera'){ closeCC(); openApp('camera'); }
    else if(k === 'timer'){ closeCC(); openApp('timer'); }
    return;
  }
  const m = e.target.closest('[data-media]');
  if(m){
    if(m.dataset.media === 'toggle') OS.playerToggle();
    if(m.dataset.media === 'next') OS.playerNext(1);
    if(m.dataset.media === 'prev') OS.playerNext(-1);
  }
});
document.querySelectorAll('.cc-slider').forEach(sl => {
  const set = e => {
    const r = sl.getBoundingClientRect();
    const pct = Math.max(0, Math.min(1, 1 - (e.clientY - r.top) / r.height));
    if(sl.dataset.slider === 'brightness') S.brightness = Math.max(0.25, pct);
    else S.volume = pct;
    syncCC(); saveState();
  };
  sl.addEventListener('pointerdown', e => { sl.setPointerCapture(e.pointerId); set(e); sl._drag = true; });
  sl.addEventListener('pointermove', e => { if(sl._drag) set(e); });
  sl.addEventListener('pointerup', () => { sl._drag = false; });
});

/* ---------- notification center ---------- */
function openNC(){ nc.classList.add('is-open'); paintNC(); paintClock(); }
function closeNC(){ nc.classList.remove('is-open'); }
$('ncClose').addEventListener('click', closeNC);
$('ncClear').addEventListener('click', () => OS.clearNotifs());
document.querySelector('.statusbar__l').addEventListener('click', e => { e.stopPropagation(); openNC(); });

/* ---------- edge swipes ---------- */
let edge = null;
screen.addEventListener('pointerdown', e => {
  if(e.clientY < 34 && !lock.contains(e.target) && !appview.contains(e.target)) edge = {y:e.clientY, x:e.clientX};
});
screen.addEventListener('pointermove', e => {
  if(edge && e.clientY - edge.y > 42){
    const w = screen.getBoundingClientRect().width;
    const left = edge.x < w * 0.45;
    edge = null;
    left ? openNC() : openCC();
  }
});
['pointerup','pointercancel'].forEach(ev => screen.addEventListener(ev, () => { edge = null; }));

/* swipe down on home = search */
let sd = null;
home.addEventListener('pointerdown', e => {
  if(document.body.classList.contains('is-locked')) return;
  if(e.target.closest('.widget')) return;
  sd = {y:e.clientY, moved:0};
});
home.addEventListener('pointermove', e => { if(sd) sd.moved = e.clientY - sd.y; });
home.addEventListener('pointerup', () => { if(sd && sd.moved > 74) openSearch(); sd = null; });
home.addEventListener('pointercancel', () => { sd = null; });

/* ---------- switcher ---------- */
let lastTap = 0, hold = null;
const NO_SHOT = new Set(['camera','maps','paint','clock','music','timer','flash']);
function snapshot(app, w, h){
  if(NO_SHOT.has(app.id)) return null;
  const box = document.createElement('div');
  box.style.cssText = 'position:absolute;left:0;top:0;width:390px;height:844px;overflow:hidden;background:var(--bg);color:var(--ink);border-radius:0';
  try{ (window.IMPL[app.id] || window.IMPL.blank)(box, app); }catch(e){ return null; }
  if(!box.firstElementChild) return null;
  const s = Math.min(w / 390, h / 844);
  box.style.transform = 'scale(' + s.toFixed(4) + ')';
  box.style.transformOrigin = '0 0';
  const wrap = document.createElement('div');
  wrap.className = 'sw-shot';
  wrap.style.background = app.light ? '#fff' : '#000';
  wrap.appendChild(box);
  return wrap;
}
function openSwitcher(){
  if(!RECENT.length){ OS.toast('مفيش تطبيقات مفتوحة'); return; }
  swCards.innerHTML = RECENT.map((id, i) => {
    const a = window.appById(id);
    return '<div class="sw-card ' + (i === 0 ? 'is-top' : '') + '" data-sw="' + id + '">' +
      '<div class="sw-card__head"><span class="ic" style="--g1:' + a.g1 + ';--g2:' + a.g2 + ';color:' + (a.glyph || '#fff') + '">' + window.iconArt(a) + '</span><b>' + esc(a.name) + '</b>' +
      '<button class="sw-card__kill" data-kill="' + id + '">✕</button></div>' +
      '<div class="sw-card__thumb"><span class="sw-card__glyph" style="--g1:' + a.g1 + ';--g2:' + a.g2 + ';color:' + (a.glyph || '#fff') + '">' + window.iconArt(a) + '</span></div></div>';
  }).join('');
  switcher.classList.add('is-open');
  const thumbs = swCards.querySelectorAll('.sw-card__thumb');
  thumbs.forEach((th, i) => {
    const a = window.appById(RECENT[i]);
    const r = th.getBoundingClientRect();
    const shot = snapshot(a, r.width, r.height);
    if(shot){ th.innerHTML = ''; th.appendChild(shot); }
  });
  swCards.querySelectorAll('[data-sw]').forEach(c => c.addEventListener('click', e => {
    if(e.target.closest('[data-kill]')) return;
    const id = c.dataset.sw;
    switcher.classList.remove('is-open');
    if(currentApp) closeApp();
    setTimeout(() => openApp(id, null), 70);
  }));
  swCards.querySelectorAll('[data-kill]').forEach(b => b.addEventListener('click', e => {
    e.stopPropagation();
    RECENT = RECENT.filter(x => x !== b.dataset.kill);
    openSwitcher();
  }));
}
function closeSwitcher(){ switcher.classList.remove('is-open'); }
OS.openSwitcher = openSwitcher;
homebar.addEventListener('pointerdown', () => { hold = setTimeout(() => { hold = null; openSwitcher(); }, 480); });
homebar.addEventListener('pointerup', () => {
  if(hold){
    clearTimeout(hold); hold = null;
    const now = Date.now();
    if(now - lastTap < 320){ openSwitcher(); lastTap = 0; }
    else { lastTap = now; if(currentApp) closeApp(); }
  }
});
homebar.addEventListener('pointercancel', () => { clearTimeout(hold); hold = null; });
switcher.addEventListener('click', e => { if(e.target === switcher) closeSwitcher(); });

/* swipe up from the bottom edge closes an app */
let sw = null;
screen.addEventListener('pointerdown', e => {
  if(currentApp && e.clientY > screen.getBoundingClientRect().bottom - 64) sw = e.clientY;
});
screen.addEventListener('pointermove', e => { if(sw !== null && sw - e.clientY > 58){ sw = null; closeApp(); } });
screen.addEventListener('pointerup', () => { sw = null; });

/* ---------- sheet ---------- */
OS.sheet = function(html){
  sheetEl.innerHTML = html;
  sheetWrap.classList.add('is-open');
  sheetEl.querySelectorAll('[data-close]').forEach(b => b.addEventListener('click', () => OS.closeSheet()));
};
OS.closeSheet = () => sheetWrap.classList.remove('is-open');
sheetWrap.addEventListener('click', e => { if(e.target === sheetWrap) OS.closeSheet(); });

/* ---------- keyboard ---------- */
document.addEventListener('keydown', e => {
  if(e.key !== 'Escape') return;
  if(sheetWrap.classList.contains('is-open')) OS.closeSheet();
  else if(searchPanel.classList.contains('is-open')) closeSearch();
  else if(nc.classList.contains('is-open')) closeNC();
  else if(switcher.classList.contains('is-open')) closeSwitcher();
  else if(cc.classList.contains('is-open')) closeCC();
  else if(currentApp) closeApp();
  else if(!lock.classList.contains('is-unlocked')) unlock();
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
  S = JSON.parse(JSON.stringify(DEFAULTS)); OS.state = S;
  HOME = JSON.parse(JSON.stringify(DEFAULT_HOME));
  INSTALLED = []; NOTIFS = [];
  saveState(); saveHome(); lsSet(KEYS.inst, INSTALLED); saveNotifs();
  renderHome(); paintLockNotifs(); paintNC(); applyState(); paintLockNext();
};

/* ---------- blank app ---------- */
window.IMPL.blank = function(host, app){
  host.innerHTML = '<div class="app">' + window.NOVA.navBar(app.name) + '<div class="blank">' +
    '<div class="blank__ico" style="--g1:' + app.g1 + ';--g2:' + app.g2 + '">' + window.iconArt(app) + '</div>' +
    '<h2>' + esc(app.name) + '</h2><p>التطبيق ده مش مبني في البروتوتايب.</p></div></div>';
};

/* ---------- framed desktop: fit the phone to the window ---------- */
function fitDevice(){
  const framed = window.innerWidth >= 520 && window.innerHeight >= 700;
  const s = framed ? Math.min(1, (window.innerHeight - 56) / 870) : 1;
  document.documentElement.style.setProperty('--dscale', s.toFixed(4));
}
fitDevice();
window.addEventListener('resize', fitDevice);
window.addEventListener('orientationchange', fitDevice);

/* ---------- boot + deep links ---------- */
const bootScreen = q.get('screen'), bootApp = q.get('app');
if(q.get('install')) q.get('install').split(',').forEach(id => { if(window.appById(id)) OS.install(id); });
applyState(); statusBarTone(); renderHome(); paintLockNotifs(); paintNC(); paintLockNext(); paintClock(); paintBattery();
window.LIVE.on(() => { paintBattery(); paintClock(); });
setInterval(paintClock, 5000);

if(bootScreen === 'cc') setTimeout(openCC, 40);
else if(bootScreen === 'notif') setTimeout(openNC, 40);
else if(bootScreen === 'search') setTimeout(openSearch, 60);
else if(bootScreen === 'folder'){
  const item = HOME.pages.flat().find(it => it && it.folder);
  if(item) setTimeout(() => openFolder(item), 40);
} else if(bootScreen === 'switcher'){ RECENT = ['calculator','notes','photos','music']; setTimeout(openSwitcher, 40); }
if(q.get('page')) setTimeout(() => OS.goPage(+q.get('page')), 80);
if(bootApp) setTimeout(() => openApp(bootApp, null, {instant:NO_ANIM}), 40);
const unlocked = q.get('unlocked') === '1' || bootScreen === 'home' || bootApp || ['cc','notif','search','folder','switcher'].indexOf(bootScreen) > -1;
if(unlocked){ lock.classList.add('is-unlocked','is-hidden'); document.body.classList.remove('is-locked'); }
else document.body.classList.add('is-locked');

if(bootEl){
  if(q.get('boot') === '0' || NO_ANIM) bootEl.remove();
  else setTimeout(() => { bootEl.classList.add('is-gone'); setTimeout(() => bootEl.remove(), 620); }, 1150);
}
})();
