import { Assets, Circle, Container, Graphics, Rectangle, Sprite, Text, Texture } from "pixi.js";
import { FullscreenPixiGame, button, panel, text, type VisibleArea } from "../pixi/fullscreen";
import { Round, isBetter, timeLabel, type Score, type Job } from "./model";

import { DeliveryArm, OrderBox } from "./delivery-art";
import { deliveryLayout, deliveryPose, ease, flightZoom, mix, progress, restHand, UFO_FLIGHT_ZOOM } from "./delivery-motion";

import { exitPoint, flightPath, followPath, gridUfos, pathLength, safeApproachFraction, sceneryObstacles, type FlightPath } from "./ufo-space";

type Mode = "menu" | "playing" | "paused" | "results";
type Ship = { root: Container; number: number; job: Job | null; phase: number; homeX: number; homeY: number; routes: FlightPath[]; approachStops: number[]; parcel: OrderBox | null; feedback: Container; halo: Graphics; sparks: Graphics[] };

export class UfoPixiGame {
  private readonly view = new FullscreenPixiGame();
  private readonly sky = new Container();
  private readonly station = new Container();
  private readonly ui = new Container();
  private readonly modal = new Container();
  private readonly orientation = new Container();
  private portrait = false;
  private readonly shipLayer = new Container();
  private questionCard = new OrderBox();
  private readonly boxLayer = new Container();
  private readonly clawLayer = new Container();
  private readonly effectsLayer = new Container();
  private readonly reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  private readonly deliveryLayer = new Container();
  private readonly arms: DeliveryArm[] = [];
  private readonly loading = text("Loading the space station…", 28, 0xfff5d8);
  private readonly time = text("00:00.0", 29, 0x54230f);
  private readonly delivered = text("0 / 10", 29, 0x54230f);
  private readonly stars = text("0", 29, 0x54230f);
  private readonly hint = text("Tap the UFO with the missing number", 20, 0xfff1c6);
  private readonly soundButton = button("♫", 58, 54, () => this.toggleSound(), { fill: 0xfff1c6, stroke: 0x8b4c29, text: 0x54230f });
  private readonly pause = button("Ⅱ", 58, 54, () => this.pauseGame(), { fill: 0xfff1c6, stroke: 0x8b4c29, text: 0x54230f });
  private area: VisibleArea = { x: 0, y: 0, width: 1280, height: 720 };
  private mode: Mode = "menu";
  private round?: Round;
  private ships: Ship[] = [];
  private clock = 0;
  private soundOn = true;
  private audio?: AudioContext;
  private atlas?: Texture;
  private best: Score | null = this.loadBest();
  private geometry = deliveryLayout(this.area);
  private shipScale = 1;
  private shipSlots: number[] = [];
  private departures: FlightPath[] = [];

  async mount(host: HTMLElement) {
    await this.view.init(host, 0x141057);
    this.loading.anchor.set(0.5);
    this.loading.position.set(640, 360);
    this.view.root.addChild(this.sky, this.deliveryLayer, this.shipLayer, this.boxLayer, this.clawLayer, this.effectsLayer, this.ui, this.modal, this.loading, this.orientation);
    this.buildSpace();
    this.buildHud();
    this.boxLayer.addChild(this.questionCard);
    this.buildDelivery();
    this.ui.visible = this.boxLayer.visible = this.deliveryLayer.visible = this.clawLayer.visible = false;
    await this.loadArt();
    this.setModal("menu");
    this.view.onLayout((area) => this.layout(area));
    this.ui.visible = this.boxLayer.visible = this.deliveryLayer.visible = this.clawLayer.visible = true;
    this.loading.visible = false;
    this.view.app.ticker.add((ticker) => this.tick(ticker.deltaMS / 1000));
    document.addEventListener("keydown", this.keydown);
  }

