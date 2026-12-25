"""Records every line the lessons can read aloud, in a natural British English voice.

Run when the app is built (GitHub does it, see .github/workflows/build.yml). Needs Node, piper-tts and soundfile:
    python tools/make_voices.py assets/ui/voices

The voice is Piper, an offline voice maker, only used here at build time. tools/list_lines.js gives each line its
file name, the same one the screens look for. Existing recordings are kept, so only new lines are made.
"""
from __future__ import annotations

import html
import json
import re
import subprocess
import sys
import tempfile
import urllib.request
from pathlib import Path

HERE = Path(__file__).resolve().parent
VOICES = [("cori", "high"), ("cori", "medium"), ("alba", "medium")]   # British English, first that downloads
URL = "https://huggingface.co/rhasspy/piper-voices/resolve/main/en/en_GB/{n}/{q}/en_GB-{n}-{q}.onnx"
SLOWER = 1.12


def spoken(text: str) -> str:
    """What the voice reads: signs turned into words, so it never trips over a symbol."""
    t = html.unescape(text)
    for a, b in {"→": " to ", "×": " times ", "÷": " divided by ", "&": " and ", "’": "'", "“": '"', "”": '"', "…": "..."}.items():
        t = t.replace(a, b)
    t = re.sub(r"\$(\d+)", r"\1 dollars", t)
    return re.sub(r"\s+", " ", t).strip()


def get_model(work: Path) -> Path:
    for n, q in VOICES:
        m = work / f"en_GB-{n}-{q}.onnx"
        try:
            if not m.exists():
                urllib.request.urlretrieve(URL.format(n=n, q=q) + ".json", str(m) + ".json")
                urllib.request.urlretrieve(URL.format(n=n, q=q), m)
            return m
        except OSError as e:
            m.unlink(missing_ok=True)
            print("could not get", n, q, e)
    raise SystemExit("No voice could be downloaded.")


def record(voice, how, words: str):
    import numpy as np
    parts = list(voice.synthesize(words, syn_config=how))
    if not parts:
        return None, 0
    rate = parts[0].sample_rate
    quiet = np.zeros(int(rate * 0.12), dtype=np.float32)
    gap = np.zeros(int(rate * 0.18), dtype=np.float32)
    return np.concatenate([quiet] + [x for p in parts for x in (p.audio_float_array, gap)]).astype(np.float32), rate


def sounds_right(sound, rate: int, text: str) -> bool:
    """Not silent, not cut short, not stuck."""
    if sound is None:
        return False
    secs = len(sound) / rate
    return 0.5 < secs < 4 + len(text) * 0.16 and float(abs(sound).max()) >= 0.02


def main(out: str) -> int:
    import soundfile as sf
    from piper_tts import PiperVoice, SynthesisConfig

    folder = Path(out)
    folder.mkdir(parents=True, exist_ok=True)
    work = Path(tempfile.gettempdir()) / "tech101_voice_model"
    work.mkdir(parents=True, exist_ok=True)
    lines = json.loads(subprocess.run(["node", str(HERE / "list_lines.js")], check=True, capture_output=True, encoding="utf-8").stdout)
    todo = {k: t for k, t in lines.items() if not (folder / f"{k}.ogg").exists()}
    odd = []
    if todo:
        voice = PiperVoice.load(str(get_model(work)))
        how = SynthesisConfig(length_scale=SLOWER)
        for k, t in todo.items():
            say = spoken(t)
            for words in (say, say, say.rstrip(".") + ".", say.rstrip(".") + "!"):     # a short line can come out wrong; try again
                sound, rate = record(voice, how, words)
                if sounds_right(sound, rate, t):
                    tmp = folder / f"{k}.part"
                    sf.write(str(tmp), sound, rate, format="OGG", subtype="VORBIS")
                    tmp.replace(folder / f"{k}.ogg")
                    break
            else:
                odd.append(f"{t} ({0 if sound is None else len(sound) / rate:.1f}s)")
    for f in folder.glob("*.ogg"):              # lines that are no longer in the lessons
        if f.stem not in lines:
            f.unlink()
    have = {k: 1 for k in lines if (folder / f"{k}.ogg").exists()}
    (folder / "voices.js").write_text("window.VOICES = " + json.dumps(have, separators=(",", ":")) + ";\n", encoding="utf-8")
    size = sum(f.stat().st_size for f in folder.glob("*.ogg")) / 1e6
    print(f"{len(have)} of {len(lines)} lines recorded ({len(todo)} new), {size:.1f} MB")
    if odd:
        # The rest are kept. The app's self-test stops the build if a lesson needs one of these.
        print("::warning::no good recording for: " + "; ".join(odd))
    return 0 if len(have) > len(lines) * 0.98 else 1


if __name__ == "__main__":
    sys.exit(main(sys.argv[1] if len(sys.argv) > 1 else "assets/ui/voices"))
