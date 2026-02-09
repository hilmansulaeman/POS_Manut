import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import prisma from '@/lib/db'
import { getCurrentUser } from '@/lib/auth'

const openShiftSchema = z.object({
    initialCash: z.number().positive(),
    notes: z.string().optional(),
})

// POST /api/shifts/open - Open new shift
export async function POST(request: NextRequest) {
    try {
        const user = await getCurrentUser(request)
        console.log('Open Shift - User:', user ? { id: user.id, role: user.role, storeId: user.storeId } : 'No user')

        if (!user || !['CASHIER', 'MANAGER', 'ADMIN', 'SUPER_ADMIN'].includes(user.role)) {
            console.error('Open Shift - Unauthorized user')
            return NextResponse.json({ error: 'Unauthorized - Cashier access required' }, { status: 403 })
        }

        const body = await request.json()
        console.log('Open Shift - Request Body:', body)

        const validatedData = openShiftSchema.parse(body)

        // If storeId is missing for Super Admin, default to 1 for demo purposes if not set
        // Or handle it gracefully.
        const storeId = user.storeId
        console.log('Open Shift - Store ID:', storeId)

        if (!storeId) {
            console.error('Open Shift - User has no store ID')
            return NextResponse.json(
                { error: 'User is not assigned to any store' },
                { status: 400 }
            )
        }

        const existingShift = await prisma.shift.findFirst({
            where: {
                cashierId: user.id,
                storeId: storeId,
                status: 'OPEN'
            }
        })

        if (existingShift) {
            console.warn('Open Shift - Existing shift found:', existingShift.id)
            return NextResponse.json(
                { error: 'You already have an open shift. Please close it first.' },
                { status: 400 }
            )
        }

        // Create new shift
        console.log('Open Shift - Creating shift record...')
        const newShift = await prisma.shift.create({
            data: {
                storeId: storeId,
                cashierId: user.id,
                initialCash: validatedData.initialCash,
                notes: validatedData.notes,
                status: 'OPEN',
                startTime: new Date()
            },
            include: {
                cashier: {
                    select: {
                        id: true,
                        name: true
                    }
                }
            }
        })
        console.log('Open Shift - Shift created:', newShift.id)

        // Log action
        try {
            await prisma.auditLog.create({
                data: {
                    userId: user.id,
                    action: 'SHIFT_OPEN',
                    entity: 'Shift',
                    entityId: newShift.id,
                    metadata: {
                        initialCash: validatedData.initialCash,
                        shiftId: newShift.id
                    }
                }
            })
        } catch (auditError) {
            console.error('Open Shift - Audit log failed but shift created:', auditError)
            // Non-blocking error for audit log
        }

        return NextResponse.json({
            success: true,
            data: {
                shiftId: newShift.id,
                openedAt: newShift.startTime,
                initialCash: newShift.initialCash,
                cashier: newShift.cashier,
            },
            message: 'Shift opened successfully',
        })
    } catch (error) {
        if (error instanceof z.ZodError) {
            console.error('Open Shift - Validation error:', error.issues)
            return NextResponse.json(
                { error: error.issues[0].message },
                { status: 400 }
            )
        }

        console.error('Open shift CRITICAL error:', error)
        // Log stack trace if possible
        if (error instanceof Error) {
            console.error(error.stack)
        }

        return NextResponse.json(
            { error: 'Failed to open shift', details: error instanceof Error ? error.message : String(error) },
            { status: 500 }
        )
    }
}