  private async loadArt() {
    const base = import.meta.env.BASE_URL;
    Assets.addBundle("ufo-pixi", {
      pilots: `${base}assets/ufo/pilots.png`,
      station: `${base}assets/ufo/station.png`,
    });
    const assets = await Assets.loadBundle("ufo-pixi");
    this.atlas = assets.pilots as Texture;
    const station = this.station;
    const art = new Sprite(this.atlas);
    const mask = new Graphics().svg(`<svg xmlns="http://www.w3.org/2000/svg"><path d="M378 279Q400 232 470 233Q532 232 559 279Q649 283 695 324Q719 347 711 376Q763 426 785 499Q825 510 843 535Q861 563 829 587Q809 600 788 606Q766 632 720 625Q471 630 226 625Q184 634 155 607Q117 597 95 574Q76 552 100 526Q123 507 155 500Q179 423 228 376Q219 349 243 324Q291 283 378 279Z M44 411 89 350Q98 337 114 337L196 341Q217 343 212 363L180 426Q170 448 150 444Q154 455 175 460L172 481Q128 478 124 442L60 434Q42 432 44 411Z M728 367Q719 345 741 341L826 337Q842 336 853 350L895 410Q906 433 879 436L816 443Q813 477 770 482L765 460Q785 458 789 444Q769 445 761 427Z" fill="white"/></svg>`);
    station.addChild(art, mask);
    art.mask = mask;
    station.scale.set(0.48);
    station.position.set(414, 42);
    this.sky.addChild(station);
  }

  private buildSpace() {
    const background = new Graphics().rect(0, 0, 1280, 720).fill(0x17116a);
    const nebula = new Graphics().ellipse(640, 300, 430, 190).fill({ color: 0x4c397e, alpha: 0.34 });
    const stars = new Graphics();
    for (let i = 0; i < 82; i++) {
      const x = (i * 137) % 1280;
      const y = (i * 71) % 720;
      stars.circle(x, y, i % 7 === 0 ? 2.8 : 1.2).fill({ color: 0xfff6d8, alpha: 0.45 + (i % 3) * 0.16 });
    }
    this.sky.addChild(background, nebula, stars);
  }

  private buildHud() {
    const labels = ["ANSWER TIME", "DELIVERED", "STARS"];
    const values = [this.time, this.delivered, this.stars];
    const groups = labels.map((label, index) => {
      const group = new Container();
      group.label = `hud-${index}`;
      const card = panel(185, 70, 0xfff1c6, 0x8b4c29, 16);
      const heading = text(label, 12, 0x815b44);
      heading.position.set(16, 10);
      values[index].position.set(16, 29);
      group.addChild(card, heading, values[index]);
      return group;
    });
    this.ui.addChild(...groups, this.soundButton, this.pause);
  }

  private buildDelivery() {
    for (let index = 0; index < 2; index++) {
      const arm = new DeliveryArm();
      this.deliveryLayer.addChild(arm);
      this.clawLayer.addChild(arm.claw);
      this.arms.push(arm);
    }
  }

