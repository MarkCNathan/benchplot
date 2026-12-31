const test = require('node:test');
const assert = require('node:assert/strict');
const LabFile = require('../lab-file.js');
const Benchplot = require('../core.js');
const experiments = require('../experiments.js');

const preset = id => experiments.find(e => e.id === id);
const save = (id, draft) => LabFile.write(preset(id), draft, experiments, Benchplot.limit);
const open = text => LabFile.read(text, experiments, Benchplot.limit);
const basic = () => ({rows:[['1','2.00'],['3','4']], origin:false, source:'user'});

test('every preset reopens with the same readings, fit and units', () => {
  for (const p of experiments) {
    const data = {
      rows:Benchplot.examples(p, 20), source:'example', origin:p.id !== 'rc',
      cycleCount:'20', labels:{x:'Time (s)', y:'Height (cm)'}, residual:true,
      selectedRow:2, result:{value:99}, privateNote:'Do not include'
    };
    const text = save(p.id, data);
    const {preset:stored, draft} = open(text);
    assert.equal(stored, p);
    assert.deepEqual(draft.rows, data.rows);
    assert.equal(draft.selectedRow, 2);
    assert.equal(draft.origin, data.origin);
    assert.equal(draft.residual, true);
    assert.equal(draft.fromFile, true);
    assert.doesNotMatch(text, /privateNote|result|fromFile/);
    assert.equal('cycleCount' in draft, p.id === 'pendulum');
    assert.equal('labels' in draft, p.id === 'linear');
    const points = d => Benchplot.readings(p, d.rows, {cycleCount:Number(d.cycleCount)});
    assert.equal(Benchplot.fit(points(data), data.origin).slope, Benchplot.fit(points(draft), draft.origin).slope);
    assert.equal(save(p.id, draft), text);
  }
});

test('unfinished and blank rows retain their exact text and physical row numbers', () => {
  const data = {...basic(), rows:[[' 25.000 ','1e+1'],['',''],['100','']], cycleCount:''};
  const {draft} = open('\uFEFF' + save('pendulum', data));
  assert.equal(draft.cycleCount, '');
  assert.deepEqual(draft.rows, data.rows);
  assert.throws(() => Benchplot.readings(preset('pendulum'), draft.rows), /Row 3/);
  draft.rows[2][1] = '20';
  assert.equal(data.rows[2][1], '');
  const points = Benchplot.readings(preset('pendulum'), draft.rows);
  assert.deepEqual(points.map(p => p.row), [1, 3]);
  assert.equal(Benchplot.fit(points).slope, 4);
});

test('an edited RC experiment cannot be mistaken for an untouched simulated meter', () => {
  const rc = {...basic(), source:'example', meter:'Simulated · +0.10 V offset'};
  assert.equal(open(save('rc', rc)).draft.meter, rc.meter);
  rc.source = 'edited';
  assert.equal(open(save('rc', rc)).draft.meter, undefined);
});

test('only supported experiments, settings and fields can be opened', () => {
  const original = JSON.parse(save('ohm', basic()));
  for (const overrides of [
    {format:'other'}, {version:2}, {experiment:'toString'}, {origin:1}, {source:'lab'},
    {source:'lesson'}, {selectedRow:1.5}, {selectedRow:3}, {residual:'false'}, {meter:'no'},
    {labels:{}}, {cycleCount:'20'}, {predictions:[3,4]}, {constructor:{}},
    {experiment:'rc', origin:true}, {experiment:'rc', meter:'other'}, {experiment:'linear'},
    {experiment:'linear', labels:{x:'\n', y:''}}, {experiment:'linear', labels:{x:'x', y:'y'.repeat(81)}},
    {experiment:'pendulum', cycleCount:10}, {experiment:'pendulum', cycleCount:'10 swings'}
  ]) assert.throws(() => open(JSON.stringify({...original,...overrides})), Error);
  for (const value of ['', '1 2\n3 4', '[]', 'null', '{"format":', '{"__proto__":{}}']) {
    assert.throws(() => open(value), Error);
  }
  assert.throws(() => open(JSON.stringify(original).replace('{','{"__proto__":{},')), /Unexpected/);
});

test('malformed or oversized lab files never silently truncate data', () => {
  const rows = Array.from({length:500}, () => ['1','2']);
  assert.deepEqual(open(save('spring', {...basic(), rows})).draft.rows, rows);
  for (const invalid of [null, [], [...rows, ['3','4']], [[1,2]], [['1']], [['1','2','3']],
    ['1','2'], [['1','a\nb']], [['1','x'.repeat(1025)]]]) {
    assert.throws(() => save('spring', {...basic(), rows:invalid}), Error);
  }
  assert.throws(() => open('Ω'.repeat(1048577)), /2 MiB/);
  assert.throws(() => LabFile.checkLength(2 * 1024 * 1024 + 1), /2 MiB/);
  assert.throws(() => save('spring', {...basic(), rows:rows.map(() => ['測'.repeat(1024),'測'.repeat(1024)])}), /2 MiB/);
});
