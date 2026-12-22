// Ren looks out over the bow. One unit along the course is a second at
// full sail. Lateral positions and clearances are measured at the hull.
(() => {
  'use strict';
  // Include the final 120 Hz tick when a sum falls just short of a cue.
  const epsilon = 1e-9;

  function course(world, echo) {
    const light = world.helped && world.aid !== 'gale' ? 55 : 0;
    const gust = world.helped && world.aid === 'gale' ? 75 : 0;
    const mark = (kind, at, x, r) => ({kind, at, x, r, result: 'pending'});
    const reef = (at, x, r) => mark('reef', at, x, r + light);
    const wind = (at, x) => mark('wind', at, x, 140 + gust);
    const squall = at => mark('squall', at, 640, 640);
    // A wind signal draws Ren around the opposite side of the shoals.
    const side = x => echo === 'gale' ? 1280 - x : x;
    return [
      reef(4.5, 940, 180),
      wind(7.5, 550),
      squall(10.75),
      reef(13.45, side(325), 155),
      wind(16.25, side(795)),
      mark('boat', 20.4, side(340), world.signal ? 225 : 150),
      reef(23.5, side(930), 155),
      squall(26.3),
      wind(28.4, side(640)),
      reef(31.3, side(320), 135),
      squall(33.5),
      reef(35.9, side(910), 135)
    ];
  }

  class KazeRen {
    constructor(world = {}, event = () => {}) {
      const {sash = 'neutral', aid = 'neutral', helped = false, signal = false} = world;
      this.ren = true;
      this.world = {sash, aid, helped, signal};
      this.echo = aid === 'neutral' ? sash : aid;
      this.onEvent = event;
      this.time = this.phaseTime = 0;
      this.phase = 'sail';
      this.done = this.answered = this.rescued = false;
      this.deaths = this.knocks = 0;
      this.knockTime = this.rescueTime = -1;

      this.x = 640;
      this.y = 534;
      this.vx = this.steer = this.wind = this.trim = 0;
      this.hit = this.boost = this.distance = this.line = 0;
      this.lastClear = 0;
      this.retryAt = -1;
      this.holding = this.sheltered = this.inReach = false;
      this.speed = 1;
      this.length = 38;
      this.course = course(this.world, this.echo);
      this.boat = this.course.find(item => item.kind === 'boat');
      this.next = this.course[0];
    }

    get ahead() {
      return this.next ? this.next.at - this.distance : Infinity;
    }

    get fullSail() {
      return this.trim <= .25;
    }

    // Start the current approach from open water. An early manual retry
    // must never propel Ren forward or reopen a resolved tow or current.
    retry() {
      if (this.phase !== 'sail' || !this.next) return false;
      const approach = this.next.at - 2.5;
      this.distance = approach <= this.distance ? Math.max(this.lastClear, approach) : this.lastClear;
      this.next.result = 'pending';
      this.x = 640;
      this.vx = this.steer = this.wind = this.trim = this.boost = this.hit = 0;
      this.speed = 1;
      this.holding = this.sheltered = this.inReach = false;
      this.line = this.rescued ? 1 : 0;
      this.retryAt = this.time;
      return true;
    }

    step(dt, cmd = {}) {
      if (this.done) return;
      this.time += dt;
      this.phaseTime += dt;
      if (this.rescued) this.rescueTime += dt;
      if (this.knocks) this.knockTime += dt;
      if (this.phase === 'sail') {
        this.sail(dt, cmd);
        return;
      }

      // Carry the last sail input onto the rail. A held line or sail must
      // be released before either of the two knocks can sound.
      const strike = cmd.jump && !this.holding;
      this.holding = !!cmd.jump;
      if (this.phase === 'knock' && strike) {
        this.knockTime = 0;
        if (++this.knocks === 2) {
          this.answered = true;
          this.phase = 'answer';
          this.phaseTime = 0;
        }
        this.onEvent('renKnock', this.x, this.y, this.knocks);
      } else if (this.phase === 'answer' && this.phaseTime >= 2 - epsilon) {
        this.done = true;
      }
    }

    sail(dt, cmd) {
      // Headlands shelter the crossing from one gust before the next.
      const d = this.distance;
      this.wind = (62 * Math.sin(d * .94) + 26 * Math.sin(d * 2.34)) * Math.min(1, d / 5);
      KazeHelm.step(this, dt, cmd);
      this.boost = Math.max(0, this.boost - dt);
      this.distance = Math.min(this.length, d + this.speed * dt);
      if (this.hit) {
        this.hit -= dt / .3;
        if (this.hit <= epsilon) this.retry();
        return;
      }
      if (this.next) this.cross(dt);
      if (this.distance === this.length) {
        this.phase = 'knock';
        this.phaseTime = this.vx = this.steer = this.wind = this.speed = 0;
        this.onEvent('renBell', this.x, this.y, 0);
      }
    }

    cross(dt) {
      const item = this.next;
      const inside = Math.abs(this.x - item.x) <= item.r;
      if (item.kind === 'boat') {
        // A brief slip off the line costs some progress. There is time
        // to get alongside again even after the bows have crossed.
        this.inReach = inside && this.ahead <= 1.6 && this.ahead >= -.65;
        if (this.inReach && this.holding) this.line += dt / .45;
        else this.line = Math.max(0, this.line - dt);
        if (this.line >= 1 - epsilon) {
          this.rescued = true;
          this.line = 1;
          this.rescueTime = 0;
          this.inReach = false;
          this.resolve('pass', 'renRescue');
        } else if (this.ahead < -.65) {
          this.line = 0;
          this.resolve('miss', 'renMiss');
        }
        return;
      }
      if (this.ahead > 0) return;
      if (item.kind === 'wind') {
        if (inside && this.fullSail) {
          this.boost = 1.2;
          this.resolve('pass', 'renWind');
        } else this.resolve('miss');
      } else if (item.kind === 'reef' ? inside && this.fullSail : this.sheltered) {
        this.resolve('pass', item.kind === 'reef' ? 'renReef' : 'renWave');
      } else {
        // Hold this hazard through the glancing blow. Only clearing it
        // can advance the course, even after repeated impacts.
        this.deaths++;
        this.hit = 1;
        this.boost = 0;
        this.vx = item.kind === 'reef' ? Math.sign(item.x - this.x) * 280 : -.35 * this.vx;
        item.result = 'hit';
        this.onEvent('renHit', this.x, this.y, 0);
      }
    }

    resolve(result, sound) {
      this.lastClear = this.distance;
      this.retryAt = -1;
      this.next.result = result;
      this.next = this.course.find(item => item.result === 'pending') || null;
      if (sound) this.onEvent(sound, this.x, this.y, 0);
    }
  }

  globalThis.KazeRen = KazeRen;
})();
