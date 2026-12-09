# AI Log – CIS 285 Final Project

**Student:** Vanessa (vanyang)
**Feature:** TBD
**AI tools used:** Claude (chat), GitHub Copilot Chat (Agent mode, in Codespace)

---

## Step 1 – Setup
**Tool:** Claude
**Prompt:** "help me with my final project, I already made the repository and loaded it in Codespace but port 3000 won't open" (with screenshots of the HTTP 401 error and the Ports tab)
**AI produced:** Explained that the app was running (next-server on port 3000) and that the 401 came from the port being Private. Suggested setting Port Visibility to Public, which fixed it. Also caught that `<vanyang>` in the branch command was a placeholder (bash read `<` as a redirect), and that my repo name had turned into `cis285-final--vanyang-`, which I renamed to `cis285-final-vanyang`.
**Result:** App opens on port 3000, `npm test` passes (42 suites, 510 tests), branch `feature/vanyang-final` created.

---

## Step 2A – Architecture and data model

### Prompt 1 – Data model diagram
**Tool:** Copilot Chat (Agent)
**Prompt:Read prisma/schema.prisma and create design/final/data-model.puml: a PlantUML class diagram of every model (Group, Participant, Expense, ExpensePaidFor, Category, ExpenseDocument, RecurringExpenseLink, Activity) with their main fields and types, the enums SplitMode, RecurrenceRule and ActivityType, and every relationship with multiplicities (for example Group "1" -- "*" Expense). Show which enums each model uses. Don't change any other file. 
**AI produced:** :** Created `design/final/data-model.puml`, a PlantUML class diagram with all 8 models (Group, Participant, Expense, ExpensePaidFor, Category, ExpenseDocument, RecurringExpenseLink, Activity), their fields and types with primary keys marked, the 3 enums (SplitMode, RecurrenceRule, ActivityType) with all values, relationship lines, and dashed arrows from models to the enums they use.
**What I checked or fixed:**
- The preview was blank because the PlantUML extension tried to render locally with Java. I set `plantuml.render` to `PlantUMLServer` in the Codespace's Remote settings, and the preview then worked.
- Every relationship was drawn twice, once from each side (for example `Group -- Participant` and `Participant -- Group`). I replaced them with one line per relationship, with multiplicities on both ends (for example `Group "1" -- "0..*" Expense`).
- Changed line 1 from `@startuml data model` to `@startuml` and added `hide empty methods` so the classes don't show empty method sections.
- Checked fields against `prisma/schema.prisma` with grep. `recurringExpenseLinkId` exists on Expense (line 68), so I kept it. Confirmed that `SCHEDULE_GROUP_DELETION` and `RESTORE_GROUP` are in the ActivityType enum.

### Prompt 2 – Architecture diagram
**Tool:** Copilot Chat (Agent)
**Prompt:Read src/app, src/components, src/trpc/routers, src/lib and prisma/schema.prisma, then create design/final/architecture.puml: a PlantUML component diagram of the existing system. Include the Browser, Next.js pages and React components (src/app, src/components), the tRPC client and routers (src/trpc/routers), shared logic in src/lib (e.g. schemas.ts, api.ts, totals.ts), Prisma Client, and PostgreSQL. Use arrows labeled with what each layer calls. Use real folder and file names. Don't change any other file.
**AI produced:**  Created `design/final/architecture.puml`, a PlantUML component diagram with packages for the Next.js pages and layouts (src/app), React components (src/components), page-level components, the tRPC client/provider (src/trpc), the tRPC routers (src/trpc/routers), shared logic (src/lib: schemas.ts, api.ts, totals.ts, balances.ts, prisma.ts, recurrence.ts, shares.ts), Prisma Client and PostgreSQL, with labeled arrows such as "tRPC call over /api/trpc", "validates with zod", "Prisma query" and "SQL".
**What I checked or fixed:**
- The "Page-level components" package was nested inside the `src/components` package, but those files are in `src/app/groups`. I moved it out to its own package.
- The diagram said the expenses list page composes `CreateExpenseForm`. I checked with `grep -rln "CreateExpenseForm" src/app` and found it's used by a separate page, `expenses/create/page.tsx`. I removed the wrong arrow and added that page.
- The add-expense path was missing, so I added arrows: create page → CreateExpenseForm → ExpenseForm, and CreateExpenseForm → tRPC. I checked the mutation name with grep (`trpc.groups.expenses.create.useMutation()`) and labeled the arrow `groups.expenses.create mutation`.

### Prompt 3 – "Add an expense" request trace
**Tool:** Copilot Chat (Agent)
**Prompt: Trace the request "add an expense" step by step, from the React form the user fills in, through the tRPC procedure and its zod validation, to the Prisma call that writes to the database. Name every actual file and function in order. Write it as a numbered list. Don't change any files. 
**AI produced: a 16-step trace from CreateExpenseForm to prisma.expense.create.
**What I checked or fixed: Added file paths to each step, fixed the order (zod validation runs before submit), and confirmed the procedure file with grep.

---

