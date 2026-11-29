# Development log

A short log written while I work on the project. New entries go at the top.

<!--
Template for each entry (a few bullet points is enough):

## YYYY-MM-DD

**Worked on:**
**Decisions (and alternatives I rejected):**
**AI: where it helped, where it got things wrong, how I noticed:**
**Got stuck on / how I got unstuck:**
-->

## 2026-11-29

Things I worked on are:
- The proposal which was approved.
- The API which now records who watered and the real time of the watering.
- I made the API run in UTC time.
- I created the Angular repo: README with AI usage, CLAUDE.md, DEVLOG.
- The site is live on Netlify and can talk to the API (CORS).

The decisions i chose:
- Render + Neon for the API, because both are free (rejected: paying $7 a month for Render).
- The app sends the time of the watering, so a watering can be logged later.
- All times in UTC, so the server's time zone can't shift them.

What AI: helped / got wrong:
- Helped me with the deploy setup and with finding the CORS problem.
- It installed the Intel version of gh, which didn't work on my Mac.

Where I got stuck:

- CORS kept blocking Netlify even though the value looked right. Re-pasting it on Render fixed it, probably a hidden character.
- Docker Desktop froze and wouldn't quit so i had to reinstall it.
- The API was not behaving as i expected so i deployed it with better code structure.
