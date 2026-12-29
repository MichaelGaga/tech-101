"""Films the short clips the app offers when somebody has been stuck for half a minute, in English and in Shona.

It works the real app with a pointer you can see, one lesson after the other, and only ever does the right thing. Each lesson is
one film in assets/ui/clips/<language>. marks.js says where each step begins and ends in it (see assets/ui/hint.js).

    python tools/make_clips.py film en p1 i4 ...    film these lessons ("app" is the pages around them, "all" is everything)
    python tools/make_clips.py marks                write marks.js again from what has been filmed

Needs PySide6 and ffmpeg. Film a lesson again whenever its steps or its look change.
"""
from __future__ import annotations

import json
import os
import subprocess
import sys
import tempfile
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "assets" / "ui" / "clips"
W, H, FPS = 1280, 720, 15
LESSONS = ["app"] + [f"p{n}" for n in range(1, 12)] + [f"i{n}" for n in range(1, 12)]


def marks() -> None:
    """clips/marks.js: for each language and lesson, the seconds at which each step begins, and each part of it ends."""
    got = {lang: {f.stem: json.loads(f.read_text()) for f in sorted((OUT / lang).glob("*.json"))} for lang in ("en", "sn")}
    (OUT / "marks.js").write_text("// Made by tools/make_clips.py. Where each step begins and ends in the lesson's film, in seconds.\nconst CLIPS = "
                                  + json.dumps(got, separators=(",", ":")) + ";\n", encoding="utf-8")


if __name__ == "__main__" and sys.argv[1:2] == ["marks"]:
    marks()
    sys.exit()

os.environ["QT_QPA_PLATFORM"] = "offscreen"
os.environ["TECH101_DATA_DIR"] = tempfile.mkdtemp(prefix="tech101-clips-")
if sys.platform != "win32":
    screen = Path(os.environ["TECH101_DATA_DIR"]) / "screen.json"
    screen.write_text(json.dumps({"screens": [{"name": "PC", "x": 0, "y": 0, "width": W, "height": H, "logicalDpi": 96, "logicalBaseDpi": 96, "dpr": 1}]}))
    os.environ["QT_QPA_PLATFORM"] += f":configfile={screen}"
    os.environ.setdefault("QTWEBENGINE_DISABLE_SANDBOX", "1")
sys.path.insert(0, str(ROOT))
from PySide6.QtCore import QEvent, QPointF, QRectF, Qt  # noqa: E402
from PySide6.QtGui import QColor, QFont, QFontDatabase, QImage, QKeyEvent, QMouseEvent, QPainter, QPainterPath, QPen, QPolygonF  # noqa: E402
from PySide6.QtTest import QTest  # noqa: E402
from PySide6.QtWidgets import QApplication  # noqa: E402

app = QApplication(sys.argv[:1])
from tech101.window import Window  # noqa: E402

L, R, NONE = Qt.MouseButton.LeftButton, Qt.MouseButton.RightButton, Qt.MouseButton.NoButton
CTRL, SHIFT, PLAIN = Qt.KeyboardModifier.ControlModifier, Qt.KeyboardModifier.ShiftModifier, Qt.KeyboardModifier.NoModifier
INK, TOM, SUN = QColor("#23163a"), QColor("#ff6a4d"), QColor("#ffcf3f")


