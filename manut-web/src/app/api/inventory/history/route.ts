import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/lib/db'
import { getCurrentUser } from '@/lib/auth'
import { parsePaginationParams, createPaginatedResponse } from '@/lib/api-helpers'

export const dynamic = 'force-dynamic'

export async function GET(request: NextRequest) {
    try {
        const user = await getCurrentUser(request)
        if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

        const { searchParams } = new URL(request.url)
        const { skip, take, page, limit } = parsePaginationParams(searchParams)

        const productId = searchParams.get('productId')
        const type = searchParams.get('type')
        const startDate = searchParams.get('startDate')
        const endDate = searchParams.get('endDate')

        const where: any = {
            storeId: user.storeId
        }

        if (productId) {
            where.productId = Number(productId)
        }

        if (type) {
            where.type = type
        }

        if (startDate) {
            where.createdAt = {
                ...where.createdAt,
                gte: new Date(startDate)
            }
        }

        if (endDate) {
            const end = new Date(endDate)
            end.setHours(23, 59, 59, 999)
            where.createdAt = {
                ...where.createdAt,
                lte: end
            }
        }

        const [movements, total] = await Promise.all([
            prisma.stockMovement.findMany({
                where,
                include: {
                    product: {
                        select: {
                            id: true,
                            name: true,
                            sku: true
                        }
                    },
                    createdByUser: {
                        select: {
                            id: true,
                            name: true
                        }
                    }
                },
                orderBy: { createdAt: 'desc' },
                skip,
                take
            }),
            prisma.stockMovement.count({ where })
        ])

        return NextResponse.json({
            success: true,
            ...createPaginatedResponse(movements, total, page, limit)
        })

    } catch (error) {
        console.error('Stock History error:', error)
        return NextResponse.json({ error: 'Gagal memuat riwayat stok' }, { status: 500 })
    }
}
