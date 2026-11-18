import test from "node:test";
import assert from "node:assert/strict";
import { Round } from "../src/ufo/model.ts";
import { BOX_HALF, deliveryLayout, deliveryPose, flightZoom, inverseEase, UFO_FLIGHT_ZOOM } from "../src/ufo/delivery-motion.ts";

import { clearOfScenery, exitPoint, flightPath, followPath, gridUfos, safeApproachFraction, sceneryObstacles } from "../src/ufo/ufo-space.ts";

test("lid closes before the arm reaches, grips, returns, and hands off", () => {
  const round = new Round(() => 0);
  const job = round.choose(0, 2)!;
  const stages = [job.answeredAt, job.closedAt, job.loadingAt, job.grabAt, job.liftAt, job.readyAt, job.pickup, job.handoffAt, job.launch, job.doneAt];
  assert.ok(stages.every((at, i) => i === 0 || at >= stages[i - 1]));
  assert.equal(round.openNext(job.liftAt), false, "grabbing alone does not open the next question");
  assert.equal(round.openNext(job.readyAt - 0.001), false, "finish returning home before opening the next order");
  assert.equal(round.time(job.readyAt), 2, "packing and carrying time are not answer time");
  assert.equal(round.nextAt, job.readyAt);
  assert.equal(round.openNext(job.readyAt), true, "the next question opens when the arm arrives home");
  assert.equal(round.time(job.readyAt), 2);
  assert.equal(round.time(job.readyAt + 1), 3, "solving time counts while the previous delivery continues");
  assert.equal(round.choose(0, round.nextAt), null, "a departing UFO cannot accept another order");
});

test("both robot grippers remain attached to the box until handoff and return home", () => {
  for (const dock of [0, 1]) {
    const round = new Round(() => 0);
    const job = { ...round.choose(0, 0)!, dock };
    for (const area of [{ x: 0, y: 0, width: 1280, height: 720 }, { x: 473, y: 0, width: 334, height: 720 }]) {
      const layout = deliveryLayout(area);
      const side = dock === 0 ? -1 : 1;
      for (let i = 0; i <= 100; i++) {
        const at = job.liftAt + (job.readyAt - job.liftAt) * i / 100;
        const pose = deliveryPose(job, at, layout);
        assert.ok(Math.abs(pose.box.x + side * BOX_HALF * pose.scale - pose.hand.x) < 0.00001);
        assert.ok(Math.abs(pose.box.y - pose.hand.y) < 0.00001);
        assert.ok(Math.hypot(pose.hand.x - layout.shoulders[dock].x, pose.hand.y - layout.shoulders[dock].y) < 290 * layout.armScale);
      }
      const returned = deliveryPose(job, job.readyAt, layout);
      assert.deepEqual(returned.hand, returned.rest);
      assert.equal(returned.grip, 1);
      assert.equal(deliveryPose(job, job.handoffAt, layout).grip, 0);
    }
  }
});

test("many fast answers preserve exclusive arm bookings and final delivery completion", () => {
  const round = new Round(() => 0);
  let clock = 0;
  for (let i = 0; i < 10; i++) {
    const job = round.choose(round.question!.answer, clock)!;
    const previous = round.jobs.slice(0, -1).filter(other => other.dock === job.dock).at(-1);
    if (previous) assert.ok(job.loadingAt >= previous.retractAt);
    clock = round.nextAt;
    if (i < 9) assert.equal(round.openNext(clock), true);
  }
  const end = Math.max(...round.jobs.map(job => job.doneAt));
  assert.equal(round.finished(end - 0.01), false);
  assert.equal(round.finished(end), true);
  assert.deepEqual(round.score(), { correct: 10, stars: 50, time: 0 });
});

test("responsive UFO grids keep touch areas separate and flight routes clear of scenery", () => {
  let flewOverWaitingUfo = false;
  for (const [width, height] of [[1280,720], [844,390], [667,375], [390,844], [360,800], [320,568], [768,1024]]) {
    const scale = Math.max(width / 1280, height / 720);
    const area = { x: (1280 - width / scale) / 2, y: (720 - height / scale) / 2, width: width / scale, height: height / scale };
    const layout = deliveryLayout(area);
    const obstacles = sceneryObstacles(area, layout);
    const sweptObstacles = sceneryObstacles(area, layout, true);
    {
      const homes = gridUfos(area, layout);
      const flightScale = layout.shipScale * UFO_FLIGHT_ZOOM;
      assert.equal(homes.length, 10);
      assert.equal(new Set(homes.map(p => p.x)).size, layout.portrait ? 3 : 5);
      assert.equal(new Set(homes.map(p => p.y)).size, layout.portrait ? 4 : 2);
      for (const [i, home] of homes.entries()) {
        assert.ok(clearOfScenery(home, 58 * layout.shipScale, sweptObstacles));
        assert.ok(home.x - 58 * layout.shipScale >= area.x);
        assert.ok(home.x + 58 * layout.shipScale <= area.x + area.width);
        const others = homes.filter((_, j) => j !== i);
        for (const other of others) assert.ok(Math.hypot(home.x - other.x, home.y - other.y) >= 116 * layout.shipScale);
        for (const dock of layout.docks) {
          const path = flightPath(home, dock, obstacles, [], flightScale, area);
          assert.ok(path, `UFO ${i} trapped at ${width}×${height}`);
          for (let frame = 0; frame <= 300; frame++) {
            const p = followPath(path, frame / 300);
            assert.ok(p.x - 49 * flightScale >= area.x - 0.001 && p.x + 49 * flightScale <= area.x + area.width + 0.001, "zoomed UFO stays on screen");
            assert.ok(clearOfScenery(p, 48.9 * flightScale, obstacles));
            if (others.some(other => Math.hypot(p.x - other.x, p.y - other.y) < 88 * layout.shipScale)) flewOverWaitingUfo = true;
          }
          const stop = safeApproachFraction(path, sweptObstacles, flightScale);
          const job = new Round(() => 0).choose(0, 0, Math.max(1.52, path.length / (460 * layout.unit)), 1.2, stop)!;
          assert.equal(job.flyAt, job.closedAt);
          const early = followPath(path, 0.2 / (job.pickup - job.flyAt));
          assert.ok(Math.hypot(early.x - home.x, early.y - home.y) > 0.1, "the UFO visibly leaves home while the robot reaches for the closed box");
          for (let frame = 0; frame <= 100; frame++) {
            const clock = job.flyAt + (job.readyAt - job.flyAt) * frame / 100;
            assert.ok(clearOfScenery(followPath(path, (clock - job.flyAt) / (job.pickup - job.flyAt)), 48.9 * flightScale, sweptObstacles), "the continuous flight stays out of the moving robot arms");
          }
        }
      }
      for (const [i, dock] of layout.docks.entries()) assert.ok(flightPath(dock, exitPoint(area, layout, i), obstacles, [], flightScale, area));
    }
  }
  assert.ok(flewOverWaitingUfo, "waiting UFOs must not block overhead flights");
});

