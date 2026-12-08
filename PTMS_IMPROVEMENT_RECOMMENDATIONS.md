# PTMS — Feature Improvements and Development Roadmap

## 1. Purpose

This document proposes improvements to the existing Placement Training Management System (PTMS). It is intended to extend the current project without replacing the architecture or assuming that proposed features are already implemented.

The current project is a placement training portal for a 30-hour beginner-level Communication Skills Development Programme. The existing application uses React + TypeScript for the frontend, Java 17 + Spring Boot for the backend, PostgreSQL for persistence, JWT-based authentication, and Flyway database migrations.

**Important:** Every feature in this document is a recommendation. Before implementation, compare it with the existing API, database schema, and UI to avoid duplicating functionality.

## 2. Product direction

The portal should support the full training lifecycle:

1. Programme setup and student enrolment.
2. Batch allocation and trainer assignment.
3. Timetable planning and session delivery.
4. Attendance and learning-material management.
5. Assignment submission and trainer evaluation.
6. Pre-training, module-wise, and post-training assessments.
7. Student feedback and progress tracking.
8. Completion reports and placement-readiness insights.

The four roles should have clearly different responsibilities:

- **Vendor Admin:** Owns programme operations and overall delivery.
- **College Admin:** Monitors the college's students and training delivery, and coordinates with the vendor.
- **Trainer:** Conducts sessions, records attendance, assigns work, evaluates students, and tracks batch progress.
- **Student:** Views their own training information, completes learning activities, submits work, takes assessments, and gives feedback.

## 3. Student login — recommended experience

The student portal should focus on learning, participation, and personal progress. Students must only be able to view or modify their own records unless a feature explicitly allows batch-wide information.

### 3.1 Student dashboard

Replace sample dashboard values with information fetched from the backend.

Recommended dashboard cards:

- **My Batch:** Batch name, programme, assigned trainer, room or online meeting details, and batch schedule.
- **Attendance:** Attendance percentage, sessions attended, absent sessions, late arrivals, and excused sessions.
- **Course Progress:** Completed sessions out of planned sessions, current training day, and overall completion percentage.
- **Next Session:** Date, start/end time, room, trainer, topic, and session status.
- **Pending Assignments:** Number of assignments not submitted and the nearest due date.
- **Upcoming Assessments:** Assessment title, availability window, duration, and maximum marks.
- **Latest Results:** Recently published assignment marks and assessment scores.
- **Skill Progress:** Progress in communication skills such as clarity, fluency, confidence, vocabulary, listening, and presentation.
- **Announcements:** Latest messages from the trainer, college, or vendor.

Dashboard actions should open the relevant detail page. Do not show fixed sample numbers or links that do not complete the advertised action.

### 3.2 My Learning / Curriculum

- Show the programme overview, learning objectives, total duration, and current progress.
- Display the curriculum day by day or module by module.
- For each day, show topic, objectives, key concepts, activities, and expected outcomes.
- Allow students to open trainer-published notes, PDFs, presentations, worksheets, and reference links.
- Clearly distinguish upcoming, in-progress, and completed sessions.
- Optionally allow students to mark a resource as viewed; do not treat this as proof of attendance or mastery.

### 3.3 My Timetable

- Provide list, weekly-calendar, and upcoming-session views.
- Show date, time, topic, trainer, room, and session status.
- Highlight cancelled, postponed, or rescheduled sessions.
- Show a clear notice when the timetable changes.
- Add an optional calendar export or reminder feature in a later phase.

### 3.4 My Attendance

The current student menu does not provide an attendance page. Add a read-only attendance page for the signed-in student.

- Show one row per session with date, topic, batch, and attendance status.
- Show the overall attendance percentage and the calculation summary.
- Explain the meaning of Present, Late, Absent, and Excused.
- Allow the student to raise an attendance correction request with a reason and optional supporting attachment.
- Show correction-request status: Pending, Approved, or Rejected, including the decision note.
- Never allow students to directly edit the official attendance record.

Keep the existing attendance rule consistent across the dashboard and reports: Present and Late count as attended; Excused sessions are excluded from the denominator; Absent counts against the student.

### 3.5 Assignments and submissions

