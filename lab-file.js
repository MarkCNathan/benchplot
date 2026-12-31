// Store a single editable experiment. Results are always recalculated on open.
const LabFile = (() => {
  const maxBytes = 2 * 1024 * 1024;
  const meters = ['Simulated · ideal meter', 'Simulated · +0.10 V offset'];
  const invalid = reason => { throw new Error(reason); };
  const object = value => value !== null && typeof value === 'object' && !Array.isArray(value);
  const singleLine = (text, max) => typeof text === 'string' && text.length <= max &&
    !/[\u0000-\u001f\u007f]/.test(text);

  function checkLength(size) {
    if (size > maxBytes) invalid('This file exceeds the 2 MiB limit for one experiment.');
  }

  function read(text, presets, limit) {
    if (typeof text !== 'string') invalid('Choose a Benchplot lab file.');
    checkLength(new TextEncoder().encode(text).length);
    let file;
    try {
      file = JSON.parse(text.replace(/^\uFEFF/, ''));
    } catch {
      invalid('Could not read this file. Choose a .benchplot.json file saved by Benchplot.');
    }
    if (!object(file) || file.format !== 'benchplot-lab') {
      invalid('Choose a .benchplot.json file. To import two columns, use Paste data.');
    }
    if (file.version !== 1) invalid('This version of Benchplot cannot open that lab file version.');
    const preset = presets.find(p => p.id === file.experiment);
    if (!preset) invalid('Unknown experiment in this lab file.');
    const allowed = ['format','version','experiment','rows','source','origin','residual','selectedRow'];
    if (preset.id === 'linear') allowed.push('labels');
    if (preset.id === 'pendulum') allowed.push('cycleCount');
    if (preset.id === 'rc') allowed.push('meter');
    if (Object.keys(file).some(key => !allowed.includes(key))) invalid('Unexpected field in the lab file.');

    // A lab file can contain unfinished readings. Keep the literal text,
    // including blanks, so a student can fix them after opening the file.
    if (!Array.isArray(file.rows) || !file.rows.length || file.rows.length > limit) {
      invalid('A lab file must contain 1 to ' + limit + ' rows.');
    }
    for (const [i, row] of file.rows.entries()) {
      if (!Array.isArray(row) || row.length !== 2 || !row.every(v => singleLine(v, 1024))) {
        invalid('Row ' + (i + 1) + ' needs two single-line cells of at most 1,024 characters each.');
      }
    }
    if (typeof file.origin !== 'boolean' || typeof file.residual !== 'boolean' ||
        (file.origin && preset.id === 'rc')) invalid('Invalid fit or chart settings.');
    if (file.selectedRow !== null && (!Number.isInteger(file.selectedRow) ||
        file.selectedRow < 1 || file.selectedRow > file.rows.length)) invalid('Invalid selected reading.');
    if (!['user','example','lesson','edited'].includes(file.source) ||
        (file.source === 'lesson' && preset.id !== 'pendulum')) invalid('Invalid reading source.');

    const draft = {
      rows:file.rows, source:file.source, origin:file.origin, residual:file.residual,
      selectedRow:file.selectedRow, fromFile:true
    };
    if (preset.id === 'pendulum') {
      const cycles = file.cycleCount;
      // The browser's number input cannot round-trip arbitrary text.
      if (!singleLine(cycles, 80) || (cycles !== '' &&
          (!/^-?(?:\d+|\d*\.\d+)(?:[eE][+-]?\d+)?$/.test(cycles) || !Number.isFinite(+cycles)))) {
        invalid('Invalid oscillation count field.');
      }
      draft.cycleCount = cycles;
    }
    if (preset.id === 'linear') {
      const labels = file.labels;
      if (!object(labels) || Object.keys(labels).length !== 2 ||
          !singleLine(labels.x, 80) || !singleLine(labels.y, 80)) invalid('Invalid custom axis labels.');
      draft.labels = {x:labels.x, y:labels.y};
    }
    if (file.meter !== undefined) {
      if (!meters.includes(file.meter) || file.source !== 'example') invalid('Invalid simulated meter.');
      draft.meter = file.meter;
    }
    return {preset, draft};
  }

  function write(preset, draft, presets, limit) {
    const file = {
      format:'benchplot-lab', version:1, experiment:preset.id, rows:draft.rows,
      source:draft.source, origin:draft.origin, residual:draft.residual ?? false,
      selectedRow:draft.selectedRow ?? null
    };
    if (preset.id === 'pendulum') file.cycleCount = draft.cycleCount;
    if (preset.id === 'linear') file.labels = draft.labels;
    if (preset.id === 'rc' && draft.source === 'example' && draft.meter) file.meter = draft.meter;
    const text = JSON.stringify(file, null, 2) + '\n';
    read(text, presets, limit);
    return text;
  }
  return {read, write, checkLength};
})();
if (typeof module !== 'undefined') module.exports = LabFile;
