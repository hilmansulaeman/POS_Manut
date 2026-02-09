import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/lib/db'
import { getCurrentUser } from '@/lib/auth'

// GET /api/shifts/status - Check current shift status for cashier
export async function GET(request: NextRequest) {
    try {
        const user = await getCurrentUser(request)
        if (!user) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
        }

        const storeId = user.storeId

        let status = 'CLOSED'
        let currentShift = null

        if (storeId) {
            // Find open shift
            const activeShift = await prisma.shift.findFirst({
                where: {
                    cashierId: user.id,
                    storeId: storeId,
                    status: 'OPEN'
                },
                orderBy: {
                    startTime: 'desc'
                }
            })

            if (activeShift) {
                status = 'OPEN'
                currentShift = {
                    id: activeShift.id,
                    openedAt: activeShift.startTime,
                    initialCash: Number(activeShift.initialCash),
                    notes: activeShift.notes
                }
            }
        }

        return NextResponse.json({
            success: true,
            data: {
                status,
                currentShift,
                user: {
                    id: user.id,
                    name: user.name,
                    role: user.role,
                },
            },
        })
    } catch (error) {
        console.error('Check shift status error:', error)
        return NextResponse.json(
            { error: 'Failed to check shift status' },
            { status: 500 }
        )
    }
}
