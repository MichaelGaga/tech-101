// Tech 101: the screens around the lessons.
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const main = $('#main'), isDone = id => store.list().includes(id);
const nextUp = part => ALL.find(l => !isDone(l.id) && (!part || l.part === part));
const helperCode = () => store.get('helper') === '1' ? store.get('code') || '' : '';
const go = v => { if (location.hash === '#' + v) route(); else location.hash = v; };
const play = l => l.part === 'ideas' ? go('lesson-' + l.id) : Tour.start(l.id, helperCode(), route);

function home() {
  const n = nextUp(), d = store.list().length, started = n && (+store.get('at-' + n.id) || 0) > 0;
  main.innerHTML = `<section class="hero"><div class="wrap herotext"><div><h1>${tr('You already use computers every day')}</h1><p>${tr('There are six of them in this room. We will find them, see how they think, then practise on one that can\u2019t break.')}</p></div>
    <div class="nextbox"><small>${d || started ? tr('Carry on with') : tr('Start here')}</small><b>${n ? n.title : tr('You have done the lot')}</b><button class="btn go big" id="h-next">${n ? (d || started ? tr('Carry on') : tr('Start the first lesson')) : tr('Play on the practice computer')} ${ICON.next}</button><span>${n ? tr('About {0} minutes. Stop whenever you like.', n.mins) : tr('Come back to any lesson whenever you want.')}</span></div></div>${room(false)}</section>
    <section class="parts"><div class="wrap two">${COURSE.map(p => { const all = ALL.filter(l => l.part === p.part), done = all.filter(l => isDone(l.id)).length; return `<a class="partcard ${p.part}" href="#lessons-${p.part}"><h2>${p.name}</h2><p>${p.line}</p><div class="bar" role="img" aria-label="${tr('{0} of {1} lessons done', done, all.length)}"><i style="width:${done / all.length * 100}%"></i></div><span>${tr('{0} of {1} lessons done', done, all.length)}</span></a>`; }).join('')}</div></section>`;
  $('#h-next').onclick = () => n ? play(n) : Tour.start('free', helperCode(), route);
}

function lessons(part) {
  main.innerHTML = `<section class="wrap page"><h1>${tr('All the lessons')}</h1><p class="lead">${tr('Twenty-two short ones. Ideas first, then practice. Going in order works best, but nothing is locked.')}</p>
    ${COURSE.map(p => `<section class="course ${p.part}" id="part-${p.part}"><header><h2>${p.name}</h2><p>${p.line}</p></header>${p.groups.map(g => `<div class="group"><h3>${g.name}</h3><div class="cards">${g.lessons.map(l => lessonCard(l, p)).join('')}</div></div>`).join('')}</section>`).join('')}</section>`;
  main.onclick = e => { const s = e.target.closest('[data-start]'); if (s) play(ALL.find(l => l.id === s.dataset.start)); };
  if (part) { const t = $('#part-' + part); t && t.scrollIntoView(); }
}
function lessonCard(l, p) {
  const n = ALL.filter(x => x.part === p.part).findIndex(x => x.id === l.id) + 1, up = nextUp(), now = up && up.id === l.id, did = isDone(l.id);
  return `<article class="lesson ${now ? 'ready' : ''}"><header><span class="num ${did ? 'did' : ''}">${did ? ICON.tick : n}</span><h4>${l.title}</h4><small>${tr('{0} min', l.mins)}</small></header><p>${l.teaches}</p><button class="btn ${now ? 'go' : 'plain'}" data-start="${l.id}" aria-label="${did ? tr('Do it again') : tr('Start')}: ${l.title}">${did ? tr('Do it again') : tr('Start')} ${ICON.next}</button></article>`;
}

