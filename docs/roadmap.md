# Problems to investigate

These are proposals. Check open issues before starting and describe the use case in your own words.

| Problem | A useful first test |
| --- | --- |
| [Many labs time 20 swings instead of 10.](https://github.com/MarkCNathan/benchplot/issues/1) | Add an editable cycle count. Doubling both count and recorded time must preserve g. Include the count on exports. |
| [An RC measurement near the meter floor bends away from a straight line.](https://github.com/MarkCNathan/benchplot/issues/2) | [An example is under review](https://github.com/MarkCNathan/benchplot/pull/3). Check the sign of the last two residuals and explain why an offset has a larger effect at low voltage. |
| Assistive technology varies across devices. | Test **Inspect points** with a screen reader. Can you identify a repeated reading and its signed residual? Record the browser, reader, navigation steps and any missing or duplicate speech. |
| Spreadsheet clipboard formats vary by application and locale. | Try [the decimal-comma example](../README.md#copying-from-a-spreadsheet-with-decimal-commas) by copying two rows from a spreadsheet. If the fit differs, report the app, locale, pasted text and result using only these simulated values. |
| Students use different instrument resolutions. | Propose a worked uncertainty model that distinguishes instrument resolution from scatter in the fit. Include a checked numerical example before changing the UI. |
| Custom plots lack user-defined units. | Add names and units that appear consistently on graph, print and CSV. Test long labels and make sure spreadsheet exports treat labels as literal text. |
