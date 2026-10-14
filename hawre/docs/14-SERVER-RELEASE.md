# Server release 0.7.0 — 13 October 2026

**Superseded access model:** Release 0.8 removes the account requirement and enables public visitor access at the owner’s explicit request. See `15-NO-ACCOUNT-RELEASE.md`; this file is the historical 0.7 record.

## Scope

Replaces the same-device prototype with the supported Vinext/Cloudflare Worker runtime and D1 persistence. Retains the existing Site ID, owner-private access, approved visuals, exact content bank, 5/10/15 setup, randomized full-bank replacements, required names, immediate creator advance and locked red/green friend feedback.

## User journey

1. A creator signs in through ChatGPT, enters a nickname, chooses the game length and records preferences.
2. Review remains editable until saving. An idempotent create request writes an immutable game and question snapshot.
3. The invitation is `/?game=<random-id>#join`. It contains no answers or owner secret.
4. A friend who can access the Site enters a nickname and receives one attempt bound to the current browser cookie.
5. Each answer is validated, committed and scored before that answer's correct choice is revealed. Repeated identical submissions return the same state; different answers at a committed position are rejected.
6. Refresh or reopening the same link in the same browser resumes the next unanswered question. Completed results and review are read-only.
7. The authenticated owner opens “یارییەکانم” to copy links, view results, close a game or confirm deletion.

The current hosting policy permits only the owner to reach the Site. Application-level links and guest APIs are implemented; external distribution awaits an explicit access change. No public access change or external message sending is included in this release.

## API

| Method | Path | Boundary and response |
| --- | --- | --- |
| GET | `/api/session` | Platform sign-in state; safe sign-in paths; secure guest cookie |
| GET/POST | `/api/owner/games` | Signed-in owner's list / create with strict request schema |
| GET | `/api/owner/games/:id/results` | Owner-only participant scores; 50 per page |
| POST | `/api/owner/games/:id/close` | Owner-only closure |
| DELETE | `/api/owner/games/:id` | Owner-only cascading deletion |
| GET | `/api/games/:id` | Active invitation; questions without key; only this session's attempt |
| POST | `/api/games/:id/attempts` | Required nickname and guest cookie; one attempt per game/session |
| GET | `/api/attempts/:id` | Session-bound committed attempt state |
| POST | `/api/attempts/:id/answers` | Session-bound, sequential, immutable answer commit |

All dynamic responses use `Cache-Control: private, no-store, max-age=0`. Cookie: `__Host-hawre_guest`, 30 days, Secure, HttpOnly, SameSite=Lax, Path=/. No custom login service or client-side auth credential is introduced.

## Data and retention

Tables: `games`, `game_questions`, `attempts`, `attempt_answers`, `rate_limits`. Owner IDs are stable Site-scoped platform IDs; emails are not stored or returned to guests. Stored nicknames are displayed with contextual HTML escaping. No advertising analytics or third-party runtime scripts were added.

Games expire after 30 days. On session requests, cleanup deletes up to 100 games more than one day beyond expiry and 100 expired rate rows. Idle sites do not perform scheduled purges. Explicit deletion removes all dependent live rows immediately through foreign-key cascades. Hosting backups and operational logs have separate retention.

Limits: 20 unexpired games per creator, 30 create requests per day, 500 attempts per game, 12 new attempts per guest session/hour, 80 answer requests per session/minute. Optional network limits use a hashed scope/window/address key (1000 API requests/10 minutes and 120 session requests/hour). These bounds are abuse controls, not verified human identity.

## Verification evidence

- 42 passing Node tests: immutable approved content; local artwork; unique selection and exhaustive replacements; required names; three game lengths across independent sessions; immediate creator advance; red/green feedback; read-only review; refresh recovery; lost-save/answer retry; owner dashboard and lifecycle controls.
- API tests execute production SQL against real SQLite, including transaction rollback behavior, uniqueness, authorization, session isolation, key projection, invalid input, Origin validation, body limits, simultaneous answer conflicts, saved-score recomputation and cascading deletion.
- Content release validation, TypeScript checking and the maintained Sites production build pass.
- Build produces the root HTML route and `/api/:path+`, plus the original public assets, for a D1-backed Worker.

Not verified by these tests: live browser rendering, hosted sign-in/redirect behavior, real mobile devices, screen readers, distributed platform behavior, backup restore or independent security review. No supported browser tool was available, so no preview/browser workaround was used.

## Remaining release work

- Verify hosted authentication and real devices with the owner; enable the chosen Site audience before sending friends invitations.
- Finish native Sorani review of the new management/error/privacy text (question wording remains owner-approved).
- Prepare a separate GitHub repository if requested; no GitHub copy or push has occurred.
- Establish monitoring, private issue reporting and provider-backed restore procedures for a wider beta.
