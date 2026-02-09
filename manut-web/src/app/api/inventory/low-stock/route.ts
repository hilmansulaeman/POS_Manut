import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/lib/db'
import { getCurrentUser } from '@/lib/auth'

// GET /api/inventory/low-stock - Get products with low stock alerts
export async function GET(request: NextRequest) {
    try {
        const user = await getCurrentUser(request)
        if (!user) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
        }

        const searchParams = request.nextUrl.searchParams
        const storeId = searchParams.get('storeId')
            ? parseInt(searchParams.get('storeId')!)
            : user.storeId

        // Get inventory where quantity <= minStock
        const lowStockItems = await prisma.inventory.findMany({
            where: {
                storeId,
                quantity: {
                    lte: prisma.inventory.fields.minStock,
                },
            },
            include: {
                product: {
                    select: {
                        id: true,
                        sku: true,
                        name: true,
                        description: true,
                        price: true,
                        category: {
                            select: {
                                name: true,
                            },
                        },
                    },
                },
                store: {
                    select: {
                        name: true,
                    },
                },
            },
            orderBy: {
                quantity: 'asc', // Show lowest first
            },
        })

        // Calculate alert levels
        const itemsWithAlerts = lowStockItems.map((item) => {
            const stockPercentage = (item.quantity / item.minStock) * 100
            let alertLevel: 'critical' | 'warning' | 'low'

            if (item.quantity === 0) {
                alertLevel = 'critical'
            } else if (stockPercentage <= 50) {
                alertLevel = 'critical'
            } else if (stockPercentage <= 75) {
                alertLevel = 'warning'
            } else {
                alertLevel = 'low'
            }

            return {
                ...item,
                alertLevel,
                stockPercentage: Math.round(stockPercentage),
                needsReorder: item.quantity <= item.minStock * 0.5,
            }
        })

        // Summary stats
        const summary = {
            total: lowStockItems.length,
            critical: itemsWithAlerts.filter((i) => i.alertLevel === 'critical').length,
            warning: itemsWithAlerts.filter((i) => i.alertLevel === 'warning').length,
            low: itemsWithAlerts.filter((i) => i.alertLevel === 'low').length,
            outOfStock: itemsWithAlerts.filter((i) => i.quantity === 0).length,
        }

        return NextResponse.json({
            success: true,
            data: itemsWithAlerts,
            summary,
        })
    } catch (error) {
        console.error('Get low stock error:', error)
        return NextResponse.json(
            { error: 'Failed to fetch low stock items' },
            { status: 500 }
        )
    }
}
