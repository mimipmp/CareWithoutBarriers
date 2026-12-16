# Care Without Barriers 2050

**GATI 11 · Group 5 · Developer requirements and implementation plan · 11 December 2026**

Care Without Barriers is a family care coordination prototype. The next build must let Chiikawa find the information she needs, identify each responsibility without suitable help, arrange and confirm assistance, and hand over completed and unfinished work.

This handoff brings the agreed Webapp Requirements and the December feature update into one place. Use it to build and verify the shared care workflow, the seven demo days, the Find Care changes, and the expanded My Wellbeing page.

## Start from the current prototype

Open [index.html](index.html) in a browser. The December 15 demonstration now opens a public introduction to Care Without Barriers. Select **Log in** and enter a predefined account to open the existing care workspace. The app retains the Family Dashboard, Family, Smart Calendar, Find Care, Handover and organizer-only My Wellbeing, plus simulated replies, service links, local persistence, print and reset.

### Demo authentication (15 December 2026)

| Username | Password | Account |
| --- | --- | --- |
| `organizer` | `gati11+` | Chiikawa (Organizer) |
| `family_member` | `gati11+` | Family Member |
| `backup` | `gati11+` | Aunt Noi (Backup) |
| `driver` | `gati11+` | Driver |
| `sample_provider` | `gati11+` | Sample Provider |

Usernames are case-insensitive; passwords are exact and case-sensitive. A successful login opens the relevant dashboard, displays the account identity and uses its existing role permissions. The former role selector is removed. **Log out** returns to the public homepage and clears the login session without deleting shared care records.
The fixed account database is in `users.js` and the session functions are in `auth.js`. The session stores only the account ID in browser `sessionStorage`; fictional care records remain shared across demo accounts in `localStorage`. Refreshing a tab retains its authenticated session. Log out before switching accounts. A tab with no valid session cannot navigate into the workspace through the normal application interface.
This is a static demonstration, not production authentication. The credentials and role rules are visible in the frontend source, and browser storage is user-editable. Do not enter real health information or use the prototype to protect access to private records. Care records do not synchronize across devices or browsers.
Run the account and care-model regression tests from the project directory:

```sh
node --test tests/auth.test.cjs tests/auth-flow.test.cjs tests/care-model.test.cjs care-model_test.cjs
```

## Requests in Smart Calendar

Sign in, choose a **Demo day**, then use **Smart Calendar → Go to Requests**. Chiikawa and Family Member can review suitability, send requests for care tasks, and cancel or retry arrangements. Chiikawa can request Family Member for transport, accompaniment, or non-clinical supervision.

Family Member can reply to requests marked **For you** and edit their times under **My availability**. Aunt Noi, Driver, and Sample Provider can also update their own availability and reply to requests addressed to them. A confirmed arrangement appears in the helper's schedule for that day. Record what happened in **Handover**.

The planner and helper shortcuts on Family Dashboard, **Ask for help** in My Wellbeing, and **Manage inquiries in Smart Calendar** in Find Care open the same Requests section. Existing `#circle` links open `#calendar/requests` after sign-in.

To run the Smart Calendar and layout browser tests with Playwright and Chrome installed, use this command from the project directory.

```sh
node --test tests/calendar-requests.browser.cjs tests/homepage-layout.browser.cjs
```

The layout suite covers desktop, phone, and iPad profiles. To run it with Playwright WebKit installed, set the `CWB_BROWSER_ENGINE` environment variable to `webkit` and run `node --test tests/homepage-layout.browser.cjs`.

The requirements below describe the earlier December 11 care workflow development; references to the previous role selector describe that earlier design.

Keep the useful parts of the current flow. The app already keeps a sent request pending and clears the corresponding coverage gap when a suitable helper accepts. The next build needs independent care task records, a Family screen, a Handover screen, and reliable recovery when an arrangement fails or changes.

## P0 requirements for the next build

Use six destinations in the main care flow: **Overview, Family, Calendar, Care Circle, Services, Handover**. Overview can retain the Family Dashboard label and Services can retain Find Care. Local page routing and framework choice are open as long as the shared behavior below works.

