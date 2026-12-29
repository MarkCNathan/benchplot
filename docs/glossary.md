# Glossary

This glossary explains the plotting and fitting terms used in benchplot. It is written for students who are meeting these ideas in the lab for the first time.

## Terms

**Axis transform**
A change applied to a coordinate before plotting or fitting, such as plotting the logarithm of a quantity. A transform can turn a curved relationship into a straight line.

**Intercept**
The value where a fitted line crosses the vertical axis. Its physical meaning depends on the quantities and transforms chosen.

**Linearised plot**
A plot where transformed coordinates are expected to follow a straight line if the model is correct.

**Ordinary least squares (OLS)**
A fitting method that chooses the line which minimises the sum of squared residuals.

**Outlier**
A point far from the pattern shown by the other readings. Check the original measurement before excluding an outlier.

**Prediction**
A value estimated from the fitted line for a chosen input. Predictions outside the measured range need extra caution.

**Residual**
For one point, the residual is the plotted y value minus the value the fitted line predicts at that x, written as y minus y hat. It uses the plotted, transformed y, not the raw reading, when a transform is applied. A positive residual means the point sits above the line, and a negative residual means it sits below the line. Plotting residuals against x helps show whether the misses look random or follow a pattern.

**R squared**
A summary of how much of the variation in the plotted y values the fitted line explains, measured against the variation around the mean of those y values. In other words it compares the sum of squared residuals with the sum of squared differences from the mean y. A value near 1 means the line explains most of that variation, but it does not by itself prove that the model is physically correct.

Two edge cases are worth knowing. Because the comparison is against the mean, this centred R squared can be negative for a fit that is forced through zero and does worse than predicting the mean. And if every plotted y value is the same, there is no variation around the mean to explain, so R squared is undefined rather than zero or one.

**Slope**
The gradient of the fitted line. In many experiments the slope is linked to a constant or parameter that the experiment is trying to measure.

**Transformed coordinate**
A value calculated from a reading for plotting, such as a reciprocal, square, square root or logarithm.

**Uncertainty**
An estimate of how much a reading or result may differ from the true value. Record units and uncertainty alongside readings where possible.

## A short checked example

Take the three points (1, 2), (2, 3) and (3, 5). The least squares line is y = 1.5x + 0.33, to two decimal places. The line predicts 1.83, 3.33 and 4.83 at those x values, so the residuals are about +0.17, -0.33 and +0.17. The middle point sits below the line, which is why its residual is negative. The mean of the y values is 3.33, and comparing the squared residuals with the squared differences from that mean gives an R squared of about 0.96.

## Reading a fit

Check the residuals, the units, the measured range and the physical meaning of the slope and intercept before drawing a conclusion from a graph.
