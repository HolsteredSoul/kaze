// Optional chapter challenges. Sites use the courier's centre, 32 px above
// the deck. No challenge changes a platform, the wind impulse or a crystal.
(() => {
  'use strict';

  // Dusk introduces an escort on the open stair, then the high forks.
  // In VI and VII an extra wind burst above a short gap reaches a fourth
  // crane. Its escort leads through a furnace or a double crystal crossing.
  const cranes = {
    1: [[945,290], [3380,160], [8558,157]],
    2: [[2073,225], [9655,122], [14758,207]],
    4: [[4826,250], [9189,258], [14940,180]],
    5: [[2070,205], [4859,225], [11120,245], [14820,177]],
    6: [[2708,273], [7181,193], [10320,335], [12791,224]],
    // Extend the short leap out of the Delta and Winter forks, or carry
    // a crane high from the crumbling pages before the Archive stacks.
    7: [[4110,248], [6860,305], [11080,258], [15855,226]],
    8: [[4640,119], [8960,287], [15325,280], [18385,323]],
    9: [[1320,285], [2904,197], [8187,285], [15196,159], [18570,295]]
  };

  // Single cuts give way to rising lines timed to the crystal refills.
  // Leave all three mandatory rings clear on Starfall's long crossings.
  const gates = {
    1: [[2195,294], [3180,166], [5022,327], [8535,181], [10014,335], [10294,300]],
    2: [[2650,342], [6033,333], [6290,298], [6560,263], [9350,204], [14759,211], [16236,304]],
    3: [[764,344], [5475,297], [8705,361], [11648,334],
        [15435,213], [15685,178], [15935,143], [16185,108]],
    4: [[1656,286], [7926,207], [9180,264], [10823,359], [11080,324], [14915,207],
        [16900,337], [17150,302]],
    5: [[4845,232], [5477,280], [7060,225], [12721,268], [14791,202], [15355,150],
        [18816,314], [19066,279]],
    6: [[770,343], [2680,279], [4429,326], [4684,291], [5730,231], [7171,221],
        [15410,376], [15660,341], [15910,307], [16160,271], [19672,277]],
    // A cut over a short gap is optional even on a full seal run.
    // Keep the gates off the reeds and the linked crystals.
    7: [[8910,201], [10208,186], [12890,299], [13612,274], [15649,219], [17186,339]],
    8: [[1064,343], [2380,325], [7267,207], [9536,331], [9862,296],
        [12896,156], [14257,280], [16290,246], [18026,367], [18354,332]],
    9: [[1427,280], [2900,207], [4707,296], [5864,364], [6192,329], [9663,210],
        [11898,317], [13026,273], [16230,269], [17905,378], [18214,343], [18541,308]]
  };

  function create({stage, level}, effects) {
    const route = effects?.route;
    if (!gates[stage] || (route !== 'beacon' && route !== 'gale')) return null;
    const strength = effects.strength === 3 || effects.strength === 2 ? effects.strength : 1;
    let sites;
    if (route === 'gale') {
      sites = gates[stage].map(([x, y]) => ({x, y}));
    } else if (stage === 3) {
      // Leap above the crest to reach the crane. Its lantern is beyond
      // the barrier, leaving the binding fight and low counter intact.
      sites = level.arenas.map(a => ({x: a.x + 561, y: a.y - 191, homeX: a.x + 940, homeY: a.y}));
    } else {
      sites = cranes[stage].map(([x, y]) => {
        const home = level.checkpoints.find(c => c.x > x);
        return {x, y, homeX: home.x, homeY: home.y};
      });
    }
    for (const site of sites) {
      site.done = false;
      site.at = -10;
    }
    return {route, strength, sites, total: sites.length, count: 0,
      tolerance: stage < 3 ? 32 : stage < 5 ? 26 : 20, carry: null, wards: 0, until: 0};
  }

  function reset({path}) {
    // A retry returns an undelivered crane to its perch. Completed sites
    // and stored lights survive. A gust lasts only for this attempt.
    path.carry = null;
    path.until = 0;
  }

  function step(g, oldX, oldY, wasDashing) {
    const {path, player: p, time} = g;
    if (path.route === 'gale') {
      // Use the motion during this tick, including the last tick of a dash.
      if (!wasDashing || p.x <= oldX) return;
      for (const site of path.sites) {
        if (site.done || site.x < oldX || site.x > p.x ||
            Math.abs(site.y - (oldY - 32)) > path.tolerance) continue;
        site.done = true;
        site.at = time;
        path.until = time + 3 + path.strength;
        g.onEvent('gale', site.x, site.y, ++path.count);
        return;
      }
    } else if (path.carry) {
      const site = path.carry;
      if (p.x < site.homeX - 15 || p.y > site.homeY + 9) return;
      site.done = true;
      site.at = time;
      path.carry = null;
      path.wards = Math.min(3, path.wards + path.strength);
      g.onEvent('rescue', site.homeX, site.homeY, ++path.count);
    } else {
      for (const site of path.sites) {
        if (site.done || Math.abs(site.x - p.x) > 44 || Math.abs(site.y - (p.y - 32)) > 48) continue;
        path.carry = site;
        g.onEvent('escort', site.x, site.y, path.count);
        return;
      }
    }
  }

  globalThis.KazeRouteFX = {create, reset, step};
})();
