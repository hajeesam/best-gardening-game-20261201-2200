// All canvas drawing for Mira's Harvest: header, panels, beds, crops,
// Mira, the calendar, the market, the toolbar and the two overlays.
// Layout numbers are this build's own: 1280x720, beds 330x158 in a
// 2x3 grid, a 28px ribbon slot between the first two bed rows for the
// golden banner, and the gardener's path along the garden's foot.
import {
  CROPS, CROP_INDEX, SEASON_NAMES, SEASON_TINTS, seasonIndexOf, seasonNameOf,
  stageOf, CAN_MAX, LADYBUG_COST, SCARECROW_COST,
} from "./catalog.js";
import { festivalResult, goldenIsRipe } from "./plot.js";

export const VIEW_W = 1280;
export const VIEW_H = 720;

const HEADER_H = 54;
const LEFT_X = 12;
const LEFT_W = 220;
const PANEL_TOP = 62;
const PANEL_BOTTOM = 650;
const GARDEN_X = 244;
const GARDEN_W = 684;
const RIGHT_X = 940;
const RIGHT_W = 328;
const TOOLBAR_Y = 656;

const BED_W = 330;
const BED_H = 158;
const BED_POS = [
  [244, 62], [590, 62],
  [244, 254], [590, 254],
  [244, 424], [590, 424],
];
const BANNER_Y = 222;

export function bedRect(i) {
  const p = BED_POS[i];
  return { x: p[0], y: p[1], w: BED_W, h: BED_H };
}

export function seedRowRect(i) {
  return { x: LEFT_X + 6, y: 90 + i * 38, w: LEFT_W - 12, h: 34 };
}

export function wellRect() {
  return { x: 852, y: 592, w: 66, h: 58 };
}

export function festivalAgainRect() {
  return { x: 560, y: 560, w: 160, h: 46 };
}

export function reportOkRect() {
  return { x: 565, y: 480, w: 150, h: 44 };
}

export function toolbarButtons(g) {
  const defs = [
    { id: "plant", label: "Plant", hint: "1-6" },
    { id: "water", label: "Water", hint: "W" },
    { id: "harvest", label: "Harvest", hint: "H" },
    { id: "ladybug", label: "Ladybug " + LADYBUG_COST + "c", hint: "L" },
    { id: "scarecrow", label: "Scarecrow " + SCARECROW_COST + "c", hint: "K" },
    { id: "sell", label: "Sell All", hint: "X" },
    { id: "refill", label: "Refill Can", hint: "R" },
    { id: "endday", label: "End Day", hint: "N" },
  ];
  const w = 148;
  const gap = 8;
  return defs.map((d, i) => ({
    ...d,
    x: 12 + i * (w + gap),
    y: TOOLBAR_Y + 6,
    w,
    h: 46,
    active: d.id === g.tool,
  }));
}

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, s, x, y, font, color, align) {
  ctx.font = font;
  ctx.fillStyle = color;
  ctx.textAlign = align || "left";
  ctx.textBaseline = "alphabetic";
  ctx.fillText(s, x, y);
}

function circle(ctx, x, y, r, color) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.fill();
}

function line(ctx, x1, y1, x2, y2, color, width) {
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.strokeStyle = color;
  ctx.lineWidth = width || 2;
  ctx.stroke();
}

function drawCoin(ctx, x, y, r) {
  circle(ctx, x, y, r, "#ffd94a");
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.strokeStyle = "#8a6d00";
  ctx.lineWidth = 1.5;
  ctx.stroke();
  text(ctx, "c", x, y + r * 0.4, "bold " + Math.round(r * 1.1) + "px Verdana, sans-serif", "#8a6d00", "center");
}

