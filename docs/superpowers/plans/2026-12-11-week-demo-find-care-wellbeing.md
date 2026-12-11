# Weekly Demo, Find Care, and My Wellbeing Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add seven selectable demo days, use Chiikawa as the organizer's display name, label Find Care services by type, show official Thai and Japanese emergency numbers, and expand My Wellbeing.

**Architecture:** Keep the current static app entry point and use the shared care records specified in the developer README. Give each demo day independent dated records and saved progress. Derive service labels, weekly workloads, and rest availability from their respective data sources so the same rules apply in every view.

**Tech Stack:** HTML, CSS, vanilla JavaScript, browser local storage, Node's built-in test runner for the new state and scheduling rules, and an interactive browser smoke test. Keep direct opening of `index.html` viable.

**Spec:** [Developer requirements and acceptance checklist](../../../README.md), plus the five requested updates and the decisions below. Screenshot 1 identifies the top demo toolbar. Screenshot 2 identifies the Find Care cards and their bold service names. Both images are layout references.

## Global Constraints

- Use fictional household records and labeled demo replies.
- Keep separate request, coverage, and task progress states. A day switch or scheduled reminder never changes who accepted or what care was performed.
- Use `Asia/Bangkok` and dated local times with `+07:00` for the entire demo week. Display emergency numbers for the caller's physical country independently of the demo time zone.
- Update the visible organizer name to `Chiikawa` throughout the active app. Preserve stable IDs and existing request references.
- Keep the role restrictions in REQ-06. My Wellbeing is organizer-only, including after a direct route, role switch, print, or refresh.
- The new pages and controls must work by keyboard and on narrow screens. Keep text labels alongside color.
- Implement the shared task and request requirements from the README before relying on coverage and handover for the new scenarios. The Find Care presentation and emergency contacts can be built independently. This plan supplies a demo increment, with no backend or live booking dependency.

## Review Focus

1. A reply, edit, check-in, or reset on one day stays on that day. A legacy Tuesday reply must not accidentally confirm either new Grandma task. **Task 2.**
2. The new name appears in existing saved sessions while organizer actions still work. **Task 1.**
3. Filtering Find Care keeps each category legible and never hides both countries' emergency contacts. **Tasks 3–4.**
4. An accepted helper, an unfinished handover, and a rest block retain distinct meanings across the week. **Tasks 2 and 5.**
5. An unauthorized role cannot read or change check-ins through direct navigation, saved routes, or print. **Task 5.**

---

## Files and execution order

| File | Responsibility |
| --- | --- |
| `index.html` | Update the toolbar, render the selected scenario in existing screens, add category labels and emergency contacts, and expand wellbeing views. Continue using it as the app entry point. |
| `demo-scenarios.js` | Add the organizer display name, dated scenario data, scenario switching, and legacy demo state migration. |
| `wellbeing.js` | Add pure calculations for workload, rest windows, and check-in history from authorized shared records. |
| `tests/demo-scenarios.test.cjs` | Test valid day selection, independent state, migration, and reset. |
| `tests/wellbeing.test.cjs` | Test workload, rest conflicts, date boundaries, and role isolation. |
| `README.md` | Update display name, week fixture, Find Care behavior, wellbeing scope, and acceptance checklist when implemented. |

Load the two new scripts as local classic scripts before the existing app script so direct file opening keeps working. Expose their pure functions through `globalThis.CwbDemo` and `globalThis.CwbWellbeing`, with CommonJS exports for `node --test`. Keep DOM actions in `index.html`.

## Task 1 — Rename the organizer to Chiikawa

**Files:** `demo-scenarios.js`, `index.html`, `tests/demo-scenarios.test.cjs`, `README.md`.

**Interface:** `organizerName: string` is `Chiikawa`. The existing organizer key `MM` remains internal and maps to that display name in every fixture and restored session.

