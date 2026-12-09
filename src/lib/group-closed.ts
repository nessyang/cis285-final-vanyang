import { Group } from '@/generated/prisma/client'
import { TRPCError } from '@trpc/server'
import { z } from 'zod'

export const setGroupClosedSchema = z.object({
  groupId: z.string().min(1),
  isClosed: z.boolean(),
})

export function assertGroupOpen(
  group: Pick<Group, 'isClosed'> | null | undefined,
) {
  if (!group) {
    throw new TRPCError({ code: 'NOT_FOUND' })
  }

  if (group.isClosed) {
    throw new TRPCError({
      code: 'FORBIDDEN',
      message: 'This group is closed. Reopen it to change expenses.',
    })
  }
}
