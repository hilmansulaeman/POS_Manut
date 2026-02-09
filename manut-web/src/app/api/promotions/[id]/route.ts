import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/lib/db'
import { getCurrentUser } from '@/lib/auth'

export async function DELETE(
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const currentUser = await getCurrentUser(request)
        if (!currentUser || !['SUPER_ADMIN', 'ADMIN', 'MANAGER'].includes(currentUser.role)) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
        }

        const { id } = await params
        const promotionId = parseInt(id)

        await prisma.promotion.delete({
            where: { id: promotionId }
        })

        return NextResponse.json({ success: true, message: 'Promosi berhasil dihapus' })
    } catch (error) {
        console.error('Delete promotion error:', error)
        return NextResponse.json({ error: 'Gagal menghapus promosi' }, { status: 500 })
    }
}

export async function PATCH(
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const currentUser = await getCurrentUser(request)
        if (!currentUser || !['SUPER_ADMIN', 'ADMIN', 'MANAGER'].includes(currentUser.role)) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
        }

        const { id } = await params
        const promotionId = parseInt(id)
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
            isActive
        } = body

        const promotion = await prisma.promotion.update({
            where: { id: promotionId },
            data: {
                name,
                code: code || null,
                type,
                description,
                minPurchase: minPurchase ? Number(minPurchase) : null,
                startDate: startDate ? new Date(startDate) : undefined,
                endDate: endDate ? new Date(endDate) : undefined,
                discountValue: discountValue ? Number(discountValue) : undefined,
                discountType,
                maxDiscount: maxDiscount ? Number(maxDiscount) : null,
                buyQuantity: buyQuantity ? Number(buyQuantity) : null,
                getQuantity: getQuantity ? Number(getQuantity) : null,
                isActive,
                products: productIds ? {
                    set: productIds.map((pid: number) => ({ id: pid }))
                } : undefined
            }
        })

        return NextResponse.json({ success: true, data: promotion })
    } catch (error) {
        console.error('Update promotion error:', error)
        return NextResponse.json({ error: 'Gagal memperbarui promosi' }, { status: 500 })
    }
}
