/**
 * Test bench for KQL mappings: invented log rows per rule and the result the
 * rule is expected to return on them. See testbench/README.md.
 *
 *   npm run test:bench                    check every case in testbench/cases/
 *   npm run testbench -- emit <id>        print the runnable query for one case
 *   npm run testbench -- emit-all <dir>   write one .kql file per case
 *   npm run testbench -- hash <id>        print the hash a case must carry
 *
 * A case binds each table the rule reads to a `datatable` of invented rows and
 * appends the rule's KQL unchanged. The script does not run KQL. It checks that
 * every case is well formed and still belongs to the rule text it was written
 * for, and it builds the query that a Kusto engine (or a person in a workspace)
 * runs.
 *
 * No external test framework and no new dependency: node:assert, like
 * scripts/check-mitre-bundle.ts.
 */

import { createHash } from "node:crypto";
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const COLUMN_TYPES = ["string", "datetime", "timespan", "long", "int", "real", "bool", "dynamic"] as const;
type ColumnType = (typeof COLUMN_TYPES)[number];

const ROW_KINDS = ["attack", "benign"] as const;
type RowKind = (typeof ROW_KINDS)[number];

/** What the rule does with a row: an attack row is a hit or a gap, a benign row is quiet or a false hit. */
const OUTCOMES: Record<RowKind, readonly string[]> = {
  attack: ["hit", "gap"],
  benign: ["quiet", "false hit"],
};

/** Timestamps are offsets from the start of the last complete hour or day, so a time bin never splits a case. */
const ANCHORS = ["1h", "1d"] as const;
type Anchor = (typeof ANCHORS)[number];

const IDENTIFIER = /^[A-Za-z_][A-Za-z0-9_]*$/;
const TIMESPAN = /^-?\d+[dhms]$/;
const SHA256 = /^[0-9a-f]{64}$/;

interface KqlMapping {
  mapping_id: string;
  log_sources: string[];
  kql: string;
}

type Scalar = string | number | boolean | null;

interface CaseRow {
  note: string;
  kind: RowKind;
  outcome: string;
  values: Record<string, unknown>;
}

interface CaseTable {
  name: string;
  schema: string;
  columns: Record<string, ColumnType>;
  rows: CaseRow[];
}

interface Expectation {
  rows: number;
  present: Record<string, Scalar>[];
  absent: Record<string, Scalar>[];
}

interface BenchCase {
  mapping_id: string;
  kql_sha256: string;
  anchor: Anchor;
  summary: string;
  tables: CaseTable[];
  expect: Expectation;
  gaps: string[];
}

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, "..");
const casesDir = resolve(root, "testbench/cases");
const mappingsPath = resolve(root, "public/data/kql_mappings.json");

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isScalar(value: unknown): value is Scalar {
  return value === null || ["string", "number", "boolean"].includes(typeof value);
}

function sha256(text: string): string {
  return createHash("sha256").update(text, "utf8").digest("hex");
}

function loadMappings(): Map<string, KqlMapping> {
  const parsed = JSON.parse(readFileSync(mappingsPath, "utf8")) as unknown;
  const list = Array.isArray(parsed) ? (parsed as KqlMapping[]) : [];
  return new Map(list.map((mapping) => [mapping.mapping_id, mapping]));
}

function caseFiles(): string[] {
  return readdirSync(casesDir)
    .filter((name) => name.endsWith(".json"))
    .sort();
}

/** Returns the problems of one cell; an empty list means the value fits the column type. */
function cellProblems(type: ColumnType, value: unknown): string[] {
  if (value === null) return [];
  switch (type) {
    case "string":
      if (typeof value !== "string") return ["is not a string"];
      // Control characters would need escapes that differ between JSON and KQL.
      for (let index = 0; index < value.length; index += 1) {
        if (value.charCodeAt(index) < 0x20) return ["contains a control character"];
      }
      return [];
    case "datetime":
    case "timespan":
      return typeof value === "string" && TIMESPAN.test(value)
        ? []
        : ['is not a timespan such as "5m", "2h" or "-3d"'];
    case "long":
    case "int":
      return typeof value === "number" && Number.isInteger(value) ? [] : ["is not a whole number"];
    case "real":
      return typeof value === "number" && Number.isFinite(value) ? [] : ["is not a number"];
    case "bool":
      return typeof value === "boolean" ? [] : ["is not true or false"];
    case "dynamic":
      return [];
  }
}

