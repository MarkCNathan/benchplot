# Troubleshooting

This guide covers common problems with Benchplot, the offline physics lab analysis tool that runs in your browser.

## Pasted readings are not accepted

- Use two numeric columns with decimal points and no header, up to 500 rows.
- Separate the columns with tabs, spaces, commas or semicolons, and remove units from the pasted values.
- Check that each row has the same number of values and that no cell contains text.

## The fit or result looks wrong

- Confirm that you selected the right experiment and entered values in the units shown in README.md.
- Inspect the residuals. A line can look convincing while one point sits well away from the fit.
- Remember that the default fit is unweighted ordinary least squares with a free intercept. Read the calculations and limitations notes before assuming a bug.

## Exports do not work

- Use a current desktop browser and allow downloads from the page.
- For CSV, check that you pasted the two raw columns when re-importing, rather than the full exported table.
- For Print / PDF, check that pop-ups and the print dialogue are not blocked by the browser.

## Still stuck

Report the problem with a few anonymous readings, their units, the experiment you selected and the result you expected.
