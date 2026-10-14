# Proposed architecture and API contract

Status: design only. No endpoints or database exist in this milestone.

## Stack

Use one TypeScript application: React through Next.js, PostgreSQL, a maintained authentication provider/library, and server-only validation/data access. This is a pragmatic full-stack portfolio project; separate microservices are unnecessary for the initial scale. Exact versions, database adapter and auth provider remain implementation decisions recorded in ADRs.

Next.js guidance recommends a server-only data access layer with authorization and minimal response objects: [official documentation](https://nextjs.org/docs/app/guides/data-security).

```mermaid
flowchart TD
    C[Creator browser] --> O[Owner routes]
    P[Player browser] --> G[Guest routes]
    O --> A[Authorization and validation]
    G --> A
    A --> S[Scoring service]
    A --> D[Private database]
    S --> D
    E[Reviewed question releases] --> D
```

Browser code never connects using privileged database credentials. Request identity is determined on the server; owner IDs in client input are not authoritative.

## Main records

| Record | Important fields | Boundary |
| --- | --- | --- |
| users | id, auth_subject, display_name, created_at | Auth identity stays private |
| questions | id, type, category | Editorial identity, not a player's answer |
| question_versions | id, question_id, locale, text, options, sources, review_state | Immutable published content |
| quizzes | id, owner_id, mode, lifecycle_state | Owner-controlled resource |
| quiz_versions | id, quiz_id, question snapshots, expiry, reveal_policy | Freeze at publication |
| invitation_tokens | token_hash, quiz_version_id, revoked_at, expires_at | Public play capability only |
| creator_answers | quiz_version_id, question_id, chosen_option_id | Server-private preference key |
| attempts | id, quiz_version_id, invitation_token_id, guest_session_hash, state, result, idempotency_key, payload_hash | Belongs to one guest session; records the invitation used |
| attempt_answers | attempt_id, question_id, option_id (required) | Server-validated submission |
| reports | id, quiz_id, reason_code, state | Limited moderator access |
| deletion_tombstones | resource_id, deleted_at, purge_state | Reapplied after backup restore |

Use database constraints to ensure one answer per question/attempt and one finalized ranked attempt per guest session/quiz version. Foreign keys or equivalent transactional checks must ensure an option belongs to the frozen question version. Use UTC for storage and localized display.

## Proposed route contracts

| Route | Caller | Request / result |
| --- | --- | --- |
| POST /api/owner/quizzes | Authenticated creator | Create draft from approved preference question IDs |
| PUT /api/owner/quizzes/:id/draft | Owner | Save bounded nickname, selected questions and choices |
| POST /api/owner/quizzes/:id/publish | Owner | Validate complete draft; freeze version; issue invitation token |
| GET /api/play/:token | Link holder | Only quiz label, version, expiry, question text/options; no creator choices |
| POST /api/play/:token/attempts | Guest session | Issue attempt bound to quiz version and guest session |
| POST /api/attempts/:id/submit | Same guest session | Submit all question IDs/options and idempotency key; return score |
| GET /api/attempts/:id/result | Same guest session | Return own score and unscored prompt |
| GET /api/owner/quizzes/:id/results | Owner | Bounded paginated participants and scores |
| POST /api/owner/quizzes/:id/close | Owner | Reject further starts/submissions |
| POST /api/owner/quizzes/:id/rotate-link | Owner | Revoke prior invitation; existing starts rechecked at submission |
| DELETE /api/owner/quizzes/:id | Owner, CSRF protected | Revoke access and schedule purge |
| POST /api/reports | Guest or creator | Bounded structured report; no unrestricted uploads |

The UI displays localized messages using stable error codes, e.g. `QUIZ_CLOSED`, `INVALID_OPTION`, `RATE_LIMITED`, `ALREADY_SUBMITTED`. Logs must not echo request payloads.

## Public response example

```json
{
  "quizVersionId": "example-version-id",
  "questionCount": 10,
  "questions": [
    {
      "id": "P001",
      "prompt": "چایەکەم چۆن پێ خۆشە؟",
      "options": [{"id":"a","text":"بێ شەکر"},{"id":"b","text":"شەکری کەم"}]
    }
  ]
}
```

This is a shortened documentation example, not a complete valid quiz. Serialize by an allowlist of fields. Never return database records directly. The creator's `chosen_option_id` must not appear in HTML, hydration data, RSC payloads, public APIs, JSON files, source maps or service-worker caches.

## Submission transaction

1. Authenticate the guest session and confirm it owns the attempt.
2. Apply request/body and distributed rate limits.
3. Validate exact expected question IDs, no duplicates, a legal option ID for every question; reject missing answers and null.
4. Acquire a transaction/row lock or equivalent atomic finalization guard that also serializes closure, deletion and token revocation against submission.
5. Deny access if the quiz or attempt has been deleted. If already finalized with the same idempotency key and payload hash, return the saved result; a changed replay payload conflicts. An exact retry retrieves a result and does not create a new submission, including after closure or expiry while that result is still retained.
6. For an unfinished attempt, check quiz lifecycle, its recorded invitation's revocation and expiry inside the transaction. Do not finalize after any of these invalidate play.
7. Read the private key, compute matches server-side, persist the result and finalize the attempt atomically.
8. Return the minimal result. Default: no item-level creator answers.

## Operational boundaries

Public editorial knowledge answers can be stored in a public GitHub repository: they are not secrets. Real preference answers must never be committed. Keep content import on the server and allow only approved versions into production.

Use no-store responses for private and invitation-based data; do not rely on cache tags alone for isolation. Test two simultaneous users through the actual deployment cache path. Keep preview and production environments separate, with synthetic data only in previews.

Backups, deletion jobs, error monitoring, database privileges, secret rotation and rate-limit persistence are part of deployment acceptance. A frontend mockup cannot implement these guarantees.
