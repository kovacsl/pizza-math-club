import { Application, Container, Graphics, Rectangle, Text } from "pixi.js";

export const DESIGN = { width: 1280, height: 720 } as const;

export type VisibleArea = Readonly<{
  x: number;
  y: number;
  width: number;
  height: number;
}>;

export class FullscreenPixiGame {
  readonly app = new Application();
  readonly root = new Container();
  private callbacks = new Set<(area: VisibleArea) => void>();
  private area: VisibleArea = { x: 0, y: 0, ...DESIGN };

  async init(host: HTMLElement, background: number) {
    await this.app.init({
      resizeTo: host,
      background,
      antialias: true,
      autoDensity: true,
      resolution: Math.min(window.devicePixelRatio || 1, 2),
      eventFeatures: {
        click: true,
        move: true,
        globalMove: false,
        wheel: false,
      },
    });
    this.app.canvas.className = "game-canvas";
    this.app.canvas.setAttribute("aria-label", "Pizza maths game");
    host.append(this.app.canvas);
    this.app.stage.addChild(this.root);
    this.app.renderer.on("resize", () => this.resize());
    this.resize();
  }

  onLayout(callback: (area: VisibleArea) => void) {
    this.callbacks.add(callback);
    callback(this.area);
    return () => this.callbacks.delete(callback);
  }

  private resize() {
    const { width, height } = this.app.screen;
    const scale = Math.max(width / DESIGN.width, height / DESIGN.height);
    this.root.scale.set(scale);
    this.root.position.set(
      (width - DESIGN.width * scale) / 2,
      (height - DESIGN.height * scale) / 2,
    );
    this.area = {
      x: -this.root.x / scale,
      y: -this.root.y / scale,
      width: width / scale,
      height: height / scale,
    };
    this.callbacks.forEach((callback) => callback(this.area));
  }
}

export function panel(
  width: number,
  height: number,
  fill: number,
  stroke = 0x533d37,
  radius = 24,
) {
  return new Graphics()
    .roundRect(0, 0, width, height, radius)
    .fill(fill)
    .stroke({ color: stroke, width: 4 });
}

export function text(value: string, size: number, color = 0x533d37) {
  return new Text({
    text: value,
    style: {
      fontFamily: "Fredoka, Nunito, system-ui, sans-serif",
      fontSize: size,
      fontWeight: "700",
      fill: color,
      align: "center",
    },
  });
}

export function button(
  label: string,
  width: number,
  height: number,
  action: () => void,
  colors: { fill: number; stroke?: number; text?: number } = { fill: 0xce6955 },
) {
  const root = new Container();
  const face = panel(width, height, colors.fill, colors.stroke ?? 0x6f332b, 18);
  const caption = text(
    label,
    Math.min(26, height * 0.46),
    colors.text ?? 0xfff8e8,
  );
  caption.anchor.set(0.5);
  caption.position.set(width / 2, height / 2);
  root.addChild(face, caption);
  root.eventMode = "static";
  root.cursor = "pointer";
  root.hitArea = new Rectangle(0, 0, width, height);
  root.on("pointertap", action);
  root.on("pointerover", () => root.scale.set(1.035));
  root.on("pointerout", () => root.scale.set(1));
  return root;
}

export function pizzaToken(value: number, radius = 38) {
  const root = new Container();
  const pizza = new Graphics()
    .circle(0, 0, radius)
    .fill(0xf5c76a)
    .stroke({ color: 0x8f5740, width: 4 })
    .circle(0, 0, radius - 8)
    .fill(0xffd780);
  const colors = [0xc95f4e, 0x7eaa69, 0xc8849f, 0xf0ca53, 0x9e7156];
  for (let i = 0; i < 5; i++) {
    const angle = (Math.PI * 2 * i) / 5 + value * 0.29;
    pizza
      .circle(
        Math.cos(angle) * radius * 0.48,
        Math.sin(angle) * radius * 0.42,
        5,
      )
      .fill(colors[(i + value) % colors.length]);
  }
  const valueText = text(String(value), radius * 0.7, 0x533d37);
  valueText.anchor.set(0.5);
  root.addChild(pizza, valueText);
  return root;
}

export const clamp = (value: number, min = 0, max = 1) =>
  Math.max(min, Math.min(max, value));
