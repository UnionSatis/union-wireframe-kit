// Builds dist/kit.html: one self-contained page (styles, scripts and icons inlined) showing every component.
// Run: npm run build   (or npm run kit to export the spreadsheet first)
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import * as sass from 'sass';
import Twig from 'twig';

Twig.cache(false);
const read = (p) => readFileSync(p, 'utf8');
const json = (p) => JSON.parse(read(p));
const SGDS = 'node_modules/@scottish-government/design-system';

// ---------- data ----------
const { components } = json('data/components.json');
const { templates } = json('data/templates.json');
const kit = json('data/kit-content.json');

// ---------- assets ----------
const css = sass.compile('scss/wireframe.scss', {
  style: 'compressed', quietDeps: true, logger: sass.Logger.silent,
}).css;

// SGDS icons come as a stack of nested <svg id="...">. Turn them into <symbol>s so <use href="#id"> works inline.
const iconSprite = read(`${SGDS}/dist/images/icons/icons.stack.svg`)
  .replace(/<\?xml[^>]*>/, '')
  .replace(/<svg([^>]*)\bid="([a-z_]+)"([^>]*)>([\s\S]*?)<\/svg>/g, (_, a, id, b, inner) => {
    const vb = (a + b).match(/viewBox="([^"]+)"/);
    return `<symbol id="${id}"${vb ? ` viewBox="${vb[1]}"` : ''}>${inner}</symbol>`;
  })
  .replace(/^\s*<svg[^>]*>/, '<svg xmlns="http://www.w3.org/2000/svg" focusable="false" aria-hidden="true">');

const toggleScript = `
const btn = document.querySelector('.js-field-toggle');
if (btn) btn.addEventListener('click', () => {
  const on = document.body.classList.toggle('wf_show-fields');
  btn.setAttribute('aria-pressed', String(on));
  btn.textContent = on ? 'Hide field names' : 'Show field names';
});`;
const js = read(`${SGDS}/dist/scripts/design-system.js`).replace(/export\s*\{[^}]*\};?\s*$/, '')
  + '\nwindow.DS.initAll();\n' + toggleScript;

const svg = (s) => 'data:image/svg+xml,' + encodeURIComponent(s);
const placeholders = {
  image: svg('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 90"><rect width="160" height="90" fill="#ebebeb"/><g fill="none" stroke="#333" stroke-width="1.5"><rect x="69" y="35" width="22" height="20" rx="1"/><circle cx="75" cy="41" r="2"/><path d="M69 52l7-7 6 6 3-3 6 6"/></g></svg>'),
  logo: svg('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 40"><rect width="160" height="40" fill="#ebebeb"/><text x="80" y="25" font-family="sans-serif" font-size="14" text-anchor="middle" fill="#333">Logo</text></svg>'),
  document: svg('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 60 80"><rect width="60" height="80" fill="#ebebeb"/><g stroke="#5e5e5e" stroke-width="2"><path d="M14 24h32M14 34h32M14 44h32M14 54h20"/></g></svg>'),
};

// ---------- rendering ----------
const render = (path, context) => Twig.twig({ path, base: process.cwd(), async: false, rethrow: true }).render(context);
const base = { site: kit.site, placeholders, page_level: 3, section_level: 3, card_level: 4 };
const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const usedOn = (name) => templates.filter((t) => t.components.some((c) => c.name === name)).map((t) => t.name);

let uid = 0;
const items = components.map((c) => {
  const spec = kit.components[c.name];
  if (!spec) throw new Error(`No sample content in data/kit-content.json for "${c.name}"`);
  const variants = spec.variants.map((v) => {
    if (v.items) {
      // Card titles sit one level below the nearest heading: h3 under the component name, h4 under a variant label
      const card_level = spec.variants.length > 1 ? 4 : 3;
      const cards = v.items.map((ctx) => `<li>${render(spec.template, { ...base, card_level, ...ctx, uid: ++uid })}</li>`).join('');
      return { label: v.label, html: `<ul class="ds_card-grid  wf_card-list">${cards}</ul>` };
    }
    const ctx = { ...base, ...v.context, uid: ++uid };
    if (ctx.breadcrumbs === true) { ctx.breadcrumbs = kit.breadcrumbs; ctx.breadcrumb_label = `Breadcrumb (${c.name}, ${v.label} example)`; }
    return { label: v.label, flush: !!spec.flush, html: render(spec.template, ctx) };
  });
  return {
    id: slug(c.name), name: c.name, paragraph_type: c.paragraph_type, nested: c.nested_paragraph_types,
    kind: spec.kind || 'Page-level fields', template: spec.template.replace('templates/', ''),
    used_on: usedOn(c.name), fields: c.fields, variants, gap: spec.gap,
  };
});

// Components named on the Template pages tab that this kit doesn't show yet
const shownElsewhere = new Set(['Skip link', 'Site navigation', 'Search bar', 'Back to top', 'Footer', 'Breadcrumbs', 'Cookie banner']);
const inKit = new Set(components.map((c) => c.name));
const notBuilt = new Map();
for (const t of templates) for (const c of t.components) {
  if (inKit.has(c.name) || shownElsewhere.has(c.name)) continue;
  const entry = notBuilt.get(c.name) || { name: c.name, used_on: [], reason: c.in_component_list === 'Not yet' ? 'No field rows in the spreadsheet yet' : 'Fixed by the template: needs a template in this kit' };
  if (!entry.used_on.includes(t.name)) entry.used_on.push(t.name);
  notBuilt.set(c.name, entry);
}

const html = render('templates/kit/kit.twig', {
  ...base, page_level: 1, css, js, icon_sprite: iconSprite,
  page_title: 'Basic component kit', body_class: 'wf_kit',
  meta_search: 'A greyscale component kit for wireframing Drupal websites, built on the Scottish Government Design System. Each component shows its variants and a table of the CMS fields that fill it. A Show field names button labels every element with its field machine name. Also called a pattern library or component library.',
  items, not_built: [...notBuilt.values()],
  breadcrumbs_html: render('templates/global/breadcrumbs.twig', { breadcrumbs: kit.breadcrumbs, breadcrumb_label: 'Breadcrumb (example)' }),
  cookie_html: render('templates/global/cookie-banner.twig', base),
  source_file: 'source/component-mapping.xlsx',
  built_on: new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }),
});

mkdirSync('dist', { recursive: true });
writeFileSync('dist/kit.html', html);
console.log(`dist/kit.html: ${items.length} components, ${notBuilt.size} not built yet, ${(html.length / 1024).toFixed(0)} KB`);
