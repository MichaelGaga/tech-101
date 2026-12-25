"""The build's own check: every lesson, then, on Windows, real key presses against the full-screen practice computer."""
from __future__ import annotations

import json
import os
import sys
import tempfile
import time
import traceback
from pathlib import Path

from PySide6.QtWidgets import QApplication


class Tester:
    def __init__(self, out: Path):
        self.out, self.log = out, []
        self.app = QApplication(sys.argv[:1])
        from .window import Window
        self.win = Window()
        self.win.show()
        self.until(lambda: self.js("!!document.body && document.body.dataset.ready === '1'"), 60, "the screens didn't open")

    def wait(self, secs: float) -> None:
        end = time.time() + secs
        while time.time() < end:
            self.app.processEvents()
            time.sleep(0.005)

    def js(self, code: str):
        got = []
        self.win.page.runJavaScript(code, 0, got.append)
        end = time.time() + 20
        while not got and time.time() < end:
            self.app.processEvents()
            time.sleep(0.002)
        return got[0] if got else None

    def until(self, test, secs: float, why: str) -> None:
        end = time.time() + secs
        while time.time() < end:
            if test():
                return
            self.wait(0.05)
        raise AssertionError(why)

    def shot(self, name: str) -> None:
        self.wait(0.35)
        self.win.grab().save(str(self.out / f"{name}.png"))

    def lessons(self, only: str, lang: str) -> None:
        from .paths import asset
        self.js(asset("test", "selftest.js").read_text(encoding="utf-8"))
        self.js(f"selftestRun({json.dumps(only)}, {json.dumps(lang)})")
        end = time.time() + 420
        while time.time() < end:
            name = self.js("window.selftestShot || ''")
            if name:
                self.shot(name)
                self.js("window.selftestShot = ''")
            done = self.js("window.selftestResult || ''")
            if done:
                r = json.loads(done)
                self.js("window.selftestResult = ''")
                self.log += r["log"]
                assert r["ok"], "a lesson didn't work"
                return
            self.wait(0.05)
        raise AssertionError("the lessons took too long")

    def progress(self) -> None:
        from .window import progress_file
        data = json.loads(progress_file().read_text(encoding="utf-8"))
        assert "i1" in data.get("done", ""), "progress was not written to its file"
        self.log.append(f"progress is kept in {progress_file().name}")

    def update_bar(self) -> None:
        from . import updater
        bar = self.win.update_bar
        bar.on_checked(updater.Release("9.9.9", updater.DOWNLOADS + "latest/x.exe", 1), quiet=True)
        assert bar.isVisible() and "9.9.9" in bar.msg.text(), "the update bar didn't show"
        self.shot("90-update-bar")
        self.js("Tour.start('free', '', route)")
        self.wait(1)
        assert not bar.isVisible(), "the update bar was left showing during practice"
        self.js("Desk.leave()")
        self.wait(1.2)
        assert bar.isVisible(), "the update bar didn't come back after practice"
        bar.hide()
        self.log.append("the update bar shows, keeps out of practice, and comes back")

    def keys(self) -> None:
        """Real key presses, sent through Windows, with the practice computer full screen."""
        import ctypes
        from ctypes import wintypes
        user32 = ctypes.windll.user32
        user32.GetForegroundWindow.restype = wintypes.HWND
        win = self.win
        front = lambda: (user32.GetForegroundWindow() or 0) == int(win.winId())  # noqa: E731

        def send(*keys):
            for k in keys:
                user32.keybd_event(k, 0, 0, 0)
                self.wait(0.05)
            for k in reversed(keys):
                user32.keybd_event(k, 0, 2, 0)
                self.wait(0.05)
            self.wait(0.6)

        self.js("Tour.start('free', '', route)")
        self.wait(1.5)
        screen = win.screen().geometry()
        assert win.isFullScreen() and win.geometry() == screen, f"not full screen: {win.geometry()} of {screen}"
        assert win.guard and win.guard.ok, "Windows didn't let the app hold the keys"
        for _ in range(20):
            if front():
                break
            win.raise_()
            win.activateWindow()
            user32.SetForegroundWindow(int(win.winId()))
            self.wait(0.3)
        assert front(), "couldn't bring the practice computer to the front to test it"
        start = lambda: self.js("!document.querySelector('#startmenu').hidden")  # noqa: E731
        win_key, alt, tab, f4, ctrl, esc, d_key = 0x5B, 0x12, 0x09, 0x73, 0x11, 0x1B, 0x44
        assert not start(), "the pretend Start menu was already open"
        send(win_key)
        assert front() and start(), f"Windows key: in front {front()}, pretend Start menu open {start()}"
        self.shot("91-windows-key")
        send(win_key)
        assert front() and not start(), "Windows key again: the pretend Start menu didn't close"
        send(win_key, d_key)
        assert front() and not win.isMinimized(), "Windows key with D dropped the learner to the real desktop"
        send(ctrl, esc)
        assert front() and start(), "Ctrl with Esc didn't go to the pretend Start menu"
        self.js("Desk.open('notes'); Desk.open('calc')")
        self.wait(1.5)
        top = self.js("Desk.top.app")
        send(alt, tab)
        assert front() and self.js("Desk.top.app") != top, "Alt with Tab didn't stay inside and switch windows"
        send(alt, f4)
        assert win.isVisible() and front() and self.js("Desk.wins.length") == 1, "Alt with F4 didn't stay inside"
        self.log.append("real keys: Windows key, Windows+D, Ctrl+Esc, Alt+Tab and Alt+F4 all stay inside practice")
        self.js("Desk.leave()")
        self.wait(1.5)
        assert not win.isFullScreen() and win.guard is None, "leaving practice didn't give the screen back"
        send(win_key)
        self.wait(1)
        gone = not front()
        send(esc)
        assert gone, "the Windows key wasn't given back after practice"
        self.log.append("after leaving practice, the Windows key opens the real Start menu again")


def run(out: Path) -> int:
    """Add --only=ideas, --only=practice or --only=keys to run a part, and --lang=en or --lang=sn for one language."""
    only = next((a[7:] for a in sys.argv if a.startswith("--only=")), "")
    out.mkdir(parents=True, exist_ok=True)
    os.environ["TECH101_DATA_DIR"] = tempfile.mkdtemp(prefix="tech101-selftest-")
    code, t = 1, None
    try:
        t = Tester(out)
        t.log.append("the window opened")
        if only != "keys":
            for lang in ("en", "sn"):
                if f"--lang={lang}" in sys.argv or not any(a.startswith("--lang=") for a in sys.argv):
                    t.lessons(only, lang)
        if only in ("", "ideas"):
            t.progress()
            t.update_bar()
        if only not in ("", "keys"):
            pass
        elif sys.platform == "win32":
            t.keys()
        else:
            t.log.append("real keys: only checked on Windows")
        assert not t.win.page.errors, f"errors on the screens: {t.win.page.errors[:5]}"
        t.log.append("SELF-TEST PASSED")
        code = 0
    except Exception:  # noqa: BLE001
        log = t.log if t else []
        log += ["SELF-TEST FAILED", traceback.format_exc()]
        if t:
            t.shot("99-failed")
        (out / "selftest.txt").write_text("\n".join(log), encoding="utf-8")
        return 1
    (out / "selftest.txt").write_text("\n".join(t.log), encoding="utf-8")
    t.win.close()
    return code
