'use strict';
const $ = id => document.getElementById(id);
const chart = $('chart');
const drafts = new Map();
let preset, draft, model, marks = [], highlight = -1, pending;
const fmt = (v, digits = 5) => v == null ? '—' : String(Number(v.toPrecision(digits)));
const examples = () => preset.example.map(pair => pair.map(String));

function selectExperiment() {
  preset = experiments.find(e => e.id === $('experiment').value);
  if (!drafts.has(preset.id)) {
    drafts.set(preset.id, {rows: examples(), source:'example', origin:false});
  }
  draft = drafts.get(preset.id);
  $('name').textContent = preset.name;
  $('origin').checked = draft.origin;
  $('origin').disabled = preset.id === 'rc';
  $('note').textContent = preset.note;
  $('quantity').textContent = preset.quantity + ' · ' + preset.symbol;
  $('formula').textContent = preset.formula;
  preset.columns.forEach((name, j) => $('c' + j).textContent = name);
  showRows();
  document.querySelector('.tablebox').scrollTop = 0;
}

function showRows() {
  $('rows').replaceChildren();
  draft.rows.forEach((pair, i) => {
    const tr = $('rows').insertRow();
    tr.insertCell().textContent = i + 1;
    pair.forEach((v, j) => {
      const input = document.createElement('input');
      input.type = 'text';
      input.inputMode = preset.positive[j] ? 'decimal' : 'text';
      input.autocomplete = 'off';
      input.spellcheck = false;
      input.value = v;
      input.setAttribute('aria-label', 'Row ' + (i+1) + ', ' + preset.columns[j]);
      input.oninput = () => {
        pair[j] = input.value;
        changed();
        calculate();
      };
      input.onkeydown = ev => {
        if (ev.key !== 'Enter') return;
        ev.preventDefault();
        if (j === 1 && i === draft.rows.length - 1) addRow();
        else $('rows').querySelectorAll('input')[2*i + j + 1]?.focus();
      };
      input.onpaste = e => {
        const text = e.clipboardData?.getData('text') || '';
        if (/[\t,;\n]/.test(text)) {
          e.preventDefault();
          openPaste(text);
        }
      };
      tr.insertCell().append(input);
    });
    const remove = document.createElement('button');
    remove.textContent = '×';
    remove.setAttribute('aria-label','Remove row ' + (i+1));
    remove.onclick = () => {
      draft.rows.splice(i,1);
      if (!draft.rows.length) draft.rows.push(['','']);
      changed();
      showRows();
      $('rows').rows[Math.min(i,draft.rows.length-1)].querySelector('button').focus();
    };
    tr.insertCell().append(remove);
  });
  $('add').disabled = draft.rows.length >= Benchplot.limit;
  calculate();
}

