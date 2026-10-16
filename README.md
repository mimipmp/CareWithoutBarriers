# Web Application — Product Requirements (Version 1.0 on 15 Oct)
**Project:** GATI 11 — Group 5
**Product Type:** Family Care Coordination Web Application
**Target:** Functional web prototype for December 2026

## 1. Project Overview
Care Without Barriers is a family-centered Future Home Hospital web application designed to help families coordinate healthcare responsibilities, access appropriate care services, and reduce the burden on primary caregivers.

The platform should provide one connected system for managing family health information, medical appointments, medication schedules, caregiver availability, healthcare services, and personal wellbeing.

Core Value Proposition:

Right care, for the right person, at the right place, at the right time — without overwhelming the caregiver.

The application must focus on three core functions:

| Function | Purpose |
|---|---|
| PLAN | Organize shared healthcare schedules, important care information, and detect scheduling conflicts |
| CONNECT | Coordinate suitable home-based, online, community, and hospital healthcare services |
| SUPPORT | Distribute caregiving responsibilities and protect the primary caregiver's personal wellbeing |

The platform should help the family answer:

1. Who needs care?
2. What needs to be done, and when?
3. Who is available to help?
4. Where can the required care be received?
5. How can the caregiver's own health and time be protected?

## 2. Target Users and Demo Scenario
#### Primary User

MM, 45 years old (Thailand, 2050)

A working mother responsible for managing healthcare for her multigenerational household while balancing work and family responsibilities.

#### Example Family Profiles
| Member | Age | Health / Personal Situation |
|---|---:|---|
| MM | 45 | Working mother, primary caregiver |
| Grandma | 75 | Diabetes, high blood pressure, regular health monitoring and follow-ups |
| Grandpa | 75 | Cancer, bedridden, needs regular home care |
| Husband | 45 | Busy work schedule; sometimes available for caregiving |
| Son | 15 | Healthy, attending school |

The prototype should initially use this household as its preloaded demonstration data, while allowing developers to add or edit family members.

## 3. Website Structure and Navigation
The application should have one shared navigation menu containing six primary pages:

1. Home / Family Dashboard
2. Family Members
3. Smart Calendar
4. Care Circle
5. Help & Care Services
6. My Wellbeing All pages must use the same family and care-task data. For example, when an appointment is created in the Smart Calendar, it should automatically appear on the Family Dashboard and in the relevant family member's profile. The website should be responsive and usable on both desktop and mobile devices.

## 4. Functional Requirements
### Page 1 — Home / Family Dashboard

Purpose: Provide an immediate overview of the family's current healthcare situation.

This is the website's landing page after login.

#### Required Components

##### A. Family Overview

- Display cards for all family members.
- Each card shows name, age, health status or condition summary, and next appointment or care task.

- Clicking a family member opens their detailed profile.

##### B. Today's Care Summary

- Upcoming hospital or clinic appointments
- Medication reminders
- Home nursing or caregiving tasks
- Work or school commitments affecting care
- Outstanding or overdue tasks

##### C. Important Alerts

- Scheduling conflicts
- Unassigned caregiving responsibilities
- Upcoming medical appointments
- Important reminders

##### D. Quick Actions

- Add appointment
- Add medication or care task
- Assign caregiver
- View calendar
- Find care service

#### Expected Behavior

The dashboard must update when underlying information changes elsewhere in the application.

Example: If Grandma's appointment is rescheduled in the Smart Calendar, the updated time should also be displayed on the dashboard.

### Page 2 — Family Members & Health Profiles

Purpose: Store important information for each family member in one accessible location.

#### Required Information

##### A. Personal Information

- Full name
- Age / date of birth
- Family relationship
- Contact information, when applicable
- General availability (work, school, or caregiving schedule)

##### B. Health Information

- Existing health conditions
- Current medications and prescribed schedules
- Allergies, if relevant and known
- Assigned doctors, hospitals, or clinics
- Important care instructions
- Next medical appointment

##### C. Care Requirements

- Needs assistance with mobility
- Needs transportation support
- Requires home supervision
- Requires home nursing
- Requires assistance with appointments or medication