The current student page does not yet provide an on-screen submission workflow. This should be one of the first student features to complete.

Student assignment list:

- Show title, description, instructions, batch, related module, assigned date, due date, maximum marks, and submission status.
- Provide filters such as All, Pending, Submitted, Evaluated, and Overdue.
- Highlight the due date and any late-submission rule.

Assignment submission page:

- Support a text response and/or file attachment, depending on the assignment type.
- Support common document formats such as PDF and DOCX, plus image formats if required.
- Allow a draft to be saved before final submission.
- Record the submission timestamp.
- Display the uploaded file name and allow the student to replace it before the deadline.
- Show whether resubmission is allowed and the number of permitted attempts.
- After evaluation, show marks, trainer comments, and rubric-level feedback.
- Keep a submission history when resubmission is enabled.

### 3.6 Assessments and tests

The current student assessment page is not yet an assessment-taking experience. Add a separate attempt flow.

- Show available, upcoming, attempted, and completed assessments.
- Display instructions, duration, total marks, start/end window, and attempt limit before starting.
- Support question types appropriate to the programme: multiple choice, short answer, descriptive answer, and optional audio response for speaking activities.
- Show one question at a time or a question list, with clear navigation.
- Autosave responses and show the save state.
- Display a timer for timed assessments and submit automatically when time expires.
- Prevent duplicate active attempts when the assessment allows only one attempt.
- Show results only when the trainer or administrator publishes them.
- For rubric-based speaking or communication assessments, show criterion-wise marks and comments after results are released.

Assessment security should be proportionate to the programme. Start with server-side time and attempt validation; avoid expensive proctoring features unless there is a genuine requirement.

### 3.7 My Progress / Skill Report

Create a student-specific progress page that combines attendance, assignments, and assessment results.

Suggested skill dimensions for a communication-skills programme:

- Clarity and pace
- Speaking fluency
- Pronunciation
- Vocabulary
- Grammar and sentence formation
- Listening and comprehension
- Confidence and presentation
- Group discussion and interaction

For each skill, show the latest score, previous score where available, trainer feedback, and improvement over time. Use a pre-training assessment as a baseline and a post-training assessment as the final comparison. Do not show a skill score unless it is backed by an actual assessment or trainer evaluation.

### 3.8 Feedback

The student should be able to submit feedback through the portal rather than requiring a direct API call.

- Allow feedback after a completed session.
- Collect a session rating and optional written comment.
- Optionally collect trainer and overall programme ratings separately.
- Explain whether the feedback is anonymous or visible to staff before submission.
- Prevent repeated feedback for the same student/session unless edits are explicitly allowed.
- Show a thank-you confirmation after successful submission.

### 3.9 Notifications and announcements

- Notify students when a session is scheduled, changed, cancelled, or completed.
- Notify students when an assignment is published or approaching its due date.
- Notify students when marks or assessment results are published.
- Notify students when attendance is corrected or a correction request is decided.
- Show batch announcements from the trainer or administrators.
- Allow users to mark notifications as read and view older notifications.

Start with in-app notifications. Email notifications can be added after the in-app workflow is reliable.

### 3.10 Student profile and account security

- Allow students to view their name, register number, department, year, batch, and contact information.
- Allow editing only of approved fields, such as phone number or profile photo.
- Keep official fields such as register number and department under administrator control.
- Add change-password functionality with current-password verification.
- Add a real forgot-password flow using a time-limited, single-use reset link or OTP.
- Show the last successful login and provide a logout action.

### 3.11 Help and support

- Provide a simple support-request form for timetable, attendance, assignment, login, or general issues.
- Let the student see the status of their request and the response from staff.
- Route the request to the appropriate college or vendor administrator.

## 4. Trainer login — recommended experience

The trainer portal should be a teaching workspace. It should make it easy to prepare sessions, manage assigned batches, record student participation, and evaluate learning.

### 4.1 Trainer dashboard

Recommended dashboard cards:

- Today's sessions and the next upcoming session.
- Total batches assigned to the trainer.
- Total students across assigned batches.
- Attendance registers awaiting completion.
- Assignments awaiting evaluation.
- Assessments awaiting scoring.
- Students with low attendance or repeated missed submissions.
- Recent feedback for the trainer's sessions.

