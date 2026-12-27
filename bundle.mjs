// Both portable files contain both views. Only their starting view differs.
import {readFileSync, writeFileSync} from 'node:fs';
const read = path => readFileSync(new URL(path, import.meta.url), 'utf8');

function page(source) {
  const html = read(source);
  const root = new URL(source, import.meta.url);
  const title = html.match(/<title>([^<]+)<\/title>/)[1];
  const css = read(new URL(html.match(/<link rel="stylesheet" href="([^"]+)">/)[1], root));
  const body = html.match(/<body>([\s\S]+?)<\/body>/)[1]
    .replace(/<script src="[^"]+"><\/script>/g, '')
    .replace('href="labs/timing.html"', 'href="#lesson"')
    .replaceAll('href="../index.html"', 'href="#notebook"')
    .replace(/<a [^>]+>Download offline<\/a>/, '');
  const scripts = [...html.matchAll(/<script src="([^"]+)"><\/script>/g)]
    .map(match => new URL(match[1], root));
  return {title, template:'<style>\n' + css + '</style>\n' + body.trim(), scripts};
}

const notebook = page('index.html');
const lesson = page('labs/timing.html');
const shared = notebook.scripts.filter(url => lesson.scripts.some(other => other.href === url.href));
const uniqueCode = view => view.scripts.filter(url => !shared.some(other => other.href === url.href))
  .map(read).join('\n');

function bundle(filename, start) {
  // Read the hash just once. Opening a lesson must never replace a student's current table.
  const html = `<!doctype html>
<!--
${read('LICENSE').trim()}
-->
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${start.title}</title>
</head>
<body>
<noscript>Enable JavaScript to use Benchplot offline.</noscript>
<template id="notebook-view">${notebook.template}</template>
<template id="lesson-view">${lesson.template}</template>
<script>
'use strict';
${shared.map(read).join('\n')}
const showLesson = location.hash === '#lesson' || (!location.hash && ${start === lesson});
const view = document.getElementById(showLesson ? 'lesson-view' : 'notebook-view');
document.body.replaceChildren(view.content);
if (showLesson) {
  document.title = ${JSON.stringify(lesson.title)};
${uniqueCode(lesson)}
} else {
  document.title = ${JSON.stringify(notebook.title)};
${uniqueCode(notebook)}
}
</script>
</body>
</html>
`;
  if (/<script src=|rel="stylesheet"|href="(?!https:\/\/|#)/.test(html)) {
    throw Error('Unbundled resource in ' + filename);
  }
  writeFileSync(new URL(filename, import.meta.url), html);
}

bundle('Benchplot.html', notebook);
bundle('TimingLab.html', lesson);
