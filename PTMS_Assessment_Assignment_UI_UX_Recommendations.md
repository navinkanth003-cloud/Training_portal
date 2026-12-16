# PTMS Assessment & Assignment --- UI/UX Redesign Recommendations

## 1. Design goal

Make Assessment and Assignment feel like polished, purposeful
workspaces. Trainers should immediately see what needs grading or
review; students should immediately see what they need to do next. Keep
the existing light-theme green and brown visual system. Create impact
through hierarchy, clarity, and useful interactions---not decorative
effects or unnecessary features.

## 2. Preserve the visual identity

Keep the existing tokens:

  Purpose           Color
  ----------------- -----------
  Page background   `#F6F4EE`
  Card / dialog     `#FFFFFF`
  Main text         `#26352B`
  Muted text        `#59685D`
  Primary green     `#27523A`
  Green hover       `#1E422E`
  Soft green        `#E3ECE3`
  Muted surface     `#EFF2EC`
  Brown             `#755137`
  Soft brown        `#F0E8DF`
  Brown border      `#DCCBBB`
  Standard border   `#E1E4DB`
  Input border      `#C8CEC4`

Keep Plus Jakarta Sans, 12px card radius, white cards, 1px borders, and
the existing focus ring. Use the current 8px spacing rhythm. Use tabular
numerals for counts and marks. Add a subtle hover border shift toward
green, but avoid heavy shadows and gradients.

Add a small uppercase eyebrow above each page title: -
`EVALUATION WORKSPACE` for Assessments. - `PRACTICE WORKSPACE` for
Assignments.

Use green for positive/completed states and brown for waiting/attention
states. Status must always be communicated with text, not color alone.

## 3. Trainer Assessments: turn the page into a grading workspace

### Recommended hierarchy

1.  Page heading and primary action.
2.  Three compact workload summary tiles.
3.  A prominent **Needs grading** queue.
4.  Secondary **In progress** group.
5.  Compact **Graded and earlier** archive.
6.  Search and filters.

### Suggested layout

``` text
EVALUATION WORKSPACE                         [ + New assessment ]

Assessments
Review submissions, track progress, and record student grades.

┌─────────────────┐ ┌─────────────────┐ ┌─────────────────┐
│ To grade        │ │ In progress     │ │ Graded          │
│       12        │ │       08        │ │       24        │
│ submissions     │ │ assessments     │ │ assessments     │
└─────────────────┘ └─────────────────┘ └─────────────────┘

NEEDS GRADING
Submissions are waiting for your review.

┌─────────────────────────────────────────────────────────────┐
│ Communication Skills — Unit 2              [Needs grading] │
│ CSD Batch 01 · Due 12 Dec                                  │
│                                                             │
│ 12 submitted · 8 graded · 4 awaiting submission             │
│ Grading progress  ━━━━━━━━━━━━━━━━━━━━━━━  67%             │
│                                                             │
│ 4 submissions need a mark                    [Open grading]│
└─────────────────────────────────────────────────────────────┘

IN PROGRESS
[Compact assessment cards with started / not-started counts]

GRADED AND EARLIER
[Compact archive rows with completion date and results]
```

The figures are illustrative. Calculate all counts from the current
user's authorized data.

### Summary tiles

-   **To grade:** submitted student papers with no grade.
-   **In progress:** assessments with at least one student still taking
    the assessment and no submission currently waiting for a mark,
    following the existing grouping rule.
-   **Graded:** assessments in the completed/earlier group.

Give **To grade** the strongest emphasis using a soft green surface or a
narrow green accent. Keep the other tiles neutral. Always show zero
counts.

### Needs grading card

Show: - Assessment title and batch. - Due date, if available. -
Submitted, graded, and awaiting-submission counts. - Grading progress. -
One clear `Open grading` action.

Calculate grading progress as **graded / submitted**, not graded / total
enrolled. Label it `Grading progress`. Do not show a meaningless
zero-value bar when there are no submissions waiting for a mark.

### In progress

Use quieter, more compact cards. Show title, batch, started count,
not-started count, due date, and `View progress`. If a progress bar is
used, label it `Students started`.

### Graded and earlier

Treat this as an archive: - Use compact rows or smaller cards. - Show
title, batch, completion date, and graded/submitted count. - Use
`View results` as the action. - Add pagination or `Load more` for long
histories.

Keep all three groups visible, including their empty states, unless the
product later has a clear reason to collapse the archive.

### Preserve the existing grouping rule

Keep the first-match grouping order exactly:

1.  **Needs grading:** at least one submitted paper is still ungraded.
2.  **In progress:** nobody is waiting for a mark, and at least one
    student is still taking the assessment.
3.  **Graded and earlier:** neither condition applies, including
    assessments nobody has opened.

If one student has submitted and another is still taking the test, the
assessment stays in **Needs grading** and must not appear twice. Show
the student-level breakdown on the card so the mixed progress is still
clear.

## 4. Assessment review dialog: make grading faster

Keep the wider dialog, but make it feel like a focused grading
workspace.

### Proposed structure

