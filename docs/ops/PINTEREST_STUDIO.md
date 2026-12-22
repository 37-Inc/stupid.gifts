# Pinterest measurement

The creative trial has ended. Only measurement of existing public pins remains.
[Policy](pinterest-studio-policy.json) and the command allowlist reject posting,
preparing, generating and deleting pins. The review date grants no permissions.

## Reading results

- `npm run pinterest:metrics` reads the existing pins. Missing counts remain
  unknown, including in cohort totals.
- `npm run pinterest:measure` checks the production account, joins those metrics
  with site signals and verifies cohort membership against publication receipts.
  Use only in the existing authorized operator environment. No scheduled run
  is required for this checkout.
- `npm run pinterest:receipts` shows the operational receipts. No experiment
  folders, draft files, publishing clients or creative event log are required.
- `npm run test:pinterest` exercises the reporting path with mock responses,
  including the account check, request scope and deletion exclusions.

## Inputs

[Measurement inputs](pinterest-measurement.json) preserve the 28 public IDs,
titles, cohorts and original tracking links. The 12-member review uses the
recorded publication times and verified production receipts. Preserve
`pinterest-publication-receipts.jsonl` and the
[retained destination fixture](pinterest-cutover-2026-10-23/verification/retained-destinations.json)
for redirect validation. A redirect check does not authorize a link change.
