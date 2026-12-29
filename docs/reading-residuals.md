# Reading residuals

A fitted line can look convincing while hiding a problem. Residuals, the gaps between each plotted point and the fitted line, show whether the model actually suits your data.

## What good residuals look like

- Points scatter randomly above and below zero.
- The spread stays roughly similar across the range of readings.
- No single point sits far away from the rest.

## Patterns that warn you

- A curve shape suggests the relationship is not a straight line. Try a transform or a different model before reporting a gradient.
- A funnel shape, where spread grows with the reading, suggests uncertainty varies. If you can estimate that uncertainty, a weighted fit in another tool may help. Benchplot uses unweighted least squares. Note the pattern in your report either way.
- One large residual may be a misread instrument or a typing error. Check the raw reading before excluding it, and say so in your report if you do.
- Residuals that drift in order of measurement can point to warming up, drift, or a changing setup.

## A quick routine

1. Fit the line and record the slope and intercept. If a standard error is shown, record it alongside the result it belongs to. Benchplot does not display an intercept uncertainty.
2. Switch to the Residuals view and look at the residuals before exporting anything.
3. Investigate any pattern or outlier against your lab notes.
4. Choose **Linear fit** and **Save PNG**, then switch to **Residuals** and save again. The two filenames end in `-fit.png` and `-residuals.png`. **Export CSV** saves the readings, predictions and residuals together.

## Try it with a simulated example

Open [Benchplot](https://markcnathan.github.io/benchplot/), choose **Custom linear fit** and leave **Force line through zero** unchecked. Select **Paste data**, enter these three points and choose **Use readings**.

```text
1, 2
2, 3
3, 5
```

The line is about y = 1.5x + 0.33. In **Residuals** the first and third points sit above zero at about +0.17 each. The middle point sits below zero at about −0.33. Compare the CSV with the [glossary calculation](glossary.md#a-short-checked-example).

Three readings leave only one degree of freedom after fitting a slope and intercept. This example checks the signs. Use more readings before drawing conclusions about a pattern.