``` text
Communication Skills — Unit 2                       [Close]
CSD Batch 01 · 24 students

12 submitted · 8 graded · 4 awaiting review

[Needs review 4] [Graded 8] [All submitted 12]

Student                 Submitted       Score       Action
Aditi Kumar             11 Dec, 10:20   —           [Grade]
Rahul S                 11 Dec, 10:45   18 / 20     [View]
Meera R                 11 Dec, 11:05   —           [Grade]
```

Improvements: - Keep assessment name and batch context in a stable
header. - Put counts directly below the title. - Rename the three
controls to `Needs review`, `Graded`, and `All submitted`, each with a
count. - Default to `Needs review` when ungraded submissions exist. -
Use a table on desktop and stacked student rows on mobile. - Make
`Grade` the strongest row action for ungraded work. - Use `View grade`
or `Edit grade` for graded work, according to permissions. - Show
submission time only when it helps explain lateness or ordering.

When grading a student: - Show the submission and grading controls
together. - Keep the maximum mark visible beside the score field. -
Validate numeric scores and enforce the permitted range. - Include
feedback only if the current workflow supports it. - Use a clear
`Save grade` action. - Confirm successful saving and update the row. -
Warn before switching students or closing if there are unsaved changes.

Do not introduce rubrics, file annotation, or bulk grading unless the
current data model and workflow support them.

## 5. Trainer Assignments: make it a review and follow-up workspace

Assignments are practice work. The trainer needs to know who submitted,
whose work needs feedback, and who still has to submit.

### Suggested layout

``` text
PRACTICE WORKSPACE                           [ + Create assignment ]

Assignments
Manage practice work, follow submissions, and give feedback.

┌─────────────────┐ ┌─────────────────┐ ┌─────────────────┐
│ Needs review    │ │ Not submitted   │ │ Reviewed        │
│       09        │ │       06        │ │       18        │
│ submissions     │ │ students        │ │ submissions     │
└─────────────────┘ └─────────────────┘ └─────────────────┘

NEEDS REVIEW
[Assignment cards with submitted / reviewed counts]

AWAITING SUBMISSIONS
[Assignments with students who still need to submit]

REVIEWED
[Compact completed assignment cards]
```

Counts are illustrative and must be calculated from authorized
assignment and submission records.

### Assignment card

``` text
Prepare a 2-minute self introduction             [Needs review]
Communication Skills · CSD Batch 01
Due 14 Dec

9 submitted · 6 reviewed · 3 awaiting review
6 students have not submitted

Review progress  ━━━━━━━━━━━━━━━━━━━━━━━  67%

[Review submissions]
```

Calculate review progress as **reviewed / submitted**. Label it
`Review progress`.

### Suggested groups

1.  **Needs review:** at least one submitted response has not received
    the required review or feedback.
2.  **Awaiting submissions:** no response is waiting for review, but one
    or more students have not submitted and the due date has not passed.
3.  **Reviewed and earlier:** no response is waiting for review and
    there are no outstanding submissions, or the assignment is otherwise
    finished under the existing business rules.

If the current assignment model has different states, retain its actual
rules and map them to the closest display group. Do not invent backend
statuses just for presentation. Overdue work must remain visible and
carry a clear `Late` or `Overdue` label.

### Assignment review view

Show: - Student name. - Submission status. - Submitted date/time. - File
or response open/preview action, if supported. - Review status. -
Feedback or mark summary, if supported. - `Review` or `View feedback`
action.

Place unreviewed submissions first by default. If the list is long,
allow sorting by student name and submission date.

## 6. Student Assessment tab: make it a personal progress view

Students should not see trainer workload language or other students'
submission details.

Suggested sections: - Summary tiles: Upcoming, In progress, Completed. -
A **Continue** section for an assessment the student has started. - An
**Upcoming** section with date and duration, if available. - A
**Completed** section with score/result only when released.

Each card should show title, module, schedule, duration, status, and one
action: `Start`, `Continue`, or `View result`. Never reveal marks before
they are released.

## 7. Student Assignment tab: make the next task obvious

Replace raw status-word filters with friendlier labels:

-   All
-   To do
-   Submitted
-   Reviewed

Example:

``` text
MY ASSIGNMENTS

Your practice tasks, due dates, and trainer feedback.

[All 08] [To do 03] [Submitted 02] [Reviewed 03]

TO DO NEXT
┌─────────────────────────────────────────────────────────────┐
│ Prepare a 2-minute self introduction                 [To do]│
│ Communication Skills · Due 14 Dec                           │
│ Practise your introduction and submit your recording.       │
│                                                   [Open task]│
└─────────────────────────────────────────────────────────────┘

SUBMITTED
[Cards showing submission date and review status]

REVIEWED
[Cards showing whether feedback is available]
```

Each card should show title, module, due date, short instruction preview
if available, status, submission date, and feedback availability. Choose
the action based on the actual state: `Start assignment`, `Continue`,
`View submission`, or `Read feedback`. Do not offer submission actions
for work already submitted and locked.

If the system distinguishes late, draft, or returned work, show those as
badges on the card rather than hiding them behind an unclear filter.

## 8. Search and filters

Keep controls compact; do not create a large filter panel by default.

