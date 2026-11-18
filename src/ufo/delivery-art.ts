import { Container, Graphics } from "pixi.js";
import { text } from "../pixi/fullscreen";
import { armElbow, BOX_HALF, ease, type Point } from "./delivery-motion";

const ink = 0x673c28;
const cardboard = 0xf8d593;

function checks(g: Graphics, x: number, y: number) {
  for (let i = 0; i < 12; i++) {
    g.rect(x + i * 16, y + (i % 2) * 8, 16, 8).fill(0xdc6247);
  }
}

/** A single top-down box: the left lid folds over the square tray on the right. */
export class OrderBox extends Container {
  private readonly lid = new Container();
  private readonly inside = new Container();
  private readonly outside = new Container();
  private readonly foldShade = new Graphics().roundRect(-104, -104, 208, 208, 8).fill(0x683a25);
  private readonly prompt = text("7 + ? = 10", 35, ink);
  private readonly solution = text("7 + 3 = 10", 27, ink);
  private readonly status = text("PIZZA", 29, 0xb33b29);

  constructor() {
    super();
    this.eventMode = "none";
    const shadow = new Graphics().roundRect(-111, -102, 230, 226, 12).fill({ color: 0x08042b, alpha: 0.28 });
    const tray = new Graphics()
      .poly([-112, -96, -96, -112, 96, -112, 112, -96, 112, 96, 96, 112, -96, 112, -112, 96])
      .fill(cardboard).stroke({ color: ink, width: 4 })
      .roundRect(-99, -99, 198, 198, 5).fill(0xfff0c5).stroke({ color: 0xd4a064, width: 3 });
    for (const x of [-1, 1]) for (const y of [-1, 1]) {
      tray.moveTo(x * 98, y * 98).lineTo(x * 108, y * 108).stroke({ color: 0xb9814b, width: 2 });
    }
    checks(tray, -96, 99);
    const pizza = new Graphics().circle(2, 5, 91).fill({ color: 0xb7793b, alpha: 0.25 })
      .circle(0, 0, 90).fill(0xe89e3c).stroke({ color: 0x96512c, width: 3 })
      .circle(0, 0, 82).fill(0xffcf6b).stroke({ color: 0xf8dc8b, width: 4 })
      .circle(0, 0, 75).fill(0xd95f38)
      .circle(0, 0, 71).fill(0xffd971);
    for (let i = 0; i < 8; i++) {
      const a = i * Math.PI / 4;
      pizza.moveTo(0, 0).lineTo(Math.cos(a) * 72, Math.sin(a) * 72).stroke({ color: 0xe4a047, width: 2 });
      const x = Math.cos(a + 0.38) * (i % 2 ? 48 : 40), y = Math.sin(a + 0.38) * (i % 2 ? 48 : 40);
      pizza.circle(x, y, 11).fill(0xd94d37).stroke({ color: 0xae412b, width: 2 })
        .circle(x - 3, y - 3, 2).fill(0xf2865b).circle(x + 3, y + 4, 2).fill(0xf2865b);
      pizza.ellipse(Math.cos(a) * 59, Math.sin(a) * 59, 4, 8).fill(0x57985b);
    }
    const inner = new Graphics().poly([-224, -96, -208, -112, -12, -112, 0, -100, 0, 100, -12, 112, -208, 112, -224, 96])
      .fill(cardboard).stroke({ color: ink, width: 4 })
      .roundRect(-209, -96, 194, 192, 7).fill(0xffedbc).stroke({ color: 0xd7ab70, width: 2 });
    checks(inner, -208, -91);
    checks(inner, -208, 75);
    const heading = text("PIZZA ORDER", 19, 0xb34d32);
    heading.anchor.set(0.5); heading.position.set(-112, -48);
    const instruction = text("Find the missing number", 13, 0x99623f);
    instruction.anchor.set(0.5); instruction.position.set(-112, 45);
    this.prompt.anchor.set(0.5); this.prompt.position.set(-112, 0);
    this.inside.addChild(inner, heading, this.prompt, instruction);

    // The cover has its own orientation; two mirrored transforms keep its print upright.
    const cover = new Graphics().poly([0, -100, 12, -112, 208, -112, 224, -96, 224, 96, 208, 112, 12, 112, 0, 100])
      .fill(0xffe8b0).stroke({ color: ink, width: 4 });
    checks(cover, 16, -95); checks(cover, 16, 79);
    cover.circle(112, -8, 42).fill(0xf6c969).stroke({ color: 0xc56b3e, width: 3 })
      .poly([88, -27, 137, -22, 110, 24]).fill(0xffdf7c).stroke({ color: 0xb66c3c, width: 3 })
      .moveTo(88, -27).quadraticCurveTo(113, -38, 137, -22).stroke({ color: 0xdf9347, width: 9, cap: "round" })
      .circle(108, -12, 5).fill(0xd75139).circle(121, -14, 5).fill(0xd75139).circle(111, 4, 5).fill(0xd75139);
    this.status.anchor.set(0.5); this.status.position.set(112, -63);
    this.solution.anchor.set(0.5); this.solution.position.set(112, 53);
    this.outside.addChild(cover, this.status, this.solution);
    this.outside.scale.x = -1;
    this.lid.addChild(this.inside, this.outside);
    this.lid.position.x = -BOX_HALF;
    this.addChild(shadow, tray, pizza, this.foldShade, this.lid);
    this.setFold(0);
  }

  setQuestion(prompt: string, solution = prompt) {
    if (this.prompt.text !== prompt) {
      this.prompt.text = prompt;
      this.prompt.scale.set(1);
      this.prompt.scale.set(Math.min(1, 192 / this.prompt.width));
    }
    this.solution.text = solution;
  }

