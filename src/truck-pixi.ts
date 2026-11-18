import { Assets, Container, Graphics, Rectangle, Sprite, Text, Texture } from "pixi.js";
import { Sounds } from "./audio";
import { FullscreenPixiGame, button, panel, pizzaToken, text, type VisibleArea } from "./pixi/fullscreen";
import { RushGame, equation, type Phase } from "./model";
import { backgroundSvg, truckSvg, artTexture } from "./illustration";
import { FoodTruckScene } from "./food-truck-scene";
import { topping } from "./pizza";

type Modal = "menu" | "paused" | "results" | null;

export class TruckPixiGame {
  private readonly view = new FullscreenPixiGame();
  private readonly game = new RushGame();
  private readonly sounds = new Sounds();
  private readonly world = new Container();
  private readonly originalScene = new FoodTruckScene();
  private readonly hud = new Container();
  private readonly play = new Container();
  private readonly modal = new Container();
  private readonly orientation = new Container();
  private portrait = false;
  private readonly choices = new Container();
  private readonly customers = new Container();
  private readonly status = text("Loading the truck…", 28, 0xfff8e8);
  private readonly timer = text("45s", 34, 0x533d37);
  private readonly score = text("0", 34, 0x533d37);
  private readonly prompt = text("Choose the missing topping", 24, 0x533d37);
  private readonly equationText = text("", 44, 0x533d37);
  private readonly reaction = text("", 24, 0x4c7553);
  private readonly orderCard = new Container();
  private readonly pizzaBox = new Container();
  private readonly sound = button("♫", 58, 54, () => this.toggleSound(), { fill: 0xfff8e8, stroke: 0x936c54, text: 0x533d37 });
  private readonly pause = button("Ⅱ", 58, 54, () => this.pauseGame(), { fill: 0xfff8e8, stroke: 0x936c54, text: 0x533d37 });
  private area: VisibleArea = { x: 0, y: 0, width: 1280, height: 720 };
  private lastPhase: Phase = "menu";
  private lastOrderKey = "";
  private elapsed = 0;
  private customerSprites: Sprite[] = [];
  private bear?: Sprite;

  async mount(host: HTMLElement) {
    await this.view.init(host, 0xc8e4e2);
    this.status.anchor.set(0.5);
    this.view.root.addChild(this.world, this.hud, this.play, this.modal, this.status, this.orientation);
    this.status.position.set(640, 360);
    this.buildHud();
    this.buildOrder();
    await this.originalScene.init();
    this.originalScene.world.scale.set(1280 / 1440);
    this.world.addChild(this.originalScene.world);
    this.status.visible = false;
    this.setModal("menu");
    this.view.onLayout((area) => this.layout(area));
    this.view.app.ticker.add((ticker) => this.tick(ticker.deltaMS / 1000));
    document.addEventListener("keydown", this.keydown);
  }

  private async loadWorld() {
    const base = import.meta.env.BASE_URL;
    Assets.addBundle("truck-pixi", {
      bear: `${base}assets/food-truck.webp`,
      ...Object.fromEntries(Array.from({ length: 3 }, (_, index) => [
        `customer-${index}`,
        `${base}assets/customer-${index}.webp`,
      ])),
    });
    const [truckTexture, backdropTexture, assets] = await Promise.all([
      artTexture(truckSvg),
      artTexture(backgroundSvg),
      Assets.loadBundle("truck-pixi"),
    ]);
    const backdrop = new Sprite(backdropTexture);
    backdrop.setSize(1280, 720);
    this.world.addChildAt(backdrop, 0);
    const truck = new Sprite(truckTexture);
    truck.anchor.set(0.5);
    truck.setSize(720, 454);
    truck.position.set(700, 345);
    this.world.addChild(truck);
    const bearTexture = assets.bear as Texture;
    const bearFrame = new Texture({ source: bearTexture.source, frame: new Rectangle(785, 295, 260, 280) });
    this.bear = new Sprite(bearFrame);
    this.bear.anchor.set(0.5, 1);
    this.bear.setSize(155, 167);
    this.bear.position.set(760, 430);
    this.world.addChild(this.bear, this.customers);
    for (let index = 0; index < 3; index++) {
      const sprite = new Sprite(assets[`customer-${index}`] as Texture);
      sprite.anchor.set(0.5, 1);
      sprite.setSize(150, 150);
      this.customerSprites.push(sprite);
      this.customers.addChild(sprite);
    }
    this.world.addChild(this.pizzaBox);
  }

  private buildBackground() {
    const sun = new Graphics().circle(150, 105, 56).fill(0xffe19d);
    const sidewalk = new Graphics().rect(0, 540, 1280, 180).fill(0xf0d0b5);
    this.world.addChild(sun, sidewalk);
  }

