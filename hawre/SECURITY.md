# Security status

Hawre 0.10.0 implements account-free creation and play with server-backed scoring. Public visitor access is explicitly requested by the owner. The older threat model in `docs/04-SECURITY.md` records the foundation; `docs/15-NO-ACCOUNT-RELEASE.md` records the current access model and overrides the mandatory-account behavior in release 14.

## Implemented boundaries

- New games belong to a random HttpOnly/Secure browser cookie, with only its hash used in ownership records. Every management operation checks browser ownership or an explicit grant for that one game. Optional platform identity preserves original access to legacy account-created games; it is never required to create or play.
- Guest attempts require both a random attempt ID and the browser's random HttpOnly/Secure/SameSite cookie. The database stores a SHA-256 session hash.
- A private management link contains a separate 192-bit capability. Issuance requires management authorization. Redeeming it requires a same-origin POST and grants only that game to the current browser; keys are stored as SHA-256 hashes. The key is in a URL fragment (not a server request URL), then removed from the address. It is never present in invitation responses or localStorage. Anyone with this private link can manage the game, as stated in the UI.
- Device sharing constructs only the public play invitation from its game ID. It never shares the current management URL, private capability, names, answers or scores. Private management copying is separate.
- Game and attempt IDs contain 192 bits of cryptographic randomness. Invitation URLs contain no creator key or session secret.
- Questions are snapshotted on creation. Guest responses expose the correct choice only for questions already committed in that guest's attempt.
- SQL batches atomically create games and commit answers, with unique constraints for creation requests, game/session attempts and attempt/question answers. Duplicate retries are idempotent; changed replays conflict.
- The server validates names, lengths, IDs, option membership, question order and game lifecycle. Scores are computed from stored answers; supplied scores and unexpected fields are rejected.
- Mutations require a matching Origin and JSON where a body is expected. Dynamic responses are private/no-store, with a restrictive CSP and no CORS permission.
- D1-backed rate limits cover creator creation, guest starts and answers. When the platform supplies a network address, only a hashed, window-specific rate key is stored. Body size and per-game/per-owner limits bound resource use.
- Closing rejects new answers; deletion cascades to question keys, attempts and answers. Expiry is enforced at access/submission and cleanup is request-triggered.

## Limits

An anonymous cookie is not proof of a person's identity. Clearing cookies, using another browser or sharing a revealed answer can bypass simple repeat-attempt rules. Immediate answer feedback is intentional and user-approved; perfect anti-cheating is not promised. Nicknames are unverified. The owner can view participants' names and scores, not a public leaderboard.

The tests run production SQL against SQLite and actual UI handlers in a simulated DOM. Proxy identity behavior for legacy games, mobile/browser layout and accessibility require live verification. Backups, operational logs and restore retention are controlled by the hosting provider; no exact backup purge guarantee or restore drill is claimed.

Before a wider beta, finish real-device testing and set up a private security-reporting contact. Do not put participant data, private invitation links, credentials or working exploit details in public issues. No independent penetration test or security certification is claimed.
