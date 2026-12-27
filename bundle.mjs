import {readFileSync, writeFileSync} from 'node:fs';
const read = url => readFileSync(url, 'utf8');
function bundle(source, output, transform = html => html) {
  const base = new URL(source, import.meta.url);
  const html = transform(read(base))
    .replace(/<link rel="stylesheet" href="([^"]+)">/g,
      (_, file) => '<style>\n' + read(new URL(file, base)) + '</style>')
    .replace(/<script src="([^"]+)"><\/script>/g,
      (_, file) => '<script>\n' + read(new URL(file, base)) + '</script>');
  if (html.includes('<script src=') || html.includes('rel="stylesheet"')) throw Error('Unbundled resources in ' + output);
  writeFileSync(new URL(output, import.meta.url), html);
}
bundle('index.html', 'Benchplot.html');
bundle('labs/timing.html', 'TimingLab.html', html => html.replaceAll('href="../index.html"', 'href="Benchplot.html"'));
