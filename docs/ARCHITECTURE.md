# Architecture

Last updated: 2026-12-26

The game engine, the table, the Beginner and Regular bots, and learning mode are built. Strong and Expert bots come in version 3.0. The formulas are in [MATH.md](MATH.md).

## Poker words used here

| Word | Meaning |
| --- | --- |
| Before the flop | Everyone has two private cards and no shared cards are out yet |
| Flop | The first three shared cards, dealt together |
| Turn | The fourth shared card |
| River | The fifth and last shared card |
| Position | Where you sit relative to the dealer button; acting later is an advantage |
| Blinds | Bets two players must make before the cards are dealt |

There is a round of betting before the flop and after each of the other three.

## The parts

Everything runs inside the browser on your laptop. There is no server, login or database.

```mermaid
flowchart TD
    UI["Table screen<br/>cards, chips, buttons"]
    Game["Game engine<br/>rules, turns, pots"]
    Bots["Bots<br/>choose a move"]
    Coach["Learning mode<br/>hands, odds, price of a call"]
    Odds["Odds calculator<br/>hand ranking, chance of winning"]

    UI -->|your move| Game
    Game -->|what you may see| UI
    Game -->|what that bot may see| Bots
    Bots -->|its move| Game
    Game -->|what you may see| Coach
    Coach --> UI
    Bots --> Odds
    Coach --> Odds
```

| Part | Job |
| --- | --- |
| Game engine | Shuffles, deals, takes blinds, enforces turns, splits pots. Knows nothing about the screen. |
| Bots | Receive the table as one player sees it and return fold, check, call or raise. |
| Odds calculator | Ranks hands and estimates the chance of winning. Shared by the bots and learning mode. |
| Learning mode | Shows your odds and whether a call is worth it, using only what you are allowed to see. |
| Table screen | Draws the table and sends your clicks to the engine. |

Nothing is saved: closing or reloading the page starts a new game.

Three rules follow from this:

1. **Bots cannot cheat.** The engine gives each bot only its own cards, the shared cards and the betting.
2. **The game can run without a screen.** That lets us play thousands of bot hands quickly to test the rules and the bots.
3. **Bots must never freeze the screen.** Beginner and Regular decide in about a thousandth of a second. Slower levels will think in the background.

## Where the code is

| Folder | What is in it |
| --- | --- |
| `src/game/pokerGame.ts` | The game engine: our rules on top of the poker library |
| `src/game/types.ts` | What a move, a player's view and a finished hand look like |
| `src/table/` | The table, cards, chips, avatars, buttons and the list of hand rankings |
| `src/screens/` | The start screen, and the game screen that runs each hand |
| `src/bots/` | The bots: `beginner.ts` and `regular.ts` are the levels, `profiles.ts` holds the styles and characters |
| `src/learning/` | The side panel with its tabs, and the odds it shows: the chance of each hand, and whether a call is worth it |
| `src/bots/handStrength.ts` | The odds calculator: starting-hand ratings and the chance of winning |
| `src/game/callPrice.ts`, `src/game/potBet.ts` | The price of a call, and the size of a bet |
| `testing/` | The referee, rigged decks, test players and hand simulator |
| `scripts/simulate.ts` | The command that plays thousands of hands and checks the rules |
| `scripts/compare.ts` | The command that plays bots against each other to see which wins |
| `scripts/odds.ts` | The command that works out the odds for any hand you type in |

- **$5 chips:** the library counts in $5 chips, not dollars. This keeps every bet a multiple of $5 and makes the odd chip in a split pot worth $5.
- **What bots see:** a bot is given a `PlayerView` and nothing else. It is built field by field, so new hidden information cannot slip in.
- **The referee:** it works out each payout separately, without the library, and compares the two.
- **All-in hands:** the engine deals the last cards and pays the winner in one go. The screen then replays that moment one card at a time.
- **The price of a call:** `src/game/callPrice.ts` works it out once, for the bots and for learning mode. A player short of chips can only win as much from each opponent as they put in, so the rest of a big bet is left out.
- **Memory:** the library keeps old game states for an undo feature. We clear them before each hand.

## How the bots work

### What a bot is

A bot is a function, which is a piece of code that takes information in and gives an answer back, plus a few settings for its style. It is not an AI agent, and it does nothing between turns.

1. The game engine says it is Bot 2's turn.
2. The game waits 1 to 2 seconds, so it feels natural.
3. The bot function gets Bot 2's view of the table and works out a move, such as "raise to $60".
4. The game checks the move is legal and plays it.

The first plan was to run the bots in a web worker, a background thread built into the browser. Beginner and Regular turned out to be fast enough without one, so it waits until the Strong and Expert bots need it. The probabilities are worked out fresh each turn and then thrown away. Expert bots also keep simple counts of your habits.

### One decision

The exact formulas are in [MATH.md](MATH.md).

1. **Before the flop:** look up the two cards in a starting-hand chart. Good players open more hands when they act later. CardPlayer's six-player chart suggests about 17% of hands from the earliest seat and 48% from the dealer button.
2. **After the flop:** estimate the chance of winning by dealing out the unknown cards hundreds of times.
3. **Read the opponents (Strong and Expert only):** weight those deals towards hands the opponents would plausibly play this way. Someone who has raised twice rarely holds random cards. This step matters most for making a bot look smart.
4. **Compare with the price:** weigh the chance of winning against the cost of calling and the size of the pot.
5. **Choose a move:** apply the bot's style, and mix in some bluffs and randomness so it is not predictable.

