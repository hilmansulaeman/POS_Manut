import { NextRequest, NextResponse } from 'next/server'
import { PrismaClient } from '@prisma/client'
import { getCurrentUser } from '@/lib/auth'
import { z } from 'zod'

const prisma = new PrismaClient()

// Validation schema
const createRefundSchema = z.object({
    transactionId: z.number().int(),
    items: z.array(z.object({
        productId: z.number().int(),
        quantity: z.number().int().positive(),
        amount: z.number().positive()
    })).min(1),
    reason: z.string().optional(),
    totalAmount: z.number().positive()
})

// GET /api/refunds - List all refunds
export async function GET(request: NextRequest) {
    try {
        const currentUser = await getCurrentUser(request)
        if (!currentUser) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
        }

        const { searchParams } = new URL(request.url)
        const page = parseInt(searchParams.get('page') || '1')
        const limit = parseInt(searchParams.get('limit') || '10')
        const skip = (page - 1) * limit

        // Filter by store for non-super admin
        const where: any = {}
        if (currentUser.role !== 'SUPER_ADMIN' && currentUser.storeId) {
            where.transaction = {
                storeId: currentUser.storeId
            }
        }

        const [refunds, total] = await Promise.all([
            prisma.refund.findMany({
                where,
                include: {
                    transaction: {
                        select: {
                            transactionNo: true,
                            customer: { select: { name: true } }
                        }
                    },
                    createdByUser: {
                        select: { name: true }
                    },
                    items: {
                        include: {
                            product: { select: { name: true } }
                        }
                    }
                },
                orderBy: { createdAt: 'desc' },
                skip,
                take: limit
            }),
            prisma.refund.count({ where })
        ])

        return NextResponse.json({
            success: true,
            data: refunds,
            pagination: {
                page,
                limit,
                total,
                totalPages: Math.ceil(total / limit)
            }
        })
    } catch (error) {
        console.error('Get refunds error:', error)
        return NextResponse.json(
            { error: 'Failed to fetch refunds' },
            { status: 500 }
        )
    }
}

// POST /api/refunds - Create refund
export async function POST(request: NextRequest) {
    try {
        const currentUser = await getCurrentUser(request)
        if (!currentUser) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
        }

        // Check permissions
        if (!['SUPER_ADMIN', 'ADMIN', 'MANAGER'].includes(currentUser.role)) {
            return NextResponse.json(
                { error: 'Forbidden - Admin access required' },
                { status: 403 }
            )
        }

        const body = await request.json()
        const validatedData = createRefundSchema.parse(body)

        // Verify transaction exists and belongs to user's store
        const transaction = await prisma.transaction.findUnique({
            where: { id: validatedData.transactionId },
            include: { items: true }
        })

        if (!transaction) {
            return NextResponse.json(
                { error: 'Transaction not found' },
                { status: 404 }
            )
        }

        if (currentUser.role !== 'SUPER_ADMIN' && transaction.storeId !== currentUser.storeId) {
            return NextResponse.json(
                { error: 'Unauthorized transaction access' },
                { status: 403 }
            )
        }

        // Create refund with items in transaction
        const refund = await prisma.$transaction(async (tx) => {
            // Create refund
            const newRefund = await tx.refund.create({
                data: {
                    transactionId: validatedData.transactionId,
                    totalAmount: validatedData.totalAmount,
                    reason: validatedData.reason || 'Customer request',
                    createdBy: currentUser.id,
                    items: {
                        create: validatedData.items.map(item => ({
                            productId: item.productId,
                            quantity: item.quantity,
                            amount: item.amount
                        }))
                    }
                },
                include: {
                    items: {
                        include: {
                            product: true
                        }
                    }
                }
            })

            // Return stock for refunded items
            for (const item of validatedData.items) {
                // Update inventory
                const inventory = await tx.inventory.updateMany({
                    where: {
                        productId: item.productId,
                        storeId: transaction.storeId
                    },
                    data: {
                        quantity: {
                            increment: item.quantity
                        }
                    }
                })

                // Get updated inventory for stock movement log
                const updatedInventory = await tx.inventory.findFirst({
                    where: {
                        productId: item.productId,
                        storeId: transaction.storeId
                    }
                })

                // Log stock movement
                if (updatedInventory) {
                    await tx.stockMovement.create({
                        data: {
                            storeId: transaction.storeId,
                            productId: item.productId,
                            type: 'REFUND',
                            quantity: item.quantity, // Positive (returning to stock)
                            balanceAfter: updatedInventory.quantity,
                            reference: `REFUND-${newRefund.id}`,
                            notes: `Refund from ${transaction.transactionNo}`,
                            createdBy: currentUser.id
                        }
                    })
                }
            }

            return newRefund
        })

        return NextResponse.json({
            success: true,
            data: refund,
            message: 'Refund processed successfully'
        }, { status: 201 })

    } catch (error) {
        if (error instanceof z.ZodError) {
            return NextResponse.json(
                {
                    error: 'Invalid input',
                    details: error.issues.map(i => `${i.path.join('.')}: ${i.message}`)
                },
                { status: 400 }
            )
        }

        console.error('Create refund error:', error)
        return NextResponse.json(
            {
                error: 'Failed to process refund',
                details: error instanceof Error ? error.message : String(error)
            },
            { status: 500 }
        )
    }
}
