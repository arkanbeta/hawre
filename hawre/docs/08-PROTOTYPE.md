# M2 — private interaction prototype

Updated: 13 October 2026 (Asia/Baghdad). Working name: **هاوڕێ / Hawre**. Content version: **0.4.0**. Application version: **0.6.0**.

## Current user direction

Preserve the approved visual design. Remove the public question catalog, inventory counts, category controls and question-type labels. Use varied option counts, require an answer for each player question, and show the result out of the selected 5/10/15 total. Use the exact selection and wording in the owner-verified upload.

The owner uploaded an edited bank, explicitly said to use it exactly, and confirmed they had verified the questions. Its 58 included items replace the earlier pool, retained in Git history. This is recorded as owner verification of selection and wording, not independent professional certification. See [the import record](10-APPROVED-IMPORT.md).

## Implemented prototype

Home, creator setup, creator answers, review, invitation/handover, player setup, player answers and result. Setup requires a name and 5/10/15 length. The friend must also enter a name; nicknames are allowed. Questions are shuffled from the full bank without visible topic labels. The selected options vary from two to three. Creators see the supplied first-person wording. Friends see the supplied friend prompt with the creator’s name escaped and isolated for mixed-direction text. Both perspectives use the same choices. Replacing a creator question preserves the other answers. Creator Previous preserves choices before preparation. Activating a creator answer advances immediately without an intermediate redraw or delay. A friend answer locks on submission; feedback updates the current card in place, green for a match or red for a wrong selection with the correct choice green. Automatic advancement follows after 1.2 seconds for a match or 2 seconds for a mismatch. Double-clicks and canceled navigation are guarded. Results review is read-only and cannot change the score. Instructions explain this before the choices; no Next button is shown. There is no player unknown/skip choice. The main result shows matches out of the chosen total.

The public bank route and links are removed; a legacy `#bank` link opens Home. The four-card ‘a person, a story’ homepage section was removed in v0.3.1 at the user's request. The homepage hero illustration remains unchanged. Its existing example card now shows the approved cup question HQR051 (P151). Copy now describes answering rather than browsing questions; question transitions move focus to the question heading, and answer-button groups are associated with their instructions. The original palette, typography and homepage illustration are preserved. Question layouts now include 28 matching SVG scenes, and the header/favicon use two overlapping speech bubbles without a square, faces or sun dot. Help retains its presentation, with instructions corrected for the new rules.

The user explicitly requested question images in v0.5; contextual scenes now accompany all questions. The earlier option-image briefs remain editorial references. Invitation copying still copies text only and says the game is played on the same device. No answer-bearing or cross-device quiz link is created. Prototype scope remains visible before handover. Result copy does not introduce trivia or a separate conversation-question bank.

## Architecture at this stage

A dependency-free static application; quiz state exists in module memory. No cookies, localStorage, IndexedDB, network submission, service worker, third-party analytics or advertising are used by the application. Font files and vector assets are served locally with the Site. Host authentication and operational logs are outside this prototype's code.

Production security remains a requirement. Browser-memory answers can be inspected through developer tools and nicknames are unverified. The UI blocks creator routes after preparation and accepts each friend answer once per attempt. A completed result is immutable in the app; starting another friend creates a separate local attempt. These are UX integrity controls, not server-side anti-cheating protection. This milestone does not provide confidential sharing, server-side answer isolation or identity guarantees.

## Verification

- Thirty-one Node tests pass. They cover complete 5/10/15 flows and scores, exact approved content, required names, full-bank replacement, mapped artwork, immediate creator advancement with one redraw, in-place correct/wrong feedback, immutable answer/key/result snapshots, rejected repeat/out-of-order answers, read-only results, route guards, paused feedback in dialogs, stale callbacks, and safe mixed-script/HTML-like names.
- Event-handler tests use a small simulated DOM, not a browser or rendering engine.
- JavaScript syntax and structural content checks pass. All 58 included records carry explicit owner verification, and the recorded-approval check passes. The original upload is unchanged, with its SHA-256 hash checked. All creator/friend prompts and 143 choices match its parsed display text.
- Question scenes and the new logo were rendered with Inkscape and visually inspected as assets; responsive browser layout is not verified by that check.
- Live browser layout/interaction QA was not performed: the required control-browser skill is unavailable. No alternative preview browser was installed or started. Mobile screenshots, screen-reader checks and real-device review remain open.
- No security certification, penetration test, usability study or independent professional language certification is claimed.

See [13-FEEDBACK-AND-LOCKS.md](13-FEEDBACK-AND-LOCKS.md) for current interaction rules and [11-FLOW-AND-ARTWORK.md](11-FLOW-AND-ARTWORK.md) for the previous artwork milestone. The approved copyright notice names **ArkanBeta** in the footer, source `COPYRIGHT` file, README and author metadata; third-party font notices remain intact.

## Next work

Server-backed invitation links and a two-browser flow remain the next engineering milestone. Direct browser QA and review of remaining interface copy are still needed. Documents 02–04 describe the planned production contracts; this static prototype does not implement the proposed server/database architecture.
