import { PrismaClient } from '@prisma/client'
import { hash } from 'bcryptjs'

const prisma = new PrismaClient()

async function main() {
    console.log('Start seeding...')

    // Clean up existing data (in correct order to avoid FK constraints)
    await prisma.stockMovement.deleteMany()
    await prisma.expense.deleteMany()
    await prisma.promotion.deleteMany()
    await prisma.auditLog.deleteMany()
    await prisma.shift.deleteMany()
    await prisma.payment.deleteMany()
    await prisma.transactionItem.deleteMany()
    await prisma.transaction.deleteMany()
    await prisma.inventory.deleteMany()
    await prisma.product.deleteMany()
    await prisma.category.deleteMany()
    await prisma.user.deleteMany()
    await prisma.store.deleteMany()

    // Create Store
    const store = await prisma.store.create({
        data: {
            name: 'Manut POS Store',
            address: 'Jalan Manut No. 1',
            phone: '081234567890',
        },
    })
    console.log('Created store:', store.name)

    // Create Admin User
    const password = await hash('admin123', 12)
    const user = await prisma.user.create({
        data: {
            email: 'admin@manut.com',
            name: 'Super Admin',
            password,
            role: 'SUPER_ADMIN',
            storeId: store.id,
            isActive: true,
        },
    })
    console.log('Created user:', user.email)
    console.log('Password: admin123')

    // Create Categories
    const categories = ['Coffee', 'Food', 'Beverage']
    const categoryMap = new Map()

    for (const cat of categories) {
        const slug = cat.toLowerCase().replace(/ /g, '-') + '-' + Math.floor(Math.random() * 1000)
        const category = await prisma.category.create({
            data: {
                name: cat,
                slug,
                storeId: store.id
            }
        })
        categoryMap.set(cat, category.id)
    }

    // Create some products
    const products = [
        { name: 'Kopi Susu Gula Aren', category: 'Coffee', price: 18000, costPrice: 8000, stock: 100 },
        { name: 'Americano', category: 'Coffee', price: 15000, costPrice: 5000, stock: 50 },
        { name: 'Croissant', category: 'Food', price: 25000, costPrice: 12000, stock: 20 },
    ]

    for (const p of products) {
        const categoryId = categoryMap.get(p.category)

        if (categoryId) {
            const product = await prisma.product.create({
                data: {
                    name: p.name,
                    categoryId: categoryId,
                    price: p.price,
                    costPrice: p.costPrice,
                    sku: p.name.toUpperCase().slice(0, 3) + Math.floor(Math.random() * 1000),
                    storeId: store.id,
                    inventory: {
                        create: {
                            storeId: store.id,
                            quantity: p.stock
                        }
                    }
                },
            })
            console.log(`Created product: ${product.name}`)
        }
    }

    console.log('Seeding finished.')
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
