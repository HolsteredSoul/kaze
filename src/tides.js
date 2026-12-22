// Chapters V–VII. Distances are world pixels. A span starts the next
// landing a fixed distance beyond the lip of the previous one.
(() => {
  'use strict';

  function makeLevel(stage) {
    const platforms = [], checkpoints = [], pickups = [], springs = [], spikes = [];
    const hints = [], vents = [], rings = [];
    const start = {x: 250, y: 524};
    let end = -180, floor, goal, ember;

    function platform(x, y, w, kind, dx = 0, dy = 0) {
      const p = {x, y, w, kind, dx, dy, baseX: x, baseY: y,
        active: true, shake: 0, rise: 0};
      platforms.push(p);
      return p;
    }
    function span(gap, y, w, kind = 'deck', dx, dy) {
      floor = platform(end + gap, y, w, kind, dx, dy);
      end = floor.x + w;
    }
    const tide = (gap, y, w, dy) => span(gap, y, w, 'tide', 0, dy);
    const lift = (gap, y, dy) => span(gap, y, 340, 'lift', 0, dy);
    const slide = (gap, y, w, dx, dy) => span(gap, y, w, 'moving', dx, dy);
    const crack = (gap, y, w) => span(gap, y, w, 'falling');
    const save = (offset = 112) => checkpoints.push({x: floor.x + offset, y: floor.y, active: false});
    const hint = (kind, x = end - 540) => hints.push({x, kind});
    const light = (offset, y, kind = 'mote') => pickups.push({kind, x: end + offset, y, active: true});
    const height = () => floor.kind === 'lift' ? floor.y - floor.dy : floor.y;
    function arc() {
      const y = height();
      light(45, y - 160);
      light(99, y - 181);
      light(153, y - 161);
    }
    function wind(n = 0) {
      const y = height() - 177;
      if (!n) {
        for (let i = 0; i < 5; i++) light(102 + 54 * i, y);
        return;
      }
      for (let i = 0; i <= n; i++) {
        const step = i * 250, row = y - 35 * i;
        light(step + 125, row);
        light(step + 185, row);
        if (i < n) light(step + 290, row + 20, 'crystal');
      }
    }
    // A small extra roof above the main route. One more jump on top
    // reaches the seal. The pier underneath catches a missed landing.
    function split() {
      const y = floor.y;
      platform(end + 153, y - 110, 174, 'falling');
      light(415, y - 286, 'seal');
      span(139, y + 24, 620);
    }
    function reachSeal() {
      light(333, floor.y - 174, 'seal');
      span(190, floor.y + 48, 488);
    }
    function spring(seal = false) {
      const y = floor.y;
      springs.push({x: end - 55, y, w: 88});
      light(-7, y - 244);
      light(37, y - 309);
      light(81, y - 344);
      if (seal) light(307, y - 339, 'seal');
    }
    function vent(offset, tall = false, phase = 0) {
      const x = floor.x + offset, y = floor.y;
      vents.push({x, y, w: 74, h: tall ? 208 : 91, height: 0, warn: 0, phase});
      if (!tall) {
        for (const side of [-1, 0, 1]) light(x - end + side * 54, y - 181 + side * side * 20);
      }
    }
    function bridge(gap, y, width) {
      const r = {x: end + 210, y: floor.y - 170, r: 58, lit: false, at: -1};
      rings.push(r);
      hints.push({kind: 'ring', x: end - 500, ring: r});
      wind(2);
      span(gap, y, width, 'bridge');
      floor.ring = r;
      floor.active = false;
    }
    function finish(gap, y) {
      span(gap, y, 1100);
      goal = {x: floor.x + 360, y};
    }

    span(0, start.y, 720);
    if (stage === 4) {
      // The Bellwater. The wave train leads into the first rising bell.
      hint('tide', 250);
      arc(); tide(182, 482, 240, 47);
      span(192, 467, 318);
      wind(); span(412, 529, 284);
      hint('lift', end - 288);
      lift(179, 560, 160);
      arc(); span(149, 328, 340); save();

      tide(188, 423, 244, 53);
      tide(130, 461, 260, 55);
      span(155, 495, 352); split();
      arc(); span(167, 449, 320);
      wind(); span(368, 523, 382); save();

      // Short notes alternate with two long flights over the water.
      arc(); crack(184, 443, 188);
      tide(146, 481, 234, 55);
      lift(148, 552, 165);
      wind(); span(369, 373, 348);
      span(228, 445, 266); reachSeal();
      tide(170, 495, 255, 70);
      span(142, 540, 396); save();

      // A crystal arc, a floating staircase and a broken jetty.
      hint('chain', end - 382);
      wind(1); span(640, 490, 246);
      tide(161, 439, 247, 50);
      crack(199, 461, 189);
      lift(164, 543, 166);
      arc(); span(171, 310, 286);
      tide(190, 398, 245, 54);
      span(158, 488, 335);
      arc(); span(221, 555, 325); save();

      spring(true); span(181, 357, 383);
      tide(179, 454, 252, 62);
      tide(138, 486, 248, 51);
      span(201, 518, 378);
      wind(1); span(643, 470, 265);
      tide(166, 500, 255, 60);
      span(146, 556, 392); save();

      // One last cascade of rising bells.
      lift(163, 570, 154);
      arc(); span(154, 334, 302);
      crack(232, 414, 170);
      tide(154, 480, 245, 65);
      lift(152, 546, 171);
      wind(); finish(407, 365);
    } else if (stage === 5) {
      // Furnace Peak. Low vents can be jumped even at full pressure.
      hint('vent', 250);
      arc(); span(181, 464, 695); vent(305);
      arc(); crack(187, 386, 202);
      span(175, 469, 750); vent(354, true, .4);
      span(228, 520, 356); save();

      slide(145, 453, 242, 48, 0);
      span(199, 413, 716); vent(285, false, .68);
      reachSeal();
      wind(); span(419, 486, 769); vent(283, true, .22);
      crack(185, 406, 177);
      span(235, 504, 387); save();

      // Two piston decks and a pair of alternating furnaces.
      arc(); slide(156, 442, 240, 0, 52);
      slide(138, 478, 254, 48, 0);
      span(143, 520, 833); vent(286); vent(619, true, 1.5);
      spring(); span(206, 318, 294);
      crack(243, 415, 189);
      span(226, 492, 418); save();
      split();

      arc(); span(173, 449, 800); vent(330, true);
      wind(); span(372, 427, 735); vent(305, false, 1.42);
      slide(145, 469, 253, 51, 0);
      span(158, 550, 389); save();
      spring(true); span(176, 331, 406);

      // The narrow hot pass.
      wind(); span(368, 406, 704); vent(316);
      crack(236, 488, 174);
      span(159, 545, 829); vent(304, true, .4); vent(580, true, 2.06);
      slide(147, 480, 241, 0, 48);
      span(151, 495, 405); save();

      wind(1); span(581, 472, 782); vent(335);
      crack(184, 391, 189);
      crack(231, 463, 160);
      span(178, 529, 780); vent(340, true, .2);
      // Reach the plume once to free the coal. A missed launch retries
      // beyond the vent. A missed catch retries at the lip above it.
      hint('ember', end - 705);
      save(568); spring();
      span(202, 316, 295); save();
      ember = {x: end + 200, y: floor.y - 170, r: 48, spring: springs.at(-1),
        releasedAt: -1, caughtAt: -1};
      // Leave an opening in the final line of five motes for the coal.
      for (const offset of [85, 139, 261, 315, 369]) light(offset, floor.y - 177);
      finish(390, 362);
    } else {
      // Starfall. Traverse a succession of longer lines of suspended stars.
      hint('chain', 250);
      wind(1); span(640, 465, 333);
      arc(); slide(153, 402, 234, 0, 49);
      span(201, 460, 364); reachSeal();
      wind(); span(386, 542, 420); save();

      bridge(885, 482, 306);
      arc(); crack(188, 412, 187);
      span(248, 488, 249);
      slide(170, 509, 227, 47, 0);
      span(149, 569, 393); save();
      spring(true); span(196, 364, 393);
      wind(); span(427, 425, 239);
      arc(); span(176, 512, 433); save();

      // Rapid alternation between long air lines and short landings.
      wind(1); crack(650, 461, 181);
      crack(235, 516, 171);
      // Before the crane's perch so its home stays beyond the crossing.
      span(172, 556, 438); save(66);
      bridge(917, 536, 359); save();
      arc(); span(190, 466, 348);
      split();
      wind(1); span(652, 431, 298);
      slide(158, 475, 257, 0, 56);
      span(168, 557, 412); save();

      // The long comet, with a safe stop before and after.
      wind(3); span(1077, 432, 403);
      arc(); crack(172, 366, 188);
      span(240, 451, 271);
      wind(); span(443, 535, 387); save();

      // Two regular decks lead to the third and final frozen crossing.
      wind(); span(375, 493, 460);
      wind(1); span(583, 454, 460); save();
      bridge(817, 403, 460);
      arc(); finish(157, 327);
    }

    return {start, platforms, checkpoints, pickups, hints, spikes, springs, vents, rings, ember,
      goal, width: goal.x + 630, motes: pickups.filter(c => c.kind === 'mote').length};
  }

  // Below the first tide train, the families can pull two skiffs together.
  // Without them the courier has to jump between two narrow bell buoys.
  // The dragon instead leaves a path above the train, out of reach of an
  // ordinary jump from the first lantern. All three rejoin before the seal.
  function crossing(g) {
    const c = g.crossing;
    c.platforms = [];
    function bell(x, y, w, marker = x + w / 2) {
      const deck = {x, y, w, baseX: x, baseY: y, kind: 'crossing', active: true};
      c.platforms.push(deck);
      c.targets.push({x: marker, y: y - 32, kind: 'bell', action: 'land', deck});
    }
    if (c.helped && c.aid === 'gale') {
      c.route = 'mist';
      bell(3530, 286, 190);
      bell(3790, 218, 195);
    } else if (c.helped) {
      c.route = 'ferry';
      bell(3176, 608, 449, 3390);
      bell(3625, 608, 390, 3695);
    } else {
      c.route = 'buoys';
      bell(3176, 636, 324, 3390);
      bell(3625, 598, 360, 3740);
    }
  }

  function raiseFerry(c, rise) {
    const deck = c.platforms[1];
    deck.rise = rise;
    deck.y = deck.baseY + 120 * (1 - rise) ** 2;
    deck.active = rise === 1;
  }

  function soundBells(g) {
    const c = g.crossing;
    const target = c.targets[c.progress];
    if (c.route === 'ferry' && c.progress === 1 && !target.deck.active) {
      // A dash off the first skiff can beat the winch. Finish the haul
      // before the runner leaves the first deck, even on a late landing.
      const close = g.player.x >= target.deck.x - 18;
      raiseFerry(c, close ? 1 : Math.min(1, (g.time - c.at) / .34));
    }
    if (!target || g.standing !== target.deck) return;
    c.at = g.time;
    c.progress++;
    c.signal = c.progress === c.targets.length;
    g.onEvent(c.signal ? 'signal' : 'chime', target.x, target.y);
  }

  function reset(g) {
    // An earned chime and its raised skiff survive a miss at the exit.
    if (g.crossing?.route === 'ferry') raiseFerry(g.crossing, g.crossing.progress ? 1 : 0);
    g.stars = g.stars || 0;
    g.novaAt = g.novaAt ?? -1;
    for (const s of g.level.platforms) {
      if (s.ring) s.active = s.ring.lit;
      if (s.kind === 'lift') {
        s.rise = 0;
        s.y = s.baseY;
      }
    }
  }

  function move(g, s, dt) {
    if (s.kind === 'tide') {
      s.y = s.baseY + s.dy * Math.sin(1.92 * g.time - s.baseX * .004);
    } else {
      // The buoy holds its crest for a rider. It sinks slowly once released.
      if (s === g.standing) {
        if (s.rise === 0) g.onEvent('bell', s.x + s.w / 2, s.y);
        s.rise = Math.min(1, s.rise + dt / .38);
      } else s.rise = Math.max(0, s.rise - dt / 1.15);
      s.y = s.baseY - s.dy * s.rise * s.rise * (3 - 2 * s.rise);
    }
    if (s === g.standing) g.player.y += s.y - s.prevY;
  }

  function step(g, wasDashing, oldX) {
    const p = g.player;
    if (g.crossing) soundBells(g);
    for (const v of g.level.vents) {
      // Each pulse has a visible warning, a rise and a cooling interval.
      // Rendering and collision both use the same live flame height.
      const t = (g.time + v.phase) % 2.8;
      v.warn = t < .72 ? t / .72 : 0;
      const height = v.h * Math.max(0, Math.min(1, (t - .72) / .12, (1.64 - t) / .24));
      const dx = Math.abs(v.x - p.x);
      if (!v.height && height > 0 && dx < 560) g.onEvent('vent', v.x, v.y);
      v.height = height;
      if (height > 8 && dx < v.w / 2 + 3 && p.y > v.y - height + 6 && p.y < v.y + 36) {
        g.die();
        return;
      }
    }

    const ember = g.level.ember, ring = g.level.rings[g.stars];
    const target = ember || ring;
    if (!target || (ember && ember.caughtAt >= 0)) return;
    if (ember && ember.releasedAt < 0) {
      if (p.x > ember.spring.x + 202) {
        g.onEvent('missEmber', ember.spring.x, ember.spring.y, 'spring');
        g.die();
      }
      return;
    }
    // Test the full horizontal burst, including a press at the far rim
    // or a last tick that ends the dash just inside the near rim.
    const reach = target.r + 24;
    const hit = wasDashing && !p.grounded && p.facing === 1 &&
      oldX <= target.x + reach && p.x >= target.x - reach &&
      Math.abs(p.y - 32 - target.y) <= target.r + 26;
    if (!hit) {
      // Retry an overshoot before a checkpoint beyond the locked crossing
      // could strand the runner on the wrong side.
      if (p.x > target.x + reach) {
        if (ember) g.onEvent('missEmber', ember.x, ember.y, 'dash');
        else g.onEvent('missRing', ring.x, ring.y, g.stars + 1);
        g.die();
      }
      return;
    }
    if (ember) {
      ember.caughtAt = g.time;
      g.onEvent('ember', ember.x, ember.y);
      return;
    }
    ring.lit = true;
    ring.at = g.time;
    for (const s of g.level.platforms) if (s.ring === ring) s.active = true;
    g.onEvent('ring', ring.x, ring.y, ++g.stars);
    if (g.stars === g.level.rings.length) {
      g.novaAt = g.time;
      g.onEvent('nova', ring.x, ring.y);
    }
  }

  globalThis.KazeTides = {makeLevel, crossing, reset, move, step};
})();
