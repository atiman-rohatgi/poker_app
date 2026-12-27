# The maths

Last updated: 2026-12-26

Every formula the bots and learning mode use, with one example hand worked all the way through.

**In one sentence:** estimate how often you win, work out how often you need to win, and compare the two.

It is all probability and arithmetic. There is no trained AI model and no game theory. Two parts are choices rather than probability: the cut-off points that decide when a bot acts, and the random numbers that decide when it bluffs.

## The example hand

You hold K♠ J♠. The flop is Q♠ 10♦ 4♠. Two opponents are left. The pot is $150, including a $50 bet that you have to call.

## Summary

| # | Question | Formula | Example |
| --- | --- | --- | --- |
| 1 | How good are my two cards? | Chen score, turned into a share of all 1,326 deals | Top 6% |
| 2 | What hand will I finish with? | cards that make it ÷ all possible cards | Flush 34.8% |
| 3 | How often do I win? | wins ÷ practice deals | 65% |
| 4 | How far off could that be? | 2 × √(p × (1 − p) ÷ deals) | About 4 points for a bot |
| 5 | How often do I need to win? | call ÷ (pot + call) | 25% |
| 6 | What is a call worth on average? | p × pot − (1 − p) × call | +$80 |
| 7 | How strong am I against each opponent? | p ^ (1 ÷ opponents) | 81% |
| 8 | How much should a bot bet? | my bet + call + share × (pot + call) | $150 for half the pot |

`p` is the chance of winning, from 0 to 1. The pot always includes the bet you are facing.

## 1. Starting hands

**How many there are.** Two cards from 52 can be dealt in 52 × 51 ÷ 2 = **1,326** ways. Many are the same in practice, which leaves 169 kinds:

| Kind | Ways to be dealt | Example |
| --- | --- | --- |
| A pair | 6 | 7♥ 7♣ |
| Same suit | 4 | K♠ J♠ |
| Different suits | 12 | A♥ K♦ |

**The score.** Bill Chen's formula is a well-known shortcut for scoring two cards:

1. Score the higher card: ace 10, king 8, queen 7, jack 6. Any other card is half its number.
2. For a pair, double that score, with a minimum of 5. Then stop.
3. If the suits match, add 2.
4. Take away points for the ranks missing between the cards: one missing −1, two −2, three −4, four or more −5.
5. If no more than one rank is missing and both cards are below a queen, add 1.

K♠ J♠ scores 8 + 2 − 1 = **9**.

We skip Chen's rounding of half points, and higher cards settle ties.

**The rating.** All 169 kinds are sorted by score. Then:

```
rating = deals that are at least as good ÷ 1,326
```

| Hand | Rating |
| --- | --- |
| A♠ A♥ | Top 0.5% |
| A♥ K♦ | Top 3.3% |
| K♠ J♠ | Top 5.6% |
| 9♠ 8♠ | Top 10.7% |
| 7♥ 7♣ | Top 17.2% |

This rating depends on Chen's scores, so it is a good guide and not an exact chance of winning.

Code: `startingHandRank` in [handStrength.ts](../src/bots/handStrength.ts)

## 2. The chance of finishing with each hand

This is the "My hands" tab. It is **exact**, because the code tries every possible set of cards still to come.

```
chance of a hand = ways to finish with it ÷ all ways the cards can come
```

After the flop you know 5 cards, so 47 are unseen:

| When | Ways the cards can come |
| --- | --- |
| After the flop, two to come | 47 × 46 ÷ 2 = 1,081 |
| After the turn, one to come | 46 |
| After the river | 1, so the answer is certain |

For the example hand, out of 1,081:

| Hand | Ways | Chance |
| --- | --- | --- |
| Royal flush | 1 | 0.1% |
| Straight flush | 1 | 0.1% |
| Four of a kind | 0 | Not possible |
| Full house | 0 | Not possible |
| Flush | 376 | 34.8% |
| Straight | 207 | 19.1% |
| Three of a kind | 13 | 1.2% |
| Two pair | 78 | 7.2% |
| One pair | 270 | 25.0% |
| High card | 135 | 12.5% |

**Check it by hand.** Nine spades are left. The chance of missing on both cards is 38/47 × 37/46 = 65.0%, so the chance of at least one spade is 35.0%. That matches the flush, straight flush and royal flush together: 378 ÷ 1,081 = 35.0%.

Code: `handChances` in [odds.ts](../src/learning/odds.ts)

## 3. The chance of winning

This needs the opponents' cards too, and there are too many combinations to try them all. After the flop there are about 1 million against one opponent, and about 966 million against two.

So the code plays the rest of the hand many times with random cards and counts. This is called the **Monte Carlo method**.

1. Take the cards you cannot see.
2. Deal random cards to each opponent, and finish the shared cards.
3. See who wins. A win counts as 1 and a loss as 0. A tie counts as a share, so a two-way tie is ½.
4. Repeat, then divide:

```
p = total wins ÷ number of practice deals
```

| Who is asking | Practice deals |
| --- | --- |
| Beginner bot | 200 |
| Regular bot | 600 |
| Learning mode | 20,000 |

The example hand wins **65%** against two opponents, 76% against one and 60% against three.

The bots never see anyone's cards. They only know their own cards, the shared cards and the betting.

