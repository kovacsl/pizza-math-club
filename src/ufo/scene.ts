import {
  Application,
  Assets,
  Container,
  Graphics,
  Rectangle,
  Sprite,
  Text,
  Texture,
} from "pixi.js";
import type { Job } from "./model";

type Point = { x: number; y: number; tilt: number };
type Ship = {
  button: HTMLButtonElement;
  art: Container;
  confused: Graphics;
  mood: Text;
  parcel: Graphics;
  trail: Graphics;
  rating: Text;
  number: number;
  x: number;
  y: number;
  phase: number;
  speed: number;
  origin: Point;
  job: Job | null;
  rated: boolean;
};
type Dock = { root: Container; arm: Container; side: number };
const PAD = [
  [0.15, 0.55],
  [0.47, 0.525],
  [0.78, 0.55],
  [0.85, 0.68],
  [0.56, 0.65],
  [0.28, 0.675],
  [0.13, 0.82],
  [0.43, 0.785],
  [0.77, 0.81],
  [0.59, 0.88],
];
const X = [17, 197, 376, 555, 734];
const SHIP_SHAPE =
  "M18 104C9 61 32 11 91 8C148 8 173 59 164 104C186 116 188 138 166 152Q154 160 137 162C129 183 110 185 91 185C70 185 52 179 46 163Q18 160 5 143C-5 129 1 113 18 104Z";
const STATION_SHAPE =
  "M378 279Q400 232 470 233Q532 232 559 279Q649 283 695 324Q719 347 711 376Q763 426 785 499Q825 510 843 535Q861 563 829 587Q809 600 788 606Q766 632 720 625Q471 630 226 625Q184 634 155 607Q117 597 95 574Q76 552 100 526Q123 507 155 500Q179 423 228 376Q219 349 243 324Q291 283 378 279Z M44 411 89 350Q98 337 114 337L196 341Q217 343 212 363L180 426Q170 448 150 444Q154 455 175 460L172 481Q128 478 124 442L60 434Q42 432 44 411Z M728 367Q719 345 741 341L826 337Q842 336 853 350L895 410Q906 433 879 436L816 443Q813 477 770 482L765 460Q785 458 789 444Q769 445 761 427Z";
const clamp = (t: number) => Math.max(0, Math.min(1, t));
const ease = (t: number) => {
  t = clamp(t);
  return t * t * (3 - 2 * t);
};
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const svgMask = (d: string) =>
  new Graphics().svg(
    `<svg xmlns="http://www.w3.org/2000/svg"><path d="${d}" fill="white"/></svg>`,
  );
