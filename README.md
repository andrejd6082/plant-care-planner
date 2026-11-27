# Plant Care Planner

An Angular web app for my household (me and my parents) to see which of our
houseplants need water today, log a watering in one tap and record who did it,
and plan care across our rooms. It keeps working when the connection or the
server is slow by queuing changes on the device and syncing them later.

Internet Programming project, UACS 2026.

- **Live app:** https://plant-care-planner.netlify.app
- **Backend:** [Plant Care API](https://github.com/andrejd6082/Plant-Care-API)
  (Spring Boot), live at https://plant-care-api-5w0f.onrender.com

## Run locally

Requires Node.js 20 or newer.

```bash
npm install
npm start
```

Then open http://localhost:4200.

```bash
npm test        # unit tests (Vitest)
npm run build   # production build in dist/
```

## AI usage

I use AI tools in this project and list them here, as the course requires.

| Tool | Used for |
|------|----------|
| Claude (Claude Code) | Helping draft the project proposal; preparing the backend for deployment (CORS, Postgres, Docker, Render/Neon setup); setting up this repository. Later: help with implementation, explained step by step and committed in small pieces. |

The instructions I give the AI assistant are in [`CLAUDE.md`](CLAUDE.md).
How the work went, including where AI got things wrong, is in
[`DEVLOG.md`](DEVLOG.md).
