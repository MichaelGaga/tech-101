import json
import re
import shutil
import subprocess
import sys
from pathlib import Path

import pytest

from tech101.update_bar import WORDS, WORDS_SN

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "tools"))
from make_voices_sn import spoken  # noqa: E402

needs_node = pytest.mark.skipif(not shutil.which("node"), reason="needs Node")


def node(*args):
    return json.loads(subprocess.run(["node", *map(str, args)], capture_output=True, encoding="utf-8", cwd=ROOT).stdout)


@needs_node
def test_every_line_has_shona():
    assert node(ROOT / "tools/strings.js", "missing") == []


@needs_node
def test_the_shona_voice_gets_words_it_can_read():
    lines = node(ROOT / "tools/list_lines.js", "sn")
    assert len(lines) > 700
    for t in lines.values():
        s = spoken(t)
        assert re.search("[a-z]", s) and not re.search(r"[^a-z ',.!?:;]", s), (t, s)


def test_the_update_bar_has_the_same_words_and_slots():
    assert WORDS.keys() == WORDS_SN.keys()
    for k, v in WORDS.items():
        assert set(re.findall(r"{\w+}", v)) == set(re.findall(r"{\w+}", WORDS_SN[k])), k
