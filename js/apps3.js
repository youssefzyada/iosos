/* NOVA 2.0 — richer Settings, Photos with real captures, Safari with real sites. */

/* Arabic back label for pushed panes (replaces the v1 helper). */
function pushPage(host, title, bodyHTML){
  const p = el(`<div class="app app--push">${navBar(title,{back:true,left:'<svg viewBox="0 0 12 20"><path d="M10.2 1.4L2 10l8.2 8.6" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg> رجوع'})}<div class="app__body">${bodyHTML}</div></div>`);
  p.style.background = 'var(--app-bg)';
  host.appendChild(p);
  p.querySelector('[data-back]').addEventListener('click', () => {
    p.style.transition = 'transform .3s cubic-bezier(.32,.72,0,1)';
    p.style.transform = 'translateX(100%)';
    setTimeout(() => p.remove(), 300);
  });
  return p;
}

/* ---------- tiny sound helper (real, no assets) ---------- */
let ACTX = null;
function tone(freq, dur, type){
  try{
    if(!ACTX) ACTX = new (window.AudioContext || window.webkitAudioContext)();
    const o = ACTX.createOscillator(), g = ACTX.createGain();
    o.type = type || 'sine'; o.frequency.value = freq;
    g.gain.value = 0.0001;
    o.connect(g); g.connect(ACTX.destination);
    const t = ACTX.currentTime;
    g.gain.exponentialRampToValueAtTime(0.14, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.start(t); o.stop(t + dur + 0.02);
  }catch(e){}
}
const RINGS = {
  chime:  {name:'Chime',  seq:[[880,0.16],[1320,0.22]]},
  bell:   {name:'Bell',   seq:[[660,0.3],[990,0.36]]},
  pulse:  {name:'Pulse',  seq:[[520,0.1],[520,0.1],[780,0.16]]}
};
function playRing(key){
  const r = RINGS[key] || RINGS.chime;
  r.seq.forEach((s, i) => setTimeout(() => tone(s[0], s[1]), i * 190));
}

/* ---------- Settings ---------- */
IMPL.settings = function(host){
  const S = window.OSSTATE;
  const OSx = window.OS;

  const sw = (key, label, ico, grad, sub) => `
    <div class="row"><div class="row__ico" style="--g1:${grad}">${ico}</div>
      <div class="row__label">${label}${sub ? `<span style="display:block;font-size:11.5px;color:var(--ink2);margin-top:1px">${sub}</span>` : ''}</div>
      <div class="switch ${S[key] ? 'is-on' : ''}" data-switch="${key}"></div></div>`;
  const nav = (label, val, ico, grad, pane) => `
    <div class="row row--tap" data-pane="${pane}"><div class="row__ico" style="--g1:${grad}">${ico}</div>
      <div class="row__label">${label}</div>
      <div class="row__val">${val}</div>
      <svg class="row__chev" viewBox="0 0 8 13"><path d="M1.4 1l5 5.5-5 5.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg></div>`;

  const I = {
    wifi:'<svg viewBox="0 0 24 24"><path d="M12 18.5a1.9 1.9 0 100-3.8 1.9 1.9 0 000 3.8z"/><path d="M12 6.2c3 0 5.7 1.2 7.8 3.1l-1.8 1.9A8.6 8.6 0 0012 8.9c-2.3 0-4.4.9-6 2.3L4.2 9.3A11.2 11.2 0 0112 6.2z"/><path d="M12 10.7c1.8 0 3.5.7 4.8 1.9l-1.8 1.9a4.6 4.6 0 00-6 0l-1.8-1.9a7.2 7.2 0 014.8-1.9z"/></svg>',
    bt:'<svg viewBox="0 0 24 24"><path d="M11.4 2.2l6 4.6c.4.3.4.9 0 1.2L13.2 12l4.2 4c.4.3.4.9 0 1.2l-6 4.6c-.5.4-1.2 0-1.2-.6v-6.9l-4 3.2-1.4-1.7 5.1-3.8-5.1-3.8 1.4-1.7 4 3.2V2.8c0-.6.7-1 1.2-.6z"/></svg>',
    cell:'<svg viewBox="0 0 24 24"><rect x="3" y="15" width="3.4" height="6" rx="1"/><rect x="8.2" y="11" width="3.4" height="10" rx="1"/><rect x="13.4" y="7" width="3.4" height="14" rx="1"/><rect x="18.6" y="3" width="3.4" height="18" rx="1"/></svg>',
    air:'<svg viewBox="0 0 24 24"><path d="M12 2c.8 0 1.4.6 1.4 1.4v5.9l6.2 3.7c.3.2.4.5.4.8v1.5c0 .4-.4.7-.8.6L13.4 14v4.1l2.3 1.7c.2.1.3.3.3.5v1.2c0 .4-.3.6-.6.5L12 21l-3.4 1c-.3.1-.6-.1-.6-.5v-1.2c0-.2.1-.4.3-.5l2.3-1.7V14l-5.8 1.9c-.4.1-.8-.2-.8-.6v-1.5c0-.3.1-.6.4-.8l6.2-3.7V3.4C10.6 2.6 11.2 2 12 2z"/></svg>',
    disp:'<svg viewBox="0 0 24 24"><rect x="2.6" y="4.4" width="18.8" height="13" rx="2.6" fill="none" stroke="#fff" stroke-width="1.8"/><path d="M9 20.4h6" stroke="#fff" stroke-width="1.8" stroke-linecap="round"/></svg>',
    wp:'<svg viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="16" rx="3" fill="none" stroke="#fff" stroke-width="1.8"/><circle cx="8.5" cy="9.5" r="1.8"/><path d="M4 17l5-4.4 4.4 3.6 3-2.4 3.6 3.2" fill="none" stroke="#fff" stroke-width="1.8"/></svg>',
    snd:'<svg viewBox="0 0 24 24"><path d="M4 9.5h3.2L12 5.2v13.6L7.2 14.5H4z"/><path d="M15.2 8.6a4.8 4.8 0 010 6.8M17.8 6a8.4 8.4 0 010 12" stroke="#fff" stroke-width="1.8" fill="none" stroke-linecap="round"/></svg>',
    notif:'<svg viewBox="0 0 24 24"><path d="M12 2.8a6 6 0 016 6v4.4l1.8 3.2H4.2L6 13.2V8.8a6 6 0 016-6z"/><path d="M9.6 18.6a2.5 2.5 0 004.8 0" fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round"/></svg>',
    stor:'<svg viewBox="0 0 24 24"><rect x="3.4" y="4.4" width="17.2" height="6" rx="2" fill="none" stroke="#fff" stroke-width="1.8"/><rect x="3.4" y="13.6" width="17.2" height="6" rx="2" fill="none" stroke="#fff" stroke-width="1.8"/><circle cx="7" cy="7.4" r="1.1"/><circle cx="7" cy="16.6" r="1.1"/></svg>',
    info:'<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9" fill="none" stroke="#fff" stroke-width="1.8"/><path d="M12 10.6V17" stroke="#fff" stroke-width="2" stroke-linecap="round"/><circle cx="12" cy="7.4" r="1.3"/></svg>',
    reset:'<svg viewBox="0 0 24 24"><path d="M12 4.2a7.8 7.8 0 107.6 9.6h-2.2A5.6 5.6 0 1112 6.4c1.6 0 3 .7 4 1.8h-2.6v2.2h5.4V5h-2.2v1.6A7.7 7.7 0 0012 4.2z"/></svg>'
  };

  const wifiVal = S.wifi ? `<span class="wifi-dot"></span> ${escapeHTML(S.wifiName)}` : 'مقفول';
  const body = `
    <div class="listhead">الاتصال</div>
    <div class="list">
      ${sw('airplane','وضع الطيران', I.air, '#ff9f0a')}
      ${nav('Wi-Fi', wifiVal, I.wifi, '#0a84ff', 'wifi')}
      ${sw('bluetooth','Bluetooth', I.bt, '#0a84ff', S.bluetooth ? 'مفيش أجهزة متوصلة' : 'مقفول')}
      ${sw('cellular','شبكة الموبايل', I.cell, '#34c759', S.cellular ? 'مفعّلة' : 'مقفولة')}
    </div>

    <div class="listhead">الشاشة والصوت</div>
    <div class="list">
      ${nav('الشاشة والإضاءة', S.dark ? 'غامق' : 'فاتح', I.disp, '#5e5ce6', 'display')}
      ${nav('الخلفية', ['Aurora','Sunset','Graphite','Lagoon','Sand','Night'][(+S.wallpaper || 1) - 1] || 'Aurora', I.wp, '#0a84ff', 'wallpaper')}
      ${nav('الأصوات', RINGS[S.ring] ? RINGS[S.ring].name : 'Chime', I.snd, '#ff2d55', 'sounds')}
    </div>

    <div class="listhead">النظام</div>
    <div class="list">
      ${nav('الإشعارات', '', I.notif, '#ff3b30', 'notif')}
      ${nav('التخزين', '', I.stor, '#8e8e93', 'storage')}
      ${nav('عن NOVA', '2.0', I.info, '#8e8e93', 'about')}
      ${nav('إعادة ضبط', '', I.reset, '#ff3b30', 'reset')}
    </div>
    <div style="text-align:center;font-size:11.5px;color:var(--ink3);padding:14px 30px 24px">NOVA 2.0 · نظام تلفون في المتصفح</div>
  `;

  host.innerHTML = `<div class="app">${navBar('الإعدادات')}<div class="app__body" style="background:var(--app-bg2)">${body}</div></div>`;
  const root = host.querySelector('.app');

  root.querySelectorAll('[data-switch]').forEach(el2 => el2.addEventListener('click', () => {
    const k = el2.dataset.switch;
    S[k] = !S[k];
    el2.classList.toggle('is-on', S[k]);
    OSx.applyState(); OSx.syncControlCenter(); OSx.saveState();
    if(k === 'wifi' || k === 'bluetooth') render();
  }));

  function render(){
    const scroll = root.querySelector('.app__body');
    const top = scroll ? scroll.scrollTop : 0;
    IMPL.settings(host);
    const nb = host.querySelector('.app__body');
    if(nb) nb.scrollTop = top;
  }

  root.querySelectorAll('[data-pane]').forEach(row => row.addEventListener('click', () => pane(row.dataset.pane)));

  function pane(name){
    if(name === 'wifi') return paneWifi();
    if(name === 'display') return paneDisplay();
    if(name === 'wallpaper') return paneWallpaper();
    if(name === 'sounds') return paneSounds();
    if(name === 'notif') return paneNotif();
    if(name === 'storage') return paneStorage();
    if(name === 'about') return paneAbout();
    if(name === 'reset') return paneReset();
  }

  function paneWifi(){
    const list = S.wifi ? `
      <div class="list" style="margin-top:12px">
        <div class="row">
          <div class="row__ico" style="--g1:#0a84ff">${I.wifi}</div>
          <div class="row__label">${escapeHTML(S.wifiName)}
            <span style="display:block;font-size:11.5px;color:#34c759;margin-top:1px">متصل</span></div>
          <svg viewBox="0 0 24 24" style="width:17px;height:17px;fill:#34c759"><path d="M12 2.4a4.6 4.6 0 014.6 4.6v3.2h1.2a1.8 1.8 0 011.8 1.8v7.4a1.8 1.8 0 01-1.8 1.8H6.2a1.8 1.8 0 01-1.8-1.8V12a1.8 1.8 0 011.8-1.8h1.2V7A4.6 4.6 0 0112 2.4zm0 2.2A2.4 2.4 0 009.6 7v3.2h4.8V7A2.4 2.4 0 0012 4.6z"/></svg>
        </div>
      </div>
      <div class="listhead">اسم الشبكة</div>
      <div style="margin:0 16px">
        <input class="wifi-name-input" id="wifiName" value="${escapeHTML(S.wifiName)}" maxlength="28" placeholder="اكتب اسم الشبكة">
        <div style="display:flex;gap:8px;margin-top:10px">
          <button id="wifiSave" style="flex:1;padding:11px;border-radius:10px;background:var(--tint);color:#fff;font-weight:600;font-size:15px">حفظ الاسم</button>
        </div>
      </div>
      <div class="settings-note"><b>ليه بتكتبه بنفسك؟</b> أي صفحة ويب ممنوع عليها تقرا اسم شبكة الواي فاي الحقيقية من التلفون، ده قيد في المتصفح نفسه مش في NOVA. فبنسجّل إنك متصل، والاسم اللي بتكتبه هنا هو اللي بيظهر في الإعدادات وفي مركز التحكم.</div>
    ` : `<div class="settings-note" style="padding-top:22px">الواي فاي مقفول. شغّله من المفتاح فوق عشان يظهر الاسم.</div>`;

    const p = pushPage(root, 'Wi-Fi', `
      <div class="list" style="margin-top:12px">
        <div class="row"><div class="row__label">Wi-Fi</div>
          <div class="switch ${S.wifi ? 'is-on' : ''}" id="wifiSwitch"></div></div>
      </div>${list}`);

    p.querySelector('#wifiSwitch').addEventListener('click', () => {
      S.wifi = !S.wifi; OSx.saveState(); OSx.syncControlCenter();
      p.remove(); paneWifi();
    });
    const input = p.querySelector('#wifiName');
    if(input){
      const save = () => {
        const v = input.value.trim();
        if(v){ S.wifiName = v; OSx.saveState(); OSx.notify({appId:'settings', app:'الإعدادات', title:'Wi-Fi', body:`اسم الشبكة بقى ${v}`}); }
        p.remove(); render();
      };
      p.querySelector('#wifiSave').addEventListener('click', save);
      input.addEventListener('keydown', e => { if(e.key === 'Enter') save(); });
    }
  }

  function paneDisplay(){
    const p = pushPage(root, 'الشاشة والإضاءة', `
      <div class="list" style="margin-top:12px">
        <div class="row"><div class="row__ico" style="--g1:#5e5ce6"><svg viewBox="0 0 24 24"><path d="M20 15.2A8.6 8.6 0 019.4 4.2a8.8 8.8 0 1010.6 11z"/></svg></div>
          <div class="row__label">الوضع الغامق</div><div class="switch ${S.dark ? 'is-on' : ''}" id="dDark"></div></div>
        <div class="slider-row"><span style="font-size:13px;color:var(--ink2);width:74px">الإضاءة</span>
          <input class="os-range" type="range" min="25" max="100" value="${Math.round(S.brightness*100)}" id="dBright"></div>
        <div class="row"><div class="row__ico" style="--g1:#ff9f0a"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="5"/><path d="M12 1.8v2.4M12 19.8v2.4M1.8 12h2.4M19.8 12h2.4" stroke="#fff" stroke-width="1.8" stroke-linecap="round"/></svg></div>
          <div class="row__label">True Tone<span style="display:block;font-size:11.5px;color:var(--ink2)">دفّي لون الشاشة</span></div>
          <div class="switch ${S.trueTone ? 'is-on' : ''}" id="dTone"></div></div>
      </div>
      <div class="settings-note">الإضاءة بتغيّر سطوع الشاشة بجد، والوضع الغامق بيلوّن النظام كله.</div>`);

    p.querySelector('#dDark').addEventListener('click', e => {
      S.dark = !S.dark; e.currentTarget.classList.toggle('is-on', S.dark); OSx.applyState();
    });
    p.querySelector('#dBright').addEventListener('input', e => {
      S.brightness = (+e.target.value) / 100; OSx.applyState(); OSx.syncControlCenter();
    });
    p.querySelector('#dTone').addEventListener('click', e => {
      S.trueTone = !S.trueTone; e.currentTarget.classList.toggle('is-on', S.trueTone); OSx.applyState();
    });
  }

  function paneWallpaper(){
    const names = ['Aurora','Sunset','Graphite','Lagoon','Sand','Night'];
    const p = pushPage(root, 'الخلفية', `<div class="list" style="margin-top:12px">
      ${names.map((n, i) => `<div class="row row--tap" data-wp="${i+1}">
        <div class="row__ico" style="--g1:#0a84ff;background:none"><span class="wpdot wpdot--${i+1}"></span></div>
        <div class="row__label">${n}</div>${String(i+1) === String(S.wallpaper) ? '<span style="color:var(--tint);font-size:19px">✓</span>' : ''}
      </div>`).join('')}
    </div><div class="settings-note">الخلفيات كلها CSS، فبتمدد على أي مقاس شاشة.</div>`);
    p.querySelectorAll('[data-wp]').forEach(row => row.addEventListener('click', () => {
      S.wallpaper = row.dataset.wp; OSx.applyState();
      p.querySelectorAll('[data-wp] span[style]').forEach(x => x.remove());
      row.insertAdjacentHTML('beforeend','<span style="color:var(--tint);font-size:19px">✓</span>');
    }));
  }

  function paneSounds(){
    const p = pushPage(root, 'الأصوات', `
      <div class="list" style="margin-top:12px">
        <div class="slider-row"><span style="font-size:13px;color:var(--ink2);width:74px">الصوت</span>
          <input class="os-range" type="range" min="0" max="100" value="${Math.round(S.volume*100)}" id="sVol"></div>
        <div class="row"><div class="row__ico" style="--g1:#8e8e93"><svg viewBox="0 0 24 24"><rect x="2.6" y="6.4" width="18.8" height="11.2" rx="2.4" fill="none" stroke="#fff" stroke-width="1.7"/><path d="M6 10h1.6M9.6 10h1.6M13.2 10h1.6M16.8 10h1.6M6 14h1.6M9.6 14h1.6M13.2 14h1.6M16.8 14h1.6" stroke="#fff" stroke-width="1.5" stroke-linecap="round"/></svg></div>
          <div class="row__label">أصوات الكيبورد</div><div class="switch ${S.keyClick ? 'is-on' : ''}" id="sKey"></div></div>
      </div>
      <div class="listhead">نغمة الرنين</div>
      <div class="list">
        ${Object.keys(RINGS).map(k => `<div class="ring-row" data-ring="${k}">
          <div class="row__label" style="font-size:15.5px">${RINGS[k].name}</div>
          ${S.ring === k ? '<span style="color:var(--tint);font-size:18px">✓</span>' : ''}
          <button class="ring-row__play" data-play="${k}"><svg viewBox="0 0 24 24"><path d="M7 4l13 8-13 8z"/></svg></button>
        </div>`).join('')}
      </div>
      <div class="settings-note">النغمات بتتولد في المتصفح نفسه (WebAudio)، فمفيش أي ملف صوت بيتحمّل.</div>`);

    p.querySelector('#sVol').addEventListener('input', e => {
      S.volume = (+e.target.value) / 100; OSx.syncControlCenter();
    });
    p.querySelector('#sVol').addEventListener('change', () => { if(S.sounds) tone(880, 0.12); });
    p.querySelector('#sKey').addEventListener('click', e => {
      S.keyClick = !S.keyClick; e.currentTarget.classList.toggle('is-on', S.keyClick); OSx.saveState();
      if(S.keyClick) tone(1400, 0.05, 'square');
    });
    p.querySelectorAll('[data-play]').forEach(b => b.addEventListener('click', e => {
      e.stopPropagation(); playRing(b.dataset.play);
    }));
    p.querySelectorAll('[data-ring]').forEach(r => r.addEventListener('click', () => {
      S.ring = r.dataset.ring; OSx.saveState(); playRing(S.ring);
      p.querySelectorAll('[data-ring] > span').forEach(x => x.remove());
      r.insertAdjacentHTML('afterbegin','<span style="color:var(--tint);font-size:18px">✓</span>');
    }));
  }

  function paneNotif(){
    const rows = [['store','Nova Store'],['camera','الكاميرا'],['photos','Photos'],['timer','المؤقت'],['settings','الإعدادات'],['system','النظام']];
    const p = pushPage(root, 'الإشعارات', `
      <div class="list" style="margin-top:12px">
        ${rows.map(([k, label]) => `<div class="row"><div class="row__label">${label}</div>
          <div class="switch ${S.notif[k] !== false ? 'is-on' : ''}" data-napp="${k}"></div></div>`).join('')}
      </div>
      <div class="list" style="margin-top:18px">
        <div class="row row--tap" id="nClear"><div class="row__label" style="color:#ff3b30">امسح كل الإشعارات</div></div>
      </div>
      <div class="settings-note">الإشعارات اللي بتوصلك بتظهر فوق كبانر، وبتتخزن في مركز الإشعارات، وبتظهر على شاشة القفل.</div>`);
    p.querySelectorAll('[data-napp]').forEach(el2 => el2.addEventListener('click', () => {
      const k = el2.dataset.napp;
      S.notif[k] = S.notif[k] === false;
      el2.classList.toggle('is-on', S.notif[k] !== false);
      OSx.saveState();
    }));
    p.querySelector('#nClear').addEventListener('click', () => { OSx.clearNotifs(); });
  }

  function paneStorage(){
    const usage = OSx.storageUsage();
    const total = Math.max(1, usage.total);
    const rows = usage.parts.map(p2 => `<div class="row"><div class="row__ico" style="--g1:${p2.color}"></div>
      <div class="row__label">${p2.label}</div><div class="row__val">${OSx.fmtBytes(p2.bytes)}</div></div>`).join('');
    const p = pushPage(root, 'التخزين', `
      <div class="listhead">المستخدم</div>
      <div style="font-size:26px;font-weight:600;padding:0 18px 4px">${OSx.fmtBytes(usage.total)}</div>
      <div class="storage-bar">${usage.parts.map(p2 => `<i style="width:${Math.max(1, p2.bytes/total*100)}%;background:${p2.color}"></i>`).join('')}</div>
      <div class="legend">${usage.parts.map(p2 => `<span><i style="background:${p2.color}"></i>${p2.label}</span>`).join('')}</div>
      <div class="list">${rows}</div>
      <div class="list" style="margin-top:18px">
        <div class="row row--tap" id="stClear"><div class="row__label" style="color:#ff3b30">امسح الصور الملتقطة (${OSx.photos().length})</div></div>
      </div>
      <div class="settings-note">الأرقام دي مقروءة من تخزين المتصفح على جهازك، مش تقديرات.</div>`);
    p.querySelector('#stClear').addEventListener('click', () => {
      OSx.clearPhotos(); p.remove(); paneStorage();
    });
  }

  function paneAbout(){
    const p = pushPage(root, 'عن NOVA', `
      <div class="list" style="margin-top:12px">
        <div class="row"><div class="row__label">الاسم</div><div class="row__val">NOVA</div></div>
        <div class="row"><div class="row__label">الإصدار</div><div class="row__val">2.0</div></div>
        <div class="row"><div class="row__label">البناء</div><div class="row__val">2026.12</div></div>
        <div class="row"><div class="row__label">النوع</div><div class="row__val">نظام في المتصفح</div></div>
        <div class="row"><div class="row__label">صاحب الجهاز</div><div class="row__val">يوسف</div></div>
        <div class="row"><div class="row__label">التخزين</div><div class="row__val">${OSx.fmtBytes(OSx.storageUsage().total)}</div></div>
        <div class="row row--tap" id="abRepo"><div class="row__label">صفحة المشروع</div><div class="row__val">GitHub</div>
          <svg class="row__chev" viewBox="0 0 8 13"><path d="M1.4 1l5 5.5-5 5.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg></div>
      </div>
      <div class="settings-note" style="padding-top:16px">NOVA نظام تلفون شغّال جوه تاب المتصفح: شاشة قفل، صفحات هوم، مركز إشعارات، Control Center، وكاميرا حقيقية. التطبيقات اللي فيها بتشتغل فعلًا على الجهاز.</div>
      <div style="font-size:12.5px;line-height:1.7;color:var(--ink2);padding:6px 30px 26px">الحاجات اللي المتصفح بيمنعها مكتوبة صريحة في مكانها، زي اسم الواي فاي الحقيقي وبطارية الجهاز.</div>`);
    p.querySelector('#abRepo').addEventListener('click', () => {
      OSx.openExternal({name:'GitHub', g1:'#3a3a3c', g2:'#0c0c0d', icon:'github', site:'GitHub'},
        {url:'https://github.com/youssefzyada/iosos', label:'GitHub'});
    });
  }

  function paneReset(){
    const p = pushPage(root, 'إعادة ضبط', `
      <div class="settings-note" style="padding-top:18px">ده بيمسح كل حاجة حفظتها: الملاحظات، التذكيرات، الصور اللي صورتها، الإعدادات، التطبيقات اللي نزّلتها، والإشعارات. مفيش رجوع بعد المسح.</div>
      <div class="list">
        <div class="row row--tap" id="rsAll"><div class="row__label" style="color:#ff3b30">امسح كل حاجة</div></div>
      </div>`);
    p.querySelector('#rsAll').addEventListener('click', () => {
      OSx.resetAll();
      p.remove(); render();
      OSx.notify({appId:'settings', app:'NOVA', title:'اتمسح', body:'كل بيانات NOVA رجعت زي الأول'});
    });
  }

};

/* ---------- Photos (gradients + real camera shots) ---------- */
IMPL.photos = function(host){
  const shots = window.OS.photos() || [];

  function renderGrid(){
    const cells = shots.map((src, i) => `<div class="photos__cell" data-shot="${i}"><img src="${src}" alt=""></div>`).join('')
      + PHOTO_SETS.map((p, i) => `<div class="photos__cell" data-grad="${i}">${photoLayers(p, i)}</div>`).join('');
    host.innerHTML = `<div class="app">
      ${navBar('Photos', {right: shots.length ? shots.length + ' صورة' : ''})}
      <div class="app__body">
        <div class="listhead" style="padding-top:10px">${shots.length ? 'صورك' : 'ألبوم'}</div>
        <div class="photos__grid">${cells}</div>
        ${!shots.length ? `<div class="settings-note" style="text-align:center;padding-top:18px">الصور اللي بتصورها بالكاميرا بتظهر هنا الأول.</div>` : ''}
      </div></div>`;
    host.querySelectorAll('[data-shot]').forEach(c => c.addEventListener('click', () => openViewer('shot', +c.dataset.shot)));
    host.querySelectorAll('[data-grad]').forEach(c => c.addEventListener('click', () => openViewer('grad', +c.dataset.grad)));
  }

  function openViewer(kind, start){
    const total = kind === 'shot' ? shots.length : PHOTO_SETS.length;
    let i = start;
    const view = el(`<div class="photo-view">
      <div class="photo-view__stage"><div class="photo-view__slide"><div class="photo-view__img" id="pvImg"></div></div></div>
      <div class="photo-view__bar">
        <button data-close="1">Close</button>
        <span class="photo-view__count" id="pvCount"></span>
        <button data-nav="1">Next</button>
      </div></div>`);
    host.appendChild(view);
    const paint = () => {
      const img = view.querySelector('#pvImg');
      img.classList.toggle('is-photo', kind === 'shot');
      img.innerHTML = kind === 'shot' ? `<img src="${shots[i]}" alt="">` : photoLayers(PHOTO_SETS[i], i);
      img.style.animation = 'none'; void img.offsetWidth; img.style.animation = 'fadeIn .25s ease both';
      view.querySelector('#pvCount').textContent = (i+1) + ' / ' + total;
    };
    paint();
    view.querySelector('[data-nav]').addEventListener('click', () => { i = (i+1) % total; paint(); });
    view.querySelector('[data-close]').addEventListener('click', () => { view.remove(); renderGrid(); });
    let sx = 0, dragging = false;
    const stage = view.querySelector('.photo-view__stage');
    stage.addEventListener('pointerdown', e => { dragging = true; sx = e.clientX; });
    stage.addEventListener('pointerup', e => {
      if(!dragging) return; dragging = false;
      const dx = e.clientX - sx;
      if(Math.abs(dx) > 45){ i = (i + (dx < 0 ? 1 : -1) + total) % total; paint(); }
    });
  }

  renderGrid();
};

/* ---------- Safari with real sites ---------- */
IMPL.safari = function(host){
  const favs = [
    ['Google','https://www.google.com/','#ffffff','#e9e9ee','google','#4285f4'],
    ['YouTube','https://www.youtube.com/','#ff2d55','#c1003a','youtube','#fff'],
    ['Wikipedia','https://ar.wikipedia.org/','#4a4a4d','#1c1c1e','wiki','#fff'],
    ['GitHub','https://github.com/','#3a3a3c','#0c0c0d','github','#fff'],
    ['WhatsApp','https://web.whatsapp.com/','#34c759','#12a83f','whatsapp','#fff'],
    ['Maps','https://maps.google.com/','#5ac8fa','#0a84ff','pin','#fff'],
    ['Gmail','https://mail.google.com/','#ff6a6a','#d93025','gmail','#fff'],
    ['X','https://x.com/','#2c2c2e','#000000','x','#fff']
  ];
  host.innerHTML = `<div class="app">
    ${navBar('Safari')}
    <div class="app__body">
      <div class="safari__bar"><svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7" fill="none" stroke="#000" stroke-width="2.2"/><path d="M16.4 16.4L21 21" stroke="#000" stroke-width="2.2" stroke-linecap="round"/></svg>افتح موقع</div>
      <div class="listhead" style="padding-top:6px">مفضلة</div>
      <div class="safari__favs">${favs.map((f, i) => `<div class="safari__fav" data-fav="${i}">
        <div style="--g1:${f[2]};--g2:${f[3]};color:${f[5]}">${iconMarkup({icon:f[4]})}</div>${f[0]}</div>`).join('')}</div>
      <div class="settings-note" style="padding-top:22px">المفضلة دي مواقع حقيقية. أي واحدة بتفتح في تاب جديد في المتصفح، وتسجيل الدخول بيحصل هناك بأمان.</div>
    </div></div>`;
  host.querySelectorAll('[data-fav]').forEach(el2 => el2.addEventListener('click', () => {
    const f = favs[+el2.dataset.fav];
    window.OS.openExternal({name:f[0], g1:f[2], g2:f[3], icon:f[4], glyph:f[5], site:f[0]}, {url:f[1], label:f[0]});
  }));
};

/* ---------- honest placeholder ---------- */
IMPL.blank = function(host, app){
  host.innerHTML = `<div class="app">${navBar(app.name)}
    <div class="blank">
      <div class="blank__ico" style="--g1:${app.g1};--g2:${app.g2}">${iconMarkup(app)}</div>
      <h2>${app.name}</h2>
      <p>التطبيق ده لسه شاشة تعريف بس. الشغالين بجد: الإعدادات، الكاميرا، Nova Store، Photos، Notes، Music، Calculator، المؤقت، محوّل، Calendar، Reminders، Clock، Paint، النرد، Safari، Messages، Phone.</p>
    </div></div>`;
};
