// Optional end-to-end check. See CONTRIBUTING.md for setup.
const assert = require('node:assert/strict');
const {mkdtempSync, rmSync, readFileSync, copyFileSync} = require('node:fs');
const {tmpdir} = require('node:os');
const {join} = require('node:path');
const {pathToFileURL} = require('node:url');
const {chromium} = require('playwright-core');

async function openTab(context, link) {
  // The lesson and notebook open each other with rel="noopener".
  const [tab] = await Promise.all([context.waitForEvent('page'), link.click()]);
  await tab.waitForLoadState();
  assert.equal(await tab.evaluate(() => window.opener === null), true);
  return tab;
}

async function report(app, inspect) {
  await app.emulateMedia({media:'print'});
  await app.evaluate(() => window.dispatchEvent(new Event('beforeprint')));
  try {
    assert.equal(await app.isVisible('#printChart'), true);
    assert.equal(await app.isVisible('#chart'), false);
    // Shrinking the page must preserve round points and readable axis labels.
    const distortion = await app.locator('#printChart').evaluate(c =>
      Math.abs((c.clientWidth / c.clientHeight) / (c.width / c.height) - 1));
    assert.ok(distortion < 0.01);
    await inspect();
  } finally {
    await app.evaluate(() => window.dispatchEvent(new Event('afterprint')));
    await app.emulateMedia({media:'screen'});
  }
  assert.equal(await app.isVisible('#chart'), true);
  assert.equal(await app.locator('#printRows tr').count(), 0);
}

async function checkTableKeyboard(app) {
  const press = key => app.keyboard.press(key);
  const active = () => app.evaluate(() => document.activeElement.id);
  // A full table has 1,500 controls. Reach its actions without changing data.
  await app.focus('#paste');
  await press('Tab');
  assert.equal(await active(), 'skipRows');
  await press('Enter');
  assert.equal(await active(), 'readingActions');
  await press('Tab');
  assert.equal(await active(), 'empty'); // Add row is disabled at 500.
  await press('Enter');
  assert.ok(await app.getByRole('dialog', {name:'Replace current readings?'}).isVisible());
  assert.ok(await app.evaluate(() => document.activeElement.matches('#confirm [data-close]')));
  await press('Enter');
  assert.equal(await app.locator('#rows tr').count(), 500);

  // A direct paste can replace the very cell that opened the dialog.
  const first = app.locator('#rows input').first();
  await first.focus();
  await first.evaluate(el => {
    const data = new DataTransfer();
    data.setData('text/plain', '1 2\n3 oops');
    el.dispatchEvent(new ClipboardEvent('paste', {clipboardData:data, bubbles:true, cancelable:true}));
  });
  assert.ok(await app.getByRole('dialog', {name:'Paste two columns'}).isVisible());
  assert.equal(await app.inputValue('#bulk'), '1 2\n3 oops');
  await app.click('#pasteform .primary');
  assert.equal(await active(), 'bulk');
  assert.equal(await app.getAttribute('#bulk', 'aria-invalid'), 'true');
  assert.match(await app.innerText('#importerror'), /line 2/);
  assert.equal(await app.locator('#rows tr').count(), 500);
  await app.fill('#bulk', Array.from({length:24}, (_,i) => i + ' ' + 2*i).join('\n'));
  assert.equal(await app.getAttribute('#bulk', 'aria-invalid'), null);
  await app.click('#pasteform .primary');
  assert.equal(await active(), 'paste');
  await press('Tab');
  assert.equal(await active(), 'skipRows');
  // Shift+Tab used to put the current field or Remove button under the header.
  await app.focus('#add');
  for (let i = 0; i < 24 * 3; i++) {
    await press('Shift+Tab');
    const visible = await app.evaluate(() => {
      const el = document.activeElement;
      const r = el.getBoundingClientRect();
      return el.closest('#rows') && document.elementFromPoint(r.x+r.width/2, r.y+r.height/2) === el;
    });
    assert.ok(visible, 'Hidden table control after ' + (i+1) + ' steps');
  }
}