function drawWeatherGlyph(ctx, key, x, y, s) {
  if (key === "sun") {
    for (let k = 0; k < 8; k++) {
      const a = (k * Math.PI) / 4;
      line(ctx, x + Math.cos(a) * s * 0.7, y + Math.sin(a) * s * 0.7,
        x + Math.cos(a) * s * 1.05, y + Math.sin(a) * s * 1.05, "#e8a800", 2);
    }
    circle(ctx, x, y, s * 0.55, "#f2b705");
  } else if (key === "cloud" || key === "rain") {
    circle(ctx, x - s * 0.4, y + 2, s * 0.45, "#8a97a3");
    circle(ctx, x, y - 3, s * 0.55, "#9aa7b2");
    circle(ctx, x + s * 0.4, y + 2, s * 0.45, "#8a97a3");
    if (key === "rain") {
      line(ctx, x - 6, y + 8, x - 8, y + 13, "#4aa3df", 2);
      line(ctx, x, y + 8, x - 2, y + 13, "#4aa3df", 2);
      line(ctx, x + 6, y + 8, x + 4, y + 13, "#4aa3df", 2);
    }
  } else {
    circle(ctx, x, y - 2, s * 0.5, "#e8821e");
    line(ctx, x - 8, y + 8, x + 8, y + 8, "#b85c00", 2);
    line(ctx, x - 6, y + 13, x + 6, y + 13, "#b85c00", 2);
  }
}

function drawHeader(ctx, g) {
  ctx.fillStyle = "#1e4d2c";
  ctx.fillRect(0, 0, VIEW_W, HEADER_H);
  ctx.fillStyle = "#2c6b3d";
  ctx.fillRect(0, HEADER_H - 4, VIEW_W, 4);
  text(ctx, "Mira's Harvest", 16, 27, "bold 24px Georgia, 'Times New Roman', serif", "#f7ead0");
  text(ctx, "a garden against the clock", 16, 47, "italic 12px Georgia, serif", "#cfe3b8");
  drawCoin(ctx, 330, 27, 11);
  text(ctx, g.coins + " coins", 348, 33, "bold 18px Verdana, sans-serif", "#ffd94a");
  text(ctx, "Day " + g.day + " · " + seasonNameOf(g.day), 500, 33, "bold 18px Verdana, sans-serif", "#f7ead0");
  drawWeatherGlyph(ctx, g.weather.key, 700, 27, 13);
  text(ctx, g.weather.label, 722, 33, "16px Verdana, sans-serif", "#f7ead0");
  text(ctx, g.muted ? "Sound: Off (M)" : "Sound: On (M)", 1264, 33, "14px Verdana, sans-serif", "#cfe3b8", "right");
}

function drawPanel(ctx, x, y, w, h) {
  rr(ctx, x, y, w, h, 8);
  ctx.fillStyle = "#fffaf0";
  ctx.fill();
  ctx.strokeStyle = "#2c5a34";
  ctx.lineWidth = 2;
  ctx.stroke();
}

