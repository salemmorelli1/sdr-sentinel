"use strict";
(() => {
  const { act, setPad } = window.SB;
  const dialog = document.getElementById("modal");
  function press(k) {
    if (dialog.open) {
      if (k === "escape") act("close");
      return;
    }
    const binds = {
      arrowleft: "prev",
      arrowright: "next",
      h: "guide",
      l: "log",
    };
    if (/^[1-6]$/.test(k)) act("pin:" + (Number(k) - 1));
    else if (Object.hasOwn(binds, k)) act(binds[k]);
  }
  document.addEventListener("keydown", (e) => {
    if (document.getElementById("padPanel").open) return;
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.target.matches("input")) {
      if (e.key === "Enter") act("setseed");
      return;
    }
    if (!dialog.open && ["ArrowLeft", "ArrowRight"].includes(e.key))
      e.preventDefault();
    if (!e.repeat) press(e.key.toLowerCase());
  });
  const find = (selector, root = document) =>
    Array.from(root.querySelectorAll(selector)).find(
      (el) => !el.disabled && el.getClientRects().length,
    );
  function primary() {
    if (dialog.open) {
      return (
        find("#seed", dialog) ||
        find(".glyphs button", dialog) ||
        find('[data-action="run"]', dialog) ||
        find("#close", dialog) ||
        find("button", dialog)
      );
    }
    return (
      find("#desk button.primary") ||
      find("#desk .twocol button") ||
      find("#desk button")
    );
  }
  function after(el) {
    if (dialog.open) return primary();
    const action = el.dataset.action || "";
    if (/^(role|level|pick|hint|sound|odds):?/.test(action)) {
      return find('[data-action="' + action + '"]') || primary();
    }
    return primary();
  }
  function shortcut(key) {
    if (dialog.open) {
      if (["back", "help", "top"].includes(key)) act("close");
      else if (key === "prev" || key === "next") {
        const rewind = dialog.querySelectorAll('[data-action^="rewind:"]');
        rewind[key === "prev" ? 0 : 1]?.click();
      }
      return primary();
    }
    if (key === "prev" || key === "next") act(key);
    if (key === "top") {
      const difficulty = find('#desk .level [aria-pressed="true"]');
      if (difficulty) return difficulty;
      act("log");
    }
    if (key === "left") act("profile");
    if (key === "help") act("guide");
    return primary();
  }
  window.setupGamepad({
    title: "Shadow Box",
    key: "shadow",
    dialog,
    primary,
    after,
    shortcut,
    setupPair: "Witness",
    playPair: "Witness",
    setupLeft: "Witness file",
    autoFocus: (el) => el.matches('[data-action^="recall:"]'),
    top: "Evidence log",
    left: "Witness file",
    previous: "Previous witness",
    next: "Next witness",
    status: (online, nintendo) =>
      setPad(!online ? "idle" : nintendo ? "switch" : "active"),
    scroll: () => (innerWidth > 940 ? document.getElementById("desk") : window),
    tip: "L / R cycle witnesses or rewind the evidence log. Use ← / → to adjust the case number. Right stick scrolls. Watch the whole film before choosing the symbol.",
  });
})();
