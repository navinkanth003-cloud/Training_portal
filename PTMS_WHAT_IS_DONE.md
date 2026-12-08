# Placement Training Portal — what is built

This note is for a review. It describes the portal after the latest local update: what each login can open, what each screen shows, and what each button does.

The product is a Placement Training Management System for one 30-hour beginner communication-skills programme. A vendor runs the programme, a college coordinator watches delivery, and a trainer teaches the sessions.

## How it is built

| Part | What it is |
|---|---|
| Screens | React, TypeScript, Vite. The site talks to `/api/v1`. |
| Server | Java 17, Spring Boot 3.2, JWT login. |
| Database | PostgreSQL database `ptms_db`. Tables are created by Flyway scripts `V1` to `V10`. |
| Login | Email and password. The server returns a token. The browser stores it and sends it on later calls. |

Attendance percentage is calculated as attended sessions divided by sessions that are not excused, times 100. Present and late both count as attended. Excused sessions are left out. Absent counts against the student.

## Accounts

Restart the Spring Boot app once after the patch so script `V10` can insert these people.

| Who | Email | Password | What they are for |
|---|---|---|---|
| Vendor admin | `admin@ptms.com` | `Admin@123` | Runs the programme |
| College admin | `college@ptms.com` | `Admin@123` | College placement coordinator |
| Trainer | `teacher@ptms.com` | `Admin@123` | Ananya Sen, the seeded trainer |
| A student added from the directory | the email you type | `Student@123` | Learner account |
| A trainer added from the directory | the email you type | `Teacher@123` | Extra trainer |

The login page has three buttons that only fill the email and password. They do not sign in by themselves. **Sign In** does the login.

There is no student button on the login page. Four students already exist in the database (see below). Their password is also `Admin@123` because they were seeded with the same hash. Students created later from the screen use `Student@123`.

## Data already in the database

| Item | What you will see |
|---|---|
| College | Default College, code `DEF001` |
| Programme | Communication Skills Development Programme, Beginner, 30 hours, default batch size 40 |
| Curriculum | 10 days, 3 hours each, published as version 1. Day 1 is Introduction to Communication Skills. Day 10 is Practical Communication and Final Assessment. |
| Batches | Batch A and Batch B, capacity 40 |
| Room | Hall 101 |
| Students | Aarav Sharma `REG2026001` CSE and Ananya Verma `REG2026002` ECE in Batch A. Rohan Patel `REG2026003` MECH and Priya Nair `REG2026004` IT in Batch B. |
| Sessions | Today, Batch A, Day 1, 09:00–12:00, status Scheduled. Yesterday, Batch B, Day 1, completed. Both are assigned to Ananya Sen in Hall 101. |
| Feedback | One review from Rohan Patel on the completed Batch B session: 5/5, with a written comment. |
| Assignment | “Self-introduction in eight sentences” for Batch A, Day 2, due in 7 days, status Published. No submission yet. |
| Assessment | “Speaking fluency rubric”, type Module, 20 marks, 15 minutes. One criterion: Clarity and pace, max 10. |
| Notifications | Each of the three staff accounts has one unread note titled “Portal is ready”. |

## Menu by login

The left menu changes with the role. The phone menu button in the top bar opens the same menu.

| Menu item | Vendor admin | College admin | Trainer | Student |
|---|---|---|---|---|
| Dashboard | Yes, vendor home | Yes, college home | Yes, trainer home | Yes, student home |
| Students | Yes | Yes | Yes, view and search only | Hidden |
| Teachers | Yes | Yes | Yes, view and availability. Cannot add a trainer | Hidden |
| Batches | Yes | Yes | Yes, view only | Hidden |
| Curriculum | Yes | Yes | Yes, view only | Yes, view only |
| Timetable | Yes | Yes | Yes. Cannot add a session | Yes, view only |
| Attendance | Yes, including correction approval | Yes, including a correction request | Yes, including a correction request | Hidden |
| Assignments | Yes | Yes | Yes | Yes. Creating one is refused by the server |
| Assessments | Yes | Yes | Yes | Yes. Creating or scoring is refused by the server |
| Feedback | Yes | Yes | Yes | Menu is visible. The list call is refused by the server |
| Reports | Yes | Yes | Yes | Hidden |

The bottom of the menu shows the role and email. It is not a button.

## Top bar (every login)

