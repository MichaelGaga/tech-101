// The bigger pictures in the ideas lessons, as 3D renders with words and Wi-Fi dots drawn on top.
const K = C.ink;
const PIC = Object.fromEntries(Object.keys(T3.size).map(k => [k, () => only(k)]));
const ROBOT = mood => { fetch3('robot-flood', 'robot-good'); return pic3('robot-' + mood, 'robot'); };
const SIGN = lit => { fetch3('sign-on'); return pic3(lit ? 'sign-on' : 'sign-off', 'signpic'); };
const HOUSE = (cable, box) => {
  fetch3('house-cable', 'house-box'); const [w, h] = T3.size['house-ok'], s = T3.spots.house, on = '#1f9d7c', off = '#b9acd4';
  const dots = (a, b, up) => `<path d="M${a[0]} ${a[1]}Q${(a[0] + b[0]) / 2} ${Math.min(a[1], b[1]) - up} ${b[0]} ${b[1]}" fill="none" stroke="${box ? on : off}" stroke-width="11" stroke-linecap="round" stroke-dasharray="1 24" class="${box ? 'flow' : ''}"/>`;
  return `<svg class="house" viewBox="0 0 ${w} ${h}" role="img" aria-label="${tr('A house with a laptop, a printer and an internet box, joined by a cable to the internet')}"><image href="r3/t-house-${!box ? 'box' : cable ? 'ok' : 'cable'}.webp" width="${w}" height="${h}"/>${dots(s.laptop, s.router, 120)}${dots(s.printer, s.router, 40)}<text x="${s.cloud[0]}" y="${s.cloud[1] + 12}" text-anchor="middle" font-family="Fredoka,sans-serif" font-weight="600" font-size="42" fill="${K}">${tr('internet')}</text></svg>`;
};
const KITCHEN = () => { const [w, h] = T3.size.kitchen, s = T3.spots.kitchen; return `<svg class="kitchen" viewBox="0 0 ${w} ${h + 40}" role="img" aria-label="${tr('A restaurant: diners, a waiter, and a chef at the stove')}"><image href="r3/t-kitchen.webp" width="${w}" height="${h}"/><g font-family="Fredoka,sans-serif" font-weight="600" font-size="46" fill="${K}" text-anchor="middle"><text x="${s.apps[0]}" y="${h + 22}">Apps</text><text x="${s.os[0]}" y="${h + 22}">Operating system</text><text x="${s.kernel[0]}" y="${h + 22}">Kernel</text></g></svg>`; };
