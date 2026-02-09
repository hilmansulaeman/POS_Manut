
import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'
import { getCurrentUser } from '@/lib/auth'

export async function POST(
    req: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const user = await getCurrentUser(req)
        if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

        const { id } = await params
        const poId = parseInt(id)
        const body = await req.json()
        const { amount, date, notes, paymentMethod } = body // amount is string/number

        const payAmount = Number(amount)
        if (payAmount <= 0) {
            return NextResponse.json({ error: 'Jumlah pembayaran tidak valid' }, { status: 400 })
        }

        const po = await prisma.purchaseOrder.findUnique({
            where: { id: poId, storeId: user.storeId },
        })

        if (!po) return NextResponse.json({ error: 'PO not found' }, { status: 404 })

        if (po.paymentStatus === 'PAID') {
            return NextResponse.json({ error: 'PO ini sudah lunas' }, { status: 400 })
        }

        // Calculate new status
        const totalPaid = Number(po.paidAmount) + payAmount
        const totalBill = Number(po.totalAmount)

        let newStatus = 'PARTIAL'
        if (totalPaid >= totalBill - 100) { // Tolerance for rounding
            newStatus = 'PAID'
        }

        await prisma.$transaction(async (tx: any) => {
            // 1. Update PO
            await tx.purchaseOrder.update({
                where: { id: poId },
                data: {
                    paidAmount: { increment: payAmount },
                    paymentStatus: newStatus
                }
            })

            // 2. Create Expense Record
            await tx.expense.create({
                data: {
                    storeId: user.storeId!,
                    userId: user.id,
                    category: 'STOCK_PURCHASE',
                    amount: payAmount,
                    notes: `Pembayaran PO #${po.poNumber}. ${notes || ''} (${paymentMethod})`,
                    date: date ? new Date(date) : new Date(),
                    purchaseOrderId: po.id
                }
            })
        })

        return NextResponse.json({ success: true, message: 'Pembayaran berhasil dicatat' })

    } catch (error) {
        console.error('Payment Error:', error)
        return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 })
    }
}
