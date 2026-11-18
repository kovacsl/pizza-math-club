import { test } from "node:test";
import assert from "node:assert/strict";
import { RushGame, OrderDeck, equation, SERVING } from "../src/model.ts";
function playing() {
  const g = new RushGame();
  g.start();
  g.advance(3);
  return g;
}
test("all make-ten recipes use nonzero topping values and three unique choices", () => {
  const deck = new OrderDeck();
  for (let i = 0; i < 5000; i++) {
    const q = deck.next();
    assert.equal(q.known + q.answer, 10);
    assert.ok(q.known >= 1 && q.known <= 9);
    assert.equal(new Set(q.choices).size, 3);
    assert.ok(q.choices.includes(q.answer));
    assert.ok(q.choices.every((n) => n >= 1 && n <= 9));
    assert.ok(equation(q).includes("?"));
    assert.ok(!equation(q, true).includes("?"));
  }
});
test("all nine answers and 36 equation forms are dealt before repeating", () => {
  for (const random of [Math.random, () => 0, () => 0.999999]) {
    const deck = new OrderDeck(random);
    const orders = Array.from({ length: 72 }, () => deck.next());
    for (let i = 0; i < orders.length; i += 9)
      assert.equal(
        new Set(orders.slice(i, i + 9).map((q) => q.answer)).size,
        9,
      );
    for (let i = 0; i < orders.length; i += 36)
      assert.equal(
        new Set(orders.slice(i, i + 36).map((q) => equation(q))).size,
        36,
      );
    orders.forEach((q, i) =>
      assert.ok(
        !orders
          .slice(Math.max(0, i - 3), i)
          .some((previous) => previous.answer === q.answer),
      ),
    );
  }
});
test("all four formats hide the missing ingredient and reveal a valid equation", () => {
  const common = { known: 3, answer: 7, choices: [2, 7, 8] };
  assert.equal(equation({ ...common, form: "add-right" }), "3 + ? = 10");
  assert.equal(equation({ ...common, form: "add-left" }), "? + 3 = 10");
  assert.equal(
    equation({ ...common, form: "subtract-right" }),
    "10 − 3 = ?",
  );
  assert.equal(
    equation({ ...common, form: "subtract-left" }),
    "10 − ? = 3",
  );
  assert.equal(equation({ ...common, form: "add-right" }, true), "3 + 7 = 10");
  assert.equal(
    equation({ ...common, form: "subtract-right" }, true),
    "10 − 3 = 7",
  );
  assert.equal(
    equation({ ...common, form: "subtract-left" }, true), "10 − 7 = 3");
});
test("correct answer positions and distractors vary", () => {
  const deck = new OrderDeck();
  const orders = Array.from({ length: 90 }, () => deck.next());
  assert.equal(new Set(orders.map((q) => q.choices.indexOf(q.answer))).size, 3);
  assert.ok(new Set(orders.map((q) => q.choices.join(","))).size > 20);
});
test("countdown does not consume the 45 second round", () => {
  const g = new RushGame();
  g.start();
  g.advance(2.9);
  assert.equal(g.phase, "countdown");
  assert.equal(g.remaining, 45);
  g.advance(0.1);
  assert.equal(g.phase, "playing");
  g.advance(44.99);
  assert.equal(g.phase, "playing");
  g.advance(0.01);
  assert.equal(g.phase, "finished");
  assert.equal(g.remaining, 0);
});
test("pause freezes time and blocks answers", () => {
  const g = playing();
  g.paused = true;
  g.advance(500);
  assert.equal(g.remaining, 45);
  assert.equal(g.answer(g.order.answer), false);
  g.paused = false;
  g.advance(2);
  assert.equal(g.remaining, 43);
});
test("rapid taps can score only once per order", () => {
  const g = playing();
  assert.equal(g.answer(g.order.answer), true);
  assert.equal(g.answer(g.order.answer), false);
  assert.equal(g.score, 1);
  assert.equal(g.receipts.length, 1);
  g.advance(SERVING.duration + 0.65);
  assert.equal(g.phase, "playing");
});
test("incorrect answers earn no points and retain correction for 2.7 seconds", () => {
  const g = playing();
  g.answer(g.order.choices.find((n) => n !== g.order.answer)!);
  assert.equal(g.score, 0);
  g.advance(2.69);
  assert.equal(g.phase, "feedback");
  g.advance(0.01);
  assert.equal(g.phase, "transition");
  assert.equal(g.last?.correct, false);
});
test("deadline finishes already submitted feedback without accepting another order", () => {
  const g = playing();
  g.advance(44.9);
  g.answer(g.order.choices.find((n) => n !== g.order.answer)!);
  g.advance(0.2);
  assert.equal(g.remaining, 0);
  assert.equal(g.phase, "feedback");
  assert.equal(g.answer(g.order.answer), false);
  g.advance(2.5);
  assert.equal(g.phase, "finished");
  assert.equal(g.receipts.length, 1);
});
test("large elapsed time cannot extend the round or hang transitions", () => {
  const g = playing();
  g.answer(g.order.answer);
  g.advance(500);
  assert.equal(g.phase, "finished");
  assert.equal(g.remaining, 0);
});
test("replay clears scores, receipts and paused state", () => {
  const g = playing();
  g.answer(g.order.answer);
  g.advance(50);
  g.paused = true;
  g.start();
  assert.equal(g.phase, "countdown");
  assert.equal(g.remaining, 45);
  assert.equal(g.score, 0);
  assert.equal(g.receipts.length, 0);
  assert.equal(g.paused, false);
});

test("a final correct order finishes packing and handoff before results", () => {
  const g = playing();
  g.advance(44.9);
  g.answer(g.order.answer);
  g.advance(SERVING.handoffEnd - 0.01);
  assert.equal(g.remaining, 0);
  assert.equal(g.phase, "feedback");
  g.advance(SERVING.duration - SERVING.handoffEnd + 0.01);
  assert.equal(g.phase, "finished");
  assert.equal(g.score, 1);
});
