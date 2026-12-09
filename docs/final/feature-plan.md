# Feature plan: Close a group (F1)

**Student:** Vanessa (vanyang) · **Branch:** `feature/vanyang-final`

## 1. Existing system (Part A)

### Architecture (`design/final/architecture.puml`)
Spliit is a layered Next.js application. The browser loads pages and layouts from `src/app` (for example `groups/[groupId]/expenses/page.tsx`), which are built from page-level components in `src/app/groups` and shared React components in `src/components`, including shadcn/ui components in `src/components/ui`. Components never touch the database directly. They call the API through the tRPC client in `src/trpc/client.tsx`, which sends requests over HTTP to the route handler `src/app/api/trpc/[trpc]/route.ts`. That handler dispatches to `appRouter` (`src/trpc/routers/_app.ts`), which routes to nested routers such as `groups`, `groups.expenses`, `groups.stats`, `groups.balances`, `groups.activities` and `categories`. Each procedure validates its input with zod schemas from `src/lib/schemas.ts` and calls database functions in `src/lib/api.ts`, which use the shared Prisma client in `src/lib/prisma.ts` to send SQL to PostgreSQL. Pure calculation logic (`totals.ts`, `balances.ts`, `shares.ts`, `recurrence.ts`) also lives in `src/lib`, so it can be shared and unit-tested.

### Data model (`design/final/data-model.puml`)
`Group` is the central model. A group has many `Participant`s, many `Expense`s and many `Activity` log entries. Each `Expense` belongs to one group, is paid by one `Participant` (`paidBy`), optionally has one `Category`, and is split among participants through the join model `ExpensePaidFor`, which has a composite key (`expenseId`, `participantId`) and a `shares` value. An expense can have many `ExpenseDocument`s (receipt images) and can have one `RecurringExpenseLink` that schedules the next copy of a recurring expense. Three enums constrain values: `SplitMode` (EVENLY, BY_SHARES, BY_PERCENTAGE, BY_AMOUNT) on Expense, `RecurrenceRule` (NONE to YEARLY) on Expense, and `ActivityType` (for example CREATE_EXPENSE, UPDATE_EXPENSE, DELETE_EXPENSE) on Activity. Amounts are stored as integers in minor units (cents).

### Request trace: "add an expense"
1. **`src/app/groups/[groupId]/expenses/create/page.tsx`**: the page receives `groupId` from the URL and renders `CreateExpenseForm`.
2. **`src/app/groups/[groupId]/expenses/create-expense-form.tsx`**: `CreateExpenseForm` loads the group and categories through tRPC queries and passes an `onSubmit` callback to `ExpenseForm`.
3. **`src/app/groups/[groupId]/expenses/expense-form.tsx`**: `ExpenseForm` sets up React Hook Form with `zodResolver(expenseFormSchema)` and shows the fields.
4. **`src/lib/schemas.ts`**: on submit, `expenseFormSchema` validates the input in the browser (title, amount, payer, at least one participant, split totals) and normalizes it into `ExpenseFormValues`. Invalid input shows error messages and stops here.
5. **`expense-form.tsx`, then `create-expense-form.tsx`**: `submit` converts amounts to minor units and calls `onSubmit`, which calls `createExpenseMutateAsync` from `trpc.groups.expenses.create.useMutation()`.
6. **`src/trpc/client.tsx`**: `TRPCProvider` sends the mutation as an HTTP POST to `/api/trpc`, serialized with SuperJSON.
7. **`src/app/api/trpc/[trpc]/route.ts`**: the route handler passes the request to `fetchRequestHandler`, which dispatches it to `appRouter`.
8. **`src/trpc/routers/_app.ts` → `groups/index.ts` → `groups/expenses/index.ts`**: the request is routed to `createGroupExpenseProcedure`.
9. **`src/trpc/routers/groups/expenses/create.procedure.ts`**: the procedure validates its input again on the server with zod, then calls `createExpense`.
10. **`src/lib/api.ts`**: `createExpense` checks that the group and participants exist, records a `CREATE_EXPENSE` activity, and calls `prisma.expense.create` with nested `paidFor`, `documents` and recurring-link records.
11. **`src/lib/prisma.ts`**: the shared Prisma client (`PrismaPg` adapter, `POSTGRES_PRISMA_URL`) sends the SQL `INSERT`s to PostgreSQL.
12. **`prisma/schema.prisma`**: defines the `Expense`, `ExpensePaidFor`, `ExpenseDocument` and `Activity` tables these rows are written to.

## 2. Existing code I will change