function changed() {
  draft.source = ['example','edited'].includes(draft.source) ? 'edited' : 'user';
}
function addRow() {
  if (draft.rows.length >= Benchplot.limit) return;
  draft.rows.push(['','']);
  showRows();
  $('rows').lastElementChild.querySelector('input').focus();
}
function replaceRows(rows, source) {
  draft.rows = rows;
  draft.source = source;
  showRows();
  document.querySelector('.tablebox').scrollTop = 0;
}
function requestReplace(sample) {
  pending = () => replaceRows(sample ? examples() : [['',''],['',''],['','']], sample ? 'example' : 'user');
  if (draft.source !== 'example' && draft.rows.some(pair => pair.some(s => s.trim()))) $('confirm').showModal();
  else pending();
}
function openPaste(text = '') {
  $('format').textContent = preset.columns.join('  →  ');
  $('bulk').value = text;
  $('importerror').textContent = '';
  $('importer').showModal();
  $('bulk').focus();
}
function sourceLabel() {
  return {example:'Simulated example',edited:'Edited example',lesson:'Timing lesson',user:'Your readings'}[draft.source];
}
function calculate() {
  model = null;
  hideTip();
  $('message').textContent = '';
  $('source').textContent = sourceLabel() + (draft.source === 'example' ? ' · Clear to start fresh' : '');
  try {
    const points = Benchplot.readings(preset,draft.rows);
    const fit = Benchplot.fit(points,draft.origin);
    const result = Benchplot.derive(preset,fit);
    model = {points, fit, preset, result};
    if (!result) {
      $('message').textContent = preset.id === 'rc' && fit.slope === 0
        ? 'No voltage decay detected. A zero slope gives no finite time constant.'
        : 'Slope has an unexpected sign or is zero. Check readings and units.';
    }
  } catch (e) {
    $('message').textContent = e.message;
  }
  const fit = model?.fit, result = model?.result;
  $('value').textContent = fmt(result?.value);
  if (result && preset.unit) {
    const unit = document.createElement('b');
    unit.textContent = ' ' + preset.unit;
    $('value').append(unit);
  }
  $('uncertainty').textContent = result?.error != null ? '± ' + fmt(result.error, 2) + ' · 1 SE' : 'SE unavailable';
  $('slope').textContent = fmt(fit?.slope);
  $('intercept').textContent = fmt(fit?.intercept, 4);
  $('r2').textContent = fmt(fit?.r2);
  $('count').textContent = model ? model.points.length + ' readings' : 'Incomplete';
  for (const id of ['csv','png','report']) $(id).disabled = !model;
  $('hint').hidden = !!model;
  $('hint').textContent = model ? '' : $('message').textContent;
  draw();
}
function draw() {
  const residual = draft.residual || false;
  $('charttitle').textContent = residual ? 'Residuals' : 'Best-fit line';
  $('legend').textContent = sourceLabel();
  $('fit').setAttribute('aria-pressed', String(!residual));
  $('residual').setAttribute('aria-pressed', String(residual));
  chart.setAttribute('aria-label', (residual ? 'Residuals of ' : '') + preset.axes[1] + ' against ' + preset.axes[0]);
  marks = plot(chart,chart.clientWidth,chart.clientHeight,Math.min(devicePixelRatio || 1,3),model,residual,highlight);
}
function hideTip() {
  $('tip').hidden = true;
  $('rows').querySelector('.mark')?.classList.remove('mark');
  highlight = -1;
}
function inspect(e) {
  const rect = chart.getBoundingClientRect();
  let hit, best = 20;
  for (const p of marks) {
    const d = Math.hypot(p.a - (e.clientX-rect.left),p.b - (e.clientY-rect.top));
    if (d < best) {hit = p; best = d;}
  }
  if ((hit?.row ?? -1) === highlight) return;
  hideTip();
  if (hit) {
    highlight = hit.row;
    $('rows').rows[hit.row-1].classList.add('mark');
    const tip = $('tip');
    tip.textContent = 'Row ' + hit.row + '\nx = ' + fmt(hit.x) + '\n' + (draft.residual ? 'Δy' : 'y') + ' = ' + fmt(hit.y);
    tip.hidden = false;
    tip.style.left = Math.max(0, Math.min(hit.a + 12,rect.width - tip.offsetWidth)) + 'px';
    tip.style.top = (hit.b > tip.offsetHeight + 10 ? hit.b - tip.offsetHeight - 8 : hit.b + 8) + 'px';
  }
  draw();
}
function download(blob, ext) {
  if (!blob) { $('message').textContent = 'Export failed. Try Print / PDF.'; return; }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'benchplot-' + preset.id + '-' + draft.source + '.' + ext;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 15000);
}
$('csv').onclick = () => {
  const {points,fit} = model;
  const rows = [['Row', ...preset.columns,'x · '+preset.axes[0],'y · '+preset.axes[1],'Fitted y','Residual','Data source','Fit']];
  points.forEach((p,i) => rows.push([p.row,...p.raw,p.x,p.y,fit.predict(p.x),fit.residuals[i],sourceLabel(),draft.origin ? 'Through zero':'Free intercept']));
  const csv = rows.map(r => r.map(v => typeof v === 'number' ? String(v) : '"' + v.replaceAll('"','""') + '"').join(',')).join('\r\n');
  download(new Blob(['\ufeff'+csv+'\r\n'],{type:'text/csv;charset=utf-8'}),'csv');
};
$('png').onclick = () => {
  const out = document.createElement('canvas');
  const {fit} = model;
  out.dataset.caption = [sourceLabel(),draft.origin ? 'Through zero':'Free intercept','Slope = ' + fmt(fit.slope),'Intercept = ' + fmt(fit.intercept),'R² = ' + fmt(fit.r2)].join('   ·   ');
  plot(out,920,560,2,model,draft.residual,-1,preset.name + '  /  ' + $('charttitle').textContent);
  out.toBlob(b => download(b, 'png'));
};
$('experiment').onchange = selectExperiment;
$('origin').onchange = e => {draft.origin = e.target.checked; calculate();};
$('report').onclick = () => window.print();
$('guide').onclick = () => $('help').showModal();
$('add').onclick = addRow;
$('empty').onclick = () => requestReplace(false);
$('sample').onclick = () => requestReplace(true);
$('replace').onclick = () => { $('confirm').close(); pending(); };
$('paste').onclick = () => openPaste();
$('pasteform').onsubmit = e => {
  e.preventDefault();
  try {
    const rows = Benchplot.parse($('bulk').value);
    Benchplot.readings(preset, rows);
    replaceRows(rows,'user');
    $('importer').close();
  } catch (err) { $('importerror').textContent = err.message; }
};
for (const btn of document.querySelectorAll('[data-close]')) btn.onclick = () => btn.closest('dialog').close();
for (const id of ['fit','residual']) $(id).onclick = () => {draft.residual = id === 'residual'; hideTip(); draw();};
chart.onpointermove = chart.onpointerdown = inspect;
chart.onpointerleave = e => {if (e.pointerType !== 'touch') {hideTip(); draw();}};
for (const p of experiments) $('experiment').add(new Option(p.name,p.id));
const handoff = /^#timing=(\d{3})$/.exec(location.hash);
if (handoff) {
  const pendulum = experiments.find(p => p.id === 'pendulum');
  const rows = pendulum?.timingExample?.(Number(handoff[1]));
  if (rows) {
    $('experiment').value = pendulum.id;
    drafts.set(pendulum.id, {rows:rows.map(pair => pair.map(String)), source:'lesson', origin:false});
  }
}
selectExperiment();
new ResizeObserver(draw).observe(chart);
window.onbeforeprint = () => { hideTip(); draw(); };
window.onafterprint = draw;
