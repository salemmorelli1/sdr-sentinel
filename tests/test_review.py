import json
import shutil
import subprocess
from pathlib import Path

import httpx
import pytest
from pydantic import ValidationError

from sdr_sentinel.api import WEB, create_app
from sdr_sentinel.cli import main
from sdr_sentinel.review import Case, deal, review

ROOT = Path(__file__).resolve().parents[1]
EXAMPLE = ROOT / "docs" / "example.json"


def case():
    return Case.model_validate_json(EXAMPLE.read_bytes())


def test_review_and_cli(capsys):
    result = review(case())
    assert result.film_used == 2
    assert len(result.history) == 6
    assert all(sum(s.probability) == pytest.approx(1) for s in result.history)
    assert result.brier == pytest.approx(0.943860211)
    main(["review", str(EXAMPLE)])
    assert json.loads(capsys.readouterr().out) == result.model_dump()


def test_only_the_six_vault_contract_is_accepted():
    data = json.loads(EXAMPLE.read_bytes())
    data["log"][0]["other_data"] = "any"
    with pytest.raises(ValidationError):
        Case.model_validate(data)


def test_bad_totals_and_nonfinite():
    data = case()
    data.posterior[0] = 0.9
    with pytest.raises(ValueError, match="probabilities"):
        review(data)
    payload = json.loads(EXAMPLE.read_bytes())
    payload["posterior"][2] = float("nan")
    with pytest.raises(ValidationError):
        Case.model_validate(payload)


@pytest.mark.parametrize(
    "field", ["seal", "repeat", "score", "film", "count", "result", "claim", "vault"]
)
def test_altered_replays_fail(field):
    data = case()
    if field == "seal":
        data.log[0].seal = data.log[0].who
    elif field == "repeat":
        data.log[1] = data.log[0]
    elif field == "score":
        data.log[0].accuracy = 72
    elif field == "film":
        data.log[1].fact = not data.log[1].fact
    elif field == "count":
        data.log[5].result = "missed"
    elif field == "result":
        data.won = not data.won
    elif field == "claim":
        data.log[0].claim = not data.log[0].claim
    else:
        data.vault = (data.vault + 1) % 6
    with pytest.raises(ValueError):
        review(data)


def test_valid_decks_include_two_correlated_reprints():
    for i in (1, 158, 999999):
        for level in (1, 5, 10):
            for role in ("archivist", "analyst"):
                vault, cards = deal(i, level, role)
                assert 0 <= vault < 6 and len(cards) == 12
                for a, b in zip(cards[:2], cards[10:], strict=True):
                    assert a.root == b.root and a.who != b.who
                    assert a.claim == b.claim and a.topic == b.topic


@pytest.mark.skipif(
    not shutil.which("node"), reason="Node is optional for the local Python reviewer."
)
def test_javascript_cross_check_500_cases():
    fixtures = subprocess.check_output(
        ["node", str(ROOT / "scripts/simulate.cjs"), "parity"], cwd=ROOT
    )
    rows = fixtures.splitlines()
    assert len(rows) == 500
    for row in rows:
        data = Case.model_validate_json(row)
        report = review(data)
        assert report.film_used == 2
        assert data.posterior == pytest.approx(report.history[-1].probability, rel=0, abs=1e-11)
        assert all(0 <= step.entropy_bits < 2.59 for step in report.history)
        assert 0 <= report.brier <= 2


@pytest.fixture
def anyio_backend():
    return "asyncio"


@pytest.mark.anyio
async def test_service_and_packaged_game():
    async with httpx.AsyncClient(
        transport=httpx.ASGITransport(app=create_app()), base_url="http://localhost"
    ) as c:
        assert (await c.get("/healthz")).json() == {"status": "ok"}
        assert (await c.get("/")).content == (WEB / "index.html").read_bytes()
        for path in WEB.rglob("*"):
            if path.is_file():
                assert (
                    await c.get("/" + path.relative_to(WEB).as_posix())
                ).content == path.read_bytes()
        assert (await c.post("/api/review", json={})).status_code == 422
        data = json.loads(EXAMPLE.read_bytes())
        assert (await c.post("/api/review", json=data)).json()["vault"] == review(case()).vault
        data["won"] = not data["won"]
        assert (await c.post("/api/review", json=data)).status_code == 422
