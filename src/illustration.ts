import { Texture } from "pixi.js";

// One illustration system for scenery, characters, food and interface icons.
export const INK = "#533d37";
export const paper = "#fff8e8";
export const svg = (w: number, h: number, art: string) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><g fill="none" stroke="${INK}" stroke-width="3.5" stroke-linejoin="round" stroke-linecap="round">${art}</g></svg>`;
export async function artTexture(source: string): Promise<Texture> {
  const img = new Image();
  img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(source)}`;
  await img.decode();
  const canvas = document.createElement("canvas");
  canvas.width = img.width * 2;
  canvas.height = img.height * 2;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Cannot prepare game illustration");
  context.drawImage(img, 0, 0, canvas.width, canvas.height);
  return Texture.from(canvas);
}
const cloud = (x: number, y: number, s = 1) =>
  `<g transform="translate(${x} ${y}) scale(${s})" stroke="none"><path d="M0 30Q-8 8 17 7 28-15 49 4 75-4 78 20q28-4 28 17H0Z" fill="#fff9e9"/><path d="M5 38h95" stroke="#e0eee1" stroke-width="5"/></g>`;
const bush = (x: number, y: number, s = 1) =>
  `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-80 26q-6-45 31-40 5-43 42-31 32-33 52 8 46-9 48 38 22-4 26 25Z" fill="#9abf88" stroke="#799c71" stroke-width="3"/><path d="M-55 0q7-10 17-7M4-27q11-3 16 5M48-6q9-1 13 7" fill="none" stroke="#c0d59e" stroke-width="7"/></g>`;
const house = (x: number, y: number, w: number, h: number, color: string) =>
  `<g transform="translate(${x} ${y})" stroke="#b7b6a0" stroke-width="3"><path d="M0 0h${w}v${h}H0Z" fill="${color}"/><path d="M-8 0 ${w / 2}-30 ${w + 8} 0Z" fill="#d5b0a0"/><path d="M-8 0H${w + 8}" fill="none" stroke="#f9e3c3" stroke-width="9"/>${[0, 1].map((r) => [0, 1, 2].map((c) => `<rect x="${16 + (c * (w - 35)) / 3}" y="${22 + r * 66}" width="28" height="39" rx="12" fill="#c6dcd5"/><path d="M${30 + (c * (w - 35)) / 3} ${24 + r * 66}v35m-12-18h24" stroke="#f7f1da" stroke-width="3"/>`).join("")).join("")}</g>`;