All counts should be calculated from live records and scoped to the signed-in trainer.

### 4.2 My Schedule and session workspace

- Show assigned sessions in daily, weekly, and list views.
- Open a session to see batch roster, room, topic, objectives, teaching notes, and previous session notes.
- Allow the trainer to start a scheduled session and complete an in-progress session.
- Record actual topics covered, activities completed, homework given, and notes for the next class.
- Allow the trainer to report a session issue, such as room unavailable or session interrupted.
- Keep timetable creation and trainer reassignment restricted to authorized administrators.

### 4.3 Learning materials

- Upload session notes, presentations, worksheets, and reference links.
- Attach materials to a programme day or a specific session.
- Choose whether a material is visible before or after the session.
- Replace or archive outdated materials while preserving a useful history.
- Let students access materials only for programmes or batches to which they are assigned.

### 4.4 Attendance workspace

- Open the attendance register directly from the trainer dashboard or session.
- Display the enrolled student list with register number, name, and department.
- Mark Present, Absent, Late, or Excused.
- Provide Mark All Present, but require the trainer to review the list before saving.
- Show unsaved changes and a confirmation before leaving the page.
- Allow the trainer to correct a saved record through the existing correction-request workflow rather than silently overwriting it.
- Show a completion indicator after the register is saved.

### 4.5 My Students / Batch performance

- Show only students in the trainer's assigned batches.
- Open a student profile containing attendance, assignment history, assessment results, and skill progress.
- Highlight students who may need support, using clear rules such as attendance below a configurable threshold or repeated missed assignments.
- Allow private trainer notes that are visible only to authorized staff, not to other students.
- Do not expose unrelated personal or administrative information.

### 4.6 Assignment management and evaluation

- Create an assignment for one or more assigned batches.
- Select the related programme day/module, instructions, due date, maximum marks, and allowed submission formats.
- Attach reference material or an example where appropriate.
- Choose whether resubmission is allowed and define the late-submission policy.
- View submissions by Pending, Submitted, Evaluated, and Late status.
- Preview or download student files.
- Evaluate using marks and written feedback.
- Support a rubric with criteria and criterion-level comments.
- Return the evaluated assignment to the student and notify them.
- Optionally support bulk feedback for common issues, while retaining an individual evaluation record for every student.

### 4.7 Assessment and rubric management

The present assessment-template workflow needs a way to add criteria; otherwise, a new template may not be scoreable.

- Create or select assessment templates for pre-training, module, assignment, and post-training evaluation.
- Add multiple criteria, each with a description and maximum marks.
- Validate that the sum of criterion marks does not exceed the assessment's maximum marks.
- Add questions for assessments that students attempt online.
- Record trainer-observed scores for speaking, presentation, and group-discussion activities.
- Save draft evaluations and publish results when ready.
- View each student's previous scores to compare progress.

### 4.8 Feedback and communication

- View feedback for the trainer's own sessions.
- See average ratings and recurring themes without exposing anonymous feedback authors.
- Post announcements to assigned batches.
- Send a message about a session change, assignment clarification, or upcoming assessment.
- Do not provide unrestricted private messaging in the first release unless moderation and retention rules are defined.

### 4.9 Availability and leave

- Add available time slots and unavailable dates.
- Request leave or report a schedule conflict.
- View whether an availability or leave request is pending, approved, or rejected.
- Prevent trainers from assigning themselves to sessions unless the product explicitly permits it.
- Check for timetable conflicts before administrators assign a trainer.

### 4.10 Trainer reports

- Attendance summary for each assigned batch.
- Assignment submission and evaluation status.
- Assessment score distribution and skill improvement.
- Session completion against the planned curriculum.
- Students who need follow-up.
- Export a batch report only for batches assigned to the trainer.

## 5. College Admin login — recommended experience

The college administrator represents the college placement/training coordination team. This role should provide oversight of students and delivery while avoiding unnecessary control over the vendor's programme configuration.

### 5.1 College dashboard

- Total enrolled students and active batches.
- Today's and upcoming training sessions.
- Attendance percentage by batch and department.
- Students below the attendance threshold.
- Pending attendance correction requests submitted by students or trainers.
- Assignment and assessment completion overview.
- Programme completion percentage.
- Recent announcements and unresolved support requests.

