# Troubleshooting

This guide covers common problems with benchplot, the offline physics lab analysis tool that runs in your browser.

## Pasted readings are not accepted

The usual cause is a header row, units in the cells, or decimal commas on the default setting. This paste will not work as it stands:

```text
Voltage (V), Current (A)
1,0, 0,21
2,0, 0,42
```

There are three problems there: the header row is text, and with decimal points expected by default, each decimal comma looks like a column separator, so every row appears to have four values instead of two.

The corrected paste drops the header and uses decimal points:

```text
1.0, 0.21
2.0, 0.42
```

If your readings use decimal commas, you can keep them, but turn on the decimal comma option first and separate the columns with a tab, space or semicolon:

```text
1,0; 0,21
2,0; 0,42
```

Two numeric columns, no header, up to 500 rows.

## The fit or result looks wrong

- Confirm that you selected the right experiment and entered values in the units shown in README.md.
- Inspect the residuals. A line can look convincing while one point sits well away from the fit.
- Remember that the default fit is unweighted ordinary least squares with a free intercept. Read the calculations and limitations notes before assuming a bug.

## Exports do not work

- Use a current desktop browser and allow downloads from the page.
- For CSV, check that you pasted the two raw columns when re-importing, rather than the full exported table.
- Print / PDF opens the print dialog directly.

## Still stuck

Report the problem with a few anonymous readings, their units, the experiment you selected and the result you expected.
