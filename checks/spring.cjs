'use strict';

// Optional offline check. See CONTRIBUTING.md for setup.
// Set ENGINE=webkit to use an installed Playwright WebKit build.
const assert = require('node:assert/strict');
const {resolve} = require('node:path');
const {pathToFileURL} = require('node:url');
const {chromium, webkit} = require('playwright-core');

const widths = [320, 390, 768, 1040, 1430];
const metrics = ['extension', 'mass', 'force', 'k', 'bias', 'intercept', 'resid'];
const controls = ['hanger', 'bare', 'free', 'forced'];

function numeric(text, label) {
  const clean = text.replace(/[−﹣－]/gu, '-').replace(/([+-])\s+(?=[\d.])/g, '$1');
  const token = clean.match(/[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?/i);
  assert.ok(token && Number.isFinite(Number(token[0])), label + ' has no finite value in ' + JSON.stringify(text));
  return Number(token[0]);
}

function reference(step, zero, fit) {
  // Every 50 g adds 0.4905 N and stretches the spring by 0.020 m.
  // For the mismatched zero, the through-origin slope increases by
  // 0.4905 * sum(x) / sum(x²) = 0.4905 * 0.20 / 0.012 = 8.175 N/m.
  const mismatch = zero === 'hanger' && fit === 'forced';
  return {
    extension: 2 * (step + (zero === 'bare' ? 1 : 0)),
    mass: 50 * (step + 1),
    force: 0.4905 * (step + 1),
    k: mismatch ? 32.7 : 24.525,
    bias: mismatch ? 100 / 3 : 0,
    intercept: zero === 'hanger' && fit === 'free' ? 0.4905 : 0,
    resid: mismatch ? [0.4905, 0.327, 0.1635, 0, -0.1635][step] : 0
  };
}

async function verify(page, width, step, zero, fit) {
  const label = [width + 'px', zero, fit, 'step ' + step].join(' / ');
  const state = await page.evaluate(async ({metrics, controls}) => {
    await new Promise(done => requestAnimationFrame(done));
    const el = id => document.getElementById(id);
    const plot = el('plot');
    const box = plot.getBoundingClientRect();
    return {
      step: Number(el('load').value),
      active: controls.filter(id => el(id).getAttribute('aria-pressed') === 'true'),
      values: Object.fromEntries(metrics.map(id => [id, el(id).innerText ?? el(id).textContent])),
      overflow: document.documentElement.scrollWidth - innerWidth,
      plotted: plot instanceof SVGSVGElement && box.width > 0 && box.height > 0 &&
        !!plot.querySelector('path, line, circle, rect, polyline, polygon, use')
    };
  }, {metrics, controls});
  assert.equal(state.step, step, label + ' load');
  assert.deepEqual(state.active, [zero, fit], label + ' active choices');
  assert.ok(state.overflow <= 0, label + ' horizontal overflow ' + state.overflow + ' px');
  assert.ok(state.plotted, label + ' expected a nonempty SVG with visible dimensions');
  for (const [key, expected] of Object.entries(reference(step, zero, fit))) {
    const actual = numeric(state.values[key], label + ' #' + key);
    // Allow the last digit of a three-decimal reading or a one-decimal percentage.
    const tolerance = key === 'bias' ? 0.05001 : 0.000501;
    assert.ok(Math.abs(actual - expected) <= tolerance,
      label + ' #' + key + ' expected ' + expected + ', received ' + JSON.stringify(state.values[key]));
  }
}

async function main() {
  const file = process.argv[2] || resolve(__dirname, '../labs/spring.html');
  const url = pathToFileURL(resolve(file)).href;
  const browser = process.env.ENGINE === 'webkit'
    ? await webkit.launch()
    : await chromium.launch(process.env.CHROME_PATH
      ? {executablePath:process.env.CHROME_PATH} : {channel:'chrome'});
  try {
    const context = await browser.newContext({
      offline: true, serviceWorkers: 'block', viewport: {width: 1040, height: 880}
    });
    const errors = [], requests = [];
    context.on('request', req => {
      if (!/^(?:file|data|blob|about):/i.test(req.url())) requests.push(req.url());
    });
    context.on('page', p => p.on('pageerror', error => errors.push(error.message)));
    context.setDefaultTimeout(8000);
    const page = await context.newPage();
    await page.goto(url);
    const load = page.locator('#load');
    assert.equal(await load.getAttribute('type'), 'range');
    assert.equal(Number(await load.getAttribute('min')), 0);
    assert.equal(Number(await load.getAttribute('max')), 4);
    await verify(page, 1040, 2, 'hanger', 'free');

    // Switch one setting at a time and test every data point using only keys.
    const modes = [['hanger', 'free'], ['hanger', 'forced'], ['bare', 'forced'], ['bare', 'free']];
    for (const width of widths) {
      await page.setViewportSize({width, height: 880});
      for (const [zero, fit] of modes) {
        for (const [id, key] of [[zero, 'Enter'], [fit, 'Space']]) {
          const button = page.locator('#' + id);
          if (await button.getAttribute('aria-pressed') !== 'true') await button.press(key);
        }
        await load.press('Home');
        for (let step = 0; step < 5; step++) {
          if (step) await load.press('ArrowRight');
          await verify(page, width, step, zero, fit);
        }
      }
      await load.press('ArrowLeft');
      await verify(page, width, 3, 'bare', 'free');
      await load.press('End');
      await verify(page, width, 4, 'bare', 'free');
      console.log('PASS', width + 'px', 'four fits and reference choices, five loads, reverse step and End');
    }

    if (browser.browserType().name() === 'chromium') {
      await page.click('#hanger');
      await page.click('#forced');
      await load.press('End');
      await verify(page, 1430, 4, 'hanger', 'forced');
      const pdf = await page.pdf({format: 'A4', printBackground: true});
      assert.equal(pdf.subarray(0, 4).toString(), '%PDF');
      await verify(page, 1430, 4, 'hanger', 'forced');
      console.log('PASS A4 PDF generated in memory, selection and negative residual retained');
    }
    assert.deepEqual(errors, [], 'Page errors');
    assert.deepEqual(requests, [], 'Unexpected network requests while offline');
    console.log('PASS default, 100 width/mode/load combinations, keyboard navigation, no network or page errors');
  } finally {
    await browser.close();
  }
}

main().catch(error => { console.error(error); process.exitCode = 1; });
