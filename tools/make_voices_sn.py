"""Records every Shona line the lessons can read aloud. The partner of tools/make_voices.py.

Run when the app is built (GitHub does it). Needs Node, torch, transformers and soundfile:
    python tools/make_voices_sn.py assets/ui/voices/sn

The voice is Meta's MMS text-to-speech model for Shona (facebook/mms-tts-sna, CC BY-NC 4.0: free, not for selling),
the same one Taura uses. It only knows Shona spelling, so English words and numbers are spelled the way they are said.
"""
from __future__ import annotations

import html
import json
import re
import subprocess
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
MODEL = "facebook/mms-tts-sna"
SPEED = 0.88

# English words as a Shona speaker says them. Each is matched at the end of a word, so paWindows and maapp work too.
SAY = {
    "double-click": "dhabhuru kiriki", "right-click": "raiti kiriki", "practice.soup": "purakitisi dhoti supu", "bus times": "bhasi taimusi",
    "put it back": "puti iti bheki", "bin it": "bhini iti", "save it": "seivhi iti", "close it anyway": "kirozi iti eniwei", "my files": "mai fairizi",
    "app shop": "apu shopu", "app store": "apu sitoro", "microsoft store": "maikurosofuti sitoro", "google play": "gugo purei", "garden diary": "gadheni dhayari",
    "file explorer": "fairi ekisipurora", "title bar": "taitoro bha", "space bar": "sipeisi bha", "caps lock": "kepisi roko", "data link": "dheita rinki",
    "osi layers": "o esi ai reyasi", "recently deleted": "risenduri dhiritidhi", "operating system": "opureitingi sisitimu", "customer care": "kasitoma keya", "kind regards": "kaindi rigadzi", "touchpad": "tachipedhi",
    "connected, no internet": "konekitidhi, no intaneti", "wi-fi": "waifai", "windows": "windosi", "start": "sitati", "restart": "risitati", "notes": "noutsi",
    "app": "apu", "apps": "apusi", "laptop": "raputopu", "desktop": "desikitopu", "ram": "remu", "ssd": "esi esi dhi", "password": "pasiwedhi", "enter": "enta", "backspace": "bhekisipeisi", "tab": "tabhu",
    "chip": "chipu", "mac": "meki", "macos": "meki o esi", "ios": "ai o esi", "memory": "memori", "storage": "sitoreji", "printer": "purinda", "calculator": "karukureta",
    "network": "netiweki", "mouse": "mausi", "ctrl": "kontiroro", "shift": "shifuti", "alt": "oruti", "esc": "esikepu", "documents": "dhokumendisi", "back": "bheki",
    "tv": "tivhi", "gb": "gigabhaiti", "android": "andiroidhi", "kernel": "keneri", "maps": "mapisi", "torch": "tochi", "program": "purogiramu", "browser": "bhurauza",
    "server": "sevha", "virus": "vhairasi", "microsoft": "maikurosofuti", "click": "kiriki", "folder": "foridha", "bin": "bhini", "diary": "dhayari", "dock": "dhoku",
    "processor": "purosesa", "email": "imeiri", "bug": "bhagi", "music": "myuziki", "clock": "kiroko", "messages": "mesejizi",
    "updater": "apudheita", "update": "apudheiti", "dns": "dhi eni esi", "firefox": "faya fokisi", "chrome": "kuromu", "edge": "eji", "send": "sendi",
    "application": "apurikesheni", "presentation": "purezenteisheni", "session": "sesheni", "transport": "tiransipoti", "physical": "fizikaru", "https": "eichi ti ti pi esi",
    "hardware": "hadhuwea", "software": "sofutuwea", "microwave": "maikuroweivhi", "icon": "aikoni", "taskbar": "tasikibha", "loader": "roudha", "installer": "insitora",
    "install": "insitoro", "minimise": "minimaizi", "maximise": "makisimaizi", "finder": "fainda", "apple": "apuro", "settings": "setingisi", "web": "webhu",
    "advert": "adhivheti", "sponsored": "siponsadhi", "photos": "foutouzi", "remove": "rimuvhu", "file": "fairi", "edit": "editi", "view": "vhiyu", "copy": "kopi",
    "paste": "peisiti", "approved": "apuruvhudhi", "undo": "anidhu", "drag": "dhuregi", "tablet": "tabhureti", "data": "dheita", "center": "senta", "camera": "kamera", "save": "seivhi",
}
NUMBERS = {"16": "gumi nenhanhatu", "500": "mazana mashanu", "404": "ina ziro ina", "2019": "zviuru zviviri negumi nepfumbamwe", "10": "gumi", "2": "mbiri", "1": "imwe", "4": "ina", "3": "tatu", "5": "shanu", "6": "nhanhatu", "7": "nomwe", "8": "sere", "9": "pfumbamwe"}
ENGLISH = re.compile(r"\b(you|your|not|this|we|it|page|dear|reply|restart|turn)\b", re.I)


