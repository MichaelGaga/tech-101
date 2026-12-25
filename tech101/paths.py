"""Where Tech 101 keeps its progress and finds its screens."""
import os
import sys
from pathlib import Path


def bundle_dir() -> Path:
    return Path(getattr(sys, "_MEIPASS", Path(__file__).resolve().parent.parent))


def asset(*parts: str) -> Path:
    return bundle_dir().joinpath("assets", *parts)


def data_dir() -> Path:
    override = os.environ.get("TECH101_DATA_DIR")
    d = Path(override) if override else Path(os.environ.get("APPDATA") or Path.home() / ".config") / "Tech 101"
    d.mkdir(parents=True, exist_ok=True)
    return d
