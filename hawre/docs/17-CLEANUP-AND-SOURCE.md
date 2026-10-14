# Owner cleanup and source handover — 0.10.0, 14 October 2026

The owner requested a simpler visible experience, correction of “mug” to “cup,” an explanation of hosting and source ownership, a GitHub copy, and a fix for mobile scrolling between questions.

## Implemented changes

- The footer shows only `ArkanBeta`; its copyright symbol, year and reservation text are removed. `COPYRIGHT` remains in the source, with the font-license path corrected.
- The homepage keeps its main “How much do your friends know you?” heading, illustration, sample question and actions. The introductory line, descriptive paragraph, extra slogans, repeated instruction strip and yellow heading underline are removed. Header/footer taglines are also removed.
- Game setup is one compact form with a required name and 5/10/15 choices. Repeated descriptions, recommendation text, duplicate counts and the explanatory sidebar are removed. Question and review instructions are shortened while required validation, the submitted-answer lock notice and private-management guidance remain.
- The owner’s P151/HQR051 option-b correction changes `ماگەکە` to `کووپەکە`. The original uploaded file stays intact. The change is recorded in approval metadata and preserved by the import tooling. Content version is 0.4.1; new game rows store that version. Existing saved games retain their immutable snapshots.
- Question transitions capture scroll coordinates before replacing the question DOM, restore those coordinates after rendering, and focus the heading with `preventScroll`. This applies to creator answers, Previous, replacements, and friend feedback auto-advance. Moving to review/results or another page still starts at the top. Closing a dialog also avoids a focus-induced scroll.
- `OWNER-GUIDE.md` explains hosting, source files, editing, management, GitHub and answer privacy. `scripts/export-source.py` prepares a separate source snapshot without production identity, dependencies, Git history or live data. A GitHub connection is needed for an actual push; no push is claimed by creating the ZIP.

## Verification

56 automated tests pass, including two new scroll regressions and the existing answer-key exclusion, cookie/owner isolation, immutable scoring, capability recovery and sharing checks. Scroll tests execute the shipped handlers and simulate a DOM replacement resetting scroll so they verify restoration as well as removal of the old top reset. Content approval, TypeScript and production build checks pass.

The original upload hash and all question wording except the explicitly approved cup correction are verified. Logos and question/hero artwork are unchanged. No migration or production-player data change is needed.

Real browser/mobile layout and native scroll behavior have not been retested because supported browser tooling is unavailable. The user's reported scroll cause was confirmed in source and corrected; the handler tests do not substitute for a device walkthrough. No independent security audit or cheating-proof guarantee is claimed.
