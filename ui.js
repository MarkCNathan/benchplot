'use strict';
const $ = id => document.getElementById(id);
$('downloadApp').hidden = !['http:', 'https:'].includes(location.protocol);
const chart = $('chart');
const drafts = new Map();
let preset, draft, model, marks = [], highlight = -1, pending;
const fmt = (v, digits = 5) => v == null ? '—' : String(Number(v.toPrecision(digits)));
const examples = (cycles = 10) => Benchplot.examples(preset, cycles);
const axisLabels = () => preset.id === 'linear'
  ? [draft.labels?.x?.trim() || 'x', draft.labels?.y?.trim() || 'y']
  : preset.axes;
const readingColumns = () => preset.id === 'linear'
  ? axisLabels()
  : preset.columns.map((name, j) => preset.id === 'pendulum' && j === 1 ? $('c1').textContent : name);
const validCycleCount = value => {
  const count = Number(value);
  return String(value).trim() !== '' && Number.isSafeInteger(count) && count > 0 ? count : null;
};
function updateCycleControl() {
  const enabled = preset.id === 'pendulum';
  $('cycleControl').hidden = !enabled;
  if (!enabled) return;
  const count = validCycleCount(draft.cycleCount);
  $('c1').textContent = count ? count + ' swings (s)' : 'Total time (s)';
  $('cycleHelp').textContent = count
    ? 'Enter total time for ' + count + ' complete oscillations.'
    : 'Enter a positive whole number of oscillations.';
  $('rows').querySelectorAll('input').forEach((input, i) => {
    input.setAttribute('aria-label', 'Row ' + (Math.floor(i / 2) + 1) + ', ' + readingColumns()[i % 2]);
  });
}
function exampleRows() {
  if (preset.id !== 'pendulum') return examples();
  const count = validCycleCount(draft.cycleCount);
  if (!count) {
    draft.cycleCount = '10';
    $('cycleCount').value = '10';
    updateCycleControl();
  }
  const cycles = validCycleCount(draft.cycleCount);
  return examples(cycles);
}
function readingOptions() {
  return preset.id === 'pendulum' ? {cycleCount: Number(draft.cycleCount)} : undefined;
}