### No training needed

The bots are written rules plus arithmetic. No AI model is downloaded, trained or run, so they do not need a powerful computer. "Learning your habits" at Expert level means keeping simple counts, such as how often you fold to a raise.

### Difficulty levels

Each level adds an ability to the one before it.

| Level | What it adds | How it feels to play |
| --- | --- | --- |
| 1. Beginner | Looks only at its own hand, plays too many hands, calls too often | Beatable by waiting for good cards |
| 2. Regular | Starting-hand chart, position, price of calling, sensible bet sizes | Does not make silly mistakes |
| 3. Strong | Works out what opponents are likely to hold, bluffs with a purpose | Punishes obvious play |
| 4. Expert | Remembers your habits and adapts, tests each option by simulation before acting | Changes its play to counter yours |

### Style is separate from difficulty

You set the level for the whole table. Each bot character comes with its own fixed style, so you can learn to read it.

| Style | Hands played | Raises | Bluffs |
| --- | --- | --- | --- |
| Cautious | Few | Rarely | Rarely |
| Solid | Few | Often | Sometimes |
| Loose | Many | Rarely | Rarely |
| Aggressive | Many | Often | Often |

The level decides how well a bot thinks. The style decides what it prefers when several moves are reasonable.

### Proving that a level is better

- Bots play each other for many thousands of hands without a screen.
- The same cards are replayed with the seats swapped, to reduce the effect of luck.
- A new level is accepted only if it clearly beats the level below it.

`npm run compare` does this. One Regular against three Beginners of the same style, on 2026-12-26:

| Style | Regular won, per 100 hands | Could be off by |
| --- | --- | --- |
| Cautious (56,000 hands) | $253 | $91 |
| Solid (8,000 hands) | $770 | $400 |
| Loose (8,000 hands) | $998 | $376 |
| Aggressive (8,000 hands) | $2,110 | $592 |

Both levels also beat players who only call, and a player who bets the pot every time.

### What to expect

The aim is bots that challenge a learner and then a solid casual player. They will not be professional level.

Pluribus, the AI that beat professionals at six-player poker, trained for 12,400 CPU core hours. The searches found no public release of its code.

## Language: why TypeScript

- Browsers run JavaScript. TypeScript is JavaScript with extra checks, so the screen, rules and bots can share one language.
- The checks catch mistakes before the game runs, such as passing a card where a chip amount is expected.
- Maintained poker libraries exist for it.

**Alternative: Python.** It has the best tools for training poker AI, such as OpenSpiel and RLCard. It would need a separate server alongside the website, which adds work without helping the kind of bots planned here. It could still be used later to train a bot offline.

**React** draws the screen and updates it as the game changes. **Vite** runs the site on your laptop while we build it.

## Libraries

Checked on 2026-12-26.

| Library | Use | Licence | Last release | Verdict |
| --- | --- | --- | --- | --- |
| [@pokertools/evaluator](https://www.npmjs.com/package/@pokertools/evaluator) | Ranking hands | MIT | Nov 2026 | Use |
| [@pokertools/engine](https://www.npmjs.com/package/@pokertools/engine) | Rules, side pots, hiding cards, tournaments | MIT | Nov 2026 | Use |
| [poker-ts](https://www.npmjs.com/package/poker-ts) | Rules | MIT | Sep 2025 | Fallback |
| [pokersolver](https://www.npmjs.com/package/pokersolver) | Ranking hands | MIT | Jul 2020 | Popular but old |
| [postflop-solver](https://github.com/b-inary/postflop-solver) | Near-perfect play for two players | AGPL-3.0 | Development suspended | Not suitable |

**Node version:** @pokertools/engine 2.1.2 asks for Node 24.15 or newer. This laptop also has 22.17.1. Node is only used to build and test; the game itself runs in the browser. Node is managed with fnm here, so version 24 sits alongside 22 and is used for this project only.

**Risk:** @pokertools has one main author and 8 GitHub stars. We keep it behind our own small layer so it can be replaced, and test it ourselves, especially side pots and split pots.

**Ready-made AI models:** one trained model for multi-player tables turned up, [Alisson990/poker](https://huggingface.co/Alisson990/poker). It needs Python files to run, not a browser, and its licence and strength have not been checked. It also could not easily be set to different levels or explain its moves. It is not planned for use.

No ready-made bot was found that fits this project. The bot logic is ours, built from published methods.

## Sources

- [Loki, University of Alberta (1998)](https://www.cs.ualberta.ca/~games/poker/publications/AAAI98.pdf): hand strength, hand potential and adapting to opponents
- [CardPlayer starting hands](https://www.cardplayer.com/online-poker/starting-hands-in-texas-holdem): opening percentages by position
- [The Register on Pluribus](https://www.theregister.com/2019/07/12/ai_poker_human_pros/): training cost
- [OpenSpiel](https://github.com/google-deepmind/open_spiel) and [RLCard](https://github.com/datamllab/rlcard): Python tools for training game AI
