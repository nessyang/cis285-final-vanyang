import 'dotenv/config'
import { PrismaClient } from '../src/generated/prisma/client'
import { PrismaPg } from '@prisma/adapter-pg'

const GROUP_ID = 'final-demo'
const connectionString =
  process.env.POSTGRES_URL_NON_POOLING ?? process.env.POSTGRES_PRISMA_URL

if (!connectionString) {
  throw new Error(
    'POSTGRES_URL_NON_POOLING or POSTGRES_PRISMA_URL must be configured.',
  )
}

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString }),
})

const participants = [
  { id: 'final-demo-alice', name: 'Alice' },
  { id: 'final-demo-bob', name: 'Bob' },
  { id: 'final-demo-carol', name: 'Carol' },
]

const expenses = [
  {
    id: 'final-demo-groceries',
    title: 'Groceries',
    amount: 3450,
    paidById: 'final-demo-alice',
  },
  {
    id: 'final-demo-train-tickets',
    title: 'Train tickets',
    amount: 2400,
    paidById: 'final-demo-bob',
  },
  {
    id: 'final-demo-dinner',
    title: 'Dinner',
    amount: 5600,
    paidById: 'final-demo-carol',
  },
]

main()

async function main() {
  try {
    await prisma.group.upsert({
      where: { id: GROUP_ID },
      create: {
        id: GROUP_ID,
        name: 'Final Demo',
        isClosed: true,
        currency: '$',
      },
      update: {
        name: 'Final Demo',
        isClosed: true,
        currency: '$',
      },
    })

    for (const participant of participants) {
      await prisma.participant.upsert({
        where: { id: participant.id },
        create: { ...participant, groupId: GROUP_ID },
        update: { name: participant.name, groupId: GROUP_ID },
      })
    }

    for (const expense of expenses) {
      await prisma.expense.upsert({
        where: { id: expense.id },
        create: {
          ...expense,
          groupId: GROUP_ID,
          expenseDate: new Date('2026-12-01T00:00:00Z'),
          paidFor: {
            createMany: {
              data: participants.map(({ id }) => ({ participantId: id })),
            },
          },
        },
        update: {},
      })
    }

    console.log(`Seeded closed demo group ${GROUP_ID}`)
  } finally {
    await prisma.$disconnect()
  }
}
