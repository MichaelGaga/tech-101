import json
import re
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parent.parent
CLIPS = ROOT / "assets" / "ui" / "clips"
MARKS = json.loads(re.search(r"const CLIPS = (.*);", (CLIPS / "marks.js").read_text(encoding="utf-8")).group(1))
LESSONS = {"app", *(f"{part}{n}" for part in "pi" for n in range(1, 12))}


@pytest.mark.parametrize("lang", ["en", "sn"])
def test_every_lesson_has_its_film(lang):
    assert MARKS[lang].keys() == LESSONS
    for lesson in LESSONS:
        film = CLIPS / lang / f"{lesson}.webm"
        assert film.stat().st_size > 20_000 and film.read_bytes()[:4] == b"\x1aE\xdf\xa3", film
        steps = MARKS[lang][lesson]
        assert steps == json.loads((CLIPS / lang / f"{lesson}.json").read_text()), f"run tools/make_clips.py marks ({lesson})"
        for step in steps.values() if isinstance(steps, dict) else steps:
            assert len(step) > 1 and step == sorted(set(step)), (lesson, step)


def test_both_languages_have_the_same_parts():
    size = lambda m: {k: [len(s) for s in (v.values() if isinstance(v, dict) else v)] for k, v in m.items()}  # noqa: E731
    assert size(MARKS["en"]) == size(MARKS["sn"])