function practice() {
  const n = nextUp('practice');
  main.innerHTML = `<section class="practicepage"><div class="wrap split"><div><h1>${tr('The practice computer')}</h1><p class="lead">${tr('A pretend computer that fills your whole screen. The windows are real windows: they move, shrink, fill the screen and close. Nothing you do in there touches your own computer.')}</p>
    <div class="choices">${n ? `<button class="btn go big" id="pr-next">${n.title} ${ICON.next}</button>` : ''}<button class="btn big" id="pr-free">${tr('Play on my own')}</button><a class="btn big" href="#lessons-practice">${tr('Pick a practice lesson')}</a></div>
    <div class="exitnote"><span class="btn breakbtn fake">${ICON.pause}<span>${tr('Take a break')}</span></span><p>${tr('This button stays at the top the whole time. Press it to stop. Your place is saved.')}</p></div></div>
    <div class="screenpic" aria-hidden="true"><div class="mini"><i class="mt">${LOGO}<b>${tr('Move the window')}</b><em></em></i><div class="mw a"><i></i></div><div class="mw b"><i></i><p></p><p></p><p></p></div><i class="mb"></i></div><i class="stand"></i></div></div></section>`;
  if (n) $('#pr-next').onclick = () => play(n); $('#pr-free').onclick = () => Tour.start('free', helperCode(), route);
}

function helpers() {
  const rows = /* tr */ [['Take a break, always at the top right', 'Stops the lesson and asks once: keep practising, or leave. The place is saved.', 'way'], ['The Windows key', 'Opens the pretend Start menu, not the real one. So a slip becomes part of the lesson.', 'kept'], ['Alt and Tab, or Alt and F4', 'Stay inside the practice computer.', 'kept'], ['Ctrl, Alt and Delete', 'Always works. Windows keeps it for itself, and no ordinary app can take it. It is the emergency door.', 'way'], ['The power button', 'Hold it down and the computer turns off, as always.', 'way']];
  main.innerHTML = `<section class="wrap page notes"><h1>${tr('For helpers')}</h1><p class="lead">${tr('For whoever is sitting beside the learner.')}</p>
    <section><h2>${tr('Getting in and out of practice')}</h2><p>${Host.app ? tr('Practice fills the whole screen, so nobody falls out of it by accident. Nobody is trapped either.') : tr('The Windows app fills the whole screen, so nobody falls out of it by accident. In a web browser, like now, Esc and the Windows key can still get out.')}</p><ul class="keys2">${rows.map(r => `<li class="${r[2]}"><b>${tr(r[0])}</b><span>${tr(r[1])}</span><em>${r[2] === 'way' ? tr('A way out') : tr('Stays in')}</em></li>`).join('')}</ul>
    <div class="coderow"><label class="switch"><input type="checkbox" id="helper" ${store.get('helper') === '1' ? 'checked' : ''}><i></i><span><b>${tr('Ask for a code before leaving')}</b>${tr('For a class or a library. Off unless you turn it on.')}</span></label><div id="codebox" ${store.get('helper') === '1' ? '' : 'hidden'}><label for="code">${tr('Your code, 4 numbers')}</label><input id="code" inputmode="numeric" maxlength="4" autocomplete="off" value="${/^\d{4}$/.test(store.get('code') || '') ? store.get('code') : ''}"><span id="codemsg" role="status"></span></div></div></section>
    <section><h2>${tr('Sitting beside somebody')}</h2><div class="build"><div><h3>${tr('Hands in your lap')}</h3><p>${tr('Let them hold the mouse, even when it is slow. That is how it sticks.')}</p></div><div><h3>${tr('Let them get it wrong')}</h3><p>${tr('Nothing in here can break, and every step can be put right. Give it ten seconds before you speak.')}</p></div><div><h3>${tr('One lesson at a time')}</h3><p>${tr('They take a few minutes each. Stopping while it is still going well is better than finishing tired.')}</p></div></div></section>
    <section class="cols">${Host.app ? `<div><h2>${tr('Updates')}</h2><p>${tr('You have Tech 101 {0}. It looks for a newer one when it opens.', Host.version)}</p><button class="btn" id="upd">${tr('Check for updates')}</button></div>` : ''}<div><h2>${tr('A new learner')}</h2><p>${tr('Forgets every finished lesson, so somebody else can start from the beginning.')}</p><button class="btn" id="wipe">${tr('Start from the beginning')}</button><div id="sure" hidden><p><b>${tr('Forget all the finished lessons?')}</b></p><button class="btn go" id="wipe2">${tr('Yes, forget them')}</button> <button class="btn" id="wipe3">${tr('No, keep them')}</button></div><p id="wiped" role="status"></p></div></section></section>`;
  const code = $('#code'), tell = () => { const ok = /^\d{4}$/.test(code.value); $('#codemsg').textContent = ok ? tr('Saved. Practice will ask for it.') : tr('Type 4 numbers. Until then, practice won\u2019t ask.'); store.set('code', ok ? code.value : ''); };
  $('#helper').onchange = e => { store.set('helper', e.target.checked ? '1' : '0'); $('#codebox').hidden = !e.target.checked; if (e.target.checked) { tell(); code.focus(); } }; code.oninput = tell;
  $('#wipe').onclick = () => { $('#sure').hidden = false; $('#wipe').hidden = true; $('#wipe3').focus(); }; const back = m => { $('#sure').hidden = true; $('#wipe').hidden = false; $('#wiped').textContent = m; $('#wipe').focus(); };
  $('#wipe2').onclick = () => { store.wipe(); Lesson.reset(); $('#helper').checked = false; $('#codebox').hidden = true; back(tr('Done. It is ready for somebody new.')); }; $('#wipe3').onclick = () => back(''); const u = $('#upd'); if (u) u.onclick = () => Host.updates();
}

