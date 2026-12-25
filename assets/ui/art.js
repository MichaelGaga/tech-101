// Tech 101: every picture is drawn here in code. No outside artwork.
const C = { ink: '#23163a', sun: '#ffcf3f', tom: '#ff6a4d', mint: '#8fe0c4', lil: '#c9b6ff', vio: '#6b45c6', sky: '#a9e2f5', cream: '#fff4d2', wood: '#c8743a', wood2: '#a85a28', floor: '#ef9350' };

// The things in the living room. Each is its own group so it can be tapped, or cropped out and used alone.
const THINGS = {
  car: { box: [92, 176, 176, 74], svg: `
    <path d="M100 226q0-20 20-22l18-3 20-20q6-5 14-5h36q9 0 14 7l13 18 17 4q12 3 12 15v14H100z" fill="${C.tom}"/>
    <path d="M150 200l16-15q3-3 8-3h12v18zM194 182h13q6 0 9 5l9 13h-31z" fill="#e9fbff"/>
    <path d="M100 222h164v12H100z" fill="#d94c33"/><circle cx="136" cy="235" r="14" fill="${C.ink}"/><circle cx="136" cy="235" r="6" fill="#fff"/>
    <circle cx="226" cy="235" r="14" fill="${C.ink}"/><circle cx="226" cy="235" r="6" fill="#fff"/><rect x="253" y="212" width="11" height="8" rx="3" fill="${C.sun}"/>` },
  phone: { box: [112, 344, 66, 76], svg: `
    <path d="M124 412l46 0-6 6h-46z" fill="#00000022"/><path d="M126 350q0-6 6-6h30q6 0 6 6v60q0 6-6 6h-30q-6 0-6-6z" fill="${C.ink}"/>
    <rect x="130" y="351" width="34" height="56" rx="2" fill="#fff"/><rect x="134" y="356" width="26" height="14" rx="3" fill="${C.lil}"/>
    <rect x="134" y="374" width="11" height="11" rx="3" fill="${C.tom}"/><rect x="149" y="374" width="11" height="11" rx="3" fill="${C.mint}"/>
    <rect x="134" y="389" width="11" height="11" rx="3" fill="${C.sun}"/><rect x="149" y="389" width="11" height="11" rx="3" fill="${C.sky}"/>` },
  card: { box: [206, 362, 104, 62], svg: `
    <path d="M214 418l84 0-5 5h-84z" fill="#00000022"/><rect x="212" y="366" width="88" height="54" rx="7" fill="${C.vio}"/><path d="M212 402q40-26 88-18v29q0 7-7 7h-74q-7 0-7-7z" fill="#5836aa"/>
    <rect x="222" y="380" width="19" height="15" rx="3" fill="${C.sun}"/><path d="M222 387.500h19M231.500 380v15" stroke="#b98a10" stroke-width="1.500"/>
    <path d="M250 382q5 5 0 11M256 379q8 8 0 17" fill="none" stroke="#fff" stroke-width="2.500" stroke-linecap="round"/><path d="M222 408h34M264 408h20" stroke="#ffffffaa" stroke-width="4" stroke-linecap="round"/>` },
  lamp: { box: [362, 138, 104, 388], svg: `
    <ellipse cx="414" cy="518" rx="38" ry="8" fill="${C.ink}"/><path d="M410 236h8v280h-8z" fill="${C.ink}"/><path d="M386 146h56l22 92H364z" fill="${C.sun}"/><path d="M428 146h14l22 92h-24z" fill="#f0b72a"/>
    <path d="M440 238v34" stroke="${C.ink}" stroke-width="2.500"/><circle cx="440" cy="276" r="5" fill="${C.tom}"/>` },
  cat: { box: [508, 318, 110, 98], svg: `
    <path d="M604 408q24-8 12-34-6-12 4-18" fill="none" stroke="#4a3a68" stroke-width="11" stroke-linecap="round"/><path d="M520 414q-4-44 34-50 46-6 56 26 4 14-2 24z" fill="#4a3a68"/>
    <path d="M512 344l2-24 17 12h16l17-12 2 24q2 24-27 25-29-1-27-25z" fill="#4a3a68"/><path d="M518 329l8 6-8 6zM560 329l-8 6 8 6z" fill="${C.tom}"/>
    <circle cx="528" cy="347" r="4" fill="${C.sun}"/><circle cx="550" cy="347" r="4" fill="${C.sun}"/><path d="M536 355h6l-3 4zM539 359q-4 5-8 1M539 359q4 5 8 1" fill="#ffb3a3" stroke="#ffb3a3" stroke-width="1.500"/>
    <path d="M536 414v-14M552 414v-14" stroke="#36294f" stroke-width="3" stroke-linecap="round"/>` },
  tv: { box: [672, 232, 226, 164], svg: `
    <path d="M760 372h50l10 22h-70z" fill="#150c26"/><rect x="674" y="234" width="222" height="140" rx="9" fill="${C.ink}"/><rect x="683" y="243" width="204" height="118" rx="3" fill="${C.sky}"/>
    <path d="M683 328q50-46 96-14 46-34 108-10v57H683z" fill="#4fbf9a"/><circle cx="846" cy="272" r="15" fill="${C.sun}"/><path d="M730 361q30-50 84-42 26 10 30 42z" fill="#2f9f7d"/>
    <path d="M768 292l30 18-30 18z" fill="#fff"/><circle cx="785" cy="367.500" r="2.500" fill="${C.tom}"/>` },
  book: { box: [952, 96, 104, 72], svg: `
    <rect x="956" y="104" width="17" height="60" rx="2" fill="${C.tom}"/><rect x="975" y="98" width="14" height="66" rx="2" fill="${C.vio}"/><rect x="991" y="110" width="20" height="54" rx="2" fill="${C.mint}"/>
    <path d="M1018 164l12-58 16 4-12 54z" fill="${C.sun}"/><path d="M959 114h11M978 108h8M994 120h14M994 154h14" stroke="#ffffffcc" stroke-width="2.500"/>` },
  microwave: { box: [938, 246, 140, 84], svg: `
    <rect x="942" y="250" width="132" height="76" rx="7" fill="#dfeaf2"/><path d="M942 316h132v3q0 7-7 7h-118q-7 0-7-7z" fill="#b4c8d6"/><rect x="951" y="260" width="82" height="50" rx="5" fill="${C.ink}"/><path d="M966 300q26 10 52 0l-4-12h-44z" fill="${C.sun}"/>
    <path d="M978 284q-4-6 0-10M992 284q-4-6 0-10M1006 284q-4-6 0-10" stroke="#fff" stroke-width="2.500" fill="none" stroke-linecap="round"/><rect x="1040" y="260" width="27" height="13" rx="2" fill="#0d3b2c"/>
    <path d="M1045 266.500h6M1056 266.500h6" stroke="#7dffc8" stroke-width="3"/><g fill="${C.lil}"><circle cx="1046" cy="283" r="4"/><circle cx="1060" cy="283" r="4"/><circle cx="1046" cy="295" r="4"/><circle cx="1060" cy="295" r="4"/></g><rect x="1040" y="303" width="26" height="8" rx="4" fill="${C.tom}"/>` },
  kettle: { box: [1092, 240, 92, 90], svg: `
    <path d="M1116 268q0-22 22-22t22 22" fill="none" stroke="${C.ink}" stroke-width="7"/><path d="M1108 326q-6-52 30-54 36 2 30 54z" fill="${C.tom}"/><path d="M1146 273q26 6 22 53h-16q6-34-6-53z" fill="#d94c33"/>
    <path d="M1110 300l-14-18-8 3 18 34z" fill="${C.tom}"/><rect x="1126" y="264" width="24" height="9" rx="4" fill="${C.ink}"/><path d="M1121 318q-3-22 6-32" stroke="#ffffff88" stroke-width="4" fill="none" stroke-linecap="round"/>` },
  washer: { box: [944, 346, 128, 174], svg: `
    <rect x="948" y="348" width="120" height="168" rx="5" fill="#dfeaf2"/><path d="M948 500h120v16H948z" fill="#b4c8d6"/><path d="M948 380h120" stroke="#b4c8d6" stroke-width="3"/><circle cx="968" cy="364" r="8" fill="${C.lil}"/><path d="M968 364v-7" stroke="${C.ink}" stroke-width="2.500"/>
    <rect x="986" y="357" width="36" height="14" rx="3" fill="#0d3b2c"/><path d="M992 364h8M1006 364h8" stroke="#7dffc8" stroke-width="3"/><circle cx="1040" cy="364" r="5" fill="${C.tom}"/>
    <circle cx="1008" cy="438" r="48" fill="#b9a9dc"/><circle cx="1008" cy="438" r="38" fill="${C.ink}"/><path d="M971 442q18-14 37 0t37 0q-3 34-37 34t-37-34z" fill="${C.sky}"/><circle cx="994" cy="424" r="5" fill="#ffffffaa"/><circle cx="1020" cy="418" r="8" fill="${C.sun}"/><path d="M1000 462q14-12 24-2" stroke="${C.tom}" stroke-width="7" fill="none" stroke-linecap="round"/>` }
};

