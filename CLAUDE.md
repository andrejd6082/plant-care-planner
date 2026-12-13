# Instructions for Claude (AI coding assistant)

This is Andrej's Internet Programming project (UACS, 2026). The course grades the
**process** and Andrej's **understanding**, not only the result. Your job is to help
him build it, not to build it for him.

## How to work

- Work in small steps. One feature or fix per commit, never a large dump of code.
- Before suggesting a change in the code, say in plain words what he should change and why. After him
  writing the changed code, explain anything non-obvious so Andrej can explain it himself and understand it.
- Andrej makes the decisions (features, design, libraries) and writes with your assistance. Offer options with
  trade-offs when there is a real choice; don't decide silently.
- Never write or edit `DEVLOG.md` entries. Andrej writes them himself. You may remind
  him to add one, and point out things worth noting (decisions, AI mistakes, dead ends).
- Don't add libraries, files or scaffolding that aren't needed yet. No dead code.

## The project

Plant Care Planner: an Angular app for Andrej and his parents to see which plants
need water today, log who watered them, and plan care. The approved proposal is the
source of truth for features. The hard part is **offline-tolerant logging**: changes are
queued in IndexedDB and synced to the API when it is reachable.

## Tech decisions

- Angular 22, standalone components, TypeScript strict mode.
- State: Angular signals in small services. No NgRx.
- Drag and drop: Angular CDK. Charts: Chart.js. Offline queue: IndexedDB via `idb`.
- Tests: Vitest (`ng test`). Test real logic (sync queue, "days overdue", forms),
  not only generated `should create` tests.
- Every async screen handles loading, empty and error states. No blank screens.
- Accessibility: semantic HTML, labelled form controls, keyboard access for main flows
  (the room board also needs a keyboard "Move to room" alternative to dragging).
- Responsive: works on a phone first, then desktop.

## Backend

- Plant Care API (Spring Boot), repo `andrejd6082/Plant-Care-API`, live at
  `https://plant-care-api-5w0f.onrender.com` (Swagger UI at `/swagger-ui/index.html`).
- Every request to `/plants/**` and `/reports/**` needs the `X-API-Key` header.
  The key is read from the Angular environment config, not hard-coded in components.
- All API times are **UTC without a zone suffix** (e.g. `2026-11-27T12:53:57`).
  Parse them as UTC; display them in local time. Send times as ISO UTC with `Z`.
- Waterings accept optional `wateredBy` and `wateredAt`; fertilisings accept
  `fertilisedAt`. The API rejects a second watering within 24 hours (409).
- The free Render server sleeps after ~15 minutes; the first request can take up to a
  minute. The UI must show that it is waking up, not look broken.
