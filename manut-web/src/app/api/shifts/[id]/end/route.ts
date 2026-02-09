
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
        const shiftId = parseInt(id)

        const body = await req.json()
        const { finalCash, notes } = body // finalCash is Actual Cash in Drawer

        const shift = await prisma.shift.findUnique({
            where: { id: shiftId }
        })

        if (!shift) return NextResponse.json({ error: 'Shift not found' }, { status: 404 })
        if (shift.status === 'CLOSED') return NextResponse.json({ error: 'Shift already closed' }, { status: 400 })

        // 1. Calculate Expected Cash
        // Get all CASH transactions for this shift
        const cashTransactions = await prisma.transaction.findMany({
            where: {
                shiftId: shiftId,
                status: 'COMPLETED',
                payment: { method: 'CASH' }
            },
            select: { total: true }
        })

        const totalCashSales = cashTransactions.reduce((acc, t) => acc + Number(t.total), 0)

        // TODO: Handle Refunds (Cash Out) if implemented
        // const cashRefunds = ...

        const expectedCash = Number(shift.initialCash) + totalCashSales
        const actualCash = Number(finalCash)
        const difference = actualCash - expectedCash

        // 2. Close Shift
        const closedShift = await prisma.shift.update({
            where: { id: shiftId },
            data: {
                endTime: new Date(),
                finalCash: actualCash,
                expectedCash: expectedCash,
                difference: difference,
                notes: notes,
                status: 'CLOSED'
            }
        })

        return NextResponse.json({
            success: true,
            data: closedShift,
            summary: {
                initial: Number(shift.initialCash),
                sales: totalCashSales,
                expected: expectedCash,
                actual: actualCash,
                difference: difference
            }
        })

    } catch (error) {
        console.error('End Shift Error:', error)
        return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 })
    }
}
