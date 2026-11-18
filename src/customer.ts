import { MeshPlane, Texture } from "pixi.js";

// Each illustrated pose is aligned to the same ground line at a constant scale.
const feet = [
  [245, 418],
  [224, 418],
  [208, 418],
  [244, 401],
  [226, 401],
  [213, 402],
  [252, 408],
  [226, 408],
  [210, 408],
];
const columns = 7;
const rows = 13;

export class GroundedCustomer extends MeshPlane {
  constructor(private poses: Texture[]) {
    super({ texture: poses[0], verticesX: columns, verticesY: rows });
    this.autoResize = false;
    this.scale.set(350 / 418);
  }

  animate(
    species: number,
    emotion: number,
    time: number,
    walking: boolean,
    reduced: boolean,
  ) {
    const pose = species * 3 + emotion;
    this.texture = this.poses[pose];
    const [center, ground] = feet[pose];
    const positions = this.geometry.positions;
    const sway = reduced ? 0 : Math.sin(time * 1.7) * 2.8;
    const step = reduced || !walking ? 0 : Math.sin(time * 15);
    for (let row = 0; row < rows; row++) {
      const y = (row * 418) / (rows - 1);
      const height = Math.max(0, Math.min(1, (ground - y) / 390));
      const upper = Math.max(0, (height - 0.22) / 0.78);
      const leg = Math.max(0, 1 - height / 0.25);
      for (let col = 0; col < columns; col++) {
        const x = (col * 418) / (columns - 1);
        const side = x < center ? -1 : 1;
        const vertex = (row * columns + col) * 2;
        positions[vertex] = x - center + sway * upper + step * side * leg * 4;
        positions[vertex + 1] = y - ground - Math.max(0, step * side) * leg * 4;
      }
    }
    this.geometry.getAttribute("aPosition").buffer.update();
  }
}
