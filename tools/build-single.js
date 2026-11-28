// Genera dist/pasoapaso.html: un único archivo con CSS y JS embebidos (versión web).
const fs = require('fs'), path = require('path');
const www = path.join(__dirname, '..', 'www');
let html = fs.readFileSync(path.join(www, 'index.html'), 'utf8');
html = html.replace(/<link rel="stylesheet" href="([^"]+)">/g, (_, f) => `<style>\n${fs.readFileSync(path.join(www, f), 'utf8')}\n</style>`);
html = html.replace(/<script src="([^"]+)"><\/script>/g, (_, f) => `<script>\n${fs.readFileSync(path.join(www, f), 'utf8').replace(/<\/script/gi, '<\\/script')}\n</script>`);
fs.mkdirSync(path.join(__dirname, '..', 'dist'), { recursive: true });
fs.writeFileSync(path.join(__dirname, '..', 'dist', 'pasoapaso.html'), html);
console.log('dist/pasoapaso.html', (html.length / 1024).toFixed(0) + ' KB');
