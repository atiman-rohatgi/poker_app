# Poker App

A website for practising Texas Hold'em against bots, with an optional learning mode that helps you read your hand as you play.

**Status:** version 2.0 is finished. You can play full hands against Beginner and Regular bots, with the odds beside the table if you want them. Version 3.0 has not been started.

## The idea

- Play Texas Hold'em offline against 3 or 4 bots.
- Everyone buys in for $1,000 in play money. No real currency is involved.
- Bet with chips on a table.
- Open the hand guide to see which hands beat which, your chance of each one, your chance of winning, and whether a call is worth it.

## Versions

| Version | What you can do at the end of it | Status |
| --- | --- | --- |
| 1.0 Playable game | Play full hands against Beginner and Regular bots, with chips, blinds and side pots | Done |
| 2.0 Learning mode | See the chance of each hand, your chance of winning, and whether a call is worth it | Done |
| 3.0 Smarter bots and coaching | Play Strong and Expert bots, get recommendations, and have bots explain their moves | Planned |
| 4.0 Review and polish | Look back at past hands, add sound and animation | Planned |
| Later | Guess the odds before you see them, an AI coach and AI players, accounts and a saved history of your games, tournaments, a drawn person as the dealer | Ideas |

## Documents

- [docs/PRD.md](docs/PRD.md): what we are building, in what order, and what is still undecided
- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md): how the parts fit together, how the bots think, and why we chose the tools
- [docs/MATH.md](docs/MATH.md): every formula the bots and learning mode use, with a worked example
- [docs/BUILD_PLAN.md](docs/BUILD_PLAN.md): the steps for each version and what gets installed
- [docs/JOURNAL.md](docs/JOURNAL.md): a dated record of what we discussed and decided

## Running it

You need [fnm](https://github.com/Schniz/fnm), which runs the right version of Node for this project.

First time only:

```bash
fnm install 24
fnm exec --using=24 npm install
```

Start the site, then open http://localhost:5173:

```bash
fnm exec --using=24 npm run dev
```

The address is always the same, because the port (5173) is fixed in [vite.config.ts](vite.config.ts). "localhost" means "this computer", so it only works on the computer that is running the site, and only while that command is running. If something else is already using the port, the command stops with an error instead of moving to a different address.

Run the tests:

```bash
fnm exec --using=24 npm test
```

Play 10,000 automatic hands and check every one:

```bash
fnm exec --using=24 npm run simulate
```

Add `-- --show 3` to print the first three hands in plain English, or `-- --seed 42` to replay the same hands. The other options are at the top of [scripts/simulate.ts](scripts/simulate.ts).

Play the bots against each other to see which win:

```bash
fnm exec --using=24 npm run compare
```

Work out the odds for any hand:

```bash
fnm exec --using=24 npm run odds -- --cards Ks,Js --board Qs,Td,4s --opponents 2 --pot 150 --call 50
```

`npm install` warns that the poker library wants npm 12.2 or newer. The warning can be ignored; the library is tested here with npm 11.