function selectExperiment() {
  preset = experiments.find(e => e.id === $('experiment').value);
  if (!drafts.has(preset.id)) {
    drafts.set(preset.id, {rows: examples(), source:'example', origin:false, cycleCount:'10', labels:{x:'',y:''}});
  }
  draft = drafts.get(preset.id);
  if (draft.cycleCount == null) draft.cycleCount = '10';
  if (!draft.labels) draft.labels = {x:'', y:''};
  $('name').textContent = preset.name;
  $('origin').checked = draft.origin;
  $('rcCompare').hidden = preset.id !== 'rc';
  $('origin').disabled = preset.id === 'rc';
  $('note').textContent = preset.note;
  $('quantity').textContent = preset.quantity + ' · ' + preset.symbol;
  $('customLabels').hidden = preset.id !== 'linear';
  $('xLabel').value = draft.labels.x;
  $('yLabel').value = draft.labels.y;
  $('formula').textContent = preset.formula;
  preset.columns.forEach((name, j) => $('c' + j).textContent = name);
  $('cycleCount').value = draft.cycleCount;
  updateCycleControl();
  readingColumns().forEach((name, j) => $('c' + j).textContent = name);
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
      input.setAttribute('aria-label', 'Row ' + (i+1) + ', ' + readingColumns()[j]);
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
      if (draft.selectedRow > i+1) draft.selectedRow--;
      else if (draft.selectedRow === i+1) draft.selectedRow = null;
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
  draft.source = ['example','lesson','edited'].includes(draft.source) ? 'edited' : 'user';
}
function addRow() {
  if (draft.rows.length >= Benchplot.limit) return;
  draft.rows.push(['','']);
  showRows();
  $('rows').lastElementChild.querySelector('input').focus();
}
function replaceRows(rows, source) {
  draft.selectedRow = null;
  delete draft.meter;
  delete draft.fromFile;
  draft.rows = rows;
  draft.source = source;
  showRows();
  document.querySelector('.tablebox').scrollTop = 0;
}
function requestReplace(sample) {
  pending = () => replaceRows(sample ? exampleRows() : [['',''],['',''],['','']], sample ? 'example' : 'user');
  if ((draft.fromFile || !['example','lesson'].includes(draft.source)) &&
      draft.rows.some(pair => pair.some(s => s.trim()))) $('confirm').showModal();
  else pending();
}
function clearImportError() {
  $('bulk').removeAttribute('aria-invalid');
  $('importerror').textContent = '';
}
function openPaste(text = '') {
  $('format').textContent = readingColumns().join('  →  ');
  $('bulk').value = text;
  $('decimalComma').checked = false;
  clearImportError();
  $('importer').showModal();
  $('bulk').focus();
}
function sourceLabel() {
  if (draft.fromFile && draft.source === 'user') return 'Lab file';
  if (draft.source === 'example' && draft.meter) return draft.meter;
  return {example:'Simulated example',edited:'Edited example',lesson:'Simulated timing lab',user:'Your readings'}[draft.source];
}
function fitLabel() {
  return draft.origin ? 'Through zero' : 'Free intercept';
}
function signed(v) {
  return (v > 0 ? '+' : '') + fmt(v,8);
}
// Keep absolute coordinates distinguishable when the plot labels differences.
function coordinate(axis, value, digits = 8) {
  const shifted = axis === 'x' ? model.offsetX : model.offsetY;
  return shifted ? String(value) : fmt(value,digits);
}
function calculate() {
  model = null;
  hideTip();
  $('message').textContent = '';
  $('source').textContent = sourceLabel() + (draft.source === 'example' ? ' · Clear to start fresh' : '');
  try {
    const points = Benchplot.readings(preset,draft.rows,readingOptions());
    const fit = Benchplot.fit(points,draft.origin);
    const result = Benchplot.derive(preset,fit);
    const offsetX = axisOrigin(points.map(p => p.x));
    const offsetY = axisOrigin(points.map(p => p.y));
    const shiftedFit = offsetY && axisOrigin([...points.map(p => p.y), ...points.map(p => fit.predict(p.x))]);
    model = {points, fit, preset, result, offsetX, offsetY, shiftedFit, labels:axisLabels()};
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
  $('r2label').textContent = draft.origin ? 'Centred R²' : 'R²';
  $('r2').textContent = fmt(fit?.r2);
  $('count').textContent = model ? model.points.length + ' readings' : 'Incomplete';
  for (const id of ['csv','png','report','inspect']) $(id).disabled = !model;
  $('hint').hidden = !!model;
  $('hint').textContent = model ? '' : $('message').textContent;
  updateInspector();
  draw();
}
function draw() {
  const residual = draft.residual || false;
  $('charttitle').textContent = residual ? 'Residuals' : 'Best-fit line';
  $('legend').textContent = sourceLabel();
  $('fit').setAttribute('aria-pressed', String(!residual));
  $('residual').setAttribute('aria-pressed', String(residual));
  $('roundoff').hidden = !(residual && model?.fit.nearRoundoff);
  $('axisnote').hidden = !(model?.offsetX || (!residual && model?.shiftedFit));
  const notes = ['summary','axisnote','roundoff'].filter(id => !$(id).hidden);
  chart.setAttribute('aria-describedby',notes.join(' '));
  chart.setAttribute('aria-label', (residual ? 'Residuals of ' : '') + (model?.labels || axisLabels())[1] + ' against ' + (model?.labels || axisLabels())[0]);
  marks = plot(chart,chart.clientWidth,chart.clientHeight,Math.min(devicePixelRatio || 1,3),model,residual,draft.selectedRow ?? highlight);
}
function hideTip() {
  $('tip').hidden = true;
  if (highlight !== -1) $('rows').rows[highlight-1]?.classList.remove('mark');
  highlight = -1;
}

// Keep the source row separate from the slider index. Blank rows are skipped.
function updateInspector(focusingSlider = false) {
  const i = model ? model.points.findIndex(p => p.row === draft.selectedRow) : -1;
  $('rows').querySelector('.mark')?.classList.remove('mark');
  $('inspector').hidden = i < 0;
  $('inspect').setAttribute('aria-expanded',String(i >= 0));
  if (i < 0) {
    draft.selectedRow = null;
    $('announce').textContent = '';
    return;
  }
  const {points,fit} = model;
  const p = points[i];
  $('rows').rows[p.row-1].classList.add('mark');
  const slider = $('point');
  // Start at zero so readers that announce a percentage reach 100% at the last point.
  slider.max = points.length-1;
  slider.value = i;
  $('previous').disabled = i === 0;
  $('next').disabled = i === points.length-1;
  $('rowlabel').textContent = 'Row ' + p.row;
  const [x,y] = model.labels;
  const fields = [
    ['x', x, p.x],
    ['y', y, p.y],
    ['fitted', 'Fitted ' + y, fit.predict(p.x)],
    ['residual', 'Residual · ' + y, fit.residuals[i]]
  ];
  const summary = ['Row ' + p.row];
  for (const [key,label,n] of fields) {
    const value = key === 'residual' ? signed(n) : coordinate(key,n);
    $(key+'label').textContent = label;
    $(key+'value').textContent = value;
    // A screen reader can skip the residual's sign when punctuation is off.
    const reading = key === 'residual'
      ? value.replace(/^\+/, 'plus ').replace(/^-/, 'minus ') : value;
    summary.push(label + ' ' + reading);
  }
  const description = summary.join(', ');
  slider.setAttribute('aria-valuetext',description);
  // Leave the live region empty when the slider itself receives the value.
  $('announce').textContent = focusingSlider || document.activeElement === slider ? '' : description;
}
function selectPoint(index, focus = false) {
  hideTip();
  draft.selectedRow = model?.points[index]?.row ?? null;
  updateInspector(focus);
  if (draft.selectedRow) {
    // Scroll only the table, so mobile readers don't lose sight of the graph.
    const box = document.querySelector('.tablebox');
    const bounds = box.getBoundingClientRect();
    const row = $('rows').rows[draft.selectedRow-1].getBoundingClientRect();
    const top = bounds.top + box.querySelector('thead').offsetHeight;
    if (row.top < top) box.scrollTop += row.top - top;
    else if (row.bottom > bounds.bottom) box.scrollTop += row.bottom - bounds.bottom;
  }
  if (focus) (draft.selectedRow ? $('point') : $('inspect')).focus();
  draw();
}
function inspect(e) {
  if (draft.selectedRow && e.type !== 'click') return;
  const rect = chart.getBoundingClientRect();
  let hit, best = 20;
  for (const p of marks) {
    const d = Math.hypot(p.a - (e.clientX-rect.left),p.b - (e.clientY-rect.top));
    if (d < best) {hit = p; best = d;}
  }
  if (e.type === 'click') {
    if (hit) selectPoint(marks.indexOf(hit), true);
    return;
  }
  if ((hit?.row ?? -1) === highlight) return;
  hideTip();
  if (hit) {
    highlight = hit.row;
    $('rows').rows[hit.row-1].classList.add('mark');
    const tip = $('tip');
    const x = coordinate('x',hit.x,5);
    const y = draft.residual ? fmt(hit.y) : coordinate('y',hit.y,5);
    tip.textContent = 'Row ' + hit.row + '\nx = ' + x + '\n' + (draft.residual ? 'Δy' : 'y') + ' = ' + y;
    tip.hidden = false;
    tip.style.left = Math.max(0, Math.min(hit.a + 12,rect.width - tip.offsetWidth)) + 'px';
    tip.style.top = (hit.b > tip.offsetHeight + 10 ? hit.b - tip.offsetHeight - 8 : hit.b + 8) + 'px';
  }
  draw();
}
function exportName(suffix) {
  return 'benchplot-' + preset.id + '-' + draft.source + suffix;
}
function download(blob, name) {
  if (!blob) { $('message').textContent = 'Export failed. Try Print / PDF.'; return; }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 15000);
}

