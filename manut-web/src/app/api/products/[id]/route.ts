import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
// import prisma from '@/lib/db'
import { PrismaClient } from '@prisma/client'
import { getCurrentUser } from '@/lib/auth'

const prisma = new PrismaClient()

// Update product schema
const updateProductSchema = z.object({
    sku: z.string().min(1).optional(),
    name: z.string().min(1).optional(),
    description: z.string().optional().nullable(),
    price: z.union([z.number(), z.string()]).transform((val) => Number(val)).optional(),
    categoryId: z.union([z.number(), z.string()]).transform((val) => Number(val)).optional(),
    imageUrl: z.string().optional().or(z.literal('')).nullable(), // Updated to allow relative paths
    isActive: z.boolean().optional(),
})

// GET /api/products/[id] - Get single product
export async function GET(
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const { id } = await params
        const productId = parseInt(id)

        if (isNaN(productId)) {
            return NextResponse.json(
                { error: 'Invalid product ID' },
                { status: 400 }
            )
        }

        const product = await prisma.product.findUnique({
            where: { id: productId },
            include: {
                category: true,
                modifierGroups: {
                    include: {
                        options: true
                    }
                },
                inventory: {
                    include: {
                        store: {
                            select: {
                                id: true,
                                name: true,
                            },
                        },
                    },
                },
            },
        })

        if (!product) {
            return NextResponse.json(
                { error: 'Produk tidak ditemukan' },
                { status: 404 }
            )
        }

        return NextResponse.json({
            success: true,
            data: product,
        })
    } catch (error) {
        console.error('Get product error:', error)
        return NextResponse.json(
            { error: 'Terjadi kesalahan server' },
            { status: 500 }
        )
    }
}

// PUT /api/products/[id] - Update product (Admin only)
export async function PUT(
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        // Check authentication
        const currentUser = await getCurrentUser(request)

        if (!currentUser) {
            return NextResponse.json(
                { error: 'Unauthorized' },
                { status: 401 }
            )
        }

        // Check if user is admin
        if (!['SUPER_ADMIN', 'ADMIN', 'MANAGER'].includes(currentUser.role)) {
            return NextResponse.json(
                { error: 'Forbidden - Admin access required' },
                { status: 403 }
            )
        }

        const { id } = await params
        const productId = parseInt(id)

        if (isNaN(productId)) {
            return NextResponse.json(
                { error: 'Invalid product ID' },
                { status: 400 }
            )
        }

        const body = await request.json()

        // Validate input
        const validatedData = updateProductSchema.parse(body)

        // Check if product exists
        const existingProduct = await prisma.product.findUnique({
            where: { id: productId },
        })

        if (!existingProduct) {
            return NextResponse.json(
                { error: 'Produk tidak ditemukan' },
                { status: 404 }
            )
        }

        // If updating SKU, check if new SKU already exists
        if (validatedData.sku && validatedData.sku !== existingProduct.sku) {
            const skuExists = await prisma.product.findUnique({
                where: { sku: validatedData.sku },
            })

            if (skuExists) {
                return NextResponse.json(
                    { error: 'SKU sudah digunakan' },
                    { status: 400 }
                )
            }
        }

        // Update product
        const updateData: any = {
            name: validatedData.name,
            description: validatedData.description,
            isActive: validatedData.isActive,
            imageUrl: validatedData.imageUrl
        }

        if (validatedData.sku) updateData.sku = validatedData.sku
        if (validatedData.price) updateData.price = validatedData.price

        // Handle relation update explicitly if categoryId is provided
        if (validatedData.categoryId) {
            updateData.category = {
                connect: { id: validatedData.categoryId }
            }
            // Ensure we don't pass categoryId scalar if using connect, though Prisma Unchecked might allow it.
            // But to be safe and consistent with previous fix:
            delete updateData.categoryId
        }

        const product = await prisma.product.update({
            where: { id: productId },
            data: updateData,
            include: {
                category: true,
            },
        })

        return NextResponse.json({
            success: true,
            data: product,
            message: 'Produk berhasil diupdate',
        })
    } catch (error: any) { // Type explicitly as any to access message
        if (error instanceof z.ZodError) {
            return NextResponse.json(
                { error: error.errors[0].message },
                { status: 400 }
            )
        }

        console.error('Update product error detailed:', error?.message || error)
        return NextResponse.json(
            { error: 'Terjadi kesalahan server: ' + (error?.message || 'Unknown') },
            { status: 500 }
        )
    }
}

// DELETE /api/products/[id] - Delete product (Admin only)
export async function DELETE(
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        // Check authentication
        const currentUser = await getCurrentUser(request)

        if (!currentUser) {
            return NextResponse.json(
                { error: 'Unauthorized' },
                { status: 401 }
            )
        }

        // Check if user is admin
        if (!['SUPER_ADMIN', 'ADMIN'].includes(currentUser.role)) {
            return NextResponse.json(
                { error: 'Forbidden - Super Admin or Admin access required' },
                { status: 403 }
            )
        }

        const { id } = await params
        const productId = parseInt(id)

        if (isNaN(productId)) {
            return NextResponse.json(
                { error: 'Invalid product ID' },
                { status: 400 }
            )
        }

        // Check if product exists
        const existingProduct = await prisma.product.findUnique({
            where: { id: productId },
        })

        if (!existingProduct) {
            return NextResponse.json(
                { error: 'Produk tidak ditemukan' },
                { status: 404 }
            )
        }

        // Soft delete by setting isActive to false instead of hard delete
        // This preserves transaction history
        const product = await prisma.product.update({
            where: { id: productId },
            data: { isActive: false },
        })

        return NextResponse.json({
            success: true,
            data: product,
            message: 'Produk berhasil dihapus',
        })
    } catch (error) {
        console.error('Delete product error:', error)
        return NextResponse.json(
            { error: 'Terjadi kesalahan server' },
            { status: 500 }
        )
    }
}
