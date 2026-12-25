import hashlib
import io

import pytest
from pathlib import Path

from tech101 import updater


def answer(name="Tech 101 9.10.0 - built 24-Dec-2026", digest=""):
    files = ["Tech101-Setup.exe", "Something-Else.exe"]
    return {"name": name, "assets": [{"name": "Tech101-Setup.exe", "size": 3, "browser_download_url": "https://evil.example/x.exe"}] + [
        {"name": f, "size": 3, "digest": digest, "browser_download_url": updater.DOWNLOADS + "x/" + f} for f in files]}


def test_versions():
    assert updater.is_newer("2.10.0", "2.9.1")
    assert not updater.is_newer("2.9.1", "2.9.1")
    assert not updater.is_newer("", "2.9.1")


def test_picks_the_right_download_and_only_from_github():
    rel = updater.read_release(answer(), installed=True)
    assert rel.version == "9.10.0" and rel.url == updater.DOWNLOADS + "x/Tech101-Setup.exe"
    rel = updater.read_release(answer(), installed=False)
    assert rel.url.endswith("Tech101-Setup.exe")
    assert updater.read_release(answer("no version"), installed=True) is None


def test_download_checks_the_fingerprint(tmp_path, monkeypatch):
    monkeypatch.setattr(updater, "_open", lambda url, timeout: io.BytesIO(b"abc"))
    good = updater.read_release(answer(digest="sha256:" + hashlib.sha256(b"abc").hexdigest()), installed=True)
    assert updater.download(good, tmp_path / "a").read_bytes() == b"abc"
    bad = updater.read_release(answer(digest="sha256:" + "0" * 64), installed=True)
    with pytest.raises(OSError):
        updater.download(bad, tmp_path / "b")
    assert not (tmp_path / "b").exists()


def test_scripts_wait_install_and_reopen():
    s = updater.installer_script(Path("C:/t/setup.exe"), Path("C:/Users/100% me/App"), 1234)
    assert "PID eq 1234" in s and "/VERYSILENT" in s and "/CURRENTUSER" in s and "100%% me" in s and "Tech101.exe" in s
