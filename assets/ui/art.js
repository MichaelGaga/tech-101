// Tech 101: every picture is drawn here in code. No outside artwork.
const C = { ink: '#23163a', sun: '#ffcf3f', tom: '#ff6a4d', mint: '#8fe0c4', lil: '#c9b6ff', vio: '#6b45c6', sky: '#a9e2f5', cream: '#fff4d2', wood: '#c8743a', wood2: '#a85a28', floor: '#ef9350' };

// The 3D pictures, made by tools/render3d. T3 comes from r3/things.js: how big each one is, and where things sit in the big ones.
const pic3 = (k, cls = 'only', alt = '') => `<img class="${cls}" src="r3/t-${k}.webp" width="${T3.size[k][0]}" height="${T3.size[k][1]}" alt="${alt}" draggable="false">`;
const only = k => pic3(k);
const fetch3 = (...ks) => { if (typeof Image !== 'undefined') ks.forEach(k => { new Image().src = `r3/t-${k}.webp`; }); };

// The living room. In the lesson every thing in it can be pressed: its own picture lights up on top of the big one.
function room(tappable) {
  const [w, h] = T3.size.room; if (!tappable) return pic3('room', 'room', tr('A living room full of everyday things: a TV, a phone, a bank card, a microwave, a washing machine and a car outside'));
  return `<svg class="room" viewBox="0 0 ${w} ${h}" preserveAspectRatio="xMidYMax meet" role="group" aria-label="${tr('A living room')}"><image href="r3/t-room.webp" width="${w}" height="${h}"/>${Object.entries(T3.room).map(([k, p]) => `<g class="part thing" id="thing-${k}" data-k="${k}" tabindex="0" role="button" aria-label="${k}"><image class="lift" href="r3/t-room-${k}.webp" x="${p.x}" y="${p.y}" width="${p.w}" height="${p.h}"/><path class="hit" d="M${p.hull.map(x => x.join(' ')).join('L')}z"/><g transform="translate(${p.mark}) scale(2)"><g class="mark"></g></g></g>`).join('')}</svg>`;
}

