# Security design and verification plan

**Superseding implementation record:** `14-SERVER-RELEASE.md` and the repository `SECURITY.md` describe release 0.7.0. This is the original planning baseline. The owner subsequently required explicit nicknames and correct-answer feedback after each committed guess; those approved decisions replace the baseline's omitted-name fallback and default-score-only assumptions below.

Security is an engineering and maintenance process. “Fully secure” cannot be guaranteed. This foundation defines controls and tests; it is not an audit of an implemented product.

## Assets and attackers

Protect creator preference answers, participant results, owner sessions, guest attempt capabilities and service availability. Assume a player can inspect every browser response, edit requests, automate retries, forward links, choose misleading nicknames and clear cookies. Also consider accidental data exposure through logs, caches and analytics.

## Threat-to-test matrix

| ID | Threat | Required control | Release test |
| --- | --- | --- | --- |
| S01 | Answer key appears in the browser | Server-only key storage and response allowlists | Inspect HTML, scripts, hydration/RSC, APIs, errors and caches; no creator key before or after default-score submission |
| S02 | Player opens another owner's results | Per-object ownership checks on every owner route | User B requests User A's resources and mutations: no disclosure or change |
| S03 | Player steals another attempt result | Random attempt ID plus session binding | Different guest cookie cannot read, modify or finalize an existing attempt |
| S04 | Forged score or mass assignment | Strict request schema; server-computed result | `score:100`, `owner_id`, extra fields, foreign question IDs and invalid option IDs are rejected |
| S05 | Concurrent or replayed submissions | Transactional finalization and idempotency | Concurrent duplicate requests create one finalized attempt; changed replay payload conflicts |
| S06 | Guessable invitation links | At least 128 bits of cryptographic randomness; revocation; bounded lookup rates | Malformed tokens fail safely; revoked tokens cannot start or submit |
| S07 | Nickname XSS or hostile text | Plain-text rendering, limits, contextual escaping; CSP | Script/HTML nicknames display inertly; no injected navigation or markup |
| S08 | CSRF/session theft | HTTPS; HttpOnly, Secure, appropriate SameSite cookies; CSRF/origin controls | Cross-origin state-changing requests fail; logout invalidates session; no tokens in localStorage |
| S09 | Quiz spam and scoring oracle | Distributed per-session, per-quiz and network rate limits; minimal feedback | Limits work across app instances; UI receives a localized retry message |
| S10 | Private data leaks through cache/logs | No-store private data; redacted logs; no answer analytics | Two-session cache test; inspect synthetic traces for names, keys and full tokens |
| S11 | Closing/expiry race | Recheck lifecycle within submission transaction | An attempt started earlier cannot finalize after closure/expiry/revocation |
| S12 | Deleted quiz still accessible | Immediate revocation; deletion jobs and restore tombstones | Old links, attempt links and cached responses fail; restored backup reapplies deletion |
| S13 | Misleading leaderboard identity | Nickname-only wording; owner-only default; report flow | No “verified friend” implication; no public participant list without explicit opt-in |
| S14 | Dependency or deployment compromise | Version locks, least privilege, secret scanning, patch process | Build reproducible; no secrets committed; relevant vulnerability findings resolved |

Reference principles: [OWASP ASVS](https://owasp.org/projects/asvs), [object-level authorization](https://api-security.owasp.org/editions/2023/en/0xa1-broken-object-level-authorization/), [property-level authorization](https://api-security.owasp.org/editions/2023/en/0xa3-broken-object-property-level-authorization/). Map applicable ASVS 5.0.0 requirements to evidence during implementation; do not claim blanket compliance.

## Honest limits

A public invitation can be forwarded. An anonymous guest cookie does not establish a human identity. Repeated accounts or new devices can bypass simple repeat-attempt rules. Even aggregate scores can leak information through repeated carefully changed guesses. No unrestricted anonymous quiz can promise perfect anti-cheating. Limit feedback and request volume, and avoid collecting sensitive preferences.

A culture quiz's factual answers are intentionally public editorial content. Its integrity goal is correct scoring and fair UX, not hiding public facts from someone who reads the GitHub repository.

## Minimal-data defaults

Do not request telephone numbers, gender, exact birth date, contacts, precise location, religion or political affiliation for gameplay. Do not use scraped friend lists. User-entered nicknames can still be personal data; never advertise “we collect no data” if names, choices, sessions or logs exist.

Use neutral generated aliases when a nickname is omitted. Accept Unicode names with a bounded grapheme count, not an ASCII-only rule. Reject control characters that can spoof direction; preserve legitimate Kurdish letters and shaping. Combine text limits with a byte-size limit. Avoid recording IP addresses in application content tables. Any network-based abuse key is restricted operational data, not an anonymous identity claim.

## Release prerequisites

- Resolve intended age range and launch markets; review applicable privacy/child-safety requirements for that actual scope.
- Publish accurate Kurdish privacy, help, community rules and deletion information based on implemented behavior.
- Verify rate limits, auth, CSP, database permissions and caching in the deployed environment.
- Perform meaningful security integration tests and an independent review of authorization and answer exposure before a public beta.
- Configure incident reporting and a real private security contact before enabling public issue submission for vulnerabilities.
- Set patch ownership, backup/restore procedures and monitoring alerts.

No legal compliance claim is made in this document, and no country-specific age threshold is assumed.
