/* App registry + app implementations. Loaded before app.js (the OS shell). */

const ICONS = {
  settings:'<path d="M12 8.6a3.4 3.4 0 100 6.8 3.4 3.4 0 000-6.8z"/><path d="M12 2.4c.7 0 1.3.5 1.4 1.2l.2 1.5c.5.2 1 .4 1.4.7l1.3-.8c.6-.3 1.4-.2 1.8.4l1.2 2c.4.6.2 1.4-.3 1.8l-1.2 1c.1.5.1 1.1 0 1.6l1.2 1c.5.4.7 1.2.3 1.8l-1.2 2c-.4.6-1.2.7-1.8.4l-1.3-.8c-.4.3-.9.5-1.4.7l-.2 1.5c-.1.7-.7 1.2-1.4 1.2h-2.4c-.7 0-1.3-.5-1.4-1.2l-.2-1.5c-.5-.2-1-.4-1.4-.7l-1.3.8c-.6.3-1.4.2-1.8-.4l-1.2-2c-.4-.6-.2-1.4.3-1.8l1.2-1c-.1-.5-.1-1.1 0-1.6l-1.2-1c-.5-.4-.7-1.2-.3-1.8l1.2-2c.4-.6 1.2-.7 1.8-.4l1.3.8c.4-.3.9-.5 1.4-.7l.2-1.5c.1-.7.7-1.2 1.4-1.2z" fill-rule="evenodd" clip-rule="evenodd" opacity=".95"/><circle cx="12" cy="12" r="2.1" fill="rgba(0,0,0,.45)"/>',
  calculator:'<rect x="4" y="2.6" width="16" height="18.8" rx="3.2" fill="none" stroke="#fff" stroke-width="1.7"/><rect x="7" y="5.6" width="10" height="3.6" rx="1.1" fill="#fff"/><circle cx="8.6" cy="12.9" r="1.25" fill="#fff"/><circle cx="12" cy="12.9" r="1.25" fill="#fff"/><circle cx="15.4" cy="12.9" r="1.25" fill="#fff"/><circle cx="8.6" cy="17.2" r="1.25" fill="#fff"/><circle cx="12" cy="17.2" r="1.25" fill="#fff"/><circle cx="15.4" cy="17.2" r="1.25" fill="#fff"/>',
  notes:'<rect x="5" y="2.6" width="14" height="18.8" rx="2.6" fill="none" stroke="#fff" stroke-width="1.7"/><path d="M8.4 8h7.2M8.4 12h7.2M8.4 16h4.4" stroke="#fff" stroke-width="1.7" stroke-linecap="round"/>',
  photos:'<span class="photos-mark"></span>',
  clock:'<circle cx="12" cy="12" r="9" fill="none" stroke="#fff" stroke-width="1.8"/><path d="M12 6.6V12l4 2.6" fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round"/>',
  calendar:'<span class="calmark"><i>__DOW__</i><b>__DAY__</b></span>',
  reminders:'<circle cx="6" cy="7" r="2.2"/><circle cx="6" cy="12" r="2.2"/><circle cx="6" cy="17" r="2.2"/><rect x="10.5" y="5.8" width="9" height="2.2" rx="1.1"/><rect x="10.5" y="10.8" width="9" height="2.2" rx="1.1"/><rect x="10.5" y="15.8" width="6" height="2.2" rx="1.1"/>',
  weather:'<circle cx="9" cy="8.2" r="3.6"/><path d="M17.6 19.4H7.4a4.4 4.4 0 01-.4-8.8 6.2 6.2 0 0111.7 1.6 3.6 3.6 0 01-1.1 7.2z"/>',
  maps:'<path d="M9.2 2.6L3.4 5v16l5.8-2.4 5.6 2.4 5.8-2.4v-16l-5.8 2.4z" opacity=".95"/><path d="M9.2 2.6v16M14.8 5v16" stroke="rgba(0,0,0,.25)" stroke-width="1.2"/>',
  camera:'<path d="M9 3.6h6l1.5 2.2H19a2.4 2.4 0 012.4 2.4v10A2.4 2.4 0 0119 20.6H5A2.4 2.4 0 012.6 18.2v-10A2.4 2.4 0 015 5.8h2.5z"/><circle cx="12" cy="13" r="4.1" fill="rgba(0,0,0,.5)"/>',
  mail:'<rect x="2.8" y="5.2" width="18.4" height="13.6" rx="2.6" fill="none" stroke="#fff" stroke-width="1.7"/><path d="M3.6 7l8.4 6 8.4-6" fill="none" stroke="#fff" stroke-width="1.7" stroke-linecap="round"/>',
  files:'<path d="M3 7.2A2.2 2.2 0 015.2 5h4l2.2 2.4h7.4A2.2 2.2 0 0121 9.6v8.2a2.2 2.2 0 01-2.2 2.2H5.2A2.2 2.2 0 013 17.8z"/>',
  stocks:'<path d="M3.4 17.4l5-5.6 3.4 3 4-4.6 4.8 2.2V20H3.4z" opacity=".9"/><path d="M3.4 6.6l4.4 3.6M20.6 3.8l-3.4 2.6" stroke="#fff" stroke-width="1.6" fill="none" stroke-linecap="round"/>',
  books:'<path d="M11.2 5.4C9.6 4.2 7.4 3.6 4.8 3.6a1 1 0 00-1 1v13a1 1 0 001 1c2.6 0 4.8.6 6.4 1.8V5.4z"/><path d="M12.8 5.4c1.6-1.2 3.8-1.8 6.4-1.8a1 1 0 011 1v13a1 1 0 01-1 1c-2.6 0-4.8.6-6.4 1.8V5.4z" opacity=".8"/>',
  health:'<path d="M12 20.4S3.4 15 3.4 9.2A4.6 4.6 0 0112 6.6a4.6 4.6 0 018.6 2.6c0 5.8-8.6 11.2-8.6 11.2z"/>',
  wallet:'<rect x="2.8" y="5.6" width="18.4" height="13" rx="3.2" fill="none" stroke="#fff" stroke-width="1.7"/><path d="M15 12.2h4.6v3.6H15a1.8 1.8 0 010-3.6z"/>',
  phone:'<path d="M6.7 2.9l2.9 4.2-2.1 2.2c1.2 2.5 3.1 4.4 5.6 5.6l2.2-2.1 4.2 2.9-.5 2.6c-.2 1-1.1 1.7-2.1 1.6C10 19.2 4.8 14 3.9 6.1c-.1-1 .6-1.9 1.6-2.1z"/>',
  safari:'<circle cx="12" cy="12" r="9.2" fill="none" stroke="#fff" stroke-width="1.6"/><path d="M16.4 7.6l-2.6 6.2-6.2 2.6 2.6-6.2z" fill="#fff"/><path d="M16.4 7.6l-8.8 8.8" stroke="rgba(255,255,255,.0)"/>',
  messages:'<path d="M12 3.4c5 0 9 3.3 9 7.4 0 4.1-4 7.4-9 7.4-.9 0-1.8-.1-2.6-.3l-3.9 2 .9-3.3C4.3 15.4 3 13.3 3 10.8c0-4.1 4-7.4 9-7.4z"/>',
  music:'<path d="M19.2 3.4l-8.4 1.8v10.6a3.1 3.1 0 10-1.9 2.9c1.6 0 2.9-1.3 2.9-2.9V8.6l5.4-1.2v5.9a3.1 3.1 0 10-1.9 2.9c1.6 0 2.9-1.3 2.9-2.9z"/>',
  cloud:'<path d="M17.6 19.4H7.4a4.4 4.4 0 01-.4-8.8 6.2 6.2 0 0111.7 1.6 3.6 3.6 0 01-1.1 7.2z"/>',
  play:'<path d="M7 4l13 8-13 8z"/>',
  pause:'<path d="M7 4h3.6v16H7zM13.4 4H17v16h-3.6z"/>'
};

