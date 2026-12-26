// The laptop as 3D renders (made by tools/render3d), and the view where one part, or one thing from the living room, can be picked up
// and turned round.
// R3 comes from r3/r3.js: the size of the big picture, and where each part sits in it.
// close: only the laptop, without the space where the keyboard lies.
const laptop3d = (stage, opts, close) => `<svg class="laptop3d" viewBox="0 0 ${close ? R3.lap : R3.w} ${R3.h}" role="${opts ? 'group' : 'img'}" aria-label="${tr('A laptop with its lid off')}"><image href="r3/laptop-${stage}.webp" width="${R3.w}" height="${R3.h}"/>${opts ? R3.order.map(k => {
  const p = R3.parts[k], [bx, by] = p.badge, hull = `M${p.hull.map(x => x.join(' ')).join('L')}z`;
  return `<g class="part ${opts.seen[k] ? 'seen' : ''}" data-k="${k}" tabindex="0" role="button" aria-label="${k}"><image class="lift" href="r3/cut-${k}.webp" x="${p.x}" y="${p.y}" width="${p.w}" height="${p.h}"/><path class="hit" d="${hull}"/>${opts.seen[k] ? `<g transform="translate(${bx} ${by})"><circle r="30" fill="${C.mint}" stroke="${C.ink}" stroke-width="6"/><path d="M-12 0l8 10 16-20" fill="none" stroke="${C.ink}" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/></g>` : ''}</g>`;
}).join('') : ''}</svg>`;
const cutout = k => `<img src="r3/cut-${k}.webp" alt="" draggable="false">`;

const View3D = (() => {
  const LABELS = /* tr */ ['Up close', 'Good to know', 'Look after it'];
  let box, back, sheets, k, turn, tilt, timer, away;
  const cell = R3.cell;

  function draw() {
    const c = $('#v3-pic'), im = sheets[tilt]; if (!c || !im) return;
    if (!im.complete || !im.naturalWidth) { im.onload = draw; return; }
    const i = ((Math.round(turn) % R3.turns) + R3.turns) % R3.turns, g = c.getContext('2d'); g.clearRect(0, 0, cell, cell); g.drawImage(im, (i % R3.cols) * cell, Math.floor(i / R3.cols) * cell, cell, cell, 0, 0, cell, cell); c.dataset.at = tilt + '-' + i;
  }
  const still = () => { clearInterval(timer); timer = 0; };
  const spin = (by, ms = 45) => { still(); timer = setInterval(() => { turn += by; draw(); }, ms); };
  const touched = () => { const h = $('#v3-hint'); if (h) h.classList.add('did'); };
  function nudge(by) { still(); touched(); let n = 5; timer = setInterval(() => { turn += by; draw(); if (!--n) still(); }, 40); }
  const lean = by => { still(); touched(); tilt = Math.max(0, Math.min(sheets.length - 1, tilt + by)); draw(); };

  // Dragging sideways turns the part, dragging down tips its top towards you. Letting go mid-swing keeps it turning for a moment.
  function drag(c) {
    let at = null, speed = 0, tipped = 0;
    c.onpointerdown = e => { still(); touched(); at = [e.clientX, e.clientY]; speed = 0; tipped = 0; c.setPointerCapture(e.pointerId); c.classList.add('held'); };
    c.onpointermove = e => { if (!at) return; const dx = (e.clientX - at[0]) / 13; turn += dx; speed = speed * .5 + dx * .5; tipped += e.clientY - at[1]; at = [e.clientX, e.clientY]; if (Math.abs(tipped) > 55) { tilt = Math.max(0, Math.min(sheets.length - 1, tilt + Math.sign(tipped))); tipped = 0; } draw(); };
    c.onpointerup = c.onpointercancel = () => { if (!at) return; at = null; c.classList.remove('held'); if (Math.abs(speed) > .25 && !matchMedia('(prefers-reduced-motion:reduce)').matches) { let v = Math.max(-1.6, Math.min(1.6, speed)); timer = setInterval(() => { v *= .94; turn += v; draw(); if (Math.abs(v) < .06) still(); }, 30); } };
    c.onkeydown = e => { const f = { ArrowLeft: () => nudge(-1), ArrowRight: () => nudge(1), ArrowUp: () => lean(-1), ArrowDown: () => lean(1) }[e.key]; if (f) { e.preventDefault(); f(); } };
  }

  // open('fan', { name, fact, more: [up to three lines], back: 'Back to ...', next: 'chip' or nothing, onnext, onclose })
  function open(part, o) {
    close(true); k = part; away = o.onclose; back = document.activeElement; turn = 0; tilt = 1; sheets = [0, 1, 2].map(h => { const im = new Image(); im.src = `r3/spin-${k}-${h}.webp`; return im; });
    box = document.createElement('div'); box.id = 'v3'; box.innerHTML = `<div class="v3card" role="dialog" aria-modal="true" aria-labelledby="v3-name"><div class="v3stage"><canvas id="v3-pic" width="${cell}" height="${cell}" tabindex="0" role="img" aria-label="${o.name}. ${tr('Drag it to turn it round')}"></canvas>
      <div class="v3turn"><button class="btn" id="v3-left" aria-label="${tr('Turn it left')}">${ICON.back}</button><span id="v3-hint">${HAND}${tr('Drag it to turn it round')}</span><button class="btn" id="v3-right" aria-label="${tr('Turn it right')}">${ICON.next}</button></div></div>
      <div class="v3facts"><h2 id="v3-name">${o.name}</h2><p class="v3main">${o.fact}</p><dl>${o.more.map((m, i) => `<div><dt>${tr(LABELS[i])}</dt><dd>${m}</dd></div>`).join('')}</dl><div class="row"><button class="btn go big" id="v3-close">${ICON.back} ${o.back || tr('Back to the laptop')}</button>${o.next ? `<button class="btn big" id="v3-next">${tr('Next part')} ${ICON.next}</button>` : ''}</div></div></div>`;
    document.body.append(box); document.body.classList.add('locked'); drag($('#v3-pic')); draw();
    $('#v3-left').onclick = () => nudge(-1); $('#v3-right').onclick = () => nudge(1); $('#v3-close').onclick = () => close(); if (o.next) $('#v3-next').onclick = o.onnext;
    box.onpointerdown = e => { if (e.target === box) close(); };
    box.onkeydown = e => { if (e.key === 'Escape') close(); if (e.key !== 'Tab') return; const f = $$('canvas,button', box), i = f.indexOf(document.activeElement); if (e.shiftKey ? i <= 0 : i === f.length - 1) { e.preventDefault(); f[e.shiftKey ? f.length - 1 : 0].focus(); } };
    $('#v3-close').focus({ preventScroll: true }); if (!matchMedia('(prefers-reduced-motion:reduce)').matches) spin(1, 90);
    Voice.say(o.name, o.fact, ...o.more);
  }
  function close(quiet) {
    still(); if (!box) return; box.remove(); box = null; document.body.classList.remove('locked'); if (quiet) return;
    Voice.stop(); const f = away; away = null; if (f) f(); else if (back && back.isConnected) back.focus({ preventScroll: true });
  }
  return { open, close, get on() { return !!box; }, get part() { return k; } };
})();
