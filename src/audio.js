// KAZE • procedural instruments, score and movement cues
(() => {
  'use strict';

  // One character per eighth note. Digits are scale degrees, '-' holds a
  // breath, spaces are rests. Each line of the lead is a four-bar phrase.
  const scores = [
    { // Sunrise • open fifths and an answering koto
      key: 62, scale: [0, 2, 5, 7, 9], bpm: 92, beats: 8,
      bass: '0243022302412030', upper: '3531355135365313',
      lead: [
        '  3-45--', '7--654--', '32-1-2--', '3----   ',
        '  3-45-6', '7-8- 76-', '5-43-21-', '0----   ',
        '  3-45--', '7--658--', '9-87-54-', '6--- 43-',
        '2-35-432', '  1--234', '5-43--12', '0----   '
      ],
      strings: ['  3 5 3 ', '  0  32 ', '  2 3  0', '  1  0 1'],
      drum: ['X    x  ', 'x  .  t ', 'X   .x  ', 'x  .  tt']
    },
    { // Ember sky • quicker syncopation in minor
      key: 62, scale: [0, 3, 5, 7, 10], bpm: 119, beats: 8,
      bass: '0402014204230140', upper: '3235462532513623',
      lead: [
        '5-- 3-25', '4- 21-2-', '0-- 125-', '7-654-2-',
        '3- 35-78', '6--- 5-3', '4-- 6-54', '2----   ',
        '5-- 3-25', '4- 21-24', '5-- 657-', '8-- 7-54',
        '53- 2-1-', '3- 156-5', '42- 42-1', '0----   '
      ],
      strings: ['  3  032', ' 20  420', '  3  532', ' 0 2 420'],
      drum: ['X .x tX ', 'x tx .x.', 'X .x xX ', 'x tx ttx']
    },
    { // Night • suspended texture in 6/8
      key: 60, scale: [0, 1, 5, 7, 8], bpm: 76, beats: 6,
      bass: '0143021042140230', upper: '3235354345243313',
      lead: [
        '  35--', '6--72-', '4-3-2-', '3---  ',
        '  35--', '7--8-7', '61-2--', '0---  ',
        '  35-3', '4-7--4', '6--7-6', '5---  ',
        '3-2 35', '7-- 54', '3-2-1-', '0---- '
      ],
      strings: ['   3 5', '  2 0 ', ' 3  32', '   5 3'],
      drum: ['X     ', '   .  ', 'x    t', '   x  ']
    },
    { // Eye of the storm • four groups of three against a low drum
      key: 64, scale: [0, 3, 5, 7, 10], bpm: 144, beats: 12,
      bass: '0042012400421240', upper: '3525345235254523',
      lead: [
        '0--  03--2-3', '4--  35--4-3', '2--  02--4-3', '2-10--  01-2',
        '3--  03--2-3', '4--  35--4-3', '7--6-54--  2', '4-54-32--   ',
        '5--  35--4-5', '8--  78--6-5', '7--  54--2-4', '5--  32--1-2',
        '6--5-36--5-4', '7--  65--  3', '4-57-54-32-1', '0-----     0'
      ],
      strings: ['  3 05  3 02', ' 03  1  4 03', '  4 20  4 02', ' 02  3  0 22'],
      drum: ['X x .xX  x x', 'X .xx X .xtx', 'X  x xX . tx', 'X xx .Xt xxX']
    },
    { // The Bellwater • a boat song in six, answered by the temple
      key: 57, scale: [0, 2, 5, 7, 9], bpm: 82, beats: 6,
      bass: '0230401302432010', upper: '3513235353155353',
      lead: [
        '  3-45', '7-- 5-', '4-3- 1', '0---  ',
        '  4-56', '8- 7-5', '6-5-31', '3---  ',
        '  3-45', '7-- 89', '8-7 5-', '4----3',
        '2-0 23', '5- 432', '1-2-31', '0---- '
      ],
      strings: ['  35 3', '  25 0', '  14 3', '  035 ']
    },
    { // Furnace Peak • two, two, three. The hammer shifts across the beat.
      key: 59, scale: [0, 3, 5, 7, 10], bpm: 123, beats: 7,
      bass: '0042014200201420', upper: '3325362533536253',
      lead: [
        '0 305-3', '4-21 02', '3--32-1', '0---  3',
        '5 358-7', '6--5365', '2-4-5-7', '4----  ',
        '0 325-3', '4-21 02', '5--75-4', '3---  3',
        '6-5-365', '4--21-4', '5-3-212', '0----  '
      ],
      drum: ['X H xxt', 'x X H x', 'Xtx X H', 'X Hxx t']
    },
    { // Starfall • a suspended string line grows into a full ensemble
      key: 64, scale: [0, 2, 4, 7, 9], bpm: 91, beats: 8,
      bass: '0342031040324300', upper: '3655365363556533',
      lead: [
        '5--- 3-4', '6---- 5-', '4-2---32', '0-----  ',
        '3-45-7--', '8--- 6-5', '4-231--3', '5----  3',
        '7--65-43', '5--- 3-2', '6-83--46', '7-----  ',
        '3-457--6', '8--76-53', '7-6-5-43', '5------ '
      ],
      strings: ['  2 3 52', '  1 3 61', '  2 4 52', '  3 2 05']
    },
    { // Reed Delta. The call of two reeds, then the long answering note.
      key: 60, scale: [0, 2, 5, 7, 9], bpm: 86, beats: 6, bass: '03241320',
      lead: ['3 3 5-', '7--65-', '4- 3-2', '5---- ', '7 7 9-', '8-7-5-', '3-2 1-', '0---- ']
    },
    { // Hanging Archive. The shuttle crosses in groups of three, three and two.
      key: 62, scale: [0, 3, 5, 7, 10], bpm: 113, beats: 8, bass: '04201320',
      lead: ['  5 5 7-', '8- 7-53-', '4-25--32', '1---  32',
        '5- 7- 8-', '9- 8- 75', '4--2- 32', '0----   ']
    },
    { // Eye of Winter. A low, slow bow with a counterline on the high strings.
      key: 57, scale: [0, 2, 3, 7, 10], bpm: 100, beats: 8, bass: '02043120',
      lead: ['7---5--3', '4-- 32--', '1-1-3---', '5------ ', '7-8-9--8', '7--534--', '2-1-3-1-', '0------ ']
    }
  ];

  // One line per camera cut, at 80 bpm. Leave space for the three
  // knocks, which sit off the musical grid and follow the film clock.
  const letters = [
    ['            ',' 3-3- 5---- ',' 7--65--3---','2---1-0-----'],
    [' 5--7--8--7-', '5---3-4---- ', ' 3-3- 5-7-8-', '7---5-3---- '],
    ['2---- 1---- ', '0-----3--4--', '5---7---8---', ' 7-5-3------'],
    ['3-3- 5------', '7---8-9--87-', '5---3-2---1-', '      0-----']
  ];

  // A two-bar call for each page, followed by a shared six-bar answer.
  // Six eighths at 72 bpm give each interlude a twenty-second arc.
  const calls = [
    '3---45' + '7-- 5-', '0---13' + '5---43', '5--- 3' + '2-0---',
    '3--- 0' + '3-4-5-', '0--- 3' + '5-- 7-', '0-----' + '3-1-0-',
    '5--- 3' + '6-5-3-', '0-----' + '3-4-5-'
  ];
  const answer = '4--- 3' + '2-3-5-' + '7---65' + '3---  ' + '2-1-3-' + '0-----';

  // The opening three notes of the journey return as a soaring major
  // fanfare. The tune lifts on its own, even if the first crystal is missed.
  const dawn = {
    key: 64, scale: [0, 2, 4, 7, 9], bpm: 126, beats: 6,
    bass: '03400340', upper: '36523653',
    lead: ['3-45-7', '8--7-6', '5-42-3', '5---- ', '3-45-7', '6-83-6', '7-65-4', '5---  '],
    strings: ['  2353', ' 1  31', ' 204 2', '  3 2 '],
    drum: ['X  x  ', 'X  x.x', 'X  xx ', 'X   t ']
  };

  // The answering bell • the Bellwater's rocking six, now in A minor.
  // Twenty-four bars carry a fair crossing. The bell ends it on the water,
  // independently of the tempo, even if the sail is reefed the whole way.
  const voyage = {
    key: 57, scale: [0, 3, 5, 7, 10], bpm: 114, beats: 6,
    bass: '004320130243102424312030',
    lead: [
      '0-- 03', '5--4-3', '2-0- 4', '3---  ',
      '2-- 23', '5-- 67', '6-5 43', '3---- ',
      '  3-45', '7-5-23', '4-- 45', '3--2-0',
      '1--- 2', '3-- 35', '7--6-5', '4-3-  ',
      '2-3 57', '9--8-7', '8-7-53', '6--- 5',
      '7-- 32', '5--4-3', '2-0 23', '0---- '
    ],
    strings: ['  3  0', '  2 0 ', '  3 24', ' 3 0 2']
  };

  const hz = note => 440 * 2 ** ((note - 69) / 12);
  const random = () => Math.random() * 2 - 1;
  const rate = 24000;

  // A damped resonator for each partial. The same samples are transposed
  // across the scale, with small variations in pluck, tuning and attack.
  function instrument(duration, partials, strike = 0) {
    const buffer = new AudioBuffer({ length: Math.floor(rate * duration), sampleRate: rate, numberOfChannels: 1 });
    const out = buffer.getChannelData(0);
    if (!partials) {
      for (let i = 0; i < out.length; i++) out[i] = random();
      return buffer;
    }
    for (const [frequency, strength, decay] of partials) {
      const w = 2 * Math.PI * frequency / rate;
      const r = Math.exp(-1 / (rate * decay));
      const a = 2 * r * Math.cos(w), b = r * r;
      let prev = 0, last = -strength * Math.sin(w) / r;
      const end = Math.min(out.length, Math.ceil(rate * decay * 9));
      for (let i = 0; i < end; i++) {
        const y = a * prev - b * last;
        out[i] += y;
        last = prev;
        prev = y;
      }
    }
    for (let i = 0; i < 2000; i++) {
      out[i] = (out[i] + random() * strike) * Math.min(i / 26, 1);
      strike *= .995;
    }
    for (let i = 1; i < 500; i++) out[out.length - i] *= i / 500;
    return buffer;
  }

  // One glottal pulse train and three resonating cavities. The pitch opens
  // into a growl, then drops as the dragon runs out of breath.
  function dragon() {
    const buffer = new AudioBuffer({length: rate * 1.55, sampleRate: rate, numberOfChannels: 1});
    const out = buffer.getChannelData(0);
    let phase = 0, throat = 0, jaw = 0, rasp = 0, lip = 0, pulse = 1, pitch = 1, hiss = 0, nose = 0;
    for (let i = 0; i < out.length; i++) {
      const t = i / rate;
      const open = Math.min(t / .31, 1, (1.55 - t) / 1.2);
      const wave = Math.sin(38 * t) + .52 * Math.sin(71 * t);
      phase += (32 + 51 * open + 11 * wave) * pitch / rate;
      if (phase >= 1) { phase--; pulse = .85 + random() * .38; pitch = 1 + random() * .22; }
      const turbulence = random() * (.1 + .65 * (1 - phase));
      const breath = pulse * ((phase < .13 ? Math.sin(phase * 48.3) : 0) + turbulence);
      const low = (1.919 - .012 * open) * throat - .922 * jaw + breath;
      const high = (1.897 - .073 * open) * rasp - .931 * lip + breath;
      const hissTone = (1.857 - .173 * open) * hiss - .989 * nose + breath;
      nose = hiss; hiss = hissTone;
      jaw = throat; throat = low;
      lip = rasp; rasp = high;
      const roar = .035 * low + .093 * high + .074 * hissTone + .17 * Math.sin(phase * 6.283);
      out[i] = Math.tanh(roar) * (.82 + .1 * wave) * Math.min(t / .11, 1, (1.55 - t) / .71);
    }
    return buffer;
  }

  const samples = {
    dragon,
    noise: () => instrument(3),
    // The rail from Home Waters. The dry upper modes die away in a few
    // milliseconds while the plank and the hollow hull keep flexing.
    rail: () => instrument(.46, [
      [89, .13, .087], [133, .24, .076], [173, .14, .047],
      [224, -.38, .047], [347, -.41, .042], [446, -.28, .034],
      [583, .51, .025], [644, .22, .022], [807, .24, .022],
      [1079, -.28, .016], [1317, -.17, .014], [1843, -.13, .009],
      [2161, .094, .007], [2945, .061, .005]
    ], .48),
    // Two nearly coincident rims give the bronze bell a slow beating.
    // Re-pitch a short piece of its attack for the foundry hammers.
    bronze: () => instrument(2.15, [
      [220, .38, .83], [221.9, .29, .65], [321, .21, .49],
      [486, .19, .39], [628.3, .09, .61], [898, .08, .32],
      [1187, .077, .18], [1626, .049, .1]
    ], .055),
    // The bridge emphasizes the third and fifth partials at the attack.
    koto: () => instrument(1.95, [
      [330, .49, .45], [331.5, .115, .55], [660.8, .23, .24],
      [992.6, .24, .14], [1327, .085, .2], [1663, .125, .095],
      [2332, .044, .06], [3370, .065, .027]
    ], .15),
    bell: () => instrument(2.3, [
      [783, .54, .48], [786, .18, .49], [1571, .18, .28],
      [2092, .082, .12], [3185, .09, .095], [4124, .047, .04]
    ], .035),
    taiko: () => instrument(.95, [
      [79, .69, .21], [123, .39, .135], [159, .28, .17],
      [242, .33, .073], [376, .14, .054], [552, .09, .04]
    ], .27),
    wood: () => instrument(.22, [
      [478, .42, .034], [799, .38, .022], [1273, .25, .032], [2025, .15, .014]
    ], .54)
  };

  class KazeAudio {
    constructor() {
      this.ctx = null;
      this.muted = this.paused = this.allowed = false;
      this.voices = new Set();
      this.stage(0);
      // Make one sample per idle callback on the title screen. No hardware
      // context or playback before a gesture. Immediate starts work too.
      this.sounds = {};
      if (globalThis.AudioBuffer && globalThis.requestIdleCallback) {
        const prepare = () => {
          if (this.muted || this.ctx || this.unavailable) return;
          const key = Object.keys(samples).find(k => !this.sounds[k]);
          if (!key) return;
          this.sounds[key] = samples[key]();
          requestIdleCallback(prepare);
        };
        requestIdleCallback(prepare);
      }
    }

    unlock() {
      this.allowed = true;
      this._sync();
    }

    mute(on) {
      this.muted = !!on;
      this._sync();
    }

    pause(on) {
      this.paused = !!on;
      this._sync();
    }

    stage(index) {
      this.index = index;
      this.boutIndex = -1;
      this.score = scores[index] || scores[0];
      this.storyPage = -1;
      this.storySignal = false;
      this.rings = 0;
      this.reeds = 0;
      this.nova = false;
      this.step = 0;
      this.chain = 0;
      this.strikes = 0;
      this.free = false;
      this.inTow = false;
      this.recent = Object.create(null);
      this.finished = false;
      if (!this.ctx) return;
      this._hush(true);
      this.bus.gain.value = 1;
      this.next = this.ctx.currentTime + .13;
    }

    ren(on) {
      if (on) this.score = voyage;
      else if (this.score === voyage) {
        this.stage(this.index);
        this.finished = true;
      }
    }

    // Keep only the soft wind at the rail. Dampen the long reflections so
    // that the player's first strike can't sound like two separate knocks.
    _rail() {
      this.finished = true;
      if (!this.ctx) return;
      this._hush();
      const t = this.ctx.currentTime;
      for (const echo of this.echoes) {
        echo.cancelScheduledValues(t);
        echo.setTargetAtTime(.026, t, .04);
      }
      for (const {gain} of this.air) {
        gain.gain.cancelScheduledValues(t);
        gain.gain.setTargetAtTime(.017, t, .22);
      }
    }

    story(page, offset = 0, outcome) {
      this.stage(page >= 8 ? (page === 11 ? 7 : page - 1) : page === 7 ? 0 : page);
      this.storyPage = page;
      this.storySignal = page === 5 && outcome?.skippedRen !== true;
      this.storyOffset = offset;
      if (this.ctx) this._cueStory();
    }

    // The crane answers two soft knocks with a lighter, higher tap.
    _supperTap(at, i) {
      this._hit('wood', at, [.66, .72, .96][i], i === 2 ? .25 : .19, i === 2 ? 2 : 1, .21);
    }

    // Re-enter on the next eighth note after a seek or unmute. Never
    // replay the signal if the player has already passed the knocks.
    _cueStory() {
      const beat = 30 / (this.storyPage >= 8 ? 80 : 72), offset = this.storyOffset;
      this.bus.gain.value = this.storyPage === 0 || this.storyPage === 7 ? 0 : .6;
      this.storyStart = this.ctx.currentTime - offset;
      this.step = Math.max(0, Math.ceil((offset - .13) / beat));
      this.next = this.storyStart + .13 + this.step * beat;
      if (this.storySignal) {
        if (offset <= .7) this._hit('wood', this.storyStart + .7, .62, .225, 1, .19);
        if (offset <= 1.05) this._hit('wood', this.storyStart + 1.05, .78, .195, 1, .16);
      }
      if (this.storyPage === 8 || this.storyPage === 11) {
        const reply = this.storyPage === 11;
        const knocks = reply ? [14.75, 15.25, 15.75] : [1.75, 2.25, 3.5];
        knocks.forEach((t, i) => {
          if (offset <= t) this._supperTap(this.storyStart+t, i);
        });
      }
    }

    _sync() {
      if (!this.allowed || this.unavailable) return;
      if (this.muted || this.paused) {
        if (!this.timer) return;
        clearInterval(this.timer);
        this.timer = 0;
        this.master.gain.setTargetAtTime(0, this.ctx.currentTime, .012);
        // A brief release protects headphones from clicks. Stop the audio
        // clock too so that background tabs don't spend time mixing silence.
        this.sleep = setTimeout(() => this.ctx.suspend().catch(() => {}), 85);
        return;
      }
      if (!this.ctx) {
        try {
          this._init();
        } catch {
          this.unavailable = true;
          this.ctx?.close().catch(() => {});
          this.ctx = null;
          return;
        }
      }
      clearTimeout(this.sleep);
      if (!this.timer || this.ctx.state !== 'running') this.ctx.resume().catch(() => {});
      if (this.timer) return;
      this.master.gain.setTargetAtTime(1, this.ctx.currentTime, .022);
      this._tick();
      this.timer = setInterval(() => this._tick(), 65);
    }

    _init() {
      const c = this.ctx = new (globalThis.AudioContext || globalThis.webkitAudioContext)();
      for (const key in samples) this.sounds[key] ||= samples[key]();
      const wave = amplitudes => c.createPeriodicWave(new Float32Array(amplitudes.length), new Float32Array(amplitudes));
      this.sounds.reed = wave([0, 1, .218, .092, .042, .036, .016, .007]);
      this.sounds.silk = wave([0, 1, .42, .24, .12, .068, .034, .021, .014]);
      this.sounds.bow = wave([0, 1, .49, .37, .33, .19, .17, .14, .1, .11, .076, .068, .043, .03]);
      this.sounds.violin = wave([0, .88, .53, .52, .39, .22, .29, .18, .12, .14, .11, .064, .033, .025]);
      const master = this.master = c.createGain();
      master.gain.value = 0;
      master.connect(c.destination);

      const bus = this.bus = c.createGain();
      bus.connect(master);
      this.positions = [-.47, 0, .47].map(pan => {
        const p = c.createStereoPanner();
        p.pan.value = pan;
        p.connect(bus);
        return p;
      });
      // Two quiet, low-passed reflections keep the orchestra in the same space.
      this.echoes = [];
      for (const [time, pan] of [[.246, -.78], [.382, .78]]) {
        const delay = c.createDelay(), filter = c.createBiquadFilter();
        const feed = c.createGain(), speaker = c.createStereoPanner();
        delay.delayTime.value = time;
        filter.frequency.value = 2700;
        feed.gain.value = .17;
        this.echoes.push(feed.gain);
        speaker.pan.value = pan;
        bus.connect(delay).connect(filter).connect(feed);
        feed.connect(delay);
        feed.connect(speaker).connect(master);
      }
      // Air currents, drifting independently on opposite sides of the valley.
      this.air = [0, 2].map(side => {
        const wind = c.createBufferSource(), filter = c.createBiquadFilter();
        const gain = c.createGain();
        wind.buffer = this.sounds.noise;
        wind.loop = true;
        wind.playbackRate.value = side ? .789 : .467;
        filter.type = 'bandpass';
        filter.frequency.value = 430;
        filter.Q.value = .86;
        gain.gain.value = .022;
        wind.connect(filter).connect(gain).connect(this.positions[side]);
        wind.start();
        return { filter, gain };
      });
      this.next = c.currentTime + .1;
      if (this.storyPage >= 0) this._cueStory();
      if (this.score === voyage && this.finished) this._rail();
    }

    _hush(reset = false) {
      const t = this.ctx.currentTime;
      // Stage changes can happen with the audio clock frozen. Silence the
      // old reflections until the longest delay has emptied on resume.
      if (reset) for (const echo of this.echoes) {
        echo.cancelScheduledValues(t);
        echo.setTargetAtTime(0, t, .004);
        echo.setTargetAtTime(.17, t + .4, .045);
      }
      for (const v of this.voices) {
        if (!reset && !v.music) continue;
        const fade = this.ctx.state === 'running' && v.at < t;
        v.gain.cancelScheduledValues(t);
        if (fade) v.gain.setTargetAtTime(0, t, .01);
        else v.gain.setValueAtTime(0, t);
        v.src.stop(fade ? t + .06 : t);
      }
    }

    // Every one-shot gets a finite lifetime in audio time, including effects
    // scheduled into the future. Reserve two voices for movement and prizes.
    _voice(src, at, length, volume, side = 1, attack = .002, release = .022, filter) {
      if (this.voices.size >= (this.music ? 30 : 32)) return;
      const level = this.ctx.createGain(), gain = level.gain;
      gain.setValueAtTime(0, at);
      gain.linearRampToValueAtTime(volume, at + Math.min(attack, length * .4));
      gain.setValueAtTime(volume, at + length - Math.min(release, length * .55));
      gain.linearRampToValueAtTime(0, at + length);
      if (filter) src.connect(filter).connect(level);
      else src.connect(level);
      level.connect(this.positions[side]);
      const voice = { src, gain, at, music: this.music || this.finished };
      this.voices.add(voice);
      src.onended = () => {
        this.voices.delete(voice);
        level.disconnect();
      };
      src.start(at);
      src.stop(at + length + .005);
    }

    _hit(name, at, pitch, volume, side = 1, length = 2, bend = 1) {
      const s = this.ctx.createBufferSource();
      s.buffer = this.sounds[name];
      s.playbackRate.setValueAtTime(pitch * bend, at);
      if (bend !== 1) s.playbackRate.exponentialRampToValueAtTime(pitch, at + .038);
      this._voice(s, at, Math.min(length, s.buffer.duration / pitch), volume, side, .002, name === 'wood' ? .025 : .14);
    }

    _note(degree) {
      const s = this.score;
      return hz(s.key + s.scale[(degree % 5 + 5) % 5] + Math.floor(degree / 5) * 12);
    }

    _pluck(at, degree, volume, side = 1, length = 1.22) {
      this._hit('koto', at, this._note(degree) / 330, volume, side, length, 1.018);
    }

    _chime(at, degree, volume, side = 1, length = 1.55) {
      this._hit('bell', at, this._note(degree) / 784, volume, side, length);
    }

    _tone(name, at, start, end, length, volume, side, attack, release) {
      const osc = this.ctx.createOscillator();
      osc.setPeriodicWave(this.sounds[name]);
      osc.frequency.setValueAtTime(start, at);
      osc.frequency.exponentialRampToValueAtTime(end, at + length);
      this._voice(osc, at, length, volume, side, attack, release);
      return osc;
    }

    _rush(at, low, high, length, volume, side = 1, attack = .03) {
      const s = this.ctx.createBufferSource(), filter = this.ctx.createBiquadFilter();
      s.buffer = this.sounds.noise;
      s.playbackRate.value = .72 + .14 * random();
      filter.type = 'bandpass';
      filter.Q.value = .78;
      filter.frequency.setValueAtTime(low, at);
      filter.frequency.exponentialRampToValueAtTime(high, at + length);
      this._voice(s, at, length, volume, side, attack, length * .54, filter);
    }

    _tick() {
      // The two longer films carry a mastered stereo score on the story clock.
      if (this.finished || this.storyPage === 0 || this.storyPage === 7) return;
      const tempo = this.storyPage >= 8 ? 80 : this.storyPage >= 0 ? 72 :
        this.score.bpm + (this.free ? 0 : this.strikes * 7) + this.rings * 5;
      const now = this.ctx.currentTime, beat = 30 / tempo;
      if (this.next < now) this.next = now + .01;
      while (this.next < now + .16) {
        this.music = true;
        this._beat(this.next, this.step++, beat);
        this.music = false;
        this.next += beat;
      }
    }

    dojo(index) {
      this.stage(0);
      this.boutIndex = index;
      this.score = {key: [57, 50, 54][index % 3], scale: [0, 2, 3, 7, 9], bpm: [70, 78, 80, 92, 104, 114][index]};
    }

    sparring(type, value) {
      const fx = {strike:'dojoStrike', slash:'blade', guard:'parry', split:'splitter'};
      this.sfx(fx[type] || type, value);
    }

    _practice(at, step, beat) {
      // Leave space in the call and response for the two blade cues.
      const i = step % 16, partner = this.boutIndex % 3;
      const root = [0, -2, 1, -1][Math.floor(step / 16) % 4];
      if (i % 4 === 0) this._pluck(at, root - 5 + (i === 12 ? 3 : 0), .116, 1, beat * 3);
      if (i === 2 || i === 5 || i === 10 || i === 15)
        this._pluck(at, root + (i === 2 ? 0 : i === 5 ? 2 : i === 10 ? 4 + partner : 3), .083, i < 8 ? 0 : 2);
      if (this.boutIndex < 3) return;
      if (i % 8 === 0 || i === 11) this._hit('taiko', at, .82, .14, 1, .62, 1.4);
      if (i === 6) this._sing(['reed', 'bow', 'silk'][partner], at, root + partner, beat * 6, .055, 2);
    }

    _beat(at, step, beat) {
      if (this.boutIndex >= 0) return this._practice(at, step, beat);
      if (this.index >= 7) return this._wind(at, step, beat);
      if (this.storyPage >= 0) return this._interlude(at, step, beat);
      if (this.score === voyage) return this._voyage(at, step, beat);
      if (this.index >= 4) return this._journey(at, step, beat);
      const s = this.score, bar = Math.floor(step / s.beats), i = step % s.beats;
      const phrase = bar % s.lead.length, variation = bar % 4, cycle = Math.floor(bar / s.lead.length);
      const bass = Number(s.bass[phrase]), upper = Number(s.upper[phrase]);
      const lead = s.lead[phrase], pluck = s.strings[variation][i];
      const accent = s.drum[variation][i], length = beat * s.beats;
      const night = this.index === 2, fire = this.index === 1;
      const storm = this.index === 3 && !this.free;

      if (!i) {
        // A new gust every bar, and two bow strokes slightly out of tune.
        for (const { filter, gain } of this.air) {
          gain.gain.setTargetAtTime((storm ? .037 : fire ? .032 : .022) + .009 * random(), at, .8);
          filter.frequency.setTargetAtTime(440 + 235 * random(), at, .9);
        }
        const a = this._note(bass - 10), b = this._note(upper - 5);
        this._tone(storm ? 'bow' : 'silk', at, a * .997, a * 1.004, length + .24, storm ? .074 : fire ? .048 : .05, 1, storm ? .06 : .35, .53);
        this._tone('silk', at + .01, b * 1.004, b * .996, length + .3, night ? .035 : .024, 2, .55, .6);
        this._pluck(at, bass - 5, .159, 0, this.index === 3 ? 1.08 : 1.76);
      }
      // More urgency with each shattered ward. Keep the phrase position
      // through tempo changes so attacks don't repeatedly restart the tune.
      if (storm && this.strikes >= 1 && i % 3 === 1) {
        this._hit('taiko', at + beat * .46, 1.7, .11, 2, .31, 1.41);
      }
      if (storm && this.strikes >= 2 && i % 3 === 0) {
        const f = this._note((i % 6 ? upper : bass) - 5);
        this._tone('bow', at, f * 1.004, f * .997, beat * 2.2, .064, 0, .03, .18);
      }
      if (storm && this.strikes >= 3 && i % 3 === 2) {
        this._chime(at, [5, 7, 8, 10][Math.floor(i / 3)], .079, 0, .48);
      }
      if (pluck !== ' ' && (fire || i !== 3 || phrase < 8 || cycle % 2)) {
        const d = Number(pluck);
        this._pluck(at + .01 + .007 * random(), d - (storm || (fire && i < 5) ? 5 : 0),
          (storm ? .136 : fire ? .129 : .103) + .012 * random(), 0, storm ? .45 : .88);
      }
      if (lead[i] !== '-' && lead[i] !== ' ') {
        let count = 1;
        while (lead[i + count] === '-') count++;
        const span = beat * count, d = Number(lead[i]);
        if ((phrase >= 4 && phrase < 8) || (cycle % 2 && phrase >= 12) || (fire && phrase < 4)) {
          this._pluck(at, d, .189, 2, storm ? .72 : 1.22);
          if (fire && count > 1) this._pluck(at + beat * .48, d, .103, 2);
          if (night || count >= 3) this._chime(at + .022, d + 5, .034, 0);
        } else {
          const f = this._note(d);
          const flute = this._tone('reed', at, f, f * .991, span, night ? .054 : .064, 2, .062, .129);
          flute.detune.setValueAtTime(count > 1 ? -72 : -24, at);
          flute.detune.linearRampToValueAtTime(1, at + .078);
          for (let t = .23, j = 0; t < span; t += .095, j++) {
            flute.detune.linearRampToValueAtTime(j % 2 ? 11 : -11, at + t);
          }
          if (this.free && count > 1) {
            this._tone('bow', at, f * .496, f * .501, span, .059, 0, .061, .18);
          } else if (!storm) this._rush(at, 2000, 1030, span, .016, 2, .042);
          if (storm && count > 1) {
            if (count >= 3) this._tone('bow', at + .022, f * .498, f * .504, span, .048, 0, .059, .163);
            else this._pluck(at + .012, d - 5, .098, 0, .45);
          }
          if (night && count > 1) this._chime(at + .017, d + 5, .06, 0);
        }
      }

      if (accent === 'X' || accent === 'x') {
        const loud = accent === 'X';
        if (storm && loud) this._hit('wood', at + .008, .59, .106, 2, .13);
        this._hit('taiko', at, (loud ? .91 : 1.42) + random() * .026,
          (loud ? .191 : .101) * (storm ? 1.55 : night ? .59 : fire ? 1.34 : .88), 1, storm ? .46 : .68, 1.55);
      } else if (accent === 't') {
        this._hit('wood', at + .006, .75 + .04 * random(), fire || storm ? .087 : .035, 0);
      } else if (accent === '.') {
        this._rush(at, 4320, 1790, .081, .021, 2, .011);
      }
    }

    // Bow and breath have different attack, vibrato and release times.
    _sing(name, at, degree, length, volume, side) {
      const f = this._note(degree), bowed = name === 'violin';
      const voice = this._tone(name, at, f, f * .998, length, volume, side,
        bowed ? .12 : .057, bowed ? .29 : .15);
      voice.detune.setValueAtTime(bowed ? -31 : -47, at);
      voice.detune.linearRampToValueAtTime(1, at + .09);
      const halfCycle = bowed ? .089 : .103, depth = bowed ? 16 : 8;
      for (let t = .21, i = 0; t < length; t += halfCycle, i++) {
        voice.detune.linearRampToValueAtTime(i % 2 ? depth : -depth, at + t);
      }
    }

    _interlude(at, step, beat) {
      const page = this.storyPage, n = step % 48, bar = Math.floor(n / 6), i = n % 6;
      const signal = this.storySignal || page === 7;
      const bright = page === 6 || page === 7;

      if (!i) {
        const bass = Number('02430210'[bar]), f = this._note(bass - 10);
        if (!bar) for (const {filter, gain} of this.air) {
          gain.gain.setTargetAtTime(.018, at, .45);
          filter.frequency.setTargetAtTime(350, at, .73);
        }
        this._tone('silk', at, f, f * 1.003, 6 * beat + .47, .043, 1, .51, .84);
        if (bar || !signal) this._pluck(at, bass - 5, .108, 0, 1.65);
        if (page === 4 && bar % 4 === 0) this._hit('bronze', at, .5, .116, 1, 2.9);
      }
      const line = n < 12 ? calls[page] : answer, k = n < 12 ? n : n - 12;
      if ((bar || !signal) && (i === 2 || i === 4)) {
        const d = Number((i === 2 ? '30210353' : '55343525')[bar]);
        this._pluck(at + .023, d, .081, 0, 1.05);
      }
      if (line[k] === '-' || line[k] === ' ') return;
      let count = 1;
      while (line[k + count] === '-') count++;
      const d = Number(line[k]);
      if (!bar && signal) this._chime(at, d, .099, 2, 1.86);
      else if (count === 1) this._pluck(at, d, .116, 2, .68);
      else {
        this._sing(bright ? 'violin' : 'reed', at, d, beat * count, bright ? .068 : .049, 2);
        if (bar >= 2 || bright) this._sing('silk', at + .02, d - 5, beat * count, .039, 0);
        if (count >= 4) this._chime(at + .04, d + 5, .052, 1, 1.14);
      }
    }

    _voyage(at, step, beat) {
      const s = voyage, k = Math.floor(step / s.beats) % s.lead.length, i = step % s.beats;
      const swell = k >= 4 && k < 20, side = k % 2 ? 0 : 2;
      if (!i) {
        const bar = beat * s.beats, root = Number(s.bass[k]), f = this._note(root - 10);
        for (const {filter,gain} of this.air) {
          gain.gain.setTargetAtTime(.043 + .011 * random(), at, .42);
          filter.frequency.setTargetAtTime(610 + 280 * random(), at, .55);
        }
        this._rush(at, 1750, 180, bar * 1.16, .076, side, bar * .31);
        this._tone('bow', at, f * .997, f * 1.004, bar + .21, .066, 1, .11, .45);
        this._pluck(at, root - 5, .129, 0, .83);
        this._hit('taiko', at, .84, swell ? .185 : .119, 1, .64, 1.35);
      }
      if (swell && i === 3) this._hit('taiko', at, 1.32, .092, 0, .36, 1.17);
      const pick = s.strings[k % 4][i];
      if (pick !== ' ') this._pluck(at + .012, Number(pick), .091, 0, .54);
      const line = s.lead[k], d = line[i];
      if (d === ' ' || d === '-') return;
      let count = 1;
      while (line[i + count] === '-') count++;
      const span = count * beat, note = Number(d);
      if (count === 1) this._pluck(at, note, .126, 2, .53);
      else {
        this._sing(k < 8 || k >= 20 ? 'reed' : 'violin', at, note, span, .067, 2);
        // A second boat brings a second voice through the last squalls.
        if (this.inTow) this._sing('silk', at + .052, note - 5, span, .054, 0);
      }
    }

    _journey(at, step, beat) {
      const s = this.score, bar = Math.floor(step / s.beats), i = step % s.beats;
      const k = bar % s.lead.length, line = s.lead[k], d = line[i];
      const sea = this.index === 4, forge = this.index === 5;
      const root = Number(s.bass[k]), upper = Number(s.upper[k]);
      if (!i) {
        const length = beat * s.beats;
        for (const {filter,gain} of this.air) {
          gain.gain.setTargetAtTime((sea ? .032 : forge ? .026 : .019) + .005 * random(), at, .63);
          filter.frequency.setTargetAtTime((sea ? 730 : forge ? 350 : 535) + 130 * random(), at, .58);
        }
        const f = this._note(root - 10), b = this._note(upper - 5);
        this._tone(forge ? 'bow' : 'silk', at, f, f * 1.005, length + .19, forge ? .071 : .055, 1, forge ? .052 : .38, .42);
        if (!forge) this._tone('silk', at, b, b * .996, length + .34, .033, 0, .52, .69);
        if (sea) {
          // The receding surf and a distant bell mark alternating downbeats.
          this._rush(at, 1330, 217, length, .037, k % 2 ? 2 : 0, length * .37);
          if (!(k % 2)) this._hit('bronze', at, this._note(root - 5) / 220, .13, 2, 2.35);
        }
        if (forge || this.rings) this._pluck(at, root - 5, .153, 0, .93);
      }

      if (forge) {
        const mark = s.drum[k % 4][i];
        if (mark === 'H') {
          this._hit('bronze', at, this._note(upper) / 220 * 1.4, .113, k % 2 ? 0 : 2, .31, 1.18);
          this._hit('wood', at, .69, .117, 1, .114);
        } else if (mark === 'X' || mark === 'x') {
          const down = mark === 'X';
          this._hit('taiko', at, down ? .91 : 1.33, down ? .256 : .127, 1, .54, 1.64);
        } else if (mark === 't') {
          this._rush(at, 2770, 824, .144, .042, 0, .009);
        }
        if (i === 1 || i === 4) this._pluck(at + .008, (i === 1 ? upper : root) - 5, .138, 0, .41);
      } else {
        const pluck = s.strings[k % 4][i];
        if (pluck !== ' ' && (sea || this.rings || i === 4)) {
          this._pluck(at + .009, Number(pluck), sea ? .107 : .096, 0, .69);
        }
        if (!sea && this.rings >= 2 && (i === 0 || i === 4 || (this.nova && i === 7))) {
          this._hit('taiko', at, i ? 1.26 : .9, i ? .103 : .186, 1, .52, 1.46);
        }
      }
      if (d === ' ' || d === '-') return;
      let count = 1;
      while (line[i + count] === '-') count++;
      const degree = Number(d), span = beat * count;
      if (sea) {
        this._sing(k < 8 ? 'reed' : 'silk', at, degree, span, .061, 2);
        if (count > 1) this._chime(at + .04, degree + 5, .087, 0, .85);
      } else if (forge) {
        this._pluck(at, degree, .168, 2, .62);
        if (count > 1) this._sing('bow', at + .014, degree - 5, span, .063, 0);
      } else {
        const lead = this.nova || k % 4 === 3 ? 'reed' : 'violin';
        this._sing(lead, at, degree, span, this.nova ? .079 : .067, 2);
        if (this.rings && count > 1) {
          this._sing(lead === 'reed' ? 'violin' : 'reed', at + .014, degree - 5, span, .059, 0);
        }
        if (count >= 3) this._chime(at, degree + 5, .066, 1, .98);
      }
    }

    _wind(at, step, beat) {
      const s = this.score, film = this.storyPage >= 8;
      const beats = film ? 12 : s.beats, bar = Math.floor(step / beats), i = step % beats;
      const k = bar % 8, root = Number(s.bass[k]);
      const line = film ? letters[this.storyPage-8][bar] : s.lead[k];
      if (!line) return;
      const archive = this.index === 8, ice = this.index === 9;
      if (!i) {
        this._sing(ice ? 'bow' : 'silk', at, root - 10, beats * beat, .058, 1);
        if (!film || (bar && bar < 3)) this._pluck(at, root - 5, .122, 0, 1.48);
        if (!film && (ice || this.reeds >= 2)) this._hit('taiko', at, .85, .129, 1, .52, 1.42);
      }
      // The answer spreads to the other bank as each reed wakes.
      if (!film && (i === 3 || i === beats - 2)) {
        if (archive || this.reeds) this._pluck(at, root + (i === 3 ? 3 : 0), .084, 0, .62);
        if (archive) this._hit('wood', at, i === 3 ? .92 : 1.26, .076, 2, .11);
      }
      if (line[i] === ' ' || line[i] === '-') return;
      let length = 1;
      while (line[i+length] === '-') length++;
      const degree = Number(line[i]), span = length * beat;
      if (archive && length < 3) this._pluck(at, degree, .153, 2, span + .38);
      else this._sing(ice || (film && bar === 2) ? 'violin' : 'reed', at, degree, span, .065, 2);
      if (length >= 3 && (film || this.reeds >= 2)) {
        this._sing('silk', at + .035, degree - 5, span, .051, 0);
        if (film || this.reeds >= 3) this._chime(at + .055, degree + 5, .061, 1, .97);
      }
    }

    sfx(type, value) {
      // Story beats still change the score when sound is muted.
      if (type === 'reed') this.reeds = value;
      if (this.score === voyage) {
        if (type === 'renRescue') this.inTow = true;
        if (type === 'renBell') this._rail();
      }
      if (this.index === 3 && type === 'strike') {
        this.strikes = Math.min(3, Math.max(this.strikes, Number(value) || this.strikes + 1));
      }
      if (this.index === 3 && type === 'freedom') {
        if (this.free) return;
        this.free = true;
        this.score = dawn;
        this.step = 0;
        if (this.ctx) {
          this._hush();
          this.next = this.ctx.currentTime + .34;
        }
      }
      if (this.index === 6 && type === 'ring') {
        this.rings = Math.min(3, Math.max(this.rings, Number(value) || this.rings + 1));
      }
      if (this.index === 6 && type === 'nova') {
        if (this.nova) return;
        this.nova = true;
        this.rings = 3;
        // Reprise the crest of the melody as the last bridge lights up.
        this.step = 12 * this.score.beats;
        if (this.ctx) {
          this._hush();
          // Align the downbeat with the high chime and let old strings release.
          this.next = this.ctx.currentTime + .25;
        }
      }
      if (!this.ctx || this.muted || this.paused) {
        if (type === 'goal' || type === 'win' || type === 'defeat') {
          this.finished = true;
          if (this.ctx) this._hush();
        }
        return;
      }
      let t = this.ctx.currentTime + .005;
      const prev = this.recent[type] ?? -10;
      // If two input edges arrive in one frame, preserve both attacks.
      if (type === 'renKnock') t = Math.max(t, prev + .045);
      else if (t - prev < (type === 'mote' ? .04 : .072)) return;
      this.recent[type] = t;
      const side = random() > 0 ? 0 : 2;
      const vary = 1 + .045 * random();
      // Long crystal chains now overlap the kite and blade. Use the
      // shorter flight tails through Starfall and the reed expeditions.
      const flying = this.free || this.index >= 6;
      switch (type) {
        case 'reed': {
          const degree = [0, 3, 5, 7, 8, 10][value - 1];
          if (this.index === 9 && value >= 4) {
            // Play Mother's call at the player's own pace on the last flight.
            this._supperTap(t, value - 4);
            this._chime(t + .045, degree, .135, 1, .76);
            break;
          }
          this._chime(t, degree, .182, 1, 1.28);
          this._sing('reed', t + .028, degree, .39, .083, 2);
          break;
        }
        case 'song':
          this._rush(t, 260, 2250, .91, .089, 1, .19);
          this._sing('violin', t + .19, 5, 1.2, .069, 0);
          break;
        case 'chime':
          this._chime(t, 8, .103, 2, .54);
          if (this.index === 4) this._hit('bronze', t, .89, .121, 0, .82);
          break;
        case 'allies':
          this._sing('reed', t, 5, .66, .062, 0);
          this._chime(t + .095, 8, .134, 2, .67);
          break;
        case 'signal':
          this._hit('bronze', t, 1, .161, 1, 1.64);
          this._chime(t + .15, 8, .132, 2, .84);
          // The answering pennant crests as a distant reed takes the note.
          this._sing('reed', t + .52, 10, .81, .074, 2);
          break;
        case 'renReef':
          this._rush(t, 1640, 380, .58, .115, side, .11);
          this._pluck(t, 5, .153, 1, .61);
          break;
        case 'renWave':
          this._rush(t, 530, 4310, .52, .119, side, .11);
          this._rush(t + .21, 2500, 190, 1.08, .139, 2 - side, .08);
          this._chime(t + .26, 8, .124, 1, .68);
          break;
        case 'renHit':
          this._hit('taiko', t, .72, .255, 1, .81, 2.13);
          this._rush(t, 4200, 165, .95, .191, side, .012);
          this._tone('bow', t + .026, 204, 73, .51, .084, 2 - side, .031, .35);
          break;
        case 'renWind':
          this._rush(t, 194, 2820, .57, .113, side, .22);
          this._rush(t + .18, 2170, 254, .97, .131, 2 - side, .12);
          this._sing('reed', t, 5, .31, .074, 0);
          this._chime(t + .137, 10, .131, 2, .84);
          break;
        case 'renRescue':
          this._hit('wood', t, .73, .132);
          this._rush(t, 1710, 266, .52, .105, side, .02);
          [3, 5, 7, 8].forEach((d, i) => this._chime(t + .117 * i, d, .115, i % 3, .89));
          break;
        case 'renMiss':
          this._sing('reed', t, 3, .34, .058, side);
          this._sing('reed', t + .33, 0, .79, .051, side);
          break;
        case 'renBell':
          this._hit('bronze', t, 1, .182, 1, 2.14);
          this._rush(t, 1100, 210, 1.65, .046, side, .16);
          break;
        case 'renKnock':
          // Two fresh presses, at the player's pace. The second contact
          // lands nearer the frame and flexes a shorter length of timber.
          this._hit('rail', t, value === 2 ? 1.098 : .965, value === 2 ? .344 : .392);
          if (value === 2) {
            this._pluck(t + .327, 3, .128, 0, 1.42);
            this._sing('silk', t + .38, 0, 1.56, .066, 1);
            this._sing('reed', t + .55, 5, 1.39, .059, 2);
          }
          break;
        case 'ui':
          this._hit('wood', t, 1.29, .075);
          this._pluck(t + .008, 5, .092, 1, .28);
          break;
        case 'start':
          if (this.index === 6) {
            this._rush(t, 315, 1740, .93, .055, 2, .36);
            this._chime(t + .045, 3, .125);
            break;
          }
          this._rush(t, 360, 2650, .62, .086, 2, .17);
          this._hit('taiko', t, 1, .162, 1, .82, 1.38);
          [0, 3, 5].forEach((d, i) => this._pluck(t + .089 * i, d, .158));
          break;
        case 'jump':
          this._hit('wood', t, .73 * vary, .104);
          this._rush(t, 670, 2170, .176, .076);
          this._tone('reed', t, 185 * vary, 452 * vary, .168, .054, 1, .012, .095);
          break;
        case 'bell':
          this._hit('bronze', t, .74, .247, 1, 2.04, 1.024);
          this._rush(t, 277, 2580, .49, .104, 2, .115);
          this._chime(t + .122, 3, .129, 0, .63);
          break;
        case 'vent':
          this._hit('taiko', t, 1.12, .184, 1, .41, 1.91);
          this._rush(t, 437, 4550, .258, .135, 1, .053);
          this._rush(t + .103, 2610, 341, .55, .116, side, .014);
          break;
        case 'release':
          // Above the ordinary updraft, a high whistle tracks the rising coal.
          this._rush(t+.08, 590, 3920, .65, .086, 2, .11);
          this._tone('silk', t+.14, this._note(1), this._note(8), .61, .049, 2, .1, .32);
          break;
        case 'ember':
          this._hit('bronze', t, .71, .167, 1, 1.15);
          this._pluck(t+.065, 3, .157, 0, .63);
          this._chime(t+.19, 8, .155, 2, .93);
          break;
        case 'ring': {
          const degree = [0, 3, 5, 8][this.rings];
          this._hit('bronze', t, this._note(degree - 5) / 220, .184, 1, .73);
          this._chime(t + .046, degree, .161, 0, .81);
          this._chime(t + .127, degree + 5, .122, 2, .68);
          // The ice parts and the ships answer from across the sky.
          this._rush(t+.13, 4740, 413, .38, .091, 2, .013);
          this._sing('reed', t+.44, degree - 5, .83, .083, 0);
          break;
        }
        case 'nova':
          this._rush(t, 355, 2640, .645, .089, 1, .123);
          this._tone('silk', t, 161, 165, 1.22, .068, 1, .17, .57);
          this._chime(t + .245, 10, .165, 1, .94);
          break;
        case 'dash': {
          // The leading snap and the lower trailing gust cross the stereo field.
          const ahead = value < 0 ? 0 : 2;
          this._rush(t, 3310, 229, .264, .159, ahead, .017);
          this._rush(t + .036, 1520, 302, .309, .089, 2 - ahead, .032);
          this._hit('taiko', t, 1.45, .129, 1, .218, 1.97);
          this._tone('silk', t, 1230 * vary, 273, .126, .034, 1, .014, .069);
          break;
        }
        case 'counter':
          // A bright, rising metal ring cuts through the falling dash sound.
          this._hit('bell', t, 1.62, .226, 1, .392, .66);
          this._hit('wood', t, 1.16, .157, 1, .112);
          this._rush(t + .013, 440, 4730, .214, .104, side, .031);
          this._chime(t + .081, 10, .153, 2 - side, .45);
          break;
        case 'thunder':
          this._rush(t, 6410, 511, .135, .163, side, .002);
          this._rush(t + .018, 3950, 131, .327, .126, 2 - side, .004);
          this._hit('taiko', t + .029, .68, .212, 1, .62, 2.72);
          break;
        case 'launch':
          this._rush(t, 290, 2980, .619, .133, 1, .094);
          this._tone('silk', t, 124, this._note(0), .382, .081, 0, .068, .206);
          this._hit('taiko', t, .88, .157, 1, .41, 1.67);
          this._chime(t + .185, 7, .147, 2, .64);
          break;
        case 'roar':
          this._hit('dragon', t, vary * (.91 + this.strikes * .045), .263);
          this._rush(t, 190, 1360, .83, .137, 2, .14);
          this._hit('taiko', t + .027, .69, .168, 1, .73, 1.45);
          break;
        case 'kite':
          this._hit('wood', t, .72, .15, 2, .18);
          this._tone('bow', t, 174, 512, .36, .084, 2, .052, .12);
          break;
        case 'cutThread':
          this._pluck(t, 10, .143, 2, .28);
          break;
        case 'warning':
          // Two ascending strikes and an intake of breath before the fire.
          this._hit('wood', t, .64, .16);
          this._chime(t, 5, .199, 2, .44);
          this._chime(t + .36, 8, .221, 2, .55);
          this._tone('bow', t + .246, 138, 329, .81, .073, 2, .28, .136);
          this._rush(t + .33, 340, 4550, .72, .095, 2, .31);
          break;
        case 'flame':
          this._hit('taiko', t, .99, .221, 1, .7, 2.4);
          this._rush(t, 2860, 371, .71, .137, 2, .009);
          this._rush(t + .08, 2190, 135, .92, .202, 0, .107);
          this._tone('bow', t, 144, 41, .58, .087, 1, .014, .325);
          break;
        case 'wall':
          this._hit('wood', t, .83, .095);
          this._rush(t, 831, 2640, .36, .085, side, .096);
          this._pluck(t, 2, .109, 1, .45);
          this._chime(t + .132, 5, .11, 1, .51);
          break;
        case 'windup':
          this._hit('wood', t, value === 'sweep' ? .48 : .8, .145, 2, .22);
          if (value === 'sweep') this._rush(t, 154, 1035, .46, .13, 2, .13);
          break;
        case 'ready':
        case 'timing':
          this._chime(t, type === 'ready' ? 10 : 7, .164, 1, .19);
          break;
        case 'dojoStrike':
          this._rush(t, 2060, 116, .26, .185, 2, .018);
          break;
        case 'hit':
        case 'hurt':
          this._hit('taiko', t, type === 'hit' ? 1.37 : .68, .18, 1, .41, 1.85);
          if (type === 'hurt') this._pluck(t, -7, .17, 0, .43);
          break;
        case 'parry':
          this._hit('bronze', t, 1.25, .14, 1, .63);
          this._chime(t + .03, 8, .15, 2, .76);
          break;
        case 'twin':
          this._pluck(t, 5, .165, 0, .38);
          this._pluck(t + .064, 8, .164, 2, .49);
          break;
        case 'focus':
          this._chime(t + .09, 6 + value * 2, .14, 1, .55);
          break;
        case 'splitter':
          this._rush(t, 261, 3260, .33, .16, 1, .066);
          this._hit('taiko', t + .08, .6, .225, 1, .71, 2.25);
          this._chime(t + .12, 5, .157, 2, 1.17);
          break;
        case 'blade':
          this._rush(t, 4310, 226, .287, .14, 1, .022);
          this._tone('silk', t, 1790, 310, .16, .05, 0, .009, .09);
          this._hit('bell', t + .022, 1.36, .088, 2, .25, 1.71);
          break;
        case 'block':
          this._hit('wood', t, .66, .107, 1, .126);
          this._tone('silk', t, 533, 192, .127, .066, 2, .007, .069);
          break;
        case 'chip':
          this._hit('wood', t, 1.45, .102);
          this._chime(t, value === 2 ? 5 : 7, .159, 2, .32);
          break;
        case 'strike': {
          const d = [0, 3, 5, 8][this.strikes];
          this._hit('taiko', t, .91, .25, 1, .53, 2.33);
          this._hit('wood', t, .48, .165, 1, .164);
          this._rush(t, 4620, 618, .368, .137, 1, .015);
          this._chime(t, d, .213, 1, .83);
          this._chime(t + .117, d + 2, .159, side, .72);
          this._pluck(t + .215, d, .163, 1, .57);
          break;
        }
        case 'freedom':
          this._rush(t, 1440, 242, .77, .095);
          this._tone('silk', t, 162, 165, 1.8, .083, 1, .22, .94);
          this._tone('reed', t, 478, 494, 1.37, .055, 2, .18, .61);
          [0, 2, 3, 5, 7, 8].forEach((d, i) => this._chime(t + .067 * i, d, .147, i % 3, .88));
          break;
        case 'land': {
          const weight = Math.min(1, Math.max(.14, Math.abs(value || 200) / 880));
          this._hit('wood', t, .51 * vary, .085 * weight);
          this._hit('taiko', t, 1.56 * vary, .151 * weight, 1, .21, 1.33);
          this._rush(t, 1270, 507, .099, .062 * weight, 1, .008);
          break;
        }
        case 'flock': {
          // Answer the triggering pickup with a short, rising koto and bell
          // figure. Each new tail lifts the same call to a higher register.
          const root = value >= 30 ? 5 : value >= 15 ? 3 : 0;
          this._pluck(t + .018, root, .155, 0, .34);
          this._chime(t + .097, root === 3 ? 5 : root + 3, .147, 2, .39);
          this._chime(t + .176, root + 5, .164, 1, .52);
          break;
        }
        case 'escort':
          this._pluck(t, 7, .117, 0, .32);
          break;
        case 'rescue':
          this._chime(t, 10, .123, 1, .64);
          this._chime(t + .124, 13, .117, 2, .72);
          break;
        case 'ward':
          this._pluck(t, 3, .108, side, .31);
          break;
        case 'gale':
          this._rush(t, 520, 4930, .43, .104, side, .08);
          this._chime(t + .083, 12, .104, 1, .39);
          break;
        case 'mote':
          this.chain = t - prev < .57 ? (this.chain + 1) % 5 : 0;
          this._chime(t, [5, 7, 8, 10, 12][this.chain], .138, 1, this.index === 3 || flying ? .44 : .68);
          if (!flying) this._hit('wood', t, 1.78 * vary, .041, side, .082);
          break;
        case 'crystal':
          // In flight each refill lands on top of a dash and a mote run.
          if (!flying) this._rush(t, 5700, 1473, .214, .068, side, .009);
          this._chime(t, 8, .157, 1, flying ? .38 : .86);
          this._chime(t + .07, 13, .109, side, flying ? .33 : .81);
          break;
        case 'seal':
          this._rush(t, 290, 3380, .54, .053, 1, .19);
          [3, 5, 7, 8, 10].forEach((d, i) => this._chime(t + i * .089, d, .167, [1, 2, 0, 2, 1][i], .93));
          this._pluck(t + .355, 0, .192);
          break;
        case 'checkpoint':
          // The dragon's entrance supplies the attack on the battlements.
          if (this.index !== 3) {
            this._hit('wood', t, .49, .14);
            this._pluck(t + .126, 3, .159, 1, .93);
          }
          this._chime(t, 0, .175, 1, 1.05);
          this._chime(t + .27, 5, .164, 1, .87);
          break;
        case 'spring':
          this._rush(t, 423, 2540, .402, .106, 1, .061);
          this._tone('reed', t, 153, this._note(8), .29, .062, 1, .021, .135);
          this._pluck(t + .21, 8, .116, side);
          break;
        case 'fall':
          this._rush(t, 1455, 166, .38, .144, side, .019);
          for (let i = 0; i < (this.index === 3 ? 2 : 3); i++) this._hit('wood', t + .057 * i, .55 - .11 * i, .077, side);
          break;
        case 'death':
          this._rush(t, 2010, 107, .54, .126);
          this._tone('silk', t, 369, 53, .451, .101, 1, .019, .23);
          this._hit('taiko', t, .73, .147, 1, .74, 1.45);
          break;
        case 'respawn':
          this._rush(t, 226, 2923, .29, .094);
          this._pluck(t, 3, .127);
          this._chime(t + .099, 5, .105, side);
          break;
        case 'win':
        case 'defeat':
        case 'goal': {
          if (this.finished) return;
          this.finished = true;
          this._hush();
          if (this.boutIndex >= 0) {
            const phrase = type === 'defeat' ? [3, 1, -2] : [0, 3, 5, 8];
            phrase.forEach((n, i) => this._pluck(t + i * .121, n, .17));
            if (type === 'goal') this._chime(t + .41, 10, .14);
            break;
          }
          if (this.index === 6) {
            // A final answer in unison, then let the violin finish alone.
            this._hit('taiko', t, .85, .205, 1, .76, 1.49);
            this._hit('bronze', t, this._note(-5) / 220, .142, 1, 2.28);
            [3, 4, 5, 7, 8].forEach((d, i) => this._chime(t + .144 * i, d, .159, i % 3));
            this._sing('reed', t + .553, 3, .76, .065, 2);
            this._sing('violin', t + 1.02, 5, 1.65, .083, 0);
            this._tone('silk', t + .216, 82, 82.4, 2.21, .081, 1, .239, .813);
            break;
          }
          if (this.index === 3) {
            // Final gate. A fanfare spanning three octaves answers the
            // opening call of the storm in its now-unclouded major key.
            this.score = dawn;
            this._hit('taiko', t, .87, .205, 1, .98, 1.48);
            this._tone('bow', t, 82, 82.4, 2.6, .086, 1, .19, .81);
            this._tone('silk', t + .28, 247, 246, 2.28, .059, 0, .39, .79);
            [0, 3, 5, 7, 8].forEach((d, i) => this._pluck(t + i * .121, d, .192, i % 3));
            [7, 5, 3, 5, 8, 10].forEach((d, i) => this._chime(t + .73 + i * .173, d, .18, i % 3));
            this._tone('reed', t + 1.566, 636, 660, 1.17, .061, 2, .116, .57);
            this._hit('taiko', t + 1.59, .8, .15, 1, .97, 1.62);
            break;
          }
          this._rush(t, 319, 2604, 1.28, .057, 1, .46);
          this._hit('taiko', t, .82, .195, 1, 1.12, 1.46);
          const notes = type === 'win' || this.index === 2 ? [0, 3, 5, 7, 8, 10, 8, 10] : [0, 3, 5, 8, 10];
          notes.forEach((d, i) => this._chime(t + i * .133, d, .179, i % 3));
          this._pluck(t + .67, -5, .209);
          this._chime(t + 1.02, 5, .134);
          break;
        }
      }
    }
  }

  globalThis.KazeAudio = KazeAudio;
})();