| ID | Feature | Required behavior |
| --- | --- | --- |
| **REQ-01 · F01** | Overview and family profiles | Create, view, and edit permitted fictional profiles, care needs, and instructions. Show today's appointments, assistance periods, person responsible, source, last update, and whether any help or follow-up is still open. Link details to the same records used by Calendar and Handover. |
| **REQ-02 · F02** | Calendar and coverage | Create and edit dated events and care tasks. Show why each task lacks coverage and what Chiikawa can do next. Recalculate after task, schedule, availability, request, or suitability changes. Preserve appointments and their separate assistance periods. |
| **REQ-03 · F03** | Care Circle | Prepare and send scoped requests, accept or decline as the named actor, cancel an outstanding arrangement, and retry with a new linked request. Show pending, accepted, declined, and cancelled requests with their history. |
| **REQ-04 · F04** | Completion and handover | Record who reported what happened, when it happened if known, when it was recorded, uncertainty, and the next action. Show unfinished work after handover even when help was arranged. Preserve earlier reports when correcting an outcome. |
| **REQ-05 · F05** | Find Care | Keep a small catalogue of clearly labeled sample services. Show scope, location, accessibility, eligibility, and cost or availability where known. Link each inquiry and simulated response to a specific task. Show pending, declined, confirmed, or cancelled service arrangements. |
| **REQ-06 · F06** | Permissions and information sources | Apply role and task scope to both screen data and actions. Show the source and dates of information. Distinguish family-entered, provider-supplied, and sample data from information verified by an identified source. |
| **REQ-07 · F07** | Guided interaction | Start requests from a task, prefill the information already entered, and let Chiikawa review what will be shared. Show clear status words and a next action. Support keyboard navigation, visible focus, readable zoom, and narrow layouts. |
| **REQ-08 · F11** | Task requirements and suitability | Distinguish transport, accompaniment, supervision, and professional work. Record an explicit suitability review for the helper and task scope. Keep unsuitable or unreviewed care uncovered. |
| **REQ-09** | Shared state and recovery | Use one set of records across the app, refresh safely, and provide a deliberate demo reset. Handle validation errors, failed saves, corrupted or outdated demo storage, and repeated submission without displaying false success. |

**Wellbeing and later enhancements.** F08 covers weekly workload, flexible rest, and private check-ins. Build the expanded My Wellbeing flow once the core care states and permissions work. F09, a dated printable handover, and F10, a briefing drawn from recorded tasks and gaps, remain optional after P0.

Use fictional household records and labeled demo replies. External directory links may stay available as reference links. V1 does not require external bookings, payments, hospital or health-record integration, monitoring, production login, clinical decisions, credential verification, or AI. Provider review and approval in the app are simulated. Any future live service requires separate feasibility work.

## Shared records and rules

Use stable IDs, dated ISO 8601 timestamps with offsets, and a shared household time zone. Keep missing information explicit. Store changes and outcomes with the actor and timestamp. The UI may group related items while retaining independent request, coverage, and progress states.

| Record | Minimum fields and relations |
| --- | --- |
| Household, person, and access grant | Household time zone, person and actor IDs, role, recipient and task scope, permitted fields and actions, and recorded sharing basis. An absent grant denies access. |
| Care need and information | Recipient, need title, relevant instructions, source type and label, source date if known, entered by, last updated, and verification status. Reset data is sample and unverified. |
| Calendar event | Owner, optional care recipient, type, dated start and end, location or mode, and linked task IDs. Work commitments and appointments are distinct from assistance. |
| Care task | Recipient, care need, task type, required scope and period, attendance and location, optional compatible bundle, scope version, lifecycle, and progress. Derive coverage and next action from the records. |
| Helper and availability | Actor, role, dated availability intervals, conflicting commitments, and sample provider label where applicable. |
| Request and history | One task and helper per request, requested scope and period, task scope version, accepted scope and period, status, sender, responder, and timestamps. Optional arrangement ID groups requests. A retry links to the earlier request. |
| Suitability review and service | Task, helper, scope version, review status, reviewer, time, and scope note. Services include sample source, available assistance, and cost or availability when supplied. |
| Handover | Task, author, reported action, outcome, care time if known, entry time, uncertainty, remaining work, linked follow-up, and correction reference. Identify reporting on another person's behalf. |

### Request and coverage behavior

