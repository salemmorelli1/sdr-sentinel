"""Audit an end-of-game export. No data sources beyond a six-round fictional deal."""

from __future__ import annotations

from dataclasses import dataclass
from fractions import Fraction
from math import isclose, log2
from typing import Annotated, Literal

from pydantic import BaseModel, ConfigDict, Field

Vault = Annotated[int, Field(ge=0, le=5)]
Role = Literal["analyst", "archivist"]
MASKS = (7, 11, 19, 35, 13, 21, 37, 25, 41, 49)
VENUES = (
    "Observatory",
    "Clock Tower",
    "Central Station",
    "Lyric Theatre",
    "Grand Hotel",
    "Lighthouse",
)


class Record(BaseModel):
    model_config = ConfigDict(extra="forbid", strict=True, allow_inf_nan=False)


class Statement(Record):
    id: int = Field(ge=0, le=11)
    who: Vault
    seal: Vault
    topic: int = Field(ge=0, le=9)
    accuracy: int = Field(ge=69, le=95)
    root: int = Field(ge=0, le=9)
    relayed: bool = Field(alias="copy")
    claim: bool
    result: Literal["heard", "verified", "withheld", "missed"]
    fact: bool | None = None


class Case(Record):
    version: Literal[1]
    seed: int = Field(ge=1, le=999999)
    level: int = Field(ge=1, le=10)
    role: Role
    vault: Vault
    verdict: Vault
    log: list[Statement] = Field(min_length=6, max_length=6)
    posterior: list[Annotated[float, Field(ge=0, le=1)]] = Field(min_length=6, max_length=6)
    won: bool


class Step(Record):
    turn: int
    fresh: bool
    entropy_bits: float
    probability: list[float]


class Audit(Record):
    vault: str
    opened: str
    won: bool
    brier: float
    independent_sources: int
    film_used: int
    history: list[Step]


class Draw:
    """Mirror the browser's deterministic game shuffle, solely for reproducible deals."""

    def __init__(self, seed: int) -> None:
        self.state = seed

    def take(self) -> float:
        self.state = (1664525 * self.state + 1013904223) % (1 << 32)
        return self.state / (1 << 32)

    def shuffle(self, seq: list[int]) -> list[int]:
        for i in range(len(seq) - 1, 0, -1):
            j = int(self.take() * (i + 1))
            seq[i], seq[j] = seq[j], seq[i]
        return seq


@dataclass(frozen=True)
class Card:
    who: int
    root: int
    topic: int
    accuracy: int
    claim: bool


def mark(topic: int, vault: int) -> bool:
    return bool(MASKS[topic] & (1 << vault))


def deal(seed: int, level: int, role: Role) -> tuple[int, list[Card]]:
    rng = Draw(seed ^ 0x4257A)
    people = rng.shuffle(list(range(6)))
    order = rng.shuffle(list(range(10)))
    topics = order[:8] + [order[0], order[2]]
    scores = rng.shuffle([95, 91, 88, 86, 85, 82, 79, 78, 83, 90])
    penalty = level - 1 if role == "analyst" else 10 - level
    secret = Draw(seed ^ 0x324ECDD)
    for _ in range(4):
        secret.take()
    vault = int(secret.take() * 6)
    cards = []
    for i, t in enumerate(topics):
        a = scores[i] - penalty
        truth = mark(t, vault)
        claim = truth if secret.take() * 100 < a else not truth
        cards.append(Card(people[i % 6], i, t, a, claim))
    for i in [0, 1]:
        c = cards[i]
        cards.append(Card(people[i + 4], i, c.topic, c.accuracy, c.claim))
    return vault, cards


def review(case: Case) -> Audit:
    """Recreate a case and compare exact rational weights with the browser output."""
    vault, cards = deal(case.seed, case.level, case.role)
    if vault != case.vault or case.won != ((case.verdict == vault) == (case.role == "analyst")):
        raise ValueError("Case outcome does not match this deal.")
    history = []
    weights = [1] * 6
    spent = 0
    used: set[int] = set()
    credited: set[int] = set()
    for turn, e in enumerate(case.log, 1):
        if (
            e.id in used
            or e.who == e.seal
            or not any(c.who == e.seal and i not in used for i, c in enumerate(cards))
        ):
            raise ValueError("Unavailable card or closed witness.")
        used.add(e.id)
        if cards[e.id] != Card(e.who, e.root, e.topic, e.accuracy, e.claim) or e.relayed != (
            e.id >= 10
        ):
            raise ValueError("Card does not match this deal.")
        if e.result != "heard":
            spent += 1
        if (
            spent > 2
            or (e.result == "verified" and case.role != "analyst")
            or (e.result == "withheld" and case.role != "archivist")
        ):
            raise ValueError("Film budget or role mismatch.")
        fact = mark(e.topic, vault) if e.result == "verified" else None
        if e.fact is not fact:
            raise ValueError("Inconsistent film result.")
        fresh = e.root not in credited and e.result != "withheld"
        if fresh:
            credited.add(e.root)
            for i in range(6):
                weights[i] *= e.accuracy if mark(e.topic, i) == e.claim else 100 - e.accuracy
        if fact is not None:
            weights = [w if mark(e.topic, i) == fact else 0 for i, w in enumerate(weights)]
        probability = [float(Fraction(w, sum(weights))) for w in weights]
        h = -sum(p * log2(p) for p in probability if p)
        history.append(Step(turn=turn, fresh=fresh, entropy_bits=h, probability=probability))
    p = history[-1].probability
    if not all(
        isclose(x, y, rel_tol=0, abs_tol=1e-11) for x, y in zip(p, case.posterior, strict=True)
    ):
        raise ValueError("The probabilities do not match the record.")
    return Audit(
        vault=VENUES[vault],
        opened=VENUES[case.verdict],
        won=case.won,
        brier=sum((x - int(i == vault)) ** 2 for i, x in enumerate(p)),
        independent_sources=len(credited),
        film_used=spent,
        history=history,
    )
