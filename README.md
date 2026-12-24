# Daily tarot

Tap three cards on the first screen. Each card turns over and shows its reading for past, present and future; together they give the theme of the day.

- 22 Major Arcana. Drawings are in `js/cards.js`, names and readings in the 12 files of `js/locales`.
- Cards are drawn with `crypto.getRandomValues()` without repeats. One in three comes up reversed.
- The theme is the kind of card (move, care, think, change) that appears at least twice.
- Today's cards and the cards met so far stay in local storage (`daily_tarot_v3`). They are never in the address or in an event.
- No prediction claims, no ad gates, no manual ad units.

Events, once per load: `tarot_start`, `test_start`, `daily_tarot_result_view`, `result_view`, `test_complete`, `tarot_card_open`, `share`, `save_image`, `test_retry`, `content_cta_click`, `curated_resource_click`.

Check with `npm run verify:daily-tarot` and `npm run verify:apps -- daily-tarot --all-langs` in the root repository.
