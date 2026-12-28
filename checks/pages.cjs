const assert = require('node:assert/strict');
const {existsSync, readFileSync} = require('node:fs');
const {resolve} = require('node:path');

const root = resolve(process.argv[2] || '_site');
const required = [
  'index.html', 'Benchplot.html', 'core.js', 'experiments.js', 'LICENSE',
  'labs/timing.html', 'labs/timing.css', 'labs/timing.js', 'labs/spring.html'
];
for (const file of required) assert.ok(existsSync(resolve(root, file)), 'Missing site file: ' + file);

assert.deepEqual(
  readFileSync(resolve(root, 'index.html')),
  readFileSync(resolve(root, 'Benchplot.html')),
  'The home page must be the same tested notebook as the download.'
);
const timing = readFileSync(resolve(root, 'labs/timing.html'), 'utf8');
for (const file of ['timing.css', '../experiments.js', '../core.js', 'timing.js']) {
  assert.ok(existsSync(resolve(root, 'labs', file)), 'Timing lab dependency is missing: ' + file);
}
assert.match(timing, /href="\.\.\/index\.html"/);
const spring = readFileSync(resolve(root, 'labs/spring.html'), 'utf8');
assert.match(spring, /href="\.\.\/index\.html"/);
assert.doesNotMatch(spring, /benchplot-lab-7gn\.ruddychutney512\.chatgpt\.site/);
console.log('PASS site package contains the tested notebook and local lesson assets.');