const DOW = ['SUN','MON','TUE','WED','THU','FRI','SAT'];

function iconMarkup(app){
  let g = ICONS[app.icon] || '';
  if(app.icon === 'calendar'){
    const n = new Date();
    g = g.replace('__DOW__', DOW[n.getDay()]).replace('__DAY__', String(n.getDate()));
  }
  if(g.trim().startsWith('<span')) return g;
  return '<svg viewBox="0 0 24 24" aria-hidden="true">' + g + '</svg>';
}

const APPS = [
  {id:'settings',  name:'Settings',  g1:'#9a9a9f', g2:'#5c5c61', icon:'settings'},
  {id:'calculator',name:'Calculator',g1:'#3a3a3c', g2:'#111112', icon:'calculator'},
  {id:'notes',     name:'Notes',     g1:'#ffd60a', g2:'#ff9f0a', icon:'notes'},
  {id:'photos',    name:'Photos',    g1:'#ffffff', g2:'#ececf0', icon:'photos', light:true},
  {id:'clock',     name:'Clock',     g1:'#2c2c2e', g2:'#000000', icon:'clock'},
  {id:'calendar',  name:'Calendar',  g1:'#ffffff', g2:'#e8e8ec', icon:'calendar', light:true},
  {id:'reminders', name:'Reminders', g1:'#ffffff', g2:'#e8e8ec', icon:'reminders', light:true, glyph:'#ff3b30'},
  {id:'weather',   name:'Weather',   g1:'#3ba8ff', g2:'#0a5cff', icon:'weather'},
  {id:'maps',      name:'Maps',      g1:'#8ed8a0', g2:'#2fb8a0', icon:'maps'},
  {id:'camera',    name:'Camera',    g1:'#8e8e93', g2:'#3a3a3c', icon:'camera'},
  {id:'mail',      name:'Mail',      g1:'#4aa3ff', g2:'#0a63ff', icon:'mail'},
  {id:'files',     name:'Files',     g1:'#5ec8ff', g2:'#0a84ff', icon:'files'},
  {id:'stocks',    name:'Stocks',    g1:'#2c2c2e', g2:'#000000', icon:'stocks'},
  {id:'books',     name:'Books',     g1:'#ff9f0a', g2:'#ff6a00', icon:'books'},
  {id:'health',    name:'Health',    g1:'#ffffff', g2:'#ececf0', icon:'health', light:true, glyph:'#ff2d55'},
  {id:'wallet',    name:'Wallet',    g1:'#2c2c2e', g2:'#000000', icon:'wallet'}
];

const DOCK = [
  {id:'phone',    name:'Phone',    g1:'#5ae06a', g2:'#0fa84a', icon:'phone'},
  {id:'safari',   name:'Safari',   g1:'#4fb8ff', g2:'#0a6bff', icon:'safari'},
  {id:'messages', name:'Messages', g1:'#63e06a', g2:'#12a83f', icon:'messages'},
  {id:'music',    name:'Music',    g1:'#ff3b5c', g2:'#e0003c', icon:'music'}
];

const ALL_APPS = APPS.concat(DOCK);
const appById = id => ALL_APPS.find(a => a.id === id);

/* ---------- shared helpers ---------- */
function el(html){ const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; }
function navBar(title, opts={}){
  const left = opts.left || '';
  const right = opts.right || '';
  const cls = opts.dark ? 'navbar navbar--dark' : 'navbar';
  return `<div class="${cls}">
    <div class="navbar__btn" ${opts.back ? 'data-back="1"' : ''}>${left}</div>
    <div class="navbar__title">${title}</div>
    <div class="navbar__btn navbar__btn--right">${right}</div>
  </div>`;
}
function pushPage(host, title, bodyHTML){
  const p = el(`<div class="app app--push">${navBar(title,{back:true,left:'<svg viewBox="0 0 12 20"><path d="M10.2 1.4L2 10l8.2 8.6" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg> Back'})}<div class="app__body">${bodyHTML}</div></div>`);
  p.style.background = 'var(--app-bg)';
  host.appendChild(p);
  p.querySelector('[data-back]').addEventListener('click', () => {
    p.style.transition = 'transform .3s cubic-bezier(.32,.72,0,1)';
    p.style.transform = 'translateX(100%)';
    setTimeout(() => p.remove(), 300);
  });
  return p;
}

/* ---------- Settings ---------- */
const IMPL = {};

