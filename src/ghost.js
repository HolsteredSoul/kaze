// A race against the player's fastest real-time run. Only the pose is replayed,
// so toggling pace in either run cannot change the recorded path.
(() => {
  'use strict';
  const HZ = 20, LIMIT = 300;
  const countAt = t => 1 + Math.floor(t * HZ + 1e-7);

  // Two 16-bit words per sample, including independent ground and dash
  // flags. A dash always has full animation speed, so its unused stationary
  // ground combination can represent a wall run. Y = 1023 marks a retry.
  const VERSION = 3, LEFT = 32768, HIDE = 1023, GROUND = 1024, DASH = 2048;
  const WALL = GROUND | DASH, READY = 4096, SLASH = 8192, SPEED = 3 << 14;

  // Takeoff to rejoin on the palace roofs and Bellwater, then the first
  // tall vent on Furnace Peak. Other stretches share the same geometry.
  const branches = {3: [3370, 5160], 4: [3050, 4380], 5: [2160, 2500]};

  function load(key, best, stage, route) {
    if (!(best > 0 && best <= LIMIT + 1e-7)) return null;
    const maxX = stage >= 4 && stage <= 9 ? 32000 : 20000;
    try {
      const raw = localStorage.getItem(key);
      if (!raw || raw.length > 32100) return null;
      const {v, time, path, route: recorded} = JSON.parse(raw);
      if (v !== (stage === 0 ? VERSION : VERSION + 1) || time !== best || typeof path !== 'string') return null;
      const binary = atob(path);
      if (binary.length !== countAt(time) * 4) return null;
      const frames = new Uint16Array(Uint8Array.from(binary, ch => ch.charCodeAt(0)).buffer);
      // Older v3 records have no route. Mask only the uncertain poses in
      // this playback, keeping the original record for future journeys.
      const hide = route && route === recorded ? null : branches[stage];
      for (let i = 0; i < frames.length; i += 2) {
        const x = frames[i] & 32767, y = frames[i + 1] & 1023;
        if (x > maxX || (y > 820 && y !== HIDE)) return null;
        if (hide && x >= hide[0] && x <= hide[1]) frames[i + 1] = HIDE;
      }
      return frames;
    } catch {
      return null;
    }
  }

  // Fit the blade animation to its recorded duration, including slower pace.
  function slashProgress(frames, at, k) {
    let start = k, end = k;
    while (start > 0 && (frames[start - 1] & SLASH)) start -= 2;
    while (end + 2 < frames.length && (frames[end + 3] & SLASH)) end += 2;
    return (at * 2 - start + 1) / (end - start + 2);
  }

  // Tint the assembled figure as one small sprite so overlapping limbs stay
  // translucent together. Share the layer between chapters.
  let layer, glow;
  function drawFox(c, pose, opacity, labelY) {
    if (!layer) {
      const image = document.createElement('canvas');
      image.width = 216;
      image.height = 106;
      layer = image.getContext('2d');
      layer.translate(108, 84);
      glow = layer.createRadialGradient(0, -32, 0, 0, -32, 53);
      glow.addColorStop(0, '#b9ffff');
      glow.addColorStop(.5, '#48f8ff90');
      glow.addColorStop(1, '#3beaff00');
    }
    layer.clearRect(-108, -84, 216, 106);
    KazeHero.draw(layer, pose);
    layer.save();
    layer.globalCompositeOperation = 'source-atop';
    layer.fillStyle = '#00cfe57a';
    layer.fillRect(-108, -84, 216, 106);
    layer.globalCompositeOperation = 'destination-over';
    layer.fillStyle = glow;
    layer.fillRect(-54, -84, 108, 106);
    layer.restore();
    c.globalAlpha = .58 * opacity;
    c.drawImage(layer.canvas, -108, -84);
    c.globalAlpha = .88 * opacity;
    c.fillStyle = '#0f303d';
    c.fillRect(-19, labelY - 8, 38, 16);
    c.fillStyle = '#acffff';
    c.font = 'bold 10px Arial, sans-serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText('BEST', 0, labelY);
  }

  class KazeGhost {
    constructor(stage, previousBest, route) {
      this.key = 'kaze.ghost.' + stage;
      this.version = stage === 0 ? VERSION : VERSION + 1;
      this.best = previousBest;
      this.route = route;
      this.replay = load(this.key, previousBest, stage, route);
      this.track = new Uint16Array(countAt(LIMIT) * 2);
      this.count = this.time = 0;
      this.pose = {};
    }

    get available() { return !!this.replay; }

    tick(p, clock, dead, slashing) {
      this.dead = dead;
      this.time = clock;
      if (clock > LIMIT + 1e-7) return;
      const count = countAt(clock);
      if (count <= this.count) return;
      const x = Math.round(p.x) | (p.facing < 0 ? LEFT : 0);
      const speed = p.dashing ? 3 : Math.round(Math.min(400, Math.abs(p.vx)) * 3 / 400);
      const motion = p.wall ? WALL : (p.grounded ? GROUND : 0) | (p.dashing ? DASH : 0) | (speed << 14);
      const y = dead ? HIDE : Math.round(p.y) | motion | (p.canDash ? READY : 0) | (slashing ? SLASH : 0);
      while (this.count < count) {
        this.track[this.count * 2] = x;
        this.track[this.count * 2 + 1] = y;
        this.count++;
      }
    }

    save() {
      if (!this.count || this.time > LIMIT + 1e-7 || (this.best && this.time >= this.best)) return false;
      try {
        const bytes = new Uint8Array(this.track.buffer, 0, this.count * 4);
        const path = btoa(String.fromCharCode(...bytes));
        localStorage.setItem(this.key, JSON.stringify({v: this.version, time: this.time, path, route: this.route}));
        this.replay = this.track.subarray(0, this.count * 2);
        this.best = this.time;
        return true;
      } catch {
        return false; // A full or blocked store must never interrupt a finish.
      }
    }

    draw(c, clock, player) {
      const frames = this.replay;
      if (!frames || this.dead || clock < 0 || clock >= this.best) return;
      const at = clock * HZ, i = Math.floor(at) * 2, j = Math.min(i + 2, frames.length - 2);
      const x0 = frames[i] & 32767, y0 = frames[i + 1] & 1023;
      const dx = (frames[j] & 32767) - x0, dy = (frames[j + 1] & 1023) - y0;
      // Never interpolate across a death or a manual retry.
      if (y0 === HIDE || y0 + dy === HIDE || Math.abs(dx) > 78 || Math.abs(dy) > 72) return;
      const fraction = at - i / 2, x = x0 + dx * fraction, y = y0 + dy * fraction;
      if (Math.abs(x - player.x) > 1360) return;
      const distance = Math.hypot(x - player.x, (y - player.y) * .65);
      if (distance < 56) return;

      const k = fraction < .5 ? i : j, flags = frames[k + 1], pose = this.pose;
      pose.facing = frames[k] & LEFT ? -1 : 1;
      pose.time = clock;
      pose.vx = (flags >> 14) * 400 / 3 * pose.facing;
      pose.vy = dy * HZ;
      pose.stride = pose.facing > 0 ? x : 108 - x % 108;
      pose.wall = (flags & (WALL | SPEED)) === WALL;
      pose.grounded = !pose.wall && !!(flags & GROUND);
      pose.dash = !pose.wall && !!(flags & DASH);
      pose.slash = flags & SLASH ? slashProgress(frames, at, k) : null;
      pose.ready = !!(flags & READY);
      c.save();
      c.translate(x, y);
      drawFox(c, pose, c.globalAlpha * Math.min(1, (distance - 56) / 40), y < 140 ? 18 : -79);
      c.restore();
    }
  }

  globalThis.KazeGhost = KazeGhost;
})();