### 5.2 Student directory

- Search by name, register number, email, department, year, and batch.
- Filter by department, year, batch, and active/inactive status.
- View each student's enrolment, attendance, and training progress.
- Add students individually or import students using a validated CSV/Excel template.
- Show duplicate register numbers and email addresses before import is finalized.
- Provide a preview of valid and invalid rows, with a downloadable error report.
- Transfer a student between batches with a reason and a record of the effective date.
- Deactivate a student without deleting historical attendance or assessment records.

### 5.3 Batch and trainer monitoring

- View batch capacity, enrolled count, free seats, assigned trainer, and timetable.
- View trainer information and assigned sessions.
- Identify batches with no trainer or timetable gaps.
- Request a batch, trainer, room, or schedule change from the vendor.
- Keep actual programme configuration and trainer-management permissions configurable by the vendor.

### 5.4 Timetable oversight

- View the timetable for all college batches.
- Filter by date, batch, trainer, and room.
- Identify cancelled, postponed, or unassigned sessions.
- Download or print the timetable for placement-office use.
- Request schedule changes and track whether they are approved.
- Avoid allowing a college admin to bypass trainer/room conflict checks.

### 5.5 Attendance oversight

- View attendance by student, batch, department, and date range.
- Identify students below a configurable attendance threshold.
- Submit a correction request with a reason and supporting details.
- Track correction requests until the vendor admin approves or rejects them.
- View the original and corrected status, who requested the change, who decided it, and when.
- Export attendance data for the college's authorized students.

### 5.6 Academic progress and outcomes

- Compare pre-training and post-training scores by batch and department.
- View assignment completion and assessment completion rates.
- Identify skill areas where students need additional training.
- View curriculum delivery against the planned 10-day programme.
- Download student-level progress summaries for authorized users.
- View final completion status using rules agreed with the vendor.

### 5.7 College announcements and support

- Publish college-wide or selected-batch announcements.
- Notify students about training logistics, venue changes, and placement-office instructions.
- Raise support requests with the vendor.
- Track vendor responses and resolution status.

## 6. Vendor Admin login — recommended experience

The vendor administrator owns programme delivery and system operations. This role needs the broadest operational visibility and should control the configuration that affects all batches.

### 6.1 Vendor dashboard

- Total programmes, active batches, enrolled students, and trainers.
- Sessions planned, completed, cancelled, and pending.
- Overall attendance and attendance by batch.
- Programme completion percentage.
- Assignments pending evaluation and assessments pending scoring.
- Trainers with upcoming sessions and availability conflicts.
- Batches with low attendance or delayed curriculum delivery.
- Recent audit events, support requests, and unresolved operational issues.

### 6.2 Programme configuration

- Create and manage programmes, programme levels, duration, and learning objectives.
- Define curriculum days/modules, topics, outcomes, and planned hours.
- Maintain curriculum versions and publish a version for active delivery.
- Record who published a curriculum version and when.
- Avoid changing a published curriculum in a way that silently alters historical session records.
- Configure attendance thresholds, completion rules, assessment rules, and certificate eligibility.

### 6.3 Student and trainer administration

- Add, edit, import, activate, and deactivate student accounts.
- Add and manage trainer accounts, qualifications, specialisations, experience, and availability.
- Assign trainers to batches and sessions.
- Reset accounts using a secure password-reset process rather than sharing default passwords.
- Maintain role assignments and restrict privileged actions to authorized administrators.
- Preserve historical records when a student or trainer becomes inactive.

### 6.4 Batch and allocation management

- Create batches for a programme and set capacity.
- Allocate students individually or in bulk.
- Transfer students with a mandatory reason and effective date.
- Prevent a batch from exceeding its configured capacity unless an authorized override is recorded.
- View unassigned students and batches with available seats.
- Keep allocation history so previous batch membership can be audited.

### 6.5 Timetable, trainer, and room management

- Create, edit, reschedule, and cancel sessions.
- Assign batch, trainer, room, date, start time, and end time.
- Check trainer, room, and batch conflicts before saving.
- Prevent invalid time ranges and overlapping sessions.
- Notify affected students and trainers after a published timetable change.
- Maintain a reason for cancellation or rescheduling.
- View trainer workload and room utilization.

