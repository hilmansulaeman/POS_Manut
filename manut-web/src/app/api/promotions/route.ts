import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/lib/db'
import { getCurrentUser } from '@/lib/auth'

export const dynamic = 'force-dynamic'

// GET /api/promotions - List all promotions
export async function GET(request: NextRequest) {
    try {
        const currentUser = await getCurrentUser(request)

        if (!currentUser) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
        }

        const { searchParams } = new URL(request.url)
        const type = searchParams.get('type')
        const activeOnly = searchParams.get('activeOnly') === 'true'

        const where: any = {
            storeId: currentUser.storeId,
        }

        if (type) where.type = type
        if (activeOnly) {
            const now = new Date()
            where.isActive = true
            where.startDate = { lte: now }
            where.endDate = { gte: now }
        }

        const promotions = await prisma.promotion.findMany({
            where,
            include: {
                products: {
                    select: {
                        id: true,
                        name: true,
                        sku: true,
                    }
                }
            },
            orderBy: { createdAt: 'desc' },
        })

        return NextResponse.json({ success: true, data: promotions })
    } catch (error) {
        console.error('List promotions error:', error)
        return NextResponse.json({ error: 'Terjadi kesalahan server' }, { status: 500 })
    }
}

// POST /api/promotions - Create new promotion
export async function POST(request: NextRequest) {
    try {
        const currentUser = await getCurrentUser(request)

        if (!currentUser) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
        }

        if (!['SUPER_ADMIN', 'ADMIN', 'MANAGER'].includes(currentUser.role)) {
            return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
        }

        const body = await request.json()
        const {
            name,
            code,
            type,
            description,
            minPurchase,
            startDate,
            endDate,
            discountValue,
            discountType,
            maxDiscount,
            buyQuantity,
            getQuantity,
            productIds,
        } = body

        // Basic validation
        if (!name || !type || !startDate || !endDate || discountValue === undefined) {
            return NextResponse.json({ error: 'Data tidak lengkap' }, { status: 400 })
        }

        const promotion = await prisma.promotion.create({
            data: {
                name,
                code: code || null,
                type,
                description,
                minPurchase: minPurchase ? Number(minPurchase) : null,
                startDate: new Date(startDate),
                endDate: new Date(endDate),
                discountValue: Number(discountValue),
                discountType,
                maxDiscount: maxDiscount ? Number(maxDiscount) : null,
                buyQuantity: buyQuantity ? Number(buyQuantity) : null,
                getQuantity: getQuantity ? Number(getQuantity) : null,
                storeId: currentUser.storeId!,
                products: productIds?.length > 0 ? {
                    connect: productIds.map((id: number) => ({ id }))
                } : undefined
            },
            include: {
                products: true
            }
        })

        return NextResponse.json({ success: true, data: promotion }, { status: 201 })
    } catch (error: any) {
        if (error.code === 'P2002') {
            return NextResponse.json({ error: 'Kode promo sudah digunakan' }, { status: 400 })
        }
        console.error('Create promotion error:', error)
        return NextResponse.json({ error: 'Terjadi kesalahan server' }, { status: 500 })
    }
}
