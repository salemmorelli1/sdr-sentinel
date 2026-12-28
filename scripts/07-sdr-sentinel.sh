#!/usr/bin/env bash
# Git Bash or Bash. "open" uses only the static web assets.
set -euo pipefail
export PYTHONUTF8=1
unset PYTHONHOME PYTHONPATH
action="${1:-open}"
case "$action" in
  open|setup|test|run|review) ;;
  *) echo "Choose open, setup, test, run or review." >&2; exit 2 ;;
esac
if [[ "$action" == review ]]; then
  if [[ $# != 2 || ! -f "$2" ]]; then
    echo 'Use bash scripts/07-sdr-sentinel.sh review "/path/to/shadow-box-123.json"' >&2
    exit 2
  fi
  case_file="$(cd -- "$(dirname -- "$2")" && pwd)/$(basename -- "$2")"
fi
script_dir="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)"
dest="$HOME/GitHub/sdr-sentinel"
root=""
for dir in "$script_dir/.." "$script_dir" "$PWD" "$dest"; do
  if [[ -f "$dir/src/sdr_sentinel/web/index.html" && -f "$dir/pyproject.toml" ]]; then
    root="$dir"
    break
  fi
done
if [[ -z "$root" ]]; then
  if [[ -e "$dest" ]]; then
    echo "Check $dest before retrying. The existing folder was left intact." >&2
    exit 1
  fi
  mkdir -p "$HOME/GitHub"
  git clone https://github.com/salemmorelli1/sdr-sentinel.git "$dest"
  root="$dest"
fi
cd -- "$root"
printf 'Working in %s\n' "$PWD"
if [[ "$action" == open ]]; then
  file="src/sdr_sentinel/web/index.html"
  echo "Open $PWD/$file in your browser to play."
  case "$(uname -s)" in
    MINGW*|MSYS*|CYGWIN*) start "" "$(cygpath -w "$PWD/$file")" ;;
    Darwin*) open "$file" ;;
    *) if command -v xdg-open >/dev/null; then xdg-open "$file"; fi ;;
  esac
  exit 0
fi
if [[ ! -f .venv/pyvenv.cfg ]]; then
  if [[ -e .venv ]]; then echo 'Check the existing .venv folder.' >&2; exit 1; fi
  if command -v py >/dev/null && py -3.12 -V >/dev/null 2>&1; then
    py -3.12 -m venv .venv
  elif command -v python >/dev/null && python -c 'import sys; sys.exit(sys.version_info < (3,11))'; then
    python -m venv .venv
  elif command -v python3 >/dev/null && python3 -c 'import sys; sys.exit(sys.version_info < (3,11))'; then
    python3 -m venv .venv
  else
    echo 'Install Python 3.12 for the reviewer. The game itself works without Python.' >&2
    exit 1
  fi
fi
python_bin=".venv/Scripts/python.exe"
if [[ ! -f "$python_bin" ]]; then python_bin=".venv/bin/python"; fi
if [[ ! -f "$python_bin" ]]; then
  echo "Check the interpreter in this project's .venv folder." >&2
  exit 1
fi
if [[ "$action" == setup || ! -f .venv/shadow-ready ]]; then
  "$python_bin" -m pip install --disable-pip-version-check -e ".[dev]"
  touch .venv/shadow-ready
fi
case "$action" in
  setup|test)
    "$python_bin" -m pytest -q
    echo 'Python checks passed. Use bash scripts/07-sdr-sentinel.sh open to play.'
    ;;
  run)
    echo "Open http://127.0.0.1:8007/ after startup. Keep this terminal open. Ctrl+C stops the server."
    exec "$python_bin" -m sdr_sentinel.cli serve ;;
  review)
    exec "$python_bin" -m sdr_sentinel.cli review "$case_file" ;;
esac