test("flight zoom lifts gently, settles for pickup, and respects reduced motion", () => {
  const job = new Round(() => 0).choose(0, 0, 4)!;
  assert.equal(flightZoom(job, job.flyAt), 1);
  assert.ok(flightZoom(job, job.flyAt + 0.14) > 1);
  assert.equal(flightZoom(job, job.flyAt + 0.5), UFO_FLIGHT_ZOOM);
  assert.equal(flightZoom(job, job.pickup), 1);
  assert.equal(flightZoom(job, job.launch), 1);
  assert.equal(flightZoom(job, job.launch + 0.5), UFO_FLIGHT_ZOOM);
  for (let clock = 0; clock <= job.doneAt; clock += 0.01) {
    assert.equal(flightZoom(job, clock, true), 1);
    assert.ok(Math.abs(flightZoom(job, clock + 0.01) - flightZoom(job, clock)) < 0.012);
  }
});

test("every UFO takes off on box closure even while another delivery is flying", () => {
  const round = new Round(() => 0);
  const first = round.choose(0, 0, 4, 2)!;
  assert.ok(first.pickup >= first.flyAt + 4);
  assert.equal(round.nextAt, first.readyAt, "a long UFO route must not delay the next question past the arm return");
  assert.equal(round.openNext(round.nextAt), true);
  const next = round.choose(round.question!.answer, round.nextAt)!;
  assert.ok(next.answeredAt < first.pickup, "the child can answer while the first arm waits for pickup");
  assert.notEqual(next.dock, first.dock, "the other arm handles the next box");
  assert.equal(first.flyAt, first.closedAt);
  assert.equal(next.flyAt, next.closedAt);
  assert.ok(next.flyAt < first.doneAt, "the previous flight must not delay takeoff");
  assert.ok(next.pickup > next.readyAt);
});

test("Bézier flights curve naturally and pass through bends without stopping", () => {
  const direct = flightPath({ x: 0, y: 0 }, { x: 400, y: 0 }, [], [], 1)!;
  assert.deepEqual(followPath(direct, 0), { x: 0, y: 0 });
  assert.deepEqual(followPath(direct, 1), { x: 400, y: 0 });
  assert.ok(Math.abs(followPath(direct, 0.5).y) > 10, "a clear flight still follows a gentle arc");
  const path = flightPath({ x: 0, y: 0 }, { x: 500, y: 0 }, [{ left: 200, right: 300, top: -60, bottom: 60 }], [], 1)!;
  assert.ok(path.curves.length > 1);
  for (let i = 0; i < path.curves.length - 1; i++) {
    const a = path.curves[i], b = path.curves[i + 1];
    assert.deepEqual(a.end, b.start);
    const v = { x: a.end.x - a.c2.x, y: a.end.y - a.c2.y };
    const w = { x: b.c1.x - b.start.x, y: b.c1.y - b.start.y };
    assert.ok((v.x * w.x + v.y * w.y) / Math.hypot(v.x, v.y) / Math.hypot(w.x, w.y) > 0.9999, "joined curves have matching tangents");
    const join = path.samples.find(sample => sample.curve === i && sample.t === 1)!;
    const t = inverseEase(join.distance / path.length);
    const before = followPath(path, t - 0.001), at = followPath(path, t), after = followPath(path, t + 0.001);
    const speedBefore = Math.hypot(at.x - before.x, at.y - before.y);
    const speedAfter = Math.hypot(after.x - at.x, after.y - at.y);
    assert.ok(speedBefore > 0.1 && speedAfter > 0.1, "no braking to a stop at route corners");
    assert.ok(speedAfter / speedBefore > 0.95 && speedAfter / speedBefore < 1.05, "speed stays continuous through bends");
  }
});
