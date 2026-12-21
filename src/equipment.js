// Courier rewards use the sum of the chapter records. The HUD only reads the run.
(() => {
  'use strict';

  const compassAt = 3, lookoutAt = 6;
  const rewards = [
    [compassAt, 'Seal compass', 'Points to seals', 'Wind courier'],
    [lookoutAt, 'Lookout', 'Warns of hazards', 'Sky courier'],
    [12, 'Sun paper', 'Gilds the cranes', 'Sun courier'],
    [21, 'Master courier', 'Highest rank', 'Master courier']
  ];

  function rank(total) {
    for (let i = rewards.length - 1; i >= 0; i--) {
      if (total >= rewards[i][0]) return rewards[i][3];
    }
    return 'Apprentice courier';
  }

  function summary(total) {
    return '<ol class="equipment" aria-label="Courier rewards">' +
      rewards.map(([cost, name, effect]) => {
        const earned = total >= cost;
        return '<li' + (earned ? ' class="earned"' : '') +
          ' aria-label="' + name + ', ' + (earned ? 'earned at ' : 'requires ') + cost + ' seals. ' + effect + '">' +
          '<span><svg aria-hidden="true"><use href="#i-' + (earned ? 'seal' : 'lock') + '"/></svg>' + cost +
          ' seals</span><b>' + name + '</b><small>' + effect + '</small></li>';
      }).join('') + '</ol>';
  }

  const bearings = Array.from('→↘↓↙←↖↑↗', arrow => arrow + '  Wind seal');
  function compass({player: p, level}) {
    let nearest = 800 * 800, target;
    for (const c of level.pickups) {
      if (c.kind !== 'seal' || !c.active) continue;
      const dx = c.x - p.x, dy = c.y - (p.y - 32);
      const distance = dx * dx + dy * dy;
      if (distance < nearest) {
        nearest = distance;
        target = c;
      }
    }
    if (!target) return '';
    const angle = Math.atan2(target.y - (p.y - 32), target.x - p.x);
    return bearings[Math.round(angle * 4 / Math.PI) & 7];
  }

  // Distance to the approaching edge. Negative while crossing, then out of sight.
  function ahead(p, x, w) {
    const d = p.facing === -1 ? p.x - (x + w) : x - p.x;
    return d < -w ? Infinity : d;
  }

  function lookout({player: p, level, standing}) {
    let nearest = 400, warning = ''; // One second at full running speed.
    for (const s of level.spikes) {
      const d = ahead(p, s.x, s.w);
      if (d < nearest) {
        nearest = d;
        warning = 'Spikes';
      }
    }
    // Vents use center coordinates. A cool vent can flare before arrival.
    if (level.vents) for (const v of level.vents) {
      const d = ahead(p, v.x - v.w / 2, v.w);
      if (d < nearest) {
        nearest = d;
        warning = 'Fire vent';
      }
    }
    for (const s of level.platforms) {
      if (!s.active || (s.kind !== 'falling' && s.kind !== 'roof')) continue;
      const d = ahead(p, s.x, s.w);
      if (d >= nearest) continue;
      // Restore the seal bearing after jumping off a tile or passing underneath.
      if (d <= 0 && standing !== s && (s.shake || p.y > s.y + 9)) continue;
      nearest = d;
      warning = s.kind === 'roof' ? 'Fragile roof' : 'Fragile tiles';
    }
    return warning;
  }

  function update(game, total, el) {
    let cue = '', warning = '';
    if (total >= compassAt && game && !game.dead && !game.done) {
      if (total >= lookoutAt) warning = lookout(game);
      cue = warning || compass(game);
    }
    if (el.hidden !== !cue) el.hidden = !cue;
    if (el.textContent === cue) return;
    el.textContent = cue;
    el.classList.toggle('warning', !!warning);
  }

  globalThis.KazeEquipment = {rank, summary, update};
})();
