// Torii and way lantern. Bake the timber, stone, gilt and painted detail once.
(() => {
  'use strict';

  const ink = '#24191b', gold = '#f5bd56', pale = '#ffe397', blue = '#0b2430';
  const { sin, cos, PI } = Math;

  function tile(width, height, render) {
    const canvas = typeof OffscreenCanvas === 'function' ?
      new OffscreenCanvas(width * 2, height * 2) : document.createElement('canvas');
    canvas.width = width * 2;
    canvas.height = height * 2;
    const c = canvas.getContext('2d',{willReadFrequently:true});
    c.scale(2, 2);
    c.translate(width * .5, height);
    c.lineJoin = 'round';
    render(c);
    return canvas;
  }

  function wash(c, x1, y1, x2, y2, ...colors) {
    const g = c.createLinearGradient(x1, y1, x2, y2);
    colors.forEach((color, i) => g.addColorStop(i / (colors.length - 1), color));
    return g;
  }

  function shape(c, path, fill, line, weight = 1) {
    if (typeof path === 'string') path = new Path2D(path);
    if (fill) {
      c.fillStyle = fill;
      c.fill(path);
    }
    if (line) {
      c.strokeStyle = line;
      c.lineWidth = weight;
      c.stroke(path);
    }
  }

  // Flecks of bright and dark pigment, clipped to the painted surfaces.
  function fleck(c, width, height, count) {
    let seed = 3167;
    function random() {
      seed = Math.imul(seed, 1664525) + 1013904223 | 0;
      return (seed >>> 0) / 4294967296;
    }
    c.save();
    c.globalCompositeOperation = 'source-atop';
    for (let i = 0; i < count; i++) {
      c.fillStyle = random() < .46 ? '#ffd08946' : '#211b2829';
      c.fillRect((random() - .5) * width, -random() * height, .3 + random() * 2, .4 + random() * .95);
    }
    c.restore();
  }

  function crest(c, y, size) {
    c.save();
    c.translate(0, y);
    c.scale(size, size);
    shape(c, 'M-8 -9 L-3 -5 Q0 -6 3 -5 L8 -9 L7 1 Q6 5 0 9 Q-6 5 -7 1 Z', '#fff1c5');
    shape(c, 'M-6 -2 Q-2 -1 -1 3 Q-5 2 -6 -2 M6 -2 Q2 -1 1 3 Q5 2 6 -2 M0 -5 L1 -2 L0 0 L-1 -2 Z M-2 5 L2 5 L0 7 Z', '#952215');
    c.restore();
  }

  // Local left pier. Mirror to create the right, including the gilt edge
  // facing the opening. The shaft splays at its foot.
  function pier(c) {
    const stone = wash(c, -126, 0, -76, 0, '#082133', '#374653', '#24414a', '#72776a');
    shape(c, 'M-126 0 L-124 -8 L-119 -10 L-116 -17 L-84 -17 L-81 -10 L-76 -8 L-74 0 Z', stone, ink, 1.5);
    shape(c, 'M-124 -8 L-119 -10 L-81 -10 L-76 -8 Z M-114 -14 L-97 -16 L-84 -14 Z', '#bf9b6a');
    shape(c, 'M-102 -4 L-82 -6 L-76 -4 Z M-119 -7 L-113 -1 L-121 -3 Z', '#17232d');
    c.save();
    c.translate(-100, -15);
    c.rotate(.054);
    const lacquer = wash(c, -13, 0, 13, 0, '#632025', '#9c1911', '#e5300d', '#ff5921', '#eb3715');
    shape(c, 'M-13 0 L-11 -196 L11 -196 L13 0 Z', lacquer, '#521e1b', 1.2);
    shape(c, 'M8 -192 L10 -181 L11 -41 L8 -113 L7 -57 Z M4 -115 L6 -91 L4 -77 Z', '#ff956044');
    shape(c, 'M-10 -182 L-7 -166 L-8 -98 L-10 -111 Z M-5 -95 L-4 -58 L-6 -35 Z', '#56202d80');
    shape(c, 'M-12 -180 L11 -180 L11 -162 L-10 -169 Z M-11 -146 L12 -146 L12 -133 L-3 -139 L-12 -131 Z', '#49182084');
    shape(c, 'M-15 -192 L15 -192 L16 -180 L-16 -180 Z M-14 -43 L14 -43 L15 0 L-15 0 Z',
      wash(c, -15, 0, 15, 0, '#0c1725', '#172c37', '#324448', '#536360', '#20363f'), ink, 1.2);
    shape(c, 'M-13 -35 H-8 L-12 -11 Z M8 -35 H11 L10 -17 Z M-11 -182 L8 -183 L-4 -181 Z', '#71857785');
    shape(c, 'M-11 -31 L-6 -23 L-11 -15 M11 -31 L6 -23 L11 -15', null, '#bd8842', .9);
    shape(c, 'M-15 -187 L15 -187 L16 -184 L-16 -184 Z M-15 -44 L15 -44 L15 -39 L-15 -39 Z M-14 -4 L14 -4 L14 -1 L-14 -1 Z',
      wash(c, -14, 0, 14, 0, '#8f4c24', '#df9445', pale, '#e79d42'), ink, .8);
    shape(c, 'M-14 -37 H14 M-13 -7 H13 M-14 -181 H14', null, '#ab6831', 1.4);
    shape(c, 'M0 -32 L5 -23 L0 -14 L-5 -23 Z M0 -28 L-2 -23 L0 -18 L2 -23 Z', gold);
    shape(c, 'M11 -169 L12 -56 M12 -37 L13 -10', null, '#ffb259', 1.4);
    c.restore();
  }

  function eaves(c) {
    // A red tie beam and ink-blue cap rise to outward-curving ends.
    shape(c, 'M-140 -182 Q0 -178 140 -182 L139 -166 Q0 -163 -139 -166 Z',
      wash(c, 0, -182, 0, -165, '#ff8344', '#f44311', '#ca210d', '#8f1917'), '#561913', 1.4);
    shape(c, 'M-138 -180 Q0 -177 138 -180 M-139 -167 Q0 -164 139 -167', null, '#ffac53', 1.4);
    shape(c, 'M-160 -232 Q0 -210 160 -232 L150 -211 Q0 -193 -150 -211 Z',
      wash(c, 0, -225, 0, -202, '#70211b', '#982013', '#ed3a0e', '#ffc252'), '#621f19', 2);
    shape(c, 'M-154 -223 Q0 -201 154 -223 L151 -217 Q0 -196 -151 -217 Z', '#ea380c');
    shape(c, 'M-166 -246 C-108 -225 108 -225 166 -246 L158 -227 C86 -211 -86 -211 -158 -227 Z',
      wash(c, 0, -245, 0, -215, '#3c6573', '#1b444b', '#142735', '#07121d'), '#161c21', 2.2);
    shape(c, 'M-165 -245 C-104 -224 104 -224 165 -245 L157 -240 C84 -222 -84 -222 -157 -240 Z', '#73908b');
    shape(c, 'M-158 -230 C-83 -214 83 -214 158 -230 M-149 -212 Q0 -195 149 -212', null, gold, 1.8);
    shape(c, 'M-126 -231 L-75 -225 L-109 -227 Z M70 -224 L141 -234 L105 -227 Z', '#9eb199');
    for (const side of [-1, 1]) {
      c.save();
      c.scale(side, 1);
      shape(c, 'M129 -182 H140 L139 -166 H129 Z M145 -224 L153 -226 L147 -210 L139 -209 Z', blue, ink);
      shape(c, 'M131 -181 V-167 M137 -181 V-167 M148 -224 L142 -209', null, gold, 1.2);
      shape(c, 'M135 -178 L137 -174 L135 -170 L132 -174 Z', pale);
      shape(c, 'M90 -178 L94 -174 L90 -170 L86 -174 Z', '#fec266', '#832010', .9);
      shape(c, 'M154 -240 L166 -246 L158 -227 L147 -225 Z', blue, ink);
      shape(c, 'M155 -239 L162 -242 L156 -228 L150 -227 Z', null, gold);
      c.restore();
    }
    shape(c, 'M-16 -210 H16 V-169 L12 -165 H-12 L-16 -169 Z', '#23181b', ink, 2);
    shape(c, 'M-13 -207 H13 V-171 L10 -168 H-10 L-13 -171 Z', '#9e1e12', gold, 2);
    shape(c, 'M-11 -205 H11 V-173 L7 -170 H-7 L-11 -173 Z', '#531c19', '#c5752c');
    shape(c, 'M0 -204 L2 -201 L0 -198 L-2 -201 Z M0 -178 L2 -175 L0 -172 L-2 -175 Z', gold);
    crest(c, -188, 1.04);
  }
  function garland(c) {
    const rope = new Path2D('M-95 -165 Q0 -108 95 -165');
    shape(c, rope, null, '#381818', 8);
    shape(c, rope, null, '#9c5120', 6.5);
    shape(c, rope, null, gold, 3);
    for (let i = -19; i <= 19; i++) {
      const x = i * 4.8;
      c.save();
      c.translate(x, -136.5 - .3 * x * x / 95);
      c.rotate(-.006 * x);
      shape(c, 'M-3 2 L.5 -3.6 L3 -2 L-.5 3.2 Z', '#e69e41', '#60371a', .8);
      shape(c, 'M-1 0 L1 -3 L2.5 -2 Z', pale);
      c.restore();
    }
    shape(c, 'M-5 -141 L5 -141 L4 -132 H-4 Z M-3 -129 H3 L6 -113 L1 -115 L0 -110 L-1 -114 L-6 -112 Z', '#cb751e', '#64301c');
    shape(c, 'M-4 -140 H4 V-137 H-4 Z M-3 -133 H3 V-129 H-3 Z M-1 -128 L0 -116 L1 -128 Z', pale);
  }

  const gateArt = tile(342, 252, c => {
    pier(c);
    c.save();
    c.scale(-1, 1);
    pier(c);
    c.restore();
    eaves(c);
    garland(c);
    fleck(c, 330, 246, 4400);
  });
  const paper = tile(20, 34, c => {
    shape(c, 'M-5 -33 H5 L1 -24 L7 -21 L2 -14 L7 -10 L-2 -1 L-7 -5 L0 -12 L-6 -16 L0 -21 L-6 -24 Z', '#fff8de', '#8d5c34', .8);
    shape(c, 'M-6 -24 L1 -24 L0 -21 Z M-6 -16 L2 -14 L0 -12 Z M7 -10 L2 -14 L0 -12 Z', '#d3ac78');
    shape(c, 'M-5 -33 H5 V-30 H-5 Z', '#c5360d');
  });

  function granite(c) {
    const rock = wash(c, -31, 0, 34, 0, '#101f2d', '#2e4749', '#76836f', '#475d5b', '#132839');
    const bronze = wash(c, -19, 0, 19, 0, '#774026', '#d89444', pale, '#af602a');
    // Three tiers of stone and an octagonal column.
    shape(c, 'M-27 0 L-26 -7 L-20 -11 L-19 -15 L-13 -20 L-10 -47 L-19 -50 L-24 -57 L-28 -58 V-64 H28 V-58 L24 -57 L19 -50 L10 -47 L13 -20 L19 -15 L20 -11 L26 -7 L27 0 Z', rock, blue, 1.7);
    shape(c, 'M-25 -6 H26 L19 -10 H-19 Z M-18 -14 H18 L11 -20 H-11 Z M-23 -56 H23 L17 -52 H-17 Z', '#80937c');
    shape(c, 'M-26 -7 H26 M-19 -13 H19 M-27 -59 H27 M-11 -46 H11 M-12 -22 H12', null, '#132535', 2);
    shape(c, 'M-27 -63 H27 V-61 H-27 Z M-24 -7 L-16 -10 L21 -9 Z M-12 -48 H12 V-45 H-12 Z', bronze);
    shape(c, 'M-9 -50 H9 V-19 L0 -13 L-9 -19 Z', '#ae1c11', ink, 1.3);
    shape(c, 'M-6 -49 H7 V-21 L0 -16 L-6 -21 Z', '#e33311', gold, .8);
    crest(c, -32, .68);
    shape(c, 'M-11 -50 H11 V-47 H-11 Z', bronze, '#402218', .7);
    // Braced light box, open at the center for the flame.
    shape(c, 'M-21 -93 H21 V-89 H-21 Z M-20 -89 H-16 V-65 H-20 Z M16 -89 H20 V-65 H16 Z M-21 -66 H21 V-63 H-21 Z', rock, blue, 1.2);
    shape(c, 'M-17 -88 V-66 M17 -88 V-66 M-20 -65 H20', null, gold, 1.1);
    shape(c, 'M-16 -89 H16 L12 -85 H-12 Z M-16 -66 H16 L13 -69 H-13 Z', '#1d211f');
    // Wide eaves, capstone and flame-shaped finial.
    shape(c, 'M-34 -94 Q-18 -96 -9 -108 H9 Q18 -96 34 -94 L30 -89 H-30 Z', rock, blue, 1.8);
    shape(c, 'M-34 -94 Q-13 -100 -9 -108 H9 Q14 -99 34 -94 L28 -94 L9 -101 L14 -94 H-14 L-10 -100 L-25 -94 Z', '#66816f');
    shape(c, 'M-31 -91 Q0 -94 31 -91 L28 -89 H-28 Z', bronze);
    shape(c, 'M-11 -107 L-8 -112 H8 L11 -107 Z M-6 -112 Q-8 -117 0 -125 Q8 -117 6 -112 Z', rock, blue, 1.5);
    shape(c, 'M-9 -109 H9 M-6 -113 H6 M0 -124 L-2 -118', null, gold, 1.3);
    shape(c, 'M-26 -89 V-82 L-29 -78 H-23 L-26 -82 M26 -89 V-82 L23 -78 H29 L26 -82', '#d29041', '#65421a');
    fleck(c, 66, 121, 730);
  }

  function lanternArt(active) {
    return tile(74, 130, c => {
      c.fillStyle = active ? wash(c, 0, -90, 0, -65, '#fd5815', '#fff77c', '#ff941d') :
        wash(c, 0, -90, 0, -65, '#132739', '#506b69', '#182b39');
      c.fillRect(-18, -90, 36, 26);
      shape(c, 'M-11 -88 V-67 M-6 -88 V-67 M0 -88 V-67 M6 -88 V-67 M11 -88 V-67', null,
        active ? '#c95922' : '#193442', 1.2);
      if (!active) {
        shape(c, 'M-7 -71 H7 L4 -68 H-4 Z M0 -71 Q-4 -75 1 -81 Q5 -74 0 -71 Z', '#83a6a2', blue, .7);
      }
      granite(c);
    });
  }

  const lit = lanternArt(true);
  const cold = lanternArt(false);
  const aura = tile(128, 128, c => {
    const g = c.createRadialGradient(0, -64, 0, 0, -64, 64);
    g.addColorStop(0, '#fff7aa');
    g.addColorStop(.23, '#ffc3369f');
    g.addColorStop(.56, '#ff9f203e');
    g.addColorStop(1, '#ff900000');
    c.fillStyle = g;
    c.fillRect(-64, -128, 128, 128);
  });
  const flame = new Path2D('M-2 7 Q-9 4 -5 -4 L-3 0 Q-4 -4 1 -11 Q2 -6 5 -3 Q9 5 2 7 Z');
  const spark = tile(32, 32, c => {
    c.drawImage(aura, -16, -32, 32, 32);
    c.translate(0, -16);
    shape(c, 'M0 -5 Q.7 -.7 3 0 Q.7 .7 0 5 Q-.7 .7 -3 0 Q-.7 -.7 0 -5', '#ffffb6', '#fa8715', .8);
  });

  function lights(c, t, count, radius, height, base) {
    const alpha = c.globalAlpha;
    for (let i = 0; i < count; i++) {
      const progress = (t * (.26 + .09 * (i % 3)) + i * .618) % 1;
      const a = t * 2.4 + i * 2.1;
      const x = cos(a + progress * 3.4) * radius * (1.06 - progress * .49);
      const y = base - progress * height + sin(a) * 3;
      const scale = .42 + .4 * sin(i + progress * PI) ** 2;
      c.globalAlpha = alpha * sin(progress * PI);
      const r = scale * 16;
      c.drawImage(spark, x - r, y - r, r * 2, r * 2);
    }
    c.globalAlpha = alpha;
  }

  function gate(c, x, y, t, active = true) {
    c.save();
    c.translate(x, y);
    if (active) {
      c.save();
      c.globalAlpha *= .65 + .13 * sin(t * 3);
      c.drawImage(aura, -108, -168, 216, 221);
      c.drawImage(aura, -115, -30, 230, 55);
      c.restore();
    }
    c.drawImage(gateArt, -171, -252, 342, 252);
    for (let i = -3; i <= 3; i += 2) {
      const u = i * 21;
      c.save();
      c.translate(u, -133.5 - .3 * u * u / 95);
      c.rotate(.17 + .19 * sin(t * 3 + i) + .05 * sin(t * 7 + i));
      c.drawImage(paper, -10, -2, 20, 34);
      c.restore();
    }
    if (active) lights(c, t, 19, 68, 117, -2);
    c.restore();
  }

  function lantern(c, x, y, t, active) {
    c.save();
    c.translate(x, y);
    c.drawImage(active ? lit : cold, -37, -130, 74, 130);
    if (active) {
      const flicker = .93 + .14 * sin(t * 8) + .06 * sin(t * 13);
      c.save();
      c.translate(0, -76);
      c.scale(1, flicker);
      c.drawImage(aura, -62, -55, 124, 110);
      c.rotate(.14 * sin(t * 6));
      shape(c, flame, '#fffde4', '#ffc42b', 1.6);
      c.restore();
      lights(c, t + .35, 7, 27, 56, -71);
    }
    c.restore();
  }

  globalThis.KazeShrine = { gate, lantern };
})();
