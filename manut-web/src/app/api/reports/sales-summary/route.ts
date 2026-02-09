import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/lib/db'
import { getCurrentUser } from '@/lib/auth'

export async function GET(request: NextRequest) {
    try {
        const user = await getCurrentUser(request)
        if (!user || !user.storeId) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
        }

        const { searchParams } = new URL(request.url)
        const startDateParam = searchParams.get('startDate')
        const endDateParam = searchParams.get('endDate')

        // Default to today if not provided
        const startDate = startDateParam ? new Date(startDateParam) : new Date(new Date().setHours(0, 0, 0, 0))
        const endDate = endDateParam ? new Date(endDateParam) : new Date(new Date().setHours(23, 59, 59, 999))

        const transactions = await prisma.transaction.findMany({
            where: {
                storeId: user.storeId,
                status: 'COMPLETED',
                createdAt: {
                    gte: startDate,
                    lte: endDate
                }
            },
            select: {
                total: true
            }
        })

        const totalTransactions = transactions.length
        const totalSales = transactions.reduce((sum, t) => sum + Number(t.total), 0)
        const averageTransaction = totalTransactions > 0 ? totalSales / totalTransactions : 0

        return NextResponse.json({
            success: true,
            data: {
                summary: {
                    totalSales,
                    totalTransactions,
                    averageTransaction
                }
            }
        })
    } catch (error) {
        console.error('Sales summary error:', error)
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
    }
}