#### Required Functions

- Add a new family member
- Edit profile information
- View individual medical and care schedules
- Access associated care tasks and responsible caregivers This page should serve as the single source of family profile information used throughout the website. Medical information must not be visible to every person automatically. Access should depend on permission and caregiving responsibilities.

### Page 3 — Smart Care Calendar

Purpose: Combine healthcare activities and personal commitments into one shared family calendar.

#### Required Functions

##### A. Shared Calendar

Display:

- Hospital/clinic appointments
- Medication reminders
- Teleconsultations
- Home nursing visits
- Caregiving tasks
- Work and school schedules
- Personal or rest time Support daily, weekly, and monthly views. Use different categories or colors to distinguish activities.

##### B. Add and Manage Events

Users should be able to:

- Create events
- Select related family member(s)
- Set date, start time, end time, location and event type
- Specify whether caregiver assistance is required
- Assign or request a caregiver
- Edit, reschedule or cancel events

##### C. Smart Conflict Detection — KEY FEATURE

The system should identify:

- Two appointments requiring the same person's attendance at overlapping times
- A caregiver assigned to multiple incompatible tasks
- A care task that requires supervision but has no confirmed caregiver
- Conflicts between caregiving duties and work/personal commitments

##### D. Coordination Suggestions

When a conflict is detected, display possible arrangements:

- Request another available caregiver
- Suggest an alternative scheduling slot
- Mark the task as requiring further coordination
- Show a possible remote-care alternative if that service is already offered and approved by the healthcare provider Do not automatically reschedule real medical appointments or decide whether clinical care can be replaced with telemedicine.

#### Expected Behavior

When a user changes the appointment or caregiver assignment, the conflict status should be recalculated immediately.

### Page 4 — Care Circle

Purpose: Distribute caregiving responsibilities among family members, relatives, and home-care workers.

#### Required Functions

##### A. Caregiver Network

- Display available caregivers and their roles.
- Show each caregiver's availability.
- Identify their assigned tasks.

##### B. Task Assignment

- Create care tasks.
- Assign tasks to another caregiver.
- Specify date, time, patient and instructions.
- Allow caregivers to accept or decline a request.
- Mark tasks as pending, accepted, in progress, or completed.

##### C. Care Coverage

- Identify periods without confirmed caregiver support.
- Display unassigned responsibilities.
- Highlight when the primary caregiver has too many overlapping tasks.

##### D. Shared Task Tracking

- Everyone with permission can see the relevant task status.
- When a caregiver accepts or completes a task, the family calendar and dashboard should update. Example Grandpa requires home supervision at 10:30 AM, but MM is accompanying Grandma to a hospital appointment. The Care Circle allows MM to request assistance from her husband, a relative, or a home-care worker. The task is only considered covered after the caregiver accepts.

### Page 5 — Help & Care Services

Purpose: Help families discover and coordinate healthcare support beyond the household.

This page connects the family home to external healthcare and caregiving services.

#### Service Categories

##### A. Medical Consultation

- Teleconsultation
- Online follow-up
- Clinic or hospital consultation

##### B. Home-Based Healthcare

- Home nursing
- Home rehabilitation
- Remote health monitoring
- Medicine delivery

##### C. Personal and Social Support

- Companion care
- Buddy talk / social companionship
- Caregiver support services

##### D. Transportation Assistance

- Hospital transportation
- Wheelchair-accessible transportation
- Mobility assistance
- Home-to-healthcare-facility travel planning

#### Required Functions

- Browse service categories
- Filter by patient needs, location, delivery mode, and accessibility requirements
- Display service descriptions
- Show example availability and contact information
- Submit a simulated service inquiry or request
- Add a confirmed or manually entered service appointment to the family calendar

#### Important Implementation Note

For the December prototype, the service catalogue may use a small mock database with representative providers and care services.

Actual third-party booking, payment, medical consultation, and hospital system integration are outside the initial scope unless access is explicitly available.

The system must clearly distinguish request submitted, pending confirmation, and confirmed appointment.

### Page 6 — My Wellbeing

