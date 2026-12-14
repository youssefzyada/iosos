/* NOVA 4 - depth pack: real terminal, real filesystem, smarter search, richer widgets, lock security */
(function(){
'use strict';
const OS = window.OS, NOVA = window.NOVA, esc = window.escapeHTML, el = window.el;
if(!OS || !NOVA || !NOVA.IMPL) return;
const $ = id => document.getElementById(id);
const IMPL = NOVA.IMPL;
const q = new URLSearchParams(location.search);
const V4 = window.V4 = {version:'4.0'};

/* ============ v4 settings ============ */
const SK = 'nova.v4.settings';
const SDEF = {clock24:false, pass:'', dnd:false, lowPower:false, welcome:false, termPlaced:false};
let V = SDEF;
try{ V = Object.assign({}, SDEF, JSON.parse(localStorage.getItem(SK) || '{}') || {}); }catch(e){ V = Object.assign({}, SDEF); }
const saveV = () => { try{ localStorage.setItem(SK, JSON.stringify(V)); }catch(e){} };
V4.settings = V; V4.saveSettings = saveV;
if(q.get('v4pass')) V.pass = q.get('v4pass');

/* ============ helpers ============ */
const pad2 = n => (n < 10 ? '0' : '') + n;
const fmtT = d => (V.clock24 ? pad2(d.getHours()) : ((d.getHours() % 12) || 12)) + ':' + pad2(d.getMinutes());
const fmtBytes = b => b < 1024 ? b + ' B' : (b < 1048576 ? (b / 1024).toFixed(1) + ' KB' : (b / 1048576).toFixed(2) + ' MB');
function storageBytes(){
  let n = 0;
  try{ for(let i = 0; i < localStorage.length; i++){ const k = localStorage.key(i); n += k.length + String(localStorage.getItem(k) || '').length; } }catch(e){}
  return n;
}
const QUOTA = 5 * 1048576;

/* ============ virtual filesystem (shared by Terminal + Files) ============ */
const FSK = 'nova.fs.v4';
const FS_SEED = {
  '/': {t:'d', m:Date.now()},
  '/Documents': {t:'d', m:Date.now()},
  '/Documents/readme.txt': {t:'f', m:Date.now(), c:'NOVA 4.0\n\nده نظام تشغيل كامل شغال جوه تاب المتصفح.\nكل ملف هنا حقيقي: تكتبه من Terminal وتلاقيه في Files.\n\nجرّب:\n  echo "hello" > /Documents/hi.txt\n  ls /Documents\n  cat /Documents/hi.txt\n'},
  '/Documents/ideas.txt': {t:'f', m:Date.now() - 864e5, c:'أفكار NOVA\n- Terminal بيحكم النظام\n- Files بملفات حقيقية\n- بحث بيلاقي المحتوى مش الأسماء بس\n'},
  '/Downloads': {t:'d', m:Date.now()},
  '/Pictures': {t:'d', m:Date.now()},
  '/System': {t:'d', m:Date.now()},
  '/System/version.txt': {t:'f', m:Date.now(), c:'NOVA 4.0 (build 4.0.1)\nkernel: nova-web 4.0\nshell: nsh 4.0\n'}
};
let FS = null;
function fsLoad(){
  if(FS) return FS;
  try{ const raw = localStorage.getItem(FSK); FS = raw ? JSON.parse(raw) : null; }catch(e){ FS = null; }
  if(!FS || typeof FS !== 'object' || !FS['/'] || FS['/'].t !== 'd') FS = JSON.parse(JSON.stringify(FS_SEED));
  return FS;
}
function fsSave(){ try{ localStorage.setItem(FSK, JSON.stringify(FS)); }catch(e){} }
function fsBytes(){ try{ return JSON.stringify(fsLoad()).length; }catch(e){ return 0; } }
function pnorm(p){
  const abs = p.charAt(0) === '/';
  const segs = (abs ? p : p).split('/');
  const out = [];
  segs.forEach(s => {
    if(!s || s === '.') return;
    if(s === '..'){ out.pop(); return; }
    out.push(s);
  });
  return '/' + out.join('/');
}
function presolve(p, cwd){
  if(!p) return cwd;
  if(p.charAt(0) === '/') return pnorm(p);
  return pnorm((cwd === '/' ? '' : cwd) + '/' + p);
}
function pbase(p){ const s = p.split('/').filter(Boolean); return s.length ? s[s.length - 1] : '/'; }
function pdir(p){ const s = p.split('/').filter(Boolean); s.pop(); return '/' + s.join('/'); }
function fsExists(p){ return !!fsLoad()[p]; }
function fsIsDir(p){ const n = fsLoad()[p]; return !!n && n.t === 'd'; }
function fsList(dir){
  const fs = fsLoad(), pre = dir === '/' ? '/' : dir + '/';
  const out = [];
  Object.keys(fs).forEach(k => {
    if(k === dir || k.indexOf(pre) !== 0) return;
    const rest = k.slice(pre.length);
    if(!rest || rest.indexOf('/') > -1) return;
    out.push({path:k, name:rest, t:fs[k].t, m:fs[k].m || 0, size:fs[k].t === 'f' ? String(fs[k].c || '').length : 0});
  });
  out.sort((a, b) => (a.t === b.t ? a.name.localeCompare(b.name) : (a.t === 'd' ? -1 : 1)));
  return out;
}
function fsWrite(p, c){
  const fs = fsLoad();
  if(fs[p] && fs[p].t === 'd') return 'مجلد مش ملف';
  const d = pdir(p);
  if(!fs[d]) fsMkdir(d);
  fs[p] = {t:'f', c:String(c), m:Date.now()};
  fsSave(); return '';
}
function fsMkdir(p){
  const fs = fsLoad();
  if(fs[p]) return fs[p].t === 'd' ? '' : 'الاسم مستخدم لملف';
  const parent = pdir(p);
  if(p !== '/' && !fs[parent]) fsMkdir(parent);
  fs[p] = {t:'d', m:Date.now()};
  fsSave(); return '';
}
function fsRm(p){
  const fs = fsLoad();
  if(!fs[p]) return 'مش موجود';
  Object.keys(fs).forEach(k => { if(k === p || k.indexOf(p + '/') === 0) delete fs[k]; });
  fsSave(); return '';
}
function fsMv(a, b){
  const fs = fsLoad();
  if(!fs[a]) return 'مش موجود';
  if(fs[b]) return 'الاسم موجود بالفعل';
  const moving = Object.keys(fs).filter(k => k === a || k.indexOf(a + '/') === 0);
  moving.forEach(k => { fs[b + k.slice(a.length)] = fs[k]; delete fs[k]; });
  fsSave(); return '';
}

/* ============ app registry: Terminal ============ */
const TERM_APP = {id:'terminal', name:'Terminal', ar:'الطرفية', g1:'#3a3d46', g2:'#101116', icon:'terminal', dark:true};
if(!window.appById('terminal')){
  NOVA.ICON.terminal = () => '<rect x="2.2" y="3.6" width="19.6" height="16.8" rx="3.4" fill="#0f1014"/>' +
    '<path d="M2.2 7.2a3.4 3.4 0 013.4-3.4h13.8a3.4 3.4 0 013.4 3.4v.7H2.2z" fill="#2c2f38"/>' +
    '<circle cx="5.4" cy="5.6" r="1" fill="#ff5f57"/><circle cx="8.6" cy="5.6" r="1" fill="#febc2e"/><circle cx="11.8" cy="5.6" r="1" fill="#28c840"/>' +
    '<path d="M5.6 11.4l3.1 2.6-3.1 2.6" fill="none" stroke="#6ee7a8" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/>' +
    '<path d="M11.4 16.6h6" stroke="#8ec5ff" stroke-width="1.7" stroke-linecap="round"/>';
  NOVA.ALL_APPS.push(TERM_APP);
  NOVA.APPS.push(TERM_APP);
}

/* place Terminal on the second home page once */
function placeTerminal(){
  const HOME = OS.home;
  if(!HOME || !Array.isArray(HOME.pages)) return;
  const flat = HOME.pages.flat();
  if(flat.indexOf('terminal') < 0){
    if(HOME.pages.length > 1 && HOME.pages[1].length < 12) HOME.pages[1].push('terminal');
    else HOME.pages.push(['terminal']);
    try{ OS.lsSet('nova.home.v3', HOME); }catch(e){}
  }
  if(!V.termPlaced){ V.termPlaced = true; saveV(); }
  if(OS.renderHome) OS.renderHome();
}

/* ============ Terminal ============ */
const TC = {cwd:'/', hist:[], hi:-1};
function termApps(){ return NOVA.ALL_APPS.filter(a => !a.store || OS.installed(a.id)); }
function evalMath(src){
  const s = String(src).replace(/[×x]/g, '*').replace(/÷/g, '/').replace(/,/g, '');
  if(!/[+\-*/^%]/.test(s)) return null;
  if(!/^[\d\s+\-*/().%^]+$/.test(s)) return null;
  try{
    const r = Function('"use strict";return (' + s.replace(/\^/g, '**') + ')')();
    if(typeof r !== 'number' || !isFinite(r)) return null;
    return Math.round(r * 1e10) / 1e10;
  }catch(e){ return null; }
}
function termExec(raw){
  const out = [], p = (t, c) => out.push([c || '', t]);
  const line = String(raw || '').trim();
  if(!line) return out;
  const toks = line.match(/(?:"[^"]*"|'[^']*'|\S+)/g) || [];
  const cmd = (toks.shift() || '').toLowerCase();
  const args = toks.map(t => t.replace(/^["']|["']$/g, ''));
  const flag = k => args.indexOf(k) > -1;
  const rest = () => args.filter(a => a.charAt(0) !== '-').join(' ');
  switch(cmd){
    case 'help': case '?':
      p('NOVA shell (nsh 4.0) - أوامر متاحة:', 'key');
      p('  ls [path]           اطبع محتويات مجلد');
      p('  cd <path>           غيّر المجلد الحالي');
      p('  pwd                 المسار الحالي');
      p('  cat <file>          اقرأ ملف');
      p('  echo <text> [> file] اكتب نص أو ملف');
      p('  mkdir <dir>         اعمل مجلد');
      p('  touch <file>        اعمل ملف فاضي');
      p('  rm <path>           امسح ملف أو مجلد');
      p('  mv <a> <b>          انقل أو غيّر الاسم');
      p('  cp <a> <b>          انسخ ملف');
      p('  open <app>          افتح تطبيق');
      p('  apps                كل التطبيقات');
      p('  theme dark|light    غيّر المظهر');
      p('  wp <1-7>            غيّر الخلفية');
      p('  notify <text>       ابعت إشعار');
      p('  calc <expr>         احسب أي حاجة');
      p('  battery             حالة البطارية');
      p('  weather             الطقس الحالي');
      p('  net                 الشبكة');
      p('  sysinfo             معلومات النظام');
      p('  neofetch            شعار NOVA');
      p('  passcode <4 أرقام>|off  قفل الجهاز');
      p('  history             الأوامر السابقة');
      p('  clear               نظّف الشاشة');
      break;
    case 'ls': {
      const target = presolve(rest(), TC.cwd);
      if(!fsExists(target)){ p('ls: ' + target + ': مش موجود', 'err'); break; }
      if(!fsIsDir(target)){ p(pbase(target)); break; }
      const items = fsList(target);
      if(!items.length){ p('(فاضي)', 'dim'); break; }
      if(flag('-l')){
        items.forEach(i => p((i.t === 'd' ? 'drwxr-xr-x' : '-rw-r--r--') + '  ' + String(i.size).padStart(5) + '  ' + i.name + (i.t === 'd' ? '/' : ''), i.t === 'd' ? 'key' : ''));
      } else {
        p(items.map(i => i.t === 'd' ? i.name + '/' : i.name).join('   '));
      }
      break;
    }
    case 'cd': {
      const target = presolve(rest() || '/', TC.cwd);
      if(!fsIsDir(target)){ p('cd: ' + target + ': مجلد مش موجود', 'err'); break; }
      TC.cwd = target; break;
    }
    case 'pwd': p(TC.cwd); break;
    case 'cat': {
      const target = presolve(rest(), TC.cwd);
      const n = fsLoad()[target];
      if(!n){ p('cat: ' + target + ': مش موجود', 'err'); break; }
      if(n.t === 'd'){ p('cat: ' + target + ': ده مجلد', 'err'); break; }
      p(String(n.c || '')); break;
    }
    case 'echo': {
      const gt = line.indexOf('>');
      if(gt > -1){
        const body = line.slice(line.indexOf('echo') + 4, gt).trim().replace(/^["']|["']$/g, '');
        const target = presolve(line.slice(gt + 1).trim(), TC.cwd);
        const err = fsWrite(target, body);
        if(err) p('echo: ' + err, 'err'); else p('wrote ' + target, 'ok');
      } else {
        p(rest());
      }
      break;
    }
    case 'touch': { const t = presolve(rest(), TC.cwd); if(!fsExists(t)) fsWrite(t, ''); p('created ' + t, 'ok'); break; }
    case 'mkdir': { const t = presolve(rest(), TC.cwd); const e = fsMkdir(t); p(e ? 'mkdir: ' + e : 'created ' + t, e ? 'err' : 'ok'); break; }
    case 'rm': {
      const t = presolve(rest(), TC.cwd);
      if(t === '/'){ p('rm: مستحيل تمسح الجذر', 'err'); break; }
      const e = fsRm(t); p(e ? 'rm: ' + e : 'removed ' + t, e ? 'err' : 'ok'); break;
    }
    case 'mv': {
      const a = presolve(args[0] || '', TC.cwd), b = presolve(args[1] || '', TC.cwd);
      const e = fsMv(a, b); p(e ? 'mv: ' + e : 'تم', e ? 'err' : 'ok'); break;
    }
    case 'cp': {
      const a = presolve(args[0] || '', TC.cwd), b = presolve(args[1] || '', TC.cwd);
      const n = fsLoad()[a];
      if(!n || n.t !== 'f'){ p('cp: ملف مش موجود', 'err'); break; }
      const e = fsWrite(b, n.c); p(e ? 'cp: ' + e : 'copied', e ? 'err' : 'ok'); break;
    }
    case 'open': {
      const id = (args[0] || '').toLowerCase();
      const app = window.appById(id) || NOVA.ALL_APPS.find(a => (a.name || '').toLowerCase() === id || (a.ar || '') === args[0]);
      if(!app){ p('open: مفيش تطبيق بالاسم ده. جرّب apps', 'err'); break; }
      p('opening ' + app.name + '...', 'ok');
      setTimeout(() => OS.openApp(app.id, null), 380);
      break;
    }
    case 'apps':
      p(termApps().map(a => a.id).join('  '), 'key');
      p(termApps().length + ' تطبيق', 'dim');
      break;
    case 'theme': {
      const t = (args[0] || '').toLowerCase();
      if(t !== 'dark' && t !== 'light'){ p('theme: dark أو light', 'err'); break; }
      OS.state.dark = t === 'dark'; OS.applyState(); p('theme: ' + t, 'ok'); break;
    }
    case 'wp': {
      const n = parseInt(args[0], 10);
      if(!(n >= 1 && n <= 7)){ p('wp: رقم من 1 لـ 7', 'err'); break; }
      OS.state.wallpaper = String(n); OS.applyState(); p('wallpaper: ' + n, 'ok'); break;
    }
    case 'notify': {
      const msg = rest();
      if(!msg){ p('notify: اكتب نص الإشعار', 'err'); break; }
      OS.notify({appId:'terminal', app:'Terminal', title:'nsh', body:msg});
      p('notification sent', 'ok'); break;
    }
    case 'calc': {
      const v = evalMath(args.join(' '));
      if(v === null){ p('calc: مش قادر أحسب ده', 'err'); break; }
      p('= ' + v, 'ok'); break;
    }
    case 'battery': {
      const b = window.LIVE.batt;
      if(!b.supported){ p('battery API not available in this browser', 'warn'); break; }
      p('level ' + Math.round(b.level * 100) + '%' + (b.charging ? ' (charging)' : ' (on battery)')); break;
    }
    case 'weather': {
      const w = window.LIVE.wx;
      if(!w){ p('weather still loading, try again in a second', 'warn'); break; }
      p('Cairo  ' + w.temp + '°C  feels ' + w.feels + '°   H:' + w.hi + '°  L:' + w.lo + '°');
      p('humidity ' + w.humidity + '%  wind ' + w.wind + ' km/h  pressure ' + w.pressure + ' hPa', 'dim');
      break;
    }
    case 'net': {
      const n = window.LIVE.net;
      p('state: ' + (n.online ? 'online' : 'offline') + (n.type ? ' · ' + n.type : ''), n.online ? 'ok' : 'err');
      if(navigator.connection) p('effective: ' + (navigator.connection.effectiveType || '-') + ' · rtt ' + (navigator.connection.rtt || '-') + 'ms', 'dim');
      break;
    }
    case 'whoami': p('nova'); break;
    case 'date': { const d = OS.now(); p(d.toString()); break; }
    case 'uname': p(flag('-a') ? 'NOVA 4.0 nova-web arm64 iPhone Safari/' + (navigator.userAgent.match(/Version\/([\d.]+)/) || [,'?'])[1] : 'NOVA'); break;
    case 'uptime': {
      const s = Math.round(performance.now() / 1000);
      p('up ' + Math.floor(s / 60) + 'm ' + (s % 60) + 's, ' + (navigator.hardwareConcurrency || 4) + ' cores, load ' + (s % 7) / 10, 'dim');
      break;
    }
    case 'df': {
      const used = storageBytes();
      p('Filesystem     Size   Used   Avail   Use%');
      p('nova-storage   5.0M   ' + (used / 1024).toFixed(0) + 'K   ' + ((QUOTA - used) / 1024).toFixed(0) + 'K   ' + Math.round(used / QUOTA * 100) + '%');
      break;
    }
    case 'tree': {
      const walk = (dir, depth) => {
        fsList(dir).forEach(i => {
          p('  '.repeat(depth) + (i.t === 'd' ? '📁 ' : '📄 ') + i.name);
          if(i.t === 'd' && depth < 3) walk(i.path, depth + 1);
        });
      };
      p(TC.cwd, 'key'); walk(TC.cwd, 1);
      break;
    }
    case 'sysinfo': {
      const b = window.LIVE.batt, w = window.LIVE.wx;
      p('NOVA 4.0 · nsh 4.0', 'key');
      p('screen   ' + screen.width + '×' + screen.height + ' @' + (window.devicePixelRatio || 1) + 'x');
      p('viewport ' + innerWidth + '×' + innerHeight);
      p('lang     ' + (navigator.language || '-'));
      p('online   ' + (navigator.onLine ? 'yes' : 'no'));
      p('battery  ' + (b.supported ? Math.round(b.level * 100) + '%' : 'n/a'));
      p('storage  ' + fmtBytes(storageBytes()) + ' / 5 MB');
      p('files    ' + Object.keys(fsLoad()).length + ' nodes, ' + fmtBytes(fsBytes()));
      if(w) p('weather  ' + w.temp + '° ' + (w.hi + '/' + w.lo));
      break;
    }
    case 'neofetch': {
      p('        ▄▄▄▄▄▄        nova@iphone', 'key');
      p('     ▄█████████▄     -----------', 'key');
      p('   ▄████▀   ▀████▄   OS: NOVA 4.0', 'key');
      p('  ████▀  ▄▄▄  ▀████  Shell: nsh 4.0', 'key');
      p('  ███   █████   ███  Apps: ' + termApps().length, 'key');
      p('   ▀██▄  ▀▀▀  ▄██▀   Files: ' + Object.keys(fsLoad()).length, 'key');
      p('     ▀█████████▀     Uptime: ' + Math.round(performance.now() / 1000) + 's', 'key');
      p('        ▀▀▀▀▀▀        Theme: ' + (OS.state.dark ? 'dark' : 'light'), 'key');
      break;
    }
    case 'passcode': {
      const a = (args[0] || '').toLowerCase();
      if(a === 'off'){ V.pass = ''; saveV(); p('passcode cleared', 'ok'); break; }
      if(!/^\d{4}$/.test(a)){ p('passcode: 4 أرقام أو off', 'err'); break; }
      V.pass = a; saveV(); p('passcode set - it will be asked on next open', 'ok'); break;
    }
    case 'history':
      TC.hist.forEach((h, i) => p(String(i + 1).padStart(3) + '  ' + h, 'dim'));
      break;
    case 'sudo': p('nice try :) أنت أصلاً root هنا', 'warn'); break;
    case 'exit': p('مفيش خروج من NOVA', 'dim'); break;
    case 'clear': out.length = 0; out.push(['__clear__']); break;
    default:
      p('nsh: command not found: ' + cmd, 'err');
      p('اكتب help تشوف كل الأوامر', 'dim');
  }
  return out;
}

IMPL.terminal = function(host){
  TC.cwd = '/'; TC.hi = -1;
  host.innerHTML = '<div class="app term">' +
    '<div class="term__bar"><span class="term__dots"><i></i><i></i><i></i></span>' +
    '<span class="term__title">nova@iphone: ' + esc(TC.cwd) + '</span>' +
    '<button data-t="clear">مسح</button></div>' +
    '<div class="term__out" id="termOut"></div>' +
    '<div class="term__keys">' +
      ['help','ls','ls /Documents','cat readme.txt','neofetch','sysinfo','weather','battery','clear'].map(c => '<button data-cmd="' + c + '">' + c + '</button>').join('') +
    '</div>' +
    '<div class="term__line"><span id="termPs">$</span>' +
    '<input id="termIn" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" placeholder="اكتب أمر..."></div>' +
    '</div>';
  const out = host.querySelector('#termOut');
  const inp = host.querySelector('#termIn');
  const title = host.querySelector('.term__title');
  const psEl = host.querySelector('.term__line span');
  const print = rows => {
    let clear = false;
    rows.forEach(r => {
      const cls = r[0], text = r[1] === undefined ? '' : r[1];
      if(cls === '__clear__'){ clear = true; return; }
      const d = document.createElement('div');
      d.className = 'term__ln' + (cls ? ' term__ln--' + cls : '');
      d.textContent = text;
      out.appendChild(d);
    });
    if(clear) out.innerHTML = '';
    out.scrollTop = out.scrollHeight;
  };
  const syncPrompt = () => {
    const short = TC.cwd === '/' ? '~' : TC.cwd;
    psEl.textContent = short + ' $';
    if(title) title.textContent = 'nova@iphone: ' + short;
  };
  const run = src => {
    const cmd = String(src || '').trim();
    const head = document.createElement('div');
    head.className = 'term__ln term__ln--cmd';
    head.innerHTML = '<span class="term__ps">nova@iphone <i>' + esc(TC.cwd === '/' ? '~' : TC.cwd) + '</i> $</span> ' + esc(cmd);
    out.appendChild(head);
    if(cmd){ TC.hist.push(cmd); TC.hi = TC.hist.length; }
    print(termExec(cmd));
    syncPrompt();
  };
  const welcome = () => {
    print([['key','NOVA shell - nsh 4.0'], ['dim','اكتب help تشوف الأوامر. كل حاجة هنا حقيقية: الملفات بتتحفظ في الجهاز.'], ['','']]);
  };
  welcome();
  inp.addEventListener('keydown', e => {
    if(e.key === 'Enter'){ e.preventDefault(); const v = inp.value; inp.value = ''; run(v); }
    else if(e.key === 'ArrowUp'){ e.preventDefault(); if(TC.hi > 0){ TC.hi--; inp.value = TC.hist[TC.hi] || ''; } }
    else if(e.key === 'ArrowDown'){ e.preventDefault(); if(TC.hi < TC.hist.length - 1){ TC.hi++; inp.value = TC.hist[TC.hi] || ''; } else { TC.hi = TC.hist.length; inp.value = ''; } }
  });
  host.querySelectorAll('[data-cmd]').forEach(b => b.addEventListener('click', () => {
    const c = b.dataset.cmd;
    if(c === 'clear'){ out.innerHTML = ''; welcome(); return; }
    run(c);
  }));
  host.querySelector('[data-t="clear"]').addEventListener('click', () => { out.innerHTML = ''; welcome(); });
  const focusIn = () => {
    try{ inp.focus({preventScroll:true}); }catch(e){ try{ inp.focus(); }catch(e2){} }
    const av = document.getElementById('appInner');
    if(av) av.scrollTop = 0;
    window.scrollTo(0, 0);
  };
  host.querySelector('.term__out').addEventListener('click', focusIn);
  setTimeout(focusIn, 380);
};

/* ============ Files v4 (real filesystem) ============ */
const FICON = {
  dir: '<svg viewBox="0 0 24 24"><path d="M2.4 7.2a2.4 2.4 0 012.4-2.4h3.8l2.1 2.5h8.5a2.4 2.4 0 012.4 2.4v8.7a2.4 2.4 0 01-2.4 2.4H4.8a2.4 2.4 0 01-2.4-2.4z"/></svg>',
  file: '<svg viewBox="0 0 24 24"><path d="M6 2.6h7.6L19 8v13.4a1.6 1.6 0 01-1.6 1.6H6a1.6 1.6 0 01-1.6-1.6V4.2A1.6 1.6 0 016 2.6z"/><path d="M13.4 2.8v5.4h5.2" fill="none" stroke="rgba(0,0,0,.35)" stroke-width="1.1"/></svg>'
};
function promptSheet(title, value, onOk, hint){
  OS.sheet('<div class="v4-sheet"><h3>' + esc(title) + '</h3>' +
    '<p>' + esc(hint || '') + '</p>' +
    '<div class="list" style="margin:0 0 6px"><div class="row" style="padding:6px 12px">' +
    '<input id="v4Name" style="flex:1;border:0;background:none;outline:0;font-size:16px;color:var(--ink)" value="' + esc(value || '') + '" autocapitalize="off" autocorrect="off" spellcheck="false"></div></div>' +
    '<button class="v4-done" id="v4Ok">تم</button>' +
    '<button class="v4-done" style="background:var(--fill);color:var(--ink);margin-top:8px" data-close="1">إلغاء</button></div>');
  const inp = $('v4Name');
  if(inp) setTimeout(() => { try{ inp.focus(); inp.select(); }catch(e){} }, 160);
  const ok = $('v4Ok');
  if(ok) ok.addEventListener('click', () => { const v = (inp.value || '').trim(); OS.closeSheet(); if(v) onOk(v); });
}
IMPL.files = function(host){
  let cwd = '/';
  const render = () => {
    const items = fsList(cwd);
    const used = storageBytes();
    const pct = Math.min(100, Math.round(used / QUOTA * 100));
    const crumbs = ['/'].concat(cwd.split('/').filter(Boolean)).map((seg, i, all) => {
      const path = i === 0 ? '/' : '/' + all.slice(1, i + 1).join('/');
      return (i ? '<i>›</i>' : '') + '<button data-go="' + path + '">' + (i === 0 ? 'On My Phone' : esc(seg)) + '</button>';
    }).join('');
    const rows = items.map(i => '<div class="row row--tap" data-path="' + esc(i.path) + '" data-t="' + i.t + '">' +
      '<div class="fl__ico' + (i.t === 'd' ? ' fl__ico--dir' : '') + '">' + (i.t === 'd' ? FICON.dir : FICON.file) + '</div>' +
      '<div class="row__label">' + esc(i.name) + '</div>' +
      '<div class="fl__meta">' + (i.t === 'd' ? (fsList(i.path).length + ' عنصر') : fmtBytes(i.size)) + '</div>' +
      (i.t === 'd' ? '<svg class="row__chev" viewBox="0 0 8 13"><path d="M1.4 1l5 5.5-5 5.5"/></svg>' : '') + '</div>').join('');
    host.innerHTML = '<div class="app">' + NOVA.navBar('Files', {big:true, right:'<span class="fl__plus">+</span>'}) +
      '<div class="app__body" style="background:var(--bg2)">' +
      '<div class="fl__crumbs">' + crumbs + '</div>' +
      '<div class="fl__store"><b><span>التخزين</span><em>' + fmtBytes(used) + ' / 5 MB</em></b>' +
      '<div class="fl__bar"><i style="width:' + Math.max(2, pct) + '%"></i></div></div>' +
      '<div class="listhead">' + (cwd === '/' ? 'المجلدات' : esc(pbase(cwd))) + '</div>' +
      (items.length ? '<div class="list">' + rows + '</div>' : '<div class="fl__empty">المجلد فاضي.<br>من + فوق تعمل ملف أو مجلد، أو من Terminal بأمر mkdir.</div>') +
      '<div class="listhead">SYSTEM</div><div class="list"><div class="row">' +
      '<div class="fl__ico">' + FICON.file + '</div><div class="row__label">ملفات ومجلدات النظام</div><div class="fl__meta">' + Object.keys(fsLoad()).length + '</div></div></div>' +
      '</div></div>';
    host.querySelectorAll('[data-go]').forEach(b => b.addEventListener('click', () => { cwd = b.dataset.go; render(); }));
    host.querySelectorAll('[data-path]').forEach(r => r.addEventListener('click', () => {
      const p = r.dataset.path;
      if(r.dataset.t === 'd'){ cwd = p; render(); } else openFile(p);
    }));
    host.querySelector('.fl__plus').addEventListener('click', () => {
      OS.sheet('<div class="v4-sheet"><h3>جديد</h3><p>في ' + esc(cwd) + '</p>' +
        '<div class="list" style="margin:0">' +
        '<div class="row row--tap" data-new="dir"><div class="fl__ico fl__ico--dir">' + FICON.dir + '</div><div class="row__label">مجلد جديد</div></div>' +
        '<div class="row row--tap" data-new="file"><div class="fl__ico">' + FICON.file + '</div><div class="row__label">ملف نصي جديد</div></div>' +
        '</div><button class="v4-done" style="background:var(--fill);color:var(--ink);margin-top:12px" data-close="1">إلغاء</button></div>');
      $('sheet').querySelectorAll('[data-new]').forEach(b => b.addEventListener('click', () => {
        const kind = b.dataset.new;
        promptSheet(kind === 'dir' ? 'اسم المجلد' : 'اسم الملف', kind === 'dir' ? 'مجلد جديد' : 'ملف.txt', name => {
          const target = presolve(name, cwd);
          if(fsExists(target)){ OS.toast('الاسم مستخدم بالفعل'); return; }
          if(kind === 'dir') fsMkdir(target); else fsWrite(target, '');
          OS.toast(kind === 'dir' ? 'اتعمل المجلد' : 'اتعمل الملف');
          render();
        });
      }));
    });
  };
  const openFile = p => {
    const node = fsLoad()[p];
    if(!node) return;
    const body = String(node.c || '');
    OS.sheet('<div class="v4-sheet"><h3>' + esc(pbase(p)) + '</h3>' +
      '<p>' + fmtBytes(body.length) + ' · ' + esc(new Date(node.m || Date.now()).toLocaleString()) + '</p>' +
      '<div class="fl__doc" style="margin:0">' + (esc(body) || '<span style="opacity:.5">ملف فاضي</span>') + '</div>' +
      '<div class="fl__acts" style="padding:12px 0 0">' +
      '<button data-f="rename">غيّر الاسم</button><button data-f="del" class="is-danger">امسح</button></div>' +
      '<button class="v4-done" data-close="1">تم</button></div>');
    const sh = $('sheet');
    sh.querySelector('[data-f="rename"]').addEventListener('click', () => {
      promptSheet('الاسم الجديد', pbase(p), name => {
        const err = fsMv(p, presolve(name, pdir(p)));
        OS.toast(err || 'اتغيّر');
        render();
      });
    });
    sh.querySelector('[data-f="del"]').addEventListener('click', () => {
      fsRm(p); OS.closeSheet(); OS.toast('اتمسح'); render();
    });
  };
  render();
};

/* ============ Spotlight 4: apps + notes + files + reminders + math ============ */
const WX_TXT = {0:'صافي',1:'صافي غالباً',2:'غيوم متفرقة',3:'غائم',45:'شبورة',48:'شبورة متجمدة',51:'رذاذ خفيف',53:'رذاذ',55:'رذاذ كثيف',
  61:'مطر خفيف',63:'مطر',65:'مطر غزير',71:'تلج خفيف',73:'تلج',75:'تلج غزير',80:'زخات مطر',81:'زخات',82:'زخات قوية',
  95:'رعد',96:'رعد ومطر',99:'رعد قوي'};
const wxText = c => WX_TXT[c] || 'طقس';
const wxGlyph = c => (c === 0 || c === 1) ? '☀️' : (c === 2 ? '⛅' : (c === 3 ? '☁️' : (c >= 45 && c < 50 ? '🌫️' : (c >= 51 && c < 70 ? '🌧️' : (c >= 71 && c < 80 ? '🌨️' : (c >= 80 ? '⛈️' : '☁️'))))));

function v4Results(term){
  const t = String(term || '').trim().toLowerCase();
  const groups = [];
  const math = t ? evalMath(t) : null;
  if(math !== null) groups.push({math:math});
  const apps = NOVA.ALL_APPS.filter(a => (!a.store || OS.installed(a.id)) &&
    (!t || (a.name || '').toLowerCase().indexOf(t) > -1 || (a.ar || '').indexOf(t) > -1 || a.id.indexOf(t) > -1));
  if(apps.length) groups.push({head:'تطبيقات', items:apps.slice(0, t ? 8 : 6).map(a => ({
    ico:a, title:a.name, sub:(a.web ? 'موقع' : 'تطبيق'), tag:'فتح', run:() => OS.openApp(a.id, null)}))});
  if(t){
    let notes = [];
    try{ notes = JSON.parse(localStorage.getItem('ios.notes.v1') || '[]') || []; }catch(e){}
    const nm = notes.filter(n => String(n.text || '').toLowerCase().indexOf(t) > -1).slice(0, 3);
    if(nm.length) groups.push({head:'ملاحظات', items:nm.map(n => ({
      ico:{g1:'#ffe27a', g2:'#ffb300', icon:'notes'}, title:String(n.text || '').split('\n')[0].slice(0, 44),
      sub:String(n.text || '').split('\n').slice(1).join(' ').slice(0, 46) || 'ملاحظة', tag:'فتح',
      run:() => OS.openApp('notes', null)}))});
    let rem = [];
    try{ rem = JSON.parse(localStorage.getItem('ios.reminders.v1') || '[]') || []; }catch(e){}
    const rm = rem.filter(r => String(r.text || '').toLowerCase().indexOf(t) > -1).slice(0, 2);
    if(rm.length) groups.push({head:'تذكيرات', items:rm.map(r => ({
      ico:{g1:'#ffffff', g2:'#e9e9ef', icon:'reminders'}, title:String(r.text || '').slice(0, 46),
      sub:r.done ? 'خلص' : 'مطلوب', tag:'فتح', run:() => OS.openApp('reminders', null)}))});
    const files = Object.keys(fsLoad()).filter(p => p !== '/' && pbase(p).toLowerCase().indexOf(t) > -1).slice(0, 4);
    if(files.length) groups.push({head:'ملفات', items:files.map(p => ({
      ico:{g1:'#5ec8ff', g2:'#0a7cff', icon:'files'}, title:pbase(p), sub:p, tag:fsIsDir(p) ? 'مجلد' : 'ملف',
      run:() => OS.openApp('files', null)}))});
  }
  if(!t) groups.push({head:'مقترح', items:[
    {ico:{g1:'#3a3d46', g2:'#101116', icon:'terminal'}, title:'Terminal', sub:'تحكم كامل في النظام بالأوامر', tag:'فتح', run:() => OS.openApp('terminal', null)},
    {ico:{g1:'#2f9bff', g2:'#5e5ce6', icon:'store'}, title:'اللي جديد في NOVA 4', sub:'Terminal · Files حقيقي · بحث أذكى', tag:'شوف', run:whatsNew}
  ]});
  return groups;
}
function whatsNew(){
  OS.sheet('<div class="v4-sheet"><h3>NOVA 4.0</h3><p>اللي اتضاف فوق نسخة 3:</p>' +
    '<div class="list" style="margin:0 0 10px">' +
    '<div class="row"><div class="row__ico" style="--g1:#3a3d46"><svg viewBox="0 0 24 24"><path d="M5.6 11.4l3.1 2.6-3.1 2.6" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round"/><path d="M11.4 16.6h6" stroke="#fff" stroke-width="2" stroke-linecap="round"/></svg></div><div class="row__label">Terminal بيشغّل النظام فعلاً</div></div>' +
    '<div class="row"><div class="row__ico" style="--g1:#0a7cff"><svg viewBox="0 0 24 24"><path d="M2.4 7.2a2.4 2.4 0 012.4-2.4h3.8l2.1 2.5h8.5a2.4 2.4 0 012.4 2.4v8.7a2.4 2.4 0 01-2.4 2.4H4.8a2.4 2.4 0 01-2.4-2.4z"/></svg></div><div class="row__label">Files بنظام ملفات حقيقي</div></div>' +
    '<div class="row"><div class="row__ico" style="--g1:#5e5ce6"><svg viewBox="0 0 24 24"><path d="M10.5 3a7.5 7.5 0 015.9 12.1l4.3 4.3-1.6 1.6-4.3-4.3A7.5 7.5 0 1110.5 3z"/></svg></div><div class="row__label">بحث بيلاقي المحتوى ويحسب</div></div>' +
    '<div class="row"><div class="row__ico" style="--g1:#0a84ff"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9" fill="none" stroke="#fff" stroke-width="2"/><path d="M12 7v5l3.4 2" stroke="#fff" stroke-width="2" fill="none" stroke-linecap="round"/></svg></div><div class="row__label">ودجت طقس حيّ وصفحة أدوات</div></div>' +
    '<div class="row"><div class="row__ico" style="--g1:#ff9f0a"><svg viewBox="0 0 24 24"><path d="M12 2.6a4.6 4.6 0 014.6 4.6v4.4a4.6 4.6 0 11-9.2 0V7.2A4.6 4.6 0 0112 2.6z"/><path d="M6.4 11.6a5.6 5.6 0 0011.2 0" fill="none" stroke="#fff" stroke-width="2"/></svg></div><div class="row__label">قفل برمز سري (اختياري)</div></div>' +
    '</div><button class="v4-done" data-close="1">تمام</button></div>');
}
let v4PaintTimer = 0;
function v4Paint(term){
  const list = $('searchList');
  if(!list) return;
  const groups = v4Results(term);
  let html = '', idx = 0;
  const acts = [];
  groups.forEach(g => {
    if(g.math !== undefined){
      html += '<div class="v4-math" data-v4i="' + idx + '"><b>' + esc(String(g.math)) + '</b><span>نسخ الناتج</span></div>';
      acts.push(() => { try{ navigator.clipboard.writeText(String(g.math)); OS.toast('اتنسخ'); }catch(e){ OS.toast(String(g.math)); } });
      idx++; return;
    }
    html += '<div class="v4-shead">' + esc(g.head) + '</div>';
    g.items.forEach(it => {
      const ico = it.ico;
      html += '<div class="sres" data-v4i="' + idx + '"><div class="sres__ico" style="--g1:' + ico.g1 + ';--g2:' + ico.g2 + ';color:' + (ico.glyph || '#fff') + '">' +
        window.iconArt(ico) + '</div><div class="sres__meta"><b>' + esc(it.title) + '</b><span>' + esc(it.sub) + '</span></div>' +
        '<span class="sres__tag">' + esc(it.tag) + '</span></div>';
      acts.push(it.run); idx++;
    });
  });
  if(!idx) html = '<div class="v4-empty">مفيش نتايج لـ "' + esc(term) + '".<br>جرّب اسم تطبيق أو كلمة من ملاحظاتك.</div>';
  list.innerHTML = html;
  list.querySelectorAll('[data-v4i]').forEach(node => node.addEventListener('click', () => {
    const fn = acts[+node.dataset.v4i];
    const panel = $('searchPanel');
    if(panel) panel.classList.remove('is-open');
    const si = $('searchInput'); if(si) si.blur();
    if(fn) setTimeout(fn, 120);
  }));
}
function wireSearch(){
  const si = $('searchInput'), panel = $('searchPanel');
  if(!si || !panel) return;
  si.addEventListener('input', () => { clearTimeout(v4PaintTimer); v4PaintTimer = setTimeout(() => v4Paint(si.value), 16); });
  si.addEventListener('keydown', e => {
    if(e.key !== 'Enter') return;
    const first = $('searchList').querySelector('[data-v4i]');
    if(first){ e.preventDefault(); first.click(); }
  });
  try{
    new MutationObserver(() => { if(panel.classList.contains('is-open')) setTimeout(() => v4Paint(si.value), 0); })
      .observe(panel, {attributes:true, attributeFilter:['class']});
  }catch(e){}
}

/* ============ home widgets (page 2) ============ */
function injectWidgets(){
  const track = $('track');
  if(!track) return;
  const pages = track.querySelectorAll('.home__page');
  const page = pages[1];
  if(!page || page.querySelector('.v4-w')) return;
  const w = el('<div class="v4-w">' +
    '<button class="v4-w__wx" id="v4Wx"><div class="v4-w__top"><div><div class="v4-w__city" id="v4WxCity">القاهرة</div>' +
    '<div class="v4-w__temp" id="v4WxTemp">--°</div><div class="v4-w__cond" id="v4WxCond">بيحمّل الطقس...</div></div>' +
    '<div class="v4-w__hl" id="v4WxHL"></div></div><div class="v4-w__hours" id="v4WxHours"></div></button>' +
    '<div class="v4-w__row">' +
    '<button class="v4-w__mini" id="v4WBatt"><h4>BATTERY</h4><b id="v4BattPct">--%</b><span id="v4BattSub">بيانات الجهاز</span><div class="v4-w__bar"><i id="v4BattBar" style="width:0%"></i></div></button>' +
    '<button class="v4-w__mini" id="v4WStor"><h4>STORAGE</h4><b id="v4StorPct">--</b><span id="v4StorSub">من 5 MB</span><div class="v4-w__bar"><i id="v4StorBar" style="width:0%"></i></div></button>' +
    '</div></div>');
  page.insertBefore(w, page.firstChild);
  const open = id => () => OS.openApp(id, null);
  w.querySelector('#v4Wx').addEventListener('click', open('weather'));
  w.querySelector('#v4WBatt').addEventListener('click', open('settings'));
  w.querySelector('#v4WStor').addEventListener('click', open('files'));
  paintV4Widgets();
}
function paintV4Widgets(){
  const wx = window.LIVE.wx;
  const city = $('v4WxCity'), temp = $('v4WxTemp'), cond = $('v4WxCond'), hl = $('v4WxHL'), hours = $('v4WxHours');
  if(city){
    city.textContent = (window.LIVE.place && window.LIVE.place.name) || 'القاهرة';
    if(wx){
      temp.textContent = wx.temp + '°';
      cond.textContent = wxText(wx.code);
      hl.innerHTML = 'أعلى ' + wx.hi + '°<br>أقل ' + wx.lo + '°';
      hours.innerHTML = (wx.hours || []).slice(0, 5).map(h => {
        const d = new Date(h.t);
        return '<span class="v4-w__hour"><b>' + (V.clock24 ? pad2(d.getHours()) : ((d.getHours() % 12) || 12)) + '</b><i>' + wxGlyph(h.code) + '</i><b>' + h.temp + '°</b></span>';
      }).join('');
    } else {
      cond.textContent = window.LIVE.wxError ? 'مفيش اتصال بالطقس' : 'بيحمّل الطقس...';
    }
  }
  const b = window.LIVE.batt;
  const bp = $('v4BattPct'), bs = $('v4BattSub'), bb = $('v4BattBar');
  if(bp){
    bp.textContent = b.supported ? Math.round(b.level * 100) + '%' : 'n/a';
    bs.textContent = b.supported ? (b.charging ? 'بيتشحن' : 'بيتفضّى') : 'مش مدعوم';
    if(bb) bb.style.width = Math.round((b.supported ? b.level : 0) * 100) + '%';
  }
  const used = storageBytes(), sp = $('v4StorPct'), ss = $('v4StorSub'), sb = $('v4StorBar');
  if(sp){
    sp.textContent = fmtBytes(used);
    ss.textContent = Math.round(used / QUOTA * 100) + '% / 5 MB';
    if(sb) sb.style.width = Math.max(2, Math.min(100, Math.round(used / QUOTA * 100))) + '%';
  }
}
function watchHome(){
  const track = $('track');
  if(!track) return;
  try{
    new MutationObserver(() => { injectWidgets(); }).observe(track, {childList:true});
  }catch(e){}
}

/* ============ Control Center extras ============ */
function injectCC(){
  const grid = document.querySelector('#cc .cc__grid');
  if(!grid || grid.querySelector('.cc__v4')) return;
  const block = el('<div class="cc__v4">' +
    '<button class="cc-tile" data-v4cc="dark" title="Dark Mode"><svg viewBox="0 0 24 24"><path d="M12.6 2.2A9.8 9.8 0 0021.8 14 10 10 0 1112.6 2.2z"/></svg><span>Dark</span></button>' +
    '<button class="cc-tile" data-v4cc="focus" title="Focus"><svg viewBox="0 0 24 24"><path d="M12 2.6a4.6 4.6 0 014.6 4.6v4.4a4.6 4.6 0 11-9.2 0V7.2A4.6 4.6 0 0112 2.6z"/><path d="M6.4 11.6a5.6 5.6 0 0011.2 0M12 17.2v4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg><span>Focus</span></button>' +
    '<button class="cc-tile" data-v4cc="power" title="Low Power"><svg viewBox="0 0 24 24"><path d="M12 2.2a9.8 9.8 0 100 19.6 9.8 9.8 0 000-19.6zm1 4.4l-5 7.2h3.4l-.6 4.6 5-7.4h-3.4z"/></svg><span>Low Power</span></button>' +
    '<button class="cc-tile" data-v4cc="nova" title="NOVA 4"><svg viewBox="0 0 24 24"><path d="M5.4 19V5l13.2 14V5" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg><span>NOVA 4</span></button>' +
    '</div>');
  grid.appendChild(block);
  const sync = () => {
    const d = block.querySelector('[data-v4cc="dark"]');
    if(d) d.classList.toggle('is-on', !!OS.state.dark);
    const f = block.querySelector('[data-v4cc="focus"]');
    if(f) f.classList.toggle('is-amber', !!V.dnd);
    const p = block.querySelector('[data-v4cc="power"]');
    if(p) p.classList.toggle('is-amber', !!V.lowPower);
  };
  block.querySelectorAll('[data-v4cc]').forEach(b => b.addEventListener('click', () => {
    const k = b.dataset.v4cc;
    if(k === 'dark'){ OS.state.dark = !OS.state.dark; OS.applyState(); }
    else if(k === 'focus'){ V.dnd = !V.dnd; saveV(); OS.toast(V.dnd ? 'عدم الإزعاج شغال' : 'عدم الإزعاج وقف'); }
    else if(k === 'power'){ V.lowPower = !V.lowPower; saveV(); document.body.classList.toggle('v4-lowpower', V.lowPower); OS.toast(V.lowPower ? 'وضع الطاقة المنخفضة' : 'الطاقة العادية'); }
    else if(k === 'nova'){ whatsNew(); }
    sync();
  }));
  sync();
  setInterval(sync, 1500);
}

/* ============ notification swipe ============ */
function wireNotifSwipe(){
  const nc = $('notifCenter');
  if(!nc) return;
  let st = null;
  nc.addEventListener('pointerdown', e => {
    const n = e.target.closest('.notif');
    if(!n || e.target.closest('[data-del]')) return;
    st = {n:n, x:e.clientX, y:e.clientY, dx:0, moved:false};
  });
  nc.addEventListener('pointermove', e => {
    if(!st) return;
    const dx = e.clientX - st.x, dy = e.clientY - st.y;
    if(!st.moved && Math.abs(dx) < 6) return;
    if(Math.abs(dy) > Math.abs(dx) * 1.6) return;
    st.moved = true;
    st.dx = Math.min(0, dx);
    st.n.classList.add('is-drag');
    st.n.style.transform = 'translateX(' + st.dx + 'px)';
    st.n.style.opacity = String(Math.max(.2, 1 + st.dx / 220));
  });
  const end = () => {
    if(!st) return;
    const n = st.n, dx = st.dx, moved = st.moved;
    st = null;
    n.classList.remove('is-drag');
    n.style.transform = '';
    n.style.opacity = '';
    if(moved && dx < -96){
      n.classList.add('is-gone');
      setTimeout(() => { const x = n.querySelector('[data-del]'); if(x) x.click(); }, 210);
    }
  };
  nc.addEventListener('pointerup', end);
  nc.addEventListener('pointercancel', end);
  nc.addEventListener('pointerleave', end);
}

/* ============ lock security (optional 4-digit passcode) ============ */
function passGate(){
  if(!V.pass || $('v4Pass')) return;
  const o = el('<div class="v4-pass" id="v4Pass">' +
    '<svg class="v4-pass__lock" viewBox="0 0 24 24"><path d="M12 2.4a4.6 4.6 0 014.6 4.6v2.6h1.1A1.7 1.7 0 0119.4 11.3v8.1A1.7 1.7 0 0117.7 21.1H6.3a1.7 1.7 0 01-1.7-1.7v-8.1A1.7 1.7 0 016.3 9.6h1.1V7A4.6 4.6 0 0112 2.4zm0 2.2A2.4 2.4 0 009.6 7v2.6h4.8V7A2.4 2.4 0 0012 4.6z"/></svg>' +
    '<div class="v4-pass__t">أدخل رمز الدخول</div>' +
    '<div class="v4-pass__dots"><i></i><i></i><i></i><i></i></div>' +
    '<div class="v4-pass__pad"></div>' +
    '<div dir="ltr" style="font-size:11.5px;opacity:.45">Terminal &rarr; passcode off</div></div>');
  $('screen').appendChild(o);
  const dots = o.querySelectorAll('.v4-pass__dots i');
  const pad = o.querySelector('.v4-pass__pad');
  let buf = '';
  const paint = () => dots.forEach((d, i) => d.classList.toggle('on', i < buf.length));
  const press = k => {
    if(k === 'del'){ buf = buf.slice(0, -1); paint(); return; }
    if(buf.length >= 4) return;
    buf += k; paint();
    if(buf.length === 4){
      setTimeout(() => {
        if(buf === V.pass){
          o.style.transition = 'opacity .28s ease'; o.style.opacity = '0';
          setTimeout(() => { o.remove(); if(OS.unlock) OS.unlock(); }, 260);
        } else {
          o.classList.add('is-shake');
          if(navigator.vibrate) try{ navigator.vibrate(30); }catch(e){}
          setTimeout(() => { o.classList.remove('is-shake'); buf = ''; paint(); }, 460);
        }
      }, 90);
    }
  };
  const keys = ['1','2','3','4','5','6','7','8','9','','0','del'];
  pad.innerHTML = keys.map(k => k === '' ? '<button class="is-ghost"></button>' :
    (k === 'del' ? '<button data-k="del"><svg viewBox="0 0 24 24"><path d="M8.6 4.6h11.2a1.6 1.6 0 011.6 1.6v11.6a1.6 1.6 0 01-1.6 1.6H8.6L2.4 12z"/></svg></button>'
                 : '<button data-k="' + k + '">' + k + '</button>')).join('');
  pad.querySelectorAll('[data-k]').forEach(b => b.addEventListener('click', () => press(b.dataset.k)));
  if(q.get('v4autopass')) setTimeout(() => { String(V.pass).split('').forEach((d, i) => setTimeout(() => press(d), i * 60)); }, 300);
}

/* ============ Settings: NOVA 4 section ============ */
function v4SettingsHTML(){
  const CHEV = '<svg class="row__chev" viewBox="0 0 8 13"><path d="M1.4 1l5 5.5-5 5.5"/></svg>';
  const ico = p => '<svg viewBox="0 0 24 24">' + p + '</svg>';
  const N = ico('<path d="M5.4 19V5l13.2 14V5" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>');
  const T = ico('<path d="M4.6 7.4l3.4 2.8-3.4 2.8" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M11 14.6h6.4" stroke="#fff" stroke-width="2" stroke-linecap="round"/>');
  const L = ico('<path d="M12 2.4a4.6 4.6 0 014.6 4.6v2.6h1.1A1.7 1.7 0 0119.4 11.3v8.1A1.7 1.7 0 0117.7 21.1H6.3a1.7 1.7 0 01-1.7-1.7v-8.1A1.7 1.7 0 016.3 9.6h1.1V7A4.6 4.6 0 0112 2.4z"/>');
  const C = ico('<circle cx="12" cy="12" r="9" fill="none" stroke="#fff" stroke-width="2"/><path d="M12 7.4V12l3.2 2" stroke="#fff" stroke-width="2" fill="none" stroke-linecap="round"/>');
  const S = ico('<path d="M4 6.6h16M4 12h16M4 17.4h10" stroke="#fff" stroke-width="2" stroke-linecap="round"/>');
  return '<div class="listhead">NOVA 4</div><div class="list list--grouped">' +
    '<div class="row row--tap" data-v4open="new"><div class="row__ico" style="--g1:#2f9bff">' + N + '</div>' +
    '<div class="row__label">اللي جديد في 4.0</div><div class="row__val">v4</div>' + CHEV + '</div>' +
    '<div class="row row--tap" data-v4open="term"><div class="row__ico" style="--g1:#3a3d46">' + T + '</div>' +
    '<div class="row__label">Terminal</div><div class="row__val">nsh</div>' + CHEV + '</div>' +
    '<div class="row row--tap" data-v4open="pass"><div class="row__ico" style="--g1:#ff9f0a">' + L + '</div>' +
    '<div class="row__label">رمز القفل</div><div class="row__val">' + (V.pass ? 'مفعّل' : 'مقفول') + '</div>' + CHEV + '</div>' +
    '<div class="row"><div class="row__ico" style="--g1:#5e5ce6">' + C + '</div><div class="row__label">ساعة 24</div>' +
    '<div class="switch ' + (V.clock24 ? 'is-on' : '') + '" data-v4sw="clock24"></div></div>' +
    '<div class="row"><div class="row__ico" style="--g1:#ff453a">' + C + '</div><div class="row__label">عدم الإزعاج</div>' +
    '<div class="switch ' + (V.dnd ? 'is-on' : '') + '" data-v4sw="dnd"></div></div>' +
    '<div class="row row--tap" data-v4open="sys"><div class="row__ico" style="--g1:#8e8e93">' + S + '</div>' +
    '<div class="row__label">معلومات النظام</div><div class="row__val">' + fmtBytes(storageBytes()) + '</div>' + CHEV + '</div>' +
    '</div>';
}
function wireV4Settings(host){
  host.querySelectorAll('[data-v4sw]').forEach(sw => sw.addEventListener('click', () => {
    const k = sw.dataset.v4sw;
    V[k] = !V[k]; saveV();
    sw.classList.toggle('is-on', !!V[k]);
    if(k === 'dnd') OS.toast(V.dnd ? 'عدم الإزعاج شغال' : 'عدم الإزعاج وقف');
    if(k === 'clock24'){ if(OS.paintClock) OS.paintClock(); paintV4Widgets(); }
  }));
  host.querySelectorAll('[data-v4open]').forEach(r => r.addEventListener('click', () => {
    const k = r.dataset.v4open;
    if(k === 'new') whatsNew();
    else if(k === 'term') OS.openApp('terminal', null);
    else if(k === 'pass'){
      if(V.pass){
        OS.sheet('<div class="v4-sheet"><h3>رمز القفل</h3><p>الرمز مفعّل. تحبه تشيله؟</p>' +
          '<button class="v4-done" id="v4PassOff" style="background:#ff453a">شيل الرمز</button>' +
          '<button class="v4-done" style="background:var(--fill);color:var(--ink);margin-top:8px" data-close="1">إلغاء</button></div>');
        const b = $('v4PassOff');
        if(b) b.addEventListener('click', () => { V.pass = ''; saveV(); OS.closeSheet(); OS.toast('الرمز اتشال'); if(OS.openApp) OS.openApp('settings', null); });
      } else {
        promptSheet('اختار 4 أرقام', '', v => {
          if(!/^\d{4}$/.test(v)){ OS.toast('لازم 4 أرقام'); return; }
          V.pass = v; saveV(); OS.toast('الرمز اتفعّل');
          if(OS.openApp) OS.openApp('settings', null);
        }, 'هيتطلب منك الرمز كل مرة تفتح NOVA. لو نسيته: Terminal ← passcode off من غير قفل.');
      }
    }
    else if(k === 'sys'){
      const b = window.LIVE.batt, w = window.LIVE.wx;
      OS.sheet('<div class="v4-sheet"><h3>معلومات النظام</h3>' +
        '<div class="v4-kv"><span>النظام</span><b>NOVA 4.0 · nsh 4.0</b></div>' +
        '<div class="v4-kv"><span>الشاشة</span><b>' + screen.width + '×' + screen.height + ' @' + (window.devicePixelRatio || 1) + 'x</b></div>' +
        '<div class="v4-kv"><span>النافذة</span><b>' + innerWidth + '×' + innerHeight + '</b></div>' +
        '<div class="v4-kv"><span>اللغة</span><b>' + esc(navigator.language || '-') + '</b></div>' +
        '<div class="v4-kv"><span>البطارية</span><b>' + (b.supported ? Math.round(b.level * 100) + '%' + (b.charging ? ' · بتشحن' : '') : 'المتصفح مش بيسمح') + '</b></div>' +
        '<div class="v4-kv"><span>الشبكة</span><b>' + (navigator.onLine ? 'متصل' : 'مقفول') + '</b></div>' +
        '<div class="v4-kv"><span>الطقس</span><b>' + (w ? w.temp + '° · ' + wxText(w.code) : 'لسه') + '</b></div>' +
        '<div class="v4-kv"><span>التخزين</span><b>' + fmtBytes(storageBytes()) + ' من 5 MB</b></div>' +
        '<div class="v4-kv"><span>ملفات NOVA</span><b>' + Object.keys(fsLoad()).length + ' · ' + fmtBytes(fsBytes()) + '</b></div>' +
        '<div class="v4-kv"><span>التطبيقات</span><b>' + NOVA.ALL_APPS.length + '</b></div>' +
        '<button class="v4-done" data-close="1">تمام</button></div>');
    }
  }));
}
(function wrapSettings(){
  const orig = IMPL.settings;
  if(!orig) return;
  IMPL.settings = function(host, app){
    orig(host, app);
    const body = host.querySelector('.app__body');
    if(!body) return;
    body.innerHTML = body.innerHTML.replace(/NOVA 3\.0/g, 'NOVA 4.0').replace(/NOVA 3/g, 'NOVA 4');
    body.insertAdjacentHTML('beforeend', v4SettingsHTML());
    wireV4Settings(host);
  };
})();

/* ============ boot + init ============ */
(function boot(){
  const sub = document.querySelector('.boot__sub');
  if(sub) sub.textContent = 'الإصدار 4.0';
  const logo = document.querySelector('.boot__logo');
  if(logo) logo.textContent = 'NOVA';
})();
(function dnd(){
  const orig = OS.notify;
  OS.notify = function(o){
    if(V.dnd && !(o && o.force)) return;
    return orig.call(OS, o);
  };
})();
placeTerminal();
watchHome();
injectWidgets();
injectCC();
wireSearch();
wireNotifSwipe();
if(V.lowPower) document.body.classList.add('v4-lowpower');
window.LIVE.on(() => { paintV4Widgets(); });
setTimeout(() => { if($('v4WxCity')) paintV4Widgets(); }, 1200);
setTimeout(passGate, 520);
if(!V.welcome){
  V.welcome = true; saveV();
  setTimeout(() => OS.notify({appId:'terminal', app:'NOVA 4', title:'4.0 نزل', body:'Terminal بيحكم النظام، ملفات حقيقية، وبحث بيلاقي المحتوى. اسحب للصفحة التانية.'}), 2400);
}
if(q.get('app') === 'terminal' || q.get('v4') === '1'){ /* deep link support */ }
})();
