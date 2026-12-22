// Reads source/component-mapping.xlsx and writes data/components.json and data/templates.json.
// Run after every change to the spreadsheet: npm run export
import XLSX from 'xlsx';
import { readFileSync, writeFileSync } from 'node:fs';

const wb = XLSX.read(readFileSync('source/component-mapping.xlsx'));
// rows(sheet) -> array of rows, each an array of trimmed strings or null (1-based columns, like the spreadsheet)
const rows = (name) => {
  const ws = wb.Sheets[name];
  if (!ws) throw new Error(`Sheet not found: ${name}`);
  return XLSX.utils.sheet_to_json(ws, { header: 1, blankrows: true, defval: null })
    .map((r) => [null, ...r.map((v) => (v == null || String(v).trim() === '' ? null : String(v).trim()))]);
};

// ---- Content components ----
const cc = rows('Content components');
const header = cc[3];
const col = (name) => header.indexOf(name);
const C = { component: col('Component'), label: col('Field label'), name: col('Suggested name'), para: col('Paragraph type'), type: col('Field type'), use: col('Use'), notes: col('Notes') };
for (const [k, v] of Object.entries(C)) if (v < 1) throw new Error(`Column not found on Content components: ${k}`);

const components = [];
const shared = [];
let current = null;
cc.forEach((row, i) => {
  if (i < 4) return;
  const get = (k) => row[C[k]] ?? null;
  const comp = get('component');
  const field = { label: get('label'), machine_name: get('name'), paragraph_type: get('para'), type: get('type'), use: get('use'), notes: get('notes') };
  if (!field.label) return;
  if (comp === 'Shared settings') { shared.push(field); return; }
  if (comp) { current = { name: comp, paragraph_type: field.paragraph_type, fields: [] }; components.push(current); }
  if (!current) return;
  current.fields.push(field);
});
for (const c of components) {
  const types = [...new Set(c.fields.map((f) => f.paragraph_type).filter(Boolean))];
  c.paragraph_type = types[0] || null;            // null = page-level (node) fields or global setting
  c.nested_paragraph_types = types.slice(1);
}

// ---- Template pages ----
const tp = rows('Template pages');
const th = tp[3];
const T = { name: th.indexOf('Name'), desc: th.indexOf('Description'), comp: th.indexOf('Component'), role: th.indexOf('Role'), variants: th.indexOf('Variants and states'), inlist: th.indexOf('In content component list'), notes: th.indexOf('Notes') };
for (const [k, v] of Object.entries(T)) if (v < 1) throw new Error(`Column not found on Template pages: ${k}`);
const templates = [];
let tcur = null;
tp.forEach((row, i) => {
  if (i < 4) return;
  const get = (k) => row[T[k]] ?? null;
  if (get('name')) { tcur = { name: get('name'), description: get('desc'), components: [] }; templates.push(tcur); }
  if (!tcur || !get('comp')) return;
  tcur.components.push({ name: get('comp'), role: get('role'), variants: get('variants'), in_component_list: get('inlist'), notes: get('notes') });
});

writeFileSync('data/components.json', JSON.stringify({ shared_settings: shared, components }, null, 2));
writeFileSync('data/templates.json', JSON.stringify({ templates }, null, 2));
console.log(`components: ${components.length} (${components.map((c) => c.name).join(', ')})`);
console.log(`templates: ${templates.map((t) => `${t.name} (${t.components.length})`).join(', ')}`);