Purpose: Ensure that the family organizer or primary caregiver can monitor their own wellbeing instead of focusing exclusively on other family members.

This page must be personalized to the logged-in user.

#### Required Components

##### A. Personal Health Check-in

- Daily mood or stress self-rating
- Sleep duration (self-reported)
- Fatigue level
- Optional personal health notes

##### B. Caregiving Workload Overview

- Total scheduled caregiving hours
- Number of assigned responsibilities
- Days with unusually heavy caregiving schedules
- Personal free time available

##### C. Personal Time Planner

- Add rest or personal time to the shared calendar
- Identify conflicts affecting protected rest periods
- Encourage sharing tasks when the care schedule is overloaded

##### D. Self-Care Reminders

- Personal health check-up reminders
- Rest and sleep reminders
- Breaks and personal activities

#### Expected Behavior

The application should show scheduling-based workload information without claiming to clinically diagnose stress, anxiety, or burnout.

Sensitive mood and wellbeing entries should remain private unless the user explicitly chooses to share them.

## 5. How Features Should Work Together
The web application must work as one integrated system, not six unrelated modules.

#### Primary User Journey

##### Step 1 — VIEW

MM logs in and sees her family's health overview on the dashboard.

##### Step 2 — PLAN

She checks the Smart Calendar and notices overlapping healthcare activities.

##### Step 3 — DETECT

The Conflict Solver highlights an appointment or caregiving coverage problem.

##### Step 4 — COORDINATE

MM opens Care Circle to request backup assistance or reviews another possible care arrangement.

##### Step 5 — CONNECT

If appropriate, MM uses Help & Care Services to explore a home-care service, transportation option, or provider-approved teleconsultation.

##### Step 6 — SUPPORT

The care schedule is updated, responsibilities are shared, and MM can reserve time for her own wellbeing.

Integrated Workflow:

Family Information → Dashboard → Calendar → Conflict Detection → Care Circle / Care Services → Updated Schedule → Caregiver Wellbeing

## 6. Prototype Demo Scenario
The website should support the following realistic scenario for the final GATI demonstration.

Tuesday, 2050| Time | Family Member | Event |
|---|---|---|
| 09:00–11:00 | MM | Important work meeting |
| 10:00 | Grandma | Routine hospital follow-up |
| 10:30 | Grandpa | Requires home supervision |
| 09:00–12:00 | Husband | Unavailable due to work |

#### Demonstration Flow

1. MM opens the Family Dashboard.
2. The system displays a scheduling/coverage warning.
3. MM opens the Smart Calendar to inspect the conflict.
4. The Conflict Solver explains which responsibilities are incompatible.
5. MM opens Care Circle to request help from an available backup caregiver.
6. MM reviews the possible alternatives for Grandma's appointment in Help & Care Services.
7. After the necessary arrangements are confirmed in the demo, the calendar updates.
8. MM opens My Wellbeing to reserve personal time. The demonstration should clearly communicate how the platform reduces coordination workload.

## 7. Data and Integration Requirements
For consistency, the application should use shared data structures across its modules.

Core Data Entities| Entity | Suggested Fields |
|---|---|
| Household | Household ID, name, members |
| User Account | User ID, linked household member, role, permissions |
| Family Member | Name, age, relationship, relevant care needs |
| Health Profile | Conditions, medications, providers, care instructions |
| Calendar Event | Event ID, person, type, date/time, location, caregiver requirement |
| Care Task | Task ID, patient, assigned caregiver, status, start/end time |
| Caregiver | User/member, availability, caregiving role |
| Care Service | Service name, category, location, accessibility, availability |
| Wellbeing Entry | User, date, sleep, mood, stress, notes |

#### Important Functional Rules

- One family member may have multiple healthcare appointments.
- One appointment may require another family member or caregiver to attend.

- One caregiver may have multiple tasks, but overlapping commitments should be flagged.
- Unaccepted caregiver requests must remain pending.
- Changes should be reflected across Dashboard, Calendar and Care Circle.
- Shared care information must be accessible only to authorized users. For a working prototype, sample data may be stored in a lightweight database. Developers may also use local persistent storage for a controlled offline demonstration, provided the data model and interactions are consistent.

