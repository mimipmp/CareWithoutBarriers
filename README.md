# Care Without Barriers 2050

**Family Care Coordination for Future Home Hospital**  
**GATI 11 · Group 5 · Developer Handoff README · v2.0 · 25 October 2026**

> **One family. Many health needs. One coordinated care system.**  
> **PLAN** shared care, **CONNECT** people and services, **SUPPORT** the caregivers.

## 1. Product brief

Build a **responsive, functional family healthcare coordination web app** that reduces the administrative and mental workload of a primary family caregiver. It must connect information, schedules, people, and potential support options in **one shared workflow**, rather than offering unrelated feature pages.

**Core question:** How can a working caregiver coordinate several family members' healthcare needs, reduce avoidable scheduling/travel burdens, share responsibilities, and protect their own wellbeing?

**What makes this different from a generic calendar:** The system understands **who needs care, who must accompany/supervise them, who is available and qualified, and whether care coverage is confirmed**. It proactively finds scheduling and coverage problems, proposes options, and lets humans approve consequential actions.

### 1.1 Core experience

1. **PLAN:** Consolidate profiles, appointments, medication *reminders*, work/personal events, and necessary caregiving; detect conflicts.
2. **CONNECT:** Coordinate family helpers and present relevant home, online, community, transport, and in-person care arrangements.
3. **SUPPORT:** Distribute tasks and make the organizer's own time and wellbeing visible.

### 1.2 Product boundaries

- This is a **student prototype for a fictional 2050 scenario**, not a clinically certified medical device, diagnostic tool, emergency system, hospital booking system, or EHR.
- It **must not** make a diagnosis, decide that someone can skip required medical care, change prescriptions, infer medication doses, or claim that providers/caregivers have accepted requests when they have not.
- **Only healthcare providers determine** whether an in-person visit can be replaced by teleconsultation or home care.
- **Use fictional seed data only** for the public/demo environment. Do not upload real medical records or sensitive survey responses into an unsecured development database or AI prompt.

## 2. Target users and demo household

### Primary user

**MM**, age 45 in 2050, is a working mother in Thailand and the primary family-care organizer. She juggles work, parenting, appointments, home supervision, coordination and her own rest.

### Fictional household

| Person | Age | Context / care requirements |
|---|---:|---|
| MM | 45 | Works; organizes household healthcare; needs personal time |
| Grandma | 75 | Diabetes and hypertension; routine follow-ups and home health logs |
| Grandpa | 75 | Cancer; bedridden; ongoing home supervision/care |
| Husband | 45 | Busy job; can help only when available |
| Son | 15 | Generally healthy; school schedule |

### Secondary actors

- Family helpers/relatives and approved backup caregivers
- Professional home-care workers / nurses
- Clinics, hospitals, pharmacists, community care services
- Transport/accessible transport providers

**Important:** Do not assume that every family member needs medical treatment. A family profile should exist even for healthy members because their availability affects the schedule.

## 3. Site map and pages

Suggested navigation: **Home | Family | Calendar | Care Circle | Find Care | My Wellbeing**. AI assistance is **embedded across relevant pages**, not necessarily a separate complex product.

### 3.1 Home / Family Dashboard (`/`)

**Purpose:** Answer, at a glance: *What needs attention? Who needs help? What is unresolved today?*

Must show:
- Family summary cards: name, age, key care needs, next scheduled item
- Today's and tomorrow's appointments, reminders and care tasks
- **Unresolved conflicts** and **care coverage gaps** with clear status
- Pending/accepted caregiving requests
- Quick actions: **Add event**, **Assign caregiver**, **View conflict**, **Find service**
- **Proactive Care Briefing** based on real stored demo data (see section 5)

**Acceptance:** Changes anywhere in the app are reflected on the dashboard immediately or on refresh, without manually duplicating entries.

### 3.2 Family Members (`/family` and `/family/:id`)

Profile fields (keep edit forms short; optional fields are allowed):
- Name, age/date of birth, relationship, care needs, important contacts
- Health conditions, medications **as user-entered reference/reminder data**, allergies/care notes where appropriate
- Doctors/providers and locations
- Upcoming appointments and associated tasks
- Care needs: escort, accessibility, home supervision, transport, etc.
- Visibility/permissions for sensitive information

Must support **create / view / edit** and link records to calendar events and care tasks. Healthy household members may have only basic information and availability.

### 3.3 Smart Care Calendar (`/calendar`) — **HERO FEATURE**

