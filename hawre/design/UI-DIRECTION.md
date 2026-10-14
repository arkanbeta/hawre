# UI direction — a modern Kurdish gathering place

Working concept: **a small circle of friends**. Visual references are woven rhythm, landscape colours and the warmth of gathering for tea. The geometry is newly designed; no historical symbolism is claimed for a decorative motif without evidence.

## Identity

| Element | Decision | Reason |
| --- | --- | --- |
| Background | Warm ivory `#FAF7EF` | Quiet canvas for Kurdish text |
| Primary | Forest green `#174C3C` | Strong readable buttons and headings |
| Secondary | Pomegranate `#8F3344` | Small emphasis and decorative detail |
| Accent | Sun gold `#D5A434` | Decorative highlights with dark text |
| Body text | Charcoal `#232A26` | Clear contrast on light surfaces |
| Cards | White with subtle warm border | Distinct choices without busy imagery |
| Motif | Thin, original stepped-diamond border | Restrained textile reference |
| Logo | Typographic هاوڕێ with a simple linked-circle symbol | Friendship before competition |

Use colour as one cue among text, icons and states. Gold is not the default text colour on ivory. Validate actual component contrast rather than assuming these tokens prove WCAG compliance.

Select a licensed font with excellent Sorani shaping and coverage after checking ڕ، ڵ، ۆ، ێ، ە. Self-host it and record the license. Avoid wide letter spacing in connected script. Body copy starts around 18 px with comfortable line height; prompts around 24–28 px. The name is a working label until availability is checked.

The user approved the visual design on 12 October 2026. Preserve the existing stylesheet, fonts, artwork, colors and component styling while simplifying the requested flow.

## First six screens

| Screen | Sorani headline / main action | Content and behavior |
| --- | --- | --- |
| Home | هاوڕێکانت چەند دەتناسن؟ / یارییەک دروست بکە | Short explanation; one primary action; example question; help and privacy links |
| Game setup | یارییەک بە شێوەی خۆت / با دەست پێ بکەین | Optional name and 5/10/15 selector; selected length and maximum score; no topic filter or inventory count |
| Creator answer | وەڵامی خۆت هەڵبژێرە / دواتر | One question; 2–4 text-first options; progress; Back; explicit Next |
| Review and share | یارییەکەت ئامادەیە / لینكەکە کۆپی بکە | Answer review before publishing; expiry and visibility; copy/share after publishing |
| Friend plays | پێت وایە هاوڕێکەت کامە هەڵدەبژێرێت؟ / دواتر | Nickname or generated alias; privacy explanation; one valid answer required for every question |
| Result | ئەنجامی یارییەکەت / یارییەکی خۆت دروست بکە | Matches out of the selected 5/10/15 total; friendly message; no insult labels |

Draft result copy: **ئەم یارییە دەرفەتێکە بۆ ئەوەی زیاتر یەکتر بناسن.**

Draft privacy copy: **ئەنجامەکەت تەنها بۆ تۆ و دروستکەری یارییەکە دەردەکەوێت.** Show this only when the actual implementation enforces it.

Draft invitation warning: **هەر کەسێک لینكەکەی هەبێت دەتوانێت یاری بکات.**

All copy is a native-review draft, including labels in this document.

## Responsive structure

On mobile, use a single central content column with generous inline padding and a stable bottom action area that does not cover content or the keyboard. On desktop, use a wider intro area and a focused quiz card; avoid stretching question lines across the entire screen.

Use simple buttons and radio groups. Selection has a checkmark, visible border and text state. The layout must work without images. Optional small original illustrations can be added after the interaction prototype.

## RTL and accessibility rules

Use `<html lang="ckb" dir="rtl">`; do not rely on language or CSS alone to establish document direction. Use logical CSS (`padding-inline`, `margin-inline`, `text-align: start`). Isolate mixed-script nicknames with `bdi` or `dir="auto"`; keep share URLs LTR. Kurmanji Latin pages use an explicit LTR locale, not a mirrored Sorani page.

Keyboard focus follows the visual reading order. Back/Next icons mirror by direction, while media play symbols and numbers are not blindly mirrored. Use real labels, fieldsets and legends; errors link to their fields and are announced. Respect reduced-motion preferences; no required animation or flashing celebration.

References: [W3C directionality](https://www.w3.org/International/questions/qa-html-dir), [WCAG 2.2](https://www.w3.org/TR/WCAG22/).

## Prototype review questions

Can a first-time player explain the game in one sentence? Can a creator find Replace, and does a player understand that each question requires a choice? Is the nickname visibility clear before submission? Does the result invite conversation? Do mixed Kurdish and Latin names remain readable at narrow widths? These questions should guide prototype testing, not decorative polish alone.
