// Independent of the browser UI. Run the test suite with node --test.
const Benchplot = (() => {
  const transforms = {
    identity: x => x,
    cmToM: x => x / 100,
    milliToBase: x => x / 1000,
    tenPeriodsSquared: t => (t / 10) ** 2,
    gramsToNewtons: m => m / 1000 * 9.81,
    naturalLog: Math.log
  };
  const limit = 500;
  const number = /^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i;

  // Keep empty fields visible so an import cannot silently shift a column.
  function parse(text) {
    const lines = text.replace(/^\uFEFF/, '').split(/\r\n?|\n/).filter(s => s.trim());
    if (!lines.length || lines.length > limit) throw Error('Provide 1 to 500 rows of numbers.');
    return lines.map((line, i) => {
      const pair = (/[\t,;]/.test(line) ? line.split(/[\t,;]/) : line.trim().split(/\s+/)).map(s => s.trim());
      if (pair.length !== 2 || !pair.every(s => number.test(s) && Number.isFinite(+s))) {
        throw Error('Check line ' + (i + 1) + '. Use two numbers per line, decimal points and no header.');
      }
      return pair;
    });
  }

  function readings(preset, rows) {
    if (rows.length > limit) throw Error('Use at most 500 rows.');
    const points = [];
    rows.forEach((row, i) => {
      const cells = row.map(v => String(v).trim());
      if (cells.every(v => !v)) return;
      if (cells.length !== 2) throw Error('Row ' + (i + 1) + ' needs two readings.');
      const xy = cells.map((v, j) => {
        const label = 'Row ' + (i + 1) + ' · ' + preset.columns[j];
        if (!number.test(v) || !Number.isFinite(+v) || (+v === 0 && /[1-9]/.test(v.split(/[eE]/)[0]))) throw Error(label + ' needs a number.');
        if (preset.positive[j] && +v <= 0) throw Error(label + ' must be positive.');
        const z = transforms[preset.transform[j]](+v);
        if (!Number.isFinite(z) || Math.abs(z) > 1e30 || (z !== 0 && Math.abs(z) < 1e-30)) {
          throw Error(label + ' is out of range. Change units.');
        }
        return z;
      });
      points.push({row: i + 1, raw: cells.map(Number), x: xy[0], y: xy[1]});
    });
    return points;
  }

  function fit(points, origin = false) {
    const n = points.length;
    if (n < 2) throw Error('Enter at least two complete rows to see a fit.');
    const mean = key => points.reduce((s,p) => s + p[key], 0) / n;
    const mx = mean('x'), my = mean('y');
    if (points.every(p => p.x === points[0].x)) throw Error('Use at least two distinct x values.');
    const x0 = origin ? 0 : mx, y0 = origin ? 0 : my;
    let xx = 0, xy = 0, total = 0;
    for (const {x,y} of points) {
      xx += (x - x0) ** 2;
      xy += (x - x0) * (y - y0);
      total += (y - my) ** 2;
    }
    const slope = xy / xx;
    const intercept = y0 - slope * x0;
    const predict = x => y0 + slope * (x - x0);
    const residuals = points.map(p => p.y - predict(p.x));
    const sse = residuals.reduce((s,d) => s + d * d, 0);
    const df = n - (origin ? 1 : 2);
    // Always use a centred baseline for R², including a constrained fit.
    const r2 = !total || points.every(p => p.y === points[0].y) ? null : 1 - sse / total;
    const se = df > 0 ? Math.sqrt(sse / (df * xx)) : null;
    return {slope, intercept, r2, se, residuals, predict};
  }

  function derive(preset, fit) {
    const {slope, se} = fit;
    if (preset.id !== 'linear' && slope * preset.factor <= 0) return null;
    const value = preset.inverse ? preset.factor / slope : preset.factor * slope;
    const error = se === null ? null : Math.abs(preset.inverse ? value / slope : preset.factor) * se;
    return {value, error};
  }
  return {parse, readings, fit, derive, limit, transforms};
})();
if (typeof module !== 'undefined') module.exports = Benchplot;
