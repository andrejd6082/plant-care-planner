
# Development log

A short log written while I work on the project. New entries go at the bottom.

<!--
Template for each entry (a few bullet points is enough):

## YYYY-MM-DD

**Worked on:**
**Decisions (and alternatives I rejected):**
**AI: where it helped, where it got things wrong, how I noticed:**
**Got stuck on / how I got unstuck:**
-->

## 2026-11-29

**Things I worked on are:**
- The proposal which was approved.
- The API which now records who watered and the real time of the watering.
- I made the API run in UTC time.
- I created the Angular repo: README with AI usage, CLAUDE.md, DEVLOG.
- The site is live on Netlify and can talk to the API (CORS).

**The decisions i chose:**
- Render + Neon for the API, because both are free (rejected: paying $7 a month for Render).
- The app sends the time of the watering, so a watering can be logged later.
- All times in UTC, so the server's time zone can't shift them.

**What AI: helped / got wrong:**
- Helped me with the deploy setup and with finding the CORS problem.
- It installed the Intel version of gh, which didn't work on my Mac.

**Where I got stuck:**

- CORS kept blocking Netlify even though the value looked right. Re-pasting it on Render fixed it, probably a hidden character.
- Docker Desktop froze and wouldn't quit so i had to reinstall it.
- The API was not behaving as i expected so i deployed it with better code structure.

## 2026-12-06

**Worked on:**

- The Angular app now loads my plants from the live API at /plants.
- The API settings (address and key) are in one environment file.
- An interceptor adds the API key to every request to the API.
- A helper reads the API times as UTC.
- The plant list has loading, error (with "Try again") and empty states.
- Plants that need water are listed first, and it shows who watered last.
- 10 tests pass, and the site redeployed on Netlify.

**Decisions:**

- One environment file instead of separate local and live ones, because both use the same API (rejected: two files with the same content).
- httpResource (signals) instead of the older Observable style, because it tracks loading and errors for me
- the key is sent only to my API, never to other sites.
- the key is visible in the browser anyway, so it's only a demo guard.

**AI: helped / got wrong**

- Explained me the service logic correctly, the list and the tests.
- One of the tests I ran with help of Claude timed out at first and I had to fix the test (waited for the page to settle while a request was still open).
- The loading message says "up to a minute", but the server took 80 seconds to wake today, so the text is slightly off.

**Got stuck:**

- The API took 80 seconds to wake up, so the first test in the browser looked stuck on "Loading…".
- Times from the API have no time zone, so the browser would show them an hour off; the fix is to add "Z".

## 2026-12-08

**Worked on:**
- New Today page (now the home page): shows only plants that need water, most overdue first.
- One-tap "Watered" button that saves the watering to the API.
- "Who is watering?" picker with Andrej / Mom / Dad, remembered on each device.
- A function that works out how many days a plant is overdue, using the same rule as the API.
- 25 tests pass, and the site redeployed on Netlify.

**Decisions (and alternatives I rejected):**
- Fixed name buttons instead of a text field, so names are quick to pick and always spelled the same (rejected: typing a name).
- Pick the name once per device instead of choosing it on every tap.
- A watered plant stays on screen with "✓ Watered by …" instead of disappearing right away.
- Today is the home page, because that's what we open the app for.

**AI: where it helped, where it got things wrong, how I noticed:**
- AI helped me write the service method, the picker, the Today page and the tests, and explained them to me.
- I decided not to let it test a real watering, so it wouldn't save a fake watering in my real data.

**Got stuck on / how I got unstuck:**
- The server took over 2 minutes to wake up, so the first check timed out. The loading text says "up to a minute", which is wrong now. I need to fix that before the demo.

## 2026-12-11

**Worked on:**
- New plant detail page at /plants/:id: species, room, how often to water, next watering date, last fertilised, and the full watering history with who watered and when.
- Plant names on the Plants page now link to the detail page.
- The loading and error messages are now shared by all three screens instead of copied.
- Changed the wake-up note from "up to a minute" to "2–3 minutes".
- 31 tests pass, and the site redeployed on Netlify.

**Decisions (and alternatives I rejected):**
- Shared loading/error components, because the same code was in two pages and a third was coming (rejected: copying it a third time).
- A missing plant (404) gets its own message instead of "Try again", because retrying can't fix a plant that doesn't exist.
- The API sorts the history newest first, instead of sorting in the browser.
- The router passes the plant id straight into the component (withComponentInputBinding).