- [ ] Add a test that the organizer key `MM` still resolves to the same actor and renders the display name `Chiikawa`. Run `node --test tests/demo-scenarios.test.cjs` and verify the new test fails before changing the app.
- [ ] Use one display name in the toolbar, role selector, family profile, timeline, coverage messages, Care Circle, My Wellbeing, print view, and any other user-facing reference. Build the toolbar label from the display name and current day. The default label reads `Chiikawa’s Family · Tuesday Demo`.
- [ ] Refresh with saved organizer and caregiver sessions. Verify the new name appears and each role has the same permitted actions. Search the active interface and its printed output for visible `MM` labels. Use the requested name as text.
- [ ] Run the scenario tests and record the result. Update README descriptions and note that older screenshots use MM as the former display name.

## Task 2 — Add Monday through Sunday scenarios

**Files:** `demo-scenarios.js`, `index.html`, `tests/demo-scenarios.test.cjs`, `README.md`.

**Interfaces:**

- `SCENARIOS` maps `mon`, `tue`, `wed`, `thu`, `fri`, `sat`, `sun` to `{ id, weekday, date, title, timeZone, seed }` in Monday-first order. `seed` contains events, tasks, helpers' availability, and any starting history. Each live day gets its own copy.
- `selectScenario(state, id)` returns the new selected day without altering the other days. `resetScenario(state, id)` restores that day's seed only. Unknown IDs are rejected without mutating state.
- Persist a versioned store under `cwb2050:v2` with `activeScenarioId` and `scenariosById`. Persist active display role and view separately from each day's operational records. Use `tue` for a fresh session. Persist changes to the active day and the selected day, including after refresh.

- [ ] Add failing tests for seven unique IDs and matching weekdays, Monday-to-Sunday order, Tuesday default, no shared mutable records, invalid selection, day-only reset, and reload from serializable state. Include a test that switching days while a request is pending cannot give it a response or affect either day's coverage.
- [ ] Replace the fixed toolbar subtitle with a labeled `Demo day` selector beside the display label. Show all seven full weekday labels. Show the selected date and scenario title on Overview and in Calendar or its print header. Keep the active view during a day change and rerender Care Circle, Services, Handover, and Wellbeing from the selected day's records. Keep service directory references global and demo requests task-specific.
- [ ] Seed the following day-specific situations. Use distinct dated event and task IDs per scenario and include any necessary helper availability and role permissions. The table defines the intended demonstration and observable result. Populate the reason and next action through shared coverage rules.

| Day in 2050 | Scenario and fixture | Result to demonstrate |
| --- | --- | --- |
| **Mon 21 Nov** | **Routine appointment.** Grandma's clinic visit 10:00–10:30 needs accompaniment 09:45–11:00. Aunt Noi is available 09:30–11:30. | Request pending leaves care open. Accepting the matching reviewed scope covers accompaniment. |
| **Tue 22 Nov** | **Work and care overlap.** Chiikawa works 09:00–11:00 and Husband is unavailable 09:00–12:00. Grandma's visit 10:00–11:00 needs two separate assistance tasks at 09:30–11:30. Grandpa needs supervision 10:30–12:00. | Three initial gaps. Aunt Noi can cover the two compatible Grandma tasks. Provider 1 declines Grandpa's request. Provider 2 can confirm. A cancellation reopens only affected coverage. |
| **Wed 23 Nov** | **Appropriate home help.** Grandpa needs supervision 10:30–11:30. A transport-only helper and a sample home support provider are both available. | A free driver cannot cover supervision. The home support role needs explicit simulated fit review and acceptance. |
| **Thu 24 Nov** | **Time change.** Grandma's appointment 10:00–10:30 has an accepted accompaniment slot 09:30–11:00. Move the required slot to 11:15–12:15 during the demo. | The existing confirmation is historical. Coverage reopens and a stale reply cannot confirm the new time. |
| **Fri 25 Nov** | **Handover.** Grandpa has covered support 09:30–10:30. The helper then reports a partial or uncertain outcome and adds a follow-up. | The next caregiver identifies remaining work and its source. Covered staffing does not mark care complete. |
| **Sat 26 Nov** | **Weekend respite.** Grandpa needs support 13:00–14:00 while Chiikawa wants rest 13:00–13:30. No backup is confirmed at reset. | The proposed rest slot needs coverage or a different time. A confirmed backup can free that slot. |
| **Sun 27 Nov** | **Quiet planning day.** Chiikawa has a planning block 16:00–16:30 and no hands-on care task for the selected day. | Show an honest empty care state. Chiikawa can plan a break or review the week without fabricated tasks. |