**Trainer pages** - Search by title. - Batch filter. - Due-date filter,
if supported. - Optional status filter.

**Student pages** - Use the simple status filters above. - Do not show
trainer-only filters such as batch, trainer, or grading status.

**Admin views** - Add trainer and batch filters when administrators can
access multiple trainers. - Keep trainer identity visible on each
item. - Enforce the administrator's permitted scope in the API.

## 9. Empty, loading, and error states

Use deliberate, helpful copy.

  -----------------------------------------------------------------------
  Situation                           Suggested message
  ----------------------------------- -----------------------------------
  No assessments to grade             **No submissions need grading.**
                                      New submissions will appear here
                                      when they are ready for review.

  No assessments created              **No assessments created yet.**
                                      Create an assessment when you are
                                      ready to evaluate a batch.

  No assignments to review            **Everything is up to date.** There
                                      are no submitted assignments
                                      waiting for your review.

  Student has no assignments          **No assignments yet.** Your
                                      trainer's practice tasks will
                                      appear here.
  -----------------------------------------------------------------------

Loading: - Use skeleton cards matching the final layout. - Avoid a
full-page spinner for list refreshes. - Keep the title and primary
action visible.

Errors: - Explain the issue in plain language. - Preserve still-valid
page content. - Provide `Try again`. - Never expose raw API/database
errors to students.

## 10. Responsive behaviour

**Desktop** - Summary tiles in one row. - Trainer cards in two columns
when readable. - Review dialog uses a table-like layout.

**Tablet** - Allow summary tiles to wrap. - Use one card column if two
columns become cramped. - Keep filters compact.

**Mobile** - Stack summary tiles and cards. - Use full-width actions. -
Convert review tables to student rows/cards. - Keep status and due date
visible without horizontal scrolling. - Use a near-full-screen
dialog/sheet with a clear close action.

## 11. Accessibility and interaction quality

-   Keep the existing 2px green focus ring and offset.
-   Do not use color as the only status indicator.
-   Use real buttons for actions and links for navigation.
-   Give icon-only buttons accessible labels.
-   Aim for 40--44px touch targets.
-   Place validation messages beside their fields.
-   Confirm destructive actions, but do not add confirmation dialogs to
    normal navigation or grading.
-   Expose selected filters to assistive technology, not only through
    green fill.
-   Give progress bars accessible labels and numeric values.

## 12. Data and permission rules

The design depends on correct data:

1.  **Trainer scope:** cards, counts, student lists, and review actions
    must be restricted to batches assigned to that trainer.
2.  **Student scope:** students receive only their own assessments,
    assignments, submissions, marks, and released feedback.
3.  **Admin scope:** administrators see only colleges, trainers, and
    batches permitted by their role.
4.  **Consistent counts:** submitted, graded/reviewed, and
    awaiting-submission counts must use the same authorized population
    and documented definitions.
5.  **No duplicate cards:** preserve the first-matching-group rule for
    assessments.
6.  **Mixed progress:** a card can show both ungraded submissions and
    students still taking the assessment, while its group placement
    follows the priority rule.
7.  **No false completion:** work must not appear finished while
    required review remains.
8.  **API enforcement:** hiding a button is not security. The API must
    validate role, batch ownership, and record-level permission.

## 13. Implementation order

  -----------------------------------------------------------------------
  Priority                Change                  Reason
  ----------------------- ----------------------- -----------------------
  1                       Confirm role and        Prevents incorrect or
                          batch-level data        exposed records
                          scoping                 

  2                       Add workload summary    Makes outstanding work
                          tiles                   visible immediately

  3                       Redesign Needs grading  Improves the trainer's
                          / Needs review cards    main workflow

  4                       Improve assessment      Makes grading faster
                          review dialog           and clearer

  5                       Redesign assignment     Improves submission
                          review rows/cards       follow-up

  6                       Redesign student cards  Makes student tasks
                          and filters             obvious

  7                       Add empty, loading, and Makes the experience
                          error states            feel finished

  8                       Refine responsive and   Supports all screen
                          accessibility behaviour sizes and users
  -----------------------------------------------------------------------

### Avoid for now

-   Charts on every page.
-   More status colors.
-   A separate page for every status.
-   Complex filters before the page hierarchy is clear.
-   Gamification inside formal grading.
-   New database statuses solely for visual presentation.
-   A full portal redesign just to improve these two tabs.

## 14. Final recommendation

The most effective redesign is to make trainer pages **work queues** and
student pages **personal task journeys**.

-   **Trainer Assessments:** prioritize ungraded submissions and show
    grading progress.
-   **Trainer Assignments:** prioritize submitted work awaiting review,
    then show students who still need to submit.
-   **Student Assessments:** emphasize upcoming assessments,
    continuation, and released results.
-   **Student Assignments:** emphasize the next task, submission state,
    and available feedback.

Keep the green and brown palette, Plus Jakarta Sans typography, white
bordered cards, and rounded controls. Make the pages impressive through
confident hierarchy and useful information---not visual noise.

**Design success test:** A trainer should understand what needs grading
in under five seconds. A student should understand what to do next in
under five seconds. An administrator should identify the trainer or
batch responsible for an item without opening it.