async function check(context, file) {
  const original = await context.newPage();
  await original.goto(pathToFileURL(file).href);
  const first = original.locator('#rows input').first();
  await first.fill('33');
  const lesson = await openTab(context, original.getByText('Try the timing lab'));
  await lesson.locator('[data-time="21"]').click();
  const app = await openTab(context, lesson.locator('#inspect'));
  const text = selector => app.locator(selector).innerText();
  const pressed = key => app.keyboard.press(key);
  const active = () => app.evaluate(() => document.activeElement.id);
  const slider = app.locator('#point');
  assert.equal(await first.inputValue(), '33');
  assert.equal(await text('#charttitle'), 'Residuals');
  assert.equal(await text('#source'), 'Simulated timing lab');
  assert.equal(await text('#rowlabel'), 'Row 2');
  assert.equal(await text('#yvalue'), '4.41');
  assert.match(await text('#residualvalue'), /^\+0\.267755/);
  assert.match(await slider.getAttribute('aria-valuetext'), /Row 2.*4\.41.*Fitted.*4\.14224.*Residual.*s²/);
  await report(app, async () => {
    const middle = await app.locator('#printRows tbody tr').nth(1).locator('td').allTextContents();
    assert.deepEqual(middle, ['2','100','21','1','4.41','4.1422449','+0.2677551']);
  });

  await app.click('#fit');
  assert.equal(await text('#rowlabel'), 'Row 2');
  await app.click('#previous');
  assert.equal(await active(), 'point');
  assert.equal(await text('#announce'), '');
  // The description must not announce the same reading again on focus.
  assert.match(await slider.getAttribute('aria-valuetext'), /Row 1.*Fitted.*Residual.*minus 0\.167/);
  assert.doesNotMatch(await slider.getAttribute('aria-describedby') || '', /\b(rowlabel|pointValues)\b/);
  assert.equal(await slider.getAttribute('aria-details'), 'pointValues');
  assert.equal(await app.isDisabled('#previous'), true);
  await pressed('End');
  assert.equal(await text('#rowlabel'), 'Row 3');
  assert.equal(await app.isDisabled('#next'), true);
  await pressed('Escape');
  assert.equal(await active(), 'inspect');
  assert.equal(await app.isVisible('#inspector'), false);
  await pressed('Enter');
  assert.equal(await active(), 'point');
  await pressed('ArrowRight');
  assert.equal(await text('#rowlabel'), 'Row 2');
  await app.locator('#rows input').nth(3).fill('20');
  assert.equal(await text('#source'), 'Edited example');
  assert.equal(await text('#residualvalue'), '0');
  assert.match(await slider.getAttribute('aria-valuetext'), /Residual · Period² \(s²\) 0$/);

  const paste = async data => {
    await app.click('#paste');
    await app.fill('#bulk', data);
    await app.click('#pasteform .primary');
  };
  await app.selectOption('#experiment','pendulum');
  assert.ok(await app.isVisible('#cycleControl'));
  assert.equal(await app.inputValue('#cycleCount'), '10');
  await app.click('#sample');
  if (await app.isVisible('#confirm')) await app.click('#replace');
  const tenSwingResult = await text('#value');
  await app.fill('#cycleCount','20');
  assert.equal(await text('#c1'), '20 swings (s)');
  assert.equal(await app.locator('#rows input').nth(1).getAttribute('aria-label'), 'Row 1, 20 swings (s)');
  await app.click('#paste');
  assert.equal(await text('#format'), 'Length (cm) → 20 swings (s)');
  await app.click('#importer [data-close]');
  await app.click('#sample');
  assert.equal(await app.locator('#rows input').nth(1).inputValue(), '18.1');
  assert.equal(await text('#value'), tenSwingResult);
  await paste('25 20\n100 40\n225 60');
  assert.match(await text('#value'), /^9\.8696/);
  assert.equal(await text('#source'), 'Your readings');
  await app.fill('#cycleCount','2.5');
  assert.match(await text('#message'), /positive whole number/);
  assert.equal(await app.isDisabled('#csv'), true);
  await app.fill('#cycleCount','20');
  const [pendulumCsv] = await Promise.all([app.waitForEvent('download'), app.click('#csv')]);
  const pendulumRows = readFileSync(await pendulumCsv.path(), 'utf8').trim().split(/\r?\n/);
  assert.match(pendulumRows[0], /Oscillations timed/);
  assert.equal(pendulumRows[1].split(',')[3], '20');
  await report(app, async () => {
    assert.match(await app.locator('#printRows caption').innerText(), /20 oscillations/);
    assert.equal(await app.locator('#printRows thead th').nth(2).innerText(), '20 swings (s)');
  });
  await app.selectOption('#experiment','ohm');
  assert.equal(await app.isHidden('#cycleControl'), true);
  await app.selectOption('#experiment','pendulum');
  assert.equal(await app.inputValue('#cycleCount'), '20');
  await app.selectOption('#experiment','ohm');
  await paste('0 0\n10 1\n20 2\n30 3');
  await app.click('#residual');
  assert.equal(await app.isVisible('#roundoff'), true);
  await app.click('#fit');
  assert.equal(await app.isVisible('#roundoff'), false);
  await app.selectOption('#experiment','linear');
  await app.fill('#xLabel', 'Time (s)');
  await app.fill('#yLabel', 'Distance (cm)');
  assert.equal(await app.locator('#c0').innerText(), 'Time (s)');
  assert.equal(await app.locator('#c1').innerText(), 'Distance (cm)');
  assert.match(await app.getAttribute('#chart', 'aria-label'), /Distance \(cm\) against Time \(s\)/);
  const [labelCsv] = await Promise.all([app.waitForEvent('download'), app.click('#csv')]);
  assert.match(readFileSync(await labelCsv.path(), 'utf8'), /"Time \(s\)"/);
  await app.selectOption('#experiment','ohm');
  await app.selectOption('#experiment','linear');
  assert.equal(await app.inputValue('#xLabel'), 'Time (s)');
  assert.equal(await app.inputValue('#yLabel'), 'Distance (cm)');
  await app.fill('#xLabel', '=1+2');
  await app.fill('#yLabel', 'Length, "cm"');
  const [literalCsv] = await Promise.all([app.waitForEvent('download'), app.click('#csv')]);
  assert.ok(readFileSync(await literalCsv.path(), 'utf8').includes('"Input · =1+2","Length, ""cm"""'));
  await report(app, async () => {
    assert.ok((await app.innerText('#printRows caption')).includes('Length, "cm"'));
  });
  await app.fill('#xLabel', '');
  await app.fill('#yLabel', '');
  assert.equal(await app.innerText('#c0'), 'x');
  assert.equal(await app.innerText('#c1'), 'y');
  // Simulate two spreadsheet cells per row; no actual clipboard is required.
  const oldRows = await app.locator('#rows input').evaluateAll(inputs => inputs.map(input => input.value));
  const oldSlope = await text('#slope');
  const oldIntercept = await text('#intercept');
  const viewport = app.viewportSize();
  await app.setViewportSize({width:320,height:800});
  await app.locator('#rows input').first().evaluate(el => {
    el.focus();
    const data = new DataTransfer();
    data.setData('text/plain', '1,5\t2,75\n3,5\t7.25');
    el.dispatchEvent(new ClipboardEvent('paste', {clipboardData:data, bubbles:true, cancelable:true}));
  });
  assert.equal(await app.isVisible('#importer'), true);
  assert.equal(await app.isChecked('#decimalComma'), false);
  await pressed('Shift+Tab');
  assert.equal(await active(), 'decimalComma');
  await pressed('Space');
  assert.equal(await app.isChecked('#decimalComma'), true);
  await app.click('#pasteform .primary');
  assert.ok(await app.isVisible('#importer'));
  assert.equal(await active(), 'bulk');
  assert.equal(await app.inputValue('#bulk'), '1,5\t2,75\n3,5\t7.25');
  assert.match(await text('#importerror'), /line 2/);
  assert.deepEqual(await app.locator('#rows input').evaluateAll(inputs => inputs.map(input => input.value)), oldRows);
  assert.equal(await text('#slope'), oldSlope);
  assert.equal(await text('#intercept'), oldIntercept);
  assert.ok(await app.locator('#importer').evaluate(dialog => dialog.scrollWidth <= dialog.clientWidth));
  await app.fill('#bulk', '1,5\t2,75\n3,5\t7,25');
  await app.click('#pasteform .primary');
  assert.equal(await app.isVisible('#importer'), false);
  assert.deepEqual(await app.locator('#rows input').evaluateAll(inputs => inputs.map(input => input.value)), ['1.5','2.75','3.5','7.25']);
  assert.equal(await text('#slope'), '2.25');
  assert.equal(await text('#intercept'), '-0.625');
  const [decimalCsv] = await Promise.all([app.waitForEvent('download'), app.click('#csv')]);
  const decimalRows = readFileSync(await decimalCsv.path(), 'utf8').trim().split(/\r?\n/);
  assert.deepEqual(decimalRows[1].split(',').slice(0,3), ['1','1.5','2.75']);
  assert.deepEqual(decimalRows[2].split(',').slice(0,3), ['2','3.5','7.25']);
  await app.click('#paste');
  assert.equal(await app.isChecked('#decimalComma'), false);
  await app.fill('#bulk', '1,2\n2,4');
  await app.click('#pasteform .primary');
  assert.deepEqual(await app.locator('#rows input').evaluateAll(inputs => inputs.map(input => input.value)), ['1','2','2','4']);
  await app.setViewportSize(viewport);
  await paste('4 3\n5 4\n6 4');
  await app.check('#origin');
  assert.equal(await text('#r2label'), 'CENTRED R²');
  assert.equal(await text('#r2'), '0.59091');
  await report(app, async () => {
    assert.match(await text('#printFit'), /through zero/i);
    const line = await app.locator('#printRows tbody tr').first().locator('td').allTextContents();
    assert.deepEqual(line.slice(0,3), ['1','4','3']);
    assert.equal(line.length, 5);
    assert.ok(Math.abs(Number(line[3]) - 32/11) < 1e-7);
    assert.ok(Math.abs(Number(line[4]) - 1/11) < 1e-7);
  });
  await app.uncheck('#origin');
  assert.equal(await text('#r2label'), 'R²');
  await paste('1700000000 20.12345678\n1700000001 20.12345679\n1700000002 20.12345680');
  assert.equal(await app.isVisible('#axisnote'), true);
  await app.click('#inspect');
  await pressed('ArrowRight');
  assert.equal(await text('#xvalue'), '1700000001');
  assert.equal(await text('#yvalue'), '20.12345679');
  await report(app, async () => {
    const middle = await app.locator('#printRows tbody tr').nth(1).locator('td').allTextContents();
    assert.equal(middle[1], '1700000001');
    assert.equal(middle[2], '20.12345679');
    assert.ok(Math.abs(Number(middle[3]) - 20.12345679) < 1e-12);
  });
  await paste('1 3\n2 5\n2 5\n3 7');
  assert.equal(await app.isVisible('#axisnote'), false);
  await app.click('#inspect');
  await pressed('ArrowRight');
  await pressed('ArrowRight');
  assert.equal(await text('#rowlabel'), 'Row 3');
  assert.equal(await text('#fittedvalue'), '5');
  assert.equal(await text('#residualvalue'), '0');
  await app.click('#rows tr:first-child button');
  assert.equal(await text('#rowlabel'), 'Row 2');
  await app.click('#add');
  await app.click('#add');
  await app.locator('#rows input').nth(-2).fill('4');
  assert.equal(await app.isVisible('#inspector'), false);
  assert.equal(await app.isDisabled('#inspect'), true);
  await app.locator('#rows input').last().fill('10');
  await app.click('#inspect');
  await pressed('End');
  assert.equal(await slider.inputValue(), '3'); // Fourth point, fifth source row.
  assert.equal(await text('#rowlabel'), 'Row 5');
  assert.equal(await text('#rows .mark td:first-child'), '5');
  assert.equal(await text('#residualvalue'), '+0.18181818');
  const [csv] = await Promise.all([app.waitForEvent('download'), app.click('#csv')]);
  const rows = readFileSync(await csv.path(), 'utf8').trim().split(/\r?\n/).slice(1);
  assert.deepEqual(rows.map(row => Number(row.split(',')[0])), [1,2,3,5]);
  assert.equal(Number(rows[3].split(',')[6]).toFixed(8), '0.18181818');
  await report(app, async () => {
    assert.match(await text('#printFit'), /free intercept/i);
    assert.deepEqual(await app.locator('#printRows tbody td:first-child').allTextContents(), ['1','2','3','5']);
    assert.equal(await text('#printRows tbody tr:last-child td:last-child'), '+0.18181818');
  });
  assert.equal(await text('#rowlabel'), 'Row 5');

  await paste(Array.from({length:500}, (_,i) => [i,2*i].join(' ')).join('\n'));
  await app.click('#inspect');
  await pressed('End');
  assert.equal(await text('#rowlabel'), 'Row 500');
  assert.ok(await app.locator('.tablebox').evaluate(box => box.scrollTop > 0));
  await pressed('Home');
  assert.equal(await text('#rowlabel'), 'Row 1');
  assert.ok(await app.locator('.tablebox').evaluate(box => box.scrollTop < 1));
  for (const width of [1024, 781, 768, 393, 320]) {
    await app.setViewportSize({width, height:800});
    assert.ok(await app.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
      'Horizontal overflow at ' + width + 'px');
  }
  await report(app, async () => {
    assert.equal(await app.locator('#printRows tbody tr').count(), 500);
    assert.equal(await text('#printRows tbody tr:last-child td:first-child'), '500');
  });
  const pdf = await app.pdf({format:'A4'});
  assert.equal(pdf.subarray(0,4).toString(), '%PDF');
  assert.equal(await app.locator('#printRows tr').count(), 0);
  assert.equal(await app.locator('#rows tr').count(), 500);
  await checkTableKeyboard(app);
}

