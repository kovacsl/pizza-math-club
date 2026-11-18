import { inverseEase } from "./delivery-motion.ts";

export const ORDER_SWAP = 0.72;
const REACH = 0.48,
  GRIP = 0.18,
  CARRY = 0.72,
  HANDOFF = 0.38,
  DOUBLE_TAKE = 0.38,
  RETRACT = 0.25,
  FLIGHT_OUT = 1.2;
export interface Question {
  prompt: string;
  solution: string;
  answer: number;
}
export interface Job {
  number: number;
  question: Question;
  correct: boolean;
  stars: number;
  seconds: number;
  dock: number;
  answeredAt: number;
  closedAt: number;
  loadingAt: number;
  grabAt: number;
  liftAt: number;
  readyAt: number;
  flyAt: number;
  pickup: number;
  handoffAt: number;
  launch: number;
  retractAt: number;
  doneAt: number;
}
export interface Score {
  correct: number;
  stars: number;
  time: number;
}
export class Round {
  waiting = Array.from({ length: 10 }, (_, number) => number);
  jobs: Job[] = [];
  freeAt = [0, 0];
  nextAt = 0;
  question: Question | null;
  shownAt = 0;
  totalTime = 0;
  private random: () => number;
  constructor(random: () => number = Math.random) {
    this.random = random;
    this.question = this.makeQuestion();
  }
  makeQuestion(): Question {
    const answer =
      this.waiting[Math.floor(this.random() * this.waiting.length)];
    const given = 10 - answer;
    const forms = [
      [`${given} + ? = 10`, `${given} + ${answer} = 10`],
      [`10 − ? = ${given}`, `10 − ${answer} = ${given}`],
      [`? + ${given} = 10`, `${answer} + ${given} = 10`],
      [`10 − ${given} = ?`, `10 − ${given} = ${answer}`],
    ];
    const [prompt, solution] = forms[this.jobs.length % forms.length];
    return { prompt, solution, answer };
  }
  openNext(clock: number) {
    if (this.question || !this.waiting.length || clock < this.nextAt)
      return false;
    this.question = this.makeQuestion();
    this.shownAt = clock;
    return true;
  }
  choose(number: number, clock: number, flightDuration = 1.52, exitDuration = FLIGHT_OUT, safeApproach = 1): Job | null {
    const index = this.waiting.indexOf(number);
    if (!this.question || index < 0) return null;
    const question = this.question,
      correct = number === question.answer;
    const seconds = Math.max(0, clock - this.shownAt),
      dock = this.freeAt[0] <= this.freeAt[1] ? 0 : 1;
    const closedAt = clock + ORDER_SWAP;
    const loadingAt = Math.max(closedAt, this.freeAt[dock]),
      grabAt = loadingAt + REACH,
      liftAt = grabAt + GRIP,
      readyAt = liftAt + CARRY;
    const flyAt = closedAt;
    // One uninterrupted eased flight. Stretch its duration when necessary so
    // it reaches the arm's swept area only after the arm is home.
    const clearArmDuration = (readyAt - flyAt) / inverseEase(Math.max(0.001, safeApproach));
    const pickup = Math.max(readyAt + 0.14, flyAt + flightDuration, flyAt + clearArmDuration),
      handoffAt = pickup + HANDOFF;
    const launch = handoffAt + 0.42 + (correct ? 0 : DOUBLE_TAKE);
    const job: Job = {
      number,
      question,
      correct,
      stars: correct ? 5 : 1,
      seconds,
      dock,
      answeredAt: clock,
      closedAt,
      loadingAt,
      grabAt,
      liftAt,
      readyAt,
      flyAt,
      pickup,
      handoffAt,
      launch,
      retractAt: handoffAt + RETRACT,
      doneAt: launch + exitDuration,
    };
    this.freeAt[dock] = Math.max(job.retractAt, launch);
    this.waiting.splice(index, 1);
    this.jobs.push(job);
    this.totalTime += seconds;
    this.question = null;
    // Open the next order once the arm is home with the box, without
    // waiting for UFO pickup. Packing and carrying are not answer time.
    this.nextAt = readyAt;
    return job;
  }
  time(clock: number) {
    return (
      this.totalTime + (this.question ? Math.max(0, clock - this.shownAt) : 0)
    );
  }
  finished(clock: number) {
    return (
      this.jobs.length === 10 && this.jobs.every((job) => clock >= job.doneAt)
    );
  }
  score(): Score {
    return {
      correct: this.jobs.filter((job) => job.correct).length,
      stars: this.jobs.reduce((sum, job) => sum + job.stars, 0),
      time: this.totalTime,
    };
  }
}
export function isBetter(score: Score, best: Score | null) {
  return (
    !best ||
    score.stars > best.stars ||
    (score.stars === best.stars && score.time < best.time)
  );
}
export function timeLabel(seconds: number) {
  const ticks = Math.floor(seconds * 10 + 1e-7);
  return `${String(Math.floor(ticks / 600)).padStart(2, "0")}:${String(Math.floor(ticks / 10) % 60).padStart(2, "0")}.${ticks % 10}`;
}
