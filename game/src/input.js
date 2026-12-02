// Mouse and keyboard input: hit-testing against the same rectangles
// render.js draws, and the key map. The garden object lives in a
// holder so "Play again" can swap in a fresh garden without rewiring.
import { CROPS } from "./catalog.js";
import {
  freshGarden, doPlant, doWater, doRefill, doHarvest, doSellAll, doLadybug,
  doScarecrow, advanceNight,
} from "./plot.js";
import { playSound, setMuted } from "./audio.js";
import {
  bedRect, seedRowRect, toolbarButtons, wellRect, festivalAgainRect, reportOkRect,
} from "./render.js";

function inside(p, r) {
  return p.x >= r.x && p.x < r.x + r.w && p.y >= r.y && p.y < r.y + r.h;
}

function act(holder, fn) {
  const g = holder.g;
  if (g.festival || (g.report && !g.shotMode)) return;
  const r = fn(g);
  if (r) {
    g.message = r.note;
    if (r.sound) playSound(r.sound);
  }
}

function applyTool(holder, bedIdx) {
  const g = holder.g;
  if (g.tool === "plant") act(holder, (gg) => doPlant(gg, bedIdx));
  else if (g.tool === "water") act(holder, (gg) => doWater(gg, bedIdx));
  else if (g.tool === "harvest") act(holder, (gg) => doHarvest(gg, bedIdx));
  else if (g.tool === "ladybug") act(holder, (gg) => doLadybug(gg, bedIdx));
}

function endDay(holder) {
  const g = holder.g;
  if (g.festival || (g.report && !g.shotMode)) return;
  advanceNight(g);
  playSound(g.festival ? "fanfare" : "day");
}

const TOOL_NOTES = {
  plant: "Plant tool — pick a seed (1-6), click a bed.",
  water: "Water tool — click a bed to water it.",
  harvest: "Harvest tool — click a ripe crop.",
  ladybug: "Ladybug tool — click a bed with aphids (15c).",
};

function pressButton(holder, id) {
  const g = holder.g;
  if (id === "plant" || id === "water" || id === "harvest" || id === "ladybug") {
    g.tool = id;
    g.message = TOOL_NOTES[id];
    return;
  }
  if (id === "scarecrow") act(holder, doScarecrow);
  else if (id === "sell") act(holder, doSellAll);
  else if (id === "refill") act(holder, doRefill);
  else if (id === "endday") endDay(holder);
}

function moveCursor(g, key) {
  const col = g.cursor % 2;
  const row = Math.floor(g.cursor / 2);
  let c = col;
  let r = row;
  if (key === "arrowleft") c = Math.max(0, col - 1);
  if (key === "arrowright") c = Math.min(1, col + 1);
  if (key === "arrowup") r = Math.max(0, row - 1);
  if (key === "arrowdown") r = Math.min(2, row + 1);
  g.cursor = r * 2 + c;
}

export function attachInput(canvas, holder) {
  canvas.addEventListener("pointerdown", (ev) => {
    const rect = canvas.getBoundingClientRect();
    const p = {
      x: (ev.clientX - rect.left) * (canvas.width / rect.width),
      y: (ev.clientY - rect.top) * (canvas.height / rect.height),
    };
    const g = holder.g;
    if (g.festival) {
      if (inside(p, festivalAgainRect())) {
        holder.g = freshGarden(g.seed);
        holder.g.message = "A new garden year begins — Day 1, Spring.";
      }
      return;
    }
    if (g.report && !g.shotMode) {
      if (inside(p, reportOkRect())) g.report = null;
      return;
    }
    for (const b of toolbarButtons(g)) {
      if (inside(p, b)) {
        pressButton(holder, b.id);
        return;
      }
    }
    for (let i = 0; i < 6; i++) {
      if (inside(p, seedRowRect(i))) {
        g.picked = i;
        g.tool = "plant";
        g.message = CROPS[i].name + " seed selected — click a bed to plant (" + CROPS[i].seed + "c).";
        return;
      }
    }
    if (inside(p, wellRect())) {
      act(holder, doRefill);
      return;
    }
    for (let i = 0; i < 6; i++) {
      if (inside(p, bedRect(i))) {
        applyTool(holder, i);
        return;
      }
    }
  });

  window.addEventListener("keydown", (ev) => {
    const g = holder.g;
    const k = ev.key.toLowerCase();
    if (g.festival) {
      if (k === "enter" || k === " ") holder.g = freshGarden(g.seed);
      return;
    }
    if (g.report && !g.shotMode) {
      if (k === "enter" || k === "escape" || k === " ") g.report = null;
      return;
    }
    if (k >= "1" && k <= "6") {
      g.picked = Number(k) - 1;
      g.tool = "plant";
      g.message = CROPS[g.picked].name + " seed selected — click a bed to plant (" + CROPS[g.picked].seed + "c).";
    } else if (k === "w") {
      g.tool = "water";
      g.message = TOOL_NOTES.water;
    } else if (k === "h") {
      g.tool = "harvest";
      g.message = TOOL_NOTES.harvest;
    } else if (k === "l") {
      g.tool = "ladybug";
      g.message = TOOL_NOTES.ladybug;
    } else if (k === "k") {
      act(holder, doScarecrow);
    } else if (k === "x") {
      act(holder, doSellAll);
    } else if (k === "r") {
      act(holder, doRefill);
    } else if (k === "n") {
      endDay(holder);
    } else if (k === "m") {
      g.muted = !g.muted;
      setMuted(g.muted);
      g.message = g.muted ? "Sound off." : "Sound on.";
    } else if (k === "arrowleft" || k === "arrowright" || k === "arrowup" || k === "arrowdown") {
      moveCursor(g, k);
      ev.preventDefault();
    } else if (k === "enter" || k === " ") {
      applyTool(holder, g.cursor);
      ev.preventDefault();
    }
  });
}