function drawLeftPanel(ctx, g) {
  drawPanel(ctx, LEFT_X, PANEL_TOP, LEFT_W, PANEL_BOTTOM - PANEL_TOP);
  text(ctx, "Seed Shop", LEFT_X + 12, 86, "bold 16px Georgia, serif", "#2c5a34");
  CROPS.forEach((crop, i) => {
    const r = seedRowRect(i);
    rr(ctx, r.x, r.y, r.w, r.h, 5);
    ctx.fillStyle = i === g.picked ? "#ffe9a8" : "#ffffff";
    ctx.fill();
    ctx.strokeStyle = i === g.picked ? "#8a6d00" : "#cbb98f";
    ctx.lineWidth = 1;
    ctx.stroke();
    circle(ctx, r.x + 14, r.y + 13, 7, crop.fruit);
    text(ctx, crop.name, r.x + 28, r.y + 16, "bold 13px Verdana, sans-serif", "#2c2c22");
    text(ctx, crop.seed + "c", r.x + r.w - 8, r.y + 16, "bold 13px Verdana, sans-serif", "#8a6d00", "right");
    const planted = g.beds.filter((b) => b.crop === crop.key).length;
    text(ctx, crop.blurb + " · " + planted + " planted", r.x + 28, r.y + 30, "10px Verdana, sans-serif", "#6b5a40");
  });

  text(ctx, "Harvest Basket", LEFT_X + 12, 336, "bold 16px Georgia, serif", "#2c5a34");
  let any = false;
  CROPS.forEach((crop, i) => {
    const n = g.basket[crop.key] || 0;
    const y = 360 + i * 24;
    if (n === 0) {
      text(ctx, crop.name, LEFT_X + 12, y, "13px Verdana, sans-serif", "#a89a7a");
      text(ctx, "—", LEFT_X + LEFT_W - 12, y, "13px Verdana, sans-serif", "#a89a7a", "right");
      return;
    }
    any = true;
    text(ctx, crop.name, LEFT_X + 12, y, "13px Verdana, sans-serif", "#2c2c22");
    if (crop.key === "golden") {
      text(ctx, "×" + n + " — kept", LEFT_X + LEFT_W - 12, y, "bold 13px Verdana, sans-serif", "#b8860b", "right");
    } else {
      text(ctx, "×" + n + " — " + n * g.market[crop.key] + "c", LEFT_X + LEFT_W - 12, y, "bold 13px Verdana, sans-serif", "#2c5a34", "right");
    }
  });
  if (!any) {
    text(ctx, "Nothing harvested yet.", LEFT_X + 12, 516, "12px Verdana, sans-serif", "#6b5a40");
  }
  text(ctx, "Golden Pumpkin is never sold.", LEFT_X + 12, 536, "11px Verdana, sans-serif", "#b8860b");
  text(ctx, "It is the festival prize.", LEFT_X + 12, 550, "11px Verdana, sans-serif", "#b8860b");

  text(ctx, "Tools", LEFT_X + 12, 576, "bold 16px Georgia, serif", "#2c5a34");
  text(ctx, "Water Can  " + g.can + "/" + CAN_MAX, LEFT_X + 12, 598, "13px Verdana, sans-serif", "#2c2c22");
  ctx.fillStyle = "#d8cfc0";
  ctx.fillRect(LEFT_X + 12, 604, LEFT_W - 24, 12);
  ctx.fillStyle = "#4aa3df";
  ctx.fillRect(LEFT_X + 12, 604, (LEFT_W - 24) * g.can / CAN_MAX, 12);
  ctx.strokeStyle = "#8a7a5a";
  ctx.lineWidth = 1;
  ctx.strokeRect(LEFT_X + 12.5, 604.5, LEFT_W - 25, 11);
  const guarded = g.beds.filter((b) => b.guard).length;
  text(ctx, "Ladybugs guarding: " + guarded + " bed" + (guarded === 1 ? "" : "s"), LEFT_X + 12, 632, "12px Verdana, sans-serif", "#2c2c22");
  text(ctx, g.scarecrow > 0 ? "Scarecrow: " + g.scarecrow + " day" + (g.scarecrow === 1 ? "" : "s") + " left" : "Scarecrow: none (20c, K)", LEFT_X + 12, 648, "12px Verdana, sans-serif", "#2c2c22");
}

