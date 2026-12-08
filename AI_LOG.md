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

---

## Step 3 – Implementation

---

## Step 4 – Testing and delivery