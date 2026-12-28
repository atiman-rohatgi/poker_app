# Build plan

Last updated: 2026-12-27. Versions 1.0 and 2.0 are finished. Version 3.0 has not been planned yet.

## How we work

- Before each step, Claude lists what it will install and run, and waits for a yes.
- Each step ends with something to look at or try, and questions that shape the next step.
- Once a step is approved it is committed to `main`. It is pushed to GitHub only when asked.
- Decisions go in the journal.

## Version 2.0: learning mode

What it includes is in [PRD.md](PRD.md#learning-mode-version-20). Nothing new is installed.

| Step | What gets built | How you check it |
| --- | --- | --- |
| 1. The maths | The chance of each hand, the chance of winning, and whether a call is worth it | Try hands with `npm run odds`, and read the test results |
| 2. My hands | The panel with three tabs, with "My hands" working | Play a few hands with it open |
| 3. Learning mode | Chance of winning, and whether a call is worth it | Play and see if the numbers make sense |
| 4. Finish | The maths written down in [MATH.md](MATH.md), and every document brought up to date | Read the maths document |

Step 4 was going to add "Let me guess". It moved to version 3.0 or later.

## Version 1.0: the playable game

| Step | What gets built | How you check it |
| --- | --- | --- |
| 1. Setup | Install the tools and show a blank page | The page opens in your browser |
| 2. Rules | Connect the poker library and test it with thousands of automatic hands, including side pots and split pots | Read the test results |
| 3. Table | Draw the table, seats, card slots, chips and buttons with made-up cards | Say what you want changed about the look |
| 4. Play | Connect the table to the rules, with placeholder bots that only check or call | Play a full hand |
| 5. Bots | Add Beginner and Regular bots with styles, and play them against each other | See that Regular beats Beginner, then play them |
| 6. Finish | A button that opens the list of hands, skipping after a fold, money won or lost, hands played | Play a proper session |

## Notes for later steps

- When comparing bots, use `npm run compare`. It resets everyone to $1,000 each hand, because uneven stacks make the results mostly luck.

Ideas for improving the bots, not agreed or planned yet:

- **Pot odds before the flop:** Regular bots do not use pot odds before the flop, only after it. Before the flop they compare the starting-hand rating with a limit that gets tighter as the call costs more, but they ignore how much is already in the pot. The code is `beforeFlop` in [regular.ts](../src/bots/regular.ts). If this is added, remember that the chance of winning assumes opponents hold random cards, which is too hopeful against a raise, so it needs a safety margin or likely hands. Beginner bots skip pot odds on purpose, so leave those alone.
- **Game theory (GTO):** bots bluff when a random number is below a set rate, whatever the bet size, and never check whether they are folding too often. Two formulas could replace that. The share of bets that should be bluffs is bet ÷ (pot + 2 × bet), so 25% for half the pot and 33% for the full pot. The share of hands to keep playing against a bet is pot ÷ (pot + bet), so 67% against half the pot. In both, the pot is the amount before the bet. The bluff share is exact only on the river, and both are for one opponent. They need the bot to think about every hand it could hold, not only the one it has. The code is `afterFlop` in [regular.ts](../src/bots/regular.ts).
- **Stack-to-pot ratio (SPR) for all-ins:** bots do not plan all-ins. A bet of more than 70% of the most they can bet becomes all-in, in `raiseTo` in [moves.ts](../src/bots/moves.ts). SPR is the smaller of the two stacks ÷ the pot. With a low SPR, about 3 or less, a strong pair is often enough to go all-in. With a high one, about 10 or more, it takes a much stronger hand. These cut-offs are rough guides to test with `npm run compare`.
- **Equity realization:** the bots' chance of winning assumes they always see every shared card. On the flop they may have to pay again on the turn, or fold before the river, so weak hands and draws can look better than they are. The usual fix is chance of winning × a realization factor, compared with the chance needed. The factor is an estimate: lower when acting first, higher when acting last, and exactly 1 when all-in. The safety margin in `afterFlop` in [regular.ts](../src/bots/regular.ts) already makes calls stricter for a different reason, so check the two together do not make bots fold too much.

## What was installed

All of it is free and goes in this project's folder, apart from Node itself.

| Package | Why |
| --- | --- |
| @pokertools/engine, with its evaluator and types packages | Poker rules and hand ranking |
| react, react-dom | Draw the screen |
| vite, @vitejs/plugin-react | Run the site on your laptop |
| typescript, plus type definitions for React | Catch mistakes before running |
| vitest | Run the tests |

These bring in smaller packages of their own, 49 in total.

## Space and computer needs

Worked out on 2026-12-26 from the package listings, without installing.

| Item | Size |
| --- | --- |
| Packages in this project | About 93 MB |
| Node 24 | About 180 MB, based on the installed Node 22 |
| Total | About 275 MB, plus a small download cache |

This laptop is an Apple M1 with 16 GB of memory and 71 GB free, which is plenty. To remove the packages, delete the `node_modules` folder. Node 24 can be removed separately with fnm.

## What the library does and what we write

| The library | We write |
| --- | --- |
| Shuffles and deals | The table, cards and chips on screen |
| Tracks whose turn it is | The bots' decisions |
| Rejects illegal moves | The pause while bots "think" |
| Works out pots, side pots and winners | Buying in again, results and settings |
| Hides other players' cards | Learning mode |

The library can also export hand histories, save and restore a game, and run tournament blinds, which helps with later versions.