- A request moves from draft to pending after Chiikawa reviews the helper, period, scope, and fields to share. Only the named helper or provider may accept or decline a pending request. No reply leaves it pending. Decline and cancellation preserve history. A retry creates a new request.
- An outstanding task is covered only when a current request explicitly accepts the full task scope and period, recorded availability spans the whole period, the helper has no incompatible commitment, the current suitability review is confirmed, and any linked appointment change has been reviewed. Show the missing condition and a next action.
- Compare dated intervals with an exclusive end. Adjacent commitments can meet at the same minute. Reject an end at or before the start. Count recorded travel time. Unknown, partial, or incompatible availability leaves the task open. Separate partial offers cannot silently combine into a full arrangement.
- A helper can cover both transport and accompaniment for the same recipient and appointment when both tasks are explicitly accepted as a compatible bundle. Overlapping on-site duties for different recipients require separate help.
- Evaluate all accepted offers for a task. If one offer is valid and another cannot cover the task, show which offer meets the requirements. When more than one can cover it, ask Chiikawa to review which to retain and explicitly cancel unnecessary arrangements.
- Use suitability statuses **Requires review**, **Confirmed**, and **Not suitable**. Chiikawa records family-helper fit for nonclinical scope. A sample provider can review its own service scope. Professional scope requires that provider path. Show any task-fit reason before sending and recheck it at response time. Block a known mismatch. Preserve an already recorded response if a later change makes the arrangement insufficient.
- Material changes to the task recipient, type, scope, required period, attendance, or location invalidate that task's earlier requests and suitability review. Keep the historical details, cancel outstanding requests with “Task changed,” and reject stale replies. Other tasks in the same arrangement retain their own responses. An appointment-only edit holds linked coverage for review until Chiikawa confirms or adjusts assistance periods.
- Cancelling a helper arrangement reopens the affected outstanding task when it has no other valid coverage. Cancelling the task itself requires Chiikawa to record why it is no longer required. Keep both types of cancellation distinct from care completion.

### Outcomes and permissions

- Track care progress as **Not started**, **In progress**, **Completed**, **Partly completed**, **Not completed**, or **Uncertain**. Record care starting or an outcome through an authorized action. An acceptance, reminder, or elapsed appointment time cannot complete a task.
- A correction appends a new attributed entry with the reason and retains the earlier report. A disputed completion can become uncertain and returns to Needs attention. A follow-up remains a separate open responsibility even if the original visit is complete. If the details of the follow-up are unknown, keep a note for Chiikawa to review.
- Chiikawa manages permitted family records, tasks, grants, and requests. Relatives see the task and instructions shared with them and can respond to their own requests, update their own availability, and record their own work. Sample providers see their own inquiry and service details. Limit summaries, counts, print, and action controls to the same permissions.
- Guard commands as well as views. Switching to Aunt Noi must also limit what she can read or change through Overview, Calendar, Wellbeing, and Handover. Keep unrelated household details and Chiikawa's check-in private. Revoking a task grant removes the view and cancels that actor's outstanding requests for the affected work. Use clearly labeled demo roles with fictional data.

### Interface and reliability

- Show **Awaiting reply**, **Coverage confirmed**, and care progress separately. Show the reason for an uncovered task and a specific action such as reviewing availability or requesting another option.
- Retain relevant input during validation and failed saves. Prevent duplicate writes. If storage is unreadable, show recovery or reset before displaying a care plan. If a write fails, explain that the change was not saved and offer a retry.
- Show service listings and simulated inquiries separately. Transport confirmation covers transport only. A remote appointment change requires explicit simulated provider approval and review of any affected assistance. A service confirmation must link to its task or calendar arrangement where applicable.
- Include readable status text alongside color, labels for controls, focus after navigation and state changes, and an accessible list view. The skip link must focus the main landmark. Print only data visible to the current role.

## Implementation plan

Build the shared care records and permission checks first where the tasks depend on them. The name, service labels, and emergency contacts can be developed independently. Add the seven-day state model before the weekly wellbeing calculations. Use the two original screenshots as references for the toolbar label and the placement of service tags.

### Files and execution order

| File | Responsibility |
| --- | --- |
| `index.html` | Update the toolbar, render the selected scenario in existing screens, add category labels and emergency contacts, and expand wellbeing views. Continue using it as the app entry point. |
| `demo-scenarios.js` | Add the organizer display name, dated scenario data, scenario switching, and legacy demo state migration. |
| `wellbeing.js` | Add pure calculations for workload, rest windows, and check-in history from authorized shared records. |
| `tests/demo-scenarios.test.cjs` | Test valid day selection, independent state, migration, and reset. |
| `tests/wellbeing.test.cjs` | Test workload, rest conflicts, date boundaries, and role isolation. |
| `README.md` | Keep the consolidated requirements, implementation steps, and observed acceptance results. |

