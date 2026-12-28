/* Full menu navigation on a standard-mapped pad. Never store controller IDs. */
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
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.target.matches("input")) {
      if (e.key === "Enter") act("setseed");
      return;
    }
    if (!dialog.open && ["ArrowLeft", "ArrowRight"].includes(e.key))
      e.preventDefault();
    if (!e.repeat) press(e.key.toLowerCase());
  });
  let prev = [],
    slot = -1,
    status = "",
    direction = "",
    next = 0;
  const choices = () =>
    Array.from(
      (dialog.open ? dialog : document).querySelectorAll(
        "button:not([disabled]), input,a",
      ),
    ).filter((e) => e.getClientRects().length);
  function defaultButton() {
    const area = dialog.open ? dialog : document.querySelector("#desk");
    return (
      area.querySelector("button.primary:not(:disabled)") ||
      area.querySelector("button:not(:disabled)")
    );
  }
  function focus(el) {
    document
      .querySelectorAll(".padfocus")
      .forEach((e) => e.classList.remove("padfocus"));
    if (!el) return;
    el.classList.add("padfocus");
    el.focus({ preventScroll: true });
    el.scrollIntoView({ block: "nearest", inline: "nearest" });
  }
  function current() {
    return choices().includes(document.activeElement)
      ? document.activeElement
      : defaultButton();
  }
  function move(dir) {
    const options = choices();
    if (!options.length) return;
    const el = current();
    const v = dir === "down" || dir === "right" ? 1 : -1;
    if (el?.matches("input") && (dir === "left" || dir === "right")) {
      el.value = Math.min(999999, Math.max(1, Number(el.value) + v));
      return;
    }
    if (!el) {
      focus(options[0]);
      return;
    }
    const mid = (e) => {
      const r = e.getBoundingClientRect();
      return [r.left + r.width / 2, r.top + r.height / 2];
    };
    const [x, y] = mid(el),
      vertical = dir === "up" || dir === "down";
    const scored = options
      .map((e) => {
        const [a, b] = mid(e);
        const along = v * (vertical ? b - y : a - x),
          across = Math.abs(vertical ? a - x : b - y);
        return { e, score: along <= 3 ? Infinity : along + across * 2.5 };
      })
      .sort((a, b) => a.score - b.score);
    const fallback =
      options[(options.indexOf(el) + v + options.length) % options.length];
    focus(scored[0].score === Infinity ? fallback : scored[0].e);
  }
  function poll(t) {
    requestAnimationFrame(poll);
    if (document.hidden) {
      prev = [];
      return;
    }
    let pads = [];
    try {
      pads = Array.from(navigator.getGamepads?.() || []).filter(
        (p) => p?.connected,
      );
    } catch {}
    const pad = pads.find((p) => p.mapping === "standard");
    const kind = pad ? "active" : pads.length ? "unknown" : "idle";
    if (status !== kind) {
      status = kind;
      setPad(kind);
    }
    if (!pad) {
      prev = [];
      slot = -1;
      direction = "";
      return;
    }
    if (pad.index !== slot) {
      prev = [];
      slot = pad.index;
      focus(defaultButton());
    }
    const buttons = pad.buttons.map((b) => b.pressed || b.value > 0.6);
    const tap = (i) => buttons[i] && !prev[i];
    const x = pad.axes[0] || 0,
      y = pad.axes[1] || 0;
    const d =
      buttons[12] || y < -0.55
        ? "up"
        : buttons[13] || y > 0.55
          ? "down"
          : buttons[14] || x < -0.55
            ? "left"
            : buttons[15] || x > 0.55
              ? "right"
              : "";
    if (d && (d !== direction || t > next)) {
      move(d);
      next = t + (d !== direction ? 330 : 145);
    }
    direction = d;
    if (tap(0)) {
      current()?.click();
      if (!choices().includes(document.activeElement)) focus(defaultButton());
    } else if (tap(1)) {
      if (dialog.open) act("close");
      else focus(defaultButton());
    } else if (tap(3) || tap(9)) {
      if (dialog.open) act("close");
      else act(tap(3) ? "log" : "guide");
    } else if ((tap(4) || tap(5)) && !dialog.open) {
      act(tap(4) ? "prev" : "next");
      focus(defaultButton());
    } else if (tap(6) || tap(7)) {
      (dialog.open ? dialog : document.getElementById("desk")).scrollBy({
        top: tap(6) ? -180 : 180,
      });
    }
    prev = buttons;
  }
  document.addEventListener("pointerdown", () =>
    document
      .querySelectorAll(".padfocus")
      .forEach((e) => e.classList.remove("padfocus")),
  );
  requestAnimationFrame(poll);
})();
