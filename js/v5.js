/* NOVA 5 - wallpaper from your own photos, calmer notifications, arabic calendar, photo widget */
(function(){
'use strict';
const OS = window.OS, NOVA = window.NOVA, IMPL = window.IMPL, el = window.el;
const $ = id => document.getElementById(id);
const WPKEY = 'nova.v5.wp';
const V = OS.lsGet('nova.v5.state', {}) || {};
const saveV = () => OS.lsSet('nova.v5.state', V);

/* ============ 1. wallpaper engine ============ */
const PRESETS = [
  ['Aurora', '#3a7bd5', '#8e5cf7'], ['Sunset', '#ff9f43', '#ff3b5c'], ['Graphite', '#4a4a4f', '#1c1c1e'],
  ['Lagoon', '#0aa2c0', '#0a5cc0'], ['Sand', '#e0b073', '#a8763e'], ['Midnight', '#1b2a4a', '#070b14'],
  ['Nova', '#2f9bff', '#8e5cf7']
];
function wpSrc(){ const s = OS.lsGet(WPKEY, ''); return typeof s === 'string' ? s : ''; }
function wpLayer(){
  const w = $('wallpaper');
  if(!w) return null;
  let l = w.querySelector('.wp-photo');
  if(!l){ l = document.createElement('div'); l.className = 'wp-photo'; w.insertBefore(l, w.firstElementChild); }
  return l;
}
function paintWp(){
  const l = wpLayer();
  if(!l) return;
  let src = wpSrc();
  if(!src && String(OS.state.wallpaper) === 'custom'){ OS.state.wallpaper = '1'; if(OS.applyState) OS.applyState(); }
  if(src && l.dataset.src !== src){ l.style.backgroundImage = 'url("' + src + '")'; l.dataset.src = src; }
  const on = !!src && String(OS.state.wallpaper) === 'custom';
  l.classList.toggle('is-on', on);
}
function shrink(src){
  return new Promise((res, rej) => {
    const img = new Image();
    img.onload = () => {
      const max = 1400;
      const w0 = img.naturalWidth || img.width, h0 = img.naturalHeight || img.height;
      if(!w0 || !h0) return rej(new Error('empty'));
      const k = Math.min(1, max / Math.max(w0, h0));
      const w = Math.max(1, Math.round(w0 * k)), h = Math.max(1, Math.round(h0 * k));
      const c = document.createElement('canvas');
      c.width = w; c.height = h;
      c.getContext('2d').drawImage(img, 0, 0, w, h);
      let out = src;
      try{ out = c.toDataURL('image/jpeg', 0.82); }catch(e){}
      res(out);
    };
    img.onerror = () => rej(new Error('bad'));
    img.src = src;
  });
}
function applyWallpaper(src, opts){
  return shrink(src).then(data => {
    if(!OS.lsSet(WPKEY, data)){ OS.toast('الصورة كبيرة على مساحة التخزين'); return false; }
    OS.state.wallpaper = 'custom';
    if(OS.applyState) OS.applyState();
    paintWp();
    if(opts && opts.addToPhotos){ try{ OS.addPhoto(data); }catch(e){}; try{ injectPhotoWidget(); }catch(e){} }
    OS.toast('الخلفية اتغيرت');
    refreshRow();
    return true;
  }).catch(() => { OS.toast('مقدرتش أقرا الصورة'); return false; });
}
function usePreset(n){
  OS.state.wallpaper = String(n);
  if(OS.applyState) OS.applyState();
  paintWp();
  OS.toast('الخلفية اتغيرت');
}
function dropPhoto(){
  OS.lsSet(WPKEY, '');
  if(String(OS.state.wallpaper) === 'custom'){ OS.state.wallpaper = '1'; if(OS.applyState) OS.applyState(); }
  paintWp();
  refreshRow();
  OS.toast('رجعت الخلفية الافتراضية');
}
function refreshRow(){
  const v = document.querySelector('#v5WpRow .row__val');
  if(v) v.textContent = wpSrc() ? 'صورة مخصصة' : 'مفيش';
}
function markSheet(){
  const cur = String(OS.state.wallpaper);
  document.querySelectorAll('.v5-wp [data-preset]').forEach(b => b.classList.toggle('is-on', b.dataset.preset === cur));
}
function wpSheet(){
  const cur = String(OS.state.wallpaper), has = !!wpSrc();
  OS.sheet('<div class="v4-sheet v5-wp">' +
    '<div class="sheet__grab"></div><h3>الخلفية</h3>' +
    '<div class="v5-wp__grid">' +
      PRESETS.map((p, i) => '<button class="v5-wp__sw' + (cur === String(i + 1) ? ' is-on' : '') + '" data-preset="' + (i + 1) + '" style="--g1:' + p[1] + ';--g2:' + p[2] + '"><span>' + p[0] + '</span></button>').join('') +
      (has ? '<button class="v5-wp__sw v5-wp__sw--photo' + (cur === 'custom' ? ' is-on' : '') + '" data-preset="custom"><span>صورتك</span></button>' : '') +
    '</div>' +
    '<button class="v5-btn v5-btn--main" id="v5Pick">' + (has ? 'اختر صورة تانية من صورك' : 'اختر صورة من صورك') + '</button>' +
    (has ? '<button class="v5-btn" id="v5Drop">شيل صورة الخلفية</button>' : '') +
    '<input type="file" id="v5File" accept="image/*" style="display:none">' +
    '<p class="v5-note">الصورة بتتحفظ على الجهاز ده بس، وبتفضل بعد ما تقفل الصفحة.</p>' +
    '<button class="v4-done" data-close="1">تمام</button></div>');
}
function photoSheet(src){
  OS.sheet('<div class="v4-sheet"><div class="sheet__grab"></div><h3>الصورة</h3>' +
    '<div class="v5-pv"><img src="' + src + '" alt=""></div>' +
    '<button class="v5-btn v5-btn--main" id="v5SetWp">تعيينها خلفية</button>' +
    '<button class="v5-btn v5-btn--danger" id="v5DelPhoto">حذف الصورة</button>' +
    '<button class="v4-done" data-close="1">تمام</button></div>');
  $('v5SetWp').addEventListener('click', () => { applyWallpaper(src).then(ok => { if(ok) OS.closeSheet(); }); });
  $('v5DelPhoto').addEventListener('click', () => {
    const rest = (OS.photos() || []).filter(p => p !== src);
    OS.lsSet('nova.photos.v2', rest);
    if(wpSrc() === src) dropPhoto();
    OS.closeSheet();
    OS.toast('الصورة اتمسحت');
    OS.openApp('photos', null);
  });
}

/* delegated wiring (sheet content is replaced, so handlers live on document) */
document.addEventListener('click', e => {
  const sw = e.target.closest('.v5-wp [data-preset]');
  if(sw){
    if(sw.dataset.preset === 'custom'){
      OS.state.wallpaper = 'custom';
      if(OS.applyState) OS.applyState();
      paintWp();
    } else usePreset(sw.dataset.preset);
    markSheet();
    return;
  }
  if(e.target.closest('#v5Pick')){ const f = $('v5File'); if(f) f.click(); return; }
  if(e.target.closest('#v5Drop')){ dropPhoto(); OS.closeSheet(); return; }
}, true);
document.addEventListener('change', e => {
  const f = e.target.closest('#v5File');
  if(!f || !f.files || !f.files[0]) return;
  const rd = new FileReader();
  rd.onload = () => { applyWallpaper(rd.result, {addToPhotos: true}).then(ok => { if(ok) OS.closeSheet(); }); };
  rd.onerror = () => OS.toast('مقدرتش أقرا الصورة');
  rd.readAsDataURL(f.files[0]);
}, true);

/* Photos: the share button sets the wallpaper or deletes the shot */
document.addEventListener('click', e => {
  const btn = e.target.closest('.photo-view__bar button');
  if(!btn || !/مشاركة/.test(btn.textContent || '')) return;
  const img = document.querySelector('.photo-view__img img');
  if(!img) return;
  e.preventDefault();
  e.stopPropagation();
  photoSheet(img.src);
}, true);

/* keep the photo layer in sync with state changes */
(function wrapApply(){
  const orig = OS.applyState;
  if(!orig) return;
  OS.applyState = function(){ const r = orig.apply(this, arguments); try{ paintWp(); }catch(e){} return r; };
})();
OS.setWallpaper = src => applyWallpaper(src, {addToPhotos: true});

/* ============ 2. one notification at a time ============ */
(function calmNotifs(){
  const orig = OS.notify;
  if(!orig) return;
  const q = [];
  let busy = false;
  const live = () => {
    const box = $('banners');
    return box ? box.querySelectorAll('.banner').length : 0;
  };
  function pump(){
    if(busy) return;
    const o = q.shift();
    if(!o) return;
    busy = true;
    try{ orig.call(OS, o); }catch(e){}
    let waited = 0;
    const tick = () => {
      waited += 250;
      if(live() > 0 && waited < 7000) return setTimeout(tick, 250);
      busy = false;
      pump();
    };
    setTimeout(tick, 400);
  }
  OS.notify = function(o){ q.push(o); pump(); };
})();

/* ============ 3. arabic calendar ============ */
(function arabicCalendar(){
  const orig = IMPL.calendar;
  if(!orig) return;
  const M = ['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'];
  const D = ['ح','ن','ث','ر','خ','ج','س'];
  const AR = /[\u0621-\u064A]/;
  IMPL.calendar = function(host, app){
    orig.call(this, host, app);
    const fix = () => {
      const cal = host.querySelector('.cal');
      if(!cal) return;
      const m = cal.querySelector('.cal__month');
      if(m && !AR.test(m.textContent)){
        const parts = m.textContent.trim().split(/\s+/);
        const idx = new Date(parts[0] + ' 1, ' + parts[1]).getMonth();
        if(!isNaN(idx) && parts[1]) m.textContent = M[idx] + ' ' + parts[1];
      }
      const dow = cal.querySelectorAll('.cal__dow span');
      if(dow.length === 7 && !AR.test(dow[0].textContent)) dow.forEach((s, i) => { s.textContent = D[i]; });
    };
    fix();
    try{ new MutationObserver(fix).observe(host, {childList: true, subtree: true, characterData: true}); }catch(e){}
  };
})();

/* ============ 4. settings rows ============ */
function addSettingsRows(host){
  if(host.querySelector('#v5WpRow')) return;
  let anchor = null;
  host.querySelectorAll('.row').forEach(r => {
    const l = r.querySelector('.row__label');
    if(l && l.textContent.trim() === 'الخلفية' && r.querySelector('.row__val')) anchor = r;
  });
  if(!anchor){
    host.querySelectorAll('.listhead').forEach(h => { if(/NOVA 5/.test(h.textContent)) anchor = h; });
  }
  if(!anchor) return;
  const CHEV = '<svg class="row__chev" viewBox="0 0 8 13"><path d="M1.4 1l5 5.5-5 5.5"/></svg>';
  const WP = '<svg viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="16" rx="3" fill="none" stroke="#fff" stroke-width="1.8"/><circle cx="8.5" cy="9.5" r="1.8"/><path d="M4 17l5-4.4 4.4 3.6 3-2.4 3.6 3.2" fill="none" stroke="#fff" stroke-width="1.8"/></svg>';
  const PH = '<svg viewBox="0 0 24 24"><rect x="3" y="4.4" width="18" height="15.2" rx="3" fill="none" stroke="#fff" stroke-width="1.8"/><circle cx="8.6" cy="10" r="1.7"/><path d="M4 18l5.4-4.8 4.2 3.4 2.8-2.2L20 18" fill="none" stroke="#fff" stroke-width="1.8"/></svg>';
  const html = '<div class="row row--tap" id="v5WpRow"><div class="row__ico" style="--g1:#ff375f">' + WP + '</div>' +
      '<div class="row__label">الخلفية من صورك</div><div class="row__val">' + (wpSrc() ? 'صورة مخصصة' : 'مفيش') + '</div>' + CHEV + '</div>' +
    '<div class="row row--tap" id="v5PhotosRow"><div class="row__ico" style="--g1:#ff9f0a">' + PH + '</div>' +
      '<div class="row__label">صوري</div><div class="row__val">' + ((OS.photos() || []).length || 'مفيش') + '</div>' + CHEV + '</div>';
  if(anchor.classList.contains('row')) anchor.insertAdjacentHTML('afterend', html);
  else anchor.insertAdjacentHTML('beforebegin', html);
  const r1 = host.querySelector('#v5WpRow'), r2 = host.querySelector('#v5PhotosRow');
  if(r1) r1.addEventListener('click', wpSheet);
  if(r2) r2.addEventListener('click', () => OS.openApp('photos', null));
}
(function wrapSettings(){
  const orig = IMPL.settings;
  if(!orig) return;
  IMPL.settings = function(host, app){
    orig.call(this, host, app);
    try{ addSettingsRows(host); }catch(e){}
  };
})();

/* ============ 5. photo widget on page two ============ */
function injectPhotoWidget(){
  const track = $('track');
  if(!track) return;
  const page = track.querySelectorAll('.home__page')[1];
  if(!page) return;
  const shots = OS.photos() || [];
  const last = shots[0];
  let w = page.querySelector('#v5PhotoW');
  const inner = '<button class="v5-w__card" id="v5PhotoCard">' +
      (last ? '<div class="v5-w__img" style="background-image:url(\'' + last + '\')"></div>'
            : '<div class="v5-w__img v5-w__img--empty"><span>مفيش صور لسه</span></div>') +
      '<div class="v5-w__meta"><b>الصور</b><span>' + (shots.length ? shots.length + ' صورة من كاميرتك' : 'صوّر حاجة من الكاميرا') + '</span></div>' +
    '</button>';
  if(!w){
    w = el('<div class="v5-w" id="v5PhotoW">' + inner + '</div>');
    const box = page.querySelector('.v4-w');
    if(box && box.parentNode === page) box.appendChild(w);
    else page.appendChild(w);
    const card = w.querySelector('#v5PhotoCard');
    if(card) card.addEventListener('click', () => OS.openApp('photos', null));
  } else {
    w.innerHTML = inner;
    const card = w.querySelector('#v5PhotoCard');
    if(card) card.addEventListener('click', () => OS.openApp('photos', null));
  }
}

/* ============ 6. what's new + version ============ */
function whatsNew5(){
  OS.sheet('<div class="v4-sheet v5-new"><div class="sheet__grab"></div><h3>NOVA 5.0</h3>' +
    '<p>اللي اتضاف فوق 4.0:</p>' +
    '<div class="v5-new__row"><b>خلفية من صورك</b><span>من الإعدادات ← الخلفية، أو من أي صورة في تطبيق Photos: اضغط مشاركة ← تعيينها خلفية. بتفضل محفوظة على جهازك.</span></div>' +
    '<div class="v5-new__row"><b>صوري في ويدجت</b><span>آخر صورة من الكاميرا بقت على الصفحة التانية.</span></div>' +
    '<div class="v5-new__row"><b>إشعارات أهدى</b><span>إشعار واحد في المرة بدل ما يغطوا الشاشة.</span></div>' +
    '<div class="v5-new__row"><b>تقويم عربي</b><span>اسم الشهر وأيام الأسبوع بالعربي.</span></div>' +
    '<button class="v4-done" data-close="1">تمام</button></div>');
}
(function hookWhatsNew(){
  document.addEventListener('click', e => {
    const r = e.target.closest('[data-v4open="new"]');
    if(!r) return;
    e.preventDefault();
    e.stopPropagation();
    whatsNew5();
  }, true);
})();
function relabelCC(){
  document.querySelectorAll('[data-v4cc="nova"]').forEach(t => {
    const c = t.cloneNode(true);
    const s = c.querySelector('span');
    if(s) s.textContent = 'NOVA 5';
    t.replaceWith(c);
    c.addEventListener('click', whatsNew5);
  });
}
(function wrapClose(){
  const orig = OS.closeApp;
  if(!orig) return;
  OS.closeApp = function(){ const r = orig.apply(this, arguments); setTimeout(() => { try{ injectPhotoWidget(); }catch(e){} }, 60); return r; };
})();
(function version(){
  const sub = document.querySelector('.boot__sub');
  if(sub && !/5\.0/.test(sub.textContent)) sub.textContent = 'الإصدار 5.0';
})();

/* ============ init ============ */
function start(){
  paintWp();
  try{ injectPhotoWidget(); }catch(e){}
  try{ relabelCC(); }catch(e){}
  if(!V.welcome5){
    V.welcome5 = true; saveV();
    setTimeout(() => OS.notify({appId:'photos', app:'NOVA 5', title:'5.0 نزل', body:'اختار خلفية من صورك من الإعدادات، وبقت آخر صورة على الصفحة التانية.'}), 2600);
  }
}
if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
else start();
setTimeout(start, 900);
window.LIVE && window.LIVE.on && window.LIVE.on(() => { try{ injectPhotoWidget(); }catch(e){} });
})();
