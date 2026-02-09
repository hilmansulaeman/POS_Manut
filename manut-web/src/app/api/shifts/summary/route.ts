import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/lib/db'
import { getCurrentUser } from '@/lib/auth'

// GET /api/shifts/summary - Get current shift summary
export async function GET(request: NextRequest) {
    try {
        const user = await getCurrentUser(request)
        if (!user) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
        }

        // Find open shift
        const latestOpen = await prisma.auditLog.findFirst({
            where: {
                userId: user.id,
                action: 'SHIFT_OPEN',
            },
            orderBy: {
                createdAt: 'desc',
            },
        })

        const latestClose = await prisma.auditLog.findFirst({
            where: {
                userId: user.id,
                action: 'SHIFT_CLOSE',
            },
            orderBy: {
                createdAt: 'desc',
            },
        })

        if (!latestOpen || (latestClose && latestClose.createdAt > latestOpen.createdAt)) {
            return NextResponse.json(
                { error: 'No active shift' },
                { status: 404 }
            )
        }

        // Get transactions for this shift
        const transactions = await prisma.transaction.findMany({
            where: {
                cashierId: user.id,
                createdAt: {
                    gte: latestOpen.createdAt,
                },
            },
            include: {
                payment: true,
            },
        })

        // Calculate summary
        const completed = transactions.filter((t) => t.status === 'COMPLETED')
        const cancelled = transactions.filter((t) => t.status === 'CANCELLED')

        const totalSales = completed.reduce((sum, t) => sum + parseFloat(t.total.toString()), 0)
        const totalDiscount = completed.reduce((sum, t) => sum + parseFloat(t.discount.toString()), 0)
        const totalTax = completed.reduce((sum, t) => sum + parseFloat(t.tax.toString()), 0)

        // Group by payment method
        const byPaymentMethod = completed.reduce((acc: any, t) => {
            const method = t.payment?.method || 'UNKNOWN'
            if (!acc[method]) {
                acc[method] = { count: 0, total: 0 }
            }
            acc[method].count++
            acc[method].total += parseFloat(t.total.toString())
            return acc
        }, {})

        const initialCash = (latestOpen.changes as any)?.initialCash || 0

        return NextResponse.json({
            success: true,
            data: {
                shiftId: latestOpen.id,
                openedAt: latestOpen.createdAt,
                duration: Date.now() - new Date(latestOpen.createdAt).getTime(),
                initialCash,
                summary: {
                    totalTransactions: transactions.length,
                    completedTransactions: completed.length,
                    cancelledTransactions: cancelled.length,
                    totalSales,
                    totalDiscount,
                    totalTax,
                    averageTransaction: completed.length > 0 ? totalSales / completed.length : 0,
                },
                byPaymentMethod,
                cashier: {
                    id: user.id,
                    name: user.name,
                    role: user.role,
                },
            },
        })
    } catch (error) {
        console.error('Get shift summary error:', error)
        return NextResponse.json(
            { error: 'Failed to get shift summary' },
            { status: 500 }
        )
    }
}
