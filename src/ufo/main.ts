import "../styles/game.css";
import { UfoPixiGame } from "./pixi-game";

const host = document.querySelector<HTMLElement>("#game-root");

if (!host) throw new Error("Missing Pixi game host");

void new UfoPixiGame().mount(host);
