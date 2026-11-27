# historical agent classification inventory

status: prepared read-only; no production or privileged database access used
cutoff: 2026-11-27

This inventory separates lifecycle classification from connectivity. A recent
heartbeat is not evidence that an agent is persistent, and an absent heartbeat
is not evidence that an agent is retired. Historical records and telemetry must
remain queryable.

| agent / record | classification | evidence | confidence | action |
| --- | --- | --- | --- | --- |
| June | unknown | local runtime/reporting integration exists; active runtime entry point was not found in the reviewed Dispatch checkout | partial | preserve records; do not infer lifecycle |
| OpenClaw | unknown | synthetic seed fixture only; no production identity evidence in this isolated review | low | exclude synthetic fixture from historical claims |
| Kimi Sub-Agent | unknown | synthetic seed fixture only; no production identity evidence in this isolated review | low | exclude synthetic fixture from historical claims |
| Bernoulli | unknown | name appeared in a prior attribution question; no local definition or provenance record was found | none | retain any future record; do not classify |
| Gibbs | unknown | name appeared in a prior attribution question; no local definition or provenance record was found | none | retain any future record; do not classify |
| Epicurus | unknown | name appeared in a prior attribution question; no local definition or provenance record was found | none | retain any future record; do not classify |
| Singer | unknown | name appeared in a prior attribution question; no local definition or provenance record was found | none | retain any future record; do not classify |
| Poincare | unknown | name appeared in a prior attribution question; no local definition or provenance record was found | none | retain any future record; do not classify |
| Gauss | unknown | name appeared in a prior attribution question; no local definition or provenance record was found | none | retain any future record; do not classify |

The read-only endpoint is `GET /api/agents/classification`. It reports stored
classification and evidence, latest connectivity, and availability. It does not
derive lifecycle from age, name, heartbeat status, or event absence. A future
database-backed run should append observed rows and stable evidence references;
it should not overwrite unknowns or rewrite historical telemetry.

Synthetic seed rows are test fixtures and are not measurements of production
agent activity.
