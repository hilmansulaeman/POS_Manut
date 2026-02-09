import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/lib/db'
import { getCurrentUser } from '@/lib/auth'

export const dynamic = 'force-dynamic'

export async function POST(request: NextRequest) {
    try {
        const user = await getCurrentUser(request)
        if (!user) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
        }

        const body = await request.json()
        const { productId, quantity, notes } = body

        if (!productId || quantity === undefined) {
            return NextResponse.json({ error: 'Product ID and quantity are required' }, { status: 400 })
        }

        // Use transaction to ensure data integrity
        const result = await prisma.$transaction(async (tx) => {
            // 1. Find the product and verify it belongs to user's store
            const product = await tx.product.findUnique({
                where: { id: productId },
                include: {
                    inventory: {
                        where: { storeId: user.storeId }
                    }
                }
            })

            if (!product || (product as any).storeId !== user.storeId) {
                throw new Error('Product not found or access denied')
            }

            // 2. Update or Create Inventory
            const currentInventory = product.inventory[0]
            const newQuantity = (currentInventory?.quantity || 0) + Number(quantity)

            if (newQuantity < 0) {
                throw new Error('Fine adjustment results in negative stock. Please check again.')
            }

            const updatedInventory = await tx.inventory.upsert({
                where: {
                    productId_storeId: {
                        productId: productId,
                        storeId: user.storeId
                    }
                },
                update: {
                    quantity: newQuantity
                },
                create: {
                    productId: productId,
                    storeId: user.storeId,
                    quantity: newQuantity,
                    minStock: 5 // Default
                }
            })

            // 3. Create Stock Movement Log
            await tx.stockMovement.create({
                data: {
                    productId: productId,
                    storeId: user.storeId,
                    type: 'ADJUSTMENT',
                    quantity: Number(quantity),
                    balanceAfter: newQuantity,
                    notes: notes || 'Manual adjustment',
                    createdBy: user.id
                }
            })

            return updatedInventory
        })

        return NextResponse.json({
            success: true,
            data: result,
            message: 'Stok berhasil disesuaikan'
        })

    } catch (error: any) {
        console.error('Adjustment error:', error)
        return NextResponse.json(
            { error: error.message || 'Gagal menyesuaikan stok' },
            { status: 500 }
        )
    }
}
