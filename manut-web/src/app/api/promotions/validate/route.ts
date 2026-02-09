import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/lib/db'
import { getCurrentUser } from '@/lib/auth'

export const dynamic = 'force-dynamic'

export async function POST(request: NextRequest) {
    try {
        const user = await getCurrentUser(request)
        if (!user || !user.storeId) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
        }

        const body = await request.json()
        const { code, subtotal } = body

        if (!code) {
            return NextResponse.json({ error: 'Kode promo diperlukan' }, { status: 400 })
        }

        const now = new Date()

        // Validate Promotion Voucher
        const promotion = await (prisma as any).promotion.findFirst({
            where: {
                storeId: user.storeId,
                code: {
                    equals: code,
                    mode: 'insensitive'
                },
                isActive: true,
                startDate: { lte: now },
                endDate: { gte: now }
            },
            include: {
                products: {
                    select: { id: true, name: true }
                }
            }
        })

        if (!promotion) {
            return NextResponse.json({ error: 'Kode promo tidak valid atau sudah kedaluwarsa' }, { status: 404 })
        }

        // Min Purchase Check
        if (promotion.minPurchase && Number(subtotal) < Number(promotion.minPurchase)) {
            return NextResponse.json({
                error: `Minimal belanja untuk promo ini adalah Rp ${Number(promotion.minPurchase).toLocaleString('id-ID')}`
            }, { status: 400 })
        }

        return NextResponse.json({
            success: true,
            data: promotion
        })

    } catch (error) {
        console.error('Validate promotion error:', error)
        return NextResponse.json({ error: 'Terjadi kesalahan server' }, { status: 500 })
    }
}
