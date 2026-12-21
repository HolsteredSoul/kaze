// Optional crossings. World coordinates match the simulation, including the
// open throat of a wind gate. The top strip sits above the chapter progress line.
(() => {
  'use strict';
  const {sin, PI, min} = Math;
  const visible = (x, cam) => x > cam - 145 && x < cam + 1425;
  const ink = '#101b30', gold = '#ffcf64', pale = '#fff5be', jade = '#7dffda';

  // Bake the little lacquer and jade inlays once, only for the chosen path.
  function plate(w, h, draw) {
    const tile = document.createElement('canvas');
    tile.width = w * 1.5;
    tile.height = h * 1.5;
    const c = tile.getContext('2d', {willReadFrequently:true});
    c.scale(1.5, 1.5);
    c.translate(w / 2, h / 2);
    c.lineJoin = 'round';
    draw(c);
    return tile;
  }
  function paint(c, d, fill, edge, weight = 1) {
    const path = new Path2D(d);
    if (fill) { c.fillStyle = fill; c.fill(path); }
    if (edge) { c.lineWidth = weight; c.strokeStyle = edge; c.stroke(path); }
  }
  function glow(c, color, r) {
    const g = c.createRadialGradient(0, 0, 2, 0, 0, r);
    g.addColorStop(0, color);
    g.addColorStop(.46, color + '8a');
    g.addColorStop(1, color + '00');
    c.fillStyle = g;
    c.fillRect(-r, -r, 2*r, 2*r);
  }
  function beaconArt() {
    const nest = plate(160, 160, c => {
      glow(c, '#ffaf27', 80);
      const sunset = c.createLinearGradient(0, -35, 0, 34);
      sunset.addColorStop(0, '#661323');
      sunset.addColorStop(.63, '#ad2018');
      sunset.addColorStop(1, '#ff8731');
      paint(c, 'M0 -36 A36 36 0 1 1 -.1 -36Z', sunset, '#4d1a25', 4);
      paint(c, 'M0 -36 A36 36 0 1 1 -.1 -36Z', null, gold, 2);
      paint(c, 'M-30 -8 Q-24 -28 -8 -29 M8 -29 Q22 -28 30 -8', null, '#ffc267', 1.5);
      // Two gilt leaves cradle the folded bird. A red knot binds them below.
      for (let i = 0; i < 2; i++) {
        c.scale(-1, 1);
        paint(c, 'M0 27 Q22 26 47 6 Q41 24 24 30 L32 29 Q24 39 0 38Z', '#a82616', '#561822', 2);
        paint(c, 'M0 26 Q22 26 47 6 Q36 26 0 32 M9 35 L29 30 Q22 37 9 35', gold);
        paint(c, 'M19 24 Q32 19 40 13 L32 20Z', pale);
      }
      paint(c, 'M0 27 L9 35 L3 41 L6 53 L0 51 L-5 55 L-3 41 L-9 35Z', '#ce2716', '#611824', 2);
      paint(c, 'M0 30 L5 35 L0 40 L-5 35Z M0 43 L1 50 L-1 51Z', pale);
    });
    const light = plate(144, 144, c => {
      glow(c, '#ffad20', 72);
      for (let k = 0; k < 16; k++) {
        c.rotate(PI / 8);
        paint(c, 'M-1.5 20 L0 61 L1.5 20Z', k % 2 ? '#fffabd59' : '#ffed9f9c');
      }
    });
    const ribbon = plate(92, 76, c => {
      paint(c, 'M0 -20 Q-27 -14 -24 1 C-21 13 7 13 38 32 Q16 14 -8 4 L-18 0 Q-16 -11 2 -15', '#c92c12', '#6a1422', 1.5);
      paint(c, 'M-17 -9 L1 -19 L-5 -13 M-18 3 Q2 10 22 21', gold);
    });
    return {nest, light, ribbon};
  }
  // The sanctuary beyond a binding is not a save point. Give it a hanging
  // paper lamp, distinct from the stone lanterns used by checkpoints.
  function palaceLamp(c) {
    const silk = c.createLinearGradient(-29, 0, 29, 0);
    silk.addColorStop(0, '#851229');
    silk.addColorStop(.28, '#ff3e11');
    silk.addColorStop(.48, '#ffb136');
    silk.addColorStop(.75, '#f33513');
    silk.addColorStop(1, '#6e1223');
    paint(c, 'M-12 -38 Q0 -62 12 -38 M0 36 V50', null, ink, 3);
    paint(c, 'M-17 -33 C-34 -28 -34 27 -17 32 H17 C34 27 34 -28 17 -33Z', silk, ink, 2.5);
    for (let i = -3; i <= 3; i++) {
      const y = i * 8, w = 28 - i*i*.64;
      c.beginPath(); c.moveTo(-w, y); c.quadraticCurveTo(0, y+5, w, y);
      c.strokeStyle = '#6a1b1b83'; c.lineWidth = 1.4; c.stroke();
    }
    paint(c, 'M-18 -39 H18 V-32 H-18Z M-18 31 H18 V38 H-18Z', ink, ink, 2);
    paint(c, 'M-17 -34 H17 M-17 33 H17', null, gold, 2);
    paint(c, 'M0 -16 L15 0 L0 16 L-15 0Z M0 41 L6 47 L3 50 L6 61 L0 58 L-6 61 L-3 50 L-6 47Z', gold, '#701829', 2);
    paint(c, 'M0 -13 L11 0 L0 13 L-11 0Z', '#b92316');
    paint(c, 'M-8 -4 L0 1 L3 -6 L8 -4 L3 -3 L2 5Z', pale);
  }
  function galeArt() {
    const gate = plate(164, 164, c => {
      c.save(); c.scale(.69, 1); glow(c, '#00d4a3', 82); c.restore();
      // The inner tips sit at +/-32. Scale vertically to the live cut window.
      for (let i = 0; i < 2; i++) {
        c.scale(1, -1);
        paint(c, 'M-23 0 C-23 -69 23 -69 23 0 Q0 -66 -23 0', '#046968', ink, 2.8);
        paint(c, 'M-22 0 C-17 -56 18 -56 22 0 Q0 -68 -22 0', jade);
        paint(c, 'M-2 -34 Q-37 -36 -67 -61 L-45 -53 L-53 -65 Q-35 -50 -6 -50 L23 -55 Q12 -41 -2 -34Z', '#087975', ink, 2);
        paint(c, 'M-4 -40 Q-33 -40 -67 -61 Q-39 -50 -4 -45 L19 -53 Q12 -45 -4 -40', jade);
        paint(c, 'M-41 -52 L-49 -61 Q-30 -49 -13 -49 M1 -41 L15 -50 L9 -42Z', '#e4ffeb');
        paint(c, 'M0 -32 L-10 -44 L0 -61 L9 -44Z', '#0e4155', ink, 2);
        paint(c, 'M0 -33 L-7 -44 L0 -57 L7 -44Z', '#3cf3c4', pale, 1.5);
        paint(c, 'M0 -35 L-5 -44 L0 -54 L5 -44Z', '#006d65');
        paint(c, 'M0 -41 L-2 -45 L0 -51 L2 -45Z', '#fffbed');
      }
      paint(c, 'M-20 -1 Q-21 7 -18 17 M20 -1 Q21 7 18 17', null, jade, 2);
    });
    const arrow = plate(48, 36, c => {
      paint(c, 'M-18 -12 L-1 0 L-18 12 L-11 0 Z M-2 -13 L17 0 L-2 13 L5 0Z', jade, ink, 3);
      paint(c, 'M-2 -13 L17 0 L-2 13 L9 0Z', '#f5fff0');
    });
    const pull = plate(200, 224, c => {
      for (let i = 0; i < 2; i++) {
        c.rotate(PI);
        paint(c, 'M-90 -4 C-88 -110 40 -146 79 -58 C28 -146 -86 -94 -90 -4 M-76 -65 Q-50 -111 4 -111 Q-45 -108 -76 -65', '#7effd9cd');
        paint(c, 'M21 -103 Q56 -97 72 -71 L62 -79 L66 -82 L42 -96Z', '#e4ffef');
      }
    });
    return {gate, arrow, pull};
  }

  let beacon, gale, lamp;
  const destination = new Path2D('M-18 -12 L0 7 L18 -12 L0 -5Z');
  function escort(c, g, cam, t, motion) {
    const {nest, light, ribbon} = beacon ||= beaconArt();
    const {carry, sites} = g.path;
    for (const s of sites) {
      if (!s.done && s !== carry && visible(s.x, cam)) {
        c.save();
        c.translate(s.x, s.y + 3*sin(t*3));
        c.drawImage(nest, -80, -80, 160, 160);
        // Keep the raised wing legible against the lacquer even at rest.
        KazeCrane.draw(c, -.19 + .10*sin(5*t), .51);
        c.restore();
      }
      if (!visible(s.homeX, cam)) continue;
      if (g.stage === 3) {
        lamp ||= plate(76, 128, palaceLamp);
        c.drawImage(lamp, s.homeX - 38, s.homeY - 137 + 3*sin(t*3), 76, 128);
      }
      if (s !== carry && !s.done) continue;
      const u = motion && s.done ? min(1, (g.time - s.at) / .98) : 1;
      const size = 64 + 92*sin(PI*u);
      c.save();
      c.translate(s.homeX, s.homeY - 149);
      c.drawImage(light, -size, -size, 2*size, 2*size);
      if (s.done) {
        c.translate(0, 54*(1-u));
        KazeCrane.draw(c, -.19 + .10*sin(5*t), .42);
      } else {
        c.translate(0, 5*sin(5*t));
        c.fillStyle = gold; c.fill(destination);
        c.strokeStyle = ink; c.lineWidth = 2.5; c.stroke(destination);
      }
      c.restore();
    }
    if (!carry || g.dead) return;
    const p = g.player;
    c.save();
    c.translate(p.x, p.y);
    c.scale(p.facing, 1);
    c.translate(-55, -105 + 4*sin(5*t));
    c.drawImage(light, -54, -54, 108, 108);
    c.drawImage(ribbon, -42, -12, 84, 70);
    KazeCrane.draw(c, t - .2, .4);
    c.restore();
  }
  function cut(c, g, cam, t, motion) {
    const {gate, arrow, pull} = gale ||= galeArt();
    const h = 82 * g.path.tolerance / 32;
    for (const s of g.path.sites) {
      if (!visible(s.x, cam)) continue;
      c.save();
      c.translate(s.x, s.y);
      if (s.done) {
        const u = motion ? min(1, (g.time - s.at) / .42) : 1;
        c.globalAlpha = 1 - .74*u;
        c.scale(1 + .8*sin(PI*u), 1 + .46*sin(PI*u));
      }
      c.drawImage(gate, -82, -h, 164, 2*h);
      if (!s.done) c.drawImage(arrow, -17 + 1.5*sin(6*t), -15, 34, 30);
      c.restore();
    }
    if (g.path.until > g.time && !g.dead) {
      c.save();
      c.translate(g.player.x, g.player.y - 32);
      c.globalAlpha = min(1, 4*(g.path.until - g.time));
      c.drawImage(pull, -100, -112, 200, 224);
      c.restore();
    }
  }
  function draw(c, g, cam, enhance, reduced) {
    const motion = enhance && !reduced;
    const t = motion ? g.time : 0;
    if (g.path.route === 'beacon') escort(c, g, cam, t, motion);
    else cut(c, g, cam, t, motion);
  }

  const brush = new Path2D('M-232 -12 L-204 -13 L-213 -15 L-60 -15 L217 -16 L210 -13 L231 -11 L222 -7 L228 2 L214 9 L227 13 L42 15 L-218 16 L-208 13 L-230 10 L-223 3 L-228 -2 L-221 -7Z');
  function hud(c, g) {
    const {route, count, total, wards, carry, until} = g.path;
    const warm = route === 'beacon';
    const accent = warm ? gold : jade;
    let goal;
    if (warm) {
      goal = carry ? 'Reach the lantern' : wards ? 'Mote shield  × ' + wards :
        count === total ? 'All cranes safe' : 'Touch a crane · Reach its lantern';
    } else {
      goal = until > g.time ? 'Mote pull  ·  ' + Math.ceil(until - g.time) + ' s' :
        count === total ? 'All gates cut' : 'Dash right through jade gates';
    }
    c.save();
    c.translate(640, 21);
    c.fillStyle = '#111622ef'; c.fill(brush);
    c.textBaseline = 'middle';
    c.textAlign = 'center';
    c.fillStyle = accent;
    c.font = 'bold 18px Georgia, serif';
    c.fillText((warm ? 'Beacon  ' : 'Gale  ') + count + '/' + total, -148, 1, 106);
    c.fillRect(-81, -7, 1.5, 14);
    c.font = 'bold 18px "Trebuchet MS", Arial, sans-serif';
    c.fillStyle = '#fff6e1';
    c.fillText(goal, 64, 1, 263);
    c.restore();
  }

  globalThis.KazeRouteArt = {draw, hud};
})();