Must support:
- Day/week view (month view is optional)
- Create/edit/delete a personal, work, school, appointment, home-care, or medication-reminder event
- Each event: participant(s), start/end, event type, location or virtual mode, assigned caregiver(s), **escort/supervision requirement**, flexibility (fixed/requestable), and status
- Different visual styles for medical care, personal commitments, caregiver assignments, and unresolved conflicts; don't rely on color alone
- Conflict cards explaining **why** an event cannot be covered and **who is affected**
- Action buttons linking to **Care Circle** / **Find Care** / **request a change** (not automatic rescheduling)

**Conflict cases to implement first:**
1. The **same caregiver** is assigned to overlapping commitments.
2. A patient needs an **escort/supervisor**, but no confirmed available caregiver is assigned.
3. An assigned caregiver's **work or protected time** overlaps with the assigned task.
4. Optional: a caregiver can't reasonably cover back-to-back events at distant locations (configurable travel buffer; never invent travel-time estimates).

**Never treat a pending request as confirmed coverage.** Recompute warnings when event times, availability, assignments, or acceptance status changes. Provide clear next-step suggestions with assumptions.

### 3.4 Care Circle (`/care-circle`)

**Purpose:** Distribute care instead of expecting MM to do everything.

- Show helpers, relationship/role, stated availability, and relevant task capacity/eligibility
- Create task: patient, care activity, start/end, notes, required assistance, suggested caregiver
- Assign/request another caregiver; status flow: **unassigned → requested → accepted / declined → completed**; cancellation allowed
- Distinguish **requested** from **accepted**; only accepted, non-conflicting coverage resolves a coverage gap
- Reflect any assignment or status update in Calendar and Dashboard
- If no one is suitable, explicitly show **“No confirmed coverage”** — do not fabricate availability
- Show workload by person using scheduled task hours, but do not force an unsafe or unwilling person to accept a task

### 3.5 Help & Care Services (`/services`)

**Purpose:** Explore alternatives and organize logistics, not provide medical triage.

Service categories:
- Provider-approved teleconsultation / routine follow-up
- Home nursing, monitoring support, rehabilitation, medicine delivery
- Community health support
- Companion care / buddy talk / caregiver support
- Transport and accessible transport
- Hospital/clinic visits

For the MVP, build a **searchable fictional/sample directory**: category, description, location/remote, accessibility, eligibility notes, contact/request option and stated availability. Add simple filters.

A request can be drafted/submitted in the demo, with explicit **pending** state; provider confirmation must be simulated or entered manually. When confirmed, it creates/updates a Calendar event. **No implied live connection** to actual hospitals, bookings, transport providers or video-doctor consultations.

### 3.6 My Wellbeing (`/wellbeing`)

**Purpose:** Make MM visible as a person, not only a resource.

- Personal care-task hours and upcoming workload using actual planned tasks
- Simple optional check-in: sleep, energy/mood/stress **self-report** (no clinical assessment)
- Personal appointments and rest-time blocks on Calendar
- Flag unprotected rest time or excessive scheduling pressure as **planning insights**, not a diagnosis of burnout
- Provide a way to ask Care Circle for help before blocking rest time where care coverage is required
- Keep personal wellbeing responses **private by default**

## 4. Required end-to-end demo story

**“An overwhelming Tuesday in 2050”** (fictional events):

| Time | Person | Event / requirement |
|---|---|---|
| 09:00–11:00 | MM | Work meeting; unavailable |
| 10:00 | Grandma | Routine follow-up; needs an escort |
| 10:30 | Grandpa | Home supervision required |
| 09:00–12:00 | Husband | At work; unavailable |

The prototype should demonstrate the following **observable state changes**:

1. MM opens **Home** and sees an unresolved care coordination warning.
2. **Calendar** shows exactly why the schedule is infeasible (work conflict + no confirmed escort/supervision coverage).
3. **Care Conflict Solver** proposes feasible *options*, such as finding an eligible backup caregiver or requesting a different appointment time / provider-approved remote follow-up.
4. MM sends a **Care Circle** task request to a demo backup caregiver.
5. The request remains **Pending**; no conflict is shown as solved yet.
6. Switch to the demo caregiver account/view; caregiver **Accepts** (if available and eligible).
7. Dashboard/Calendar updates: the corresponding coverage warning is resolved **only if actual requirements are met**. Any remaining gap stays visible.
8. MM creates a personal rest block and sees the updated family care plan and daily summary.

The final GATI demonstration is expected to include a **10-minute presentation + 5-minute acted/recorded skit**, so design this flow to be reliable even offline or without third-party APIs.

