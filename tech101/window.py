"""The Tech 101 window: the screens in assets/ui, linked to Python for full screen, keys, progress and updates."""
from __future__ import annotations

import json
from pathlib import Path

from PySide6.QtCore import QObject, Qt, QTimer, QUrl, Signal, Slot
from PySide6.QtGui import QIcon
from PySide6.QtWebChannel import QWebChannel
from PySide6.QtWebEngineCore import QWebEnginePage, QWebEngineProfile, QWebEngineSettings
from PySide6.QtWebEngineWidgets import QWebEngineView
from PySide6.QtWidgets import QMainWindow, QVBoxLayout, QWidget

from . import __version__
from .keyguard import KeyGuard
from .paths import asset, data_dir
from .update_bar import WORDS, WORDS_SN, UpdateBar

BAR_STYLE = """
#updateBar { background: #ffcf3f; border-bottom: 3px solid #23163a; }
#updateBar QLabel { color: #23163a; font: 600 12pt "Segoe UI"; }
#updateBar QPushButton { background: #ffffff; color: #23163a; border: 2px solid #23163a; border-radius: 10px;
                         padding: 7px 16px; font: 600 11pt "Segoe UI"; }
#updateBar QPushButton#primary { background: #ff6a4d; }
"""


def progress_file() -> Path:
    return data_dir() / "progress.json"


class Bridge(QObject):
    """What the screens can ask of the app. key(name) tells the pretend computer about a key we held back."""
    key = Signal(str)

    def __init__(self, window: "Window"):
        super().__init__(window)
        self.window_ = window

    @Slot(result=str)
    def load(self) -> str:
        try:
            text = progress_file().read_text(encoding="utf-8")
            return text if isinstance(json.loads(text), dict) else "{}"
        except (OSError, ValueError):
            return "{}"

    @Slot(str)
    def save(self, text: str) -> None:
        if not isinstance(json.loads(text), dict):
            return
        f = progress_file()
        tmp = f.with_suffix(".tmp")
        tmp.write_text(text, encoding="utf-8")
        tmp.replace(f)

    @Slot(bool)
    def practice(self, on: bool) -> None:
        self.window_.set_practice(on)

    @Slot()
    def checkUpdates(self) -> None:  # noqa: N802 - called from the screens
        self.window_.update_bar.check()

    @Slot(str)
    def language(self, code: str) -> None:
        self.window_.language = code

    @Slot(result=str)
    def version(self) -> str:
        return __version__


class Page(QWebEnginePage):
    """The screens are all local. Nothing in them may lead out to the real web."""

    def __init__(self, profile, parent=None):
        super().__init__(profile, parent)
        self.errors: list[str] = []

    def acceptNavigationRequest(self, url, kind, main):  # noqa: N802
        return url.isLocalFile()

    def createWindow(self, kind):  # noqa: N802
        return None

    def javaScriptConsoleMessage(self, level, message, line, source):  # noqa: N802
        if level == QWebEnginePage.JavaScriptConsoleMessageLevel.ErrorMessageLevel:
            self.errors.append(f"{message} ({source.rsplit('/', 1)[-1]}:{line})")


class Window(QMainWindow):
    def __init__(self):
        super().__init__()
        self.setWindowTitle("Tech 101")
        self.setWindowIcon(QIcon(str(asset("icon.png"))))
        self.resize(1360, 860)
        self.setMinimumSize(760, 560)
        self.in_practice = False
        self.was_max = False
        self.guard: KeyGuard | None = None
        body = QWidget(self)
        box = QVBoxLayout(body)
        box.setContentsMargins(0, 0, 0, 0)
        box.setSpacing(0)
        self.setCentralWidget(body)
        self.language = "en"
        self.update_bar = UpdateBar(self, is_busy=lambda: self.in_practice, words=lambda: WORDS_SN if self.language == "sn" else WORDS)
        self.update_bar.setStyleSheet(BAR_STYLE)
        box.addWidget(self.update_bar)
        self.view = QWebEngineView(self)
        self.profile = QWebEngineProfile(self)           # nothing kept by the web part: progress is ours
        self.page = Page(self.profile, self)
        self.view.setPage(self.page)
        s = self.page.settings()
        s.setAttribute(QWebEngineSettings.WebAttribute.LocalContentCanAccessRemoteUrls, False)
        s.setAttribute(QWebEngineSettings.WebAttribute.PlaybackRequiresUserGesture, False)
        self.view.setContextMenuPolicy(Qt.ContextMenuPolicy.NoContextMenu)
        self.bridge = Bridge(self)
        self.channel = QWebChannel(self.page)
        self.channel.registerObject("bridge", self.bridge)
        self.page.setWebChannel(self.channel)
        box.addWidget(self.view, 1)
        self.view.load(QUrl.fromLocalFile(str(asset("ui", "index.html"))))
        self.view.setFocus()

    # -- the practice computer fills the screen ---------------------------------------------------
    def set_practice(self, on: bool) -> None:
        if on == self.in_practice:
            return
        self.in_practice = on
        if on:
            self.update_bar.hide()
            self.was_max = self.isMaximized()
            self.showFullScreen()
            self.guard = KeyGuard(int(self.winId()), self.bridge.key.emit)
            self.guard.start()
        else:
            if self.guard:
                self.guard.stop()
                self.guard = None
            self.showMaximized() if self.was_max else self.showNormal()
            if self.update_bar.release and not self.update_bar.isVisible():
                QTimer.singleShot(400, lambda: self.update_bar.on_checked(self.update_bar.release, quiet=True))
        self.view.setFocus()

    def closeEvent(self, event) -> None:  # noqa: N802
        """Never argue with a close: progress is saved as it happens, and Windows may be shutting down."""
        if self.guard:
            self.guard.stop()
            self.guard = None
        self.in_practice = False
        event.accept()
