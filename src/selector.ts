// Scores stay on this device; missing or blocked storage leaves the welcome text intact.
try {
  const truckRaw = localStorage.getItem("pizza-rush-make10-last");
  const truck = truckRaw === null ? null : Number(truckRaw);
  if (truck !== null && Number.isSafeInteger(truck) && truck >= 0) {
    document.getElementById("truck-score")!.textContent =
      `${truck} happy ${truck === 1 ? "friend" : "friends"}`;
  }
  const raw = localStorage.getItem("pizza-ufo-express-last");
  const ufo: unknown = raw === null ? null : JSON.parse(raw);
  if (
    ufo &&
    typeof ufo === "object" &&
    "stars" in ufo &&
    typeof ufo.stars === "number" &&
    Number.isInteger(ufo.stars) &&
    ufo.stars >= 10 &&
    ufo.stars <= 50
  ) {
    document.getElementById("ufo-score")!.textContent =
      `${ufo.stars} / 50 stars`;
  }
} catch {
  // The selector still works without storage.
}
