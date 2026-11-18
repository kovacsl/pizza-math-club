import type { Job } from "./model";

export type Point = { x: number; y: number };
export const BOX_HALF = 112;
export const progress = (clock: number, start: number, end: number) =>
  Math.max(0, Math.min(1, (clock - start) / Math.max(0.001, end - start)));
export const ease = (t: number) => t * t * t * (t * (t * 6 - 15) + 10);
export function inverseEase(value: number) {
  let low = 0, high = 1;
  for (let i = 0; i < 24; i++) {
    const mid = (low + high) / 2;
    if (ease(mid) < value) low = mid; else high = mid;
  }
  return (low + high) / 2;
}
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;

export function deliveryLayout(area: { x: number; y: number; width: number; height: number }) {
  const portrait = area.width < area.height;
  const unit = Math.min(1, area.height / 720);
  const center = area.x + area.width / 2;
  const boxScale = portrait ? Math.min(0.57, (area.width - 40) / 448) : 0.8 * unit;
  const box = { x: center + BOX_HALF * boxScale, y: area.y + (portrait ? 270 : 330 * unit) };
  const bounds = {
    left: center - 224 * boxScale - 8,
    right: center + 224 * boxScale + 8,
    top: box.y - BOX_HALF * boxScale - 8,
    bottom: box.y + BOX_HALF * boxScale + 8,
  };
  const shipScale = portrait ? Math.min(0.54, area.width / 700)
    : Math.min(unit, (area.y + area.height - 55 - bounds.bottom - 20) / (4 * 58));
  const dockOffset = portrait ? Math.min(145, area.width / 2 - 68) : 224 * boxScale + 90 * shipScale;
  const docks = [-1, 1].map(side => ({
    x: center + side * dockOffset,
    y: portrait ? bounds.bottom + 64 * shipScale : box.y - 25 * unit,
  }));
  const shoulders = [-1, 1].map(side => ({
    x: center + side * (portrait ? 90 : 160 * unit),
    y: area.y + (portrait ? 185 : 225 * unit),
  }));
  return { portrait, unit, box, boxScale, bounds, docks, shoulders, shipScale,
    armScale: portrait ? 0.6 : unit, carryScale: (portrait ? 0.32 * shipScale : 0.23 * unit) };
}

export const UFO_FLIGHT_ZOOM = 1.16;

/** Lift into the foreground, then settle back to normal size at pickup. */
export function flightZoom(job: Job, clock: number, reducedMotion = false) {
  if (reducedMotion) return 1;
  const takeoff = ease(progress(clock, job.flyAt, job.flyAt + 0.28));
  const landing = 1 - ease(progress(clock, Math.max(job.flyAt + 0.28, job.pickup - 0.4), job.pickup));
  const departing = ease(progress(clock, job.launch, job.launch + 0.28));
  return 1 + (UFO_FLIGHT_ZOOM - 1) * Math.max(takeoff * landing, departing);
}

export function restHand(layout: ReturnType<typeof deliveryLayout>, dock: number): Point {
  const side = dock === 0 ? -1 : 1;
  return { x: layout.docks[dock].x + side * BOX_HALF * layout.carryScale, y: layout.docks[dock].y - (layout.portrait ? 90 : 84) * layout.shipScale };
}

export function armElbow(shoulder: Point, hand: Point, side: number, scale: number): Point {
  const dx = hand.x - shoulder.x, dy = hand.y - shoulder.y;
  const length = 145 * scale;
  const distance = Math.min(length * 1.999, Math.max(0.1, Math.hypot(dx, dy)));
  const angle = Math.atan2(dy, dx) - side * Math.acos(distance / (length * 2));
  return { x: shoulder.x + Math.cos(angle) * length, y: shoulder.y + Math.sin(angle) * length };
}

/** Pure timeline shared by the box and the arm, so the grip cannot drift. */
export function deliveryPose(job: Job, clock: number, layout: ReturnType<typeof deliveryLayout>) {
  const side = job.dock === 0 ? -1 : 1;
  const carry = ease(progress(clock, job.liftAt, job.readyAt));
  const reach = ease(progress(clock, job.loadingAt, job.grabAt));
  const grip = ease(progress(clock, job.grabAt, job.liftAt));
  const handoff = ease(progress(clock, job.pickup, job.handoffAt));
  const scale = mix(layout.boxScale, layout.carryScale, carry);
  const rest = restHand(layout, job.dock);
  const grab = { x: layout.box.x + side * BOX_HALF * layout.boxScale, y: layout.box.y };
  const turn = carry > 0 ? 1 - carry : reach;
  // An arcing wrist path and two rotating links produce a turn, not a sliding arm.
  const hand = { x: mix(rest.x, grab.x, turn), y: mix(rest.y, grab.y, turn) - 22 * layout.unit * Math.sin(Math.PI * turn) };
  const box = clock < job.liftAt ? layout.box : { x: hand.x - side * BOX_HALF * scale, y: hand.y };
  return { hand, rest, scale, box, grip: grip * (1 - handoff), handoff, carry };
}
