const {test} = require('node:test');
const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const {execFileSync} = require('node:child_process');
const {readings, fit, derive} = require('../core.js');
const presets = require('../experiments.js');

const pendulum = presets.find(p => p.id === 'pendulum');
const near = (got, expected, tolerance = 1e-12) =>
  assert.ok(Math.abs(got - expected) < tolerance, `${got} vs ${expected}`);

test('timing lesson accepts only its simulated range', () => {
  assert.equal(pendulum.timingExample(179), null);
  assert.equal(pendulum.timingExample(221), null);
  assert.equal(pendulum.timingExample(180.5), null);
  assert.deepEqual(pendulum.timingExample(210), [[25,10],[100,21],[225,30]]);
});

test('all 41 timing settings match the hand-derived fit', () => {
  for (let tenths = 180; tenths <= 220; tenths++) {
    const t = tenths / 10;
    const d = (t / 10) ** 2 - 4;
    const model = fit(readings(pendulum, pendulum.timingExample(tenths)));
    const slope = 4 - 4 * d / 49;
    near(model.slope, slope);
    near(model.intercept, 3 * d / 7);
    near(derive(pendulum, model).value, 4*Math.PI**2/slope);
    const total = 1 + (4+d)**2 + 81 - (14+d)**2/3;
    near(model.r2, 1 - (32*d*d/49)/total);
    [-20, 32, -12].forEach((coefficient, i) =>
      near(model.residuals[i], coefficient * d / 49));
  }
});

test('lesson handoff uses a fresh isolated tab', () => {
  const html = readFileSync(__dirname + '/../labs/timing.html', 'utf8');
  const handoffs = [...html.matchAll(/<a\b[^>]*id="(?:notebook|inspect)"[^>]*>/g)].map(match => match[0]);
  assert.equal(handoffs.length, 2);
  handoffs.forEach(link => {
    assert.match(link, /href="\.\.\/index\.html"/);
    assert.match(link, /target="_blank"/);
    assert.match(link, /rel="noopener"/);
  });
});

test('portable builds contain every local dependency', () => {
  execFileSync(process.execPath, ['bundle.mjs'], {cwd:__dirname + '/..'});
  const app = readFileSync(__dirname + '/../Benchplot.html', 'utf8');
  const lesson = readFileSync(__dirname + '/../TimingLab.html', 'utf8');
  for (const html of [app, lesson]) {
    assert.doesNotMatch(html, /<script src=/);
    assert.doesNotMatch(html, /rel="stylesheet"/);
    assert.doesNotMatch(html, /__CF\$cv|cdn-cgi/);
    assert.match(html, /href="#lesson" target="_blank" rel="noopener"/);
    assert.equal(html.match(/href="#notebook" target="_blank" rel="noopener"/g).length, 2);
    assert.doesNotMatch(html, /href="(?!#|https:)/);
    assert.match(html, /id="downloadApp" hidden href="https:\/\/github\.com\/MarkCNathan\/benchplot\/releases\/latest\/download\/Benchplot\.html"/);
    assert.match(html, /#timing=/);
    assert.match(html, /MIT License/);
    assert.equal(html.match(/const Benchplot =/g).length, 1);
  }
});
