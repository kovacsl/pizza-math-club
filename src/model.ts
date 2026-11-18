export const SERVING = {
  toppingEnd: 0.3,
  closeStart: 0.36,
  closeEnd: 0.86,
  handoffStart: 0.92,
  handoffEnd: 1.42,
  duration: 1.8,
} as const;
export type Phase =
  | "menu"
  | "countdown"
  | "playing"
  | "feedback"
  | "transition"
  | "finished";
export type QuestionForm =
  | "add-right"
  | "add-left"
  | "subtract-right"
  | "subtract-left";
export interface Order {
  known: number;
  answer: number;
  form: QuestionForm;
  choices: number[];
}
export interface Receipt {
  order: Order;
  chosen: number;
  correct: boolean;
}
function shuffle<T>(items: T[], random: () => number): T[] {
  for (let i = items.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [items[i], items[j]] = [items[j], items[i]];
  }
  return items;
}
export function equation(order: Order, reveal = false): string {
  const missing = reveal ? String(order.answer) : "?";
  if (order.form === "subtract-right")
    return `10 − ${order.known} = ${missing}`;
  if (order.form === "subtract-left")
    return `10 − ${missing} = ${order.known}`;
  if (order.form === "add-left") return `${missing} + ${order.known} = 10`;
  return `${order.known} + ${missing} = 10`;
}
// Every nine orders use all nine missing values. Each new pass changes the
// equation form for every value, so all 36 questions appear before repeating.
export class OrderDeck {
  private bag: number[] = [];
  private cycle = -1;
  private recent: number[] = [];
  private random: () => number;
  constructor(random: () => number = Math.random) {
    this.random = random;
  }
  next(): Order {
    if (!this.bag.length) {
      this.bag = shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9], this.random);
      this.cycle++;
    }
    const index = this.bag.findIndex((n) => !this.recent.includes(n));
    const answer = this.bag.splice(Math.max(0, index), 1)[0];
    this.recent = [...this.recent, answer].slice(-3);
    const forms: QuestionForm[] = [
      "add-right",
      "subtract-right",
      "add-left",
      "subtract-left",
    ];
    const others = shuffle(
      [1, 2, 3, 4, 5, 6, 7, 8, 9].filter((n) => n !== answer),
      this.random,
    );
    return {
      known: 10 - answer,
      answer,
      form: forms[(answer + this.cycle) % forms.length],
      choices: shuffle([answer, ...others.slice(0, 2)], this.random),
    };
  }
}
export class RushGame {
  phase: Phase = "menu";
  remaining = 45;
  phaseTime = 0;
  paused = false;
  score = 0;
  streak = 0;
  bestStreak = 0;
  receipts: Receipt[] = [];
  order: Order;
  constructor(privateRandom: () => number = Math.random) {
    this.deck = new OrderDeck(privateRandom);
    this.order = { known: 3, answer: 7, form: "add-right", choices: [2, 7, 5] };
  }
  private deck: OrderDeck;
  get last() {
    return this.receipts.at(-1);
  }
  get active() {
    return this.phase !== "menu" && this.phase !== "finished";
  }
  start() {
    this.remaining = 45;
    this.score = 0;
    this.streak = 0;
    this.bestStreak = 0;
    this.receipts = [];
    this.paused = false;
    this.order = this.deck.next();
    this.setPhase("countdown");
  }
  private setPhase(phase: Phase) {
    this.phase = phase;
    this.phaseTime = 0;
  }
  answer(value: number) {
    if (
      this.paused ||
      this.phase !== "playing" ||
      this.remaining <= 0 ||
      !this.order.choices.includes(value)
    )
      return false;
    const correct = value === this.order.answer;
    this.receipts.push({ order: this.order, chosen: value, correct });
    if (correct) {
      this.score++;
      this.streak++;
      this.bestStreak = Math.max(this.streak, this.bestStreak);
    } else this.streak = 0;
    this.setPhase("feedback");
    return true;
  }
  advance(seconds: number) {
    if (
      this.paused ||
      !this.active ||
      !Number.isFinite(seconds) ||
      seconds <= 0
    )
      return;
    let dt = seconds;
    while (dt > 0.000001 && this.active) {
      const duration =
        this.phase === "countdown"
          ? 3
          : this.phase === "feedback"
            ? this.last?.correct
              ? SERVING.duration
              : 2.7
            : this.phase === "transition"
              ? 0.65
              : Infinity;
      const untilPhase = duration - this.phaseTime;
      const untilDeadline =
        this.phase === "countdown" || this.phase === "feedback"
          ? Infinity
          : this.remaining;
      const step = Math.min(dt, untilPhase, untilDeadline);
      this.phaseTime += step;
      if (this.phase !== "countdown")
        this.remaining = Math.max(0, this.remaining - step);
      dt -= step;
      if (
        this.remaining <= 0.000001 &&
        this.phase !== "feedback" &&
        this.phase !== "countdown"
      ) {
        this.remaining = 0;
        this.setPhase("finished");
      } else if (this.phaseTime >= duration - 0.000001) {
        if (this.phase === "countdown") this.setPhase("playing");
        else if (this.remaining <= 0.000001) {
          this.remaining = 0;
          this.setPhase("finished");
        } else if (this.phase === "feedback") this.setPhase("transition");
        else {
          this.order = this.deck.next();
          this.setPhase("playing");
        }
      }
    }
  }
}
