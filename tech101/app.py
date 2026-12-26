"""Starts Tech 101. Tech101.exe --selftest <folder> goes through every lesson and writes pictures and selftest.txt."""
from __future__ import annotations

import hashlib
import sys
from pathlib import Path

from PySide6.QtNetwork import QLocalServer, QLocalSocket
from PySide6.QtWidgets import QApplication

from . import __version__


def _pipe() -> str:
    return "Tech101-" + hashlib.sha256(str(Path.home()).encode()).hexdigest()[:12]


def hand_over(name: str) -> bool:
    """Is Tech 101 open already? Then ask it to come to the front. An open copy that doesn't answer doesn't count."""
    s = QLocalSocket()
    s.connectToServer(name)
    if not s.waitForConnected(500):
        return False
    if sys.platform == "win32":
        import ctypes
        ctypes.windll.user32.AllowSetForegroundWindow(-1)      # Windows lets only the newest app pass this on
    s.write(b"show")
    return s.waitForReadyRead(3000) and bytes(s.readAll().data()) == b"ok"


def listen(name: str, show) -> QLocalServer:
    """Answers the copies that are started later: double-clicking the picture twice is easily done."""
    server = QLocalServer()
    server.setSocketOptions(QLocalServer.SocketOption.UserAccessOption)

    def called():
        s = server.nextPendingConnection()
        s.disconnected.connect(s.deleteLater)
        s.write(b"ok")
        s.flush()
        show()
    server.newConnection.connect(called)
    if not server.listen(name):
        QLocalServer.removeServer(name)
        server.listen(name)
    return server


def main(argv=None) -> int:
    argv = list(sys.argv if argv is None else argv)
    if "--selftest" in argv:
        i = argv.index("--selftest") + 1
        from .selftest import run
        return run(Path(argv[i]) if len(argv) > i else Path("selftest"))
    if sys.platform == "win32":
        try:
            import ctypes
            ctypes.windll.shell32.SetCurrentProcessExplicitAppUserModelID("MikesModdingWorkshop.Tech101")
        except Exception:  # noqa: BLE001
            pass
    app = QApplication(argv)
    app.setApplicationName("Tech 101")
    app.setApplicationVersion(__version__)
    if hand_over(_pipe()):
        return 0
    from .window import Window
    win = Window()
    server = listen(_pipe(), win.come_forward)  # noqa: F841 - kept for as long as the app is open
    win.open_up()
    return app.exec()
