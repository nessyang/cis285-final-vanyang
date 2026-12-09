import { assertGroupOpen, setGroupClosedSchema } from '@/lib/group-closed'
import { TRPCError } from '@trpc/server'

describe('assertGroupOpen', () => {
  it('passes for an open group', () => {
    expect(() => assertGroupOpen({ isClosed: false })).not.toThrow()
  })

  it('throws FORBIDDEN for a closed group', () => {
    let error: unknown
    try {
      assertGroupOpen({ isClosed: true })
    } catch (caught) {
      error = caught
    }

    expect(error).toBeInstanceOf(TRPCError)
    expect(error).toMatchObject({
      code: 'FORBIDDEN',
      message: 'This group is closed. Reopen it to change expenses.',
    })
  })

  it('throws NOT_FOUND for a missing group', () => {
    let error: unknown
    try {
      assertGroupOpen(null)
    } catch (caught) {
      error = caught
    }

    expect(error).toBeInstanceOf(TRPCError)
    expect(error).toMatchObject({ code: 'NOT_FOUND' })
  })
})

describe('setGroupClosedSchema', () => {
  it('accepts valid input', () => {
    expect(
      setGroupClosedSchema.parse({ groupId: 'group-id', isClosed: true }),
    ).toEqual({ groupId: 'group-id', isClosed: true })
  })

  it('rejects an empty groupId', () => {
    expect(
      setGroupClosedSchema.safeParse({ groupId: '', isClosed: false }).success,
    ).toBe(false)
  })

  it('rejects a non-boolean isClosed', () => {
    expect(
      setGroupClosedSchema.safeParse({
        groupId: 'group-id',
        isClosed: 'true',
      }).success,
    ).toBe(false)
  })
})
