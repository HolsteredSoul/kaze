// KAZE — deterministic simulation. World coordinates are pixels, with positive Y down.
// Step at 120 Hz with {move: -1..1, jump: held, dash: held, attack: held}.
// Re-press jump in flight for a horizontal gust. Dash also has a dedicated button.
(() => {
  'use strict';

  const RUN = 400, JUMP = 810, GRAVITY = 2200, DASH = 1280, DASH_TIME = 0.15;

  function makeLevel(stage) {
    const start = {x: 250, y: 524};
    const platforms = [], pickups = [], checkpoints = [], springs = [], spikes = [], hints = [];
    let end = -200, floor, goal;

    // The course is laid out from left to right in beats of (gap, height, width).
    // Platforms above a fork don't advance the cursor along the lower route.
    function add(x, y, w, kind, dx = 0, dy = 0) {
      const p = { x, y, w, kind, baseX: x, baseY: y, dx, dy, shake: 0, active: true };
      platforms.push(p);
      return p;
    }
    function span(gap, y, w, kind = 'cliff', dx, dy) {
      floor = add(end + gap, y, w, kind, dx, dy);
      end = floor.x + w;
    }
    const rock = (gap, y, w) => span(gap, y, w, 'stone');
    const glide = (gap, y, w, dx, dy) => span(gap, y, w, 'moving', dx, dy);
    const crack = (gap, y, w) => span(gap, y, w, 'falling');
    const hint = (kind, x = end - 680) => hints.push({kind, x});
    const save = (offset = 125) => checkpoints.push({x: floor.x + offset, y: floor.y, active: false});
    const thorns = (offset, n = 3) => spikes.push({x: floor.x + offset, y: floor.y, w: n * 28, h: 32});
    function gem(offset, y, kind = 'mote') {
      pickups.push({x: end + offset, y, kind, active: true});
    }
    // Use the actual ballistic curve. The gold trace indicates how long to
    // hold a jump, or where to level out for a dash.
    function arc(lead = 48, count = 3) {
      for (let i = 0; i < count; i++) {
        const t = JUMP / GRAVITY + (i - (count - 1) / 2) * 0.136;
        gem(Math.round(RUN * t - lead), Math.round(floor.y - 32 - t * (JUMP - GRAVITY * t / 2)));
      }
    }
    function streak(lead = 48) {
      for (let i = 0; i < 5; i++) gem(150 - lead + i * 54, floor.y - 177);
    }
    function spring(trace = true) {
      springs.push({x: end - 55, y: floor.y, w: 88});
      if (trace) {
        for (let i = 0; i < 4; i++) {
          const t = 0.23 + i * 0.11;
          gem(Math.round(RUN * t - 99), Math.round(floor.y - 32 - t * (1180 - GRAVITY * t / 2)));
        }
      }
    }
    function crossing(second = 0) {
      const y = floor.y;
      gem(122, y - 177);
      gem(176, y - 177);
      gem(290, y - 152, 'crystal');
      if (second) {
        gem(393, y - 212);
        gem(447, y - 212);
        gem(second, y - 191, 'crystal');
      }
      const exit = second || 290, rise = second ? 246 : 212;
      gem(exit + 108, y - rise);
      gem(exit + 162, y - rise);
    }
    function finish(gap, y) {
      span(gap, y, 1050);
      goal = {x: floor.x + 310, y};
    }

    span(0, start.y, 670);
    if (stage === 0) {
      // Dawn. Safe stair, first spikes, then stretch the jump into a dash.
      hint('jump', 250);
      arc(55, 5);
      span(180, 448, 290);
      arc();
      rock(175, 378, 210);
      span(155, 458, 250);
      arc(55);
      span(155, 535, 820);
      thorns(294);
      hint('spikes', floor.x - 340);
      save(565);
      hint('dash', end - 435);
      streak();
      span(358, 562, 335);

      // An optional high route rewards a second jump above the main path.
      add(end + 142, 448, 166, 'stone');
      gem(394, 274, 'seal');
      span(142, 585, 438);
      rock(135, 500, 220);
      arc();
      span(168, 428, 298);
      streak();
      span(364, 488, 465);
      save();
      hint('spring', end - 520);
      spring();
      span(174, 295, 320);

      // A descending run lets the player keep their momentum.
      rock(210, 389, 180);
      span(180, 476, 550);
      thorns(274, 4);
      arc();
      span(186, 548, 326);
      spring();
      gem(337, 209, 'seal');
      rock(200, 358, 290);
      span(182, 436, 402);
      save();

      // The second half alternates spike clearances with longer leaps.
      streak();
      span(384, 479, 605);
      thorns(306, 4);
      rock(180, 394, 188);
      arc();
      span(154, 320, 258);
      rock(202, 429, 194);
      span(166, 535, 442);
      save();
      add(end + 166, 414, 146, 'stone');
      gem(407, 238, 'seal');
      span(166, 556, 510);
      rock(187, 486, 216);
      streak();
      span(370, 444, 274);
      arc();
      finish(167, 366);
    } else if (stage === 1) {
      // Dusk. Learn to take off from a moving stone, then chain two dashes.
      hint('moving', 255);
      glide(187, 470, 216, 55, 0);
      rock(180, 402, 220);
      arc();
      span(166, 475, 530);
      save(60);
      thorns(262, 3);
      hint('crystal', end - 515);
      crossing();
      span(632, 514, 333);
      spring();
      add(end + 322, 246, 154, 'stone');
      gem(570, 114, 'seal');
      span(216, 388, 521);

      glide(178, 426, 186, 0, 70);
      span(180, 508, 624);
      thorns(315, 5);
      arc(399);
      save(510);
      streak();
      span(380, 468, 295);
      rock(167, 371, 177);
      arc(48, 3);
      glide(194, 402, 174, 62, 0);
      span(212, 503, 392);
      spring();
      span(189, 291, 354);
      save();

      // A second spring offers a seal if the player extends the flight.
      arc(48, 2);
      rock(232, 410, 168);
      span(183, 529, 367);
      spring(false);
      gem(316, 191, 'seal');
      rock(218, 334, 287);
      glide(190, 421, 181, 0, 70);
      span(217, 516, 371);
      save();
      crossing();
      span(642, 460, 300);
      arc();
      rock(185, 367, 183);
      streak();
      span(411, 459, 641);
      thorns(333, 5);
      arc(398);

      // Two distinct rhythms on the final crossing.
      glide(202, 486, 190, 78, 0);
      span(202, 524, 402);
      save();
      add(end + 156, 396, 132, 'stone');
      gem(475, 223, 'seal');
      span(163, 546, 572);
      spring();
      rock(213, 320, 228);
      glide(172, 395, 180, 0, 57);
      span(190, 459, 294);
      crossing();
      finish(654, 425);
    } else {
      // Moon. Fragile ledges first, then take the upper route on the clock.
      hint('falling', 255);
      arc();
      crack(195, 463, 188);
      crack(188, 394, 185);
      span(240, 482, 275);
      add(end + 172, 361, 137, 'falling');
      gem(412, 185, 'seal');
      span(174, 523, 510);
      crossing();
      span(651, 483, 383);
      save();
      spring();

      rock(219, 274, 232);
      streak();
      crack(433, 359, 210);
      glide(166, 435, 192, 0, 70);
      span(182, 514, 710);
      thorns(300, 5);
      arc(505);
      save(550);
      crossing(547);
      span(891, 494, 330);
      glide(178, 427, 180, 59, 0);
      crack(177, 361, 187);
      arc();
      span(209, 466, 638);
      thorns(290, 6);
      arc(443);
      span(242, 552, 311);
      save();

      // A spring launches toward a shortcut above the crumbling causeway.
      spring(false);
      add(end + 312, 273, 157, 'moving', 0, 35);
      gem(606, 112, 'seal');
      crack(210, 428, 320);
      rock(155, 382, 232);
      streak();
      span(431, 456, 337);
      glide(217, 483, 173, 45, 0);
      crack(177, 401, 190);
      arc();
      span(190, 482, 400);
      save();

      crossing();
      span(677, 467, 353);
      rock(176, 363, 169);
      arc();
      crack(241, 455, 139);
      span(247, 558, 331);
      spring();
      gem(336, 217, 'seal');
      rock(218, 321, 290);
      glide(194, 410, 170, 0, 60);
      span(230, 485, 440);
      save();
      streak();
      crack(417, 519, 212);
      crack(169, 424, 184);
      span(233, 485, 282);
      crossing(551);
      finish(915, 452);
    }
    return {start, platforms, spikes, springs, pickups, checkpoints, hints, goal,
      width: goal.x + 630, motes: pickups.filter(c => c.kind === 'mote').length};
  }

  const approach = (v, to, amount) => v < to ? Math.min(v + amount, to) : Math.max(v - amount, to);

  // The loom's paper kites strike a fixed seam across a solid pier.
  // Each wakes on approach, never on a global timer. There is always a
  // movement-only solution: stop short and let the thread burn out.
  function sentries(stage, level) {
    const rows = {
      2: [[3325,1], [13105,1]],
      4: [[6405,1], [10490,2], [16550,2]],
      5: [[3220,2], [7360,2], [10685,2], [18470,3]],
      6: [[2340,2], [5950,2], [12350,3], [16575,3], [19060,3]],
      7: [[5080,2], [12040,3]],
      8: [[5970,2], [7660,3], [17490,3]],
      9: [[5310,3], [8330,3], [11160,3], [17400,3]]
    };
    return (rows[stage] || []).map(([x, armor]) => {
      const deck = level.platforms.find(s => s.baseX <= x && s.baseX + s.w > x);
      return {x, deck, y:deck.baseY, armor, hp:armor, awake:null, hit:-10};
    });
  }

  function fight(g, input) {
    const {player:p, time:t, blade:b} = g;
    const press = input.attack && !b.held;
    b.held = !!input.attack;
    // Resolve a thread even if Kaze backed out of range. A passed
    // sentry can never spring to life behind the camera.
    for (const k of g.kites) {
      if (k.hp && (p.x > k.x + 25 || k.awake !== null && t - k.awake >= 2.7)) k.hp = 0;
    }
    const k = g.kites.find(k => k.hp && k.x - p.x <= 720);
    // Honor the diamond that was on screen when the player pressed.
    // Releasing Right on that same tick must not turn a parry into a cut.
    const guardShown = b.target === k && b.guard;
    b.target = k;
    if (!k) return;
    if (k.awake === null) {
      k.awake = t;
      g.onEvent('kite', k.x, k.y - 220);
    }
    const age = t - k.awake, dx = k.x - p.x;
    const rules = globalThis.KazeDojo?.combat;
    k.live = age >= .85;
    // A lantern may be only a few strides away. The charging thread
    // stops the runner safely at its near edge until the warning ends.
    if (!k.live && dx < 40 && p.y > k.y - 270 && p.y < k.y + 45) {
      p.x = k.x - 40;
      if (!p.dashing) p.vx = Math.min(0, p.vx);
    }
    b.guard = g.training >= 2 && p.grounded && k.live && t >= b.ready &&
      rules.parry(Math.max(0, dx - 22) / Math.max(1, p.vx));
    const split = g.training >= 3 && b.focus === rules.focus && !p.grounded;
    b.twin = g.training >= 1 && !split && rules.twin(t - b.first);
    if (press && t >= b.ready) {
      if (guardShown && p.grounded) b.guard = true;
      const special = split || b.guard || b.twin;
      const action = split ? 'splitter' : b.guard ? 'parry' : b.twin ? 'twin' : 'blade';
      if (split) b.focus = 0;
      else if (special && g.training >= 3 && b.focus < rules.focus) b.focus++;
      b.first = special ? -10 : t;
      b.ready = t + (g.training ? special ? rules.recovery : rules.cooldown : .30);
      b.cut = k.hit = t;
      b.strike = k;
      g.onEvent(action, p.x, p.y - 32, 1);
      k.hp = Math.max(0, k.hp - (split || b.guard ? 3 : b.twin ? 2 : 1));
      if (!k.hp) {
        g.onEvent('cutThread', k.x, k.y - 228);
        b.target = null;
        return;
      }
    }
    if (k.live && Math.abs(dx) < 22 && p.y > k.y - 270 && p.y < k.y + 45) {
      g.retryCue = 'Stop before the red thread or cut the kite';
      g.die();
    }
  }

  class KazeGame {
    constructor(stage = 0, onEvent = () => {}, effects = null) {
      this.stage = stage;
      this.onEvent = onEvent;
      this.level = stage < 3 ? makeLevel(stage) :
        stage === 3 ? KazeEncounter.makeLevel() :
        stage < 7 ? KazeTides.makeLevel(stage) : KazeWind.makeLevel(stage);
      this.time = this.deaths = this.motes = this.seals = 0;
      this.sealMask = 0;
      this.level.pickups.filter(c => c.kind === 'seal').forEach((c,i) => c.bit = 1 << i);
      this.streak = this.bestStreak = 0;
      this.done = this.dead = this.lastJump = this.lastDash = false;
      this.player = {};
      this.kites = sentries(stage, this.level);
      this.blade = {focus:0};
      this.checkpoint = this.level.start;
      // Independent of the save. A replay always starts with a fresh course.
      this.path = effects && globalThis.KazeRouteFX ? KazeRouteFX.create(this, effects) : null;
      if (stage >= 7) this.song = 0;
      this.surfaces = this.level.platforms;
      if (stage === 3 || stage === 4) {
        // Course order still describes the original route. The optional decks
        // participate in exactly the same landing and input-buffer checks.
        const world = effects?.world;
        this.crossing = {
          sash: world?.sash ?? 'neutral', aid: world?.aid ?? 'neutral',
          helped: stage === 4 && !!world?.helped, signal: false,
          targets: [], progress: 0, at: -10
        };
        if (stage === 3) KazeEncounter.crossing(this);
        else KazeTides.crossing(this);
        this.surfaces = this.surfaces.concat(this.crossing.platforms);
      }
      this.place();
    }

    place() {
      const {x, y} = this.checkpoint;
      // Preserve broken threads and earned focus. An unfinished fight
      // starts with a full warning, even after a manual retry.
      Object.assign(this.blade, {target:null, strike:null, ready:0, first:-10, cut:-10});
      for (const k of this.kites) {
        if (k.hp) k.hp = k.armor;
        k.awake = null;
        k.live = false;
      }
      this.dead = false;
      this.standing = this.level.platforms.find(p => y === p.baseY && x >= p.baseX && x < p.baseX + p.w);
      Object.assign(this.player, { x, y, facing: 1, vx: 0, vy: 0,
        grounded: true, canDash: true, dashing: false });
      this.coyote = this.jumpBuffer = this.dashBuffer = this.dashLeft = this.lift = 0;
      this.cutting = false;
      for (const p of this.surfaces) {
        p.active = true;
        p.shake = p.cooldown = 0;
      }
      for (const c of this.level.pickups) if (c.kind === 'crystal') c.active = true;
      if (this.stage === 3) KazeEncounter.respawn(this);
      if (this.stage >= 7) KazeWind.reset(this);
      else if (this.stage >= 4) KazeTides.reset(this);
      if (this.path) KazeRouteFX.reset(this);
    }

    die() {
      this.streak = 0;
      this.dead = true;
      this.delay = 0.24;
      this.onEvent('death', this.player.x, Math.min(720, this.player.y), ++this.deaths);
    }

    respawn() {
      if (this.done) return;
      if (!this.dead) this.die();
      this.place();
      this.onEvent('respawn', this.player.x, this.player.y);
    }

    movePlatforms(dt) {
      for (const s of this.surfaces) {
        s.prevY = s.y;
        if (s.kind === 'moving') {
          const wave = Math.sin(this.time * 2.25 + s.baseX * 0.01);
          const nx = s.baseX + s.dx * wave, ny = s.baseY + s.dy * wave;
          if (s === this.standing) {
            this.player.x += nx - s.x;
            this.player.y += ny - s.y;
          }
          s.x = nx;
          s.y = ny;
        } else if (s.kind === 'tide' || s.kind === 'lift') {
          KazeTides.move(this, s, dt);
        } else if (s.kind === 'falling' || s.kind === 'roof') {
          if (!s.active) {
            s.cooldown -= dt;
            if (s.cooldown <= 0) s.active = true;
          } else if (s === this.standing || s.shake) {
            s.shake += dt / (s.kind === 'roof' ? s.life || 0.85 : 0.56);
            if (s.shake >= 1) {
              s.shake = 0;
              s.active = false;
              s.cooldown = 1.8;
              this.onEvent('fall', s.x + s.w / 2, s.y, s.w);
            }
          }
        }
      }
    }

    step(dt, input) {
      if (this.done) return;
      this.time += dt;
      if (this.dead) {
        // Re-arm on release during the retry. A fresh held press carries
        // through to spawn, while a button held across death stays spent.
        if (!input.jump) this.lastJump = false;
        if (!input.dash) this.lastDash = false;
        this.delay -= dt;
        if (this.delay <= 0) this.respawn();
        return;
      }

      const p = this.player;
      const move = Math.max(-1, Math.min(1, input.move || 0));
      const oldX = p.x, oldY = p.y;
      this.movePlatforms(dt);
      this.jumpBuffer = input.jump && !this.lastJump ? 0.135 : this.jumpBuffer - dt;
      this.dashBuffer = input.dash && !this.lastDash ? 0.16 : this.dashBuffer - dt;
      this.lastJump = input.jump;
      this.lastDash = input.dash;

      // A short grace period at each edge and a buffered press before landing.
      this.coyote = p.grounded ? 0.115 : this.coyote - dt;
      if (!p.dashing && !p.wall) {
        if (move) p.facing = Math.sign(move);
        if (this.coyote > 0 && this.jumpBuffer > 0) {
          this.coyote = this.jumpBuffer = 0;
          p.vy = -JUMP;
          p.grounded = false;
          this.cutting = true;
          this.onEvent('jump', p.x, p.y);
        } else if (p.canDash && (this.dashBuffer > 0 ||
                   (this.jumpBuffer > 0 && !this.aboutToLand(p)))) {
          // A fresh air press is consumed once. Save near-landing presses
          // for the next takeoff, unless using the dedicated wind control.
          this.jumpBuffer = this.dashBuffer = 0;
          this.dashLeft = DASH_TIME;
          this.lift = Math.max(-350, Math.min(0, p.vy * 0.5));
          p.dashing = true;
          p.canDash = false;
          p.vx = p.facing * DASH;
          p.vy = 0;
          this.cutting = false;
          this.onEvent('dash', p.x, p.y, p.facing);
        }
      }

      const wasDashing = p.dashing;
      if (p.dashing) {
        p.x += p.vx * dt;
        this.dashLeft -= dt;
        if (this.dashLeft < 1e-8) {
          p.dashing = false;
          p.vx = p.facing * RUN;
          p.vy = this.lift;
        }
      } else {
        const acceleration = p.grounded ? (move ? 3800 : 5000) : (move * p.vx < 0 ? 3800 : 2450);
        p.vx = approach(p.vx, RUN * move, acceleration * dt);
        p.x += p.vx * dt;
        if (!input.jump && this.cutting && p.vy < -480) p.vy = -480;
        const vy = Math.min(1040, p.vy + GRAVITY * dt);
        p.y += (p.vy + vy) * dt * 0.5;
        p.vy = vy;
      }
      p.x = Math.max(20, Math.min(this.level.width - 20, p.x));

      // One-way platforms. Relative crossing handles a deck rising into the
      // player's feet. Allow a small edge catch to forgive a near miss.
      let landing = null;
      for (const s of this.surfaces) {
        if (!s.active || p.x < s.x - 11 || p.x > s.x + s.w + 11) continue;
        const margin = oldX < s.x - 11 || oldX > s.x + s.w + 11 ? 9 : 0;
        if (oldY <= s.prevY + margin && p.y >= s.y && p.vy >= 0 &&
            (!landing || s.y < landing.y)) landing = s;
      }
      this.standing = landing;
      if (landing) {
        p.y = landing.y;
        if (!p.grounded && p.vy > 90) this.onEvent('land', p.x, p.y, p.vy);
        p.grounded = true;
        if (!p.dashing) p.canDash = true;
        p.vy = 0;
        for (const spring of this.level.springs) {
          if (spring.active === false || spring.y !== p.y || Math.abs(spring.x - p.x) > spring.w / 2) continue;
          p.vy = -1180;
          p.grounded = p.dashing = this.cutting = false;
          p.canDash = true;
          p.vx = Math.max(-RUN, Math.min(RUN, p.vx));
          this.coyote = this.jumpBuffer = this.dashBuffer = 0;
          this.standing = null;
          this.onEvent('spring', spring.x, spring.y);
          const ember = this.level.ember;
          if (ember?.spring === spring && ember.releasedAt < 0) {
            ember.releasedAt = this.time;
            this.onEvent('release', spring.x, spring.y);
          }
          break;
        }
      } else {
        p.grounded = false;
      }
      if (p.y > 795) return this.die();
      if (this.kites.length) {
        fight(this, input);
        if (this.dead) return;
      }
      for (const s of this.level.spikes) {
        if (p.x > s.x - 2 && p.x < s.x + s.w + 2 &&
            p.y > s.y - s.h + 7 && p.y < s.y + 46) return this.die();
      }
      if (this.stage >= 4) {
        if (this.stage >= 7) KazeWind.step(this, wasDashing, oldX);
        else KazeTides.step(this, wasDashing, oldX);
        if (this.dead) return;
      }
      this.collect();
      if (this.stage === 3) {
        KazeEncounter.step(this, dt, input, oldX, oldY, wasDashing);
        if (this.dead) return;
      }
      if (this.path) KazeRouteFX.step(this, oldX, oldY, wasDashing);

      for (const c of this.level.checkpoints) {
        if (c.active || p.x < c.x - 15 || p.y > c.y + 9) continue;
        c.active = true;
        this.checkpoint = c;
        this.onEvent('checkpoint', c.x, c.y);
      }
      const goal = this.level.goal;
      if (p.x >= goal.x - 10 && p.y <= goal.y + 9 &&
          (this.stage !== 3 || KazeEncounter.goalReady(this)) &&
          (!this.level.ember || this.level.ember.caughtAt >= 0) &&
          (this.stage !== 6 || this.stars === this.level.rings.length) &&
          (!this.level.reeds || this.song === this.level.reeds.length)) {
        this.done = true;
        this.onEvent('goal', goal.x, goal.y, this.time);
      }
    }

    aboutToLand(p) {
      if (p.vy <= 0) return false;
      for (const s of this.surfaces) {
        if (s.active && p.x >= s.x - 11 && p.x <= s.x + s.w + 11 &&
            s.y >= p.y && s.y - p.y <= p.vy * .085) return true;
      }
      return false;
    }

    takeMote(c) {
      c.active = false;
      this.onEvent('mote', c.x, c.y, ++this.motes);
      this.bestStreak = Math.max(this.bestStreak, ++this.streak);
      if (this.streak === 5 || this.streak === 15 || this.streak === 30)
        this.onEvent('flock', this.player.x, this.player.y, this.streak);
    }

    missMote(c) {
      c.passed = true;
      if (this.path?.wards) {
        this.onEvent('ward', c.x, c.y, --this.path.wards);
        this.takeMote(c);
      } else this.streak = 0;
    }

    collect() {
      const p = this.player;
      const reach = this.path && this.time < this.path.until ? 90 : 34;
      let skipped;
      for (const c of this.level.pickups) {
        if (!c.active) {
          if (c.kind === 'crystal' && this.time >= c.ready && (!c.reed || c.reed.lit)) c.active = true;
          else continue;
        }
        // Count each miss once, even if a retry takes the runner back
        // past it. Seals and crystals never interrupt a gold trail.
        if (c.kind === 'mote' && !c.passed && p.x > c.x + reach) {
          this.missMote(c);
          continue;
        }
        const dx = Math.abs(c.x - p.x);
        if (dx > (c.kind === 'mote' ? reach : 45)) continue;
        const dy = Math.abs(c.y - (p.y - 32));
        if (c.kind === 'crystal') {
          if (p.canDash || dy > 65) continue;
          // Save the kick until the end of a dash to keep the arc predictable.
          p.canDash = true;
          if (p.dashing) this.lift = -400;
          else p.vy = -400;
          c.ready = this.time + 1.25;
          c.active = false;
          this.onEvent('crystal', c.x, c.y);
        } else {
          const radius = c.kind === 'mote' ? reach : 38;
          const excess = Math.max(0, dy - 17);
          if (dx * dx + excess * excess > radius * radius) {
            if (c.kind === 'mote' && !c.passed && p.x > c.x) skipped = c;
            continue;
          }
          if (c.kind === 'mote') {
            // Adjacent pickup radii overlap. If the next one is caught,
            // count it as the first mote after the miss.
            if (skipped && skipped.x < c.x) {
              this.missMote(skipped);
              skipped = undefined;
            }
            this.takeMote(c);
          } else {
            c.active = false;
            this.sealMask |= c.bit;
            this.onEvent(c.kind, c.x, c.y, ++this.seals);
          }
        }
      }
    }
  }

  globalThis.KazeGame = KazeGame;
})();
