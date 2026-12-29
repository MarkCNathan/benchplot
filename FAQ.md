# Frequently asked questions

Most of the basics live in the [README](README.md). This page covers the paste questions that tend to trip students up.

## Why did my pasted readings not come through as expected?

Benchplot expects two numeric columns, with no header row. Tabs, spaces, commas and semicolons can separate the two columns, and you can paste up to 500 rows.

## My readings use decimal commas. What should I do?

By default benchplot expects decimal points, so a value like 0.42 should be written with a point. Decimal commas are an opt-in: if your readings use commas as the decimal mark, for example 0,42, turn on the decimal comma option before pasting, and separate the two columns with a tab, space or semicolon instead. If you paste decimal comma data with the default setting, the comma can be read as the column separator, which splits one number into two.

## Can I paste the same setting twice?

Yes. If you took two separate readings at one setting, paste both rows. Keeping both lets the fit see the spread between the repeats.
