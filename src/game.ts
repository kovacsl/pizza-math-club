const FORMS = ['add-left', 'add-right', 'subtract-left', 'subtract-right'] as const;
type Form = typeof FORMS[number];
type Question = { form: Form; n: number; answer: number; display: string };

export type KitchenOrder = {
  question: Question;
  startedAt: number;
  duration: number;
  readyAt?: number;
  choices?: (number | null)[];
};
export type Job = {
  houseId: number;
  value: number;
  question: Question;
  correct: boolean;
  stars: number;
  deliverySeconds?: number;
  speedPoints?: number;
};
type House = {
  id: number;
  state: 'empty' | 'outbound' | 'reaction';
  job?: Job;
  reactionUntil: number;
};
export type Rider = {
  id: number;
  state: 'ready' | 'loading' | 'outbound' | 'handoff' | 'returning';
  job?: Job;
  stageStart: number;
  stageEnd: number;
};
export type GameEvent = { type: 'departure' | 'arrival'; job: Job };

const FIRST_PREP = 2.9;
const NEXT_PREP = 1.85;
const LOAD_TIME = 0.8;
const OUT_TIME = 4;
const HANDOFF_TIME = 0.85;
const BACK_TIME = 3.5;
const REACTION_TIME = 2.8;

function makeQuestion(form: Form, n: number): Question {
  const display = {
    'add-left': `${n} + ? = 10`,
    'add-right': `? + ${n} = 10`,
    'subtract-left': `10 − ? = ${n}`,
    'subtract-right': `10 − ${n} = ?`,
  };
  return { form, n, answer: 10 - n, display: display[form] };
}

export class NeighborhoodGame {
  clock = 0;
  elapsed = 0;
  phase: 'playing' | 'finishing' | 'finished' = 'playing';
  delivered = 0;
  correct = 0;
  stars = 0;
  issued = 0;
  kitchen?: KitchenOrder;
  readonly results: Job[] = [];
  readonly houses: House[] = Array.from({ length: 3 }, (_, id) => ({ id, state: 'empty', reactionUntil: 0 }));
  readonly riders: Rider[] = Array.from({ length: 3 }, (_, id) => ({ id, state: 'ready', stageStart: 0, stageEnd: 0 }));

  constructor(readonly goal: number, private readonly reducedMotion: boolean, private readonly rng = Math.random) {
    this.updateKitchen();
  }

  readyCount(): number {
    return this.riders.filter(rider => rider.state === 'ready').length;
  }

  dispatch(houseId: number): Job | undefined {
    const order = this.kitchen;
    const house = this.houses[houseId];
    const value = order?.choices?.[houseId];
    const rider = this.riders.find(candidate => candidate.state === 'ready');
    if (this.phase !== 'playing' || !order || !house || house.state !== 'empty' || value == null || !rider) return;

    const correct = value === order.question.answer;
    const job: Job = { houseId, value, question: order.question, correct, stars: correct ? 5 : 1 };
    house.state = 'outbound';
    house.job = job;
    rider.job = job;
    this.setRiderStage(rider, 'loading', this.reducedMotion ? 0.2 : LOAD_TIME);
    // Count thinking and delivery time from when the question becomes visible.
    job.deliverySeconds = Math.ceil(rider.stageEnd + OUT_TIME - order.readyAt! - 1e-9);
    this.kitchen = undefined;
    this.issued++;
    return job;
  }

  private updateKitchen(): void {
    if (this.phase !== 'playing' || this.issued >= this.goal) return;
    if (!this.kitchen) {
      if (!this.readyCount() || this.riders.some(rider => rider.state === 'loading')) return;
      const form = FORMS[this.issued % FORMS.length];
      this.kitchen = {
        question: makeQuestion(form, 1 + Math.floor(this.rng() * 9)),
        startedAt: this.clock,
        duration: this.reducedMotion ? 0.55 : this.issued === 0 ? FIRST_PREP : NEXT_PREP,
      };
    }

    const order = this.kitchen;
    if (order.choices || this.clock < order.startedAt + order.duration) return;
    const available = this.houses.filter(house => house.state === 'empty');
    if (available.length < 2) return;

    // Lock the choices for this pizza as soon as the lid reveals the question.
    const numbers = Array.from({ length: 9 }, (_, index) => index + 1);
    numbers.splice(order.question.answer - 1, 1);
    const choices = [order.question.answer];
    while (choices.length < available.length) {
      choices.push(numbers.splice(Math.floor(this.rng() * numbers.length), 1)[0]);
    }
    order.choices = this.houses.map(house => house.state === 'empty'
      ? choices.splice(Math.floor(this.rng() * choices.length), 1)[0]
      : null);
    order.readyAt = this.clock;
  }

  private setRiderStage(rider: Rider, state: Rider['state'], duration: number): void {
    rider.state = state;
    rider.stageStart = this.clock;
    rider.stageEnd = this.clock + duration;
  }

  private advanceRider(rider: Rider, events: GameEvent[]): void {
    const job = rider.job!;
    switch (rider.state) {
      case 'loading':
        this.setRiderStage(rider, 'outbound', OUT_TIME);
        events.push({ type: 'departure', job });
        break;
      case 'outbound': {
        const house = this.houses[job.houseId];
        job.speedPoints = job.correct ? Math.max(0, Math.min(9, 18 - job.deliverySeconds!)) : 0;
        this.setRiderStage(rider, 'handoff', HANDOFF_TIME);
        house.state = 'reaction';
        house.reactionUntil = this.clock + REACTION_TIME;
        this.delivered++;
        if (job.correct) this.correct++;
        this.stars += job.stars;
        this.results.push(job);
        events.push({ type: 'arrival', job });
        if (this.delivered === this.goal) this.phase = 'finishing';
        break;
      }
      case 'handoff':
        this.setRiderStage(rider, 'returning', BACK_TIME);
        break;
      case 'returning':
        rider.state = 'ready';
        delete rider.job;
        break;
    }
  }

  advance(dt: number): GameEvent[] {
    if (this.phase === 'finished' || !Number.isFinite(dt) || dt <= 0) return [];
    const events: GameEvent[] = [];
    const target = this.clock + dt;
    while (this.clock < target) {
      const active = this.riders.filter(rider => rider.state !== 'ready');
      const reacting = this.houses.filter(house => house.state === 'reaction');
      const order = this.kitchen;
      const prepEnd = order ? order.startedAt + order.duration : 0;
      this.clock = Math.min(target, prepEnd > this.clock ? prepEnd : Infinity,
        ...active.map(rider => rider.stageEnd), ...reacting.map(house => house.reactionUntil));
      if (this.phase === 'playing') this.elapsed = this.clock;
      for (const rider of active) {
        if (rider.stageEnd <= this.clock) this.advanceRider(rider, events);
      }
      for (const house of reacting) {
        if (house.reactionUntil > this.clock) continue;
        house.state = 'empty';
        delete house.job;
      }
      this.updateKitchen();
      if (this.phase === 'finishing' && this.readyCount() === this.riders.length) {
        this.phase = 'finished';
        break;
      }
    }
    return events;
  }

  score() {
    const base = this.stars * 10;
    const speed = this.results.reduce((points, job) => points + (job.speedPoints ?? 0), 0);
    return { stars: this.stars, base, speed, total: base + speed };
  }
}
