# Problems to investigate

These are proposals. Check open issues before starting and describe the use case in your own words.

| Problem | A useful first test |
| --- | --- |
| [Many labs time 20 swings instead of 10.](https://github.com/MarkCNathan/benchplot/issues/1) | Add an editable cycle count. Doubling both count and recorded time must preserve g. Include the count on exports. |
| [An RC measurement near the meter floor bends away from a straight line.](https://github.com/MarkCNathan/benchplot/issues/2) | Add an original worked example with a hand-computed logarithm and show how to recognise this pattern. Explain why dropping data needs a physical reason. |
| Assistive technology varies across devices. | Test **Inspect points** with a screen reader. Can you identify a repeated reading and its signed residual? Record the browser, reader, navigation steps and any missing or duplicate speech. |
| [Spreadsheet exports use decimal commas in some locales.](https://github.com/MarkCNathan/benchplot/issues/13) | Offer an explicit decimal-comma mode for tab-separated input and reject ambiguous separators. Preserve the current default and add regression tests. |
| Students use different instrument resolutions. | Propose a worked uncertainty model that distinguishes instrument resolution from scatter in the fit. Include a checked numerical example before changing the UI. |
| Custom plots lack user-defined units. | Add names and units that appear consistently on graph, print and CSV. Test long labels and make sure spreadsheet exports treat labels as literal text. |
