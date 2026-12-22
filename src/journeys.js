// Chapter records and unlocks survive a new journey. Continue follows the
// current journey's clears, including any chapters taken out of order.
(() => {
  'use strict';
  const count = KazePaths.chapters.length, all = (1 << count) - 1;
  const validStage = i => Number.isInteger(i) && i >= 0 && i < count;
  const validCount = n => Number.isSafeInteger(n) && n >= 0;
  const bits = mask => (mask & 1) + ((mask >> 1) & 1) + ((mask >> 2) & 1);
  // I is unchanged. Keep earlier times for reference, but never race
  // a fresh course against a time or ghost from its previous layout.
  const current = (r, i) => i === 0 || r?.course === 2;

  function record(r, streak = r?.streak) {
    if (!Number.isFinite(r?.time) || r.time <= 0 || !validCount(r.motes) ||
        !validCount(r.seals) || r.seals > 3) return null;
    const best = {time: r.time, motes: r.motes, seals: r.seals};
    if (validCount(r.sealMask) && r.sealMask <= 7 && bits(r.sealMask) <= r.seals)
      best.sealMask = r.sealMask;
    if (r.course === 2) best.course = 2;
    if (Number.isFinite(r.legacyTime) && r.legacyTime > 0) best.legacyTime = r.legacyTime;
    if (validCount(streak) && streak <= r.motes) best.streak = streak;
    return best;
  }

  function advance(bests, unlocked) {
    while (unlocked < count - 1 && bests[unlocked]) unlocked++;
    return unlocked;
  }

  function load(raw) {
    const prefs = {unlocked: 0, bests: Array(count).fill(null), mute: false, clock: false,
      slow: false, ghost: true, clears: 0, paths: KazePaths.normalize(null), wind: [], windClears: 0, dojo: []};
    if (!Array.isArray(raw?.bests) || ![3, 4, 7, count].includes(raw.bests.length)) return prefs;
    if (['beacon','gale'].includes(raw.windPath)) prefs.windPath = raw.windPath;
    for (const k of ['mute', 'clock', 'slow', 'ghost']) {
      if (typeof raw[k] === 'boolean') prefs[k] = raw[k];
    }
    // The sequel has its own linear unlocks. Keep only a contiguous run
    // of valid records, independent of the active Lost Fleet journey.
    if (Array.isArray(raw.wind)) for (const r of raw.wind.slice(0, 3)) {
      const best = record(r);
      if (!best) break;
      prefs.wind.push(best);
    }
    // Before the unified map, Wind records also tracked the active expedition.
    // An explicit zero means New Journey, even with a full set of old records.
    const sailed = (1 << prefs.wind.length) - 1;
    prefs.windClears = validCount(raw.windClears) && raw.windClears <= 7 ? raw.windClears & sailed : sailed;
    // Only a run of completed lessons, then wins, can unlock the next
    // bout. Never trust a stored rank, technique list or in-progress fight.
    if (Array.isArray(raw.dojo)) for (const r of raw.dojo.slice(0, 6)) {
      if (!Number.isFinite(r?.time) || r.time <= 0) break;
      const honors = prefs.dojo.length >= 3 && validCount(r.honors) && r.honors <= 3 ? r.honors : 0;
      prefs.dojo.push({time:r.time, honors});
    }
    let recorded = 0;
    raw.bests.forEach((r, i) => {
      prefs.bests[i] = record(r);
      if (prefs.bests[i]) recorded |= 1 << i;
    });
    const unlocked = validStage(raw.unlocked) && raw.unlocked < raw.bests.length ? raw.unlocked : 0;
    prefs.unlocked = advance(prefs.bests, unlocked);
    // Legacy clears count toward Continue but never invent choices or
    // unanswered prompts. A replay can still earn the missed choice.
    prefs.clears = validCount(raw.clears) && raw.clears <= all ? raw.clears & recorded : recorded;
    if (prefs.clears) {
      // A damaged save can retain a voyage flag after losing the matching
      // Bellwater record. Only surviving clears can unlock story events.
      const paths = KazePaths.normalize(raw.paths);
      paths.marks = paths.marks.map((mark, i) => prefs.clears & (1 << i) ? mark : 0);
      prefs.paths = KazePaths.normalize(paths);
    }
    return prefs;
  }

  function next(prefs) {
    for (let i = 0; i < count; i++) if (!(prefs.clears & (1 << i))) return i;
    return null;
  }

  function nextWind(prefs) {
    for (let i = 0; i < 3; i++) if (!(prefs.windClears & (1 << i))) return i;
    return null;
  }

  // Pending voyages and choices take precedence in the menu. Honor an
  // expedition already in progress, then visit any gaps in chapter order.
  function resume(prefs) {
    const fleet = next(prefs), wind = nextWind(prefs);
    if (wind !== null && (prefs.windClears || fleet === null)) return count + wind;
    return fleet;
  }

  // Jump ahead can start IV, V and VIII, but just looking at shortcuts
  // should never confer access on the campaign map or in the film archive.
  function available(prefs, i) {
    if (validStage(i)) return i <= prefs.unlocked || !!prefs.bests[i] || !!prefs.bests[i - 1];
    return Number.isInteger(i) && i >= count && i < count + 3 &&
      (prefs.wind.length > 0 || !!prefs.bests[count - 1]) && i - count <= prefs.wind.length;
  }

  function locked(prefs, i) {
    return !validStage(i) || (i !== 3 && i !== 4 && !available(prefs, i));
  }

  function improve(old, run) {
    // A count-only save has no trustworthy identities. Keep it as a
    // floor until the union of known seals overtakes it.
    const mask = (old?.sealMask || 0) | (run.sealMask || 0);
    const changed = old && run.course === 2 && old.course !== 2;
    const legacyTime = changed ? old.time : old?.legacyTime;
    return {
      ...(run.course || old?.course ? {course:2} : {}),
      ...(legacyTime ? {legacyTime} : {}),
      ...(mask ? {sealMask:mask} : {}),
      seals: Math.max(bits(mask), run.seals, old?.seals || 0),
      motes: Math.max(run.motes, old?.motes || 0),
      time: changed ? run.time : Math.min(run.time, old?.time || Infinity),
      streak: Math.max(run.streak || 0, old?.streak || 0)
    };
  }

  function finishWind(prefs, i, stats) {
    const run = record(stats, stats?.bestStreak);
    if (!validCount(i) || i >= 3 || i > prefs.wind.length || !run) return prefs;
    const wind = prefs.wind.slice();
    wind[i] = improve(wind[i], run);
    return {...prefs, wind, windClears: prefs.windClears | (1 << i)};
  }

  // A duel win earns the first mark. Two independent honors reward
  // fighting cleanly and demonstrating all three techniques in one bout.
  function finishDojo(prefs, bout) {
    const {index:i, clock:time} = bout;
    if (!bout.won || !Number.isFinite(bout.end) || bout.end <= 0 ||
        !validCount(i) || i >= 6 || i > prefs.dojo.length ||
        !Number.isFinite(time) || time <= 0) return prefs;
    const dojo = prefs.dojo.slice(), old = dojo[i];
    let honors = old?.honors || 0;
    if (i >= 3) {
      if (bout.hitsTaken === 0) honors |= 1;
      if (bout.twins > 0 && bout.guards > 0 && bout.splits > 0) honors |= 2;
    }
    dojo[i] = {time:Math.min(old?.time ?? Infinity, time), honors};
    return {...prefs, dojo};
  }

  function finish(prefs, i, stats) {
    const run = record(stats, stats?.bestStreak);
    if (locked(prefs, i) || !run) return prefs;
    const bests = prefs.bests.slice();
    bests[i] = improve(bests[i], run);
    return {...prefs, bests, unlocked: advance(bests, prefs.unlocked),
      clears: prefs.clears | (1 << i), paths: KazePaths.finish(prefs.paths, i, stats)};
  }

  function choose(prefs, i, id) {
    return {...prefs, paths: KazePaths.choose(prefs.paths, i, id)};
  }

  function reset(prefs) {
    const fresh = {...prefs, clears: 0, windClears: 0, paths: KazePaths.normalize(null)};
    delete fresh.windPath;
    return fresh;
  }

  globalThis.KazeJourneys = {load, next, nextWind, resume, available, locked, current, finish, finishWind, finishDojo, choose, reset};
})();
