import { Container, MeshPlane, Sprite, Texture } from "pixi.js";
import { SERVING, smoothProgress } from "./serving";
import { toppingPlaces } from "./pizza";
export interface PizzaBoxArtwork {
  base: Texture;
  pizza: Texture;
  inside: Texture;
  outside: Texture;
}

/** Shared illustrated artwork keeps the order preview and physical box consistent. */
export class PizzaBox extends Container {
  private lid: MeshPlane;
  private outerLid: MeshPlane;
  private pieces: Container[] = [];
  private ingredientsOnPizza: Sprite[] = [];
  constructor(
    private ingredients: Texture[],
    private artwork: PizzaBoxArtwork,
  ) {
    super();
    const base = new Sprite(artwork.base);
    base.anchor.set(0.5, 50 / 120);
    base.width = 240;
    base.height = 120;
    const pizza = new Sprite(artwork.pizza);
    pizza.anchor.set(0.5);
    pizza.width = 172;
    pizza.height = 63;
    pizza.y = -1.5;
    this.addChild(base, pizza);
    toppingPlaces.forEach(([x, y, angle]) => {
      const plane = new Container();
      plane.position.set(x, y);
      plane.scale.y = 0.48;
      const ingredient = new Sprite(ingredients[0]);
      ingredient.anchor.set(0.5);
      ingredient.width = 40;
      ingredient.height = 40;
      ingredient.rotation = angle;
      plane.addChild(ingredient);
      this.addChild(plane);
      this.pieces.push(plane);
      this.ingredientsOnPizza.push(ingredient);
    });
    this.lid = new MeshPlane({
      texture: artwork.inside,
      verticesX: 2,
      verticesY: 2,
    });
    this.lid.autoResize = false;
    this.outerLid = new MeshPlane({ texture: artwork.outside, verticesX: 2, verticesY: 2 });
    this.outerLid.autoResize = false;
    this.addChild(this.lid, this.outerLid);
  }
  update(
    known: number,
    missing: number,
    time: number,
    answered: boolean,
    correct: boolean,
    closed: boolean,
    reduced: boolean,
  ) {
    this.pieces.forEach((piece, i) => {
      this.ingredientsOnPizza[i].texture =
        this.ingredients[(i < 3 ? known : missing) - 1];
      const [x, y] = toppingPlaces[i];
      const add =
        i < 3
          ? 1
          : answered
            ? smoothProgress(time, (i - 3) * 0.055, SERVING.toppingEnd)
            : 0;
      piece.visible = i < 3 || answered;
      piece.alpha = add;
      piece.position.set(x, y - (reduced ? 0 : 24 * (1 - add)));
    });
    const fold = closed
      ? 1
      : answered && correct
        ? smoothProgress(time, SERVING.closeStart, SERVING.closeEnd)
        : 0;
    const tipY = -96 + 131 * fold,
      tipX = 83 + 27 * fold;
    // Blend the two printed faces around the edge-on point instead of swapping textures.
    const outside = smoothProgress(tipY, -45, -27);
    this.lid.alpha = 1 - outside;
    this.outerLid.alpha = outside;
    const positions = [
      -91,
      -36,
      91,
      -36,
      -tipX,
      tipY,
      tipX,
      tipY,
    ];
    this.lid.geometry.positions.set(positions);
    this.lid.geometry.getAttribute("aPosition").buffer.update();
    this.outerLid.geometry.positions.set(positions);
    this.outerLid.geometry.getAttribute("aPosition").buffer.update();
  }
}