class Film:
    def __init__(self, lang: str):
        self.lang, self.x, self.y, self.down, self.caps, self.lit = lang, W * .55, H * .75, 0, [], 0.0
        self.pipe, self.t0, self.n = None, 0.0, 0
        self.win = Window()
        self.win.setMinimumSize(300, 300)
        self.win.resize(W, H)
        self.win.move(0, 0)
        self.win.show()
        end = time.time() + 40
        while time.time() < end and self.js("document.body && document.body.dataset.ready") != "1":
            self.idle(.05)
        QFontDatabase.addApplicationFont(str(ROOT / "assets/ui/fonts/fredoka-latin-600-normal.woff2"))
        self.js(f"store.set('lang','{lang}');speak('{lang}');route();document.head.insertAdjacentHTML('beforeend','<style>.taphere{{display:none!important}}</style>');typeof Hint==='object'&&(Hint.after=1e12)")
        self.idle(.4)

    # -- the app
    def idle(self, secs: float) -> None:
        end = time.time() + secs
        while time.time() < end:
            app.processEvents()
            time.sleep(.003)

    def js(self, code: str):
        got = []
        self.win.page.runJavaScript(code, 0, got.append)
        end = time.time() + 10
        while not got and time.time() < end:
            app.processEvents()
            time.sleep(.001)
        assert got, "no answer: " + code
        return int(got[0]) if isinstance(got[0], float) and got[0] == int(got[0]) else got[0]

    def rect(self, sel: str):
        r = self.js("(()=>{const e=document.querySelector(%s);if(!e)return '';if(!e.closest('#practice,#v3')){const b=document.querySelector('.lfoot'),q=e.getBoundingClientRect(),h=(b&&!b.contains(e)?b.getBoundingClientRect().top:innerHeight)-10;"
                    "if(q.bottom>h)scrollBy({top:q.bottom-h,behavior:'instant'});else if(q.top<8)scrollBy({top:q.top-16,behavior:'instant'})}const r=e.getBoundingClientRect();return r.width?JSON.stringify([r.x,r.y,r.width,r.height]):''})()" % json.dumps(sel))
        assert r, "nothing to press: " + sel
        return json.loads(r)

    # -- the film
    def start(self, name: str) -> None:
        self.raw = Path(tempfile.gettempdir()) / f"clip-{self.lang}-{name}.mkv"
        self.pipe = subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "bgra", "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-",
                                      "-c:v", "libx264rgb", "-preset", "ultrafast", "-qp", "0", str(self.raw)], stdin=subprocess.PIPE)
        self.name, self.n, self.on, self.steps = name, 0, False, []

    @property
    def now(self) -> float:
        return round(self.n / FPS, 2)

    def frame(self) -> None:
        im = self.win.grab().toImage().convertToFormat(QImage.Format.Format_RGB32)
        p = QPainter(im)
        p.setRenderHint(QPainter.RenderHint.Antialiasing)
        self.draw(p)
        p.end()
        due = max(1, round((time.time() - self.t0) * FPS) - self.sent)
        for _ in range(due):
            self.pipe.stdin.write(im.constBits())
        self.sent += due
        self.n += due

    def draw(self, p: QPainter) -> None:
        x, y = self.x, self.y
        if self.down:
            p.setPen(QPen(TOM, 6))
            p.drawEllipse(QPointF(x, y), 23, 23)
        arrow = QPolygonF([QPointF(x + a, y + b) for a, b in ((0, 0), (0, 34), (8, 27), (14, 40), (20, 37), (14, 25), (25, 25))])
        p.setPen(QPen(INK, 3, Qt.PenStyle.SolidLine, Qt.PenCapStyle.RoundCap, Qt.PenJoinStyle.RoundJoin))
        p.setBrush(QColor("white"))
        p.drawPolygon(arrow)
        # A little mouse beside the arrow, with the button that is being pressed lit up.
        m = QRectF(min(x + 30, W - 34), min(y + 26, H - 46), 28, 40)
        body = QPainterPath()
        body.addRoundedRect(m, 13, 13)
        p.drawPath(body)
        if self.down:
            half = QPainterPath()
            half.addRect(QRectF(m.x() + (14 if self.down == 2 else 0), m.y(), 14, 17))
            p.fillPath(body.intersected(half), TOM)
        p.drawLine(QPointF(m.x() + 14, m.y()), QPointF(m.x() + 14, m.y() + 17))
        p.drawLine(QPointF(m.x(), m.y() + 17), QPointF(m.right(), m.y() + 17))
        p.setBrush(Qt.BrushStyle.NoBrush)
        p.drawPath(body)
        if self.caps:   # the keys being pressed
            f = QFont("Fredoka")
            f.setPixelSize(30)
            f.setWeight(QFont.Weight.DemiBold)
            p.setFont(f)
            ws = [max(62, p.fontMetrics().horizontalAdvance(c) + 38) for c in self.caps]
            left = (W - sum(ws) - 40 * (len(ws) - 1)) / 2
            for i, (c, w) in enumerate(zip(self.caps, ws)):
                k = QRectF(left, self.capy + (4 if self.lit else 0), w, 60)
                p.setPen(QPen(INK, 3))
                p.setBrush(INK)
                p.drawRoundedRect(QRectF(left, self.capy + 6, w, 60), 13, 13)
                p.setBrush(SUN if self.lit else QColor("white"))
                p.drawRoundedRect(k, 13, 13)
                p.drawText(k, Qt.AlignmentFlag.AlignCenter, c)
                left += w
                if i < len(ws) - 1:
                    p.setPen(QPen(QColor("white"), 9))
                    p.drawLine(QPointF(left + 12, self.capy + 33), QPointF(left + 28, self.capy + 33))
                    p.drawLine(QPointF(left + 20, self.capy + 25), QPointF(left + 20, self.capy + 41))
                    p.setPen(QPen(INK, 4))
                    p.drawLine(QPointF(left + 12, self.capy + 33), QPointF(left + 28, self.capy + 33))
                    p.drawLine(QPointF(left + 20, self.capy + 25), QPointF(left + 20, self.capy + 41))
                    left += 40
            p.setBrush(Qt.BrushStyle.NoBrush)

    def wait(self, secs: float) -> None:
        if not self.on:
            return self.idle(secs)
        end = time.time() + secs
        while time.time() < end:
            t = time.time()
            self.frame()
            self.idle(max(.002, 1 / FPS - (time.time() - t)))

    def roll(self) -> None:
        """A step begins here."""
        self.on, self.t0, self.sent = True, time.time(), 0
        self.steps.append([self.now])
        self.wait(.7)

    def mark(self) -> None:
        """A part of the step ends here."""
        self.steps[-1].append(self.now)

    def cut(self) -> None:
        self.on = False

    def end(self) -> None:
        self.pipe.stdin.close()
        assert self.pipe.wait() == 0
        errors = self.win.page.errors
        assert not errors, errors[:5]
        to = OUT / self.lang
        to.mkdir(parents=True, exist_ok=True)
        for n in (1, 2):
            subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(self.raw), "-vf", "scale=1024:576:flags=lanczos,format=yuv420p", "-an", "-c:v", "libvpx-vp9",
                            "-b:v", "0", "-crf", "40", "-g", "9999", "-force_key_frames", ",".join(str(s[0]) for s in self.steps), "-row-mt", "1", "-deadline", "good",
                            "-cpu-used", "4" if n == 1 else "2", "-tune-content", "screen", "-pass", str(n), "-passlogfile", str(self.raw) + ".log",
                            *(["-f", "null", os.devnull] if n == 1 else [str(to / f"{self.name}.webm")])], check=True)
        (to / f"{self.name}.json").write_text(json.dumps(self.keys(), separators=(",", ":")))
        self.raw.unlink()
        print("filmed", self.lang, self.name, f"{self.now:.0f} s", f"{(to / (self.name + '.webm')).stat().st_size // 1024} KB", flush=True)

    def keys(self):
        return self.steps

    # -- the hand
    def send(self, kind, button=NONE, held=NONE) -> None:
        w = self.win.view.focusProxy()
        q = QPointF(self.x, self.y)
        app.sendEvent(w, QMouseEvent(kind, q, w.mapToGlobal(q), button, held, PLAIN))

    def to(self, sel=None, fx=.5, fy=.5, at=None, secs=None, held=NONE) -> None:
        if at is None:
            r = self.rect(sel)
            at = (r[0] + r[2] * fx, r[1] + r[3] * fy)
        x0, y0, t = self.x, self.y, time.time()
        secs = secs or .45 + ((at[0] - x0) ** 2 + (at[1] - y0) ** 2) ** .5 / 1100
        k = 0
        while k < 1:
            k = min(1, (time.time() - t) / secs)
            e = k * k * (3 - 2 * k)
            self.x, self.y = x0 + (at[0] - x0) * e, y0 + (at[1] - y0) * e
            self.send(QEvent.Type.MouseMove, NONE, held)
            self.wait(.012)

    def press(self, b=L) -> None:
        self.down = 1 if b == L else 2
        self.send(QEvent.Type.MouseButtonPress, b, b)
        self.wait(.16)

    def lift(self, b=L) -> None:
        self.send(QEvent.Type.MouseButtonRelease, b)
        self.wait(.1)
        self.down = 0
        self.wait(.1)

    def click(self, sel, after=.6, b=L, times=1, **k) -> None:
        self.to(sel, **k)
        self.wait(.3)
        for _ in range(times):
            self.press(b)
            self.lift(b)
        self.wait(after)

    def dbl(self, sel, after=.6, **k) -> None:
        self.click(sel, after, times=2, **k)

    def drag(self, sel, by=None, end=None, fx=.35, fy=.5, secs=1.3) -> None:
        self.to(sel, fx, fy)
        self.wait(.3)
        self.press()
        self.wait(.25)
        self.to(at=end or (self.x + by[0], self.y + by[1]), secs=secs, held=L)
        self.wait(.25)
        self.lift()
        self.wait(.6)

    def type(self, text: str, gap=.13) -> None:
        for c in text:
            QTest.keyClick(self.win.view.focusProxy(), c)
            self.wait(gap)
        self.wait(.4)

    def key(self, caps, key, mod=PLAIN, text="") -> None:
        """Shows the keys, presses them, and lets them go."""
        kbd = self.js("document.querySelector('.kbd')?document.querySelector('.kbd').getBoundingClientRect().top:0")
        self.caps, self.capy = caps, kbd - 92 if kbd else H * .72
        self.wait(.9)
        self.lit = 1
        w = self.win.view.focusProxy()
        if text:
            for kind in (QEvent.Type.KeyPress, QEvent.Type.KeyRelease):
                app.sendEvent(w, QKeyEvent(kind, key, mod, text))
        else:
            QTest.keyClick(w, key, mod)
        self.wait(.45)
        self.lit = 0
        self.wait(.35)
        self.caps = []


