// This lesson shares Benchplot's fitting code. The graph scales stay fixed for comparison.
'use strict';
const byId = id => document.getElementById(id);
const pendulum = experiments.find(p => p.id === 'pendulum');
const control = byId('seconds');
const presets = document.querySelectorAll('[data-time]');
let clipboardText = '';
const signed = v => (v < 0 ? '−' : v > 0 ? '+' : '') + Math.abs(v).toFixed(3);

function graph(id, residual) {
  const svg = byId(id);
  const draw = (type, attrs, label) => {
    const el = document.createElementNS('http://www.w3.org/2000/svg', type);
    for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
    if (label !== undefined) el.textContent = label;
    svg.append(el);
    return el;
  };
  const line = (x1, y1, x2, y2, cls) => draw('line', {x1, y1, x2, y2, class:cls});
  const label = (x, y, value, anchor = 'middle', cls = '') =>
    draw('text', {x, y, 'text-anchor':anchor, class:cls}, value);
  const left = 53, span = 380;
  const X = x => left + x * span / 2.5;
  const Y = residual ? y => 106 - 111*y : y => 188 - 16.4*y;
  label(left, 15, residual ? 'Measured − fitted T² (s²)' : 'Period² (s²)', 'start');
  for (const y of residual ? [-0.6, -0.3, 0, 0.3, 0.6] : [0, 2, 4, 6, 8, 10]) {
    line(left, Y(y), left + span, Y(y), residual && !y ? 'line guide' : 'grid');
    label(left-10, Y(y)+5, String(y).replace('-', '−'), 'end');
  }
  line(left, 24, left, 188, 'axis');
  line(left, 188, left + span, 188, 'axis');
  for (const x of [0.25, 1, 2.25]) {
    line(X(x), 188, X(x), 193, 'axis');
    label(X(x), 208, x);
  }
  label(left + span / 2, 232, 'Length (m)');
  const fitLine = residual ? null : line(0,0,0,0,'line');
  const markers = [0,1,2].map(i => {
    const stem = residual ? line(0,0,0,0, i === 1 ? 'stem middle' : 'stem') : null;
    const point = draw('circle', {r:i===1 ? 7.5 : 6, class:i===1 ? 'selected' : ''});
    const number = residual ? label(0,0,'','middle',i===1 ? 'value selected' : 'value') : null;
    return {stem, point, number};
  });
  return (points, fit) => {
    if (fitLine) {
      // Stop at the outer measured lengths to avoid suggesting an extrapolation.
      for (const [n,p] of [[1,points[0]], [2,points[2]]]) {
        fitLine.setAttribute('x'+n,X(p.x));
        fitLine.setAttribute('y'+n,Y(fit.predict(p.x)));
      }
    }
    points.forEach((p,i) => {
      const x = X(p.x), d = fit.residuals[i], y = Y(residual ? d : p.y);
      const {stem,point,number} = markers[i];
      point.setAttribute('cx',x);
      point.setAttribute('cy',y);
      if (stem) {
        stem.setAttribute('x1',x);
        stem.setAttribute('x2',x);
        stem.setAttribute('y1',Y(0));
        stem.setAttribute('y2',y);
        number.setAttribute('x',x);
        number.setAttribute('y',d < 0 ? y+21 : y-13);
        number.textContent = signed(d);
      }
    });
  };
}

const linePlot = graph('fit',false);
const residualPlot = graph('residual',true);
function update() {
  const seconds = Number(control.value);
  const tenths = Math.round(seconds * 10);
  const pairs = pendulum.timingExample(tenths);
  for (const link of [byId('notebook'),byId('inspect')]) link.hash = 'timing=' + tenths;
  const points = Benchplot.readings(pendulum,pairs);
  const fit = Benchplot.fit(points);
  const g = Benchplot.derive(pendulum,fit).value;
  const d = fit.residuals[1];
  const r2 = fit.r2 === 1 ? '1' : fit.r2.toFixed(5);
  const where = d > 0 ? 'above' : 'below';
  byId('time').textContent = seconds.toFixed(1) + ' s';
  control.setAttribute('aria-valuetext',seconds.toFixed(1) + ' seconds');
  presets.forEach(b => b.setAttribute('aria-pressed',String(+b.dataset.time === seconds)));
  byId('r2').textContent = r2;
  byId('gravity').textContent = g.toFixed(4) + ' m/s²';
  byId('delta').textContent = signed(d) + ' s²';
  byId('notice').textContent = d ? 'The middle point sits ' + where + ' the line.' : 'All three points lie on the fitted line.';
  byId('summary').textContent = 'R squared ' + r2 + '. Middle residual ' + signed(d) + ' seconds squared. Estimated gravity ' + g.toFixed(4) + ' metres per second squared.';
  const y = points[1].y;
  byId('arithmetic').textContent = 'At 1 m the measured T² is (' + seconds.toFixed(1) + ' / 10)² = ' +
    y.toFixed(4) + ' s². The line predicts ' + fit.predict(1).toFixed(4) + ' s². The residual is ' + signed(d) + ' s².';
  byId('interpretation').textContent = d
    ? 'Changing one time by ' + Math.abs(seconds-20).toFixed(1) + ' s moves the fitted line too. The other two readings stay fixed, yet both acquire residuals of the opposite sign.'
    : 'With the original times, the slope is 4 s²/m and the intercept is zero. Try changing just the middle reading by one second.';
  linePlot(points,fit);
  residualPlot(points,fit);
  byId('data').replaceChildren();
  points.forEach((p,i) => {
    const tr = byId('data').insertRow();
    for (const value of [p.raw[0],p.raw[1].toFixed(1),p.y.toFixed(4),fit.predict(p.x).toFixed(4),signed(fit.residuals[i])]) {
      tr.insertCell().textContent = value;
    }
  });
  clipboardText = pairs.map(pair => pair.join('\t')).join('\n');
  byId('plain').hidden = true;
  byId('copied').textContent = '';
}
byId('copy').onclick = async () => {
  const selected = clipboardText;
  try {
    await navigator.clipboard.writeText(selected);
    if (selected === clipboardText) byId('copied').textContent = 'Copied the three simulated readings.';
  } catch {
    if (selected !== clipboardText) return;
    const box = byId('plain');
    box.hidden = false;
    box.value = clipboardText;
    box.select();
    byId('copied').textContent = 'Copy the selected readings below.';
  }
};
control.oninput = update;
presets.forEach(b => b.onclick = () => {control.value = b.dataset.time; update();});
byId('print').onclick = () => window.print();
update();

