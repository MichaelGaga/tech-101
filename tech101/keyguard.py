"""Keeps the keys that would drop a learner out of the practice computer.

While practice is full screen and in front, the Windows key, Alt+Tab, Alt+Esc, Ctrl+Esc and Alt+F4 go to the
pretend computer instead of the real one. Everything else is left alone, on purpose:

* Ctrl+Alt+Delete belongs to Windows and no ordinary app can take it. It is the emergency way out.
* Ctrl+Shift+Esc (Task Manager) is left for helpers.
* Accessibility shortcuts such as Sticky Keys are never touched, because some learners need them.

It follows Microsoft's "Disabling Shortcut Keys in Games": a low-level keyboard hook that only acts while the
window is full screen and active. If the app stops for any reason, Windows drops the hook and the keys are back.
"""
from __future__ import annotations

import sys
import threading
from typing import Callable

VK_TAB, VK_ESCAPE, VK_F4, VK_LWIN, VK_RWIN = 0x09, 0x1B, 0x73, 0x5B, 0x5C
VK_CONTROL, VK_SHIFT = 0x11, 0x10
WIN_KEYS = (VK_LWIN, VK_RWIN)


class Decider:
    """Pure decision making, so it can be tested without a keyboard. Returns (swallow, message)."""

    def __init__(self):
        self.win_down = False      # we swallow the Windows key, so Windows can't tell us it is held
        self.win_alone = False
        self.held: set[int] = set()

    def key(self, vk: int, down: bool, alt: bool = False, ctrl: bool = False, shift: bool = False) -> tuple[bool, str]:
        if vk in WIN_KEYS:
            if down:
                if not self.win_down:
                    self.win_down = self.win_alone = True
                return True, ""
            was, alone = self.win_down, self.win_alone
            self.win_down = False
            return (True, "start" if alone else "") if was else (False, "")
        if not down:
            if vk in self.held:      # we swallowed its press, so swallow its release too
                self.held.discard(vk)
                return True, ""
            return False, ""
        repeat = vk in self.held
        message = None
        if self.win_down:
            self.win_alone, message = False, ""      # Windows key with a letter: nothing happens
        elif vk == VK_TAB and alt:
            message = "switch"
        elif vk == VK_ESCAPE and alt:
            message = ""
        elif vk == VK_ESCAPE and ctrl and not shift:
            message = "start"
        elif vk == VK_F4 and alt:
            message = "close"
        if message is None:
            return False, ""
        self.held.add(vk)
        return True, "" if repeat else message


class KeyGuard:
    """Holds the hook on its own thread, so a busy screen can never make the keyboard feel slow."""

    def __init__(self, window_id: int, on_key: Callable[[str], None]):
        self.window_id, self.on_key = window_id, on_key
        self.decider = Decider()
        self.thread: threading.Thread | None = None
        self.thread_id = 0
        self.ok = False
        self._started = threading.Event()

    def start(self) -> bool:
        if sys.platform != "win32" or self.thread:
            return self.ok
        self.thread = threading.Thread(target=self._run, name="keyguard", daemon=True)
        self.thread.start()
        self._started.wait(3)
        return self.ok

    def stop(self) -> None:
        if self.thread and self.thread_id:
            import ctypes
            ctypes.windll.user32.PostThreadMessageW(self.thread_id, 0x0012, 0, 0)  # WM_QUIT
            self.thread.join(3)
        self.thread, self.thread_id, self.ok = None, 0, False

    def _run(self) -> None:
        import ctypes
        from ctypes import wintypes

        user32 = ctypes.WinDLL("user32", use_last_error=True)
        kernel32 = ctypes.WinDLL("kernel32", use_last_error=True)

        class KBD(ctypes.Structure):
            _fields_ = [("vkCode", wintypes.DWORD), ("scanCode", wintypes.DWORD), ("flags", wintypes.DWORD),
                        ("time", wintypes.DWORD), ("dwExtraInfo", ctypes.c_size_t)]

        LRESULT = ctypes.c_ssize_t
        proc_t = ctypes.WINFUNCTYPE(LRESULT, ctypes.c_int, wintypes.WPARAM, wintypes.LPARAM)
        user32.SetWindowsHookExW.argtypes = [ctypes.c_int, proc_t, wintypes.HINSTANCE, wintypes.DWORD]
        user32.SetWindowsHookExW.restype = wintypes.HHOOK
        user32.CallNextHookEx.argtypes = [wintypes.HHOOK, ctypes.c_int, wintypes.WPARAM, wintypes.LPARAM]
        user32.CallNextHookEx.restype = LRESULT
        user32.UnhookWindowsHookEx.argtypes = [wintypes.HHOOK]
        user32.GetForegroundWindow.restype = wintypes.HWND
        user32.GetAsyncKeyState.argtypes = [ctypes.c_int]
        user32.GetAsyncKeyState.restype = ctypes.c_short
        kernel32.GetModuleHandleW.argtypes = [wintypes.LPCWSTR]
        kernel32.GetModuleHandleW.restype = wintypes.HMODULE

        def held(vk: int) -> bool:
            return bool(user32.GetAsyncKeyState(vk) & 0x8000)

        @proc_t
        def hook(code, wparam, lparam):
            if code == 0:
                try:
                    k = ctypes.cast(lparam, ctypes.POINTER(KBD)).contents
                    if (user32.GetForegroundWindow() or 0) == self.window_id:
                        swallow, message = self.decider.key(k.vkCode, not k.flags & 0x80, bool(k.flags & 0x20),
                                                            held(VK_CONTROL), held(VK_SHIFT))
                        if message:
                            self.on_key(message)
                        if swallow:
                            return 1
                    else:
                        self.decider = Decider()
                except Exception:  # noqa: BLE001 - a fault here must never block the keyboard
                    pass
            return user32.CallNextHookEx(None, code, wparam, lparam)

        self.thread_id = kernel32.GetCurrentThreadId()
        handle = user32.SetWindowsHookExW(13, hook, kernel32.GetModuleHandleW(None), 0)  # WH_KEYBOARD_LL
        self.ok = bool(handle)
        self._started.set()
        msg = wintypes.MSG()
        while handle and user32.GetMessageW(ctypes.byref(msg), None, 0, 0) > 0:
            pass
        if handle:
            user32.UnhookWindowsHookEx(handle)
