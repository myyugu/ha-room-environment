# Historical tests — 1.3.0 baseline 540323e140f0ac67ab50c59c82732706cc616ce3

These files are the unchanged old test sources, including browser/Lovelace
fixtures. Re-run them on that exact original checkout (not by pointing at the
new implementation). Baseline independent checks: 66 Python tests, 17 Node
checks and 5 upgrade-chain checks as reported separately by the reviewing agent.

2.0.0 migrates the B6 non-power policy. Old assertions expecting immediate
enable/save dispatch, direct instantaneous PI offsets/integral, immediate eco
target step, old request/header shape, or no observed device identity no longer
describe the product's contractual behavior. The original mixed-suite run was
not green and is not counted as a passing regression. New tests retain or
recheck stale sampling, missing/conflicting identity, manual OFF,
pause-before-send, native mode change before send, no repeat of uncertain
temperature, bounded fixed fan, per-value isolation, optional humidity,
temperature estimation, migration/history/restart and service whitelist.
The Beta power-positive tests are explicitly skipped, not counted as passed;
test_stable_promotion.py verifies refusal at configuration, controller,
dispatcher, persistence and network API level.

Offline only: actual HAOS upgrade, physical device/firmware support and
measured savings are not certified.