## Step 2B – Feature plan
### Drafting the plan
**Tool:** Claude (chat)
**Prompt:** "F1 Close a group" — asked Claude to write docs/final/feature-plan.md and design/final/sequence.puml from my Part A diagrams and request trace, following the outline in the assignment.
**AI produced:** The full feature plan: section 1 (architecture and data model explanations plus the 12-step "add an expense" trace), section 2 (table of 15 files to change or add), section 3 (FR-01 to FR-05 with Given/When/Then, NFR-01 and out of scope), section 4 (isClosed field, migration add_group_closed, groups.setClosed procedure with zod input, assertGroupOpen guard, UI changes, seed data) and a PlantUML sequence diagram showing close group → rejected create expense.
**What I checked or fixed:** Checked the file names against my repo with `ls`. Previewed sequence.puml with Alt+D.
### Reviewing the plan
**Tool:** Copilot Chat (Ask mode), a different AI from the one that wrote the plan
**Prompt:** "Review docs/final/feature-plan.md as a senior developer. Compare it with the actual code ... Tell me (1) files I listed that don't exist or that I missed, (2) any FR that isn't testable, (3) any problem with the design. Don't change any files."
**AI suggested:** No listed files were missing, but three files changed by the implementation (create-expense-form.tsx, edit-expense-form.tsx, expense-form.tsx) weren't in the change table. FR-01 claims "every group page" but I only tested one page. FR-05 is unit-tested through the schema and assertGroupOpen(null), not the full procedure. Design risks: the check-then-write steps aren't atomic (race conditions), and the guard lives only in the tRPC procedures, not in api.ts.
**What I changed:** Added the three files to section 2 of the plan. Tested the banner on the Balances and Stats pages too. Recorded the FR-05 test limitation and both design risks as known limitations in section 5 of the plan (a fix would use a Prisma transaction and move the guard into api.ts).
---


## Step 3 – Implementation
### Main implementation prompt
**Tool:** Copilot Chat (Agent mode)
**Prompt:** (paste the full Step 3 prompt you used)
**AI produced:**
- Added `isClosed Boolean @default(false)` to Group and the migration `20261209183630_add_group_closed`
- New `src/lib/group-closed.ts` (`setGroupClosedSchema`, `assertGroupOpen`) and `setGroupClosed` in `src/lib/api.ts`
- New `groups.setClosed` procedure (`set-closed.procedure.ts`), registered in `groups/index.ts`
- Added the closed-group guard to the expense `create`, `update` and `delete` procedures
- UI: Close/Reopen group button and "Closed" banner in `group-header.tsx`; hid the create (+) button in `page.client.tsx`; server error toasts in `create-expense-form.tsx` and `edit-expense-form.tsx`; text in `messages/en-US.json`
- Unit tests in `src/lib/group-closed.test.ts`
- `seed:demo` script (`scripts/seed-demo.ts`, run with tsx) that creates the closed demo group `final-demo` with Alice, Bob, Carol and 3 expenses
- Filled in the Test results table (marked the manual UI tests "Not run", since it couldn't click through the browser)
**What I checked:** Reviewed `git status`. Nothing in `.devcontainer/` or old migrations changed, and only one new migration was added.

### Fix 1 – Tab bar layout
**Tool:** Copilot Chat (Agent mode)
**Prompt:** "The new "Close group" button in the group header squeezes the tab bar so the "Settings" tab is cut off. Move the Close group button so all tabs stay fully visible ... Don't change anything else."
**AI produced:** [what it changed, e.g. moved the button next to the share button]

### Fix 2 – Null input warning
**Tool:** Copilot Chat (Agent mode)
**Prompt:** "When editing an expense in the final-demo group, expense-form.tsx line 713 warns "value prop on input should not be null". Check which field it is and fix the seed script (or the form default) so it passes an empty string instead of null."
**AI produced:** [what it changed]

---
---

## Step 4 – Testing and delivery

### Automated checks (run myself)
- `npm test`: 44 suites, 522 tests passed (up from 42 suites / 510 tests before the feature)
- `npm run check-types`: no errors
- `npm run seed:demo` run twice: "Seeded closed demo group final-demo" both times, no errors

### Manual browser tests (on /groups/final-demo)
- FR-01: Closed banner and Reopen button shown ✅
- FR-02: Went to /expenses/create directly on the closed group → "This group is closed" error toast, no expense saved ✅
- FR-03: Edit and delete on the closed group both rejected with an error ✅
- FR-04: Reopened → banner gone, + button back, edit saved ✅
- Two Next.js dev warnings appeared: a hydration mismatch caused by a browser extension (`fdprocessedid`), not my code, and a null input value, fixed with Fix 2.

### Help from Claude during testing
**Tool:** Claude (chat)
**What it helped with:** Explaining the 502 error (the dev server wasn't running after the Codespace restarted), explaining the Next.js console warnings, walking through the manual test steps, and finding that my feature plan had been saved at the wrong path (`design/final/docs/final /feature-plan.md`), which I moved with `git mv`.