# -- practice -------------------------------------------------------------------------------------
WIN = lambda a: f".win[data-app={a}] "  # noqa: E731
NOTES, WEB, SHOP, FILES, PHOTOS = (WIN(a) for a in ("notes", "web", "shop", "files", "photos"))
NEXT = "#c-next"


def edge(f, app_, x):
    r = f.rect(app_ + ".title")
    f.drag(app_ + ".title", end=(x, r[1] + 60), secs=1.5)


def words(f):
    r = f.rect(".pickme")
    f.to(at=(r[0] + 2, r[1] + r[3] / 2))
    f.wait(.3)
    f.press()
    f.to(at=(r[0] + r[2] - 1, r[1] + r[3] / 2), secs=1.3, held=L)
    f.wait(.2)
    f.lift()
    f.wait(.5)


def flower(f):
    f.click(".flower", b=R, after=.9)
    f.click(".minimenu button", after=.6)


def apples(f):
    for i in range(3):
        b = f.rect(".basket")
        f.drag(".apple:not(.in)", fx=.5, end=(b[0] + b[2] * (.4 + .1 * i), b[1] + b[3] * .55), secs=1)


def mend(f):
    x, y = json.loads(f.js("(()=>{const t=document.querySelector('.win textarea'),r=t.getBoundingClientRect(),s=getComputedStyle(t),c=document.createElement('canvas').getContext('2d');c.font=s.font;"
                           "return JSON.stringify([r.x+parseFloat(s.borderLeftWidth)+parseFloat(s.paddingLeft)+c.measureText(t.value.slice(0,3)).width+1,r.y+parseFloat(s.borderTopWidth)+parseFloat(s.paddingTop)+parseFloat(s.lineHeight)/2])})()"))
    f.to(at=(x, y))   # just after the wrong letter
    f.wait(.4)
    f.press()
    f.lift()
    f.wait(.5)
    assert f.js("document.querySelector('.win textarea').selectionStart") == 3
    f.wait(.6)
    f.key(["Backspace"], Qt.Key.Key_Backspace)
    f.type("a" if f.lang == "en" else "o")


