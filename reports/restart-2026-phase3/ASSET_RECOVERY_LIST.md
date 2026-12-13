# Phase 3 Asset Recovery List

Status: `READ_ONLY_EVIDENCE`

This list records the existing local evidence. Task 7 adds no image, does not download an online Release archive, and does not overwrite any historical or candidate asset.

Evidence source: `reports/restart-2026-phase2/evidence/assets/classification.json`.

| Classification | Count | Observed evidence | Next action | Approval required |
| --- | ---: | --- | --- | --- |
| `placeholder` | 108 | Manifest marks the files as placeholders; every inspected PNG is 8×8. | `recreate_after_approval` | YES |
| `low_res_preview` | 64 | Manifest marks the files as final, but the physical files are 8×8 previews. | Keep explicitly classified as preview until an original is verified. | YES for replacement |
| `invalid_or_corrupt` | 0 | No invalid or corrupt tracked PNG was identified in the Phase 2 evidence. | No recovery action in this task. | N/A |
| `recovered_original` | 0 | No verified original was recovered. | Do not label any current file as recovered. | YES |
| `historically_referenced_but_missing` | 0 | No missing historical path remained after the recorded evidence exclusions. | Re-check only from an approved historical source. | YES |
| `recreate_after_approval` | 108 recommended next state | Applies to the manifest-marked placeholder group only. | Wait for product-owner and art approval before recreation. | YES |

## Explicit constraints

- `ASSET_COUNT=172` and `ALL_INSPECTED_DIMENSIONS=8x8` are read-only evidence, not a claim that all assets have the same semantic status.
- `ONLINE_RELEASE_DOWNLOAD=NOT_RUN`.
- The local skeleton archive was only listed/read for evidence; no binary was executed.
- No asset was copied over, renamed, deleted, or replaced by Task 7.
