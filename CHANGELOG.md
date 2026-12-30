# Changelog

All notable changes to this project are documented here. Format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project
uses [Conventional Commits](https://www.conventionalcommits.org/) so the
sections below mirror the commit history.

## [Unreleased]

### Added

- **`npm run test:html`** (`scripts/check-static-html.ts`, workflow `static-html`): after a build, checks every pre-rendered page against the data. Each page has exactly one root element, marked as pre-rendered and filled; every query block is character for character a query from the data and holds no other markup; a technique page shows exactly the detection queries of its technique; a scenario page shows the query of each step in order. Fails on the corrupted pages described under Fixed. No browser and no new dependency.
- ESLint rejects `lazy` imported from `react` in `src/`, with the reason: every route is pre-rendered, and a lazily loaded component loses its pre-rendered markup when the chunk arrives late.
- **Test bench for KQL mappings** (`testbench/`, `scripts/testbench.ts`): a case per rule with invented log rows and the result the rule is expected to return, so hits, false hits and gaps of a rule can be read without a tenant. `npm run test:bench` checks every case for form and fails when a rule's `kql` changed since its case was written; `npm run testbench -- emit <mapping_id>` prints a self-contained query that runs in Advanced hunting or a Log Analytics workspace without data. The check does not run KQL. First cases: `KQL-T1505.003-001`, `KQL-T1190-003`, `KQL-T1078.004-002`; each lists the gaps it demonstrates. New workflow `testbench` runs the check on pull requests and on `main`.
- **Four KQL mappings for behaviour no existing rule covers** in `public/data/kql_mappings.json` (mirrored to `data/kql_mappings.json`). None is promoted to `production`; each carries a tuning note stating that it was reviewed statically against the Microsoft Learn schema, parsed against that schema with the Kusto language library and not run against a tenant.
  - `KQL-T1505.003-003` (T1505.003 Web Shell): a web server or database process writing three or more script files within ten minutes, or a database service writing one. `DeviceFileEvents`, detection, `experimental`. Sets in before `KQL-T1505.003-001`, which sees the process a web shell starts.
  - `KQL-T1552.001-002` (T1552.001 Credentials In Files): command lines on one device naming three or more kinds of secret files within ten minutes. `DeviceProcessEvents`, hunting, `experimental`.
  - `KQL-T1078.004-004` (T1078.004 Cloud Accounts): one source address attempting sign-ins for three or more service principals within an hour, with a success and a failure. `EntraIdSpnSignInEvents` (advanced hunting, Entra ID P2), hunting, `experimental`. First rule on service principal sign-ins.
  - `KQL-T1098.001-001` (T1098.001 Additional Cloud Credentials): an identity adding a secret or certificate to an application or service principal and assigning a role or permission within the same hour. `AuditLogs`, detection, `experimental`. Joins the two steps `KQL-T1098-001` and `KQL-T1098-002` show separately.
- **Further KQL mappings for techniques that had none** in `public/data/kql_mappings.json` (mirrored to `data/kql_mappings.json`). None is promoted to `production`; each carries a tuning note stating that it was reviewed statically against the Microsoft Learn schema, parsed against that schema with the Kusto language library and not run against a tenant.
  - `KQL-T1087.002-001` (T1087.002 Domain Account): a device and account enumerating all domain users, or querying 50 or more users and groups within an hour, with nothing of the kind in the preceding 14 days. `IdentityQueryEvents`, detection, `experimental`.
  - `KQL-T1036.001-002` (T1036.001 Invalid Code Signature): processes started from a file whose signature Windows does not trust, rarest file first. `DeviceFileCertificateInfo` and `DeviceProcessEvents`, hunting, `experimental`.
  - `KQL-T1048.003-001` (T1048.003 Exfiltration Over Unencrypted Non-C2 Protocol): a device and process connecting to a public address on the FTP port for the first time in 14 days. `DeviceNetworkEvents`, detection, `experimental`.
  - `KQL-T1572-002` (T1572 Protocol Tunneling): SSH or Plink with port forwarding, Chisel with a reverse channel, ngrok or cloudflared started from the command line. `DeviceProcessEvents`, hunting, `experimental`.
  - `KQL-T1552.004-001` (T1552.004 Private Keys): a certificate exported as PFX by command, or a new `.pfx` or `.p12` file written by the web server worker process, a shell or `certutil`. `DeviceProcessEvents` and `DeviceFileEvents`, detection, `experimental`.
  - `KQL-T1129-002` (T1129 Shared Modules): a DLL created in a user-writable directory and loaded within 15 minutes by a process that lives elsewhere, on at most two devices. `DeviceImageLoadEvents` and `DeviceFileEvents`, hunting, `experimental`.
  - `KQL-T1012-002` (T1012 Query Registry): five or more distinct registry queries through `reg.exe` or PowerShell within ten minutes by a device, account and calling process with none in the preceding 14 days. `DeviceProcessEvents`, hunting, `experimental`.
  - `KQL-T1574.001-001` (T1574.001 DLL, also listed under T1574 Hijack Execution Flow): a program with a trusted signature in a user-writable directory loading a DLL without a trusted signature from that same directory, on at most two devices. `DeviceImageLoadEvents` and `DeviceFileCertificateInfo`, detection, `experimental`.
- **Five more KQL mappings for techniques that had none** in `public/data/kql_mappings.json` (mirrored to `data/kql_mappings.json`). None is promoted to `production`; each carries a tuning note stating that it was reviewed statically against the Microsoft Learn schema and operator reference and not run against a tenant.
  - `KQL-T1567.002-001` (T1567.002 Exfiltration to Cloud Storage): first connection of a device and non-browser process to a file storage or transfer service in 14 days. `DeviceNetworkEvents`, detection, `experimental`.
  - `KQL-T1074-001` (T1074 Data Staged): a process creating 100 or more documents within ten minutes in ProgramData, Users\Public, PerfLogs, Windows\Temp and similar directories. `DeviceFileEvents`, detection, `experimental`.
  - `KQL-T1036.005-001` (T1036.005 Match Legitimate Resource Name or Location): a process with a Windows system process name that does not start from System32, SysWOW64 or WinSxS. `DeviceProcessEvents`, detection, `testing`.
  - `KQL-T1570-001` (T1570 Lateral Tool Transfer): the same executable or script arriving over SMB from one source on three or more devices within a day. `DeviceFileEvents`, detection, `experimental`.
  - `KQL-T1087.004-001` (T1087.004 Cloud Account): an identity reading 100 or more directory entries over Microsoft Graph within ten minutes without having done so in the preceding 14 days. `MicrosoftGraphActivityLogs`, detection, `experimental`.
- **Five KQL mappings for techniques that had none** in `public/data/kql_mappings.json` (mirrored to `data/kql_mappings.json`). None is promoted to `production`; each carries a tuning note stating that it was reviewed statically against the Microsoft Learn schema and operator reference and not run against a tenant.
  - `KQL-T1046-001` (T1046 Network Service Discovery): a process that reaches many internal hosts or ports within ten minutes while most attempts fail. `DeviceNetworkEvents`, detection, `experimental`.
  - `KQL-T1070-001` (T1070 Indicator Removal): USN journal deleted with `fsutil` or Prefetch files deleted from a shell. `DeviceProcessEvents`, detection, `testing`.
  - `KQL-T1021.004-002` (T1021.004 SSH): successful internal SSH from a device and account with no SSH in the preceding 14 days. `DeviceNetworkEvents`, hunting, `experimental`.
  - `KQL-T1560.001-001` (T1560.001 Archive via Utility): 7-Zip or WinRAR creating an archive with a password or in volumes. `DeviceProcessEvents`, detection, `testing`.
  - `KQL-T1651-001` (T1651 Cloud Administration Command): Azure VM Run Command started by a caller with none in the preceding 30 days. `AzureActivity`, detection, `experimental`.
- **Scenario `clickfix-potemkin`** (`src/data/scenarios/scenario-clickfix-potemkin.json`): new static-reviewed scenario at `/scenario/clickfix-potemkin` — "ClickFix → Potemkin Loader → Hands-on-Keyboard" (Huntress, May 2026; corroborated by CyberSecurityNews). 11 kill-chain steps across 13 ATT&CK v19 techniques, a hero correlation block ("detection isn't a query, it's a chain") and five thesis blind spots (unmonitored patient-zero endpoint, blockchain/EtherHiding C2, reflective in-memory loading, renamed cloudflared, in-memory AMSI patch). ATT&CK v19 remap applied: the Defender-teardown step uses `T1685` (Disable or Modify Tools, tactic Defense Impairment) — the legacy `T1562.001` no longer exists in the pinned v19.1 bundle; the Mshta/Msiexec/Reflective-Code-Loading steps resolve to the `Stealth` tactic.
- **Four KQL detections** in `public/data/kql_mappings.json` (mirrored to `data/kql_mappings.json`) backing the scenario's hero steps, so their `detection.kqlId` resolves to real `mapping_id`s instead of falling back to `kqlDraft`: `KQL-T1204.004-001` (ClickFix chain correlation: proxy exec + AppData persistence + Defender tamper, joined on one DeviceId within 30m), `KQL-T1218.005-002` (pcalua proxying mshta/msiexec), `KQL-T1547.001-003` (Run-key → AppData/ProgramData executable, hunting), `KQL-T1685-003` (Defender teardown: Set-MpPreference / exclusions / service stop). All `confidence: experimental` (static-reviewed, untested), tagged with `stealth`/`defense-impairment` (never the CI-blocked `defense-evasion`); mapping count 90 → 94, `check-mitre-bundle` green.
- **`@triathic/mke-core` 0.1.0** (`packages/mke-core`): the framework-agnostic core extracted into a publishable workspace package — ATT&CK v19 types and tactic surface (`MitreTechnique`, `MitreTactic`, `TACTIC_ORDER`, `PLATFORMS`, …), `KqlMapping` schema types, scenario-layer types (`Scenario`, `KillChainStep`, `MaturityLevel`, …, moved from `src/types/scenario.ts`), pure data transforms (`buildDataStore`, `loadDataStore`) and the contribution-URL helper (all moved from `src/core/`). New in the package (previously nowhere in the repo): technique-ID format validation (`TECHNIQUE_ID_PATTERN`, `isTechniqueId`) and a dependency-free `validateKqlMapping` schema validator. Built with plain `tsc` (ESM + `.d.ts` into `dist/`, `strict` + `noUncheckedIndexedAccess`); published to GitHub Packages (`publishConfig.registry`). Data/content JSONs and their maintenance scripts intentionally stay app-side.
- `.github/workflows/publish.yml` — publishes `@triathic/mke-core` to GitHub Packages on `mke-core-v*` tag pushes (e.g. the `mke-core-v0.1.0` release). The package-scoped tag namespace deliberately avoids the app's existing `v*` release tags (`v0.2.0`), so app releases never re-trigger a publish. Auth via the workflow's own `GITHUB_TOKEN` (`packages: write`); `npm ci` + workspace build + `npm publish --workspace packages/mke-core`.
- Root `package.json` now declares the repo's existing `license: MIT` explicitly (the field was missing); `packages/mke-core` is MIT too and ships a copy of the root `LICENSE` so npm includes it in the tarball. (The build brief proposed Apache-2.0, but the repo has been MIT since day one — owner decided to keep everything MIT.)

- **Scenario layer v1**: new landing route `/` shows a Scenario Library, with detail pages at `/scenario/:scenarioId` rendering kill chain + correlation + blind spots. Scenarios are static JSON in `src/data/scenarios/*.json`, auto-discovered via `import.meta.glob`, so adding a JSON file requires zero code changes. First scenario shipped: `scenario-trigona-3h.json` (DFIR Report — Trigona ransomware in 3 hours, 6 kill-chain steps, 17 ATT&CK techniques). New components in `src/components/scenario/`: `MaturityBadge` (4-segment honest-maturity indicator: theorized / static-reviewed / lab-tested / field-observed), `ScenarioCard`, `StepCard` (timeline rail, tactic chip, KQL detection block with FP/FN notes), `CorrelationBlock` (accent-bordered hero section: linking entity, time window, sequence flow, narrative, architect note). Detection KQL rendering looks up `detection.kqlId` against the existing `mappingsByTechnique` store and falls back to `detection.kqlDraft` joined with newlines.
- Canonical design tokens in `src/index.css` (`--bg`, `--text`, `--accent`, `--m-theorized/static/lab/field`, etc.) exposed as Tailwind utilities under the `scn-*` namespace via `tailwind.config.js`. Archivo registered as `font-display` (Google Fonts link in `index.html`) for scenario headings; existing matrix UI keeps DM Sans.
- Secondary navigation in `Header`: Scenarios / Matrix / KQL Library (the last links to `/matrix?hasKql=true`). Matrix stats line is now gated to matrix routes only via `useMatch`.
- New route `/matrix` (matrix landing page) alongside the existing `/technique/:id` (preserved unchanged so all 691 static SEO pages still generate). `MatrixPage` reads `?q=` and `?hasKql=true` URL params on mount and applies them to the filter state.
- `docs/reviews/ai-first-audit-2026-05-25.md` — AI-first architecture audit (AI discoverability, machine-API surface, AI-augmented UX; snapshot of `main` @ `af0b3e1`). Findings feed the AI-first roadmap; no code changes in this drop.
- Drag-to-scroll on the matrix via a new `useDragScroll` hook (`src/hooks/useDragScroll.ts`). Press-and-drag with the left mouse button anywhere in the matrix area scrolls horizontally; movement under a 5 px threshold is treated as a click so `TechniqueCell` clicks still open the detail panel. Clicks on interactive descendants (buttons, links, inputs) never start a drag. The cursor switches from `grab` to `grabbing` while dragging.

### Fixed

- `drift-check.yml` could not report anything new and could not fail. Every finding was only written to a log, so the check was green on every pull request whatever it found, and `scripts/check-mitre-bundle.ts` was not enforced there. On the schedule it raised an issue only when no drift issue was open; issue 18, a standing note, has been open since 2026-12-07 and silenced it. Now findings come in two kinds: a hard finding (mirror, pinned bundle, mappings, scenarios) fails the run on a pull request and on the schedule; a note (stray files, unwired scripts) never does. On the schedule, every finding that no open drift issue lists yet goes into one new issue, so a standing note neither hides a new finding nor opens an issue per week. The bundle download retries three times.
- **Queries containing `$"` were corrupted in the pre-rendered HTML.** On `/technique/T1486`, `/technique/T1074`, `/technique/T1558.003`, `/technique/T1570` and `/scenario/clickfix-potemkin` the static page carried `<div id="root"></div>quot;` where the query has `$"` (for example in the regular expression `"(\.[^.\\/]+)$"`). `vite-react-ssg` 0.9.1-beta.1 inserted the page markup with a string replacement, in which `$&` stands for the matched text. Crawlers and visitors without JavaScript read a wrong query; in the browser React found a second root element, hydration failed (React errors 425, 418, 422) and the page was rendered a second time, after which the query was correct. Fixed by `vite-react-ssg` 0.9.3, which inserts the markup through a function.
- **The detail panel of every `/technique/:id` page was rendered twice on any connection slower than the local network.** The panel sat behind `React.lazy()` and `<Suspense>`; when its chunk arrived after hydration had started, React discarded the pre-rendered panel, showed "Loading…" and rendered it again (React error 421). `DetailPanel` is now imported statically (the chunk was 11 kB).
- Two mappings used `endswith_any`, an operator that does not exist in KQL, so the queries did not parse: `KQL-T1486-001` (mass file encryption) and `KQL-T1553.005-001` (ISO/IMG/VHD creation). Both are rewritten with valid operators. `KQL-T1486-001` additionally required a known ransomware extension **and** 50 renames per minute although its description said "or"; it now fires on 50 renames per minute by one process, or 5 renames to a known extension, and reports the extensions seen.
- `KQL-T1078-001` (sign-in from anonymizer) could not match: it searched `IPAddress` for the words "tor"/"vpn" and `NetworkLocationDetails` for "anonymizer", neither of which those columns contain. It now reads the ID Protection detections `anonymizedIPAddress` and `riskyIPAddress` from `RiskEventTypes_V2`; licence requirements are in the tuning notes.
- `KQL-T1078-002`: `ResultType` is compared as the string it is, and `log_sources` no longer lists a table the query does not read.
- `KQL-T1048-001` (large outbound transfer) summed `SentBytes` from `DeviceNetworkEvents`, a column that table does not have, so the query did not run. It now reads `CommonSecurityLog` (firewall and proxy sessions in CEF), which carries `SentBytes`, and counts bytes from a private source to a public destination on a port other than 80 or 443. Product, connector and log source of the mapping follow the table; the tuning notes say what the device has to log.
- Scenario `trigona-3h` still referenced the revoked `T1562.001` under the removed tactic "Defense Evasion" (step 4 and the flat `techniques` list), so its technique link pointed at a page that no longer exists. Remapped to the STIX successor `T1685` (Disable or Modify Tools, tactic Defense Impairment), matching what `clickfix-potemkin` already does. The new scenario assertions in `check-mitre-bundle.ts` fail on the old state and pass on the new one.
- `drift-check.yml` reported drift on every scheduled run and then failed while raising the issue. Three causes, all fixed: (1) its "MITRE release drift" step read a `.version` field the manifest never had (always `null`) and duplicated `mitre-drift-check.yml`, so the step is removed; (2) the bundle guard ran without the gitignored STIX bundle, so a new step downloads the pinned bundle from the manifest's `downloadUrl` first (the script then verifies the SHA-256; no re-lock); (3) the issue step used labels that did not exist. It now creates `drift`/`maintenance` idempotently, raises at most one open drift issue instead of one per week, and no longer @-mentions a non-existent user. Known remaining finding, deliberately left visible: `scripts/generate_kql_imports.py` is not wired into npm/CI.
- Cold-call deep links (e.g. `https://mitre.triath.xyz/scenario/clickfix-potemkin`, `/matrix`, `/technique/T1055`) returned 404 from Vercel while in-app navigation worked. Root cause was **not** a missing SPA rewrite: `vite-react-ssg` pre-renders every route as a flat HTML file (`dist/scenario/clickfix-potemkin.html`, `dist/matrix.html`, one file per technique), but without a `vercel.json` Vercel only served them under their `.html` paths — the extensionless URLs (which the sitemap declares as canonical) 404ed. New `vercel.json` with `"cleanUrls": true` serves each pre-rendered page under its extensionless URL (and 308-redirects the `.html` variants onto it) plus `"trailingSlash": false` to normalize `/matrix/` → `/matrix`. Deliberately **no** rewrites to `/index.html`: that would ship the Scenario-Library shell (wrong `<title>`/meta/JSON-LD) for every deep link, defeating the SSG/SEO setup, and would mask genuine 404s for invalid technique IDs; with `cleanUrls` alone, `/data/*.json`, `/assets/*`, `/static-loader-data/*`, `sitemap.xml`, `robots.txt` and the SVGs are untouched by construction.
- `Header.tsx` imported `@/core/models` again after the `main` → `feat/mke-core-extraction` merge: the nav-highlight rewrite from PR #9 (newer on `main`) won the merge for the whole file, including its pre-extraction import line — which broke the Vercel deploy of PR #11 (`TS2307`). Re-pointed the import to `@triathic/mke-core`; the nav-fix body from PR #9 is kept unchanged.
- Closing the technique detail panel (X button or Escape key) now navigates to `/matrix` instead of `/`. The previous target made sense when `/` was the matrix; after the Scenario Layer v1 commit `/` serves the Scenario Library, so closing the panel from `/technique/T1078` was dumping the user onto the Scenario page instead of back on the matrix. Two-line fix in `src/components/DetailPanel/DetailPanel.tsx` (`handleClose` and the Escape handler).
- Horizontal scrolling of the matrix is now driven by a **sticky scrollbar at the top of the matrix area** (directly under the FilterBar), so users don't have to look at the bottom edge to scroll right. A small synced `<div>` above the matrix renders the scrollbar; its width tracks the matrix's `scrollWidth` via `ResizeObserver`, and a guarded bidirectional `scrollLeft` sync keeps the top control and the actual matrix container in lockstep. The matrix container's native scrollbar is hidden via a new `.scrollbar-hide` utility in `src/index.css` so only the sticky one is visible.
- Matrix horizontal scrollbar is now always visible at the bottom of the matrix area, directly above the footer, instead of only appearing after scrolling the page down to the end of the tallest tactic column. Root cause was a missing height chain between `<main>` and the scroll container in `MatrixView`: the scroll container had no constrained height, so its width-scrollbar lived at the foot of the natural content height (= tallest column). Fix is three Tailwind class adjustments — `main` becomes `md:overflow-hidden` on desktop, the matrix wrapper gets `h-full md:flex md:flex-col`, and the scroll container gets `flex-1 min-h-0`. This also activates the per-column `overflow-y-auto` in `TacticColumn`, so long columns (Persistence, Discovery) scroll internally without affecting the others.

### Changed

- **ATT&CK pin v20.1 → v20.2** (`data/mitre-manifest.json`: version, download URL, SHA-256, date). v20.2 changes no technique: the 706 active techniques are the same by ID, name, tactic and description, so `mitre_techniques.json` regenerates unchanged and the built site is identical. The release adds two groups, two campaigns, one tool and their relationships, which the explorer does not show. Closes the drift issue for v20.2.
- **Node 24 everywhere, from one place.** The workflows installed Node 20, which has had no releases since March 2026. The version now stands in `.nvmrc` (24), every workflow reads it from there, and `engines` in `package.json` (`24.x`) makes Vercel build with the same version. `@types/node` follows to 24. The built site is file for file identical to the build of `main` (718 files).
- GitHub Actions `actions/checkout` and `actions/setup-node` from v4 to v7. v4 targets Node 20; GitHub already forced both onto Node 24 with a warning in every run.
- `minimatch` 11.0.10 to 11.0.31 through `npm audit fix` (GHSA-p9q2-3w37-w9wr, moderate, development only). `npm audit` reports no finding.
- The licence check pins `license-checker@25.0.1` instead of loading whatever version is latest on each run.
- **React Router 6 → 7.18.8, and the pages are pre-rendered by an own build step instead of `vite-react-ssg`.** React Router 6 has no fixed release for four advisories ([GHSA-x8j4-g9rr-8j87](https://github.com/advisories/GHSA-x8j4-g9rr-8j87), high, and three moderate ones); the fix is 7.18.3 or later, and `vite-react-ssg` (0.9.3 is the latest) only works with React Router 6. `npm audit` now reports 0 findings (before: 3, one high).
  - `npm run build` is now `tsc -b`, `vite build` (client), `vite build --ssr src/entry-server.tsx` (the app as a Node module), `scripts/prerender.ts` (one HTML file per page: `/`, `/matrix`, every scenario, every technique), `scripts/generate-sitemap.ts`. `npm run dev` is unchanged.
  - `src/main.tsx` hydrates the pre-rendered page with `createBrowserRouter`; `src/entry-server.tsx` renders one path with React Router's static handler. `Head` is `Helmet` from `react-helmet-async`, now a direct dependency and moved from 1.3.0 (which `vite-react-ssg` brought along) to 3.2.0; `ClientOnly` is a small component in `src/components/`. Imports come from `react-router` instead of `react-router-dom`.
  - Output: the same 710 files with the same DOM on every page; the only difference in the elements is the attribute `data-discover="true"` that React Router 7 adds to its links. Of the inline scripts, the one setting `__VITE_REACT_SSG_HASH__` is gone and the hydration data of the router has the shape of version 7. `static-loader-data-manifest-<hash>.json` is gone, so the browser no longer fetches it. The script bundle is `assets/index-<hash>.js` instead of `app-<hash>.js` plus `client-<hash>.js`.
  - The root route has its own error page (`src/components/RouteError.tsx`: "Page not found" or "Something went wrong", with a link back). React Router 7 ships one build for development and production, so its built-in fallback would show a hint addressed to developers. It appears when an in-app navigation matches no route or a page throws while rendering; unknown URLs opened directly are answered by Vercel as before.
  - Dependencies: `vite-react-ssg`, `react-router-dom` and with them `jsdom` and about 70 further packages are no longer installed (326 → 255). React Router 8 was not an option: it requires React 19.2 and Node 22.
- **`vite-react-ssg` 0.9.1-beta.1 → 0.9.3**, which brings `jsdom` 24 → 27 and `parse5` 7.3.0 → 8.1.1 and closes [GHSA-wp8c-jm64-5g84](https://github.com/advisories/GHSA-wp8c-jm64-5g84) (parse5, high). `semver` 6.3.1 → 6.3.2 closes [GHSA-rfgr-cjwv-66j6](https://github.com/advisories/GHSA-rfgr-cjwv-66j6) (moderate). `npm audit` goes from 6 findings (4 high) to 3 (1 high); the remaining ones are all `react-router` 6. Compared with the previous build, 3 pages are identical, 702 technique pages differ only by the two comment markers of the removed `<Suspense>` boundary, and the five repaired pages differ in the query text (one of them also writes `>` in its meta description as `&gt;`). The build no longer writes one `static-loader-data/*.json` per page, and the browser no longer fetches such a file on every navigation; the app has no route loaders, so these files were always empty. What remains is one empty `static-loader-data-manifest-<hash>.json`, fetched once on the first navigation. `ws` moves 8.23.1 → 8.23.4 with `jsdom` (build time only).
- **Vite 5.4 → 6.4.6** (build tool, dev dependency). Closes the critical advisory [GHSA-p4f5-76q4-ffq7](https://github.com/advisories/GHSA-p4f5-76q4-ffq7) (a network-exposed development server permits remote code execution; affects Vite 4.0.0 to 6.4.5) that had failed the `Dependency Audit` job of the Security Pipeline on every run since 2026-12-20, and the moderate esbuild advisory that came with Vite 5. Only the development server was affected; the published site is static files. No source or configuration change: the 710 generated pages are identical to the Vite 5 build apart from file hashes. Vite 6.4.6 rather than 8 because `vite-react-ssg` accepts Vite up to 7.
- Revised mappings carry `version` 2, `last_tested` 2026-12-06 and a tuning note stating that this was a static review against the Microsoft Learn schema and operator reference, not a run against a tenant. Confidence levels are unchanged; none of the revised rules is promoted. `KQL-T1486-002` gains tuning notes.
- `check-mitre-bundle.ts` rejects mappings that use list operators KQL does not have (`endswith_any`, `startswith_any`, `contains_any` and relatives), so this class of error fails CI.
- Dependency maintenance: `npm audit fix` (non-breaking, `package-lock.json` only, no `package.json` change). Advisories 21 → 5; the one **critical** (`cross-spawn` 7.0.x, command injection on Windows, build tooling only) is cleared, so the Security Pipeline's `npm audit --audit-level=critical` gate passes again. Also cleared in-range: `brace-expansion`, `browserslist`, `js-yaml`, `nanoid`, `postcss`, `source-map-js`, `ws`, `minimatch`, `postcss-selector-parser`, the `typescript-eslint` chain; `react-router-dom` moves to 6.30.6. Remaining and intentionally deferred because they need major bumps: `react-router` 6 → 7 and `vite` 5 → 8 (2 high), plus `esbuild`, `react-router-dom` and `vite-react-ssg` through them (3 moderate).
- Bumped the pinned MITRE ATT&CK STIX bundle from v19.1 to **v20.1** (manifest hash `f92e8ec…0b042`), the latest tag in `mitre/cti`. Same 15 tactics; active techniques 697 → **706**. Nine techniques are new (`T1608.007`, `T1685.007`, `T1696`, `T1696.001`, `T1696.002`, `T1697`, `T1698`, `T1699`, `T1700`), none were removed, no name or tactic changed; two platform lists (`T1021.004`, `T1059.001`) and 80 descriptions were updated upstream. `public/data/mitre_techniques.json` regenerated and mirrored to `data/`. All 94 KQL mappings resolve to active v20.1 techniques without edits. The build now produces 706 technique pages.
- `check-mitre-bundle.ts` now also validates the scenario layer against the pinned bundle: every ID in a scenario's `techniques` list, every step technique (primary and `secondary`) must be an active, non-revoked attack-pattern, and every step `tactic` must be the name of an active tactic. Messages name the pinned version from the manifest instead of a hard-coded "v19".
- **Workspace layout**: the repo is now an npm-workspaces monorepo (`workspaces: ["packages/*"]`); the app stays at the repo root and consumes `@triathic/mke-core` as a workspace dependency. All 19 app files that imported `@/core/*` or `@/types/scenario` now import from `@triathic/mke-core`; `src/core/` and `src/types/` are gone. The package's `prepare` script builds it on every `npm install`/`npm ci`, so cold clones, CI and Vercel always have `dist/` before app builds or typed lint run (a single fresh `tsc -b` can't resolve just-emitted output through the workspace symlink in the same process); the root `tsconfig.json` additionally references the package so incremental `tsc -b` keeps it fresh, and a `predev` script rebuilds it before `npm run dev`. ESLint's `parserOptions.project` covers the package tsconfig; `packages/*/dist` added to ESLint ignores. The `security.yml` eslint-security job lints `packages/mke-core/src/` alongside `src/`, and the secret-scan job scans `packages/` too, so the extracted code keeps its CI security coverage. CONTRIBUTING.md `KqlMapping` link and the mitre-drift issue template updated to the new paths.
- `.gitignore` now excludes the local Obsidian architecture notes `docs/ARCHITECTURE_HUB.md` and `docs/architecture.md` (alongside the already-ignored `docs/PROJECT-DOCUMENTATION.md`) — these are personal PKM files, not repo documentation.
- Dependency maintenance: ran `npm update` (in-range bumps) + `npm audit fix` (non-breaking), clearing 10 of 12 security advisories (flatted, form-data, picomatch, ws, @babel/core, brace-expansion, js-yaml, postcss, etc.). The 2 remaining (esbuild/vite dev-server request leak) require the Vite 8 major bump and are intentionally deferred to a dedicated PR. The `typescript-eslint` 8.56 → 8.62 bump tightened `no-unnecessary-type-assertion`, which flagged two now-redundant `as` assertions: removed `(mobileTactic || firstTactic) as MitreTactic | undefined` in `MatrixView.tsx` and `event.props as Record<…>` in `lib/analytics.ts` (both types are already inferred correctly by tsc). All major-version bumps (React 19, Tailwind 4, Vite 8, ESLint 10, TypeScript 6, react-router 7) remain deferred.
- `src/App.tsx` refactored from a matrix-only `Layout` into a thin `RootLayout` (`AppProvider` + Vercel `Analytics` + `SpeedInsights` + `GoogleAnalytics` + `ConsentBanner` + `Header` + `<Outlet />` + `Footer`). All matrix-specific shell (`FilterBar`, `MatrixView`, `DetailPanel`, URL→technique sync, `<Seo>`, top-techniques computation, the matrix-local `ErrorBoundary`) moved into a new `src/pages/MatrixPage.tsx`. The `Seo` home-variant canonical URL changed from `${SITE_URL}/` to `${SITE_URL}/matrix` (and the matching `SearchAction.urlTemplate`) since `/` now serves Scenarios; `/technique/:id` canonical is unchanged so existing SEO is preserved.
- `npm run lint` is now green from a clean checkout. ESLint ignores include `dist-node` (build artifact), and `tsconfig.node.json` now includes `scripts/**/*.ts` so the typescript-eslint parser project covers the maintenance scripts. `scripts/generate-mitre-data.ts` was refactored to satisfy strict rules: `PLATFORM_MAP` / `TACTIC_MAP` are `Map<string,string>` (no object-injection warnings) and the two non-null assertions on `getExternalId` / `phase_name` were replaced by explicit guards + a type-predicate filter. Output is byte-identical to before the refactor.

### Removed

- `.github/workflows/update-mitre-data.yml` — legacy weekly auto-sync workflow that opened a PR with the regenerated `mitre_techniques.json`. With v19 bundle pinning (manifest hash lock) and the new `mitre-drift-check.yml`, this workflow only produced no-op diffs and ran a third-party action (`peter-evans/create-pull-request@v6`) for no benefit.

## [0.3.0] – 2026-05-27

### Added

- MITRE ATT&CK v19 STIX bundle pinning: `data/mitre-manifest.json` (downloadUrl, SHA-256, expectedTacticCount, locked tactic shortnames), `scripts/update-mitre.sh` to fetch + validate + lock the bundle, `scripts/lock-mitre-manifest.ts` helper, and `scripts/check-mitre-bundle.ts` verification (asserts hash match, 15 active tactics, `stealth` + `defense-impairment` present, legacy `defense-evasion` removed). New npm scripts `update-mitre` and `test:bundle`. The raw bundle is gitignored — pinning is via the manifest hash.
- `check-mitre-bundle.ts` extended with KQL-mapping consistency assertions: rejects any mapping still tagged `defense-evasion`, requires every `technique_id` (and `additional_technique_ids`) to resolve to an active v19 attack-pattern, and verifies `data/kql_mappings.json` mirrors `public/data/kql_mappings.json`.
- `.github/workflows/mitre-drift-check.yml` (Mondays 06:00 UTC + `workflow_dispatch`): compares `data/mitre-manifest.json`'s `mitreAttackVersion` against the highest `ATT&CK-v*` tag in `mitre/cti`. On drift it opens a single GitHub issue labeled `mitre-drift` per upstream version (idempotent — won't re-open while the previous issue is still open), populated from `.github/templates/mitre-drift-issue.md` with a step-by-step migration checklist (manifest bump → `update-mitre.sh` → `test:bundle` → regenerate techniques → audit mappings).
- `docs/migrations/v18-to-v19/migration-proposal.md` and `migration-review-needed.md`: dry-run v19 migration plan for the 18 KQL mappings currently tagged `defense-evasion`. Each technique is matched against the v19 STIX bundle (including `revoked-by` successor chains: T1070.001 → T1685.005, T1562/T1562.001 → T1685) with a Stealth or Defense Impairment proposal and an explicit confidence rating. Four items flagged for architect decision (re-ID vs. retag, plus T1518.001 → Discovery and T1548.002 → Privilege Escalation).
- Home-page JSON-LD: `WebSite` schema with `SearchAction` (`?q=` URL template) plus an `ItemList` of the top 30 techniques ranked by KQL-mapping count, so AI-search crawlers see structured navigation on the index page.
- Per-technique `TechArticle` JSON-LD extended with `about` (MITRE technique as a `Thing` with `identifier` and `sameAs` linking to attack.mitre.org), `keywords` (derived from mapping tags + base terms), `isPartOf` (WebSite reference), and `inLanguage`.
- `?q=` URL parameter handler in `AppContent`: on mount, reads `window.location.search` and pre-populates the search filter, making the home-page `SearchAction` URL template functional.
- `public/robots.txt` AI-crawler allowlist: explicit `Allow: /` rules for GPTBot, OAI-SearchBot, ChatGPT-User, PerplexityBot, Perplexity-User, ClaudeBot, Claude-SearchBot, Claude-User, Google-Extended, and Applebot-Extended (in addition to the existing wildcard rule).

### Changed

- **MITRE ATT&CK v19 migration applied** (see `docs/migrations/v18-to-v19/migration-proposal.md`): the `Defense Evasion` tactic is replaced by `Stealth` + `Defense Impairment` in `MitreTactic`, `TACTIC_ORDER` (v19 matrix order: Privilege Escalation → Stealth → Defense Impairment → Credential Access) and `scripts/generate-mitre-data.ts` TACTIC_MAP. `mitre_techniques.json` regenerated from the pinned v19 bundle (697 active techniques, 15 tactics). 18 KQL mappings updated: T1070.001 → T1685.005 (re-ID), T1562.001 → T1685 (re-ID), and tag `defense-evasion` swapped for `stealth` / `defense-impairment` per the v19 placement of each technique. Mappings for T1518.001 (now Discovery) and T1548.002 (now Privilege Escalation) keep their existing primary tactic tag.
- Bumped the pinned MITRE ATT&CK STIX bundle from v19.0 to **v19.1** (manifest hash `fc78303…1c97d`). v19.1 is a content patch — same 15 tactics, same 697 active techniques, only a single description whitespace fix in T1006; no mapping audit required.
- `scripts/generate-mitre-data.ts` now reads the pinned `data/enterprise-attack.json` and only falls back to the manifest URL when the local bundle is missing — output is reproducible against the locked SHA-256 rather than the live `master` branch.
- README: document `data/` vs `public/data/` directory structure and correct primary file path for KQL contributions.
- CONTRIBUTING.md: correct KQL file path to `public/data/kql_mappings.json`, add CI mirror sync step, update `KqlMapping` interface link to `src/core/models/index.ts`.
- Extracted `Severity` as a named type in `src/core/models/index.ts`; `KqlMapping.severity` and `SEVERITY_COLORS` key now reference it — single source of truth for severity values.
- `SEVERITY_ORDER` typed as `Severity[]` (was `KqlMapping["severity"][]`); FilterBar derives its dropdown list from it instead of a duplicate hardcoded array.
- Exported `PLATFORMS` constant from `src/core/constants/index.ts`; FilterBar derives its dropdown list from it instead of a duplicate hardcoded array.

### Removed

- Deprecated `subtechnique_id?` field removed from `KqlMapping` interface — unused since `technique_id` accepts sub-technique format directly.

## [0.2.0] – 2026-05-08

### Added

- Static-site generation via `vite-react-ssg`: every MITRE technique URL
  (`/technique/<T-ID>`) is pre-rendered as its own crawlable HTML file.
  The build now produces 698 pages (1 home + 697 techniques).
- React Router v6 routing (`/` and `/technique/:id`) so the URL becomes
  the source of truth for the selected technique.
- Per-page SEO head: title, description (≤155 chars), canonical, Open
  Graph (`og:type=article` per technique, `website` on home), Twitter
  Card, and JSON-LD `TechArticle` schema with author "Matthias" and
  `dateModified` derived from the linked KQL mappings' `last_tested`.
- `dist/sitemap.xml` (698 URLs) generated by a postbuild script
  (`scripts/generate-sitemap.ts`); `lastmod` per technique reflects the
  latest `last_tested` across its mappings.
- `public/robots.txt` allowing all crawlers and pointing to the sitemap.
- `public/og-image.svg` (1200×630 branded) used as `og:image` on every
  page.
- `src/core/` module: pure types, constants, and utilities (no React
  dependency) extracted as a shareable foundation, with a barrel export
  in `src/core/index.ts`.
- `additional_technique_ids?: string[]` on `KqlMapping` — a single KQL
  query can now be linked to multiple ATT&CK techniques without
  duplicating the query string. The data loader registers the mapping
  under every linked technique.
- Vercel Analytics custom events: `technique_opened`, `kql_copied`,
  `external_link_clicked`, `search_performed` (the last debounced 1000
  ms and only sent when the query length is ≥3; only the length leaves
  the browser, never the query string).
- Type-safe analytics tracking wrapper at `src/lib/analytics.ts`
  (discriminated-union events, try/catch so analytics never breaks the
  app, tiny built-in `debounce` helper).
- Google Analytics 4 (`G-D3N42GZ6DK`) loaded client-side after
  hydration with **Consent Mode v2 default-denied** (no cookies, no
  hits until consent is granted). Production-only — `vite dev` does not
  ship the tag.
- GDPR/TTDSG consent banner (`src/components/ConsentBanner.tsx`) with
  visually equivalent Accept and Reject buttons. Decision persists in
  `localStorage` and is replayed on subsequent visits via
  `gtag('consent', 'update', ...)`.
- KQL detections:
  - `KQL-T1111-001` — AiTM token replay over Entra ID `SigninLogs`
    (Microsoft Sentinel; primary T1111, also tagged T1539).
  - `KQL-T1557.001-001` — NTLM relay / pass-the-hash via Defender for
    Endpoint `DeviceLogonEvents`, scoped to CVE-2026-32202 (Defender
    XDR; primary T1557.001, also tagged T1550.002).
  - `KQL-T1557.001-002` — AiTM token theft via phishing proxy with a
    15-minute window joining `SigninLogs` and
    `AADNonInteractiveUserSignInLogs` (Microsoft Sentinel; primary
    T1557.001, also tagged T1539).
  - `KQL-T1068-001` — Linux privilege escalation hunting for
    CVE-2026-31431 on Azure Linux VMs and AKS nodes via MDE for Linux
    `DeviceProcessEvents` (Defender XDR).
- `node` to the `tsconfig.json` `types` so the SSG `getStaticPaths`
  helper can read `public/data/mitre_techniques.json` via `node:fs` at
  build time.

### Changed

- Build script: `tsc -b && vite-react-ssg build && tsx scripts/generate-sitemap.ts`.
- `vite.config.ts` `base`: `"./"` → `"/"`. Relative asset paths broke
  once pages were nested under `/technique/<T-ID>/`; absolute paths fix
  that.
- `AppContext` initialises the `DataStore` synchronously by importing
  the JSON files at module scope, so SSR has data on first render and
  the app no longer flashes a "Loading…" state.
- `AppProvider` accepts `initialSelectedTechniqueId` so the SSR render
  and the first hydration paint match the URL parameter; a small
  URL→state `useEffect` keeps the reducer in sync on client navigation.
- `MatrixView`, `DetailPanel` close, `DetailPanel` Escape, and the
  sub-technique drilldown links navigate via `useNavigate` instead of
  calling `selectTechnique` directly.
- `MatrixView` is wrapped in `<ClientOnly>` — purely navigational, not
  SEO-relevant. Rendering it server-side inflated each HTML to ~252 KiB
  and `dist/` to 179 MiB; with `ClientOnly` each page is ~7–13 KiB and
  `dist/` is ~11 MiB. The DetailPanel (the actual SEO content) still
  renders SSR-side.
- `index.html` no longer carries `<title>` or `<meta charset>` — both
  now come from the `Seo` component so they are set correctly per page
  and `charset` lands inside the first 1024 bytes of `<head>`.
- Updated `mitre_techniques.json` from STIX (PR #6, automated weekly
  refresh — picked up during the SSG migration).

### Fixed

- Lighthouse Best Practices regressions on `/technique/<T-ID>` pages:
  `charset` declaration order and 404s on relative `/technique/assets/…`
  asset URLs. Lighthouse now reports SEO 100 / Best Practices 96 on a
  technique page (the residual entries are
  `/_vercel/insights/script.js` and `/_vercel/speed-insights/script.js`,
  which 404 only on local preview and resolve to 200 once deployed).

### Removed

- `src/hooks/useDataLoader.ts` (the runtime fetch path is replaced by
  module-scope JSON imports; `loadDataStore` stays exported from
  `@/core` for downstream consumers that prefer the fetch API).
- `src/components/DetailPanel/constants.ts` (the `SEVERITY_ORDER`
  constant moved into `src/core/constants/`).
- `react-helmet-async` dependency — replaced by `vite-react-ssg`'s
  `<Head>`, which integrates with the SSG renderer natively.
- Duplicate `<Analytics />` mount in `src/main.tsx` (the App.tsx mount
  inside `<AppProvider>` is the canonical one).

### Notes for upcoming releases

- Render the static OG asset as a real PNG (no image conversion tool was
  available locally; SVG is accepted by Twitter/LinkedIn/Slack but
  Facebook falls back to the no-image link card).
- npm audit currently lists 6 transitive vulnerabilities (Vite/ESLint
  dependency tree). `npm audit fix --force` would bump Vite to v8 — a
  breaking change deferred to a dedicated PR.
- Consent banner ships with two equally weighted choices but no
  "settings" view. Granular per-purpose toggles can be added without
  reshipping the gtag wiring.

[Unreleased]: https://github.com/triathIC/Mitre-selector/compare/v0.2.0...HEAD
[0.2.0]: https://github.com/triathIC/Mitre-selector/releases/tag/v0.2.0