function checkPartialRows(label: string, value: unknown, problems: string[]): void {
  if (!Array.isArray(value)) {
    problems.push(`expect.${label} is not a list`);
    return;
  }
  value.forEach((entry, index) => {
    if (!isRecord(entry) || Object.keys(entry).length === 0) {
      problems.push(`expect.${label}[${String(index)}] is not an object with at least one column`);
      return;
    }
    for (const [column, cell] of Object.entries(entry)) {
      if (!IDENTIFIER.test(column)) problems.push(`expect.${label}[${String(index)}]: "${column}" is not a column name`);
      if (!isScalar(cell)) problems.push(`expect.${label}[${String(index)}].${column} is not a plain value`);
    }
  });
}

/** Validates the shape of a case file. Returns the problems found; an empty list means `raw` is a BenchCase. */
function shapeProblems(raw: unknown): string[] {
  const problems: string[] = [];
  if (!isRecord(raw)) return ["the file is not a JSON object"];

  if (typeof raw.mapping_id !== "string") problems.push("mapping_id is missing");
  if (typeof raw.kql_sha256 !== "string" || !SHA256.test(raw.kql_sha256)) {
    problems.push("kql_sha256 is not a SHA-256 hex digest");
  }
  if (typeof raw.anchor !== "string" || !(ANCHORS as readonly string[]).includes(raw.anchor)) {
    problems.push(`anchor must be one of ${ANCHORS.join(", ")}`);
  }
  if (typeof raw.summary !== "string" || raw.summary.trim() === "") problems.push("summary is missing");
  if (!Array.isArray(raw.gaps) || raw.gaps.some((gap) => typeof gap !== "string" || gap.trim() === "")) {
    problems.push("gaps must be a list of sentences (it may be empty)");
  }

  if (!Array.isArray(raw.tables) || raw.tables.length === 0) {
    problems.push("tables is empty");
  } else {
    const kinds = new Set<string>();
    for (const table of raw.tables as unknown[]) {
      if (!isRecord(table) || typeof table.name !== "string" || !IDENTIFIER.test(table.name)) {
        problems.push("a table has no valid name");
        continue;
      }
      const where = `table ${table.name}`;
      if (typeof table.schema !== "string" || !table.schema.startsWith("https://")) {
        problems.push(`${where}: schema must be the https URL of the vendor's schema page`);
      }
      if (!isRecord(table.columns) || Object.keys(table.columns).length === 0) {
        problems.push(`${where}: columns is empty`);
        continue;
      }
      const columns = new Map<string, ColumnType>();
      for (const [column, type] of Object.entries(table.columns)) {
        if (!IDENTIFIER.test(column)) problems.push(`${where}: "${column}" is not a column name`);
        if (typeof type !== "string" || !(COLUMN_TYPES as readonly string[]).includes(type)) {
          problems.push(`${where}.${column}: type must be one of ${COLUMN_TYPES.join(", ")}`);
        } else {
          columns.set(column, type as ColumnType);
        }
      }
      if (!Array.isArray(table.rows) || table.rows.length === 0) {
        problems.push(`${where}: rows is empty`);
        continue;
      }
      (table.rows as unknown[]).forEach((row, index) => {
        const at = `${where}, row ${String(index + 1)}`;
        if (!isRecord(row)) {
          problems.push(`${at} is not an object`);
          return;
        }
        if (typeof row.note !== "string" || row.note.trim() === "" || /[\r\n]/.test(row.note)) {
          problems.push(`${at}: note must be one line of text`);
        }
        const kind = typeof row.kind === "string" ? row.kind : "";
        if (!(ROW_KINDS as readonly string[]).includes(kind)) {
          problems.push(`${at}: kind must be one of ${ROW_KINDS.join(", ")}`);
        } else {
          kinds.add(kind);
          const allowed = OUTCOMES[kind as RowKind];
          if (typeof row.outcome !== "string" || !allowed.includes(row.outcome)) {
            problems.push(`${at}: outcome of a row of kind ${kind} must be one of ${allowed.join(", ")}`);
          }
        }
        if (!isRecord(row.values)) {
          problems.push(`${at}: values is missing`);
          return;
        }
        const values = new Map(Object.entries(row.values));
        for (const column of values.keys()) {
          if (!columns.has(column)) problems.push(`${at}: "${column}" is not a declared column`);
        }
        for (const [column, type] of columns) {
          if (!values.has(column)) {
            problems.push(`${at}: column ${column} has no value`);
            continue;
          }
          for (const problem of cellProblems(type, values.get(column))) {
            problems.push(`${at}, ${column}: ${problem}`);
          }
        }
      });
    }
    for (const kind of ROW_KINDS) {
      if (!kinds.has(kind)) problems.push(`the case has no row of kind ${kind}`);
    }
  }

  if (!isRecord(raw.expect)) {
    problems.push("expect is missing");
  } else {
    if (typeof raw.expect.rows !== "number" || !Number.isInteger(raw.expect.rows) || raw.expect.rows < 0) {
      problems.push("expect.rows is not a count");
    }
    checkPartialRows("present", raw.expect.present, problems);
    checkPartialRows("absent", raw.expect.absent, problems);
  }
  return problems;
}