## 5. AI assistance and autonomy — professor feedback

**Goal:** Move from a passive calendar to a **proactive care coordinator**, while keeping humans in control.

### 5.1 Automate what is deterministic (required)

| Feature | Behavior | Approval? |
|---|---|---|
| Conflict detection | Flag time/coverage conflicts when data changes | None needed |
| Missing coverage detection | Identify unassigned or unconfirmed essential tasks | None needed |
| Daily care briefing | Summarize upcoming events, pending tasks and conflicts | None needed |
| Candidate caregiver suggestions | Rank **actually available and eligible** people based on stated availability and workload | MM reviews before request |
| Care arrangement options | Show alternative time/support modes with explicit assumptions | MM reviews; clinical/provider approval where relevant |

**Implementation approach:** Start with **rules/constraints**, not an LLM. Make it explainable (e.g. “MM is busy 09:00–11:00 and Grandma needs an escort at 10:00”). Suggestions must never silently overwrite the schedule.

### 5.2 Add an optional AI conversational layer (P1/stretch)

Examples of supported questions:
- “What conflicts do we have tomorrow?”
- “Who is available to help Grandpa on Tuesday?”
- “Summarize Grandma's upcoming appointments.”
- “Which tasks still have no confirmed caregiver?”
- “Prepare a message asking for backup care.”

If using an LLM:
- Retrieve only **authorized, structured app data**; pass minimum necessary fields.
- Produce explanations and **draft actions**; do not let the model independently change records or send external requests.
- Display the data basis and uncertainty; if information is absent, say **“I don't have that information.”**
- Never offer clinical diagnosis, treatment, medication changes or a determination that a hospital visit is unnecessary.
- Put all meaningful mutations behind **user confirmation and server-side validation**.
- Provide a **rule-based briefing fallback** when an API key, network, or model is unavailable.

### 5.3 Autonomy levels

- **Auto (low-risk):** calculate conflicts; mark unconfirmed care coverage; produce an on-demand briefing.
- **Suggest + approve:** rearrangement proposals, helper matching, task request drafts and personal-time suggestions.
- **External confirmation required:** caregiver acceptance, provider appointment changes, professional home care, transport/service bookings.
- **Never automated:** diagnosis, prescriptions, medical urgency judgment, clinical substitution or disclosure of private records without permission.

## 6. Shared data model (suggested; adapt to your framework)

Use stable IDs and timestamps. All UI modules must read/write a **single underlying data source**.

| Entity | Key fields |
|---|---|
| `Household` | id, displayName, memberIds |
| `User` | id, householdId, linkedMemberId, role, permissions |
| `FamilyMember` | id, name, age, relationship, careNeeds, healthProfileVisibility |
| `HealthProfile` | memberId, conditions, medicationReminders, providerContacts, optionalNotes |
| `Caregiver` | userId/memberId, eligibility/skills, availabilityBlocks, assignedTasks |
| `CalendarEvent` | id, memberIds, kind, startAt, endAt, timezone, location, fixedOrRequestable, assistanceRequired, status |
| `CareTask` | id, patientId, eventId, assigneeId, requiredRole, startAt, endAt, status, notes |
| `ServiceOption` | id, category, location, mode, requirements, contact, verificationStatus |
| `ServiceRequest` | id, optionId, requesterId, eventId, status (draft/pending/confirmed/declined) |
| `WellbeingEntry` | id, userId, date, optionalSleep/mood/stress, privateByDefault |

**Minimum requirements:**
- Updates to an event/task must propagate to Dashboard, Calendar and Care Circle.
- Times should be unambiguous (store ISO timestamps + timezone). Demo defaults to Thailand time; allow Japan time during team testing.
- Do not conflate **event ownership**, **care recipient**, and **responsible caregiver**.
- Model **availability** separately from task assignment; a caregiver can decline a request.
- If demo uses a single login, provide an explicit **demo role switch** for caregiver acceptance without pretending real multiuser authorization exists.

## 7. UX guidelines

- Warm, calm, readable, modern family healthcare UI; accessible contrast, keyboard navigation, large click targets, clear states.
- Prioritize **clarity over futuristic decorations**. MM should immediately see what needs attention.
- Use approachable wording: “Needs a caregiver”, “Request pending”, “Coverage confirmed”, “Conflict unresolved”.
- Differentiate **information**, **suggestion**, **request**, and **confirmed action** everywhere.
- Responsive desktop and mobile; empty, loading, error and success states.
- Support clear labels and avoid color-only indicators; design for older adults and low digital literacy.
- Prepare app copy/data for future Thai, English and Japanese localization; a complete three-language implementation is optional.