### 6.6 Attendance correction approvals

- Review correction requests from college admins and trainers.
- View the original status, requested status, reason, and supporting attachment.
- Approve or reject with a mandatory decision note.
- Keep a permanent audit trail of the change.
- Recalculate attendance summaries after an approved correction.

### 6.7 Assignment and assessment governance

- View all assignments and assessments across programmes and batches.
- Ensure each assessment template has criteria or questions before it can be published.
- Configure assessment windows, time limits, maximum attempts, and result-release rules.
- Monitor pending evaluations and delayed submissions.
- Publish programme-wide assignments where appropriate.
- Review assessment completion and score trends.

### 6.8 Reports and exports

Recommended reports:

- Student enrolment report.
- Batch capacity and allocation report.
- Daily and monthly attendance report.
- Student attendance-defaulter report.
- Trainer workload and session-delivery report.
- Planned versus completed curriculum report.
- Assignment submission and evaluation report.
- Assessment score and skill-improvement report.
- Pre-training versus post-training comparison.
- Programme completion and certificate-eligibility report.

Provide filters for programme, batch, department, trainer, and date range. Support CSV/Excel first; add PDF reports with a consistent print layout later. Make sure exports obey the same role permissions as the screen.

### 6.9 Audit and system administration

- Record important actions: user creation, role changes, student transfers, timetable changes, attendance corrections, marks changes, and curriculum publication.
- Store actor, action, affected record, timestamp, and relevant before/after values.
- Provide filters to search audit history.
- Monitor failed imports and failed background notification jobs.
- Configure system-wide settings and notification templates.
- Keep database backup, restore, and migration procedures documented.

## 7. Common features across the portal

### 7.1 Role-based access control

- Define permissions at both UI and backend/API levels.
- Hiding a button in React is not sufficient security; the backend must reject unauthorized requests.
- Scope student APIs to the signed-in student's records.
- Scope trainer APIs to assigned batches and sessions.
- Scope college-admin APIs to the college they manage.
- Reserve vendor-wide configuration and approval actions for authorized vendor admins.
- Return a clear forbidden response when a role cannot perform an action.
- Keep the permission matrix in one documented place and test it regularly.

### 7.2 Notifications

Create a consistent notification service for timetable changes, assignments, due-date reminders, published results, attendance decisions, and announcements.

Each notification should store recipient, title, message, category, creation time, read time, and optional link to the relevant portal page. Notifications should not expose another student's private information.

### 7.3 Search, filters, sorting, and pagination

- Add server-side pagination for large student, attendance, assignment, and report lists.
- Support search and filters together.
- Keep filter values when a user opens a record and returns to the list.
- Show loading, empty, success, and error states consistently.
- Avoid loading all students or all attendance records into the browser at once.

### 7.4 File handling

- Validate file type and size on both frontend and backend.
- Store files outside the public web root or in private object storage.
- Use authorized download endpoints or short-lived signed links.
- Generate safe server-side file names and do not trust uploaded file names.
- Restrict access to assignment submissions and student documents by role and ownership.
- Consider malware scanning before allowing staff to download uploaded files.

### 7.5 User experience and accessibility

- Make all role dashboards responsive on mobile and desktop.
- Use consistent status labels and colors across timetable, assignments, assessments, and attendance.
- Add confirmation dialogs for destructive or irreversible actions.
- Show success and error messages that explain what happened and what the user can do next.
- Prevent double submissions when a user clicks Save more than once.
- Use accessible labels, keyboard navigation, readable contrast, and clear form validation.
- Provide useful empty states instead of blank pages.

### 7.6 Security and account management

- Never use shared default passwords in a production deployment.
- Hash passwords using a modern password-hashing algorithm supported by Spring Security.
- Require a password change on first login for provisioned accounts.
- Implement a secure, expiring, single-use password-reset mechanism.
- Add login throttling and temporary lockout protections against repeated guessing.
- Configure JWT expiry and refresh/session handling deliberately.
- Keep secrets and database credentials in environment variables or a secret manager, not in source control.
- Enforce HTTPS in the deployed environment.
- Validate and authorize every sensitive API request on the backend.