## 8. User Experience and Interface Requirements
#### Design Direction

- Clean, welcoming, family-centered healthcare interface
- Simple navigation and minimal unnecessary complexity
- Accessible for both working adults and older family members
- Desktop and mobile responsive
- Clear visual distinctions between appointments, tasks, conflicts, and completed activities
- Readable typography and sufficiently large interaction targets
- High contrast; alerts should not depend on color alone

#### Navigation Principle

Users should reach their most important information within one or two interactions.

#### General User Flow

Login → Family Dashboard → Select Feature → Perform Action → Updated Family Dashboard

## 9. Prototype Scope and Priorities
#### Priority 1 — Must Work (MVP)

1. Family member creation and profile editing
2. Functional family dashboard
3. Shared calendar with event creation and editing
4. Scheduling conflict and coverage detection
5. Caregiver task assignment and acceptance
6. Cross-page data updates

#### Priority 2 — Simplified Working Features

7. Healthcare service catalogue with mock requests
8. Personal wellbeing check-in and rest scheduling
9. Basic reminders and upcoming-task indicators

#### Priority 3 — Future Enhancements

10. Real telemedicine integration
11. Actual hospital appointment systems
12. Medication delivery or transport booking APIs 13.Real-time device/IoT monitoring 14.AI-assisted schedule optimization 15.External electronic medical record integration 16.Automatic push notifications Priority 3 features are not required for the December prototype.

## 10. Technical and Safety Requirements
- Use a modular frontend so features can be developed in parallel.
- Use shared application state or a database for consistent updates.
- Support multiple authorized users within the same household.
- Ensure the conflict detection logic can be tested independently.
- Preserve changes after refreshing the page.
- Use fictional data for the demonstration.
- Do not store real medical information in an unsecured prototype.
- Protect private health and wellbeing information using appropriate role-based permissions.
- Do not automatically make clinical decisions, modify prescriptions, or replace professional medical judgment.
- Show loading, empty, success and error states for important interactions.
- The system must not falsely indicate that an external healthcare service has been booked or confirmed.

## 11. Acceptance Criteria
The prototype will be considered functionally complete when:

1. A user can add and edit family members and view updated information in the dashboard.
2. A user can create healthcare and personal schedule events.

3. The system identifies an actual conflict involving caregiver availability or overlapping attendance.
4. A user can assign a caregiving task to another person.
5. A caregiver can accept or decline the task, and the task status updates.
6. An accepted care assignment can resolve an uncovered-care warning, if no other conflict remains.
7. The service catalogue can be viewed and a simulated service request can be submitted.
8. The organizer can record personal wellbeing information and add rest time to their calendar.
9. Data stays consistent across relevant pages.
10. The complete Tuesday 2050 demonstration can be performed end-to-end.

## 12. Expected Final Deliverable
A working, interactive, responsive web application demonstrating how a primary family caregiver can

PLAN — Organize family care schedules and identify conflicts.

CONNECT — Coordinate relevant care services and healthcare arrangements.

SUPPORT — Share caregiving responsibilities and protect personal wellbeing.

The final website should be demonstrable through the GATI 11 family scenario and usable for a five-minute presentation skit.

Success is not measured by the number of features, but by whether the system meaningfully helps one family manage complex healthcare responsibilities.

## Three important implementation decisions
coders should agree on these three points before they begin:

First, the Home Page and Family Dashboard should be the same page. Avoid separate pages showing duplicated information. The landing page gives the overview, while the Family Members section provides detailed profiles.

Second, the Smart Calendar and Care Circle must share the same data. This is the most important technical relationship in the entire system. If someone accepts a caregiving responsibility, the calendar and conflict status must update. Otherwise, the product becomes just a collection of separate tools.

Third, keep the Care Conflict Solver as the main feature. The service catalogue and wellbeing tracker add value, but scheduling and coordination are what make your prototype meaningfully different from an ordinary family calendar.

My suggested development sequence is data model and family profiles → dashboard and calendar → conflict detection → task allocation → care services → wellbeing. This allows the engineers to build a complete working user journey before adding extra capabilities.

