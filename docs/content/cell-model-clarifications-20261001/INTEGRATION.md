# Integrate after independent review

This packet and its candidate hashes are frozen against `00659f3ddb20a2b82134bb8d5be4b46a2df1e708`. They are not a replacement for the current main worktree. The source-only patch intentionally excludes `js/data/biology.js` and both shared test files.

1. Review the exact six changes in `before-after.json`, especially CELL-M05's reference-explanation boundary. No other reference answer or numerical result changes.
2. Merge the new helper and the five added builder lines into the current builder. Preserve all existing calls to `apply_model_condition_clarifications`, `carry_model_condition_revisions`, the independent mathematics/optics/AgCl helper, and the native linkage diagram work.
3. Add these six IDs to the existing expected biology-change set in `tools/tests/recovery-source-clarifications.py`, preserving every existing member:
   - `BIO-CELL-0011-APPLY`
   - `BIO-CELL-0016-APPLY`
   - `BIO-CELL-0019-APPLY`
   - `BIO-CELL-0025-APPLY`
   - `Q-BIO-CELL-0029-T01`
   - `BIO-CELL-0030-APPLY`
4. The isolated source-example revision count was 13 + 5 = 18. Main already has two additional independently reviewed revised examples and expects 15; after this packet its expectation must be **15 + 5 = 20**. Do not copy the isolated `18` over main's test. Preserve all unrelated shared-test updates, including diagram/guide counts.
5. Rebuild from the current merged sources using `python -X utf8 tools/build_sciences.py`. Do not copy the frozen candidate data file over main. This helper adds the audit list only to biology; other subject helpers remain responsible for their own output.
6. Run the two new focused tests and the current shared source/five-subject/reading suites. The tests use 00659f3 for unchanged original biology and raw packages, but no longer require other subjects' generated output to equal that old commit. Deterministic rebuilding and non-biology no-op tests check this helper's isolation.

The 76/76 result in `validation.json` describes the isolated frozen candidate, not a later merged build. Main must record its own post-merge result and hashes. The current frozen content remains author-reviewed, not independently approved or teacher-certified.
