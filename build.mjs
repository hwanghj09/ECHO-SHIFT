// Build with `node build.mjs`. Add --offline for a standalone, file:// playable copy.
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, extname, join, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Script } from 'node:vm';

const root = dirname(fileURLToPath(import.meta.url));
const offline = process.argv.includes('--offline');
const files = new Map();
const types = {
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.ttf': 'font/ttf',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.mp3': 'audio/mpeg',
  '.wav': 'audio/wav',
  '.ogg': 'audio/ogg',
};

function read(url, parent = 'index.html') {
  const file = normalize(join(dirname(parent), url.split(/[?#]/)[0]));
  if (file.startsWith('..' + sep) || file === '..' || /^(?:[a-z]+:|[/\\])/i.test(url)) {
    throw new Error(`Expected a local file in ${parent}, got ${url}`);
  }
  if (!files.has(file)) files.set(file, readFileSync(join(root, file)));
  return files.get(file);
}

function media(url, parent) {
  if (url.startsWith('data:') || url.startsWith('#')) return url;
  const mime = types[extname(url.split(/[?#]/)[0]).toLowerCase()];
  if (!mime) throw new Error(`Unknown media format: ${url}`);
  const bytes = read(url, parent);
  return offline ? `data:${mime};base64,${bytes.toString('base64')}` : url;
}

// Keep the original HTML as the manifest. Resolve CSS URLs from their stylesheet,
// and JS asset literals from the document, just as the browser does.
const license = read('assets/LICENSE.txt').toString();
const html = read('index.html').toString();
const portable = html.replace(/<(?:link|img|script)\b[^>]*>(?:\s*<\/script>)?/gi, (tag) => {
  const ref = /\s(?:href|src)=(["'])(.*?)\1/i.exec(tag);
  if (!ref) return tag;
  const url = ref[2];
  if (/^<script\b/i.test(tag)) {
    const js = read(url).toString();
    new Script(js, { filename: url });
    const source = js.replace(
      /(['"`])((?:\.\/)?assets\/[^'"`\s]+)\1/g,
      (_, quote, path) => quote + media(path) + quote
    );
    return `<script>\n${source.replace(/<\/script/gi, '<\\/script')}\n</script>`;
  }
  if (/\brel=["']stylesheet["']/i.test(tag)) {
    const css = read(url)
      .toString()
      .replace(/url\(\s*(['"]?)([^'")\s]+)\1\s*\)/gi, (_, quote, path) => `url("${media(path, url)}")`);
    return `<style>\n/* Galmuri\n${license}*/\n${css}\n</style>`;
  }
  const data = media(url);
  return tag.replace(url, () => data);
});

const dist = join(root, 'dist');
rmSync(dist, { recursive: true, force: true });
for (const [file, bytes] of files) {
  const dest = join(dist, file);
  mkdirSync(dirname(dest), { recursive: true });
  writeFileSync(dest, bytes);
}
console.log(`Verified and built ${files.size} files in dist/`);

if (offline) {
  mkdirSync(join(root, 'offline'), { recursive: true });
  writeFileSync(join(root, 'offline/ECHO-SHIFT.html'), portable);
  console.log('Built offline/ECHO-SHIFT.html');
}