def start(a):
    return lambda f: (f.click("#startbtn"), f.click(f"#startmenu [data-app={a}]", after=1.4))


def note(f, text):
    f.dbl(".dicon[data-app=notes]", after=1.4)
    f.click(NOTES + "textarea")
    f.type(text, .09)


def stars(f):
    for _ in range(3):
        f.to(".star:not(.got)")
        f.wait(.75)


OPEN = lambda a: lambda f: f.dbl(f".dicon[data-app={a}]", after=1.4)  # noqa: E731
CLICK = lambda s, **k: lambda f: f.click(s, **k)  # noqa: E731
PRACTICE = {   # what to do at each step. None is a step that only wants its button pressed.
    "p1": [stars, lambda f: [f.click(".balloon:not(.gone)", fy=.3, after=.3) for _ in range(4)], lambda f: [f.dbl(".gift:not(.open)", after=.5) for _ in range(3)], apples, flower],
    "p2": [None, CLICK("#startbtn"), CLICK("#startbtn"), CLICK("#t-clock"), CLICK(".dicon[data-app=bin]"), CLICK("#t-wifi"), CLICK("#taskbar"), CLICK(".space", fy=.4)],
    "p3": [None, OPEN("notes"), None, lambda f: (f.click(NOTES + "textarea"), f.type("Sam", .3)), lambda f: f.drag(NOTES + ".title", (150, 70)), lambda f: f.drag(NOTES + ".g-se", (90, 60), fx=.5),
           start("calc"), CLICK(NOTES + ".title", fx=.2), CLICK(NOTES + ".t-min"), CLICK("#taskbar [data-app=notes]"), CLICK(NOTES + ".t-max"), CLICK(NOTES + ".t-max"),
           lambda f: (f.click(NOTES + ".t-close", after=1), f.click(".ask [data-a=no]"))],
    "p4": [None, lambda f: edge(f, WEB, 3), lambda f: edge(f, NOTES, W - 4), words, lambda f: f.key(["Ctrl", "C"], Qt.Key.Key_C, CTRL),
           lambda f: (f.click(NOTES + "textarea"), f.key(["Ctrl", "V"], Qt.Key.Key_V, CTRL))],
    "p5": [lambda f: (f.click(".win textarea"), f.type("cat", .35)), lambda f: f.key(["Space"], Qt.Key.Key_Space, text=" "), lambda f: f.key(["Enter"], Qt.Key.Key_Return),
           lambda f: (f.type("x"), f.key(["Backspace"], Qt.Key.Key_Backspace)), lambda f: f.key(["Shift", "B"], Qt.Key.Key_B, SHIFT, "B"), lambda f: f.key(["\u2190"], Qt.Key.Key_Left), mend,
           lambda f: [f.key(["Backspace"], Qt.Key.Key_Backspace) for _ in range(6)], lambda f: f.key(["Ctrl", "Z"], Qt.Key.Key_Z, CTRL)],
    "p6": [lambda f: note(f, "Milk and eggs" if f.lang == "en" else "Mukaka nemazai"),
           lambda f: (f.click("[data-save]", after=.7), f.js("document.querySelector('.ask input').select()"), f.type("Shopping" if f.lang == "en" else "Zvekutenga", .1), f.click(".ask [data-a=save]")),
           CLICK(NOTES + ".t-close"), OPEN("files"), lambda f: f.dbl("[data-name=Documents]"), lambda f: f.dbl(FILES + ".fitem", after=1.4), lambda f: (f.click(FILES + ".fitem"), f.click("[data-b=bin]")),
           OPEN("bin"), CLICK("[data-id]")],
    "p7": [start("shop"), CLICK("[data-get]", after=3.9), OPEN("diary"), CLICK("[data-up]", after=2.8), lambda f: (start("settings")(f), f.click("[data-rm]", after=.9), f.click(".ask [data-a=yes]"))],
    "p8": [start("web"), lambda f: (f.click(WEB + ".addr"), f.type("bus times" if f.lang == "en" else "nguva dzemabhazi"), f.key(["Enter"], Qt.Key.Key_Return)), CLICK(WEB + ".res[data-p=bus]"), CLICK(WEB + "[data-back]"),
           CLICK(WEB + ".newtab"), lambda f: (f.click(WEB + ".addr"), f.type("practice.soup", .1), f.key(["Enter"], Qt.Key.Key_Return)), CLICK("[data-t='0']"), CLICK("[data-x='1']")],
    "p9": [None, CLICK("#taskbar [data-app=notes]", after=1.4), CLICK(NOTES + ".t-min"), lambda f: (f.click("#taskbar [data-app=notes]", after=.9), f.click(NOTES + ".t-close")), None, CLICK(".ph [data-a=notes]"),
           lambda f: f.drag(".homebar", (0, -110), fx=.5, secs=.7)],
    "p10": [CLICK(PHOTOS + ".body"), lambda f: (f.click(PHOTOS + ".t-close", after=1), f.click(".ask [data-a=kill]")), CLICK(".tabrow .on [data-x]"),
            lambda f: (f.click("#startbtn"), f.click("[data-off=restart]", after=5.9)), None],
    "p11": [lambda f: note(f, "Dear Sam, hello there" if f.lang == "en" else "Mhoro Sam, makadii"), lambda f: (f.click("[data-save]", after=.9), f.click(".ask [data-a=save]")), CLICK(NOTES + ".t-close"),
            lambda f: (OPEN("files")(f), f.dbl("[data-name=Documents]"), f.dbl(FILES + ".fitem", after=1.4))],
}