Code: `winChance` in [handStrength.ts](../src/bots/handStrength.ts)

## 4. How accurate that estimate is

A random sample is never perfect. About 95 times in 100, the estimate is within this distance of the true answer:

```
error = 2 × √(p × (1 − p) ÷ deals)
```

The error is largest when p is 50%:

| Practice deals | Error at most, about |
| --- | --- |
| 200 | 7 points |
| 600 | 4 points |
| 20,000 | 0.7 points |

To halve the error you need four times as many deals.

## 5. The chance you need

A call is a price for a chance to win the pot. The chance that breaks even is called the **pot odds**:

```
chance needed = call ÷ (pot + call)
```

In the example: 50 ÷ (150 + 50) = **25%**.

**When you are short of chips.** You can only win as much from each player as you put in yourself, so the part of their bet you cannot match is left out:

```
pot you can win = pot − the part of each bet above what you can match
```

With $100 left, facing a $500 bet and $15 of blinds, the pot shows $515 but you can win only $115. You need 100 ÷ 215 = 47%, not 100 ÷ 615 = 16%.

Code: `callPrice` in [callPrice.ts](../src/game/callPrice.ts)

## 6. Is a call worth it?

The **expected value** is what a call makes on average, if you could play the same spot many times:

```
expected value = p × pot − (1 − p) × call
```

In the example: 0.65 × $150 − 0.35 × $50 = **+$80**.

The expected value is exactly zero when p equals the chance needed. So comparing the two percentages gives the same answer as checking whether the expected value is above zero. The code compares the percentages.

Learning mode turns this into words:

| Your chance compared with the chance needed | It says |
| --- | --- |
| More than 5 points above | Worth it |
| Within 5 points | Close |
| More than 5 points below | Not worth it |

Code: `judgeCall` in [odds.ts](../src/learning/odds.ts)

## 7. Strength against several opponents

Winning 65% against two players is harder than winning 65% against one. To use one scale, Regular bots work out the chance of beating each single opponent:

```
strength = p ^ (1 ÷ number of opponents)
```

In the example: √0.65 = **81%**.

This treats the opponents as independent of each other. That is not quite true, because they share the same board, but it is close enough to decide whether to bet.

## 8. How much to bet

```
total bet = my bet so far + call + share × (pot + call)
```

Half the pot in the example: 0 + 50 + 0.5 × (150 + 50) = **$150**.

Regular bots pick a share of 50%, 65% or 80% at random. The size never depends on their cards, so it gives nothing away. The result is rounded to $5, and a bet of more than 70% of the bot's chips becomes all-in. The "Half pot" and "Pot" buttons use the same formula.

Code: [potBet.ts](../src/game/potBet.ts)

## How the bots use it

### Regular

**Before the flop,** it compares the starting-hand rating with a limit. The limit is looser in later seats, and tighter when calling costs more.

**After the flop, when nobody has bet,** it usually bets if its strength is above a limit. Otherwise it checks, or sometimes bluffs.

**After the flop, facing a bet,** a very strong hand usually raises. For the rest it asks for a safety margin on top of the chance needed, because players who bet rarely hold random cards:

```
call if  p > chance needed + safety margin

safety margin = (0.04 + 0.08 × bet size + 0.06 × extra raises) × caution
bet size      = call ÷ (pot − call), counted as 1.5 at most
```

In the example the bet size is 50 ÷ 100 = 0.5, so the margin is 8 points before caution. A bot with normal caution needs 25% + 8% = 33%, and it has 65%, so it calls.

**Bluffs** are a random number compared with a bluff rate. The rate drops when there are more opponents, and rises when the hand can still improve. Bots do not calculate whether a bluff should work.

### Beginner

It makes mistakes on purpose:

- It uses the chance against **one** opponent, however many there are.
- Its estimate is shifted at random by up to 8 points either way.
- It never works out the chance needed. It calls when its hand feels good enough.

### What differs between bots

The formulas are the same for every bot of a level. The style only changes four numbers: how many hands it plays, how often it bets good hands, how often it bluffs, and its caution. They are in [profiles.ts](../src/bots/profiles.ts). The other limits are in [regular.ts](../src/bots/regular.ts) and [beginner.ts](../src/bots/beginner.ts).

## What the maths leaves out

- **What a bet says about someone's cards.** Opponents could hold anything, so the chance of winning is usually too high after a big bet. Regular bots add the safety margin for this, and learning mode shows a warning. Working out likely hands, called ranges, is planned for version 3.0.
- **Later bets.** The chance needed only looks at the price now, not at what you might win or lose in the next rounds.
- **Game theory.** The bots do not look for a perfect strategy that nobody can beat, known as a Nash equilibrium.

## How we compare bots

Every deal is replayed until each bot has had every seat with the same cards, which removes much of the luck.

```
result          = average profit per hand × 100
could be off by = 1.96 × √(variance ÷ number of deals) × 100
```

If the result is bigger than what it could be off by, the difference is very unlikely to be luck.

Code: [comparison.ts](../testing/comparison.ts)

## Try your own hand

```bash
fnm exec --using=24 npm run odds -- --cards Ks,Js --board Qs,Td,4s --opponents 2 --pot 150 --call 50
```

It prints the starting-hand rating, the chance of each hand, the chance of winning, the chance needed and the verdict.
