// The Forgotten Wind. Each reed restores part of the way forward.
// Positions use the same 400 px/s run and 192 px dash as the first journey.
(() => {
  'use strict';
  const names = ['Reed Delta', 'Hanging Archive', 'Eye of Winter'];

  function makeLevel(stage) {
    const start = {x:250, y:524};
    const platforms = [], pickups = [], spikes = [], springs = [], checkpoints = [];
    const reeds = [], threads = [];
    let end = -180, floor;

    function bind(object, reed) {
      if (!reed) return;
      object.reed = reed;
      object.active = false;
      threads.push(object);
    }
    function platform(x, y, w, kind, dx = 0, dy = 0) {
      const p = {x, y, w, kind, baseX:x, baseY:y, dx, dy, active:true, shake:0};
      platforms.push(p);
      return p;
    }
    function span(gap, y, w, kind = 'deck', dx, dy) {
      floor = platform(end + gap, y, w, kind, dx, dy);
      end = floor.x + w;
    }
    function save() {
      checkpoints.push({x:floor.x + 125, y:floor.y, active:false});
    }
    function light(offset, height, kind = 'mote', reed) {
      const item = {x:end + offset, y:floor.y - height, kind, active:true};
      bind(item, reed);
      pickups.push(item);
    }
    function arc(x = 100) {
      light(x - 54, 160); light(x, 181); light(x + 54, 160);
    }
    function hurdle() {
      const x = floor.x + 318;
      spikes.push({x:x - 42, y:floor.y, w:84, h:32});
      arc(x - end);
    }
    function plume(reed, seal = false) {
      const spring = {x:end - 55, y:floor.y, w:88, active:true};
      bind(spring, reed);
      springs.push(spring);
      light(-9, 241); light(36, 305); light(82, 340);
      if (seal) light(311, 341, 'seal');
    }
    // An early, low jump lands beneath the shelves. A later leap can take
    // both upper steps to the seal, with a full pier to catch a missed jump.
    function fork() {
      const y = floor.y;
      platform(end + 151, y - 108, 192, 'falling');
      platform(end + 505, y - 156, 194, 'falling');
      light(397, 289); light(449, 271);
      light(750, 336, 'seal');
      span(133, y + 32, 957);
    }
    function reach() {
      // The lower jump clears the water. A burst holds the upper line.
      light(102, 178); light(165, 178); light(230, 178);
      light(327, 174, 'seal');
      span(193, floor.y + 46, 506);
    }
    function sail(gap, y, w, refills = 0) {
      for (let j = 0; j <= refills; j++) {
        const d = j * 250, h = 178 + j * 35;
        light(d + 102, h); light(d + 161, h); light(d + 220, h);
        if (j < refills) light(d + 298, h - 14, 'crystal');
      }
      span(gap, y, w);
    }
    function reed(kind, dx = 0, height = 178) {
      const r = {x:end + 197 + dx, y:floor.y - height, r:56, kind, lit:false, at:-1};
      reeds.push(r);
      return r;
    }
    function woven(r, gap, y, w) {
      span(gap, y, w, 'weave');
      bind(floor, r);
    }
    // A spring unfurls on the landing. A plain running approach then
    // carries Kaze from water level to the next terrace.
    function rise(y, w, seal = false) {
      const r = reed('spring');
      light(31, 150); light(91, 177);
      span(334, 553, 406);
      plume(r, seal);
      span(176, y, w);
    }
    // A single note can weave several new footholds into the gap.
    function weave(y, second, third) {
      const r = reed('weave');
      light(36, 153); light(92, 178);
      woven(r, 337, y, 260);
      arc(); woven(r, 149, second, 239);
      if (third) {
        arc(); woven(r, 152, third, 222);
      }
    }
    // Each reed in a phrase calls the next crystal into being. The last
    // note spins a landing. No extra jump or change to the dash impulse.
    function phrase(notes, y, w) {
      let r;
      for (let j = 0; j < notes; j++) {
        const d = 250 * j, h = 178 + j * 35;
        r = reed('crystal', d, h);
        r.phrase = r.x - d;
        if (!j) { light(25, 144); light(86, 178); }
        light(d + 302, h - 13, 'crystal', r);
      }
      light(250 * notes + 142, 178 + notes * 35);
      light(250 * notes + 208, 178 + notes * 35);
      woven(r, 318 + 235 * notes, y, w);
    }

    span(0, start.y, 1030);
    if (stage === 7) {
      // Reed Delta. First find the horizontal note, then follow the new
      // updraft above the floodplain. Long banks give room to practise.
      arc(); span(149, 479, 569); save();
      rise(342, 477);
      arc(); span(167, 432, 633); hurdle();
      span(153, 486, 336, 'moving', 23, 17);
      arc(); span(149, 456, 506); save();
      fork();
      arc(); span(165, 542, 523); save();
      weave(507, 435);
      arc(); span(161, 382, 402);
      sail(353, 491, 352);
      span(163, 531, 559); save();

      // A broken causeway leads to the first wind crystal.
      plume(null, true); span(174, 356, 492);
      arc(); span(174, 440, 255, 'falling');
      span(151, 495, 287, 'moving', 18, 19);
      arc(); span(140, 516, 605); save();
      phrase(1, 455, 408);
      sail(355, 538, 554); save();
      arc(); span(152, 458, 266, 'falling');
      arc(); span(163, 400, 344);
      reach();
      arc(); span(160, 520, 664); hurdle();
      span(148, 554, 574); save();
      rise(341, 388);
      arc(); span(167, 414, 330);
    } else if (stage === 8) {
      // Hanging Archive. The first reed stitches a stair up through the
      // shelves. Take the loose pages high or run along the binding below.
      arc(); span(151, 548, 546); save();
      weave(506, 428, 356);
      arc(); span(145, 436, 364);
      fork();
      span(163, 505, 255, 'falling');
      arc(); span(142, 557, 526); save();
      rise(339, 532, true);
      span(153, 391, 242, 'moving', 0, 24);
      arc(); span(143, 470, 231, 'falling');
      arc(); span(171, 512, 482); save();
      sail(570, 440, 362, 1);
      arc(); span(155, 493, 239, 'moving', 19, 14);
      span(150, 548, 622); save();

      // The pulse above the stacks sits at the crown of the plume.
      plume();
      const high = reed('weave', 0, 345);
      high.fromSpring = true;
      woven(high, 351, 337, 321);
      arc(); woven(high, 153, 392, 271);
      span(153, 461, 690); hurdle();
      sail(363, 526, 531); save();
      arc(); span(148, 465, 242, 'falling');
      span(139, 395, 274, 'moving', 16, 23);
      arc(); span(142, 427, 388);
      reach();
      arc(); span(157, 548, 483); save();
      sail(580, 480, 303, 1);
      arc(); span(156, 433, 215, 'falling');
      arc(); span(145, 503, 231, 'falling');
      span(153, 534, 575); save();
      phrase(2, 407, 419);
      arc(); span(164, 473, 331);
    } else {
      // Eye of Winter. Descend through a field of drifting ice, then
      // climb the loom. Short landings alternate with sustained notes.
      arc(); span(166, 455, 283, 'moving', 0, 21);
      span(146, 503, 526); save();
      rise(350, 501, true);
      arc(); span(172, 407, 214, 'falling');
      arc(); span(157, 477, 232, 'falling');
      sail(352, 545, 470); save();
      sail(584, 436, 345, 1);
      fork();
      span(152, 523, 544); save();
      weave(471, 391, 332);
      span(167, 407, 246, 'moving', 22, 19);
      span(144, 469, 227, 'falling');
      arc(); span(147, 534, 489); save();

      // The outer loom. A single note teaches the crystal rhythm again
      // before the double refill on the climb to its heart.
      phrase(1, 454, 354);
      sail(359, 528, 648); hurdle();
      arc(); span(145, 561, 476); save();
      plume(); span(163, 347, 352);
      span(158, 407, 240, 'moving', 20, 18);
      arc(); span(146, 450, 396);
      reach();
      span(152, 559, 479); save();
      sail(793, 424, 320, 2);
      arc(); span(161, 391, 231, 'falling');
      span(148, 451, 239, 'moving', 0, 24);
      arc(); span(150, 512, 247, 'falling');
      span(168, 566, 673); save();

      // The final three voices share one flight. The first two crystals
      // sustain the phrase and the third carries Kaze clear of the loom.
      phrase(3, 408, 468);
      arc(); span(155, 449, 343);
    }
    span(151, 481, 1120);
    const goal = {x:floor.x + 374, y:floor.y};
    return {start, platforms, spikes, springs, pickups, checkpoints, hints:[], goal,
      width:goal.x + 630, reeds, threads, motes:pickups.filter(c => c.kind === 'mote').length};
  }

  function reset(g) {
    g.struck = false;
    for (const item of g.level.threads) item.active = item.reed.lit;
  }

  function step(g, wasDashing, oldX) {
    const r = g.level.reeds[g.song];
    if (!r) return;
    const p = g.player, reach = r.r + 24;
    // A late dash can brush two reeds. Require a fresh stroke after each
    // refill, even if the following dash starts on the very next tick.
    if (wasDashing && !g.struck && !p.grounded && p.facing === 1 && oldX <= r.x + reach &&
        p.x >= r.x - reach && Math.abs(p.y - 32 - r.y) <= r.r + 26) {
      g.struck = true;
      r.lit = true;
      r.at = g.time;
      for (const item of g.level.threads) if (item.reed === r) item.active = true;
      g.onEvent('reed', r.x, r.y, ++g.song);
      if (g.song === g.level.reeds.length) g.onEvent('song', r.x, r.y, g.song);
    } else if (p.x > r.x + reach) {
      // Resolve a missed note before activating any far-side lantern.
      g.onEvent('missReed', r.x, r.y, g.song + 1);
      g.die();
    }
    if (!p.dashing) g.struck = false;
  }

  function hint(g) {
    const {reeds, pickups, platforms} = g.level, x = g.player.x;
    const next = reeds[g.song], last = reeds[g.song - 1];
    if (g.stage === 7 && !last) {
      if (x < platforms[0].x + platforms[0].w) return 'Run right and hold jump at the edge';
      return 'Jump, then tap jump again in midair to dash through the reed';
    }
    if (last && x >= last.x - 84 && x < last.x + 546) {
      if (last.kind === 'spring') return 'Run into the new updraft';
      if (last.kind === 'crystal') return 'Tap jump after each blue crystal';
      return 'Follow the woven steps';
    }
    if (next && x >= (next.phrase ?? next.x) - 888) {
      if (next.fromSpring) return 'Ride the updraft, then dash right through the reed';
      return 'Jump, then dash right through the singing reed';
    }
    if (pickups.some(p => p.kind === 'crystal' && p.active && p.x > x && p.x < x + 780))
      return 'Dash to the crystal, then tap jump again';
    return '';
  }

  globalThis.KazeWind = {names, makeLevel, reset, step, hint, progress:g => g.song};
})();
