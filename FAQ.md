# Frequently asked questions

## What is Benchplot?

Benchplot is an offline physics lab analysis tool that runs in the browser. Paste two columns of readings, fit a line, inspect the residuals, and export graphs or CSV files.

## Do I need an internet connection or an account?

No. Open the downloaded `Benchplot.html` file in a desktop browser. You can disconnect from the internet and keep working, and there is no account to create.

## Which experiments are included?

Simple pendulum, Ohm's law, spring extension, RC discharge, and a custom linear fit. The [README](README.md) lists what to enter, what is plotted, and how the result is calculated for each one.

## What format should my readings be in?

Use two numeric columns with decimal points, no header, and up to 500 rows. Tabs, spaces, commas and semicolons can separate the columns.

## The line looks good, so is my result right?

Not necessarily. A high R squared can hide a timing error, as the worked example in the README shows. Check the residuals: a point far from the fitted line deserves a second look at the reading behind it.

## How do I export my work?

Save PNG exports the displayed graph. Export CSV includes the raw pairs, transformed coordinates, predictions and residuals, and you can paste the two raw columns back in later. Print / PDF opens your browser print dialog.

## How do I develop or test Benchplot?

Extract the source ZIP and open `index.html` directly. No build step is needed. With Node.js 20 or later, run `node --test` in the repository directory, and run `node bundle.mjs` to create the portable HTML files.

## How do I report a problem or contribute?

Report a problem with a few anonymous readings, their units, and the result you expected. See [CONTRIBUTING.md](CONTRIBUTING.md) for how to contribute an experiment, a worked example or a fix.
