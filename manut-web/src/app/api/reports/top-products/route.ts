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
        const limitParam = searchParams.get('limit') || '5'
        const limit = parseInt(limitParam)

        const startDate = startDateParam ? new Date(startDateParam) : new Date(new Date().setHours(0, 0, 0, 0))
        const endDate = endDateParam ? new Date(endDateParam) : new Date(new Date().setHours(23, 59, 59, 999))

        // Aggregate sales by product
        const topProducts = await prisma.transactionItem.groupBy({
            by: ['productId'],
            where: {
                transaction: {
                    storeId: user.storeId,
                    status: 'COMPLETED',
                    createdAt: {
                        gte: startDate,
                        lte: endDate
                    }
                }
            },
            _sum: {
                quantity: true,
                subtotal: true
            },
            orderBy: {
                _sum: {
                    quantity: 'desc'
                }
            },
            take: limit
        })

        // Fetch product details for the IDs
        const productDetails = await prisma.product.findMany({
            where: {
                id: {
                    in: topProducts.map(p => p.productId)
                }
            },
            include: {
                category: true
            }
        })

        // Combine data
        const result = topProducts.map(item => {
            const product = productDetails.find(p => p.id === item.productId)
            return {
                product: {
                    name: product?.name || 'Unknown Product',
                    category: product?.category.name || 'Uncategorized'
                },
                stats: {
                    totalQuantitySold: item._sum.quantity || 0,
                    totalRevenue: Number(item._sum.subtotal || 0)
                }
            }
        })

        return NextResponse.json({
            success: true,
            data: result
        })

    } catch (error) {
        console.error('Top products report error:', error)
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
    }
}