const FACE_DATA = [
  { mouth: [113, 96, 15, 10, 0xb8ed05], raised: "M70 48l11-3m59 1 11 4" },
  { mouth: [292, 93, 11, 9, 0xfaf9fa], eyes: [[275, 79, 0xfbaa13], [309, 79, 0xffb31a]] },
  { mouth: [470, 75, 11, 6, 0xd37afb], eyes: [[452, 65, 0xd881fc], [488, 65, 0xd57afb]] },
  { mouth: [649, 95, 13, 11, 0xfa97a5], eyes: [[631, 82, 0xfb9da9], [668, 82, 0xfc96a3]] },
  { mouth: [829, 95, 14, 11, 0x57dff3], eyes: [[811, 81, 0x5be5fa], [847, 82, 0x56e0f8]] },
  { mouth: [119, 295, 13, 11, 0xfae205], eyes: [[99, 281, 0xfce506], [137, 280, 0xfce604]] },
  { mouth: [293, 292, 11, 7, 0x3b3271], eyes: [[278, 284, 0x3b3271], [307, 284, 0x3b3271]], robot: true },
  { mouth: [470, 297, 14, 10, 0xbbf706], eyes: [[451, 282, 0xbff607], [489, 282, 0xbff607]] },
  { mouth: [650, 292, 13, 12, 0xfcfbfc], eyes: [[633, 279, 0xf9a617], [669, 280, 0xfcfbfc]] },
  { mouth: [830, 300, 15, 11, 0xf9a010], raised: "M819 250q13-7 25 1" },
] as const;
function puzzledFace(number: number) {
  const face = FACE_DATA[number];
  const sourceX = X[number % 5], sourceY = number < 5 ? 1213 : 1419;
  const [x, y, rx, ry, color] = face.mouth;
  const offsetX = -sourceX, offsetY = 1210 - sourceY;
  const ink = "robot" in face && face.robot ? 0x70fbff : 0x31152b;
  const art = new Graphics();
  art.roundRect(offsetX + x - rx, offsetY + y - ry, rx * 2, ry * 2, 4.5).fill(color);
  for (const [eyeX, eyeY, tint] of "eyes" in face && face.eyes ? face.eyes : []) {
    art.ellipse(offsetX + eyeX, offsetY + eyeY, 9, 7.5).fill(tint);
    art.ellipse(offsetX + eyeX, offsetY + eyeY - 1, 6.5, 6).fill(0xfff9ed).stroke({ color: ink, width: 2.5 });
    art.circle(offsetX + eyeX - 1, offsetY + eyeY - 1, 2.65).fill("robot" in face && face.robot ? 0x303365 : ink);
    art.moveTo(offsetX + eyeX - 6, offsetY + eyeY - 8).lineTo(offsetX + eyeX + 5, offsetY + eyeY - 12).stroke({ color: ink, width: 3, cap: "round" });
  }
  if ("raised" in face && face.raised) {
    art.svg(`<svg xmlns="http://www.w3.org/2000/svg"><path d="${face.raised}" transform="translate(${offsetX} ${offsetY})" fill="none" stroke="#31152b" stroke-width="3.5" stroke-linecap="round"/></svg>`);
  }
  const mouthWidth = rx * 0.7;
  art.moveTo(offsetX + x - mouthWidth, offsetY + y + 2).quadraticCurveTo(offsetX + x - mouthWidth / 2, offsetY + y - 4, offsetX + x, offsetY + y).quadraticCurveTo(offsetX + x + mouthWidth / 2, offsetY + y - 2, offsetX + x + mouthWidth, offsetY + y).stroke({ color: ink, width: 3.6, cap: "round" });
  return art;
}
export class UfoScene {
  app = new Application();
  ships: Ship[] = [];
  private space = new Container();
  private station = new Container();
  private stars = new Graphics();
  private docks: Dock[] = [];
  private accents: { x: number; y: number; size: number; phase: number }[] = [];
  private atlas!: Texture;
  private width = 1;
  private height = 1;
  private shipSize = 1;
  private reduced = matchMedia("(prefers-reduced-motion: reduce)");
  constructor(
    private sky: HTMLElement,
    private host: HTMLElement,
    private hitLayer: HTMLElement,
    private select: (n: number) => void,
  ) {}
  async init() {
    await this.app.init({
      width: 530,
      height: 650,
      backgroundAlpha: 0,
      antialias: true,
      resolution: Math.min(devicePixelRatio, 2),
    });
    this.host.append(this.app.canvas);
    this.app.canvas.setAttribute("aria-hidden", "true");
    this.app.stage.addChild(this.space);
    this.atlas = await Assets.load<Texture>(
      `${import.meta.env.BASE_URL}assets/ufo/pilots.png`,
    );
    for (let i = 0; i < 55; i++)
      this.accents.push({
        x: Math.random(),
        y: Math.random(),
        size: i < 7 ? 3.5 : 1 + Math.random() * 1.5,
        phase: Math.random() * 6,
      });
    this.space.addChild(this.stars);
    const art = new Sprite(this.atlas),
      mask = svgMask(STATION_SHAPE);
    this.station.addChild(art, mask);
    art.mask = mask;
    this.space.addChild(this.station);
    this.docks = [-1, 1].map((side) => this.createDock(side));
    this.space.addChild(...this.docks.map((dock) => dock.root));
    new ResizeObserver(() => this.resize()).observe(this.sky);
    this.resize();
  }
  reset() {
    for (const s of this.ships) {
      s.button.remove();
      s.art.destroy({ children: true });
      s.confused.destroy();
      s.mood.destroy();
      s.parcel.destroy();
      s.trail.destroy();
      s.rating.destroy();
    }
    const pads = PAD.map(([x, y]) => ({
      x: x + (Math.random() - 0.5) * 0.026,
      y: y + (Math.random() - 0.5) * 0.026,
    }));
    for (let i = pads.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [pads[i], pads[j]] = [pads[j], pads[i]];
    }
    this.ships = pads.map(({ x, y }, number) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "ufo-hit";
      button.setAttribute("aria-label", `UFO ${number}`);
      button.addEventListener("click", () => this.select(number));
      this.hitLayer.append(button);
      const container = new Container();
      const texture = new Texture({
        source: this.atlas.source,
        frame: new Rectangle(X[number % 5], number < 5 ? 1213 : 1419, 190, 190),
      });
      const sprite = new Sprite(texture),
        mask = svgMask(SHIP_SHAPE);
      const confused = puzzledFace(number);
      container.addChild(sprite, confused, mask);
      sprite.mask = mask;
      confused.mask = mask;
      container.pivot.set(95, 95);
      const trail = new Graphics(),
        parcel = new Graphics();
      parcel
        .roundRect(-15, -10, 30, 17, 3)
        .fill(0xe95b36)
        .stroke({ color: 0x572308, width: 2.5 })
        .poly([-15, -5, -11, -10, 11, -10, 15, -5])
        .fill(0xffd188)
        .stroke({ color: 0x572308, width: 2 })
        .moveTo(-11, 1)
        .lineTo(11, 1)
        .stroke({ color: 0xffedab, width: 2 });
      const rating = new Text({
        text: "",
        style: {
          fontFamily: "Trebuchet MS",
          fontWeight: "bold",
          fontSize: 18,
          fill: 0xffe469,
          stroke: { color: 0x54230f, width: 3 },
        },
      });
      rating.anchor.set(0.5, 1);
      const mood = new Text({
        text: "?",
        style: {
          fontFamily: "Trebuchet MS",
          fontWeight: "bold",
          fontSize: 18,
          fill: 0x6d3a8c,
          stroke: { color: 0x51235f, width: 2 },
        },
      });
      mood.anchor.set(0.5);
      this.space.addChild(trail, container, parcel, rating, mood);
      return {
        button,
        art: container,
        confused,
        mood,
        parcel,
        trail,
        rating,
        number,
        x,
        y,
        phase: Math.random() * Math.PI * 2,
        speed: 0.96 + Math.random() * 0.56,
        origin: { x, y, tilt: 0 },
        job: null,
        rated: false,
      };
    });
    this.resize();
  }
  private resize() {
    const { width, height } = this.sky.getBoundingClientRect();
    if (!width || !height) return;
    this.width = width;
    this.height = height;
    this.app.renderer.resize(width, height);
    this.shipSize = Math.min(width * 0.19, height * 0.12, 94);
    const s = Math.min((width * 0.85) / 860, (height * 0.3) / 405);
    this.station.scale.set(s);
    this.station.position.set(width * 0.5 - 470 * s, height * 0.01 - 230 * s);
    const dockScale = Math.min(width * 0.0017, height * 0.00225, 1.15);
    for (const dock of this.docks) {
      dock.root.scale.set(dock.side * dockScale, dockScale);
      dock.root.position.set(
        dock.side < 0 ? width * 0.18 : width * 0.82,
        height * 0.34,
      );
    }
    for (const ship of this.ships) {
      ship.button.style.width = `${this.shipSize}px`;
      ship.button.style.height = `${this.shipSize}px`;
    }
  }
  input(enabled: boolean) {
    for (const s of this.ships) s.button.disabled = !enabled || !!s.job;
  }
  reserve(job: Job, clock: number) {
    const ship = this.ships[job.number];
    ship.job = job;
    ship.origin = this.waiting(ship, clock);
    ship.button.setAttribute(
      "aria-label",
      `UFO ${job.number}, ${job.correct ? "correct" : "mix-up"}`,
    );
  }
  private waiting(s: Ship, clock: number): Point {
    if (this.reduced.matches) return { x: s.x, y: s.y, tilt: 0 };
    const p = clock * s.speed + s.phase;
    return {
      x: s.x + Math.sin(p * 0.8) * 0.022,
      y: s.y + Math.cos(p * 1.28) * 0.016,
      tilt: 3.8 * Math.sin(p * 1.11),
    };
  }
  private createDock(side: number): Dock {
    const root = new Container();
    const arm = new Container();
    const base = new Graphics().svg(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 75">
        <ellipse cx="18" cy="26" rx="16" ry="8" fill="#b1afd2" stroke="#48221b" stroke-width="4"/>
      </svg>`);
    const armArt = new Graphics().svg(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 75">
        <g stroke="#48221b" stroke-width="4" stroke-linejoin="round">
          <path d="m18 20 35-15 9 14-31 21z" fill="#d9e9f5"/>
          <path d="m59 15 21 23-10 12-28-23z" fill="#b6d7ed"/>
          <circle cx="22" cy="23" r="11" fill="#ffd05b"/><circle cx="55" cy="14" r="9" fill="#ffd05b"/><circle cx="75" cy="44" r="9" fill="#ffd05b"/>
          <path d="M73 49 56 59 56 70 65 70 65 64 75 57 85 64 85 70 94 70 94 59 79 49Z" fill="#ffd05b"/>
        </g>
      </svg>`);
    arm.addChild(armArt);
    arm.pivot.set(22, 23);
    arm.position.set(22, 23);
    root.pivot.set(75, 44);
    root.addChild(base, arm);
    return { root, arm, side };
  }
  render(clock: number) {
    const { width: w, height: h, shipSize: z } = this;
    this.stars.clear();
    for (const star of this.accents) {
      const alpha = this.reduced.matches
        ? 0.65
        : 0.45 + 0.3 * (0.5 + 0.5 * Math.sin(clock * 1.4 + star.phase));
      this.stars
        .circle(star.x * w, star.y * h, star.size)
        .fill({ color: 0xfff5d8, alpha });
    }
    for (const dock of this.docks) {
      const job = this.ships.map((ship) => ship.job).find((candidate) =>
        candidate && candidate.dock === (dock.side < 0 ? 0 : 1) &&
        clock >= candidate.loadingAt && clock < candidate.retractAt,
      );
      let angle = -23;
      if (job) {
        if (clock < job.readyAt) angle = lerp(-23, 0, ease((clock - job.loadingAt) / (job.readyAt - job.loadingAt)));
        else if (clock < job.pickup) angle = 0;
        else if (clock < job.handoffAt) angle = lerp(0, 14, ease((clock - job.pickup) / (job.handoffAt - job.pickup)));
        else angle = lerp(14, -23, ease((clock - job.handoffAt) / (job.retractAt - job.handoffAt)));
      }
      dock.arm.rotation = this.reduced.matches ? (-23 * Math.PI) / 180 : (angle * Math.PI) / 180;
    }
    for (const s of this.ships) {
      let { x, y, tilt } = this.waiting(s, clock),
        scale = 1;
      const job = s.job;
      s.art.visible = !job || clock < job.doneAt;
      s.button.hidden = !s.art.visible;
      s.parcel.visible = false;
      s.trail.clear();
      s.rating.visible = false;
      s.confused.visible = false;
      s.mood.visible = false;
      if (job) {
        const dockX = job.dock === 0 ? 0.16 : 0.84;
        if (clock < job.flyAt) ({ x, y, tilt } = s.origin);
        else if (clock < job.pickup) {
          const t = ease((clock - job.flyAt) / (job.pickup - job.flyAt));
          x = lerp(s.origin.x, dockX, t);
          y = lerp(s.origin.y, 0.406, t) - Math.sin(Math.PI * t) * 0.042;
          tilt =
            lerp(s.origin.tilt, 0, t) +
            (dockX > s.origin.x ? 1 : -1) * 12 * Math.sin(Math.PI * t);
        } else if (clock < job.launch) {
          x = dockX;
          y = 0.406;
          tilt = job.correct ? 0 : 10 * Math.sin((clock - job.pickup) * 20);
          s.confused.visible = !job.correct;
          s.mood.visible = !job.correct;
          s.mood.position.set(x * w, y * h - z * 0.8);
          s.mood.scale.set(z / 90);
        } else {
          const t = clamp((clock - job.launch) / (job.doneAt - job.launch));
          const dir = job.dock === 0 ? -1 : 1;
          x = dockX + dir * 0.35 * t ** 2.7;
          y = 0.406 - 0.24 * t * t;
          tilt = dir * 27 * Math.sin(Math.PI * t * 0.8);
          scale = 1 - 0.27 * t * t;
          if (!this.reduced.matches) {
            s.trail
              .moveTo(x * w, y * h + z * 0.25)
              .quadraticCurveTo(
                (x - dir * 0.09) * w,
                (y + 0.09) * h,
                (dockX - dir * 0.02) * w,
                0.47 * h,
              )
              .stroke({
                color: job.correct ? 0x66f7ec : 0xffd377,
                width: Math.max(3, z * 0.1) * (1 - t * 0.6),
                alpha: 0.75,
                cap: "round",
              });
          }
          s.rating.visible = true;
          s.rating.text = "★".repeat(job.stars);
          s.rating.position.set(clamp(x) * w, y * h - z * 0.45);
          s.rating.alpha = clamp((0.9 - t) / 0.25);
        }
        if (clock >= job.loadingAt && clock < job.doneAt) {
          const handX = job.dock === 0 ? w * 0.18 : w * 0.82,
            handY = h * 0.34;
          if (clock < job.readyAt) {
            const t = ease(
              (clock - job.loadingAt) / (job.readyAt - job.loadingAt),
            );
            s.parcel.position.set(
              lerp(w * 0.5, handX, t),
              lerp(h * 0.35, handY, t) - Math.sin(Math.PI * t) * z * 0.2,
            );
          } else if (clock < job.pickup) s.parcel.position.set(handX, handY);
          else {
            const t = ease((clock - job.pickup) / (job.handoffAt - job.pickup));
            s.parcel.position.set(
              lerp(handX, x * w, t),
              lerp(handY, y * h + z * 0.22, t),
            );
          }
          s.parcel.scale.set((z / 90) * 0.8 * scale);
          s.parcel.visible = true;
        }
      }
      s.art.position.set(x * w, y * h);
      s.art.scale.set((z / 190) * scale);
      s.art.rotation = this.reduced.matches ? 0 : (tilt * Math.PI) / 180;
      s.button.style.left = `${x * w}px`;
      s.button.style.top = `${y * h}px`;
    }
  }
}
