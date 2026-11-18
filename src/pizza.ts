const outline = "#533d37";
const arts = [
  // Tomato slice: juicy chambers, pale ribs and seeds.
  `<ellipse cx="33" cy="55" rx="23" ry="5" fill="#70534218" stroke="none"/><path d="M8 30v7c0 16 45 20 49 0v-7" fill="#bd3e30"/><circle cx="32" cy="29" r="24" fill="#f66b4b"/><circle cx="32" cy="29" r="19" fill="#ff9870" stroke="#ffc29a" stroke-width="2"/><path d="M32 12v16L18 39M32 28l15 11" fill="none" stroke="#ffddaa" stroke-width="4"/><path d="M26 16q-12 1-10 13 9 1 10-13M39 16q11 3 10 13-11 0-10-13M24 39q8 8 17 0-7-10-17 0" fill="#db4935" stroke="none"/><g fill="#ffe4a2" stroke="none"><ellipse cx="21" cy="22" rx="2" ry="3" transform="rotate(25 21 22)"/><ellipse cx="43" cy="23" rx="2" ry="3" transform="rotate(-25 43 23)"/><ellipse cx="32" cy="41" rx="3" ry="2"/></g><path d="M14 20q5-9 13-10" fill="none" stroke="#ffe1b4" stroke-width="3"/>`,
  // Mushroom: scalloped cap, shaded gills and a thick sliced stem.
  `<ellipse cx="33" cy="57" rx="21" ry="4" fill="#70534218" stroke="none"/><path d="m24 28-4 25q11 8 23-1l-5-24" fill="#fff0d0"/><path d="m33 32 2 18q-2 3-9 3" fill="none" stroke="#dcb88b" stroke-width="4"/><path d="M6 32C5 17 14 6 30 5c17-1 28 11 28 27-5 9-14 10-25 10S9 41 6 32Z" fill="#c78e60"/><path d="M8 30q22-10 48 0-1 11-23 11T8 30Z" fill="#edc49a"/><path d="m15 32 6 5m5-7 3 8m9-8-2 8m12-7-7 6" fill="none" stroke="#b17b57" stroke-width="2"/><path d="M7 29C8 12 20 5 32 6c13 0 23 10 25 23-16-5-34-5-50 0Z" fill="#b77a50"/><path d="M14 21q4-10 15-11" fill="none" stroke="#f5cca0" stroke-width="4"/><circle cx="44" cy="18" r="3" fill="#cc986e" stroke="none"/>`,
  // Pepperoni with a curled edge and speckled cured-meat texture.
  `<ellipse cx="33" cy="56" rx="24" ry="5" fill="#70534218" stroke="none"/><path d="M9 26v9c0 29 48 28 48-1v-8" fill="#a83e2e"/><circle cx="32" cy="28" r="25" fill="#d95339"/><circle cx="32" cy="28" r="20" fill="#ef7650" stroke="#b93c2b" stroke-width="2"/><g fill="#ffc59a" stroke="none"><path d="m19 14 5 1 2 5-6 3-4-4Z"/><path d="m39 13 5 3-1 5-6-1Z"/><path d="m30 27 6-2 4 5-3 5-7-1Z"/><path d="m16 34 7-2 3 6-6 4-5-3Z"/><path d="m39 42 5-5 4 4-2 6-5 1Z"/><circle cx="45" cy="28" r="2"/><circle cx="28" cy="44" r="2"/></g><path d="M13 20q4-10 16-12" fill="none" stroke="#ffae79" stroke-width="3"/>`,
  // Olive rings with an open center and a satin highlight.
  `<ellipse cx="33" cy="56" rx="25" ry="4" fill="#70534218" stroke="none"/><path fill-rule="evenodd" d="M33 6c31 0 31 49 0 49S2 6 33 6Zm0 14c-13 0-13 22 0 22s13-22 0-22Z" fill="#574736"/><path d="M14 36q3 17 20 17 17 0 22-16" fill="none" stroke="#382b25" stroke-width="4"/><path d="M17 21q4-9 13-10" fill="none" stroke="#a29973" stroke-width="4"/><path d="M41 17q8 6 6 15" fill="none" stroke="#766e4d" stroke-width="3"/>`,
  // Golden sweetcorn kernels, not a cob or a waffle.
  `<ellipse cx="32" cy="56" rx="27" ry="5" fill="#70534218" stroke="none"/><path d="M8 23q-5-15 10-17 12-1 14 15L21 38Q9 35 8 23Z" fill="#ffdc53"/><path d="M28 16Q37 3 50 14q10 10-2 24L31 34Z" fill="#ffe578"/><path d="M17 37q3-15 21-11 14 5 9 24-16 14-28 0Z" fill="#ffd14a"/><path d="M25 32q9-6 15 3M13 13q8-6 13 3M37 14q6-4 10 2" fill="none" stroke="#fff4ad" stroke-width="4"/><path d="M19 47q12 7 25-1M10 27l10 8M35 31l12 3" fill="none" stroke="#e7a735" stroke-width="3"/>`,
  // Bell-pepper cross-section with three lobes.
  `<ellipse cx="32" cy="56" rx="26" ry="4" fill="#70534218" stroke="none"/><path fill-rule="evenodd" d="M32 8C17-4 4 13 9 27-6 39 10 60 26 51c14 15 37-3 29-20C66 15 46-1 32 8Zm1 12c8-8 17-1 11 9 9 7 0 18-10 12-7 10-19 3-14-9-10-7-2-18 13-12Z" fill="#62ad4b"/><path d="M14 16q3-8 11-6M45 10q10 3 9 11M12 38q0 8 8 10" fill="none" stroke="#b6e178" stroke-width="3"/><path d="M35 44q11 6 17-7" fill="none" stroke="#3c823f" stroke-width="3"/>`,
  // Purple onion rings with contrasting inner layers.
  `<ellipse cx="32" cy="57" rx="26" ry="4" fill="#70534218" stroke="none"/><path fill-rule="evenodd" d="M32 6C-2 6-1 55 32 55S66 6 32 6Zm0 16c-13 0-14 20 0 20s13-20 0-20Z" fill="#b76daf"/><path fill-rule="evenodd" d="M32 12C7 12 7 49 32 49s25-37 0-37Zm0 7c-17 0-18 26 0 26s17-26 0-26Z" fill="#f7d8e9" stroke="#e4a6d1" stroke-width="1.5"/><path d="M13 22q5-10 16-11" fill="none" stroke="#fff1ed" stroke-width="3"/><path d="M18 49q14 9 28-2" fill="none" stroke="#884b87" stroke-width="3"/>`,
  // Juicy pineapple chunks with cut faces.
  `<ellipse cx="32" cy="57" rx="27" ry="4" fill="#70534218" stroke="none"/><path d="m7 14 23-5 7 21-24 7Z" fill="#ffdf65"/><path d="m13 37 3 10 24-7-3-10Z" fill="#dca136"/><path d="m7 14 6 23 3 10-7-22Z" fill="#efb343"/><path d="m35 31 21-8 4 24-22 8Z" fill="#ffe77c"/><path d="m38 55 4 6 20-9-2-5Z" fill="#dca136"/><path d="m13 18 12-3M41 34l11-4" fill="none" stroke="#fff8bc" stroke-width="4"/><path d="m21 21 4 7m18 13 2 7m7-9 1 6" fill="none" stroke="#efbd48" stroke-width="2"/>`,
  // A paired basil sprig with glossy leaves and veins.
  `<ellipse cx="32" cy="57" rx="23" ry="4" fill="#70534218" stroke="none"/><path d="M32 51C2 51 2 23 7 11c24 0 36 15 25 40Z" fill="#5da54a"/><path d="M30 53C21 22 39 6 58 7c8 26-3 47-28 46Z" fill="#79ba55"/><path d="M13 21q6 8 18 33L50 17" fill="none" stroke="#d0e89b" stroke-width="3"/><path d="m20 34-8-2m13 11-9-2m21-4 12-4m-8-6 10-4" fill="none" stroke="#b1d782" stroke-width="2"/><path d="m32 52-2 8" fill="none" stroke="#477a35" stroke-width="4"/><path d="M39 20q5-8 12-8" fill="none" stroke="#c8e794" stroke-width="3"/>`,
];
export const toppings = [
  "Tomato",
  "Mushroom",
  "Pepperoni",
  "Olive",
  "Corn",
  "Pepper",
  "Onion",
  "Pineapple",
  "Basil",
].map((name, i) => ({ value: i + 1, name, art: arts[i] }));
export function topping(value: number) {
  const result = toppings[value - 1];
  if (!result) throw new Error(`Unknown topping value: ${value}`);
  return result;
}
export function toppingSvg(value: number) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 64 64" aria-hidden="true"><g stroke="${outline}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">${topping(value).art}</g></svg>`;
}

