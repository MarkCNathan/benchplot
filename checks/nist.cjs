// Read local copies of the original NIST StRD files. No requests or downloads.
const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const {join} = require('node:path');
const {parse, readings, fit} = require('../core.js');
const linear = require('../experiments.js').find(p => p.id === 'linear');

function compare(name, actual, reference) {
  const tolerance = 1e-11 * Math.abs(reference);
  assert.ok(Number.isFinite(reference) && Math.abs(actual - reference) <= tolerance,
    name + ' was ' + actual + ', expected ' + reference);
}

function check(name, count, origin) {
  const file = readFileSync(join(process.argv[2] || '.', name + '.dat'), 'utf8');
  assert.ok(file.includes('(' + name + '.dat)'), 'Check the dataset name');
  const [header, data] = file.split(/^Data:\s+y\s+x\s*$/m);
  assert.ok(data, 'Expected NIST columns y then x');
  const rows = parse(data).map(([y,x]) => [x,y]);
  assert.equal(rows.length, count);
  const points = readings(linear, rows);
  const result = fit(points, origin);
  const [,slope,se] = header.match(/^\s*B1\s+(\S+)\s+(\S+)/m);
  const [,df,sse] = header.match(/^Residual\s+(\d+)\s+(\S+)/m);
  const [,r2] = header.match(/^\s*R-Squared\s+(\S+)/m);
  const rss = result.residuals.reduce((sum,r) => sum+r*r, 0);
  assert.equal(Number(df), count - (origin ? 1 : 2));
  compare('Slope', result.slope, Number(slope));
  compare('Slope SE', result.se, Number(se));
  compare('Residual sum of squares', rss, Number(sse));
  if (origin) {
    assert.equal(result.intercept, 0);
    // NIST uses the zero baseline for these two files. Benchplot uses the mean.
    const sum = points.reduce((s,p) => s + p.y, 0);
    const squares = points.reduce((s,p) => s + p.y*p.y, 0);
    compare('Uncentred R²', 1 - rss/squares, Number(r2));
    compare('Centred R²', result.r2, 1 - Number(sse)/(squares - sum*sum/count));
  } else {
    compare('Intercept', result.intercept, Number(header.match(/^\s*B0\s+(\S+)/m)[1]));
    compare('Centred R²', result.r2, Number(r2));
  }
  console.log(name, 'passed', {slope:result.slope, intercept:result.intercept,
    slopeSE:result.se, residualSS:rss, centredR2:result.r2});
}

check('Norris', 36, false);
check('NoInt1', 11, true);
check('NoInt2', 3, true);
