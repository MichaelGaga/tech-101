"""The window itself, without a lesson: progress that can't be written, wrong pages, a second copy, and the update bar's manners."""
import json
import os
import subprocess
import sys
import time
from pathlib import Path

import pytest

os.environ.setdefault("QTWEBENGINE_DISABLE_SANDBOX", "1")
from PySide6.QtCore import QUrl  # noqa: E402
from PySide6.QtWidgets import QApplication  # noqa: E402

from tech101 import app as start, updater, window  # noqa: E402
from tech101.update_bar import UpdateBar  # noqa: E402

ROOT = Path(__file__).resolve().parent.parent
qt = QApplication.instance() or QApplication([])


def until(test, secs=20):
    end = time.time() + secs
    while not test() and time.time() < end:
        qt.processEvents()
        time.sleep(0.005)
    return test()


@pytest.fixture(scope="module")
def win(tmp_path_factory):
    os.environ["TECH101_DATA_DIR"] = str(tmp_path_factory.mktemp("data"))
    w = window.Window()
    w.show()
    assert until(lambda: js(w, "document.body.dataset.ready") == "1")
    yield w
    w.close()


def js(w, code):
    got = []
    w.page.runJavaScript(code, 0, got.append)
    until(lambda: got, 10)
    return got[0] if got else None


def test_progress_is_written_again_when_the_file_was_busy(win, monkeypatch):
    real, left = Path.replace, [2]

    def busy(self, to):
        if left[0]:
            left[0] -= 1
            raise PermissionError("in use")
        return real(self, to)
    monkeypatch.setattr(Path, "replace", busy)
    win.bridge.save('{"done":"p1"}')
    assert until(lambda: window.progress_file().exists() and "p1" in window.progress_file().read_text(encoding="utf-8"), 5)
    assert json.loads(win.bridge.load()) == {"done": "p1"}


def test_only_the_lessons_can_be_opened(win, tmp_path):
    other = tmp_path / "photo.html"
    other.write_text("not a lesson")
    for url in (QUrl.fromLocalFile(str(other)), QUrl("https://example.com/")):
        win.page.load(url)
        until(lambda: False, 0.5)
        assert js(win, "document.body.dataset.ready") == "1"


def test_a_crash_brings_the_lessons_back(win):
    win.set_practice(True)
    js(win, "document.body.dataset.ready = 'old'")
    win.page.triggerAction(window.QWebEnginePage.WebAction.Stop)
    os.kill(win.page.renderProcessPid(), 9)
    assert until(lambda: win.crashes == 1, 10) and not win.in_practice
    assert until(lambda: js(win, "document.body.dataset.ready") == "1", 20)


def test_a_second_copy_hands_over(win):
    calls, name = [], f"tech101-test-{os.getpid()}"
    server = start.listen(name, lambda: calls.append(1))
    code = f"import sys; from PySide6.QtCore import QCoreApplication; a = QCoreApplication([]); from tech101.app import hand_over; sys.exit(0 if hand_over({name!r}) else 3)"
    p = subprocess.Popen([sys.executable, "-c", code], cwd=ROOT)
    assert until(lambda: p.poll() is not None) and p.returncode == 0 and calls == [1]
    server.close()
    assert not start.hand_over(name)


def test_the_update_bar_keeps_out_of_practice(tmp_path, monkeypatch):
    busy, got = [True], []
    from PySide6.QtWidgets import QWidget
    host = QWidget()
    host.show()
    bar = UpdateBar(host, is_busy=lambda: busy[0])
    monkeypatch.setattr(updater, "can_update", lambda: True)
    monkeypatch.setattr(updater, "prepare", lambda rel, progress: (got.append(rel.version), tmp_path)[1])
    monkeypatch.setattr(bar, "_finish", lambda script: got.append("installed"))
    bar.on_checked(updater.Release("9.9.9", "x", 1), quiet=True)
    assert not bar.isVisible()                      # found while practising
    busy[0] = False
    bar.come_back()
    assert bar.isVisible()
    bar.dismiss()
    bar.come_back()
    assert not bar.isVisible()                      # Later means later
    bar.on_checked(bar.release, quiet=False)
    bar.update_now()
    busy[0] = True                                  # practice begins during the download
    assert until(lambda: bar.script, 5) and not bar.isVisible() and got == ["9.9.9"]
    busy[0] = False
    bar.come_back()
    bar.update_now()                                # no second download
    assert until(lambda: "installed" in got, 5) and got == ["9.9.9", "installed"]
