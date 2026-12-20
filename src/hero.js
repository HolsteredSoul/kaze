// The Wind Runner. All artwork is in logical pixels, with the origin at the feet.
(() => {
  'use strict';

  const ink = '#171523', thread = '#f3ae42', vermilion = '#d72418';
  const { sin, cos, PI } = Math;
  const mix = (a, b, t) => a + (b - a) * t;
  const sat = v => Math.max(0, Math.min(1, v));

  // Compile the brush shapes once. Each group is painted back to front.
  const brush = (paint, path, edge, weight = .85) => ({
    paint, path: new Path2D(path), edge, weight
  });
  function vector(c, shapes) {
    for (let i = 0; i < shapes.length; i++) {
      const s = shapes[i];
      c.fillStyle = s.paint;
      c.fill(s.path);
      if (s.edge) {
        c.strokeStyle = s.edge;
        c.lineWidth = s.weight;
        c.stroke(s.path);
      }
    }
  }

  const hood = [
    brush('#282636', 'M-3 -19 Q-10 -19 -15 -11 L-11 -8 L-12 -5 Q-9 -1 3 0 L6 -17 Z', ink, 1.25),
    brush('#515166', 'M-4 -19 Q-9 -18 -14 -11 L-10 -12 L-11 -15 L-8 -12 L-9 -16 L-7 -11 L-7 -15 L-5 -13 Z'),
    brush('#100f19', 'M-5 -15 Q-6 -8 -12 -10 L-10 -8 L-11 -5 L-6 -9 L-8 -5 L-3 -8 L-6 -4 L1 -3 Z'),
    brush('#797681', 'M-3 -18 L-8 -16 L-5 -18.9 Z M-9 -15 L-12 -13 L-10 -15 Z')
  ];
  const mask = [
    // Distant ear, then the lacquered mask with a bone-white sunlit edge.
    brush('#ffebc9', 'M1 -18 Q1 -22 5.5 -27 Q8 -22 8 -17 Z', ink, 1),
    brush('#b62313', 'M4 -19 L5.6 -25 L6.8 -18 Z'),
    brush('#fff6df', 'M-4 -17 Q-4 -24 -.8 -29 Q3 -23 4 -20 Q10 -18 10.3 -10 Q10.5 -7 13.5 -6 Q12.2 -1.2 7 -.3 C-1 0 -5 -9 -4 -17 Z', ink, 1.25),
    brush('#ead4b4', 'M-4 -17 Q-4 -22 -.8 -28 L-.8 -18 Q4 -21 7 -17 Q4 -18 1 -13 C-2 -9 3 -1 9 -1 L5 -.6 Q-4 -3 -4 -17 Z'),
    brush('#b3917d', 'M-4 -17 L-2 -19 L-2 -13 L-3 -14 Q-2 -6 4 -2 Q6 -1 10 -1.5 Q2 2 -3 -10 Z'),
    brush('#9e1a17', 'M-2.6 -17 Q-3 -21 -1 -27 L2.5 -19.4 Q-.7 -21 -2.6 -17 Z'),
    brush('#fb4420', 'M-2.6 -17 Q-3 -21 -.8 -24 L1.2 -20 Q-1 -20 -2.6 -17 Z'),
    brush('#fffef3', 'M-.8 -28 L4 -20 Q10 -18 10.3 -10 L12 -7 L9 -9 Q8 -20 2 -19 Z'),
    // Painted brows, two cheek flames and an ink-black eye slit.
    brush(vermilion, 'M5.5 -19 Q6.6 -16 9.8 -12 Q9 -16 5.5 -19 Z M.3 -16 Q.5 -12 5.7 -11 L9 -8 Q8 -12 5 -12.5 Q2 -13 .3 -16 Z M-1 -12.1 C1 -8 5 -10 8 -6.3 C5 -8 1 -6 -1 -12.1 Z M-.3 -8 C3 -6 5 -8 7 -5 C4 -6 2 -4 -.3 -8 Z'),
    brush('#0e1020', 'M.35 -14.4 C2 -11.3 7.5 -13.3 9.1 -7.2 C5.6 -10.7 2 -8 .35 -14.4 Z M13.5 -6 Q12 -6.9 11.7 -6 L12.3 -4.6 Z'),
    brush('#684131', 'M11.9 -3.9 C10.4 -2.5 8.9 -4.9 7.4 -2.7 C8.9 -4 10.4 -1.6 11.9 -3.9 Z'),
    brush('#e83114', 'M11.8 -6 L13.1 -6 L12.1 -5.4 Z')
  ];
  const collar = [
    brush('#a81814', 'M-10 0 L-7 -3 L-9 -4 Q-1 -7 9 0 L7 2 L9 3 L6 6 Q-1 1 -8 3 Z', '#3c1618', 1.3),
    brush('#ee2b15', 'M-7 -4 Q.2 -5 8 .2 L3 .4 L6 1.5 L-7 -2 Q-3 -2 .1 -1 Z M-9 1 Q-2 -3 8 3 L6 5 Q1 1 -9 1'),
    brush('#ff8338', 'M-5 -4.4 Q4 -4.4 8 .2 L4 -1.5 Z M7 4 L1 1 L7 3 Z'),
    brush('#5e101e', 'M-6 2 Q-2 0 4 4 Q-.5 2.5 -6 2 M-7 -3 Q-5 -2 -2 -.9 L-8 -1 Z')
  ];
  const robe = [
    brush('#303042', 'M-4 -14 Q-9 -6 -7 -3 L-10 1 L-4 0 L-7 4 L1 2 L6 4 L6 -1 L9 -4 Q6 -13 3 -15 Z', ink, 1),
    brush('#4d4b60', 'M7 -9 L8 -5 L6 -3 L3 -4 L6 -12 Z M-5 -8 L0 -3 L-8 0 Z'),
    brush('#131420', 'M-2 -9 L4 -12 L-1 -4 L4 -5 L-4 -2 L-.5 1 L-6 1 L-4 -3 Z'),
    brush('#ba8148', 'M1 -5 L6 -12 Q5 -9 1 -5 Z M6 -4 L9 -4 L6 -3 Z M-7 3 L2 2 L-4 4 Z M3 1 L6 3 L6 4 Z')
  ];
  const blade = [
    brush(ink, 'M-21 -1.1 L16 -1.1 L16 1.4 L-21 1.4 Z M8 -2.9 L9.4 -2.9 L9.4 3.2 L8 3.2 Z', ink),
    brush('#726776', 'M-20 -1.1 L4 -1.1 L-16 -.2 L-20 -.4 Z'),
    brush(thread, 'M-21 -1.1 L-19 -1.1 L-19 1.3 L-21 1.3 Z M8 -2.9 L9 -2.9 L9 3 L8.6 3 Z M15 -1.1 L16 -1.1 L16 1.3 L15 1.3 Z M10 0 l.6 -.7 .6 .7 -.6 .6 Z M12 0 l.6 -.7 .6 .7 -.6 .6 Z M14 0 l.5 -.7 .5 .7 -.5 .6 Z')
  ];
  const sheath = [
    brush(ink, 'M-21 -1.2 H8 V1.4 H-21 Z', ink),
    brush('#726776', 'M-20 -1.1 H4 L-16 -.2 L-20 -.4 Z'),
    brush(thread, 'M-21 -1.1 H-19 V1.3 H-21 Z M7 -1.5 H8 V1.6 H7 Z')
  ];
  const sword = [
    brush('#b4fbff', 'M3 -1.4 Q26 -1.7 37 -4 Q32 1 4 1.8 Z', '#173345', .95),
    brush('#ffffff', 'M4 .1 Q21 .5 35 -3 Q26 .2 4 1.6 Z'),
    brush('#208391', 'M4 -1 Q17 -.5 33 -3 Q21 -.3 4 0 Z'),
    brush(ink, 'M-6 -1 H4 V1.4 H-6 Z', ink),
    brush(thread, 'M-6 -1 H-5 V1.4 H-6 Z M3.5 -4 H5.3 V4 H3.5 Z', '#8a4316', .65),
    brush('#fffbbf', 'M4 -3.5 H5 V.5 H4 Z')
  ];
  const cutWind = [
    brush('#53ecff75', 'M-10 -44 Q35 -44 41 0 L34 0 Q29 -37 -10 -44'),
    brush('#ffffffed', 'M-5 -44 Q35 -39 39 0 L36 0 Q32 -36 -5 -44'),
    brush('#b6ffff', 'M11 -47 Q42 -35 44 -9 Q37 -37 11 -47 M4 -35 Q22 -32 27 -16 Q20 -31 4 -35')
  ];
  const gleam = new Path2D('M0 -9 Q1 -1 8 0 Q1 1 0 9 Q-1 1 -8 0 Q-1 -1 0 -9');

  const belt = [
    brush('#a85c1a', 'M-7 -2 Q2 -3 6 -1 L6 1 Q2 0 -7 1 Z', ink),
    brush(thread, 'M-6 -2 L5 -1 L-5 -.6 Z M-4 .2 Q0 -1 6 0 L5 1 Z M4 0 Q8 -6 7 -1 L4 1 Q2 4 .6 -1 Z')
  ];
  const tassels = [
    brush('#c06a1f', 'M0 0 Q1 6 -1 7 L0 11 L2 7 Z M0 1 L2 6 L2 9 L5 10 L3 6 Z', ink, .65),
    brush('#ffce64', 'M0 0 L1 7 L0 10 Z M0 0 L4 9 L2 7 Z')
  ];
  // Local Y runs down each limb from joint to joint.
  const thigh = [
    brush('#353444', 'M-3.5 -.8 Q-6 5 -6.1 11 L-3.3 14.8 L-4 15.5 L2 16 L5 14 L4.4 12 L6 12 Q6 2 3 0 Z', ink, 1.2),
    brush('#171625', 'M-3 0 L-2.2 6 L-1 3 L1 11 L5 10 L2 14 L-3 16 L-5 13 L-2 14 L-5 9 Z'),
    brush('#575563', 'M3 .9 L3 7 L5.4 10 Q5 4 3 .9 Z M1 12 L5 11 L3 13 Z M-5 8 L-5 12 L-2 13 Z'),
    brush('#bc8244', 'M-5.8 9.6 Q-4 5 -1 8 Q-3 7 -3 9 Q-3 10 0 9 Q5 7 5.6 11 Q4 9 3 9 Q1 10 -2 10 Q-5 10 -4 8 Z M3 11 Q0 10 -3 13 Q-2 11 3 11 Z')
  ];
  const shin = [
    brush('#201e2e', 'M-3 -2 L3.3 0 L1.9 11 L-2.4 11 Z', ink),
    brush('#e1bc8e', 'M-2 1 L2.5 3 L-2 4 Z M-2 4 L2 4 L1.8 6 Z M-2 5 L1.4 7 L-1.6 8 Z'),
    brush('#fcdaac', 'M-.6 1 L3 0 L2.6 2 Z M0 8 L1.7 7 L1.7 9 Z')
  ];
  const shoe = [
    brush('#1b1827', 'M-2.5 -2 L1 -3 Q3 0 5 0 Q7 .7 6 2.2 L-2.7 2.2 Z', ink, .75),
    brush('#5b5360', 'M.2 -2 L3 -.3 L0 -.5 L-2 1 Z'),
    brush('#f8ae71', 'M3 1.6 Q3.5 -1 6 1.6 Z')
  ];
  const sleeve = [
    brush('#333243', 'M-4 -1 L-6 7 L-3 7.5 L-3 10 L3.5 10 L3 8 L5.8 7 L3.5 -1 Q0 -4 -4 -1 Z', ink, 1.2),
    brush('#565569', 'M0 -2 L3 -1 L5 6 L2 3 L1 6 Z'),
    brush('#1b1927', 'M-2 -1 L-1 5 L1 3 L2 8 L4 8 L-2 9 L-4 5 Z'),
    brush('#d3994c', 'M-5.5 6 Q2 4 5.4 6 L5.6 7 Q0 5 -5.5 6.5 Z M-2 4 Q1 .6 2 4 Q-.4 3 -2 4 Z')
  ];
  const arm = [
    brush('#211e2c', 'M-2.6 -2 L2.5 -.5 L2 5 L3 7 Q2.5 11 -.1 10 L-3 9 L-3 6 L-2 5 Z', ink),
    brush('#e5c49e', 'M-2 -1 L2.4 0 L1.7 5 L-1.7 5 Z'),
    brush('#fff0c8', 'M-1 2 L2 .5 L2 1.6 Z M-1.2 4 L1.5 2.5 L1.5 3.5 Z'),
    brush('#926a56', 'M-2 2 L2 2 L-2 .7 Z M-2 3 L2 4 L-2 4.4 Z'),
    brush('#615866', 'M1 6 L2.5 7 L1 9 L1 8 L-2 7 Z')
  ];

  // Bake the fixed artwork into one small 3x texture. Keep the vector path
  // fallback for older canvases. Only joints, cloth and eye animate per frame.
  const head = hood.concat(mask);
  const torso = robe.concat(belt);
  const density = 3;
  const atlas = typeof OffscreenCanvas === 'function' ?
    new OffscreenCanvas(290 * density, 36 * density) : null;

  if (atlas) {
    const buffer = atlas.getContext('2d',{willReadFrequently:true});
    buffer.scale(density, density);
    buffer.lineJoin = 'round';
    let left = 0;
    function stamp(art, x, y, width, height) {
      buffer.save();
      buffer.translate(left - x, -y);
      vector(buffer, art);
      buffer.restore();
      art.tile = { sx: left * density, sw: width * density, sh: height * density, x, y, width, height };
      left += width;
    }
    stamp(head, -17, -31, 34, 34);
    stamp(collar, -12, -7, 23, 15);
    stamp(torso, -12, -17, 23, 23);
    stamp(blade, -23, -5, 41, 10);
    stamp(tassels, -3, -2, 10, 15);
    stamp(thigh, -8, -3, 16, 21);
    stamp(shin, -5, -4, 11, 17);
    stamp(shoe, -5, -5, 13, 10);
    stamp(sleeve, -8, -5, 16, 17);
    stamp(arm, -5, -4, 10, 16);
    stamp(sheath, -23, -4, 33, 8);
    stamp(sword, -8, -6, 47, 12);
  }

  function paint(c, art) {
    if (!atlas) return vector(c, art);
    const p = art.tile;
    c.drawImage(atlas, p.sx, 0, p.sw, p.sh, p.x, p.y, p.width, p.height);
  }

  function segment(c, art, dx, dy, length) {
    c.save();
    c.rotate(Math.atan2(-dx, dy));
    c.scale(1, Math.sqrt(dx * dx + dy * dy) / length);
    paint(c, art);
    c.restore();
  }

  // A complete stride spans 108px. Both planted feet move backwards
  // at exactly ground speed between contact and toe-off.
  const gait = [
    // phase, ankle X, ankle Y, foot angle
    [0, 16, -2.5, 0], [.296, -16, -2.5, 0],
    [.38, -22, -9, .96], [.51, -21, -17, 1.38],
    [.63, -7, -18, 1.12], [.75, 6, -13, .49],
    [.9, 18, -6, -.26], [1, 16, -2.5, 0]
  ];

  function leg(c, side, phase, pace, air, fall, rush, hipX, hipY) {
    let index = 1;
    while (phase > gait[index][0]) index++;
    const a = gait[index - 1], b = gait[index];
    const t = (phase - a[0]) / (b[0] - a[0]);
    const x = mix(mix(side * 10, mix(a[1], b[1], t), pace),
      side === 1 ? 10 - 8 * fall : -19 + 5 * fall, air);
    const y = mix(mix(-2.5, mix(a[2], b[2], t), pace),
      side === 1 ? -16 + 12 * fall : -5 - 9 * fall, air);
    const ankleX = mix(x, side === 1 ? -11 : -34, rush);
    const ankleY = mix(y, side === 1 ? -8 : -17, rush);
    const angle = mix(mix(pace * mix(a[3], b[3], t),
      side === 1 ? .34 + .16 * fall : 1.25, air), 1.22, rush);

    const rootX = hipX + side * (3 - 2 * pace);
    const dx = ankleX - rootX, dy = ankleY - hipY;
    const distance = Math.max(.1, Math.sqrt(dx * dx + dy * dy));
    const lift = Math.min(11, Math.sqrt(Math.max(0, 182 - distance * distance * .25)));
    const bend = lift * Math.max(pace, air, rush, side === 1 ? .6 : 0) / distance;
    const kx = rootX + dx * .56 + dy * bend;
    const ky = hipY + dy * .56 - dx * bend;
    c.save();
    c.translate(ankleX, ankleY);
    c.rotate(angle);
    paint(c, shoe);
    c.restore();
    c.save();
    c.translate(kx, ky);
    segment(c, shin, ankleX - kx, ankleY - ky, 11);
    c.restore();
    c.save();
    c.translate(rootX, hipY);
    segment(c, thigh, kx - rootX, ky - hipY, 14);
    c.restore();
  }

  function hand(c, side, angle, elbow) {
    c.save();
    c.translate(side * 4.6, 4);
    c.rotate(angle);
    c.save();
    c.translate(0, 8.5);
    c.rotate(elbow);
    paint(c, arm);
    c.restore();
    paint(c, sleeve);
    c.restore();
  }

  // The sword hand reaches the hilt, extends, cuts through the air and
  // returns. The blade follows the wrist, including during a jump.
  function attack(c, angle, elbow, progress, pitch) {
    const reach = sat(progress * 6) * sat((1 - progress) * 7);
    const unsheathe = sat((progress - .13) * 4.8);
    const cut = sat((progress - .32) * 3.8);
    const returnToHip = sat((progress - .69) * 6);
    const extend = unsheathe * (1 - returnToHip);
    angle = mix(angle, -.96 - extend * (.64 - .44 * cut), reach);
    elbow = mix(elbow, -.72 + .58 * extend, reach);
    c.save();
    c.translate(-4.6, 4);
    c.rotate(angle);
    c.translate(0, 8.5);
    c.rotate(elbow);
    c.translate(0, 8);
    c.rotate(PI + pitch + 1.98 * unsheathe + 1.62 * cut - angle - elbow);
    if (progress > .13 && progress < .86) {
      if (cut > 0 && progress < .74) {
        c.save();
        c.globalAlpha *= sat(cut * 4) * sat((.74 - progress) * 5.5);
        vector(c, cutWind);
        c.restore();
      }
      c.scale(.15 + .85 * extend, 1);
      paint(c, sword);
      if (progress > .29 && progress < .68) {
        const flash = sin((progress - .29) * PI / .39);
        c.translate(35, -3);
        c.scale(flash, flash);
        c.fillStyle = '#f1ffff';
        c.fill(gleam);
      }
    }
    c.restore();
    hand(c, -1, angle, elbow);
  }

  // Two layers of silk. Bending and twisting waves travel from knot to tip.
  const subdivisions = 24;
  const upper = new Float32Array(subdivisions + 1);
  const lower = new Float32Array(subdivisions + 1);
  let spanStep;
  function silkEdge(c, i, d) {
    c.lineTo(spanStep*i, d);
  }
  function silk(c, time, speed, vy, rush, rear) {
    const span = (49 + 19 * speed + 16 * rush) * (rear ? .82 : 1);
    spanStep = -span / subdivisions;
    const drift = (-6 + 9 * sin(time * 2.2) - 27 * vy) * (1 - rush);
    const phase = time * 6.5 + (rear ? 3.32 : 0);
    const amplitude = (7 - speed - 4 * rush) * (rear ? 1.15 : 1);
    for (let i = 0; i <= subdivisions; i++) {
      const u = i / subdivisions;
      const wave = u * 8 - phase;
      const center = u * (drift + (rear ? 12 : 0)) + amplitude * u * sin(wave);
      const half = (rear ? 3.2 : 4.9) * (1 - .39 * u) * (1 + .25 * cos(wave * 1.43));
      upper[i] = center - half;
      lower[i] = center + half;
    }
    c.beginPath();
    c.moveTo(0, upper[0]);
    for (let i = 1; i <= subdivisions; i++) silkEdge(c, i, upper[i]);
    const notch = subdivisions - 2;
    silkEdge(c, notch, (upper[notch] + lower[notch]) * .5);
    for (let i = subdivisions; i >= 0; i--) silkEdge(c, i, lower[i]);
    c.fillStyle = rear ? '#af1216' : '#f22911';
    c.fill();
    c.strokeStyle = '#6a1318';
    c.lineWidth = .95;
    c.stroke();
    c.beginPath();
    c.moveTo(0, lower[0]);
    for (let i = 0; i <= subdivisions - 2; i++) {
      const depth = i === notch ? 0 : .33 + .27 * cos(i * .47 - phase);
      silkEdge(c, i, mix(lower[i], upper[i], depth));
    }
    for (let i = subdivisions - 2; i >= 0; i--) silkEdge(c, i, lower[i]);
    c.fillStyle = rear ? '#731420' : '#b41018';
    c.fill();
    if (!rear) {
      c.beginPath();
      for (let i = 1; i < subdivisions - 3; i++) silkEdge(c, i, upper[i]);
      for (let i = subdivisions - 4; i > 0; i--) silkEdge(c, i, upper[i] + .6 + .58 * sin(i * .57 - phase));
      c.fillStyle = '#ff8042';
      c.fill();
    }
  }

  function draw(c, pose) {
    const { time = 0, vx = 0, vy = 0, stride = 0, land = 0 } = pose;
    const wall = pose.wall;
    const air = pose.grounded || wall ? 0 : 1;
    const rush = pose.dash ? 1 : 0;
    const slash = pose.slash == null ? null : sat(pose.slash);
    const speed = wall ? 1 : sat(Math.abs(vx) / 350);
    const pace = speed * (1 - air) * (1 - rush);
    const fall = wall ? .67 : sat(.5 + vy / 1000);
    const phase = wall ? (time * 4.55) % 1 : Math.abs(stride / 108) % 1;
    const swing = cos(phase * 2 * PI + .49);
    const bounce = sin(phase * 4 * PI);
    const breath = sin(time * 3);
    const rest = (1 - air) * (1 - speed);
    const squash = wall ? 0 : land * (1 - air);
    const hipX = -.5 - speed * 1.8 - rush * 3;
    const hipY = -26.4 + rest * .55 * breath + pace * (2.7 + 1.6 * bounce) + 5 * squash + rush * 6;
    const tilt = mix(.07 + pace * .47 + air * (.14 + speed * .12) + .17 * squash, 1.01, rush);
    const height = 13 - 1.5 * squash;
    const neckX = hipX + sin(tilt) * height;
    const neckY = hipY - cos(tilt) * height;
    const armSwing = 1.09 * pace * swing;

    c.save();
    if (wall) {
      c.translate(9, -22);
      c.rotate(-PI / 2);
    } else if (pose.facing < 0) c.scale(-1, 1);
    c.lineJoin = 'round';

    c.save();
    c.translate(neckX - 6, neckY - .2);
    silk(c, time, speed, fall * 2 - 1, rush, true);
    silk(c, time, speed, fall * 2 - 1, rush, false);
    c.restore();

    c.save();
    c.translate(neckX, neckY);
    hand(c, 1, mix(.27 - armSwing - air * (1.1 + .6 * fall), .94, rush),
      -.51 - pace * (.47 + .32 * swing) - .12 * air + .6 * rush);
    c.restore();

    leg(c, 1, (phase + .5) % 1, pace, air, fall, rush, hipX, hipY);
    leg(c, -1, phase, pace, air, fall, rush, hipX, hipY);

    c.save();
    c.translate(hipX, hipY);
    c.save();
    const pitch = -.36 + pace * .15 + air * .12 + rush * .17;
    c.rotate(pitch);
    paint(c, slash > .13 && slash < .86 ? sheath : blade);
    c.restore();
    c.rotate(tilt);
    paint(c, torso);
    c.translate(3.5, 0);
    c.rotate(.14 + .12 * sin(time * 7) + speed * .5 + .9 * air * fall);
    paint(c, tassels);
    c.restore();

    c.save();
    c.translate(neckX, neckY);
    const armAngle = mix(.46 + armSwing + air * (.63 + .36 * fall) + .15 * pace + rest * .12 * breath,
      1.69, rush);
    const elbow = -.43 - pace * (.49 - .45 * swing) - .03 * air + .52 * rush;
    if (slash == null) hand(c, -1, armAngle, elbow);
    else attack(c, armAngle, elbow, slash, pitch);
    c.save();
    c.rotate(wall ? .86 : mix(-.05 + .033 * breath * rest + pace * (.23 + .05 * bounce) +
      air * (fall * .4 - .11) + .22 * squash, .29, rush));
    paint(c, head);
    if (pose.ready !== false || rush) {
      c.fillStyle = rush ? '#faffff' : '#ffe28c';
      c.beginPath();
      c.ellipse(5.9, -10.65, rush ? 1.65 : .92, .78, .32, 0, 2 * PI);
      c.fill();
    }
    c.restore();
    c.rotate(tilt * .32);
    paint(c, collar);
    c.restore();
    c.restore();
  }

  globalThis.KazeHero = { draw };
})();
