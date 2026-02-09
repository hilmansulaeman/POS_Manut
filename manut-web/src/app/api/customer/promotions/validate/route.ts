import { NextRequest, NextResponse } from 'next/server'
import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

export const dynamic = 'force-dynamic'

export async function POST(request: NextRequest) {
    try {
        const body = await request.json()
        const { code, subtotal, storeId } = body

        if (!code) {
            return NextResponse.json({ error: 'Kode promo diperlukan' }, { status: 400 })
        }

        const targetStoreId = storeId ? parseInt(storeId) : 1
        const now = new Date()

        // Validate Promotion Voucher
        const promotion = await prisma.promotion.findFirst({
            where: {
                storeId: targetStoreId,
                code: {
                    equals: code,
                    mode: 'insensitive' // Case insensitive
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

        // Calculate Discount (Preview)
        let discountAmount = 0
        if (promotion.discountType === 'PERCENTAGE') {
            discountAmount = (Number(subtotal) * Number(promotion.discountValue)) / 100
            if (promotion.maxDiscount && discountAmount > Number(promotion.maxDiscount)) {
                discountAmount = Number(promotion.maxDiscount)
            }
        } else {
            discountAmount = Number(promotion.discountValue)
        }

        // Ensure discount doesn't exceed subtotal
        if (discountAmount > Number(subtotal)) {
            discountAmount = Number(subtotal)
        }

        return NextResponse.json({
            success: true,
            data: {
                ...promotion,
                previewDiscount: discountAmount
            }
        })

    } catch (error) {
        console.error('Validate customer promotion error:', error)
        return NextResponse.json({ error: 'Terjadi kesalahan server' }, { status: 500 })
    }
}
