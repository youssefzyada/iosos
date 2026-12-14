/* NOVA 3 - Calculator, Notes, Reminders, Clock, Calendar */
(function(){
'use strict';
const IMPL = window.IMPL;
const esc = window.escapeHTML;
const el = window.el;
const navBar = window.NOVA.navBar;

/* ---------- Calculator ---------- */
IMPL.calculator = function(host){
  host.innerHTML = '<div class="calc"><div class="calc__display" id="calcOut">0</div>' +
    '<div class="calc__keys">' +
    '<button class="fn" data-k="ac">AC</button><button class="fn" data-k="sign">+/−</button><button class="fn" data-k="pct">%</button><button class="op" data-k="/">÷</button>' +
    '<button data-k="7">7</button><button data-k="8">8</button><button data-k="9">9</button><button class="op" data-k="*">×</button>' +
    '<button data-k="4">4</button><button data-k="5">5</button><button data-k="6">6</button><button class="op" data-k="-">−</button>' +
    '<button data-k="1">1</button><button data-k="2">2</button><button data-k="3">3</button><button class="op" data-k="+">+</button>' +
    '<button class="zero" data-k="0">0</button><button data-k=".">.</button><button class="op" data-k="=">=</button>' +
    '</div></div>';
  const out = host.querySelector('#calcOut');
  let cur = '0', prev = null, op = null, fresh = true;
  const fmt = n => {
    if(!isFinite(n)) return 'Error';
    const s = Math.abs(n) >= 1e12 ? n.toExponential(6) : String(Math.round(n * 1e10) / 1e10);
    return s;
  };
  const paint = () => {
    out.textContent = cur;
    out.classList.toggle('is-small', cur.length > 8);
    out.classList.toggle('is-tiny', cur.length > 12);
    host.querySelectorAll('.op').forEach(b => b.classList.toggle('is-active', op === b.dataset.k && fresh === false));
  };
  const compute = () => {
    const a = parseFloat(prev), b = parseFloat(cur);
    if(op === '+') return a + b;
    if(op === '-') return a - b;
    if(op === '*') return a * b;
    if(op === '/') return b === 0 ? NaN : a / b;
    return b;
  };
  host.querySelectorAll('[data-k]').forEach(b => b.addEventListener('click', () => {
    const k = b.dataset.k;
    if(/[0-9]/.test(k)){
      if(fresh){ cur = k; fresh = false; }
      else cur = cur === '0' ? k : cur + k;
    } else if(k === '.'){
      if(fresh){ cur = '0.'; fresh = false; }
      else if(cur.indexOf('.') < 0) cur += '.';
    } else if(k === 'ac'){ cur = '0'; prev = null; op = null; fresh = true; }
    else if(k === 'sign'){ cur = String(-parseFloat(cur)); }
    else if(k === 'pct'){ cur = String(parseFloat(cur) / 100); }
    else if(k === '='){
      if(op !== null){ cur = fmt(compute()); prev = null; op = null; fresh = true; }
    } else {
      if(op !== null && !fresh){ cur = fmt(compute()); }
      prev = cur; op = k; fresh = true;
    }
    paint();
    if(window.OS.state.keyClick) window.OS.tick();
  }));
  paint();
};

/* ---------- Notes ---------- */
const NOTES_KEY = 'ios.notes.v1';
const SEED_NOTES = [
  {id:'n1', text:'أفكار NOVA\n- بلور حقيقي في Control Center\n- أنيميشن spring للتطبيقات\n- بيانات حقيقية: بطارية، طقس، خرايط', updated:Date.now() - 3600e3},
  {id:'n2', text:'قائمة الشغل\nمراجعة تصميم الأيقونات\nتجربة على 390×844 و 375×667\nنشر النسخة التالتة', updated:Date.now() - 86400e3},
  {id:'n3', text:'فكرة سريعة\nلوحة الطقس في شاشة القفل تاخد درجة الحرارة الحقيقية من open-meteo من غير مفتاح.', updated:Date.now() - 172800e3}
];
function loadNotes(){ try{ const r = JSON.parse(localStorage.getItem(NOTES_KEY) || 'null'); return Array.isArray(r) ? r : JSON.parse(JSON.stringify(SEED_NOTES)); }catch(e){ return JSON.parse(JSON.stringify(SEED_NOTES)); } }
function saveNotes(l){ try{ localStorage.setItem(NOTES_KEY, JSON.stringify(l)); }catch(e){} }
const noteTitle = t => (String(t).split('\n')[0] || 'ملاحظة جديدة').slice(0, 60) || 'ملاحظة جديدة';
const noteSnip = t => String(t).split('\n').slice(1).filter(Boolean).join(' · ').slice(0, 80) || 'مفيش نص إضافي';
function rel(ts){
  const m = Math.round((Date.now() - ts) / 60000);
  if(m < 60) return m < 1 ? 'دلوقتي' : 'من ' + m + ' دقيقة';
  const h = Math.round(m / 60);
  if(h < 24) return 'من ' + h + ' ساعة';
  return new Date(ts).toLocaleDateString('en-GB', {day:'numeric', month:'short'});
}
IMPL.notes = function(host){
  let notes = loadNotes();
  function list(){
    host.innerHTML = '<div class="app">' + navBar('Notes', {big:true, right:'<span style="font-size:24px;line-height:1">✎</span>'}) +
      '<div class="app__body"><div class="notes__search"><svg viewBox="0 0 24 24"><path d="M10.5 3a7.5 7.5 0 015.9 12.1l4.3 4.3-1.6 1.6-4.3-4.3A7.5 7.5 0 1110.5 3zm0 2.2a5.3 5.3 0 100 10.6 5.3 5.3 0 000-10.6z"/></svg>ابحث</div>' +
      '<div class="list">' + (notes.length ? notes.slice().sort((a, b) => b.updated - a.updated).map(n =>
        '<button class="note-card" data-note="' + n.id + '"><h3>' + esc(noteTitle(n.text)) + '</h3>' +
        '<p><span>' + rel(n.updated) + '</span> · ' + esc(noteSnip(n.text)) + '</p></button>').join('')
        : '<div class="notes__empty">مفيش ملاحظات.<br>دوس ✎ فوق وابدأ تكتب.</div>') + '</div></div></div>';
    host.querySelectorAll('[data-note]').forEach(b => b.addEventListener('click', () => edit(b.dataset.note)));
    host.querySelector('.navbar__btn--right').addEventListener('click', () => edit(null));
    host.querySelector('.notes__search').addEventListener('click', () => window.OS.toast('الملاحظات محفوظة على المتصفح'));
  }
  function edit(id){
    const note = notes.find(n => n.id === id) || {id:'n' + Date.now(), text:'', updated:Date.now()};
    const page = el('<div class="app app--push">' + navBar('', {back:true, right:'تم'}) +
      '<div class="editor"><textarea placeholder="ابدأ الكتابة...">' + esc(note.text) + '</textarea></div></div>');
    host.appendChild(page);
    const ta = page.querySelector('textarea');
    setTimeout(() => ta.focus(), 60);
    const done = () => {
      note.text = ta.value;
      note.updated = Date.now();
      if(!note.text.trim()) notes = notes.filter(n => n.id !== note.id);
      else if(!notes.find(n => n.id === note.id)) notes.unshift(note);
      else notes = notes.map(n => n.id === note.id ? note : n);
      saveNotes(notes);
      window.OS.paintWidgets();
      page.remove();
      list();
    };
    page.querySelector('[data-back]').addEventListener('click', done);
    page.querySelector('.navbar__btn--right').addEventListener('click', done);
  }
  list();
};

/* ---------- Reminders ---------- */
const REM_KEY = 'ios.reminders.v1';
const SEED_REM = [
  {id:'r1', text:'راجع بلور الـ Control Center', done:false},
  {id:'r2', text:'صوّر النسخة التالتة على 375×667', done:false},
  {id:'r3', text:'انشر على GitHub Pages', done:true}
];
function loadRem(){ try{ const r = JSON.parse(localStorage.getItem(REM_KEY) || 'null'); return Array.isArray(r) ? r : JSON.parse(JSON.stringify(SEED_REM)); }catch(e){ return JSON.parse(JSON.stringify(SEED_REM)); } }
function saveRem(l){ try{ localStorage.setItem(REM_KEY, JSON.stringify(l)); }catch(e){} }
IMPL.reminders = function(host){
  let items = loadRem();
  function render(){
    const open = items.filter(i => !i.done), done = items.filter(i => i.done);
    host.innerHTML = '<div class="app">' + navBar('Reminders', {big:true, right:'<span style="font-size:24px;line-height:1">+</span>'}) +
      '<div class="app__body">' +
      '<div class="listhead">' + open.length + ' مطلوبين</div><div class="list">' +
      (open.length ? open.map(r => row(r)).join('') : '<div class="row"><div class="row__label" style="color:var(--ink2)">كل حاجة خلصت</div></div>') + '</div>' +
      (done.length ? '<div class="listhead">مكتملة</div><div class="list">' + done.map(r => row(r)).join('') + '</div>' : '') +
      '</div></div>';
    host.querySelectorAll('[data-rem]').forEach(r => r.addEventListener('click', () => {
      const it = items.find(x => x.id === r.dataset.rem);
      it.done = !it.done;
      saveRem(items); render(); window.OS.paintLockNext();
    }));
    host.querySelector('.navbar__btn--right').addEventListener('click', add);
  }
  function row(r){
    return '<div class="rem" data-rem="' + r.id + '"><span class="remcheck ' + (r.done ? 'is-done' : '') + '">' + (r.done ? '✓' : '') + '</span>' +
      '<b class="' + (r.done ? 'is-done' : '') + '">' + esc(r.text) + '</b><i>اليوم</i></div>';
  }
  function add(){
    const page = el('<div class="app app--push">' + navBar('تذكير جديد', {back:true, right:'حفظ'}) +
      '<div class="editor"><textarea placeholder="هتعمل إيه؟"></textarea></div></div>');
    host.appendChild(page);
    const ta = page.querySelector('textarea');
    setTimeout(() => ta.focus(), 60);
    page.querySelector('[data-back]').addEventListener('click', () => page.remove());
    page.querySelector('.navbar__btn--right').addEventListener('click', () => {
      const t = ta.value.trim();
      if(t){ items.unshift({id:'r' + Date.now(), text:t, done:false}); saveRem(items); }
      page.remove(); render(); window.OS.paintLockNext();
    });
  }
  render();
};

/* ---------- Clock ---------- */
IMPL.clock = function(host){
  const zones = [['Cairo','القاهرة','Africa/Cairo'],['London','لندن','Europe/London'],['New York','نيويورك','America/New_York'],['Tokyo','طوكيو','Asia/Tokyo'],['Dubai','دبي','Asia/Dubai']];
  host.innerHTML = '<div class="app">' + navBar('Clock', {big:true}) + '<div class="app__body"><div class="clock">' +
    '<div class="clock__big" id="clkBig">--:--</div><div class="clock__sub" id="clkSub"></div>' +
    '<div class="clock__list" id="clkList"></div>' +
    '<div style="width:100%;margin-top:10px" id="swWrap"></div></div></div></div>';
  const big = host.querySelector('#clkBig'), sub = host.querySelector('#clkSub'), list = host.querySelector('#clkList');
  const paint = () => {
    const d = window.OS.now();
    big.textContent = String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
    sub.textContent = d.toLocaleDateString('ar-EG', {weekday:'long', day:'numeric', month:'long'});
    list.innerHTML = zones.map(z => {
      let t = '--:--', off = '';
      try{
        t = new Intl.DateTimeFormat('en-GB', {hour:'2-digit', minute:'2-digit', hour12:false, timeZone:z[2]}).format(d);
        const local = new Intl.DateTimeFormat('en-GB', {hour:'2-digit', minute:'2-digit', hour12:false, timeZone:z[2], hourCycle:'h23'}).format(d);
        const here = new Intl.DateTimeFormat('en-GB', {hour:'2-digit', minute:'2-digit', hour12:false, timeZone:'Africa/Cairo', hourCycle:'h23'}).format(d);
        const diff = Math.round((parseInt(local) * 60 + parseInt(local.split(':')[1]) - parseInt(here) * 60 - parseInt(here.split(':')[1])) / 60);
        off = (diff === 0 ? 'نفس التوقيت' : (diff > 0 ? '+' + diff : diff) + ' س');
      }catch(e){}
      return '<div class="clock__row"><div><b>' + z[1] + '</b><span>' + off + '</span></div><i>' + t + '</i></div>';
    }).join('');
  };
  paint();
  const t = setInterval(paint, 1000);
  window.OS.onAppClose(() => clearInterval(t));

  /* stopwatch */
  const wrap = host.querySelector('#swWrap');
  wrap.innerHTML = '<div class="list" style="margin:0 14px"><div class="row" style="justify-content:space-between">' +
    '<div class="row__label">ساعة إيقاف</div><b id="swOut" style="font-size:17px;font-variant-numeric:tabular-nums">0:00.0</b></div>' +
    '<div class="row" style="gap:8px"><button class="store__btn" id="swGo" style="flex:1">ابدأ</button><button class="store__btn" id="swRst" style="flex:1;background:var(--fill);color:var(--ink)">تصفير</button></div></div>';
  let t0 = 0, acc = 0, running = false, iv = null;
  const out = wrap.querySelector('#swOut');
  const draw = () => {
    const ms = acc + (running ? Date.now() - t0 : 0);
    const s = ms / 1000;
    out.textContent = Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0') + '.' + Math.floor((ms % 1000) / 100);
  };
  wrap.querySelector('#swGo').addEventListener('click', e => {
    running = !running;
    if(running){ t0 = Date.now(); iv = setInterval(draw, 80); e.target.textContent = 'وقف'; }
    else { acc += Date.now() - t0; clearInterval(iv); e.target.textContent = 'ابدأ'; }
    draw();
  });
  wrap.querySelector('#swRst').addEventListener('click', () => { acc = 0; t0 = Date.now(); draw(); });
  window.OS.onAppClose(() => clearInterval(iv));
};

/* ---------- Calendar ---------- */
IMPL.calendar = function(host){
  const EVENTS = {
    3:  [{t:'9:30', n:'Standup مع الفريق', c:'#0a84ff'}],
    9:  [{t:'13:00', n:'غدا مع أحمد', c:'#ff9f0a'}],
    14: [{t:'11:00', n:'مراجعة NOVA v3', c:'#ff3b30'}, {t:'18:30', n:'جيم', c:'#34c759'}],
    18: [{t:'10:00', n:'مكالمة مع العميل', c:'#5e5ce6'}],
    22: [{t:'20:00', n:'عشاء عائلي', c:'#ff2d55'}],
    27: [{t:'16:00', n:'تسليم المشروع', c:'#ff3b30'}]
  };
  const d = window.OS.now();
  let view = new Date(d.getFullYear(), d.getMonth(), 1);
  let sel = d.getDate();
  function render(){
    const y = view.getFullYear(), m = view.getMonth();
    const first = new Date(y, m, 1).getDay();
    const days = new Date(y, m + 1, 0).getDate();
    const prevDays = new Date(y, m, 0).getDate();
    const cells = [];
    for(let i = first - 1; i >= 0; i--) cells.push({n:prevDays - i, out:true});
    for(let i = 1; i <= days; i++) cells.push({n:i, out:false});
    while(cells.length % 7) cells.push({n:cells.length - first - days + 1, out:true});
    const isThisMonth = y === d.getFullYear() && m === d.getMonth();
    const evs = (isThisMonth ? EVENTS[sel] : null) || [];
    host.innerHTML = '<div class="app">' + navBar('Calendar', {big:true}) + '<div class="app__body"><div class="cal">' +
      '<div class="cal__head"><div class="cal__month">' + view.toLocaleDateString('en-GB', {month:'long', year:'numeric'}) + '</div>' +
      '<div class="cal__nav"><button id="calPrev"><svg viewBox="0 0 12 20"><path d="M10 2L2 10l8 8"/></svg></button>' +
      '<button id="calNext"><svg viewBox="0 0 12 20"><path d="M2 2l8 8-8 8"/></svg></button></div></div>' +
      '<div class="cal__dow">' + ['S','M','T','W','T','F','S'].map(x => '<span>' + x + '</span>').join('') + '</div>' +
      '<div class="cal__grid">' + cells.map(c => {
        const today = isThisMonth && !c.out && c.n === d.getDate();
        const has = isThisMonth && !c.out && EVENTS[c.n];
        return '<div class="cal__day ' + (c.out ? 'out ' : '') + (today ? 'today ' : '') + (has ? 'has' : '') + '" data-day="' + (c.out ? '' : c.n) + '" style="' + (sel === c.n && !c.out && !today ? 'background:var(--fill);font-weight:600' : '') + '">' + c.n + '</div>';
      }).join('') + '</div>' +
      '<div class="cal__events"><div class="listhead" style="padding-left:6px">' + (evs.length ? evs.length + ' أحداث' : 'مفيش أحداث') + '</div>' +
      '<div class="list" style="margin:0">' + (evs.length ? evs.map(e => '<div class="row"><div class="row__ico" style="--g1:' + e.c + ';width:4px;border-radius:2px"></div>' +
        '<div class="row__label">' + e.n + '</div><div class="row__val">' + e.t + '</div></div>').join('') :
        '<div class="row"><div class="row__label" style="color:var(--ink2);font-size:14px">يوم فاضي. استمتع.</div></div>') + '</div></div>' +
      '</div></div></div>';
    host.querySelector('#calPrev').addEventListener('click', () => { view = new Date(y, m - 1, 1); render(); });
    host.querySelector('#calNext').addEventListener('click', () => { view = new Date(y, m + 1, 1); render(); });
    host.querySelectorAll('[data-day]').forEach(c => c.addEventListener('click', () => {
      if(!c.dataset.day) return;
      sel = +c.dataset.day; render();
    }));
  }
  render();
};
})();
/* NOVA 3 - Photos, Music (WebAudio), Weather (live), Maps (OpenStreetMap) */
(function(){
'use strict';
const IMPL = window.IMPL;
const esc = window.escapeHTML;
const el = window.el;
const navBar = window.NOVA.navBar;

/* ---------- Photos ---------- */
const PHOTO_KEY = 'nova.photos.v2';
const SETS = [
  ['#ff9a5c','#ff5f7e','#2b0b3f'],['#7ce7ff','#2f8bff','#08204a'],['#ffd98a','#e0894f','#3a1d10'],
  ['#b8f5c8','#3fbf8f','#062b2a'],['#d8c4ff','#7a4dff','#160a33'],['#ffe3b0','#ff9a3c','#5a1f08'],
  ['#a8e6ff','#4aa3ff','#071a3a'],['#ffc9de','#ff5f9e','#3a0a24'],['#d9f2ff','#5ab8e0','#0a2230'],
  ['#f5e6c8','#c9a15a','#2a1b08'],['#c8d4ff','#5e6bff','#0a0f33'],['#ffd4a8','#ff7a3c','#3a1208']
];
function photoLayers(i){
  const s = SETS[i % SETS.length];
  const sx = 20 + (i * 37) % 60, sy = 14 + (i * 23) % 40;
  return '<i style="--p1:' + s[0] + ';--p2:' + s[1] + ';--p3:' + s[2] + '"></i>' +
    '<span class="ph-sun" style="left:' + sx + '%;top:' + sy + '%"></span>' +
    '<span class="ph-hill"></span><span class="ph-hill h2"></span>';
}
function shots(){ try{ const r = JSON.parse(localStorage.getItem(PHOTO_KEY) || '[]'); return Array.isArray(r) ? r : []; }catch(e){ return []; } }
IMPL.photos = function(host){
  const mine = shots();
  const cells = mine.map((src, i) => '<button class="photos__cell" data-shot="' + i + '"><img src="' + src + '" alt=""></button>').join('') +
    SETS.map((s, i) => '<button class="photos__cell" data-gen="' + i + '">' + photoLayers(i) + '</button>').join('');
  host.innerHTML = '<div class="app">' + navBar('Photos', {big:true}) +
    '<div class="app__body"><div style="padding:0 14px 8px;font-size:12px;color:var(--ink2)">' +
    (mine.length ? mine.length + ' صورة من الكاميرا · ' : '') + SETS.length + ' صور في المكتبة</div>' +
    '<div class="photos__grid">' + cells + '</div></div></div>';
  const all = mine.map((src, i) => ({src:src})).concat(SETS.map((s, i) => ({gen:i})));
  host.querySelectorAll('[data-shot],[data-gen]').forEach(b => b.addEventListener('click', () => {
    const idx = b.dataset.shot !== undefined ? +b.dataset.shot : mine.length + (+b.dataset.gen);
    view(idx);
  }));
  function view(i){
    const p = el('<div class="photo-view"><div class="photo-view__stage"><div class="photo-view__slide"></div></div>' +
      '<div class="photo-view__bar"><button data-close>رجوع</button><span class="photo-view__count">' + (i + 1) + ' من ' + all.length + '</span><button>مشاركة</button></div></div>');
    const item = all[i];
    p.querySelector('.photo-view__slide').innerHTML = item.src
      ? '<div class="photo-view__img is-photo"><img src="' + item.src + '" alt=""></div>'
      : '<div class="photo-view__img" style="--p1:' + SETS[item.gen][0] + ';--p2:' + SETS[item.gen][1] + ';--p3:' + SETS[item.gen][2] + '">' + photoLayers(item.gen) + '</div>';
    host.appendChild(p);
    p.querySelector('[data-close]').addEventListener('click', () => p.remove());
    let x0 = null;
    const stage = p.querySelector('.photo-view__stage');
    stage.addEventListener('pointerdown', e => { x0 = e.clientX; });
    stage.addEventListener('pointerup', e => {
      if(x0 === null) return;
      const dx = e.clientX - x0; x0 = null;
      if(Math.abs(dx) > 40){ p.remove(); view((i + (dx < 0 ? 1 : all.length - 1)) % all.length); }
    });
  }
};

/* ---------- Music (real WebAudio) ---------- */
const TRACKS = [
  {name:'Midnight Drive', artist:'Neon Cairo', dur:214, a:['#ff2d55','#7a1fff','#00c2ff'], root:220, scale:[0,3,5,7,10,12,15]},
  {name:'Sand & Static', artist:'Nile Delta', dur:187, a:['#ffb457','#e0592b','#2a0f08'], root:196, scale:[0,2,3,7,9,10,12]},
  {name:'Glass Towers', artist:'Aurora Kid', dur:243, a:['#5ee2c8','#1f7fff','#08122e'], root:261.6, scale:[0,2,4,7,9,11,12]},
  {name:'Slow Motion', artist:'Youssef Z', dur:201, a:['#c8a2ff','#6e3bff','#12062b'], root:174.6, scale:[0,3,5,6,7,10,12]}
];
const AUDIO = {ctx:null, iv:null, step:0, playing:false};
const PLAYER = {i:0, pos:0, playing:false};
function noteFreq(root, semis){ return root * Math.pow(2, semis / 12); }
function audioStart(){
  if(!AUDIO.ctx){
    const C = window.AudioContext || window.webkitAudioContext;
    if(!C) return;
    AUDIO.ctx = new C();
  }
  if(AUDIO.ctx.state === 'suspended') AUDIO.ctx.resume();
  const ctx = AUDIO.ctx;
  const tr = TRACKS[PLAYER.i];
  const master = AUDIO.master || (AUDIO.master = ctx.createGain());
  master.gain.value = 0.5 * (window.OS.state.volume || 0.6);
  master.connect(ctx.destination);
  clearInterval(AUDIO.iv);
  AUDIO.step = 0;
  AUDIO.iv = setInterval(() => {
    const s = AUDIO.step++;
    const beat = s % 8;
    const t = ctx.currentTime;
    /* arpeggio */
    const semis = tr.scale[(s * 3) % tr.scale.length] + (Math.floor(s / 8) % 2 ? 12 : 0);
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = 'triangle';
    o.frequency.value = noteFreq(tr.root, semis);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.055, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.42);
    o.connect(g); g.connect(master); o.start(t); o.stop(t + 0.45);
    /* bass on the bar */
    if(beat === 0){
      const b = ctx.createOscillator(), bg = ctx.createGain();
      b.type = 'sine';
      b.frequency.value = noteFreq(tr.root / 2, tr.scale[Math.floor(s / 8) % 3]);
      bg.gain.setValueAtTime(0.0001, t);
      bg.gain.exponentialRampToValueAtTime(0.09, t + 0.03);
      bg.gain.exponentialRampToValueAtTime(0.0001, t + 0.9);
      b.connect(bg); bg.connect(master); b.start(t); b.stop(t + 0.95);
    }
    /* soft hat */
    if(beat % 2 === 1){
      const n = ctx.createBufferSource();
      const buf = ctx.createBuffer(1, ctx.sampleRate * 0.05, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for(let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
      n.buffer = buf;
      const ng = ctx.createGain(); ng.gain.value = 0.02;
      n.connect(ng); ng.connect(master); n.start(t);
    }
  }, 250);
  PLAYER.playing = true;
}
function audioStop(){
  clearInterval(AUDIO.iv); AUDIO.iv = null; PLAYER.playing = false;
  if(AUDIO.master) AUDIO.master.gain.value = 0;
}
window.OS = window.OS || {};
window.OS.player = PLAYER;
window.OS.playerToggle = () => { PLAYER.playing ? (audioStop(), window.OS.paintPlayer()) : (audioStart(), window.OS.paintPlayer()); };
window.OS.playerNext = dir => {
  const was = PLAYER.playing;
  audioStop();
  PLAYER.i = (PLAYER.i + dir + TRACKS.length) % TRACKS.length;
  PLAYER.pos = 0;
  if(was) audioStart();
  window.OS.paintPlayer();
};
window.AUDIO_MASTER_SET = v => { if(AUDIO.master) AUDIO.master.gain.value = 0.5 * v; };
window.OS.paintPlayer = function(){
  const tr = TRACKS[PLAYER.i];
  const set = (sel, fn) => document.querySelectorAll(sel).forEach(fn);
  set('#ccTrack', n => n.textContent = tr.name);
  set('#ccArtist', n => n.textContent = tr.artist);
  set('#ccArt', n => n.style.background = 'linear-gradient(150deg,' + tr.a[0] + ',' + tr.a[1] + ' 58%,' + tr.a[2] + ')');
  set('#ccPlayIco', n => n.innerHTML = PLAYER.playing ? '<path d="M7 4h3.6v16H7zM13.4 4H17v16h-3.6z"/>' : '<path d="M7 4l13 8-13 8z"/>');
  set('[data-p="play"]', n => n.innerHTML = '<svg viewBox="0 0 24 24">' + (PLAYER.playing ? '<path d="M7 4h3.6v16H7zM13.4 4H17v16h-3.6z"/>' : '<path d="M7 4l13 8-13 8z"/>') + '</svg>');
  set('[data-p="title"]', n => n.textContent = tr.name);
  set('[data-p="artist"]', n => n.textContent = tr.artist);
  set('.widget__art', n => n.style.background = 'linear-gradient(150deg,' + tr.a[0] + ',' + tr.a[1] + ' 58%,' + tr.a[2] + ')');
  set('#mArt', n => { n.style.setProperty('--a1', tr.a[0]); n.style.setProperty('--a2', tr.a[1]); n.style.setProperty('--a3', tr.a[2]); });
  set('#mBg', n => n.style.background = 'radial-gradient(90% 70% at 20% 8%,' + tr.a[0] + ',transparent 62%),radial-gradient(90% 80% at 88% 32%,' + tr.a[1] + ',transparent 62%),linear-gradient(180deg,#1b0f2e,#05030a)');
  set('#mTitle', n => n.textContent = tr.name);
  set('#mArtist', n => n.textContent = tr.artist);
  set('#ccProg', n => n.style.width = (PLAYER.pos / tr.dur * 100) + '%');
  window.OS.island && window.OS.island(PLAYER.playing ? {art:tr.a, title:tr.name, sub:tr.artist, kind:'wave'} : null);
};
setInterval(() => {
  if(PLAYER.playing){
    PLAYER.pos += 1;
    if(PLAYER.pos >= TRACKS[PLAYER.i].dur) window.OS.playerNext(1);
    else window.OS.paintPlayer();
  }
}, 1000);

IMPL.music = function(host){
  const tr = TRACKS[PLAYER.i];
  const fmt = s => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
  host.innerHTML = '<div class="music' + (PLAYER.playing ? '' : ' is-paused') + '"><div class="music__bg" id="mBg"></div>' +
    '<div class="music__inner">' +
    '<div class="music__art" id="mArt"></div>' +
    '<div class="music__title" id="mTitle">' + esc(tr.name) + '</div>' +
    '<div class="music__artist" id="mArtist">' + esc(tr.artist) + '</div>' +
    '<div class="music__progress"><div class="music__track"><i id="mProg"></i></div>' +
    '<div class="music__times"><span id="mCur">0:00</span><span>-' + fmt(tr.dur) + '</span></div></div>' +
    '<div class="music__controls">' +
    '<button class="sub" data-m="prev"><svg viewBox="0 0 24 24"><path d="M6 5h2.2v14H6zM20 5v14L9.5 12z"/></svg></button>' +
    '<button class="big" data-m="toggle"><svg viewBox="0 0 24 24">' + (PLAYER.playing ? '<path d="M7 4h3.6v16H7zM13.4 4H17v16h-3.6z"/>' : '<path d="M7 4l13 8-13 8z"/>') + '</svg></button>' +
    '<button class="sub" data-m="next"><svg viewBox="0 0 24 24"><path d="M15.8 5H18v14h-2.2zM4 5v14l10.5-7z"/></svg></button></div>' +
    '<div class="music__vol"><svg viewBox="0 0 24 24"><path d="M4 9.4h3.4L12 5v14l-4.6-4.4H4z"/><path d="M15.4 8.6a4.8 4.8 0 010 6.8" stroke="#fff" stroke-width="1.8" fill="none" stroke-linecap="round"/></svg>' +
    '<input class="os-range" type="range" min="0" max="100" value="' + Math.round((window.OS.state.volume || 0.6) * 100) + '" id="mVol"></div>' +
    '<div class="music__queue"><b>التالي</b><ul>' + TRACKS.map((t, i) =>
      '<li class="' + (i === PLAYER.i ? 'on' : '') + '"><span>' + esc(t.name) + '</span><span>' + fmt(t.dur) + '</span></li>').join('') + '</ul></div>' +
    '</div></div>';
  const m = host.querySelector('.music');
  const draw = () => {
    const t = TRACKS[PLAYER.i];
    const pr = host.querySelector('#mProg'), cu = host.querySelector('#mCur');
    if(pr) pr.style.width = (PLAYER.pos / t.dur * 100) + '%';
    if(cu) cu.textContent = fmt(PLAYER.pos);
  };
  draw();
  const vol = host.querySelector('#mVol');
  if(vol) vol.addEventListener('input', () => {
    window.OS.state.volume = (+vol.value) / 100;
    window.OS.saveState(); window.OS.syncCC();
    if(window.AUDIO_MASTER_SET) window.AUDIO_MASTER_SET((+vol.value) / 100);
  });
  const iv = setInterval(draw, 500);
  window.OS.onAppClose(() => clearInterval(iv));
  host.querySelectorAll('[data-m]').forEach(b => b.addEventListener('click', () => {
    const k = b.dataset.m;
    if(k === 'toggle'){ window.OS.playerToggle(); m.classList.toggle('is-paused', !PLAYER.playing);
      b.innerHTML = '<svg viewBox="0 0 24 24">' + (PLAYER.playing ? '<path d="M7 4h3.6v16H7zM13.4 4H17v16h-3.6z"/>' : '<path d="M7 4l13 8-13 8z"/>') + '</svg>'; }
    if(k === 'next' || k === 'prev'){ window.OS.playerNext(k === 'next' ? 1 : -1); IMPL.music(host); }
  }));
};

/* ---------- Weather (real, open-meteo) ---------- */
IMPL.weather = function(host){
  const L = window.LIVE;
  function render(){
    if(!host.isConnected) return;
    const w = L.wx;
    const dayName = iso => {
      try{ return new Date(iso).toLocaleDateString('ar-EG', {weekday:'short'}); }catch(e){ return ''; }
    };
    if(!w){
      host.innerHTML = '<div class="wx"><div class="wx__bg"></div><div class="wx__inner">' +
        '<div class="wx__city" style="margin-top:40px">القاهرة</div>' +
        '<div class="wx__temp">--°</div>' +
        '<div class="wx__err">' + (L.net.online ? 'بيتم تحميل الطقس...' : 'مفيش إنترنت دلوقتي. أول ما الاتصال يرجع، الطقس هيتحدّث لوحده.') + '</div></div></div>';
      return;
    }
    const nowH = w.hours.map(h => {
      const hh = (h.t || '').slice(11, 16);
      return '<div class="wx__h"><span>' + hh + '</span>' + L.wxIcon(h.code, 1) + '<b>' + h.temp + '°</b></div>';
    }).join('');
    const days = w.days.map((d, i) => {
      const lo = Math.min.apply(null, w.days.map(x => x.lo));
      const hi = Math.max.apply(null, w.days.map(x => x.hi));
      const left = (d.lo - lo) / Math.max(1, hi - lo) * 100;
      const width = Math.max(8, (d.hi - d.lo) / Math.max(1, hi - lo) * 100);
      const gsz = (100 / Math.max(1, width) * 100).toFixed(0);
      const gpos = (left / Math.max(1, width) * 100).toFixed(0);
      return '<div class="wx__day"><b>' + (i === 0 ? 'النهاردة' : dayName(d.date)) + '</b>' + L.wxIcon(d.code, 1) +
        '<span class="lo">' + d.lo + '°</span><span class="track"><i style="left:' + left.toFixed(0) + '%;width:' + width.toFixed(0) + '%;background-size:' + gsz + '% 100%;background-position:-' + gpos + '% 0"></i></span><span class="hi">' + d.hi + '°</span></div>';
    }).join('');
    const isDay = w.isDay === 1;
    host.innerHTML = '<div class="wx"><div class="wx__bg" style="background:' + (isDay
        ? 'linear-gradient(180deg,#3f97e8,#1f5fb0 45%,#123a72)'
        : 'linear-gradient(180deg,#1b2a52,#0e1630 50%,#05060f)') + '"></div>' +
      '<div class="wx__inner">' +
      '<div class="wx__city">القاهرة</div>' +
      '<div class="wx__now">' + L.codeLabel(w.code) + '</div>' +
      '<div class="wx__temp">' + w.temp + '°</div>' +
      '<div class="wx__hilo">أعلى ' + w.hi + '° · أقل ' + w.lo + '°</div>' +
      '<div class="wx__card"><h4><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 7v5l3 2" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>على مدار الساعة</h4>' +
      '<div class="wx__hourly">' + nowH + '</div></div>' +
      '<div class="wx__card"><h4><svg viewBox="0 0 24 24"><rect x="3" y="4.5" width="18" height="16" rx="3" fill="none" stroke="currentColor" stroke-width="2"/><path d="M3 9.5h18" stroke="currentColor" stroke-width="2"/></svg>٧ أيام</h4>' + days + '</div>' +
      '<div class="wx__grid">' +
      '<div class="wx__tile"><h5>الشروق</h5><b>' + L.hhmm(w.sunrise) + '</b><span>الغروب ' + L.hhmm(w.sunset) + '</span></div>' +
      '<div class="wx__tile"><h5>الإحساس</h5><b>' + w.feels + '°</b><span>رطوبة ' + w.humidity + '%</span></div>' +
      '<div class="wx__tile"><h5>الريح</h5><b>' + w.wind + ' <span style="font-size:12px">كم/س</span></b><span>' + windDir(w.windDir) + '</span></div>' +
      '<div class="wx__tile"><h5>جودة الهوا</h5><b>' + (L.aqi ? L.aqi.aqi : '—') + '</b><span>' + (L.aqi ? aqiLabel(L.aqi.aqi) + ' · PM2.5 ' + L.aqi.pm : 'مش متاحة') + '</span></div>' +
      '</div>' +
      '<div class="wx__src">بيانات حقيقية من Open-Meteo · اتحدّثت ' + L.when(L.wxAt) + (L.wxCached ? ' (نسخة محفوظة)' : '') + '</div>' +
      '</div></div>';
  }
  function windDir(d){
    if(d == null) return '';
    const dirs = ['شمال','شمال شرق','شرق','جنوب شرق','جنوب','جنوب غرب','غرب','شمال غرب'];
    return dirs[Math.round(d / 45) % 8];
  }
  function aqiLabel(v){ return v <= 20 ? 'ممتاز' : v <= 40 ? 'كويس' : v <= 60 ? 'متوسط' : v <= 80 ? 'وحش' : 'سيء'; }
  render();
  const off = L.on(render);
  window.OS.onAppClose(() => { const i = L._offs ? L._offs.indexOf(off) : -1; });
  L.loadWeather();
};

/* ---------- Maps (real OpenStreetMap raster tiles) ---------- */
IMPL.maps = function(host){
  const PLACES = [
    {n:'برج القاهرة', s:'الزمالك · 187 م', lat:30.0459, lon:31.2243},
    {n:'خان الخليلي', s:'الحسين · سوق قديم', lat:30.0477, lon:31.2622},
    {n:'المتحف المصري', s:'التحرير · ميدان التحرير', lat:30.0478, lon:31.2336},
    {n:'كورنيش النيل', s:'جاردن سيتي', lat:30.0410, lon:31.2320},
    {n:'سيتي ستارز', s:'مدينة نصر · مول', lat:30.0580, lon:31.3580},
    {n:'مطار القاهرة', s:'المطار · مبنى 3', lat:30.1116, lon:31.4139}
  ];
  let cur = {lat:30.0444, lon:31.2357, name:'القاهرة', sub:'مصر'};
  let z = 14;
  const proj = (lat, lon, zz) => {
    const n = Math.pow(2, zz), rad = lat * Math.PI / 180;
    return {x:(lon + 180) / 360 * n, y:(1 - Math.log(Math.tan(rad) + 1 / Math.cos(rad)) / Math.PI) / 2 * n};
  };
  function paintTiles(){
    const box = host.querySelector('.maps__tiles');
    if(!box) return;
    const w = box.clientWidth || 390, h = box.clientHeight || 480;
    const {x, y} = proj(cur.lat, cur.lon, z);
    const xt = Math.floor(x), yt = Math.floor(y);
    const px = (x - xt) * 256, py = (y - yt) * 256;
    const iMin = -Math.ceil(w / 2 / 256) - 1, iMax = Math.ceil(w / 2 / 256);
    const jMin = -Math.ceil(h / 2 / 256) - 1, jMax = Math.ceil(h / 2 / 256);
    let html = '';
    for(let j = jMin; j <= jMax; j++){
      for(let i = iMin; i <= iMax; i++){
        const tx = xt + i, ty = yt + j;
        const left = Math.round(i * 256 - px + w / 2);
        const top = Math.round(j * 256 - py + h / 2);
        html += '<img alt="" loading="eager" src="https://tile.openstreetmap.org/' + z + '/' + tx + '/' + ty + '.png" ' +
          'style="position:absolute;left:' + left + 'px;top:' + top + 'px;width:256px;height:256px" ' +
          'onerror="this.style.display=\'none\'">';
      }
    }
    box.innerHTML = html;
  }
  host.innerHTML = '<div class="maps"><div class="maps__stage">' +
    '<div class="maps__fallback"></div><div class="maps__tiles"></div>' +
    '<div class="maps__pin"><svg viewBox="0 0 24 24"><path d="M12 23s7.6-7.4 7.6-12.4A7.6 7.6 0 004.4 10.6C4.4 15.6 12 23 12 23z"/><circle cx="12" cy="10.4" r="2.9" fill="#fff"/></svg></div>' +
    '<div class="maps__search"><div class="maps__field"><svg viewBox="0 0 24 24"><path d="M10.5 3a7.5 7.5 0 015.9 12.1l4.3 4.3-1.6 1.6-4.3-4.3A7.5 7.5 0 1110.5 3zm0 2.2a5.3 5.3 0 100 10.6 5.3 5.3 0 000-10.6z"/></svg>' +
    '<input id="mapQ" placeholder="دوّر على مكان في القاهرة" autocomplete="off"></div>' +
    '<button class="maps__loc" id="mapLoc" aria-label="موقعي"><svg viewBox="0 0 24 24"><path d="M12 2.4l2.3 7.3h7.3l-5.9 4.3 2.3 7.3-6-4.4-6 4.4 2.3-7.3L2.4 9.7h7.3z"/></svg></button></div>' +
    '<div class="maps__zoom"><button data-z="1">+</button><button data-z="-1">−</button></div>' +
    '<div class="maps__attr">© OpenStreetMap</div>' +
    '</div>' +
    '<div class="maps__sheet"><div class="maps__grab"></div>' +
    '<div class="maps__title">' + esc(cur.name) + '</div><div class="maps__sub">' + esc(cur.sub) + '</div>' +
    '<div class="maps__list" id="mapList">' + PLACES.map((p, i) =>
      '<button class="maps__place" data-p="' + i + '"><span class="ic"><svg viewBox="0 0 24 24"><path d="M12 21.4s7-5.8 7-10.6A7 7 0 005 10.8c0 4.8 7 10.6 7 10.6z"/><circle cx="12" cy="10.6" r="2.6" fill="#0a84ff"/></svg></span>' +
      '<span><b>' + esc(p.n) + '</b><span>' + esc(p.s) + '</span></span><em>' + dist(cur.lat, cur.lon, p.lat, p.lon) + '</em></button>').join('') +
    '</div></div></div>';

  function setPlace(lat, lon, name, sub, zoom){
    cur = {lat, lon, name, sub};
    if(zoom) z = zoom;
    host.querySelector('.maps__title').textContent = name;
    host.querySelector('.maps__sub').textContent = sub;
    paintTiles();
    host.querySelectorAll('[data-p]').forEach((b, i) => {
      const p = PLACES[i];
      const em = b.querySelector('em');
      if(em) em.textContent = dist(cur.lat, cur.lon, p.lat, p.lon);
    });
  }
  host.querySelectorAll('[data-p]').forEach(b => b.addEventListener('click', () => {
    const p = PLACES[+b.dataset.p];
    setPlace(p.lat, p.lon, p.n, p.s, 15);
  }));
  host.querySelectorAll('[data-z]').forEach(b => b.addEventListener('click', () => {
    z = Math.max(10, Math.min(17, z + (+b.dataset.z)));
    paintTiles();
  }));
  host.querySelector('#mapLoc').addEventListener('click', e => {
    const btn = e.currentTarget;
    window.OS.toast('بجيب موقعك...');
    window.LIVE.locate().then(g => {
      btn.classList.add('is-on');
      setPlace(g.lat, g.lon, 'موقعك الحالي', 'دقة ±' + g.acc + ' متر', 16);
      window.OS.toast('اتحركت لموقعك');
    }).catch(err => {
      window.OS.toast(err && err.code === 1 ? 'المتصفح رفض إذن الموقع' : 'مقدرتش أجيب الموقع');
    });
  });
  const q = host.querySelector('#mapQ');
  q.addEventListener('keydown', e => {
    if(e.key !== 'Enter') return;
    const term = q.value.trim();
    if(!term) return;
    const hit = PLACES.find(p => p.n.indexOf(term) > -1);
    if(hit) setPlace(hit.lat, hit.lon, hit.n, hit.s, 15);
    else window.OS.openExternal({name:'OpenStreetMap', g1:'#8ed8a0', g2:'#2fb8a0', icon:'pin', glyph:'#fff', site:'OpenStreetMap'},
      {url:'https://www.openstreetmap.org/search?query=' + encodeURIComponent(term + ' Cairo'), label:'OpenStreetMap'});
  });
  paintTiles();
  window.addEventListener('resize', () => paintTiles());

  function dist(a, b, c, d){
    const R = 6371, toR = Math.PI / 180;
    const dLat = (c - a) * toR, dLon = (d - b) * toR;
    const x = Math.sin(dLat / 2) ** 2 + Math.cos(a * toR) * Math.cos(c * toR) * Math.sin(dLon / 2) ** 2;
    const km = 2 * R * Math.asin(Math.sqrt(x));
    return km < 1 ? Math.round(km * 1000) + ' م' : km.toFixed(1) + ' كم';
  }
};
})();
