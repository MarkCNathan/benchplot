# Reading residuals

A fitted line can look convincing while hiding a problem. Residuals, the gaps between each reading and the fitted line, show whether the model actually suits your data.

## What good residuals look like

- Points scatter randomly above and below zero.
- The spread stays roughly similar across the range of readings.
- No single point sits far away from the rest.

## Patterns that warn you

- A curve shape suggests the relationship is not a straight line. Try a transform or a different model before reporting a gradient.
- A funnel shape, where spread grows with the reading, suggests uncertainty is not constant. Weighted fitting may suit the data better.
- One large residual may be a misread instrument or a typing error. Check the raw reading before excluding it, and say so in your report if you do.
- Residuals that drift in order of measurement can point to warming up, drift, or a changing setup.

## A quick routine

1. Fit the line and note the gradient, intercept, and their uncertainties.
2. Look at the residuals before exporting anything.
3. Investigate any pattern or outlier against your lab notes.
4. Export the graph, residuals, and CSV together so the fit can be checked later.
