// Run with: node build.cjs
// The development page stays usable over file://. The release needs only this HTML.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { Script, runInNewContext } = require('node:vm');

const read = (file, encoding) => fs.readFileSync(path.join(__dirname, file), encoding);
const text = file => read(file, 'utf8').replace(/\r\n/g, '\n');
const assets = new Set();

function webp(name) {
  const file = 'art/' + name + '.webp';
  const data = read(file);
  assert.equal(data.toString('ascii', 0, 4), 'RIFF', file);
  assert.equal(data.toString('ascii', 8, 12), 'WEBP', file);
  assert.equal(data.readUInt32LE(4) + 8, data.length, 'Incomplete ' + file);
  assert(!assets.has(name), 'Duplicate image in the bundle: ' + file);
  assets.add(name);
  return 'data:image/webp;base64,' + data.toString('base64');
}

const images = Object.fromEntries(['day', 'dusk', 'moon', 'cliff', 'tree', 'storm', 'dragon', 'ward', 'sunrise', 'guardian',
  'tide', 'forge', 'stars', 'courier', 'fleet', 'home',
  ...fs.readdirSync(path.join(__dirname,'art')).filter(f=>/^film-[a-z]+\.webp$/.test(f)).map(f=>f.slice(0,-5))]
  .map(key => [key, webp(key)]));
const scripts = new Set();
let styles = 0;

// Use callback replacements so that dollar sequences in JS and CSS stay literal.
const html = text('index.html')
  .replace(/<link\b[^>]*>/gi, tag => {
    if (/\bhref="data:/i.test(tag)) return tag;
    const match = tag.match(/\bhref="(src\/[\w.-]+\.css)"/i);
    assert(match && /\brel="stylesheet"/i.test(tag), 'Unsupported link: ' + tag);
    const css = text(match[1]);
    assert(!/<\/style\b|@import\b|url\((?!\s*["']?(?:data:|#))/i.test(css),
      'Check the inline stylesheet for external resources or closing tags');
    styles++;
    return '<style>\n' + css + '\n</style>';
  })
  .replace(/<img\b[^>]*>/gi, tag => {
    if (/\bsrc="data:/i.test(tag)) return tag;
    const match = tag.match(/\bsrc="art\/([\w.-]+)\.webp"/i);
    assert(match, 'Unsupported image: ' + tag);
    return tag.replace(match[0], () => 'src="' + webp(match[1]) + '"');
  })
  .replace(/<script\b[^>]*>\s*<\/script>/gi, tag => {
    const match = tag.match(/^<script\s+src="(src\/[\w.-]+\.js)"\s*>/i);
    assert(match, 'Unsupported script: ' + tag);
    const file = match[1];
    assert(!scripts.has(file), 'Duplicate script: ' + file);
    scripts.add(file);
    const js = text(file);
    assert(!/<\/script\b/i.test(js), 'Escape literal closing script tags in ' + file);
    new Script(js, { filename: file }); // Check classic-script syntax without running it.
    const prefix = file === 'src/main.js'
      ? '<script>window.KAZE_ART = ' + JSON.stringify(images) + ';</script>\n'
      : '';
    return prefix + '<script>\n' + js + '\n</script>';
  });

assert(styles > 0 && scripts.has('src/main.js'), 'Missing stylesheet or main script');
for (const name of ['film-voices','film-score','film-art','film-crane','film-run','film-sea','film-embrace','film-intro','film-home',
  'film-ascent','film-guardian','film-signal','story','paths','journeys','choices','routefx','routefx-art','escort','beats','traces',
  'ren-physics','ren','ren-art-sea','ren-art-rail','ren-art','ember','fleet','companions','film-harbor',
  'wind','wind-world','wind-film','dojo','dojo-art','dojo-ui']) {
  assert(scripts.has('src/'+name+'.js'), 'Missing runtime script ' + name);
}
const dialogue = {};
runInNewContext(text('src/film-score.js'),dialogue);
for(const i of [0,7])assert(dialogue.KazeScore[i].length>1000,'Missing film score '+i);
runInNewContext(text('src/film-voices.js'), dialogue);
for (const [key] of dialogue.KazeLines.flat()) {
  const voice = dialogue.KazeVoices[key];
  assert(voice?.data && voice.duration > 0 && voice.mouth, 'Incomplete voice track ' + key);
}
assert(assets.has('title') && assets.has('logo'), 'Missing title illustration or logo');
assert(!/<script\b[^>]*\ssrc\s*=/i.test(html), 'Unbundled script source');

const output = path.join(__dirname, 'outputs', 'KAZE.html');
fs.mkdirSync(path.dirname(output), { recursive: true });
fs.writeFileSync(output, html, 'utf8');
const bytes = fs.statSync(output).size;
assert.equal(bytes, Buffer.byteLength(html), 'Incomplete HTML output');
console.log('Built ' + output + ' (' + bytes.toLocaleString('en-US') + ' bytes, ' +
  scripts.size + ' scripts, ' + assets.size + ' images)');
