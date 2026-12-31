// Independent of the browser UI. Run the test suite with node --test.
const Benchplot = (() => {
  const transforms = {
    identity: x => x,
    cmToM: x => x / 100,
    milliToBase: x => x / 1000,
    periodSquared: (t, cycles = 10) => (t / cycles) ** 2,
    gramsToNewtons: m => m / 1000 * 9.81,
    naturalLog: Math.log
  };
  const limit = 500;
  const number = /^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i;

  // Keep empty fields visible so an import cannot silently shift a column.
  function parse(text, decimalComma = false) {
    const lines = text.replace(/^\uFEFF/, '').split(/\r\n?|\n/);
    if (decimalComma) {
      const rows = [];
      for (const [i, line] of lines.entries()) {
        // Ignore blank lines, but keep a tab-only row so empty cells are rejected.
        if (!line.trim() && !line.includes('\t')) continue;
        const pair = line.split('\t').map(cell => cell.trim());
        const normalized = pair.map(cell => cell.replace(',', '.'));
        if (pair.length !== 2 || pair.some(cell => cell.includes('.')) ||
            !normalized.every(cell => number.test(cell) && Number.isFinite(+cell))) {
          throw Error('Check line ' + (i + 1) + '. Use two tab-separated numbers with decimal commas, no thousands separators or header.');
        }
        rows.push(normalized);
      }
      if (!rows.length || rows.length > limit) throw Error('Provide 1 to 500 rows of numbers.');
      return rows;
    }
    const nonblank = [...lines.entries()].filter(([, line]) => line.trim());
    if (!nonblank.length || nonblank.length > limit) throw Error('Provide 1 to 500 rows of numbers.');
    return nonblank.map(([i, line]) => {
      const pair = (/[\t,;]/.test(line) ? line.split(/[\t,;]/) : line.trim().split(/\s+/)).map(s => s.trim());
      if (pair.length !== 2 || !pair.every(s => number.test(s) && Number.isFinite(+s))) {
        throw Error('Check line ' + (i + 1) + '. Use two numbers per line, decimal points and no header.');
      }
      return pair;
    });
  }

  function sourceLines(text, decimalComma = false) {
    return text.replace(/^\uFEFF/, '').split(/\r\n?|\n/)
      .flatMap((line, i) => (decimalComma ? (!line.trim() && !line.includes('\t')) : !line.trim()) ? [] : [i + 1]);
  }

  function readings(preset, rows, options = {}, sourceLineNumbers) {
    const cycleCount = options.cycleCount ?? 10;
    if (preset.id === 'pendulum' && (!Number.isSafeInteger(cycleCount) || cycleCount < 1)) {
      throw Error('Enter a positive whole number of oscillations.');
    }
    if (rows.length > limit) throw Error('Use at most 500 rows.');
    const points = [];
    rows.forEach((row, i) => {
      const cells = row.map(v => String(v).trim());
      if (cells.every(v => !v)) return;
      if (cells.length !== 2) throw Error('Row ' + (i + 1) + ' needs two readings.');
      const xy = cells.map((v, j) => {
        const column = preset.id === 'pendulum' && j === 1
          ? cycleCount + ' swings (s)' : preset.columns[j];
        const label = 'Row ' + (sourceLineNumbers?.[i] ?? i + 1) + ' · ' + column;
        if (!number.test(v) || !Number.isFinite(+v) || (+v === 0 && /[1-9]/.test(v.split(/[eE]/)[0]))) throw Error(label + ' needs a number.');
        if (preset.positive[j] && +v <= 0) throw Error(label + ' must be positive.');
        const transform = preset.transform[j];
        const z = transform === 'periodSquared'
          ? transforms[transform](+v, cycleCount)
          : transforms[transform](+v);
        // A log of one is exactly zero. Don't accept a conversion that underflowed to zero.
        const underflow = z === 0 && +v !== 0 && transform !== 'naturalLog';
        if (underflow || !Number.isFinite(z) || Math.abs(z) > 1e30 || (z !== 0 && Math.abs(z) < 1e-30)) {
          throw Error(label + ' is out of range. Change units.');
        }
        return z;
      });
      points.push({row: i + 1, raw: cells.map(Number), x: xy[0], y: xy[1]});
    });
    return points;
  }

  function examples(preset, cycleCount = 10) {
    if (preset.id === 'pendulum' && (!Number.isSafeInteger(cycleCount) || cycleCount < 1)) {
      throw Error('Enter a positive whole number of oscillations.');
    }
    return preset.example.map(([x, y]) => {
      const time = preset.id === 'pendulum' ? Number((y * cycleCount / 10).toPrecision(12)) : y;
      return [String(x), String(time)];
    });
  }

  // When opposing terms nearly cancel, compute the slope from the shortest
  // round-tripping decimals of the transformed readings. A shared scale of
  // 10^46 covers 17 significant digits down to the 10^-30 input limit. It
  // cancels in the ratio. Even at 10^30 and 500 rows the sums of products
  // and their multiples by n fit in a finite Number for the final division.
  function decimalSlope(points, origin) {
    function units(value) {
      const [mantissa, exponent] = value.toExponential().split('e');
      const [whole, fraction = ''] = mantissa.split('.');
      return BigInt(whole + fraction) * 10n ** BigInt(46 + Number(exponent) - fraction.length);
    }
    let sx = 0n, sy = 0n, xx = 0n, xy = 0n;
    for (const point of points) {
      const x = units(point.x), y = units(point.y);
      sx += x;
      sy += y;
      xx += x * x;
      xy += x * y;
    }
    const n = BigInt(points.length);
    return origin ? Number(xy) / Number(xx) : Number(n * xy - sx * sy) / Number(n * xx - sx * sx);
  }

  function fit(points, origin = false) {
    const n = points.length;
    if (n < 2) throw Error('Enter at least two complete rows to see a fit.');
    if (points.every(p => p.x === points[0].x)) throw Error('Use at least two distinct x values.');
    // Average differences, keeping the reference and mean offset separate.
    // A flat series then centres to exact zeros, even for values like ln(1.4).
    function center(key) {
      const ref = points.reduce((a, p) => Math.abs(p[key]) < Math.abs(a) ? p[key] : a, points[0][key]);
      const offset = points.reduce((sum, p) => sum + (p[key] - ref), 0) / n;
      return {ref, offset, delta: v => (v - ref) - offset};
    }
    const X = center('x'), Y = center('y');
    let xx = 0, xy = 0, rawXX = 0, rawYY = 0, total = 0;
    for (const {x,y} of points) {
      const dx = origin ? x : X.delta(x);
      const dy = Y.delta(y);
      xx += dx ** 2;
      xy += dx * (origin ? y : dy);
      rawXX += x ** 2;
      rawYY += y ** 2;
      total += dy ** 2;
    }
    // Use cancellation as a reason to recalculate, never as a cutoff for a
    // small slope. A slow discharge can have strong correlation at any scale.
    let slope = xy / xx;
    const tolerance = (n + 4) * Number.EPSILON;
    if ((origin || (total > 0 && n > 2)) && Math.abs(xy) <= tolerance * Math.sqrt(rawXX * rawYY)) {
      const checked = decimalSlope(points, origin);
      // A large timestamp can introduce rounding before centring. Correct
      // exact decimal cancellations there too, but keep well-resolved slopes
      // based on the original offsets rather than reinterpreting their units.
      if (checked === 0 || origin || Math.abs(xy) <= tolerance * Math.sqrt(xx * total)) slope = checked;
    }
    const intercept = origin ? 0 : (Y.ref - slope * X.ref) + (Y.offset - slope * X.offset);
    const predict = origin ? x => slope * x : x => Y.ref + (Y.offset + slope * X.delta(x));
    const residuals = points.map(({x, y}) =>
      origin ? y - predict(x) : Y.delta(y) - slope * X.delta(x));
    const sse = residuals.reduce((s,d) => s + d * d, 0);
    const df = n - (origin ? 1 : 2);
    // Always use a centred baseline for R², including a constrained fit.
    const r2 = total === 0 ? null : 1 - sse / total;
    const se = df > 0 ? Math.sqrt(sse / (df * xx)) : null;
    // A plot can magnify roundoff into an apparent pattern. Flag it without
    // changing the fit, rounding individual residuals or hiding small slopes.
    const peak = Math.max(...residuals.map(Math.abs));
    const scale = Math.max(...points.map(p => Math.abs(p.y)));
    const nearRoundoff = peak > 0 && peak <= 8 * Number.EPSILON * scale;
    return {slope, intercept, r2, se, residuals, predict, nearRoundoff};
  }

  function derive(preset, fit) {
    const {slope, se} = fit;
    if (preset.id !== 'linear' && slope * preset.factor <= 0) return null;
    const value = preset.inverse ? preset.factor / slope : preset.factor * slope;
    const error = se === null ? null : Math.abs(preset.inverse ? value / slope : preset.factor) * se;
    return {value, error};
  }
  return {parse, sourceLines, readings, examples, fit, derive, limit, transforms};
})();
if (typeof module !== 'undefined') module.exports = Benchplot;
