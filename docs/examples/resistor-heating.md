# When a straight line hides a changing resistance

These are **simulated readings**, not a measured resistor. Suppose a resistor
has a nominal resistance of 100 Ω when cool and warms slightly as the current
increases. To make a simple illustration, assume its steady resistance is
`R = 100 + 8(I / 0.070)^2` Ω, with current `I` in amperes. Calculate
`V = IR` and round each voltage to the nearest 0.001 V. This is an illustrative
model, not a measured temperature curve.

## Enter the readings

Open [Benchplot](https://markcnathan.github.io/benchplot/) and choose
**Ohm’s law**, then **Paste data**. The first column is current in mA and the
second is voltage in V. Choose **Use readings**.

```text
10 1.002
20 2.013
30 3.044
40 4.104
50 5.204
60 6.353
70 7.560
```

## Check the resistance by hand

- At 10 mA, `I = 10 / 1000 = 0.010` A, so `V/I = 1.002 / 0.010 = 100.2` Ω.
- At 70 mA, `I = 70 / 1000 = 0.070` A, so `V/I = 7.560 / 0.070 = 108.0` Ω.

Leave **Force line through zero** unchecked. Benchplot fits all seven readings
with a free intercept: resistance (the slope) ≈ **108.98 Ω**, intercept ≈
−0.1763 V and R² ≈ 0.99901. The slope is a single best-fit summary, not the
resistance at every current.

## Look at the residuals

Select **Residuals**, then **Inspect points**. Use Home, the right arrow and
End to compare rows 1, 4 and 7. Their measured-minus-fitted voltages are
approximately +0.0885 V, −0.0789 V and +0.1078 V. The ends lie above the
line and the middle below it: a curved pattern despite the high R².

This pattern suggests that the linear model is missing something; it does
not by itself prove heating. Meter nonlinearity or other systematic errors
could also cause curvature. As a check, repeat readings at the same current
after letting the resistor cool, then after it reaches a steady temperature
(within the equipment’s rated limits). A time-dependent change in V/I
would support the warming explanation.

[Back to the methods](../methods.md#from-readings-to-axes).