export const pizzaSurface = `<defs><radialGradient id="crust"><stop stop-color="#ffdb82"/><stop offset=".8" stop-color="#edac4e"/><stop offset="1" stop-color="#c87a32"/></radialGradient><radialGradient id="cheese"><stop stop-color="#ffe995"/><stop offset="1" stop-color="#ffc956"/></radialGradient></defs><circle cx="100" cy="104" r="93" fill="#a65b2c" stroke="#76513c" stroke-width="5"/><path d="M100 7C122 4 137 14 152 21c20 6 28 22 35 39 12 17 10 35 10 50-2 22-13 35-23 49-11 19-30 24-47 30-19 9-38 7-55 1-21-3-32-17-46-31-14-14-20-34-20-52C1 85 8 68 17 51c10-19 27-30 44-35C74 9 88 5 100 7Z" fill="url(#crust)" stroke="#76513c" stroke-width="4"/><circle cx="100" cy="99" r="79" fill="#d96536" stroke="#bd6431" stroke-width="3"/><path d="M100 26c15-3 29 5 40 12 15 3 23 16 27 28 10 12 8 26 7 39 2 16-10 27-17 37-9 13-23 15-35 21-15 5-28 2-41-1-14-3-25-11-33-23-11-8-14-23-17-35-5-16 2-29 7-41 5-14 18-23 30-28 10-7 22-7 32-9Z" fill="url(#cheese)" stroke="#f9b74e" stroke-width="2"/><g fill="#bd7433" opacity=".55">${Array.from(
  { length: 17 },
  (_, i) => {
    const a = i * 2.4;
    return `<ellipse cx="${100 + 86 * Math.cos(a)}" cy="${100 + 86 * Math.sin(a)}" rx="${3 + (i % 3)}" ry="2.6" transform="rotate(${i * 25} ${100 + 86 * Math.cos(a)} ${100 + 86 * Math.sin(a)})"/>`;
  },
).join(
  "",
)}</g><path d="M28 65q9-26 34-37M89 15q23-3 39 5" fill="none" stroke="#ffe1a0" stroke-width="5" stroke-linecap="round"/><g fill="#edab45"><ellipse cx="66" cy="57" rx="5" ry="3"/><ellipse cx="131" cy="65" rx="7" ry="4"/><ellipse cx="65" cy="126" rx="7" ry="5"/><ellipse cx="127" cy="135" rx="5" ry="4"/><circle cx="95" cy="90" r="4"/><circle cx="146" cy="106" r="3"/></g><g fill="#fff0ad"><ellipse cx="85" cy="47" rx="6" ry="3"/><ellipse cx="118" cy="119" rx="8" ry="3"/><ellipse cx="53" cy="92" rx="4" ry="6"/></g>`;
export function pizzaSurfaceSvg() {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="200" height="200" viewBox="0 0 200 200">${pizzaSurface}</svg>`;
}
export const boxBase = `<defs><pattern id="liner" width="18" height="18" patternUnits="userSpaceOnUse"><rect width="18" height="18" fill="#fff4dc"/><path d="M0 0h9v9H0Zm9 9h9v9H9Z" fill="#eadbc4" opacity=".45"/></pattern></defs><ellipse cx="0" cy="48" rx="111" ry="13" fill="#653e2826"/><path d="M-91-36H91l19 72v16H-110V36Z" fill="#d1a16c" stroke="#533d37" stroke-width="4" stroke-linejoin="round"/><path d="M-91-36H91l19 72H-110Z" fill="#fff8e7" stroke="#533d37" stroke-width="4" stroke-linejoin="round"/><path d="M-84-29H84l15 57H-99Z" fill="url(#liner)" stroke="#d8bd96" stroke-width="2"/><path d="m-91-36 7 7-15 57-11 8m201-72-7 7 15 57 11 8" fill="none" stroke="#c69761" stroke-width="2"/><path d="M-107 37h214v12H-107Z" fill="#f9ebcf"/>${Array.from({ length: 11 }, (_, i) => `<path d="m${-106 + i * 20} 38h10v10h-10Z" fill="#cb6c55"/>`).join("")}<path d="M-17 36h34v9H-17Z" fill="#fff3d9" stroke="#765036" stroke-width="2"/><path d="M-104 52h208" stroke="#ab784d" stroke-width="2"/><path d="M-87-33H87" stroke="#fffdf1" stroke-width="3"/>`;
export function boxBaseSvg() {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="240" height="120" viewBox="-120 -50 240 120">${boxBase}</svg>`;
}
export function boxLidSvg(outside: boolean) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="240" height="120" viewBox="0 0 240 120"><rect x="3" y="3" width="234" height="114" rx="8" fill="${outside ? "#fff3d7" : "#e8c79a"}" stroke="#533d37" stroke-width="5"/><rect x="11" y="11" width="218" height="98" rx="5" fill="none" stroke="${outside ? "#ce7058" : "#c49b68"}" stroke-width="2"/>${outside ? '<path d="M17 17h206v12H17Zm0 74h206v12H17Z" fill="#ce7058"/><ellipse cx="120" cy="60" rx="57" ry="29" fill="#f4dc9f" stroke="#75462c" stroke-width="2"/><path d="m90 46 59 0-29 37Z" fill="#ffd46a" stroke="#75462c" stroke-width="3"/><path d="M90 46q29-10 59 0" fill="none" stroke="#d18a39" stroke-width="9" stroke-linecap="round"/><g fill="#d65a41" stroke="#9d442f" stroke-width="1.5"><circle cx="109" cy="54" r="5"/><circle cx="132" cy="54" r="5"/><circle cx="121" cy="67" r="4"/></g><path d="M48 51q-15-11-12 7 9 13 19 12-2-13-7-19Zm144 0q15-11 12 7-9 13-19 12 2-13 7-19Z" fill="#7da451" stroke="#637843" stroke-width="2"/>' : '<path d="M19 94h202M19 98h202" stroke="#ba915e" stroke-width="1.5"/><path d="m111 43 9 8 9-8q13 8-9 24-22-16-9-24Z" fill="#c29361" opacity=".65"/>'}<path d="M17 7h206" stroke="#fff9e9" stroke-width="3" stroke-linecap="round"/></svg>`;
}
export const toppingPlaces = [
  [-32, -12, -0.22],
  [-47, 6, 0.18],
  [-9, 10, -0.1],
  [25, -12, 0.15],
  [45, 4, -0.2],
  [20, 17, 0.3],
] as const;
export function recipeSvg(known: number, missing?: number) {
  const piece = (value: number, index: number) => {
    const [x, y, a] = toppingPlaces[index];
    return `<g transform="translate(${x} ${y}) scale(.48 .18) rotate(${(a * 180) / Math.PI})"><g transform="translate(-32 -32)" stroke="${outline}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">${topping(value).art}</g></g>`;
  };
  return `<svg viewBox="-120 -105 240 172" aria-hidden="true"><path d="M-91-36-83-96H83l8 60Z" fill="#efd0a4" stroke="#533d37" stroke-width="4"/><path d="M-80-44-74-87H74l6 43Z" fill="none" stroke="#c39b68" stroke-width="2"/>${boxBase}<svg x="-86" y="-33" width="172" height="63" viewBox="0 0 200 200" preserveAspectRatio="none">${pizzaSurface}</svg>${[0, 1, 2].map((i) => piece(known, i)).join("")}${missing ? [3, 4, 5].map((i) => piece(missing, i)).join("") : '<ellipse cx="32" cy="5" rx="23" ry="12" fill="#fff0b9" stroke="#b58b57" stroke-width="2" stroke-dasharray="4 3"/><text x="32" y="12" text-anchor="middle" font-size="21" font-family="sans-serif" font-weight="bold" fill="#89613d">?</text>'}</svg>`;
}
