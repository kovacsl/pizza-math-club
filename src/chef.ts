import { Container, Graphics, MeshPlane, Texture } from "pixi.js";
import { SERVING, smoothProgress } from "./serving";

// Silhouette follows the original painted bear and keeps the truck behind it out.
export const bearOutline =
  "M905 306 C916 306 925 310 931 316 C945 301 964 307 974 324 C991 320 1009 329 1009 343 C1009 354 1002 364 989 370 L985 381 C1002 370 1018 372 1025 387 C1031 399 1025 416 1010 425 C1012 453 1002 476 979 491 C1002 495 1017 511 1015 530 C1014 545 1005 552 992 552 L817 552 C800 552 792 544 792 531 C792 514 804 498 826 491 C810 478 807 462 810 446 C812 432 818 420 827 409 C817 397 821 379 832 367 C845 353 862 354 878 367 L884 359 C870 351 867 334 877 320 C884 311 894 307 905 306 Z";
export const bearBadgeSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="790 300 250 260"><defs><clipPath id="bear-badge-clip"><path d="${bearOutline}"/></clipPath></defs><image href="${import.meta.env.BASE_URL}assets/food-truck.webp" width="1536" height="1024" clip-path="url(#bear-badge-clip)"/></svg>`;
const columns = 65,
  rows = 49;
function influence(
  x: number,
  y: number,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
) {
  return Math.max(0, 1 - ((x - cx) / rx) ** 2 - ((y - cy) / ry) ** 2) ** 2;
}
/** Local deformation animates the original bear without moving the truck. */
export class ChefScene extends Container {
  private figure = new Container();
  private image: MeshPlane;
  constructor(texture: Texture) {
    super();
    this.image = new MeshPlane({
      texture,
      verticesX: columns,
      verticesY: rows,
    });
    this.image.autoResize = false;
    const mask = new Graphics().svg(
      `<svg xmlns="http://www.w3.org/2000/svg"><path d="${bearOutline}" fill="white"/></svg>`,
    );
    this.figure.addChild(this.image, mask);
    this.image.mask = mask;
    this.figure.pivot.set(905, 550);
    this.figure.scale.set(0.78);
    this.addChild(this.figure);
  }
  animate(time: number, packingTime: number | undefined, reduced: boolean) {
    const packing = packingTime !== undefined;
    const press = packing
      ? smoothProgress(packingTime, SERVING.closeStart, SERVING.closeEnd) *
        (1 -
          smoothProgress(packingTime, SERVING.handoffStart, SERVING.handoffEnd))
      : 0;
    const nod = reduced ? 0 : Math.sin(time * 1.7) * 2.5;
    const positions = this.image.geometry.positions;
    for (let row = 0; row < rows; row++)
      for (let col = 0; col < columns; col++) {
        const x = (col * 1536) / (columns - 1),
          y = (row * 1024) / (rows - 1),
          i = (row * columns + col) * 2;
        const head = influence(x, y, 906, 421, 135, 132),
          left = influence(x, y, 834, 520, 46, 26),
          right = influence(x, y, 978, 520, 46, 26);
        const knead = reduced ? 0 : Math.sin(time * 3.2) * 3;
        positions[i] =
          x +
          (reduced ? 0 : Math.sin(time * 1.3) * 2 * head) +
          press * (left * 5 - right * 5);
        positions[i + 1] =
          y + head * nod + (left + right) * press * 4 + (left - right) * knead;
      }
    this.image.geometry.getAttribute("aPosition").buffer.update();
  }
}
