// SPDX-License-Identifier: AGPL-3.0-or-later
// Many Nations With Sona: pictures for sighted players. Everything shown here
// is also spoken and written, so the game never needs the pictures.
// pen has rect, circle, ring, line, poly and text. Copyright (C) 2026 Carol and Josh (jhdrummer3).
"use strict";
function drawRound(R, pen, w, h, contrast) {
  var C = contrast ? { sky: [0, 0, 0], far: [0.12, 0.12, 0.12], near: [0.18, 0.18, 0.18], water: [0.1, 0.1, 0.1], sun: [1, 1, 0], text: [1, 1, 1], card: [0, 0, 0], cardLine: [1, 1, 0], up: [1, 1, 1], upText: [0, 0, 0], done: [0.6, 1, 0.6], gold: [1, 1, 0], dim: [0.4, 0.4, 0.4], rock: [0.7, 0.7, 0.7], wood: [1, 1, 1], red: [1, 0.5, 0] }
    : { sky: [0.99, 0.87, 0.72], far: [0.72, 0.56, 0.62], near: [0.35, 0.55, 0.45], water: [0.45, 0.7, 0.78], sun: [0.98, 0.7, 0.3], text: [0.09, 0.19, 0.17], card: [0.12, 0.44, 0.42], cardLine: [0.98, 0.8, 0.4], up: [1, 1, 0.96], upText: [0.09, 0.19, 0.17], done: [0.75, 0.92, 0.75], gold: [0.93, 0.62, 0.1], dim: [1, 0.97, 0.9], rock: [0.42, 0.42, 0.45], wood: [0.55, 0.34, 0.18], red: [0.78, 0.28, 0.2] };
  // Morning: a sun, far mesas and mountains, near hills, and a river.
  pen.rect(0, 0, w, h, C.sky); pen.circle(w * 0.78, h * 0.34, h * 0.14, C.sun);
  pen.poly([[0, h * 0.62], [w * 0.14, h * 0.3], [w * 0.27, h * 0.55], [w * 0.4, h * 0.36], [w * 0.52, h * 0.6], [w * 0.6, h * 0.44], [w * 0.9, h * 0.44], [w, h * 0.62], [w, h], [0, h]], C.far);
  pen.circle(w * 0.2, h * 1.35, h * 0.72, C.near); pen.circle(w * 0.85, h * 1.4, h * 0.75, C.near); pen.rect(0, h * 0.86, w, h * 0.14, C.water);
  var g = R.game;
  if (g === "match") return drawCards(R, pen, w, h, C);
  if (g === "rice") return drawRice(R, pen, w, h, C);
  if (g === "drum") return drawPads(R, pen, w, h, C);
  if (g === "snake") return drawSnake(R, pen, w, h, C);
  if (g === "lacrosse") return drawGoal(R, pen, w, h, C);
  if (g === "moccasin") return drawShoes(R, pen, w, h, C);
  var total = g === "spell" ? 3 : R.qs.length, at = R.over ? total : g === "spell" ? R.wi : R.qi, gap = Math.min(34, (w - 40) / total);
  for (var k = 0; k < total; k++) drawStar(pen, 26 + k * gap, 28, Math.min(12, gap * 0.4), k < at ? C.gold : C.dim);
  if (g === "spell") {
    var word = R.words[R.wi].w, have = R.over ? word.replace(/ /g, "") : R.have, out = "", n = 0;
    for (var j = 0; j < word.length; j++) { if (word[j] === " ") { out += "  "; continue; } out += (n < have.length ? word[j].toUpperCase() : "_") + " "; n++; }
    pen.text(out, 20, h * 0.62, Math.min(44, w / Math.max(8, out.length) * 1.5), C.text);
  } else pen.text(R.over ? (R.passed ? "Well done!" : "Try again!") : g === "test" ? "Question " + (R.qi + 1) : "Level " + R.level, 20, h * 0.62, Math.min(40, w / 14), C.text);
}
function drawStar(pen, x, y, r, c) {
  var pts = [];
  for (var i = 0; i < 10; i++) { var a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.45 : r; pts.push([x + Math.cos(a) * rr, y + Math.sin(a) * rr]); }
  pen.poly(pts, c);
}
function drawCards(R, pen, w, h, C) {
  var cols = R.cols, rows = Math.ceil(R.cards.length / cols), pad = 8, cw = (w - pad * (cols + 1)) / cols, ch = (h - pad * (rows + 1)) / rows;
  R.cards.forEach(function (c, i) {
    var x = pad + (i % cols) * (cw + pad), y = pad + Math.floor(i / cols) * (ch + pad);
    pen.rect(x - 2, y - 2, cw + 4, ch + 4, C.cardLine);
    pen.rect(x, y, cw, ch, c.done ? C.done : c.up ? C.up : C.card);
    if (c.up || c.done) {
      var words = c.face.split(" "), lines = [""], size = Math.max(9, Math.min(18, ch / 4, cw / 9));
      words.forEach(function (wd) { var l = lines[lines.length - 1]; if ((l + " " + wd).length * size * 0.55 > cw - 8 && l) lines.push(wd); else lines[lines.length - 1] = l ? l + " " + wd : wd; });
      lines.slice(0, 4).forEach(function (l, k) { pen.text(l, x + cw / 2, y + ch / 2 + (k - (Math.min(4, lines.length) - 1) / 2) * size * 1.15 + size / 3, size, C.upText, "center"); });
    } else { drawStar(pen, x + cw / 2, y + ch / 2 - 6, Math.min(cw, ch) / 5, C.cardLine); pen.text(String(c.n), x + cw / 2, y + ch - 8, Math.max(10, Math.min(16, ch / 5)), C.cardLine, "center"); }
  });
}
function drawRice(R, pen, w, h, C) {
  var lane = function (i) { return w * (0.2 + i * 0.3); };
  for (var i = 0; i < 3; i++) for (var k = -2; k <= 2; k++) { pen.line(lane(i) + k * 14, h * 0.9, lane(i) + k * 18, h * 0.12, C.near, 3); pen.circle(lane(i) + k * 18, h * 0.12, 5, C.gold); }
  R.falling.forEach(function (it) { var y = h * 0.14 + h * 0.7 * Math.min(1, it.t / R.fall); pen.circle(lane(it.lane), y, it.rock ? 15 : 11, it.rock ? C.rock : C.gold); if (!it.rock) pen.circle(lane(it.lane) + 9, y + 7, 7, C.gold); });
  var x = lane(R.boat); pen.poly([[x - 62, h * 0.83], [x - 40, h * 0.9], [x + 40, h * 0.9], [x + 62, h * 0.83], [x + 46, h * 0.97], [x - 46, h * 0.97]], C.wood);
  pen.text(R.caught + " / " + R.golden, 14, 30, 22, C.text);
}
function drawPads(R, pen, w, h, C) {
  var cols = [C.red, C.gold, C.card, C.rock];
  for (var i = 0; i < 4; i++) {
    var x = w * (0.125 + i * 0.25), y = h * 0.55, r = Math.min(w / 10, h / 3), lit = R.lit === i;
    if (lit) pen.circle(x, y, r * 1.25, C.sun);
    pen.circle(x, y, r, C.wood); pen.circle(x, y, r * 0.88, lit ? [1, 1, 1] : cols[i]); pen.text(String(i + 1), x, y + r * 0.25, r * 0.7, lit ? [0, 0, 0] : [1, 1, 1], "center");
  }
  pen.text(R.over ? (R.passed ? "Well played!" : "Try again!") : R.phase === "play" ? "Your turn!" : "Listen", 14, 30, 24, C.text);
}
function drawSnake(R, pen, w, h, C) {
  pen.rect(0, h * 0.7, w, h * 0.3, [0.93, 0.96, 1]); pen.rect(0, h * 0.8, w, h * 0.06, [0.7, 0.82, 0.92]);
  for (var i = 0; i <= 10; i++) pen.rect(w * 0.1 + i * w * 0.07, h * 0.6 - i * h * 0.035, w * 0.055, h * 0.06 + i * h * 0.035, i <= R.power && R.phase === "swing" ? (i === 10 ? C.red : C.gold) : C.dim);
  R.throws.forEach(function (p, k) { var x = w * 0.08 + w * 0.08 * p; pen.line(x, h * (0.815 + k * 0.015), x + w * 0.1, h * (0.815 + k * 0.015), C.wood, 4); });
  pen.text(R.throws.join(" + ") || "Throw at the top!", 14, 30, 22, C.text);
}
function drawGoal(R, pen, w, h, C) {
  var lane = function (i) { return w * (0.25 + i * 0.25); };
  pen.line(w * 0.12, h * 0.2, w * 0.88, h * 0.2, C.red, 6); pen.line(w * 0.12, h * 0.2, w * 0.12, h * 0.85, C.red, 6); pen.line(w * 0.88, h * 0.2, w * 0.88, h * 0.85, C.red, 6);
  if (R.phase === "setup" || R.phase === "shoot") R.guard.forEach(function (g, k) { var x = lane(g), col = k ? C.card : C.text; pen.circle(x, h * 0.42, h * 0.06, col); pen.rect(x - h * 0.05, h * 0.48, h * 0.1, h * 0.3, col); pen.line(x + h * 0.05, h * 0.7, x + h * 0.16, h * 0.36, C.wood, 5); pen.ring(x + h * 0.18, h * 0.31, h * 0.05, C.wood, 4); });
  pen.text((R.phase === "shoot" ? "Shoot! " : "") + "Goals: " + R.goals, 14, 28, 22, C.text);
}
function drawShoes(R, pen, w, h, C) {
  for (var i = 0; i < R.shoes; i++) { var x = w * (i + 0.5) / R.shoes, s = Math.min(w / R.shoes * 0.32, h * 0.22); pen.circle(x - s * 0.5, h * 0.6, s * 0.42, C.wood); pen.circle(x + s * 0.5, h * 0.6, s * 0.42, C.wood); pen.rect(x - s * 0.5, h * 0.6 - s * 0.42, s, s * 0.84, C.wood); pen.circle(x + s * 0.35, h * 0.6, s * 0.18, C.red); pen.text(String(i + 1), x, h * 0.6 + s * 1.05, s * 0.6, C.text, "center"); }
  for (var k = 0; k < 3; k++) drawStar(pen, 26 + k * 34, 28, 12, k < R.qi ? C.gold : C.dim);
}
