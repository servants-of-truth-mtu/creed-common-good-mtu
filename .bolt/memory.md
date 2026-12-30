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

- **Fully autonomous app (latest):** request storage moved from Supabase to browser localStorage; external DB server removed entirely (client file deleted). App works offline, entirely on-device; bundle is lighter. Build verified clean.
- Consequence of local storage: requests are visible only on the device/browser where they were created — no shared online board. User was informed; reverting to Supabase remains possible.
- Business rules (entry phrase, word filter, one-active-request, response/confirm flow) still enforced in app code as gatekeeper.
- Legal/protection files present: `LICENSE.md` (AGPL-3.0-based common-good license with covenant: no selling, ads, monetization, or appropriation; anonymous servants; immutable Statement of Faith) and `NOTICE.md` (must be preserved in copies/derivatives).
- Previously Supabase was used with RLS-style rules (visitors read/post/respond but not alter/delete others' requests); relevant if shared board is restored.

## Open questions & assumptions

- Entry phrase requirement retained; stored in app code / prompt rules, never in memory.
- Did the user accept losing cross-device sharing, or will a shared backend be requested later?
- Flow not yet click-tested in preview: posting, persistence after reload, filter, and response/confirm cycle should be verified with localStorage.
- Whether h3 subheadings should also be dark blue is unresolved (user hasn't confirmed).