  private layout(area: VisibleArea) {
    this.area = area;
    this.portrait = this.view.app.screen.height > this.view.app.screen.width;
    this.layoutOrientation();
    this.geometry = deliveryLayout(area);
    const left = area.x + 24;
    const right = area.x + area.width - 24;
    this.soundButton.position.set(right - 126, area.y + 18);
    this.pause.position.set(right - 58, area.y + 18);
    const cardWidth = 185;
    const gap = 10;
    const hudScale = Math.min(54 / 70, Math.max(0.2, (area.width - 200) / (cardWidth * 3 + gap * 2)));
    for (let index = 0; index < 3; index++) {
      const group = this.ui.getChildByLabel(`hud-${index}`) as Container;
      const compact = this.geometry.portrait;
      const width = compact ? (area.width - 200) / 3 : cardWidth;
      const face = group.children[0] as Graphics;
      const heading = group.children[1] as Text;
      const value = group.children[2] as Text;
      face.scale.set(width / cardWidth, compact ? 54 / 70 : 1);
      heading.text = compact ? ["TIME", "SERVED", "STARS"][index] : ["ANSWER TIME", "DELIVERED", "STARS"][index];
      heading.style.fontSize = compact ? 8 : 12;
      heading.position.set(compact ? 5 : 16, 9);
      value.style.fontSize = compact ? 18 : 29;
      value.position.set(compact ? 5 : 16, compact ? 26 : 29);
      group.scale.set(compact ? 1 : hudScale);
      group.position.set(
        left + index * (compact ? width + 5 : (cardWidth + gap) * hudScale),
        area.y + 18,
      );
    }
    const { portrait, unit, box, boxScale, shoulders } = this.geometry;
    const stationScale = portrait ? 0.26 : 0.36 * unit;
    this.station.scale.set(stationScale);
    this.station.position.set(area.x + area.width / 2 - 470 * stationScale, area.y + (portrait ? 0 : 20 * unit));
    this.questionCard.scale.set(boxScale);
    this.questionCard.position.set(box.x, box.y);
    this.arms.forEach((arm, index) => arm.position.set(shoulders[index].x, shoulders[index].y));
    this.hint.anchor.set(0.5);
    this.hint.style.wordWrap = true;
    this.hint.style.fontSize = portrait ? 18 : 20;
    this.hint.style.wordWrapWidth = Math.max(120, area.width - 24);
    this.hint.position.set(area.x + area.width / 2, area.y + area.height - 28);
    if (!this.hint.parent) this.ui.addChild(this.hint);
    this.placeShips();
    this.updateDelivery();
    if (!this.round) {
      this.time.text = portrait ? "0.0s" : "00:00.0";
      this.delivered.text = portrait ? "0/10" : "0 / 10";
      this.hint.text = portrait ? "Tap the missing number" : "Tap the UFO with the missing number";
    }
    this.sync();
    this.layoutModal();
  }

  private startGame() {
    if (this.portrait) return;
    this.round = new Round();
    this.clock = 0;
    this.ships.forEach(ship => ship.parcel?.destroy({ children: true, context: true }));
    this.questionCard.setFold(0);
    this.mode = "playing";
    this.setModal(null);
    this.createShips();
    this.playSound("start");
    this.sync();
  }

  private createShips() {
    this.shipLayer.removeChildren().forEach((child) => child.destroy({ children: true }));
    this.effectsLayer.removeChildren().forEach(child => child.destroy({ children: true, context: true }));
    if (!this.atlas) return;
    this.shipSlots = Array.from({ length: 10 }, (_, i) => i);
    for (let i = this.shipSlots.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [this.shipSlots[i], this.shipSlots[j]] = [this.shipSlots[j], this.shipSlots[i]];
    }
    this.ships = Array.from({ length: 10 }, (_, number) => {
      const root = new Container();
      const sourceX = [17, 197, 376, 555, 734][number % 5];
      const texture = new Texture({ source: this.atlas!.source, frame: new Rectangle(sourceX, number < 5 ? 1213 : 1419, 190, 190) });
      const sprite = new Sprite(texture);
      sprite.anchor.set(0.5);
      sprite.setSize(88, 88);
      const mask = new Graphics().ellipse(0, 0, 45, 45).fill(0xffffff);
      sprite.mask = mask;
      root.addChild(sprite, mask);
      root.eventMode = "static";
      root.cursor = "pointer";
      root.hitArea = new Circle(0, 0, 54);
      root.on("pointertap", () => this.choose(number));
      root.on("pointerover", () => { if (!this.ships[number].job && !this.reducedMotion.matches) root.scale.set(this.shipScale * 1.06); });
      root.on("pointerout", () => { if (!this.ships[number].job) root.scale.set(this.shipScale); });
      this.shipLayer.addChild(root);
      const halo = new Graphics().ellipse(0, 10, 49, 38).stroke({ color: 0xffda7c, width: 4 });
      halo.visible = false;
      root.addChildAt(halo, 0);
      const feedback = new Container();
      const bubble = new Graphics().roundRect(-29, -24, 58, 42, 16).fill(0xfff1c6).stroke({ color: 0x744632, width: 3 });
      const face = text("✓", 28, 0x408556);
      face.anchor.set(0.5); face.position.y = -2;
      feedback.addChild(bubble, face);
      feedback.visible = false;
      this.effectsLayer.addChild(feedback);
      const sparks = Array.from({ length: 5 }, () => {
        const spark = new Graphics().star(0, 0, 4, 6, 2.6).fill(0xffdf82);
        spark.visible = false;
        this.effectsLayer.addChild(spark);
        return spark;
      });
      return { root, number, job: null, phase: number * 0.62, homeX: 0, homeY: 0, routes: [], approachStops: [], parcel: null, feedback, halo, sparks };
    });
    this.placeShips();
  }

