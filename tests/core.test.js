const {test} = require('node:test');
const assert = require('node:assert/strict');
const {parse, sourceLines, readings, examples, fit, derive, transforms} = require('../core.js');
const presets = require('../experiments.js');
const preset = id => presets.find(p => p.id === id);
const linear = preset('linear');
function near(got, expected, tolerance = 1e-9) {
  assert.ok(Number.isFinite(got) && Math.abs(got-expected)<tolerance, got + ' vs ' + expected);
}
function compute(id, rows, force = false) {
  const p = preset(id);
  return derive(p,fit(readings(p, rows), force));
}

test('pendulum converts cm and ten swings before squaring', () => {
  near(compute('pendulum', [[25,10],[100,20],[225,30]]).value, Math.PI**2);
});
test('pendulum period uses the entered whole number of swings', () => {
  const p = preset('pendulum');
  const ten = readings(p, [[25,10],[100,20],[225,30]], {cycleCount:10});
  const twenty = readings(p, [[25,20],[100,40],[225,60]], {cycleCount:20});
  assert.deepEqual(twenty.map(point => point.y), ten.map(point => point.y));
  near(derive(p,fit(twenty)).value, Math.PI**2);
  near(derive(p,fit(readings(p, [[25,10],[100,20],[225,30]]))).value, Math.PI**2);
  assert.deepEqual(readings(p, examples(p,20), {cycleCount:20}).map(({x,y}) => ({x,y})),
    readings(p, examples(p,10), {cycleCount:10}).map(({x,y}) => ({x,y})));
  assert.deepEqual(examples(p,20).map(row => row[1]), ['18.1','21.92','25.64','28.24','31.22','33.46','36.1','38.04']);
  for (const cycleCount of [0,-1,1.5,NaN,Infinity,Number.MAX_SAFE_INTEGER+1]) {
    assert.throws(() => readings(p, [[25,10],[100,20]], {cycleCount}), /positive whole number/);
    assert.throws(() => examples(p, cycleCount), /positive whole number/);
  }
});
test('resistance is volts per ampere, including an offset', () => {
  near(compute('ohm', [[0,0.2],[10,1.2],[20,2.2]]).value, 100);
});
test('spring uses extension and weight in SI', () => {
  near(compute('spring', [[0,0],[1,10],[3,30]]).value,9.81);
});
test('exponential decay returns a positive time constant', () => {
  near(compute('rc', [0,1,2].map(t => [t,5*Math.exp(-t/4)])).value,4);
  assert.throws(() => compute('rc',[[0,1],[1,0]]),/positive/);
});
test('unexpected slope sign is not reported as a physical quantity', () => {
  assert.equal(compute('pendulum',[[25,20],[50,10]]),null);
  assert.equal(compute('ohm',[[0,1],[1,0]]),null);
  assert.equal(compute('rc',[[0,1],[1,2]]),null);
  near(compute('linear',[[0,1],[1,0]]).value,-1);
});
test('free line, residual signs, centred R² and slope SE', () => {
  const f = fit(readings(linear,[[1,1],[2,3],[3,2]]));
  near(f.slope,0.5);
  near(f.intercept,1);
  near(f.r2,0.25);
  near(f.se, Math.sqrt(0.75));
  assert.deepEqual(f.residuals,[-0.5,1,-0.5]);
});
test('inverse slope propagates standard error', () => {
  const d = derive(preset('pendulum'),{slope:4, se:0.4});
  near(d.value,Math.PI**2);
  near(d.error,Math.PI**2/10);
});
test('constrained fit uses one parameter and can have negative R²', () => {
  const f = fit(readings(linear,[[1,9],[2,10]]),true);
  near(f.slope,5.8);
  near(f.intercept,0);
  near(f.se,1.6);
  assert.ok(f.r2 < 0);
});
test('constant response and two-point errors are explicitly undefined', () => {
  const f = fit(readings(linear,[[0,2],[1,2]]));
  assert.equal(f.r2,null);
  assert.equal(f.se,null);
});
test('flat voltage cannot imply an RC decay time or a nonzero resistance', () => {
  for (const [id, xs, voltage] of [['rc', [0.1, 0.2, 0.3], 1.4], ['ohm', [10, 20, 30], 0.1]]) {
    const p = preset(id);
    const points = readings(p, xs.map(x => [x, voltage]));
    const f = fit(points);
    assert.equal(f.slope, 0);
    assert.equal(f.intercept, points[0].y);
    assert.equal(f.r2, null);
    assert.equal(f.se, 0);
    assert.deepEqual(f.residuals, [0, 0, 0]);
    assert.equal(derive(p, f), null);
  }
});
test('a flat response still has a slope when forced through zero', () => {
  const f = fit(readings(linear, [[1, 0.1], [2, 0.1], [3, 0.1]]), true);
  near(f.slope, 0.6 / 14);
  assert.equal(f.intercept, 0);
  assert.equal(f.r2, null);
  near(f.residuals[2], 0.1 - 3 * f.slope);
});
test('two distinct readings fit exactly even if the midpoint rounds to an endpoint', () => {
  const base = 2 ** 53;
  for (const [rows, slope] of [
    [[[base, 1], [base + 2, 2]], 0.5],
    [[[1, base], [2, base + 2]], 2]
  ]) {
    const f = fit(readings(linear, rows));
    assert.equal(f.slope, slope);
    assert.equal(f.r2, 1);
    assert.deepEqual(f.residuals, [0, 0]);
    for (const [x, y] of rows) assert.equal(f.predict(x), y);
  }
});
test('a real tiny negative slope still yields an RC time constant', () => {
  const result = compute('rc', [[0, 1], [1e20, Math.exp(-1)], [2e20, Math.exp(-2)]]);
  near(result.value / 1e20, 1);
});
test('symmetric non-flat voltages have no net decay, regardless of row order', () => {
  const rc = preset('rc');
  for (const rows of [
    [[0, 5], [0.1, 4.99], [0.2, 5]],
    [[0.1, 5], [0.2, 4.99], [0.3, 5]],
    [[100.1, 5], [100.2, 4.99], [100.3, 5]],
    [[1700000000, 5], [1700000000.1, 4.99], [1700000000.2, 5]],
    [[5.00e21, 4.617], [5.01e21, 2.558], [5.02e21, 4.617]],
    [[0, 1.2], [1, 1.1], [2, 1], [3, 1.1], [4, 1.2]]
  ]) {
    for (let i = 0; i < rows.length; i++) {
      const rotated = rows.slice(i).concat(rows.slice(0, i));
      for (const order of [rotated, [...rotated].reverse()]) {
        const f = fit(readings(rc, order));
        assert.equal(f.slope, 0);
        assert.equal(f.r2, 0);
        assert.ok(f.se > 0);
        assert.equal(derive(rc, f), null);
      }
    }
  }
});
test('a small imbalance after cancellation still contributes to the slope', () => {
  // For these x values the free slope is (y3 − y1) / 2.
  for (const values of [[1, 0, 1.0000000000000002], [1.0000000000000002, 0, 1]]) {
    const rows = values.map((y,i) => [i - 1, y]);
    const sign = values[2] > values[0] ? 1 : -1;
    for (const origin of [false, true]) {
      for (const order of [rows, [...rows].reverse()]) {
        const f = fit(readings(linear, order), origin);
        near(f.slope * 1e16, sign, 1e-12);
      }
    }
  }
});
test('a rounding warning preserves small residuals and depends on the scale of y', () => {
  const rows = [[0,0],[10,1],[20,2],[30,3]];
  const ohm = fit(readings(preset('ohm'), rows));
  assert.ok(ohm.nearRoundoff);
  assert.ok(ohm.residuals.some(r => r !== 0));
  assert.ok(ohm.se > 0);
  assert.equal(fit(readings(linear, rows)).nearRoundoff, false);
  const small = fit(readings(linear, [[0,0],[1,2e-16],[2,3e-16]]));
  assert.equal(small.nearRoundoff, false);
  const shifted = fit(readings(linear, [[0,10],[1,11],[2,12.00001]]));
  assert.equal(shifted.nearRoundoff, false);
});
test('underflow during a unit conversion cannot silently give zero', () => {
  assert.throws(() => readings(preset('pendulum'), [[10,'1e-200']]), /out of range/);
  assert.throws(() => readings(preset('ohm'), [['5e-324',1]]), /out of range/);
  assert.equal(readings(preset('rc'), [[0,1]])[0].y, 0);
  assert.equal(readings(preset('spring'), [[0,0]])[0].y, 0);
});
test('empty rows retain source row numbers and partial pairs fail', () => {
  assert.equal(readings(linear,[['',''],[1,2]])[0].row,2);
  assert.throws(() => readings(linear,[[1,'']]),/Row 1/);
  assert.throws(() => fit([]), /two complete/);
  assert.throws(() => fit(readings(linear,[[2,4],[2,5]])),/distinct/);
});
test('paste accepts common delimiters and scientific notation', () => {
  assert.deepEqual(parse('1,2\r\n 3  4\n5;6\n7\t-8e-3'),[['1','2'],['3','4'],['5','6'],['7','-8e-3']]);
});
test('paste reports the original line after a leading blank', () => {
  assert.throws(() => parse('\n1 bad'), /Check line 2\./);
});
test('paste reports the original line after blank or whitespace-only lines', () => {
  assert.throws(() => parse('1 2\n\n3 bad'), /Check line 3\./);
  assert.throws(() => parse('1 2\n \t \n3 bad'), /Check line 3\./);
});
test('paste counts each Windows line ending once, including blank lines', () => {
  assert.throws(() => parse('\r\n1 2\r\n\r\n3 bad'), /Check line 4\./);
});
test('measurement errors from pasted rows retain their source line numbers', () => {
  const text = '25 10\r\n\r\n100 -20';
  const rows = parse(text);
  assert.deepEqual(sourceLines(text), [1, 3]);
  assert.throws(() => readings(preset('pendulum'), rows, {}, sourceLines(text)), /Row 3 · 10 swings \(s\) must be positive\./);
  assert.deepEqual(parse('25 10\n\n100 20'), [['25', '10'], ['100', '20']]);
  const commaText = '25,0\t10,0\r\n\r\n100,0\t-20,0';
  assert.deepEqual(sourceLines(commaText, true), [1, 3]);
  assert.throws(() => readings(preset('pendulum'), parse(commaText, true), {}, sourceLines(commaText, true)), /Row 3 · 10 swings \(s\) must be positive\./);
});
test('blank lines contribute neither readings nor rows toward the paste limit', () => {
  assert.deepEqual(parse('\n1 2\n   \n3,4\n'), [['1','2'],['3','4']]);
  const full = '1 2\n\n'.repeat(500);
  assert.equal(parse(full).length, 500);
  assert.throws(() => parse(full + '3 4'), /Provide 1 to 500 rows/);
  assert.throws(() => parse('\n  \n'), /Provide 1 to 500 rows/);
});
test('decimal-comma paste is opt-in and normalizes tab-delimited spreadsheet cells', () => {
  const text = '1,5\t2,75\r\n3,5\t7,25';
  const rows = parse(text, true);
  assert.deepEqual(rows, [['1.5','2.75'],['3.5','7.25']]);
  const result = fit(readings(linear, rows));
  near(result.slope, 2.25);
  near(result.intercept, -0.625);
  assert.deepEqual(parse(' -2,5\t+3\r\n0\t-4,25', true), [['-2.5','+3'],['0','-4.25']]);
  assert.deepEqual(parse('1,2'), [['1','2']]);
  assert.throws(() => parse(text), /Check line 1/);
  assert.throws(() => readings(preset('pendulum'), parse('-1,5\t2', true)), /positive/);
});
test('decimal-comma paste rejects malformed second rows and mixed conventions', () => {
  for (const row of ['1,2', '1,2\t2,3\t4', '\t2,3', '1,2\t', '\t', '1.5\t2,3',
    '1,2\t2.3', '1.234,5\t2', '1 234,5\t2', '1,234,5\t2', '1,2\t=3', '1,2e999\t3']) {
    assert.throws(() => parse('1,5\t2,75\n' + row, true), /Check line 2/, row);
  }
});
test('malformed input is rejected without dropping any bad cells', () => {
  for (const s of ['x,y','1,,2','1,','0x20 2','1 Infinity','1e999 2','1,=5+6','1 2 3','1\t2\t','1 2\n'.repeat(501)]) {
    assert.throws(() => parse(s),Error);
  }
});
test('unique preset keys and known transforms', () => {
  assert.equal(new Set(presets.map(p => p.id)).size,presets.length);
  for (const p of presets) {
    assert.match(p.id,/^[a-z][a-z0-9-]*$/);
    for (const field of ['columns','axes','transform','positive']) assert.equal(p[field].length,2);
    p.transform.forEach(t => assert.ok(Object.hasOwn(transforms,t)));
    assert.ok(Number.isFinite(p.factor) && p.factor !== 0);
  }
});
for (const p of presets) test(p.name + ' sample provides a usable result', () => {
  const d = compute(p.id,p.example);
  assert.ok(Number.isFinite(d.value) && Number.isFinite(d.error));
});

test('NIST NoInt2 uses the same slope but a different R² baseline', () => {
  // Three generated pairs in x,y order. See docs/verification.md for the derivation.
  const result = fit(readings(linear, [[4,3],[5,4],[6,4]]), true);
  near(result.slope, 8/11, 1e-14);
  near(result.se, Math.sqrt((3/11)/(2*77)), 1e-14);
  near(result.r2, 13/22, 1e-14);
  [1,4,-4].forEach((r,i) => near(result.residuals[i], r/11, 1e-14));
});
