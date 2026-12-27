/**
 * Checks the pre-rendered pages in dist/ against the data they were built from.
 * Run after `npm run build`:
 *
 *   npm run test:html
 *   npm run test:html -- <dir>     check another build output than dist/
 *
 * What a visitor without JavaScript, a crawler and React's hydration all read
 * is the static HTML. This script makes sure the queries in it are the queries
 * in the data, character for character:
 *
 *   - every page has exactly one root element, marked as pre-rendered and
 *     filled (a technique page names its technique, every page has the footer)
 *   - every query block (<pre><code>) on any page is a known query text and
 *     holds no markup other than <code> and <span>
 *   - a technique page shows exactly the detection queries of its technique
 *   - a scenario page shows the query of each kill-chain step, in order
 *
 * Background: the pre-render step once inserted the page markup with a string
 * replacement, so a query containing `$"` reached the static HTML as
 * `<div id="root"></div>quot;`. The browser then found a second root element,
 * hydration failed (React errors 425, 418, 422) and the page was rendered a
 * second time. This check fails on that output.
 *
 * It does not start a browser. Hydration problems that only show with timing
 * (a lazy chunk arriving late) are not covered here; see the `lazy` rule in
 * eslint.config.js.
 *
 * No external test framework and no new dependency, like
 * scripts/check-mitre-bundle.ts.
 */

import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDataStore } from "@triathic/mke-core";
import type { KqlMapping, MitreTechnique, Scenario } from "@triathic/mke-core";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const DIST = resolve(ROOT, process.argv[2] ?? "dist");

const ROOT_ANY = '<div id="root"';
const ROOT_RENDERED = '<div id="root" data-server-rendered="true">';

const ENTITIES = new Map<string, string>([
  ["amp", "&"],
  ["lt", "<"],
  ["gt", ">"],
  ["quot", '"'],
  ["apos", "'"],
  ["nbsp", "\u00a0"],
]);

/** Decodes the character references React and the HTML serializer emit. Single pass, so `&amp;lt;` stays `&lt;`. */
function decodeEntities(text: string): string {
  let out = "";
  let pos = 0;
  for (;;) {
    const amp = text.indexOf("&", pos);
    if (amp === -1) break;
    const semi = text.indexOf(";", amp);
    out += text.slice(pos, amp);
    if (semi === -1 || semi - amp > 10) {
      out += "&";
      pos = amp + 1;
      continue;
    }
    const name = text.slice(amp + 1, semi);
    let decoded: string | undefined;
    if (name.startsWith("#x") || name.startsWith("#X")) {
      const code = Number.parseInt(name.slice(2), 16);
      if (Number.isFinite(code)) decoded = String.fromCodePoint(code);
    } else if (name.startsWith("#")) {
      const code = Number.parseInt(name.slice(1), 10);
      if (Number.isFinite(code)) decoded = String.fromCodePoint(code);
    } else {
      decoded = ENTITIES.get(name);
    }
    if (decoded === undefined) {
      out += "&";
      pos = amp + 1;
    } else {
      out += decoded;
      pos = semi + 1;
    }
  }
  return out + text.slice(pos);
}

interface Fragment {
  /** Text content: tags removed, character references decoded. */
  text: string;
  /** Lower-case names of the elements in the fragment, opening and closing tags alike. */
  tagNames: Set<string>;
}

function parseFragment(fragment: string): Fragment {
  const tagNames = new Set<string>();
  let out = "";
  let pos = 0;
  for (;;) {
    const open = fragment.indexOf("<", pos);
    if (open === -1) break;
    out += fragment.slice(pos, open);
    const close = fragment.indexOf(">", open);
    if (close === -1) {
      pos = fragment.length;
      break;
    }
    const inside = fragment.slice(open + 1, close);
    const name = (inside.startsWith("/") ? inside.slice(1) : inside).split(/[\s/]/, 1).at(0) ?? "";
    tagNames.add(name.toLowerCase());
    pos = close + 1;
  }
  return { text: decodeEntities(out + fragment.slice(pos)), tagNames };
}

