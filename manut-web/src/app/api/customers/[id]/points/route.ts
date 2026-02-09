import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/lib/db'

// GET /api/customers/:id/points - Get customer loyalty points balance
export async function GET(
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const { id } = await params
        const customerId = parseInt(id)

        const customer = await prisma.customer.findUnique({
            where: { id: customerId },
            include: {
                loyaltyPoints: true,
                _count: {
                    select: { transactions: true },
                },
            },
        })

        if (!customer) {
            return NextResponse.json(
                { error: 'Customer not found' },
                { status: 404 }
            )
        }

        // Calculate points earned from transactions
        const completedTransactions = await prisma.transaction.findMany({
            where: {
                customerId,
                status: 'COMPLETED',
            },
            select: {
                total: true,
                createdAt: true,
            },
        })

        // Points calculation: 1 point per 10,000 rupiah spent
        const pointsFromTransactions = Math.floor(
            completedTransactions.reduce((sum, t) => sum + parseFloat(t.total.toString()), 0) / 10000
        )

        return NextResponse.json({
            success: true,
            data: {
                customerId: customer.id,
                customerName: customer.name,
                currentPoints: customer.loyaltyPoints?.points || 0,
                earnedFromTransactions: pointsFromTransactions,
                totalTransactions: customer._count.transactions,
                pointsHistory: {
                    // In a real system, this would be a separate table
                    message: 'Points history feature coming soon',
                },
            },
        })
    } catch (error) {
        console.error('Get customer points error:', error)
        return NextResponse.json(
            { error: 'Failed to fetch loyalty points' },
            { status: 500 }
        )
    }
}
