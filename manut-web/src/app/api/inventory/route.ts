import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/lib/db'
import { getCurrentUser } from '@/lib/auth'

export const dynamic = 'force-dynamic'

// GET /api/inventory - List inventory/products with stock
export async function GET(request: NextRequest) {
    try {
        const user = await getCurrentUser(request)
        if (!user) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
        }

        const storeId = user.storeId
        const { searchParams } = new URL(request.url)
        const search = searchParams.get('search') || ''

        const where: any = {
            storeId: storeId // Filter produk milik toko ini
        }

        if (search) {
            where.OR = [
                { name: { contains: search, mode: 'insensitive' } },
                { sku: { contains: search, mode: 'insensitive' } }
            ]
        }

        // Get products with their inventory for this store
        // Karena struktur kita Product -> Inventory[] (one to many stores), we include inventory
        // Tapi kita sudah filter product by storeId, dan product.storeId refer ke owner store.
        // Inventory table mencatat stok per store.

        const products = await prisma.product.findMany({
            where,
            include: {
                category: true,
                inventory: {
                    where: { storeId: storeId },
                    take: 1
                }
            },
            orderBy: { name: 'asc' }
        })

        // Map data agar frontend mudah bacanya (flat object)
        const inventoryItems = products.map(p => {
            const inv = p.inventory[0] // Ambil inventory record pertama (harusnya cuma 1 karena filter storeId)
            return {
                id: p.id,
                sku: p.sku,
                name: p.name,
                category: p.category.name,
                price: p.price,
                costPrice: p.costPrice,
                imageUrl: p.imageUrl,
                currentStock: inv ? inv.quantity : 0,
                minStock: inv ? inv.minStock : 10,
                isActive: p.isActive
            }
        })

        return NextResponse.json({
            success: true,
            data: inventoryItems
        })

    } catch (error) {
        console.error('Inventory list error:', error)
        return NextResponse.json({ error: 'Gagal mengambil data inventory' }, { status: 500 })
    }
}
