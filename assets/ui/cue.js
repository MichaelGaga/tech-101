// Shows a new learner what can be pressed: it glows, and a small hand taps the first one, until they press something.
const HAND = '<svg class="hand" viewBox="0 0 40 46" aria-hidden="true"><path d="M13 24V7.500a3.700 3.700 0 0 1 7.400 0V19l9.600 2.300c3 .7 4.900 3.200 4.600 6.300l-1 9.400c-.4 4-3.500 6.500-7.500 6.500h-6.600c-2.600 0-4.800-1-6.400-3.100L4.800 29.700c-1.500-2-1-4.300.8-5.500 1.700-1.100 3.800-.8 5.200.8z" fill="#fff" stroke="#23163a" stroke-width="2.800" stroke-linejoin="round"/></svg>';
const Cue = (() => {
  // What still wants pressing on each kind of lesson screen. The first line that finds something is used.
  const WHAT = {
    room: ['.thing:not(.did)'], three: ['#run'], order: ['.opts button'], check: ['#q-next', '.opts button:not(:disabled)'], sort: ['#q-next', '.bins button:not(:disabled)'], you: ['.ticks [aria-pressed=false]'], same: ['.devs [aria-pressed=false]'],
    parts: ['.part:not(.seen)'], fix: ['.partstray button'], desk: ['.cup [data-i]'], lights: ['#lt'], robot: ['#rgo:not(:disabled)', '.opts button'], layers4: ['.stack button:not(.did)'], tools: ['.toolgrid button:not(.on)'], house: ['.sws .switch'], journey: ['#send'], seven: ['#step7:not(:disabled)'], signs: ['.mailbox button:not(.hit)'], pass: ['.passes button:not(:disabled)']
  };
  // Answers to a question all glow the same. A hand on one of them would look like a hint.
  const ANSWERS = '.opts button, .bins button, .partstray button, .mailbox button, .passes button';
  let kind = '', pressed = false, wait = 0; const main = () => document.querySelector('#main');
  function show() {
    wait = 0; document.querySelectorAll('.cue').forEach(x => x.classList.remove('cue')); document.querySelectorAll('.taphere').forEach(x => x.remove());
    const next = document.querySelector('#l-next'), home = document.querySelector('#h-next, #pr-next, #d-next'); let list = [];
    if (next && !next.disabled && !document.querySelector('#q-next')) list = [next];
    else if (next) { for (const s of WHAT[kind] || []) { list = [...main().querySelectorAll(s)]; if (list.length) break; } if (kind === 'desk' && !list.length) list = [...main().querySelectorAll('[data-o]')]; }
    else if (home) list = [home];
    list.forEach(x => x.classList.add('cue')); if (!pressed && list[0] && !list[0].matches(ANSWERS)) hand(list[0]); reveal(list);
  }
  // On a low screen the thing to press next, or the words that answer a press, can end up behind the bar at the bottom. Bring them up.
  function reveal(list) {
    const bar = document.querySelector('.lfoot'); if (!bar || View3D.on) return; const next = list.filter(x => !bar.contains(x)), words = pressed ? [...main().querySelectorAll('.why, .say3')] : [];
    const at = [...(next[0] && next[0].matches(ANSWERS) ? next : next.slice(0, 1)), ...words].map(x => x.getBoundingClientRect()).filter(r => r.width); if (!at.length) return;
    const under = Math.max(...at.map(r => r.bottom)) - bar.getBoundingClientRect().top + 14, room = Math.min(...at.map(r => r.top)) - 8;
    if (under > 14 && room > 0) scrollBy({ top: Math.min(under, room), behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  }
  function hand(x) {
    const r = x.getBoundingClientRect(), m = main().getBoundingClientRect(); if (!r.width) return; const h = document.createElement('i'); h.className = 'taphere'; h.innerHTML = HAND;
    h.style.left = Math.min(r.left + r.width * (r.width > 220 ? .82 : .62), innerWidth - 60) - m.left + 'px'; h.style.top = r.top + r.height * .55 - m.top + 'px'; main().append(h);
  }
  const soon = () => { if (!wait) wait = setTimeout(show, 30); };
  function start() { new MutationObserver(l => { if (l.some(x => ![...x.addedNodes, ...x.removedNodes].every(n => n.className === 'taphere') || x.type === 'attributes')) soon(); }).observe(main(), { childList: true, subtree: true, attributes: true, attributeFilter: ['disabled'] }); main().addEventListener('click', () => { pressed = true; soon(); }, true); addEventListener('resize', soon); }
  return { start, screen(k) { kind = k; pressed = false; soon(); }, soon };
})();
