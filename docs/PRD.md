# Project requirements

Last updated: 2026-12-26

Items under "Requirements" are agreed. Items marked *proposed* are not agreed yet.

## Objective

Build a website where one person can practise Texas Hold'em against bots and get better at it. Over time, the player should learn to judge their own chance of winning without help.

## Who it is for

Someone who has played before and half remembers the rules, but has forgotten which hands beat which.

## Requirements

### Game

- No-Limit Texas Hold'em cash game with fixed blinds; you can bet all your chips at any time
- One human player against bots; the player chooses 3 or 4 on a start screen
- The next hand starts only when the player presses "Next hand", so there is time to look at everyone's cards
- Works offline, with no other human players
- The deck is shuffled randomly for every hand
- The buy-in is always $1,000 in play money
- A player who runs out can choose to buy in again; it is not automatic
- Buying in happens only between hands, and only after running out; no topping up
- Bets go up in steps of $5, the smallest chip
- If a split pot does not divide evenly, the extra $5 chip goes to the first winner to the left of the dealer button
- When a hand ends, the message names each pot and its winner if different players won them, and says when a pot was split
- A "show hands" button reveals everyone's cards once a hand is over, including players who folded. It is on by default and separate from learning mode
- After folding, the player can watch the hand finish or skip it
- No time limit on a turn
- When everyone is all-in, the last shared cards appear one at a time, and the winner is shown after them
- Shows money won or lost and hands played

### Bots

- Different bots have different playing styles
- They should not seem dumb
- Four difficulty levels: Beginner, Regular, Strong, Expert. Strong and Expert come in version 3.0
- One difficulty setting for the whole table; the player changes it. The app suggesting when to move up is not built yet
- Maya is cautious, Leo aggressive, Rosa solid and Sam loose. The game does not show the styles
- The level is chosen on the start screen, starting on Beginner
- They take 1 to 2 seconds to act, on purpose, so it feels like playing real people. There is no faster setting
- They buy in again when they run out, so the table stays full
- They can explain their moves after a hand (version 3.0)

### List of hands (version 1.0)

- A plain list of the poker hands, from best to worst, with an example of each. Since version 2.0 it is the first tab of the hand guide
- It is the same for everyone and does not look at the player's own cards; that part is learning mode

### Learning mode (version 2.0)

One side panel with three tabs, opened by the "Hand guide" button. It can be opened and closed at any time, and stays on the last tab used.

- **Rankings:** the plain list of hands from version 1.0. This is the tab it opens on first
- **My hands:** the same list in the same order, with the chance of finishing with each hand. Hands that are no longer possible are greyed out. Before the flop it shows a starting-hand rating instead, such as "Top 6% of starting hands"
- **Learning mode:** the chance of winning now and, when someone has bet, the chance needed and whether a call is "Worth it", "Close" (within 5 points of break-even) or "Not worth it"
- The chance of winning assumes opponents could hold any cards, the same as the bots do, and says so
- All the numbers are shown straight away, so the player can use them to decide
- Not included: cards that would help, and the bots' styles
- Moved to version 3.0 or later: guessing your most likely hand before seeing the percentages

### Table

- Green table with a brown border, like a standard poker table, on a dark, plain background
- You sit at the bottom centre. The bots are Maya, Leo, Rosa and Sam, around the top and sides
- Marked slots for the shared cards
- A deck and dealer button in version 1.0; a drawn dealer comes later
- Players seated around the table, shown as simple avatars with names and chip counts
- You see only your own cards while a hand is being played
- Check, call, raise and fold buttons are always visible; any that are not allowed are greyed out and cannot be pressed
- A standard 52-card deck, drawn in code, with large, simple numbers and suits in traditional red and black
- Card backs based on the owner's picture: deep red with a cream, repeating floral lattice

  ![Card back reference](images/card-back-reference.png)
- Chip colours: $5 red, $10 blue, $20 yellow, $50 orange, $100 black, $500 purple
- Click chips to build a bet, with plus and minus to adjust it, and quick buttons for half the pot, the whole pot and all-in

### Platform

- Website only, designed for a laptop
- Runs locally, with no accounts or login

## Chosen for you, easy to change

- **Blinds:** $5/$10. You said the values don't matter. This makes $1,000 worth 100 big blinds, which is what most beginner strategy advice assumes.
- **Chips:** 5, 10, 20, 50, 100 and 500. The 5 is added for the small blind.

## Not in scope for now

- Tournaments (a later improvement)
- Real money
- Playing against other people
- A phone or desktop app
- Other kinds of poker

## Versions

The version table is in the [README](../README.md#versions), so there is one copy to keep up to date.

The design, bot levels and technology are in [ARCHITECTURE.md](ARCHITECTURE.md), the formulas in [MATH.md](MATH.md), and the steps for each version in [BUILD_PLAN.md](BUILD_PLAN.md).

## Open questions

None for version 2.0. Version 3.0 needs its own round of questions before it starts.