  private placeShips() {
    if (!this.ships.length) return;
    this.shipScale = this.geometry.shipScale;
    const slots = gridUfos(this.area, this.geometry);
    const homes = this.shipSlots.map(slot => slots[slot]);
    const flightScale = this.shipScale * UFO_FLIGHT_ZOOM;
    const obstacles = sceneryObstacles(this.area, this.geometry);
    const swept = sceneryObstacles(this.area, this.geometry, true);
    this.departures = this.geometry.docks.map((dock, index) =>
      flightPath(dock, exitPoint(this.area, this.geometry, index), obstacles, [], flightScale, this.area)!);
    this.ships.forEach((ship, index) => {
      const home = homes[index];
      ship.homeX = home.x;
      ship.homeY = home.y;
      // Waiting UFOs are below the flight plane, so only scenery blocks a route.
      ship.routes = this.geometry.docks.map(dock => flightPath(home, dock, obstacles, [], flightScale, this.area)!);
      ship.approachStops = ship.routes.map(path => safeApproachFraction(path, swept, flightScale));
      if (!ship.job) ship.root.position.set(home.x, home.y);
      ship.root.scale.set(this.shipScale);
    });
  }

  private choose(number: number) {
    if (this.portrait || this.mode !== "playing" || !this.round) return;
    if (!this.round.question || !this.round.waiting.includes(number)) return;
    const dock = this.round.freeAt[0] <= this.round.freeAt[1] ? 0 : 1;
    const speed = 460 * this.geometry.unit;
    const job = this.round.choose(number, this.clock,
      Math.max(1.52, pathLength(this.ships[number].routes[dock]) / speed),
      Math.max(1.2, pathLength(this.departures[dock]) / speed),
      this.ships[number].approachStops[dock]);
    if (!job) return;
    const ship = this.ships[number];
    ship.job = job;
    // Hand the actual question box to this order; it stays visible all the way to the UFO.
    ship.parcel = this.questionCard;
    ship.parcel.setQuestion(job.question.prompt, job.question.solution);
    this.questionCard = new OrderBox();
    this.questionCard.position.set(this.geometry.box.x, this.geometry.box.y);
    this.questionCard.scale.set(this.geometry.boxScale);
    this.boxLayer.addChild(this.questionCard);
    ship.root.scale.set(this.shipScale);
    ship.halo.visible = true;
    const face = ship.feedback.children[1] as Text;
    face.text = job.correct ? "✓" : "?";
    face.style.fill = job.correct ? 0x408556 : 0xb9772e;
    ship.root.eventMode = "none";
    this.hint.text = job.correct ? "Great choice — pizza loading!" : `Mix-up! ${job.question.solution}`;
    this.playSound("tap");
    this.sync();
  }

  private tick(dt: number) {
    if (this.portrait || this.mode !== "playing" || !this.round) return;
    this.clock += Math.min(dt, 0.1);
    if (this.round.openNext(this.clock)) {
      this.hint.text = "Tap the UFO with the missing number";
      this.sync();
    }
    this.updateDelivery();
    if (this.round.finished(this.clock)) this.finish();
    this.sync();
  }

