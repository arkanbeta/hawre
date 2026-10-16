# هاوڕێ | Hawre

A Sorani Kurdish friendship game by **ArkanBeta**. Creators choose 5, 10 or 15 questions, record their preferences, and share an invitation. Friends play on their own devices, with their answers and scores saved on the server.

## Current release — 0.10.0

The ivory, green and pomegranate design, dialogue logo, homepage illustration and question scenes are preserved. Homepage and game copy are simplified at the owner’s request. The 58 approved questions retain their wording except the recorded P151 cup correction. There is no question catalog, inventory count, topic picker or skip answer in the product.

- Creators enter a required nickname and review answers before saving. No account, email, password or ChatGPT login is required.
- Each saved game has a random invitation link and a frozen question/answer snapshot in D1. The creator key is never included in an unanswered guest question response.
- A friend enters a required nickname. A secure, HttpOnly cookie binds one attempt per game to that browser session.
- Moving between questions preserves the current scroll position; entering a different screen still starts at its top.
- Choosing a creator answer advances immediately. A friend answer is committed first; then green/red feedback reveals the correct answer for that submitted question only. Submitted answers cannot be changed.
- Server scoring uses the chosen 5/10/15 denominator. Refresh resumes a saved attempt or shows the saved result. Retrying interrupted saves and answers does not duplicate games or points.
- “یارییەکانم” remembers this browser’s games and private participant results. A separate private management link restores access from another device; anyone holding that link can manage that one game. Creators can close invitations or confirm deletion of a game and its dependent records.
- Share opens the device’s share menu when supported. Cancellation is silent; unavailable sharing falls back to copying or a focused selectable link. Only the ordinary invitation goes into the share menu.
- Games expire after 30 days. Bounded cleanup removes games more than one day past expiry when the session endpoint is used; this is request-triggered cleanup, not a scheduled exact-time purge.

**No-login public access:** the owner explicitly requested an account-free experience for creators and friends. Release 0.8 removes the application login gate and is published with public visitor access. Management actions remain protected by the creator browser or a private per-game capability; the invitation link alone does not grant management access.

Live Site: https://hawre-dostan.netshopku.chatgpt.site

## Verification

56 automated tests pass, including separate creator/guest session flows for all game sizes, real SQLite execution of the production SQL, answer-key projection, object ownership, duplicate and concurrent requests, interrupted-response retries, lifecycle controls and cascade deletion. TypeScript, content release validation and the supported production build pass.

The DOM harness runs the actual application handlers with the actual API and SQL using simulated DOM nodes; it does **not** verify browser layout, native keyboard behavior, screen-reader announcements, real mobile devices. Browser QA remains pending because the supported browser tooling is unavailable. No penetration test or security certification is claimed.

See [the owner guide](OWNER-GUIDE.md), [the cleanup release](docs/17-CLEANUP-AND-SOURCE.md), [the sharing release record](docs/16-SHARING-RELEASE.md), [the account-free release record](docs/15-NO-ACCOUNT-RELEASE.md) and [security status](SECURITY.md) for boundaries and remaining work.

## Development

Node.js 22.13+ and the pinned package manager are required. In managed Sites environments use the Sites installation, build and publication helpers. Do not replace managed preview infrastructure when the supported browser tool is unavailable.

```sh
node scripts/validate-content.mjs --release
node scripts/build-content.mjs
node scripts/build-artwork.mjs
node --test tests/*.test.mjs
npm run typecheck
npm run build
```

The integration tests use `node:sqlite`; Node.js 24 is used for current verification. `npm run dev` uses the maintained Vinext starter. The repository's `.openai/hosting.json` binds D1 as `DB`. Sites provisions the database and applies the committed Drizzle migration on deployment. Generate additional schema migrations with `npm run db:generate`; never edit applied migration history.

## Files

| Path | Purpose |
| --- | --- |
| `web/index.html`, `public/app.mjs`, `public/styles.css` | Sorani RTL interface and remote game flow |
| `public/remote.mjs` | Same-origin API client, saved-attempt projection and Kurdish errors |
| `public/assets/`, `public/artwork.mjs` | Existing local fonts, logo, hero and question scenes |
| `content/questions.ckb.json` | Canonical owner-approved wording and provenance |
| `public/questions.mjs` | Public question/choice projection; no participant answers |
| `app/route.ts`, `app/api/[...path]/route.ts` | HTML shell, platform identity and Worker API integration |
| `server/api.mjs`, `server/http.mjs` | Authorization, persistence, scoring and request security |
| `db/schema.ts`, `drizzle/` | Schema and immutable deployment migrations |
| `tests/` | Content, selection, artwork, interface and API/SQL checks |

The earlier discovery and prototype documents are historical. Current behavior is described above and in release records 15–17. Record 14 describes the superseded account requirement. In particular, the approved behavior requires nicknames, reveals correct answers after each committed guess, and locks creator keys once an invitation is saved.

## Browser access and recovery

The secure HttpOnly cookie remembers games in the creator browser for up to 30 days. Save the private management link before changing devices or clearing cookies. Share the ordinary invitation with friends; keep the management link private. It authorizes results, closure and deletion for that game. Its random key appears in a URL fragment, is removed from the address on opening, and is stored only as a hash in the database. No raw key is saved in localStorage.

New games do not require an identity provider. Existing account-created games remain accessible to their original already-signed-in owner without exposing or reassigning them. Such an owner can generate a private management link for future account-free recovery.

## Source and attribution

This implementation is synchronized to the Site's managed source repository. It has not been pushed to a separate GitHub repository. A sanitized source ZIP can be prepared with `python scripts/export-source.py /absolute/path/Hawre-Source.zip` after synchronization. It excludes live Site identity, credentials, deployment state, Git history and runtime data. See [OWNER-GUIDE.md](OWNER-GUIDE.md) for editing and GitHub handover.

The visible footer shows **arkanbeta**, linked to the owner's WhatsApp contact. See OWNER-EDITING-GUIDE.md for the local editing and publishing workflow. Copyright © 2026 **ArkanBeta** remains in the source. See [COPYRIGHT](COPYRIGHT). Noto Sans Arabic uses the SIL Open Font License in `public/assets/FONT-LICENSE.txt`. No general public reuse license has been selected. The question wording is supplied and approved by the owner; its provenance is retained without claiming an independent rights audit.