IMPL.settings = function(host){
  const S = window.OSSTATE;
  const toggleRow = (key, label, ico, grad) => `
    <div class="row"><div class="row__ico" style="--g1:${grad}">${ico}</div>
      <div class="row__label">${label}</div>
      <div class="switch ${S[key] ? 'is-on' : ''}" data-switch="${key}"></div></div>`;

  const body = `
    <div class="listhead">Connectivity</div>
    <div class="list">
      ${toggleRow('airplane','Airplane Mode','<svg viewBox="0 0 24 24"><path d="M12 2c.8 0 1.4.6 1.4 1.4v5.9l6.2 3.7c.3.2.4.5.4.8v1.5c0 .4-.4.7-.8.6L13.4 14v4.1l2.3 1.7c.2.1.3.3.3.5v1.2c0 .4-.3.6-.6.5L12 21l-3.4 1c-.3.1-.6-.1-.6-.5v-1.2c0-.2.1-.4.3-.5l2.3-1.7V14l-5.8 1.9c-.4.1-.8-.2-.8-.6v-1.5c0-.3.1-.6.4-.8l6.2-3.7V3.4C10.6 2.6 11.2 2 12 2z"/></svg>','#ff9f0a')}
      <div class="row"><div class="row__ico" style="--g1:#0a84ff"><svg viewBox="0 0 24 24"><path d="M12 18.5a1.9 1.9 0 100-3.8 1.9 1.9 0 000 3.8z"/><path d="M12 6.2c3 0 5.7 1.2 7.8 3.1l-1.8 1.9A8.6 8.6 0 0012 8.9c-2.3 0-4.4.9-6 2.3L4.2 9.3A11.2 11.2 0 0112 6.2z"/></svg></div>
        <div class="row__label">Wi-Fi</div><div class="row__val">Instinct 5G</div>
        <svg class="row__chev" viewBox="0 0 8 13"><path d="M1.4 1l5 5.5-5 5.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg></div>
      ${toggleRow('bluetooth','Bluetooth','<svg viewBox="0 0 24 24"><path d="M11.4 2.2l6 4.6c.4.3.4.9 0 1.2L13.2 12l4.2 4c.4.3.4.9 0 1.2l-6 4.6c-.5.4-1.2 0-1.2-.6v-6.9l-4 3.2-1.4-1.7 5.1-3.8-5.1-3.8 1.4-1.7 4 3.2V2.8c0-.6.7-1 1.2-.6z"/></svg>','#0a84ff')}
      <div class="row"><div class="row__ico" style="--g1:#34c759"><svg viewBox="0 0 24 24"><rect x="3" y="15" width="3.4" height="6" rx="1"/><rect x="8.2" y="11" width="3.4" height="10" rx="1"/><rect x="13.4" y="7" width="3.4" height="14" rx="1"/><rect x="18.6" y="3" width="3.4" height="18" rx="1"/></svg></div>
        <div class="row__label">Cellular</div><div class="row__val">On</div>
        <svg class="row__chev" viewBox="0 0 8 13"><path d="M1.4 1l5 5.5-5 5.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg></div>
    </div>

    <div class="listhead">Appearance</div>
    <div class="list">
      ${toggleRow('dark','Dark Mode','<svg viewBox="0 0 24 24"><path d="M20 15.2A8.6 8.6 0 019.4 4.2a8.8 8.8 0 1010.6 11z"/></svg>','#5e5ce6')}
      <div class="row row--tap" data-open="wallpaper"><div class="row__ico" style="--g1:#0a84ff"><svg viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="16" rx="3" fill="none" stroke="#fff" stroke-width="1.8"/><circle cx="8.5" cy="9.5" r="1.8"/><path d="M4 17l5-4.4 4.4 3.6 3-2.4 3.6 3.2" fill="none" stroke="#fff" stroke-width="1.8"/></svg></div>
        <div class="row__label">Wallpaper</div><div class="row__val" id="wpVal">Aurora</div>
        <svg class="row__chev" viewBox="0 0 8 13"><path d="M1.4 1l5 5.5-5 5.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg></div>
      <div class="slider-row"><span style="font-size:13px;color:var(--ink2);width:74px">Brightness</span>
        <input class="os-range" type="range" min="25" max="100" value="${Math.round(S.brightness*100)}" data-range="brightness"></div>
      <div class="slider-row"><span style="font-size:13px;color:var(--ink2);width:74px">Volume</span>
        <input class="os-range" type="range" min="0" max="100" value="${Math.round(S.volume*100)}" data-range="volume"></div>
    </div>

    <div class="listhead">General</div>
    <div class="list">
      <div class="row row--tap" data-open="about"><div class="row__ico" style="--g1:#8e8e93"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9" fill="none" stroke="#fff" stroke-width="1.8"/><path d="M12 10.6V17" stroke="#fff" stroke-width="2" stroke-linecap="round"/><circle cx="12" cy="7.4" r="1.3"/></svg></div>
        <div class="row__label">About</div>
        <svg class="row__chev" viewBox="0 0 8 13"><path d="M1.4 1l5 5.5-5 5.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg></div>
      <div class="row row--tap" data-open="reset"><div class="row__ico" style="--g1:#ff3b30"><svg viewBox="0 0 24 24"><path d="M12 4.2a7.8 7.8 0 107.6 9.6h-2.2A5.6 5.6 0 1112 6.4c1.6 0 3 .7 4 1.8h-2.6v2.2h5.4V5h-2.2v1.6A7.7 7.7 0 0012 4.2z"/></svg></div>
        <div class="row__label" style="color:#ff3b30">Reset prototype data</div></div>
    </div>
    <div style="text-align:center;font-size:11.5px;color:var(--ink3);padding:6px 30px 22px">Instinct OS 1.0 · browser prototype</div>
  `;

  host.innerHTML = `<div class="app">${navBar('Settings')}<div class="app__body" style="background:var(--app-bg2)">${body}</div></div>`;
  const root = host.querySelector('.app');

  root.querySelectorAll('[data-switch]').forEach(sw => {
    sw.addEventListener('click', () => {
      const key = sw.dataset.switch;
      S[key] = !S[key];
      sw.classList.toggle('is-on', S[key]);
      window.OS.applyState();
      window.OS.syncControlCenter();
    });
  });
  root.querySelectorAll('[data-range]').forEach(r => {
    r.addEventListener('input', () => {
      const k = r.dataset.range;
      S[k] = (+r.value) / 100;
      window.OS.applyState();
    });
  });
  root.querySelector('[data-open="wallpaper"]').addEventListener('click', () => {
    const swatches = ['Aurora','Sunset','Graphite','Lagoon'].map((n,i) =>
      `<div class="row row--tap" data-wp="${i+1}"><div class="row__ico" style="--g1:#0a84ff;background:none"><span class="wpdot wpdot--${i+1}"></span></div>
        <div class="row__label">${n}</div>${S.wallpaper===String(i+1) ? '<span style="color:var(--tint);font-size:20px">✓</span>' : ''}</div>`).join('');
    const p = pushPage(root, 'Wallpaper', `<div class="list" style="margin-top:12px">${swatches}</div>
      <div style="text-align:center;font-size:12px;color:var(--ink3);padding:16px 40px">Wallpapers are CSS gradients, so they scale to any screen.</div>`);
    p.querySelectorAll('[data-wp]').forEach(row => row.addEventListener('click', () => {
      S.wallpaper = row.dataset.wp;
      window.OS.applyState();
      p.querySelectorAll('[data-wp]').forEach(r2 => r2.querySelectorAll('span[style]').forEach(x=>x.remove()));
      row.insertAdjacentHTML('beforeend','<span style="color:var(--tint);font-size:20px">✓</span>');
    }));
  });
  root.querySelector('[data-open="about"]').addEventListener('click', () => {
    pushPage(root, 'About', `
      <div class="list" style="margin-top:12px">
        <div class="row"><div class="row__label">Name</div><div class="row__val">Instinct OS</div></div>
        <div class="row"><div class="row__label">Version</div><div class="row__val">1.0 (prototype)</div></div>
        <div class="row"><div class="row__label">Model</div><div class="row__val">Web Simulation</div></div>
        <div class="row"><div class="row__label">Owner</div><div class="row__val">Youssef</div></div>
        <div class="row"><div class="row__label">Built</div><div class="row__val">Dec 2026</div></div>
      </div>
      <div style="font-size:12.5px;line-height:1.5;color:var(--ink2);padding:16px 30px">A front-end simulation of a phone OS: lock screen, home screen, Control Center and a set of working apps. No real system access, no network, no audio.</div>`);
  });
  root.querySelector('[data-open="reset"]').addEventListener('click', () => {
    window.OS.resetData();
    pushPage(root, 'Reset', `<div style="padding:26px 24px;font-size:15px;line-height:1.5;color:var(--ink2)">Notes, reminders and settings are back to defaults. Close and reopen an app to see the change.</div>`);
  });
};

