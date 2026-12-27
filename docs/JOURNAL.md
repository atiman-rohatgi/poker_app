# Journal

A record of what we discussed and decided, newest entry first.

## 2026-12-27: Chips no longer overlap

**Fixed**

- Big bets ran into the pot, which made both hard to read. The pot amount now sits above its chips, and each bet grows away from the middle of the table instead of both ways.
- Moved the D button and the bets at the left and right seats, so big bets also stay clear of "Skip to the end".
- Checked 756 layouts, with 3 and 4 bots, bets up to $4,985 and two window sizes. Nothing overlapped.

## 2026-12-27: Clearer winner messages

The owner asked about two hands where two players won. Both were paid correctly, but the message did not say why.

**Done**

- Different winners now get a line for each pot, such as "Main pot $2,060: Sam wins with a flush" and "Side pot $590: Rosa wins with two pair".
- A tie reads "Split pot $1,215: Leo and Sam tie with a straight", and says who got the extra $5 chip if there was one.
- Winning without a showdown now says so: "Leo wins $330, everyone else folded".
- The referee now checks every pot, not only the final chip counts. Both hands are kept as tests.

**Decided**

- "Won $590" under a name stays as what the player collected, not their profit on the hand. At a real table you do not see who is up or down.

## 2026-12-26: Version 2.0 finished

**Decided**

- "Let me guess" moves to version 3.0 or later. Anyone who opens learning mode sees all the numbers straight away and decides from there.

**Done**

- Wrote [MATH.md](MATH.md): every formula the bots and learning mode use, with one hand worked all the way through.
- Brought the other documents up to date, and explained the site's address in the README.

**Next**

- Plan version 3.0.

## 2026-12-26: Version 2.0, step 3: Learning mode

**Done**

- The Learning mode tab shows your chance of winning and, on your turn when someone has bet, the chance you need and whether a call is worth it.
- The chance uses the bots' method with 20,000 deals instead of 600, so it is within about a point. It stays the same until a card appears or someone folds.
- When you are short of chips, it explains why you cannot win the whole pot.

**Next**

- Step 4: final fixes.

## 2026-12-26: Version 2.0, step 2: My hands

**Done**

- The "Hand rankings" button is now "Hand guide". It opens a panel with three tabs: Rankings, My hands and Learning mode.
- "My hands" shows the chance of finishing with each hand, and marks the one you have now. Before the flop it rates your two cards.
- When everyone is all-in, the panel only uses the cards already turned over, so it never gives away the next one.
- After you fold it keeps going, so you can see what you could have had.

**Next**

- Step 3: the Learning mode tab.

## 2026-12-26: Version 2.0, step 1: the maths

**Decided**

