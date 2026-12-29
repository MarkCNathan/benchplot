# Problems to investigate

These are proposals. Check open issues before starting and describe the use case in your own words.

| Problem | A useful first test |
| --- | --- |
| [Many labs time 20 swings instead of 10.](https://github.com/MarkCNathan/benchplot/issues/1) | Try the cycle count control. Double both count and recorded time and check that g stays the same. Verify the count on your export. |
| [An RC measurement near the meter floor bends away from a straight line.](https://github.com/MarkCNathan/benchplot/issues/2) | [Compare both simulations](examples/rc-discharge-offset.md). Check the sign of the last two residuals and explain why an offset has a larger effect at low voltage. |
| [Assistive technology varies across devices.](https://github.com/MarkCNathan/benchplot/issues/25) | Test **Inspect points** with a screen reader. Can you identify a repeated reading and its signed residual? Record the browser, reader, navigation steps and any missing or duplicate speech. |
| Spreadsheet clipboard formats vary by application and locale. | Try [the decimal-comma example](../README.md#copying-from-a-spreadsheet-with-decimal-commas) by copying two rows from a spreadsheet. If the fit differs, report the app, locale, pasted text and result using only these simulated values. |
| [Students use different instrument resolutions.](https://github.com/MarkCNathan/benchplot/issues/26) | Propose a worked uncertainty model that distinguishes instrument resolution from scatter in the fit. Include a checked numerical example before changing the UI. |
| Custom plots now accept axis names and units. | Check the same names on the graph, printout and CSV. Test long labels and make sure spreadsheet exports treat labels as literal text. |
