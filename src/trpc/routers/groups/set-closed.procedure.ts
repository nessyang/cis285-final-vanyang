import { setGroupClosed } from '@/lib/api'
import { setGroupClosedSchema } from '@/lib/group-closed'
import { baseProcedure } from '@/trpc/init'

export const setGroupClosedProcedure = baseProcedure
  .input(setGroupClosedSchema)
  .mutation(async ({ input: { groupId, isClosed } }) => {
    await setGroupClosed(groupId, isClosed)
    return { isClosed }
  })
