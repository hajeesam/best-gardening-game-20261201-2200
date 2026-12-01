// Boot and the one loop: input is read every frame, the garden advances in
// fixed 1/60 s steps (several in a slow frame, none in a fast one), and the
// painter draws what is there. The game moves between four screens: title,
// play, paused and the Harvest Festival.
//
// ?seed=N fixes the garden's weather, pests and market. ?shot=spring|summer|
// autumn|festival (with &seed=N) stages that scene instead of running the loop,
// paints it twice and sets window.__shotReady for a screenshot.

import { BEST_KEY, CROPS, SCREENS, STEP } from './tuning.js';
import { createRng } from './rng.js';
import { createGarden } from './garden.js';
import { createControls } from './controls.js';
import { createSounds } from './sounds.js';
import {
  LAYOUT, TOOL_BASKET, TOOL_CAN, TOOL_LADYBUG, TOOL_SCARECROW, TOOL_SEED,
  createPainter,
} from './paint.js';
import { stageScene } from './scenes.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped, not replayed. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const garden = createGarden(createRng(seed));
const painter = createPainter(canvas);
const sounds = createSounds();

let tool = TOOL_SEED('carrot');
let hoverBed = -1;

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best score then lasts this visit only.
  }
}

function runShot(name) {
  const scene = stageScene(name, garden);
  tool = scene.tool;
  let painted = 0;
  function paint() {
    painter.draw(garden.state, { screen: scene.screen, tool, hoverBed: -1, best: scene.best, score: garden.score() });
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const controls = createControls(canvas);
  let screen = SCREENS.title;
  let best = readBest();

  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    garden.reset();
    screen = SCREENS.play;
    announce('Playing. Plant seeds, water them, and grow the Golden Pumpkin by Day 40.');
  }

  function endGame() {
    screen = SCREENS.festival;
    const score = garden.score();
    if (score > best) {
      best = score;
      saveBest(best);
    }
    if (garden.state.festival === 'won') sounds.festival();
    announce(garden.state.festival === 'won' ? `Festival champion! Score ${score}.` : `The festival passed. Score ${score}.`);
  }

  function bedAt(x, y) {
    for (let i = 0; i < LAYOUT.beds.length; i += 1) {
      const r = LAYOUT.beds[i];
      if (x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h) return i;
    }
    return -1;
  }

  function useToolOnBed(index) {
    const state = garden.state;
    const bed = state.beds[index];
    if (bed.dead) {
      if (garden.clearDead(index)) sounds.plant();
      return;
    }
    if (tool === TOOL_CAN) {
      if (garden.water(index)) sounds.water();
      else sounds.bad();
    } else if (tool === TOOL_BASKET) {
      if (garden.harvest(index)) sounds.harvest();
      else sounds.bad();
    } else if (tool === TOOL_LADYBUG) {
      if (garden.buyLadybug(index)) sounds.coin();
      else sounds.bad();
    } else if (tool === TOOL_SCARECROW) {
      if (garden.buyScarecrow()) sounds.coin();
      else sounds.bad();
    } else if (tool.startsWith('seed:')) {
      if (garden.plant(index, tool.slice(5))) sounds.plant();
      else sounds.bad();
    }
  }

  function handleClick(click) {
    sounds.unlock();
    const { x, y } = click;
    if (screen === SCREENS.title) { startGame(); return; }
    if (screen === SCREENS.festival) { startGame(); return; }
    if (screen === SCREENS.paused) { screen = SCREENS.play; return; }
    // Left panel: seed shop rows buy one seed each.
    for (let i = 0; i < LAYOUT.seedRows.length; i += 1) {
      const r = LAYOUT.seedRows[i];
      if (x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h) {
        if (garden.buySeed(CROPS[i].id)) sounds.coin();
        else sounds.bad();
        return;
      }
    }
    const sell = LAYOUT.sellButton;
    if (x >= sell.x && x < sell.x + sell.w && y >= sell.y && y < sell.y + sell.h) {
      if (garden.sellAll()) sounds.coin();
      else sounds.bad();
      return;
    }
    const sc = LAYOUT.scarecrowButton;
    if (x >= sc.x && x < sc.x + sc.w && y >= sc.y && y < sc.y + sc.h) {
      if (garden.buyScarecrow()) sounds.coin();
      else sounds.bad();
      return;
    }
    const well = LAYOUT.well;
    if (x >= well.x && x < well.x + well.w && y >= well.y && y < well.y + well.h) {
      if (garden.refillCan()) sounds.water();
      return;
    }
    const end = LAYOUT.endDayButton;
    if (x >= end.x && x < end.x + end.w && y >= end.y && y < end.y + end.h) {
      garden.endDay();
      if (garden.state.festival) endGame();
      return;
    }
    for (let i = 0; i < LAYOUT.toolSlots.length; i += 1) {
      const slot = LAYOUT.toolSlots[i];
      if (x >= slot.x && x < slot.x + slot.w && y >= slot.y && y < slot.y + slot.h) {
        tool = i < CROPS.length ? TOOL_SEED(CROPS[i].id)
          : i === CROPS.length ? TOOL_CAN
          : i === CROPS.length + 1 ? TOOL_BASKET
          : i === CROPS.length + 2 ? TOOL_LADYBUG
          : TOOL_SCARECROW;
        return;
      }
    }
    const bed = bedAt(x, y);
    if (bed >= 0) useToolOnBed(bed);
  }

  function handleKeys() {
    for (const code of controls.takeKeys()) {
      sounds.unlock();
      if (code === 'Space' || code === 'Enter') {
        if (screen === SCREENS.title || screen === SCREENS.festival) startGame();
        else if (screen === SCREENS.paused) screen = SCREENS.play;
        else if (screen === SCREENS.play) {
          garden.endDay();
          if (garden.state.festival) endGame();
        }
        continue;
      }
      if (code === 'KeyP') {
        if (screen === SCREENS.play) { screen = SCREENS.paused; announce('Paused.'); }
        else if (screen === SCREENS.paused) screen = SCREENS.play;
        continue;
      }
      if (code === 'KeyM') {
        const muted = sounds.toggleMute();
        announce(muted ? 'Sound off.' : 'Sound on.');
        continue;
      }
      if (screen !== SCREENS.play) continue;
      if (code.startsWith('Digit')) {
        const n = Number.parseInt(code.slice(5), 10);
        if (n >= 1 && n <= CROPS.length) tool = TOOL_SEED(CROPS[n - 1].id);
      } else if (code === 'KeyW') tool = TOOL_CAN;
      else if (code === 'KeyH') tool = TOOL_BASKET;
      else if (code === 'KeyL') tool = TOOL_LADYBUG;
      else if (code === 'KeyS') tool = TOOL_SCARECROW;
      else if (code === 'KeyR') {
        if (garden.refillCan()) sounds.water();
      }
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleKeys();
    let click;
    while ((click = controls.takeClick()) !== null) handleClick(click);
    // Hover highlight follows the mouse.
    hoverBed = screen === SCREENS.play && controls.mouse.inside ? bedAt(controls.mouse.x, controls.mouse.y) : -1;
    garden.step(dt);
    painter.draw(garden.state, { screen, tool, hoverBed, best, score: garden.score() });
  }

  let last = performance.now();

  // Leaving the tab pauses a running game rather than letting a day pass unseen.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREENS.play) {
      screen = SCREENS.paused;
      announce('Paused.');
    }
  });

  announce("Mira's Harvest. Press Space or click to start.");
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
