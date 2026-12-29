// The link to the outside: the Windows app when there is one, or a plain web browser when there isn't.
const Host = (() => {
  const local = location.protocol === 'file:'; let bridge = null, onKey = () => {};
  const script = src => new Promise(r => { const s = document.createElement('script'); s.src = src; s.onload = () => r(true); s.onerror = () => r(false); document.head.append(s); });
  const ready = (async () => {
    if (!window.qt || !window.qt.webChannelTransport) return;
    if (!await script('qrc:///qtwebchannel/qwebchannel.js')) return;
    await new Promise(r => new QWebChannel(qt.webChannelTransport, c => { bridge = c.objects.bridge; r(); }));
    bridge.key.connect(k => onKey(k));
    store.fill(await new Promise(r => bridge.load(r))); Host.version = await new Promise(r => bridge.version(r));
  })();
  return {
    ready, version: '', get app() { return !!bridge; }, script, local, set onKey(f) { onKey = f; },
    language(c) { if (bridge && bridge.language) bridge.language(c); },
    full(on, node) { if (bridge) return bridge.practice(on); if (!on) return document.fullscreenElement ? document.exitFullscreen().catch(() => {}) : null;
      try { const p = node.requestFullscreen && node.requestFullscreen({ navigationUI: 'hide' }); if (p) p.then(() => { try { navigator.keyboard && navigator.keyboard.lock && navigator.keyboard.lock().catch(() => {}); } catch {} }).catch(() => {}); } catch {} },
    get isFull() { return !!bridge || !!document.fullscreenElement; },
    save(t) { if (bridge) bridge.save(t); }, updates() { if (bridge) bridge.checkUpdates(); }
  };
})();

// What the learner has done. The app keeps it in a file; a browser keeps it in its own storage.
const store = (() => {
  let mem = {}; const K = 'tech101-', list = () => (get('done') || '').split(',').filter(Boolean);
  function get(k) { if (k in mem) return mem[k]; if (Host.app) return undefined; try { const v = localStorage.getItem(K + k); return v === null ? undefined : v; } catch { return undefined; } }
  function set(k, v) { mem[k] = String(v); if (Host.app) return Host.save(JSON.stringify(mem)); try { localStorage.setItem(K + k, v); } catch {} }
  return { get, set, list, fill(t) { try { mem = JSON.parse(t) || {}; } catch { mem = {}; } }, done(id) { const l = list(); if (!l.includes(id)) set('done', [...l, id].join(',')); },
    wipe() { const keep = { size: get('size'), voice: get('voice'), lang: get('lang') }; mem = {}; if (!Host.app) try { Object.keys(localStorage).filter(k => k.startsWith(K)).forEach(k => localStorage.removeItem(k)); } catch {} Object.entries(keep).forEach(([k, v]) => v !== undefined && set(k, v)); if (Host.app) Host.save(JSON.stringify(mem)); } };
})();

// Reads the lessons aloud from recordings made when the app is built. With no recordings, the button stays hidden.
const Voice = (() => {
  // The same short name for the same words, here and in tools/list_lines.js.
  const plain = t => String(t).replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
  const key = (t, lang = Lang.code) => { let a = 0xdeadbeef, b = 0x41c6ce57; t = (lang === 'en' ? '' : lang + ':') + plain(t); for (let i = 0; i < t.length; i++) { const c = t.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); } a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909); b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909); return ((b >>> 0).toString(16).padStart(8, '0') + (a >>> 0).toString(16).padStart(8, '0')); };
  let sets = {}, now = null, turn = 0, last = []; const got = () => sets[Lang.code], dir = () => Lang.code === 'en' ? 'voices/' : `voices/${Lang.code}/`; const missing = new Set(), asked = new Set();
  const stop = () => { turn++; if (now) { now.pause(); now = null; } };
  async function play(lines) { stop(); const me = turn; for (const l of lines) { const k = key(l); if (!got() || !got()[k]) continue; const a = now = new Audio(dir() + k + '.ogg'); await new Promise(r => { a.onended = a.onerror = a.onpause = r; a.play().catch(r); }); if (me !== turn) return; } }
  return { key, plain, stop, missing, asked, get ok() { return !!got(); }, get on() { return !!got() && store.get('voice') === '1'; },
    async load() { if (typeof document === 'undefined' || !Host.local) return; if (await Host.script('voices/voices.js')) sets.en = window.VOICES; if (await Host.script('voices/sn/voices.js')) sets.sn = window.VOICES_SN; },
    // Call with whatever has just appeared. It is spoken only while reading aloud is switched on.
    say(...lines) { last = lines.filter(Boolean).map(l => tr(l)); last.forEach(l => { asked.add(plain(l)); if (got() && !got()[key(l)]) missing.add(plain(l)); }); if (Voice.on) play(last); else stop(); },
    // A word in passing. The words for what is on the screen stay the ones the button reads.
    aside(line) { const l = tr(line); asked.add(plain(l)); if (got() && !got()[key(l)]) missing.add(plain(l)); if (Voice.on) play([l]); },
    get talking() { return !!now && !now.paused && !now.ended; },
    toggle() { store.set('voice', Voice.on ? '0' : '1'); Voice.on ? play(last) : stop(); return Voice.on; } };
})();
