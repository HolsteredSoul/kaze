'use strict';

const assert = require('node:assert/strict');
require('../src/beats.js');
const {result, ending} = globalThis.KazeBeats;
const choices = ['neutral', 'beacon', 'gale'];
const flags = [false, true];

function line(text) {
  assert.match(text, /^[^<>\r\n]{1,96}$/);
  assert.equal(text.trim(), text);
  assert.doesNotMatch(text, /\b(undefined|null|NaN)\b/);
  return text;
}

// A replay passes the entire journey, even when clearing an earlier chapter.
for (const sash of choices) {
  for (const aid of choices) {
    const start = Object.freeze({sash, aid, helped:false, signal:false, answered:false, rescued:false});
    const miss = line(result(3, start));
    const win = line(result(3, {...start, helped:true}));
    assert.notEqual(miss, win);
    const gift = aid === 'gale' ? (sash === 'beacon' ? /smoke/i : /shutter/i)
      : (sash === 'gale' ? /pennant/i : /lamp/i);
    assert.match(win, gift);
    assert.match(win, aid === 'gale' ? /dragon/i : /famil/i);
    assert.doesNotMatch(miss, /\b(followed|cleared|opened|saw|led|safe)\b/i);
    for (const helped of flags) {
      const fog = line(result(4, {...start, helped}));
      const sent = line(result(4, {...start, helped, signal:true}));
      assert.notEqual(fog, sent);
      assert.match(sent, /rang|chimed/i);
      assert.doesNotMatch(fog, /rang|chimed/i);
      for (const text of [miss, win, sent, fog]) assert.doesNotMatch(text, /knock|boat|skiff|answer/i);
      for (const signal of flags) for (const answered of flags) for (const rescued of flags) {
        const world = Object.freeze({sash, aid, helped, signal, answered, rescued});
        assert.equal(result(3, world), helped ? win : miss);
        assert.equal(result(4, world), signal ? sent : fog);
        assert.match(line(result(5, world)), /coal/);
        for (const stage of [0, 1, 2, 6]) assert.equal(result(stage, world), '');
        const coda = ending(world);
        if (!signal && !answered && !rescued) assert.equal(coda, '');
        else line(coda);
        assert.equal(/bell/i.test(coda), signal, coda);
        if (answered) assert.match(coda, /two knocks|knocked twice/i);
        else assert.doesNotMatch(coda, /knock/i);
        assert.equal(/boat|skiff/i.test(coda), rescued, coda);
      }
    }
  }
}
console.log('IV–VI replay callbacks and the signal, rail and rescue endings passed.');
