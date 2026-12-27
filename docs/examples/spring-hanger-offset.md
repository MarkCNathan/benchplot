# When the mass hanger shifts the zero

This worked example uses **simulated readings**, not measurements from a real spring. Imagine a spring in its linear elastic range with an empty 50 g hanger attached. The ruler is zeroed at the position of that loaded spring, then 50 g is added at a time. The extension is measured from the hanger-only position, but the recorded load includes the hanger.

## Enter the readings

In Benchplot choose **Spring extension**, then **Paste data**. The first column is extension in cm from the hanger-only reference; the second is total suspended mass in g.

```text
0 50
2 100
4 150
6 200
8 250
```

Choose **Use readings**. Benchplot converts extension to metres and load to force in newtons using g = 9.81 m/s².

## Check the spring constant independently

Adding 50 g increases the force by (50 / 1000) × 9.81 = 0.4905 N. The corresponding increase in extension is 2 / 100 = 0.02 m.

k = ΔF / Δx = 0.4905 / 0.02 = **24.525 N/m**.

At the chosen zero, the hanger already exerts 0.4905 N. In this ideal example, the model is F = kx + 0.4905 N, not F = kx.

## Compare the fits

With **Force line through zero** unchecked, the app gives k = 24.525 N/m, intercept 0.4905 N and R² = 1. Select **Residuals**, then **Inspect points**. The residuals are zero apart from floating-point roundoff (the first is about −1.1 × 10⁻¹⁶ N); the tiny pattern is not evidence of a physical effect or zero experimental uncertainty.

Now check **Force line through zero**. The app gives k = 32.7 N/m, intercept 0 and centred R² ≈ 0.83333. That spring constant is one-third too high. The first reading lies 0.4905 N above the line; the last lies 0.1635 N below it. This systematic shift is more informative than a fit statistic alone: the chosen origin is inconsistent with the total load.

A nonzero intercept cannot by itself prove the cause. Measure the spring length with no hanger, then with the empty hanger (keep within the elastic range). Here the ideal difference would be 0.4905 N / 24.525 N/m = 0.02 m, or 2 cm. That independent check can support or challenge the proposed reference offset.

Next time, measure extension relative to the unloaded spring length and include the hanger in the total suspended mass. Check that the readings stay within the elastic range. Do not force the fit through zero just because the ideal equation is F = kx; first confirm that the measurement origin matches the model.

[Back to the methods](../methods.md#from-readings-to-axes).