function drawCropArt(ctx, bed, cx, gy) {
  const crop = CROPS[CROP_INDEX[bed.crop]];
  const stage = stageOf(bed.progress);
  const leaf = crop.leaf;
  const fruit = crop.fruit;
  if (stage === "seed") {
    for (const dx of [-16, 0, 16]) circle(ctx, cx + dx, gy - 4, 3.5, fruit);
    return;
  }
  const stemH = stage === "sprout" ? 16 : stage === "growing" ? 28 : 34;
  ctx.beginPath();
  ctx.ellipse(cx - 8, gy - stemH * 0.55, 9, 4, -0.5, 0, Math.PI * 2);
  ctx.fillStyle = leaf;
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(cx + 8, gy - stemH * 0.7, 9, 4, 0.5, 0, Math.PI * 2);
  ctx.fillStyle = leaf;
  ctx.fill();
  line(ctx, cx, gy, cx, gy - stemH, "#2f7d3a", 3);
  if (stage === "sprout") return;
  if (stage === "growing") {
    circle(ctx, cx + 10, gy - stemH - 2, 6, fruit);
    return;
  }
  if (crop.key === "carrot") {
    line(ctx, cx - 6, gy - 30, cx - 10, gy - 42, leaf, 3);
    line(ctx, cx, gy - 30, cx, gy - 44, leaf, 3);
    line(ctx, cx + 6, gy - 30, cx + 10, gy - 42, leaf, 3);
    ctx.beginPath();
    ctx.moveTo(cx - 9, gy - 30);
    ctx.lineTo(cx + 9, gy - 30);
    ctx.lineTo(cx, gy + 4);
    ctx.closePath();
    ctx.fillStyle = fruit;
    ctx.fill();
  } else if (crop.key === "strawberry") {
    ctx.beginPath();
    ctx.ellipse(cx, gy - 18, 16, 8, 0, 0, Math.PI * 2);
    ctx.fillStyle = leaf;
    ctx.fill();
    circle(ctx, cx - 12, gy - 8, 5, fruit);
    circle(ctx, cx + 8, gy - 12, 5, fruit);
    circle(ctx, cx + 2, gy - 2, 5, fruit);
  } else if (crop.key === "tomato") {
    ctx.beginPath();
    ctx.ellipse(cx, gy - 22, 15, 9, 0, 0, Math.PI * 2);
    ctx.fillStyle = leaf;
    ctx.fill();
    circle(ctx, cx - 12, gy - 26, 7, fruit);
    circle(ctx, cx + 10, gy - 30, 7, fruit);
    circle(ctx, cx, gy - 14, 7, fruit);
  } else if (crop.key === "sunflower") {
    line(ctx, cx, gy, cx, gy - 44, "#2f7d3a", 3);
    for (let k = 0; k < 8; k++) {
      const a = (k * Math.PI) / 4;
      ctx.beginPath();
      ctx.ellipse(cx + Math.cos(a) * 13, gy - 48 + Math.sin(a) * 13, 7, 3.5, a, 0, Math.PI * 2);
      ctx.fillStyle = fruit;
      ctx.fill();
    }
    circle(ctx, cx, gy - 48, 9, "#6b4423");
  } else if (crop.key === "pumpkin" || crop.key === "golden") {
    const rx = crop.key === "golden" ? 28 : 24;
    const ry = crop.key === "golden" ? 20 : 17;
    ctx.beginPath();
    ctx.ellipse(cx, gy - 12, rx, ry, 0, 0, Math.PI * 2);
    ctx.fillStyle = fruit;
    ctx.fill();
    ctx.strokeStyle = crop.key === "golden" ? "#c99700" : "#b85c00";
    ctx.lineWidth = 1.5;
    for (const dx of [-rx * 0.45, 0, rx * 0.45]) {
      ctx.beginPath();
      ctx.ellipse(cx + dx, gy - 12, 4, ry - 3, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    line(ctx, cx, gy - 12 - ry + 2, cx + 3, gy - 12 - ry - 6, "#2f6b2a", 3);
    if (crop.key === "golden") {
      for (const [sx, sy] of [[-32, -34], [34, -38], [0, -44]]) {
        line(ctx, cx + sx - 4, gy + sy, cx + sx + 4, gy + sy, "#fff2a8", 2);
        line(ctx, cx + sx, gy + sy - 4, cx + sx, gy + sy + 4, "#fff2a8", 2);
      }
    }
  }
}

function drawBed(ctx, g, i) {
  const r = bedRect(i);
  const bed = g.beds[i];
  rr(ctx, r.x, r.y, r.w, r.h, 10);
  ctx.fillStyle = "#5d3a1e";
  ctx.fill();
  ctx.strokeStyle = i === g.cursor ? "#ffd94a" : "#3a2410";
  ctx.lineWidth = i === g.cursor ? 3 : 2;
  ctx.stroke();
  const cropName = bed.crop ? CROPS[CROP_INDEX[bed.crop]].name : null;
  text(ctx, "Bed " + (i + 1) + (cropName ? " · " + cropName : ""), r.x + 12, r.y + 20, "bold 13px Verdana, sans-serif", "#f7ead0");
  if (bed.crop) {
    const stage = stageOf(bed.progress);
    const tag = stage === "ripe"
      ? "RIPE — harvest!"
      : stage.charAt(0).toUpperCase() + stage.slice(1) + " " + Math.floor(bed.progress * 100) + "%";
    text(ctx, tag, r.x + r.w - 12, r.y + 20, "bold 13px Verdana, sans-serif", stage === "ripe" ? "#ffd94a" : "#e8dcc0", "right");
  }
  rr(ctx, r.x + 8, r.y + 28, r.w - 16, 96, 6);
  ctx.fillStyle = "#7c4f2a";
  ctx.fill();
  ctx.strokeStyle = "#5d3a1e";
  ctx.lineWidth = 1;
  for (let f = 0; f < 3; f++) {
    line(ctx, r.x + 14, r.y + 52 + f * 24, r.x + r.w - 14, r.y + 52 + f * 24, "#5d3a1e", 1);
  }
  if (bed.crop) {
    drawCropArt(ctx, bed, r.x + r.w / 2, r.y + 116);
    if (bed.aphids) {
      circle(ctx, r.x + r.w / 2 - 14, r.y + 60, 3, "#a02020");
      circle(ctx, r.x + r.w / 2 + 4, r.y + 54, 3, "#a02020");
      circle(ctx, r.x + r.w / 2 + 16, r.y + 66, 3, "#a02020");
    }
  } else {
    text(ctx, "Empty — pick a seed (1-6), click to plant", r.x + r.w / 2, r.y + 80, "13px Verdana, sans-serif", "#d8c9a8", "center");
  }
  ctx.fillStyle = "#3a2a18";
  ctx.fillRect(r.x + 8, r.y + 130, r.w - 16, 10);
  ctx.fillStyle = bed.moisture < 25 ? "#d06030" : "#4aa3df";
  ctx.fillRect(r.x + 8, r.y + 130, (r.w - 16) * bed.moisture / 100, 10);
  text(ctx, "moisture " + Math.round(bed.moisture), r.x + 12, r.y + 152, "10px Verdana, sans-serif", "#cbb98f");
  if (bed.rich > 0) {
    text(ctx, "rich soil " + bed.rich + "d", r.x + r.w / 2, r.y + 152, "10px Verdana, sans-serif", "#ffd94a", "center");
  }
  if (bed.aphids) {
    text(ctx, "aphids!", r.x + r.w - 12, r.y + 152, "bold 10px Verdana, sans-serif", "#ff6b5e", "right");
  } else if (bed.guard) {
    text(ctx, "✓ guarded", r.x + r.w - 12, r.y + 152, "10px Verdana, sans-serif", "#7bc47f", "right");
  }
}

function drawMira(ctx, g) {
  const tilted = g.tool === "water";
  line(ctx, 300, 632, 296, 648, "#4a3220", 4);
  line(ctx, 308, 632, 312, 648, "#4a3220", 4);
  ctx.beginPath();
  ctx.moveTo(290, 640);
  ctx.lineTo(314, 640);
  ctx.lineTo(320, 616);
  ctx.lineTo(284, 616);
  ctx.closePath();
  ctx.fillStyle = "#3f7d4d";
  ctx.fill();
  line(ctx, 312, 622, 330, 616, "#f2c89b", 4);
  circle(ctx, 304, 604, 8, "#f2c89b");
  ctx.beginPath();
  ctx.ellipse(304, 598, 16, 4.5, 0, 0, Math.PI * 2);
  ctx.fillStyle = "#e8c96a";
  ctx.fill();
  ctx.strokeStyle = "#b89b3e";
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(304, 598, 9, Math.PI, 0);
  ctx.fillStyle = "#e8c96a";
  ctx.fill();
  rr(ctx, 330, 606, 22, 15, 3);
  ctx.fillStyle = "#3a7bd5";
  ctx.fill();
  ctx.strokeStyle = "#1e4d8a";
  ctx.lineWidth = 1.5;
  ctx.stroke();
  if (tilted) {
    line(ctx, 352, 612, 364, 620, "#1e4d8a", 2);
    circle(ctx, 366, 626, 2, "#4aa3df");
    circle(ctx, 370, 632, 2, "#4aa3df");
    circle(ctx, 363, 633, 2, "#4aa3df");
  } else {
    line(ctx, 352, 610, 366, 606, "#1e4d8a", 2);
  }
}

function drawWell(ctx) {
  ctx.beginPath();
  ctx.moveTo(868, 596);
  ctx.lineTo(900, 596);
  ctx.lineTo(884, 582);
  ctx.closePath();
  ctx.fillStyle = "#8a5a32";
  ctx.fill();
  line(ctx, 872, 610, 872, 594, "#6b4423", 3);
  line(ctx, 896, 610, 896, 594, "#6b4423", 3);
  circle(ctx, 884, 622, 17, "#9a9a92");
  ctx.beginPath();
  ctx.arc(884, 622, 17, 0, Math.PI * 2);
  ctx.strokeStyle = "#55514a";
  ctx.lineWidth = 2;
  ctx.stroke();
  circle(ctx, 884, 622, 10, "#2c2620");
  text(ctx, "Well (R)", 884, 648, "10px Verdana, sans-serif", "#4a3220", "center");
}

function drawGarden(ctx, g) {
  ctx.fillStyle = SEASON_TINTS[seasonIndexOf(g.day)];
  ctx.fillRect(GARDEN_X, PANEL_TOP, GARDEN_W, PANEL_BOTTOM - PANEL_TOP);
  for (let i = 0; i < 6; i++) drawBed(ctx, g, i);
  if (goldenIsRipe(g) && !g.festival) {
    rr(ctx, GARDEN_X, BANNER_Y, GARDEN_W - 8, 28, 6);
    ctx.fillStyle = "#ffd94a";
    ctx.fill();
    ctx.strokeStyle = "#8a6d00";
    ctx.lineWidth = 2;
    ctx.stroke();
    text(ctx, "★ THE GOLDEN PUMPKIN IS RIPE! ★", GARDEN_X + (GARDEN_W - 8) / 2, BANNER_Y + 20, "bold 16px Georgia, serif", "#4a3200", "center");
  }
  ctx.fillStyle = "#e6d9b8";
  ctx.fillRect(GARDEN_X, 592, GARDEN_W, 58);
  drawMira(ctx, g);
  drawWell(ctx);
  text(ctx, g.message, 620, 616, "bold 13px Verdana, sans-serif", "#33302a", "center");
  text(ctx, "1-6 seeds · W water · H harvest · L ladybug · K scarecrow · X sell · R refill · N end day · M sound", 620, 636, "11px Verdana, sans-serif", "#6b5a40", "center");
}

function drawRightPanel(ctx, g) {
  drawPanel(ctx, RIGHT_X, PANEL_TOP, RIGHT_W, PANEL_BOTTOM - PANEL_TOP);
  text(ctx, "Season Calendar", RIGHT_X + 12, 86, "bold 16px Georgia, serif", "#2c5a34");
  const calX = 996;
  const calY = 92;
  const cellW = 25;
  const cellH = 28;
  for (let r = 0; r < 4; r++) {
    text(ctx, SEASON_NAMES[r], 950, calY + r * (cellH + 4) + 19, "bold 11px Verdana, sans-serif", "#2c5a34");
    for (let c = 0; c < 10; c++) {
      const d = r * 10 + c + 1;
      const x = calX + c * (cellW + 2);
      const y = calY + r * (cellH + 4);
      ctx.fillStyle = d === g.day ? "#c0392b" : d < g.day ? "#d8cdb2" : SEASON_TINTS[r];
      ctx.fillRect(x, y, cellW, cellH);
      ctx.strokeStyle = "#8a7a5a";
      ctx.lineWidth = 1;
      ctx.strokeRect(x + 0.5, y + 0.5, cellW - 1, cellH - 1);
      if (d === 40) {
        text(ctx, "★", x + cellW / 2, y + 20, "bold 14px Verdana, sans-serif", d === g.day ? "#ffffff" : "#b8860b", "center");
      } else {
        text(ctx, String(d), x + cellW / 2, y + 19, (d === g.day ? "bold " : "") + "11px Verdana, sans-serif", d === g.day ? "#ffffff" : "#4a3b28", "center");
      }
    }
  }
  text(ctx, "Market today — prices move daily", RIGHT_X + 12, 240, "bold 16px Georgia, serif", "#2c5a34");
  CROPS.forEach((crop, i) => {
    const y = 264 + i * 26;
    const inSeason = crop.season === seasonIndexOf(g.day);
    text(ctx, crop.name, RIGHT_X + 12, y, "13px Verdana, sans-serif", "#2c2c22");
    text(ctx, (inSeason ? "★ " : "") + g.market[crop.key] + "c", RIGHT_X + RIGHT_W - 12, y, "bold 13px Verdana, sans-serif", inSeason ? "#b8860b" : "#2c5a34", "right");
  });
  text(ctx, "Last night", RIGHT_X + 12, 436, "bold 16px Georgia, serif", "#2c5a34");
  const lines = g.log.slice(0, 9);
  if (lines.length === 0) {
    text(ctx, "—", RIGHT_X + 12, 460, "12px Verdana, sans-serif", "#6b5a40");
  } else {
    lines.forEach((entry, i) => {
      text(ctx, entry, RIGHT_X + 12, 460 + i * 20, "12px Verdana, sans-serif", "#4a3b28");
    });
  }
}

function drawToolbar(ctx, g) {
  ctx.fillStyle = "#efe8d2";
  ctx.fillRect(0, TOOLBAR_Y, VIEW_W, VIEW_H - TOOLBAR_Y);
  ctx.fillStyle = "#cbb98f";
  ctx.fillRect(0, TOOLBAR_Y, VIEW_W, 2);
  for (const b of toolbarButtons(g)) {
    rr(ctx, b.x, b.y, b.w, b.h, 7);
    if (b.id === "endday") {
      ctx.fillStyle = "#2c6b3d";
    } else if (b.active) {
      ctx.fillStyle = "#ffd94a";
    } else {
      ctx.fillStyle = "#fffaf0";
    }
    ctx.fill();
    ctx.strokeStyle = b.id === "endday" ? "#1e4d2c" : "#2c5a34";
    ctx.lineWidth = 1.5;
    ctx.stroke();
    const color = b.id === "endday" ? "#ffffff" : "#2c2c22";
    text(ctx, b.label, b.x + b.w / 2, b.y + 21, "bold 14px Verdana, sans-serif", color, "center");
    text(ctx, b.hint, b.x + b.w / 2, b.y + 37, "10px Verdana, sans-serif", b.id === "endday" ? "#cfe3b8" : "#6b5a40", "center");
  }
}

function drawReport(ctx, g) {
  ctx.fillStyle = "rgba(20, 30, 20, 0.45)";
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  rr(ctx, 390, 130, 500, 420, 10);
  ctx.fillStyle = "#fffaf0";
  ctx.fill();
  ctx.strokeStyle = "#2c5a34";
  ctx.lineWidth = 2;
  ctx.stroke();
  text(ctx, "Overnight — Day " + g.day, 640, 180, "bold 22px Georgia, serif", "#2c5a34", "center");
  const lines = (g.report || []).slice(0, 9);
  lines.forEach((entry, i) => {
    text(ctx, entry, 420, 216 + i * 26, "14px Verdana, sans-serif", "#2c2c22");
  });
  const btn = reportOkRect();
  rr(ctx, btn.x, btn.y, btn.w, btn.h, 7);
  ctx.fillStyle = "#2c6b3d";
  ctx.fill();
  text(ctx, "Begin Day " + g.day, btn.x + btn.w / 2, btn.y + 28, "bold 15px Verdana, sans-serif", "#ffffff", "center");
}

function drawFestival(ctx, g) {
  const r = festivalResult(g);
  ctx.fillStyle = "rgba(20, 30, 20, 0.72)";
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  rr(ctx, 330, 84, 620, 552, 12);
  ctx.fillStyle = "#fff8e6";
  ctx.fill();
  ctx.strokeStyle = "#8a6d00";
  ctx.lineWidth = 3;
  ctx.stroke();
  text(ctx, "HARVEST FESTIVAL", 640, 140, "bold 34px Georgia, serif", "#2c5a34", "center");
  text(ctx, "Day 40 — the garden year is over", 640, 172, "italic 15px Georgia, serif", "#6b5a40", "center");
  text(ctx, r.won ? "★ WON! The Golden Pumpkin reached the basket. ★" : "The basket holds no Golden Pumpkin.", 640, 214, "bold 16px Verdana, sans-serif", r.won ? "#b8860b" : "#8a3a20", "center");
  const rows = [
    ["Coins in hand", String(r.coins)],
    ["Crops harvested", String(r.harvest)],
    ["Ripe still standing  (" + r.ripe + " × 10)", String(r.ripeBonus)],
    ["Festival bonus", r.won ? "+500" : "+0"],
  ];
  rows.forEach((row, i) => {
    const y = 272 + i * 32;
    text(ctx, row[0], 400, y, "16px Verdana, sans-serif", "#2c2c22");
    text(ctx, row[1], 880, y, "bold 16px Verdana, sans-serif", "#2c5a34", "right");
  });
  line(ctx, 400, 404, 880, 404, "#8a6d00", 2);
  text(ctx, "TOTAL SCORE", 400, 448, "bold 20px Verdana, sans-serif", "#2c5a34");
  text(ctx, String(r.total), 880, 448, "bold 28px Verdana, sans-serif", "#b8860b", "right");
  text(ctx, r.won ? "Mira's year ends in triumph — the golden prize is home." : "Plant a Golden Pumpkin, keep it in the basket, and come back for the prize.", 640, 492, "13px Verdana, sans-serif", "#6b5a40", "center");
  const btn = festivalAgainRect();
  rr(ctx, btn.x, btn.y, btn.w, btn.h, 7);
  ctx.fillStyle = "#2c6b3d";
  ctx.fill();
  text(ctx, "Play again", btn.x + btn.w / 2, btn.y + 29, "bold 16px Verdana, sans-serif", "#ffffff", "center");
}

export function drawScene(ctx, g) {
  ctx.fillStyle = "#f4efe2";
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  drawHeader(ctx, g);
  drawLeftPanel(ctx, g);
  drawGarden(ctx, g);
  drawRightPanel(ctx, g);
  drawToolbar(ctx, g);
  if (g.report && !g.shotMode) drawReport(ctx, g);
  if (g.festival) drawFestival(ctx, g);
}