// The first question: which language? Asked once. After that it is a menu at the top (langMenu).
const FLAG = { en: '<svg class="flag" viewBox="0 0 60 40" aria-hidden="true"><path fill="#012169" d="M0 0h60v40H0z"/><path d="M0 0l60 40M60 0L0 40" stroke="#fff" stroke-width="8"/><path d="M0 0l60 40M60 0L0 40" stroke="#c8102e" stroke-width="3"/><path d="M30 0v40M0 20h60" stroke="#fff" stroke-width="13"/><path d="M30 0v40M0 20h60" stroke="#c8102e" stroke-width="8"/></svg>',
  sn: `<svg class="flag" viewBox="0 0 70 47" aria-hidden="true">${['#319208', '#ffd200', '#de2010', '#000', '#de2010', '#ffd200', '#319208'].map((c, i) => `<path fill="${c}" d="M0 ${i * 6.7}h70v7H0z"/>`).join('')}<path d="M0 0l32 23.500L0 47z" fill="#fff" stroke="#000" stroke-width="1.500"/><path d="M11 14l2.300 6.500h6.900l-5.500 4.200 2 6.700-5.700-4-5.700 4 2-6.700-5.500-4.200h6.900z" fill="#de2010"/></svg>` };
function language() {
  main.innerHTML = `<section class="langpage"><div class="wrap"><div class="bigface">${LOGO}</div><h1><span lang="en">Which language would you like?</span><span lang="sn">Ungada mutauro upi?</span></h1><div class="langs"><button data-lang="en" lang="en" aria-pressed="${Lang.code === 'en' && !!store.get('lang')}">${FLAG.en}<b>English</b><span>Learn about computers in English</span></button><button data-lang="sn" lang="sn" aria-pressed="${Lang.code === 'sn'}">${FLAG.sn}<b>ChiShona</b><span>Dzidzai nezvemakombiyuta neChiShona</span></button></div><p class="fine"><span lang="en">You can change it at any time, at the top of the screen.</span> <span lang="sn">Munogona kuchinja chero nguva, kumusoro kwesikirini.</span></p></div></section>`;
  $$('.langs button').forEach(b => b.onclick = () => { store.set('lang', b.dataset.lang); speak(b.dataset.lang); go('home'); });
}
function speak(code) {   // put the whole app into one language
  Voice.stop(); Lang.set(code); Host.language(code); const l = $('#logo'); l.innerHTML = LOGO + '<b>Tech 101</b>'; l.setAttribute('aria-label', tr('Tech 101, home')); $('#tabs').setAttribute('aria-label', tr('Pages'));
  ['Home', 'Lessons', 'Practice computer', 'For helpers'].forEach((x, i) => { $$('#tabs a')[i].textContent = tr(x); }); $('#smaller').setAttribute('aria-label', tr('Smaller text')); $('#bigger').setAttribute('aria-label', tr('Bigger text'));
  $('#lang').innerHTML = FLAG[code] + `<span>${Lang.NAMES[code]}</span><i class="caret"></i>`; $('#langmenu').setAttribute('aria-label', tr('Change the language'));
  $('#langmenu').innerHTML = Object.entries(Lang.NAMES).map(([c, n]) => `<button role="menuitemradio" tabindex="-1" data-lang="${c}" lang="${c}" aria-checked="${c === code}">${FLAG[c]}<span>${n}</span>${c === code ? ICON.tick : ''}</button>`).join('');
  $('#lang').setAttribute('aria-label', `${Lang.NAMES[code]}. ${tr('Change the language')}`); voiceBtn($('#voice'));
}

