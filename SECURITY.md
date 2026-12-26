# Security Policy

## Supported versions

Security fixes are applied to the latest version of benchplot on the `main` branch, including the hosted browser build and the bundled offline file. Older downloads, snapshots and forks may not receive fixes.

## Reporting a vulnerability

Please do not open a public issue for a vulnerability or for private laboratory data exposed through an import, export or shared link.

Contact the maintainer through a private channel listed on their GitHub profile. If GitHub private vulnerability reporting is enabled for this repository, you can also use the **Report a vulnerability** option in the repository Security tab.

Include:

- the benchplot version, commit or date when you found the problem;
- whether you used the hosted page, a local checkout or the bundled offline file;
- your browser name and version;
- a minimal set of sample readings or a sample CSV file that reproduces the problem;
- the impact you believe it has;
- any suggested fix, if you have one.

Do not include private laboratory records, personal data, credentials or signed links in the report. Replace real readings with sample values that preserve the format needed for reproduction.

## Imported and exported files

Treat CSV files, pasted readings and exported graphs from other people as untrusted input. Review imported data before opening it in spreadsheet software, especially cells that begin with formula characters, and check exported files before sharing them.

## Disclosure

Please allow the maintainer a reasonable opportunity to investigate and publish a fix before disclosing details publicly. The maintainer may credit reporters in the fix or release notes when the reporter agrees.
