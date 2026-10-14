# Kurdish content and editorial policy

## Locale strategy

The first authored bank is Sorani (`ckb`) in Arabic-derived script, displayed RTL. Kurmanji Latin (`kmr-Latn`) will be authored and reviewed separately with LTR layout. Badini is not automatically interchangeable with written Sorani; choose wording and script with local contributors. Other Kurdish varieties require their own editorial decisions.

Do not machine-transliterate one locale and label it fully localized. Preserve regional place-name aliases in editorial metadata. Avoid declaring one dialect the only proper Kurdish. User-selected language is a UI preference, not inferred ethnicity or residence.

## Three independent content classes

| Class | Correctness | Source rule |
| --- | --- | --- |
| Preference | Creator decides their own answer | Cultural references need context; preferences themselves are not factual claims |
| Knowledge | One explicit factual key | A source must directly support the answer; record a narrow claim and check date |
| Conversation | No score | Optional discussion, no public collection of private stories in MVP |

The historical discovery milestone contained 64 preference questions, 24 knowledge drafts and 12 conversation prompts. The active v0.4 prototype contains the exact 58 personal preference questions present in the owner-approved upload; knowledge and conversation modes remain outside this build. These records carry explicit owner approval of selection and wording, not a claim of independent professional certification. “Desk checked” means that the narrow factual claim was compared with a retrieved source; it does not mean a regional expert has approved the item.

## Coverage

Active preferences emphasize eating, sleeping, messaging, everyday routines and spending time with friends, alongside a smaller selection of general and Kurdish-context prompts. Two, three or four distinct options are allowed; an arbitrary four-option quota must not add weak choices. Topic tags serve internal question mixing and are not shown to players. These describe options a person may like; they do not claim all Kurdish people share a custom.

Knowledge coverage spans Bashur, Bakur, Rojhilat, Rojava cultural connections, diaspora and shared themes. It is deliberately a starter. Do not claim equal representation from a handful of questions. Expand with local editors before describing the bank as comprehensive across Kurdistan.

Avoid questions about party loyalty, religion, trauma, income, sexual history, identity documents, contact details or precise locations. Do not rank cities, dialects, communities or people's “Kurdishness.” Do not present disputed ethnic origin, territorial borders or cultural ownership as simple quiz facts.

## Review workflow

1. Author original wording and clear, nonoverlapping options.
2. For factual items, open a credible source and record the exact supported claim in English editorial metadata.
3. Check distractors: exactly one must be correct under the wording, with no hidden ambiguity.
4. A native Sorani editor reviews grammar, register, spelling, punctuation and naturalness.
5. A regional editor checks place names and cultural framing; disputed items stay unpublished.
6. Record reviewer identity/date and approval. Release an immutable content version.
7. Review after a correction report or source change; retire faulty items from new quizzes while preserving historical version integrity.

An approved item requires `editorial_status: approved`, a nonempty `reviewer` and `reviewed_on`. A source identifier alone must never bypass editorial approval. Record the scope of the review. In v0.4, the owner explicitly said to use the exact uploaded questions and confirmed they had verified them. That instruction authorizes this import; professional native or regional reviewers have not been recruited or contacted. Historical pending-owner labels in the uploaded research draft do not override the owner’s later verification note.

## Sources and licensing

The registry links to UNESCO, Kurdish cultural institutions, a municipality and regional cultural material. Old institutional pages can contain stale claims; use only the narrow scope recorded for each source. Dates retrieved are not necessarily publication dates.

The v0.3 update also records BuddyMeter, MateQuiz and FriendQuiz as first-party format references. They support broad UX observations, not facts about Kurdish preferences or the accuracy of Sorani writing. New question wording is original drafting; full question lists are not copied or translated. See 09-UX-REVISION.md.

The v0.4 upload supplies its own research record, archived unchanged. Source observations added as `USR_S01`–`USR_S21` are explicitly labeled user-supplied and are not claims of fresh independent verification. Creator and friend wording, including any rough phrasing, is imported exactly after presentation escaping is removed. Optional image briefs remain editorial metadata only. See 10-APPROVED-IMPORT.md.

The supplied research describes its question wording as original drafting or paraphrase. No poems, lyrics, photographs, logos or illustrations are reproduced. Before adding such assets, record author, license, attribution and permitted uses. Sources support facts; they do not automatically license their photos or make all page content reusable.

Public cultural answer keys can be committed. Creator answer keys and player data must never enter this repository. An open-source code license and content license must be chosen deliberately before public release.

## Source quality limits documented during research

- Hawraman's UNESCO description contains different village totals in different sections; no question asks for the count.
- The KRG tourism page dates to 2019 and is used only for food/tea context, not prices or safety.
- The Kurdish Institute's historical language overview includes old present-tense political statements and population estimates; these are excluded.
- Cigerxwîn biography is used for clearly specified literary facts. Conflicting birth/family details are excluded.
- UNESCO heritage listings do not establish exclusive ethnic ownership.
