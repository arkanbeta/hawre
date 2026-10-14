# Owner-approved question import — v0.4

Imported 13 October 2026, Asia/Baghdad (12 October UTC). The project owner supplied an edited Markdown file, instructed “okey chat now use exactly”, and confirmed “these questions this questions were verifyed by me”.

## Content contract

The active pool is exactly the 58 HQR question sections included in that file. The old 100-item count and pending-owner-review boilerplate remain unchanged in the archive as historical text. Missing question numbers and removed choices are intentional selection boundaries; no omitted items were restored and no old questions were appended.

There are 31 two-choice questions and 27 three-choice questions, totaling 143 choices. Creator wording, friend wording, choice IDs, choice order and choice text are preserved. Only export presentation escaping, HTML space entities and surrounding whitespace were removed. This is not a translation or rewrite.

The source file is `content/imports/2026-10-13-user-selected.md` with SHA-256 `2b055f7a202ae34a426e77e28228622ab23abf10060b4a55275b6d4e5c3d52aa`. Canonical records retain HQR identifiers. Production IDs map HQR001–HQR100 to P101–P200, with the exact original gaps. Earlier P001–P097 IDs are not reused. Git history retains the previous pool.

`editorial_status: approved` means the owner verified the selection and wording, with the explicit `review_scope: owner_verified_selection_and_wording`. It does not assert professional linguistic certification, regional representation or approval of every interface string.

## Supplied research and image notes

The file’s 21 source records are kept as `USR_S01`–`USR_S21`, alongside historical registry entries. Their reported observations and dates are labeled user-supplied; the import did not independently revisit those websites. Source notes support idea provenance, not a universal answer or the popularity of a preference.

Selection reasons and optional image/alt-text briefs are retained in canonical editorial metadata and excluded from the public content module. No question illustration is claimed to have been generated or added.

## Gameplay integration

Creators answer the exact creator prompt. Friends see the exact friend prompt with `{name}` replaced by the escaped, bidirectionally isolated creator nickname. Both use the same choices, so matching still compares option IDs. Setup, replacement, required answers and scoring retain the existing 5/10/15 behavior. Inventory size, category labels and the removed homepage section are not reintroduced.

The existing hero preview uses the selected cup question HQR051 (P151), which fits its existing cup icon. The stylesheet and visual assets are unchanged.

## Preserved wording difference

HQR029’s creator prompt asks what the creator does first on waking. Its friend prompt additionally says the creator is not in a hurry (`و پەلەی نییە`). This difference is present in the approved upload and remains verbatim to honor “use exactly”. It is recorded for a later owner-directed revision rather than silently corrected.

## Reproduction and evidence

Run `node scripts/import-approved-bank.mjs`, then `node scripts/build-content.mjs` and `node scripts/render-bank.mjs`. The import reads the archived approval, preserves the selected records and retains supplied provenance. It does not read or publish the full archive at runtime.

Eighteen automated tests check import fidelity, fixed source IDs, game lengths, every possible score, answer requirements and actual application event flows through a simulated DOM. Syntax, source-whitespace and content approval checks also pass. Browser rendering was not verified because the required control-browser skill is unavailable. The product remains the private same-device prototype; this update does not add cross-device sharing or server-only answers.
