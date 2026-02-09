const { PrismaClient } = require('@prisma/client')
const prisma = new PrismaClient()

async function main() {
    try {
        console.log('Mencari produk untuk ditambahkan modifier...')
        const product = await prisma.product.findFirst({
            orderBy: { createdAt: 'desc' } // Ambil produk terbaru
        })

        if (!product) {
            console.log('❌ Tidak ada produk ditemukan. Silakan buat produk dulu di Admin.')
            return
        }

        console.log(`✅ Produk ditemukan: ${product.name} (ID: ${product.id})`)
        console.log('Sedang menambahkan modifier "Level Gula" & "Suhu"...')

        // Hapus modifier lama jika ada (untuk clean state)
        await prisma.modifierGroup.deleteMany({
            where: { productId: product.id }
        })

        // Tambah Modifier Group: Gula
        await prisma.modifierGroup.create({
            data: {
                productId: product.id,
                name: 'Level Gula',
                minSelect: 1,
                maxSelect: 1,
                options: {
                    create: [
                        { name: 'Normal (100%)', price: 0 },
                        { name: 'Less Sugar (50%)', price: 0 },
                        { name: 'No Sugar', price: 0 }
                    ]
                }
            }
        })

        // Tambah Modifier Group: Suhu
        await prisma.modifierGroup.create({
            data: {
                productId: product.id,
                name: 'Suhu',
                minSelect: 1,
                maxSelect: 1,
                options: {
                    create: [
                        { name: 'Ice / Dingin', price: 0 },
                        { name: 'Hot / Panas', price: 0 }
                    ]
                }
            }
        })

        console.log('✅ Berhasil menambahkan varian ke produk!')
        console.log('👉 Silakan REFRESH halaman POS dan klik produk ini.')

    } catch (error) {
        console.error('Error:', error)
    } finally {
        await prisma.$disconnect()
    }
}

main()