| Control | What it shows | What it does |
|---|---|---|
| Menu (phone only) | A menu icon | Opens or closes the left menu |
| Bell | A dot when a notification is unread | Opens the list for the signed-in person. Clicking a note marks it read. The seeded note says the portal is ready and points at attendance. |
| Avatar | Initials | Opens a small menu with the name and email |
| My Profile | Name, email, role | Opens a dialog. It does not edit the profile or change the password. |
| Log out | — | Tells the server, clears the token, and returns to the login page |

## Login page

Shown before anyone is signed in.

| What is on the page | Detail |
|---|---|
| Title | PTMS Portal. Placement Training Management System — Communication Skills Programme |
| Email | Empty until a demo button is used |
| Password | Empty until a demo button is used. The demo password filled in is `Admin@123` |
| Error line | Shown when the email or password is wrong, or when a field is empty |

| Button | What it does |
|---|---|
| Sign In | Calls the login API and opens that role’s dashboard |
| Forgot password? | Opens help text. It does not send email. **Use Admin@123** fills the password box and closes the dialog |
| Vendor Admin | Fills `admin@ptms.com` and `Admin@123` |
| College Admin | Fills `college@ptms.com` and `Admin@123` |
| Trainer | Fills `teacher@ptms.com` and `Admin@123` |

## Vendor admin dashboard

Numbers come from the database, not from fixed sample cards.

| What is displayed | Source |
|---|---|
| Total enrolled students | Count of student records |
| Batches operating | Count of batches |
| Scheduled sessions | Count of timetable rows |
| Overall attendance rate | Attendance report. Shows — until at least one attendance row exists |
| Batch progress | Each batch name, enrolled count, capacity, programme name, status |
| Quick operations | Four links |

| Button | Where it goes |
|---|---|
| View Full Timetable | Timetable |
| View all | Batch list |
| Bulk Import Students | Student import |
| Allocate Batches | Batch allocation |
| Curriculum | Curriculum |
| Analytics & Reports | Reports |

## College admin dashboard

Same live counts as the vendor home: students, batches, attendance rate, and number of sessions.

| What is displayed | Source |
|---|---|
| Today’s sessions | Timetable rows whose date is today. Each row shows batch, room, module, time, and status |
| Empty today | The text “No session is scheduled for today” |

| Button | Where it goes |
|---|---|
| Download Reports | Reports |
| Open timetable | Timetable |
| Review the student directory | Students |
| Check attendance and request a correction | Attendance |
| Allocate or transfer a student | Batch allocation |

## Trainer dashboard

| What is displayed | Source |
|---|---|
| Upcoming sessions | Sessions assigned to the signed-in trainer from today onward |
| Today | How many of those sessions are dated today |
| In progress | How many of those sessions are already started |
| Evaluations | The word “Open”. It is a label, not a live count |
| My schedule | Batch, room, status, module, date, and time for each assigned session |

| Button | What it does |
|---|---|
| Mark Attendance | Opens the mark-attendance page |
| Attendance (on a session) | Opens mark-attendance for that session |
| Start Session | Marks that session In progress. Enabled only when the status is Scheduled |

## Student dashboard

This home is still sample text. It does not read the database.

| What is displayed | The fixed text |
|---|---|
| Assigned batch | Batch A, Hall 101, 09:00–12:00 |
| My attendance | 100%, 3 of 3 sessions |
| Assignments due | 1, self-introduction draft |
| Overall skill score | 8.4 / 10 |
| Course progress | A bar at 30%, “Day 4 of 10” |
| Next session | Day 4: Speaking Skills and Pronunciation, tomorrow 09:00, Hall 101 |
| Recent assignment | Self-Introduction & Daily Phrases, due tomorrow 11:59 PM |

| Button | What it does |
|---|---|
| Submit | Opens the assignments page. It does not submit work |

## Students

Vendor, college admin, and trainer can open this page. Trainer cannot add or import.

| Column | What it shows |
|---|---|
| Register No. | Register number |
| Full Name | Student name |
| College Email | Email |
| Department | Department |
| Year | Year of study |
| Batch | Batch name, or “Unassigned” |
| Status | Active or other status |
| Count line | “Showing N of M students” |

