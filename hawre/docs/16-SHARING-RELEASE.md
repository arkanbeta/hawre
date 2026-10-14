# Sharing release 0.9.0 — 13 October 2026

The owner approved the account-free release and asked to move forward. This iteration completes the existing F06 mobile-sharing requirement. It preserves the approved layout, colors, illustrations, 58 question texts, account-free access and scoring behavior.

## Experience

- A Sorani “Share” button is available after creation, on active games in “My games,” and in active-game management.
- Supporting browsers open the device’s native share menu immediately from the button press. No recipient is preselected and the site sends no message itself.
- Dismissing that menu leaves the page and clipboard unchanged. A successful native call is not presented as proof that a friend received a message.
- Unsupported or blocked sharing falls back to copying the ordinary invitation. Copy remains a separate explicit action.
- If clipboard access is unavailable, a labeled read-only link opens in a dialog, receives focus and is selected for manual copying. Closing returns focus to the initiating control.
- Repeat clicks do not launch concurrent share operations. Private management links retain their separate copy action and never enter native sharing.

## Data boundary

The share payload contains only a generic Sorani title, a generic invitation sentence and the play URL constructed as `/?game=<id>#join`. It does not use the current address, which may be a management route. It excludes creator/player names, scores, answers and management capabilities. Sharing makes no additional API request and needs no new database migration or permission.

## Verification

54 automated tests pass, including seven added sharing checks: correct selection across saved games, private-capability isolation after recovery, cancellation, unsupported/blocked share fallback, missing/blocked clipboard fallback with focus handling, concurrent-click suppression, and separate private management copying. The existing no-account, scoring, content, API and SQL flows continue to pass. TypeScript, content release validation and the supported production build pass.

The tests use the actual application handlers in a simulated DOM. Native operating-system share menus, real browser focus and mobile layout remain unverified because the supported browser tool is unavailable. No real messages were sent. A device walkthrough remains part of beta validation.