Load the two new scripts as local classic scripts before the existing app script so direct file opening keeps working. Expose their pure functions through `globalThis.CwbDemo` and `globalThis.CwbWellbeing`, with CommonJS exports for `node --test`. Keep DOM actions in `index.html`.

### Task 1 — Rename the organizer to Chiikawa

**Files:** `demo-scenarios.js`, `index.html`, `tests/demo-scenarios.test.cjs`, `README.md`.

**Interface:** `organizerName: string` is `Chiikawa`. The existing organizer key `MM` remains internal and maps to that display name in every fixture and restored session.

- Add a test that the organizer key `MM` still resolves to the same actor and renders the display name `Chiikawa`. Run `node --test tests/demo-scenarios.test.cjs` and verify the new test fails before changing the app.
- Use one display name in the toolbar, role selector, family profile, timeline, coverage messages, Care Circle, My Wellbeing, print view, and any other user-facing reference. Build the toolbar label from the display name and current day. The default label reads `Chiikawa’s Family · Tuesday Demo`.
- Refresh with saved organizer and caregiver sessions. Verify that each role has the same permitted actions and that the interface and print view use Chiikawa wherever the organizer name appears.
- Run the scenario tests and record the result. Older screenshots may still show MM, the former display name.

### Task 2 — Add Monday through Sunday scenarios

**Files:** `demo-scenarios.js`, `index.html`, `tests/demo-scenarios.test.cjs`, `README.md`.

**Interfaces:**

- `SCENARIOS` maps `mon`, `tue`, `wed`, `thu`, `fri`, `sat`, `sun` to `{ id, weekday, date, title, timeZone, seed }` in Monday-first order. `seed` contains events, tasks, helpers' availability, and any starting history. Each live day gets its own copy.
- `selectScenario(state, id)` returns the new selected day without altering the other days. `resetScenario(state, id)` restores that day's seed only. Unknown IDs are rejected without mutating state.
- Persist a versioned store under `cwb2050:v2` with `activeScenarioId` and `scenariosById`. Keep the current role and view outside each day's operational records. Apply the role's permissions to the selected scenario and its actions. Use `tue` for a fresh session. Persist changes to the active day and the selected day, including after refresh.
- Add failing tests for seven unique IDs and matching weekdays, Monday-to-Sunday order, Tuesday default, no shared mutable records, invalid selection, day-only reset, and reload from serializable state. Include a test that switching days while a request is pending cannot give it a response or affect either day's coverage.
- Replace the fixed toolbar subtitle with a labeled `Demo day` selector beside the display label. Show all seven full weekday labels. Show the selected date and scenario title on Overview and in Calendar or its print header. Keep the active view during a day change and rerender Care Circle, Services, Handover, and Wellbeing from the selected day's records. Keep service directory references global and demo requests task-specific.
- Seed the following day-specific situations. Use distinct dated event and task IDs per scenario and include any necessary helper availability and role permissions. All dates below are in the fictional week of 21–27 November 2050, in Asia/Bangkok (`+07:00`). Use the shared coverage rules to derive the reason and next action.

| Day in 2050 | Scenario and fixture | Result to demonstrate |
| --- | --- | --- |
| **Mon 21 Nov** | **Routine appointment.** Grandma's clinic visit 10:00–10:30 needs accompaniment 09:45–11:00. Aunt Noi is available 09:30–11:30. | Request pending leaves care open. Accepting the matching reviewed scope covers accompaniment. |
| **Tue 22 Nov** | **Work and care overlap.** Chiikawa works 09:00–11:00 and Husband is unavailable 09:00–12:00. Grandma's visit 10:00–11:00 needs two separate assistance tasks at 09:30–11:30. Grandpa needs supervision 10:30–12:00. | Three initial gaps. Aunt Noi can cover the two compatible Grandma tasks. Provider 1 declines Grandpa's request. Provider 2 can confirm. A cancellation reopens only affected coverage. |
| **Wed 23 Nov** | **Appropriate home help.** Grandpa needs supervision 10:30–11:30. A transport-only helper and a sample home support provider are both available. | A free driver cannot cover supervision. The home support role needs explicit simulated fit review and acceptance. |
| **Thu 24 Nov** | **Time change.** Grandma's appointment 10:00–10:30 has an accepted accompaniment slot 09:30–11:00. Move the required slot to 11:15–12:15 during the demo. | The existing confirmation is historical. Coverage reopens and a stale reply cannot confirm the new time. |
| **Fri 25 Nov** | **Handover.** Grandpa has covered support 09:30–10:30. The helper then reports a partial or uncertain outcome and adds a follow-up. | The next caregiver identifies remaining work and its source. Covered staffing does not mark care complete. |
| **Sat 26 Nov** | **Weekend respite.** Grandpa needs support 13:00–14:00 while Chiikawa wants rest 13:00–13:30. No backup is confirmed at reset. | The proposed rest slot needs coverage or a different time. A confirmed backup can free that slot. |
| **Sun 27 Nov** | **Quiet planning day.** Chiikawa has a planning block 16:00–16:30 and no hands-on care task for the selected day. | Show an honest empty care state. Chiikawa can plan a break or review the week without fabricated tasks. |