| Button | Who | What it does |
|---|---|---|
| Search | All three | Reloads the list using the search box. Enter does the same |
| Filters | All three | Shows a department list: All, CSE, ECE, IT, MECH. Choosing one reloads the list |
| View | All three | Opens that student: register number, email, department, year, batch, and attendance summary (percentage, attended sessions, total sessions) |
| Open attendance | All three | From the student dialog, goes to the attendance page |
| Bulk Import (Excel/CSV) | Vendor and college admin | Goes to the import page |
| Add Student | Vendor and college admin | Opens a form: register number, full name, email, phone, department, year, section |
| Save student | Vendor and college admin | Creates the student on the default college. The new person can sign in with `Student@123` |

### Student import

| What is displayed | Detail |
|---|---|
| Upload area | Accepts `.csv`, `.xlsx`, and `.xls` |
| Chosen file | File name and size |
| Result | Created, skipped, and failed counts when the upload succeeds |
| Rules | Register number unique in the college, email unused, imported password `Student@123` |

| Button | What it does |
|---|---|
| Download Import Template | Downloads `student_import_template.csv` with the expected columns |
| Validate & Import | Sends the file to the server for the signed-in college. A failure stays on the page as an error. It does not pretend the import worked |

## Trainers

| Column | What it shows |
|---|---|
| Name | Full name |
| Email | Email |
| Specialisation | Specialisation |
| Experience | Years |
| Status | Active or other status |

| Button | Who | What it does |
|---|---|---|
| Add Trainer | Vendor and college admin | Form: name, email, phone, qualification, experience years, specialisation |
| Save trainer | Vendor and college admin | Creates the trainer. They sign in with `Teacher@123` |
| Schedule | All three staff roles | Lists availability dates and times |
| Save availability | All three staff roles | Adds 09:00–17:00 on the date you pick, status Available |

## Batches

Each card shows the batch name, status, programme, enrolled count, free seats, and capacity.

| Button | Who | What it does |
|---|---|---|
| Allocate & transfer | All three staff roles | Opens the allocation page. Trainer can look, not change |
| Create batch | Vendor and college admin | Form: programme, batch name, capacity |
| Save batch | Vendor and college admin | Creates that batch |
| View students | All three staff roles | Lists register number, name, and department for people enrolled in that batch |

### Allocate and transfer

Trainer sees the forms, and the action buttons stay disabled.

| Control | What it does |
|---|---|
| Programme, how many, capacity | Used by Generate |
| Generate | Creates that many batches on the programme, named with the prefix “Batch” |
| Student and target batch | Used by Transfer |
| Transfer | Closes the student’s current enrolment and enrols them in the target batch. Reason stored: “Moved from the allocation screen” |
| Tick boxes | Choose students for Allocate |
| Allocate N students | Enrols the ticked students in the target batch selected in the transfer card |

## Curriculum

A programme dropdown and a day count. Each card shows day number, hours, title, and objectives.

| Button | Who | What it does |
|---|---|---|
| New programme | Vendor and college admin | Asks for a name. Creates a beginner 30-hour programme and a draft curriculum |
| Publish | Vendor and college admin | Marks the current curriculum version published |
| Add day | Vendor and college admin | Form: day number, title, objectives, teaching notes. Duration saved as 3 hours |
| Save day | Vendor and college admin | Adds that day. Creates a draft version first if the programme has none |
| Open day | Everyone who can open the page | Shows objectives, teaching notes, and topic lines |
| Create | Vendor and college admin | The save button inside New programme |

Trainer and student can switch programme and open days. They do not see New programme, Publish, or Add day.

## Timetable

The heading shows the Monday-to-Sunday range. Each card shows batch, status, module, room, date, time, and trainer names. The batch filter is All batches or one batch.

| Button | Who | What it does |
|---|---|---|
| Previous week | Everyone | Loads the week before |
| This week | Everyone | Returns to the current week |
| Next week | Everyone | Loads the next week |
| Add session | Vendor and college admin | Form: batch, day module, trainer, date, start, end, notes |
| Check conflicts and save | Vendor and college admin | Checks batch, room, and trainer clashes, then saves the session |
| Open | Everyone | Shows the session and the actions below |
| Mark attendance | Staff inside the Open dialog | Opens mark-attendance for that session |
| Start | Staff, only when status is Scheduled | Sets the session to In progress |
| Complete | Staff, only when status is In progress | Sets the session to Completed and stores the module title as topics covered |

A trainer does not see Add session. A student can move between weeks and open a session, but Start, Complete, and adding a session are refused if the server is asked.

## Attendance

The heading shows total students, sessions conducted, and overall attendance percent.

