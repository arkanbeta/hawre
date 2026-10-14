# Immediate creator answers and final friend submissions — v0.6

Updated 13 October 2026 (Asia/Baghdad). Application v0.6.0; content remains the unchanged owner-approved v0.4 selection.

## Interaction changes

- A creator's answer advances immediately. The app no longer redraws the same question in a selected state and waits before showing the next one. Question pages no longer replay the page-entry animation. Creator Previous and review edits remain available until preparation.
- Preparing the game freezes its creator choices and prevents UI navigation back to editable creator screens. A friend's attempt snapshots the question IDs, valid options and creator key.
- Friend submissions are accepted once, in order. Invalid, repeated, stale and out-of-order submissions do not affect the attempt. The selected answer locks before feedback appears.
- Feedback mutates the displayed card in place, without rebuilding the page. A match gets green and a check. A mismatch gets red and a cross on the selected option, while the creator's choice gets green and a check. Kurdish labels and a live status explain the result without relying on color alone.
- Correct feedback remains for 1.2 seconds; wrong-answer feedback remains for 2 seconds so the correct answer can be read. The next question or results then appears. Help/privacy dialogs pause this timer; closing the dialog resumes a full reading interval. Explicit navigation cancels a timer, and returning resumes at the first unanswered question. Stale callbacks cannot advance another question or attempt.
- Friends have no Previous/edit action. Results offer read-only review, listing the selected answer and the creator's answer where different. UI routes, browser history, stale controls and repeated joins cannot reopen submitted answers. Another player explicitly creates a fresh attempt and requires a new name. Reset remains a separate confirmed action.

The result is a frozen snapshot, calculated once when all answers are submitted. These local controls protect normal game flow. Browser developer tools can still inspect or alter a static application; production anti-cheating and answer secrecy require the server milestone described in the security plan.

## Branding and attribution

The new original `mark-dialogue.svg` combines two overlapping speech bubbles in forest green and pomegranate, with an ivory interior. It has no enclosing square, faces or yellow dot. The header and favicon use the same fresh asset filename. The homepage hero, question illustrations, palette and typography remain unchanged.

At the owner's direction, **ArkanBeta** is the exact author attribution in the footer, source `COPYRIGHT`, README and metadata. Third-party font notices are preserved. The earlier attribution proposal is recorded as applied in document 12.

## Verification and limits

Thirty-one Node tests pass. The app-handler harness exercises complete 5/10/15 games; mandatory names; replacement through all unseen alternatives; immediate single-render creator navigation; in-place correct/wrong feedback; keyboard-style activation; repeated/stale answer rejection; paused dialogs; navigation/reset cancellation; creator-route and completed-score guards; read-only review; and fresh-player attempts. Pure-state tests verify immutable snapshots, key isolation and refusal of duplicate/out-of-order submissions. Existing tests verify exact content and artwork coverage.

Syntax checks, structural/recorded-approval validation and Git whitespace checks pass. The new logo was rendered using Inkscape and visually inspected. This is asset verification, not page-layout verification. The required control-browser skill is unavailable, so no browser preview or alternative browser path was used. Real browser layout, timing perception and screen-reader announcements still need direct review.

The Site remains owner-private and same-device. This release does not introduce cross-device invitations, accounts, persistent storage or server-side answer protection.
