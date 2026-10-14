# Required names, full-bank replacement and direct answers — v0.5

Updated 13 October 2026. Content remains the owner's unchanged v0.4 selection. The user explicitly requested mandatory names, more varied replacement questions, question illustrations, direct advancement on answer selection, and a different logo.

This is the historical v0.5 record. The 200 ms creator delay, friend Previous/result edits and two-friend sun logo described below were superseded by [v0.6 feedback and answer locks](13-FEEDBACK-AND-LOCKS.md). Full-bank replacement, required names and question scenes remain current.

## Behavior

- Creator and player must enter a name before proceeding. Unicode letters and numbers are accepted; nicknames are fine. Empty, whitespace-only, control-only and punctuation-only entries do not proceed. Inline Kurdish errors focus the relevant field. Names remain bounded and HTML-escaped. This is display-name validation, not identity verification.
- Games shuffle the full bank and take 5, 10 or 15 unique questions. The previous replacement algorithm preferred the current category, explaining the reported cycling through two or three alternatives. It is removed.
- A game tracks all initially selected and subsequently offered question IDs. Replacements draw randomly from the whole unseen pool while excluding every active question. After the whole bank has been offered, a fresh cycle starts with a short Kurdish notice; active questions are still excluded. No inventory total or category control appears in the interface.
- Native answer buttons replace the answer-radio/Next sequence. Activating a button records the choice, shows a 200 ms selected state, and advances. Keyboard users activate these buttons with Enter or Space; merely focusing an answer does not choose it. Instructions announce automatic advancement before the controls.
- Previous preserves the earlier choice. Clicking an already selected answer advances normally. Navigation, replacement, reset and dialogs cancel pending advancement. Transition locking, question IDs and double-click guards prevent accidental extra answers.
- The last creator answer opens editable review. The last friend answer opens results. A result-screen back action permits correcting the last answer and earlier answers via Previous, then recomputes the result. No extra Next action is required.

## Art direction

Twenty-eight original local SVG scenes cover all 58 active questions. Food, tea, sleep, phone habits, films, plans and friendship use the homepage's forest green, ivory, pomegranate, muted gold and textile accents. Artwork is contextual and static, not derived from a selected answer. The text choices remain complete without images, and empty alt text avoids redundant announcements for decorative scenes.

Question artwork appears beside the prompt on wider screens and as a compact illustration beneath it on narrow screens. Existing homepage artwork, typography and color tokens remain intact. A new symmetric mark depicts two friends under a small sun; the same asset is used for the header and favicon. It has a fresh filename to avoid retaining an old cached favicon.

`scripts/build-artwork.mjs` generates the SVG files. `dist/artwork.mjs` maps stable production question IDs to scenes independently of the approved wording. No third-party images, external image requests or new runtime dependencies were introduced.

## Verification

Twenty-five Node tests pass, covering mandatory names, exact approved content, complete 5/10/15 flows, every attainable score, all 48 replacement alternatives in a ten-question game, a second replacement cycle, double-clicks, stale events, canceled transitions, Previous, review edits, final-answer correction, safe names and every artwork path.

JavaScript syntax, content approval validation and source-whitespace checks pass. All generated SVGs render through Inkscape; a contact sheet and the new logo were visually inspected. That is asset verification, not browser layout QA. The required control-browser skill is unavailable, so no preview server or alternate browser automation was used. Real browser rendering and assistive-technology behavior remain unverified.

The site remains an owner-private same-device prototype. Server-backed invitation links, server-only answers and production abuse controls remain separate engineering work.

## Accessibility reference

W3C's [Understanding On Input](https://www.w3.org/WAI/WCAG22/Understanding/on-input.html), consulted 13 October 2026, explains why context changes should be predictable and described in advance. This informs the explicit instructions and action-button interaction; no claim of complete WCAG conformance is made.
