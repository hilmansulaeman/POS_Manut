import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/lib/db'
import { getCurrentUser } from '@/lib/auth'
import bcrypt from 'bcryptjs'
import { z } from 'zod'

const updateStaffSchema = z.object({
    name: z.string().min(1).optional(),
    email: z.string().email().optional(),
    password: z.string().min(6).optional(),
    role: z.enum(['MANAGER', 'CASHIER', 'STAFF']).optional(),
    isActive: z.boolean().optional()
})

export async function PUT(
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> } // Next.js 15+ params are async promise
) {
    try {
        const user = await getCurrentUser(request)
        if (!user || !user.storeId) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
        }

        if (!['MANAGER', 'ADMIN', 'SUPER_ADMIN'].includes(user.role)) {
            return NextResponse.json({ error: 'Permission denied' }, { status: 403 })
        }

        const resolvedParams = await params
        const staffId = parseInt(resolvedParams.id)

        // Prevent editing self via this endpoint (use profile endpoint instead)?
        // Or allow it but verify permissions.

        // Check if staff exists and belongs to store
        const targetStaff = await prisma.user.findFirst({
            where: {
                id: staffId,
                storeId: user.storeId
            }
        })

        if (!targetStaff) {
            return NextResponse.json({ error: 'Staff not found' }, { status: 404 })
        }

        const body = await request.json()
        const validated = updateStaffSchema.parse(body)

        const updateData: any = { ...validated }

        if (validated.password) {
            updateData.password = await bcrypt.hash(validated.password, 10)
        } else {
            delete updateData.password
        }

        const updatedUser = await prisma.user.update({
            where: { id: staffId },
            data: updateData,
            select: {
                id: true,
                name: true,
                email: true,
                role: true,
                isActive: true
            }
        })

        return NextResponse.json({ success: true, data: updatedUser })

    } catch (error) {
        if (error instanceof z.ZodError) {
            return NextResponse.json({ error: error.errors[0].message }, { status: 400 })
        }
        console.error('Update staff error:', error)
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
    }
}

export async function DELETE(
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const user = await getCurrentUser(request)
        if (!user || !user.storeId) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
        }

        if (!['MANAGER', 'ADMIN', 'SUPER_ADMIN'].includes(user.role)) {
            return NextResponse.json({ error: 'Permission denied' }, { status: 403 })
        }

        const resolvedParams = await params
        const staffId = parseInt(resolvedParams.id)

        if (staffId === user.id) {
            return NextResponse.json({ error: 'Cannot delete yourself' }, { status: 400 })
        }

        const targetStaff = await prisma.user.findFirst({
            where: {
                id: staffId,
                storeId: user.storeId
            }
        })

        if (!targetStaff) {
            return NextResponse.json({ error: 'Staff not found' }, { status: 404 })
        }

        // Soft delete (set isActive: false) or Hard Delete?
        // Let's do Soft Delete by default or actually Delete if no transactions?
        // To be safe, let's just create a delete operation but catch constraint errors.
        // Actually, schema relation to Transaction/Shift makes hard delete difficult if they have history.
        // Let's implement Soft Delete (toggle isActive = false) for now implicitly via PUT, or explicit DELETE endpoint could set isActive=false too.

        await prisma.user.update({
            where: { id: staffId },
            data: { isActive: false }
        })

        return NextResponse.json({ success: true, message: 'Staff deactivated successfully' })

    } catch (error) {
        console.error('Delete staff error:', error)
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
    }
}
