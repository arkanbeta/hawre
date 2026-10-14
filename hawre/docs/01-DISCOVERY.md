# Discovery report

**Project:** هاوڕێ / Hawre · **Stage:** SDLC discovery and design · **Research date:** 11 October 2026

## Recommendation

Build a Kurdish friendship game where one person chooses questions about their preferences, shares a link, and friends try to predict their answers. The result should encourage a conversation. Keep cultural knowledge as a distinct optional mode so knowing facts about Kurdistan is never presented as a measure of friendship or Kurdish identity.

Start with an original Sorani mobile experience and a small, secure server-backed MVP. Expand the content and languages after testing the core loop.

## What was inspected

The [reference homepage](https://block.youtest.me/) was inspected through its rendered public UI. One fictional creator profile was used to complete ten questions and view the share screen and empty scoreboard. A fictional participant then completed that same quiz, intentionally matching nine answers and choosing one different answer. The result displayed **9 out of 10** and **90%**. No messages were sent to anyone. No real person's quiz or saved answers were accessed.

The first page initially showed a loading screen and later completed. This is one session observation, not a benchmark or evidence of general downtime.

| Area | Direct observation | Implication for our product |
| --- | --- | --- |
| Positioning | The site frames low scores as evidence of false friendship and encourages blocking | Use warm, nonjudgmental results that lead to conversation |
| Language | A language selector is present | Use locale-specific text and direction from the beginning |
| Setup | A name field shows a 15-character counter; country selector and male/female choice are present | Use an optional nickname; avoid collecting gender or country for the core game |
| Question count | Creator flow presents ten numbered questions | Default to ten; offer five or fifteen when the bank supports it |
| Question types | Personal habits and preferences, with illustrated options; sampled questions had 2–10 options | Curated local questions, normally 2–4 readable choices |
| Player choices | Each of the ten sampled player questions showed two options, including the creator's chosen answer | Keep the published set of 2–4 choices consistent for all players |
| Player feedback | Progress indicated correct answers as the player advanced; the controlled nine-match attempt ended at 9/10 | Compute matches on the server and avoid revealing the private answer key through item-by-item feedback |
| Progression | Choosing an option advances automatically after a short delay | Use an explicit Next button and a review step to prevent accidental answers |
| Skip | Skipping replaced the question while retaining its numbered slot | Creator replacement must be distinct from a player's unanswered question |
| Completion | A completion panel leads to sharing | Show a review and privacy summary before publication |
| Share | Copy, WhatsApp, Instagram, Snapchat, Facebook, Messenger, Telegram and other-app controls are shown | Start with native share and copy; add only verified platform-specific flows |
| Scores | Creator empty-state scoreboard and a scoreboard on the player entry link are visible | Make participant visibility explicit; default to owner-only results |
| Monetization | Advertising frames appear between parts of the flow | Proposed MVP has no third-party ads or tracking pixels |
| Contact | Contact page and Instagram contact link appear | Provide an in-app report path and accessible help |

These observations describe one English-language sample in a browser with Iraq selected. They do not establish all variants, languages, question pools or internal business rules.

## Public rules and policy statements

The [operator's contact page](https://block.youtest.me/contact) says quiz creators can remove or ignore unwanted answers, delete a quiz link, and should share links with trusted people. It says participant identities are not checked and describes the service as entertainment. These are operator statements; deletion behavior and storage practices were not independently verified.

The page also says it does not collect or save personal information. The inspected flow asks for names and displays third-party advertising. This makes a precise data inventory important for our own project. It does not by itself prove a policy violation or establish which data the operator stores.

Dedicated terms, a detailed privacy notice, retention schedules, age rules, and a cookie policy were not located through the inspected menus or the focused public search. **Not located is not the same as nonexistent.** We cannot truthfully claim to have verified every rule on the service.

## Unverified behavior

- The full scoring formula across other question sets, tie handling and populated scoreboard ordering. The one controlled 9/10 result supports only that sampled case.
- Repeat-attempt enforcement, editing after publication and score deletion behavior.
- Account recovery, server-side authorization, API answer exposure and anti-abuse controls.
- Accessibility compliance, all mobile devices, all countries and all locales.
- Security, legal compliance, retention and backup deletion.

No vulnerability scan, exploit attempt, private API probing or penetration test was performed on the reference site. Its visual flow is inspiration; its text, branding, question bank and artwork are not copied into this project.

## Cultural research and implications

| Editorial coverage | Evidence used | Original question direction |
| --- | --- | --- |
| Bashur / southern communities | [Erbil Citadel](https://whc.unesco.org/en/list/1437/); [Slemani literature](https://www.unesco.org/en/creative-cities/slemani) | Places, reading, poetry, food and shared outings |
| Bakur / northern communities | [Diyarbakır and Hevsel](https://whc.unesco.org/en/list/1488/); [municipal dengbêj event](https://www.diyarbakir.bel.tr/haberler/gezi-7) | Heritage, oral storytelling, music and city walks |
| Rojhilat / eastern communities | [Hawraman](https://whc.unesco.org/en/list/1647); [Sanandaj music](https://www.unesco.org/en/creative-cities/sanandaj?hub=80094) | Landscape, villages, architecture and Daf music |
| Rojava / western Kurdish cultural connections | [Hawar publication history](https://www.institutkurde.org/en/publications/bulletins/410.html); [Cigerxwîn biography](https://nykcc.org/cigerxwin-poet/) | Literature, Kurmanji and connections to Amûdê and Qamişlo |
| Diaspora | [Paris Kurdish language programmes](https://www.institutkurde.org/en/courses/); Kurdish publishing history in the same Institute's publications | Language learning, distance friendship and cultural sharing |
| Shared traditions | [UNESCO Nowruz](https://www.unesco.org/en/days/nowruz); [regional cuisine context](https://austria.gov.krd/en/tourism-in-kurdistan/) | Spring gatherings, tea, meals and conversation |

This is a researched starter covering these areas, not a claim of exhaustive coverage of every Kurdish community. The Syrian Kurdish literature category includes Damascus as a publishing location; it does not label Damascus a city in Kurdistan. Heritage may be shared by several communities. Regional tags do not make exclusive ownership claims.

Some sources contain outdated tourism claims or inconsistent details. Only narrow supported facts were used. For example, the Hawraman source has differing village counts, so the bank contains no village-count question. A 2019 tourism page was used for food examples, not current travel or safety advice.

## Product decisions made for this foundation

1. Working name: **هاوڕێ / Hawre**; availability still to be checked.
2. Initial language: **Sorani Kurdish**, with all product copy in Kurdish.
3. Core mode: matching the creator's preferences; default ten questions.
4. Additional mode: independently scored cultural knowledge, after MVP.
5. Visual direction: forest green, warm ivory, muted pomegranate and restrained woven geometry.
6. Privacy: creator account; guest nicknames; no gender or precise-location field; owner-only results by default.
7. Security: private answer storage and server-side scoring, tested against concrete abuse cases.
8. GitHub value: documented decisions, accessible UI, meaningful automated tests, an editorial pipeline, and a reproducible deployment.

## What still needs a real decision or external review

Native Sorani copy review; later language launch order; final name; license; hosting budget/provider; creator authentication method; intended age range and launch markets; actual retention policy and operator contact. These do not prevent a design prototype, but they must be resolved before a public production launch.
