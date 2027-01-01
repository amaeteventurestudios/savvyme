// Works out which files the offline lessons need: opens the first week of every course in a browser and writes the
// list to offline.json. Run it when shared/courses.js or the lesson sites change: npm run snapshot (needs Playwright).
import { createRequire } from 'node:module';
import { writeFileSync } from 'node:fs';
import { COURSES } from '../../shared/courses.js';
import { LESSONS } from '../../shared/lessons.js';
const { chromium } = createRequire(import.meta.url)('playwright');
const ids = [...new Set(COURSES.flatMap(c => c.lessons.slice(0, 7)))].filter(id => LESSONS[id]);
const files = new Set(), bad = [], queue = [...ids];
const b = await chromium.launch(), ctx = await b.newContext({ viewport: { width: 390, height: 844 } });
await Promise.all([...Array(4)].map(async () => {
  for (let id; (id = queue.shift());) {
    const p = await ctx.newPage(), url = LESSONS[id].url, host = new URL(url).hostname;
    p.on('response', r => { const u = new URL(r.url()); if (r.ok() && u.hostname === host && !/\/(api|voice)\//.test(u.pathname)) files.add(u.origin + u.pathname); });
    try { await p.goto(url, { waitUntil: 'load', timeout: 60000 }); await p.waitForTimeout(3000); } catch (e) { bad.push(id + ': ' + e.message.split('\n')[0]); }
    await p.close();
  }
}));
await b.close();
if (bad.length) { console.error('Could not open:\n' + bad.join('\n')); process.exit(1); }
writeFileSync(new URL('../offline.json', import.meta.url), JSON.stringify({ lessons: ids, files: [...files].sort() }, null, 1) + '\n');
console.log(`${ids.length} lessons, ${files.size} files`);
