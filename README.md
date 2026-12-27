# Poker App

A website for practising Texas Hold'em against bots, with an optional learning mode that helps you read your hand as you play.

**Status:** version 1.0 is finished. Version 2.0 (learning mode) is being built. You can play full hands against Beginner and Regular bots.

## The idea

- Play Texas Hold'em offline against 3 or 4 bots.
- Everyone buys in for $1,000 in play money. No real currency is involved.
- Bet with chips on a table.
- Turn on learning mode to see the poker hands listed beside the table, and which ones your cards can make.

## Versions

| Version | What you can do at the end of it | Status |
| --- | --- | --- |
| 1.0 Playable game | Play full hands against Beginner and Regular bots, with chips, blinds and side pots | Done |
| 2.0 Learning mode | See the chance of each hand, your chance of winning, and whether a call is worth it | In progress |
| 3.0 Smarter bots and coaching | Play Strong and Expert bots, get recommendations, and have bots explain their moves | Planned |
| 4.0 Review and polish | Look back at past hands, add sound and animation | Planned |
| Later | An AI coach and AI players, accounts and a saved history of your games, tournaments, a drawn person as the dealer | Ideas |

## Documents

- [docs/PRD.md](docs/PRD.md): what we are building, in what order, and what is still undecided
- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md): how the parts fit together, how the bots think, and why we chose the tools
- [docs/BUILD_PLAN.md](docs/BUILD_PLAN.md): the steps for version 1.0 and what gets installed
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
