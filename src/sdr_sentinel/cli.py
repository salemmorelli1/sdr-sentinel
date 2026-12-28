"""Local Shadow Box game and JSON reviewer."""

import argparse
from pathlib import Path

import uvicorn

from .api import create_app
from .review import Case, review


def main(argv: list[str] | None = None) -> None:
    parser = argparse.ArgumentParser(prog="shadow-box", description=__doc__)
    commands = parser.add_subparsers(dest="action", required=True)
    run = commands.add_parser("serve", help="Open the local game server.")
    run.add_argument("--port", type=int, default=8007)
    report = commands.add_parser("review", help="Check the downloaded case file.")
    report.add_argument("path", type=Path)
    args = parser.parse_args(argv)
    if args.action == "serve":
        if not 1 <= args.port <= 65535:
            parser.error("Use a port from 1 through 65535.")
        uvicorn.run(create_app(), host="127.0.0.1", port=args.port)
        return
    try:
        if args.path.stat().st_size > 65536:
            parser.error("Expected a small game export.")
        print(review(Case.model_validate_json(args.path.read_bytes())).model_dump_json(indent=2))
    except (OSError, ValueError) as exc:
        parser.error(str(exc))


if __name__ == "__main__":
    main()
