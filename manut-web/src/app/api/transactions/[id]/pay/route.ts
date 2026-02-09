import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/lib/db'
import { getCurrentUser } from '@/lib/auth'

// POST /api/transactions/:id/pay - Process dummy payment
export async function POST(
    request: NextRequest,
    { params }: { params: { id: string } }
) {
    try {
        const user = await getCurrentUser(request)
        if (!user) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
        }

        const transactionId = parseInt(params.id)

        // Get transaction
        const transaction = await prisma.transaction.findUnique({
            where: { id: transactionId },
            include: {
                payment: true,
                items: true,
            },
        })

        if (!transaction) {
            return NextResponse.json(
                { error: 'Transaction not found' },
                { status: 404 }
            )
        }

        if (transaction.status === 'COMPLETED') {
            return NextResponse.json(
                { error: 'Transaction already paid' },
                { status: 400 }
            )
        }

        if (transaction.status === 'CANCELLED') {
            return NextResponse.json(
                { error: 'Cannot pay cancelled transaction' },
                { status: 400 }
            )
        }

        // Update payment status and transaction status
        const [updatedPayment, updatedTransaction] = await prisma.$transaction([
            prisma.payment.update({
                where: { transactionId },
                data: { status: 'PAID' },
            }),
            prisma.transaction.update({
                where: { id: transactionId },
                data: { status: 'COMPLETED' },
                include: {
                    payment: true,
                    items: {
                        include: {
                            product: true,
                        },
                    },
                },
            }),
        ])

        // If payment was pending, deduct inventory now
        if (transaction.status === 'PENDING') {
            for (const item of transaction.items) {
                await prisma.inventory.updateMany({
                    where: {
                        productId: item.productId,
                        storeId: transaction.storeId,
                    },
                    data: {
                        quantity: {
                            decrement: item.quantity,
                        },
                    },
                })
            }
        }

        return NextResponse.json({
            success: true,
            data: updatedTransaction,
            message: 'Payment processed successfully',
        })
    } catch (error) {
        console.error('Process payment error:', error)
        return NextResponse.json(
            { error: 'Failed to process payment' },
            { status: 500 }
        )
    }
}