// The language button at the top: press it, pick one, and the page you are on changes there and then.
function langMenu() {
  const b = $('#lang'), m = $('#langmenu'), items = () => $$('#langmenu button'), open = on => { m.hidden = !on; b.setAttribute('aria-expanded', on); if (on) (items().find(x => x.getAttribute('aria-checked') === 'true') || items()[0]).focus(); };
  b.onclick = () => open(m.hidden);
  b.onkeydown = e => { if (e.key === 'ArrowDown' && m.hidden) { e.preventDefault(); open(true); } };
  m.onclick = e => { const x = e.target.closest('[data-lang]'); if (!x) return; open(false); if (x.dataset.lang !== Lang.code) { const y = scrollY; store.set('lang', x.dataset.lang); speak(x.dataset.lang); route(); scrollTo(0, y); } b.focus(); };
  m.onkeydown = e => {
    const l = items(), i = l.indexOf(document.activeElement), to = { ArrowDown: i + 1, ArrowUp: i - 1, Home: 0, End: l.length - 1 }[e.key];
    if (to !== undefined) { e.preventDefault(); l[(to + l.length) % l.length].focus(); } else if (e.key === 'Escape') { open(false); b.focus(); } else if (e.key === 'Tab') open(false);
  };
  addEventListener('pointerdown', e => { if (!m.hidden && !e.target.closest('.langpick')) open(false); });
}

const VIEWS = { language, home, lessons: () => lessons(), 'lessons-ideas': () => lessons('ideas'), 'lessons-practice': () => lessons('practice'), practice, helpers };
function route() {
  let v = location.hash.slice(1), m = /^(lesson|done)-(i\d+)$/.exec(v); if (m && !IDEAS[m[2]]) m = null; if (!m && !VIEWS[v]) v = 'home'; if (!store.get('lang')) { v = 'language'; m = null; } Voice.stop(); main.onclick = null;
  if (m) m[1] === 'lesson' ? Lesson.open(m[2]) : Lesson.finished(m[2]); else VIEWS[v]();
  document.body.classList.toggle('asking', !store.get('lang')); const tab = m || v.startsWith('lessons') ? 'lessons' : v; $$('#tabs a').forEach(a => a.getAttribute('href') === '#' + tab ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current')); if (!v.startsWith('lessons-')) scrollTo(0, 0);
}
let size = 0; const setSize = n => { size = Math.max(0, Math.min(3, n)); store.set('size', size); document.documentElement.style.fontSize = [100, 112, 125, 140][size] + '%'; $('#smaller').disabled = size === 0; $('#bigger').disabled = size === 3; };
const voiceBtn = b => { b.hidden = !Voice.ok; b.setAttribute('aria-pressed', Voice.on); b.innerHTML = `${ICON.sound}<span>${Voice.on ? tr('Reading aloud') : tr('Read to me')}</span>`; };
Host.ready.then(() => Voice.load()).then(() => {
  [COURSE, ALL, IDEAS, ROOM_FACTS, THREE, CHECKS, LAYERS].forEach(Lang.watch); speak(store.get('lang') || 'en'); $('#smaller').onclick = () => setSize(size - 1); $('#bigger').onclick = () => setSize(size + 1); setSize(+store.get('size') || 0);
  langMenu(); $('#voice').onclick = () => { Voice.toggle(); voiceBtn($('#voice')); }; addEventListener('hashchange', route); route(); document.body.dataset.ready = '1';
});
