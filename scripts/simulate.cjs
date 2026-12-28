/* Scripted game replays. Always choose the highest expected information offer
 * when playing the human side. Neither side gets a film check in the benchmark. */
const b = require("../src/sdr_sentinel/web/rules.js");
function play(seed, level, role, films = false) {
  const g = b.create(seed, role, level);
  const rand = b.rng(Math.imul(4391, seed + 19));
  for (let i = 0; i < 6; i++) {
    const offer = b.selectOffer(
      b.offers(g),
      g.log,
      b.probabilities(g.log),
      10,
      rand,
    );
    b.act(g, role === "analyst" ? offer.id : offer.who);
    if (films && i === 1) b.spend(g, b.frames(g).answer);
    if (films && i === 3) b.spend(g, (b.frames(g).answer + 1) % 6);
    b.next(g);
  }
  if (role === "analyst")
    b.finish(g, b.guess(b.probabilities(g.log), 10, rand));
  return b.recap(g);
}
function benchmark(n) {
  console.log("role,level,cases,player_wins,analyst_mean_brier");
  for (const role of ["analyst", "archivist"])
    for (let level = 1; level <= 10; level++) {
      let won = 0,
        score = 0;
      for (let seed = 1; seed <= n; seed++) {
        const r = play(seed, level, role);
        won += Number(r.won);
        score += r.posterior.reduce(
          (s, p, i) => s + (p - Number(i === r.vault)) ** 2,
          0,
        );
      }
      console.log([role, level, n, won, (score / n).toFixed(5)].join(","));
    }
}
if (require.main === module) {
  const cmd = process.argv[2];
  if (cmd === "sample")
    console.log(JSON.stringify(play(1143, 5, "analyst", true), null, 2));
  else if (cmd === "parity") {
    for (let level = 1; level <= 10; level++)
      for (const role of ["analyst", "archivist"])
        for (let seed = 51; seed <= 75; seed++)
          console.log(JSON.stringify(play(seed, level, role, true)));
  } else if (cmd === "benchmark") benchmark(1000);
  else throw new Error("Choose sample, parity or benchmark");
}
module.exports = { play };