- [ ] Handle the current `cwb2050` save during first run. Retain the old key as a backup. Import valid Tuesday rest and check-in values. Present old requests and service replies as previous Tuesday activity needing review, with their original scope, because the dated Tuesday fixture contains newly separated tasks. Verify that legacy acceptance does not grant coverage for a new task. Handle malformed or unsupported data through the existing requirements for explicit recovery, without silently showing confirmed care.
- [ ] Label reset `Reset this demo day` and identify the selected day in the confirmation. Restore only that day, retaining all other days and their saved check-ins. Preserve the role permissions for making changes to the demo.
- [ ] Run `node --test tests/demo-scenarios.test.cjs`. In the app, change days after sending requests, accepting one, and recording a handover. Refresh and reset Tuesday. Verify the selected day, saved history, pending counts, and unrelated days behave as specified.

## Task 3 — Label and color Find Care service types

**Files:** `index.html`, `README.md`.

**Interface:** Use the existing category field to choose a CSS class and a visible text label for each card in both the external directory and demo catalogue.

- [ ] Before the change, open Find Care and verify the screenshot baseline. Titles are bold and category text is absent beneath each title.
- [ ] Keep the bold service name. Put the category tag on its own line immediately beneath the name, above the description. Give each type a consistent background, foreground, and optional card accent across both sections.

| Category shown under the name | Color | Tag background | Tag text |
| --- | --- | --- | --- |
| Teleconsultation | Blue | `#E9EEFF` | `#1C3177` |
| Home care & nursing | Teal | `#DFF3EE` | `#14574D` |
| Transport | Amber | `#FFF0D6` | `#6B4000` |
| Caregiver support | Purple | `#F0E8FA` | `#542B78` |

- [ ] Verify each filter on desktop and narrow mobile widths. Check a long service name, a tag that wraps, keyboard focus, and an unstyled or printed page where category meaning remains readable in text. Status badges such as `Provider reply pending` remain separate from category tags. Preserve the division between provider websites and the simulated catalogue.

## Task 4 — Add emergency contacts at the bottom of Find Care

**Files:** `index.html`, `README.md`.

**Interface:** Add an `Emergency numbers` section after both service listings, outside category filtering and independent of day and role. Both country headings and the call type are visible at once.

- [ ] Verify the stored number-to-service mapping against the sources below before adding or changing it. Keep the source and checked date near the section. Use the following numbers verified on 11 December 2026.

