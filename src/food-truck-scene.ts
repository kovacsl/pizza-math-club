import {
  Application,
  Assets,
  Container,
  Graphics,
  Rectangle,
  Sprite,
  Texture,
} from "pixi.js";
import { RushGame } from "./model";
import { GroundedCustomer } from "./customer";
import { PizzaBox } from "./pizza-box";
import { ChefScene } from "./chef";
import { SERVING, smoothProgress } from "./serving";
import {
  toppingSvg,
  toppings,
  pizzaSurfaceSvg,
  boxBaseSvg,
  boxLidSvg,
} from "./pizza";
import { artTexture, backgroundSvg, truckSvg } from "./illustration";
const ease = (t: number) =>
  t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
export class FoodTruckScene {
  app = new Application();
  readonly world = new Container();
  private restaurant = new Container();
  private customers: GroundedCustomer[] = [];
  private shadows: Graphics[] = [];
  private box!: PizzaBox;
  private chef!: ChefScene;
  private celebration = new Container();
  private steam: Graphics[] = [];
  private clouds: Graphics[] = [];
  private feedbackKey = -1;
  private carried = false;
  private t = 0;
  private reduce = matchMedia("(prefers-reduced-motion: reduce)");
  async init() {
    const [background, truck, ...food] = await Promise.all(
      [
        backgroundSvg,
        truckSvg,
        ...toppings.map((t) => toppingSvg(t.value)),
        pizzaSurfaceSvg(),
        boxBaseSvg(),
        boxLidSvg(false),
        boxLidSvg(true),
      ].map(artTexture),
    );
    const [bear, pizzaLogoAtlas, ...poses] = await Promise.all(
      [
        "food-truck.webp",
        "ufo/pilots.png",
        ...Array.from({ length: 9 }, (_, i) => `customer-${i}.webp`),
      ].map((name) =>
        Assets.load<Texture>(`${import.meta.env.BASE_URL}assets/${name}`),
      ),
    );
    const backdrop = new Sprite(background);
    backdrop.width = 1440;
    backdrop.height = 810;
    this.world.addChild(backdrop);
    // Little sky details drift independently; the scenery itself stays still.
    for (let i = 0; i < 2; i++) {
      const c = new Graphics()
        .ellipse(0, 0, 40, 10)
        .ellipse(-24, -7, 19, 12)
        .ellipse(9, -13, 25, 15)
        .fill({ color: 0xfffaec, alpha: 0.6 });
      this.clouds.push(c);
      this.world.addChild(c);
    }
    const van = new Sprite(truck);
    van.width = 920;
    van.height = 580;
    van.position.set(485, 90);
    this.world.addChild(this.restaurant);
    this.restaurant.addChild(van);
    // Reuse the actual pizza emblem painted on the UFO restaurant's roof.
    const logo = new Container();
    const slice = new Sprite(new Texture({ source: pizzaLogoAtlas.source, frame: new Rectangle(404, 250, 126, 88) }));
    const outline = new Graphics().moveTo(5, 46)
      .quadraticCurveTo(28, 17, 87, 3).quadraticCurveTo(103, -3, 111, 22)
      .quadraticCurveTo(125, 50, 123, 70).quadraticCurveTo(123, 86, 104, 84)
      .lineTo(16, 68).quadraticCurveTo(-3, 66, 5, 46).closePath().fill(0xffffff);
    slice.mask = outline;
    logo.addChild(slice, outline);
    logo.scale.set(0.5);
    logo.position.set(485 + 200.5, 90 + 52);
    this.restaurant.addChild(logo);
    this.chef = new ChefScene(bear);
    this.chef.position.set(957, 442);
    this.restaurant.addChild(this.chef);
    // The counter lip masks the chef's apron for a convincing service window.
    this.restaurant.addChild(
      new Graphics()
        .roundRect(568, 442, 554, 14, 4)
        .fill(0xf2d5a7)
        .stroke({ color: 0x533d37, width: 3 })
        .moveTo(576, 445)
        .lineTo(1112, 445)
        .stroke({ color: 0xfff5db, width: 3 }),
    );
    for (let i = 0; i < 3; i++) {
      const shadow = new Graphics()
        .ellipse(0, 0, 69, 10)
        .fill({ color: 0x766453, alpha: 0.17 });
      this.shadows.push(shadow);
      this.world.addChild(shadow);
      const customer = new GroundedCustomer(poses);
      this.customers.push(customer);
      this.world.addChild(customer);
    }
    this.box = new PizzaBox(food.slice(0, 9), {
      pizza: food[9],
      base: food[10],
      inside: food[11],
      outside: food[12],
    });
    this.world.addChildAt(this.box, this.world.getChildIndex(this.shadows[0]));
    this.world.addChild(this.celebration);
    for (let i = 0; i < 3; i++) {
      const s = new Graphics()
        .moveTo(0, 0)
        .bezierCurveTo(-13, -12, 13, -21, 0, -34)
        .stroke({ color: 0xfffbeb, alpha: 0.8, width: 5, cap: "round" });
      this.steam.push(s);
      this.world.addChild(s);
    }
  }
  private burst() {
    this.celebration.removeChildren().forEach((c) => c.destroy());
    for (let i = 0; i < 18; i++) {
      const p = new Graphics();
      if (i % 3 === 0) p.star(0, 0, 4, 8, 3).fill(0xf2c565);
      else
        p.roundRect(-3, -6, 6, 12, 2).fill(
          [0xd96e58, 0x8cb49a, 0xf1cd7d][i % 3],
        );
      this.celebration.addChild(p);
    }
  }
  render(game: RushGame, dt: number) {
    if (!game.paused) this.t += dt;
    const reduced = this.reduce.matches;
    const compact = matchMedia("(max-width: 650px)").matches;
    const positions = compact ? [1150, 530, -100] : [1015, 545, 235];
    const counterX = compact ? 965 : 803;
    this.restaurant.x = compact ? 162 : 0;
    this.restaurant.y = compact ? 55 : 0;
    const idle = game.phase === "menu" || game.phase === "finished";
    const feedback = game.phase === "feedback",
      transition = game.phase === "transition";
    const index = game.receipts.length - (feedback || transition ? 1 : 0);
    const progress = transition ? ease(Math.min(1, game.phaseTime / 0.65)) : 0;
    const delivered =
      transition || (feedback && game.phaseTime >= SERVING.handoffEnd);
    const success = !!game.last?.correct;
    this.chef.animate(
      this.t,
      feedback && success ? game.phaseTime : undefined,
      reduced,
    );
    this.clouds.forEach((c, i) =>
      c.position.set(
        400 + i * 700 + (reduced ? 0 : Math.sin(this.t * 0.08 + i) * 35),
        80 + i * 65,
      ),
    );
    const active =
      game.phase === "countdown" ? smoothProgress(game.phaseTime, 0, 1.1) : 1;
    this.customers.forEach((c, i) => {
      const species = (Math.max(0, index) + i) % 3;
      const emotion =
        i === 0 && (feedback || transition)
          ? success
            ? delivered
              ? 1
              : 0
            : 2
          : 0;
      let x = positions[i];
      if (transition)
        x += (i === 0 ? 850 : positions[i - 1] - positions[i]) * progress;
      if (game.phase === "countdown") x -= 650 * (1 - active);
      c.visible = !compact || i === 0 || (transition && i === 1);
      this.shadows[i].visible = c.visible;
      c.position.set(x, 777);
      c.scale.set((compact ? 300 : 350) / 418);
      c.animate(
        species,
        emotion,
        this.t + index + i,
        transition || (game.phase === "countdown" && active < 1),
        reduced,
      );
      this.shadows[i].position.set(x, 777);
    });
    if (this.feedbackKey !== game.receipts.length) {
      this.feedbackKey = game.receipts.length;
      this.burst();
    }
    this.box.visible = !idle;
    const handoff =
      transition && success
        ? 1
        : feedback && success
          ? smoothProgress(
              game.phaseTime,
              SERVING.handoffStart,
              SERVING.handoffEnd,
            )
          : 0;
    this.box.update(
      game.order.known,
      game.order.answer,
      transition ? SERVING.duration : game.phaseTime,
      feedback || transition,
      success,
      transition && success,
      reduced,
    );
    // The open box sits behind the customer; the carried box sits over their paws.
    if (this.carried !== handoff > 0) {
      this.carried = handoff > 0;
      this.world.setChildIndex(
        this.box,
        this.carried
          ? this.world.children.length - 1
          : this.world.getChildIndex(this.shadows[0]),
      );
    }
    this.box.position.set(
      counterX +
        (positions[0] - counterX) * handoff +
        (transition && success ? 850 * progress : 0),
      452 +
        (compact ? 55 : 0) * (1 - handoff) +
        (compact ? 248 : 226) * handoff -
        (reduced ? 0 : Math.sin(handoff * Math.PI) * 32),
    );
    this.celebration.visible = feedback && success && delivered && !reduced;
    this.celebration.children.forEach((p, i) => {
      const t = Math.max(0, game.phaseTime - SERVING.handoffEnd),
        a = i * 2.4;
      p.position.set(
        positions[0] + Math.cos(a) * (35 + t * 180),
        (compact ? 565 : 540) + Math.sin(a) * (35 + t * 150) + t * t * 80,
      );
      p.rotation = a + t * 2;
      p.alpha = Math.max(0, 1 - t / 0.8);
    });
    this.steam.forEach((s, i) => {
      const p = (this.t * 0.45 + i / 3) % 1;
      s.visible =
        !reduced &&
        this.box.visible &&
        handoff === 0 &&
        (!feedback || !success || game.phaseTime < SERVING.closeStart);
      s.position.set(
        counterX - 28 + i * 28 + Math.sin(p * 5) * 7,
        441 + (compact ? 55 : 0) - p * 52,
      );
      s.alpha = Math.sin(p * Math.PI) * 0.55;
      s.scale.set(0.5 + p * 0.4);
    });
  }
}
