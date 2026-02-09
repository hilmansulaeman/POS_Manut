import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import prisma from '@/lib/db'
import { getCurrentUser } from '@/lib/auth'

const refundSchema = z.object({
    transactionId: z.number(),
    reason: z.string().optional(),
    items: z.array(z.object({
        productId: z.number(),
        quantity: z.number().min(1)
    })).min(1)
})

export async function POST(request: NextRequest) {
    try {
        const user = await getCurrentUser(request)
        if (!user) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
        }

        // Parse Body
        const body = await request.json()
        const validated = refundSchema.parse(body)

        // DB Transaction
        const result = await prisma.$transaction(async (tx) => {
            // 1. Get original transaction with items
            const transaction = await tx.transaction.findUnique({
                where: { id: validated.transactionId },
                include: { items: true, refunds: { include: { items: true } } }
            })

            if (!transaction) {
                throw new Error('Transaction not found')
            }

            if (transaction.status === 'REFUNDED') {
                throw new Error('Transaction already fully refunded')
            }

            // 2. Validate Items & Calculate Refund Amount
            let totalRefundAmount = 0
            const refundItemsData = []

            for (const reqItem of validated.items) {
                const originalItem = transaction.items.find(i => i.productId === reqItem.productId)
                if (!originalItem) {
                    throw new Error(`Product ID ${reqItem.productId} not found in this transaction`)
                }

                // Check previously refunded quantity
                const previouslyRefundedQty = transaction.refunds.reduce((sum, r) => {
                    const ri = r.items.find(i => i.productId === reqItem.productId)
                    return sum + (ri ? ri.quantity : 0)
                }, 0)

                const availableQty = originalItem.quantity - previouslyRefundedQty

                if (reqItem.quantity > availableQty) {
                    throw new Error(`Cannot refund ${reqItem.quantity}. Only ${availableQty} available for Product ID ${reqItem.productId}`)
                }

                const itemAmount = Number(originalItem.price) * reqItem.quantity
                totalRefundAmount += itemAmount

                refundItemsData.push({
                    productId: reqItem.productId,
                    quantity: reqItem.quantity,
                    amount: itemAmount
                })

                // 3. Update Inventory (Restock)
                // Need to find which store? Transaction has storeId.
                const updatedInventory = await tx.inventory.update({
                    where: {
                        productId_storeId: {
                            productId: reqItem.productId,
                            storeId: transaction.storeId
                        }
                    },
                    data: {
                        quantity: { increment: reqItem.quantity }
                    }
                })

                // Log Movement (REFUND)
                await tx.stockMovement.create({
                    data: {
                        storeId: transaction.storeId,
                        productId: reqItem.productId,
                        type: 'REFUND',
                        quantity: reqItem.quantity, // Positive (Back to stock)
                        balanceAfter: updatedInventory.quantity,
                        reference: `${transaction.transactionNo}-REF`, // Add suffix
                        notes: validated.reason || 'Refund',
                        createdBy: user.id
                    }
                })
            }

            // 4. Create Refund Record
            const refund = await tx.refund.create({
                data: {
                    transactionId: transaction.id,
                    totalAmount: totalRefundAmount,
                    reason: validated.reason,
                    createdBy: user.id,
                    items: {
                        create: refundItemsData
                    }
                }
            })

            // 5. Update Transaction Status
            // Check if fully refunded
            const totalPurchasedQty = transaction.items.reduce((sum, i) => sum + i.quantity, 0)
            const totalRefundedQtyIncludingCurrent = transaction.refunds.reduce((sum, r) => {
                return sum + r.items.reduce((s, i) => s + i.quantity, 0)
            }, 0) + refundItemsData.reduce((sum, i) => sum + i.quantity, 0)

            let newStatus = transaction.status
            if (totalRefundedQtyIncludingCurrent >= totalPurchasedQty) {
                newStatus = 'REFUNDED'
            } else {
                newStatus = 'PARTIALLY_REFUNDED'
            }

            await tx.transaction.update({
                where: { id: transaction.id },
                data: { status: newStatus }
            })

            return refund
        })

        return NextResponse.json({ success: true, data: result })

    } catch (error: any) {
        console.error('Refund error:', error)
        return NextResponse.json(
            { error: error.message || 'Internal Server Error' },
            { status: error instanceof z.ZodError ? 400 : 500 }
        )
    }
}