## 8. Build priorities (scope control)

| Priority | Deliverable | Definition |
|---|---|---|
| **P0 — must ship** | Family profiles + Home dashboard | CRUD for fictional household; upcoming tasks and statuses |
| **P0 — must ship** | Shared Calendar | Create/edit events and caregiver requirements |
| **P0 — must ship** | Conflict & coverage engine | Correctly flags and explains the Tuesday demo conflicts |
| **P0 — must ship** | Care Circle | Request → accept/decline → update real coverage state |
| **P0 — must ship** | Proactive briefing | Rule-based summary of tasks, conflicts, and uncovered care |
| **P1 — if P0 works** | My Wellbeing | Self-check-in, workload view, rest block; private by default |
| **P1 — if P0 works** | Help & Care Services | Demo catalogue, service request, pending/confirmed states |
| **P1 — if P0 works** | Caregiver workload suggestions | Explainable, rule-based matching; no forced assignments |
| **P2 — stretch** | LLM natural-language assistant | Answers only from authorized stored demo data |
| **P2 — not required** | Real hospital, telehealth, transport APIs; IoT; payment; EHR | Future integrations only |

**Project rule:** Do not sacrifice reliability of P0 to build a flashy but untrustworthy AI chat feature.

## 9. Acceptance tests / definition of done

Developers should demonstrate all **P0** items without editing source code mid-demo:

- [ ] Add/edit a household member and see the change on Home.
- [ ] Create/edit a healthcare event and see it on Calendar, profile, and Home.
- [ ] The Tuesday scenario reliably displays conflicting appointments and an **uncovered required care task**.
- [ ] An overlapping caregiver assignment is flagged.
- [ ] System shows **why** the conflict exists and offers possible next steps.
- [ ] Requesting a caregiver does **not** resolve the warning before acceptance.
- [ ] An eligible caregiver can accept/decline (real account or clearly labeled demo role-switch).
- [ ] An accepted **nonconflicting** assignment updates care coverage everywhere.
- [ ] An unresolved task remains visible if no suitable help is available.
- [ ] Daily briefing reflects the current data, including pending and unresolved items.
- [ ] Reloading the page retains demo changes through database or suitable local persistence.
- [ ] Prototype works on laptop and mobile; shows accurate request statuses and errors.
- [ ] No real medical data is required or exposed during the public demo.

**Optional P1 test:** User can reserve rest time, browse an example service, and create a simulated service request with an honest pending state.

## 10. Suggested work split and deliverables

| Lead | Primary responsibility |
|---|---|
| **Garn — engineering** | App implementation, calendar, conflict/coverage engine, integration |
| **Kodai — ICE / Japan** | Shared data schema, rules/AI module, technical testing, localization considerations |
| **Baifern — BASCII** | UX, accessibility, wireframes, care journey, usability test design |
| **Shayan — BASCII** | User research, service/care stakeholder journeys, persona and skit |
| **Mimi — Environmental Engineering / PM** | Requirements, scope decisions, cross-feature QA, family/caregiver impact and final presentation |

All roles are proposed and can be reassigned. Use a shared issue board and repository; every completed feature needs a testable demo and owner.

### Suggested internal milestones

- **Late October:** freeze P0 scope, data schema, user journey and first UI.
- **Early November:** working Family / Dashboard / Calendar with seeded Tuesday scenario.
- **Mid-November:** real conflict handling and Care Circle acceptance loop.
- **Late November:** user testing, usability fixes, briefing and optional P1 items.
- **Early December:** freeze reliable demo, rehearse 5-minute skit and prepare Japan comparison questions.
- **December 14–18, Japan visit:** demonstrate, collect feedback and document adaptation requirements.

## 11. What the dev team should return

Please provide:

1. **Runnable source code** in a shared repository with setup instructions and any environment-variable names (never commit secrets).
2. **Seed/reset demo data** for MM's household and Tuesday scenario.
3. **A stable demo URL or offline-capable build** that can run for the presentation.
4. **Documented P0 acceptance test results** and a known-issues list.
5. **A simple architecture/data-flow diagram** showing Calendar ↔ Care Circle ↔ Dashboard ↔ briefing.
6. Clear labels for **real functionality vs simulated providers/AI**.

### Final vision

> In 2050, healthcare can happen at home, online, in the community or at a hospital. **Care Without Barriers helps families coordinate those choices without making one caregiver responsible for everything.**