/* ---------- Calculator ---------- */
IMPL.calculator = function(host){
  host.innerHTML = `<div class="calc">
    <div class="calc__display" id="calcOut">0</div>
    <div class="calc__keys">
      <button class="fn" data-k="ac">AC</button>
      <button class="fn" data-k="sign">+/−</button>
      <button class="fn" data-k="pct">%</button>
      <button class="op" data-k="/">÷</button>
      <button data-k="7">7</button><button data-k="8">8</button><button data-k="9">9</button><button class="op" data-k="*">×</button>
      <button data-k="4">4</button><button data-k="5">5</button><button data-k="6">6</button><button class="op" data-k="-">−</button>
      <button data-k="1">1</button><button data-k="2">2</button><button data-k="3">3</button><button class="op" data-k="+">+</button>
      <button class="zero" data-k="0">0</button><button data-k=".">.</button><button class="op" data-k="=">=</button>
    </div></div>`;

  const out = host.querySelector('#calcOut');
  let cur = '0', prev = null, op = null, fresh = true;

  function render(){
    const txt = cur.length > 9 ? (+cur).toPrecision(7).replace(/\.?0+e/,'e') : cur;
    out.textContent = txt.replace('-', '−');
    out.classList.toggle('is-small', txt.length > 7 && txt.length <= 10);
    out.classList.toggle('is-tiny', txt.length > 10);
  }
  function num(d){
    if(fresh){ cur = (d === '.') ? '0.' : d; fresh = false; }
    else {
      if(d === '.' && cur.includes('.')) return;
      if(cur === '0' && d !== '.') cur = d;
      else if(cur.replace('-','').replace('.','').length < 12) cur += d;
    }
    render();
  }
  function calc(){
    const a = parseFloat(prev), b = parseFloat(cur);
    let r = 0;
    if(op === '+') r = a + b;
    else if(op === '-') r = a - b;
    else if(op === '*') r = a * b;
    else if(op === '/') r = b === 0 ? NaN : a / b;
    if(!isFinite(r) || isNaN(r)) return 'Error';
    return String(Math.round(r * 1e10) / 1e10);
  }
  function key(k){
    if(/^[0-9.]$/.test(k)) return num(k);
    if(k === 'ac'){ cur='0'; prev=null; op=null; fresh=true; markOp(); return render(); }
    if(k === 'sign'){ cur = cur.startsWith('-') ? cur.slice(1) : (cur === '0' ? cur : '-' + cur); return render(); }
    if(k === 'pct'){ cur = String(parseFloat(cur) / 100); return render(); }
    if(k === '='){
      if(op && prev !== null){ const r = calc(); cur = r === 'Error' ? '0' : r; prev = null; op = null; fresh = true; markOp(); }
      return render();
    }
    if(['+','-','*','/'].includes(k)){
      if(op && prev !== null && !fresh){ const r = calc(); cur = r === 'Error' ? '0' : r; render(); }
      prev = cur; op = k; fresh = true; markOp();
    }
  }
  function markOp(){ host.querySelectorAll('.op').forEach(b => b.classList.toggle('is-active', b.dataset.k === op && fresh)); }

  host.querySelectorAll('[data-k]').forEach(b => b.addEventListener('click', () => key(b.dataset.k)));
  render();
};

/* ---------- Notes ---------- */
const NOTES_KEY = 'ios.notes.v1';
const SEED_NOTES = [
  {id:'n1', text:'Prototype ideas\nControl Center with real brightness\nApp switcher cards\nLock screen widgets', updated: Date.now()-1000*60*42},
  {id:'n2', text:'Shopping list\nCoffee beans\nLightning cable\nSticky notes', updated: Date.now()-1000*60*60*20},
  {id:'n3', text:'Cairo notes\nTraffic clears after 9pm\nBest koshary near the corniche\nCall the studio on Sunday', updated: Date.now()-1000*60*60*52}
];
window.SEED_NOTES = SEED_NOTES;
function loadNotes(){
  try{ const raw = localStorage.getItem(NOTES_KEY); if(raw){ const n = JSON.parse(raw); if(Array.isArray(n)) return n; } }catch(e){}
  return SEED_NOTES.map(n => ({...n}));
}
function saveNotes(list){ try{ localStorage.setItem(NOTES_KEY, JSON.stringify(list)); }catch(e){} }
function noteTitle(text){ return (text.split('\n')[0] || 'New Note').slice(0,60) || 'New Note'; }
function noteSnippet(text){ const l = text.split('\n').slice(1).filter(Boolean).join(' · ').trim(); return l.slice(0,90) || 'No additional text'; }
function relTime(ts){
  const m = Math.round((Date.now()-ts)/60000);
  if(m < 1) return 'now'; if(m < 60) return m+'m ago';
  const h = Math.round(m/60); if(h < 24) return h+'h ago';
  const d = Math.round(h/24); return d+'d ago';
}

