# UX revision — 12 October 2026

## Why this changed

The user approved the visual design but found the question catalog, visible inventory size and category selection unnecessary. They requested more personal everyday questions, variable option counts, no player “I don't know” choice and clear scoring out of 5, 10 or 15.

## Research observations

These first-party pages were opened on 12 October 2026. They are references for product patterns, not endorsements, security audits, evidence of effectiveness or evidence about Kurdish customs.

| Reference | Narrow observation | Decision for Hawre |
| --- | --- | --- |
| [BuddyMeter](https://buddymeter.com/friendship-quiz-questions.html) | Blends familiar preferences with daily habits in a personal quiz | Emphasize recognizable habits rather than abstract cultural interests |
| [MateQuiz: This or That](https://www.matequiz.com/this-or-that/index.html) | Uses two-choice preference questions in a create/share/play format | Allow two clear alternatives; add a third or fourth only when useful |
| [FriendQuiz](https://friendquiz.org/friendship-quiz-questions-and-answers) | Frames the creator's selected option as the matching target and recommends plausible alternatives | Keep one point per match and distinct, believable options |

MateQuiz's page has inconsistent game-length statements; none are used as a requirement. Hawre's 5/10/15 lengths come directly from the user. Broad mechanics and topic ideas inform original Sorani drafting; no source's whole question bank, branding or code was copied. Reference IDs REF03–REF05 are recorded in the source registry.

## Content revision

Content v0.3 contains 15 retained general prompts and 33 new original drafts, for 48 internal editorial records. The website does not advertise this inventory. Retained prompt IDs and wording remain stable; new drafts use P065–P097. Old omitted IDs are not silently reused.

Retained IDs: P001, P002, P003, P005, P009, P016, P017, P033, P034, P037, P039, P044, P045, P055 and P062. Topics include eating speed, spice, ordering habits, sleep position, alarms, phone habits, messages, plans and time spent with friends. All questions are personal preferences, not trivia. No universal answer or popularity claim is attached to any choice.

Internal topic tags help automatic variety but never become a visible type label or selector. Options vary from two to four. A creator can replace a question that does not fit; a player must choose an actual option. All copy remains `native_review_pending`; linguistic correctness has not been certified.

## Acceptance and evidence

| Request | Implementation | Evidence |
| --- | --- | --- |
| Keep the approved UI | Existing stylesheet, artwork, font files and visual tokens unchanged | Source diff |
| Remove the public bank and totals | Route, navigation, search, filter UI and inventory labels removed; legacy route goes Home | App event/markup test |
| Remove categories | Setup asks only nickname and length; play/review show no topic labels | App event/markup test and source review |
| Don't force four answers | Canonical data and answer view support two to four | Content validator and public-projection/render tests |
| No “I don't know” | No UI option; null, missing and invalid answers rejected | Core and event-handler tests |
| Match game size and score | Fixed unique length; primary result is matches out of selected total | Every score tested for 5/10/15; complete event flow for each |
| Better friend questions | Original habit prompts plus retained general questions | Canonical drafts and recorded product references |

The event tests simulate a minimal DOM to execute the shipped application handlers; they do not prove browser rendering, real radio keyboard behavior or responsive layout. Those checks remain open because the required browser skill is unavailable. No stylesheet changes were made as a substitute for visual QA.

This revision stays within the private same-device prototype. Real invitation URLs, server-only creator keys and multi-device results are separate unfinished engineering work.

## Follow-up: homepage cleanup, application v0.3.1

The user approved the simplified flow and requested removal of the entire four-card homepage section. Removed that section while retaining the hero illustration, stylesheet and visual assets. Clarified setup/home wording, focused the current question heading after navigation, and associated each answer group with its instructions. Existing automated flows remain the validation basis; browser and assistive-technology verification are still pending.

The active question bank is unchanged in this revision. The user plans to research and review a new Sorani bank in another chat before adding content. A separate research prompt supplies named, checked website starting points, originality and quality criteria, a Markdown review format and optional illustration briefs. Question images will be considered alongside the approved content.

Relevant UX principle: [Hick’s law](https://lawsofux.com/hicks-law/) supports reducing unnecessary choice complexity. Other practical priorities here are visible progress, clear instructions and user control; no claim is made to satisfy every UX law or prove a usability improvement without testing.

## Follow-up: owner-approved content, v0.4

The owner returned an edited research file and explicitly verified the included questions. That exact selection is now the active pool. See [10-APPROVED-IMPORT.md](10-APPROVED-IMPORT.md) for the original-file hash, unchanged wording, source ID mapping and validation. The pending-review status and counts above describe historical v0.3 content, not the current bank.
