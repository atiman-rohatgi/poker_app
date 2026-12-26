import { rankBoard, rankDescription } from "@pokertools/evaluator";
import { expect, test } from "vitest";
import { checkPokerLibrary } from "./setupCheck";

test("the poker library deals two cards to the player", () => {
  expect(checkPokerLibrary()).toBe(true);
});

test("the hand evaluator recognises a full house", () => {
  expect(rankDescription(rankBoard("As Ah Ad Kh Kd"))).toBe("Full House");
});