  private buildHud() {
    const timerCard = panel(170, 76, 0xfff8e8);
    const scoreCard = panel(170, 76, 0xfff8e8);
    const timerLabel = text("TIME LEFT", 13, 0x806956);
    const scoreLabel = text("HAPPY FACES", 13, 0x806956);
    timerLabel.position.set(18, 12);
    scoreLabel.position.set(18, 12);
    this.timer.position.set(18, 30);
    this.score.position.set(18, 30);
    const timerGroup = new Container({ children: [timerCard, timerLabel, this.timer] });
    const scoreGroup = new Container({ children: [scoreCard, scoreLabel, this.score] });
    timerGroup.label = "timer";
    scoreGroup.label = "score";
    this.hud.addChild(timerGroup, scoreGroup, this.sound, this.pause);
  }

  private buildOrder() {
    const card = panel(335, 188, 0xfff8e8);
    const label = text("MAKE-10 PIZZA", 14, 0x9d6650);
    label.anchor.set(0.5);
    label.position.set(168, 24);
    this.equationText.anchor.set(0.5);
    this.equationText.position.set(168, 79);
    const hint = text("Which topping is missing?", 16, 0x806956);
    hint.anchor.set(0.5);
    hint.position.set(168, 129);
    this.reaction.anchor.set(0.5);
    this.reaction.position.set(168, 161);
    this.orderCard.addChild(card, label, this.equationText, hint, this.reaction);
    this.play.addChild(this.orderCard, this.choices);
  }

  private buildPizzaBox() {
    const box = new Graphics()
      .roundRect(-112, -50, 224, 122, 16)
      .fill(0xf2a854)
      .stroke({ color: 0x6f332b, width: 5 })
      .roundRect(-100, -44, 200, 86, 12)
      .fill(0xffdda0)
      .stroke({ color: 0xa75b26, width: 3 });
    const pizza = pizzaToken(7, 44);
    pizza.position.set(0, -4);
    const lid = new Graphics()
      .roundRect(-112, -76, 224, 46, 15)
      .fill(0xffc775)
      .stroke({ color: 0x6f332b, width: 5 });
    const lidText = text("PIZZA", 20, 0xbd5545);
    lidText.anchor.set(0.5);
    lidText.position.set(0, -54);
    this.pizzaBox.addChild(box, pizza, lid, lidText);
    this.pizzaBox.visible = false;
  }

  private layout(area: VisibleArea) {
    this.area = area;
    this.portrait = this.view.app.screen.height > this.view.app.screen.width;
    this.orientation.removeChildren().forEach((child) => child.destroy({ children: true }));
    this.orientation.visible = this.portrait;
    if (this.portrait) {
      const shade = new Graphics().rect(area.x, area.y, area.width, area.height).fill(0xf4eddd);
      shade.eventMode = "static";
      const icon = text("↻", 90, 0xc95f4e);
      icon.anchor.set(0.5);
      icon.position.set(area.x + area.width / 2, area.y + area.height / 2 - 75);
      const message = text("Turn your device\nsideways to play", 28, 0x533d37);
      message.anchor.set(0.5);
      message.position.set(area.x + area.width / 2, area.y + area.height / 2 + 22);
      const sub = text("Your game is paused", 17, 0x806956);
      sub.anchor.set(0.5);
      sub.position.set(area.x + area.width / 2, area.y + area.height / 2 + 90);
      const exit = this.dialogButton("Choose a game", "home", () => this.goBack(), false, 260, 64);
      exit.position.set(area.x + (area.width - 260) / 2, area.y + area.height / 2 + 140);
      this.orientation.addChild(shade, icon, message, sub, exit);
    }
    const left = area.x + 24;
    const right = area.x + area.width - 24;
    this.sound.position.set(right - 126, area.y + 18);
    this.pause.position.set(right - 58, area.y + 18);
    const timer = this.hud.getChildByLabel("timer") as Container;
    const score = this.hud.getChildByLabel("score") as Container;
    const hudScale = Math.min(54 / 76, Math.max(0.35, (area.width - 198) / 352));
    timer.scale.set(hudScale);
    score.scale.set(hudScale);
    timer.position.set(left, area.y + 18);
    score.position.set(left + 170 * hudScale + 12, area.y + 18);
    this.orderCard.position.set(area.x + area.width * 0.23 - 168, area.y + 205);
    this.pizzaBox.position.set(area.x + area.width * 0.58, area.y + area.height * 0.64);
    this.customerSprites.forEach((sprite, index) => {
      const spread = area.width < 600 ? [0.5, 1.35, -0.35][index] : [0.3, 0.56, 0.83][index];
      sprite.position.set(area.x + area.width * spread, area.y + area.height * 0.86);
      sprite.visible = area.width >= 600 || index === 0;
    });
    this.layoutChoices();
    this.layoutModal();
  }

