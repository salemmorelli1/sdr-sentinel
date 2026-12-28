const test = require("node:test");
const assert = require("node:assert/strict");
const b = require("../src/sdr_sentinel/web/rules.js");
test("The vault catalogue contains every three/three split once", () => {
  const masks = new Set();
  for (const [i, topic] of b.topics.entries()) {
    assert.equal(b.ALL.filter((v) => b.positive(i, v)).length, 3);
    assert(!masks.has(topic[3]) && !masks.has(topic[3] ^ 63));
    masks.add(topic[3]);
  }
  assert.equal(masks.size, 10);
});
test("Relays count once, contradictory accounts can offset each other", () => {
  const e = { root: 1, topic: 0, claim: true, result: "heard", accuracy: 80 };
  const p = b.probabilities([e]);
  assert(Math.abs(p[0] - 0.8 / 3) < 1e-12);
  assert.deepEqual(p, b.probabilities([e, { ...e, copy: true }]));
  assert.equal(b.value(p, [e], e), 0);
  const counter = { ...e, root: 2, claim: false };
  assert.deepEqual(b.probabilities([e, counter]), b.probabilities([]));
  assert.deepEqual(b.probabilities([e, { ...counter, result: "withheld" }]), p);
  const verify = b.probabilities([
    e,
    { ...e, result: "verified", fact: false },
  ]);
  assert.deepEqual(verify, [0, 0, 0, 1 / 3, 1 / 3, 1 / 3]);
});
test("Hidden answer and unseen claims cannot affect the next bot decision", () => {
  for (let s = 1; s <= 120; s++) {
    const x = b.create(s, "archivist", 1 + (s % 10)),
      y = b.create(s, "archivist", 1 + (s % 10));
    y.vault = (x.vault + 3) % 6;
    y.claims = y.claims.map((q) => !q);
    for (let i = 0; i < 6; i++) {
      const lock = b.offers(x)[0].who;
      b.act(x, lock);
      b.act(y, lock);
      assert.equal(x.log.at(-1).id, y.log.at(-1).id);
      y.log.at(-1).claim = x.log.at(-1).claim;
      b.next(x);
      b.next(y);
    }
    assert.equal(x.verdict, y.verdict);
  }
});
test("Sealed, spent, extra and premature actions fail", () => {
  const g = b.create(413);
  assert.throws(() => b.finish(g, 0));
  assert.throws(() => b.act(g, g.deck.find((c) => c.who === g.seal).id));
  const first = b.offers(g)[0].id;
  b.act(g, first);
  assert.throws(() => b.act(g, 1));
  b.spend(g, b.frames(g).answer);
  assert.throws(() => b.spend(g, 1));
  b.next(g);
  assert.throws(() => b.act(g, first));
  b.act(g, b.offers(g)[0].id);
  b.spend(g, (b.frames(g).answer + 1) % 6);
  assert.equal(g.log.at(-1).result, "missed");
  b.next(g);
  b.act(g, b.offers(g)[0].id);
  assert.throws(() => b.spend(g, 1));
  assert.throws(() => b.create(2, "analyst", 11));
  assert.throws(() => b.create(2, "other", 5));
  assert.throws(() => b.recap(g));
});
test("Both roles finish six rounds at all ten levels across 2000 cases", () => {
  for (const role of ["analyst", "archivist"])
    for (let level = 1; level <= 10; level++)
      for (let seed = 1; seed <= 100; seed++) {
        const g = b.create(seed, role, level);
        assert.deepEqual(g, b.create(seed, role, level));
        for (let i = 0; i < 6; i++) {
          const options = b.offers(g);
          const c = options[(seed + i) % options.length];
          b.act(g, role === "archivist" ? c.who : c.id);
          if (g.films && i % 2 === 0) b.spend(g, b.frames(g).answer);
          const p = b.probabilities(g.log);
          assert(
            p[g.vault] > 0 &&
              Math.abs(p.reduce((a, c) => a + c, 0) - 1) < 1e-10,
          );
          b.next(g);
        }
        if (role === "analyst") b.finish(g, g.vault);
        const recap = b.recap(g);
        assert.equal(new Set(g.log.map((e) => e.id)).size, 6);
        assert.equal(recap.won, role === "analyst" || g.verdict !== g.vault);
        assert(g.log.every((e) => e.seal !== e.who));
      }
});
