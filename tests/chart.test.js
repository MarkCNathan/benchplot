const {test} = require('node:test');
const assert = require('node:assert/strict');
const {axisScale} = require('../chart.js');

function checkTicks(scale) {
  const {ticks} = scale;
  assert.ok(ticks.length >= 2);
  for (let i = 0; i < ticks.length; ++i) {
    const {at, text} = ticks[i];
    assert.ok(Number.isFinite(at) && at >= 0 && at <= 1);
    assert.ok(Number.isFinite(Number(text)));
    if (i) {
      assert.ok(at > ticks[i - 1].at);
      assert.ok(Number(text) > Number(ticks[i - 1].text));
    }
  }
}

test('short timestamp runs use a labelled offset without changing positions', () => {
  const x = [0, 1, 2, 3];
  const normal = axisScale(x, 8);
  assert.equal(normal.title('Time (s)'), 'Time (s)');
  for (const start of [1700000000, 1760000000000, -1700000000]) {
    const scale = axisScale(x.map(t => start + t), 8);
    assert.equal(scale.title('Time (s)'), 'Time (s) − ' + (start < 0 ? '(' + start + ')' : start));
    checkTicks(scale);
    assert.deepEqual(scale.ticks, normal.ticks);
    for (const t of x) assert.equal(scale.position(start + t), normal.position(t));
  }
});

test('readings separated by one representable step retain both plot margins', () => {
  const base = 2 ** 53;
  const s = axisScale([base, base + 2], 10);
  checkTicks(s);
  assert.ok(s.position(base) > 0 && s.position(base) < 0.1);
  assert.ok(s.position(base + 2) < 1 && s.position(base + 2) > 0.9);
});

test('small differences at a nonzero baseline have distinct ticks, including on narrow graphs', () => {
  for (const count of [2, 4, 6, 9, 12]) {
    for (const values of [[20.12345678, 20.12345679, 20.12345682], [1, 1.000000001], [1e-6, 1.000001e-6]]) {
      const s = axisScale(values, count);
      checkTicks(s);
      const positions = values.map(s.position);
      assert.equal(new Set(positions).size, values.length);
      assert.ok(positions.every(q => q > 0 && q < 1));
    }
  }
});

test('constant values and residuals with a zero baseline keep their original labels', () => {
  for (const values of [[0, 0], [7, 7], [-2, -2], [-1e-16, 0, 2e-16], [-1e28, 1e28]]) {
    const s = axisScale(values, 7);
    assert.equal(s.title('Residual'), 'Residual');
    checkTicks(s);
    if (values[0] === values[1]) assert.ok(Math.abs(s.position(values[0]) - .5) < 1e-12);
  }
});
