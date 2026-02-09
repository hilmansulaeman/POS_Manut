import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function main() {
    const stores = await prisma.store.findMany()
    console.log('Stores:', JSON.stringify(stores, null, 2))

    const user = await prisma.user.findFirst({
        where: { email: 'admin@manut.com' }
    })
    console.log('User:', JSON.stringify(user, null, 2))
}

main()
    .then(async () => {
        await prisma.$disconnect()
    })
    .catch(async (e) => {
        console.error(e)
        await prisma.$disconnect()
        process.exit(1)
    })