**AI: where it helped, where it got things wrong, how I noticed:**
- With the help of AI the shared components are made, the service methods, the detail page and the tests, and explained them to me.
- The "up to a minute" text turned out wrong: the server took over 2 minutes in real use, so we fixed it.

**Got stuck on / how I got unstuck:**
- The server took over 2.5 minutes to wake up this time. Before the demo I'll open the site a few minutes early.
- Only one plant in the database, and it isn't due until Dec 15, so the Today page would be empty at the checkpoint. I need to add our real plants.


## 2026-12-13
**Worked on:**

- The database had only the Monstera, so the Today page would have been empty at the checkpoint.
- Added an Add plant page, then added 7 real plants through it.
- Added fertilising (with history), moving to another room, and editing and deleting plants.
- Compared every backend endpoint with the app and added what was missing:
- watering notes
- filtering by room and species
- the "needs watering" report and the summary on Today

**Decisions (and alternatives I rejected):**

- An Add plant page in the app instead of adding plants through Swagger, so my parents can add plants too.
- One form for both adding and editing (POST to add, PUT to edit), instead of two copies of the same form.
- Today uses the backend's needs-watering report, so the rule is in one place, on the server.
- The filter dropdowns use the full plant list, otherwise the options would shrink while filtering.
- Delete asks first. The backend only soft-deletes, so the history stays in the database.
- Past watering times wait for offline sync, because that's what they're for.

**AI: where it helped, where it got things wrong, how I noticed:**

- With AI I wrote the code for all of today's features, with tests.
- A mistake: the fertilise form didn't submit, because the AI suggested using a single form control without a form group. The tests caught it before it was committed.
- I checked the features myself on the live site.

**Got stuck on / how I got unstuck:**

- The first save hung on "Saving…" because the free server was waking up. Basil and Aloe were then saved in the same second. Clicking again would have made a duplicate plant.

## 2026-12-20

**Worked on:**
- Offline sync: when I tap Watered and the server is asleep, the watering is saved on my phone and sent later with the time I tapped.
- Rooms page: I can see all plants by room and move one by dragging it, or by choosing the room on its card.
- Statistics page: the chart shows how many waterings we did each week in the last 8 weeks, and who did them.

**Decisions (and alternatives I rejected):**
- I had the watering saved on the phone first because the server can take over 2 minutes to wake up, and if I closed the page in that time the watering would be lost.
- I chose to do offline sync before the board and the chart.

**AI: where it helped, where it got things wrong, how I noticed:**
- AI helped me with the code and tests for offline sync, the Rooms page and the Statistics page, and it found and fixed the mistakes in the browser (like a sync bar that was sometimes invisible), while I chose the features and their order.
- It got wrong: after a reload without a connection, Today still offered a plant that had already been watered.
- It was noticed by: the AI testing the app in a browser with a fake server switched off, where the watered Orchid showed up in the list again.

**Got stuck on / how I got unstuck:**
- The hardest part to understand was why the server can refuse a watering that is actually ours (the 409 check), so I went through that part of the code until it made sense.

## 2026-12-22

**Worked on:**
- The retries, rejected entries and temporary IDs to be handled and tested.
- Rejected waterings now stay on the phone until you tap OK.
- There are 10 new tests, 89 in total.

**Decisions (and alternatives I rejected):**
- The reason for a rejection is stored in the same place as the waiting waterings, instead of only in memory, where a reload deletes it.
- An old rejection stays until you tap OK, even if you water the plant again, so you can't miss it.

**AI: where it helped, where it got things wrong, how I noticed:**
- AI helped me compare the code with the professor's note, then told me how to write the fix and the tests.
- The Dec 20 version lost the rejection message after a reload, and the tests didn't check for that.

**Got stuck on / how I got unstuck:**
- Why a rejected watering disappeared after a reload. It was only kept in memory, and a reload clears memory. The phone's database survives it.

## 2026-12-24

**Worked on:** 
- The icons next to the plant names on Today, Plants, Rooms and the plant page, plus a rose for the Swamp rose.

**Decisions:**
- The emoji instead of photos, because they need no image files or permissions. Only the rose was added, not a long list of plants I don't have.

**AI: where it helped, where it got things wrong, how I noticed:**
- It showed me how to do the code and tests. The icon was too close to the name at first, which I saw in the browser and fixed. Also, it suggested to add icons for many other plants.

**Got stuck on / how I got unstuck:**
- The rose didn't appear on the live site. I found "Out of credits" on Netlify: the free plan's credits were used up by many deploys. They renew after Dec 26, so I'll publish the final version on Dec 27.