**Tuesday demonstration**

The initial Tuesday view opens as Chiikawa with three uncovered requirements across two recipients and no requests or outcomes. Aunt Noi (Relative A) is recorded available 09:30–11:30. Sample Provider 2 is recorded available 10:30–12:00.

1. Chiikawa views the three gaps and sends two named requests to Relative A, plus a simulated inquiry for Grandpa. All remain uncovered while waiting.
2. Provider 1 declines. Grandpa's gap remains visible and Chiikawa can try Provider 2.
3. Relative A accepts Grandma's transport first and then her accompaniment. Each response affects only its task. Provider 2 reviews and accepts Grandpa's support. Coverage updates across the app while care progress remains **Not started**.
4. Grandpa's helper opens the scoped instructions, performs the agreed fictional support in the demo, and records the outcome. Add the next day's fictional supervision visit, **23 November 2050, 10:30–10:45**, as an open follow-up requiring separate help. Keep it in Tuesday's case history so it does not change Wednesday's independent demo.
5. Reset and isolate the failure branches. Cancel Provider 2 after confirmation but before care, cancel just one Grandma request, or edit one task's period. Verify the expected gap reopens and unrelated arrangements remain intact.

**Saved progress and reset**

- Handle the current `cwb2050` save during first run. Retain the old key as a backup. Import valid Tuesday rest and check-in values. Present old requests and service replies as previous Tuesday activity needing review, with their original scope, because the dated Tuesday fixture contains newly separated tasks. Verify that legacy acceptance does not grant coverage for a new task. Handle malformed or unsupported data through the existing requirements for explicit recovery, without silently showing confirmed care.
- Label reset `Reset this demo day` and identify the selected day in the confirmation. Restore only that day and retain all other days and their saved check-ins. Return to the selected day's initial organizer view after an authorized reset.
- Run `node --test tests/demo-scenarios.test.cjs`. In the app, change days after sending requests, accepting one, and recording a handover. Refresh and reset Tuesday. Verify the selected day, saved history, pending counts, and unrelated days behave as specified.

### Task 3 — Label and color Find Care service types

**Files:** `index.html`, `README.md`.

**Interface:** Use the existing category field to choose a CSS class and a visible text label for each card in both the external directory and demo catalogue.

- Before the change, open Find Care and verify the screenshot baseline. Titles are bold and category text is absent beneath each title.
- Keep the bold service name. Put the category tag on its own line immediately beneath the name, above the description. Give each type a consistent background, foreground, and optional card accent across both sections.

| Category shown under the name | Color | Tag background | Tag text |
| --- | --- | --- | --- |
| Teleconsultation | Blue | `#E9EEFF` | `#1C3177` |
| Home care & nursing | Teal | `#DFF3EE` | `#14574D` |
| Transport | Amber | `#FFF0D6` | `#6B4000` |
| Caregiver support | Purple | `#F0E8FA` | `#542B78` |

- Verify each filter on desktop and narrow mobile widths. Check a long service name, a tag that wraps, keyboard focus, and an unstyled or printed page where category meaning remains readable in text. Status badges such as `Provider reply pending` remain separate from category tags. Preserve the division between provider websites and the simulated catalogue.

### Task 4 — Add emergency contacts at the bottom of Find Care

**Files:** `index.html`, `README.md`.

**Interface:** Add an `Emergency numbers` section after both service listings, outside category filtering and independent of day and role. Both country headings and the call type are visible at once.