  private updateDelivery() {
    const layout = this.geometry;
    const quiet = this.reducedMotion.matches;
    this.arms.forEach((arm, index) => {
      const job = this.round?.jobs.find(job => job.dock === index && this.clock >= job.loadingAt && this.clock < job.retractAt);
      const side = index === 0 ? -1 : 1;
      const rest = restHand(layout, index);
      const pose = job ? deliveryPose(job, this.clock, layout) : null;
      arm.pose(pose?.hand ?? rest, side, layout.armScale, pose?.grip ?? 0);
    });
    for (const ship of this.ships) {
      const job = ship.job;
      if (!job) {
        ship.root.rotation = quiet ? 0 : Math.sin(this.clock * 1.5 + ship.phase) * 0.025;
        continue;
      }
      const approach = progress(this.clock, job.flyAt, job.pickup);
      const arrival = followPath(ship.routes[job.dock], approach);
      const departure = progress(this.clock, job.launch, job.doneAt);
      const side = job.dock === 0 ? -1 : 1;
      const position = departure > 0 ? followPath(this.departures[job.dock], departure) : arrival;
      const zoom = flightZoom(job, this.clock, quiet);
      ship.root.position.set(position.x, position.y);
      ship.root.scale.set(this.shipScale * zoom);
      ship.root.zIndex = this.clock >= job.flyAt ? job.answeredAt + 1 : 0;
      ship.root.rotation = quiet ? 0 : side * (0.07 * Math.sin(approach * Math.PI * 2) - 0.12 * departure);
      ship.root.visible = this.clock < job.doneAt;
      ship.root.alpha = 1;
      ship.halo.alpha = 1 - progress(this.clock, job.flyAt, job.pickup);
      const pose = deliveryPose(job, this.clock, layout);
      const parcel = ship.parcel!;
      parcel.visible = this.clock < job.doneAt;
      // Keep the departing box in front of the fresh order as it lifts away.
      parcel.zIndex = this.clock >= job.liftAt ? 1 : 0;
      parcel.setFold(progress(this.clock, job.answeredAt, job.closedAt));
      const onShip = { x: ship.root.x, y: ship.root.y + 27 * layout.shipScale * zoom };
      parcel.position.set(mix(pose.box.x, onShip.x, pose.handoff), mix(pose.box.y, onShip.y, pose.handoff));
      parcel.scale.set(mix(pose.scale, layout.carryScale * 0.8 * zoom, pose.handoff));
      parcel.rotation = this.clock >= job.handoffAt ? ship.root.rotation : 0;
      ship.feedback.visible = this.clock >= job.handoffAt && this.clock < job.launch;
      ship.feedback.position.set(ship.root.x, ship.root.y - 65 * layout.shipScale);
      ship.feedback.scale.set(layout.shipScale);
      const burst = progress(this.clock, job.handoffAt, job.handoffAt + 0.55);
      ship.sparks.forEach((spark, index) => {
        spark.visible = !quiet && job.correct && burst > 0 && burst < 1;
        const angle = -Math.PI + index * Math.PI / 4;
        const distance = (38 + 42 * ease(burst)) * layout.shipScale;
        spark.position.set(ship.root.x + Math.cos(angle) * distance, ship.root.y + Math.sin(angle) * distance);
        spark.alpha = 1 - burst;
        spark.scale.set(layout.shipScale * (1 - burst * 0.5));
      });
    }
  }

  private sync() {
    if (!this.round) return;
    const completed = this.round.jobs.filter((job) => this.clock >= job.handoffAt);
    const stars = completed.reduce((total, job) => total + job.stars, 0);
    this.time.text = this.geometry.portrait ? `${this.round.time(this.clock).toFixed(1)}s` : timeLabel(this.round.time(this.clock));
    this.delivered.text = `${completed.length} / 10`;
    this.stars.text = String(stars);
    for (const value of [this.time, this.delivered, this.stars]) {
      value.scale.set(1);
      if (this.geometry.portrait) value.scale.set(Math.min(1, ((this.area.width - 200) / 3 - 10) / value.width));
    }
    this.questionCard.visible = !!this.round.question;
    if (this.round.question) {
      this.questionCard.setQuestion(this.round.question.prompt);
      this.hint.text = this.geometry.portrait ? "Tap the missing number" : "Tap the UFO with the missing number";
    }
    if (!this.round.question) {
      const latest = this.round.jobs.at(-1);
      if (latest) this.hint.text = !latest.correct ? `Let's learn: ${latest.question.solution}`
        : this.clock < latest.closedAt ? "Yummy! Let's pack your pizza."
        : this.clock < latest.liftAt ? "Picking up your pizza…"
        : this.clock < latest.handoffAt ? `Pizza for UFO ${latest.number}!`
        : "Happy flying!";
    }
  }