function loadCase(file: string): { benchCase: BenchCase | null; problems: string[] } {
  let raw: unknown;
  try {
    raw = JSON.parse(readFileSync(resolve(casesDir, file), "utf8")) as unknown;
  } catch (error) {
    return { benchCase: null, problems: [`not valid JSON: ${error instanceof Error ? error.message : String(error)}`] };
  }
  const problems = shapeProblems(raw);
  return problems.length > 0 ? { benchCase: null, problems } : { benchCase: raw as BenchCase, problems };
}

/** Problems that need the rule next to the case: the pairing, the rule text and the tables it reads. */
function pairingProblems(file: string, benchCase: BenchCase, mappings: Map<string, KqlMapping>): string[] {
  const problems: string[] = [];
  if (file !== `${benchCase.mapping_id}.json`) problems.push(`file name must be ${benchCase.mapping_id}.json`);
  const mapping = mappings.get(benchCase.mapping_id);
  if (mapping === undefined) return [...problems, `no mapping ${benchCase.mapping_id} in public/data/kql_mappings.json`];

  const current = sha256(mapping.kql);
  if (current !== benchCase.kql_sha256) {
    problems.push(
      `the KQL of ${benchCase.mapping_id} changed since this case was written. ` +
        `Review rows and expectation against the new text, then set kql_sha256 to ${current}`,
    );
  }
  const names = benchCase.tables.map((table) => table.name);
  for (const source of mapping.log_sources) {
    if (!names.includes(source)) problems.push(`the rule reads ${source}, the case has no rows for it`);
  }
  for (const name of new Set(names)) {
    if (names.filter((other) => other === name).length > 1) problems.push(`table ${name} is listed twice`);
  }
  return problems;
}

function literal(type: ColumnType, value: unknown): string {
  if (value === null) return type === "string" ? '""' : `${type}(null)`;
  switch (type) {
    case "string":
      return JSON.stringify(value);
    case "datetime":
    case "timespan":
      return `timespan(${typeof value === "string" ? value : "0s"})`;
    case "dynamic":
      return `dynamic(${JSON.stringify(value)})`;
    default:
      return typeof value === "number" || typeof value === "boolean" ? String(value) : `${type}(null)`;
  }
}

