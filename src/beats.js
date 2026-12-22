// A single line over the course. No independent clock or cue state to reset
// on a retry, a controller change or a return from the pause menu.
(() => {
  'use strict';

  function result(stage, world) {
    const {sash, aid, helped, signal} = world;
    if (stage === 3) {
      if (aid === 'gale') {
        if (!helped) return 'The dragon flew by the sound of bells.';
        return sash === 'beacon' ? 'The smoke cleared. The dragon saw the sea.'
          : 'The shutters flew open. The dragon blinked in the light.';
      }
      if (!helped) return 'The rooftop stairs were still lost in smoke.';
      return sash === 'gale' ? 'A red pennant led the last family down.'
        : 'One by one, the families followed the lamps down.';
    }
    if (stage === 4) return signal ? 'As the bells rang, a blue pennant rose out of the fog.'
      : 'Fog closed over the bells at the crossing.';
    if (stage === 5) return 'Kaze cupped the live coal in her glove. Ren’s letter stirred.';
    return '';
  }

  function ending({signal, answered, rescued}) {
    let echo = signal ? 'Kaze’s bell still swung above the water.' : '';
    if (answered) echo = signal ? 'Kaze’s bell came back as two knocks.'
      : 'Kaze could still feel Ren’s two knocks.';
    return rescued ? (echo ? echo + ' ' : '') + 'The little boat kept pace with Ren.' : echo;
  }

  function wake(g, c) {
    if (g.boss.arena || g.boss.hint) return;
    const x = g.player.x, dragon = c.aid === 'gale';
    // A runner can be close to the takeoff when the first binding breaks.
    // Preview the fork before the fight, then leave combat to the ward cues.
    if (!g.seals) {
      if (x > g.level.walls[0].x + 20 && x < g.level.arenas[0].x)
        return [dragon ? 'Clear the smoke' : 'Guide the families', 'Jump early past the lock'];
      return;
    }
    if (c.helped) {
      if (g.time - c.at < 1.7) return ['', dragon ? 'The dragon can see' : 'The families are safe'];
      return;
    }
    // The upper walk folds up on a retry even if earlier steps stayed lit.
    const target = c.targets[c.engaged ? c.progress : 0];
    if (!target || x > target.x + 85) return;
    if (!c.engaged) {
      switch (c.route) {
        case 'stairs': return ['Jump early', 'Land on the lamp steps'];
        case 'pennant': return ['Jump early', 'Reach the red pennant'];
        case 'smoke': return ['Jump early', 'Reach the smoking wick'];
        case 'shutters': return ['Jump early', 'Dash through the high gates'];
      }
    }
    switch (target.kind) {
      case 'wick': return ['', 'Light each step for the families'];
      case 'bell': return ['Dash', 'Ring the bells for the families'];
      case 'vent': return ['Dash twice', 'Through both smoke vents'];
      case 'gate': return ['Dash', 'Open the shutters'];
    }
  }

  function bellwater(g, c) {
    if (c.signal) {
      if (g.time - c.at < 2.1) return ['', 'The bells carry out to sea'];
      return;
    }
    const x = g.player.x, first = c.targets[0].deck;
    if (c.progress === 1 && x >= first.x && x < c.targets[1].deck.x + c.targets[1].deck.w)
      return ['One bell', 'Land by the next blue ribbons'];
    // Clear the lift before asking the player to walk off the pier.
    if (x < 2700 || x > first.x + first.w || (c.progress && x >= first.x)) return;
    if (c.route === 'mist') return ['Dragon’s mist', 'Jump and dash high'];
    if (c.route === 'ferry') return ['Family boats', 'Run straight off the pier'];
    return ['Bell buoys', 'Run off, then jump across'];
  }

  function helm(g, {action = 'Space', pad}) {
    if (g.phase === 'knock') {
      // Let the call and the first impact breathe. No timing demand.
      if (g.phaseTime < .85 || (g.knocks && g.knockTime < .95)) return;
      if (g.holding) return ['Release ' + action, g.knocks ? 'Then tap once more' : 'Then tap twice'];
      return g.knocks ? ['Tap ' + action, 'Once more'] : ['Tap ' + action + ' twice', 'Answer the bell'];
    }
    if (g.phase !== 'sail') return;
    const item = g.next;
    if (!item) return;
    const retry = g.hit || (g.retryAt >= 0 && g.time - g.retryAt < 1.25);
    if (retry) {
      if (item.kind === 'squall') return ['Wave retry', 'Hold ' + action + ' through the wave'];
      if (item.kind === 'reef') return ['Reef retry', 'Release ' + action + ' and steer between lamps'];
      return ['Retry', item.kind === 'boat' ? 'Steer into the ring by the boat' : 'Ride the bright current'];
    }
    if (g.rescued && g.rescueTime < 1.5) return ['', 'The line holds'];
    if (g.time < 2.5 && !g.holding) return [pad ? 'Stick' : '←  →', 'Steer Ren’s ship between the rocks'];
    if (item.kind === 'reef' && (g.holding || !g.fullSail))
      return ['Release ' + action, 'Full sail between the gold lamps'];
    if (g.ahead > 3.8) return;
    switch (item.kind) {
      case 'reef':
        if (Math.abs(g.x - item.x) > item.r)
          return [g.x < item.x ? 'Right →' : '← Left', 'Steer between the gold lamps'];
        return ['On course', 'Stay between the gold lamps'];
      case 'boat':
        if (g.ahead > 2.25 || Math.abs(g.x - item.x) > item.r)
          return [g.world.signal ? 'Kaze’s bells' : 'Lost boat', 'Steer into the ring by the boat'];
        return ['Hold ' + action, 'Take the boat in tow'];
      case 'wind':
        // Once the player has caught a current, let the sea show the way.
        if (g.ahead > (g.holding ? 1.8 : 2.65)) return;
        if (!g.holding && g.course.some(o => o.kind === 'wind' && o.result === 'pass')) return;
        return [g.holding ? 'Release ' + action : 'Full sail',
          g.echo === 'beacon' ? 'Follow Kaze’s light' : g.echo === 'gale' ? 'Ride Kaze’s wind' : 'Ride the bright current'];
      case 'squall':
        if (g.ahead < 2.8) return ['Hold ' + action, action === 'Sail' ? 'Brace for the wave' : 'Lower the sail for the wave'];
    }
  }

  function hud(ctx, g, controls = {}) {
    if (g.done || g.dead) return;
    const ren = g.ren || typeof g.stage !== 'number';
    const c = g.crossing;
    const cue = ren ? helm(g, controls) : !c ? null
      : g.stage === 3 ? wake(g, c) : g.stage === 4 ? bellwater(g, c) : null;
    if (!cue) return;
    const [label, line] = cue;
    ctx.save();
    // IV's high arcs run through the sky strip. Use the gap above the
    // tutorial instead. V's skiffs need that lower space for their bells.
    if (g.stage === 3) ctx.translate(640, 570);
    else ctx.translate(ren ? 640 : 730, 125);
    ctx.font = 'bold ' + (ren ? 26 : 23) + 'px "Trebuchet MS", Arial, sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    const head = label ? ctx.measureText(label).width + 23 : 0;
    const body = Math.min((ren ? 590 : 456) - head, ctx.measureText(line).width);
    const left = -(head + body) / 2, w = 24 - left;
    ctx.fillStyle = '#101724e8';
    ctx.beginPath();
    ctx.moveTo(-w, -19);
    ctx.lineTo(w - 5, -23);
    ctx.lineTo(w - 9, -17);
    ctx.lineTo(w + 4, -17);
    ctx.lineTo(w - 3, 20);
    ctx.lineTo(-w + 6, 23);
    ctx.lineTo(-w + 11, 17);
    ctx.lineTo(-w - 4, 17);
    ctx.closePath();
    ctx.fill();
    if (label) {
      ctx.fillStyle = '#ffdb88';
      ctx.fillText(label, left, 1);
      ctx.fillRect(left + head - 12, -9, 1.5, 18);
    }
    ctx.fillStyle = '#fff6e1';
    ctx.fillText(line, left + head, 1, body);
    ctx.restore();
    return true;
  }

  globalThis.KazeBeats = {hud, result, ending};
})();
