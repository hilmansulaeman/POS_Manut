import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import prisma from '@/lib/db'
import { getCurrentUser } from '@/lib/auth'

const closeShiftSchema = z.object({
    finalCash: z.number().min(0),
    notes: z.string().optional(),
})

// POST /api/shifts/close - Close current shift
export async function POST(request: NextRequest) {
    try {
        const user = await getCurrentUser(request)
        if (!user) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
        }

        const body = await request.json()
        const validatedData = closeShiftSchema.parse(body)
        const storeId = user.storeId

        if (!storeId) {
            return NextResponse.json(
                { error: 'User is not assigned to any store' },
                { status: 400 }
            )
        }

        // Find open shift
        const currentShift = await prisma.shift.findFirst({
            where: {
                cashierId: user.id,
                storeId: storeId,
                status: 'OPEN'
            }
        })

        if (!currentShift) {
            return NextResponse.json(
                { error: 'No open shift found' },
                { status: 400 }
            )
        }

        // Calculate shift stats from ACTUAL transactions linked to this shift
        const transactions = await prisma.transaction.findMany({
            where: {
                shiftId: currentShift.id, // Only count transactions in THIS shift
                status: 'COMPLETED',
            },
            include: {
                payment: true,
            },
        })

        const totalSales = transactions.reduce((sum, t) => sum + Number(t.total), 0)
        const totalCash = transactions
            .filter((t) => t.payment?.method === 'CASH')
            .reduce((sum, t) => sum + Number(t.total), 0)

        const initialCash = Number(currentShift.initialCash)
        const expectedCash = initialCash + totalCash
        const cashDifference = validatedData.finalCash - expectedCash

        // Update shift record
        const updatedShift = await prisma.shift.update({
            where: { id: currentShift.id },
            data: {
                endTime: new Date(),
                finalCash: validatedData.finalCash,
                expectedCash: expectedCash,
                difference: cashDifference,
                status: 'CLOSED',
                notes: validatedData.notes ? `${currentShift.notes ? currentShift.notes + '\n' : ''}Closing Note: ${validatedData.notes}` : currentShift.notes
            }
        })

        // Create audit log
        await prisma.auditLog.create({
            data: {
                userId: user.id,
                action: 'SHIFT_CLOSE',
                entity: 'Shift',
                entityId: currentShift.id,
                metadata: {
                    openedAt: currentShift.startTime,
                    closedAt: updatedShift.endTime,
                    initialCash,
                    finalCash: validatedData.finalCash,
                    expectedCash,
                    cashDifference,
                    totalTransactions: transactions.length,
                    totalSales,
                    notes: validatedData.notes,
                },
            },
        })

        return NextResponse.json({
            success: true,
            data: {
                shiftId: updatedShift.id,
                openedAt: updatedShift.startTime,
                closedAt: updatedShift.endTime,
                initialCash,
                finalCash: validatedData.finalCash,
                expectedCash,
                cashDifference,
                totalTransactions: transactions.length,
                totalSales,
                totalCash,
            },
            message: `Shift closed successfully. Cash ${cashDifference >= 0 ? 'over' : 'short'}: Rp ${Math.abs(cashDifference).toLocaleString()}`,
        })
    } catch (error) {
        if (error instanceof z.ZodError) {
            return NextResponse.json(
                { error: error.issues[0].message },
                { status: 400 }
            )
        }

        console.error('Close shift error:', error)
        return NextResponse.json(
            { error: 'Failed to close shift' },
            { status: 500 }
        )
    }
}