def practice(f: Film, x: str) -> None:
    """Each step has two parts: doing it, and pressing Next."""
    f.js(f"store.set('tour-{x}',0);Tour.start('{x}','',route)")
    acts = PRACTICE[x]
    assert len(acts) == f.js(f"TOURS.{x}.steps.length"), f"{x} has a different number of steps now"
    for n, act in enumerate(acts):
        end = time.time() + 12
        while (f.js("Tour.step") != n or f.js("Tour.state") != "step") and time.time() < end:
            f.idle(.1)
        assert f.js("Tour.step") == n and f.js("Tour.state") == "step", f"{x} step {n + 1}: {f.js('Tour.state')}"
        f.x, f.y = W * .5, H * .82   # off the buttons, so nobody takes one of them for the answer
        f.send(QEvent.Type.MouseMove)
        f.idle(1 if n == 0 else .5)
        f.roll()
        if act:
            act(f)
            f.wait(.9)
            assert f.js("Tour.state") == "good", f"{x} step {n + 1} was not taken as done"
            f.mark()
        f.click(NEXT, after=.7)
        f.mark()
        f.cut()
    f.js("Desk.leave()")
    f.idle(.4)


# -- ideas ----------------------------------------------------------------------------------------
# What to do on each kind of screen, one part at a time. hint.js has the other half: which part the learner has got to.
def look(f):
    f.click(".part[data-k=screen] .hit", after=1.6)
    for _ in range(4):
        f.click("#v3-next", after=1.3)
    f.click("#v3-close")