## 8. Recommended end-to-end workflows

### 8.1 Student enrolment to batch allocation

1. College or vendor admin imports or creates student records.
2. The system validates required fields and detects duplicate register numbers/emails.
3. An authorized admin allocates students to batches.
4. The student receives account activation or first-login instructions.
5. The student signs in and sees the assigned programme and batch.

### 8.2 Schedule to session completion

1. Vendor admin creates a session for a batch, trainer, and room.
2. The backend checks batch, trainer, and room conflicts.
3. The system notifies the affected trainer and students.
4. The trainer opens the session and reviews objectives and materials.
5. The trainer starts the session and records attendance.
6. The trainer completes the session and records actual topics and activities covered.
7. Session completion and attendance become available in relevant reports.

### 8.3 Assignment lifecycle

1. Trainer creates an assignment for an assigned batch/module.
2. Students receive a notification and open the instructions.
3. Students save drafts and submit responses/files before the deadline.
4. Trainer reviews submissions and records marks and feedback.
5. Trainer publishes evaluations.
6. Students receive a notification and view their results.

### 8.4 Assessment lifecycle

1. Trainer or vendor admin creates an assessment with questions or scoring criteria.
2. The system validates the assessment configuration.
3. An authorized user publishes the assessment and defines its availability window.
4. Students attempt the assessment, with server-side timing and attempt validation.
5. Objective questions are scored automatically where appropriate; trainer-scored work is evaluated manually.
6. Results are reviewed and published.
7. Student progress reports update using the published result.

### 8.5 Attendance correction lifecycle

1. Student or authorized staff member identifies a possible attendance error.
2. A correction request is submitted with a reason.
3. Vendor admin reviews the original record and requested change.
4. Vendor admin approves or rejects with a decision note.
5. The system records the decision in the audit log and updates summaries when approved.
6. The requester receives a notification.

## 9. Suggested implementation priorities

Do not implement every feature at once. Finish the core learning workflow before adding advanced analytics or automation.

### Phase 0 — Complete and correct existing functionality

These are the most important gaps identified in the current project review:

- Replace the student dashboard's sample values with real API data.
- Add the actual student assignment submission form and file upload.
- Add the student assessment attempt workflow.
- Add the student feedback form and connect it to the backend.
- Add a student attendance view and correction-request flow.
- Add a UI to create assessment criteria/rubrics when a new assessment template is created.
- Replace the trainer dashboard's static “Evaluations: Open” label with a real pending-evaluation count.
- Hide or disable actions that the signed-in role cannot actually complete; avoid showing menu items that lead to API-forbidden pages without explanation.
- Add clear loading, empty, validation, and error states.

### Phase 1 — Core training delivery

- Student dashboard and personal timetable.
- Student attendance history.
- Assignment submission, resubmission rules, and evaluation.
- Assessment attempt and result publication.
- Trainer session notes and learning-material uploads.
- Trainer batch/student progress view.
- In-app notifications for important training events.

### Phase 2 — College and vendor operations

- Improved bulk import with validation preview and error export.
- Student correction requests and full approval history.
- More detailed batch, trainer, and timetable management.
- College-level monitoring dashboard.
- Expanded CSV/Excel reports and printable PDF reports.
- Audit log for important administrative actions.
- Secure account activation, password change, and password reset.

### Phase 3 — Learning insights and polish

- Pre-training versus post-training skill comparison.
- Student skill-progress report.
- Trainer and batch performance analytics.
- Configurable attendance and completion thresholds.
- Calendar export and optional email reminders.
- Certificate generation and certificate verification, once completion rules are agreed.
- Optional support-ticket workflow and richer announcement management.

## 10. Features to postpone until the core system is stable

These may be useful later, but they are not necessary for the first reliable release:

- AI-based speaking or pronunciation scoring.
- AI-generated assignment feedback.
- Live video classes built into the portal.
- Automated face recognition attendance.
- Remote exam proctoring.
- Gamification, badges, leaderboards, and points.
- Payment collection or fee management.
- Integrations with external learning-management systems.
- Multi-college SaaS tenancy, unless the business model requires serving multiple colleges.