/** The query components render nothing but these inside <pre>. */
const QUERY_BLOCK_TAGS = new Set(["code", "span"]);

interface QueryBlock {
  text: string;
  /** Elements inside the block that the query components never render. */
  foreignTags: string[];
}

/** Every <pre> element that holds a <code> element. Both query components render exactly that. */
function queryBlocks(html: string): QueryBlock[] {
  const blocks: QueryBlock[] = [];
  let pos = 0;
  for (;;) {
    const open = html.indexOf("<pre", pos);
    if (open === -1) break;
    const openEnd = html.indexOf(">", open);
    const close = html.indexOf("</pre>", openEnd);
    if (openEnd === -1 || close === -1) break;
    const inner = html.slice(openEnd + 1, close);
    if (inner.includes("<code")) {
      const { text, tagNames } = parseFragment(inner);
      blocks.push({ text, foreignTags: [...tagNames].filter((name) => !QUERY_BLOCK_TAGS.has(name)).sort() });
    }
    pos = close + "</pre>".length;
  }
  return blocks;
}

function countOccurrences(haystack: string, needle: string): number {
  let count = 0;
  let pos = haystack.indexOf(needle);
  while (pos !== -1) {
    count += 1;
    pos = haystack.indexOf(needle, pos + needle.length);
  }
  return count;
}

function htmlFiles(dir: string): string[] {
  const files: string[] = [];
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) {
      files.push(...htmlFiles(full));
    } else if (name.endsWith(".html")) {
      files.push(full);
    }
  }
  return files.sort();
}

function readJson(path: string): unknown {
  return JSON.parse(readFileSync(path, "utf-8"));
}

function excerpt(text: string): string {
  const flat = text.replace(/\s+/g, " ").trim();
  return flat.length > 120 ? `${flat.slice(0, 120)}…` : flat;
}

function sameList(a: readonly string[], b: readonly string[]): boolean {
  return a.length === b.length && a.every((value, index) => value === b.at(index));
}

if (!existsSync(DIST)) {
  console.error(`ERROR: ${DIST} not found. Run \`npm run build\` first.`);
  process.exit(1);
}

const techniques = readJson(resolve(ROOT, "public/data/mitre_techniques.json")) as MitreTechnique[];
const mappings = readJson(resolve(ROOT, "public/data/kql_mappings.json")) as KqlMapping[];
const store = buildDataStore(techniques, mappings);

const scenarioDir = resolve(ROOT, "src/data/scenarios");
// A scenario file without an id gets no page, the same rule as in scripts/prerender.ts.
const scenarios = readdirSync(scenarioDir)
  .filter((name) => name.endsWith(".json"))
  .sort()
  .map((name) => readJson(join(scenarioDir, name)) as Scenario)
  .filter((scenario) => typeof scenario.id === "string" && scenario.id.length > 0);

const mappingById = new Map(mappings.map((m) => [m.mapping_id, m]));

/** Same rule as StepCard: the mapping the step names, otherwise its draft. */
function stepQuery(step: Scenario["steps"][number]): string {
  return mappingById.get(step.detection.kqlId)?.kql ?? step.detection.kqlDraft.join("\n");
}

const scenarioQueries = new Map(scenarios.map((s) => [s.id, s.steps.map(stepQuery)]));

const knownQueries = new Set<string>(mappings.map((m) => m.kql));
for (const list of scenarioQueries.values()) {
  for (const query of list) knownQueries.add(query);
}

const pages = htmlFiles(DIST);
const errors: string[] = [];
let blocksChecked = 0;
let techniquePagesWithQueries = 0;
let scenarioPages = 0;

