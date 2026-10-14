# Account-free release 0.8.0 — 13 October 2026

The owner rejected the added ChatGPT sign-in screen and requested the reference-style experience with no accounts for creators or players. This release removes that screen and the site-wide visitor login wall. The approved visual design, exact questions, drawings, names requirement and quiz behavior are preserved.

## Experience

- Enter a nickname, choose 5/10/15 questions, answer and share the invitation. No email, password, account or ChatGPT login.
- “My games” remembers quizzes in the current browser using the existing necessary secure cookie.
- A secondary, clearly labeled private management link lets the creator return from another device. The UI says to keep it private and explains that a holder can view results or delete the game.
- Ordinary invitations still grant play only. Submitted answers and scores remain locked on the server.

## Access boundary

New `owner_id` values contain a browser-session hash prefix. Creator endpoints check that owner or a `game_managers` grant. Old platform-owned games remain accessible only to their already-signed-in original owner or someone they explicitly grant a management capability to. No legacy data is automatically transferred to anonymous visitors.

An authorized manager can POST `/api/owner/games/:id/management-link` to issue a 192-bit random key. Only its SHA-256 hash is stored in `game_access_keys`. The private URL is `/#manage/<id>/<key>`. The key never appears in server request URLs or referrers; the client removes it from the address/history immediately, then POSTs it in JSON to `/api/owner/games/:id/access`. A correct key grants that game to the current HttpOnly browser cookie. Raw keys are not stored in localStorage, logged by application code, returned in public invitation data or placed in the invitation link.

The grant is per game, not an account or permission to every quiz. Losing both the cookie and private link loses management access. Anyone holding the private link has management authority; there is no claim of verified human identity. Capability access lasts until deletion/cleanup of its game. Delete cascades to keys and grants as well as questions, attempts and answers. New network-based creation limits supplement existing browser/API rate limits.

## Migration

`0001_lonely_owl.sql` adds `game_access_keys` and `game_managers`. The deployed initial migration remains unchanged. No existing quiz is deleted or reassigned by the migration.

## Verification

47 automated checks cover the existing game flow plus account-free setup/dashboard, browser ownership isolation, private-link recovery in an independent browser session, removal of the raw key from the address, invalid-key denial, per-game scope, exclusion from public responses, cookie-loss recovery, cascade deletion and legacy ownership preservation. The tests execute the actual API SQL against SQLite and real UI handlers against a simulated DOM. TypeScript, content checks and the supported Worker production build are release checks.

Live browser/mobile layout and accessibility remain unverified because supported browser tooling is unavailable. Public HTTP checks are performed after access is enabled; these do not substitute for a real mobile/browser walkthrough.
