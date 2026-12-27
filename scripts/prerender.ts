/**
 * Pre-renders every page to static HTML. Third step of `npm run build`:
 *
 *   vite build                                  client bundle and dist/index.html
 *   vite build --ssr src/entry-server.tsx       the app as a Node module (dist-server/)
 *   tsx scripts/prerender.ts                    this script
 *
 * For each path it asks the server bundle for the markup and the head tags,
 * places both into the built dist/index.html and writes the result as
 * dist/<path>.html ("/" becomes dist/index.html). The browser then hydrates
 * that markup (src/main.tsx).
 *
 * Pages: "/", "/matrix", one per scenario in src/data/scenarios/ and one per
 * technique in public/data/mitre_techniques.json.
 *
 * The markup is inserted with a replacer function on purpose: with a
 * replacement string, a `$&` or `$'` in a query would be read as a pattern.
 */

import { mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

interface RenderedPage {
  appHtml: string;
  headHtml: string;
}

interface ServerEntry {
  render: (path: string) => Promise<RenderedPage>;
}

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const DIST = resolve(ROOT, "dist");
const SERVER_DIST = resolve(ROOT, "dist-server");

const HEAD_OPEN = "<head>";
const ROOT_EMPTY = '<div id="root"></div>';

function readJson(path: string): unknown {
  return JSON.parse(readFileSync(path, "utf-8"));
}

function countOccurrences(haystack: string, needle: string): number {
  return haystack.split(needle).length - 1;
}

function pagePaths(): string[] {
  const scenarioDir = resolve(ROOT, "src/data/scenarios");
  const scenarioIds = readdirSync(scenarioDir)
    .filter((name) => name.endsWith(".json"))
    .sort()
    .map((name) => (readJson(join(scenarioDir, name)) as { id?: unknown }).id)
    .filter((id): id is string => typeof id === "string" && id.length > 0);
  const techniques = readJson(resolve(ROOT, "public/data/mitre_techniques.json")) as Array<{ id: string }>;
  return [
    "/",
    "/matrix",
    ...scenarioIds.map((id) => `/scenario/${id}`),
    ...techniques.map((t) => `/technique/${t.id}`),
  ];
}

const template = readFileSync(join(DIST, "index.html"), "utf-8");
for (const marker of [HEAD_OPEN, ROOT_EMPTY]) {
  const found = countOccurrences(template, marker);
  if (found !== 1) {
    throw new Error(`dist/index.html must contain ${marker} exactly once, found ${String(found)}`);
  }
}

const server = (await import(pathToFileURL(join(SERVER_DIST, "entry-server.js")).href)) as ServerEntry;

const paths = pagePaths();
for (const path of paths) {
  const { appHtml, headHtml } = await server.render(path);
  // The root comes first: the head tags are page data (JSON-LD is not escaped)
  // and must not be searched for the root marker.
  const html = template
    .replace(ROOT_EMPTY, () => `<div id="root" data-server-rendered="true">${appHtml}</div>`)
    .replace(HEAD_OPEN, () => `${HEAD_OPEN}${headHtml}`);
  const file = join(DIST, path === "/" ? "index.html" : `${path.slice(1)}.html`);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, html);
}

// The server bundle is only needed for this step and is not deployed.
rmSync(SERVER_DIST, { recursive: true, force: true });

console.log(`[prerender] ${String(paths.length)} pages written to dist/`);