- Learning mode is next. What it includes is in [PRD.md](PRD.md#learning-mode-version-20).
- Showing cards that would help, and showing the bots' styles, were considered and dropped.

**Done**

- The chance of finishing with each hand is exact, because it tries every possible turn and river. It matches published odds and our own referee.
- Added `npm run odds` to check any hand by typing it in.

**Fixed**

- When a bot had fewer chips than the bet, it counted money it could not win, so calling looked cheaper than it was. The bots and learning mode now share one correct sum.

**Next**

- Step 2: the panel with three tabs.

## 2026-12-26: Version 1.0 accepted

- The owner played it and it works as expected.
- Checked that the dealing is fair, using the game's real shuffle. Over 60,000 hands every seat got an even mix of cards, and over 1 million deals pairs and suited cards came up as often as they should.

**Next**

- Choose the next version.

**Decided**

- Version 1.1 (saving) is dropped for now, because the game only runs on this laptop and does not need logins.
- If it comes back: a username and password, one saved result per game instead of carrying on an old game, and PGlite, a small Postgres that runs inside the project.
- AI agents wait until later. If they come back, the order is an AI coach that uses our odds calculator, then one AI player measured against our bots.

## 2026-12-26: Step 6, finishing version 1.0

**Done**

- Added a "Hand rankings" panel that can stay open while you play. A test checks the examples are in the right order.
- Added "Skip to the end" after you fold.
- The top bar shows hands played and money won or lost. The total only changes when a hand is over, so it never gives away a result early.

**Next**

- Play a proper session. Any feedback is handled before starting version 1.1.

## 2026-12-26: Step 5, the bots

**Done**

- Wrote the Beginner and Regular levels and the four styles.
- The start screen now asks for the level.
- Added `npm run compare`, which replays the same cards from every seat with fresh $1,000 stacks.
- Regular beats Beginner in every style. The gap is smallest when everyone is cautious.

**Changed from the plan**

- The bots do not run in a background thread yet. They decide in about a thousandth of a second, so it would add work for no benefit. Strong and Expert may need it.

**Next**

- Step 6, the last one in version 1.0.

**Agreed for step 6**

- The list of hands is a panel at the side, with small card pictures, that can stay open during play.
- After folding, a "Skip to the end" button jumps to the result.
- The top bar shows hands played and money won or lost, such as "Hand 12, up $340". A stored history comes in a later version.
- No faster bot setting. The pause is there on purpose, so it feels like playing real people.

## 2026-12-26: Step 4, playing

**Done**

- Added a start screen for choosing 3 or 4 bots, and connected the table to the real rules.
- Stand-in bots check or call, after a pause of 1 to 2 seconds.
- When everyone is all-in, the last cards appear one at a time before the winner is shown.
- Added "Next hand", "Half pot" and "Pot" buttons, and removed the preview menu.
- Moved buying in again from step 6 to here, because the game would otherwise stop when you lost everything.

**Discussed**

- A side window showing which hands your cards can make is learning mode, planned for version 2.0. A plain list of the hands could come sooner.
- Version 1.0 is finished when step 6 is done.

**Next**

- Step 5: the Beginner and Regular bots.

**Agreed for steps 5 and 6**

- Maya is cautious, Leo aggressive, Rosa solid and Sam loose.
- The level is chosen on the start screen, starting on Beginner.
- Step 6 adds a plain list of the hands in order, with examples. It does not look at your own cards.

## 2026-12-26: Step 3, the table

**Done**

- Drew the table, seats, cards, chips, avatars and buttons in code. No pictures or new packages were needed.
- The card backs follow the owner's red and cream pattern.
- Added five made-up situations to look at. They run on the real game engine, so the numbers add up.

**Decided**

- All six suggested answers about the look were accepted. They are in [PRD.md](PRD.md).
- Red and black suits for now; four suit colours could be an option later.

**Discussed**

- Bots can bluff, because bluffing is about price and being unpredictable. What they cannot do is show physical tells or rattle a player.
- An idea for much later: learning mode could point out bluffs and traps after a hand, and the clue that gave them away.

**Next**

- Step 4: playing full hands.

**Agreed for step 4**

- The look of the table is approved as a starting point.
- A "Next hand" button starts each new hand.
- A start screen is where you choose 3 or 4 bots.
- Quick buttons for half the pot and the whole pot sit next to All-in.

## 2026-12-26: Step 2, the rules

**Done**

- Wrote the game engine on top of the poker library.
- Tested illegal moves, side pots, all-ins, split pots, buying in and hidden cards.
- Wrote a script that plays thousands of hands and checks each one with an independent referee.
- Played 60,000 hands with test players that make odd moves on purpose. No problems were found.

**Chosen along the way**

- Folding is only offered when there is a bet to call, because checking is free otherwise.
- Raising is not offered when everyone else is all-in, because nobody could respond.

**Decided**

- The buttons always stay visible. Moves that are not allowed are greyed out instead of hidden.

**Next**

- Answer the six questions about the table (done, see the entry above).

## 2026-12-26: Step 1, setup

**Done**

- Installed Node 24.24.0 next to Node 22, which is still the default for other projects.
- Installed the poker library, React, Vite, TypeScript and Vitest.
- Made a starter page that deals a test hand in the browser to show the library works.

**Decided**

- All work stays on the `main` branch.

**Found**

- npm first chose version 1.0.20 of the poker library, because 2.1.2 asks for npm 12.2 and this laptop has npm 11. We fixed the version at 2.1.2, the one reviewed, and it passes our checks.

**Next**

- Step 2: the rules.

**Rules agreed for step 2**

- Bets go up in steps of $5.
- An uneven split pot gives the extra chip to the first winner left of the dealer button.
- Buying in again happens only between hands, and only after running out.
- A "show hands" button reveals everyone's cards after a hand. It is separate from learning mode, and on by default.

## 2026-12-26: Last decisions before building

**Decided**

- No-Limit Texas Hold'em.
- A deck and dealer button first. A drawn dealer is a later improvement.
- Use Node 24 for this project.
- Commit after each approved step.
- Each step ends with questions that shape the next one.
- The 52 cards are drawn in code. The backs follow the red and cream pattern in [card-back-reference.png](images/card-back-reference.png).
- No machine learning model.

**Cleared up**

- A bot is a function that runs only on its turn, in one shared background worker.
- You choose the level for the table. Each bot character has its own fixed style.
- The install needs about 275 MB. The laptop has 71 GB free.

**Next**

- Step 1 of [BUILD_PLAN.md](BUILD_PLAN.md): setup.

## 2026-12-26: Plan agreed, build process proposed

**Decided**

- The four bot levels and the overall design are agreed, and we will try @pokertools/engine.
- One difficulty setting for the whole table.
- The buy-in is always $1,000, and bots buy in again when they run out.
- No turn timer. After folding, watch the hand or skip it.
- Learning mode lets you try first, then check. Later you guess your chance of winning before seeing it.
- Simple avatars. Show money won or lost and hands played.
- Saving the game moves to version 1.1.
- We now say "versions" instead of "stages".
- Claude asks before installing or running anything.

**Cleared up**

- The bots need no training and no AI model, so a powerful computer is not needed.

**Found**

- The poker library asks for Node 24.15 or newer, and this laptop has 22.17.1.

**Next**

- Answer the last four questions (done, see the entry above).

## 2026-12-26: First answers, and how the bots will work

**Decided**

- Cash game with fixed blinds. Tournaments are a later improvement.
- Build something that works first, then learning mode. Learning mode starts with the list of hands; chance of winning and recommendations come later.
- Learning mode can be switched off at any time.
- Bots have different styles, and the player chooses 3 or 4 of them.
- $1,000 is the standard buy-in. Buying in again is a choice, not automatic.
- Green table with a brown border, card slots, a dealer in the middle and players around it. You see only your own cards.
- Bets are made by clicking coloured chips, with plus and minus to adjust.
- Laptop only, running locally, with no accounts.
- No code yet.

**Chosen because the values did not matter**

- $5/$10 blinds, with a 5 chip added.

**Researched**

- No ready-made bot fits, but the methods are well documented and maintained libraries exist for hand ranking and rules.
- The earlier bot idea had a gap: it assumed opponents hold random cards. Better bots work out what opponents are likely to hold from their betting.

**Proposed, not yet agreed**

- Four difficulty levels, kept separate from style, each tested against the one below. See [ARCHITECTURE.md](ARCHITECTURE.md).
- TypeScript, React and Vite, with the @pokertools libraries.

**Next**

- Agree the bot plan and answer the 15 new questions in [PRD.md](PRD.md).

## 2026-12-26: The first idea

**Discussed**

- The goal is to practise poker skills, specifically Texas Hold'em.
- Start with offline play against 3 or 4 bots, on a website, because that is the easiest to build. "App" means the website for now.
- Players start with $1,000 in play money, with small and big blinds.
- Learning mode lists the poker hands at the side, so the player can work out what their cards could make.
- Chips are part of the interface: 10, 20, 50, 100 and 500.
- How the bots choose their moves came up as an open question, to be handled after the basics.

**Decided**

- Build in stages, starting with offline play against bots.
- Keep a README, a requirements document and this journal.

**Proposed, not yet agreed**

- A method for bot decisions, a four-stage plan and a choice of technology, all in [PRD.md](PRD.md).

**Next**

- Answer the first 12 open questions (done, see the entry above).
