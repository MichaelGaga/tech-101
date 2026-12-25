"""Starts Tech 101. Tech101.exe --selftest <folder> goes through every lesson and writes pictures and selftest.txt."""
from __future__ import annotations

import sys
from pathlib import Path

from PySide6.QtWidgets import QApplication

from . import __version__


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
    from .window import Window
    win = Window()
    win.show()
    return app.exec()
