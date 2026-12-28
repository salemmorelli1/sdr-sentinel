# Shadow Box · The Glass Orchid

[**Play in your browser**](https://salemmorelli1.github.io/sdr-sentinel/) · [How the odds work](docs/methods.md) · [Simulation results](docs/simulation.csv) · [Build and deployment](https://github.com/salemmorelli1/sdr-sentinel/actions/workflows/pages.yml)

**Vesper, 1937.** The festival opens at midnight. Six vaults hold six film cans, and five of them are decoys. The concierge remembers the envelope. The ticket clerk swears by the wax seal. Did they see it themselves, or are they repeating the same story?

[![Shadow Box game screen with an illustrated harbor at dusk, six witnesses and the case controls](docs/shadow-box.webp)](https://salemmorelli1.github.io/sdr-sentinel/)

## Play a case

Start as **Analyst** at **level 3**. Select **Begin case**, choose an open portrait and pick a detail. **Compare marks** shows how the two possible answers divide the vaults. **Take statement** records the interview. You have six rounds.

| Your role | Each round | How you win |
| --- | --- | --- |
| Analyst | Interview one witness after the rival closes another. Use a film check to verify a mark. | Open the vault with the original negative. |
| Archivist | You know the vault. Close one interview for the round. Use a film check to withhold a report. | Get the rival Analyst to open a decoy. |

- **Watch the source IDs.** The book beside a witness opens their file. A quote repeated by a second person still counts only once. Two independent accounts can disagree.
- **Spend your two film checks carefully.** Choose **Run film**, remember the symbol on the gold frame marked **KEEP**, then pick that symbol. A miss uses a check and leaves the report unchanged.
- **Review the evidence.** Select an earlier round in **Evidence** to inspect the odds at that point. After the verdict, replay the statements against the truth or choose **Download case file** for a JSON record.
- **Play the same deal again.** Select the case number above **Begin case** and enter 1–999999. Keep the role and level the same. A new interview order can change the ending.

## Nintendo Switch Pro Controller

Connect via Bluetooth or a USB data cable. Open the game in a desktop browser, focus the tab and press and release a button. The first press connects the controller. Wait for the highlighted selection before pressing **A**.

| Action | Switch Pro | Keyboard |
| --- | --- | --- |
| Move focus | Left stick or D-pad | Tab / Shift+Tab |
| Select / back | A / B | Enter or Space / Esc |
| Change witness or step through the evidence log | L / R | Left / Right or 1–6 for witnesses |
| Focus difficulty in setup / view evidence in play | X | L for evidence |
| Open witness file | Y | Tab to the book, then Enter |
| Step through controls | ZL / ZR | Shift+Tab / Tab |
| Guide / controller settings | + / − | H / Tab to the controller icon |

While watching a film, wait for the choices before pressing **A**. The film cannot be skipped or closed using the controller. Disconnecting the controller leaves the game running. Reloading the page clears the case.

Open the controller icon or press **−** outside a game dialog. If the browser identifies your Switch Pro as a generic gamepad, choose **Nintendo Switch Pro** under **Button layout**. The default Switch layout uses **A** on the right and **B** at the bottom. The standard preset uses the bottom button to select and the right button to go back.

- **Check the sticks.** Release both sticks and choose **Center sticks**. Increase the dead zone if the dots drift. The right stick scrolls vertically.
- **Remap an input.** Choose its row, release the buttons, then press the desired button or move a stick as shown. Reusing an input swaps the two assignments. Press Escape or choose **Cancel** to stop, or **Restore defaults** to start over. Changing layout resets button assignments.
- **Reconnect.** Release the buttons and center the left stick. You can keep playing with a mouse or touch. If the browser blocks the controller in a downloaded copy, use the HTTPS game link above.

Settings stay in browser storage when available. Each game keeps separate profiles for Switch and generic devices, mapping type and input counts. Two controllers with the same profile share settings. No controller IDs are saved. The automated [controller tests](scripts/controller_smoke.py) simulate standard and raw inputs in Chromium. Check the live bindings on your own hardware.

Every person, place and account is fictional. The game uses bundled illustrations and a seeded deck. It requests no location, camera, microphone or personal records. The current case lives in the tab. Reloading clears it.

## Play offline with Git Bash

The browser game needs no packages or server. For a first checkout on Windows, run this in Git Bash.

```bash
mkdir -p "$HOME/GitHub"
cd "$HOME/GitHub"
git clone https://github.com/salemmorelli1/sdr-sentinel.git
cd sdr-sentinel
bash scripts/07-sdr-sentinel.sh open
```

If you already cloned the project, use `cd "$HOME/GitHub/sdr-sentinel"` and run the last line. With a ZIP, extract the whole folder and open [index.html](src/sdr_sentinel/web/index.html) in your browser from the extracted files.

## Review a finished game locally

The optional Python reviewer reconstructs the deck and checks the evidence, final probabilities and verdict. Use Python 3.11 or later. From the repository folder, run the sample first.

```bash
bash scripts/07-sdr-sentinel.sh setup
bash scripts/07-sdr-sentinel.sh review docs/example.json
```

To check your own export, replace `docs/example.json` with its path, for example `"$HOME/Downloads/shadow-box-1143.json"`. The output includes six probability vectors, the entropy after each interview and a final Brier score. [Read the example walkthrough](docs/methods.md#an-upset-in-case-1143) after playing to avoid spoilers.

To serve the game and reviewer together, run `bash scripts/07-sdr-sentinel.sh run`. Open [the local game](http://127.0.0.1:8007/) or [the interactive API docs](http://127.0.0.1:8007/docs). Keep that terminal open while using the server. **Ctrl+C** stops it. The public Pages site serves the game alone.

For Docker, use `docker compose up --build --wait`, then check a sample with the command below. Run `docker compose down` when finished.

```bash
curl -fsS http://127.0.0.1:8007/api/review \
  -H "Content-Type: application/json" --data-binary @docs/example.json
```

## Engineering and verification

The [game rules](src/sdr_sentinel/web/rules.js) are independent of the interface. The rival ranks interviews by expected information gain. [Python](src/sdr_sentinel/review.py) independently replays the fictional deal with exact rational weights. The [test suite](tests/) compares 500 exports across both implementations and exercises all ten levels.

The [workflow](.github/workflows/pages.yml) checks Python 3.11–3.13, Windows Git Bash, Docker and Chromium before publishing ten static files. It then plays both roles on the public URL and checks their exports. The gamepad test uses emulated input.

To reproduce the rule tests and the 20,000-game comparison with Node.js 24, run these commands from the project folder.

```bash
node --test tests/rules.test.cjs
node scripts/simulate.cjs benchmark
```

The [results](docs/methods.md#how-difficulty-was-checked) measure scripted strategies. Human players can spend film checks, learn the clues and try different approaches.
