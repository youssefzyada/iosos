/* NOVA 3 - app registry + first-party icon art */
(function(){
'use strict';
const DOW = ['SUN','MON','TUE','WED','THU','FRI','SAT'];

/* extra gradients used by the web-app glyphs */
(function(){
  const defs = document.getElementById('idefs');
  if(defs) defs.insertAdjacentHTML('beforeend',
    '<linearGradient id="gGoog" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#4285f4"/><stop offset=".38" stop-color="#34a853"/><stop offset=".68" stop-color="#fbbc05"/><stop offset="1" stop-color="#ea4335"/></linearGradient>' +
    '<linearGradient id="gTT" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#25f4ee"/><stop offset=".5" stop-color="#fff"/><stop offset="1" stop-color="#fe2c55"/></linearGradient>');
})();

const now = () => (window.OS && window.OS.now ? window.OS.now() : new Date());

const ICON = {
  settings: () => '<circle cx="12" cy="12" r="9.5" fill="none" stroke="url(#gSteel)" stroke-width="3.5" stroke-dasharray="3.9 1.9"/>' +
    '<circle cx="12" cy="12" r="8.1" fill="url(#gSteel)"/><circle cx="12" cy="12" r="3.3" fill="#3c3c42"/>' +
    '<circle cx="12" cy="12" r="3.3" fill="none" stroke="#26262b" stroke-width=".6"/>',
  calculator: () => '<rect x="3.8" y="2.2" width="16.4" height="19.6" rx="3.6" fill="#ececf1"/>' +
    '<rect x="6.2" y="4.8" width="11.6" height="3.4" rx="1.2" fill="#c6c6cf"/>' +
    '<g fill="#3a3a40"><rect x="6.2" y="10.4" width="2.7" height="2.7" rx=".9"/><rect x="10.65" y="10.4" width="2.7" height="2.7" rx=".9"/><rect x="6.2" y="14.6" width="2.7" height="2.7" rx=".9"/><rect x="10.65" y="14.6" width="2.7" height="2.7" rx=".9"/><rect x="6.2" y="18.8" width="2.7" height="2.4" rx=".9"/><rect x="10.65" y="18.8" width="2.7" height="2.4" rx=".9"/></g>' +
    '<g fill="#ff9f0a"><rect x="15.1" y="10.4" width="2.7" height="2.7" rx=".9"/><rect x="15.1" y="14.6" width="2.7" height="2.7" rx=".9"/><rect x="15.1" y="18.8" width="2.7" height="2.4" rx=".9"/></g>',
  notes: () => '<rect x="4.4" y="2.4" width="15.2" height="19.2" rx="2.6" fill="#fff"/>' +
    '<path d="M4.4 5a2.6 2.6 0 012.6-2.6h10a2.6 2.6 0 012.6 2.6v4H4.4z" fill="#fff3c4"/>' +
    '<g stroke="#c9c9cf" stroke-width="1.25" stroke-linecap="round"><path d="M7.6 11.8h8.8M7.6 14.8h8.8M7.6 17.8h5.4"/></g>',
  photos: () => '<span class="ico-photos"></span>',
  clock: () => '<circle cx="12" cy="12" r="9.6" fill="#fff"/><circle cx="12" cy="12" r="9.6" fill="none" stroke="#dcdce2" stroke-width=".5"/>' +
    '<g stroke="#1c1c1e" stroke-linecap="round" stroke-width="1.15"><path d="M12 3.4v1.5M12 19.1v1.5M3.4 12h1.5M19.1 12h1.5"/></g>' +
    '<path d="M12 12V6.9" stroke="#1c1c1e" stroke-width="1.7" stroke-linecap="round"/><path d="M12 12l3.6 2.4" stroke="#1c1c1e" stroke-width="1.7" stroke-linecap="round"/>' +
    '<path d="M12 12.9V6.2" stroke="#ff3b30" stroke-width=".85" stroke-linecap="round"/>' +
    '<circle cx="12" cy="12" r="1" fill="#ff3b30"/>',
  calendar: () => {
    const d = now();
    return '<rect x="3.2" y="3.4" width="17.6" height="17.4" rx="3.2" fill="#fff"/>' +
      '<path d="M3.2 6.6a3.2 3.2 0 013.2-3.2h11.2a3.2 3.2 0 013.2 3.2v2H3.2z" fill="#ff3b30"/>' +
      '<text x="12" y="8.1" font-size="3.3" font-weight="700" fill="#fff" text-anchor="middle" font-family="Inter,sans-serif">' + DOW[d.getDay()] + '</text>' +
      '<text x="12" y="18.2" font-size="8.2" font-weight="600" fill="#1c1c1e" text-anchor="middle" font-family="Inter,sans-serif">' + d.getDate() + '</text>';
  },
  reminders: () => '<rect x="2.8" y="2.8" width="18.4" height="18.4" rx="4" fill="#fff"/>' +
    '<circle cx="7.6" cy="7.9" r="1.55" fill="#ff3b30"/><rect x="10.4" y="7.1" width="7" height="1.6" rx=".8" fill="#c7c7cc"/>' +
    '<circle cx="7.6" cy="12" r="1.55" fill="#0a84ff"/><rect x="10.4" y="11.2" width="7" height="1.6" rx=".8" fill="#c7c7cc"/>' +
    '<circle cx="7.6" cy="16.1" r="1.55" fill="#ff9f0a"/><rect x="10.4" y="15.3" width="4.8" height="1.6" rx=".8" fill="#c7c7cc"/>',
  weather: () => '<circle cx="9" cy="8.8" r="3.7" fill="url(#gSun)"/>' +
    '<g stroke="url(#gSun)" stroke-width="1.4" stroke-linecap="round"><path d="M9 2.4v1.7M9 13.5v1.7M2.6 8.8h1.7M13.7 8.8h1.7M4.4 4.2l1.2 1.2M12.4 12.2l1.2 1.2M13.6 4.2l-1.2 1.2M5.6 12.2l-1.2 1.2"/></g>' +
    '<path d="M18 19.6H8.8a3.5 3.5 0 01-.3-7 5.2 5.2 0 019.9 1.2 3 3 0 01-.4 5.8z" fill="#fff" opacity=".96"/>',
  maps: () => '<path d="M-2 18.6L26 6.6" stroke="#fff" stroke-width="3.4"/><path d="M-2 18.6L26 6.6" stroke="#ffcf5c" stroke-width="1.1"/>' +
    '<path d="M4.6 5.2l14.8-2.6" stroke="rgba(255,255,255,.7)" stroke-width="1.2"/>' +
    '<path d="M12 4.6a5.1 5.1 0 015.1 5.1c0 3.5-5.1 8.5-5.1 8.5s-5.1-5-5.1-8.5A5.1 5.1 0 0112 4.6z" fill="#fff"/>' +
    '<circle cx="12" cy="9.7" r="2.1" fill="#0a84ff"/>',
  camera: () => '<rect x="2.2" y="6.2" width="19.6" height="13.4" rx="3.6" fill="#e2e2e8"/>' +
    '<rect x="8.8" y="3.6" width="6.4" height="3.4" rx="1.3" fill="#e2e2e8"/>' +
    '<circle cx="12" cy="12.9" r="4.7" fill="url(#gLens)"/><circle cx="12" cy="12.9" r="4.7" fill="none" stroke="#9a9aa2" stroke-width=".9"/>' +
    '<path d="M8.6 9.4a4.7 4.7 0 016.6-.3" stroke="rgba(255,255,255,.35)" stroke-width="1.1" fill="none" stroke-linecap="round"/>' +
    '<circle cx="19.2" cy="8.8" r=".85" fill="#ffd60a"/>',
  mail: () => '<rect x="2.4" y="5.2" width="19.2" height="13.6" rx="2.8" fill="#fff"/>' +
    '<path d="M3.6 6.8L12 13.2l8.4-6.4" fill="none" stroke="#0a6bff" stroke-width="1.5" stroke-linejoin="round" stroke-linecap="round"/>',
  files: () => '<path d="M2.4 7.2a2.4 2.4 0 012.4-2.4h3.8l2.1 2.5h8.5a2.4 2.4 0 012.4 2.4v8.7a2.4 2.4 0 01-2.4 2.4H4.8a2.4 2.4 0 01-2.4-2.4z" fill="#fff" opacity=".95"/>' +
    '<path d="M2.4 10.6h19.2v7.8a2.4 2.4 0 01-2.4 2.4H4.8a2.4 2.4 0 01-2.4-2.4z" fill="#cfe6ff"/>',
  stocks: () => '<g stroke="#2c2c31" stroke-width=".7"><path d="M2.6 17.4h18.8M2.6 12.6h18.8M2.6 7.8h18.8"/></g>' +
    '<path d="M2.8 16.4l4.6-4.8 3.4 2.6 4.2-5.4 6 2.6" fill="none" stroke="#32d74b" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
  books: () => '<path d="M12 6.6C10.4 5.2 8 4.6 5.2 4.6a1 1 0 00-1 1v11.6a1 1 0 001 1c2.8 0 5.2.6 6.8 2z" fill="#fff"/>' +
    '<path d="M12 6.6c1.6-1.4 4-2 6.8-2a1 1 0 011 1v11.6a1 1 0 01-1 1c-2.8 0-5.2.6-6.8 2z" fill="#f2f2f6"/>' +
    '<path d="M12 6.6v13.6" stroke="#d6d6dc" stroke-width=".8"/>',
  health: () => '<path d="M12 20.3S3.4 14.8 3.4 9.4A4.5 4.5 0 0112 6.9a4.5 4.5 0 018.6 2.5c0 5.4-8.6 10.9-8.6 10.9z" fill="url(#gHeart)"/>',
  wallet: () => '<rect x="3" y="5.6" width="18" height="11.4" rx="2.4" fill="#ffd60a" stroke="rgba(255,255,255,.5)" stroke-width=".6"/>' +
    '<rect x="3" y="8.2" width="18" height="11.4" rx="2.4" fill="#ff3b30" stroke="rgba(255,255,255,.5)" stroke-width=".6"/>' +
    '<rect x="3" y="10.8" width="18" height="11.4" rx="2.4" fill="#0a84ff" stroke="rgba(255,255,255,.55)" stroke-width=".6"/>' +
    '<rect x="14.6" y="14.2" width="6.4" height="3.4" rx="1.7" fill="rgba(255,255,255,.85)"/>',
  phone: () => '<path d="M7 2.6l2.8 4.2-2.1 2.2c1.2 2.5 3.1 4.4 5.6 5.6l2.2-2.1 4.2 2.8-.5 2.6c-.2 1-1.1 1.7-2.1 1.6C11 19.5 5.5 14 4.8 6.9c-.1-1 .6-1.9 1.6-2.1z" fill="#fff"/>',
  safari: () => '<circle cx="12" cy="12" r="9.3" fill="rgba(255,255,255,.12)"/><circle cx="12" cy="12" r="9.3" fill="none" stroke="#fff" stroke-width="1.5"/>' +
    '<g stroke="#fff" stroke-width=".9" opacity=".75"><path d="M12 2.7v1.7M12 19.6v1.7M2.7 12h1.7M19.6 12h1.7"/></g>' +
    '<path d="M16.3 7.7l-3.7 6.7-6.7 3.7 3.7-6.7z" fill="#ff3b30"/>' +
    '<path d="M12.6 14.4L5.9 18.1l3.7-6.7z" fill="#fff"/>',
  messages: () => '<path d="M12 3.4c5 0 9 3.3 9 7.4s-4 7.4-9 7.4c-.9 0-1.8-.1-2.6-.3l-4 2 .9-3.4C4.3 15.3 3 13.2 3 10.8c0-4.1 4-7.4 9-7.4z" fill="#fff"/>',
  music: () => '<path d="M19.4 3.4l-8.6 1.9v10.6a3.1 3.1 0 10-1.9 2.9c1.6 0 2.9-1.3 2.9-2.9V8.6l5.7-1.3v6a3.1 3.1 0 10-1.9 2.9c1.6 0 2.9-1.3 2.9-2.9z" fill="#fff"/>',
  store: () => '<path d="M4.8 8.6h14.4l-1.1 11.1a2.1 2.1 0 01-2.1 1.9H8a2.1 2.1 0 01-2.1-1.9z" fill="#fff"/>' +
    '<path d="M7 8.6V6.4a5 5 0 0110 0v2.2" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round"/>',
  google: () => '<text x="12" y="17.4" font-size="16" font-weight="800" text-anchor="middle" font-family="Inter,sans-serif" fill="url(#gGoog)">G</text>',
  youtube: () => '<rect x="2.2" y="5.6" width="19.6" height="12.8" rx="4.2" fill="#fff"/><path d="M10.1 9.3l5.2 2.7-5.2 2.7z" fill="#ff0033"/>',
  whatsapp: () => '<path d="M12 3.4c5 0 9 3.3 9 7.4s-4 7.4-9 7.4c-.9 0-1.8-.1-2.6-.3l-4 2 .9-3.4C4.3 15.3 3 13.2 3 10.8c0-4.1 4-7.4 9-7.4z" fill="#fff"/>' +
    '<path d="M9.5 7.9c.6 2.2 2.4 4 4.6 4.6" fill="none" stroke="#25d366" stroke-width="1.7" stroke-linecap="round"/>' +
    '<circle cx="9.1" cy="7.5" r="1.15" fill="#25d366"/><circle cx="14.5" cy="12.9" r="1.15" fill="#25d366"/>',
  wiki: () => '<text x="12" y="17.6" font-size="15.5" font-weight="700" text-anchor="middle" font-family="Georgia,serif" fill="#fff">W</text>',
  github: () => '<path d="M12 3.2a8.4 8.4 0 00-2.7 16.4c.4.1.6-.2.6-.4v-1.6c-2.3.5-2.8-1.1-2.8-1.1-.4-1-1-1.3-1-1.3-.8-.5.1-.5.1-.5.9.1 1.3.9 1.3.9.8 1.3 2 .9 2.5.7.1-.6.3-1 .6-1.2-1.9-.2-3.8-.9-3.8-4.1 0-.9.3-1.6.8-2.2-.1-.2-.4-1 .1-2.1 0 0 .7-.2 2.3.8a7.9 7.9 0 014.2 0c1.6-1 2.3-.8 2.3-.8.5 1.1.2 1.9.1 2.1.5.6.8 1.3.8 2.2 0 3.2-1.9 3.9-3.8 4.1.3.3.6.9.6 1.7v2.5c0 .2.2.5.6.4A8.4 8.4 0 0012 3.2z" fill="#fff"/>',
  x: () => '<path d="M3.8 3.6h4.5l3.9 5.3 4.6-5.3h3.4l-6.4 7.3 6.7 9.5h-4.5l-4.2-5.9-5 5.9H3.4l6.9-8z" fill="#fff"/>',
  tiktok: () => '<path d="M14.2 3.2h2.2c.2 1.7 1.3 3 3 3.3v2.3a6.2 6.2 0 01-3-1v5.7a4.7 4.7 0 11-4.7-4.7c.3 0 .5 0 .8.1v2.4a2.3 2.3 0 101.7 2.2z" fill="#fff"/>',
  gmail: () => '<rect x="2.4" y="5.4" width="19.2" height="13.2" rx="2.4" fill="#fff"/>' +
    '<path d="M4.2 18V8.4l7.8 5.8 7.8-5.8V18h-2.6v-6.2L12 15.6 6.8 11.8V18z" fill="#ea4335"/>',
  pin: () => '<path d="M12 21.4s7-5.8 7-10.6A7 7 0 005 10.8c0 4.8 7 10.6 7 10.6z" fill="#fff"/><circle cx="12" cy="10.6" r="2.6" fill="#0a84ff"/>',
  timer: () => '<circle cx="12" cy="13.4" r="7.9" fill="none" stroke="#fff" stroke-width="2"/><path d="M12 9.2v4.4l3 1.8" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round"/><path d="M9.4 2.6h5.2" stroke="#fff" stroke-width="2.2" stroke-linecap="round"/>',
  converter: () => '<path d="M3.6 8.6h13.2l-3.4-3.4" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M20.4 15.4H7.2l3.4 3.4" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
  paint: () => '<path d="M5.2 15.8l9.6-9.6a2.4 2.4 0 013.4 3.4L8.6 19.2z" fill="#fff"/><path d="M3.6 20.6l4-1.2-2.8-2.8z" fill="#fff"/>',
  dice: () => '<rect x="3.2" y="3.2" width="17.6" height="17.6" rx="4.2" fill="none" stroke="#fff" stroke-width="1.9"/>' +
    '<g fill="#fff"><circle cx="8.6" cy="8.6" r="1.65"/><circle cx="15.4" cy="8.6" r="1.65"/><circle cx="12" cy="12" r="1.65"/><circle cx="8.6" cy="15.4" r="1.65"/><circle cx="15.4" cy="15.4" r="1.65"/></g>',
  flash: () => '<path d="M13.6 1.8L4.4 13.6h5.2l-1 8.6 9.4-12h-5.2z" fill="#fff"/>'
};

const APPS = [
  {id:'settings',  name:'Settings',  ar:'الإعدادات', g1:'#e2e2e8', g2:'#8e8e96', icon:'settings'},
  {id:'calculator',name:'Calculator',ar:'الحاسبة',   g1:'#e6e6ec', g2:'#b4b4bd', icon:'calculator'},
  {id:'notes',     name:'Notes',     ar:'ملاحظات',   g1:'#ffe27a', g2:'#ffb300', icon:'notes'},
  {id:'photos',    name:'Photos',    ar:'الصور',     g1:'#ffffff', g2:'#e6e6ec', icon:'photos', light:true},
  {id:'clock',     name:'Clock',     ar:'الساعة',    g1:'#3a3a3e', g2:'#0a0a0c', icon:'clock'},
  {id:'calendar',  name:'Calendar',  ar:'التقويم',   g1:'#ffffff', g2:'#e9e9ef', icon:'calendar', light:true},
  {id:'reminders', name:'Reminders', ar:'التذكيرات', g1:'#ffffff', g2:'#e9e9ef', icon:'reminders', light:true},
  {id:'weather',   name:'Weather',   ar:'الطقس',     g1:'#4fb4ff', g2:'#0b5ed7', icon:'weather'},
  {id:'maps',      name:'Maps',      ar:'الخرايط',   g1:'#b7e59f', g2:'#4fb8a0', icon:'maps'},
  {id:'camera',    name:'Camera',    ar:'الكاميرا',  g1:'#d4d4da', g2:'#9a9aa2', icon:'camera'},
  {id:'mail',      name:'Mail',      ar:'البريد',    g1:'#57a8ff', g2:'#0a5cff', icon:'mail'},
  {id:'files',     name:'Files',     ar:'الملفات',   g1:'#5ec8ff', g2:'#0a7cff', icon:'files'},
  {id:'stocks',    name:'Stocks',    ar:'الأسهم',    g1:'#2c2c30', g2:'#0a0a0c', icon:'stocks'},
  {id:'books',     name:'Books',     ar:'الكتب',     g1:'#ffb457', g2:'#e06b00', icon:'books'},
  {id:'health',    name:'Health',    ar:'الصحة',     g1:'#ffffff', g2:'#ececf0', icon:'health', light:true},
  {id:'wallet',    name:'Wallet',    ar:'المحفظة',   g1:'#2c2c30', g2:'#0a0a0c', icon:'wallet'},
  {id:'store',     name:'Nova Store',ar:'متجر نوفا',  g1:'#2f9bff', g2:'#5e5ce6', icon:'store'},
  {id:'timer',     name:'المؤقت',    ar:'مؤقت',      g1:'#3a3a3e', g2:'#0a0a0c', icon:'timer'},
  {id:'converter', name:'محوّل',     ar:'محول وحدات', g1:'#ffb457', g2:'#e06b00', icon:'converter'}
];

const DOCK = [
  {id:'phone',    name:'Phone',    ar:'التليفون', g1:'#5ee27a', g2:'#0e9b3c', icon:'phone'},
  {id:'safari',   name:'Safari',   ar:'سفاري',    g1:'#4fb8ff', g2:'#0a63e0', icon:'safari'},
  {id:'messages', name:'Messages', ar:'الرسايل',  g1:'#63e06a', g2:'#0f9d3f', icon:'messages'},
  {id:'music',    name:'Music',    ar:'الموسيقى', g1:'#ff5c72', g2:'#c1003a', icon:'music'}
];

const ALL_APPS = APPS.concat(DOCK);
function appById(id){ return ALL_APPS.find(a => a.id === id); }

function iconArt(app){
  const fn = ICON[app.icon] || ICON.settings;
  let g = fn();
  if(g.trim().startsWith('<span')) return g;
  return '<svg viewBox="0 0 24 24" aria-hidden="true">' + g + '</svg>';
}

/* store items + their app entries are appended by apps-c.js */
window.NOVA = window.NOVA || {};
Object.assign(window.NOVA, {ICON, APPS, DOCK, ALL_APPS, appById, iconArt, DOW});
window.appById = appById;
window.iconArt = iconArt;
window.ALL_APPS = ALL_APPS;
window.escapeHTML = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
window.el = function(html){ const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
})();
/* NOVA 3 - live data: battery, network, weather (open-meteo), sun times, geo, crypto */
(function(){
'use strict';
const CAIRO = {lat:30.0444, lon:31.2357, name:'القاهرة', tz:'Africa/Cairo'};
const WX_KEY = 'nova.wx.v3';
const listeners = [];

const LIVE = window.LIVE = {
  batt:{level:1, charging:false, supported:false},
  net:{online:navigator.onLine, type:''},
  wx:null, wxAt:0, wxError:'',
  aqi:null,
  crypto:null,
  geo:null,
  place:CAIRO
};
LIVE.on = fn => { listeners.push(fn); };
const emit = () => listeners.forEach(f => { try{ f(); }catch(e){} });

/* ---------- battery ---------- */
function batteryInit(){
  if(!navigator.getBattery){ LIVE.batt.supported = false; return; }
  navigator.getBattery().then(b => {
    LIVE.batt.supported = true;
    const upd = () => {
      LIVE.batt.level = Math.round(b.level * 100) / 100;
      LIVE.batt.charging = !!b.charging;
      emit();
    };
    ['levelchange','chargingchange'].forEach(e => b.addEventListener(e, upd));
    upd();
  }).catch(() => { LIVE.batt.supported = false; });
}

/* ---------- network ---------- */
function netInit(){
  const upd = () => {
    LIVE.net.online = navigator.onLine;
    const c = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
    LIVE.net.type = c && c.effectiveType ? String(c.effectiveType).toUpperCase() : '';
    document.body.classList.toggle('is-offline', !LIVE.net.online);
    emit();
  };
  window.addEventListener('online', upd);
  window.addEventListener('offline', upd);
  upd();
}

/* ---------- weather codes ---------- */
const CODES = {
  0:['صافي','clear'], 1:['صافي غالباً','clear'], 2:['غيوم متفرقة','partly'], 3:['غائم','cloudy'],
  45:['شبورة','fog'], 48:['شبورة متجمدة','fog'],
  51:['رذاذ خفيف','drizzle'], 53:['رذاذ','drizzle'], 55:['رذاذ كثيف','drizzle'],
  56:['رذاذ متجمد','drizzle'], 57:['رذاذ متجمد','drizzle'],
  61:['مطر خفيف','rain'], 63:['مطر','rain'], 65:['مطر غزير','rain'],
  66:['مطر متجمد','rain'], 67:['مطر متجمد','rain'],
  71:['ثلج خفيف','snow'], 73:['ثلج','snow'], 75:['ثلج كثيف','snow'], 77:['حبيبات ثلج','snow'],
  80:['زخات مطر','rain'], 81:['زخات قوية','rain'], 82:['زخات عنيفة','rain'],
  85:['زخات ثلج','snow'], 86:['زخات ثلج','snow'],
  95:['عاصفة رعدية','thunder'], 96:['رعد وحبيبات','thunder'], 99:['رعد وحبيبات','thunder']
};
LIVE.codeLabel = c => (CODES[c] || ['غير معروف','cloudy'])[0];
LIVE.codeKind = c => (CODES[c] || ['','cloudy'])[1];

const WICON = {
  clear:'<circle cx="12" cy="12" r="4.6"/><g stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><path d="M12 2.6v2.2M12 19.2v2.2M2.6 12h2.2M19.2 12h2.2M5.4 5.4l1.6 1.6M17 17l1.6 1.6M18.6 5.4L17 7M7 17l-1.6 1.6"/></g>',
  moon:'<path d="M20.4 15.6A8.8 8.8 0 019.2 4.2a8.6 8.6 0 1011.2 11.4z"/>',
  partly:'<circle cx="9" cy="8.6" r="3.4"/><path d="M17.8 19.4H8.6a3.5 3.5 0 01-.3-7 5.2 5.2 0 019.9 1.2 3 3 0 01-.4 5.8z"/>',
  cloudy:'<path d="M18.4 19.6H7.6a4.2 4.2 0 01-.4-8.4 6 6 0 0111.5 1.4 3.6 3.6 0 01-.3 7z"/>',
  rain:'<path d="M18 15.6H7.8a3.9 3.9 0 01-.3-7.8 5.7 5.7 0 0110.9 1.3 3.4 3.4 0 01-.4 6.5z"/><g stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M9 18.4l-.9 2.6M13 18.4l-.9 2.6M17 18.4l-.9 2.6"/></g>',
  drizzle:'<path d="M18 15.4H7.8a3.9 3.9 0 01-.3-7.8 5.7 5.7 0 0110.9 1.3 3.4 3.4 0 01-.4 6.5z"/><g stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M10 18.2v1.6M14 18.2v1.6"/></g>',
  thunder:'<path d="M18 15.2H7.8a3.9 3.9 0 01-.3-7.8 5.7 5.7 0 0110.9 1.3 3.4 3.4 0 01-.4 6.5z"/><path d="M12.6 16.4l-2.6 3.6h2.2l-.7 2.6 3.1-4h-2.2z"/>',
  snow:'<path d="M18 15.2H7.8a3.9 3.9 0 01-.3-7.8 5.7 5.7 0 0110.9 1.3 3.4 3.4 0 01-.4 6.5z"/><g stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M9.4 18.4v2.6M8.1 19.1l2.6 1.2M10.7 19.1l-2.6 1.2M15 18.4v2.6M13.7 19.1l2.6 1.2M16.3 19.1l-2.6 1.2"/></g>',
  fog:'<path d="M18 14.4H7.8a3.9 3.9 0 01-.3-7.8 5.7 5.7 0 0110.9 1.3 3.4 3.4 0 01-.4 6.5z"/><g stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M5 17.4h14M6.6 20.2h10.8"/></g>'
};
LIVE.wxIcon = (code, isDay) => {
  const k = LIVE.codeKind(code);
  let key = k;
  if(k === 'clear' && isDay === 0) key = 'moon';
  const svg = WICON[key] || WICON.cloudy;
  return '<svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor">' + svg + '</svg>';
};

/* ---------- weather fetch ---------- */
const Q = 'latitude=' + CAIRO.lat + '&longitude=' + CAIRO.lon + '&timezone=Africa%2FCairo';
const WX_URL = 'https://api.open-meteo.com/v1/forecast?' + Q +
  '&current=temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,weather_code,wind_speed_10m,wind_direction_10m,pressure_msl' +
  '&hourly=temperature_2m,weather_code,precipitation_probability' +
  '&daily=weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset,precipitation_probability_max,uv_index_max' +
  '&forecast_days=7';
const AQ_URL = 'https://air-quality-api.open-meteo.com/v1/air-quality?' + Q + '&current=european_aqi,pm2_5';

function cacheWx(){
  try{ localStorage.setItem(WX_KEY, JSON.stringify({wx:LIVE.wx, aqi:LIVE.aqi, at:Date.now()})); }catch(e){}
}
function readCache(){
  try{
    const r = JSON.parse(localStorage.getItem(WX_KEY) || 'null');
    if(r && r.wx){ LIVE.wx = r.wx; LIVE.aqi = r.aqi || null; LIVE.wxAt = r.at || 0; LIVE.wxCached = true; }
  }catch(e){}
}

LIVE.loadWeather = function(){
  if(!navigator.onLine) return Promise.resolve(false);
  return fetch(WX_URL, {cache:'no-store'}).then(r => {
    if(!r.ok) throw new Error('HTTP ' + r.status);
    return r.json();
  }).then(j => {
    const c = j.current, d = j.daily, h = j.hourly;
    const hours = [];
    if(h && h.time){
      const nowH = new Date();
      const idx = h.time.findIndex(t => new Date(t) >= nowH);
      const start = idx < 0 ? 0 : Math.max(0, idx - 1);
      for(let i = start; i < Math.min(start + 12, h.time.length); i++){
        hours.push({t:h.time[i], temp:Math.round(h.temperature_2m[i]), code:h.weather_code[i], pop:h.precipitation_probability ? h.precipitation_probability[i] : null});
      }
    }
    const days = [];
    if(d && d.time){
      for(let i = 0; i < d.time.length; i++){
        days.push({date:d.time[i], code:d.weather_code[i], hi:Math.round(d.temperature_2m_max[i]), lo:Math.round(d.temperature_2m_min[i]),
          sunrise:d.sunrise[i], sunset:d.sunset[i], pop:d.precipitation_probability_max ? d.precipitation_probability_max[i] : null,
          uv:d.uv_index_max ? d.uv_index_max[i] : null});
      }
    }
    LIVE.wx = {
      temp:Math.round(c.temperature_2m), feels:Math.round(c.apparent_temperature), code:c.weather_code,
      isDay:c.is_day, humidity:c.relative_humidity_2m, wind:Math.round(c.wind_speed_10m), windDir:c.wind_direction_10m,
      precip:c.precipitation, pressure:Math.round(c.pressure_msl), hours, days,
      sunrise:days[0] ? days[0].sunrise : null, sunset:days[0] ? days[0].sunset : null,
      hi:days[0] ? days[0].hi : null, lo:days[0] ? days[0].lo : null
    };
    LIVE.wxAt = Date.now(); LIVE.wxCached = false; LIVE.wxError = '';
    cacheWx(); emit();
    return true;
  }).catch(e => {
    LIVE.wxError = e.message || 'network';
    emit();
    return false;
  });
};

LIVE.loadAir = function(){
  if(!navigator.onLine) return Promise.resolve();
  fetch(AQ_URL, {cache:'no-store'}).then(r => r.ok ? r.json() : null).then(j => {
    if(j && j.current){ LIVE.aqi = {aqi:Math.round(j.current.european_aqi), pm:Math.round((j.current.pm2_5 || 0) * 10) / 10}; cacheWx(); emit(); }
  }).catch(() => {});
};

/* ---------- crypto (real quotes, keyless + CORS) ---------- */
const CRYPTO = ['bitcoin','ethereum','solana','binancecoin'];
LIVE.loadCrypto = function(){
  if(!navigator.onLine) return Promise.resolve();
  const url = 'https://api.coingecko.com/api/v3/simple/price?ids=' + CRYPTO.join(',') +
    '&vs_currencies=usd&include_24hr_change=true&include_market_cap=true';
  return fetch(url, {cache:'no-store'}).then(r => r.ok ? r.json() : null).then(j => {
    if(!j) return;
    LIVE.crypto = CRYPTO.filter(k => j[k]).map(k => ({id:k, usd:j[k].usd, chg:j[k].usd_24h_change, cap:j[k].usd_market_cap}));
    emit();
  }).catch(() => {});
};

/* ---------- geolocation ---------- */
LIVE.locate = function(){
  return new Promise((res, rej) => {
    if(!navigator.geolocation) return rej(new Error('unsupported'));
    navigator.geolocation.getCurrentPosition(p => {
      LIVE.geo = {lat:p.coords.latitude, lon:p.coords.longitude, acc:Math.round(p.coords.accuracy), at:Date.now()};
      emit(); res(LIVE.geo);
    }, err => rej(err), {enableHighAccuracy:true, timeout:9000, maximumAge:60000});
  });
};

/* ---------- storage ---------- */
LIVE.storage = function(){
  let total = 0;
  const items = [];
  try{
    for(let i = 0; i < localStorage.length; i++){
      const k = localStorage.key(i);
      const v = localStorage.getItem(k) || '';
      const b = (k.length + v.length) * 2;
      total += b;
      items.push({key:k, bytes:b, value:v});
    }
  }catch(e){}
  return {total, items:items.sort((a, b) => b.bytes - a.bytes)};
};

/* ---------- helpers ---------- */
LIVE.hhmm = function(iso){
  if(!iso) return '--:--';
  const m = String(iso).match(/T(\d{2}):(\d{2})/);
  return m ? m[1] + ':' + m[2] : '--:--';
};
LIVE.when = ts => {
  if(!ts) return '';
  const m = Math.round((Date.now() - ts) / 60000);
  if(m < 1) return 'الآن';
  if(m < 60) return 'من ' + m + ' دقيقة';
  const h = Math.round(m / 60);
  if(h < 24) return 'من ' + h + ' ساعة';
  return 'من ' + Math.round(h / 24) + ' يوم';
};

/* ---------- boot ---------- */
readCache();
batteryInit();
netInit();
LIVE.place = CAIRO;
setTimeout(() => { LIVE.loadWeather(); LIVE.loadAir(); }, 400);
setInterval(() => { if(document.visibilityState === 'visible') LIVE.loadWeather(); }, 15 * 60 * 1000);
})();
/* NOVA 3 - shared app helpers + Settings */
(function(){
'use strict';
const IMPL = window.IMPL = window.IMPL || {};
const esc = window.escapeHTML;
const el = window.el;

const BACK = '<svg viewBox="0 0 12 20"><path d="M10.4 1.6L2.2 10l8.2 8.4"/></svg>';

function navBar(title, opts){
  opts = opts || {};
  const left = opts.left !== undefined ? opts.left : (opts.back ? BACK + ' رجوع' : '');
  const right = opts.right || '';
  const cls = 'navbar' + (opts.dark ? ' navbar--dark' : '') + (opts.big ? ' navbar--big' : '');
  if(opts.big){
    return '<div class="' + cls + '"><div class="navbar__top">' +
      '<div class="navbar__btn"' + (opts.back ? ' data-back="1"' : '') + '>' + left + '</div>' +
      '<div class="navbar__btn navbar__btn--right">' + right + '</div></div>' +
      '<h1>' + title + '</h1></div>';
  }
  return '<div class="' + cls + '">' +
    '<div class="navbar__btn"' + (opts.back ? ' data-back="1"' : '') + '>' + left + '</div>' +
    '<div class="navbar__title">' + title + '</div>' +
    '<div class="navbar__btn navbar__btn--right">' + right + '</div></div>';
}
function pushPage(host, title, bodyHTML, opts){
  opts = opts || {};
  const p = el('<div class="app app--push">' + navBar(title, {back:true}) + '<div class="app__body">' + bodyHTML + '</div></div>');
  p.style.background = 'var(--bg)';
  host.appendChild(p);
  p.querySelector('[data-back]').addEventListener('click', () => {
    p.style.transition = 'transform .32s cubic-bezier(.32,.72,0,1)';
    p.style.transform = 'translateX(100%)';
    setTimeout(() => p.remove(), 320);
  });
  if(opts.after) opts.after(p);
  return p;
}
Object.assign(window.NOVA, {IMPL, navBar, pushPage});

function fmtBytes(b){
  if(b < 1024) return b + ' B';
  if(b < 1048576) return (b / 1024).toFixed(1) + ' KB';
  return (b / 1048576).toFixed(2) + ' MB';
}

/* ---------- Settings ---------- */
IMPL.settings = function(host){
  const S = window.OS.state;
  const L = window.LIVE;

  const ico = p => '<svg viewBox="0 0 24 24">' + p + '</svg>';
  const AIR = ico('<path d="M12 2c.8 0 1.4.6 1.4 1.4v5.9l6.2 3.7c.3.2.4.5.4.8v1.5c0 .4-.4.7-.8.6L13.4 14v4.1l2.3 1.7c.2.1.3.3.3.5v1.2c0 .4-.3.6-.6.5L12 21l-3.4 1c-.3.1-.6-.1-.6-.5v-1.2c0-.2.1-.4.3-.5l2.3-1.7V14l-5.8 1.9c-.4.1-.8-.2-.8-.6v-1.5c0-.3.1-.6.4-.8l6.2-3.7V3.4C10.6 2.6 11.2 2 12 2z"/>');
  const WIFI = ico('<path d="M12 18.5a1.9 1.9 0 100-3.8 1.9 1.9 0 000 3.8z"/><path d="M12 6.2c3 0 5.7 1.2 7.8 3.1l-1.8 1.9A8.6 8.6 0 0012 8.9c-2.3 0-4.4.9-6 2.3L4.2 9.3A11.2 11.2 0 0112 6.2z"/><path d="M12 10.7c1.8 0 3.5.7 4.8 1.9l-1.8 1.9a4.6 4.6 0 00-6 0l-1.8-1.9a7.2 7.2 0 014.8-1.9z"/>');
  const BT = ico('<path d="M11.4 2.2l6 4.6c.4.3.4.9 0 1.2L13.2 12l4.2 4c.4.3.4.9 0 1.2l-6 4.6c-.5.4-1.2 0-1.2-.6v-6.9l-4 3.2-1.4-1.7 5.1-3.8-5.1-3.8 1.4-1.7 4 3.2V2.8c0-.6.7-1 1.2-.6z"/>');
  const CELL = ico('<rect x="3" y="15" width="3.4" height="6" rx="1"/><rect x="8.2" y="11" width="3.4" height="10" rx="1"/><rect x="13.4" y="7" width="3.4" height="14" rx="1"/><rect x="18.6" y="3" width="3.4" height="18" rx="1"/>');
  const CHEV = '<svg class="row__chev" viewBox="0 0 8 13"><path d="M1.4 1l5 5.5-5 5.5"/></svg>';
  const toggle = (key, label, icon, grad) => '<div class="row"><div class="row__ico" style="--g1:' + grad + '">' + icon + '</div>' +
    '<div class="row__label">' + label + '</div><div class="switch ' + (S[key] ? 'is-on' : '') + '" data-switch="' + key + '"></div></div>';
  const link = (key, label, icon, grad, val) => '<div class="row row--tap" data-open="' + key + '"><div class="row__ico" style="--g1:' + grad + '">' + icon + '</div>' +
    '<div class="row__label">' + label + '</div><div class="row__val">' + val + '</div>' + CHEV + '</div>';

  const netLabel = () => {
    if(!L.net.online) return 'مقفول';
    if(S.airplane) return 'Airplane';
    return S.wifiName || 'Wi-Fi';
  };

  const body = `
    <div class="list" style="margin-top:8px">
      <div class="row row--tap profile" data-open="account">
        <div class="profile__av">YZ</div>
        <div class="profile__meta"><b>يوسف زيادة</b><span>NOVA ID · iCloud · Media</span></div>
        ${CHEV}
      </div>
    </div>
    <div class="list">
      ${toggle('airplane','Airplane Mode',AIR,'#ff9f0a')}
      ${link('wifi','Wi-Fi',WIFI,'#0a84ff',netLabel())}
      ${toggle('bluetooth','Bluetooth',BT,'#0a84ff')}
      ${link('cell','Cellular',CELL,'#34c759', L.net.online ? (L.net.type || 'On') : 'Off')}
    </div>
    <div class="list">
      ${link('notif','الإشعارات','<svg viewBox="0 0 24 24"><path d="M12 2.6a6 6 0 016 6v4.2l1.8 3.2a1 1 0 01-.9 1.5H5.1a1 1 0 01-.9-1.5L6 12.8V8.6a6 6 0 016-6z"/><path d="M9.6 19.4a2.6 2.6 0 004.8 0z"/></svg>','#ff3b30','')}
      ${link('sounds','الأصوات','<svg viewBox="0 0 24 24"><path d="M4 9.4h3.4L12 5v14l-4.6-4.4H4z"/><path d="M15.4 8.6a4.8 4.8 0 010 6.8M18 6a8.4 8.4 0 010 12" stroke="#fff" stroke-width="1.9" fill="none" stroke-linecap="round"/></svg>','#ff2d55', S.sounds ? 'On' : 'Off')}
    </div>
    <div class="listhead">Appearance</div>
    <div class="list">
      ${toggle('dark','Dark Mode','<svg viewBox="0 0 24 24"><path d="M20 15.2A8.6 8.6 0 019.4 4.2a8.8 8.8 0 1010.6 11z"/></svg>','#5e5ce6')}
      ${toggle('trueTone','True Tone','<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="4.6"/><path d="M12 1.8v2.6M12 19.6v2.6M1.8 12h2.6M19.6 12h2.6M4.8 4.8l1.9 1.9M17.3 17.3l1.9 1.9M19.2 4.8l-1.9 1.9M6.7 17.3l-1.9 1.9" stroke="#fff" stroke-width="1.9" stroke-linecap="round" fill="none"/></svg>','#0a84ff')}
      <div class="slider-row"><span style="font-size:15px;width:86px">السطوع</span>
        <input class="os-range" type="range" min="25" max="100" value="${Math.round(S.brightness * 100)}" data-range="brightness"></div>
      ${link('wallpaper','الخلفية','<svg viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="16" rx="3" fill="none" stroke="#fff" stroke-width="1.8"/><circle cx="8.5" cy="9.5" r="1.8"/><path d="M4 17l5-4.4 4.4 3.6 3-2.4 3.6 3.2" fill="none" stroke="#fff" stroke-width="1.8"/></svg>','#0a84ff', ['Aurora','Sunset','Graphite','Lagoon','Sand','Midnight','Nova'][(+S.wallpaper || 1) - 1])}
    </div>
    <div class="listhead">General</div>
    <div class="list">
      ${link('about','حول الجهاز','<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9" fill="none" stroke="#fff" stroke-width="1.8"/><path d="M12 10.6V17" stroke="#fff" stroke-width="2" stroke-linecap="round"/><circle cx="12" cy="7.4" r="1.3"/></svg>','#8e8e93','')}
      ${link('storage','التخزين','<svg viewBox="0 0 24 24"><ellipse cx="12" cy="6.4" rx="7.6" ry="3"/><path d="M4.4 6.4v11.2c0 1.7 3.4 3 7.6 3s7.6-1.3 7.6-3V6.4" fill="none" stroke="#fff" stroke-width="1.8"/><path d="M4.4 12c0 1.7 3.4 3 7.6 3s7.6-1.3 7.6-3" fill="none" stroke="#fff" stroke-width="1.8"/></svg>','#8e8e93', fmtBytes(window.LIVE.storage().total))}
      <div class="row row--tap" data-open="reset"><div class="row__ico" style="--g1:#ff3b30"><svg viewBox="0 0 24 24"><path d="M12 4.2a7.8 7.8 0 107.6 9.6h-2.2A5.6 5.6 0 1112 6.4c1.6 0 3 .7 4 1.8h-2.6v2.2h5.4V5h-2.2v1.6A7.7 7.7 0 0012 4.2z"/></svg></div>
        <div class="row__label" style="color:#ff3b30">مسح بيانات البروتوتايب</div></div>
    </div>
    <div style="text-align:center;font-size:11px;color:var(--ink3);padding:6px 30px 24px;line-height:1.7">NOVA 3.0 · browser prototype<br>البطارية والشبكة والطقس والخرايط بيانات حقيقية</div>`;

  host.innerHTML = '<div class="app">' + navBar('Settings', {big:true}) + '<div class="app__body" style="background:var(--bg2)">' + body + '</div></div>';
  const root = host.querySelector('.app');

  root.querySelectorAll('[data-switch]').forEach(sw => {
    sw.addEventListener('click', () => {
      const k = sw.dataset.switch;
      S[k] = !S[k];
      sw.classList.toggle('is-on', S[k]);
      window.OS.applyState();
      if(k === 'airplane' && S.airplane) window.OS.toast('Airplane mode on');
    });
  });
  root.querySelectorAll('[data-range]').forEach(r => {
    r.addEventListener('input', () => {
      S[r.dataset.range] = (+r.value) / 100;
      window.OS.applyState();
    });
  });

  const openPage = key => {
    if(key === 'account'){
      pushPage(root, 'NOVA ID', '<div class="list" style="margin-top:12px">' +
        '<div class="row"><div class="row__label">الاسم</div><div class="row__val">يوسف زيادة</div></div>' +
        '<div class="row"><div class="row__label">iCloud</div><div class="row__val">youssefzyada4292@gmail.com</div></div>' +
        '<div class="row"><div class="row__label">الجهاز</div><div class="row__val">NOVA (Web)</div></div></div>' +
        '<div class="settings-note">ده حسابك في NOVA. مفيش تسجيل دخول حقيقي هنا، البيانات محفوظة على المتصفح بس.</div>');
    }
    if(key === 'wifi'){
      const p = pushPage(root, 'Wi-Fi', '<div class="list" style="margin-top:12px"><div class="row">' +
        '<div class="row__ico" style="--g1:#0a84ff">' + WIFI + '</div><div class="row__label">Wi-Fi</div>' +
        '<div class="switch ' + (S.wifi ? 'is-on' : '') + '" data-w="1"></div></div>' +
        '<div class="row"><div class="row__label">اسم الشبكة</div><div class="row__val"><input class="wifi-name-input" style="width:120px;text-align:right" id="wifiName" value="' + esc(S.wifiName) + '"></div></div></div>' +
        '<div class="settings-note">المتصفح مبيسمحش لأي صفحة تقرا اسم شبكة الواي فاي الحقيقي. الحالة هنا (متصل / مقفول) جاية من <b>navigator.onLine</b> وهو حقيقي، والاسم اللي بتكتبه هو اللي بيظهر.</div>' +
        '<div class="list"><div class="row"><div class="row__label">الحالة</div><div class="row__val"><span class="wifi-dot" style="background:' + (L.net.online ? '#34c759' : '#ff453a') + '"></span>' + (L.net.online ? 'متصل' : 'مقفول') + '</div></div>' +
        '<div class="row"><div class="row__label">نوع الاتصال</div><div class="row__val">' + (L.net.type || '—') + '</div></div></div>');
      p.querySelector('[data-w]').addEventListener('click', e => { S.wifi = !S.wifi; e.currentTarget.classList.toggle('is-on', S.wifi); window.OS.applyState(); });
      p.querySelector('#wifiName').addEventListener('input', e => { S.wifiName = e.target.value || 'Wi-Fi'; window.OS.saveState(); window.OS.syncCC(); });
    }
    if(key === 'cell'){
      pushPage(root, 'Cellular', '<div class="list" style="margin-top:12px">' +
        '<div class="row"><div class="row__label">الحالة</div><div class="row__val">' + (L.net.online ? 'متصل بالإنترنت' : 'مقفول') + '</div></div>' +
        '<div class="row"><div class="row__label">نوع الشبكة</div><div class="row__val">' + (L.net.type || 'غير معروف') + '</div></div>' +
        '<div class="row"><div class="row__label">Airplane</div><div class="row__val">' + (S.airplane ? 'On' : 'Off') + '</div></div></div>' +
        '<div class="settings-note">نوع الشبكة جاي من <b>navigator.connection.effectiveType</b>، وده أقصى حاجة المتصفح بيسمح بيها. مفيش وصول لاسم الشبكة أو رقم الخط.</div>');
    }
    if(key === 'notif'){
      const apps = [['store','Nova Store'],['camera','Camera'],['photos','Photos'],['timer','المؤقت'],['settings','System'],['weather','Weather']];
      const p = pushPage(root, 'الإشعارات', '<div class="listhead">السماح بالإشعارات</div><div class="list">' +
        apps.map(a => '<div class="row"><div class="row__label">' + a[1] + '</div><div class="switch ' + (S.notif[a[0]] !== false ? 'is-on' : '') + '" data-n="' + a[0] + '"></div></div>').join('') + '</div>' +
        '<div class="settings-note">الإشعارات دي جوه NOVA بس. إشعارات النظام الحقيقية محتاجة خدمة Push وتسجيل، ومش متاحة لصفحة على GitHub Pages.</div>');
      p.querySelectorAll('[data-n]').forEach(sw => sw.addEventListener('click', () => {
        const k = sw.dataset.n;
        S.notif[k] = S.notif[k] === false;
        sw.classList.toggle('is-on', S.notif[k] !== false);
        window.OS.saveState();
      }));
    }
    if(key === 'sounds'){
      const p = pushPage(root, 'الأصوات', '<div class="list" style="margin-top:12px">' +
        '<div class="row"><div class="row__label">أصوات النظام</div><div class="switch ' + (S.sounds ? 'is-on' : '') + '" data-s="sounds"></div></div>' +
        '<div class="row"><div class="row__label">صوت الكيبورد</div><div class="switch ' + (S.keyClick ? 'is-on' : '') + '" data-s="keyClick"></div></div></div>' +
        '<div class="listhead">النغمة</div><div class="list">' +
        [['chime','Chime'],['pulse','Pulse'],['bell','Bell']].map(r => '<div class="row row--tap ring-row" data-ring="' + r[0] + '"><div class="ring-row__play"><svg viewBox="0 0 24 24"><path d="M7 4l13 8-13 8z"/></svg></div><b>' + r[1] + '</b>' + (S.ring === r[0] ? '<em>✓</em>' : '') + '</div>').join('') + '</div>' +
        '<div class="settings-note">الأصوات دي بتتولد بـ WebAudio في المتصفح، مفيش ملف صوت بيتحمّل.</div>');
      p.querySelectorAll('[data-s]').forEach(sw => sw.addEventListener('click', () => {
        const k = sw.dataset.s; S[k] = !S[k]; sw.classList.toggle('is-on', S[k]); window.OS.saveState();
      }));
      p.querySelectorAll('[data-ring]').forEach(row => row.addEventListener('click', () => {
        S.ring = row.dataset.ring; window.OS.saveState();
        window.OS.playRing(S.ring);
        p.querySelectorAll('[data-ring] em').forEach(e => e.remove());
        row.insertAdjacentHTML('beforeend', '<em>✓</em>');
      }));
    }
    if(key === 'wallpaper'){
      const names = ['Aurora','Sunset','Graphite','Lagoon','Sand','Midnight','Nova'];
      const p = pushPage(root, 'الخلفية', '<div class="list" style="margin-top:12px">' +
        names.map((n, i) => '<div class="row row--tap" data-wp="' + (i + 1) + '"><div class="row__ico" style="background:none;box-shadow:none"><span class="wpdot wpdot--' + (i + 1) + '"></span></div>' +
          '<div class="row__label">' + n + '</div>' + (String(S.wallpaper) === String(i + 1) ? '<span style="color:var(--tint);font-size:18px">✓</span>' : '') + '</div>').join('') + '</div>' +
        '<div class="settings-note">الخلفيات دي تدرجات CSS متعددة الطبقات مع حبيبات خفيفة، فبتكبر على أي مقاس شاشة من غير ما تفقد الجودة.</div>');
      p.querySelectorAll('[data-wp]').forEach(row => row.addEventListener('click', () => {
        S.wallpaper = row.dataset.wp; window.OS.applyState();
        p.querySelectorAll('[data-wp] span[style]').forEach(x => x.remove());
        row.insertAdjacentHTML('beforeend', '<span style="color:var(--tint);font-size:18px">✓</span>');
      }));
    }
    if(key === 'about'){
      const tz = (() => { try{ return Intl.DateTimeFormat().resolvedOptions().timeZone; }catch(e){ return '—'; } })();
      pushPage(root, 'حول الجهاز', '<div class="list" style="margin-top:12px">' +
        '<div class="row"><div class="row__label">الاسم</div><div class="row__val">NOVA</div></div>' +
        '<div class="row"><div class="row__label">الإصدار</div><div class="row__val">3.0</div></div>' +
        '<div class="row"><div class="row__label">الموديل</div><div class="row__val">Web Simulation</div></div>' +
        '<div class="row"><div class="row__label">الشاشة</div><div class="row__val">' + window.innerWidth + ' × ' + window.innerHeight + ' @ ' + (window.devicePixelRatio || 1) + 'x</div></div>' +
        '<div class="row"><div class="row__label">المنطقة الزمنية</div><div class="row__val">' + esc(tz) + '</div></div>' +
        '<div class="row"><div class="row__label">البطارية</div><div class="row__val">' + (L.batt.supported ? Math.round(L.batt.level * 100) + '%' + (L.batt.charging ? ' · بتتشحن' : '') : 'مش متاحة') + '</div></div>' +
        '<div class="row"><div class="row__label">الشبكة</div><div class="row__val">' + (L.net.online ? 'متصل' : 'مقفول') + '</div></div></div>' +
        '<div class="settings-note">NOVA صفحة ويب بتحاكي نظام موبايل: شاشة قفل، هوم، Control Center، وإشعارات. البطارية والشبكة والطقس والخرايط بتقرا من المتصفح والإنترنت بشكل حقيقي.</div>');
    }
    if(key === 'storage'){
      const st = window.LIVE.storage();
      const groups = [
        {label:'الصور', color:'#ff3b30', test:k => k.indexOf('nova.photos') === 0},
        {label:'ملاحظات وتذكيرات', color:'#ffd60a', test:k => k.indexOf('ios.notes') === 0 || k.indexOf('ios.reminders') === 0},
        {label:'الإعدادات والتطبيقات', color:'#0a84ff', test:k => k.indexOf('nova.') === 0},
        {label:'بيانات تانية', color:'#8e8e93', test:() => true}
      ];
      const used = {};
      st.items.forEach(it => { const g = groups.find(x => x.test(it.key)); used[g.label] = (used[g.label] || 0) + it.bytes; });
      const total = st.total || 1;
      const bar = groups.filter(g => used[g.label]).map(g => '<i style="width:' + (used[g.label] / total * 100).toFixed(1) + '%;background:' + g.color + '"></i>').join('');
      const legend = groups.filter(g => used[g.label]).map(g => '<span><i style="background:' + g.color + '"></i>' + g.label + ' · ' + fmtBytes(used[g.label]) + '</span>').join('');
      pushPage(root, 'التخزين', '<div class="hl__card" style="margin-top:12px"><div style="display:flex;justify-content:space-between;font-size:13px;margin-bottom:8px">' +
        '<span>مستخدم</span><b>' + fmtBytes(st.total) + '</b></div>' +
        '<div class="storage-bar">' + bar + '</div><div class="legend">' + legend + '</div></div>' +
        '<div class="listhead">مفاتيح التخزين</div><div class="list">' +
        (st.items.length ? st.items.slice(0, 12).map(it => '<div class="row"><div class="row__label" style="font-size:13px;font-family:ui-monospace,monospace">' + esc(it.key) + '</div><div class="row__val">' + fmtBytes(it.bytes) + '</div></div>').join('') : '<div class="row"><div class="row__label">فاضي</div></div>') + '</div>' +
        '<div class="settings-note">الأرقام دي محسوبة من <b>localStorage</b> الحقيقي في المتصفح (حجم المفاتيح والقيم بالبايت).</div>');
    }
    if(key === 'reset'){
      const p = pushPage(root, 'مسح البيانات', '<div style="padding:22px 22px 8px;font-size:14px;line-height:1.7;color:var(--ink2)">هيتمسح: الملاحظات، التذكيرات، الصور اللي اتاخدت، التطبيقات اللي اتسطّبت، والإعدادات. الخلفية والثيم يرجعوا للافتراضي.</div>');
      const btn = el('<div class="list" style="margin-top:6px"><div class="row row--tap" style="justify-content:center"><b style="color:#ff3b30;font-size:16px">امسح كل حاجة</b></div></div>');
      p.querySelector('.app__body').appendChild(btn);
      btn.addEventListener('click', () => { window.OS.resetAll(); p.remove(); window.OS.toast('البيانات اتمسحت'); });
    }
  };
  root.querySelectorAll('[data-open]').forEach(r => r.addEventListener('click', () => openPage(r.dataset.open)));
};

window.NOVA.fmtBytes = fmtBytes;
})();
