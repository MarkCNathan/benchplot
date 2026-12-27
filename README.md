# Benchplot

Turn two columns of physics lab readings into a graph, inspect the residuals and export the result. Benchplot runs entirely in your browser. It has no server, tracking, accounts or external dependencies.

**[Download Benchplot.html](https://github.com/MarkCNathan/benchplot/releases/latest/download/Benchplot.html)** · [Try the interactive timing lab](https://benchplot-lab-7gn.ruddychutney512.chatgpt.site/labs/timing.html) · [Release notes](https://github.com/MarkCNathan/benchplot/releases/latest) · [Starter issues](https://github.com/MarkCNathan/benchplot/issues?q=is%3Aissue%20is%3Aopen%20label%3A%22good%20first%20issue%22%20no%3Aassignee)

Open the downloaded file in a desktop browser. You can disconnect from the internet and keep working. Export results before closing the tab.

## Can a good fit hide a timing error?

Select **Simple pendulum**, choose **Paste data** and paste these three simulated length and time pairs.

```text
25   10
100  20
225  30
```

The first column is length in centimetres. The second is time for ten complete swings, in seconds. You should see a slope of 4 s²/m and an estimated **g ≈ 9.8696 m/s²**.

Now change the middle time from 20 to 21 seconds. The line still looks convincing, with R² ≈ 0.997. Switch to **Residuals** and tap the middle point. Its squared period is about 0.268 s² above the fitted line. Both other points fall below it. In a lab, this would be a reason to repeat the timing and check your notes before drawing conclusions.

The [interactive version](https://benchplot-lab-7gn.ruddychutney512.chatgpt.site/labs/timing.html) varies the middle time from 18.0 s to 22.0 s, shows both graphs and hands the simulated readings to a fresh Benchplot tab without replacing work in another tab.

## Experiments

| Experiment | Enter | Plot | Result |
| --- | --- | --- | --- |
| Simple pendulum | cm, seconds for 10 swings | T² vs L | g = 4π² / slope |
| Ohm’s law | mA, V | V vs I | R in Ω |
| Spring extension | extension in cm, load in g | F vs extension | k in N/m |
| RC discharge | s, positive V | ln(V / 1 V) vs t | τ = −1 / slope |
| Custom linear fit | x, y | y vs x | slope in y units per x unit |

Use two numeric columns with decimal points, no header, up to 500 rows. Tabs, spaces, commas and semicolons work as separators. The example readings are simulated. Clear them before entering real measurements. Switching experiments preserves edits in the current tab. Reloading clears them.

**Save PNG** exports the displayed graph. **Export CSV** includes raw pairs, transformed coordinates, predictions and residuals. Paste the two raw columns without the header to reimport. **Print / PDF** opens your browser's print dialog.

## How to interpret a fit

The default is unweighted ordinary least squares with a free intercept. A zero intercept can bias the slope when the instrument has an offset. Inspect the residuals before interpreting a high R². See [the calculations and limitations](docs/methods.md).

## Help improve Benchplot

- **Lab examples** · [Propose a worked example](CONTRIBUTING.md#a-first-contribution-without-coding) with two columns of readings and a calculation a classmate can check by hand.
- **JavaScript** · [Let students choose the number of pendulum swings](https://github.com/MarkCNathan/benchplot/issues/1). The issue includes a pair of test cases.
- **Feedback** · [Report a problem](https://github.com/MarkCNathan/benchplot/issues/new?template=observation.md) with a few anonymous readings, their units and the result you expected.

## Develop

Extract [the source ZIP](https://github.com/MarkCNathan/benchplot/archive/refs/heads/main.zip) and open `index.html` directly. No build step is needed. With Node.js 20 or later, run `node --test` in this directory. Run `node bundle.mjs` to create portable `Benchplot.html` and `TimingLab.html` files.

- [Contribute an experiment, a worked example or a fix](CONTRIBUTING.md)
- [Open design questions and acceptance checks](docs/roadmap.md)
- [MIT license](LICENSE)

The initial implementation, examples, documentation and tests were generated with OpenAI Codex. Independent checks against classroom measurements and hand calculations are welcome.
