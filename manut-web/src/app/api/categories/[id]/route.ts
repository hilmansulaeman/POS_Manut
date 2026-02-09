import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/lib/db'
import { getCurrentUser } from '@/lib/auth'
import { z } from 'zod'

const categorySchema = z.object({
    name: z.string().min(1, 'Nama kategori wajib diisi'),
})

// PUT /api/categories/[id] - Update category
export async function PUT(
    request: NextRequest,
    { params }: { params: { id: string } }
) {
    try {
        const user = await getCurrentUser(request)
        if (!user || user.role === 'STAFF') {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 403 })
        }

        const { id } = params
        const body = await request.json()
        const validatedData = categorySchema.parse(body)

        const category = await prisma.category.update({
            where: {
                id: parseInt(id),
                storeId: user.storeId // Ensure ownership
            },
            data: {
                name: validatedData.name
            }
        })

        return NextResponse.json({
            success: true,
            data: category,
            message: 'Kategori berhasil diupdate'
        })
    } catch (error) {
        console.error('Update category error:', error)
        return NextResponse.json(
            { error: 'Gagal mengupdate kategori' },
            { status: 500 }
        )
    }
}

// DELETE /api/categories/[id] - Delete category
export async function DELETE(
    request: NextRequest,
    { params }: { params: { id: string } }
) {
    try {
        const user = await getCurrentUser(request)
        if (!user || user.role === 'STAFF') {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 403 })
        }

        const { id } = params
        const categoryId = parseInt(id)

        // Check if category has products
        const productCount = await prisma.product.count({
            where: { categoryId }
        })

        if (productCount > 0) {
            return NextResponse.json(
                { error: `Tidak bisa menghapus kategori ini karena masih ada ${productCount} produk di dalamnya.` },
                { status: 400 }
            )
        }

        await prisma.category.delete({
            where: {
                id: categoryId,
                storeId: user.storeId // Ensure ownership
            }
        })

        return NextResponse.json({
            success: true,
            message: 'Kategori berhasil dihapus'
        })
    } catch (error) {
        console.error('Delete category error:', error)
        return NextResponse.json(
            { error: 'Gagal menghapus kategori' },
            { status: 500 }
        )
    }
}
