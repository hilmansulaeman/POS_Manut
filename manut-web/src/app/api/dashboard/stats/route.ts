import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/lib/db'
import { getCurrentUser } from '@/lib/auth'

export const dynamic = 'force-dynamic'
export const revalidate = 0

export async function GET(request: NextRequest) {
    try {
        const currentUser = await getCurrentUser(request)
        if (!currentUser) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
        }

        // --- Date Ranges ---
        const today = new Date()
        today.setHours(0, 0, 0, 0)

        const last7Days = new Date(today)
        last7Days.setDate(last7Days.getDate() - 6) // Include today + 6 previous days

        // --- Parallel Queries ---
        const [
            totalProducts,
            totalCustomers,
            totalTransactions,
            transactionsToday,
            revenueResult,
            recentTransactions,
            lowStockItems,
            last7DaysTransactions,
            todayFinancials,
            todayExpensesAgg,
            topProductsRaw
        ] = await Promise.all([
            // 1. Summary Counts
            prisma.product.count({ where: { isActive: true } }),
            prisma.customer.count(),
            prisma.transaction.count(),
            prisma.transaction.count({
                where: { createdAt: { gte: today } }
            }),
            prisma.transaction.aggregate({
                _sum: { total: true },
                where: { status: 'COMPLETED' }
            }),

            // 2. Recent Transactions (Top 5)
            prisma.transaction.findMany({
                take: 5,
                orderBy: { createdAt: 'desc' },
                include: {
                    customer: { select: { name: true } },
                    cashier: { select: { name: true } },
                    payment: { select: { method: true, status: true } }
                }
            }),

            // 3. Low Stock Items (Top 5 lowest stock <= 10)
            prisma.inventory.findMany({
                where: { quantity: { lte: 10 } },
                take: 5,
                orderBy: { quantity: 'asc' },
                include: {
                    product: { select: { name: true, sku: true, imageUrl: true } },
                    store: { select: { name: true } }
                }
            }),

            // 4. Chart Data Source (Last 7 Days)
            prisma.transaction.findMany({
                where: {
                    createdAt: { gte: last7Days },
                    status: 'COMPLETED'
                },
                include: {
                    items: true,
                    payment: { select: { method: true } }
                }
            }),

            // 5. Today's Financials (For Net Profit Widget)
            prisma.transaction.findMany({
                where: {
                    createdAt: { gte: today },
                    status: 'COMPLETED'
                },
                include: { items: true }
            }),

            // 6. Today's Expenses
            prisma.expense.aggregate({
                where: {
                    date: { gte: today },
                    storeId: currentUser.storeId ?? undefined
                },
                _sum: { amount: true }
            }),

            // 7. Top Selling Products (Overall)
            prisma.transactionItem.groupBy({
                by: ['productId'],
                _sum: {
                    quantity: true,
                },
                orderBy: {
                    _sum: {
                        quantity: 'desc',
                    },
                },
                take: 5,
            })
        ])

        const totalRevenue = Number(revenueResult._sum.total || 0)

        // Calculate Today's Net Profit
        let todayRevenue = 0
        let todayCOGS = 0
        todayFinancials.forEach((t: any) => {
            todayRevenue += Number(t.total)
            t.items.forEach((i: any) => todayCOGS += (Number(i.costPrice) * i.quantity))
        })
        const todayExpenseTotal = Number(todayExpensesAgg._sum.amount || 0)
        const todayNetProfit = todayRevenue - todayCOGS - todayExpenseTotal

        // --- Process Sales & Profit Trend Chart Data ---
        const trendMap = new Map<string, { revenue: number, profit: number }>()
        for (let i = 0; i < 7; i++) {
            const d = new Date(last7Days)
            d.setDate(d.getDate() + i)
            const dateStr = d.toISOString().split('T')[0]
            trendMap.set(dateStr, { revenue: 0, profit: 0 })
        }

        // --- Process Payment Method Breakdown ---
        const paymentMap = new Map<string, number>()

        last7DaysTransactions.forEach((txn: any) => {
            const dateStr = txn.createdAt.toISOString().split('T')[0]
            const txnRevenue = Number(txn.total)
            let txnCOGS = 0
            txn.items.forEach((item: any) => {
                txnCOGS += (Number(item.costPrice) * item.quantity)
            })
            const txnProfit = txnRevenue - txnCOGS

            if (trendMap.has(dateStr)) {
                const current = trendMap.get(dateStr)!
                trendMap.set(dateStr, {
                    revenue: current.revenue + txnRevenue,
                    profit: current.profit + txnProfit
                })
            }

            const method = txn.payment?.method || 'CASH'
            paymentMap.set(method, (paymentMap.get(method) || 0) + txnRevenue)
        })

        const salesChart = Array.from(trendMap.entries()).map(([date, data]) => ({
            date: new Date(date).toLocaleDateString('id-ID', { day: 'numeric', month: 'short' }),
            revenue: data.revenue,
            profit: data.profit
        }))

        const paymentChart = Array.from(paymentMap.entries()).map(([name, value]) => ({
            name,
            value
        }))

        // --- Process Top Selling Products ---
        const topSellingProducts = await Promise.all(
            topProductsRaw.map(async (item: { productId: number, _sum: { quantity: number | null } }) => {
                const product = await prisma.product.findUnique({
                    where: { id: item.productId },
                    select: { name: true, sku: true, imageUrl: true }
                })
                return {
                    name: product?.name || 'Unknown',
                    sku: product?.sku || '',
                    imageUrl: product?.imageUrl,
                    quantity: item._sum.quantity || 0
                }
            })
        )

        return NextResponse.json({
            success: true,
            data: {
                summary: {
                    totalProducts,
                    totalCustomers,
                    totalTransactions,
                    totalRevenue,
                    transactionsToday,
                    revenueChange: 12.5,
                    netProfitToday: todayNetProfit
                },
                recentTransactions,
                lowStockItems,
                salesChart,
                paymentChart,
                topSellingProducts
            }
        })
    } catch (error) {
        console.error('Dashboard stats error:', error)
        return NextResponse.json(
            { error: 'Internal Server Error' },
            { status: 500 }
        )
    }
}