Before adding any advanced feature, confirm who will use it, what problem it solves, how its output will be checked, and whether it creates additional privacy or operational responsibilities.

## 11. Recommended permission matrix to finalize

The current application gives vendor admin and college admin similar access in several areas. Define and document the intended ownership before expanding permissions.

| Capability | Vendor Admin | College Admin | Trainer | Student |
|---|---|---|---|---|
| View programme and curriculum | Full | View | Assigned programme | Assigned programme |
| Create/edit programme and curriculum | Yes | Optional/request-based | No | No |
| Manage student directory | Full | College students | Assigned students, view | Own profile only |
| Import/create student accounts | Yes | Yes, within college | No | No |
| Create/manage trainers | Yes | Optional/request-based | Own availability/profile | No |
| Create/manage batches | Yes | Optional/request-based | View assigned batches | Own batch only |
| Create/change timetable | Yes | Request or limited permission | No | No |
| View timetable | All relevant batches | College batches | Own sessions | Own batch |
| Mark attendance | Oversight/correction | View/request correction | Assigned sessions | No |
| Request attendance correction | Yes | Yes | Yes | Own record |
| Approve attendance correction | Yes | No by default | No | No |
| Create assignments | Yes | Optional | Assigned batches | No |
| Submit assignments | No | No | No | Own submissions |
| Evaluate assignments | Oversight | View | Assigned batches | View own result |
| Configure assessments/rubrics | Yes | Optional | Assigned programmes | No |
| Attempt assessments | No | No | No | Own attempts |
| Score/publish assessment results | Yes/authorized | View | Assigned batches | View own result |
| Submit feedback | No | No | No | Yes |
| View feedback | All programme feedback | College feedback | Own-session feedback | Own submitted feedback, if enabled |
| View reports | All programme reports | College reports | Assigned batches | Own progress |
| View audit log | Yes | Limited, if needed | No | No |

“Optional” and “request” permissions should be decided by the vendor and college before implementation. Enforce the final matrix in Spring Boot APIs, not only in the React menu.

## 12. Example acceptance criteria for important features

### Student assignment submission

- A student can see only assignments for their enrolled batch or assigned programme.
- A student can submit a permitted response/file before the deadline.
- The server rejects unsupported file types, oversized files, and submissions from another student's account.
- A successful submission receives a timestamp and appears in the student's submission history.
- The trainer can see and evaluate the submission only for an authorized batch.
- The student can see marks and comments only after they are published.

### Student attendance

- A student can see only their own session attendance.
- Attendance percentage follows the agreed Present/Late/Absent/Excused calculation.
- A student cannot directly change an attendance status.
- A correction request stores a reason and remains pending until an authorized decision is recorded.

### Assessment attempt

- A student cannot start an unpublished or unavailable assessment.
- The server validates the attempt limit and assessment time window.
- Responses are saved securely and associated with the signed-in student and attempt.
- A student cannot retrieve another student's answers or scores.
- Results are hidden until an authorized user publishes them.

### Role authorization

- Each role sees only the menu items it is allowed to access.
- Every protected backend endpoint checks both role and record ownership/scope.
- Direct API calls cannot bypass permissions hidden in the frontend.
- Automated tests cover allowed and denied actions for all four roles.

## 13. Development guidance

For each new feature, follow this order:

1. Confirm the user story and role permissions.
2. Check whether the required database table/field already exists.
3. Define request/response DTOs and backend validation.
4. Implement the service and repository logic.
5. Add authorization and ownership checks.
6. Add or update Flyway migrations only when the schema needs to change.
7. Implement the React page and connect it to the API.
8. Add loading, empty, success, and error states.
9. Test with each role, including attempts to access another user's records.
10. Update the project documentation to describe what is actually implemented.

Avoid creating a separate table or API for every screen. Design around the underlying business entities and workflows, and reuse shared services where possible.

## 14. Recommended next development milestone

The best next milestone is to complete one end-to-end learning cycle:

**Trainer publishes an assignment → Student receives it → Student submits work → Trainer evaluates it → Student views marks and feedback → Dashboard and reports update.**

Once that flow works reliably for all relevant roles, implement the assessment attempt lifecycle in the same way. These two complete workflows will make the portal substantially more useful than adding many disconnected dashboard cards.