| File | What it does now | Change for this feature |
|---|---|---|
| `prisma/schema.prisma` | Defines all models and enums | Add `isClosed Boolean @default(false)` to `Group` |
| `prisma/migrations/<timestamp>_add_group_closed/` *(new)* | — | Migration that adds the `isClosed` column |
| `src/lib/api.ts` | Database functions for groups and expenses | Add `setGroupClosed(groupId, isClosed)` |
| `src/lib/group-closed.ts` *(new)* | — | `setGroupClosedSchema` (zod) and `assertGroupOpen(group)`, which throws a tRPC error if the group is missing or closed |
| `src/lib/group-closed.test.ts` *(new)* | — | Jest unit tests for the guard and the schema |
| `src/trpc/routers/groups/index.ts` | Registers the group procedures | Register the new `setClosed` procedure |
| `src/trpc/routers/groups/set-closed.procedure.ts` *(new)* | — | `groups.setClosed` mutation |
| `src/trpc/routers/groups/expenses/create.procedure.ts` | Creates an expense | Call `assertGroupOpen` before creating |
| `src/trpc/routers/groups/expenses/update.procedure.ts` | Updates an expense | Call `assertGroupOpen` before updating |
| `src/trpc/routers/groups/expenses/delete.procedure.ts` | Deletes an expense | Call `assertGroupOpen` before deleting |
| `src/app/groups/[groupId]/group-header.tsx` | Group name and tabs at the top of every group page | Add the "Close group" / "Reopen group" button and the "Closed" banner |
| `src/app/groups/[groupId]/expenses/page.client.tsx` | Expense list page | Hide the "Create expense" button while the group is closed |
| `messages/en-US.json` | English UI text | Add text for the button, banner and error |
| `package.json` | npm scripts | Add the `seed:demo` script |
| `scripts/seed-demo.ts` *(new)* | — | Creates the demo group `final-demo` |
| `src/app/groups/[groupId]/expenses/create-expense-form.tsx` | Wraps ExpenseForm for new expenses and calls `groups.expenses.create` | Show the server's "group is closed" error as a toast *(added after AI review)* |
| `src/app/groups/[groupId]/expenses/edit-expense-form.tsx` | Wraps ExpenseForm for editing and deleting, and calls `update` / `delete` | Show save/delete server errors as a toast *(added after AI review)* |
| `src/app/groups/[groupId]/expenses/expense-form.tsx` | The shared expense form (React Hook Form + zod) | `originalCurrency` falls back to `''` instead of `null`, fixing a React "value should not be null" warning *(added after AI review)* |

## 3. Requirements

**FR-01: Close a group.**
*Given* an open group, *when* the user clicks "Close group" and confirms, *then* `isClosed` is saved as `true`, a "Closed" banner appears on every page of the group, and the button changes to "Reopen group".

**FR-02: Reject new expenses while closed.**
*Given* a closed group, *when* a `groups.expenses.create` request is sent (from the form or directly to the API), *then* the server responds with a `FORBIDDEN` error ("This group is closed"), no `Expense` row is created, and the UI shows the error.

**FR-03: Reject edits and deletes while closed.**
*Given* a closed group with existing expenses, *when* a `groups.expenses.update` or `groups.expenses.delete` request is sent, *then* the server responds with `FORBIDDEN` and the expense is unchanged in the database.

**FR-04: Reopen a group.**
*Given* a closed group, *when* the user clicks "Reopen group", *then* `isClosed` is saved as `false`, the banner disappears, and creating, editing and deleting expenses work again.

**FR-05: Validate setClosed input on the server.**
*Given* a `groups.setClosed` request with a missing or empty `groupId`, or a non-boolean `isClosed`, *when* it reaches the server, *then* zod rejects it with a `BAD_REQUEST` error. *Given* a `groupId` that doesn't exist, *then* the server responds with `NOT_FOUND`.

**NFR-01: Existing features keep working.**
All existing tests still pass with `npm test`, `npm run check-types` passes, and every existing group stays open after the migration (`@default(false)`), so it behaves exactly as before.

**Out of scope:**
- Who is allowed to close a group. Spliit has no user accounts, so anyone with the group link can close or reopen it.
- Activity log entries for closing and reopening.
- Blocking the automatic creation of recurring expense copies.
- Blocking edits to group settings (name, currency, participants) while closed.
- Translations other than `en-US`.

## 4. Design

### Database
- Add `isClosed Boolean @default(false)` to the `Group` model.
- Migration name: `add_group_closed` (created with `npx prisma migrate dev --name add_group_closed`). Existing migrations are not edited.

### API
- **New procedure `groups.setClosed`** (mutation) in `set-closed.procedure.ts`.
  Input (zod, `setGroupClosedSchema`): `{ groupId: z.string().min(1), isClosed: z.boolean() }`.
  It calls `setGroupClosed()` in `api.ts`, which runs `prisma.group.update`. It throws `NOT_FOUND` if the group doesn't exist and returns `{ isClosed }`.