IMPL.notes = function(host){
  let notes = loadNotes();

  function renderList(){
    const rows = notes.length ? notes.slice().sort((a,b)=>b.updated-a.updated).map(n => `
      <div class="note-card" data-note="${n.id}">
        <h3>${escapeHTML(noteTitle(n.text))}</h3>
        <p><span>${relTime(n.updated)}</span> ${escapeHTML(noteSnippet(n.text))}</p>
      </div>`).join('') : `<div class="notes__empty">No notes yet.<br>Tap + to write one.</div>`;

    host.innerHTML = `<div class="app">
      ${navBar('Notes',{right:'<span style="font-size:24px;line-height:1" data-new="1">+</span>'})}
      <div class="app__body" style="background:var(--app-bg2)">
        <div class="notes__search"><svg viewBox="0 0 24 24"><path d="M10.5 3a7.5 7.5 0 015.9 12.1l4.3 4.3-1.6 1.6-4.3-4.3A7.5 7.5 0 1110.5 3zm0 2.2a5.3 5.3 0 100 10.6 5.3 5.3 0 000-10.6z"/></svg>Search</div>
        <div class="list">${rows}</div>
      </div></div>`;

    host.querySelector('[data-new]').addEventListener('click', () => openEditor(null));
    host.querySelectorAll('[data-note]').forEach(card => card.addEventListener('click', () => openEditor(card.dataset.note)));
  }

  function openEditor(id){
    const note = id ? notes.find(n => n.id === id) : {id:'n'+Date.now(), text:'', updated:Date.now()};
    const isNew = !id;
    const page = el(`<div class="app app--push">
      ${navBar(isNew ? 'New Note' : 'Note',{back:true, left:'<svg viewBox="0 0 12 20" style="width:10px;height:17px"><path d="M10.2 1.4L2 10l8.2 8.6" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg> Notes', right:'<span style="font-weight:600">Done</span>'})}
      <div class="editor"><textarea placeholder="Start typing...">${escapeHTML(note.text)}</textarea></div></div>`);
    page.style.background = 'var(--app-bg)';
    host.appendChild(page);
    const ta = page.querySelector('textarea');
    ta.focus(); ta.setSelectionRange(ta.value.length, ta.value.length);

    let t = null;
    const commit = () => {
      const text = ta.value;
      const idx = notes.findIndex(n => n.id === note.id);
      if(!text.trim()){ if(idx > -1) notes.splice(idx,1); }
      else if(idx > -1){ notes[idx] = {...notes[idx], text, updated:Date.now()}; }
      else notes.push({...note, text, updated:Date.now()});
      saveNotes(notes);
    };
    ta.addEventListener('input', () => { clearTimeout(t); t = setTimeout(commit, 350); });
    const close = () => { clearTimeout(t); commit(); page.style.transition='transform .3s cubic-bezier(.32,.72,0,1)'; page.style.transform='translateX(100%)'; setTimeout(()=>{ page.remove(); renderList(); }, 300); };
    const backBtn = page.querySelector('[data-back]');
    if(backBtn) backBtn.addEventListener('click', close);
    page.querySelectorAll('.navbar__btn--right').forEach(b => b.addEventListener('click', close));
  }

  renderList();
};
function escapeHTML(s){ return String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }

/* ---------- Photos ---------- */
const PHOTO_SETS = [
  ['#ff9a3c','#ff4d6d','#3a0ca3'], ['#00c2a8','#0a6cff','#04121f'],
  ['#f9d423','#ff4e50','#2b0b3f'], ['#7f5af0','#2cb67d','#16161a'],
  ['#ff8fa3','#c9184a','#590d22'], ['#00b4d8','#0077b6','#03045e'],
  ['#f4a261','#e76f51','#264653'], ['#a8edea','#fed6e3','#5e5ce6'],
  ['#43e97b','#38f9d7','#04395e'], ['#fbc2eb','#a6c1ee','#2b2d42'],
  ['#ffecd2','#fcb69f','#6d597a'], ['#30cfd0','#330867','#0b0410']
];

const SUN_X = [68,20,78,44,30,74,58,34,50,24,70,40];
const SUN_Y = [26,32,20,28,38,26,18,30,22,34,24,28];
function photoLayers(p, i){
  const hc = 'rgba(0,0,0,.34)';
  return `<i style="--p1:${p[0]};--p2:${p[1]};--p3:${p[2]}"></i>
    <b class="ph-sun" style="left:${SUN_X[i%SUN_X.length]}%;top:${SUN_Y[i%SUN_Y.length]}%"></b>
    <s class="ph-hill h1" style="background:${hc}"></s>
    <s class="ph-hill h2"></s>`;
}

IMPL.photos = function(host){
  const cells = PHOTO_SETS.map((p,i) => `<div class="photos__cell" data-i="${i}">${photoLayers(p,i)}</div>`).join('');
  host.innerHTML = `<div class="app">
    ${navBar('Photos',{right:'Select'})}
    <div class="app__body">
      <div class="listhead" style="padding-top:0">Recents</div>
      <div class="photos__grid">${cells}</div>
    </div></div>`;

  host.querySelectorAll('.photos__cell').forEach(c => c.addEventListener('click', () => openViewer(+c.dataset.i)));

  function openViewer(start){
    let i = start;
    const view = el(`<div class="photo-view">
      <div class="photo-view__stage"><div class="photo-view__slide"><div class="photo-view__img" id="pvImg">${photoLayers(PHOTO_SETS[start], start)}</div></div></div>
      <div class="photo-view__bar">
        <button data-close="1">Close</button>
        <span class="photo-view__count" id="pvCount"></span>
        <button data-nav="1">Next</button>
      </div></div>`);
    host.appendChild(view);
    const paint = () => {
      const img = view.querySelector('#pvImg');
      img.innerHTML = photoLayers(PHOTO_SETS[i], i);
      img.style.animation = 'none'; void img.offsetWidth; img.style.animation = 'fadeIn .25s ease both';
      view.querySelector('#pvCount').textContent = (i+1)+' of '+PHOTO_SETS.length;
    };
    paint();
    view.querySelector('[data-nav]').addEventListener('click', () => { i = (i+1) % PHOTO_SETS.length; paint(); });
    view.querySelector('[data-close]').addEventListener('click', () => view.remove());
    let sx = 0, dragging = false;
    const stage = view.querySelector('.photo-view__stage');
    stage.addEventListener('pointerdown', e => { dragging = true; sx = e.clientX; });
    stage.addEventListener('pointerup', e => {
      if(!dragging) return; dragging = false;
      const dx = e.clientX - sx;
      if(Math.abs(dx) > 45){ i = (i + (dx < 0 ? 1 : -1) + PHOTO_SETS.length) % PHOTO_SETS.length; paint(); }
    });
  }
};

