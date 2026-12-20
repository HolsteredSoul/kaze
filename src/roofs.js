// Chapter IV. Reusable artwork for the storm palace, wall runs and dragon.
(() => {
  'use strict';
  const { sin, cos, PI, ceil, floor, max, min } = Math;
  const ink = '#0c1325', shadow = '#090d19', brass = '#bd7337', gold = '#efa64d', shine = '#fff4ad';
  const teal = '#56f3ee';
  const clamp = x => max(0, min(x, 1));

  // CPU-backed caches stay valid during screen recording and GPU context loss.
  // Bake only on a visit to the palace. Keys come from a small, fixed set.
  const cache = new Map();
  function plate(key, w, h, render) {
    if (cache.has(key)) return cache.get(key);
    const canvas = typeof OffscreenCanvas === 'function' ?
      new OffscreenCanvas(w * 2, h * 2) : document.createElement('canvas');
    canvas.width = w * 2;
    canvas.height = h * 2;
    const c = canvas.getContext('2d', { willReadFrequently: true });
    c.scale(2, 2);
    c.lineJoin = 'round';
    render(c, w, h);
    cache.set(key, canvas);
    return canvas;
  }
  function paint(c, path, fill, edge, width = 1) {
    const p = typeof path === 'string' ? new Path2D(path) : path;
    if (fill) { c.fillStyle = fill; c.fill(p); }
    if (edge) { c.strokeStyle = edge; c.lineWidth = width; c.stroke(p); }
  }
  function poly(c, fill, ...xy) {
    c.fillStyle = fill;
    c.beginPath();
    c.moveTo(xy[0], xy[1]);
    for (let i = 2; i < xy.length; i += 2) c.lineTo(xy[i], xy[i + 1]);
    c.fill();
  }
  function bar(c, color, x, y, w, h) {
    c.fillStyle = color;
    c.fillRect(x, y, w, h);
  }
  function shade(c, x0, y0, x1, y1, ...colors) {
    const g = c.createLinearGradient(x0, y0, x1, y1);
    colors.forEach((v, i) => g.addColorStop(i / (colors.length - 1), v));
    return g;
  }
  function disk(c, x, y, r, color) {
    c.fillStyle = color;
    c.beginPath();
    c.arc(x, y, r, 0, 2 * PI);
    c.fill();
  }
  function speckle(c, w, h, count) {
    c.save();
    c.globalCompositeOperation = 'source-atop';
    let state = 13;
    const random = () => ((state = Math.imul(state, 1664525) + 1013904223) >>> 0) / 4294967296;
    for (let i = 0; i < count; i++)
      bar(c, i & 1 ? '#ffc57b4d' : '#030c2550', random() * w, random() * h, .45 + random() * 1.9, random() + .3);
    c.restore();
  }

  function room(c, w, h) {
    // A bay of glowing lattice windows behind the timber gallery.
    bar(c, '#10132a', 0, 0, w, h);
    bar(c, shade(c, 0, 14, 0, 99, '#481833', '#f16a2e', '#ffd581', '#bf391c'), 9, 14, w - 18, 85);
    for (let i = 1; i <= 11; i++) {
      const x = i * 10;
      bar(c, '#371829', x, 14, i % 3 ? 2 : 5, 86);
      if (i % 3 === 0) bar(c, '#cf5b2f', x, 14, 1, 85);
    }
    for (let i = 0; i <= 5; i++) bar(c, '#351a30', 9, 18 + 15 * i, w - 18, 2);
    // Painted silhouettes and curling branch shadows on paper screens.
    paint(c, 'M8 59 Q48 48 60 23 Q53 42 42 47 L65 48 L38 50 L20 56 L9 71 Z M82 88 L91 66 L85 52 L94 64 L111 26 L102 58 Z',
      '#2a133d77');
    paint(c, 'M14 40 l22 -5 -4 4 7 1 -8 4 -17 -1 Z M48 46 l19 -5 10 3 -10 2 -24 1 Z M83 65 l6 -5 14 3 8 -6 1 10 -13 2 Z', '#2918308f');
    bar(c, shade(c, 0, 0, 0, 63, '#08091b', '#13122cdf', '#220c2500'), 0, 0, w, 72);
    const red = shade(c, 0, 0, 16, 0, '#361327', '#9c221d', '#ea3b17', '#62192a');
    for (const x of [0, w - 15]) {
      c.save(); c.translate(x, 0);
      bar(c, red, 0, 0, 15, 124);
      bar(c, '#1b1828', 0, 0, 15, 24);
      bar(c, gold, 0, 24, 15, 2);
      bar(c, brass, 0, 81, 15, 3);
      c.restore();
    }
    bar(c, '#2a1325', 0, 88, w, 42);
    for (let i = 0; i <= 6; i++) bar(c, '#841d23', i * 20, 75, 4, 31);
    bar(c, '#c32c17', 0, 76, w, 4);
    bar(c, '#ff9b48', 0, 76, w, 1.3);
    bar(c, '#5c1722', 0, 80, w, 2);
    bar(c, '#a6241b', 0, 95, w, 5);
    bar(c, '#de7735', 0, 95, w, 1);
    bar(c, shade(c, 0, 101, 0, 131, '#3c4263', '#1c274a', '#080e22'), 0, 101, w, 31);
    for (let i = 0; i < w; i += 12) {
      bar(c, '#667899', i, 101, 2, 21);
      bar(c, '#131733', i + 6, 103, 4, 20);
      disk(c, i + 1, 123, 4, '#0b152b');
      disk(c, i + 1, 123, 2.4, '#866441');
    }
    bar(c, '#83271e', 0, 130, w, 6);
    bar(c, brass, 0, 130, w, 1.4);
    bar(c, shade(c, 0, 133, 0, h, '#411627', '#110e23', '#10132a'), 0, 136, w, h - 136);
    speckle(c, w, h, 400);
  }

  function door(c,w,h) {
    room(c,w,h);
    const mahogany = shade(c,0,4,0,88,'#100d22','#401529','#912821','#351528');
    bar(c, mahogany, 20, 14, 80, 62);
    for (let x = 23; x < 100; x += 7) bar(c,'#280f29',x,16,1.1,60);
    bar(c, ink, 57, 14, 6, 62);
    bar(c, brass, 58, 16, 1.1, 60);
    bar(c, brass, 61, 16, 1.1, 60);
    for (const x of [23,96]) bar(c,'#be582c',x,16,1.5,60);
    disk(c,60,51,17,ink);
    disk(c,60,51,15.5,brass);
    disk(c,60,51,14,'#571927');
    paint(c,'M46 49 Q61 43 65 35 Q65 43 58 48 L72 43 L51 57 L53 52 Q67 49 71 56 Q64 54 61 60 L54 64 Q56 56 63 54 L52 54 Z',gold);
    bar(c,'#49172b',19,16,82,5);
    bar(c,'#9a4026',19,20,82,1.6);
    speckle(c,w,76,250);
  }

  function beam(c, w, broken) {
    if (broken) {
      const n = ceil(w / 16);
      c.beginPath(); c.moveTo(w * .085, 44);
      for (let i = 1; i < n; i++) {
        const u = i / n;
        const x = w * (.085 + u * .83);
        const y = 60 + 24 * sin(PI * u) + 7 * sin(i * 84);
        c.lineTo(x - 7, y - 9);
        c.lineTo(x, y + 8 * sin(i * 2));
        c.lineTo(x + 5, y - 8);
      }
      c.lineTo(w * .915, 42);
      c.fillStyle = '#1b1428';
      c.fill();
      for (let i = 1; i < n; i++) {
        const x = w * (.085 + .83 * i / n);
        const y = 55 + 24 * sin(PI * i / n);
        poly(c, i % 2 ? '#733034' : '#362846', x - 10, 49, x - 1, 51, x - 6, y, x - 3, y - 10);
      }
    }
    const wood = shade(c, 0, 30, 0, 70, '#441526', '#952428', '#e4431d', '#501227');
    bar(c, ink, 17, 28, w - 34, 27);
    for (let i = 0, n = floor((w - 50) / 23); i <= n; i++) {
      const x = 25 + (w - 50) * i / n;
      poly(c, '#4f1626', x - 10, 42, x + 10, 42, x + 4, 61, x - 4, 61);
      bar(c, wood, x - 6, 44, 12, 10);
      bar(c, '#ba7035', x - 5, 51, 10, 1.5);
    }
    bar(c, ink, 24, 54, w - 48, 12);
    bar(c, wood, 25, 54, w - 50, 8);
    bar(c, gold, 25, 54, w - 50, 1.4);
    bar(c, '#862519', 33, 64, w - 66, 2);
    for (const side of [0, 1]) {
      c.save();
      if (side) { c.translate(w, 0); c.scale(-1, 1); }
      paint(c, 'M11 28 L39 34 L57 64 H44 Z', '#ba2f17', '#351228', 1.6);
      paint(c, 'M14 31 L40 36 L46 46 L34 43 Z M27 51 H38 V60 H27 Z', ink, brass);
      paint(c, 'M28 35 L34 38 L31 41 L26 39 Z M33 53 L36 56 L33 59 L30 56 Z', gold);
      c.restore();
    }
  }

  function ornaments(c, w, broken) {
    for (const side of [0, 1]) {
      c.save();
      if (side) { c.translate(w, 0); c.scale(-1, 1); }
      paint(c, 'M0 -7 Q6 2 23 5 L21 10 L14 9 L11 17 Q0 10 0 -7 Z', '#311c2b', brass, 1.6);
      paint(c, 'M1 -5 Q5 2 17 6 L10 6 L9 13 Q2 10 1 -5', gold);
      paint(c, 'M3 -4 L11 5 L6 3 L2 0 Z', shine);
      disk(c, 10, 10, 5, '#512731');
      disk(c, 10, 10, 4, gold);
      disk(c, 10, 10, 2.4, '#5e3835');
      disk(c, 10, 9, 1.1, shine);
      c.restore();
    }
    const top = broken ? '#ff8650' : '#ffda71';
    bar(c, '#121b28', 8, .4, w - 16, 6);
    bar(c, broken ? '#b82e18' : '#b77321', 8, 1.5, w - 16, 3.6);
    bar(c, top, 7, 0, w - 14, 2.6);
    bar(c, broken ? '#fff1a1' : '#fffbc0', 7, .2, w - 14, 1);
  }
  function roof(c, w, broken) {
    c.translate(0, 10);
    beam(c, w, broken);
    const count = Math.round(w / 15);
    const edge = u => 12 + 28 * (1 - Math.pow(2 * u - 1, 4));
    const slate = shade(c, 0, 0, 0, 48,
      ...(broken ? ['#8d6488','#3f335e','#643549','#282035'] : ['#5785a2','#233962','#19365b','#0c1528']));
    const gloss = broken ? '#b47989' : '#65829f';
    for (let i = 0; i < count; i++) {
      const a = i / count, b = (i + 1) / count;
      const x = w * a, X = w * b, y = edge(a), Y = edge(b);
      const u = x * .93 + w * .035, U = X * .93 + w * .035;
      poly(c, ink, x, y - 3, X + 1, Y - 3, X + 1, Y + 9, x + .6, y + 9);
      poly(c, broken ? '#b75135' : '#b48447', x, y + 4, X + 1, Y + 4, X + 1, Y + 6, x, y + 6);
      poly(c, slate, u, 3, U + 1, 3, X + 1, Y, x, y);
      for (let row = 1; row <= 3; row++) {
        const k = row / 3;
        const x1 = u + (x - u) * k, x2 = U + (X - U) * k;
        const y1 = 3 + (y - 3) * k, y2 = 3 + (Y - 3) * k;
        poly(c, '#10132c', x1, y1, x2, y2, (x1 + x2) / 2, (y1 + y2) / 2 + 2);
        poly(c, gloss, x1, y1 - .8, x2, y2 - .8, (x1 + x2) / 2, (y1 + y2) / 2 + .5);
      }
      poly(c, '#081226', u - 2, 4, u + 3, 4, x + 5, y + 1, x - 3, y);
      poly(c, gloss, u - 2, 4, u + 1, 4, x + 1, y, x - 3, y);
      poly(c, '#b3bfccaa', u - 1, 4, u + .3, 4, x - 2, y);
      disk(c, x + 1, y, 5.3, ink);
      disk(c, x + 1, y, 4.2, i % 4 ? gloss : gold);
      disk(c, x + 1, y, 3, '#202543');
      disk(c, x + 1, y, 1.5, i % 4 ? '#9494a7' : shine);
    }
    ornaments(c, w, broken);
    c.translate(0, -10);
    speckle(c, w, 102, floor(w * 2.3));
  }
  const palace = (c,w) => roof(c,w,false);
  const fragment = (c,w) => roof(c,w,true);

  // The banners bend around the rod, with motion increasing at the torn hem.
  const flag = new Path2D('M-14 0 H14 L10 79 L7 73 L6 89 L-3 79 L-5 96 L-8 76 L-12 84 Z');
  const crest = new Path2D('M0 23 L9 32 L0 43 L-9 32 Z M0 26 L-6 32 L0 40 L6 32 Z M0 29 L3 33 L0 37 L-3 33 Z');
  function banner(c, x, t, length) {
    const lean = .19 + .1 * sin(t * 2.8);
    const wave = 5 * sin(t * 4.3);
    c.save();
    c.translate(x, 63);
    bar(c, '#c4782e', -17, 0, 34, 2);
    c.transform(1, 0, -lean, length, 0, 0);
    paint(c, flag, '#a11918', '#461322', 1.3);
    c.beginPath();
    c.moveTo(-12, 1);
    c.bezierCurveTo(1, 26, wave - 6, 59, -6, 88);
    c.lineTo(2, 78);
    c.quadraticCurveTo(wave + 4, 32, -5, 1);
    c.fillStyle = '#ef371b';
    c.fill();
    paint(c, crest, '#ffda77');
    bar(c, '#f6a746', -10, 1, 1, 60);
    bar(c, '#f6a746', 9, 1, 1, 60);
    bar(c, '#531029', -13, 3, 26, 4);
    c.restore();
  }
  const crack = new Path2D('M-3 0 L4 8 L-6 16 L2 21 L0 25 L8 39 L0 45 L13 57 L1 47 L-2 53 L-2 41 L4 38 L-3 27 L-11 34 L-20 30 L-12 32 L-4 23 L-12 16 L-2 8 L-8 0 Z');
  const fissure = new Path2D('M-5 1 L1 8 L-9 16 L0 22 L-2 26 L6 38 L-1 44 L9 54 M-2 24 L-11 33 L-18 31');

  function collapse(c, p, tex) {
    const age = 1.8 - p.cooldown;
    if (age < .98) {
      const n = ceil(p.w / 34), slice = p.w / n;
      const source = tex.width / n;
      const alpha = c.globalAlpha;
      for (let i = 0; i < n; i++) {
        const dt = max(0, age - .07 * (1 + sin(63 * i)));
        const vy = 72 * cos(41 * i);
        const offset = dt * (vy + dt * 710);
        if (offset + p.y > 770) continue;
        c.save();
        c.globalAlpha = alpha * clamp(1.9 - dt * 2.3);
        c.translate((i + .5) * slice + sin(i * 38) * dt * 145, 45 + offset);
        c.rotate(sin(67 * i + 1) * dt * 4.6);
        c.drawImage(tex, i * source, 0, source, tex.height, -slice * .5, -55, slice + .5, 110);
        c.restore();
      }
      for (let i = 0; i < 17; i++) {
        const x = (i / 17) * p.w + sin(i * 62) * age * 179;
        const y = 24 + age * (age * 550 - 145 * cos(63 * i));
        c.globalAlpha = alpha * clamp(1.2 - age * 1.4);
        bar(c, i % 2 ? '#ffa751' : '#2a1e32', x, y, 3 + i % 4, 3);
      }
      c.globalAlpha = alpha;
    } else if (p.cooldown < .34) {
      c.globalAlpha *= .5 * (1 - p.cooldown / .34);
      c.drawImage(tex, 0, 22 * p.cooldown - 10, p.w, 110);
    }
  }

  function draw(c,p,t,index = 0) {
    const broken = p.kind === 'roof';
    const w = p.w;
    const width = broken ? 248 : w < 260 ? 216 : w < 410 ? 336 : w < 540 ? 480 : w < 850 ? 680 : 936;
    const texture = plate(width + (broken ? 1 : 0), width, 110, broken ? fragment : palace);
    c.save(); c.translate(p.x, p.y);
    if (broken && p.active === false) {
      collapse(c,p,texture);
      c.restore();
      return;
    }
    const stress = clamp(p.shake || 0);
    if (stress) c.translate(3 * stress * cos(t * 75), 1.8 * stress * sin(t * 98));
    if (!broken) {
      const bay = plate('gallery',120,160,room);
      const doors = plate('doors',120,160,door);
      const n = max(1,Math.round((w - 80) / 120));
      const pitch = (w - 80) / n;
      const alpha = c.globalAlpha;
      for (let y = 56, row = 0; y < 722 - p.y; y += 159, row++) {
        for (let i = 0; i < n; i++) {
          const shutter = n > 2 && (i + row + index) % 3 === 1;
          c.drawImage(shutter ? doors : bay, 40 + pitch * i, y, pitch + .5, 160);
        }
        if (row) {
          c.globalAlpha = alpha * min(.68,.34 * row);
          bar(c,'#061024',40,y,w - 80,159);
          c.globalAlpha = alpha;
        }
      }
    }
    c.drawImage(texture,0,-10,w,110);
    if (broken) {
      const n = ceil(w / 109);
      for (let i = 0; i < n; i++) {
        c.save();
        c.translate((i + .47 + .13 * sin((index + i) * 7)) * w / n, 0);
        c.scale((i + index) % 2 ? -1 : 1, .6 + .21 * sin(i * 24) + stress * .6);
        paint(c, crack, ink);
        paint(c, fissure, null, stress ? '#fff2aa' : '#ff602c', 1.25 + stress * 1.8);
        c.restore();
      }
      if (stress) {
        c.globalAlpha *= (.32 + .31 * sin(t * 30)) * stress;
        bar(c, '#ff2910', 3, 0, w - 6, 7);
      }
    } else {
      banner(c, 48, t + index, 1.05);
      if (w >= 240) banner(c, w - 46, t * .93 + index + 1, .75 + .21 * cos(index));
    }
    c.restore();
  }

  function pillar(c,w,h) {
    bar(c, shade(c, 0, 0, w, 0, '#1a1630','#7d221d','#ea521d','#83211d','#14182a'),0,0,w,h);
    bar(c, shade(c, 5, 0, 33, 0, '#10243b','#075467','#10233d'), 5,0,w - 10,h);
    for (const x of [3,33]) bar(c,gold,x,0,1.4,h);
    for (const x of [6,31]) bar(c,'#21bbca',x,0,.9,h);
    for (let i = 0; i < h; i += 16) {
      poly(c,'#146579',11,i + 1,19,i - 4,27,i + 1,19,i - 1);
      bar(c, '#2e2426', 0,i + 9,5,3);
      bar(c, '#2e2426', 33,i + 9,5,3);
    }
    speckle(c,w,h,62);
  }
  const cap = new Path2D('M-23 1 H23 L18 14 H-18 Z');
  const chevron = new Path2D('M-10 8 L0 -5 L10 8 L0 2 Z M-8 -3 L0 -13 L8 -3 L0 -8 Z');
  function wall(c,x,top,bottom,t,lit) {
    const h = bottom - top;
    if (h <= 0) return;
    const art = plate('pillar',38,96,pillar);
    c.save();
    c.translate(x,top);
    const n = ceil(h / 96);
    for (let i = 0; i < n; i++) c.drawImage(art,-19,i * h / n,38,h / n + .5);
    bar(c,lit ? '#bffff9' : '#25d9e6',-19,1,2.1,h);
    if (lit) bar(c,'#00edff35',-16,0,31,h);
    const alpha = c.globalAlpha;
    for (let y = 13 + (1 - (t * 1.65) % 1) * 43; y < h - 12; y += 43) {
      c.save(); c.translate(0,y);
      c.globalAlpha = alpha * clamp((y - 11) / 17) * clamp((h - y - 10) / 17);
      paint(c,chevron,lit ? '#edfffd' : '#64f4f0','#31eaf8',1);
      c.restore();
    }
    for (let i = 0; i < 2; i++) {
      c.save();
      if (i) { c.translate(0,h); c.scale(1,-1); }
      paint(c,cap,ink,brass,1.9);
      bar(c,shine,-22,1,44,1.9);
      bar(c,gold,-19,11,38,1.3);
      bar(c,teal,-8,5,16,3.2);
      c.restore();
    }
    c.restore();
  }

  globalThis.KazeRoofs = {draw,wall};
})();