// Small line icons for buttons. One stroke, same weight.
const I = (d, extra = '') => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linecap="round" stroke-linejoin="round" ${extra}>${d}</svg>`;
const ICON = {
  next: I('<path d="M5 12h14M13 6l6 6-6 6"/>'), back: I('<path d="M19 12H5M11 6l-6 6 6 6"/>'), tick: I('<path d="M5 13l5 5L19 7"/>'), cross: I('<path d="M6 6l12 12M18 6L6 18"/>'),
  pause: I('<path d="M8 5v14M16 5v14"/>'), eye: I('<path d="M2 12q10-14 20 0-10 14-20 0z"/><circle cx="12" cy="12" r="3"/>'), play: I('<path d="M7 4l13 8-13 8z"/>'),
  min: I('<path d="M5 18h14"/>'), max: I('<rect x="5" y="5" width="14" height="14" rx="1"/>'), restore: I('<rect x="4" y="9" width="11" height="11" rx="1"/><path d="M9 9V4h11v11h-5"/>'),
  wifi: I('<path d="M3 9q9-8 18 0M6.500 13q5.500-5 11 0"/><circle cx="12" cy="17.500" r="1"/>'), sound: I('<path d="M4 10v4h4l5 4V6L8 10zM17 9q3 3 0 6"/>'), full: I('<path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/>'), restart: I('<path d="M20 12a8 8 0 1 1-3-6.200M20 3v5h-5"/>'), power: I('<path d="M12 3v9M7 6a8 8 0 1 0 10 0"/>')
};
const LOGO = `<svg class="logo" viewBox="0 0 48 48" aria-hidden="true"><rect x="2" y="5" width="44" height="31" rx="7" fill="${C.ink}"/><rect x="7" y="10" width="34" height="21" rx="3" fill="${C.tom}"/><circle cx="18" cy="19" r="2.500" fill="${C.ink}"/><circle cx="30" cy="19" r="2.500" fill="${C.ink}"/><path d="M17 24q7 6 14 0" fill="none" stroke="${C.ink}" stroke-width="2.600" stroke-linecap="round"/><path d="M17 36h14l3 8H14z" fill="${C.ink}"/></svg>`;

// Icons for the pretend computer's own apps.
const tile = (bg, inner) => `<svg class="appicon" viewBox="0 0 48 48" aria-hidden="true"><rect x="2" y="2" width="44" height="44" rx="12" fill="${bg}"/>${inner}</svg>`;
const APPICON = {
  notes: tile(C.sun, `<path d="M13 10h17l6 6v22H13z" fill="#fff"/><path d="M30 10v6h6z" fill="#e6d9ff"/><path d="M17 21h14M17 26h14M17 31h9" stroke="${C.ink}" stroke-width="2.400" stroke-linecap="round"/>`),
  calc: tile(C.tom, `<rect x="13" y="9" width="22" height="30" rx="4" fill="#fff"/><rect x="17" y="13" width="14" height="7" rx="1.500" fill="${C.ink}"/><g fill="${C.vio}"><circle cx="19" cy="26" r="2.200"/><circle cx="24" cy="26" r="2.200"/><circle cx="29" cy="26" r="2.200"/><circle cx="19" cy="33" r="2.200"/><circle cx="24" cy="33" r="2.200"/></g><circle cx="29" cy="33" r="2.200" fill="${C.tom}"/>`),
  photos: tile(C.sky, `<rect x="9" y="12" width="30" height="24" rx="3" fill="#fff"/><path d="M12 32l8-10 6 6 4-4 6 8z" fill="#2f9f7d"/><circle cx="30" cy="19" r="3" fill="${C.sun}"/>`),
  files: tile(C.vio, `<path d="M9 15q0-3 3-3h8l4 4h12q3 0 3 3v14q0 3-3 3H12q-3 0-3-3z" fill="${C.sun}"/><path d="M9 21h30v12q0 3-3 3H12q-3 0-3-3z" fill="#ffe08a"/>`),
  web: tile(C.mint, `<circle cx="24" cy="24" r="14" fill="#fff"/><path d="M10 24h28M24 10q-9 14 0 28M24 10q9 14 0 28" fill="none" stroke="${C.ink}" stroke-width="2.200"/>`),
  bin: tile('#fff', `<path d="M14 17h20l-2 22H16z" fill="${C.lil}"/><path d="M11 13h26v4H11zM20 9h8v4h-8z" fill="${C.vio}"/><path d="M20 22v12M28 22v12" stroke="${C.vio}" stroke-width="2.400" stroke-linecap="round"/>`),
  shop: tile('#ffb3a3', `<path d="M11 19h26l-3 20H14z" fill="${C.tom}"/><path d="M17 23v-7a7 7 0 0 1 14 0v7" fill="none" stroke="${C.ink}" stroke-width="3" stroke-linecap="round"/>`),
  settings: tile(C.lil, `<path d="M11 17h26M11 31h26" stroke="${C.ink}" stroke-width="4" stroke-linecap="round"/><circle cx="30" cy="17" r="5.500" fill="${C.sun}" stroke="${C.ink}" stroke-width="3"/><circle cx="18" cy="31" r="5.500" fill="${C.mint}" stroke="${C.ink}" stroke-width="3"/>`),
  diary: tile('#2f9f7d', `<path d="M24 40V24" stroke="#fff" stroke-width="3.500" stroke-linecap="round"/><path d="M24 27q-13 0-13-13 13 0 13 13zM24 23q0-12 13-13 0 13-13 13z" fill="${C.mint}"/>`),
  copycat: tile('#9a8fb0', `<path d="M24 40V26" stroke="#fff" stroke-width="3.500"/><path d="M24 29q-13 0-13-13 13 0 13 13z" fill="#d6ff3a"/><text x="33" y="26" text-anchor="middle" font-family="Fredoka" font-weight="600" font-size="20" fill="${C.tom}">!</text>`),
  start: `<svg class="appicon" viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="22" fill="${C.sun}"/><path d="M24 12l12 10v13H12V22z" fill="${C.ink}"/><path d="M21 35v-8h6v8z" fill="${C.sun}"/></svg>`
};
const PICS = [
  ['The beach', `<rect width="400" height="260" fill="${C.sky}"/><circle cx="310" cy="66" r="32" fill="${C.sun}"/><path d="M0 140h400v60H0z" fill="#3aa7c9"/><path d="M0 190q100-30 200 0t200-6v76H0z" fill="#ffe2a0"/><path d="M118 214l22-88" stroke="${C.ink}" stroke-width="5"/><path d="M68 140q30-58 92-42 40 12 44 66-60-44-136-24z" fill="${C.tom}"/><path d="M108 97q16-6 52 1-18 10-22 40-20-4-34-2z" fill="#fff"/>`],
  ['Birthday cake', `<rect width="400" height="260" fill="${C.lil}"/><path d="M60 214h280v14H60z" fill="#fff"/><path d="M100 140h200v74H100z" fill="${C.tom}"/><path d="M100 140h200v20q-17 18-33 0-17 18-33 0-17 18-34 0-16 18-33 0-17 18-34 0-16 18-33 0z" fill="${C.cream}"/><g fill="#fff"><path d="M146 100h9v40h-9zM196 100h9v40h-9zM246 100h9v40h-9z"/></g><g fill="${C.sun}"><ellipse cx="150.500" cy="90" rx="6" ry="11"/><ellipse cx="200.500" cy="90" rx="6" ry="11"/><ellipse cx="250.500" cy="90" rx="6" ry="11"/></g>`],
  ['Next door\u2019s dog', `<rect width="400" height="260" fill="#bff0dd"/><path d="M0 200h400v60H0z" fill="#4fbf9a"/><path d="M120 260q-6-90 80-92 86 2 80 92z" fill="#c98a4b"/><circle cx="200" cy="124" r="58" fill="#e0a566"/><path d="M146 92q-40 8-28 66 26 2 36-34zM254 92q40 8 28 66-26 2-36-34z" fill="#8a5527"/><circle cx="180" cy="118" r="7" fill="${C.ink}"/><circle cx="220" cy="118" r="7" fill="${C.ink}"/><ellipse cx="200" cy="140" rx="11" ry="8" fill="${C.ink}"/><path d="M200 148q-12 16-24 4M200 148q12 16 24 4" stroke="${C.ink}" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M194 156h14v14q-7 9-14 0z" fill="${C.tom}"/>`]
];