/** Builds the runnable query: the invented rows bound to the table names, then the rule's KQL unchanged. */
function compose(benchCase: BenchCase, mapping: KqlMapping): string {
  const lines: string[] = [
    `// Test bench case for ${benchCase.mapping_id}. Invented rows, generated by scripts/testbench.ts.`,
    `// Expected result: ${String(benchCase.expect.rows)} row(s). See testbench/cases/${benchCase.mapping_id}.json.`,
    `let __anchor = bin(now(), ${benchCase.anchor}) - ${benchCase.anchor};`,
  ];
  for (const table of benchCase.tables) {
    const columns = Object.entries(table.columns);
    const times = columns.filter(([, type]) => type === "datetime").map(([column]) => column);
    const declared = columns.map(([column, type]) =>
      type === "datetime" ? `${column}__offset:timespan` : `${column}:${type}`,
    );
    lines.push(`let ${table.name} = datatable(${declared.join(", ")})`, "[");
    table.rows.forEach((row, index) => {
      const values = new Map(Object.entries(row.values));
      const cells = columns.map(([column, type]) => literal(type, values.get(column)));
      const last = index === table.rows.length - 1;
      lines.push(`    // ${row.kind}, ${row.outcome}: ${row.note}`, `    ${cells.join(", ")}${last ? "" : ","}`);
    });
    lines.push("]");
    for (const column of times) lines.push(`| extend ${column} = __anchor + ${column}__offset`);
    if (times.length > 0) lines.push(`| project-away ${times.map((column) => `${column}__offset`).join(", ")}`);
    lines[lines.length - 1] += ";";
  }
  // Query editors treat a blank line as the end of a query, so the rule's blank lines are dropped.
  const rule = mapping.kql.split(/\r?\n/).filter((line) => line.trim() !== "");
  return [...lines, ...rule].join("\n") + "\n";
}

function composeById(id: string, mappings: Map<string, KqlMapping>): string {
  const { benchCase, problems } = loadCase(`${id}.json`);
  const mapping = mappings.get(id);
  if (benchCase === null || mapping === undefined) {
    throw new Error(`cannot build ${id}: ${problems.join("; ") || "no such mapping"}`);
  }
  return compose(benchCase, mapping);
}

function check(mappings: Map<string, KqlMapping>): number {
  const files = caseFiles();
  let failed = 0;
  for (const file of files) {
    const { benchCase, problems } = loadCase(file);
    const all = benchCase === null ? problems : pairingProblems(file, benchCase, mappings);
    if (all.length === 0) continue;
    failed += 1;
    console.error(`FAIL testbench/cases/${file}`);
    for (const problem of all) console.error(`  - ${problem}`);
  }
  if (files.length === 0) {
    console.error("FAIL no case found in testbench/cases/");
    return 1;
  }
  if (failed === 0) console.log(`OK: ${String(files.length)} test bench case(s).`);
  return failed === 0 ? 0 : 1;
}

function main(argv: string[]): number {
  const command = argv.at(0) ?? "check";
  const argument = argv.at(1);
  const mappings = loadMappings();
  if (command === "check") return check(mappings);
  if (command === "emit" && argument !== undefined) {
    process.stdout.write(composeById(argument, mappings));
    return 0;
  }
  if (command === "emit-all" && argument !== undefined) {
    const target = resolve(process.cwd(), argument);
    mkdirSync(target, { recursive: true });
    for (const file of caseFiles()) {
      const id = file.replace(/\.json$/, "");
      writeFileSync(resolve(target, `${id}.kql`), composeById(id, mappings));
    }
    return 0;
  }
  if (command === "hash" && argument !== undefined) {
    const mapping = mappings.get(argument);
    if (mapping === undefined) throw new Error(`no mapping ${argument}`);
    console.log(sha256(mapping.kql));
    return 0;
  }
  console.error("usage: testbench.ts [check | emit <mapping_id> | emit-all <dir> | hash <mapping_id>]");
  return 2;
}

try {
  process.exitCode = main(process.argv.slice(2));
} catch (error) {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
}
