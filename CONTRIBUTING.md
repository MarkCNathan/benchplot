# Contribute to Benchplot

We welcome corrections, reproducible lab examples and improvements that make the tool easier to use. Please explain the classroom problem first. Check the issues and [roadmap](docs/roadmap.md) for related work.

## A first contribution without coding

1. Pick an experiment you have performed. Reproduce a confusing result or find a step another student might miss.
2. On GitHub, use **Add file** and **Create new file** to propose a Markdown page under `docs/examples/`. GitHub may offer to create a fork for you.
3. Include the experimental setup, the two input units, a small table of original readings and one independent calculation. Identify synthetic data clearly. Explain what a student should notice in the residuals and what could invalidate the result.
4. Use **Preview** to check the formatting. Propose the change on a new branch and open a pull request. Explain what you checked. You can also report an issue if you are unsure how to fix a problem.

Share only material you have permission to publish under MIT. Remove identifiers and private records. Do not upload scans of lab manuals or other people's assignments.

## Change the app

- **experiments.js** holds the raw units, axis labels, conversions, sign constraints, formula, note and example for each experiment.
- **core.js** handles parsing, transforms, regression and propagation. It uses the model Q = factor × slope or Q = factor / slope. The custom linear fit permits zero and negative slopes. Extend the model explicitly if a new experiment requires different physics.
- **chart.js** draws the live and exported graphs. **ui.js** handles input, draft state and exports.
- Keep the main page usable from a local file without a network connection. Add a known-answer test in **tests/** for a new calculation. Include a case that fails when the input units are wrong.
- Run `node --test`. For UI changes, try a narrow screen, keyboard navigation, a bad input and the relevant export. Describe what you actually tested and any AI assistance. Never include credentials.

## Review

Keep each change focused on a user need. The maintainer should reproduce the example, check assumptions and units, inspect the diff, test the result and explain the decision. A bug report can be more helpful than a speculative patch. Avoid duplicated examples and mass-generated edits.
