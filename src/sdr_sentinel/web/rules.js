/* Shadow Box. Closed-world deduction with six fictional film vaults. */
"use strict";
(function (root) {
  const venues = [
    "Observatory",
    "Clock Tower",
    "Central Station",
    "Lyric Theatre",
    "Grand Hotel",
    "Lighthouse",
  ];
  // Every label describes exactly three of the six possible reels. A set is
  // encoded by its six membership bits, in the venue order above.
  const topics = [
    ["Wax seal", "a crimson seal", "a jade seal", 7],
    ["Ribbon", "a striped ribbon", "a plain ribbon", 11],
    ["Lid", "a silver lid", "a brass lid", 19],
    ["Monogram", "a letter V", "a letter O", 35],
    ["Emblem", "a crescent", "a sunburst", 13],
    ["Envelope", "a blue envelope", "a white envelope", 21],
    ["Fastener", "a brass buckle", "a silk cord", 37],
    ["Border", "a dotted border", "a double border", 25],
    ["Inscription", "a date in ink", "a date in pencil", 41],
    ["Stamp", "a swallow", "a thistle", 49],
  ];
  const ALL = venues.map((_, i) => i),
    turns = 6,
    maxFilm = 2;
  const names = [
    "Iris Vale",
    "Otto Voss",
    "Ada Lark",
    "Vera Raye",
    "Luc Morel",
    "Finn Grey",
  ];
  const occupations = [
    "Astronomer",
    "Clockmaker",
    "Ticket clerk",
    "Cabaret singer",
    "Concierge",
    "Lightkeeper",
  ];
  function rng(seed) {
    let n = seed >>> 0;
    return () => {
      n = (Math.imul(n, 1664525) + 1013904223) >>> 0;
      return n / 4294967296;
    };
  }
  function shuffle(seq, random) {
    const a = seq.slice();
    for (let i = a.length - 1; i > 0; --i) {
      const j = Math.floor(random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }
  function positive(topic, vault) {
    return Boolean(topics[topic][3] & (1 << vault));
  }
  const label = (t, bit) => topics[t][bit ? 1 : 2];
  function probabilities(log) {
    const p = ALL.map(() => 1),
      roots = new Set();
    for (const e of log) {
      if (e.result === "withheld") continue;
      if (!roots.has(e.root)) {
        roots.add(e.root);
        for (const v of ALL)
          p[v] *=
            positive(e.topic, v) === e.claim ? e.accuracy : 100 - e.accuracy;
      }
      if (e.result === "verified")
        for (const v of ALL) if (positive(e.topic, v) !== e.fact) p[v] = 0;
    }
    const z = p.reduce((a, b) => a + b, 0);
    if (!(z > 0)) throw Error("Conflicting film frames");
    return p.map((x) => x / z);
  }
  function repeated(log, card) {
    return log.some((e) => e.result !== "withheld" && e.root === card.root);
  }
  const entropy = (p) =>
    p > 0 && p < 1 ? -p * Math.log2(p) - (1 - p) * Math.log2(1 - p) : 0;
  function value(p, log, card) {
    if (repeated(log, card)) return 0;
    const a = card.accuracy / 100;
    const q = p.reduce(
      (sum, w, i) => sum + (positive(card.topic, i) ? w : 0),
      0,
    );
    return Math.max(0, entropy(q * a + (1 - q) * (1 - a)) - entropy(a));
  }
  // Both rival policies only receive public offers, probabilities and prior reports.
  // They never receive the hidden vault, an unseen statement or the case seed.
  function selectOffer(offers, log, p, level, random) {
    if (!offers.length) throw Error("No open witness");
    const scored = offers.map((c) => ({
      c,
      g: value(p, log, c),
      tie: random(),
    }));
    scored.sort((a, b) => b.g - a.g || b.tie - a.tie);
    return random() < (level - 1) / 9
      ? scored[0].c
      : scored[Math.floor(random() * scored.length)].c;
  }
  function guess(p, level, random) {
    const rank = shuffle(ALL, random).sort((a, b) => p[b] - p[a]);
    const possible = rank.filter((i) => p[i] > 0);
    if (random() < 0.34 + (0.66 * (level - 1)) / 9) return rank[0];
    let x = random();
    for (const i of possible) {
      x -= p[i];
      if (x < 0) return i;
    }
    return rank[0];
  }
  function deal(seed, level) {
    const rand = rng(seed ^ 0x4257a),
      order = shuffle(ALL, rand);
    const ids = shuffle(
      topics.map((_, i) => i),
      rand,
    );
    // Independent accounts can disagree about the same property.
    const topicIds = [...ids.slice(0, 8), ids[0], ids[2]];
    const scores = shuffle([95, 91, 88, 86, 85, 82, 79, 78, 83, 90], rand);
    const sources = topicIds.map((topic, i) => ({
      topic,
      accuracy: scores[i] - level + 1,
      root: i,
    }));
    const deck = [];
    const add = (who, n, copy = false) =>
      deck.push({ ...sources[n], who, copy, id: deck.length });
    order.forEach((who, i) => add(who, i));
    order.forEach((who, i) => add(who, i < 4 ? 6 + i : i - 4, i >= 4));
    return deck;
  }
  function create(seed = 1, role = "analyst", level = 5) {
    if (
      !["analyst", "archivist"].includes(role) ||
      !Number.isInteger(level) ||
      level < 1 ||
      level > 10 ||
      !Number.isInteger(seed) ||
      seed < 1 ||
      seed > 999999
    )
      throw Error("Invalid game settings");
    const d = deal(seed, role === "analyst" ? level : 11 - level);
    const hidden = rng(seed ^ 0x324ecdd);
    // Mix the high and low seed bits before the uniform vault draw.
    for (let i = 0; i < 4; i++) hidden();
    const vault = Math.floor(hidden() * 6);
    const claims = d
      .slice(0, 10)
      .map((c) =>
        hidden() * 100 < c.accuracy
          ? positive(c.topic, vault)
          : !positive(c.topic, vault),
      );
    const state = {
      seed,
      role,
      level,
      deck: d,
      log: [],
      seal: -1,
      phase: "choose",
      vault,
      claims,
      films: 2,
      verdict: null,
    };
    begin(state);
    return state;
  }
  function offers(game, seal = game.seal) {
    return game.deck.filter(
      (c) => c.who !== seal && !game.log.some((e) => e.id === c.id),
    );
  }
  function randomPolicy(g) {
    return rng(
      Math.imul(g.seed + 3, 0x9e3779b1) ^
        Math.imul(g.log.length + 6, 0x27d4eb2d),
    );
  }
  function begin(g) {
    g.phase = "choose";
    g.seal = -1;
    if (g.role === "analyst")
      g.seal = selectOffer(
        offers(g),
        g.log,
        probabilities(g.log),
        g.level,
        randomPolicy(g),
      ).who;
  }
  function act(g, id) {
    if (g.phase !== "choose" || g.log.length >= turns)
      throw Error("Outside selection phase");
    let card;
    if (g.role === "archivist") {
      if (!ALL.includes(id) || !offers(g, -1).some((c) => c.who === id))
        throw Error("Invalid closure");
      g.seal = id;
      card = selectOffer(
        offers(g),
        g.log,
        probabilities(g.log),
        g.level,
        randomPolicy(g),
      );
    } else card = offers(g).find((c) => c.id === id);
    if (!card) throw Error("That statement is unavailable");
    g.log.push({
      ...card,
      seal: g.seal,
      claim: g.claims[card.root],
      result: "heard",
    });
    g.phase = "review";
  }
  // The projection challenge is a completely separate memory task. Success
  // verifies a detail for the analyst or closes this specific report for the keeper.
  function frames(g) {
    const random = rng(Math.imul(g.seed, 0x6d2b79f5) + g.log.length * 85);
    const count = 3 + Math.floor((g.level - 1) / 4);
    const sequence = shuffle(ALL, random).slice(0, count);
    const index = Math.floor(random() * count);
    return {
      sequence,
      index,
      answer: sequence[index],
      ms: 1200 - 55 * (g.level - 1),
    };
  }
  function spend(g, answer) {
    const e = g.log.at(-1);
    if (
      g.phase !== "review" ||
      !g.films ||
      !e ||
      e.result !== "heard" ||
      !ALL.includes(answer)
    )
      throw Error("Cannot use film");
    g.films--;
    if (answer !== frames(g).answer) e.result = "missed";
    else if (g.role === "archivist") e.result = "withheld";
    else {
      e.result = "verified";
      e.fact = positive(e.topic, g.vault);
    }
  }
  function next(g) {
    if (g.phase !== "review") throw Error("Review the current statement first");
    if (g.log.length < turns) begin(g);
    else if (g.role === "archivist")
      finish(g, guess(probabilities(g.log), g.level, randomPolicy(g)));
    else g.phase = "solve";
  }
  function finish(g, vault) {
    if (
      !ALL.includes(vault) ||
      g.log.length !== turns ||
      !(
        (g.phase === "solve" && g.role === "analyst") ||
        (g.phase === "review" && g.role === "archivist")
      )
    )
      throw Error("Invalid verdict");
    g.verdict = vault;
    g.phase = "over";
  }
  function won(g) {
    return (
      g.phase === "over" && (g.verdict === g.vault) === (g.role === "analyst")
    );
  }
  function recap(g) {
    if (g.phase !== "over") throw Error("Play the entire case first");
    return {
      version: 1,
      seed: g.seed,
      level: g.level,
      role: g.role,
      vault: g.vault,
      verdict: g.verdict,
      log: g.log.map((e) => ({ ...e })),
      posterior: probabilities(g.log),
      won: won(g),
    };
  }
  const out = {
    venues,
    names,
    occupations,
    topics,
    ALL,
    turns,
    maxFilm,
    positive,
    label,
    probabilities,
    repeated,
    value,
    selectOffer,
    guess,
    create,
    offers,
    act,
    frames,
    spend,
    next,
    finish,
    won,
    recap,
    rng,
  };
  if (typeof module !== "undefined" && module.exports) module.exports = out;
  else root.Box = out;
})(globalThis);
