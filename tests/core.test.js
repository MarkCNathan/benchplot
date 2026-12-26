const {test} = require('node:test');
const assert = require('node:assert/strict');
const {parse, readings, fit, derive, transforms} = require('../core.js');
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
test('empty rows retain source row numbers and partial pairs fail', () => {
  assert.equal(readings(linear,[['',''],[1,2]])[0].row,2);
  assert.throws(() => readings(linear,[[1,'']]),/Row 1/);
  assert.throws(() => fit([]), /two complete/);
  assert.throws(() => fit(readings(linear,[[2,4],[2,5]])),/distinct/);
});
test('paste accepts common delimiters and scientific notation', () => {
  assert.deepEqual(parse('1,2\r\n 3  4\n5;6\n7\t-8e-3'),[['1','2'],['3','4'],['5','6'],['7','-8e-3']]);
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
