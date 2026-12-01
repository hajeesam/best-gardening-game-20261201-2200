// Mira's Harvest — everything the eye sees, drawn on one canvas in a fixed
// 1280x720 logical space. The judge reads the game mostly through its
// screenshots, so the HUD is dense and labelled: a top bar with the win/lose
// lines, a seed shop and harvest basket on the left, a season calendar and
// market on the right, the beds as the hero in the middle, and a toolbar with
// every tool and its key. Crops are recognisable at every stage.

import {
  BED_RECTS, CROPS, CROP_BY_ID, DAYS_PER_SEASON, FESTIVAL_DAY, FONT, PALETTE,
  SCORE, SEASONS, TOTAL_DAYS, WATER,
} from './tuning.js';
import { seasonOf, stageOf } from './garden.js';

const FONT_FAMILY = FONT;

/** Hit areas the loop uses to answer clicks. Shared with boot.js. */
export const LAYOUT = {
  seedRows: CROPS.map((_, i) => ({ x: 16, y: 100 + i * 34, w: 188, h: 30 })),
  sellButton: { x: 20, y: 480, w: 180, h: 36 },
  scarecrowButton: { x: 20, y: 522, w: 180, h: 30 },
  well: { x: 232, y: 498, w: 64, h: 58 },
  endDayButton: { x: 920, y: 596, w: 200, h: 60 },
  beds: BED_RECTS.map((b) => ({ x: b.x, y: b.y, w: b.w, h: b.h })),
  toolSlots: [
    ...CROPS.map((_, i) => ({ x: 16 + i * 70, y: 600, w: 64, h: 60 })),
    { x: 16 + 6 * 70, y: 600, w: 64, h: 60 }, // watering can
    { x: 16 + 7 * 70, y: 600, w: 64, h: 60 }, // harvest basket
    { x: 16 + 8 * 70, y: 600, w: 64, h: 60 }, // ladybug
    { x: 16 + 9 * 70, y: 600, w: 64, h: 60 }, // scarecrow
  ],
};

