# Test bench

Invented log rows for a rule, and the result the rule is expected to return on them.

A case answers three questions about one mapping in `public/data/kql_mappings.json`
without a tenant:

- **Hits**: which attack behaviour does the rule find?
- **False hits**: which ordinary behaviour does it report as well?
- **Gaps**: which attack behaviour does it miss, and why?

Every row is made up. Host names end in `example.com`, addresses come from the
documentation ranges (`192.0.2.0/24`, `198.51.100.0/24`, `203.0.113.0/24`). No case
contains data from a real environment, and none may.

## What a case shows, and what it does not

A case shows what the rule's logic does with rows of the shape the case assumes. It
catches a filter that is too narrow, an exclusion that never applies, a threshold that
a time bin splits, a term that `has` does not match.

A case does not show that real logs have that shape. Column values such as an
`ActionType`, an operation name or a status string are only as right as the case
author's reading of the vendor's schema page; each table in a case links that page.
A case says nothing about query cost or about how often the rule fires in production.
`confidence: production` still means what [CONTRIBUTING.md](../CONTRIBUTING.md) says:
tested in a real environment.

## Status

The cases are checked for form in CI (`npm run test:bench`, workflow `testbench`). The
check does not run KQL: it has no query engine. The expected results in the first
cases were derived by hand from the documented behaviour of the operators, and the
built queries were analysed with Microsoft's Kusto language service (no diagnostics).
They have not yet run on a Kusto engine. Until they have, treat `expect` as a reviewed
claim, not as a test result.

## Run a case by hand

```bash
npm run --silent testbench -- emit KQL-T1505.003-001
```

prints one query: the invented rows bound to the table name with `let`, followed by the
rule's KQL, unchanged apart from dropped blank lines. Paste it into Advanced hunting or
a Log Analytics workspace and run it. The query reads only the rows it carries, so it
needs no data in the workspace. Compare the result with `expect` in the case file.

`npm run testbench -- emit-all <dir>` writes one `.kql` file per case.

## Anatomy of a case

`testbench/cases/<mapping_id>.json`:

| Field | Meaning |
|-------|---------|
| `mapping_id` | The rule under test. The file carries the same name. |
| `kql_sha256` | SHA-256 of the rule's `kql`. If the rule changes, the check fails until the case is reviewed against the new text (`npm run testbench -- hash <mapping_id>` prints the new value). |
| `anchor` | `1h` or `1d`. Time values are offsets from the start of the last complete hour or day, so a time bin in the rule never splits a case by accident. Negative offsets lie before the anchor. |
| `summary` | One sentence: the behaviour the rule is after. |
| `tables` | One entry per table the rule reads: `name`, `schema` (the vendor's schema page), `columns` with their KQL types, and `rows`. |
| `rows[].kind` | `attack` or `benign`: what the invented row stands for. |
| `rows[].outcome` | What the rule does with it. `attack` rows are a `hit` or a `gap`, `benign` rows are `quiet` or a `false hit`. |
| `rows[].note` | One line: why the row is in the case. |
| `rows[].values` | One value per declared column. `datetime` and `timespan` values are written as `"5m"`, `"2h"`, `"-3d"`. |
| `expect.rows` | Number of rows the rule returns. |
| `expect.present` | Partial rows that must be in the result. |
| `expect.absent` | Partial rows that must not be in the result. |
| `gaps` | The gaps and false hits the case demonstrates, in sentences. These are findings about the rule, not defects of the case. |

A case needs at least one `attack` row and one `benign` row, and rows for every table in
the rule's `log_sources`.

## Add a case

1. Read the rule and the schema page of each table it reads.
2. Write rows for the behaviour the rule is after, for look-alikes that are harmless,
   and for variants of the attack that the filters may miss. Seven to ten rows are
   usually enough; aggregating rules need as many as their thresholds.
3. Set `kql_sha256` (`npm run testbench -- hash <mapping_id>`), then run
   `npm run test:bench`.
4. Build the query (`emit`) and, if you have a workspace, run it and compare.

A gap found this way belongs in the rule's `tuning_notes` or in a new rule, not in a
silently widened filter.
