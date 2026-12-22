// The Lost Fleet. Append chapters in story order to preserve the positions
// of existing saves. The Atlas reads this same list and walks the live choices.
(() => {
  'use strict';

  const fleet = [
    {name:'Jade Ascent', numeral:'I', art:'day', sceneArt:'title', decision:{
      title:'Ren’s red sash', beacon:'Cut wicks for the lamps', gale:'Fly the sash as a pennant',
      prompt({flock}) {
        return 'After their mother Aya died at sea, Kaze took her courier’s round. Before Ren sailed, he tied his red sash to Kaze’s wrist. ' +
          (flock ? 'Her flock circled the dark road.' : 'The cliff road lay in darkness.');
      }
    }},
    {name:'Ember Citadel', numeral:'II', art:'dusk', sceneArt:'fleet'},
    {name:'Moonlit Summit', numeral:'III', art:'moon', sceneArt:'moon', decision:{
      title:'Smoke over the roofs', beacon:'Light the way down', gale:'Clear the dragon’s eyes',
      prompt({route, rescue, gate}) {
        let lead = 'A dragon strained against its chains.';
        if (route === 'beacon') lead = rescue ?
          'A crane Kaze had rescued led her to a dragon in chains.' : 'The lamps revealed a dragon in chains.';
        if (route === 'gale') lead = gate ?
          'Wind from a gate she’d cut pulled the sash toward a dragon in chains.' : 'Ren’s pennant led Kaze to a dragon in chains.';
        return lead + ' Smoke stung its eyes. Families crowded the rooftops, unable to see the stairs.';
      }
    }},
    {name:'Dragon’s Wake', numeral:'IV', art:'storm', sceneArt:'storm'},
    {name:'The Bellwater', numeral:'V', art:'tide', sceneArt:'tide', decision:{
      title:'Fog on the Bellwater', beacon:'Light the shoals', gale:'Open a lane of wind',
      prompt({route, rescue, gate, world}) {
        const {helped, signal, answered, rescued} = world;
        let lead = helped ? 'The last family reached the stairs.' : 'The tide turned.';
        if (route === 'beacon') {
          if (helped) lead = rescue ?
            'A rescued crane hopped between the families’ skiffs.' : 'The families drew their skiffs together.';
          else lead = rescue ? 'A rescued crane circled the empty pier.' : 'The rooftops faded from sight.';
        } else if (route === 'gale') {
          if (helped) lead = gate ?
            'Wind from Kaze’s gate lifted the mist under the dragon’s wings.' : 'The dragon parted the mist with a beat of its wings.';
          else lead = gate ? 'Kaze felt a gust from the gate she’d cut.' : 'The dragon slipped from view.';
        }
        if (signal) lead += ' Two bells rang across the water.';
        if (answered) lead += ' Ren knocked twice.';
        if (rescued) lead += ' A lost boat rode in his wake.';
        return lead + ' The gates froze. How would Kaze guide the fleet back?';
      }
    }},
    {name:'Furnace Peak', numeral:'VI', art:'forge', sceneArt:'forge'},
    {name:'Starfall', numeral:'VII', art:'stars', sceneArt:'stars'}
  ];

  const endings = {
    bbb:['A hundred wicks', 'Ren stared at the hundred lamps. “My sash wasn’t that long.” The families on the pier held up their ragged sleeves.'],
    bbg:['A wave of light', 'The families swung their lamps in a wave down the pier. Kaze sent the wind after it, then jumped. Ren caught her.'],
    bgb:['The last wick', 'The dragon lit the last strip of red silk. Ren cupped his hands around Kaze’s to shelter the flame.'],
    bgg:['A gentle breath', 'After the gale, Kaze raised a wick. The dragon blew just hard enough to bend the flame. Ren’s ship kissed the pier.'],
    gbb:['The highest light', 'The families hoisted a lantern on Ren’s old sash. “I saw the red first,” he told Kaze. “Then I saw you.”'],
    gbg:['A harbor full of flags', 'The families copied Kaze’s pennant with their scarves. Ren rode the gust all the way in. “Your fleet, Captain.”'],
    ggb:['Still water', 'Kaze lowered the pennant. The dragon folded its wings, stilling the air. Ren steered by the light she held for him.'],
    ggg:['The next lesson', 'A flick of red silk, a beat of the dragon’s wings, and Ren was home. He handed Kaze the tiller. “Your turn to teach me.”']
  };

  // At the roofs Kaze decides whom to help. Only finishing that crossing
  // brings an ally to the pier. Keep the title when a replay earns help.
  const unassisted = {
    bbb:'Kaze used the last thread of red silk in the smallest lamp. “That one,” Ren said. “That’s the one I saw.”',
    bbg:'The wind took a spark from Kaze’s wick. One by one the deck lamps answered, all the way to Ren.',
    bgb:'Kaze cupped the last wick against the wind. A second pair of hands closed around hers. “Let me,” said Ren.',
    bgg:'Ren held his breath as the wick bent almost flat. Kaze eased the wind. The little flame stood up again.',
    gbb:'Kaze tied her lantern to Ren’s sash and raised it above the pier. A light climbed his mast to meet it.',
    gbg:'Kaze waved the red sash. A sleeve went up on Ren’s deck, then a scarf, then a whole line of flags.',
    ggb:'Kaze lowered her pennant until its tip touched the water. A lantern on Ren’s bow doubled in the stillness.',
    ggg:'One tug on the red sash and the sail filled. Ren offered Kaze the tiller. “Show me how you did that.”'
  };

  const shortcuts = {
    beacon:['Leave a light', 'Ren reached to put out the lamp. Kaze stayed his hand. “Someone else might be looking for home.”'],
    gale:['A fair wind', 'Kaze turned the wind toward the harbor. The very last boat slid into place beside Ren’s.'],
    neutral:['The other side of the wall', 'That night Ren knocked twice on the bedroom wall. Kaze crossed the hall and opened his door.']
  };

  function homecoming({id, rescue, gate, memory}) {
    const key = id.slice(0, 3);
    const [title, story] = endings[key] || shortcuts[memory.harbor];
    const text = memory.helped ? story : unassisted[key] || story;
    let coda = '';
    if (rescue && gate) coda = ' A crane Kaze had rescued rode the wind from her gate straight to Ren.';
    else if (rescue) coda = ' A crane Kaze had guided to safety landed in Ren’s palm.';
    else if (gate) coda = ' Wind from a gate Kaze had cut lifted their new crane.';
    return {title, summary:text + coda};
  }

  // Per-chapter bits keep the save bounded. A returning player can achieve
  // both feats if a shortcut preceded a change in course.
  const CLEAR = 1, FLOCK = 2, RESCUE = 4, GATE = 8;
  // Optional v1 extension. A clear predating the playable crossing has no
  // ENTERED bit and cannot strand a returning player at Ren's helm.
  const HELPED = 1, SIGNAL = 2, ENTERED = 4, DONE = 8, ANSWERED = 16, RESCUED = 32, FAMILIES = 64;
  const validRoute = id => id === 'beacon' || id === 'gale';
  function events(marks) {
    const bits = marks.reduce((value, mark) => value | mark, 0);
    return {flock:!!(bits & FLOCK), rescue:!!(bits & RESCUE), gate:!!(bits & GATE)};
  }

  function campaign(entries, finale) {
    if (entries.at(-1).decision) throw new Error('A decision needs a following playable chapter.');
    const chapters = Object.freeze(entries.map(entry => {
      const copy = {...entry};
      if (entry.decision) copy.decision = Object.freeze({...entry.decision});
      return Object.freeze(copy);
    }));
    const forks = chapters.flatMap((c, stage) => c.decision ? [stage] : []);
    const valid = stage => Number.isInteger(stage) && stage >= 0 && stage < chapters.length;

    function normalize(raw) {
      const data = raw?.v === 1 && !Array.isArray(raw) ? raw : {};
      const choices = [];
      let allowed = CLEAR;
      const marks = chapters.map((entry, i) => {
        const n = Array.isArray(data.marks) && data.marks[i];
        const cleared = Number.isInteger(n) && n > 0 && n <= 15 && (n & CLEAR);
        const mark = cleared ? n & (i === 0 ? CLEAR | FLOCK : allowed) : 0;
        if (entry.decision) {
          const id = Array.isArray(data.choices) && data.choices[choices.length];
          const pick = cleared && validRoute(id) ? id : null;
          choices.push(pick);
          if (pick) allowed |= pick === 'beacon' ? RESCUE : GATE;
        }
        return mark;
      });
      const state = {v:1, marks, choices};
      const n = data.wake;
      if (Number.isInteger(n) && n > 0 && n <= 127) {
        let wake = 0;
        if (marks[3]) {
          if (choices[1] && (n & HELPED)) wake = HELPED;
          else if (n & FAMILIES) wake = choices[1] === 'beacon' ? HELPED : FAMILIES;
        }
        if (marks[4] && (n & ENTERED)) {
          wake |= n & (SIGNAL | ENTERED | DONE);
          if (n & DONE) wake |= n & ANSWERED;
          if (wake & ANSWERED) wake |= n & RESCUED;
        }
        if (wake) state.wake = wake;
      }
      return state;
    }

    // Ignore later decisions on replay. Returning to a discipline restores
    // its previous practice, capped at the three tiers supported in play.
    function course(state, stage) {
      const prior = state.choices.filter((id, i) => id && forks[i] < stage);
      const route = prior.at(-1) || 'neutral';
      return {route, strength:Math.min(3, prior.filter(id => id === route).length)};
    }

    function effects(raw, stage) {
      return valid(stage) ? course(normalize(raw), stage) : {route:'neutral', strength:0};
    }

    // The next chapter sees earned events. Replaying their source chapter
    // always starts a fresh attempt, even after the journey is complete.
    function prior({choices, wake}, stage) {
      if (!valid(stage) && stage !== chapters.length) stage = 0;
      const sash = stage > 0 && choices[0] || 'neutral';
      const aid = stage > 2 && choices[1] || 'neutral';
      const ally = aid === 'neutral' ? FAMILIES : HELPED;
      return {sash, aid, helped:stage > 3 && !!(wake & ally),
        signal:stage > 4 && !!(wake & SIGNAL), answered:stage > 4 && !!(wake & ANSWERED),
        rescued:stage > 4 && !!(wake & RESCUED)};
    }

    function world(raw, stage) {
      return prior(normalize(raw), stage);
    }

    // A chapter and its opening film share the same past. A replay must
    // never learn feats from the chapter being played or later clears.
    function memories(state, stage) {
      if (!valid(stage) && stage !== chapters.length) stage = 0;
      return {...prior(state, stage), ...events(state.marks.slice(0, stage)),
        harbor:stage > 4 && state.choices[2] || 'neutral'};
    }

    function memory(raw, stage) {
      return memories(normalize(raw), stage);
    }

    function finish(raw, stage, stats) {
      const state = normalize(raw);
      if (!valid(stage)) return state;
      state.marks[stage] |= CLEAR;
      if (stage === 0 && Number.isSafeInteger(stats?.bestStreak) && stats.bestStreak >= 15)
        state.marks[stage] |= FLOCK;
      const path = stats?.path;
      if (validRoute(path?.route) && path.route === course(state, stage).route &&
          Number.isSafeInteger(path.count) && path.count > 0)
        state.marks[stage] |= path.route === 'beacon' ? RESCUE : GATE;
      // A direct IV run helps the families. Choosing Gale later must not
      // confer the dragon's help until the player earns it on a replay.
      if (stage === 3 && stats?.world?.helped === true)
        state.wake = (state.wake & ~FAMILIES) | (state.choices[1] ? HELPED : FAMILIES);
      if (stage === 4) {
        state.wake |= ENTERED;
        if (stats?.world?.signal === true) state.wake |= SIGNAL;
      }
      return state;
    }

    function renPending(raw) {
      return (normalize(raw).wake & (ENTERED | DONE)) === ENTERED;
    }

    // Older journeys with no voyage keep the original signal scene.
    function renSkipped(raw) {
      return (normalize(raw).wake & (DONE | ANSWERED)) === DONE;
    }

    function ren(raw, result) {
      const state = normalize(raw);
      const {answered, rescued} = result || {};
      if (!(state.wake & ENTERED) || (state.wake & DONE) || Array.isArray(result) ||
          typeof answered !== 'boolean' || typeof rescued !== 'boolean' || (rescued && !answered)) return state;
      state.wake |= DONE | (answered ? ANSWERED : 0) | (rescued ? RESCUED : 0);
      return state;
    }

    function open(state, stage) {
      const i = forks.indexOf(stage);
      return i >= 0 && state.marks[stage] && !state.choices[i];
    }

    function pending(raw) {
      const state = normalize(raw);
      return forks.find(stage => open(state, stage)) ?? null;
    }

    function choose(raw, stage, id) {
      const state = normalize(raw);
      if (open(state, stage) && validRoute(id)) state.choices[forks.indexOf(stage)] = id;
      // A new Beacon choice can credit help earned on a shortcut through IV.
      return stage === 2 ? normalize(state) : state;
    }

    function decision(raw, stage) {
      const state = normalize(raw);
      if (!open(state, stage)) return null;
      const {title, prompt, beacon, gale} = chapters[stage].decision;
      const i = forks.indexOf(stage);
      const start = i ? forks[i - 1] + 1 : 0;
      // Only the previous decision can supply a story callback. A shortcut
      // may have an active ability while skipping that chapter's events.
      const context = {route:state.choices[i - 1] || 'neutral', world:world(state, stage + 1),
        ...events(state.marks.slice(start, stage + 1))};
      const power = id => course(choose(state, stage, id), stage + 1).strength;
      const wards = power('beacon');
      return {title, prompt:typeof prompt === 'function' ? prompt(context) : prompt, options:[
        {id:'beacon', label:beacon, detail:'Beacon · Escort paper cranes to lanterns. Each rescue protects your streak for ' +
          (wards === 1 ? '1 missed mote.' : wards + ' missed motes (3 max).')},
        {id:'gale', label:gale, detail:'Gale · Dash through wind gates to draw in nearby motes for ' + (3 + power('gale')) + ' seconds.'}
      ]};
    }

    function outcome(raw) {
      const state = normalize(raw);
      const id = state.choices.map(choice => choice ? choice[0] : '-').join('');
      const {route} = course(state, chapters.length);
      const memory = memories(state, chapters.length);
      const {flock, rescue, gate} = memory;
      const {title, summary} = finale({id, route, flock, rescue, gate, memory});
      return {id, route, title, summary, memory};
    }

    // A continuation may supply a new finale or inherit the homecoming.
    // Creating one leaves the previous campaign and its saves untouched.
    function extend(more, nextFinale = finale) {
      return campaign([...chapters, ...more], nextFinale);
    }

    return Object.freeze({chapters, extend, normalize, finish, pending, choose, effects, decision, outcome,
      world, memory, renPending, renSkipped, ren});
  }

  globalThis.KazePaths = campaign(fleet, homecoming);
})();