/* ---------- Music ---------- */
const PLAYER = {
  tracks: [
    {t:'Midnight Drive', a:'Neon Cairo', d:214, h:322},
    {t:'Sand & Static',  a:'Layla Ray',  d:187, h:18},
    {t:'Cairo Nights',   a:'Nour',       d:243, h:196},
    {t:'Glasshouse',     a:'Aya K.',     d:198, h:262}
  ],
  i:0, playing:false, pos:0
};
function fmtTime(s){ s = Math.max(0, Math.round(s)); return Math.floor(s/60)+':'+String(s%60).padStart(2,'0'); }
function playerPaint(){
  const tr = PLAYER.tracks[PLAYER.i];
  const pct = (PLAYER.pos / tr.d) * 100;
  document.querySelectorAll('[data-p="title"]').forEach(e => e.textContent = tr.t);
  document.querySelectorAll('[data-p="artist"]').forEach(e => e.textContent = tr.a);
  document.querySelectorAll('[data-p="fill"]').forEach(e => e.style.width = pct+'%');
  document.querySelectorAll('[data-p="cur"]').forEach(e => e.textContent = fmtTime(PLAYER.pos));
  document.querySelectorAll('[data-p="dur"]').forEach(e => e.textContent = fmtTime(tr.d));
  document.querySelectorAll('[data-p="play"]').forEach(e => e.innerHTML = '<svg viewBox="0 0 24 24">' + (PLAYER.playing ? ICONS.pause : ICONS.play) + '</svg>');
  document.querySelectorAll('[data-p="art"]').forEach(e => e.style.filter = 'hue-rotate('+(tr.h-322)+'deg)');
  document.querySelectorAll('[data-p="row"]').forEach((e,idx) => e.classList.toggle('on', idx === PLAYER.i));
  document.querySelectorAll('[data-p="state"]').forEach(e => e.classList.toggle('is-paused', !PLAYER.playing));
}
function playerToggle(){ PLAYER.playing = !PLAYER.playing; playerPaint(); }
function playerNext(dir=1){ PLAYER.i = (PLAYER.i + dir + PLAYER.tracks.length) % PLAYER.tracks.length; PLAYER.pos = 0; playerPaint(); }
function playerSeek(pct){ const tr = PLAYER.tracks[PLAYER.i]; PLAYER.pos = Math.max(0, Math.min(1,pct)) * tr.d; playerPaint(); }
setInterval(() => {
  if(!PLAYER.playing) return;
  PLAYER.pos += 0.25;
  if(PLAYER.pos >= PLAYER.tracks[PLAYER.i].d) playerNext(1);
  playerPaint();
}, 250);
window.PLAYER = PLAYER; window.playerToggle = playerToggle; window.playerNext = playerNext; window.playerSeek = playerSeek; window.playerPaint = playerPaint;

IMPL.music = function(host){
  const tr = PLAYER.tracks[PLAYER.i];
  host.innerHTML = `<div class="music">
    <div class="music__bg" data-p="art"></div>
    <div class="music__inner">
      <div class="navbar" style="background:transparent;padding-left:0;padding-right:0">
        <div class="navbar__btn" style="color:#fff">Library</div>
        <div class="navbar__title" style="color:#fff">Now Playing</div>
        <div class="navbar__btn navbar__btn--right" style="color:#fff">⋯</div>
      </div>
      <div class="music__art" data-p="art"></div>
      <div class="music__title" data-p="title">${tr.t}</div>
      <div class="music__artist" data-p="artist">${tr.a}</div>
      <div class="music__progress">
        <div class="music__track" id="mTrack"><i data-p="fill"></i></div>
        <div class="music__times"><span data-p="cur">0:00</span><span data-p="dur">${fmtTime(tr.d)}</span></div>
      </div>
      <div class="music__controls">
        <button class="sub" data-m="prev"><svg viewBox="0 0 24 24"><path d="M6 5h2.4v14H6zM20 5v14L9.6 12z"/></svg></button>
        <button class="big" data-m="toggle"><span data-p="play"></span></button>
        <button class="sub" data-m="next"><svg viewBox="0 0 24 24"><path d="M15.6 5H18v14h-2.4zM4 5v14l10.4-7z"/></svg></button>
      </div>
      <div class="music__queue">
        <b>UP NEXT</b>
        <ul>${PLAYER.tracks.map((t,i) => `<li data-p="row" data-jump="${i}"><span>${t.t}</span><span>${fmtTime(t.d)}</span></li>`).join('')}</ul>
      </div>
    </div></div>`;
  host.querySelector('[data-m="toggle"]').addEventListener('click', playerToggle);
  host.querySelector('[data-m="next"]').addEventListener('click', () => playerNext(1));
  host.querySelector('[data-m="prev"]').addEventListener('click', () => playerNext(-1));
  host.querySelectorAll('[data-jump]').forEach(li => li.addEventListener('click', () => { PLAYER.i = +li.dataset.jump; PLAYER.pos = 0; playerPaint(); }));
  host.querySelector('#mTrack').addEventListener('click', e => {
    const r = e.currentTarget.getBoundingClientRect();
    playerSeek((e.clientX - r.left) / r.width);
  });
  playerPaint();
};

