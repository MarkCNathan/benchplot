# Entering repeated readings

This note covers one specific case: you took two separate readings at the same setting, and you want both of them in the fit.

Keep them as two distinct rows, with the same x value and each measured y value. For example, if you measured a current of 0.42 A and then 0.45 A at a setting of 2.0 V, enter both rows:

```text
2.0, 0.42
2.0, 0.45
```

Do not average them into a single 2.0, 0.435 row first. Averaging throws away the spread between the repeats, and the fit then treats that one point as if it were a single reading. Entering both rows lets the fit see both measurements, and the residuals will show how far each repeat sits from the line.

The same applies when you paste data in: if your notebook has two lines for one setting, paste both lines rather than tidying them into one.