const ROOM_BACK = `
  <rect x="-2400" y="520" width="6000" height="140" fill="${C.floor}"/><path d="M-2400 520h6000v9H-2400z" fill="#fff4d2"/>
  <path d="M340 660l-60-131h-196l-110 131z" fill="#ffb277"/>
  <g><rect x="60" y="62" width="280" height="206" rx="6" fill="${C.wood}"/><rect x="72" y="74" width="256" height="182" fill="${C.sky}"/><circle cx="286" cy="112" r="20" fill="#fff6cf"/>
  <path d="M72 190q60-58 124-24 64-40 132 4v86H72z" fill="#5cc7a2"/><path d="M72 232h256v24H72z" fill="#6f6787"/><path d="M84 245h20M284 245h22" stroke="#fff" stroke-width="3"/>
  <path d="M96 116q4-16 20-12 8-14 22-4 14 0 12 16z" fill="#fff"/></g>`;
const ROOM_FRONT_OF_CAR = `<path d="M194 62h12v206h-12z" fill="${C.wood}"/><path d="M52 266h296v14H52z" fill="${C.wood}"/><path d="M52 276h296v5H52z" fill="${C.wood2}"/>
  <path d="M84 418h252v14H84z" fill="${C.wood}"/><path d="M84 427h252v6H84z" fill="${C.wood2}"/><path d="M100 432h13l-6 92h-9zM307 432h13l2 92h-9z" fill="${C.wood2}"/>
  <path d="M474 380q0-22 24-22h150q24 0 24 22v110H474z" fill="#27a386"/><path d="M500 412h146v52H500z" fill="#7bdcbf"/><path d="M456 420q0-18 19-18t19 18v44h158v-44q0-18 18-18t18 18v88H456z" fill="#36b899"/><path d="M456 488h232v20H456z" fill="#1f8a70"/><path d="M470 508h10v14h-10zM664 508h10v14h-10z" fill="${C.ink}"/>
  <path d="M700 396h190v112H700z" fill="${C.wood}"/><path d="M795 396v112" stroke="${C.wood2}" stroke-width="4"/><path d="M692 390h206v12H692z" fill="${C.wood2}"/><circle cx="784" cy="452" r="4.500" fill="${C.sun}"/><circle cx="806" cy="452" r="4.500" fill="${C.sun}"/><path d="M708 508h10v14h-10zM872 508h10v14h-10z" fill="${C.wood2}"/>
  <path d="M936 164h232v10H936z" fill="${C.wood}"/><path d="M1096 164l-6-26h40l-6 26z" fill="${C.tom}"/><path d="M1110 138q-24-10-22-34 20 4 22 26 0-30 18-38 8 24-14 46 14-20 28-14-4 18-32 14z" fill="#2f9f7d"/>
  <path d="M930 340h252v180H930z" fill="${C.lil}"/><path d="M1078 352h96v158h-96z" fill="#b39df0"/><circle cx="1090" cy="428" r="5" fill="${C.ink}"/><path d="M922 326h268v18H922z" fill="${C.ink}"/>`;

