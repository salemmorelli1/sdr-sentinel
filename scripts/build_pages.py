"""Copy the exact static release allowlist into an empty build directory."""

from pathlib import Path
from shutil import copyfile

ROOT = Path(__file__).resolve().parents[1]
WEB = ROOT / "src/sdr_sentinel/web"
SITE = ROOT / "dist/site"
FILES = (
    "index.html",
    "controller.css",
    "controller.js",
    "style.css",
    "mark.svg",
    "game.js",
    "rules.js",
    "input.js",
    "assets/vesper.webp",
    "assets/witnesses.webp",
)


def build() -> None:
    SITE.mkdir(parents=True, exist_ok=True)
    extra = [
        f
        for f in SITE.rglob("*")
        if f.is_symlink() or (f.is_file() and f.relative_to(SITE).as_posix() not in FILES)
    ]
    if extra:
        raise SystemExit("Choose an empty dist/site directory before building.")
    for name in FILES:
        src = WEB / name
        if src.is_symlink() or not src.is_file():
            raise SystemExit(f"Missing or invalid asset {name}")
        dst = SITE / name
        dst.parent.mkdir(exist_ok=True, parents=True)
        copyfile(src, dst)
    print(f"Prepared {len(FILES)} static files in {SITE}")


if __name__ == "__main__":
    build()