async function checkZeroDecay(context, file) {
  const page = await context.newPage();
  await page.goto(pathToFileURL(file).href);
  await page.selectOption('#experiment', 'rc');
  const rows = ['0 1.2', '1 1.1', '2 1.0', '3 1.1', '4 1.2'];
  for (const order of [rows, [...rows].reverse()]) {
    await page.click('#paste');
    await page.fill('#bulk', order.join('\n'));
    await page.click('#pasteform .primary');
    assert.equal(await page.innerText('#slope'), '0');
    assert.equal(await page.innerText('#value'), '—');
    assert.match(await page.innerText('#message'), /no finite time constant/i);
    const [download] = await Promise.all([page.waitForEvent('download'), page.click('#csv')]);
    const points = readFileSync(await download.path(), 'utf8').trim().split('\r\n').slice(1);
    assert.equal(points.length, rows.length);
    const fitted = points.map(row => Number(row.split(',')[5]));
    assert.ok(fitted.every(value => value === fitted[0] && value > 0));
    const residuals = points.map(row => Number(row.split(',')[6]));
    assert.ok(residuals[0] > 0 && residuals[2] < 0 && residuals[4] === residuals[0]);
  }
  await page.close();
}

async function checkPlotDownloads(context, file) {
  const page = await context.newPage();
  await page.goto(pathToFileURL(file).href);
  await page.selectOption('#experiment', 'linear');
  await page.click('#paste');
  await page.fill('#bulk', '1, 2\n2, 3\n3, 5');
  await page.click('#pasteform .primary');
  assert.equal(await page.innerText('#slope'), '1.5');
  const save = async (button, name) => {
    const [file] = await Promise.all([page.waitForEvent('download'), page.click(button)]);
    assert.equal(file.suggestedFilename(), 'benchplot-linear-user' + name);
    return readFileSync(await file.path());
  };
  const fit = await save('#png', '-fit.png');
  await page.click('#residual');
  const residuals = await save('#png', '-residuals.png');
  for (const png of [fit, residuals]) {
    assert.equal(png.subarray(0, 8).toString('hex'), '89504e470d0a1a0a');
    assert.equal(png.readUInt32BE(16), 1840);
    assert.equal(png.readUInt32BE(20), 1120);
  }
  assert.ok(!fit.equals(residuals), 'The two views must give different graphs');
  const csv = await save('#csv', '.csv');
  const rows = csv.toString().trim().split('\r\n').slice(1);
  assert.deepEqual(rows.map(row => Math.sign(Number(row.split(',')[6]))), [1, -1, 1]);
  await page.close();
}

