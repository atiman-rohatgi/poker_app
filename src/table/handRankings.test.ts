import { evaluate, getCardCode } from "@pokertools/evaluator";
import { expect, test } from "vitest";
import { HAND_RANKINGS } from "./handRankings.ts";

test("the examples run from the best hand to the worst", () => {
  // The library gives better hands lower scores.
  const scores = HAND_RANKINGS.map(({ example }) => evaluate(example.map(getCardCode)));
  expect(new Set(scores).size).toBe(10);
  expect(scores).toEqual([...scores].sort((a, b) => a - b));
});
