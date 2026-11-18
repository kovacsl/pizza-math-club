import test from "node:test";
import assert from "node:assert/strict";
import { Round, isBetter, timeLabel } from "../src/ufo/model.ts";

test("ten completed orders preserve answers, scoring, timing, and available UFOs", () => {
  const round = new Round(() => 0);
  let clock = 0;
  for (let i = 0; i < 10; i++) {
    assert.ok(round.question);
    const answer = round.question.answer;
    const job = round.choose(answer, clock + 1);
    assert.ok(job?.correct);
    assert.equal(job.stars, 5);
    assert.equal(round.choose(answer, clock + 1), null);
    clock = round.nextAt;
    if (i < 9) assert.equal(round.openNext(clock), true);
  }
  assert.equal(round.waiting.length, 0);
  assert.equal(round.finished(clock), false);
  assert.equal(round.finished(clock + 10), true);
  assert.deepEqual(round.score(), { correct: 10, stars: 50, time: 10 });
});
test("mix-ups are tracked and records favor stars then answer time", () => {
  const round = new Round(() => 0);
  const job = round.choose(1, 3);
  assert.equal(job?.correct, false);
  assert.equal(job?.stars, 1);
  assert.equal(round.waiting.includes(1), false);
  assert.equal(
    isBetter(
      { correct: 9, stars: 46, time: 20 },
      { correct: 8, stars: 42, time: 10 },
    ),
    true,
  );
  assert.equal(
    isBetter(
      { correct: 9, stars: 46, time: 20 },
      { correct: 9, stars: 46, time: 19 },
    ),
    false,
  );
  assert.equal(timeLabel(61.8), "01:01.8");
});
