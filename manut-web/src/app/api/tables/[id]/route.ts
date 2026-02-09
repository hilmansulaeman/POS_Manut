
import { NextRequest, NextResponse } from 'next/server'
// import { prisma } from '@/lib/db'
import { getCurrentUser } from '@/lib/auth'
import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

// PATCH /api/tables/[id]
export async function PATCH(
    req: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const user = await getCurrentUser(req)
        if (!user || !user.storeId) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
        }

        const { id } = await params
        const tableId = parseInt(id)
        const body = await req.json()
        const { name, capacity, location, status } = body

        // Validate Status Change
        if (status && !['AVAILABLE', 'OCCUPIED', 'RESERVED'].includes(status)) {
            return NextResponse.json({ error: 'Invalid status' }, { status: 400 })
        }

        const updatedTable = await prisma.table.update({
            where: { id: tableId, storeId: user.storeId },
            data: {
                name,
                capacity: capacity ? Number(capacity) : undefined,
                location,
                status
            }
        })

        return NextResponse.json({ success: true, data: updatedTable })

    } catch (error) {
        console.error('Update table error:', error)
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
    }
}

// DELETE /api/tables/[id]
export async function DELETE(
    req: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const user = await getCurrentUser(req)
        if (!user || user.role !== 'SUPER_ADMIN' && user.role !== 'ADMIN' && user.role !== 'MANAGER') {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
        }

        const { id } = await params
        const tableId = parseInt(id)

        // Check if table has active transactions
        const activeTx = await prisma.transaction.findFirst({
            where: {
                tableId,
                status: 'PENDING'
            }
        })

        if (activeTx) {
            return NextResponse.json({ error: 'Cannot delete table with active order' }, { status: 400 })
        }

        await prisma.table.delete({
            where: { id: tableId, storeId: user.storeId! }
        })

        return NextResponse.json({ success: true })

    } catch (error) {
        console.error('Delete table error:', error)
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
    }
}
