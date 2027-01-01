// Builds www/, the web files inside the iPhone and Android apps: the quiz, the app, the offline lessons and the fonts.
// Everything is fetched or copied here, so the app opens without internet. Run with: npm run build
import { cpSync, rmSync, mkdirSync, writeFileSync, readFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const here = dirname(fileURLToPath(import.meta.url)), root = join(here, '..'), www = join(here, 'www');
const { lessons, files } = JSON.parse(readFileSync(join(here, 'offline.json'), 'utf8'));
// Google Fonts serves woff2 only to browsers it knows
const UA = { 'user-agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36' };
async function get(url) {
  for (let i = 0; ; i++) {
    try { const r = await fetch(url, { headers: UA }); if (!r.ok) throw new Error(r.status); return Buffer.from(await r.arrayBuffer()); }
    catch (e) { if (i === 3) throw new Error(`${url}: ${e.message}`); await new Promise(r => setTimeout(r, 1000 * 2 ** i)); }
  }
}
const put = (path, data) => { const f = join(www, path); mkdirSync(dirname(f), { recursive: true }); writeFileSync(f, data); };
const each = async (list, n, fn) => { const q = [...list]; await Promise.all([...Array(n)].map(async () => { while (q.length) await fn(q.shift()); })); };

rmSync(www, { recursive: true, force: true }); mkdirSync(www);
for (const d of ['app', 'start', 'shared', 'vendor', 'favicon.svg']) cpSync(join(root, d), join(www, d), { recursive: true, filter: s => !s.includes(join('app', 'admin')) });
put('index.html', '<!doctype html><meta charset="utf-8"><script>location.replace("app/index.html")</script>');

writeFileSync(join(here, 'src/offline.gen.js'), `// Written by build.mjs.\nexport const OFFLINE = ${JSON.stringify(lessons)};\n`);
await build({ entryPoints: [join(here, 'src/native.js')], bundle: true, minify: true, format: 'iife', outfile: join(www, 'native.js'), logLevel: 'warning' });

await each(files, 12, async u => { const p = new URL(u); put(`l/${p.hostname.split('.')[0]}${p.pathname}${p.pathname.endsWith('/') ? 'index.html' : ''}`, await get(u)); });

// fonts: each Google Fonts link becomes a local stylesheet, latin letters only
const sheets = new Map(), fonts = new Map();
async function sheet(href) {
  const url = href.replaceAll('&amp;', '&');
  if (!sheets.has(url)) sheets.set(url, (async () => {
    const css = (await get(url)).toString(), latin = css.split(/(?=\/\* [\w-]+ \*\/)/).filter(b => /^\/\* latin(-ext)? \*\//.test(b)).join('') || css;
    const urls = [...new Set([...latin.matchAll(/url\((https:\/\/fonts\.gstatic\.com[^)]+)\)/g)].map(m => m[1]))];
    await Promise.all(urls.map(f => { if (!fonts.has(f)) fonts.set(f, get(f).then(d => put('f/' + createHash('sha1').update(f).digest('hex').slice(0, 12) + '.woff2', d))); return fonts.get(f); }));
    const name = 'f/' + createHash('sha1').update(url).digest('hex').slice(0, 12) + '.css';
    put(name, latin.replace(/url\((https:\/\/fonts\.gstatic\.com[^)]+)\)/g, (_, f) => `url(/f/${createHash('sha1').update(f).digest('hex').slice(0, 12)}.woff2)`));
    return '/' + name;
  })());
  return sheets.get(url);
}
const pages = ['app/index.html', 'start/index.html', ...files.filter(u => u.endsWith('/')).map(u => `l/${new URL(u).hostname.split('.')[0]}${new URL(u).pathname}index.html`)];
await each(pages, 8, async page => {
  let h = readFileSync(join(www, page), 'utf8').replace(/<link rel="preconnect"[^>]*>/g, '');
  for (const m of h.match(/https:\/\/fonts\.googleapis\.com\/[^"]+/g) || []) h = h.replace(m, await sheet(m));
  if (!page.startsWith('l/')) h = h.replace('<head>', '<head>\n<script src="/native.js"></script>').replace(/<link rel="(canonical|manifest)"[^>]*>\n?/g, '').replace(/<meta (property="og:|name="twitter:)[^>]*>\n?/g, '');
  writeFileSync(join(www, page), h);
});
if (!existsSync(join(www, 'native.js'))) throw new Error('native.js is missing');
console.log(`www/: ${lessons.length} offline lessons, ${files.length} lesson files, ${fonts.size} fonts`);
