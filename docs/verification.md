# Check a fit against reference data

A spreadsheet and Benchplot can report different R² values for the **same line**. This three-row check shows why. It uses [NIST’s generated NoInt2 data](https://www.itl.nist.gov/div898/strd/lls/data/NoInt2.shtml), with the columns swapped to put x first.

1. Choose **Custom linear fit**, then **Paste data**. Use the rows below.
2. Select **Force line through zero**. Check for a slope near 0.72727 and R² near 0.59091.
3. Select **Residuals** and **Inspect points**. Check each row using the arrow keys. You can also export the CSV to see more digits.

```text
4 3
5 4
6 4
```

## Check it by hand

For a line through zero, the slope is Σxy / Σx² = 56 / 77 = 8/11. Subtract each prediction from the observed y.

| x | y | Fitted y | Residual |
| ---: | ---: | ---: | ---: |
| 4 | 3 | 32/11 | +1/11 |
| 5 | 4 | 40/11 | +4/11 |
| 6 | 4 | 48/11 | −4/11 |

The squared residuals add to 33/121 = 3/11. For this line the slope standard error is √[(3/11) / (2 × 77)] ≈ 0.04208.

R² asks how much error the line removes compared with a baseline. Check which baseline the software uses.

| Baseline | Sum of squared errors before fitting | R² |
| --- | ---: | ---: |
| Mean y = 11/3, used by Benchplot | 2/3 | 1 − (3/11)/(2/3) ≈ 0.59091 |
| Zero, used in the [NIST no-intercept result](https://www.itl.nist.gov/div898/strd/lls/data/LINKS/DATA/NoInt2.dat) | 41 | 1 − (3/11)/41 ≈ 0.99335 |

The slope and residuals agree in both calculations. With a mean baseline, a negative R² is possible when a constraint makes the line worse than predicting the sample mean. Choose the constraint using the physics of the experiment.

## Check the full-precision calculation

Download the three ASCII files from the [NIST Statistical Reference Datasets](https://www.itl.nist.gov/div898/strd/lls/lls.shtml). Keep their filenames and headers. The originals list **y first**, and the checker reverses the columns before it calls Benchplot.

| Reference file | Fit | Rows | Slope | Slope standard error | Benchplot R² |
| --- | --- | ---: | ---: | ---: | ---: |
| [Norris.dat](https://www.itl.nist.gov/div898/strd/lls/data/LINKS/DATA/Norris.dat) | Free intercept | 36 | 1.002116818 | 0.000429797 | 0.999993746 |
| [NoInt1.dat](https://www.itl.nist.gov/div898/strd/lls/data/LINKS/DATA/NoInt1.dat) | Through zero | 11 | 2.074380165 | 0.016528926 | −0.157024793 |
| [NoInt2.dat](https://www.itl.nist.gov/div898/strd/lls/data/LINKS/DATA/NoInt2.dat) | Through zero | 3 | 0.727272727 | 0.042082732 | 0.590909091 |

From the repository root, run the following with Node.js 20 or later, replacing the path with the folder containing the files.

```sh
node checks/nist.cjs /path/to/files
```

The [checker](../checks/nist.cjs) reads local files only. It checks the fitted coefficients, slope standard error, residual sum of squares and R² with a relative tolerance of 10⁻¹¹ against the reference statistics. It checks both baselines for the two constrained cases. The table above is rounded for reading. These checks cover simple linear regression. For the experimental assumptions, unit conversions and uncertainty limits, see [the methods](methods.md).
