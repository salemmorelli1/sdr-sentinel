# How the evidence works

[Play Shadow Box](https://salemmorelli1.github.io/sdr-sentinel/) · [Project guide](../README.md) · [Rules](../src/sdr_sentinel/web/rules.js) · [Reviewer](../src/sdr_sentinel/review.py)

## One account, one update

Each case starts with six equally likely vaults. A mark on the original film can divides the vaults into two groups of three. For example, a crimson seal belongs to the Observatory, Clock Tower or Central Station. The other three cans have a jade seal.

Suppose the first witness recalls a crimson seal with 80% accuracy. Each matching vault gets weight 0.8 and each other vault gets 0.2. The weights sum to 3. Each matching vault now has probability 26.67% and each other vault has 6.67%. The 80% describes the whole matching group after this first statement.

Each deck has **12 cards**. Ten are original accounts covering eight distinct details. Two of those details have a second independent account. The last two cards relay earlier accounts and share their source numbers.

- Hearing a relay first credits that source. Hearing its original later adds nothing.
- Two independent witnesses with the same rating and opposite claims cancel each other out when neither has a film check.
- A successful Analyst check reveals a true mark and sets all incompatible weights to zero. This works even on a relay.
- A successful Archivist check withholds that card only. Another witness can still relay the same information. A missed check leaves the statement in the record.

For each new source with accuracy $r$, multiply the current weight of each vault by $r$ if its mark matches the statement and $1-r$ otherwise. Normalize the six weights after applying any film constraints. The model treats distinct original accounts as conditionally independent given the vault. It does not use the choice to close an interview or spend a film check as a clue. Selective withholding can therefore change how well the displayed odds predict the truth.

## How the rival chooses

Let $q$ be the current probability of the three vaults with the first mark. The probability of hearing that mark is $s=qr+(1-q)(1-r)$. With binary entropy $h$ in bits, the expected information gain of a new source is

$$
I = h(s)-h(r), \qquad h(x)=-x\log_2 x-(1-x)\log_2(1-x).
$$

A source already credited has zero gain. A credible question that divides the remaining probability evenly is often more useful than confirming a detail the Analyst already knows.

At level $L$, the bot picks the highest scoring card with probability $(L-1)/9$ and samples uniformly from eligible cards otherwise. Ties use seeded randomness. The rival Analyst takes that statement. The rival Archivist closes its witness, making both of that witness's remaining cards unavailable for the round. This is a one-step strategy. It does not search future game trees.

The rival Analyst selects a most probable vault with probability $0.34+0.66(L-1)/9$ and otherwise draws from the final distribution. The decision functions receive the available offers, prior evidence, level and a random draw. They cannot inspect the hidden vault or future claims. A paired test changes both hidden values while keeping observations fixed and checks that the rival Analyst's choices stay the same.

Difficulty also changes the deal. Base source accuracies range from 78% to 95%. Subtract $L-1$ percentage points for a human Analyst or $10-L$ points for a human Archivist. Film strips have three frames at levels 1–4, four at 5–8 and five at 9–10. Each frame lasts $1200-55(L-1)$ milliseconds.

## How difficulty was checked

[Script](../scripts/simulate.cjs) · [Complete CSV](simulation.csv)

The benchmark reuses case numbers 1–1000 for both roles and every difficulty. The scripted player always selects the highest information card or closes its witness. A scripted player in the Analyst role makes a maximum-probability guess. Neither side spends film. The table shows the scripted player's win rate in each role.

| Rival level | Analyst wins | Archivist wins |
| --- | ---: | ---: |
| 1 | 89.9% | 49.8% |
| 5 | 80.7% | 34.8% |
| 10 | 66.3% | 15.1% |

Both win rates fall at every step in this sample. Archivist is the harder role under this strategy. The protocol omits the memory challenge and measures the combined effect of the bot policy and changing ratings. These data do not estimate human win rates or isolate either effect. Run `node scripts/simulate.cjs benchmark` to regenerate the CSV on standard output.

## An upset in case 1143

**Spoiler for the scripted example.** The [sample export](example.json) is an Analyst game at level 5 with a successful film check in round two and a miss in round four. The Analyst opens Central Station with 67.17% probability. The real negative is at the Grand Hotel, which still had 29.87%. Even the best-supported guess can lose.

The debrief uses the multiclass Brier score. For the six final probabilities $p_i$ and the true vault $v$, the score is

$$
B=\sum_{i=1}^{6}\left(p_i-\mathbf{1}\{i=v\}\right)^2.
$$

Lower is better for the Analyst. The score ranges from 0 to 2. This game scores about **0.944**. The score measures the distribution, independently of which vault was opened. A single case cannot establish calibration.

## What the Python reviewer verifies

The browser exports a versioned JSON file after round six. The Python reviewer rebuilds its shuffled deal from the case number, role and level. It checks card identity and availability, witness closures, source lineage, claims, film limits, verified marks, the verdict and the win flag. It reconstructs each turn using integer weights and rational normalization, then checks the supplied final probabilities within an absolute tolerance of $10^{-11}$.

Probability vectors follow this order throughout the export and review.

| Index | Vault |
| --- | --- |
| 0 | Observatory |
| 1 | Clock Tower |
| 2 | Central Station |
| 3 | Lyric Theatre |
| 4 | Grand Hotel |
| 5 | Lighthouse |

The reviewer reports the number of distinct credited sources, film spent and Shannon entropy in bits after each turn. It checks internal consistency. The seed and rules are public, and the export contains no keystrokes or controller input. It cannot authenticate a player, verify a memory challenge was completed unaided or prove that the recorded moves came from a particular bot.
