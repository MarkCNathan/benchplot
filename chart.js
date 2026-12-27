// Canvas renderer shared by the on-screen graph and the high-resolution export.
function plot(canvas, width, height, density, model, residual, highlight = -1, heading = '') {
  canvas.width = Math.round(width * density);
  canvas.height = Math.round(height * density);
  const g = canvas.getContext('2d');
  g.scale(density, density);
  g.fillStyle = '#fff';
  g.fillRect(0, 0, width, height);
  if (!model) return [];
  const {points, fit, preset} = model;
  const ink = '#203632', muted = '#586967';
  function label(text, x, y, align = 'center', style = '12px Arial', color = muted) {
    g.fillStyle = color;
    g.textAlign = align;
    g.font = style;
    g.fillText(text, x, y);
  }
  function line(x1, y1, x2, y2, color, weight = 1) {
    g.beginPath();
    g.moveTo(x1, y1);
    g.lineTo(x2, y2);
    g.strokeStyle = color;
    g.lineWidth = weight;
    g.stroke();
  }
  function scale(values, count) {
    let low = Math.min(...values), high = Math.max(...values);
    const margin = (high - low) * 0.075 || Math.abs(high) * 0.1 || 1;
    low -= margin;
    high += margin;
    const target = (high - low) / count;
    const magnitude = 10 ** Math.floor(Math.log10(target));
    const step = [1, 2, 2.5, 5, 10].find(m => m * magnitude >= target) * magnitude || target;
    const first = Math.ceil(low / step);
    const ticks = [];
    for (let i = 0; i <= count + 2; i++) {
      const tick = (first + i) * step;
      if (tick > high) break;
      const v = Math.abs(tick) < step / 1e5 ? 0 : tick;
      ticks.push({v, text: String(Number(v.toPrecision(8)))});
    }
    return {low, high, ticks, position: x => (x - low) / (high - low)};
  }
  const xs = points.map(p => p.x);
  const ys = residual ? fit.residuals : points.map(p => p.y);
  const x = scale(xs, Math.max(2, Math.floor((width - 80) / 73)));
  const y = scale(residual ? [...ys, 0] : [...ys, ...xs.map(fit.predict)], Math.floor(height / 47));
  g.font = '12px Arial';
  const left = Math.max(50, ...y.ticks.map(t => g.measureText(t.text).width + 36));
  const right = width - (width < 500 ? 24 : 35);
  const top = heading ? (residual && fit.nearRoundoff ? 96 : 78) : 12;
  const bottom = height - 49;
  const X = v => left + (right - left) * x.position(v);
  const Y = v => bottom - (bottom - top) * y.position(v);
  if (heading) {
    label(heading, 28, 31, 'left', 'bold 20px Arial', ink);
    label(canvas.dataset.caption, 28, 55, 'left', '15px Arial');
    if (residual && fit.nearRoundoff) {
      label('Residuals are close to numerical precision. The pattern may reflect rounding.', 28, 73, 'left', '14px Arial', '#8d3417');
    }
  }
  for (const t of x.ticks) {
    line(X(t.v), top, X(t.v), bottom, '#e6ece8');
    label(t.text, Math.min(X(t.v), width - g.measureText(t.text).width/2 - 2), bottom + 18);
  }
  for (const t of y.ticks) {
    line(left, Y(t.v), right, Y(t.v), '#e6ece8');
    label(t.text, left - 10, Y(t.v) + 4, 'right');
  }
  line(left, bottom, right, bottom, '#a6b8b2');
  line(left, top, left, bottom, '#a6b8b2');
  label(preset.axes[0], (left+right)/2, height - 7, 'center', 'bold 13px Arial', ink);
  g.save();
  g.translate(14, (top + bottom)/2);
  g.rotate(-Math.PI/2);
  label((residual ? 'Residual · ' : '') + preset.axes[1], 0, 0, 'center', 'bold 13px Arial', ink);
  g.restore();
  g.save();
  g.beginPath();
  g.rect(left,top,right-left,bottom-top);
  g.clip();
  if (residual) {
    g.setLineDash([5, 4]);
    line(left,Y(0),right,Y(0),'#006956',2);
    g.setLineDash([]);
    xs.forEach((v,i) => line(X(v), Y(0), X(v), Y(ys[i]), '#9cbab2', 2));
  } else {
    line(left,Y(fit.predict(x.low)),right,Y(fit.predict(x.high)),'#006956',2.5);
  }
  g.restore();
  const marks = points.map((p,i) => {
    const a = X(p.x), b = Y(ys[i]);
    g.beginPath();
    g.arc(a,b,5,0,Math.PI*2);
    g.fillStyle = '#dc5728';
    g.fill();
    g.lineWidth = 1.8;
    g.strokeStyle = '#fff';
    g.stroke();
    return {a, b, row:p.row, x:p.x, y:ys[i]};
  });
  // Draw last so even a later reading at the same position can't hide the ring.
  const active = marks.find(p => p.row === highlight);
  if (active) {
    g.beginPath();
    g.arc(active.a, active.b, 9, 0, Math.PI*2);
    g.lineWidth = 2;
    g.strokeStyle = ink;
    g.stroke();
  }
  return marks;
}
