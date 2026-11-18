# Pizza Math Club

Two games for learning number bonds to ten, built with Astro 7.4, TypeScript and PixiJS 8. The Astro home page lets children choose a game and shows their most recent completed score for each.

- **Little Slice Truck:** choose the missing topping to make ten and serve as many animal customers as you can in 45 seconds. The same whole pizza is packed and handed to the customer; incorrect answers show a gentle correction.
- **UFO Express:** send ten numbered UFOs their pizzas. Pick the missing number for each equation; a correct delivery earns five stars, a mix-up earns one. The final score includes answer time, stars and a review of mix-ups.

## Run locally

Requires Node.js 22.23.4 or newer (an even-numbered supported Node release). Install and start the Astro development server:

```sh
npm install
npm run dev
```

Open the address printed by Astro. `npm run build` type-checks and builds the static site, `npm run preview` serves the build, and `npm test` checks the game models.

## Project layout

- `src/pages/index.astro`: game selector and latest scores.
- `src/pages/truck.astro` and `src/pages/ufo.astro`: game routes.
- `src/main.ts`, `src/food-truck-scene.ts`, `src/model.ts`: food truck controls, Pixi scene and game logic.
- `src/ufo/`: UFO game logic, Pixi scene, and accessible controls.
- `src/selector.ts`: reads recent scores from local storage, with a graceful fallback if storage is unavailable.
- `public/assets/ufo/`: illustrations extracted from the original `Pizza-Math-UFO-Express.html`.
- `tests/`: arithmetic, timing, scoring, pause, replay and delivery tests.

Both games can be played with touch or mouse and keyboard, support pause and reduced-motion preferences, and keep scores on the current device only. The selector shows the **last** completed score, while each game's own record remains separate. The original standalone HTML files are retained for reference.