  setFold(amount: number) {
    const t = ease(amount);
    this.lid.scale.x = Math.cos(Math.PI * t);
    this.inside.visible = t < 0.5;
    this.outside.visible = t >= 0.5;
    this.foldShade.alpha = 0.14 * Math.sin(Math.PI * t);
  }
}

function armLink(length: number, width: number, color: number) {
  const g = new Graphics()
    .roundRect(3, -width / 2 + 5, length, width, width / 2).fill({ color: 0x20133f, alpha: 0.25 })
    .roundRect(0, -width / 2, length, width, width / 2).fill(0x849eaa).stroke({ color: ink, width: 4 })
    .roundRect(14, -width / 2 - 2, length - 28, width, 11).fill(0xffe7b3).stroke({ color: ink, width: 3 })
    .roundRect(32, -width / 2 - 3, length - 64, width + 1, 9).fill(color).stroke({ color: ink, width: 3 })
    .roundRect(40, -width / 2 + 2, length - 80, 5, 2).fill({ color: 0xfff7d8, alpha: 0.7 })
    .roundRect(43, width / 2 - 8, length - 86, 4, 2).fill({ color: 0x7e3d35, alpha: 0.28 });
  for (let i = 0; i < 3; i++) g.roundRect(61 + i * 10, -3, 4, 10, 2).fill(0x724735);
  for (const x of [23, length - 23]) g.circle(x, 0, 3).fill(0xfff7d8).stroke({ color: 0xa17756, width: 1.5 });
  return g;
}

function servo(radius: number) {
  const g = new Graphics().circle(2, 4, radius + 2).fill({ color: 0x20133f, alpha: 0.24 })
    .circle(0, 0, radius).fill(0xffdf9f).stroke({ color: ink, width: 4 })
    .circle(0, 0, radius - 5).fill(0xe8734f).stroke({ color: 0xad5437, width: 2 })
    .circle(0, 0, radius - 10).fill(0x82cfcb).stroke({ color: ink, width: 2 })
    .ellipse(-3, -4, (radius - 10) * 0.55, 3).fill(0xdbfff0);
  for (const a of [Math.PI / 4, Math.PI * 1.25]) {
    g.circle(Math.cos(a) * (radius - 3), Math.sin(a) * (radius - 3), 2).fill(ink);
  }
  return g;
}

/** Enamel housings, rotating servos, and soft gripping pads match the restaurant. */
export class DeliveryArm extends Container {
  readonly claw = new Container();
  private readonly upper = new Container();
  private readonly lower = new Container();
  private readonly jawTop = new Container();
  private readonly jawBottom = new Container();
  private readonly elbow = servo(21);
  private readonly indicator = new Graphics().circle(0, 0, 4).fill(0xffffff);

  constructor() {
    super();
    this.eventMode = this.claw.eventMode = "none";
    this.upper.addChild(armLink(145, 30, 0xe77b50));
    this.lower.addChild(armLink(145, 25, 0xf3b550));
    this.addChild(this.upper, this.lower, this.elbow, servo(25));
    const wrist = new Graphics().roundRect(-37, -13, 27, 26, 10).fill(0xffdf9f).stroke({ color: ink, width: 3 })
      .roundRect(-34, -9, 10, 18, 4).fill(0xe77b50).stroke({ color: ink, width: 2 });
    this.claw.addChild(wrist);
    for (const [jaw, side] of [[this.jawTop, -1], [this.jawBottom, 1]] as const) {
      jaw.position.set(-18, side * 5);
      jaw.addChild(new Graphics().moveTo(0, 0).bezierCurveTo(9, side * 20, 26, side * 21, 32, side * 7)
        .stroke({ color: ink, width: 13, cap: "round" })
        .moveTo(0, 0).bezierCurveTo(9, side * 20, 26, side * 21, 32, side * 7)
        .stroke({ color: 0xffe9b2, width: 8, cap: "round" })
        .moveTo(5, side * 5).quadraticCurveTo(13, side * 16, 24, side * 13)
        .stroke({ color: 0xffffff, alpha: 0.65, width: 2, cap: "round" })
        .roundRect(25, side < 0 ? -14 : 2, 12, 12, 5).fill(0x70bdb5).stroke({ color: ink, width: 2 }));
    }
    const wristCap = servo(15);
    wristCap.position.x = -18;
    this.indicator.position.set(-18, 0);
    this.claw.addChild(this.jawTop, this.jawBottom, wristCap, this.indicator);
  }

  pose(hand: Point, side: number, scale: number, grip: number) {
    this.scale.set(scale);
    const elbow = armElbow({ x: this.x, y: this.y }, hand, side, scale);
    const ex = (elbow.x - this.x) / scale, ey = (elbow.y - this.y) / scale;
    const dx = (hand.x - this.x) / scale, dy = (hand.y - this.y) / scale;
    this.upper.rotation = Math.atan2(ey, ex);
    this.lower.position.set(ex, ey);
    this.lower.rotation = Math.atan2(dy - ey, dx - ex);
    this.elbow.position.set(ex, ey);
    this.elbow.rotation = this.lower.rotation * 0.45;
    this.claw.position.set(hand.x, hand.y);
    this.claw.scale.set(scale);
    this.claw.rotation = side < 0 ? 0 : Math.PI;
    this.jawTop.rotation = (1 - grip) * -0.28;
    this.jawBottom.rotation = (1 - grip) * 0.28;
    this.indicator.tint = grip > 0.5 ? 0x91ebbc : 0xffeab2;
  }
}
