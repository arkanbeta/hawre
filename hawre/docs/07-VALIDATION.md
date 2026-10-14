# Foundation validation record

Date: **11 October 2026**. Scope: documentation and editorial tooling only. No application has been built, deployed or security-tested.

| Check | Result | Meaning |
| --- | --- | --- |
| `node scripts/validate-content.mjs` | Passed, exit 0 | 100 unique items, 20 source records, required metadata, valid question/option/source references and scoring-type separation |
| `node scripts/validate-content.mjs --release` | Correctly blocked, exit 2 | All 100 items still need native editorial approval; the command publishes nothing |
| `node --check` on both scripts | Passed | JavaScript syntax is valid |
| Parse all four JSON files | Passed | Content, sources, design tokens and package metadata are valid JSON |
| Resolve local Markdown links | Passed | Linked files are included in the foundation folder |
| Render the readable question bank | Completed | Review copy generated from canonical JSON |
| Factual answer-position distribution | 6 each at a, b, c and d | The 24 knowledge items do not always put the correct answer first |

The source registry and individual factual claims were reviewed during research. Structural validation does not establish translation quality, complete regional representation, factual truth, legal compliance or security.

## Reference walkthrough evidence

A fictional creator completed ten questions, replaced one question during setup, reached the share page and opened the empty scoreboard. A fictional player completed that same quiz with nine matching answers and one deliberately different choice. The final result showed **9 out of 10**, and the player's score card showed **90%**. Item-level progress indicated correct answers during play. No invitation was sent to another person.

This is a bounded observation of one reference-site session. It is not a performance benchmark, comprehensive rules test or security audit. Private APIs and other people's quizzes were not examined.

## Open release gates

Native and regional editors must review all public Kurdish copy. The application then needs implementation, real-device and accessibility checks, server authorization and answer-isolation tests, actual provider/privacy decisions, operational readiness and a controlled beta. See the [roadmap](06-ROADMAP.md) for completion evidence.