| Country | Show in the app | Source |
| --- | --- | --- |
| Thailand | Medical emergency / ambulance **1669**, police / urgent emergency **191**, fire and rescue **199** | [Thailand government emergency contact list](https://thailand.go.th/public/index.php/issue-focus-detail/useful-hotlines-for-tourist-assistance-during-songkran-in-thailand), [Bangkok Metropolitan Administration safety information](https://expat.bangkok.go.th/expat/health-safety) |
| Japan | Fire or ambulance **119**, police **110** | [Japan National Tourism Organization emergency numbers](https://www.japan.travel/en/plan/hotline/), [Fire and Disaster Management Agency ambulance guide](https://www.fdma.go.jp/publication/portal/items/portal001_pamphiet_english.pdf#page=2) |

- [ ] Show the digits as both readable text and `tel:` links, with a country and service name available to assistive technology. Use the text `Use the number for the country you are in.` Use one emergency action per link, without a simulated request, sign-in, geolocation, or automatic call.
- [ ] Verify `tel:1669`, `tel:191`, `tel:199`, `tel:119`, and `tel:110` by inspecting the targets. Test all category filters, mobile layout, keyboard navigation, and print. The contact section remains visible on all days. Verify link behavior without placing live emergency calls.

## Task 5 — Expand My Wellbeing

**Files:** `wellbeing.js`, `index.html`, `tests/wellbeing.test.cjs`, `README.md`.

**Interfaces:**

- `summarizeWeek(scenariosById, actorId)` returns one row for each dated scenario with `{ scenarioId, confirmedCareMinutes, openCareCount, restMinutes }`. Count only current valid organizer coverage in confirmed minutes. Merge overlapping intervals to avoid double-counting a compatible bundle. Count open care needs separately. These metrics describe the demo schedule.
- `findRestOptions(day, actorId, durationMinutes)` returns up to three earliest available windows on 15-minute boundaries between 08:00 and 20:00 local time, excluding known commitments and open care responsibilities that overlap. `validateRestBlock(day, actorId, start, end)` distinguishes a normal reservation from a tentative reservation needing coverage and rejects invalid intervals, overlaps with existing commitments, or a different date.
- `readCheckIn(day, actorId)` returns the current day's organizer record or no record. `saveCheckIn(day, actorId, fields)` updates the day's single private entry only for the organizer. Preserve the existing optional sleep, energy, and stress choices. Support clearing an entry. Missing days stay blank in history.

- [ ] Add failing tests for the weekly seven-row calculation, overlap without double counting, no confirmed work for a pending request, rest conflict versus adjacent intervals, no suggestion across day boundaries, one saved check-in per date, and denied access as a supporting caregiver or provider. Run `node --test tests/wellbeing.test.cjs` and verify the expected failures.
- [ ] Add **This week** and **Selected day** views. Show confirmed care time, open care needs, and reserved rest. Each weekly row opens its own day. Explain whether a value is scheduled, open, or missing. On Sunday, show a useful empty state.
- [ ] Replace the fixed rest button with a **Plan a break** form. Offer 15, 30, 45, and 60 minutes with a start time. Let Chiikawa add, edit, and remove a rest block. Show the same block in Overview and Calendar. Display `Needs coverage` for a saved tentative block overlapping unresolved care and offer **Ask for help** to open the matching Care Circle task for that day. No request is sent until Chiikawa reviews and confirms it. Never label a tentative slot protected.
- [ ] Add an optional **Check-in history** for the seven demo dates. Show undecided or missing entries clearly and let Chiikawa edit or clear the current date. Keep responses and history out of other actors' direct routes, cards, summaries, and default print output. Show care-planning actions based on open tasks and free time. Keep check-ins as self-reports.
- [ ] Run `node --test tests/wellbeing.test.cjs`. Manually test Saturday's overlapping respite example before and after backup confirmation. Check day switching, refresh, editing and removing rest, empty history, and an attempted Wellbeing deep link while viewing as Aunt Noi. Confirm that an unauthorized action cannot read or write the organizer's data.

## Release checks and handoff

- [ ] Run `node --test tests/*.test.cjs` from the repo root, then run the README acceptance checklist for the shared care workflow. Include the end-to-end Tuesday scenario and all seven day switch and reset checks.
- [ ] Open `index.html` directly on desktop and at a narrow mobile width. Verify visible name and day, all filters, the emergency section, and keyboard focus across the new controls. Rehearse Tuesday and Saturday without a network connection. External reference links still require connectivity.
- [ ] Update `README.md` with the seven-day example, the new Find Care and wellbeing behavior, and actual acceptance results. Record browser, fixture, actor, and outcome for observed checks. Keep tasks unchecked until verified. Review and commit each scoped change through the team's normal workflow.
