# Worked example: a voltage offset in an RC discharge

This synthetic example shows why a small constant offset matters when you fit an exponential decay, even when the offset looks tiny next to the starting voltage.

## The data

A capacitor discharges from 5.00 V with a true time constant of 10 s, so the ideal voltage is `V(t) = 5.00 * exp(-t / 10)`. In the second column, every reading has a constant +0.10 V offset, as if the meter zero were slightly out.

| Time (s) | Ideal voltage (V) | Reading with +0.10 V offset (V) |
| ---: | ---: | ---: |
| 0 | 5.000 | 5.100 |
| 10 | 1.839 | 1.939 |
| 20 | 0.677 | 0.777 |
| 30 | 0.249 | 0.349 |
| 40 | 0.092 | 0.192 |
| 50 | 0.034 | 0.134 |

At 50 s the offset is about three times the true signal, which is why the tail of the curve is where the trouble shows up.

## A two point time constant

Using the readings at 0 s and 20 s, the time constant is `tau = 20 / ln(V0 / V20)`.

- Ideal data: `tau = 20 / ln(5.000 / 0.677) = 10.0 s`, which matches the true value.
- Offset data: `tau = 20 / ln(5.100 / 0.777) = 10.6 s`, about 6 percent too large.

The offset makes the decay look slower than it really is, because the later, smaller readings are lifted by a larger fraction than the early ones.

## What to look for in the residuals

If you plot `ln(V)` against time, ideal data gives a straight line. With a positive offset, the points bend upwards at low voltages, and the residuals at the tail are systematically positive rather than scattered around zero. That curved tail is the clue that an offset is present.

## The fix

Subtract the offset before fitting, or fit `V(t) = V0 * exp(-t / tau) + c` with `c` as a free parameter. In this example, subtracting 0.10 V from every reading recovers the ideal column exactly, and the two point calculation returns 10.0 s.