/* ---------- Clock ---------- */
IMPL.clock = function(host){
  const zones = [['Cairo','Africa/Cairo'],['London','Europe/London'],['New York','America/New_York'],['Tokyo','Asia/Tokyo']];
  host.innerHTML = `<div class="app">
    ${navBar('Clock')}
    <div class="app__body">
      <div class="clock">
        <div class="clock__big" id="clkBig">--:--</div>
        <div class="clock__sub" id="clkSub">Cairo</div>
        <div class="clock__list" id="clkList">${zones.map((z,i) => `
          <div class="clock__row"><div><b>${z[0]}</b><span>${i===0 ? 'Today' : 'World clock'}</span></div><i data-tz="${z[1]}">--:--</i></div>`).join('')}
        </div>
      </div>
    </div></div>`;
  const tick = () => {
    const now = window.OS.now();
    const big = host.querySelector('#clkBig'); if(!big) return;
    big.textContent = now.toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit',hour12:false});
    host.querySelectorAll('[data-tz]').forEach(e => {
      e.textContent = now.toLocaleTimeString('en-GB',{timeZone:e.dataset.tz,hour:'2-digit',minute:'2-digit',hour12:false});
    });
  };
  tick();
  const iv = setInterval(tick, 1000);
  window.OS.onAppClose(() => clearInterval(iv));
};

/* ---------- Calendar ---------- */
IMPL.calendar = function(host){
  const today = new Date();
  let view = new Date(today.getFullYear(), today.getMonth(), 1);
  const MN = ['January','February','March','April','May','June','July','August','September','October','November','December'];
  const D3 = ['S','M','T','W','T','F','S'];
  const withEvents = new Set([3,9,14,21,27]);

  function render(){
    const y = view.getFullYear(), m = view.getMonth();
    const first = new Date(y, m, 1).getDay();
    const daysIn = new Date(y, m+1, 0).getDate();
    const prevDays = new Date(y, m, 0).getDate();
    let cells = '';
    for(let i = first-1; i >= 0; i--) cells += `<div class="cal__day out">${prevDays-i}</div>`;
    for(let d = 1; d <= daysIn; d++){
      const isToday = d === today.getDate() && m === today.getMonth() && y === today.getFullYear();
      cells += `<div class="cal__day ${isToday?'today':''} ${withEvents.has(d)?'has':''}">${d}</div>`;
    }
    const rest = (7 - ((first + daysIn) % 7)) % 7;
    for(let d = 1; d <= rest; d++) cells += `<div class="cal__day out">${d}</div>`;

    host.innerHTML = `<div class="app">
      ${navBar('Calendar',{right:'Today'})}
      <div class="app__body">
        <div class="cal">
          <div class="cal__head">
            <div class="cal__month">${MN[m]} ${y}</div>
            <div class="cal__nav">
              <button data-cal="-1" aria-label="Previous month"><svg viewBox="0 0 13 20"><path d="M10.4 1.6L2.6 10l7.8 8.4" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg></button>
              <button data-cal="1" aria-label="Next month"><svg viewBox="0 0 13 20"><path d="M2.6 1.6L10.4 10l-7.8 8.4" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg></button>
            </div>
          </div>
          <div class="cal__dow">${D3.map(d=>`<span>${d}</span>`).join('')}</div>
          <div class="cal__grid">${cells}</div>
          <div class="cal__events">
            <div class="listhead" style="padding-left:4px">Monday, December 14</div>
            <div class="list" style="margin:0">
              <div class="row"><div class="row__ico" style="--g1:#ff9f0a"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.6" fill="none" stroke="#fff" stroke-width="1.8"/><path d="M12 7v5.4l3.4 2" fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round"/></svg></div>
                <div class="row__label" style="font-size:15px">Design review<span style="display:block;font-size:12px;color:var(--ink2)">11:00 – 12:00</span></div></div>
              <div class="row"><div class="row__ico" style="--g1:#0a84ff"><svg viewBox="0 0 24 24"><path d="M12 21s7.4-6 7.4-11A7.4 7.4 0 004.6 10c0 5 7.4 11 7.4 11z"/></svg></div>
                <div class="row__label" style="font-size:15px">Coffee with Karim<span style="display:block;font-size:12px;color:var(--ink2)">17:30 – 18:15</span></div></div>
            </div>
          </div>
        </div>
      </div></div>`;
    host.querySelectorAll('[data-cal]').forEach(b => b.addEventListener('click', () => {
      view = new Date(view.getFullYear(), view.getMonth() + (+b.dataset.cal), 1); render();
    }));
    host.querySelector('.navbar__btn--right').addEventListener('click', () => {
      view = new Date(today.getFullYear(), today.getMonth(), 1); render();
    });
  }
  render();
};

/* ---------- Reminders ---------- */
const REM_KEY = 'ios.reminders.v1';
function loadRem(){
  try{ const r = localStorage.getItem(REM_KEY); if(r){ const a = JSON.parse(r); if(Array.isArray(a)) return a; } }catch(e){}
  return [
    {id:'r1', text:'Send Youssef the OS screenshots', done:false},
    {id:'r2', text:'Test the Control Center sliders', done:true},
    {id:'r3', text:'Write the README', done:false}
  ];
}
IMPL.reminders = function(host){
  let items = loadRem();
  const save = () => { try{ localStorage.setItem(REM_KEY, JSON.stringify(items)); }catch(e){} };
  function render(){
    const left = items.filter(i => !i.done).length;
    host.innerHTML = `<div class="app">
      ${navBar('Reminders',{right:`${left} left`})}
      <div class="app__body" style="background:var(--app-bg2)">
        <div class="list" style="margin-top:8px">
          <div class="row"><div class="row__ico" style="--g1:#ff3b30"><svg viewBox="0 0 24 24"><path d="M12 4.5v15M4.5 12h15" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/></svg></div>
            <input id="remInput" placeholder="New reminder" style="flex:1;border:0;outline:0;background:transparent;font:inherit;font-size:16px;color:var(--ink)"></div>
        </div>
        <div class="list" style="margin-top:18px">
          ${items.map(i => `<div class="row row--tap" data-rem="${i.id}">
            <span class="remcheck ${i.done?'is-done':''}">${i.done?'✓':''}</span>
            <div class="row__label" style="font-size:15.5px;${i.done?'color:var(--ink3);text-decoration:line-through':''}">${escapeHTML(i.text)}</div>
          </div>`).join('') || `<div class="notes__empty">All clear.</div>`}
        </div>
      </div></div>`;
    const inp = host.querySelector('#remInput');
    inp.addEventListener('keydown', e => {
      if(e.key === 'Enter' && inp.value.trim()){
        items.unshift({id:'r'+Date.now(), text:inp.value.trim(), done:false});
        save(); render();
        setTimeout(()=>{ const n = host.querySelector('#remInput'); if(n) n.focus(); }, 0);
      }
    });
    host.querySelectorAll('[data-rem]').forEach(r => r.addEventListener('click', () => {
      const it = items.find(x => x.id === r.dataset.rem); it.done = !it.done; save(); render();
    }));
  }
  render();
};

