# Union wireframe kit

Greyscale, accessible HTML wireframes built from Union's Drupal component mapping and the Scottish Government Design System (SGDS). The goal is a prototype real users (including disabled people using their own assistive tech) can test, whose components and field names match what Union's Drupal developers build.

## Source of truth

- `source/component-mapping.xlsx` is the only place component and field names are decided. Never invent a field or rename one here: change the spreadsheet, then run `npm run export`.
- `data/components.json` and `data/templates.json` are generated from it. Don't edit them by hand.
- `data/kit-content.json` holds sample content and says which Twig file renders each component.
- `dist/` is build output. Never edit it.

## Commands

- `npm install` (once)
- `npm run kit`: export the spreadsheet, then build `dist/kit.html`
- `npm run build`: build only
- `npm run check`: axe-core WCAG 2.2 A/AA scan at 1280px and 375px, plus full-page screenshots in `dist/screenshots/`. Needs Google Chrome. Must report 0 failed rules before anything is shared.

## Naming (agreed with the Lead Developer; matches the template site)

- Paragraph types: `para_<name>` (e.g. `para_t`, `para_i_t`, `para_v_t`, `para_accordion`).
- Paragraph fields: `field_para_<name>`. Fields on the page (node) itself: `field_<name>`, plus Drupal built-ins `title`, `created`, `changed`.
- Nested items: paragraph type `para_<parent>_item`, held in `field_para_<parent>_items`.
- Global settings: `udcustom_<name>` (the udcustom settings form). No Views, no block types.
- Twig file names follow Drupal: `templates/paragraphs/paragraph--para-<name>.html.twig`; teasers `templates/teasers/node--<type>--teaser.html.twig`.

## How templates are written

- Twig variables are the field machine names from the spreadsheet (`{{ field_para_heading }}`). Formatted text fields are output with `|raw`.
- Every element filled from a field carries `data-field="<machine name>"`; each paragraph's root carries `data-paragraph="<paragraph type>"`. The kit's "Show field names" button relies on this. Don't remove them.
- Never hard-code heading levels in components. Use `page_level` (default 1), `section_level` (default 2) and `card_level` (default 3). Add `ds_h1`/`ds_h2` so headings keep their look when nested in the kit.
- Markup and classes come from SGDS (`ds_` prefix). Wireframe-only helpers use the `wf_` prefix and must never be something Drupal needs.
- Greyscale only. The yellow focus style is the one deliberate colour: keep it.
- Images are placeholders (`placeholders.image`). Alt text comes from `field_media_alt`; decorative images (card images next to a linked title, file thumbnails) get `alt=""`.

## Accessibility (WCAG 2.2 AA is the minimum, not a nice-to-have)

- One `<h1>` per page, from the page header or the Hero. Heading levels never skip.
- Links go somewhere; buttons do something. A "See all" link needs visually hidden text saying what it's all of.
- Videos need captions and a transcript link that states format and size.
- Nothing may rely on colour alone. Focus must stay visible and must not be hidden by sticky elements.
- Run `npm run check` after every change.

## Content

- Plain-language placeholder text ("Section heading", "Page summary. One or two short sentences."). No lorem ipsum.
- Never use real content, logos, photos or names from a client site, especially not from another client's project.

## Adding a component

1. Add its field rows to the spreadsheet (Content components tab) and run `npm run export`.
2. Create its Twig template, following the rules above.
3. Add sample content and the template path to `data/kit-content.json` (the build stops with an error if a component in the spreadsheet has none).
4. `npm run build`, then `npm run check`.

## Swapping in the developers' templates (Union `ud` theme)

The templates here are built from SGDS markup until Union's `ud` theme is available. When it is:
- Replace each template with the matching one from the theme, keeping the same file name, the `data-field`/`data-paragraph` attributes and the heading-level variables.
- Drupal templates read render arrays (`content.field_para_heading`, `paragraph.field_x.value`). Map them to the plain variables used here in the template, rather than changing the data files.
- Start each replaced file with a comment: `{# From ud theme: <path in the theme> #}`.
- Ask the Lead Developer to add the Senior Developer's Drupal CLAUDE.md as `docs/drupal-CLAUDE.md`, and follow it where it covers naming or structure.

## Next step (not built yet)

Pages: a `data/pages.json` page spec (page, parent, template, components in order, content) and page templates for Homepage, Basic, Article hub, Article and Document, building every page into `dist/pages/` with real navigation and breadcrumbs from the IA.
