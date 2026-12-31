// Save, close, reopen and replace an unfinished lab without a network.
const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const {join} = require('node:path');
const {pathToFileURL} = require('node:url');
const {chromium, webkit} = require('playwright-core');

async function check(context, url) {
  const page = await context.newPage();
  page.setDefaultTimeout(8000);
  await page.goto(url);
  assert.ok(await page.isHidden('#downloadApp'));
  const text = selector => page.innerText(selector);
  const active = () => page.evaluate(() => document.activeElement.id);
  const cell = i => page.locator('#rows input').nth(i);
  const switchTo = id => page.selectOption('#experiment', id);
  const snapshot = () => page.locator('#rows input').evaluateAll(els => els.map(el => el.value));
  async function download(button) {
    const [file] = await Promise.all([page.waitForEvent('download'), page.click(button)]);
    return {name:file.suggestedFilename(), mimeType:'application/json', buffer:readFileSync(await file.path())};
  }
  async function choose(file) {
    const [picker] = await Promise.all([page.waitForEvent('filechooser'), page.click('#chooseLab')]);
    await picker.setFiles(file);
  }
  const parse = file => JSON.parse(file.buffer.toString('utf8'));
  const fits = () => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth &&
    document.querySelector('#files').scrollWidth <= document.querySelector('#files').clientWidth);

  for (const width of [320, 375, 390, 470, 471, 600, 780, 781, 1080]) {
    await page.setViewportSize({width, height:720});
    await page.focus('#labFile');
    await page.keyboard.press('Enter');
    assert.equal(await active(), 'fileTitle');
    assert.ok(await fits(), 'Overflow at ' + width);
    await page.keyboard.press('Escape');
    assert.equal(await active(), 'labFile');
  }
  await page.fill('#cycleCount','20');
  await cell(1).fill('18.100');
  await cell(3).fill('');
  assert.equal(await page.isDisabled('#csv'), true);
  const unfinished = await snapshot();
  await page.click('#labFile');
  const pendulum = await download('#saveLab');
  assert.equal(pendulum.name, 'pendulum.benchplot.json');
  assert.equal(parse(pendulum).cycleCount,'20');
  assert.equal(parse(pendulum).rows[0][1],'18.100');
  assert.equal(parse(pendulum).rows[1][1],'');
  await page.click('#dismissFile');
  await page.reload();

  const oldTable = await snapshot();
  await switchTo('linear');
  await page.fill('#xLabel','Time (s)');
  await page.fill('#yLabel','Change (Ω)');
  await page.check('#origin');
  await page.click('#residual');
  await cell(0).fill('0.1000');
  await page.click('#inspect');
  await page.click('#next');
  const linear = await snapshot();
  const slope = await text('#slope');
  await page.click('#labFile');
  const custom = await download('#saveLab');
  assert.ok(!pendulum.buffer.includes('Change') && !custom.buffer.includes('18.100'));

  for (const buffer of [
    Buffer.from('bad'), Buffer.from('1,2\n3,4'), Buffer.from([0xff,0xff]),
    Buffer.alloc(2*1024*1024 + 1),
    Buffer.from(JSON.stringify({...parse(pendulum), version:2})),
    Buffer.from(JSON.stringify({...parse(pendulum), rows:[['1']]}))
  ]) {
    await choose({...pendulum, buffer});
    await page.waitForFunction(() => document.getElementById('fileError').textContent.includes('unchanged'));
    assert.equal(await active(), 'chooseLab');
    assert.ok(await page.isHidden('#openLab'));
    assert.equal(await text('#slope'), slope);
    assert.deepEqual(await snapshot(), linear);
  }

  await page.setViewportSize({width:320,height:690});
  await choose(pendulum);
  await page.waitForSelector('#filePreview');
  assert.ok(await fits());
  assert.match(await text('#fileSettings'), /20 swings/);
  assert.match(await text('#fileCheck'), /Unfinished.*Row 2/);
  assert.match(await text('#fileWarning'), /replaces the Simple pendulum table/);
  assert.equal(await page.inputValue('#experiment'), 'linear');
  assert.deepEqual(await snapshot(), linear);
  const backup = await download('#saveExisting');
  assert.deepEqual(parse(backup).rows.flat(), oldTable);
  assert.equal(parse(backup).cycleCount, '10');
  await page.click('#dismissFile');
  await switchTo('pendulum');
  assert.deepEqual(await snapshot(), oldTable);
  await page.click('#labFile');
  await choose(pendulum);
  await page.click('#openLab');
  assert.deepEqual(await snapshot(), unfinished);
  assert.equal(await active(), 'experiment');
  assert.equal(await page.inputValue('#cycleCount'),'20');
  assert.ok(await page.isDisabled('#report'));
  await cell(3).fill('21.92');
  assert.ok(await page.isEnabled('#report'));
  await switchTo('linear');
  assert.deepEqual(await snapshot(), linear);
  assert.equal(await text('#slope'), slope);

  await page.reload();
  await page.click('#labFile');
  await choose(custom);
  await page.waitForSelector('#filePreview');
  assert.ok(await page.isHidden('#saveExisting'));
  assert.match(await text('#fileSettings'), /Time \(s\).*Change \(Ω\)/);
  await page.click('#openLab');
  assert.equal(await page.inputValue('#experiment'), 'linear');
  assert.ok(await page.isChecked('#origin'));
  assert.equal(await page.getAttribute('#residual','aria-pressed'),'true');
  assert.equal(await text('#rowlabel'), 'Row 2');
  assert.equal(await text('#slope'), slope);
  assert.deepEqual(await snapshot(), linear);
  assert.equal(await page.inputValue('#yLabel'), 'Change (Ω)');
  await page.close();
}

async function checkHosted(browser, filename) {
  const page = await browser.newPage({serviceWorkers:'block'});
  const url = 'https://benchplot.invalid/';
  await page.route('**/*', route => route.request().url() === url
    ? route.fulfill({path:filename, contentType:'text/html'})
    : route.abort());
  await page.goto(url);
  assert.ok(await page.isVisible('#downloadApp'));
  assert.equal(await page.getAttribute('#downloadApp','href'),
    'https://github.com/MarkCNathan/benchplot/releases/latest/download/Benchplot.html');
  await page.close();
}

async function main() {
  const browser = process.env.ENGINE === 'webkit' ? await webkit.launch() : await chromium.launch(
    process.env.CHROME_PATH ? {executablePath:process.env.CHROME_PATH} : {channel:'chrome'});
  try {
    const context = await browser.newContext({offline:true, acceptDownloads:true, serviceWorkers:'block'});
    const errors = [];
    context.on('page', page => page.on('pageerror', e => errors.push(e.message)));
    context.on('request', request => {
      if (/^https?:/.test(request.url())) errors.push(request.url());
    });
    const filename = process.argv[2] || join(__dirname, '../Benchplot.html');
    await check(context, pathToFileURL(filename).href);
    await checkHosted(browser, filename);
    assert.deepEqual(errors, []);
    console.log('Offline lab files passed on', browser.browserType().name(), browser.version());
  } finally {
    await browser.close();
  }
}
main().catch(error => { console.error(error); process.exitCode = 1; });
