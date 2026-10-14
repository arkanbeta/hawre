# Product requirements and game rules

Status: product contract revised 12 October 2026 for UX v0.3. A private same-device prototype exists; server-side, sharing and account requirements below are still planned. See 08-PROTOTYPE.md for implemented scope.

## Product promise

Help Kurdish-speaking friends learn small, enjoyable things about one another. A score describes answer matches in one game; it is not a judgment of loyalty, personality, or identity.

## Users and access

| Role | Permissions |
| --- | --- |
| Creator | Create, review, publish, close and delete own quizzes; inspect own results |
| Guest player | Open an active invitation, choose a nickname, submit one ranked attempt per guest session/version, see own result |
| Content editor | Propose and review versioned questions; cannot read private quiz answers |
| Moderator | Inspect reports and restrict reported content through a logged, limited workflow |
| Public visitor | Read the homepage, help and published product policies |

Creator authentication uses a maintained auth system. Guest nicknames are unverified. Clearing cookies or using another device can create a new guest identity; the interface must not promise one attempt per real human.

## MVP scope

| ID | Requirement | Acceptance criterion |
| --- | --- | --- |
| F01 | Complete Sorani experience | All visible labels, validation, help, empty states, errors and share copy are Kurdish |
| F02 | Create a friendship quiz | Select 5, 10 or 15 unique questions; default 10; no knowledge questions in this mode |
| F03 | Automatic question mix | No public question catalog, inventory totals, theme filters or visible type labels; automatically mix daily habits; creator can replace one question without losing other answers |
| F04 | Answer and review | Two to four meaningful choices per question; select one; Back preserves choices; no unknown/skip option; publish is blocked until every retained question is answered |
| F05 | Publish an immutable version | Published question text, options and creator answers are frozen; edits require a new version/link |
| F06 | Share | Copy succeeds or shows a selectable fallback; native share cancellation is not an error; no automatic message sending |
| F07 | Play as a guest | Nickname can be omitted for a generated neutral alias; no email, gender or location required |
| F08 | Score on the server | Client submits question/option IDs only; supplied score, owner ID or answer key is rejected |
| F09 | Result | Lead with matches out of the selected 5/10/15 total and friendly general copy; never label someone a false friend |
| F10 | Creator dashboard | Only owner can read participant results; no private creator answers in guest responses |
| F11 | Quiz controls | Owner can close, rotate the link or delete; expired/closed links reject new starts and submissions |
| F12 | Abuse handling | Players can report a quiz; owner can hide a nickname; reports have defined access and retention |
| F13 | Recovery and errors | Network retry does not create duplicate attempts; failure retains the player's pending answers in memory |
| F14 | Accessible mobile flow | Keyboard operation, readable RTL, visible focus, announced errors and reduced-motion support |

## Explicit scoring contract

- N is fixed at publication: 5, 10 or 15 questions.
- The server awards 1 point when the submitted option ID equals the creator's saved option ID, otherwise 0.
- Every question requires a valid option ID. Missing answers, `null`, unknown/skip values and out-of-range option IDs are invalid submissions.
- The primary result is `matches` out of `N`. Percentage `round(100 * matches / N)` may drive decorative progress but does not replace the denominator.
- No time bonus, speed penalty or differential weighting.
- Ties share the same displayed rank if a later opt-in leaderboard is implemented. MVP uses owner-only result rows, not a global ranking.
- A final submission is atomic and idempotent. Repeating it returns the same attempt result, not a second score.
- Closing or expiring a quiz prevents unfinished attempts from submitting. An identical retry of an already finalized attempt can retrieve its retained result; deletion revokes that access too.
- Practice replay can be added later and must be clearly excluded from ranked results.
- Creator question replacement is a setup action; it is not a player skip.
- Quiz version is frozen when published. Content corrections do not silently re-score existing quizzes.

Example: 7 matches and 3 incorrect answers on a ten-question quiz gives **7/10**. An unanswered question must be completed before scoring.

## State rules

```mermaid
stateDiagram-v2
    [*] --> Draft
    Draft --> Published: Review and publish
    Draft --> Deleted: Owner deletes
    Published --> Closed: Owner closes
    Published --> Expired: Expiry reached
    Published --> Deleted: Owner deletes
    Closed --> Deleted
    Expired --> Deleted: Retention job
```

Closed and expired versions are not reopened in v1. Duplicate a quiz to create a new version. Deletion immediately revokes access; physical and backup purge follow the published retention policy.

## Visibility and retention proposal

- Anyone with a quiz link can access its public questions while active. An unlisted link can be forwarded; it is not confidential sharing.
- Results are visible to the creator and the individual participant only. A later leaderboard requires separate creator enablement and participant opt-in.
- Creator answers remain private by default, even after a player finishes. Any future answer-reveal mode requires a clear creator choice before publication.
- Public link previews contain generic branding, not a creator name, preferences, results or participant names.
- Drafts expire after 24 hours of inactivity. Published quizzes default to 7 days, with proposed options of 1, 7 and 30 days.
- Proposed quiz/attempt purge: 30 days after closure or expiry; owner deletion revokes access immediately and queues purge within 24 hours.
- Proposed operational logs: 7 days, excluding names, answer bodies, cookies and full invitation tokens. Provider logs and backups must be inventoried before publishing these commitments.
- Backup deletion window must be chosen for the actual provider. Restores must reapply deletion tombstones before serving traffic.

These are product requirements to implement and validate, not a live privacy notice.

## Later releases

Separate culture mode; Kurmanji and reviewed Badini presentation; opt-in shared leaderboard; friend-to-friend rematch; curated seasonal packs; editorial admin interface; optional installable PWA. Avoid chat, image uploads, location sharing and unrestricted user-written questions in the first release: they add moderation work without being necessary to the core game.

## Quality goals

- WCAG 2.2 AA as the accessibility target; practical touch targets at least 44 × 44 CSS px.
- At 360 CSS px width, no horizontal page overflow; question text must wrap naturally.
- Support mixed Kurdish/Latin nicknames, 200% zoom and logical RTL navigation.
- Provisional performance targets: LCP ≤2.5 s and INP ≤200 ms at the 75th percentile of real mobile visits, once sufficient field data exists. These are targets, not measured results.
- Core play should work without loading ads, remote fonts or large images. A failed optional asset must not block answering.
- Track only aggregate funnel events needed to learn whether people finish and share; never include answers or names in analytics.

## Small usability study

Recruit 5–8 consenting Kurdish-speaking testers after the prototype. Ask them to create a five-question quiz, share it with a test participant, finish it, understand who can see results and close it. Record task completion, mis-taps, misunderstood Kurdish wording and privacy comprehension. These are proposed interviews; none have occurred yet.
