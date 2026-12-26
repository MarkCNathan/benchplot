import {readFileSync, writeFileSync} from 'node:fs';
const read = file => readFileSync(new URL(file, import.meta.url), 'utf8');
const html = read('index.html')
  .replace('<link rel="stylesheet" href="style.css">', () => '<style>\n' + read('style.css') + '</style>')
  .replace(/<script src="([\w.-]+)"><\/script>/g, (_, file) => '<script>\n' + read(file) + '</script>');
if (html.includes('<script src=') || html.includes('rel="stylesheet"')) throw Error('Unbundled resources');
writeFileSync(new URL('Benchplot.html', import.meta.url), html);
