// Tech 101: the screens around the lessons.
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const main = $('#main'), isDone = id => store.list().includes(id);
const nextUp = part => ALL.find(l => !isDone(l.id) && (!part || l.part === part));
const helperCode = () => store.get('helper') === '1' ? store.get('code') || '' : '';
const go = v => { if (location.hash === '#' + v) route(); else location.hash = v; };
const play = l => l.part === 'ideas' ? go('lesson-' + l.id) : Tour.start(l.id, helperCode(), route);

function home() {
  const n = nextUp(), d = store.list().length, started = n && (+store.get('at-' + n.id) || 0) > 0;
  main.innerHTML = `<section class="hero"><div class="wrap herotext"><div><h1>You already use computers every day</h1><p>There are six of them in this room. We will find them, see how they think, then practise on one that can\u2019t break.</p></div>
    <div class="nextbox"><small>${d || started ? 'Carry on with' : 'Start here'}</small><b>${n ? n.title : 'You have done the lot'}</b><button class="btn go big" id="h-next">${n ? (d || started ? 'Carry on' : 'Start the first lesson') : 'Play on the practice computer'} ${ICON.next}</button><span>${n ? `About ${n.mins} minutes. Stop whenever you like.` : 'Come back to any lesson whenever you want.'}</span></div></div>${room(false)}</section>
    <section class="parts"><div class="wrap two">${COURSE.map(p => { const all = ALL.filter(l => l.part === p.part), done = all.filter(l => isDone(l.id)).length; return `<a class="partcard ${p.part}" href="#lessons-${p.part}"><h2>${p.name}</h2><p>${p.line}</p><div class="bar" role="img" aria-label="${done} of ${all.length} lessons done"><i style="width:${done / all.length * 100}%"></i></div><span>${done} of ${all.length} lessons done</span></a>`; }).join('')}</div></section>`;
  $('#h-next').onclick = () => n ? play(n) : Tour.start('free', helperCode(), route);
}

function lessons(part) {
  main.innerHTML = `<section class="wrap page"><h1>All the lessons</h1><p class="lead">Twenty-two short ones. Ideas first, then practice. Going in order works best, but nothing is locked.</p>
    ${COURSE.map(p => `<section class="course ${p.part}" id="part-${p.part}"><header><h2>${p.name}</h2><p>${p.line}</p></header>${p.groups.map(g => `<div class="group"><h3>${g.name}</h3><div class="cards">${g.lessons.map(l => lessonCard(l, p)).join('')}</div></div>`).join('')}</section>`).join('')}</section>`;
  main.onclick = e => { const s = e.target.closest('[data-start]'); if (s) play(ALL.find(l => l.id === s.dataset.start)); };
  if (part) { const t = $('#part-' + part); t && t.scrollIntoView(); }
}
function lessonCard(l, p) {
  const n = ALL.filter(x => x.part === p.part).findIndex(x => x.id === l.id) + 1, up = nextUp(), now = up && up.id === l.id, did = isDone(l.id);
  return `<article class="lesson ${now ? 'ready' : ''}"><header><span class="num ${did ? 'did' : ''}">${did ? ICON.tick : n}</span><h4>${l.title}</h4><small>${l.mins} min</small></header><p>${l.teaches}</p><button class="btn ${now ? 'go' : 'plain'}" data-start="${l.id}" aria-label="${did ? 'Do it again' : 'Start'}: ${l.title}">${did ? 'Do it again' : 'Start'} ${ICON.next}</button></article>`;
}

function practice() {
  const n = nextUp('practice');
  main.innerHTML = `<section class="practicepage"><div class="wrap split"><div><h1>The practice computer</h1><p class="lead">A pretend computer that fills your whole screen. The windows are real windows: they move, shrink, fill the screen and close. Nothing you do in there touches your own computer.</p>
    <div class="choices">${n ? `<button class="btn go big" id="pr-next">${n.title} ${ICON.next}</button>` : ''}<button class="btn big" id="pr-free">Play on my own</button><a class="btn big" href="#lessons-practice">Pick a practice lesson</a></div>
    <div class="exitnote"><span class="btn breakbtn fake">${ICON.pause}<span>Take a break</span></span><p>This button stays at the top the whole time. Press it to stop. Your place is saved.</p></div></div>
    <div class="screenpic" aria-hidden="true"><div class="mini"><i class="mt">${LOGO}<b>Move the window</b><em></em></i><div class="mw a"><i></i></div><div class="mw b"><i></i><p></p><p></p><p></p></div><i class="mb"></i></div><i class="stand"></i></div></div></section>`;
  if (n) $('#pr-next').onclick = () => play(n); $('#pr-free').onclick = () => Tour.start('free', helperCode(), route);
}