  private layoutChoices() {
    const width = Math.min(178, Math.max(102, (this.area.width - 66) / 3));
    const gap = Math.min(22, Math.max(10, width * 0.12));
    const total = width * 3 + gap * 2;
    this.choices.children.forEach((choice, index) => {
      choice.position.set(this.area.x + (this.area.width - total) / 2 + index * (width + gap), this.area.y + this.area.height - 148);
      choice.scale.set(width / 178);
    });
  }

  private layoutModal() {
    if (!this.modal.visible) return;
    const card = this.modal.getChildByLabel("card") as Container | null;
    if (!card) return;
    const size = card.getLocalBounds();
    const scale = Math.min(1, (this.area.width - 40) / size.width, (this.area.height - 40) / size.height);
    card.scale.set(scale);
    card.position.set(this.area.x + (this.area.width - size.width * scale) / 2, this.area.y + (this.area.height - size.height * scale) / 2);
  }

  private dialogButton(label: string, icon: "play" | "restart" | "home", action: () => void, primary: boolean, width = 410, height = 88) {
    const colors = primary
      ? { fill: 0xce6955, stroke: 0x8d4b3e, text: 0xfff8e8 }
      : { fill: 0xf2dfbd, stroke: 0x9e7657, text: 0x533d37 };
    const control = button(label, width, height, action, colors);
    const caption = control.children.find((child): child is Text => child instanceof Text)!;
    caption.position.set(width / 2 + 16, height / 2);
    caption.style.fontSize = width < 300 ? 20 : 24;
    const glyph = new Graphics();
    const ink = colors.text;
    if (icon === "play") {
      glyph.poly([0, -13, 0, 13, 20, 0]).fill(ink);
    } else if (icon === "restart") {
      glyph.arc(0, 0, 12, -Math.PI * 0.75, Math.PI * 0.8).stroke({ color: ink, width: 4, cap: "round" });
      glyph.poly([-14, -13, -1, -12, -11, -3]).fill(ink);
    } else {
      glyph.poly([-16, -2, 0, -15, 16, -2]).fill(ink);
      glyph.roundRect(-12, -2, 24, 15, 2).fill(ink);
      glyph.rect(-3, 5, 6, 8).fill(colors.fill);
    }
    glyph.position.set(38, height / 2);
    control.addChild(glyph);
    return control;
  }

  private setModal(kind: Modal) {
    this.modal.removeChildren().forEach((child) => child.destroy({ children: true }));
    this.modal.visible = kind !== null;
    if (!kind) return;
    this.modal.addChild(new Graphics().rect(0, 0, 1280, 720).fill({ color: 0x382f2c, alpha: 0.55 }));
    const card = new Container();
    card.label = "card";
    const cardHeight = kind === "paused" ? 494 : 392;
    card.addChild(panel(500, cardHeight, 0xfff8e8));
    const title = text(kind === "menu" ? "Little pizzas. Big smiles." : kind === "paused" ? "The pizzas can wait." : "That’s a wrap!", 36, 0x533d37);
    title.anchor.set(0.5, 0);
    title.position.set(250, 30);
    const body = text(kind === "menu" ? "Help Chef Bear make 10.\nChoose the missing topping!" : kind === "paused" ? "Your timer is paused." : `${this.game.score} happy customers\nBest streak: ${this.game.bestStreak}`, 21, 0x806956);
    body.anchor.set(0.5, 0);
    body.position.set(250, 90);
    const action = this.dialogButton(kind === "menu" ? "Let’s make pizza" : kind === "paused" ? "Keep serving" : "Another round", "play", () => {
      if (kind === "paused") this.resumeGame();
      else this.startGame();
    }, true);
    action.position.set(45, 160);
    card.addChild(title, body, action);
    if (kind === "paused") {
      const restart = this.dialogButton("Start a new round", "restart", () => this.startGame(), false);
      restart.position.set(45, 268);
      card.addChild(restart);
    }
    const exit = this.dialogButton("Choose a game", "home", () => this.goBack(), false);
    exit.position.set(45, kind === "paused" ? 376 : 268);
    card.addChild(exit);
    this.modal.addChild(card);
    this.layoutModal();
  }

  private startGame() {
    this.sounds.unlock();
    this.sounds.play("start");
    this.game.start();
    this.lastOrderKey = "";
    this.setModal(null);
    this.sync();
  }

  private pauseGame() {
    if (!this.game.active || this.game.paused) return;
    this.game.paused = true;
    this.setModal("paused");
  }