/* ---------- placeholder apps ---------- */
IMPL.blank = function(host, app){
  host.innerHTML = `<div class="app">${navBar(app.name)}
    <div class="blank">
      <div class="blank__ico" style="--g1:${app.g1};--g2:${app.g2}">${iconMarkup(app)}</div>
      <h2>${app.name}</h2>
      <p>This app isn't built into the prototype yet. The five core apps (Settings, Calculator, Notes, Photos, Music) are fully working.</p>
    </div></div>`;
};

/* ---------- Phone ---------- */
IMPL.phone = function(host){
  const keys = [['1',''],['2','ABC'],['3','DEF'],['4','GHI'],['5','JKL'],['6','MNO'],['7','PQRS'],['8','TUV'],['9','WXYZ'],['*',''],['0','+'],['#','']];
  host.innerHTML = `<div class="app">
    ${navBar('Keypad')}
    <div class="app__body" style="display:flex;flex-direction:column">
      <div class="phone__num" id="phNum">&nbsp;</div>
      <div class="phone__pad">${keys.map(k => `<button data-d="${k[0]}">${k[0]}${k[1]?`<small>${k[1]}</small>`:''}</button>`).join('')}</div>
      <div class="phone__call"><button id="phCall" aria-label="Call"><svg viewBox="0 0 24 24"><path d="M6.7 2.9l2.9 4.2-2.1 2.2c1.2 2.5 3.1 4.4 5.6 5.6l2.2-2.1 4.2 2.9-.5 2.6c-.2 1-1.1 1.7-2.1 1.6C10 19.2 4.8 14 3.9 6.1c-.1-1 .6-1.9 1.6-2.1z"/></svg></button></div>
      <div id="phMsg" style="text-align:center;font-size:13px;color:var(--ink2);min-height:20px"></div>
    </div></div>`;
  let num = '';
  const out = host.querySelector('#phNum');
  host.querySelectorAll('[data-d]').forEach(b => b.addEventListener('click', () => {
    if(num.length < 16){ num += b.dataset.d; out.innerHTML = num; }
  }));
  host.querySelector('#phCall').addEventListener('click', () => {
    host.querySelector('#phMsg').textContent = num ? `Calling ${num}... (not implemented in this prototype)` : 'Type a number first.';
  });
};

/* ---------- Safari ---------- */
IMPL.safari = function(host){
  const favs = [['Start','#0a84ff','#0060df'],['Docs','#ff9f0a','#ff6a00'],['Music','#ff2d55','#c1003a'],['News','#34c759','#0f9d58'],
                ['Photos','#5e5ce6','#2d2a8f'],['Notes','#ffd60a','#ffb300'],['Maps','#00c7be','#007f7a'],['Files','#5ec8ff','#0a6cf0']];
  host.innerHTML = `<div class="app">
    ${navBar('Safari')}
    <div class="app__body">
      <div class="safari__bar"><svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7" fill="none" stroke="#000" stroke-width="2.2"/><path d="M16.4 16.4L21 21" stroke="#000" stroke-width="2.2" stroke-linecap="round"/></svg>Search or enter website</div>
      <div class="listhead" style="padding-top:6px">Favorites</div>
      <div class="safari__favs">${favs.map(f => `<div class="safari__fav"><div style="--g1:${f[1]};--g2:${f[2]}"><svg viewBox="0 0 24 24"><path d="M12 3.2l8.8 4.4L12 12 3.2 7.6z"/><path d="M4.4 11.6L12 15.4l7.6-3.8v4.6L12 20 4.4 16.2z" opacity=".75"/></svg></div>${f[0]}</div>`).join('')}</div>
      <div class="list" style="margin:26px 16px"><div class="row"><div class="row__label" style="font-size:14px;color:var(--ink2);line-height:1.45">This prototype runs fully offline. Real web pages aren't loaded here.</div></div></div>
    </div></div>`;
};

/* ---------- Messages ---------- */
IMPL.messages = function(host){
  const threads = [
    {n:'Instinct', i:'I', g1:'#0a84ff', g2:'#0060df', t:'The prototype is ready', when:'now',
     msgs:[['in','Lock screen, home screen, Control Center, seven apps.','10:02'],['out','Opening it now.','10:04'],['in','Swipe up from the bottom to close an app.','10:04']]},
    {n:'Design Team', i:'D', g1:'#ff9f0a', g2:'#ff6a00', t:'Sara: icons look sharp', when:'9:41',
     msgs:[['in','Sara: icons look sharp on the dark wallpaper.','9:30'],['out','Thanks, I raised the inner highlight.','9:33'],['in','Sara: ship it.','9:41']]},
    {n:'Delivery', i:'P', g1:'#34c759', g2:'#0f9d58', t:'Your package arrives today', when:'Yesterday',
     msgs:[['in','Your package arrives between 4 and 7pm today.','Yesterday']]}
  ];
  function renderList(){
    host.innerHTML = `<div class="app">
      ${navBar('Messages',{right:'<span style="font-size:24px;line-height:1">+</span>'})}
      <div class="app__body">
        ${threads.map((t,i) => `<div class="msg__thread" data-th="${i}">
          <div class="msg__av" style="--g1:${t.g1};--g2:${t.g2}">${t.i}</div>
          <div class="msg__meta"><b>${t.n}</b><p>${t.t}</p></div>
          <div class="msg__when">${t.when}</div></div>`).join('')}
      </div></div>`;
    host.querySelectorAll('[data-th]').forEach(r => r.addEventListener('click', () => openThread(threads[+r.dataset.th])));
  }
  function openThread(t){
    const page = el(`<div class="app app--push">
      ${navBar(t.n,{back:true, left:'<svg viewBox="0 0 12 20" style="width:10px;height:17px"><path d="M10.2 1.4L2 10l8.2 8.6" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg> Messages'})}
      <div class="bubbles">${t.msgs.map(m => `<div class="bubble ${m[0]}">${m[1]}</div>`).join('')}</div>
    </div>`);
    page.style.background = 'var(--app-bg)';
    host.appendChild(page);
    const backBtn = page.querySelector('[data-back]');
    if(backBtn) backBtn.addEventListener('click', () => {
      page.style.transition='transform .3s cubic-bezier(.32,.72,0,1)'; page.style.transform='translateX(100%)';
      setTimeout(()=>page.remove(), 300);
    });
  }
  renderList();
};