function thing(k, tappable) {
  const t = THINGS[k], [x, y, w, h] = t.box;
  return tappable
    ? `<g class="thing" id="thing-${k}" data-k="${k}" tabindex="0" role="button" aria-label="${k}"><rect x="${x - 6}" y="${y - 6}" width="${w + 12}" height="${h + 12}" fill="transparent"/>${t.svg}<g class="mark" transform="translate(${x + w - 6} ${y + 6})"></g></g>`
    : `<g>${t.svg}</g>`;
}
function room(tappable) {
  return `<svg class="room" viewBox="0 20 1200 620" preserveAspectRatio="xMidYMax meet" ${tappable ? `role="group" aria-label="${tr('A living room')}"` : `role="img" aria-label="${tr('A living room full of everyday things: a TV, a phone, a bank card, a microwave, a washing machine and a car outside')}"`}>
  ${ROOM_BACK}${thing('car', tappable)}${ROOM_FRONT_OF_CAR}${Object.keys(THINGS).filter(k => k !== 'car').map(k => thing(k, tappable)).join('')}</svg>`;
}
const only = k => { const [x, y, w, h] = THINGS[k].box; return `<svg class="only" viewBox="${x - 4} ${y - 4} ${w + 8} ${h + 8}" aria-hidden="true">${THINGS[k].svg}</svg>`; };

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