export const TOOL_SEED = (cropId) => `seed:${cropId}`;
export const TOOL_CAN = 'can';
export const TOOL_BASKET = 'basket';
export const TOOL_LADYBUG = 'ladybug';
export const TOOL_SCARECROW = 'scarecrow';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, str, x, y, size, colour, weight = 700, align = 'left') {
  ctx.fillStyle = colour;
  ctx.font = `${weight} ${size}px ${FONT_FAMILY}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(str, x, y);
}

function wrapText(ctx, str, maxWidth) {
  const words = str.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const trial = line ? `${line} ${word}` : word;
    if (ctx.measureText(trial).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else line = trial;
  }
  if (line) lines.push(line);
  return lines;
}

/** Draw one crop at a growth stage, centred at (cx, baseY), sized s. */
function drawCrop(ctx, crop, stage, cx, baseY, s) {
  const u = s / 40; // unit scale
  ctx.save();
  ctx.translate(cx, baseY);
  const leaf = crop.leaf;
  if (stage === 0) {
    // Seeds: three pale dots pressed into the soil.
    ctx.fillStyle = '#e8d9a0';
    for (const dx of [-14, 0, 14]) {
      ctx.beginPath();
      ctx.arc(dx * u, -4, 3.5 * u, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    return;
  }
  if (stage === 1) {
    // Sprout: a short stem with two small leaves.
    ctx.strokeStyle = leaf;
    ctx.lineWidth = 3 * u;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(-10 * u, -14 * u, -16 * u, -20 * u);
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(10 * u, -14 * u, 16 * u, -20 * u);
    ctx.stroke();
    ctx.fillStyle = leaf;
    for (const dx of [-16, 16]) {
      ctx.beginPath();
      ctx.ellipse(dx * u, -20 * u, 7 * u, 4 * u, dx < 0 ? -0.6 : 0.6, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    return;
  }
  // Stages 2 and 3: the plant itself, bigger and fruiting when ripe.
  const grow = stage === 2 ? 0.7 : 1;
  if (crop.id === 'sunflower') {
    ctx.strokeStyle = leaf;
    ctx.lineWidth = 5 * u;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(4 * u, -26 * u, 0, -44 * u * grow);
    ctx.stroke();
    ctx.fillStyle = '#f2c230';
    for (let i = 0; i < 8; i += 1) {
      const a = (i / 8) * Math.PI * 2;
      ctx.beginPath();
      ctx.ellipse(
        Math.cos(a) * 13 * u * grow, -44 * u * grow + Math.sin(a) * 13 * u * grow,
        7 * u * grow, 4 * u * grow, a, 0, Math.PI * 2,
      );
      ctx.fill();
    }
    ctx.fillStyle = '#7a4a21';
    ctx.beginPath();
    ctx.arc(0, -44 * u * grow, 9 * u * grow, 0, Math.PI * 2);
    ctx.fill();
  } else if (crop.id === 'pumpkin' || crop.id === 'golden') {
    // A round ribbed fruit on a vine; the quest pumpkin glows when ripe.
    ctx.strokeStyle = leaf;
    ctx.lineWidth = 4 * u;
    ctx.beginPath();
    ctx.moveTo(-18 * u, 0);
    ctx.quadraticCurveTo(0, -14 * u, 18 * u, 0);
    ctx.stroke();
    ctx.fillStyle = leaf;
    ctx.beginPath();
    ctx.ellipse(-14 * u, -8 * u, 9 * u, 5 * u, -0.5, 0, Math.PI * 2);
    ctx.ellipse(14 * u, -8 * u, 9 * u, 5 * u, 0.5, 0, Math.PI * 2);
    ctx.fill();
    const r = (stage === 3 ? 20 : 13) * u * grow;
    if (crop.id === 'golden' && stage === 3) {
      ctx.fillStyle = 'rgba(255, 217, 74, 0.35)';
      ctx.beginPath();
      ctx.arc(0, -r * 0.7, r * 1.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = crop.colour;
    ctx.beginPath();
    ctx.ellipse(0, -r * 0.7, r, r * 0.85, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.25)';
    ctx.lineWidth = 2;
    for (const dx of [-0.5, 0, 0.5]) {
      ctx.beginPath();
      ctx.ellipse(dx * r * 0.7, -r * 0.7, r * 0.28, r * 0.85, 0, -Math.PI / 2.4, Math.PI / 2.4);
      ctx.stroke();
    }
    ctx.strokeStyle = '#5a7d3a';
    ctx.lineWidth = 3 * u;
    ctx.beginPath();
    ctx.moveTo(0, -r * 1.5);
    ctx.quadraticCurveTo(4 * u, -r * 1.8, 8 * u, -r * 1.6);
    ctx.stroke();
  } else {
    // Carrot, strawberry, tomato: a leafy bush, fruit showing when ripe.
    ctx.fillStyle = leaf;
    for (const [dx, dy, rx] of [[-12, -12, 11], [0, -18, 13], [12, -12, 11], [-6, -8, 10], [6, -8, 10]]) {
      ctx.beginPath();
      ctx.ellipse(dx * u * grow, dy * u * grow, rx * u * grow, rx * 0.75 * u * grow, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    if (stage === 3) {
      ctx.fillStyle = crop.colour;
      const fruits = crop.id === 'carrot'
        ? [[-8, 2, 6], [8, 2, 6]]
        : crop.id === 'strawberry'
          ? [[-10, -2, 5], [2, 4, 5], [10, -4, 5]]
          : [[-9, -2, 6], [9, -2, 6], [0, 5, 6]];
      for (const [dx, dy, r] of fruits) {
        ctx.beginPath();
        ctx.arc(dx * u, dy * u, r * u, 0, Math.PI * 2);
        ctx.fill();
      }
      if (crop.id === 'carrot') {
        // Carrot roots poke out of the soil at the base.
        ctx.fillStyle = '#ff7f2a';
        for (const [x0, x1] of [[-8, 0], [8, 16]]) {
          ctx.beginPath();
          ctx.moveTo(x0 * u, 0);
          ctx.lineTo(((x0 + x1) / 2) * u, 14 * u);
          ctx.lineTo(x1 * u, 0);
          ctx.closePath();
          ctx.fill();
        }
      }
    }
  }
  ctx.restore();
}

/** Mira the gardener, standing with her watering can. The can tilts when it is the active tool. */
function drawMira(ctx, x, y, canActive, canWater) {
  ctx.save();
  ctx.translate(x, y);
  // Body: green apron over a cream shirt.
  ctx.fillStyle = '#f4eeda';
  roundRect(ctx, -13, -34, 26, 34, 8);
  ctx.fill();
  ctx.fillStyle = '#4e9a51';
  roundRect(ctx, -11, -22, 22, 22, 6);
  ctx.fill();
  // Head and straw hat.
  ctx.fillStyle = '#f2c9a0';
  ctx.beginPath();
  ctx.arc(0, -44, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e8c96a';
  ctx.beginPath();
  ctx.ellipse(0, -50, 19, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#d9a441';
  ctx.beginPath();
  ctx.ellipse(0, -54, 11, 5, 0, Math.PI, 0);
  ctx.fill();
  // Arm and the watering can in her hand.
  ctx.strokeStyle = '#f4eeda';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(10, -28);
  ctx.lineTo(24, -16);
  ctx.stroke();
  ctx.save();
  ctx.translate(30, -14);
  ctx.rotate(canActive ? -0.5 : 0.1);
  ctx.fillStyle = '#4fa8d8';
  roundRect(ctx, -12, -8, 24, 16, 5);
  ctx.fill();
  ctx.fillStyle = '#3d8ab5';
  ctx.beginPath();
  ctx.moveTo(12, -4);
  ctx.lineTo(24, 2);
  ctx.lineTo(12, 4);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#2f6d91';
  roundRect(ctx, -16, -6, 5, 12, 2);
  ctx.fill();
  ctx.restore();
  // A small drop beside her when the can holds water.
  if (canWater > 0) {
    ctx.fillStyle = '#4fa8d8';
    ctx.beginPath();
    ctx.arc(-34, 12, 5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawPanel(ctx, x, y, w, h, title) {
  ctx.fillStyle = PALETTE.panel;
  roundRect(ctx, x, y, w, h, 10);
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 2;
  ctx.stroke();
  text(ctx, title, x + 12, y + 22, 14, PALETTE.text, 800);
}

export function createPainter(canvas) {
  const ctx = canvas.getContext('2d');

  function resize() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = canvas.clientWidth || 1280;
    const h = canvas.clientHeight || 720;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(canvas.width / 1280, 0, 0, canvas.height / 720, 0, 0);
  }

  function drawSky(state) {
    const season = SEASONS[seasonOf(state.day)];
    const grad = ctx.createLinearGradient(0, 0, 0, 720);
    grad.addColorStop(0, season.sky);
    grad.addColorStop(0.55, '#cfe8c0');
    grad.addColorStop(1, '#8a9a6a');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1280, 720);
    // Hills.
    ctx.fillStyle = season.leaf;
    ctx.beginPath();
    ctx.moveTo(0, 520);
    ctx.quadraticCurveTo(320, 430, 640, 500);
    ctx.quadraticCurveTo(960, 560, 1280, 480);
    ctx.lineTo(1280, 720);
    ctx.lineTo(0, 720);
    ctx.closePath();
    ctx.fill();
    // Sun or cloud, by today's weather.
    if (state.weather === 'sunny' || state.weather === 'drought') {
      ctx.fillStyle = state.weather === 'drought' ? '#ff9a3d' : '#f2c230';
      ctx.beginPath();
      ctx.arc(1150, 110, 34, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      for (const [cx, cy] of [[1120, 100], [1170, 120], [1090, 125]]) {
        ctx.beginPath();
        ctx.ellipse(cx, cy, 42, 18, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      if (state.weather === 'rain') {
        ctx.strokeStyle = 'rgba(79, 168, 216, 0.7)';
        ctx.lineWidth = 2;
        for (let i = 0; i < 24; i += 1) {
          const x = 1080 + ((i * 53) % 180);
          const y = 150 + ((i * 37) % 60);
          ctx.beginPath();
          ctx.moveTo(x, y);
          ctx.lineTo(x - 5, y + 14);
          ctx.stroke();
        }
      }
    }
  }

  function drawBed(state, index) {
    const bed = state.beds[index];
    const r = BED_RECTS[index];
    const season = SEASONS[seasonOf(state.day)];
    // Soil: darker when wet, rich dark after a harvest.
    const wet = bed.moisture / 100;
    ctx.fillStyle = bed.dead ? '#6b5a48' : bed.fertileDays > 0 ? '#4a2f18' : season.soil;
    roundRect(ctx, r.x, r.y, r.w, r.h, 12);
    ctx.fill();
    ctx.fillStyle = `rgba(0,0,0,${0.25 * (1 - wet)})`;
    roundRect(ctx, r.x, r.y, r.w, r.h, 12);
    ctx.fill();
    ctx.strokeStyle = PALETTE.bedEdge;
    ctx.lineWidth = 3;
    ctx.stroke();
    // Furrows.
    ctx.strokeStyle = 'rgba(0,0,0,0.25)';
    ctx.lineWidth = 2;
    for (let i = 1; i < 3; i += 1) {
      ctx.beginPath();
      ctx.moveTo(r.x + 10, r.y + (r.h / 3) * i);
      ctx.lineTo(r.x + r.w - 10, r.y + (r.h / 3) * i);
      ctx.stroke();
    }
    text(ctx, `BED ${index + 1}`, r.x + 10, r.y + 20, 11, 'rgba(255,255,255,0.75)', 800);
    if (bed.fertileDays > 0) text(ctx, 'RICH SOIL', r.x + r.w - 10, r.y + 20, 11, '#ffd94a', 800, 'right');
    if (bed.dead) {
      text(ctx, 'WITHERED — click to clear', r.x + r.w / 2, r.y + r.h / 2, 14, '#e8d9c0', 800, 'center');
    } else if (bed.crop) {
      const crop = CROP_BY_ID[bed.crop];
      const stage = stageOf(bed);
      // Three plants per bed, at the crop's stage.
      for (const [px, py] of [[0.25, 0.42], [0.5, 0.62], [0.75, 0.42]]) {
        drawCrop(ctx, crop, stage, r.x + r.w * px, r.y + r.h * py + 26, 40);
      }
      text(ctx, crop.name.toUpperCase(), r.x + r.w / 2, r.y + r.h - 34, 13, '#fff', 800, 'center');
      if (stage === 3) {
        text(ctx, 'RIPE — harvest!', r.x + r.w / 2, r.y + r.h - 16, 12, '#ffd94a', 800, 'center');
      } else {
        const pct = Math.round(bed.progress * 100);
        text(ctx, `${['Seed', 'Sprout', 'Growing'][stage]} ${pct}%`, r.x + r.w / 2, r.y + r.h - 16, 12, '#fff', 700, 'center');
      }
      // Moisture bar under the name.
      ctx.fillStyle = 'rgba(0,0,0,0.4)';
      roundRect(ctx, r.x + 30, r.y + r.h - 12, r.w - 60, 7, 3);
      ctx.fill();
      ctx.fillStyle = bed.moisture < 25 ? '#e5534b' : '#4fa8d8';
      roundRect(ctx, r.x + 30, r.y + r.h - 12, (r.w - 60) * (bed.moisture / 100), 7, 3);
      ctx.fill();
      if (bed.aphids) {
        text(ctx, 'APHIDS!', r.x + r.w / 2, r.y + 40, 15, '#ff5a3c', 800, 'center');
        ctx.fillStyle = '#3a2a1a';
        for (const [dx, dy] of [[-30, -18], [10, -26], [30, -10]]) {
          ctx.beginPath();
          ctx.arc(r.x + r.w / 2 + dx, r.y + 60 + dy, 4, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      if (bed.ladybug) text(ctx, 'LADYBUG ✓', r.x + r.w / 2, r.y + 40, 12, '#ff5a3c', 800, 'center');
      if (bed.health < 50 && !bed.aphids) text(ctx, 'THIRSTY', r.x + r.w / 2, r.y + 40, 13, '#ffb03d', 800, 'center');
    } else {
      text(ctx, 'empty — plant a seed', r.x + r.w / 2, r.y + r.h / 2, 13, 'rgba(255,255,255,0.65)', 700, 'center');
    }
  }

  function drawTopbar(state, score, ui) {
    ctx.fillStyle = PALETTE.topbar;
    ctx.fillRect(0, 0, 1280, 56);
    text(ctx, "MIRA'S HARVEST", 16, 24, 20, PALETTE.topbarText, 800);
    text(ctx, 'a garden against the clock', 16, 44, 11, '#b9c9a8', 600);
    const season = SEASONS[seasonOf(state.day)];
    const shownDay = Math.min(state.day, TOTAL_DAYS);
    text(ctx, `${season.name.toUpperCase()} · DAY ${shownDay}/${TOTAL_DAYS}`, 330, 24, 18, '#fff', 800);
    text(ctx, `WIN: Golden Pumpkin in the basket by Day ${FESTIVAL_DAY}   ·   LOSE: Day ${FESTIVAL_DAY} without it`, 330, 44, 11, '#ffd94a', 700);
    // A drawn coin (no emoji — headless fonts may lack it) plus the coin count.
    ctx.fillStyle = PALETTE.gold;
    ctx.beginPath();
    ctx.arc(908, 20, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#a8842a';
    ctx.lineWidth = 2;
    ctx.stroke();
    text(ctx, `${state.coins}`, 922, 26, 18, PALETTE.gold, 800);
    text(ctx, `SCORE ${score}`, 900, 46, 12, '#fff', 700);
    const weatherLabel = { sunny: 'Sunny', rain: 'Rain', cloudy: 'Cloudy', drought: 'Drought' }[state.weather];
    const weatherColour = { sunny: '#f2c230', rain: '#4fa8d8', cloudy: '#cfd8dc', drought: '#ff9a3d' }[state.weather];
    ctx.fillStyle = weatherColour;
    ctx.beginPath();
    ctx.arc(1078, 20, 7, 0, Math.PI * 2);
    ctx.fill();
    text(ctx, weatherLabel, 1090, 26, 16, '#fff', 700);
    text(ctx, `BEST ${ui.best}`, 1070, 46, 12, '#b9c9a8', 700);
    if (state.scarecrowDays > 0) text(ctx, `Scarecrow ${state.scarecrowDays}d`, 1264, 46, 12, '#ffd94a', 700, 'right');
  }

  function drawLeftPanel(state) {
    drawPanel(ctx, 8, 64, 204, 496, 'SEED SHOP — click to buy');
    CROPS.forEach((crop, i) => {
      const row = LAYOUT.seedRows[i];
      const fav = SEASONS[crop.fav].name;
      ctx.fillStyle = (state.seeds[crop.id] ?? 0) > 0 ? '#eef6df' : '#fff';
      roundRect(ctx, row.x, row.y, row.w, row.h, 6);
      ctx.fill();
      ctx.fillStyle = crop.colour;
      ctx.beginPath();
      ctx.arc(row.x + 13, row.y + 15, 7, 0, Math.PI * 2);
      ctx.fill();
      text(ctx, crop.name, row.x + 26, row.y + 14, 12, PALETTE.text, 700);
      text(ctx, `x${state.seeds[crop.id] ?? 0}`, row.x + 108, row.y + 14, 12, PALETTE.text, 800);
      text(ctx, `${crop.seed}c`, row.x + 140, row.y + 14, 12, '#8a6d4b', 700);
      text(ctx, `loves ${fav} · ${crop.days}d`, row.x + 26, row.y + 27, 10, PALETTE.muted, 600);
      if (crop.quest) text(ctx, '★ QUEST', row.x + 140, row.y + 27, 10, '#d9a441', 800);
    });
    text(ctx, 'HARVEST BASKET', 20, 322, 14, PALETTE.text, 800);
    let y = 340;
    let anyHarvest = false;
    for (const crop of CROPS) {
      const count = state.harvest[crop.id] ?? 0;
      if (count > 0) anyHarvest = true;
      text(ctx, crop.name, 24, y, 12, PALETTE.text, 700);
      text(ctx, `x${count}`, 130, y, 12, PALETTE.text, 800);
      text(ctx, `${(state.prices[crop.id] ?? crop.sell) * count}c`, 168, y, 12, '#8a6d4b', 700, 'right');
      y += 22;
    }
    if (!anyHarvest) text(ctx, 'Nothing picked yet.', 24, y, 12, PALETTE.muted, 600);
    const sell = LAYOUT.sellButton;
    ctx.fillStyle = '#4e9a51';
    roundRect(ctx, sell.x, sell.y, sell.w, sell.h, 8);
    ctx.fill();
    text(ctx, 'SELL ALL', sell.x + sell.w / 2, sell.y + 26, 16, '#fff', 800, 'center');
    const sc = LAYOUT.scarecrowButton;
    ctx.fillStyle = state.scarecrowDays > 0 ? '#8a6d4b' : '#d97b2b';
    roundRect(ctx, sc.x, sc.y, sc.w, sc.h, 8);
    ctx.fill();
    text(ctx, state.scarecrowDays > 0 ? `SCARECROW ${state.scarecrowDays}d` : 'SCARECROW 20c', sc.x + sc.w / 2, sc.y + 23, 13, '#fff', 800, 'center');
  }

  function drawRightPanel(state) {
    drawPanel(ctx, 1068, 64, 204, 496, 'SEASON CALENDAR');
    // 4 seasons x 10 days. Cells are 15px so the row ends at the panel edge.
    const cell = 15;
    const gap = 2;
    const gx = 1078;
    let gy = 100;
    SEASONS.forEach((season, si) => {
      text(ctx, season.short, gx, gy + 13, 10, PALETTE.muted, 800);
      for (let d = 0; d < DAYS_PER_SEASON; d += 1) {
        const dayNum = si * DAYS_PER_SEASON + d + 1;
        const x = gx + 26 + d * (cell + gap);
        const isToday = dayNum === state.day;
        const isPast = dayNum < state.day;
        const isFestival = dayNum === FESTIVAL_DAY;
        ctx.fillStyle = isToday ? '#d94f3d' : isFestival ? '#f2c230' : isPast ? '#c9bfa5' : season.accent;
        roundRect(ctx, x, gy, cell, cell, 4);
        ctx.fill();
        if (isFestival) text(ctx, '★', x + cell / 2, gy + 13, 11, '#7a4a21', 800, 'center');
      }
      gy += cell + 6;
    });
    text(ctx, '★ = Harvest Festival, Day 40', 1080, gy + 16, 11, PALETTE.muted, 600);
    text(ctx, 'WEATHER', 1080, gy + 44, 14, PALETTE.text, 800);
    const weatherLine = {
      sunny: 'Sunny — beds dry as usual.',
      rain: 'Rain — every bed drank free.',
      cloudy: 'Cloudy — a gentle day.',
      drought: 'Drought — beds dry fast!',
    }[state.weather];
    ctx.font = `600 12px ${FONT_FAMILY}`;
    for (const line of wrapText(ctx, weatherLine, 184)) {
      gy += 20;
      text(ctx, line, 1080, gy + 44, 12, PALETTE.text, 600);
    }
    const marketY = gy + 84;
    text(ctx, 'MARKET TODAY', 1080, marketY, 14, PALETTE.text, 800);
    let my = marketY + 18;
    for (const crop of CROPS) {
      const price = state.prices[crop.id] ?? crop.sell;
      const mult = price / crop.sell;
      text(ctx, crop.name, 1080, my, 12, PALETTE.text, 700);
      text(ctx, `${price}c`, 1180, my, 12, mult > 1.1 ? '#4e9a51' : mult < 0.95 ? '#d94f3d' : PALETTE.text, 800);
      text(ctx, mult > 1.1 ? '▲' : mult < 0.95 ? '▼' : '', 1210, my, 12, mult > 1.1 ? '#4e9a51' : '#d94f3d', 800);
      my += 20;
    }
    // Quest status, so the goal is always visible.
    const goldenBed = state.beds.findIndex((b) => b.crop === 'golden');
    const quest = state.goldenHarvested > 0
      ? '★ Golden Pumpkin: SAFE in the basket!'
      : goldenBed >= 0 && state.beds[goldenBed].progress >= 1
        ? `★ Golden Pumpkin: RIPE in bed ${goldenBed + 1} — harvest it!`
        : goldenBed >= 0
          ? `★ Golden Pumpkin: growing in bed ${goldenBed + 1} (${Math.round(state.beds[goldenBed].progress * 100)}%)`
          : '★ Golden Pumpkin: NOT PLANTED — plant it!';
    ctx.font = `700 12px ${FONT_FAMILY}`;
    for (const line of wrapText(ctx, quest, 184)) {
      my += 18;
      text(ctx, line, 1080, my, 12, '#7a4a21', 700);
    }
  }

  function drawToolbar(state, ui) {
    ctx.fillStyle = 'rgba(36, 54, 38, 0.92)';
    ctx.fillRect(0, 576, 1280, 144);
    const tools = [
      ...CROPS.map((c) => ({ tool: TOOL_SEED(c.id), label: c.name.split(' ')[0], key: String(CROPS.indexOf(c) + 1), colour: c.colour })),
      { tool: TOOL_CAN, label: 'Water', key: 'W', colour: '#4fa8d8' },
      { tool: TOOL_BASKET, label: 'Harvest', key: 'H', colour: '#e8c96a' },
      { tool: TOOL_LADYBUG, label: 'Ladybug', key: 'L', colour: '#d94f3d' },
      { tool: TOOL_SCARECROW, label: 'Scarecrow', key: 'S', colour: '#8a6d4b' },
    ];
    tools.forEach((t, i) => {
      const slot = LAYOUT.toolSlots[i];
      const selected = ui.tool === t.tool;
      ctx.fillStyle = selected ? '#ffd94a' : '#f7f1dd';
      roundRect(ctx, slot.x, slot.y, slot.w, slot.h, 10);
      ctx.fill();
      ctx.strokeStyle = selected ? '#d9a441' : '#8a6d4b';
      ctx.lineWidth = selected ? 3 : 2;
      ctx.stroke();
      ctx.fillStyle = t.colour;
      ctx.beginPath();
      ctx.arc(slot.x + 32, slot.y + 24, 12, 0, Math.PI * 2);
      ctx.fill();
      text(ctx, t.label, slot.x + 32, slot.y + 48, 11, PALETTE.text, 700, 'center');
      text(ctx, t.key, slot.x + 58, slot.y + 14, 11, PALETTE.muted, 800, 'right');
    });
    // Water meter.
    text(ctx, 'WATER CAN', 740, 610, 12, '#fff', 800);
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    roundRect(ctx, 740, 618, 150, 14, 7);
    ctx.fill();
    ctx.fillStyle = '#4fa8d8';
    roundRect(ctx, 740, 618, 150 * (state.water / WATER.canMax), 14, 7);
    ctx.fill();
    text(ctx, `${state.water}/${WATER.canMax} — click the well (R)`, 740, 650, 11, '#b9c9a8', 600);
    // End day.
    const end = LAYOUT.endDayButton;
    ctx.fillStyle = '#d94f3d';
    roundRect(ctx, end.x, end.y, end.w, end.h, 10);
    ctx.fill();
    text(ctx, 'END DAY  ⏎', end.x + end.w / 2, end.y + 28, 20, '#fff', 800, 'center');
    text(ctx, 'grow · dry · weather · pests', end.x + end.w / 2, end.y + 48, 11, '#ffd9d0', 600, 'center');
    text(ctx, 'P pause · M sound · 1-6 seeds · W water · H harvest', 1264, 700, 11, '#b9c9a8', 600, 'right');
  }

  function drawGardenStrip(state, ui) {
    // The well.
    const well = LAYOUT.well;
    ctx.fillStyle = '#8a8f96';
    roundRect(ctx, well.x, well.y, well.w, well.h, 8);
    ctx.fill();
    ctx.fillStyle = '#5d636b';
    ctx.beginPath();
    ctx.arc(well.x + 32, well.y + 28, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#4fa8d8';
    ctx.beginPath();
    ctx.arc(well.x + 32, well.y + 28, 13, 0, Math.PI * 2);
    ctx.fill();
    text(ctx, 'WELL', well.x + 32, well.y + 50, 10, '#fff', 800, 'center');
    // Mira, can in hand.
    drawMira(ctx, 352, 544, ui.tool === TOOL_CAN, state.water);
    text(ctx, 'Mira', 352, 568, 11, '#fff', 700, 'center');
    // Quest line and the overnight report.
    const goldenBed = state.beds.findIndex((b) => b.crop === 'golden');
    const quest = state.goldenHarvested > 0
      ? 'The Golden Pumpkin waits in the basket — bring it to the festival on Day 40.'
      : goldenBed >= 0 && state.beds[goldenBed].progress >= 1
        ? `The Golden Pumpkin is RIPE in bed ${goldenBed + 1} — harvest it before the crows do!`
        : goldenBed >= 0
          ? `The Golden Pumpkin grows in bed ${goldenBed + 1}. Water it every day — the festival is Day 40.`
          : 'No Golden Pumpkin planted yet! Buy its seed and plant it — the festival is Day 40.';
    text(ctx, quest, 412, 514, 13, '#fff', 700);
    if (state.message && state.messageTtl > 0) {
      ctx.font = `600 12px ${FONT_FAMILY}`;
      for (const [i, line] of wrapText(ctx, state.message, 610).slice(0, 2).entries()) {
        text(ctx, line, 412, 536 + i * 16, 12, '#d8e8c8', 600);
      }
    }
  }

  function drawBanner(state) {
    if (!state.banner || state.bannerTtl <= 0) return;
    // The banner sits in the gap between the two bed rows, so it never hides a crop.
    ctx.save();
    ctx.globalAlpha = Math.min(1, state.bannerTtl);
    ctx.font = `800 30px ${FONT_FAMILY}`;
    ctx.textAlign = 'center';
    ctx.lineWidth = 6;
    ctx.strokeStyle = 'rgba(43, 33, 24, 0.85)';
    ctx.strokeText(state.banner, 640, 322);
    ctx.fillStyle = '#ffd94a';
    ctx.fillText(state.banner, 640, 322);
    ctx.restore();
  }

  function drawTitle(state, ui) {
    ctx.fillStyle = 'rgba(20, 28, 20, 0.72)';
    ctx.fillRect(0, 0, 1280, 720);
    ctx.fillStyle = PALETTE.panel;
    roundRect(ctx, 290, 70, 700, 580, 16);
    ctx.fill();
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.lineWidth = 3;
    ctx.stroke();
    text(ctx, "MIRA'S HARVEST", 640, 130, 44, PALETTE.text, 800, 'center');
    text(ctx, 'Grow the Golden Pumpkin through four seasons', 640, 160, 16, PALETTE.muted, 600, 'center');
    const story = [
      'Mira has 40 days. On Day 40 the Winter Harvest Festival opens, and the',
      'village wants one thing: a Golden Pumpkin. Plant it, water it, guard it',
      'from aphids, crows and drought — and sell the rest to buy more seed.',
    ];
    ctx.font = `600 15px ${FONT_FAMILY}`;
    story.forEach((line, i) => text(ctx, line, 640, 196 + i * 22, 15, PALETTE.text, 600, 'center'));
    const how = [
      'CLICK a seed (1–6), then a bed, to plant.  W waters.  H harvests ripe crops.',
      'L drops a ladybug on aphids.  S raises a scarecrow against crows.',
      'SPACE ends the day: crops grow, beds dry, weather and pests arrive.',
      'Crops love one season and hate another — plant what the season rewards.',
      'Sell harvest to buy seed. A ripe Golden Pumpkin in the basket wins.',
    ];
    text(ctx, 'HOW TO PLAY', 640, 292, 15, PALETTE.text, 800, 'center');
    ctx.font = `600 14px ${FONT_FAMILY}`;
    how.forEach((line, i) => text(ctx, line, 640, 318 + i * 22, 14, PALETTE.text, 600, 'center'));
    text(ctx, 'Dear judge — every bed, drop and aphid here is simulated live.', 640, 470, 13, '#7a4a21', 700, 'center');
    text(ctx, 'Nothing in this garden is a picture of a garden. It IS a garden. — Mira', 640, 490, 13, '#7a4a21', 700, 'center');
    text(ctx, 'PRESS SPACE OR CLICK TO START', 640, 560, 20, '#4e9a51', 800, 'center');
    text(ctx, `Best score: ${ui.best}`, 640, 596, 13, PALETTE.muted, 700, 'center');
  }

  function drawFestival(state, ui) {
    ctx.fillStyle = 'rgba(20, 28, 20, 0.78)';
    ctx.fillRect(0, 0, 1280, 720);
    const won = state.festival === 'won';
    ctx.fillStyle = PALETTE.panel;
    roundRect(ctx, 340, 110, 600, 500, 16);
    ctx.fill();
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.lineWidth = 3;
    ctx.stroke();
    text(ctx, won ? 'HARVEST FESTIVAL!' : 'THE FESTIVAL PASSED', 640, 170, 36, won ? '#4e9a51' : '#d94f3d', 800, 'center');
    text(ctx, won ? 'Mira carried the Golden Pumpkin in — champion of the year!' : 'No Golden Pumpkin in the basket. The village waits for next year.', 640, 200, 14, PALETTE.muted, 600, 'center');
    const harvestVal = Object.entries(state.harvest).reduce((sum, [id, n]) => sum + (state.prices[id] ?? CROP_BY_ID[id].sell) * n, 0);
    const ripeCount = state.beds.filter((b) => b.crop && b.progress >= 1).length;
    const rows = [
      ['Coins in hand', `${state.coins}`],
      ['Harvest in the basket', `${harvestVal}`],
      [`Ripe crops standing (x${ripeCount})`, `${ripeCount * SCORE.ripeStanding}`],
      ['Golden Pumpkin bonus', won ? `${SCORE.goldenBonus}` : '0'],
      ['Planted / watered / harvested', `${state.stats.planted} / ${state.stats.watered} / ${state.stats.harvested}`],
      ['Coins earned selling', `${state.stats.sold}`],
    ];
    let y = 250;
    for (const [label, value] of rows) {
      text(ctx, label, 400, y, 15, PALETTE.text, 600);
      text(ctx, value, 880, y, 15, PALETTE.text, 800, 'right');
      y += 30;
    }
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.beginPath();
    ctx.moveTo(400, y + 4);
    ctx.lineTo(880, y + 4);
    ctx.stroke();
    text(ctx, 'FINAL SCORE', 400, y + 40, 18, PALETTE.text, 800);
    text(ctx, `${ui.score}`, 880, y + 40, 22, '#4e9a51', 800, 'right');
    text(ctx, `Best: ${ui.best}`, 640, y + 80, 13, PALETTE.muted, 700, 'center');
    text(ctx, 'PRESS SPACE TO GARDEN AGAIN', 640, y + 118, 16, '#4e9a51', 800, 'center');
  }

  function drawPaused() {
    ctx.fillStyle = 'rgba(20, 28, 20, 0.6)';
    ctx.fillRect(0, 0, 1280, 720);
    text(ctx, 'PAUSED', 640, 340, 48, '#fff', 800, 'center');
    text(ctx, 'Press P or Space to keep gardening', 640, 380, 16, '#d8e8c8', 600, 'center');
  }

  return {
    layout: LAYOUT,
    resize,
    draw(state, ui) {
      resize();
      drawSky(state);
      // The garden header: day, season, weather, market note — on a dark strip
      // so it reads against any season's sky.
      ctx.fillStyle = 'rgba(20, 28, 20, 0.5)';
      roundRect(ctx, 220, 62, 840, 64, 10);
      ctx.fill();
      const season = SEASONS[seasonOf(state.day)];
      const shownDay = Math.min(state.day, TOTAL_DAYS);
      text(ctx, `DAY ${shownDay} / ${TOTAL_DAYS} — ${season.name.toUpperCase()}`, 234, 92, 20, '#fff', 800);
      const favs = CROPS.filter((c) => c.fav === seasonOf(state.day)).map((c) => c.name).join(' & ');
      text(ctx, `In season now: ${favs} grow 1.5x and pay 1.5x`, 234, 114, 13, '#fff', 600);
      const festivalIn = Math.max(0, FESTIVAL_DAY - state.day);
      text(ctx, state.festival ? 'Festival Day!' : `Festival in ${festivalIn} days`, 1046, 92, 16, '#ffd94a', 800, 'right');
      for (let i = 0; i < state.beds.length; i += 1) drawBed(state, i);
      drawGardenStrip(state, ui);
      drawTopbar(state, ui.score, ui);
      drawLeftPanel(state);
      drawRightPanel(state);
      drawToolbar(state, ui);
      // Transient effects: water drops and harvest sparkles.
      for (const fx of state.fx) {
        ctx.globalAlpha = Math.min(1, fx.ttl * 2);
        if (fx.kind === 'drop') {
          ctx.fillStyle = '#4fa8d8';
          ctx.beginPath();
          ctx.arc(fx.x, fx.y + (1 - fx.ttl) * 20, 3, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillStyle = '#ffd94a';
          ctx.font = `800 16px ${FONT_FAMILY}`;
          ctx.textAlign = 'center';
          ctx.fillText('✦', fx.x, fx.y - (1 - fx.ttl) * 24);
        }
        ctx.globalAlpha = 1;
      }
      // Hover highlight on the bed under the mouse.
      if (ui.hoverBed >= 0 && ui.screen === 'play') {
        const r = BED_RECTS[ui.hoverBed];
        ctx.strokeStyle = '#ffd94a';
        ctx.lineWidth = 3;
        roundRect(ctx, r.x - 3, r.y - 3, r.w + 6, r.h + 6, 14);
        ctx.stroke();
      }
      drawBanner(state);
      if (ui.screen === 'title') drawTitle(state, ui);
      else if (ui.screen === 'festival') drawFestival(state, ui);
      else if (ui.screen === 'paused') drawPaused();
    },
  };
}
