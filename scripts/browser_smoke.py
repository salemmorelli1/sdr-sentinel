"""Exercise the game without inspecting any internal game state."""

import json
import os
import sys
from pathlib import Path

from controller_smoke import controller
from playwright.sync_api import Page, expect, sync_playwright

from sdr_sentinel.review import Case, review

SITE = Path(__file__).resolve().parents[1] / "dist/site/index.html"
PAD = """
window.pads=[null,{index:1,mapping:'standard',connected:true,axes:[0,0],buttons:Array.from({length:17},()=>({pressed:false,value:0}))}];
Object.defineProperty(navigator,'getGamepads',{value:()=>window.pads});
"""


def click(page: Page, k: str) -> None:
    page.locator(f'[data-action="{k}"]').first.click()


def button(page: Page, n: int) -> None:
    for pressed in (True, False):
        page.evaluate("([n,p])=>{window.pads[1].buttons[n].pressed=p}", [n, pressed])
        page.evaluate(
            "()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(true))))"
        )


def controls(page: Page) -> None:
    page.add_init_script(PAD)
    page.reload()
    expect(page.locator(".padState")).to_contain_text("connected")
    button(page, 5)
    expect(page.locator("#pin1")).to_have_attribute("aria-pressed", "true")
    button(page, 9)
    expect(page.locator("#title")).to_have_text("How to play")
    button(page, 1)
    expect(page.locator("#modal")).to_be_hidden()
    button(page, 4)
    button(page, 0)
    expect(page.locator("#desk")).to_contain_text("Interview a witness")
    button(page, 0)
    expect(page.locator("#entries")).to_have_text("1")
    button(page, 3)
    expect(page.locator("#title")).to_have_text("Evidence log")
    button(page, 1)
    page.evaluate("window.pads=[]")


def play(page: Page, role: str, case: int, level: int) -> None:
    click(page, "role:" + role)
    click(page, f"level:{level}")
    click(page, "seed")
    page.fill("#seed", str(case))
    click(page, "setseed")
    click(page, "begin")
    click(page, "profile")
    expect(page.locator("#title")).to_have_text("Witness file")
    click(page, "close")
    assert page.locator("#pins button").count() == 6
    for n in range(1, 7):
        if n == 1 and role == "analyst":
            click(page, "hint")
            expect(page.locator("#desk .note")).to_be_visible()
            click(page, "pick:1")
        click(page, "act")
        expect(page.locator("#entries")).to_have_text(str(n))
        if n == 1:
            click(page, "film")
            click(page, "run")
            expect(page.locator("#projector")).to_be_visible()
            page.keyboard.press("Escape")
            expect(page.locator("#modal")).to_be_visible()
            # Read the same KEEP caption supplied to assistive technology.
            page.wait_for_function(
                "()=> document.querySelector('#subtitle')?.textContent.startsWith('Keep ')",
                timeout=9500,
            )
            name = page.locator("#subtitle").text_content().split()[-1].title()
            page.get_by_role("button", name=name, exact=True).click(timeout=9500)
            expect(page.locator("#desk")).to_contain_text("1/2 film")
        if n == 4:
            click(page, "log")
            click(page, "rewind:3")
            expect(page.locator("#modal .report")).to_have_count(3)
            click(page, "rewind:4")
            click(page, "close")
        click(page, "advance")
    if role == "analyst":
        page.click("#pin2")
        click(page, "finish")
    with page.expect_download() as download:
        click(page, "export")
    data = json.loads(download.value.path().read_text())
    assert data["level"] == level and data["role"] == role and data["seed"] == case
    assert len(data["log"]) == 6
    report = review(Case.model_validate(data))
    assert report.won == data["won"] and report.film_used == 1
    assert data["log"][0]["result"] == ("verified" if role == "analyst" else "withheld")
    assert abs(sum(data["posterior"]) - 1) < 1e-10
    click(page, "setup")


def run(url: str) -> None:
    errors: list[str] = []
    with sync_playwright() as pw:
        browser = pw.chromium.launch(
            executable_path=os.getenv("CHROMIUM") or None, args=["--disable-gpu"]
        )
        page = browser.new_page(viewport={"width": 1440, "height": 900}, reduced_motion="reduce")
        page.set_default_timeout(6500)
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.on("response", lambda r: errors.append(r.url) if r.status >= 400 else None)
        page.goto(url, wait_until="load")
        expect(page.locator("#desk")).to_contain_text("The Glass Orchid")
        assert not errors, errors
        for w, h in [
            (1440, 900),
            (1366, 768),
            (1024, 768),
            (820, 900),
            (390, 844),
            (320, 680),
        ]:
            page.set_viewport_size({"width": w, "height": h})
            assert page.evaluate("document.documentElement.scrollWidth") <= w, w
        page.set_viewport_size({"width": 390, "height": 844})
        play(page, "archivist", 1954, 10)
        page.set_viewport_size({"width": 1366, "height": 768})
        play(page, "analyst", 1143, 1)
        controls(page)
        assert not errors, errors
        controller(browser.new_page(), url)
        browser.close()
    print(
        f"Verified {url} — both roles, film, history, export, six viewports and emulated gamepad."
    )


if __name__ == "__main__":
    run(sys.argv[1] if len(sys.argv) > 1 else SITE.as_uri())