| What is displayed | Detail |
|---|---|
| By batch | Batch name, student count, sessions conducted, attendance percent |
| Session register | After a session is loaded: register number, name, and status for each saved attendance row |
| Pending corrections | Vendor admin only. Student, old status, new status, and reason |

| Button | Who | What it does |
|---|---|---|
| Export CSV | Staff | Downloads `attendance-report.csv` with batch, students, sessions, and attendance percent |
| Mark a session | Staff | Opens the mark-attendance page |
| Load register | Staff | Loads saved attendance for the chosen session |
| Request correction | Staff | Sends attendance record, new status, and reason to the vendor admin. The button stays off until a record and a reason are filled |
| Approve | Vendor admin | Applies the correction |
| Reject | Vendor admin | Rejects the correction and leaves the original status |

### Mark attendance

| What is displayed | Detail |
|---|---|
| Session list | Date, batch, and module |
| Table | Register number, name, department, and a status for each enrolled student |
| Status buttons | Present, Absent, Late, Excused. The selected one is filled in |

| Button | What it does |
|---|---|
| Mark all present | Sets every row on the page to Present. Nothing is saved until Save |
| Save attendance | Writes every row for that session. Present and late count as attended |
| A status button | Changes that one student on the page only, until Save |

## Assignments

Each card shows title, status, module, batch, description, submission count, and due time.

| Button | Who can succeed | What it does |
|---|---|---|
| New assignment | Vendor, college admin, trainer | Form: title, description, instructions, batch, module, due date |
| Save | Those three | Creates the assignment. Resubmission is allowed |
| Review submissions | Staff | Lists submissions. If none exist, the dialog says no student has submitted |
| Save evaluation | Staff | Stores marks and a comment on that submission |

A student can open the page. The server refuses create and evaluate. There is no student “type my answer and submit” form yet. Submission exists on the server for a student role only.

## Assessments

Each card shows title, status, type, max marks, and time limit.

| Button | Who can succeed | What it does |
|---|---|---|
| New template | Vendor, college admin, trainer | Form: programme, title, type (Pre-training, Module, Assignment, Post-training), max marks, time limit |
| Save | Those three | Creates the template |
| Open and score | Those three for saving a score | Shows criteria. If a template has no criterion, it says a score cannot be saved |
| Save score | Those three | Stores a score for the chosen student and criterion, plus a comment |

The seeded rubric can be scored. A brand-new template has no criterion until one is added in the database, so Open and score can show the empty message.

A student can open the list. Create and score are refused by the server. There is no student attempt screen on this page.

## Feedback

| What is displayed | Detail |
|---|---|
| Responses | How many reviews match the filter |
| Session rating | Average of the session rating, out of 5 |
| Trainer rating | Average of the trainer rating, out of 5 |
| Filter | All sessions, or one session id |
| Each card | Student name or Anonymous, rating out of 5, comment, trainer rating, course rating |

There is no button that submits new feedback on this page. A student would submit through the API. Staff only read what was submitted. The seeded review from Rohan Patel appears here for vendor, college admin, and trainer.

## Reports

| Card | What it shows | Button |
|---|---|---|
| Attendance register | Student count, sessions conducted, overall percent, then one line per batch | Export attendance. Downloads `attendance-report.csv` |
| Programme progress | For each programme: completed sessions, planned sessions, completion percent | Export progress. Downloads `programme-progress.csv` with programme, planned, completed, percent, students, and batches |

Vendor, college admin, and trainer can open this page.

## Missing page

| Button | What it does |
|---|---|
| Return to Dashboard | Shown on an unknown address. Goes to the dashboard |

## What is still thin, for a reviewer

These are the parts a friend can improve first. They are limits of this build, not extra features.

| Area | Current behaviour |
|---|---|
| Student home | Sample numbers and sample “next session”. Submit only opens assignments |
| Student work | No on-screen form to submit an assignment or sit an assessment |
| Feedback | Staff can read it. The screen has no form to add a review |
| Profile | Shows name, email, and role. No edit and no password change |
| Forgot password | Explains the demo password. No email is sent |
| New assessment template | Can be created, but it has no scoring criterion, so it cannot be scored until a criterion exists |
| Trainer “Evaluations” card | The word Open. It is not a count of unmarked work |
| Seed size | Two batches and four students, not 10 batches of 40. Generate can add more batches |
| Reports | Two CSV exports. No PDF and no placement-readiness report |