- **Guard `assertGroupOpen(group)`** in `src/lib/group-closed.ts`. It throws `TRPCError({ code: 'NOT_FOUND' })` if the group is missing and `TRPCError({ code: 'FORBIDDEN', message: 'This group is closed. Reopen it to change expenses.' })` if `group.isClosed` is true.
- **Changed procedures:** `groups.expenses.create`, `update` and `delete` load the group with `getGroup(groupId)` and call `assertGroupOpen` before any write. Their existing zod validation is unchanged.
- `groups.get` already returns the whole group, so the UI gets `isClosed` without a new query.

### UI
- **Group header (all group pages):** a "Close group" button (outline style, with a confirmation dialog). While the group is closed, the header shows a shadcn `Alert` banner, "This group is closed. Expenses can't be added, edited or deleted.", with a "Reopen group" button.
- **Expenses page:** the "Create expense" button is hidden while the group is closed.
- **Expense form:** if the server rejects a save or delete, the error is shown as a toast.
- All new text goes in `messages/en-US.json`.

### Demo data
`npm run seed:demo` upserts the group `final-demo` with 3 participants and a few expenses, and sets `isClosed = true`, so `/groups/final-demo` shows the banner right away. Running it again doesn't create duplicates.

### Sequence diagram
`design/final/sequence.puml` shows closing a group and then a rejected attempt to add an expense (UI → tRPC → guard → Prisma).

### Test plan
Unit tests in `src/lib/group-closed.test.ts`:
1. `assertGroupOpen` does not throw for an open group.
2. `assertGroupOpen` throws `FORBIDDEN` for a closed group.
3. `assertGroupOpen` throws `NOT_FOUND` for a missing group.
4. `setGroupClosedSchema` accepts valid input and rejects an empty `groupId` or a non-boolean `isClosed`.

Manual tests in the browser cover FR-01 to FR-04 (close, attempt to add, edit and delete, then reopen).

## 5. AI review

The plan was drafted with Claude and reviewed by a different AI, GitHub Copilot Chat (Ask mode), which compared it with the actual code.

**What the review found and what I did:**
- **Missing files:** the change table left out `create-expense-form.tsx`, `edit-expense-form.tsx` and `expense-form.tsx`, which the implementation also changed. → Added them to section 2.
- **FR-01 test coverage:** FR-01 says the banner shows on every group page, but I had only tested the Expenses page. → Also checked the Balances and Stats pages manually (see Test results).
- **FR-05 test depth:** the unit tests check `setGroupClosedSchema` and `assertGroupOpen(null)` directly, not the full `setClosed` tRPC procedure. → Kept as is; noted as a known limitation.
- **Design – race conditions:** the expense procedures read the group, check `isClosed` and then write in separate steps, so a close that happens at the same moment could slip between them. `setGroupClosed` has the same gap between `getGroup()` and `update()`. → Accepted as a known limitation for this project. A fix would run the check and the write in one Prisma transaction.
- **Design – where the guard lives:** the rule is enforced in the tRPC procedures, not in the `createExpense` / `updateExpense` / `deleteExpense` functions in `api.ts`, so a future server-side caller could bypass it. → Noted as a future improvement. All current callers go through the guarded procedures.

**Conclusion:** No requirement was untestable, and the normal (sequential) behavior matches the plan.

## 6. Test results

| Requirement | How it was tested | Result |
|---|---|---|
| FR-01 Close a group | Manual: on /groups/final-demo, clicked **Close group** and confirmed → "Closed" banner and **Reopen group** button appeared on the Expenses, Balances and Stats pages; the + (create expense) button was hidden. | Pass |
| FR-02 Reject new expenses | Unit: `assertGroupOpen` throws FORBIDDEN for a closed group. Manual: on the closed group, opened `/expenses/create` directly and submitted → toast "Could not save the expense – This group is closed. Reopen it to change expenses."; the list still had 3 expenses. | Pass |
| FR-03 Reject edits and deletes | Manual: on the closed group, changed "Dinner" to "Dinner 2" and clicked Save → error toast, title unchanged; clicked Delete → error toast, expense still listed. | Pass |
| FR-04 Reopen a group | Unit: `assertGroupOpen` passes for an open group. Manual: clicked **Reopen group** → banner disappeared, + button returned, and saving "Dinner 2" succeeded. | Pass |
| FR-05 Validate setClosed input | Unit (`npm test -- src/lib/group-closed.test.ts`): valid input accepted; empty `groupId` and non-boolean `isClosed` rejected; `assertGroupOpen` throws NOT_FOUND for a missing group. | Pass |
| NFR-01 Existing features still work | `npm test`: 44 suites, 522 tests passed (510 before the feature); `npm run check-types`: no errors; `npm run seed:demo` run twice with no errors or duplicates. | Pass |