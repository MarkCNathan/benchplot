# Reading residuals

A fitted line can look convincing while hiding a problem. Residuals, the gaps between each plotted point and the fitted line, show whether the model actually suits your data.

## What good residuals look like

- Points scatter randomly above and below zero.
- The spread stays roughly similar across the range of readings.
- No single point sits far away from the rest.

## Patterns that warn you

- A curve shape suggests the relationship is not a straight line. Try a transform or a different model before reporting a gradient.
- A funnel shape, where spread grows with the reading, suggests uncertainty is not constant. A weighted fit would suit that better, but benchplot does not do weighted fitting, it uses unweighted least squares, so you would need another tool for a weighted fit. Note the pattern in your report either way.
- One large residual may be a misread instrument or a typing error. Check the raw reading before excluding it, and say so in your report if you do.
- Residuals that drift in order of measurement can point to warming up, drift, or a changing setup.

## A quick routine

1. Fit the line and record the slope and intercept. If a standard error is shown, record that too. Benchplot does not display an intercept uncertainty, so do not invent one.
2. Switch to the Residuals view and look at the residuals before exporting anything.
3. Investigate any pattern or outlier against your lab notes.
4. To save both plots, save a PNG in the Fit view, then switch to Residuals and save a PNG there as well. Export the CSV separately so the fit can be checked later.

## Try it with a simulated example

Enter these three points and fit a line:

```text
1, 2
2, 3
3, 5
```

The line is about y = 1.5x + 0.33. In the Residuals view you should see the first and third points above zero, at about +0.17 each, and the middle point below zero, at about -0.33. Save a PNG in the Fit view, switch to Residuals and save a PNG there, then export the CSV separately. That is the same sequence you would use for real data.