def spoken(text: str) -> str:
    """The line in Shona spelling only. "Page not found (Peji harina kuwanikwa)" is said as just the Shona part."""
    t = html.unescape(text).replace("’", "'")
    m = re.match(r"([^()]+)\(([^()]+)\)", t)
    if m and ENGLISH.search(m[1]):
        t = m[2] + t[m.end():]
    t = t.replace("(+)", "").replace("+", " purasi ").replace("(", ", ").replace(")", "")
    t = re.sub(r"\$2\b", "madhora maviri", t).lower()
    for a in sorted(SAY, key=len, reverse=True):
        t = re.sub(re.escape(a) + r"(?![a-z])", SAY[a], t)
    t = re.sub(r"\d+", lambda n: " " + NUMBERS.get(n[0], " ".join(NUMBERS.get(d, "") for d in n[0])) + " ", t)
    t = re.sub(r"\s+-|-", " ", re.sub(r"[“”\"…]", " ", t))
    t = re.sub(r"\b([bcdfghjklmnpqrstvwxyz])\b(?!')", lambda c: {"c": "si", "v": "vhi", "z": "zedhi", "x": "ekisi"}.get(c[1], c[1]), t)
    return re.sub(r"\s+([,.!?:])", r"\1", re.sub(r"\s+", " ", t)).strip()


def main(out: str) -> int:
    import numpy as np
    import soundfile as sf
    import torch
    from transformers import AutoTokenizer, VitsModel

    folder = Path(out)
    folder.mkdir(parents=True, exist_ok=True)
    lines = json.loads(subprocess.run(["node", str(HERE / "list_lines.js"), "sn"], check=True, capture_output=True, encoding="utf-8").stdout)
    todo = {k: t for k, t in lines.items() if not (folder / f"{k}.ogg").exists()}
    odd = []
    if todo:
        tok, model = AutoTokenizer.from_pretrained(MODEL), VitsModel.from_pretrained(MODEL)
        model.speaking_rate = SPEED
        rate = model.config.sampling_rate
        gap = np.zeros(int(rate * 0.3), dtype=np.float32)
        for k, t in todo.items():
            bits = [b.strip() for b in re.split(r"(?<=[.!?:;])\s+", spoken(t)) if re.search(r"[a-z]", b)]
            for seed in (7, 11, 23):
                sound = [gap[: len(gap) // 2]]
                for b in bits:
                    torch.manual_seed(seed)             # the same recording every build
                    ids = tok(b, return_tensors="pt")
                    if ids["input_ids"].shape[-1] > 1:
                        with torch.no_grad():
                            sound += [model(**ids).waveform[0].numpy(), gap]
                wave = np.concatenate(sound).astype(np.float32)
                loud, secs = float(np.abs(wave).max()), len(wave) / rate
                if 0.6 < secs < 5 + len(t) * 0.17 and loud > 0.02:
                    tmp = folder / f"{k}.part"
                    sf.write(str(tmp), wave / loud * 0.85, rate, format="OGG", subtype="VORBIS")
                    tmp.replace(folder / f"{k}.ogg")
                    break
            else:
                odd.append(f"{t} ({secs:.1f}s)")
    for f in folder.glob("*.ogg"):              # lines that are no longer in the lessons
        if f.stem not in lines:
            f.unlink()
    have = {k: 1 for k in lines if (folder / f"{k}.ogg").exists()}
    (folder / "voices.js").write_text("window.VOICES_SN = " + json.dumps(have, separators=(",", ":")) + ";\n", encoding="utf-8")
    size = sum(f.stat().st_size for f in folder.glob("*.ogg")) / 1e6
    print(f"{len(have)} of {len(lines)} Shona lines recorded ({len(todo)} new), {size:.1f} MB")
    if odd:
        print("::warning::no good recording for: " + "; ".join(odd))
    return 0 if len(have) > len(lines) * 0.98 else 1


if __name__ == "__main__":
    sys.exit(main(sys.argv[1] if len(sys.argv) > 1 else "assets/ui/voices/sn"))
