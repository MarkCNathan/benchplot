# Contribute to Benchplot

We welcome corrections, reproducible lab examples and improvements that make the tool easier to use. Please explain the classroom problem first. Check the issues and [roadmap](docs/roadmap.md) for related work. If someone already has a change in review, try reproducing it or choose another problem. For a new feature or guide, explain your proposed approach in an issue first so we can avoid overlapping work.

## A first contribution without coding

### Check a pendulum reading

[Load the simulated readings](https://markcnathan.github.io/benchplot/#timing=200) and look at the 100 cm row. The stopwatch displays 20.0 s for 10 swings. Suppose it rounds to the nearest 0.1 s. Which times could give that display?

Check [issue #26](https://github.com/MarkCNathan/benchplot/issues/26) for existing answers first. If the calculation is still open, copy these prompts into a reply and fill in your reasoning. If someone has already posted a calculation, you can check their bounds independently. No need to create a file to join the discussion.

```text
10 swings — possible total times (s) and period range (s):
20 swings at the same period — display (s) and period range (s):
One period range converted to T² (s²), showing the calculation:
Why the fitted slope can have zero standard error here:
One effect the stopwatch rounding model misses:
```

### Write up a lab example

1. Pick an experiment you have performed. Reproduce a confusing result or find a step another student might miss.
2. On GitHub, use **Add file** and **Create new file** to propose a Markdown page under `docs/examples/`. GitHub may offer to create a fork for you.
3. Include the experimental setup, the two input units, two paste-ready numeric columns without headings and one independent calculation. Put units outside the data block. Identify synthetic data clearly. Explain what a student should notice in the residuals and what could invalidate the result.
4. Use **Preview** to check the formatting. Propose the change on a new branch and open a pull request. Explain what you checked. You can also report an issue if you are unsure how to fix a problem.

Share only material you have permission to publish under MIT. Remove identifiers and private records. Do not upload scans of lab manuals or other people's assignments.

## Change the app

- **experiments.js** holds the raw units, axis labels, conversions, sign constraints, formula, note and example for each experiment.
- **core.js** handles parsing, transforms, regression and propagation. It uses the model Q = factor × slope or Q = factor / slope. The custom linear fit permits zero and negative slopes. Extend the model explicitly if a new experiment requires different physics.
- **chart.js** draws the live and exported graphs. **ui.js** handles input, draft state and exports.
- **lab-file.js** checks the format of saved experiments. Keep incomplete readings editable and recalculate results from the readings on open.
- Keep the main page usable from a local file without a network connection. Add a known-answer test in **tests/** for a new calculation. Include a case that fails when the input units are wrong.
- Run `node --test`. For UI changes, try a narrow screen, keyboard navigation, a bad input and the relevant export. Describe what you actually tested and any AI assistance. Never include credentials.

## Check the offline build

Run `node --test` with Node.js 20 or later. The suite also rebuilds both standalone files. For the independent reference comparison, see [the NIST checks](docs/verification.md).

For a manual browser check, copy only `Benchplot.html` into an empty folder, rename it and disconnect from the network. Change a reading, open **Try the timing lab**, select **1 s late** and choose **Open Benchplot**. The new tab should show row 2 with a residual near +0.268 s². The original tab should retain your edit. With **Inspect points** open, check the arrow keys, Home, End and Escape. Try two identical rows and compare the selected reading with its exported CSV row.

With enough readings to scroll, start at **Add row** and press Shift+Tab repeatedly. Check that you can see the focused cell or Remove button below the column headings. From **Paste data**, Tab to **Skip table** and press Enter. The next Tab should reach the first available action below the table. Try an invalid paste and check that the error identifies the line and focus returns to the pasted data.

The browser checks run in GitHub Actions with a pinned `playwright-core` version and the runner's Chrome installation. They can also run locally. The app itself has no runtime dependencies. In a clean checkout with npm and Chrome, run these commands from the repository root.

```sh
npm install --no-save --package-lock=false --ignore-scripts playwright-core@1.66.1
node bundle.mjs
node checks/browser.cjs
node checks/lab-file.cjs Benchplot.html
node checks/spring.cjs
```

Set `CHROME_PATH` to a Chromium executable if Chrome is installed elsewhere. You can pass a downloaded HTML file as the last argument to the browser check. The check runs that file in an offline browser context. The spring check opens the separate activity, moves through all five masses with the keyboard and verifies each choice of ruler reference and fit against known values.

## Review

Keep each change focused on a user need. The maintainer should reproduce the example, check assumptions and units, inspect the diff, test the result and explain the decision. A bug report can be more helpful than a speculative patch. Avoid duplicated examples and mass-generated edits.