// Opening a lab is deliberately separate from choosing a file. Dismissing
// the preview or a late read completing after Escape must not change a table.
let fileRequest = 0, preview = null;
function labOptions() {
  fileRequest++;
  preview = null;
  $('localLab').value = '';
  $('fileTitle').textContent = 'Lab file';
  $('fileCurrent').textContent = preset.name + ' · ' + draft.rows.length +
    (draft.rows.length === 1 ? ' row' : ' rows') + ' · ' + fitLabel();
  $('fileOptions').hidden = false;
  $('filePreview').hidden = $('openLab').hidden = $('saveExisting').hidden = true;
  $('fileStatus').textContent = $('fileError').textContent = '';
  $('dismissFile').textContent = 'Close';
}
$('labFile').onclick = () => {
  labOptions();
  $('labFile').focus({preventScroll:true});
  $('files').showModal();
};
$('files').onclose = () => {
  if ($('files').open) return;
  fileRequest++;
  preview = null;
  $('localLab').value = '';
};
function saveLab(target, data) {
  $('fileError').textContent = $('fileStatus').textContent = '';
  try {
    const json = LabFile.write(target, data, experiments, Benchplot.limit);
    download(new Blob([json], {type:'application/json'}), target.id + '.benchplot.json');
    $('fileStatus').textContent = 'Download requested. Check your downloads before closing the tab.';
  } catch (error) {
    $('fileError').textContent = error.message;
  }
}
$('saveLab').onclick = () => saveLab(preset, draft);
$('saveExisting').onclick = () => {
  if (preview) saveLab(preview.preset, drafts.get(preview.preset.id));
};
$('chooseLab').onclick = () => $('localLab').click();
$('localLab').onchange = async event => {
  const file = event.target.files[0];
  if (!file) return;
  labOptions();
  const request = fileRequest;
  $('fileStatus').textContent = 'Reading file…';
  try {
    LabFile.checkLength(file.size);
    let text;
    try {
      text = new TextDecoder('utf-8', {fatal:true}).decode(await file.arrayBuffer());
    } catch {
      throw Error('Could not read this file as UTF-8 text. Try another saved lab file.');
    }
    if (request !== fileRequest || !$('files').open) return;
    preview = LabFile.read(text, experiments, Benchplot.limit);
    const {preset:target, draft:next} = preview;
    const existing = drafts.get(target.id);
    $('fileStatus').textContent = '';
    $('fileTitle').textContent = 'Open this experiment?';
    $('fileExperiment').textContent = target.name;
    $('fileName').textContent = file.name;
    const settings = [
      next.rows.length + (next.rows.length === 1 ? ' row' : ' rows'),
      next.origin ? 'through zero' : 'free intercept',
      next.residual ? 'residuals' : 'linear fit'
    ];
    if (target.id === 'pendulum') settings.push(next.cycleCount ? next.cycleCount + ' swings' : 'no swing count');
    if (target.id === 'linear') settings.push((next.labels.x || 'x') + ' → ' + (next.labels.y || 'y'));
    if (next.source !== 'user') settings.push(next.source === 'edited' ? 'edited example' : 'simulated');
    $('fileSettings').textContent = settings.join(' · ');
    try {
      const options = target.id === 'pendulum' ? {cycleCount:Number(next.cycleCount)} : {};
      const points = Benchplot.readings(target, next.rows, options);
      Benchplot.fit(points, next.origin);
      $('fileCheck').textContent = points.length + ' complete readings. The fit will be recalculated.';
    } catch (error) {
      $('fileCheck').textContent = 'Unfinished experiment. ' + error.message + ' You can edit it after opening.';
    }
    $('fileWarning').textContent = existing
      ? 'Opening this file replaces the ' + target.name + ' table and settings in this tab. You can download the current table first.'
      : 'Other experiments in this tab will stay as they are.';
    $('saveExisting').hidden = !existing;
    $('fileOptions').hidden = true;
    $('filePreview').hidden = $('openLab').hidden = false;
    $('dismissFile').textContent = 'Cancel';
    $('openLab').textContent = existing ? 'Replace table' : 'Open file';
    $('fileTitle').focus();
  } catch (error) {
    if (request !== fileRequest || !$('files').open) return;
    preview = null;
    $('fileStatus').textContent = '';
    $('fileError').textContent = error.message + ' Your work is unchanged.';
    $('chooseLab').focus();
  }
};
$('openLab').onclick = () => {
  if (!preview || !$('files').open) return;
  const {preset:target, draft:next} = preview;
  drafts.set(target.id, next);
  $('experiment').value = target.id;
  $('files').close();
  selectExperiment();
  $('experiment').focus();
};
$('csv').onclick = () => {
  const {points,fit} = model;
  const extra = preset.id === 'pendulum' ? ['Oscillations timed'] : [];
  // CSV quoting alone doesn't prevent a spreadsheet from evaluating a header.
  const columns = readingColumns().map(label => /^[=+@-]/.test(label) ? 'Input · ' + label : label);
  const rows = [['Row', ...columns,...extra,'x · '+model.labels[0],'y · '+model.labels[1],'Fitted '+model.labels[1],'Residual · '+model.labels[1],'Data source','Fit']];
  points.forEach((p,i) => rows.push([p.row,...p.raw,...(preset.id === 'pendulum' ? [Number(draft.cycleCount)] : []),p.x,p.y,fit.predict(p.x),fit.residuals[i],sourceLabel(),fitLabel()]));
  const csv = rows.map(r => r.map(v => typeof v === 'number' ? String(v) : '"' + v.replaceAll('"','""') + '"').join(',')).join('\r\n');
  download(new Blob(['\ufeff'+csv+'\r\n'],{type:'text/csv;charset=utf-8'}),exportName('.csv'));
};
$('png').onclick = () => {
  const out = document.createElement('canvas');
  const {fit} = model;
  // Encoding can finish after the user has switched view or experiment.
  const name = exportName(draft.residual ? '-residuals.png' : '-fit.png');
  out.dataset.caption = [sourceLabel(),fitLabel(),'Slope = ' + fmt(fit.slope),'Intercept = ' + fmt(fit.intercept),$('r2label').textContent + ' = ' + fmt(fit.r2)].join('   ·   ');
  plot(out,920,560,2,model,draft.residual,-1,preset.name + '  /  ' + $('charttitle').textContent);
  out.toBlob(b => download(b, name));
};
$('experiment').onchange = selectExperiment;
for (const [id, axis] of [['xLabel','x'],['yLabel','y']]) $(id).oninput = e => {
  draft.labels[axis] = e.target.value;
  readingColumns().forEach((name, j) => $('c' + j).textContent = name);
  showRows();
};
$('cycleCount').oninput = e => {
  draft.cycleCount = e.target.value;
  updateCycleControl();
  calculate();
};
$('origin').onchange = e => {draft.origin = e.target.checked; calculate();};
$('report').onclick = () => window.print();
$('guide').onclick = () => $('help').showModal();
$('skipRows').onclick = () => $('readingActions').focus();
// WebKit can scroll just the caret into view, clipping the field below it.
$('rows').addEventListener('focusin', ({target}) => {
  if (target.matches(':focus-visible')) target.scrollIntoView({block:'nearest', inline:'nearest'});
});
$('add').onclick = addRow;
$('empty').onclick = () => requestReplace(false);
$('sample').onclick = () => requestReplace(true);
$('replace').onclick = () => { $('confirm').close(); pending(); };
$('paste').onclick = () => openPaste();
$('bulk').oninput = clearImportError;
$('decimalComma').onchange = clearImportError;
$('pasteform').onsubmit = e => {
  e.preventDefault();
  try {
    const decimalComma = $('decimalComma').checked;
    const rows = Benchplot.parse($('bulk').value, decimalComma);
    Benchplot.readings(preset, rows, readingOptions(), Benchplot.sourceLines($('bulk').value, decimalComma));
    replaceRows(rows,'user');
    $('importer').close();
    // A paste into a cell removes that cell when the new table is rendered.
    $('paste').focus();
  } catch (err) {
    $('importerror').textContent = err.message;
    $('bulk').setAttribute('aria-invalid','true');
    $('bulk').focus();
  }
};
for (const btn of document.querySelectorAll('[data-close]')) btn.onclick = () => btn.closest('dialog').close();
for (const id of ['fit','residual']) $(id).onclick = () => {draft.residual = id === 'residual'; hideTip(); draw();};
$('inspect').onclick = () => selectPoint(draft.selectedRow ? -1 : 0, true);
$('dismiss').onclick = () => selectPoint(-1, true);
$('point').oninput = e => selectPoint(e.target.valueAsNumber);
$('previous').onclick = () => selectPoint($('point').valueAsNumber-1, true);
$('next').onclick = () => selectPoint($('point').valueAsNumber+1, true);
$('inspector').onkeydown = e => {
  if (e.key === 'Escape') selectPoint(-1, true);
};
chart.onpointermove = chart.onclick = inspect;
chart.onpointerleave = e => {if (e.pointerType !== 'touch') {hideTip(); draw();}};
for (const p of experiments) $('experiment').add(new Option(p.name,p.id));
if (location.hash === '#overlap') {
  $('experiment').value = 'linear';
  drafts.set('linear', {
    rows:[['0','0'],['1','2'],['1','2'],['2','2']],
    source:'example', origin:false, residual:true
  });
}
// Use millivolts so the rounded readings match the classroom worksheet.
if (location.hash === '#rc=ideal' || location.hash === '#rc=offset') {
  const offset = location.hash === '#rc=offset' ? 100 : 0;
  const rows = [5000, 1839, 677, 249, 92, 34].map((mv, i) =>
    [String(i * 10), ((mv + offset) / 1000).toFixed(3)]);
  $('experiment').value = 'rc';
  drafts.set('rc', {
    rows, source:'example', origin:false, residual:true, selectedRow:6,
    meter:offset ? 'Simulated · +0.10 V offset' : 'Simulated · ideal meter'
  });
}
const handoff = /^#timing=(\d{3})$/.exec(location.hash);
if (handoff) {
  const pendulum = experiments.find(p => p.id === 'pendulum');
  const rows = pendulum?.timingExample?.(Number(handoff[1]));
  if (rows) {
    $('experiment').value = pendulum.id;
    drafts.set(pendulum.id, {rows:rows.map(pair => pair.map(String)), source:'lesson', origin:false, residual:true, selectedRow:2, cycleCount:'10'});
  }
}
selectExperiment();
new ResizeObserver(draw).observe(chart);
// Printing can use a very different page shape from the screen. Draw to a
// separate canvas at a fixed aspect ratio and keep the editable table intact.
window.onbeforeprint = () => {
  if (!model) return;
  const paper = $('printChart'), table = $('printRows');
  paper.setAttribute('aria-label', chart.getAttribute('aria-label'));
  plot(paper,700,285,2,model,draft.residual);
  $('printFit').textContent = fitLabel();
  table.replaceChildren();
  const {points, fit} = model;
  const caption = table.createCaption();
  caption.textContent = 'Fitted values and residuals refer to ' + model.labels[1] + '. Results are rounded for display.';
  if (preset.id === 'pendulum') caption.textContent += ' Period = total time / ' + draft.cycleCount + ' oscillations.';
  if (fit.nearRoundoff && !draft.residual) caption.textContent += ' Tiny residuals may reflect numerical rounding.';
  const head = table.createTHead().insertRow();
  // The raw column is already the plotted value for an identity transform.
  const axes = ['x','y'].filter((_,i) => preset.transform[i] !== 'identity');
  const labels = axes.map(axis => axis + ' · ' + model.labels[axis === 'x' ? 0 : 1]);
  for (const label of ['Row', ...readingColumns(), ...labels, 'Fitted ' + model.labels[1], 'Residual · ' + model.labels[1]]) {
    const th = document.createElement('th');
    th.scope = 'col';
    th.textContent = label;
    head.append(th);
  }
  const body = table.createTBody();
  points.forEach((p,i) => {
    const row = body.insertRow();
    const raw = draft.rows[p.row-1].map(v => v.trim());
    const converted = axes.map(axis => coordinate(axis,p[axis]));
    const predicted = coordinate('y',fit.predict(p.x));
    for (const v of [p.row,...raw,...converted,predicted,signed(fit.residuals[i])]) {
      row.insertCell().textContent = v;
    }
  });
  document.body.classList.add('printing');
};
window.onafterprint = () => {
  document.body.classList.remove('printing');
  $('printRows').replaceChildren();
  $('printChart').width = 0;
  draw();
};