export const backgroundSvg = svg(
  1440,
  810,
  `
<defs><linearGradient id="sky" x2="0" y2="1"><stop stop-color="#c6e5e3"/><stop offset="1" stop-color="#f1f2d8"/></linearGradient><linearGradient id="pavement" x2="0" y2="1"><stop stop-color="#f3dfc8"/><stop offset="1" stop-color="#edceb5"/></linearGradient></defs>
<path d="M0 0h1440v810H0Z" fill="url(#sky)" stroke="none"/>
<circle cx="188" cy="113" r="57" fill="#fae3a0" stroke="none"/><circle cx="188" cy="113" r="76" fill="#fae3a0" opacity=".18" stroke="none"/>
${cloud(315, 73, 1.05)}${cloud(1150, 73, 0.8)}${cloud(70, 192, 0.55)}${cloud(646, 100, 0.65)}
<path d="M0 306q170-125 360 3 179-131 386-2 257-128 694-6v211H0Z" fill="#c7d6b3" stroke="none"/>
${house(40, 265, 154, 225, "#ead7bd")}${house(217, 300, 133, 190, "#f3e6ca")}${house(1180, 267, 169, 240, "#e5c7b0")}${house(1365, 308, 140, 190, "#f1dfc1")}
<path d="M0 443q290-18 560 7t880-8v154H0Z" fill="#b6cda1" stroke="none"/>
${bush(62, 475, 1.25)}${bush(272, 472, 0.7)}${bush(1320, 483, 1.1)}
<path d="M88 446q18-131 0-211" fill="none" stroke="#9f8064" stroke-width="31"/><path d="m88 317 62-59m-61 18-47-47" fill="none" stroke="#9f8064" stroke-width="19"/>
<path d="M-45 242q-40-106 57-130-3-85 94-78 65-45 108 25 95 8 71 90 50 91-48 114-53 55-117 10-91 44-165-31Z" fill="#91b17f" stroke="#71936d" stroke-width="4"/><path d="M-6 181q13-31 41-29m45-68q27-20 51 1m45 75q26-8 41 14" stroke="#b9ce96" stroke-width="14" fill="none"/>
<path d="M0 515h1440v295H0Z" fill="url(#pavement)" stroke="none"/>
<path d="M0 518h1440" stroke="#b9b29a" stroke-width="17"/><path d="M0 510h1440" stroke="#fff0d7" stroke-width="8"/>
<g stroke="#d8bba5" stroke-width="3"><path d="M0 638h1440M0 785h1440M160 523 78 810m348-287-31 287m286-287 11 287m259-287 60 287m230-287 111 287"/></g>
<g fill="#fff4dd" stroke="none" opacity=".6"><path d="M50 561h47v4H50Zm850 139h55v4h-55ZM1220 560h58v4h-58ZM510 741h34v4h-34Z"/></g>
<g fill="#d58d75" stroke="none"><circle cx="203" cy="489" r="4"/><circle cx="221" cy="491" r="3"/><circle cx="1295" cy="503" r="4"/></g>
`,
);
export const truckSvg = svg(
  920,
  580,
  `
<defs><linearGradient id="mint" x2="0" y2="1"><stop stop-color="#c1dace"/><stop offset="1" stop-color="#85b5a2"/></linearGradient><linearGradient id="glass" x2="0" y2="1"><stop stop-color="#b9dedb"/><stop offset="1" stop-color="#8abdbd"/></linearGradient></defs>
<ellipse cx="477" cy="537" rx="410" ry="22" fill="#6d6759" opacity=".14" stroke="none"/>
<path d="M36 153q0-48 48-48h528q45 0 59 45l73 45h65q28 0 36 32l53 157v94q0 36-35 36H71q-35 0-35-35Z" fill="url(#mint)" stroke-width="5"/>
<path d="M669 166v338M46 406h830" fill="none" stroke="#699886" stroke-width="4"/>
<path d="M82 123h526" stroke="#e0ecda" stroke-width="7"/>
<path d="M62 401h586v79H62Z" fill="#98bfa9" stroke="none"/>
<path d="M97 176h524v185H97Z" fill="#654a3d" stroke-width="5"/>
<path d="M112 186h495v166H112Z" fill="#8e6950" stroke="none"/>
<path d="M112 186h495v28H112Z" fill="#ae805c" stroke="none"/>
<g stroke="#c6a17b" stroke-width="4" fill="none"><path d="M126 265h145m-145 76h145"/></g>
<g><path d="M143 241h28v22h-28Z" fill="#efba6b"/><path d="M178 235h29v28h-29Z" fill="#d77b5c"/><path d="M216 243h34v20h-34Z" fill="#a9ba84"/><path d="M147 313h91v27h-91Z" fill="#edc68d"/><path d="m147 319 91 0m-65-6v27m34-27v27" fill="none" stroke="#fff0d2" stroke-width="3"/></g>
<path d="M528 292h56l-7 47h-42Z" fill="#dba173"/><path d="M552 291q-45-13-25-40 25 1 29 25 1-43 26-35 10 32-25 47 33-19 40 2-16 19-40 0Z" fill="#a8be7f"/>
<path d="M83 351h554v24H83Z" fill="#f4d8ab" stroke-width="4"/><path d="M92 354h536" stroke="#fff3d2" stroke-width="5"/>
<path d="M80 143h560l20 37H63Z" fill="#c95648" stroke-width="4"/>
${Array.from({ length: 10 }, (_, i) => `<path d="M${64 + i * 59} 177h59v25q-28 31-59 0Z" fill="${i % 2 ? "#fff0cf" : "#db6957"}" stroke-width="3"/>`).join("")}
<path d="M81 143h557" stroke="#eea285" stroke-width="6"/>
<g aria-label="Pizza rooftop sign">
<path d="M224 120v24m272-24v24" stroke="#648d7b" stroke-width="15"/>
<rect x="166" y="40" width="390" height="101" rx="30" fill="#a27954" stroke="none" opacity=".25"/>
<rect x="166" y="31" width="390" height="102" rx="30" fill="#d89158" stroke="#644937" stroke-width="5"/>
<rect x="171" y="26" width="380" height="99" rx="28" fill="#fff0cb" stroke="#644937" stroke-width="5"/>
<rect x="180" y="35" width="362" height="81" rx="21" fill="#fff6df" stroke="#d8ab70" stroke-width="2"/>
<path d="M200 40h320" stroke="#fffdf1" stroke-width="4"/>
<rect x="284" y="48" width="230" height="59" rx="17" fill="#bd5547" stroke="#96483d" stroke-width="2"/>
<path d="M303 54h192" stroke="#e88c6b" stroke-width="3"/>
<text x="399" y="92" text-anchor="middle" font-family="Trebuchet MS,sans-serif" font-weight="900" font-size="43" letter-spacing="3" fill="#fff4d8" stroke="none">PIZZA</text>
<circle cx="232" cy="78" r="37" fill="#d6ae74" stroke="none"/>
<circle cx="232" cy="74" r="37" fill="#f6cf78" stroke="#986744" stroke-width="3"/>
<circle cx="232" cy="74" r="31" fill="#ffe8a4" stroke="#fff4cd" stroke-width="2"/>
<g fill="#e8bd77" stroke="none"><circle cx="190" cy="75" r="3"/><circle cx="529" cy="75" r="3"/><circle cx="322" cy="113" r="2"/><circle cx="477" cy="113" r="2"/></g>
</g>
<path d="M706 217h89q13 0 19 17l30 97H706Z" fill="url(#glass)" stroke-width="5"/><path d="m722 230 31 0-31 82m41-82-33 82" stroke="#deefdf" stroke-width="9"/>
<path d="M689 360h42v10h-42Z" fill="#fff1d5"/><rect x="838" y="366" width="34" height="51" rx="14" fill="#fae19a"/><rect x="862" y="443" width="37" height="29" rx="8" fill="#e9e3d0"/>
<path d="M753 422v65m-45-36h68" stroke="#78a68f" stroke-width="3" fill="none"/>
${[190, 730].map((x) => `<circle cx="${x}" cy="496" r="59" fill="#594e47" stroke-width="5"/><circle cx="${x}" cy="496" r="35" fill="#d2bca0" stroke="#897663" stroke-width="4"/><circle cx="${x}" cy="496" r="18" fill="#f5dfb7" stroke="#ab9273" stroke-width="3"/><path d="M${x - 41} 475q8-25 34-27" stroke="#817064" stroke-width="6" fill="none"/>`).join("")}
<path d="M352 424h135q14 0 14 13v29q0 13-14 13H352q-14 0-14-13v-29q0-13 14-13Z" fill="#f2e4be" stroke="#769a82" stroke-width="3"/><path d="m385 439 31 0-15 24Z" fill="#f2c363" stroke-width="2"/><path d="M382 437h36" stroke="#b3814f" stroke-width="6"/><path d="M435 441h41m-41 12h32" stroke="#8ba78b" stroke-width="5"/>
`,
);
export const chefHeadSvg = svg(
  240,
  250,
  `
<circle cx="42" cy="115" r="28" fill="#be865b"/><circle cx="198" cy="115" r="28" fill="#be865b"/><circle cx="42" cy="115" r="15" fill="#dda477" stroke="none"/><circle cx="198" cy="115" r="15" fill="#dda477" stroke="none"/>
<path d="M38 142q-2-67 82-67t82 67q0 77-82 77T38 142Z" fill="#c99365" stroke-width="4"/><path d="M55 129q4-25 23-33" stroke="#dfad7b" stroke-width="8" fill="none"/>
<ellipse cx="120" cy="174" rx="48" ry="33" fill="#f1c995" stroke="none"/>
<ellipse cx="64" cy="164" rx="17" ry="10" fill="#e49c80" stroke="none"/><ellipse cx="176" cy="164" rx="17" ry="10" fill="#e49c80" stroke="none"/>
<path d="M110 160q10-6 20 0-1 13-10 12t-10-12Z" fill="#533d37" stroke="none"/>
<path d="M120 173v8m-17 0q17 27 34 0" fill="#b96c60" stroke-width="3"/>
<path d="M66 89V59Q31 41 55 19q15-14 37-2 25-28 51-3 36-8 44 17 7 19-16 29v29Z" fill="#fff8e8" stroke-width="4"/><path d="M67 70h102m-80-26 4 16m39-30v30m24-14-4 14" stroke="#e1d4b7" stroke-width="4" fill="none"/>
`,
);
export const chefBodySvg = svg(
  210,
  160,
  `<path d="M21 150q-5-107 84-107t84 107" fill="#fff2d8" stroke-width="4"/><path d="m50 71 55 24 55-24 11 79H39Z" fill="#d16650"/><path d="M83 110h44v24H83Z" fill="#f0b289" stroke-width="2"/><path d="m70 47 35 17 35-17-5 24-30 7-30-7Z" fill="#c65a48"/><path d="m104 77-9 28 26-2Z" fill="#d96e55" stroke-width="3"/>`,
);
export const pawSvg = svg(
  58,
  75,
  `<path d="M10 29Q8 8 29 8t21 21v22q0 20-21 20T8 51Z" fill="#c99365" stroke-width="4"/><path d="M18 49v10m11-11v13m11-14v10" fill="none" stroke="#9b684e" stroke-width="3"/><path d="M16 27q0-9 8-11" stroke="#e6b37f" stroke-width="5" fill="none"/>`,
);
export const palettes = [
  {
    fur: "#f5dec1",
    light: "#fff1d9",
    inner: "#e6a59b",
    shirt: "#cb776d",
    dark: "#a85c57",
  },
  {
    fur: "#cc986c",
    light: "#ffe1b0",
    inner: "#9c6c52",
    shirt: "#84aa98",
    dark: "#5f8577",
  },
  {
    fur: "#e5ad76",
    light: "#ffe3b1",
    inner: "#dda28e",
    shirt: "#e4b957",
    dark: "#b89143",
  },
];
export function customerHeadSvg(species: number) {
  const c = palettes[species];
  const ears =
    species === 0
      ? `<path d="M57 105Q12 9 57 9q34 0 37 91m52 0q3-91 37-91 45 0 0 96" fill="${c.fur}"/><path d="M62 82Q38 29 59 28q13 0 17 53m88 0q4-53 17-53 21 1-3 54" fill="${c.inner}" stroke="none"/>`
      : species === 1
        ? `<path d="M66 92Q-4 70 13 160q5 24 37 11m124-79q70-22 53 68-5 24-37 11" fill="#9d6e53"/>`
        : `<path d="M45 117 33 29q1-13 13-5l61 67m26 0 61-67q12-8 13 5l-12 88" fill="${c.fur}"/><path d="m52 91-6-44 35 38m78 0 35-38-6 44" fill="${c.inner}" stroke="none"/>`;
  return svg(
    240,
    250,
    `${ears}<path d="M37 143q-3-66 83-66t83 66q0 78-83 78T37 143Z" fill="${c.fur}" stroke-width="4"/>${species === 1 ? '<path d="M44 108q20-29 58-27l-8 75q-18 23-47 7Z" fill="#b47c58" stroke="none"/>' : ""}${species === 2 ? '<path d="m105 82 15 31 15-31m-94 60 22 9-22 12m157-21-22 9 22 12" stroke="#c68a5c" stroke-width="5" fill="none"/>' : ""}<ellipse cx="120" cy="178" rx="48" ry="33" fill="${c.light}" stroke="none"/><ellipse cx="62" cy="168" rx="17" ry="10" fill="#e5a194" opacity=".8" stroke="none"/><ellipse cx="178" cy="168" rx="17" ry="10" fill="#e5a194" opacity=".8" stroke="none"/><path d="m112 163 16 0q0 11-8 11t-8-11Z" fill="${species === 0 ? "#c3857a" : INK}" stroke="none"/><path d="M120 175v7" fill="none" stroke-width="3"/>${species === 2 ? '<path d="m44 169-18-4m18 15-19 4m171-15 18-4m-18 15 19 4" stroke-width="2.5"/>' : ""}<path d="M54 126q4-17 17-23" stroke="${c.light}" stroke-width="7" fill="none"/>`,
  );
}
export function customerBodySvg(species: number) {
  const c = palettes[species];
  return svg(
    170,
    150,
    `<path d="M39 16q46-15 92 0l18 114q-61 19-128 0Z" fill="${c.shirt}" stroke-width="4"/><path d="M43 19q43 23 84 0" fill="none" stroke="${c.dark}" stroke-width="7"/><path d="m65 23 19 24 20-24" fill="${c.light}" stroke-width="3"/><path d="M84 50v42" stroke="${c.dark}" stroke-width="3"/>${species === 0 ? '<path d="m83 74 8 14 16 2-11 12 3 16-16-7-14 7 2-17-11-11 16-2Z" fill="#f4d68e" stroke="#ab795e" stroke-width="2"/>' : species === 1 ? '<rect x="57" y="79" width="57" height="37" rx="12" fill="#a4c3a7" stroke="#5f8577" stroke-width="3"/><path d="M61 85h49" stroke="#d2dcb8"/>' : '<path d="M56 86h58m-50 13h42" stroke="#fff0c0" stroke-width="10"/>'}<path d="M32 127q54 13 106 0" stroke="${c.dark}" stroke-width="4" fill="none"/>`,
  );
}
export function customerArmSvg(species: number) {
  const c = palettes[species];
  return svg(
    60,
    110,
    `<path d="M12 14q18-18 36 0l4 62H7Z" fill="${c.shirt}" stroke-width="4"/><path d="M9 67h41v16q0 22-21 22T9 83Z" fill="${c.fur}" stroke-width="4"/><path d="M20 86v10m11-10v12m10-13v10" stroke="${c.inner}" stroke-width="2.5"/>`,
  );
}
export const shoeSvg = svg(
  76,
  50,
  `<path d="M19 6h35l2 13q18 3 16 21H5q-2-15 12-22Z" fill="#fff2d8" stroke-width="4"/><path d="M6 34h65" stroke="#cfb79b" stroke-width="4"/><path d="m28 15 17 2m-18 7 19 1" stroke="#a68b72" stroke-width="3"/>`,
);