function helpers() {
  const rows = [['Take a break, always at the top right', 'Stops the lesson and asks once: keep practising, or leave. The place is saved.', 'way'], ['The Windows key', 'Opens the pretend Start menu, not the real one. So a slip becomes part of the lesson.', 'kept'], ['Alt and Tab, or Alt and F4', 'Stay inside the practice computer.', 'kept'], ['Ctrl, Alt and Delete', 'Always works. Windows keeps it for itself, and no ordinary app can take it. It is the emergency door.', 'way'], ['The power button', 'Hold it down and the computer turns off, as always.', 'way']];
  main.innerHTML = `<section class="wrap page notes"><h1>For helpers</h1><p class="lead">For whoever is sitting beside the learner.</p>
    <section><h2>Getting in and out of practice</h2><p>${Host.app ? 'Practice fills the whole screen, so nobody falls out of it by accident. Nobody is trapped either.' : 'The Windows app fills the whole screen, so nobody falls out of it by accident. In a web browser, like now, Esc and the Windows key can still get out.'}</p><ul class="keys2">${rows.map(r => `<li class="${r[2]}"><b>${r[0]}</b><span>${r[1]}</span><em>${r[2] === 'way' ? 'A way out' : 'Stays in'}</em></li>`).join('')}</ul>
    <div class="coderow"><label class="switch"><input type="checkbox" id="helper" ${store.get('helper') === '1' ? 'checked' : ''}><i></i><span><b>Ask for a code before leaving</b>For a class or a library. Off unless you turn it on.</span></label><div id="codebox" ${store.get('helper') === '1' ? '' : 'hidden'}><label for="code">Your code, 4 numbers</label><input id="code" inputmode="numeric" maxlength="4" autocomplete="off" value="${/^\d{4}$/.test(store.get('code') || '') ? store.get('code') : ''}"><span id="codemsg" role="status"></span></div></div></section>
    <section><h2>Sitting beside somebody</h2><div class="build"><div><h3>Hands in your lap</h3><p>Let them hold the mouse, even when it is slow. That is how it sticks.</p></div><div><h3>Let them get it wrong</h3><p>Nothing in here can break, and every step can be put right. Give it ten seconds before you speak.</p></div><div><h3>One lesson at a time</h3><p>They take a few minutes each. Stopping while it is still going well is better than finishing tired.</p></div></div></section>
    <section class="cols">${Host.app ? `<div><h2>Updates</h2><p>You have Tech 101 ${Host.version}. It looks for a newer one when it opens.</p><button class="btn" id="upd">Check for updates</button></div>` : ''}<div><h2>A new learner</h2><p>Forgets every finished lesson, so somebody else can start from the beginning.</p><button class="btn" id="wipe">Start from the beginning</button><div id="sure" hidden><p><b>Forget all the finished lessons?</b></p><button class="btn go" id="wipe2">Yes, forget them</button> <button class="btn" id="wipe3">No, keep them</button></div><p id="wiped" role="status"></p></div></section></section>`;
  const code = $('#code'), tell = () => { const ok = /^\d{4}$/.test(code.value); $('#codemsg').textContent = ok ? 'Saved. Practice will ask for it.' : 'Type 4 numbers. Until then, practice won\u2019t ask.'; store.set('code', ok ? code.value : ''); };
  $('#helper').onchange = e => { store.set('helper', e.target.checked ? '1' : '0'); $('#codebox').hidden = !e.target.checked; if (e.target.checked) { tell(); code.focus(); } }; code.oninput = tell;
  $('#wipe').onclick = () => { $('#sure').hidden = false; $('#wipe').hidden = true; $('#wipe3').focus(); }; const back = m => { $('#sure').hidden = true; $('#wipe').hidden = false; $('#wiped').textContent = m; $('#wipe').focus(); };
  $('#wipe2').onclick = () => { store.wipe(); Lesson.reset(); $('#helper').checked = false; $('#codebox').hidden = true; back('Done. It is ready for somebody new.'); }; $('#wipe3').onclick = () => back(''); const u = $('#upd'); if (u) u.onclick = () => Host.updates();
}

const VIEWS = { home, lessons: () => lessons(), 'lessons-ideas': () => lessons('ideas'), 'lessons-practice': () => lessons('practice'), practice, helpers };
function route() {
  let v = location.hash.slice(1), m = /^(lesson|done)-(i\d+)$/.exec(v); if (m && !IDEAS[m[2]]) m = null; if (!m && !VIEWS[v]) v = 'home'; Voice.stop(); main.onclick = null;
  if (m) m[1] === 'lesson' ? Lesson.open(m[2]) : Lesson.finished(m[2]); else VIEWS[v]();
  const tab = m || v.startsWith('lessons') ? 'lessons' : v; $$('#tabs a').forEach(a => a.getAttribute('href') === '#' + tab ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current')); if (!v.startsWith('lessons-')) scrollTo(0, 0);
}
let size = 0; const setSize = n => { size = Math.max(0, Math.min(3, n)); store.set('size', size); document.documentElement.style.fontSize = [100, 112, 125, 140][size] + '%'; $('#smaller').disabled = size === 0; $('#bigger').disabled = size === 3; };
const voiceBtn = b => { b.hidden = !Voice.ok; b.setAttribute('aria-pressed', Voice.on); b.innerHTML = `${ICON.sound}<span>${Voice.on ? 'Reading aloud' : 'Read to me'}</span>`; };
Host.ready.then(() => Voice.load()).then(() => {
  $('#logo').innerHTML = LOGO + '<b>Tech 101</b>'; $('#smaller').onclick = () => setSize(size - 1); $('#bigger').onclick = () => setSize(size + 1); setSize(+store.get('size') || 0);
  voiceBtn($('#voice')); $('#voice').onclick = () => { Voice.toggle(); voiceBtn($('#voice')); }; addEventListener('hashchange', route); route(); document.body.dataset.ready = '1';
});
