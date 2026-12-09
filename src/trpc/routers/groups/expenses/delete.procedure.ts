import { deleteExpense, getGroup } from '@/lib/api'
import { assertGroupOpen } from '@/lib/group-closed'
import { baseProcedure } from '@/trpc/init'
import { z } from 'zod'

export const deleteGroupExpenseProcedure = baseProcedure
  .input(
    z.object({
      expenseId: z.string().min(1),
      groupId: z.string().min(1),
      participantId: z.string().optional(),
    }),
  )
  .mutation(async ({ input: { expenseId, groupId, participantId } }) => {
    const group = await getGroup(groupId)
    assertGroupOpen(group)

    await deleteExpense(groupId, expenseId, participantId)
    return {}
  })
