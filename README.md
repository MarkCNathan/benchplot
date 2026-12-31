# Benchplot

Paste two columns of physics lab readings, fit a line and inspect the difference between each measurement and its prediction. Export a graph, a CSV or a printable report.

**[Open Benchplot](https://markcnathan.github.io/benchplot/)** · **[Download the offline file](https://github.com/MarkCNathan/benchplot/releases/latest/download/Benchplot.html)** · [Try the timing lab](https://markcnathan.github.io/benchplot/labs/timing.html) · [Find a first contribution](#help-improve-benchplot)

The downloaded file includes both the notebook and the timing lab. Open it in a desktop browser, even without internet access. There are no accounts, installation steps or runtime dependencies. Calculations run on your device. Export before closing or reloading.

## Can a good fit hide a timing error?

[Move the stopwatch slider](https://markcnathan.github.io/benchplot/labs/timing.html) to test a one-second delay. To try it yourself, select **Simple pendulum**, choose **Paste data** and paste these three simulated length and time pairs.

```text
25   10
100  20
225  30
```

The first column is length in centimetres. The second is total time for ten complete swings, in seconds. The **Oscillations timed** control starts at 10. If you time 20 swings, set it to 20; a 40-second reading then represents the same two-second period as 20 seconds for 10 swings. Changing the count recalculates the period without changing your entered times. **Load example** scales its times to match the selected count. The example fit gives a slope of 4 s²/m and **g ≈ 9.8696 m/s²**.

Now change the middle time from 20 to 21 seconds. The line still looks convincing, with R² ≈ 0.997. Switch to **Residuals**. Tap the middle point or choose **Inspect points** and press the right arrow once. Its squared period is about 0.268 s² above the fitted line. Both other points fall below it. In a lab, this would be a reason to repeat the timing and check your notes before drawing conclusions.

[![Benchplot showing a 21 s timing for the middle length, a residual of +0.268 s² and R² of 0.99659](docs/benchplot.png)](https://markcnathan.github.io/benchplot/#timing=210)

[Open these exact readings](https://markcnathan.github.io/benchplot/#timing=210) · [Check a fit by hand with NIST reference data](docs/verification.md)

For a 15-minute class, try the [offline practice kits](docs/classroom/README.md) or start on paper with the [student worksheet](docs/classroom/timing-student.pdf). The [teacher key](docs/classroom/timing-teacher.pdf) includes the completed residual plot. A [text version](docs/classroom/README.md#student-activity) works without printing.

## Three lab examples

[Try the warming resistor example](docs/examples/resistor-heating.md). Can a nearly straight graph hide a change in resistance from 100.2 Ω to 108 Ω?

[Compare two voltmeters](https://markcnathan.github.io/benchplot/#rc=ideal). Open the [offset meter](https://markcnathan.github.io/benchplot/#rc=offset) in a second tab. Both meters observe the same capacitor. Why does one suggest a longer discharge time? [Check the readings and explanation](docs/examples/rc-discharge-offset.md).

[Move the ruler in the two-minute spring lab](https://markcnathan.github.io/benchplot/labs/spring.html). A student sets the ruler to zero with a 50 g hanger attached. Does the force also start at zero? Compare the two fits, then change only the reference point. [Check the arithmetic](docs/examples/spring-hanger-offset.md) or open [the standalone activity](labs/spring.html) from an extracted source checkout. Paste your copied readings into the [latest notebook](https://github.com/MarkCNathan/benchplot/releases/latest/download/Benchplot.html).

## Experiments

| Experiment | Enter | Plot | Result |
| --- | --- | --- | --- |
| Simple pendulum | cm, total time in seconds and number of swings | T² vs L | g = 4π² / slope |
| Ohm’s law | mA, V | V vs I | R in Ω |
| Spring extension | extension in cm, load in g | F vs extension | k in N/m |
| RC discharge | s, positive V | ln(V / 1 V) vs t | τ = −1 / slope |
| Custom linear fit | x, y | y vs x | slope in y units per x unit |

Use two numeric columns without headings, up to 500 rows. The default accepts decimal points and separates columns at tabs, spaces, commas or semicolons. The example readings are simulated. Clear them before entering real measurements. Switching experiments preserves edits in the current tab. Reloading clears them.

### Save an unfinished experiment

1. Choose **Lab file → Save a copy**. Find the downloaded `.benchplot.json` file before closing the tab. Save each experiment separately.
2. Open Benchplot again, even offline. Choose **Lab file → Choose file** and select your copy. Check the experiment, row count and settings in the preview. If you timed 20 swings, the count should still show 20.
3. If that experiment already has a table, choose **Save existing table first** to keep a backup. Choose **Replace table** to continue or **Cancel** to keep working as before. Other experiments stay in place.

Blank cells, trailing zeros, custom axis labels and fit settings survive the round trip. Benchplot recalculates the fit when the readings are complete. The file is plain text and stays on your device unless you share it. Each copy holds up to 500 rows and 2 MiB. For spreadsheet data, use **Paste data**.

### Copying from a spreadsheet with decimal commas

Choose **Custom linear fit** and open **Paste data**. Check **Decimal commas (tab-separated cells)**. Copy both rows of this simulated example, keeping the tab between cells.

```text
1,5	2,75
3,5	7,25
```

Select **Use readings**. The slope should be **2.25** and the intercept **−0.625**. The table and CSV use decimal points. If a row fails, correct it in the dialog. Your previous table stays intact.

Each time the dialog opens, the option starts off. In the default mode, `1,2` is two columns. In decimal-comma mode, `1,234` is one number equal to 1.234. Turn off thousands grouping in your spreadsheet before copying.

### Keyboard and exports

**Keyboard** · From **Paste data**, press Tab to reveal **Skip table**, then Enter to jump to the reading actions. If Tab skips buttons on a Mac, try Option+Tab. From **Inspect points**, press Enter and use the arrow keys to compare readings, including points that overlap. Escape closes the details.

**Custom linear fit** accepts optional axis labels such as Time (s) and Distance (cm). These labels travel with the graph, printout and CSV. They do not convert your readings. CSV headers starting with `=`, `+`, `-` or `@` get an “Input · ” prefix so spreadsheets treat them as text.

**Save PNG** exports the displayed graph. Switch views and save twice to get both `-fit.png` and `-residuals.png`. **Export CSV** includes raw pairs, the pendulum oscillation count when applicable, transformed coordinates, predictions and residuals. Paste the two raw columns without the header to reimport. **Print / PDF** includes the displayed graph, the intercept choice and a table of readings with fitted values and signed residuals.

For closely spaced timestamps or other large starting values, an axis can show differences. A tick of 2 on an axis labelled **x − 1700000000** means x = 1700000002. Point details and the fit still use the original coordinates.

## How to interpret a fit

The default is unweighted ordinary least squares with a free intercept. A zero intercept can bias the slope when the instrument has an offset. [Check three residuals by hand](docs/reading-residuals.md) before interpreting a high R². The [glossary](docs/glossary.md) introduces the terms and the [methods](docs/methods.md) explain the calculations and limitations.

## Help improve Benchplot

Check the [open issues](https://github.com/MarkCNathan/benchplot/issues) and [contribution guide](CONTRIBUTING.md) first. Please focus on one problem and include a check another person can repeat.

- **Accessibility** · [Check whether a screen reader distinguishes two readings on the same dot](https://github.com/MarkCNathan/benchplot/issues/25). Try four simulated points and tell us what you hear.
- **Physics** · [How precise is a perfect pendulum fit?](https://github.com/MarkCNathan/benchplot/issues/26) Compare timing 10 and 20 swings with a stopwatch. [Start with a calculator and a short reply](CONTRIBUTING.md#check-a-pendulum-reading).
- **Testing** · Try the [decimal-comma example](#copying-from-a-spreadsheet-with-decimal-commas) in your spreadsheet. If the slope differs, [report the steps](SUPPORT.md) with the app, units and simulated readings.

## Develop

Extract [the source ZIP](https://github.com/MarkCNathan/benchplot/archive/refs/heads/main.zip) and open `index.html` directly. No build step is needed. With Node.js 20 or later, run `node --test` in this directory. Run `node bundle.mjs` to create two standalone files. `Benchplot.html` starts with the notebook and `TimingLab.html` starts with the lesson. Either file works on its own.

- [Contribute an experiment, a worked example or a fix](CONTRIBUTING.md)
- [Optional browser checks](CONTRIBUTING.md#check-the-offline-build) · [Release notes](https://github.com/MarkCNathan/benchplot/releases/latest)
- [Open design questions and acceptance checks](docs/roadmap.md)
- [MIT license](LICENSE)

The maintainer uses OpenAI Codex for implementation, examples, documentation and testing. Independent checks against classroom measurements and hand calculations are welcome.
