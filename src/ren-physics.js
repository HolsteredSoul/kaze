// Ren's helm. Lateral movement is in pixels, headway in course units.
(() => {
  'use strict';

  function step(g, dt, cmd) {
    g.holding = !!cmd.jump;
    g.trim = Math.max(0, Math.min(1, g.trim + (g.holding ? dt : -dt) / 0.28));
    g.sheltered = g.trim >= 0.75;

    // The rudder turns first, then the hull follows. At full sail releasing
    // the helm leaves about 0.12 s of glide. Reefing halves that distance.
    const move = Math.max(-1, Math.min(1, cmd.move || 0));
    const sail = 1 - g.trim;
    g.steer += (move - g.steer) * dt / (0.025 + 0.015 * sail);
    const drift = g.wind * (0.15 + 0.85 * sail);
    const target = g.steer * (400 + 60 * sail) + drift;
    g.vx += (target - g.vx) * dt / (0.052 + 0.044 * sail);
    g.x += g.vx * dt;
    if (g.x <= 180 || g.x >= 1100) {
      g.x = Math.max(180, Math.min(1100, g.x));
      g.vx = 0;
    }

    // Only forward speed drops on impact so Ren can still steer clear.
    const boost = 0.48 * sail * Math.min(1, g.boost / 0.4);
    g.speed = (1 - 0.28 * g.trim + boost) * (1 - 0.88 * g.hit / 1.2);
  }

  globalThis.KazeHelm = {step};
})();