  private pauseGame() {
    if (this.portrait || this.mode !== "playing") return;
    this.mode = "paused";
    this.setModal("paused");
  }

  private resumeGame() {
    if (this.portrait || this.mode !== "paused") return;
    this.mode = "playing";
    this.setModal(null);
  }

  private finish() {
    if (!this.round) return;
    this.mode = "results";
    const score = this.round.score();
    if (isBetter(score, this.best)) this.best = score;
    try { localStorage.setItem("pizza-ufo-express-last", JSON.stringify(score)); } catch {}
    try { localStorage.setItem("pizza-ufo-express-best", JSON.stringify(this.best)); } catch {}
    this.playSound("end");
    this.setModal("results");
  }

  private setModal(kind: "menu" | "paused" | "results" | null) {
    this.modal.removeChildren().forEach((child) => child.destroy({ children: true }));
    this.modal.visible = kind !== null;
    if (!kind) return;
    this.modal.addChild(new Graphics().rect(0, 0, 1280, 720).fill({ color: 0x09052f, alpha: 0.65 }));
    const card = new Container();
    card.label = "card";
    card.addChild(panel(500, kind === "paused" ? 494 : 392, 0xfff1c6, 0x54230f, 24));
    const title = text(kind === "menu" ? "Ready, chef?" : kind === "paused" ? "Pizza break" : "Shift complete!", 36, 0x54230f);
    title.anchor.set(0.5, 0);
    title.position.set(250, 30);
    const body = text(kind === "menu" ? "Tap the UFO with the\nmissing number." : kind === "paused" ? "The space station is paused." : `${this.round?.score().stars ?? 0} stars\n${this.round?.score().correct ?? 0} correct orders`, 21, 0x70486a);
    body.anchor.set(0.5, 0);
    body.position.set(250, 90);
    const action = this.dialogButton(kind === "menu" ? "Start shift" : kind === "paused" ? "Keep flying" : "Fly again", "play", () => kind === "paused" ? this.resumeGame() : this.startGame(), true);
    action.position.set(45, 160);
    card.addChild(title, body, action);
    if (kind === "paused") {
      const restart = this.dialogButton("Start a new shift", "restart", () => this.startGame(), false);
      restart.position.set(45, 268);
      card.addChild(restart);
    }
    const exit = this.dialogButton("Choose a game", "home", () => this.goBack(), false);
    exit.position.set(45, kind === "paused" ? 376 : 268);
    card.addChild(exit);
    this.modal.addChild(card);
    this.layoutModal();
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

  private layoutOrientation() {
    this.orientation.removeChildren().forEach(child => child.destroy({ children: true, context: true }));
    this.orientation.visible = this.portrait;
    if (!this.portrait) return;
    const area = this.area;
    const center = area.x + area.width / 2, middle = area.y + area.height / 2;
    const shade = new Graphics().rect(area.x, area.y, area.width, area.height).fill(0x17116a);
    shade.eventMode = "static";
    const icon = new Container();
    const phone = new Graphics().roundRect(-29, -48, 58, 96, 10).fill(0xffecc1).stroke({ color: 0xd89355, width: 4 })
      .roundRect(-21, -36, 42, 65, 4).fill(0x76c7bc)
      .circle(0, 38, 3).fill(0xb16b3e);
    phone.rotation = -Math.PI / 6;
    const arrow = new Graphics().arc(0, 0, 65, -Math.PI * 0.8, Math.PI * 0.08)
      .stroke({ color: 0xffd17d, width: 6, cap: "round" })
      .poly([51, 12, 72, 13, 62, 31]).fill(0xffd17d);
    icon.addChild(phone, arrow);
    icon.position.set(center, middle - 95);
    const message = text("Turn your device\nsideways to play", 28, 0xfff1c6);
    message.anchor.set(0.5);
    message.position.set(center, middle + 15);
    const sub = text(this.mode === "playing" || this.mode === "paused" ? "Your game is paused" : "Pizzas fly in landscape", 17, 0xd5c8e5);
    sub.anchor.set(0.5);
    sub.position.set(center, middle + 88);
    const width = Math.min(260, area.width - 40);
    const exit = this.dialogButton("Choose a game", "home", () => this.goBack(), false, width, 64);
    exit.position.set(center - width / 2, middle + 140);
    this.orientation.addChild(shade, icon, message, sub, exit);
  }

  private dialogButton(label: string, icon: "play" | "restart" | "home", action: () => void, primary: boolean, width = 410, height = 88) {
    const colors = primary ? { fill: 0xef542f, stroke: 0x8d2f1d, text: 0xfff8e8 } : { fill: 0xf3d49e, stroke: 0x9a6436, text: 0x54230f };
    const control = button(label, width, height, action, colors);
    const caption = control.children.find((child): child is Text => child instanceof Text)!;
    caption.position.set(width / 2 + 16, height / 2);
    caption.style.fontSize = Math.min(24, height * 0.32);
    const glyph = new Graphics();
    if (icon === "play") glyph.poly([0, -13, 0, 13, 20, 0]).fill(colors.text);
    else if (icon === "restart") {
      glyph.arc(0, 0, 12, -Math.PI * 0.75, Math.PI * 0.8).stroke({ color: colors.text, width: 4, cap: "round" });
      glyph.poly([-14, -13, -1, -12, -11, -3]).fill(colors.text);
    } else {
      glyph.poly([-16, -2, 0, -15, 16, -2]).fill(colors.text);
      glyph.roundRect(-12, -2, 24, 15, 2).fill(colors.text);
      glyph.rect(-3, 5, 6, 8).fill(colors.fill);
    }
    glyph.position.set(width < 300 ? 26 : 38, height / 2);
    control.addChild(glyph);
    return control;
  }

  private playSound(kind: "start" | "tap" | "end") {
    if (!this.soundOn) return;
    try {
      this.audio ??= new AudioContext();
      void this.audio.resume();
      const notes = kind === "start" ? [392, 523, 659] : kind === "end" ? [784, 659, 523] : [520];
      notes.forEach((frequency, index) => {
        const oscillator = this.audio!.createOscillator();
        const gain = this.audio!.createGain();
        const at = this.audio!.currentTime + index * 0.07;
        oscillator.frequency.value = frequency;
        gain.gain.setValueAtTime(0.0001, at);
        gain.gain.exponentialRampToValueAtTime(0.04, at + 0.01);
        gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.15);
        oscillator.connect(gain).connect(this.audio!.destination);
        oscillator.start(at);
        oscillator.stop(at + 0.16);
      });
    } catch {}
  }

  private toggleSound() {
    this.soundOn = !this.soundOn;
    this.soundButton.children.filter((child): child is Text => child instanceof Text)[0].text = this.soundOn ? "♫" : "×";
  }

  private loadBest(): Score | null {
    try {
      const parsed = JSON.parse(localStorage.getItem("pizza-ufo-express-best") ?? "null") as Score | null;
      return parsed && Number.isFinite(parsed.stars) ? parsed : null;
    } catch { return null; }
  }

  private goBack() { window.location.assign(import.meta.env.BASE_URL); }

  private keydown = (event: KeyboardEvent) => {
    if (this.portrait || event.repeat || event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.key === "Escape") this.mode === "paused" ? this.resumeGame() : this.pauseGame();
    if (this.mode === "playing" && /^[0-9]$/.test(event.key)) this.choose(Number(event.key));
  };
}
