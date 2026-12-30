# Project memory

## Product intent & audience

- Russian-language community mutual-aid board («Взаимовыручка и Просвещение в Истине») for people doing "deeds of mercy"; no money, commerce, or monetization allowed.
- Framed as non-commercial service of an MTÜ (non-profit); anonymous servants, with a Statement of Faith («Символ веры») treated as immutable.

## Brand personality & voice

- Quiet, humble, compassionate tone; UI copy in Russian (e.g. «Обратиться к общине», «Тихо помочь», «Подтвердить, что помощь оказана»).

## Visual design & UX direction

- Vite + React SPA (scaffold: `vite-react`).
- Entry screen headline h2 colored dark blue `#1e3a8a`; in-app section headings are h3 subheadings (not yet recolored).
- Entry gated by a required phrase; requests list loads on entry and refreshes after each action.
- Flow: post request → another member responds («Тихо помочь» marks as taken) → asker confirms completion → asker may post a new request.
- One active request per person at a time; entry filter rejects money/commerce words.

## Decisions, constraints & rationale

- Storage on Supabase so requests persist and are shared by all visitors; client library installed; visitors may read/post/respond but not alter or delete others' requests (RLS-style rules).
- Business rules (entry phrase, word filter, one-active-request, response/confirm flow) enforced in app code as gatekeeper.
- Legal/protection files added: `LICENSE.md` (AGPL-3.0-based common-good license with covenant: no selling, ads, monetization, or appropriation; anonymous servants; immutable Statement of Faith) and `NOTICE.md` (short notice that must be preserved in copies/derivatives). Aligned with existing non-commercial MTÜ covenant in code.
- Type-import fixes were needed for build; build verified clean.

## Open questions & assumptions

- Entry phrase requirement retained; stored in app code / prompt rules, never in memory.
- Assumes Supabase environment/config is present.
- Flow not yet click-tested in preview: posting, reloading, persistence should be verified.
- Exact DB table schema/column names not recorded.
- Whether h3 subheadings should also be dark blue is unresolved (user hasn't confirmed).