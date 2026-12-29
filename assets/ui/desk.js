// The practice desktop: a pretend computer with real window behaviour. Nothing here touches the real one.
const Desk = (() => {
  const $ = (s, r = document) => r.querySelector(s), el = (h) => { const t = document.createElement('template'); t.innerHTML = h.trim(); return t.content.firstChild; };
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const APPS = {
    notes: { name: 'Notes', w: 430, h: 300 }, calc: { name: 'Calculator', w: 300, h: 370 }, photos: { name: 'Photos', w: 440, h: 350 },
    files: { name: 'My files', w: 500, h: 330 }, web: { name: 'Web', w: 560, h: 390 }, bin: { name: 'Bin', w: 420, h: 270 },
    shop: { name: 'App shop', w: 520, h: 410 }, settings: { name: 'Settings', w: 440, h: 380 }, diary: { name: 'Garden diary', w: 400, h: 300 }
  };
  const ICONS = () => ['notes', 'photos', 'files', 'bin', ...(shop.have ? ['diary'] : [])], MENU = () => ['notes', 'calc', 'photos', 'files', 'web', 'shop', 'settings', ...(shop.have ? ['diary'] : [])], DOCK = () => ['start', 'files', 'web', 'notes', 'photos', 'calc', ...(shop.have ? ['diary'] : []), 'bin'];
  let root, space, bar, menu, wins, top, look, listeners = [], docs = [], clip = '', shop = {}, capture = null, running, seq, helper = null, onLeave = () => {}, expectExit = false, timers = [];
  const emit = (type, app, extra = {}) => listeners.slice().forEach(f => f({ type, app, ...extra }));
  const win = app => wins.find(w => w.app === app);

  function frame() {
    return `<section id="practice" class="win-look" role="dialog" aria-modal="true" aria-label="${tr('Practice desktop')}">
      <header class="coach"><div class="where"><b id="c-count"></b><div class="pips" id="c-pips"></div></div>
        <div class="say" aria-live="polite"><h2 id="c-title"></h2><p id="c-text"></p></div>
        <div class="acts" id="c-acts"></div>
        <button class="btn voicebtn" id="c-voice" hidden></button><button class="btn breakbtn" id="takebreak">${ICON.pause}<span>${tr('Take a break')}</span></button></header>
      <div class="pc"><div class="menubar" id="menubar"></div><div class="space" id="space"><svg class="wall" viewBox="0 0 1200 700" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <defs><linearGradient id="sk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6b45c6"/><stop offset="1" stop-color="#f58f7d"/></linearGradient><linearGradient id="sea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8d63cf"/><stop offset="1" stop-color="#4b2f96"/></linearGradient></defs>
        <rect width="1200" height="700" fill="url(#sk)"/><circle cx="820" cy="372" r="96" fill="#ffcf3f"/><path d="M0 380C150 290 260 330 380 380S620 432 820 426 1080 330 1200 318V700H0z" fill="#a262bd"/><path d="M0 450h1200v250H0z" fill="url(#sea)"/>
        <path d="M724 462h192M744 486h152M770 512h100M790 540h60" stroke="#ffcf3f" stroke-width="9" stroke-linecap="round"/><path d="M0 560q210-110 420-10t360 70 420-60v140H0z" fill="#33205f"/><path d="M0 630q300-80 560-10t640-20v100H0z" fill="#23163a"/>
        <path d="M300 214q14-14 28 0 14-14 28 0M380 176q11-11 22 0 11-11 22 0" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round"/></svg>
        <div class="icons" id="icons"></div></div>
        <div class="snapzone" id="snapzone" hidden></div><div class="layer" id="layer" hidden></div><div class="ctx" id="ctx" hidden></div><div class="startmenu" id="startmenu" hidden></div><div class="taskbar" id="taskbar"></div>
        <div class="ring" id="ring" hidden></div><div class="bubble" id="bubble" hidden></div>
        <svg class="ghost" id="ghost" viewBox="0 0 32 32" aria-hidden="true"><circle cx="8" cy="6" r="0" fill="none" stroke="#ffcf3f" stroke-width="3"/><path d="M6 4l18 13-8 1.500 5 8-4 2-4.500-8-6.500 5z" fill="#fff" stroke="#23163a" stroke-width="2" stroke-linejoin="round"/></svg></div>
      <div class="boot" id="boot" hidden></div><div class="veil" id="veil" hidden></div></section>`;
  }

  // ---- windows --------------------------------------------------------------
  const W = () => space.clientWidth, H = () => space.clientHeight;
  function place(w) {
    const s = w.el.style;
    if (w.max) { s.transform = 'translate(0px,0px)'; s.width = W() + 'px'; s.height = H() + 'px'; }
    else { w.w = Math.min(w.w, W()); w.h = Math.min(w.h, H()); w.x = Math.max(70 - w.w, Math.min(W() - 70, w.x)); w.y = Math.max(0, Math.min(H() - 44, w.y)); s.transform = `translate(${w.x}px,${w.y}px)`; s.width = w.w + 'px'; s.height = w.h + 'px'; }
    w.el.classList.toggle('maxed', w.max); w.el.classList.toggle('mined', w.min);
    const b = $('.t-max', w.el); b.innerHTML = w.max ? ICON.restore : ICON.max; b.setAttribute('aria-label', w.max ? tr('Make it smaller again') : tr('Fill the screen')); b.title = b.getAttribute('aria-label');
  }
  function focus(w, quiet) {
    if (!w) { top = null; wins.forEach(x => x.el.classList.remove('front')); return drawBar(); }
    const was = top; top = w; w.z = ++seq; w.el.style.zIndex = w.z; wins.forEach(x => x.el.classList.toggle('front', x === w)); drawBar();
    if (!quiet && was !== w) emit('focus', w.app);
  }
  const nextTop = () => focus(wins.filter(w => !w.min).sort((a, b) => b.z - a.z)[0], true);
  async function open(app, arg) {
    menuShow(false);
    let w = win(app);
    if (w) { if (w.min) { unmin(w); if (!arg) return w; } focus(w); if (arg) { if (app === 'web') w.go(arg.page); else fill(w, arg); } return w; }
    const a = APPS[app], n = wins.length, ww = Math.min(a.w, W() - 16), hh = Math.min(a.h, H() - 16);
    w = { app, x: Math.max(8, Math.min(W() - ww - 8, W() * (n % 2 ? .56 : .26) + (n > 1 ? n * 18 : 0))), y: Math.max(8, Math.min(H() - hh - 8, 28 + n * 34)), w: ww, h: hh, max: false, min: false };
    w.el = el(`<article class="win" data-app="${app}" aria-label="${tr('{0} window', a.name)}"><header class="title" tabindex="0" aria-label="${tr('{0} title bar. Drag to move, or use the arrow keys.', a.name)}"><span class="tname">${APPICON[app]}<b>${a.name}</b></span>
      <span class="tbtns"><button class="t-min" aria-label="${tr('Tuck it away')}" title="${tr('Tuck it away')}">${ICON.min}</button><button class="t-max"></button><button class="t-close" aria-label="${tr('Close')}" title="${tr('Close')}">${ICON.cross}</button></span></header>
      <div class="body"><div class="loading">${APPICON[app]}<p>${tr('Opening {0}\u2026', a.name)}</p><i></i><small>${tr('Fetching it from the cupboard and putting it on the desk.')}</small></div></div>${['n', 's', 'e', 'w', 'ne', 'nw', 'se', 'sw'].map(d => `<i class="grip g-${d}" data-d="${d}"></i>`).join('')}</article>`);
    wins.push(w); running.add(app); space.append(w.el); place(w); wire(w); focus(w, true);
    await wait(calm() ? 200 : 900);
    if (!wins.includes(w)) return w;
    fill(w, arg); emit('open', app); return w;
  }
  function minimise(w) {
    const btn = $(`#taskbar [data-app="${w.app}"]`), a = w.el.getBoundingClientRect(), b = btn && btn.getBoundingClientRect();
    if (b) { w.el.style.transformOrigin = '0 0'; const s = space.getBoundingClientRect(); w.el.style.transform = `translate(${b.left - s.left}px,${b.top - s.top}px) scale(${b.width / a.width},.1)`; }
    w.min = true; w.el.classList.add('mined'); nextTop(); emit('min', w.app);
  }
  function unmin(w) { w.min = false; w.el.style.transformOrigin = ''; place(w); focus(w, true); emit('unmin', w.app); return w; }
  function toggleMax(w) { w.max = !w.max; place(w); focus(w, true); emit(w.max ? 'max' : 'restore', w.app); }
  function ask(w, h, label, html, f) { focus(w, true); const old = $('.ask', w.el); if (old) old.remove(); const a = el(`<div class="ask" role="alertdialog" aria-label="${label}">${html}</div>`); w.el.append(a); const i = $('input', a) || $('button', a); i.focus(); if (i.select) i.select(); a.onclick = e => { const k = e.target.dataset.a; if (k) f(k, a); }; a.onkeydown = e => { if (e.key === 'Enter' && e.target.tagName === 'INPUT') { e.preventDefault(); f('save', a); } }; return a; }
  const dirty = w => { const t = w.app === 'notes' && $('textarea', w.el); return !!t && !!t.value.trim() && t.value !== (w.doc ? w.doc.text : ''); };
  const freeName = n => { n = n.trim().slice(0, 40) || tr('My note'); let k = n, i = 2; while (docs.some(d => d.name === k && d.at !== 'bin')) k = `${n} ${i++}`; return k; };
  function saveDoc(w, name) {
    const t = $('textarea', w.el).value; if (!w.doc) { w.doc = { id: 'd' + (++seq), name: freeName(name || tr('My note')), at: 'Documents', type: 'n' }; docs.push(w.doc); }
    w.doc.text = t; $('.hint', w.el).textContent = tr('Saved as \u201c{0}\u201d in Documents.', w.doc.name); retitle(w, `${w.doc.name}`); refresh(); emit('save', 'notes', { name: w.doc.name, n: t.trim().length });
  }
  const retitle = (w, extra) => { $('.tname b', w.el).textContent = APPS[w.app].name + (extra ? ': ' + extra : ''); };
  function close(w, sure) {
    if (w.frozen && !sure) { emit('stuck', w.app); return ask(w, 0, tr('Not answering'), `<b>${tr('Photos isn\u2019t answering')}</b><p>${tr('You can give it a minute, or close it anyway.')}</p><div><button class="btn small" data-a="wait">${tr('Wait')}</button><button class="btn small plain" data-a="kill">${tr('Close it anyway')}</button></div>`, (k, a) => { a.remove(); if (k === 'kill') { emit('kill', w.app); close(w, true); } else emit('wait', w.app); }); }
    if (!sure && dirty(w)) {
      if ($('.ask', w.el)) return;
      ask(w, 0, tr('Save your note?'), `<b>${tr('Save your note before it closes?')}</b><p>${tr('Computers often ask this. It is a safety net, not a telling off.')}</p><div><button class="btn small" data-a="save">${tr('Save it')}</button><button class="btn small plain" data-a="no">${tr('Don\u2019t save')}</button><button class="btn small plain" data-a="back">${tr('Go back')}</button></div>`, (k, a) => { a.remove(); if (k === 'save') saveDoc(w); if (k !== 'back') close(w, true); else emit('askback', w.app); });
      return emit('ask', w.app);
    }
    w.el.remove(); wins = wins.filter(x => x !== w); if (look === 'win') running.delete(w.app); if (top === w) nextTop(); else drawBar(); emit('close', w.app);
  }
  function snap(w, side) { w.snap = { w: w.w, h: w.h }; w.max = false; w.w = Math.floor(W() / 2); w.h = H(); w.x = side === 'l' ? 0 : W() - w.w; w.y = 0; place(w); emit('snap', w.app, { side }); }
  function wire(w) {
    const title = $('.title', w.el);
    w.el.addEventListener('pointerdown', () => { if (top !== w) focus(w); emit('touch', w.app); }, true);
    $('.t-min', w.el).onclick = () => minimise(w); $('.t-max', w.el).onclick = () => toggleMax(w); $('.t-close', w.el).onclick = () => close(w);
    let last = 0, moved = false;
    drag(title, e => { if (e.target.closest('button')) return false; moved = false; return { x: w.x, y: w.y }; }, (s, dx, dy, e) => {
      if (Math.abs(dx) + Math.abs(dy) < 5 && !moved) return;
      const sp = space.getBoundingClientRect(); if (w.snap) { w.w = w.snap.w; w.h = w.snap.h; w.snap = null; s.x = e.clientX - sp.left - w.w / 2 - dx; s.y = 0; } if (w.max) { const r = sp; w.max = false; s.x = e.clientX - r.left - w.w / 2 - dx; s.y = -dy + e.clientY - r.top - 20; }
      moved = true; w.x = s.x + dx; w.y = s.y + dy; w.el.classList.add('busy'); place(w); const z = $('#snapzone', root), side = e.clientX - sp.left < 26 ? 'l' : sp.right - e.clientX < 26 ? 'r' : ''; w.side = side; z.hidden = !side; if (side) Object.assign(z.style, { left: side === 'l' ? '0' : '50%', top: space.offsetTop + 'px', height: H() + 'px' });
    }, (s, dx, dy) => {
      w.el.classList.remove('busy');
      $('#snapzone', root).hidden = true; if (moved && w.side) { snap(w, w.side); w.side = ''; return; } if (moved) return emit('move', w.app, { far: Math.hypot(dx, dy) });
      const now = Date.now(); if (now - last < 700) { last = 0; toggleMax(w); } else last = now;
    });
    title.onkeydown = e => { const k = { ArrowLeft: [-24, 0], ArrowRight: [24, 0], ArrowUp: [0, -24], ArrowDown: [0, 24] }[e.key]; if (!k || e.target !== title || w.max) return; e.preventDefault(); w.x += k[0]; w.y += k[1]; w.keyed = (w.keyed || 0) + 24; place(w); emit('move', w.app, { far: w.keyed }); };
    w.el.querySelectorAll('.grip').forEach(g => drag(g, () => w.max ? false : { x: w.x, y: w.y, w: w.w, h: w.h }, (s, dx, dy) => {
      const d = g.dataset.d, mw = Math.min(230, W()), mh = 150; w.el.classList.add('busy');
      if (d.includes('e')) w.w = Math.max(mw, s.w + dx); if (d.includes('s')) w.h = Math.max(mh, s.h + dy);
      if (d.includes('w')) { w.w = Math.max(mw, s.w - dx); w.x = s.x + s.w - w.w; } if (d.includes('n')) { w.h = Math.max(mh, s.h - dy); w.y = s.y + s.h - w.h; }
      place(w);
    }, (s) => { w.el.classList.remove('busy'); if (Math.abs(w.w - s.w) + Math.abs(w.h - s.h) > 24) emit('size', w.app); }));
  }
  function drag(node, start, move, end) {
    node.addEventListener('pointerdown', e => {
      if (e.button) return; const s = start(e); if (!s) return;
      const x = e.clientX, y = e.clientY, id = e.pointerId; try { node.setPointerCapture(id); } catch {}
      const m = ev => ev.pointerId === id && move(s, ev.clientX - x, ev.clientY - y, ev);
      const u = ev => { if (ev.pointerId !== id) return; node.removeEventListener('pointermove', m); node.removeEventListener('pointerup', u); node.removeEventListener('pointercancel', u); end(s, ev.clientX - x, ev.clientY - y); };
      node.addEventListener('pointermove', m); node.addEventListener('pointerup', u); node.addEventListener('pointercancel', u);
    });
  }

  // ---- what is inside each app -------------------------------------------------
  const PAGES = () => ({
    home: ['practice.home', tr('Welcome'), `<h3>${tr('Welcome to the practice web')}</h3><p>${tr('This page is pretend. It never leaves this app.')}</p><p><a href="#" data-p="bus">${tr('Bus times for the town centre')}</a></p><p><a href="#" data-p="soup">${tr('A quick tomato soup')}</a></p>`],
    bus: ['practice.bus', tr('Bus times'), `<h3>${tr('Town centre buses')}</h3><p>${tr('9:05, 9:35 and 10:05 from Station Road.')}</p><p>${tr('Press Back, up on the left, to go back a page.')}</p>`],
    soup: ['practice.soup', tr('Tomato soup'), `<h3>${tr('Quick tomato soup')}</h3><p>${tr('You will need:')}</p><p class="pickme">${tr('two tins of tomatoes')}</p><p>${tr('one onion')}</p><p>${tr('a stock cube')}</p><p>${tr('Cook the onion, add the rest, and give it twenty minutes.')}</p>`],
    advert: ['shiny-buses.example', tr('Shiny Buses'), `<h3>${tr('Buy a bus today!')}</h3><p>${tr('This was the advert. It paid to be at the top. No harm done.')}</p><p>${tr('Press Back, up on the left.')}</p>`],
    quiz: ['free-prize-quiz.example', tr('You have won!'), `<div class="scare"><h3>${tr('WARNING!')}</h3><p>${tr('5 viruses found on this computer.')}<br>${tr('Call this number NOW or lose everything.')}</p><p><button class="btn" data-trap>${tr('Fix it now')}</button></p></div>`]
  });
  const results = q => ['search', tr('Search: {0}', esc(q)), `<h3>${tr('Search: {0}', esc(q))}</h3><a class="res ad" href="#" data-p="advert"><small>${tr('Advert')}</small><b>Shiny Buses</b><span>${tr('The best buses. Buy now!')}</span></a>${/soup|recipe|tomato/i.test(q) ? `<a class="res" href="#" data-p="soup"><b>${tr('Quick tomato soup')}</b><span>practice.soup</span></a>` : ''}<a class="res" href="#" data-p="bus"><b>${tr('Town centre buses: times')}</b><span>practice.bus</span></a><a class="res" href="#" data-p="home"><b>${tr('The practice web')}</b><span>practice.home</span></a>`];
  function web(w, first) {
    const b = $('.body', w.el); if (!w.tabs) { w.tabs = [[first || 'home']]; w.tab = 0; } else if (first) w.tabs[w.tab].push(first);
    const pg = k => k.startsWith('?') ? results(k.slice(1)) : PAGES()[k];
    const go = () => { const h = w.tabs[w.tab], k = h.at(-1), p = pg(k); b.innerHTML = `<div class="tabrow">${w.tabs.map((t, i) => `<span class="${i === w.tab ? 'on' : ''}"><button data-t="${i}">${pg(t.at(-1))[1]}</button><button data-x="${i}" aria-label="${tr('Close this tab')}">${ICON.cross}</button></span>`).join('')}<button class="newtab" aria-label="${tr('New tab')}">+</button></div><div class="tools"><button class="btn small plain" data-back ${h.length < 2 ? 'disabled' : ''}>${ICON.back} Back</button><input class="addr" aria-label="${tr('Address bar')}" spellcheck="false" autocomplete="off" value="${k.startsWith('?') ? esc(k.slice(1)) : p[0]}"></div><div class="page">${p[2]}</div>`;
      const i = $('.addr', b); i.onfocus = () => i.select(); i.onkeydown = e => { if (e.key !== 'Enter') return; const v = i.value.trim(); if (!v) return; const hit = Object.entries(PAGES()).map(x => [x[0], x[1][0]]).find(x => x[1] === v.toLowerCase().replace(/^https?:\/\//, ''))?.[0]; h.push(hit || '?' + v); go(); emit(hit ? 'nav' : 'search', 'web', { page: hit, typed: true, q: v }); };
      $('[data-back]', b).onclick = () => { h.pop(); go(); emit('back1', 'web', { page: h.at(-1) }); }; $('.newtab', b).onclick = () => { w.tabs.push(['home']); w.tab = w.tabs.length - 1; go(); emit('newtab', 'web'); };
      b.querySelectorAll('[data-t]').forEach(x => x.onclick = () => { w.tab = +x.dataset.t; go(); emit('tab', 'web', { page: w.tabs[w.tab].at(-1) }); }); b.querySelectorAll('[data-x]').forEach(x => x.onclick = () => { const was = w.tabs[+x.dataset.x].at(-1); w.tabs.splice(+x.dataset.x, 1); if (+x.dataset.x < w.tab) w.tab--; if (!w.tabs.length) w.tabs.push(['home']); w.tab = Math.min(w.tab, w.tabs.length - 1); go(); emit('closetab', 'web', { page: was }); });
      b.querySelectorAll('[data-p]').forEach(a => a.onclick = e => { e.preventDefault(); h.push(a.dataset.p); go(); emit('nav', 'web', { page: a.dataset.p }); }); const trap = $('[data-trap]', b); if (trap) trap.onclick = () => emit('trap', 'web'); };
    w.go = k => { w.tabs[w.tab].push(k); go(); }; go();
  }
  function fill(w, arg) {
    const b = $('.body', w.el);
    if (w.app === 'notes') {
      const d = arg && arg.doc ? docs.find(x => x.id === arg.doc) : null; if (dirty(w)) saveDoc(w); w.doc = d; retitle(w, d && d.name);
      b.innerHTML = `<div class="tools"><button class="btn small" data-save>Save</button><span class="hint" role="status">${d ? tr('This is your saved note.') : tr('Type anything. Only you can see it.')}</span></div><textarea aria-label="${tr('Your note')}" spellcheck="false" placeholder="${tr('Click here and type')}"></textarea>`;
      const t = $('textarea', b); t.value = d ? d.text : arg && arg.text || ''; t.oninput = () => emit('type', 'notes', { n: t.value.trim().length, text: t.value });
      $('[data-save]', b).onclick = () => { if (w.doc) return saveDoc(w); ask(w, 0, tr('Give it a name'), `<b>${tr('What should it be called?')}</b><p>${tr('Pick a name you would think of later. It goes in Documents.')}</p><p><input maxlength="40" aria-label="${tr('Name')}" value="${tr('My note')}"></p><div><button class="btn small" data-a="save">${tr('Save it')}</button><button class="btn small plain" data-a="back">${tr('Go back')}</button></div>`, (k, a) => { const n = $('input', a).value; a.remove(); if (k === 'save') saveDoc(w, n); }); emit('naming', 'notes'); };
    } else if (w.app === 'calc') {
      let cur = '0', prev = null, op = null, fresh = true;
      b.innerHTML = `<output aria-label="${tr('Answer')}">0</output><div class="keys">${['C', '\u00f7', '\u00d7', '\u2212', '7', '8', '9', '+', '4', '5', '6', '1', '2', '3', '0', '.'].map(k => `<button class="${k === '0' ? 'zero' : /\d|\./.test(k) ? '' : 'op'}">${k}</button>`).join('')}<button class="eq">=</button></div>`;
      const out = $('output', b), sum = (a, o, c) => { a = +a; c = +c; const r = o === '+' ? a + c : o === '\u2212' ? a - c : o === '\u00d7' ? a * c : c === 0 ? NaN : a / c; return isNaN(r) ? tr('Can\u2019t do that') : String(+r.toPrecision(9)); };
      $('.keys', b).onclick = e => { const k = e.target.textContent; if (e.target.tagName !== 'BUTTON') return;
        if (/^[\d.]$/.test(k)) { if (k === '.' && !fresh && cur.includes('.')) return; cur = fresh ? (k === '.' ? '0.' : k) : cur.length < 10 ? cur + k : cur; fresh = false; }
        else if (k === 'C') { cur = '0'; prev = op = null; fresh = true; } else if (k === '=') { if (op) { cur = sum(prev, op, cur); op = null; } fresh = true; if (isNaN(+cur)) prev = null; }
        else { if (op && !fresh) cur = sum(prev, op, cur); prev = isNaN(+cur) ? '0' : cur; op = k; fresh = true; }
        out.textContent = cur; emit('calc', 'calc'); };
    } else if (w.app === 'photos') {
      let i = arg ? arg.pic : 0; b.innerHTML = `<div class="pic"></div><div class="tools"><button class="btn small plain" data-d="-1">${ICON.back} ${tr('Last one')}</button><b></b><button class="btn small plain" data-d="1">${tr('Next')} ${ICON.next}</button></div>`;
      const show = () => { $('.pic', b).innerHTML = `<svg viewBox="0 0 400 260" preserveAspectRatio="xMidYMid slice" role="img" aria-label="${tr(PICS[i][0])}">${PICS[i][1]}</svg>`; $('.tools b', b).textContent = tr(PICS[i][0]); };
      b.querySelectorAll('[data-d]').forEach(x => x.onclick = () => { i = (i + +x.dataset.d + PICS.length) % PICS.length; show(); }); show();
    } else if (w.app === 'files') { w.at = arg && arg.at || ''; files(w); }
    else if (w.app === 'web') web(w, arg && arg.page);
    else if (w.app === 'bin') binned(w); else if (w.app === 'shop') shopfront(w); else if (w.app === 'settings') settings(w);
    else if (w.app === 'diary') b.innerHTML = `<div class="page"><h3>Garden diary</h3>${shop.updated ? `<p class="new">${tr('New: a watering reminder.')}</p>` : ''}<p>${tr('Monday: tomatoes are up.')}</p><p>${tr('Tuesday: next door\u2019s dog has found the tomatoes.')}</p></div>`;
  }
  function files(w) {
    const b = $('.body', w.el), at = w.at, items = at === '' ? [['Documents', 'd'], ['Pictures', 'd']] : at === 'Pictures' ? PICS.map((p, i) => [tr(p[0]), 'p', i]) : docs.filter(d => d.at === 'Documents').map(d => [d.name, 'n', d.id]);
    b.innerHTML = `<div class="tools path"><button class="btn small plain" data-b="back" ${at ? '' : 'disabled'}>${ICON.back} Back</button><span class="addr">My files${at ? ' \u203a ' + at : ''}</span>${at === 'Documents' ? `<button class="btn small plain" data-b="name" disabled>${tr('Rename')}</button><button class="btn small plain" data-b="bin" disabled>${tr('Bin it')}</button>` : ''}</div><div class="flist">${items.length ? items.map((x, i) => `<button class="fitem" data-i="${i}" data-name="${esc(x[0])}">${x[1] === 'd' ? APPICON.files : x[1] === 'p' ? APPICON.photos : APPICON.notes}<span>${esc(x[0])}</span></button>`).join('') : `<div class="empty"><b>${tr('Nothing in here yet')}</b><p>${tr('Write something in Notes and press Save. It will turn up here.')}</p></div>`}</div>`;
    let sel = null; const go = x => { if (x[1] === 'd') { w.at = x[0]; files(w); emit('folder', 'files', { at: x[0] }); } else if (x[1] === 'p') open('photos', { pic: x[2] }); else { open('notes', { doc: x[2] }); emit('openfile', 'files', { name: x[0] }); } };
    b.querySelectorAll('.fitem').forEach(f => { const x = items[f.dataset.i]; dbl(f, () => go(x)); f.addEventListener('click', () => { sel = x; b.querySelectorAll('[data-b=name],[data-b=bin]').forEach(y => y.disabled = x[1] !== 'n'); }); });
    b.querySelectorAll('[data-b]').forEach(x => x.onclick = () => { const k = x.dataset.b, d = sel && docs.find(y => y.id === sel[2]); if (k === 'back') { w.at = ''; files(w); } else if (k === 'bin' && d) { const n = win('notes'); if (n && n.doc === d) close(n, true); d.at = 'bin'; files(w); refresh(); emit('binned', 'files', { name: d.name }); } else if (k === 'name' && d) ask(w, 0, tr('Rename'), `<b>${tr('A new name for it')}</b><p><input maxlength="40" aria-label="${tr('Name')}" value="${esc(d.name)}"></p><div><button class="btn small" data-a="save">${tr('Change it')}</button><button class="btn small plain" data-a="back">${tr('Go back')}</button></div>`, (a, n) => { const v = $('input', n).value; n.remove(); if (a === 'save' && v.trim() && v.trim() !== d.name) { d.name = freeName(v); files(w); emit('renamed', 'files', { name: d.name }); } }); });
  }
  function binned(w) {
    const b = $('.body', w.el), items = docs.filter(d => d.at === 'bin'); b.innerHTML = items.length ? `<div class="tools"><button class="btn small" data-empty>${tr('Empty the bin')}</button><span class="hint">${tr('Emptying is for good.')}</span></div><ul class="rows">${items.map(d => `<li>${APPICON.notes}<span>${esc(d.name)}</span><button class="btn small plain" data-id="${d.id}">${tr('Put it back')}</button></li>`).join('')}</ul>` : `<div class="empty"><b>${tr('The bin is empty')}</b><p>${tr('Things you throw away wait in here, in case you change your mind.')}</p></div>`;
    b.querySelectorAll('[data-id]').forEach(x => x.onclick = () => { const d = docs.find(y => y.id === x.dataset.id); d.at = 'Documents'; binned(w); refresh(); emit('restored', 'bin', { name: d.name }); }); const m = $('[data-empty]', b); if (m) m.onclick = () => ask(w, 0, tr('Empty the bin?'), `<b>${tr('Empty the bin for good?')}</b><p>${tr('This is one of the few things you can\u2019t undo, so it asks first.')}</p><div><button class="btn small" data-a="no">${tr('Keep them')}</button><button class="btn small plain" data-a="yes">${tr('Empty it')}</button></div>`, (k, a) => { a.remove(); if (k === 'yes') { docs = docs.filter(d => d.at !== 'bin'); binned(w); emit('emptied', 'bin'); } });
  }
  function shopfront(w) {
    const b = $('.body', w.el), S = shop; const real = S.busy ? `<div class="load2"><i></i><small>${S.busy}</small></div>` : !S.have ? '<button class="btn small" data-get>Install</button>' : !S.updated && S.news ? '<button class="btn small go" data-up>Update</button>' : '<button class="btn small" data-open>Open</button>';
    b.innerHTML = `<div class="tools"><b>${tr('Two apps found for \u201cgarden diary\u201d')}</b></div><ul class="rows apps"><li>${APPICON.diary}<span><b>Garden diary</b>${tr('By Green Shed. Used by 40,000 people. Free.')}</span>${real}</li><li class="copycat">${APPICON.copycat}<span><b>GARDEN DIARY PRO FREE!!!</b>${tr('By qx77. Used by 12 people. Wants your contacts.')}</span><button class="btn small" data-fake>Install</button></li></ul>`;
    const job = (texts, end) => { let i = 0; const t = () => { if (!root || S !== shop) return; if (i === texts.length) { S.busy = ''; end(); refresh(); return; } S.busy = texts[i++]; refresh(); setTimeout(t, calm() ? 500 : 1100); }; t(); };
    const g = $('[data-get]', b), u = $('[data-up]', b), o = $('[data-open]', b); $('[data-fake]', b).onclick = () => emit('fakeapp', 'shop');
    if (g) g.onclick = () => job([tr('Fetching a copy\u2026'), tr('Checking it is genuine\u2026'), tr('Putting it in the cupboard\u2026')], () => { S.have = true; drawIcons(); drawBar(); emit('installed', 'shop'); }); if (u) u.onclick = () => job([tr('Fetching the new version\u2026'), tr('Swapping the old one out\u2026')], () => { S.updated = true; S.news = false; emit('updated', 'shop'); }); if (o) o.onclick = () => open('diary');
  }
  function settings(w) {
    const b = $('.body', w.el); b.innerHTML = `<div class="tools"><b>${tr('Apps on this computer')}</b></div><ul class="rows">${[...(shop.have ? ['diary'] : []), 'notes', 'calc', 'photos', 'web'].map(a => `<li>${APPICON[a]}<span>${APPS[a].name}</span>${a === 'diary' ? '<button class="btn small plain" data-rm>Remove</button>' : `<small>${tr('Came with the computer')}</small>`}</li>`).join('')}</ul>`;
    const r = $('[data-rm]', b); if (r) r.onclick = () => ask(w, 0, tr('Remove it?'), `<b>${tr('Remove Garden diary?')}</b><p>${tr('You can get it again from the App shop.')}</p><div><button class="btn small" data-a="yes">${tr('Remove it')}</button><button class="btn small plain" data-a="no">${tr('Keep it')}</button></div>`, (k, a) => { a.remove(); if (k !== 'yes') return; const d = win('diary'); if (d) close(d, true); shop.have = shop.updated = false; drawIcons(); drawBar(); refresh(); emit('removed', 'settings'); });
  }
  const refresh = () => wins.forEach(w => { if (!$('.body', w.el) || $('.loading', w.el)) return; if (w.app === 'files' && $('.flist', w.el)) files(w); if (w.app === 'bin') binned(w); if (w.app === 'shop') shopfront(w); if (w.app === 'settings') settings(w); });
  // One click selects, two quick clicks open. The gap allowed is generous on purpose.
  function dbl(node, go) {
    let last = 0; const pick = () => { node.parentNode.querySelectorAll('.sel').forEach(x => x.classList.remove('sel')); node.classList.add('sel'); };
    node.onclick = e => { const now = Date.now(); pick(); if (e.detail === 0 || now - last < 900) { last = 0; go(); } else { last = now; emit('pick', node.dataset.app || 'file'); } };
  }

  // ---- bar, dock and start menu ---------------------------------------------------
  function drawBar() {
    const t = new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
    if (look === 'win') {
      bar.innerHTML = `<button class="startbtn" id="startbtn" aria-expanded="${!menu.hidden}">${APPICON.start}<b>Start</b></button><div class="open">${wins.slice().map(w => `<button class="task ${w === top ? 'on' : ''} ${w.min ? 'away' : ''}" data-app="${w.app}">${APPICON[w.app]}<b>${APPS[w.app].name}</b></button>`).join('')}</div><div class="tray"><span id="t-wifi">${ICON.wifi}</span><span id="t-sound">${ICON.sound}</span><b id="t-clock">${t}</b></div>`;
    } else {
      bar.innerHTML = `<div class="dock">${DOCK().map(a => `<button data-app="${a}" title="${a === 'start' ? tr('All apps') : APPS[a].name}" aria-label="${a === 'start' ? tr('All apps') : APPS[a].name}">${APPICON[a]}<i class="${running.has(a) ? 'run' : ''}"></i></button>`).join('')}</div>`;
      $('#menubar', root).innerHTML = `<b>${top ? APPS[top.app].name : 'Desktop'}</b><span>File</span><span>Edit</span><span>View</span><span>Help</span><em>${ICON.wifi}${ICON.sound}${t}</em>`;
    }
  }
  const playing = () => root.classList.contains('playing');   // a game is filling the screen, so the bar is out of the way
  function barClick(e) {
    const b = e.target.closest('button'); if (!b) return; const app = b.dataset.app;
    if (b.id === 'startbtn' || app === 'start') return menuShow(menu.hidden);
    const w = win(app); if (!w) return open(app); if (w.min) return unmin(w); if (w === top && look === 'win') return minimise(w); focus(w);
  }
  function menuShow(on) {
    if (!menu || menu.hidden === !on || on && playing()) return; menu.hidden = !on;
    if (on) { menu.innerHTML = `<b>${look === 'win' ? tr('All your apps') : 'Apps'}</b>${MENU().map(a => `<button data-app="${a}">${APPICON[a]}<span>${APPS[a].name}</span></button>`).join('')}<button data-off="restart">${ICON.restart}<span>${tr('Restart')}</span></button><button data-off="off">${ICON.power}<span>${tr('Turn off')}</span></button>`; }
    const s = $('#startbtn', root); if (s) s.setAttribute('aria-expanded', on); emit(on ? 'start' : 'startoff');
  }
  function drawIcons() { const box = $('#icons', root); box.innerHTML = ICONS().map(a => `<button class="dicon" data-app="${a}">${APPICON[a]}<span>${APPS[a].name}</span></button>`).join(''); box.querySelectorAll('button').forEach(b => dbl(b, () => open(b.dataset.app))); }
  function setLook(l) { look = l; root.classList.toggle('mac-look', l === 'mac'); root.classList.toggle('win-look', l === 'win'); menuShow(false); if (l === 'win') running = new Set(wins.map(w => w.app)); drawBar(); requestAnimationFrame(() => wins.forEach(w => !w.min && place(w))); emit('look', null, { look: l }); }

  // ---- pointing things out ------------------------------------------------------
  const pc = () => $('.pc', root);
  function point(get, text) {
    const ring = $('#ring', root), bub = $('#bubble', root); clearInterval(point.t); ring.hidden = bub.hidden = true; if (!get) return;
    const lay = () => {
      if (!root) return clearInterval(point.t); const t = get(); if (!t || !t.isConnected || !t.offsetParent && t.tagName !== 'svg') { ring.hidden = bub.hidden = true; return; }
      const box = t.closest('.body'); if (box && t !== box) { const x = t.getBoundingClientRect(), y = box.getBoundingClientRect(); if (x.bottom > y.bottom + 2 && x.height < y.height || x.top < y.top - 2) t.scrollIntoView({ block: 'nearest' }); } const r = t.getBoundingClientRect(), p = pc().getBoundingClientRect(), pad = 6; if (!r.width) { ring.hidden = bub.hidden = true; return; } ring.hidden = false; const say = tr((typeof text === 'function' ? text() : text) || ''); bub.hidden = !say;
      const x = r.left - p.left, y = r.top - p.top; Object.assign(ring.style, { left: x - pad + 'px', top: y - pad + 'px', width: r.width + pad * 2 + 'px', height: r.height + pad * 2 + 'px' });
      bub.textContent = say; const bw = bub.offsetWidth, bh = bub.offsetHeight, below = y + r.height + 18, above = y - bh - 18; const up = below + bh > p.height - 8 && above > 0;
      const bx = Math.max(8, Math.min(p.width - bw - 8, x + r.width / 2 - bw / 2)); bub.classList.toggle('up', up); bub.style.left = bx + 'px'; bub.style.top = (up ? above : Math.min(below, p.height - bh - 8)) + 'px'; bub.style.setProperty('--tip', Math.max(16, Math.min(bw - 16, x + r.width / 2 - bx)) + 'px');
    };
    lay(); point.t = setInterval(lay, 80);
  }
  let showing = false;
  async function ghost(moves) {
    if (showing || !root) return; showing = true; const g = $('#ghost', root), dot = $('circle', g), p = pc().getBoundingClientRect(), slow = calm() ? 0 : 1;
    let x = p.width / 2, y = p.height / 2; const at = (d) => { g.style.transition = `transform ${d * slow}ms cubic-bezier(.45,.05,.3,1),opacity .2s`; g.style.transform = `translate(${x}px,${y}px)`; };
    at(0); g.style.opacity = 1; await wait(120);
    const press = async () => { dot.setAttribute('r', 7); await wait(150); dot.setAttribute('r', 0); await wait(130); };
    for (const m of moves) { const t = m.to && m.to(); if (!root) break; if (t) { const r = t.getBoundingClientRect(); x = r.left - p.left + r.width * (m.fx ?? .5); y = r.top - p.top + r.height * (m.fy ?? .5); at(800); await wait(calm() ? 500 : 900); }
      if (!root) break; if (m.act === 'click' || m.act === 'right') await press(); if (m.act === 'dbl') { await press(); await press(); }
      if (m.by) { dot.setAttribute('r', 7); await wait(250); x += m.by[0]; y += m.by[1]; at(1100); await wait(calm() ? 600 : 1250); dot.setAttribute('r', 0); } await wait(350); }
    g.style.opacity = 0; showing = false;
  }

  // ---- pause and leave ------------------------------------------------------------
  function veil(html) { const v = $('#veil', root); v.innerHTML = html ? `<div class="card">${html}</div>` : ''; v.hidden = !html; if (html) $('button,input', v).focus(); else $('#takebreak', root).focus(); return v; }
  function takeBreak(why) {
    const v = veil(`<h2>${why === 'esc' ? tr('Full screen closed') : tr('Take a break?')}</h2><p>${why === 'esc' ? tr('That was the Esc key. Nothing is lost: your windows are just as you left them.') : tr('Your place is saved, so you can pick up where you left off.')}</p>
      ${helper ? `<label for="hcode">${tr('Your helper has asked for a code before leaving')}</label><input id="hcode" inputmode="numeric" autocomplete="off" maxlength="4" placeholder="${tr('4 numbers')}"><p class="hint" id="hmsg" role="status">${tr('Ask whoever is helping you.')}</p>` : ''}
      <div class="row"><button class="btn" id="v-stay">${ICON.play} ${tr('Keep practising')}</button><button class="btn plain" id="v-go">${tr('Leave practice')}</button></div>`);
    Voice.stop(); $('#v-stay', v).onclick = () => { veil(''); if (!Host.isFull) goFull(); emit('back'); };
    $('#v-go', v).onclick = () => { if (helper && $('#hcode', v).value !== helper) { $('#hmsg', v).textContent = tr('That isn\u2019t the code. Ask your helper, or keep practising.'); return; } leave(); };
    const code = $('#hcode', v); if (code) code.onkeydown = e => { if (e.key === 'Enter') $('#v-go', v).click(); };
  }
  const goFull = () => Host.full(true, root);
  function onFs() { if (root && !Host.app && !document.fullscreenElement && !expectExit && $('#veil', root).hidden) takeBreak('esc'); setTimeout(fit, 120); }
  // Slides windows off the pictures on the desktop, when a lesson is about to ask for one.
  function uncover() { const r = $('#icons', root), edge = r.offsetLeft + r.offsetWidth + 10; wins.forEach(w => { if (w.min || !w.max && w.x >= edge) return; w.max = false; w.snap = null; w.w = Math.min(w.w, W() - edge - 8); w.x = Math.max(edge, w.x); place(w); }); }
  const fit = () => root && wins.forEach(w => !w.min && place(w));
  function hostKey(k) {
    if (Hint.on) return k === 'close' ? Hint.close() : null;
    if (!root || !$('#boot', root).hidden) return; if (!$('#veil', root).hidden) return;
    if (k === 'start') menuShow(menu.hidden); if (k === 'close') top ? close(top) : takeBreak();
    if (k === 'switch') { const l = wins.filter(w => !w.min).sort((a, b) => a.z - b.z); if (l.length > 1) focus(l[0]); emit('switch'); }
  }
  function keys(e) {
    if (!root || Hint.on || e.target.closest && e.target.closest('#stuck')) return; emit('key', null, { key: e.key, ctrl: e.ctrlKey || e.metaKey, shift: e.shiftKey, repeat: e.repeat });
    if (e.key === 'Escape') { menuShow(false); $('#ctx', root).hidden = true; const b = top && $('.ask [data-a=back]', top.el); if (b) b.click(); }
    if (e.key === 'Meta' && !e.repeat && !Host.app) { e.preventDefault(); hostKey('start'); }
    if (e.altKey && e.key === 'F4') { e.preventDefault(); if (!Host.app) hostKey('close'); }
    if (e.ctrlKey && /^[+=\-0rwtnpfsoj]$/i.test(e.key) || /^F([1-9]|1[0-2])$/.test(e.key)) { e.preventDefault(); if (/^s$/i.test(e.key) && top && top.app === 'notes') { const b = $('[data-save]', top.el); if (b) b.click(); } }
    if (e.key === 'Tab' && !$('#veil', root).hidden) { const f = [...$('#veil', root).querySelectorAll('button,input')], i = f.indexOf(document.activeElement); e.preventDefault(); f[(i + (e.shiftKey ? -1 : 1) + f.length) % f.length].focus(); }
  }
  // Copy and paste stay inside: the learner's real clipboard is never read or changed.
  const field = () => { const a = document.activeElement; return a && root.contains(a) && /TEXTAREA|INPUT/.test(a.tagName) ? a : null; };
  const chosen = () => { const f = field(); return f ? f.value.slice(f.selectionStart, f.selectionEnd) : String(getSelection()); };
  function copy(cut) { const t = chosen(); if (!t) return emit('copynone'); clip = t; if (cut && field()) document.execCommand('delete'); emit('copy', null, { text: t }); }
  function paste() { const f = field(); if (!clip || !f) return emit('pastenone'); document.execCommand('insertText', false, clip); emit('paste', top && top.app, { text: clip }); }
  const onCopy = e => { if (!root) return; e.preventDefault(); copy(e.type === 'cut'); }, onPaste = e => { if (!root) return; e.preventDefault(); paste(); };
  let ctxAt = 0, eaten = false;   // eaten: this press answered a question, so its click must not open anything
  function other(e) {
    e.preventDefault(); if (Date.now() - ctxAt < 250) return; ctxAt = Date.now(); if (capture) return; emit('other', null, { target: e.target });
    const c = $('#ctx', root), t = e.target.closest('textarea,input,.page'); if (!t || !$('#layer', root).hidden) return; const p = $('.pc', root).getBoundingClientRect(), f = field();
    c.innerHTML = `<button data-c="copy">Copy</button>${t.matches('textarea,input') ? '<button data-c="paste">Paste</button>' : ''}`; c.hidden = false; c.style.left = Math.min(e.clientX - p.left, p.width - 130) + 'px'; c.style.top = Math.min(e.clientY - p.top, p.height - 110) + 'px';
    c.onpointerdown = ev => ev.preventDefault(); c.onclick = ev => { const k = ev.target.dataset.c; if (!k) return; c.hidden = true; if (f) f.focus(); else if (t.matches('textarea,input')) t.focus(); k === 'copy' ? copy() : paste(); };
  }
  function onCapture(e) { if (!root) return; if (e.type === 'pointerdown') { const c = $('#ctx', root); if (!c.hidden && !c.contains(e.target)) c.hidden = true;
    // A press anywhere else puts the Start list away. Start itself does that with its own click.
    if (!menu.hidden && !menu.contains(e.target) && (capture || !e.target.closest('#startbtn,.dock [data-app=start]'))) menuShow(false); } if (e.type === 'click' && eaten) { eaten = false; e.preventDefault(); e.stopPropagation(); return; } if (e.type === 'pointerdown') eaten = false; if (!capture || !$('.pc', root).contains(e.target)) return; e.preventDefault(); e.stopPropagation(); if (e.type === 'pointerdown') { eaten = true; capture(e.target); } }
  // Starting up again: what people mean by turning it off and on.
  async function restart() {
    menuShow(false); point(null); const me = root, b = $('#boot', root); wins.forEach(w => w.el.remove()); wins = []; top = null; running = new Set(); drawBar(); b.hidden = false;
    for (const t of BOOT) { if (root !== me) return; b.innerHTML = `<div>${LOGO}<p>${tr(t)}</p><i></i></div>`; Voice.say(t); await wait(calm() ? 700 : 1700); } if (root !== me) return; b.hidden = true; b.innerHTML = ''; emit('restarted');
  }
  function layer(html) { const l = $('#layer', root); l.classList.remove('under'); root.classList.toggle('playing', /class="play"/.test(html || '')); if (html) menuShow(false); l.hidden = !html; l.innerHTML = html || ''; return l; }
  function freeze(app) { const w = win(app); if (!w) return; w.frozen = true; w.el.classList.add('frozen'); retitle(w, tr('not answering')); $('.body', w.el).addEventListener('pointerdown', () => emit('stuck', app)); }
  function leave(then) {
    clearInterval(point.t); Voice.stop(); timers.forEach(clearInterval); timers = []; expectExit = true; const done = () => { document.removeEventListener('fullscreenchange', onFs); ['copy', 'cut'].forEach(k => document.removeEventListener(k, onCopy)); document.removeEventListener('paste', onPaste); ['pointerdown', 'click'].forEach(k => document.removeEventListener(k, onCapture, true)); Host.onKey = () => {}; capture = null; removeEventListener('keydown', keys, true); removeEventListener('resize', fit); if (root) root.remove(); root = null; menu = null; listeners = []; showing = false; document.body.classList.remove('locked'); expectExit = false; (typeof then === 'function' ? then : onLeave)(); };
    if (Host.app) Host.full(false); if (document.fullscreenElement) document.exitFullscreen().then(done, done); else done();
  }
  function start(opts) {
    if (root) return; root = el(frame()); document.body.append(root); document.body.classList.add('locked'); space = $('#space', root); bar = $('#taskbar', root); menu = $('#startmenu', root);
    wins = []; top = null; seq = 10; look = 'win'; running = new Set(); docs = []; clip = ''; shop = {}; capture = null; helper = opts.helper || null; onLeave = opts.onLeave; listeners = [];
    drawIcons(); drawBar(); timers.push(setInterval(() => root && drawBar(), 30000));
    bar.onclick = barClick; menu.onclick = e => { const b = e.target.closest('button'); if (!b) return; if ('off' in b.dataset) { menuShow(false); if (b.dataset.off === 'restart') return restart(); return takeBreak(); } open(b.dataset.app); };
    space.addEventListener('pointerdown', e => { if (!e.target.closest('.dicon')) root.querySelectorAll('.dicon.sel').forEach(x => x.classList.remove('sel')); });
    $('#takebreak', root).onclick = () => takeBreak(); document.addEventListener('fullscreenchange', onFs); addEventListener('keydown', keys, true); addEventListener('resize', fit); ['copy', 'cut'].forEach(k => document.addEventListener(k, onCopy)); document.addEventListener('paste', onPaste); ['pointerdown', 'click'].forEach(k => document.addEventListener(k, onCapture, true)); $('.pc', root).addEventListener('contextmenu', other); $('.pc', root).addEventListener('pointerup', e => { if (e.button === 2) return other(e); setTimeout(() => { if (!root) return; const t = String(getSelection()).trim(); if (t && e.target.closest && getSelection().anchorNode && $('.pc', root).contains(getSelection().anchorNode)) emit('select', null, { text: t }); }, 0); }); Host.onKey = hostKey;
    const vb = $('#c-voice', root); voiceBtn(vb); vb.onclick = () => { Voice.toggle(); voiceBtn(vb); };
    goFull(); setTimeout(fit, 300);
  }
  return { start, leave, open, emit, snap, menu: menuShow, uncover, get has() { return !!shop.have; }, name: a => APPS[a].name, setClip: t => { clip = t; }, layer, freeze, restart, saveDoc, hostKey, dirty, docs: () => docs, addDoc: (name, text) => { const d = { id: 'd' + (++seq), name, at: 'Documents', type: 'n', text }; docs.push(d); refresh(); return d; }, set capture(f) { capture = f; }, shop: o => { Object.assign(shop, o); drawIcons(); drawBar(); refresh(); }, clear: () => { wins.slice().forEach(w => { w.frozen = false; close(w, true); }); layer(null); docs = []; clip = ''; shop = {}; capture = null; drawIcons(); drawBar(); }, win, setLook, point, ghost, unmin, focus, close, on: f => { listeners.push(f); return () => { listeners = listeners.filter(x => x !== f); }; }, q: s => $(s, root), get look() { return look; }, get wins() { return wins; }, get root() { return root; }, get top() { return top; }, place, toggleMax };
})();
const BOOT = ['Waking up the parts.', 'Fetching the operating system from the cupboard.', 'Laying out a clean, empty desk.'];
