import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/lib/db'
import { getCurrentUser } from '@/lib/auth'

// GET /api/transactions/:id - Get transaction detail (for receipt)
export async function GET(
    request: NextRequest,
    props: { params: Promise<{ id: string }> }
) {
    const params = await props.params
    try {
        const transactionId = parseInt(params.id)

        const transaction = await prisma.transaction.findUnique({
            where: { id: transactionId },
            include: {
                items: {
                    include: {
                        product: {
                            select: {
                                id: true,
                                sku: true,
                                name: true,
                                description: true,
                            },
                        },
                    },
                },
                payment: true,
                customer: {
                    select: {
                        id: true,
                        name: true,
                        phone: true,
                        email: true,
                    },
                },
                cashier: {
                    select: {
                        id: true,
                        name: true,
                        email: true,
                    },
                },
                store: {
                    select: {
                        id: true,
                        name: true,
                        address: true,
                        phone: true,
                    },
                },
            },
        })

        if (!transaction) {
            return NextResponse.json(
                { error: 'Transaction not found' },
                { status: 404 }
            )
        }

        return NextResponse.json({
            success: true,
            data: transaction,
        })
    } catch (error) {
        console.error('Get transaction error:', error)
        return NextResponse.json(
            { error: 'Failed to fetch transaction' },
            { status: 500 }
        )
    }
}
// PATCH /api/transactions/:id - Update transaction status
export async function PATCH(
    request: NextRequest,
    props: { params: Promise<{ id: string }> }
) {
    const params = await props.params
    try {
        const transactionId = parseInt(params.id)

        if (isNaN(transactionId)) {
            return NextResponse.json({ error: 'Invalid transaction ID' }, { status: 400 })
        }

        const user = await getCurrentUser(request)

        if (!user) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
        }

        const body = await request.json()
        const { status, paymentStatus } = body

        // Check if transaction exists
        const transaction = await prisma.transaction.findUnique({
            where: { id: transactionId },
            include: { payment: true }
        })

        if (!transaction) {
            return NextResponse.json({ error: 'Transaction not found' }, { status: 404 })
        }

        // Update Transaction
        await prisma.transaction.update({
            where: { id: transactionId },
            data: {
                status: status,
                updatedAt: new Date()
            }
        })

        // Update Payment if exists
        if (paymentStatus && transaction.payment) {
            await prisma.payment.update({
                where: { id: transaction.payment.id },
                data: {
                    status: paymentStatus
                }
            })
        }

        return NextResponse.json({ success: true })

    } catch (error) {
        console.error('Update transaction error:', error)
        return NextResponse.json(
            { error: 'Failed to update transaction' },
            { status: 500 }
        )
    }
}
