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

  await app.click('#fit');
  assert.equal(await text('#rowlabel'), 'Row 2');
  await app.click('#previous');
  assert.equal(await active(), 'point');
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

  const paste = async data => {
    await app.click('#paste');
    await app.fill('#bulk', data);
    await app.click('#pasteform .primary');
  };
  await app.selectOption('#experiment','ohm');
  await paste('0 0\n10 1\n20 2\n30 3');
  await app.click('#residual');
  assert.equal(await app.isVisible('#roundoff'), true);
  await app.click('#fit');
  assert.equal(await app.isVisible('#roundoff'), false);
  await app.selectOption('#experiment','linear');
  await paste('4 3\n5 4\n6 4');
  await app.check('#origin');
  assert.equal(await text('#r2label'), 'CENTRED R²');
  assert.equal(await text('#r2'), '0.59091');
  await app.uncheck('#origin');
  assert.equal(await text('#r2label'), 'R²');
  await paste('1 3\n2 5\n2 5\n3 7');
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
  assert.equal(await slider.inputValue(), '4');
  assert.equal(await text('#rowlabel'), 'Row 5');
  assert.equal(await text('#rows .mark td:first-child'), '5');
  assert.equal(await text('#residualvalue'), '+0.18181818');
  const [csv] = await Promise.all([app.waitForEvent('download'), app.click('#csv')]);
  const rows = readFileSync(await csv.path(), 'utf8').trim().split(/\r?\n/).slice(1);
  assert.deepEqual(rows.map(row => Number(row.split(',')[0])), [1,2,3,5]);
  assert.equal(Number(rows[3].split(',')[6]).toFixed(8), '0.18181818');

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
    await check(context, file);
    assert.deepEqual(errors, []);
    console.log('Passed offline navigation, point inspection, CSV, 500 rows and narrow screens.');
  } finally {
    await browser.close();
    rmSync(folder, {recursive:true, force:true});
  }
}
main().catch(error => { console.error(error); process.exitCode = 1; });
