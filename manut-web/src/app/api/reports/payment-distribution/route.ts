import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/lib/db'
import { getCurrentUser } from '@/lib/auth'

// GET /api/reports/payment-distribution - Payment method distribution report
export async function GET(request: NextRequest) {
    try {
        const user = await getCurrentUser(request)
        if (!user || !['SUPER_ADMIN', 'ADMIN', 'MANAGER'].includes(user.role)) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 403 })
        }

        const searchParams = request.nextUrl.searchParams
        const startDate = searchParams.get('startDate')
        const endDate = searchParams.get('endDate')

        // Build date filter
        let dateFilter: any = {
            status: 'COMPLETED',
        }

        if (startDate && endDate) {
            dateFilter.createdAt = {
                gte: new Date(startDate),
                lte: new Date(endDate),
            }
        }

        // Get all completed transactions with payment info
        const transactions = await prisma.transaction.findMany({
            where: dateFilter,
            include: {
                payment: true,
            },
        })

        // Group by payment method
        const distribution: any = {}
        let totalAmount = 0

        transactions.forEach((t) => {
            const method = t.payment?.method || 'UNKNOWN'
            const amount = parseFloat(t.total.toString())

            if (!distribution[method]) {
                distribution[method] = {
                    method,
                    count: 0,
                    totalAmount: 0,
                    percentage: 0,
                }
            }

            distribution[method].count++
            distribution[method].totalAmount += amount
            totalAmount += amount
        })

        // Calculate percentages
        Object.values(distribution).forEach((item: any) => {
            item.percentage = totalAmount > 0 ? (item.totalAmount / totalAmount) * 100 : 0
        })

        // Sort by count
        const sortedDistribution = Object.values(distribution).sort(
            (a: any, b: any) => b.count - a.count
        )

        return NextResponse.json({
            success: true,
            data: {
                distribution: sortedDistribution,
                summary: {
                    totalTransactions: transactions.length,
                    totalAmount,
                },
            },
        })
    } catch (error) {
        console.error('Get payment distribution error:', error)
        return NextResponse.json(
            { error: 'Failed to fetch payment distribution' },
            { status: 500 }
        )
    }
}
