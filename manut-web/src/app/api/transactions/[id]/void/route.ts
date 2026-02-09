import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/lib/db'
import { getCurrentUser } from '@/lib/auth'

// POST /api/transactions/:id/void - Cancel transaction and restore inventory
export async function POST(
    request: NextRequest,
    { params }: { params: { id: string } }
) {
    try {
        const user = await getCurrentUser(request)
        if (!user || !['SUPER_ADMIN', 'ADMIN', 'MANAGER'].includes(user.role)) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 403 })
        }

        const transactionId = parseInt(params.id)
        const body = await request.json()
        const reason = body.reason || 'Cancelled by staff'

        // Get transaction with items
        const transaction = await prisma.transaction.findUnique({
            where: { id: transactionId },
            include: {
                items: true,
            },
        })

        if (!transaction) {
            return NextResponse.json(
                { error: 'Transaction not found' },
                { status: 404 }
            )
        }

        if (transaction.status === 'CANCELLED') {
            return NextResponse.json(
                { error: 'Transaction already cancelled' },
                { status: 400 }
            )
        }

        if (transaction.status === 'REFUNDED') {
            return NextResponse.json(
                { error: 'Transaction already refunded' },
                { status: 400 }
            )
        }

        // Restore inventory if transaction was completed
        if (transaction.status === 'COMPLETED') {
            for (const item of transaction.items) {
                await prisma.inventory.updateMany({
                    where: {
                        productId: item.productId,
                        storeId: transaction.storeId,
                    },
                    data: {
                        quantity: {
                            increment: item.quantity, // Restore stock
                        },
                    },
                })
            }
        }

        // Update transaction and payment status
        const updatedTransaction = await prisma.transaction.update({
            where: { id: transactionId },
            data: {
                status: 'CANCELLED',
                payment: {
                    update: {
                        status: 'CANCELLED',
                        metadata: {
                            ...(transaction.payment as any)?.metadata,
                            cancelledAt: new Date().toISOString(),
                            cancelledBy: user.id,
                            reason,
                        },
                    },
                },
            },
            include: {
                items: {
                    include: {
                        product: true,
                    },
                },
                payment: true,
            },
        })

        return NextResponse.json({
            success: true,
            data: updatedTransaction,
            message: 'Transaction cancelled and inventory restored',
        })
    } catch (error) {
        console.error('Void transaction error:', error)
        return NextResponse.json(
            { error: 'Failed to cancel transaction' },
            { status: 500 }
        )
    }
}
