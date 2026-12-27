# Build plan

Last updated: 2026-12-26. Versions 1.0 and 2.0 are finished. Version 3.0 has not been planned yet.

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
