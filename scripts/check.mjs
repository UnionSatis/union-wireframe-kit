// Accessibility and visual check of dist/kit.html: runs axe-core (WCAG 2.2 A and AA rules) and saves screenshots.
// Needs Google Chrome installed. Run: npm run check
import { chromium } from 'playwright';
import { readFileSync, mkdirSync } from 'node:fs';
import { resolve } from 'node:path';

const page_url = 'file://' + resolve('dist/kit.html');
const axe = readFileSync('node_modules/axe-core/axe.min.js', 'utf8');
const browser = await chromium.launch({ channel: 'chrome' });
mkdirSync('dist/screenshots', { recursive: true });
let failed = 0;
for (const [name, width] of [['desktop', 1280], ['mobile', 375]]) {
  const page = await browser.newPage({ viewport: { width, height: 900 } });
  await page.goto(page_url);
  await page.addScriptTag({ content: axe });
  const result = await page.evaluate(() => window.axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'] }));
  console.log(`\n${name} (${width}px): ${result.violations.length} rule(s) failed`);
  for (const v of result.violations) {
    failed++;
    console.log(`- [${v.impact}] ${v.id}: ${v.help} (${v.nodes.length})`);
    for (const n of v.nodes.slice(0, 3)) console.log(`    ${n.target.join(' ')}`);
  }
  await page.screenshot({ path: `dist/screenshots/kit-${name}.png`, fullPage: true });
  await page.close();
}
await browser.close();
process.exitCode = failed ? 1 : 0;