  private resumeGame() {
    this.game.paused = false;
    this.setModal(null);
  }

  private answer(value: number) {
    if (this.portrait) return;
    if (!this.game.answer(value)) return;
    this.sounds.play(this.game.last?.correct ? "correct" : "wrong");
    this.sync(true);
  }

  private makeChoices() {
    this.choices.removeChildren().forEach((child) => child.destroy({ children: true }));
    this.game.order.choices.forEach((value) => {
      const root = new Container();
      const feedback = this.game.phase === "feedback";
      const right = feedback && value === this.game.order.answer;
      const wrong = feedback && !this.game.last?.correct && value === this.game.last?.chosen;
      const face = panel(178, 126, right ? 0xdcefc9 : wrong ? 0xffdac9 : 0xfff8e8, right ? 0x4e8656 : wrong ? 0xc55e48 : 0x967459, 18);
      const token = pizzaToken(value, 31);
      token.position.set(49, 63);
      const number = text(String(value), 42, 0x533d37);
      number.anchor.set(0.5);
      number.position.set(122, 48);
      const name = text(topping(value).name, 13, 0x806956);
      name.anchor.set(0.5);
      name.position.set(122, 83);
      root.addChild(face, token, number, name);
      if (right || wrong) {
        const mark = text(right ? "✓" : "×", 26, right ? 0x4e8656 : 0xc55e48);
        mark.position.set(150, 4);
        root.addChild(mark);
      }
      root.eventMode = this.game.phase === "playing" ? "static" : "none";
      root.cursor = "pointer";
      root.hitArea = new Rectangle(0, 0, 178, 126);
      root.on("pointertap", () => this.answer(value));
      root.on("pointerover", () => root.scale.set(root.scale.x * 1.04));
      root.on("pointerout", () => this.layoutChoices());
      this.choices.addChild(root);
    });
    this.layoutChoices();
  }

  private sync(force = false) {
    const orderKey = `${this.game.order.known}:${this.game.order.answer}:${this.game.order.form}:${this.game.phase}`;
    this.timer.text = `${Math.ceil(this.game.remaining)}s`;
    this.score.text = String(this.game.score);
    this.pause.alpha = this.game.active && !this.game.paused ? 1 : 0.42;
    this.pause.eventMode = this.game.active && !this.game.paused ? "static" : "none";
    const inRound = this.game.active;
    this.orderCard.visible = inRound && this.game.phase !== "transition";
    this.choices.visible = inRound && this.game.phase !== "transition";
    this.pizzaBox.visible = inRound;
    if (force || orderKey !== this.lastOrderKey) {
      this.lastOrderKey = orderKey;
      this.equationText.text = equation(this.game.order, this.game.phase === "feedback");
      this.prompt.text = this.game.phase === "feedback" ? (this.game.last?.correct ? "Perfect pair!" : "Here is the missing topping") : "Choose the missing topping";
      this.reaction.text = this.game.phase === "feedback" ? (this.game.last?.correct ? "♥ Thank you!" : "Try this topping!") : "";
      this.makeChoices();
    }
  }

  private tick(dt: number) {
    this.elapsed += Math.min(dt, 0.1);
    if (this.bear && !matchMedia("(prefers-reduced-motion: reduce)").matches)
      this.bear.y = 430 + Math.sin(this.elapsed * 2) * 3;
    if (this.game.active && !this.game.paused && !this.portrait) this.game.advance(dt);
    this.originalScene.render(this.game, this.portrait ? 0 : Math.min(dt, 0.1));
    this.customerSprites.forEach((sprite, index) => {
      if (!matchMedia("(prefers-reduced-motion: reduce)").matches)
        sprite.y += Math.sin(this.elapsed * 1.7 + index) * 0.16;
    });
    if (this.game.phase !== this.lastPhase) {
      if (this.game.phase === "finished") this.setModal("results");
      this.lastPhase = this.game.phase;
      this.sync(true);
    } else this.sync();
  }

  private toggleSound() {
    this.sounds.enabled = !this.sounds.enabled;
    this.sound.children.filter((child): child is Text => child instanceof Text)[0].text = this.sounds.enabled ? "♫" : "×";
    this.sounds.unlock();
  }

  private goBack() { window.location.assign(import.meta.env.BASE_URL); }

  private keydown = (event: KeyboardEvent) => {
    if (this.portrait) return;
    if (event.repeat || event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.key === "Escape") this.game.paused ? this.resumeGame() : this.pauseGame();
    if (/^[1-3]$/.test(event.key) && this.game.phase === "playing") this.answer(this.game.order.choices[Number(event.key) - 1]);
  };
}
