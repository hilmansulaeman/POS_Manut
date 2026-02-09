import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/lib/db'
import { getCurrentUser } from '@/lib/auth'

export const dynamic = 'force-dynamic'

export async function GET(request: NextRequest) {
    try {
        const user = await getCurrentUser(request)
        if (!user || !user.storeId) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
        }

        const { searchParams } = new URL(request.url)
        const startDateParam = searchParams.get('startDate')
        const endDateParam = searchParams.get('endDate')

        // Default: 30 days ago to now
        const end = endDateParam ? new Date(endDateParam) : new Date()
        end.setHours(23, 59, 59, 999)

        const start = startDateParam ? new Date(startDateParam) : new Date()
        if (!startDateParam) start.setDate(start.getDate() - 29)
        start.setHours(0, 0, 0, 0)

        // Parallel Queries for Report
        const [transactions, expenses] = await Promise.all([
            prisma.transaction.findMany({
                where: {
                    storeId: user.storeId,
                    status: 'COMPLETED',
                    createdAt: {
                        gte: start,
                        lte: end
                    }
                },
                include: {
                    items: true
                }
            }),
            prisma.expense.findMany({
                where: {
                    storeId: user.storeId,
                    date: {
                        gte: start,
                        lte: end
                    }
                }
            })
        ])

        // Calculations
        let grossSales = 0
        let totalPromoDiscount = 0
        let totalPointsDiscount = 0
        let totalCogs = 0

        transactions.forEach((txn: any) => {
            // total in DB is net revenue after discounts
            const txnTotal = Number(txn.total)
            const promoDisc = Number(txn.promoDiscount || 0)
            const ptsDisc = Number(txn.pointsValue || 0)

            grossSales += (txnTotal + promoDisc + ptsDisc)
            totalPromoDiscount += promoDisc
            totalPointsDiscount += ptsDisc

            txn.items.forEach((item: any) => {
                totalCogs += (Number(item.costPrice || 0) * item.quantity)
            })
        })

        const totalDiscounts = totalPromoDiscount + totalPointsDiscount
        const netSales = grossSales - totalDiscounts
        const grossProfit = netSales - totalCogs

        const totalExpenses = expenses.reduce((sum: number, exp: any) => sum + Number(exp.amount), 0)
        const netProfit = grossProfit - totalExpenses

        // Margin Calculations
        const grossMargin = netSales > 0 ? (grossProfit / netSales) * 100 : 0
        const netMargin = netSales > 0 ? (netProfit / netSales) * 100 : 0

        return NextResponse.json({
            success: true,
            data: {
                period: { start, end },
                metrics: {
                    grossSales,
                    totalPromoDiscount,
                    totalPointsDiscount,
                    totalDiscounts,
                    netSales,
                    cogs: totalCogs,
                    grossProfit,
                    totalExpenses,
                    netProfit,
                    grossMargin,
                    netMargin
                },
                transactionsCount: transactions.length,
                expensesCount: expenses.length
            }
        })

    } catch (error) {
        console.error('Financial report error:', error)
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
    }
}
