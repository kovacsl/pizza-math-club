import "./styles/game.css";
import { TruckPixiGame } from "./truck-pixi";

const host = document.querySelector<HTMLElement>("#game-root");

if (!host) throw new Error("Missing Pixi game host");

void new TruckPixiGame().mount(host);