for (const file of pages) {
  const page = relative(DIST, file);
  const html = readFileSync(file, "utf-8");

  // Text never contains a literal "<" (it is written as &lt;), so this counts elements only.
  const roots = countOccurrences(html, ROOT_ANY);
  if (roots !== 1) {
    errors.push(`${page}: ${String(roots)} root elements (${ROOT_ANY}…), expected 1`);
  }
  const rootStart = html.indexOf(ROOT_RENDERED);
  if (rootStart === -1) {
    errors.push(`${page}: the root element is not marked as pre-rendered (${ROOT_RENDERED})`);
  }
  // Everything the app rendered: the layout always ends with the footer.
  const rendered = rootStart === -1 ? "" : html.slice(rootStart + ROOT_RENDERED.length);
  if (rootStart !== -1 && !rendered.includes("</footer>")) {
    errors.push(`${page}: the root element holds no rendered page (no footer found)`);
  }

  const blocks = queryBlocks(html);
  for (const block of blocks) {
    blocksChecked += 1;
    if (!knownQueries.has(block.text)) {
      errors.push(`${page}: query block is not a query from the data: "${excerpt(block.text)}"`);
    }
    if (block.foreignTags.length > 0) {
      errors.push(`${page}: query block contains markup that is not part of a query: <${block.foreignTags.join(">, <")}>`);
    }
  }
  const shown = blocks.map((block) => block.text);

  if (page.startsWith("technique/")) {
    const id = page.slice("technique/".length, -".html".length);
    if (rootStart !== -1 && !(rendered.includes('id="detail-panel-title"') && rendered.includes(id))) {
      errors.push(`${page}: the pre-rendered page does not show the detail panel of ${id}`);
    }
    // DetailPanel pre-renders the "Detection" tab; sorted because the panel orders by severity.
    const expected = (store.mappingsByTechnique.get(id) ?? [])
      .filter((m) => m.query_type === "detection")
      .map((m) => m.kql)
      .sort();
    if (expected.length > 0) techniquePagesWithQueries += 1;
    if (!sameList([...shown].sort(), expected)) {
      errors.push(
        `${page}: shows ${String(shown.length)} query block(s), the data has ${String(expected.length)} detection query/queries for ${id}, or their text differs`
      );
    }
  } else if (page.startsWith("scenario/")) {
    const id = page.slice("scenario/".length, -".html".length);
    const expected = scenarioQueries.get(id);
    scenarioPages += 1;
    if (expected === undefined) {
      errors.push(`${page}: no scenario with id "${id}" in src/data/scenarios/`);
    } else if (!sameList(shown, expected)) {
      errors.push(
        `${page}: shows ${String(shown.length)} query block(s), the scenario has ${String(expected.length)} step(s), or their text or order differs`
      );
    }
  }
}

// The checks above pass on an empty dist/. These make sure they looked at something.
const expectedTechniquePages = techniques.length;
const foundTechniquePages = pages.filter((file) => relative(DIST, file).startsWith("technique/")).length;
if (foundTechniquePages !== expectedTechniquePages) {
  errors.push(
    `dist/technique/ has ${String(foundTechniquePages)} page(s), the data has ${String(expectedTechniquePages)} technique(s)`
  );
}
if (scenarioPages !== scenarios.length) {
  errors.push(`dist/scenario/ has ${String(scenarioPages)} page(s), the data has ${String(scenarios.length)} scenario(s)`);
}
if (techniquePagesWithQueries === 0 || blocksChecked === 0) {
  errors.push("no query block found on any page: the pages are not pre-rendered or the markup of the query blocks changed");
}

if (errors.length > 0) {
  console.error(`FAILED: ${String(errors.length)} problem(s) in the pre-rendered pages:`);
  for (const error of errors.slice(0, 50)) console.error(`  - ${error}`);
  if (errors.length > 50) console.error(`  … and ${String(errors.length - 50)} more`);
  process.exit(1);
}

console.log(
  `OK: ${String(pages.length)} pre-rendered page(s), ${String(blocksChecked)} query block(s) match the data ` +
    `(${String(techniquePagesWithQueries)} technique page(s) with detection queries, ${String(scenarioPages)} scenario page(s)).`
);