def fill(f):
    while not f.js("Lesson.state.full"):
        f.click(".cup [data-i]", after=.25)
    f.wait(1)


def back(f):
    while f.js("Lesson.state.on.length>4"):
        f.click("[data-o]", after=.3)


def questions(n, right, box):
    out = []
    for i in range(n):
        out.append(CLICK(f"{box} [data-k='{right[i]}']", after=2))
        if i < n - 1:
            out.append(CLICK("#q-next", after=.6))
    return out


def ideas_parts(f: Film, kind: str):
    s = lambda c: json.loads(f.js(f"JSON.stringify(Lesson.step.{c})"))  # noqa: E731
    bug = lambda n: s("bugs.map(b=>b.right)")[n]  # noqa: E731
    return {
        "room": lambda: [lambda f: [f.click(f"#thing-{k}", after=1.4) for k in ("phone", "tv", "microwave")]],
        "three": lambda: [CLICK("#run", after=1.4)] * 3,
        "order": lambda: [CLICK(f".opts [data-n='{n}']", after=1.1) for n in range(len(s("parts")))],
        "check": lambda: questions(len(s("qs")), s("qs.map(q=>q.right)"), ".checks .opts"),
        "sort": lambda: questions(len(s("items")), s("items.map(q=>q.to)"), ".bins"),
        "you": lambda: [lambda f: [f.click(f".ticks [data-i='{i}']", after=.4) for i in (0, 3, 4)]],
        "same": lambda: [CLICK(".devs [data-k=laptop]", after=1.8)],
        "parts": lambda: [look],
        "fix": lambda: [CLICK(f".partstray [data-k={k}]", after=1.4) for k in s("jobs.map(j=>j[1])")],
        "desk": lambda: [fill, back],
        "lights": lambda: [CLICK("#lt", after=1.8)] * 5,
        "robot": lambda: [CLICK("#rgo", after=[4.6, 3.6][n // 2]) if n % 2 == 0 else CLICK(f".opts [data-i='{bug(n // 2)}']", after=1.6) for n in range(2 * len(s("bugs")))],
        "layers4": lambda: [lambda f: [f.click(f".stack [data-i='{i}']", after=1.1) for i in range(4)]],
        "tools": lambda: [lambda f: [f.click(f".toolgrid [data-i='{i}']", after=.8) for i in range(4)]],
        "house": lambda: [CLICK(".sws .switch:nth-child(1)", after=2), CLICK(".sws .switch:nth-child(2)", after=2)],
        "journey": lambda: [CLICK("#send", after=1.5)] * 5,
        "seven": lambda: [CLICK("#step7", after=1.6)] * 14,
        "signs": lambda: [CLICK(f".mailbox [data-s='{k}']", after=1.6) for k in range(3)],
        "pass": lambda: [CLICK(f".passes [data-i='{s('right')}']", after=1.8)],
    }[kind]()


def ideas(f: Film, x: str) -> None:
    """Each screen has as many parts as it has things to do, and then pressing Next."""
    f.js(f"location.hash='home';store.set('at-{x}',0);Lesson.reset();location.hash='lesson-{x}'")
    f.idle(1)
    for n in range(f.js(f"IDEAS.{x}.steps.length")):
        assert f.js("Lesson.at") == n
        f.js("scrollTo(0,0)")
        f.idle(.4)
        f.roll()
        for part in ideas_parts(f, f.js("Lesson.step.kind")):
            part(f)
            f.mark()
        assert not f.js("document.querySelector('#l-next').disabled"), f"{x} screen {n + 1}: Next is still grey"
        f.click("#l-next", after=.7)
        f.mark()
        f.cut()


# -- the pages around the lessons -------------------------------------------------------------------
def pages(f: Film, x: str) -> None:
    names = []

    def one(name, setup, act):
        f.js(setup)
        f.idle(1.6)
        f.roll()
        act(f)
        f.wait(.6)
        f.mark()
        f.cut()
        f.js("Desk.root&&Desk.leave();View3D.close(true)")
        f.idle(.5)
        names.append(name)

    one("home", "go('home')", CLICK("#h-next", after=1.2))
    one("lessons", "location.hash='lessons'", CLICK(".lesson.ready .btn", after=1.2))
    one("practice", "location.hash='practice'", CLICK("#pr-next", after=1.2))
    one("done", "store.set('done','p1,p2,p3,i1');location.hash='done-i1'", CLICK("#d-next", after=1.2))
    f.js("go('home')")
    one("end", "store.set('done','p1');store.set('tour-p2',7);Tour.start('p2','',route)", lambda f: None)
    names.pop()
    f.steps.pop()
    f.js("store.set('tour-p2',7);Tour.start('p2','',route)")
    f.idle(1)
    f.click(".space", fy=.4)
    f.click(NEXT)
    f.roll()
    f.click("#c-go", after=1.2)
    f.mark()
    f.cut()
    names.append("end")
    f.js("Desk.leave()")
    f.idle(.5)
    one("fix", "store.set('tour-p3',4);Tour.start('p3','',route);setTimeout(()=>Desk.close(Desk.win('notes'),true),1300)", CLICK("#c-fix", after=1.5))
    one("free", "Tour.start('free','',route)", lambda f: (start("photos")(f), f.drag(PHOTOS + ".title", (180, 60))))
    one("view", "location.hash='lesson-i1';setTimeout(()=>{document.querySelector('#thing-phone').onclick();document.querySelector('#f-turn').onclick()},700)", lambda f: (f.drag("#v3-pic", (230, 0), fx=.3), f.click("#v3-close")))
    f.keys = lambda: dict(zip(names, f.steps))


def main() -> None:
    _, _, lang, *which = sys.argv
    f = Film(lang)
    for x in LESSONS if which == ["all"] else which:
        f.x, f.y = W * .55, H * .78
        f.keys = lambda: f.steps
        f.start(x)
        {"a": pages, "p": practice, "i": ideas}[x[0]](f, x)
        f.end()
    os._exit(0)


if __name__ == "__main__":
    main()
