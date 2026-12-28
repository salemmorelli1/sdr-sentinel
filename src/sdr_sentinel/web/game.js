"use strict";
(() => {
  const B = window.Box,
    $ = (s) => document.getElementById(s),
    all = B.ALL;
  const paths = {
    help: "M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M9 9a3 3 0 1 1 5 2.3L12 13v1m0 3h.1",
    book: "M5 3h14v18H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2M3 19q0-2 2-2h14M8 7h6M8 11h4",
    new: "M3 4v6h6M4 10a8.6 8.6 0 1 1 .5 6",
    sound: "M3 9h4l5-4v14l-5-4H3zM16 8q4 4 0 8m3-11q6 7 0 14",
    mute: "M3 9h4l5-4v14l-5-4H3zM16 9l6 6m-6 0 6-6",
    x: "M5 5l14 14M5 19L19 5",
    right: "M9 5l7 7-7 7",
    left: "M15 5l-7 7 7 7",
    arrow: "M3 12h17m-7-7 7 7-7 7",
    analyst: "M2 12Q12-3 22 12 12 27 2 12zM16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0",
    archivist: "M3 4h18v4H3zM5 8v12h14V8M9 12h6",
    lock: "M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0v3m-4 5v2",
    film: "M2 4h20v16H2zM6 4v16M18 4v16M2 9h4M2 15h4M18 9h4m-4 6h4",
    pad: "M8 5h8q4 0 5 10 1 7-5 2l-1-1H9l-1 1q-6 5-5-2Q4 5 8 5M8 9v5m-2.5-2.5h5M15 12h.2M18 9h.2",
    check: "M4 13l5 5L20 6",
    download: "M12 3v12m-5-4 5 5 5-5M4 16v5h16v-5",
    moon: "M20 16A9 9 0 1 1 8 4q-2 13 12 12Z",
    key: "M15 11a5 5 0 1 1-3-3L21 17l-4 4-2-2 1-2-2-2-1 1-2-2",
    star: "M12 2l3 7 7 .5-5.5 5 2 7-6.5-4-6.5 4 2-7-5.5-5L9 9Z",
    diamond: "M12 2l9 10-9 10L3 12zM12 7l4 5-4 5-4-5Z",
    anchor:
      "M15 5a3 3 0 1 1-6 0 3 3 0 1 1 6 0M12 8v13M7 11h10M3 14q0 6 9 7 9-2 9-7m-3 2 3-2 1 3M2 17l1-3 3 2",
    sun: "M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5M19 5l-1.5 1.5M5 19l1.5-1.5M19 19l-1.5-1.5",
  };
  const glyph = ["moon", "key", "star", "diamond", "anchor", "sun"];
  const icon = (k) =>
    `<svg aria-hidden="true" viewBox="0 0 24 24"><path d="${paths[k]}"/></svg>`;
  document
    .querySelectorAll("[data-icon]")
    .forEach((el) => (el.innerHTML = icon(el.dataset.icon)));
  const bios = [
    "I was cataloguing plates when they brought the six cans up the hill.",
    "All six were in my workshop. The catches needed oil.",
    "I signed for the consignment on the last train from the coast.",
    "I saw the original after rehearsal, just before the lights went out.",
    "The director kept the master in our safe until yesterday.",
    "We had a private screening here. Just the director, the gulls and me.",
  ];
  const voices = [
    "The telescope lamp was on. Through the glass I could see",
    "I set it down by my tools. What caught my eye was",
    "It was right beside the ticket punch. I remember",
    "In the dressing-room mirror I distinctly saw",
    "I wrapped the original myself. I can still picture",
    "I held the master under the lighthouse lamp. I saw",
  ];
  const pct = (n) =>
    n > 0 && n < 0.005
      ? "<1%"
      : n < 1 && n >= 0.995
        ? ">99%"
        : Math.round(n * 100) + "%";
  const cap = (s) => s[0].toUpperCase() + s.slice(1);
  const num = (n) => String(n).padStart(2, "0");
  const initials = (i) => "S" + num(i + 1);
  const portrait = (i) =>
    `<span class="portrait" aria-hidden="true" style="--person:${(i % 3) * 50}% ${i > 2 ? 100 : 0}%"></span>`;
  const btn = (action, label, cls = "", attr = "") =>
    `<button data-action="${action}" class="${cls}" ${attr}>${label}</button>`;
  const time = (n) => {
    const m = 1320 + n * 20;
    return num(Math.floor(m / 60) % 24) + ":" + num(m % 60);
  };
  const cryp = () => {
    const a = new Uint32Array(1);
    crypto.getRandomValues(a);
    return 1 + (a[0] % 999999);
  };
  let game = null,
    level = 5,
    role = "analyst",
    seed = cryp(),
    focus = 0,
    pick = 0,
    answer = -1,
    showOdds = true,
    stage = "setup",
    sound = false,
    ctx,
    film = null,
    filmTimer = 0,
    help = false,
    activePad = "idle";
  const modal = $("modal"),
    desk = $("desk");
  const isAnalyst = () => role === "analyst";
  const pNow = () => (game ? B.probabilities(game.log) : all.map(() => 1 / 6));
  function chime() {
    if (!sound) return;
    try {
      ctx ??= new AudioContext();
      if (ctx.state === "suspended") ctx.resume();
      const n = Math.floor(ctx.sampleRate * 0.065),
        b = ctx.createBuffer(1, n, ctx.sampleRate);
      const a = b.getChannelData(0);
      for (let i = 0; i < n; i++)
        a[i] = (Math.random() - 0.5) * 0.25 * Math.exp(-i / (n * 0.14));
      const o = ctx.createBufferSource(),
        f = ctx.createBiquadFilter();
      o.buffer = b;
      f.type = "lowpass";
      f.frequency.value = 2100;
      o.connect(f).connect(ctx.destination);
      o.start();
    } catch {
      sound = false;
    }
  }
  function announce(s) {
    $("status").textContent = s;
  }
  function open(title, html, locked = false) {
    $("title").textContent = title;
    $("close").hidden = locked;
    $("content").innerHTML = html;
    if (!modal.open) modal.showModal();
    modal.scrollTop = 0;
    if (locked)
      $("content").querySelector("button")?.focus({ preventScroll: true });
  }
  function close() {
    if (!film && modal.open) modal.close();
  }
  modal.addEventListener("cancel", (e) => {
    if (film) e.preventDefault();
  });
  modal.addEventListener("click", (e) => {
    if (e.target === modal) {
      const r = modal.getBoundingClientRect();
      if (
        e.clientX < r.left ||
        e.clientX > r.right ||
        e.clientY < r.top ||
        e.clientY > r.bottom
      )
        close();
    }
  });
  function cardOf(w) {
    return B.offers(game, -1).filter((c) => c.who === w);
  }
  function quote(e) {
    const q = B.label(e.topic, e.claim);
    return e.copy
      ? `“I never held the master. ${B.names[game.deck[e.root].who]} told me it had ${q}.”`
      : `“${voices[e.who]} ${q}.”`;
  }
  const matching = (t, bit) =>
    all
      .filter((i) => B.positive(t, i) === bit)
      .map((i) => B.venues[i])
      .join(" · ");
  function description(e, prior) {
    const dup = B.repeated(prior, e);
    if (e.result === "withheld")
      return "Withheld from the Analyst. No change to the odds.";
    if (e.result === "verified")
      return (
        (e.claim === e.fact
          ? "Film confirms "
          : "Film contradicts the account. The frame shows ") +
        B.label(e.topic, e.fact) +
        "."
      );
    if (dup) return "Repeated source. Already counted once.";
    if (e.result === "missed")
      return "Missed frame. The original account stands.";
    if (
      prior.some(
        (a) =>
          a.topic === e.topic && a.result !== "withheld" && a.claim !== e.claim,
      )
    )
      return "Conflicting accounts of the same detail.";
    return e.copy
      ? "Secondhand. Counted once under its original source."
      : "Independent account.";
  }
  function rank(p) {
    const best = Math.max(...p);
    return `<div class="leads"><div class="between"><h3>${isAnalyst() ? "Vault probabilities" : "Analyst’s probabilities"}</h3>${btn("math", "How it works", "textbtn")}</div>${all.map((i) => `<div class="bar ${p[i] === best && best > 1 / 6 ? "top" : ""}"><span>${B.venues[i]}</span><span class="track"><i style="--n:${p[i] * 100}%"></i></span><strong>${pct(p[i])}</strong></div>`).join("")}</div>`;
  }
  const pos = [
    [15.5, 32],
    [52.5, 38],
    [84, 45],
    [15, 77],
    [45, 76],
    [84.5, 82],
  ];
  function board() {
    const p = pNow(),
      playing = stage !== "setup";
    const host = $("pins");
    for (const i of all) {
      let el = $("pin" + i);
      if (!el) {
        el = document.createElement("button");
        el.id = "pin" + i;
        el.dataset.action = "pin:" + i;
        el.style.left = pos[i][0] + "%";
        el.style.top = pos[i][1] + "%";
        host.append(el);
      }
      const locked = playing && game.seal === i && game.phase === "choose",
        used = playing && !cardOf(i).length && game.phase === "choose";
      const badge = locked
        ? `<span class="lock">${icon("lock")}</span>`
        : used
          ? `<span class="lock done">${icon("check")}</span>`
          : "";
      el.className = "pin" + (locked || used ? " closed" : "");
      el.setAttribute(
        "aria-pressed",
        game?.phase === "solve" ? answer === i : focus === i,
      );
      el.setAttribute(
        "aria-label",
        B.venues[i] +
          ", " +
          B.names[i] +
          (locked ? ", closed" : used ? ", complete" : ""),
      );
      el.innerHTML = `<span class="medal">${portrait(i)}${badge}${playing && showOdds ? `<em class="${p[i] === Math.max(...p) && p[i] > 1 / 6 ? "best" : ""}">${pct(p[i])}</em>` : ""}</span><span class="name">${B.venues[i]}</span>`;
    }
    $("odds").hidden = !playing;
    $("odds").textContent = showOdds ? "Hide odds" : "Show odds";
    $("witness").innerHTML =
      `${portrait(focus)}<div class="who"><b>${B.names[focus]}</b><small>${B.occupations[focus]} · ${B.venues[focus]}</small></div><div class="quote">“${bios[focus]}”</div><div class="switch">${btn("profile", icon("book"), "icon", 'aria-label="Witness file" title="Witness file"')}${btn("prev", icon("left"), "icon", 'aria-label="Previous witness"')}${btn("next", icon("right"), "icon", 'aria-label="Next witness"')}</div>`;
    $("book").hidden = $("new").hidden = !playing;
    $("entries").textContent = game?.log.length || 0;
    const n = game?.log.length || 0;
    $("shift").innerHTML = playing
      ? `<span class="clock">${time(n)}</span><span class="tag">Round ${Math.min(6, n + Number(game.phase === "choose"))}/6</span><span class="dots">${all.map((i) => `<b class="${i < n ? "past" : ""}"></b>`).join("")}</span>`
      : `<span class="over">A game of deduction</span>`;
  }
  function settings() {
    return `<div class="intro"><div class="over ornament">${icon("film")}Case file 07</div>
 <h1>The Glass Orchid</h1>
 <p>Six vaults. Five decoys. One original film reel. At midnight the city screens <em>The Glass Orchid</em> and the secret gets out.</p></div>
 <div class="role line"><h3>Choose your side</h3><div class="grow">${["analyst", "archivist"].map((side) => btn("role:" + side, icon(side) + cap(side), "", `aria-pressed="${role === side}"`)).join("")}</div>
 <p id="why">${isAnalyst() ? "Interview witnesses, check their accounts against the film and name the right vault in six rounds." : "You know the vault. Close interviews and withhold reports to make the rival Analyst guess wrong."}</p></div>
 <div class="setting line"><div class="between"><h3>Rival difficulty</h3><strong>${level}<small> / 10</small></strong></div>
 <div class="level" aria-label="Difficulty">${Array.from({ length: 10 }, (_, i) => btn("level:" + (i + 1), i + 1, level > i + 1 ? "lit" : "", `aria-label="Level ${i + 1}" aria-pressed="${level === i + 1}"`)).join("")}</div>
 <div class="between"><small>Rookie</small><small>Expert</small></div></div>
 <div class="bottom"><div class="between"><small>6 rounds · 2 film checks</small>${btn("seed", "#" + String(seed).padStart(6, "0"), "textbtn", 'aria-label="Change case number" title="Change case number"')}</div>
 ${btn("begin", "Begin case " + icon("arrow"), "primary")}
 <div class="foot">${icon("pad")} <span class="padState">${padCaption()}</span><span>·</span><a target="_blank" rel="noopener noreferrer" href="https://github.com/salemmorelli1/sdr-sentinel">Source</a></div>
 </div>`;
  }
  function padCaption() {
    if (activePad === "switch") return "Switch Pro connected";
    return activePad === "active" ? "Controller connected" : "Keyboard, touch or gamepad";
  }
  function ticket() {
    return `<div class="between"><span class="over">${cap(role)} · LV ${level} · ${Math.min(6, game.log.length + Number(game.phase === "choose"))}/6</span><span class="row ticket">${icon("film")} ${game.films}/2 film</span></div>`;
  }
  function choose() {
    const cards = cardOf(focus),
      locked = game.seal === focus;
    const html = cards
      .map((c, i) =>
        btn(
          "pick:" + i,
          `<span class="dot"></span><span><b>${B.topics[c.topic][0]}</b><small>${initials(c.root)} · ${B.repeated(game.log, c) ? "Already heard" : c.copy ? "Relayed account" : "Firsthand"}</small></span><strong>${c.accuracy}%</strong>`,
          "choice",
          `aria-pressed="${pick === i}" ${locked || !isAnalyst() ? "disabled" : ""}`,
        ),
      )
      .join("");
    const hintText =
      help && cards.length && !locked ? groups(cards[pick].topic) : "";
    return (
      ticket() +
      `<div class="intro"><h2>${isAnalyst() ? "Interview a witness" : "Close one interview"}</h2>
 <p class="compact">${isAnalyst() ? `Select a portrait and a detail. The Archivist closed <b>${B.venues[game.seal]}</b> this round.` : `The reel is at <b>${B.venues[game.vault]}</b>. Close a witness for one round. Your rival will ask someone else.`}</p></div>
 <div class="stack line"><div class="between"><h3>${B.names[focus]}</h3>${cards.length && !locked && isAnalyst() ? btn("hint", help ? "Hide details" : "Compare marks", "textbtn") : ""}</div>
 ${locked ? '<div class="note red">Interview closed this round. Choose another portrait.</div>' : cards.length ? html : '<div class="note">Both accounts are on file. Choose another portrait.</div>'}
 ${hintText}
 ${btn(locked || !cards.length ? "available" : "act", locked || !cards.length ? "Show open witness" : isAnalyst() ? "Take statement " + icon("arrow") : icon("lock") + " Close " + B.venues[focus], "primary")}</div>
 ${rank(pNow())}<small>${isAnalyst() ? "Ratings show how often a source recalls a detail correctly. Choose different source IDs for independent evidence." : "The bars reflect only the reports available to the Analyst."}</small>`
    );
  }
  function groups(t) {
    return `<div class="note stack">${[true, false].map((v) => `<div><b>${cap(B.label(t, v))}</b><br><small>${matching(t, v)}</small></div>`).join("")}</div>`;
  }
  function review() {
    const e = game.log.at(-1),
      last = game.log.length === 6,
      can = e.result === "heard" && game.films > 0;
    const desc = description(e, game.log.slice(0, -1));
    return (
      ticket() +
      `<div class="stack"><div class="between"><h2>${isAnalyst() ? "Field report" : "Rival’s interview"}</h2><span class="tag">R${num(game.log.length)}</span></div>
 <div class="transcript"><div class="row">${portrait(e.who)}<div><b>${B.names[e.who]}</b><div class="tag" style="color:#725129">${initials(e.root)} · ${e.accuracy}% · ${e.copy ? "Relayed" : "Firsthand"}</div></div></div><p>${quote(e)}</p>
 <small>Matches ${matching(e.topic, e.claim)}</small></div>
 <p class="compact ${e.result === "verified" || e.result === "withheld" ? "aqua" : ""}">${desc}</p>
 ${can ? btn("film", icon("film") + (isAnalyst() ? " Check this detail" : " Contest this report") + " · 1 film") : ""}</div>
 ${rank(pNow())}
 <div class="bottom">${btn("advance", (last ? (isAnalyst() ? "Name the vault" : "Reveal rival’s choice") : "Next round") + " " + icon("arrow"), "primary")}</div>`
    );
  }
  function solve() {
    return `<div class="intro"><span class="over">Midnight · Final decision</span><h1>Which vault?</h1><p>Choose the vault that holds the original reel. You have one guess. Open Evidence to review all six interviews.</p></div>
 <div class="twocol">${all.map((i) => btn("pin:" + i, `${B.venues[i]}<b>${pct(pNow()[i])}</b>`, "", `aria-pressed="${answer === i}"`)).join("")}</div>
 <div class="bottom">${btn("finish", answer === -1 ? "Choose a vault" : "Open " + B.venues[answer], "primary", answer === -1 ? "disabled" : "")}</div>`;
  }
  function end() {
    const victory = B.won(game),
      p = pNow(),
      ok = game.verdict === game.vault;
    const score = p.reduce(
      (t, x, i) => t + (x - Number(i === game.vault)) ** 2,
      0,
    );
    return `<div class="intro verdict"><div class="over ornament">${victory ? "Case won" : "Case lost"} · #${game.seed}</div>
 <h1>${isAnalyst() ? (ok ? "Reel recovered" : "A decoy") : ok ? "Rival found it" : "Secret kept"}</h1>
 <p>${isAnalyst() ? "You" : "The Analyst"} opened <b>${B.venues[game.verdict]}</b>. The original film was at <b>${B.venues[game.vault]}</b>.</p></div>
 <div class="note stack"><div class="between"><span>Odds on the real vault</span><b>${pct(p[game.vault])}</b></div>
 <div class="between"><span>Analyst Brier score</span><b>${score.toFixed(3)}</b></div>
 <small>Lower scores mean a better probability forecast. The scale runs from 0 to 2.</small></div>
 <div class="stack">${btn("log", icon("book") + " Replay evidence")}${btn("export", icon("download") + " Download case file")}</div>
 <div class="bottom">${btn("again", "New case " + icon("arrow"), "primary")}${btn("setup", "Change side or difficulty")}</div>`;
  }
  function render(reset = false) {
    document.body.classList.toggle("playing", Boolean(game));
    board();
    desk.innerHTML = !game
      ? settings()
      : { choose, review, solve, over: end }[game.phase]();
    if (reset) desk.scrollTop = 0;
    if (reset && innerWidth <= 940 && game)
      desk.scrollIntoView({ block: "start", behavior: "instant" });
    document.dispatchEvent(new Event("boxupdate"));
  }
  function chooseOpen() {
    const available = B.offers(game);
    focus = available[0].who;
    pick = 0;
  }
  function begin() {
    stage = "play";
    answer = -1;
    help = false;
    game = B.create(seed, role, level);
    if (!cardOf(focus).length || game.seal === focus) chooseOpen();
    pick = 0;
    render(true);
  }
  function select(i) {
    focus = i;
    pick = 0;
    if (game?.phase === "solve") answer = i;
    if (!game || ["review", "over"].includes(game.phase)) board();
    else render();
    announce(B.names[i] + ", " + B.venues[i]);
  }
  function profile() {
    const who = focus;
    const context = [
      "Iris developed the festival stills. She kept the envelopes, but the studio took the proofs.",
      "Otto replaced the catch on each can. His repair book lists the materials on his bench.",
      "Ada checked the luggage slips. Rain had washed the ink from a corner of the master label.",
      "Vera sang over the silent print. The screen test ended when the projector lamp failed.",
      "Luc signed the hotel receipt. Two film cans arrived wrapped in the same newspaper.",
      "Finn hosted a preview in the lantern room. He never met the director’s assistant.",
    ];
    const records = game ? game.log.filter((e) => e.who === who) : [];
    const cards = game ? cardOf(who) : [];
    open(
      "Witness file",
      `<div class="row">${portrait(who)}<div><h3>${B.names[who]}</h3><small>${B.occupations[who]} · ${B.venues[who]}</small></div></div>
      <p>“${bios[who]}”</p><p>${context[who]}</p>
      ${cards.length && game.phase === "choose" ? "<h3>Available accounts</h3>" + cards.map((c) => `<div class="report"><b>${initials(c.root)} · ${B.topics[c.topic][0]} · ${c.accuracy}%</b><small>${c.copy ? "Relayed from " + B.names[game.deck[c.root].who] : "Firsthand recollection"} · ${B.repeated(game.log, c) ? "Already on file" : "New source"}</small></div>`).join("") : ""}
      ${records.length ? "<h3>Statements on file</h3>" + records.map((e) => `<div class="report"><p>${quote(e)}</p><small>${initials(e.root)} · ${description(e, game.log.slice(0, game.log.indexOf(e)))}</small></div>`).join("") : ""}
      <small>Biographical details set the scene. Only numbered accounts and verified frames change the odds.</small>${btn("close", "Back to case", "primary")}`,
    );
  }
  function guide() {
    open(
      "How to play",
      `<p>In Vesper, six identical film cans were sent to six vaults. Only one holds the original negative of <em>The Glass Orchid</em>. The witnesses remember different markings on that can.</p>
 <ol><li><b>Analyst</b> — Pick a portrait on the city, choose a detail, then take a statement. Select <b>Compare marks</b> to inspect both possible answers first. One witness is closed each round.</li>
 <li><b>Archivist</b> — You know the answer. Select a witness to close for this round. A rival Analyst chooses one of the other available statements. Make it guess the wrong vault.</li>
 <li><b>Watch the source ID.</b> A relayed quote shares the original ID. Repeated accounts add no weight. Witnesses may misremember details. The vault probabilities update automatically.</li>
 <li><b>Film checks.</b> You have two per game. Memorize the symbol on the gold frame marked KEEP. A correct answer verifies that detail for the Analyst or withholds the current statement for the Archivist. A miss spends the film.</li>
 <li><b>Midnight.</b> After six rounds the Analyst opens one vault. The Archivist wins if it contains a decoy. Replay the interviews and compare the reports to the truth.</li></ol>
 <h3>Controls</h3><div class="guide-grid">${["Action", "Keyboard", activePad === "switch" ? "Switch Pro" : "Gamepad", "Move focus", "Tab / Shift Tab", "Stick / D-pad", "Activate", "Enter / Space", "A / Cross", "Witness", "← → or 1–6", "L / R", "Evidence", "L", activePad === "switch" ? "X" : "Y / Triangle", "Guide", "H", "+ / Menu", "Back", "Esc", "B / Circle"].map((s) => `<span>${s}</span>`).join("")}</div><p class="padState">${padCaption()}</p>
 <p>Select the book beside a witness to view their source file. On a phone, use the arrows beside the witness to cycle portraits. Press a gamepad button while the tab is active to connect. Use the controller icon or − to check bindings, center the sticks or choose the Switch Pro layout. The right stick scrolls. Increase the level for a more selective rival and faster film. Higher levels give the human Analyst less reliable reports and the rival Analyst more reliable ones.</p>
 <p>Every character, place and report in this game is fictional. Only your current session holds the case. Reloading begins a new setup.</p>${btn("close", "Understood", "primary")}`,
    );
  }
  function math() {
    open(
      "Reading the evidence",
      `<p>All six vaults start equally likely. Each of the film can’s marks separates them into two groups of three. A witness with an 80% rating reports the correct mark four times out of five under the game’s rules.</p>
 <p>For a new source, multiply each matching vault’s weight by 0.8 and every other weight by 0.2, then divide by the sum. The first such answer would leave each matching vault at 26.7% and each other vault at 6.7%.</p>
 <p>A source number belongs to one original account. A repeat contributes no further evidence. A successful film check rules out vaults with the wrong mark. A withheld statement adds nothing. Rounded values may not sum to 100%.</p>
 <p>Higher-level rivals favor questions with a bigger expected drop in uncertainty. They see the same public reports and odds. Only the Archivist knows the original vault.</p>
 ${btn("close", "Back to case", "primary")}`,
    );
  }
  function viewLog(n) {
    const rows = game.log.slice(0, n),
      over = game.phase === "over";
    return `<div class="between"><span class="over">Case #${game.seed}</span><span class="tag">${time(n)} · ${n}/6</span></div>
 <div class="grow">${btn("rewind:" + (n - 1), icon("left") + " Back", "", n ? "" : "disabled")}${btn("rewind:" + (n + 1), "Forward " + icon("right"), "", n < game.log.length ? "" : "disabled")}</div>
 ${rank(B.probabilities(rows))}
 ${
   n
     ? rows
         .map(
           (
             e,
             i,
           ) => `<div class="report"><div class="between"><h3>R${num(i + 1)} · ${B.names[e.who]}</h3><span class="tag">${initials(e.root)} · ${e.accuracy}%</span></div>
 <p>${quote(e)}</p><small>Matches ${matching(e.topic, e.claim)}</small>
 <small class="aqua">${description(e, rows.slice(0, i))}</small>
 <small>Closed venue · ${B.venues[e.seal]}</small>
 ${over ? `<small class="gold">Actual mark · ${B.label(e.topic, B.positive(e.topic, game.vault))}</small>` : ""}</div>`,
         )
         .reverse()
         .join("")
     : "<p>The vaults start with equal odds. Each statement will appear here.</p>"
 }
 ${btn("close", "Return", "primary")}`;
  }
  function save() {
    const url = URL.createObjectURL(
      new Blob([JSON.stringify(B.recap(game), null, 2) + "\n"], {
        type: "application/json",
      }),
    );
    const a = document.createElement("a");
    a.href = url;
    a.download = "shadow-box-" + seed + ".json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  }
  function prepare() {
    open(
      "The projection room",
      `<span class="over">Film check · ${game.films} left</span>
 <p>Watch the strip once. <b>Remember the symbol on the gold frame marked KEEP.</b> Then choose that symbol from six options.</p>
 <p>${isAnalyst() ? "A match reveals the true mark on the original can and checks this account." : "A match withholds this statement from the rival’s calculation. Other copies can still be heard."} A miss leaves the account in play.</p>
 <p>Starting spends one strip. The projector pauses if you leave the tab.</p>
 ${btn("run", icon("film") + " Run film", "primary")}${btn("close", "Save for later")}`,
    );
  }
  function frame(n) {
    const cv = $("projector"),
      ctx = cv.getContext("2d"),
      index = film.sequence[n],
      key = n === film.index;
    const motion = !matchMedia("(prefers-reduced-motion: reduce)").matches;
    const draw = (t) => {
      const x = ctx;
      x.fillStyle = "#0b1014";
      x.fillRect(0, 0, 920, 400);
      for (let i = 0; i < 24; i++) {
        const xPos = 42 * i + (motion ? t * 30 : 0) - 45;
        x.fillStyle = "#aba385";
        x.fillRect(xPos, 12, 19, 14);
        x.fillRect(xPos, 374, 19, 14);
      }
      x.fillStyle = key ? "#ffda88" : "#b6ced1";
      x.fillRect(28, 40, 864, 320);
      x.fillStyle = key ? "#412a14" : "#11252f";
      x.textAlign = "center";
      x.font = "bold 30px monospace";
      x.fillText(key ? "★ KEEP ★" : "FRAME " + num(n + 1), 460, 91);
      x.save();
      x.translate(388, 120);
      x.scale(6, 6);
      x.lineCap = "round";
      x.lineJoin = "round";
      x.lineWidth = 1.55;
      x.strokeStyle = x.fillStyle;
      x.stroke(new Path2D(paths[glyph[index]]));
      x.restore();
      x.font = "bold 32px Georgia";
      x.fillText(glyph[index].toUpperCase(), 460, 320);
      if (motion && t < 0.13) {
        x.fillStyle = "rgba(12,16,19," + (1 - t / 0.13) + ")";
        x.fillRect(0, 0, 920, 400);
      }
    };
    if (!film || document.hidden) return;
    const elapsed = performance.now() - film.start;
    if (elapsed >= film.ms) {
      if (n + 1 === film.sequence.length) {
        recall();
        return;
      }
      film.n++;
      film.start = performance.now();
      frame(film.n);
      return;
    }
    draw(elapsed / film.ms);
    const msg = (key ? "Keep " : "Frame ") + glyph[index];
    if ($("subtitle").textContent !== msg) $("subtitle").textContent = msg;
    filmTimer = requestAnimationFrame(() => frame(n));
  }
  document.addEventListener("visibilitychange", () => {
    if (film && !film.done) {
      cancelAnimationFrame(filmTimer);
      if (!document.hidden) {
        film.start = performance.now();
        frame(film.n);
      }
    }
  });
  function runFilm() {
    if (
      film ||
      !game?.films ||
      game.phase !== "review" ||
      game.log.at(-1).result !== "heard"
    )
      return;
    film = { ...B.frames(game), n: 0, start: performance.now(), done: false };
    open(
      "Watch the film",
      `<canvas id="projector" width="920" height="400" aria-label="Film plays here"></canvas><p>Remember the gold frame marked KEEP.</p><span class="sr" id="subtitle" aria-live="assertive"></span>`,
      true,
    );
    frame(0);
  }
  function recall() {
    film.done = true;
    open(
      "Which symbol?",
      `<p>Select the symbol on the frame marked <b>KEEP</b>.</p><div class="glyphs">${glyph.map((name, i) => btn("recall:" + i, icon(name) + cap(name))).join("")}</div>`,
      true,
    );
  }
  function confirmSetup() {
    if (!game) return;
    if (game.phase === "over") {
      reset();
      return;
    }
    open(
      "Start a new case?",
      `<p>Your current case will end. This clears the interview log for this game.</p>${btn("reset", "Start over", "primary")}${btn("close", "Keep playing")}`,
    );
  }
  function reset() {
    close();
    stage = "setup";
    game = null;
    focus = 0;
    pick = 0;
    answer = -1;
    seed = cryp();
    render(true);
    window.scrollTo(0, 0);
  }
  function act(key) {
    if (!key) return;
    const [a, value] = key.split(":"),
      id = Number(value);
    if (film && a !== "recall") return;
    if (
      modal.open &&
      ![
        "math",
        "rewind",
        "reset",
        "close",
        "run",
        "recall",
        "setseed",
      ].includes(a)
    )
      return;
    switch (a) {
      case "role":
        role = value;
        render();
        break;
      case "level":
        level = id;
        render();
        break;
      case "pin":
        select(id);
        break;
      case "pick":
        pick = id;
        render();
        break;
      case "available":
        chooseOpen();
        render();
        break;
      case "prev":
      case "next":
        select((focus + (a === "prev" ? 5 : 1)) % 6);
        break;
      case "begin":
        begin();
        break;
      case "act": {
        const choice = isAnalyst() ? cardOf(focus)[pick].id : focus;
        B.act(game, choice);
        help = false;
        focus = game.log.at(-1).who;
        render(true);
        announce(quote(game.log.at(-1)));
        break;
      }
      case "advance":
        B.next(game);
        if (game.phase === "choose") {
          chooseOpen();
          help = false;
        }
        if (game.phase === "over") focus = game.vault;
        render(true);
        break;
      case "finish":
        B.finish(game, answer);
        focus = game.vault;
        render(true);
        break;
      case "setup":
        confirmSetup();
        break;
      case "reset":
        reset();
        break;
      case "again":
        seed = cryp();
        focus = 0;
        begin();
        break;
      case "hint":
        help = !help;
        render();
        break;
      case "odds":
        showOdds = !showOdds;
        board();
        break;
      case "log":
        if (game) open("Evidence log", viewLog(game.log.length));
        break;
      case "rewind":
        open("Evidence log", viewLog(id));
        break;
      case "export":
        save();
        break;
      case "film":
        prepare();
        break;
      case "run":
        runFilm();
        break;
      case "recall":
        if (film?.done) {
          B.spend(game, id);
          film = null;
          close();
          render(true);
          announce(description(game.log.at(-1), game.log.slice(0, -1)));
        }
        break;
      case "profile":
        profile();
        break;
      case "guide":
        guide();
        break;
      case "math":
        math();
        break;
      case "close":
        close();
        break;
      case "sound":
        sound = !sound;
        $("audio").innerHTML = icon(sound ? "sound" : "mute");
        $("audio").title = sound ? "Turn sound off" : "Turn sound on";
        $("audio").setAttribute("aria-label", $("audio").title);
        break;
      case "seed":
        open(
          "Case number",
          `<p>Use the same number, side and level to replay a deal. The answer will stay the same. Enter any whole number from 1 through 999999.</p><label class="between">Case number <input type="number" min="1" max="999999" required id="seed" value="${seed}"></label>${btn("setseed", "Use case", "primary")}`,
        );
        break;
      case "setseed":
        if ($("seed").reportValidity()) {
          seed = Number($("seed").value);
          close();
          render();
        }
        break;
    }
    chime();
  }
  document.addEventListener("click", (e) => {
    const bt = e.target.closest("button[data-action]");
    if (!bt || bt.disabled) return;
    const id = bt.dataset.action;
    act(id);
    if (
      !bt.isConnected &&
      !modal.open &&
      document.activeElement === document.body
    )
      document
        .querySelector(`button[data-action="${id}"]`)
        ?.focus({ preventScroll: true });
  });
  function rain() {
    const cv = $("rain"),
      x = cv.getContext("2d"),
      quiet = matchMedia("(prefers-reduced-motion:reduce)");
    const drops = Array.from({ length: 88 }, () => [
      Math.random(),
      Math.random(),
      0.09 + Math.random() * 0.17,
    ]);
    let last = 0;
    function draw(now) {
      requestAnimationFrame(draw);
      if (now - last < 33 || document.hidden) return;
      last = now;
      if (!cv.width || !cv.height) return;
      const w = cv.width,
        h = cv.height;
      x.clearRect(0, 0, w, h);
      if (quiet.matches) return;
      x.lineWidth = 0.85;
      x.strokeStyle = "rgba(203,239,243,.23)";
      x.beginPath();
      for (const [a, b, v] of drops) {
        const t = (now / 1000) * v,
          y = ((b + t) % 1) * h,
          xx = ((a + 1 - ((t * 0.14) % 1)) % 1) * w;
        x.moveTo(xx, y);
        x.lineTo(xx - 2, y + v * 51);
      }
      x.stroke();
    }
    new ResizeObserver(() => {
      cv.width = cv.clientWidth;
      cv.height = cv.clientHeight;
    }).observe(cv);
    requestAnimationFrame(draw);
  }
  window.SB = {
    act,
    setPad(status) {
      activePad = status;
      document
        .querySelectorAll(".padState")
        .forEach((n) => (n.textContent = padCaption()));
    },
  };
  render();
  rain();
})();
