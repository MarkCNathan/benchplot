# Security Policy

## Supported versions

Security fixes are applied to the latest version of benchplot on the `main` branch. That covers the hosted browser build, which updates when the site is redeployed, and the latest tagged offline download. An offline copy you have already downloaded does not receive updates by itself, so check for a newer tagged download if a fix is announced. Older downloads, snapshots and forks may not receive fixes.

## Reporting a vulnerability

Please do not open a public issue for a vulnerability or for private laboratory data exposed through an import, export or shared link.

Vulnerabilities should be reported privately to the maintainer. The verified private reporting route still needs to be named here before this policy goes live, for example by enabling GitHub private vulnerability reporting for this repository and linking to it. Until that route is in place, please do not treat this draft as the reporting instructions.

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
