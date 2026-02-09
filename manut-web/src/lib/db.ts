
// Prisma Client Singleton - v3 (Force Refresh)
import { PrismaClient } from '@prisma/client'

const globalForPrisma = globalThis as unknown as {
  prisma_updated_v1: PrismaClient | undefined
}

export const prisma = globalForPrisma.prisma_updated_v1 ?? new PrismaClient({
  log: process.env.NODE_ENV === 'development' ? ['query', 'error', 'warn'] : ['error'],
})

if (process.env.NODE_ENV !== 'production') {
  globalForPrisma.prisma_updated_v1 = prisma
}

export default prisma