- Verify the stored number-to-service mapping against the sources below before adding or changing it. Keep the source and checked date near the section. Use the following numbers verified on 11 December 2026.

| Country | Show in the app | Source |
| --- | --- | --- |
| Thailand | Medical emergency / ambulance **1669**, police / urgent emergency **191**, fire and rescue **199** | [Thailand government emergency contact list](https://thailand.go.th/public/index.php/issue-focus-detail/useful-hotlines-for-tourist-assistance-during-songkran-in-thailand), [Bangkok Metropolitan Administration safety information](https://expat.bangkok.go.th/expat/health-safety) |
| Japan | Fire or ambulance **119**, police **110** | [Japan National Tourism Organization emergency numbers](https://www.japan.travel/en/plan/hotline/), [Fire and Disaster Management Agency ambulance guide](https://www.fdma.go.jp/publication/portal/items/portal001_pamphiet_english.pdf#page=2) |

- Show the digits as both readable text and `tel:` links, with a country and service name available to assistive technology. Use the text `Use the number for the country you are in.` Use one emergency action per link, without a simulated request, sign-in, geolocation, or automatic call.
- Verify `tel:1669`, `tel:191`, `tel:199`, `tel:119`, and `tel:110` by inspecting the targets. Test all category filters, mobile layout, keyboard navigation, and print. The contact section remains visible on all days. Verify link behavior without placing live emergency calls.

### Task 5 — Expand My Wellbeing

**Files:** `wellbeing.js`, `index.html`, `tests/wellbeing.test.cjs`, `README.md`.

**Interfaces:**

- `summarizeWeek(scenariosById, actorId)` returns one row for each dated scenario with `{ scenarioId, confirmedCareMinutes, openCareCount, restMinutes }`. Count only current valid organizer coverage in confirmed minutes. Merge overlapping intervals to avoid double-counting a compatible bundle. Count open care needs separately. These metrics describe the demo schedule.
- `findRestOptions(day, actorId, durationMinutes)` returns up to three earliest available windows on 15-minute boundaries between 08:00 and 20:00 local time, excluding known commitments and open care responsibilities that overlap. `validateRestBlock(day, actorId, start, end)` distinguishes a normal reservation from a tentative reservation needing coverage and rejects invalid intervals, overlaps with existing commitments, or a different date.
- `readCheckIn(day, actorId)` returns the current day's organizer record or no record. `saveCheckIn(day, actorId, fields)` updates the day's single private entry only for the organizer. Preserve the existing optional sleep, energy, and stress choices. Support clearing an entry. Missing days stay blank in history.

- Add failing tests for the weekly seven-row calculation, overlap without double counting, no confirmed work for a pending request, rest conflict versus adjacent intervals, no suggestion across day boundaries, one saved check-in per date, and denied access as a supporting caregiver or provider. Run `node --test tests/wellbeing.test.cjs` and verify the expected failures.
- Add **This week** and **Selected day** views. Show confirmed care time, open care needs, and reserved rest. Each weekly row opens its own day. Explain whether a value is scheduled, open, or missing. On Sunday, show a useful empty state.
- Replace the fixed rest button with a **Plan a break** form. Offer 15, 30, 45, and 60 minutes with a start time. Let Chiikawa add, edit, and remove a rest block. Show the same block in Overview and Calendar. Display `Needs coverage` for a saved tentative block overlapping unresolved care and offer **Ask for help** to open the matching Care Circle task for that day. No request is sent until Chiikawa reviews and confirms it. Never label a tentative slot protected.
- Add an optional **Check-in history** for the seven demo dates. Show undecided or missing entries clearly and let Chiikawa edit or clear the current date. Keep responses and history out of other actors' direct routes, cards, summaries, and default print output. Show care-planning actions based on open tasks and free time. Keep check-ins as self-reports.
- Run `node --test tests/wellbeing.test.cjs`. Manually test Saturday's overlapping respite example before and after backup confirmation. Check day switching, refresh, editing and removing rest, empty history, and an attempted Wellbeing deep link while viewing as Aunt Noi. Confirm that an unauthorized action cannot read or write the organizer's data.

## Acceptance checklist

Run each case against the build. Record the build version, actor, fixture or branch, result, tester, date, and evidence or issue. Record results for both the original care workflow and the December updates. Every check below is pending until observed in the updated build.

- [ ] **AC-01 · Retrieve and trace information.** From Overview, Chiikawa can find Grandma's source, update date, instructions, appointment window, assistance window, and named helper or “not yet arranged.” Editing the permitted source updates linked views. Sample information stays marked unverified.
- [ ] **AC-02 · Send and wait.** A pending family request or service inquiry survives refresh and leaves the task uncovered. Only the named, permitted role can accept it. Acceptance records actor, time, and scope without changing progress to completed.
- [ ] **AC-03 · Evaluate multiple requests.** Transport acceptance leaves accompaniment open. Both compatible scopes can be covered by Relative A. If Aunt Noi's earlier accepted Grandpa offer conflicts and Provider 2 supplies valid coverage, show the valid offer. Surface competing valid offers for Chiikawa to review.
- [ ] **AC-04 · Check intervals and conflicts.** Test partial time, missing availability, a back-to-back commitment, overlapping work or recorded travel, overlapping recipients, invalid intervals, and two separate partial offers. No incompatible task appears covered.
- [ ] **AC-05 · Review task fit.** An available helper with unknown or unsuitable fit leaves the task uncovered. Test the organizer and simulated provider review paths. A transport-only offer cannot cover accompaniment, and a known mismatch cannot be sent as suitable help.
- [ ] **AC-06 · Recover from failure.** Decline keeps the need open, retry creates a new request, and cancellation reopens just the relevant gap. Cancelling a task marks it “No longer required” with a reason. Confirming transport creates a linked transport arrangement without closing accompaniment.
- [ ] **AC-07 · Update a care plan.** Change Grandma's transport period, then try replying to the earlier request. The old request stays closed, scope review is required, and unrelated accepted requests remain intact. Change the appointment time alone and verify that assistance review becomes visible.
- [ ] **AC-08 · Read and correct handover.** Verify completed, partly completed, not completed, and uncertain outcomes, plus an open follow-up. A later attributed correction preserves prior history. Uncertainty after a prior completion reopens attention. Cancelling an arrangement preserves performed work.
- [ ] **AC-09 · Check permissions.** As Aunt Noi and as a provider, verify allowed instructions and replies, denied edits outside the scope, and no private check-ins or unrelated details in views or print. Revoking access removes the scoped view and reopens affected outstanding care.
- [ ] **AC-10 · Verify persistence, recovery, and accessibility.** Check changes across views and after refresh, blocked saves, invalid or outdated storage, empty filters, duplicate submissions, reset, keyboard skip and focus, zoom, narrow layout, and simulation labels.

- [ ] **AC-11 · Organizer display name.** Verify Chiikawa throughout the app, including saved sessions, dashboard, role selector, Calendar, Care Circle, Wellbeing, and print. Keep existing organizer permissions and references intact.
- [ ] **AC-12 · Seven independent scenarios.** Verify the weekday and date of all seven choices and Tuesday as the fresh default. Check day switching without data bleed, refresh, invalid IDs, and day-only reset. Verify that imported Tuesday activity stays historical until reconfirmed for the correct scope.
- [ ] **AC-13 · Find Care categories.** Both catalogues show the text tag immediately below each bold name. The four colors match the table. Filtering, narrow layouts, print, and keyboard navigation preserve readable labels and distinct request status.
- [ ] **AC-14 · Emergency contacts.** Thailand and Japan remain visible at the bottom of Find Care for every category and demo day. Verify the five country-specific link targets, readable labels, and print output without calling live numbers.
- [ ] **AC-15 · My Wellbeing.** Verify a seven-row workload summary without double counting, flexible breaks, tentative rest during Saturday's uncovered care, and a rest block that appears in both Overview and Calendar. Check private check-in history, empty days, persistence, and denied access as another role.

## Delivery and participant evaluation

Please provide runnable source and launch instructions, a resettable offline-capable demonstration, the completed acceptance checklist with evidence, and a short list of known issues. Run `node --test tests/*.test.cjs` from the repository root. Open `index.html` directly at desktop and phone widths. Rehearse Tuesday and Saturday offline and record the browser, actor, action, and outcome. Provider reference links require connectivity.

Once P0 is working, use the agreed scenario to test five participant tasks: retrieve information, identify uncovered care, request help and interpret the reply, recover after a decline or cancellation, and read or write a handover. Compare equivalent tasks using the participant's usual paper, phone, calendar, or message routine. Record success, assistance, repeated entry, missed responsibilities, and status misunderstandings. The findings address usability of the prototype. Provider participation and clinical outcomes require separate evaluation.
