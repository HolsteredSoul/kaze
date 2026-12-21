// Wind Dojo. One 120 Hz clock drives footwork, tells, contact and coaching.
(() => {
  'use strict';
  const {abs, min, max, sign} = Math;
  const floor = 500, edge = x => max(215, min(1065, x));
  const combat = Object.freeze({
    twinStart: .22, twinEnd: .55, guard: .22, focus: 2, cooldown: .22, recovery: .36,
    twin(age) { return age >= combat.twinStart - 1e-8 && age <= combat.twinEnd + 1e-8 },
    parry(seconds) { return seconds >= -1e-8 && seconds <= combat.guard + 1e-8 }
  });
  const partners = [
    {hp:9, pace:230, tell:.94, rest:.88, moves:['strike','sweep','strike','lunge']},
    {hp:15, pace:270, tell:.83, rest:.79, moves:['lunge','sweep','strike']},
    {hp:21, pace:350, tell:.64, rest:.68, moves:['sweep','lunge','strike','lunge','sweep','strike']}
  ];
  const reach = {strike:185, sweep:245, lunge:165};

  function fighter(x, face, hp) {
    return {x, y:floor, face, hp, maxHp:hp, vx:0, vy:0, hit:-10};
  }

  class KazeDojo {
    constructor(index, onEvent = () => {}) {
      this.index = index;
      this.onEvent = onEvent;
      this.time = this.focus = this.hitsTaken = this.twins = this.guards = this.splits = 0;
      this.done = this.won = false;
      this.end = this.first = this.tap = this.lock = this.noteUntil = -10;
      this.lesson = index < 3;
      this.style = partners[index % 3];
      this.turn = 0;
      this.player = {...fighter(this.lesson ? 562 : 388, 1, 5),
        ground:true, canDash:true, dashing:0, invuln:0, cut:-10, blade:'', guard:0};
      const x = this.lesson ? 698 : 892;
      this.rival = {...fighter(x, -1, this.style.hp), block:-10, target:x,
        move:'strike', reach:reach.strike, parry:false};
      this.pose('wait', this.lesson ? 1.2 : .62);
    }

    get gap() { return abs(this.rival.x - this.player.x) }
    get twin() { return combat.twin(this.time - this.first) }
    get hint() {
      const {player:p, rival:r, time:t} = this;
      if (this.end >= 0) return this.won ? (this.lesson ? 'Technique learned' : 'Duel won') : 'Duel lost';
      if (p.guard) return 'Hold your ground';
      if (r.parry) return this.lastAttack ? 'Release · tap blade on gold' : 'Blade now · Still Guard';
      if (r.state === 'windup' && r.move === 'sweep') return r.left > .45 ? 'Low sweep · get ready' : 'Jump over the sweep';
      if (this.twin) return this.lastAttack ? 'Release · tap blade again' : 'Blade now · Twin Cut';
      if (t < this.noteUntil) return this.note;
      if (this.first > 0) return 'Wait for the gold rings';
      if (t < this.lock || t - this.tap < combat.cooldown || t - p.hit < .22)
        return 'Recover your stance';
      if (this.index === 1 || r.state === 'windup') {
        if (r.state === 'windup' && (p.x - r.target) * r.face > r.reach) return 'Out of reach · wait for the miss';
        if (this.focus === combat.focus && this.gap <= 230)
          return p.ground ? 'Jump then blade to interrupt' : 'Tap blade · Sky Splitter';
        return 'Tap blade on the gold diamond';
      }
      if (this.focus === combat.focus) {
        if (this.gap > 230) return 'Close in for Sky Splitter';
        return p.ground ? 'Full focus · jump then tap blade' : 'Tap blade · Sky Splitter';
      }
      if (this.gap > 155) return 'Step closer to reach with blade';
      if (this.index === 0) return 'Tap blade · wait for gold rings';
      if (this.index === 2) return this.focus ? 'One more Twin Cut for focus' : 'Build focus with two Twin Cuts';
      return r.open ? 'Opening · tap blade' : 'Watch the next move';
    }

    coach(message, seconds = .92) {
      this.note = message;
      this.noteUntil = this.time + seconds;
    }

    pose(state, duration) {
      const r = this.rival;
      r.state = state;
      r.left = r.duration = duration;
      r.parry = false;
      r.open = this.index !== 1 && (state === 'stun' || state === 'recover' ||
        ((state === 'wait' || state === 'step') && !this.turn));
    }

    finish(won) {
      this.won = won;
      this.end = this.time;
      this.first = -10;
      this.pose(won ? 'down' : 'wait', .55);
    }

    step(dt, input = {}) {
      if (this.done) return;
      const {player:p, rival:r} = this;
      const twin = this.twin, parry = r.parry;
      this.time += dt;
      if (this.end >= 0) {
        r.left = max(0, r.left - dt);
        this.done = r.left < 1e-8;
        return;
      }
      if (twin && !this.twin) {
        this.first = -10;
        if (this.lesson) this.coach(this.lastAttack ? 'Release blade between taps' : 'Too late · start a new pair');
      }
      this.move(dt, input);
      if (input.attack && !this.lastAttack) this.swing();
      this.lastAttack = !!input.attack;
      if (this.end >= 0) return;
      this.opponent(dt);
      if (this.end >= 0) return;
      // A high jump or an air dash lets Kaze cross through to the other side.
      if (this.gap < 92 && p.y > floor - 93 && !(p.dashing && !p.ground)) {
        const side = sign(p.x - r.x) || r.face;
        p.x = edge(r.x + side * 92);
        if (this.gap < 92) r.x = p.x - side * 92;
      }
      if (!p.dashing) p.face = sign(r.x - p.x) || p.face;
      p.guard = max(0, p.guard - dt);
      r.parry = r.state === 'windup' && r.move !== 'sweep' && combat.parry(r.left) &&
        p.ground && !p.dashing && !p.guard && this.time >= this.lock && this.time - this.tap >= combat.cooldown &&
        (p.x - r.x) * r.face > 0 && (p.x - r.target) * r.face <= r.reach;
      if (r.parry && !parry) this.onEvent('ready', r.x, floor - 98);
      if (this.twin && !twin) this.onEvent('timing', p.x, p.y - 86);
    }

    move(dt, input) {
      const p = this.player;
      const move = max(-1, min(1, input.move || 0));
      const jump = input.jump && !this.lastJump, dash = input.dash && !this.lastDash;
      this.lastJump = !!input.jump;
      this.lastDash = !!input.dash;
      p.invuln = max(0, p.invuln - dt);
      if (this.time - p.hit < .22) {
        p.x = edge(p.x + p.vx * dt);
        p.vx *= .95;
      } else if (!p.dashing) {
        if (jump && p.ground) {
          p.vy = -900;
          p.ground = false;
          p.guard = 0;
          this.onEvent('jump', p.x, p.y);
        } else if ((jump || dash) && p.canDash) {
          p.canDash = false;
          p.dashing = .15;
          p.face = sign(move) || p.face;
          p.vx = p.face * 1280;
          p.vy = p.guard = 0;
          this.onEvent('dash', p.x, p.y, p.face);
        }
        if (!p.dashing) {
          const a = (p.ground ? 4600 : 3200) * dt;
          p.vx += max(-a, min(a, move * 400 - p.vx));
          p.x = edge(p.x + p.vx * dt);
        }
      }
      if (p.dashing) {
        p.x = edge(p.x + p.vx * dt);
        p.dashing -= dt;
        if (p.dashing < 1e-8) {
          p.dashing = 0;
          p.vx = p.face * 400;
          p.canDash = p.ground;
        }
      } else if (!p.ground) {
        if (!input.jump && p.vy < -590) p.vy = -590;
        p.y += (p.vy + 1100 * dt) * dt;
        p.vy += 2200 * dt;
        if (p.y >= floor) {
          this.onEvent('land', p.x, floor, p.vy);
          p.y = floor;
          p.vy = 0;
          p.ground = p.canDash = true;
        }
      }
    }

    swing() {
      const {time:t, player:p, rival:r} = this;
      const early = t - this.tap < combat.cooldown - 1e-8;
      this.tap = t;
      if (early || t < this.lock || t - p.hit < .22) {
        if (this.lesson) this.coach('Too soon · pause between taps');
        this.first = -10;
        return;
      }
      const follow = this.twin;
      this.first = this.noteUntil = -10;
      p.cut = t;
      if (r.parry && p.ground && !p.dashing) {
        p.blade = 'guard';
        p.guard = combat.guard;
        return;
      }
      const split = !p.ground && this.focus === combat.focus;
      p.blade = split ? 'split' : follow ? 'twin' : 'cut';
      this.onEvent('slash', p.x, p.y - 82, p.face);
      if (split) {
        this.focus = 0;
        this.lock = t + combat.recovery;
      } else if (r.state === 'windup' && r.move !== 'sweep') {
        // One blade commitment per tell, including a whiff before a rush.
        // A premature cut still leaves footwork and jumping available.
        this.lock = t + r.left;
        this.coach(this.lesson ? 'Too early · wait for gold' : 'Too early · dodge the blow', r.left + .25);
      }
      if (this.gap > (split ? 230 : follow ? 180 : 155) || (!split && floor - p.y > 148)) {
        this.coach(split ? 'Missed · rebuild focus closer' : 'Missed · cut closer to the target');
        return;
      }
      if (!r.open && !split) {
        r.block = t;
        this.lock = max(this.lock, t + combat.recovery);
        this.onEvent('block', r.x + r.face * 55, floor - 90);
        if (this.lesson && r.state !== 'windup') this.coach('Wait for the next diamond');
        return;
      }
      const damage = split ? 4 : follow ? 2 : 1;
      if (split) {
        this.splits++;
        this.onEvent('split', r.x, floor - 85);
      } else if (follow) {
        this.twins++;
        this.focus = min(combat.focus, this.focus + 1);
        this.lock = t + combat.recovery;
        this.coach(this.focus === combat.focus ? 'Twin Cut · full focus' : 'Twin Cut · one focus', combat.recovery);
        this.onEvent('twin', r.x, floor - 85);
      } else this.first = t;
      r.hit = t;
      if (!this.lesson) {
        r.hp = max(0, r.hp - damage);
        r.vx = sign(r.x - p.x) * (damage > 1 ? 710 : 130);
        // One chance to take the initiative. Only a charged strike can
        // interrupt an announced attack.
        if (split || r.state === 'step' || r.state === 'wait') {
          if (!this.turn) this.turn++;
          this.pose('stun', split ? .46 : .65);
        } else if (damage === 1 && !r.extended) {
          // Even a late opening cut leaves enough time for its follow-up.
          // Allow this only once per exchange so repeated hits can't pin a rival.
          r.extended = true;
          r.left = max(r.left, combat.twinEnd + .01);
        }
      }
      this.onEvent('hit', r.x, floor - 85, damage);
      if (!r.hp || (this.index === 0 && follow) || (this.index === 2 && split)) this.finish(true);
    }

    opponent(dt) {
      const {rival:r, player:p, style:s} = this;
      r.left = max(0, r.left - dt);
      if (r.state === 'stun' || r.state === 'recover') {
        r.x = edge(r.x + r.vx * dt);
        r.vx *= .92;
        if (r.left < 1e-8) {
          this.first = -10;
          this.pose('wait', .37);
        }
        return;
      }
      if (r.state === 'strike') {
        if (r.left < 1e-8) {
          // A miss leaves an opening. A clean hit lets the rival reset
          // its guard, so standing at the boundary trading blows fails.
          if (this.time - p.hit < .3) this.pose('wait', .55);
          else this.pose('recover', s.rest);
        }
        return;
      }
      if (r.state === 'windup') {
        if (r.move === 'lunge' && r.left < .18) {
          r.vx = (r.target - r.x) / (r.left + dt);
          r.x += r.vx * dt;
        }
        if (r.left < 1e-8) this.impact();
        return;
      }
      r.face = sign(p.x - r.x) || r.face;
      r.vx = 0;
      if (this.index === 0 || this.index === 2) {
        if (this.gap > 136) r.vx = r.face * 200;
        r.x = edge(r.x + r.vx * dt);
        return;
      }
      let move = this.lesson ? 'strike' : s.moves[this.turn % s.moves.length];
      if (!this.lesson && this.turn && move === 'strike' && this.gap > 310) move = 'lunge';
      if (r.state === 'wait' && r.left > 1e-8) {
        // The fox springs back before a rush, unless already cornered.
        if (this.index === 5 && move === 'lunge' && this.gap < 340) {
          r.vx = -r.face * 430;
          r.x = edge(r.x + r.vx * dt);
        }
        return;
      }
      const range = move === 'lunge' ? 360 : move === 'sweep' ? 191 : 138;
      if (this.gap > range) {
        this.pose('step', 0);
        r.vx = r.face * s.pace;
        r.x = edge(r.x + r.vx * dt);
        return;
      }
      // Commit both the facing and the endpoint before the warning begins.
      r.move = move;
      r.reach = reach[move];
      r.target = r.x + r.face * (move === 'lunge' ? max(0, this.gap - 118) : 0);
      this.turn++;
      r.extended = false;
      this.first = this.noteUntil = -10;
      this.pose('windup', this.lesson ? 1.18 : s.tell + (move === 'strike' ? 0 : .11));
      this.onEvent('windup', r.x, floor - 92, move);
    }

    impact() {
      const {time:t, rival:r, player:p} = this;
      r.vx = 0;
      this.pose('strike', .18);
      this.onEvent('strike', r.x, floor - 92, r.move);
      const sweep = r.move === 'sweep';
      if (p.invuln || (p.x - r.x) * r.face < 0 || this.gap > r.reach ||
          floor - p.y >= (sweep ? 58 : 148)) return;
      if (!sweep && p.guard && p.ground) {
        p.guard = 0;
        // A last-moment guard earns the same immediate opening as an early one.
        this.tap = -10;
        this.guards++;
        this.focus = min(combat.focus, this.focus + 1);
        this.pose('stun', 1.23);
        this.onEvent('guard', (r.x + p.x) / 2, floor - 90);
        if (this.index === 1) this.finish(true);
        return;
      }
      if (this.lesson) {
        this.coach(this.lastAttack ? 'Release blade · tap on gold' : 'Missed · tap blade just before impact', 1.4);
        return;
      }
      const damage = this.index === 4 && r.move === 'lunge' ? 2 : 1;
      p.hit = t;
      p.hp = max(0, p.hp - damage);
      p.invuln = .86;
      p.vx = r.face * 845;
      p.vy = p.guard = p.dashing = 0;
      p.canDash = p.ground;
      this.first = -10;
      this.hitsTaken++;
      this.onEvent('hurt', p.x, p.y - 86, damage);
      if (!p.hp) this.finish(false);
    }
  }

  KazeDojo.combat = combat;
  globalThis.KazeDojo = KazeDojo;
})();
