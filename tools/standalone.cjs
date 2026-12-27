'use strict';
// Портативная копия без сервера. Каждый рисунок хранится в словаре один раз.
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8');
const types = { '.mp3': 'audio/mpeg', '.ttf': 'font/ttf', '.webp': 'image/webp', '.svg': 'image/svg+xml' };
function data(f) {
  return `data:${types[path.extname(f)]};base64,${fs.readFileSync(path.join(root, f)).toString('base64')}`;
}
const recordings = {};
for (const name of ['tide', 'dice', 'cards1', 'cards2', 'cards3']) {
  const f = 'assets/audio/' + name + '.mp3';
  recordings[f] = data(f);
}
const pics = {};
for (const dir of ['assets/ports', 'assets/faces', 'assets']) {
  for (const name of fs.readdirSync(path.join(root, dir))) {
    if (name.endsWith('.webp')) pics[`${dir}/${name}`] = data(`${dir}/${name}`);
  }
}
const licenses = fs
  .readdirSync(path.join(root, 'assets/fonts'))
  .filter((f) => f.endsWith('-OFL.txt'))
  .map((f) => read('assets/fonts/' + f))
  .join('\n\n');
const css = read('style.css').replace(
  /url\((["']?)(assets\/[^"')]+)\1\)/g,
  (_, quote, file) => `url("${data(file)}")`,
);
const scripts = [];
const html = read('index.html')
  .replace('assets/eye.svg', () => data('assets/eye.svg'))
  .replace(/<link rel="stylesheet" href="style.css"\s*\/?>/, () => `<style>${css}</style>`)
  .replace(/<script defer src="(.+?\.js)"><\/script>/g, (_, f) => {
    const source = read(f).replace(
      /src="(assets\/[^"]+?\.webp)"/g,
      (_, file) => 'src="${illustrations[`' + file + '`]}"',
    );
    scripts.push(`<script>${source}</script>`);
    return '';
  })
  .replace(
    '</body>',
    () => `<template id="font-licenses"><pre>${licenses.replaceAll('&', '&amp;').replaceAll('<', '&lt;')}</pre></template>
<script>const recordings=${JSON.stringify(recordings)};const illustrations=${JSON.stringify(pics)};</script>
${scripts.join('\n')}
</body>`,
  );
if (!scripts.length || !html.includes('<style>') || html.includes('src="assets/') || /<script\b[^>]*\bsrc=/.test(html))
  throw Error('Проверьте состав переносимого файла');
const dir = path.join(root, 'release');
fs.mkdirSync(dir, { recursive: true });
fs.writeFileSync(path.join(dir, 'Оно шепчет.html'), html);
console.log('Готово. Иллюстраций', Object.keys(pics).length);