async function main() {
  const browser = await chromium.launch(process.env.CHROME_PATH
    ? {executablePath:process.env.CHROME_PATH} : {channel:'chrome'});
  const folder = mkdtempSync(join(tmpdir(), 'benchplot-'));
  try {
    const file = join(folder, 'Renamed lab notebook.html');
    copyFileSync(process.argv[2] || join(__dirname, '..', 'Benchplot.html'), file);
    const context = await browser.newContext({offline:true, acceptDownloads:true});
    context.setDefaultTimeout(10000);
    const errors = [];
    context.on('page', page => page.on('pageerror', err => errors.push(err.message)));
    context.on('request', request => {
      if (/^https?:/.test(request.url())) errors.push(request.url());
    });
    const notebook = await context.newPage();
    await notebook.goto(pathToFileURL(file).href);
    await notebook.selectOption('#experiment', 'rc');
    const voltage = notebook.locator('#rows tr:first-child input').last();
    await voltage.fill('4.75');
    for (const [meter, tau, reading] of [['ideal', 10.02, '0.034'], ['offset', 13.50, '0.134']]) {
      const trial = await openTab(context, notebook.locator('a[href="#rc=' + meter + '"]'));
      assert.ok(Math.abs(parseFloat(await trial.innerText('#value')) - tau) < 0.01);
      assert.equal(await trial.inputValue('#rows tr:last-child td:nth-child(3) input'), reading);
      assert.equal(await trial.getAttribute('#residual', 'aria-pressed'), 'true');
      await trial.click('#sample');
      assert.match(await trial.innerText('#source'), /Simulated example/);
      await trial.close();
    }
    await notebook.click('.practice summary');
    const overlap = await openTab(context, notebook.locator('a[href="#overlap"]'));
    await overlap.click('#inspect');
    assert.equal(await overlap.getAttribute('#point', 'min'), '0');
    assert.equal(await overlap.getAttribute('#point', 'max'), '3');
    for (const row of [1, 2, 3, 4]) {
      if (row > 1) await overlap.keyboard.press('ArrowRight');
      assert.equal(await overlap.inputValue('#point'), String(row - 1));
      const description = await overlap.getAttribute('#point', 'aria-valuetext');
      assert.ok(description.startsWith('Row ' + row + ','));
      const positive = row === 2 || row === 3;
      assert.ok(description.endsWith(positive ? 'plus 0.5' : 'minus 0.5'));
      assert.equal(await overlap.innerText('#residualvalue'), positive ? '+0.5' : '-0.5');
      assert.equal(await overlap.innerText('#announce'), '');
    }
    await overlap.keyboard.press('Escape');
    assert.equal(await overlap.evaluate(() => document.activeElement.id), 'inspect');
    await overlap.close();
    const exact = await openTab(context, notebook.locator('a[href="#timing=200"]'));
    assert.equal(await exact.innerText('#yvalue'), '4');
    assert.equal(await exact.innerText('#rowlabel'), 'Row 2');
    await exact.close();
    assert.equal(await voltage.inputValue(), '4.75');
    await notebook.close();
    await checkZeroDecay(context, file);
    await checkPlotDownloads(context, file);
    await check(context, file);
    assert.deepEqual(errors, []);
    console.log('Passed offline navigation, point inspection, CSV, print, 500 rows and narrow screens.');
  } finally {
    await browser.close();
    rmSync(folder, {recursive:true, force:true});
  }
}
main().catch(error => { console.error(error); process.exitCode = 1; });
