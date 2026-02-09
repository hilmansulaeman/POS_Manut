import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/lib/db'
import { getCurrentUser } from '@/lib/auth'
import { z } from 'zod'

const supplierUpdateSchema = z.object({
    name: z.string().min(1, 'Nama supplier wajib diisi').optional(),
    contactName: z.string().optional().nullable(),
    email: z.string().email('Email tidak valid').optional().nullable().or(z.literal('')),
    phone: z.string().optional().nullable(),
    address: z.string().optional().nullable(),
    isActive: z.boolean().optional(),
})

// PATCH /api/suppliers/[id] - Update supplier
export async function PATCH(
    request: NextRequest,
    { params }: { params: { id: string } }
) {
    try {
        const user = await getCurrentUser(request)
        if (!user || !user.storeId) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
        }

        if (!['SUPER_ADMIN', 'ADMIN', 'MANAGER'].includes(user.role)) {
            return NextResponse.json({ error: 'Permission denied' }, { status: 403 })
        }

        const id = parseInt(params.id)
        const body = await request.json()
        const validatedData = supplierUpdateSchema.parse(body)

        // Check ownership
        const existing = await prisma.supplier.findUnique({
            where: { id, storeId: user.storeId }
        })

        if (!existing) {
            return NextResponse.json({ error: 'Supplier tidak ditemukan' }, { status: 404 })
        }

        const supplier = await prisma.supplier.update({
            where: { id },
            data: validatedData,
        })

        return NextResponse.json({
            success: true,
            data: supplier,
            message: 'Supplier berhasil diperbarui'
        })
    } catch (error) {
        if (error instanceof z.ZodError) {
            return NextResponse.json({ error: error.issues[0].message }, { status: 400 })
        }
        console.error('Update supplier error:', error)
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
    }
}

// DELETE /api/suppliers/[id] - Delete/Deactivate supplier
export async function DELETE(
    request: NextRequest,
    { params }: { params: { id: string } }
) {
    try {
        const user = await getCurrentUser(request)
        if (!user || !user.storeId) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
        }

        if (!['SUPER_ADMIN', 'ADMIN'].includes(user.role)) {
            return NextResponse.json({ error: 'Hanya Admin yang dapat menghapus supplier' }, { status: 403 })
        }

        const id = parseInt(params.id)

        // Check if supplier has stock movements (optional check)
        const usageCount = await prisma.stockMovement.count({
            where: { supplierId: id }
        })

        if (usageCount > 0) {
            // If used, just deactivate
            await prisma.supplier.update({
                where: { id, storeId: user.storeId },
                data: { isActive: false }
            })
            return NextResponse.json({
                success: true,
                message: 'Supplier memiliki riwayat transaksi, status diubah menjadi non-aktif'
            })
        }

        await prisma.supplier.delete({
            where: { id, storeId: user.storeId }
        })

        return NextResponse.json({ success: true, message: 'Supplier berhasil dihapus' })
    } catch (error) {
        console.error('Delete supplier error:', error)
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
    }
}
