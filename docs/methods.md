# What the numbers mean

## From readings to axes

- **Pendulum.** With small angular excursions, a point-like bob and negligible dissipation, T = 2π√(L/g). Divide the length in cm by 100. For a total time t over N complete oscillations, plot T² = (t/N)². Set **Oscillations timed** to the count used for every row (default 10). For example, 40 s over 20 oscillations gives T² = 4 s². If rows use different counts, convert each to a one-cycle period first and set the count to 1. In T² vs L, the slope is 4π²/g. Reaction time and a systematic length offset can bias the result.
- **Resistor.** For an ohmic element at fixed temperature, V = IR. Divide mA by 1000 to plot amperes. An intercept can capture a voltage offset. Heating can change the slope.
- **Spring.** In static equilibrium within the linear elastic range, F = kx. Use extension, not the overall length. Divide cm by 100 and multiply load in grams by 9.81/1000. A mass of 100 g at 5 cm extension corresponds to 19.62 N/m if the line passes through the origin. [Worked example: when the mass hanger shifts the zero](examples/spring-hanger-offset.md).
- **RC discharge.** In the ideal exponential model, V = V₀ exp(−t/τ). Taking ln(V / 1 V) gives slope −1/τ and intercept ln(V₀ / 1 V). A fixed zero intercept would assume V₀ = 1 V, so that control is disabled. A noise floor or voltage offset can distort low readings.
- **Custom fit.** No transformation. The app assumes the units are consistent across the entire table.

## Fit

Write x̄ and ȳ for the means. Set u = x̄ and v = ȳ for an unconstrained fit. For a line through zero use u = v = 0.

    D = Σ(xᵢ − u)²
    m = Σ[(xᵢ − u)(yᵢ − v)] / D
    b = v − mu
    residualᵢ = yᵢ − [v + m(xᵢ − u)]
    SSE = Σ residualᵢ²
    R² = 1 − SSE / Σ(yᵢ − ȳ)²

A positive residual is above the line. A systematic curve suggests checking the model. Do not remove a measurement simply because it has a large residual. For constant y, R² is undefined. A line through zero may have negative R² because we always compare against the sample mean.

[Check the slope and residuals by hand](verification.md) using three reference readings. This example shows how a different R² baseline can change the reported number even when the fitted line is identical.

Benchplot calculates the means using differences from a reference reading. This keeps a flat series exactly flat in a free fit. For example, an RC trace of 1.4 V at 0.1, 0.2 and 0.3 s has zero slope after the logarithm. It gives no finite time constant. A tiny nonzero slope can still give a very large estimate, so check the voltage change against the resolution of the meter.

A changing voltage can also give zero slope. Try this simulated trace in **RC discharge**. Time is in seconds and voltage in volts.

~~~text
0 1.2
1 1.1
2 1.0
3 1.1
4 1.2
~~~

The mean time is 2 s. The first and last voltages have the same logarithm, and their time offsets are −2 s and +2 s. Their contributions to the slope cancel. The inner pair cancels too, and the middle reading has zero time offset. The residuals still show a dip. Reversing the rows gives the same zero slope and no finite time constant.

When the sum of cross-products is very small compared with the variation on both axes, Benchplot recalculates the slope using integer arithmetic on the shortest decimal representations of the transformed coordinates. This avoids turning a rounding error into a large time constant. A near-cancellation triggers a second calculation without setting a minimum detectable slope. Transforms such as the logarithm still use browser floating-point arithmetic.

## Very small residuals

An autoscaled graph can magnify arithmetic roundoff. For example, a 100 Ω resistor with simulated currents of 0, 10, 20 and 30 mA and voltages of 0, 1, 2 and 3 V may show residuals around 10⁻¹⁶ V. Those values alone give no evidence of a changing resistance.

The residual view warns when the largest absolute residual is nonzero and at most eight times JavaScript's `Number.EPSILON` times the largest absolute plotted y. This is a display heuristic. It leaves the fitted values, standard error and CSV unchanged. Compare any small discrepancy with the instrument resolution.

## Close readings on a large baseline

If the absolute minimum coordinate is more than 100,000 times a nonzero axis range, the graph labels ticks relative to that minimum. The axis title shows the subtraction. For example, 1700000000, 1700000001 and 1700000002 can appear at 0, 1 and 2 on an axis marked **x − 1700000000**. The fit still reports the intercept at the original x = 0. Reading details, the CSV and the printed table keep the original coordinates. A constant series needs no shift.

The graph cannot recover differences that were already lost on conversion to a JavaScript number. If a clock records extremely large integers, calculate elapsed times from the original data before entry and keep the starting value in your notes.

## Uncertainty

The slope standard error is √[SSE / ((n − p)D)], where p is 2 for a free intercept or 1 through the origin. If n = p, no standard error is available. For Q = a m the displayed error is |a| SE(m). For Q = a / m it is |a / m²| SE(m), a first-order approximation that can be unreliable near zero.

These errors assume negligible uncertainty in x, independent errors in transformed y with constant variance and an adequate linear model. Timing, squaring, taking logs and instrument resolution can violate these assumptions. An exact fit to rounded or synthetic data does not prove zero physical uncertainty. No weighting, systematic uncertainty, error bars or confidence intervals are included. Very large offsets compared to the data range can lose floating-point precision. Use sensible units and subtract a known origin if necessary.
