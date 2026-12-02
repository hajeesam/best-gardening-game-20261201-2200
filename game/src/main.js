// Boot: pick the garden (a staged shot, or a fresh game), wire input,
// and paint every animation frame. The game is fully deterministic for
// a given seed; normal play uses a fresh seed unless ?seed= says otherwise.
import { freshGarden } from "./plot.js";
import { drawScene } from "./render.js";
import { attachInput } from "./input.js";
import { buildShot } from "./stage.js";

const params = new URLSearchParams(window.location.search);
const shot = params.get("shot");
const seedText = params.get("seed");
const parsedSeed = seedText === null ? NaN : Number.parseInt(seedText, 10);
const seed = Number.isFinite(parsedSeed) ? parsedSeed : shot ? 7 : Date.now() % 100000;

const canvas = document.getElementById("garden");
const ctx = canvas.getContext("2d");
const holder = { g: shot ? buildShot(shot, seed) : freshGarden(seed) };

attachInput(canvas, holder);

function frame() {
  drawScene(ctx, holder.g);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
