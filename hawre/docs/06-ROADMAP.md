# SDLC roadmap and implementation backlog

**Current status, 14 October 2026:** Release 0.10 simplifies owner-requested copy, corrects the cup wording, preserves scrolling between questions and prepares the source handover. Release 0.9 added native device sharing and accessible copy fallbacks. Browser ownership and private per-game management links replace mandatory sign-in. All 56 automated tests pass; browser/mobile validation, report handling and wider beta operations remain unfinished. See `15-NO-ACCOUNT-RELEASE.md`, `16-SHARING-RELEASE.md` and `17-CLEANUP-AND-SOURCE.md` for current behavior. Mandatory authentication in older planning documents is superseded and must not be reintroduced.

## Delivery method

Use short iterations with a demonstrable result and an explicit exit criterion. Research can continue as new regions and languages are added; it must not hold the core friendship flow indefinitely. Time estimates depend on developer availability and are not committed here.

| Milestone | Output | Exit criterion | Current status |
| --- | --- | --- | --- |
| M0 Discovery | Reference audit, product scope, sources and assumptions | Evidence and unknowns documented | Complete for the starter scope |
| M1 Requirements/design | Rules, data model, threat model, approved UI and 58 questions | Owner decisions recorded | Design and exact question selection approved; independent interface-copy review pending |
| M2 Interactive prototype | Mobile Sorani flow and desktop adaptation | Core tasks tested with 5–8 volunteers; copy revised | Implemented and preserved; volunteer/device review not performed |
| M3 Secure vertical slice | No-account creator saves a quiz; another browser plays; server scores | Independent-session flow and key-isolation tests pass | Implemented; automated and public HTTP flows pass |
| M4 MVP | 5/10/15 games, sharing, dashboard, expiry, reports and deletion | Functional, accessibility and security gates pass | Core game and sharing implemented; reporting and live accessibility/device review pending |
| M5 Controlled beta | Deployment, accurate policies, monitoring and backups | Restore drill, independent review and real-device testing complete | Public deployment and current behavior notices complete; operations and device review pending |
| M6 Growth | Additional locales, cultural mode, seasonal packs | Each addition has reviewed content and measured demand | Future scope; no additions authorized by this release |

## Implementation work and remaining evidence

| ID | Work item | Depends on | Completion evidence |
| --- | --- | --- | --- |
| H01 | Preserve the owner's exact 58 approved preference questions | Owner selection | Complete; owner approval and unchanged wording recorded in release 10 |
| H02 | Implement tokens, typography and RTL shell | UI direction | Screens at 360, 768 and 1280 CSS px |
| H03 | Build create/answer/review prototype | H01–H02 | Keyboard and mobile walkthrough |
| H04 | Run usability sessions and fix observed confusion | H03 | Short findings and issue links |
| H05 | Set up TypeScript app, migrations and account-free browser ownership | Stack ADR and no-account revision | Complete; managed source, dependency lock and migrations retained |
| H06 | Implement frozen quiz versions and private creator key storage | H05 | Owner A/B isolation tests |
| H07 | Implement public invitation DTO and guest attempt binding | H06 | Browser-response key-exposure test |
| H08 | Implement atomic scoring and replay protection | H07 | Known-score, invalid-ID and concurrency tests |
| H09 | Implement sharing and private results | H08 | Implemented; independent-session and share-fallback tests pass; native device sharing unverified |
| H10 | Implement expiry, closure, deletion and report handling | H09 | Race and purge tests |
| H11 | Add distributed rate limits, cache isolation, logs and headers | H07–H10 | Deployment-level verification |
| H12 | Review remaining content and product policy copy | Editors + implemented behavior | Content release check passes |
| H13 | Security, accessibility and real-device beta review | H11–H12 | Findings resolved and documented |

The H02–H04 browser, accessibility and volunteer evidence remains pending. H06–H08 pass API/SQL and application-handler tests. H10 expiry/closure/deletion and H11 rate limits/cache/headers are implemented; report handling and operational monitoring are still pending. H12 questions are owner-approved and account-free privacy copy reflects current behavior. Provider backups and restore procedures have not been exercised. Do not substitute simulated DOM or HTTP checks for live browser evidence.

The next beta work is a real-device walkthrough of creation, native sharing, friend play, result recovery and private management. Supported browser tooling is currently unavailable. Reporting needs an actual review owner and private contact; do not add a report control that nobody can process. GitHub source export is now requested and prepared; a direct GitHub push awaits connection. A custom domain and growth features remain separate future work unless requested.

## GitHub structure and contribution workflow

Use issues for requirements and bugs, pull requests for bounded changes, and ADRs for important decisions. Keep `main` deployable once the application exists. Add CI for formatting, type checks, content validation, scoring/auth integration tests and a production build. Pin third-party workflow actions to reviewed commit SHAs at setup time.

Each PR explains the problem, behavior change, relevant requirement IDs and verification. Screenshots may show synthetic data only. Never paste real quizzes, access tokens, private results or production logs into issues.

Add a README demo link only when it exists. Record actual completed work, not planned features, in release notes. Choose a license and set a private vulnerability-reporting channel before publishing the repository.

## Definition of done for the MVP

The app can complete the full friendship flow across two independent browser sessions. The creator key cannot be retrieved by a guest. Cross-owner access is denied. Duplicate/concurrent submissions are safe. Expiry and deletion work. All UI states are Kurdish. Content is approved, mobile/keyboard use is verified, policies match actual behavior, and operating responsibilities are assigned.

## Product learning

After a small beta, measure aggregate create completion, share initiation, play completion and return play. Ask whether users had a conversation or learned something about a friend. Establish baselines before choosing growth targets. Do not log the personal answer content to calculate these metrics.
