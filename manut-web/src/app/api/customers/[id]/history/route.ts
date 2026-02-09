import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/lib/db'

// GET /api/customers/:id/history - Get customer purchase history
export async function GET(
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const { id } = await params
        const customerId = parseInt(id)

        // Get pagination params
        const searchParams = request.nextUrl.searchParams
        const page = parseInt(searchParams.get('page') || '1')
        const limit = parseInt(searchParams.get('limit') || '10')
        const skip = (page - 1) * limit

        // Get customer with transaction history
        const customer = await prisma.customer.findUnique({
            where: { id: customerId },
            select: {
                id: true,
                name: true,
                phone: true,
                email: true,
            },
        })

        if (!customer) {
            return NextResponse.json(
                { error: 'Customer not found' },
                { status: 404 }
            )
        }

        // Get transactions
        const [transactions, total] = await Promise.all([
            prisma.transaction.findMany({
                where: { customerId },
                include: {
                    items: {
                        include: {
                            product: {
                                select: {
                                    name: true,
                                    sku: true,
                                },
                            },
                        },
                    },
                    payment: {
                        select: {
                            method: true,
                            status: true,
                        },
                    },
                    store: {
                        select: {
                            name: true,
                        },
                    },
                },
                orderBy: {
                    createdAt: 'desc',
                },
                skip,
                take: limit,
            }),
            prisma.transaction.count({
                where: { customerId },
            }),
        ])

        // Calculate total spent
        const totalSpent = await prisma.transaction.aggregate({
            where: {
                customerId,
                status: 'COMPLETED',
            },
            _sum: {
                total: true,
            },
        })

        return NextResponse.json({
            success: true,
            data: {
                customer,
                transactions,
                stats: {
                    totalTransactions: total,
                    totalSpent: totalSpent._sum.total || 0,
                },
                pagination: {
                    page,
                    limit,
                    total,
                    totalPages: Math.ceil(total / limit),
                },
            },
        })
    } catch (error) {
        console.error('Get customer history error:', error)
        return NextResponse.json(
            { error: 'Failed to fetch customer history' },
            { status: 500 }
        )
    }
}
