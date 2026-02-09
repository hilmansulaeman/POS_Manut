import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import prisma from '@/lib/db'
import { getCurrentUser } from '@/lib/auth'

// Schema for inventory adjustment
const adjustmentSchema = z.object({
    productId: z.number().int().positive(),
    storeId: z.number().int().positive(),
    quantity: z.number().int(), // Can be positive (add) or negative (subtract)
    type: z.enum(['PURCHASE', 'DAMAGE', 'LOSS', 'RETURN', 'ADJUSTMENT']),
    notes: z.string().optional(),
})

// PATCH /api/inventory/adjustment - Manual stock adjustment
export async function PATCH(request: NextRequest) {
    try {
        const user = await getCurrentUser(request)
        if (!user || !['SUPER_ADMIN', 'ADMIN', 'MANAGER'].includes(user.role)) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 403 })
        }

        const body = await request.json()
        const validatedData = adjustmentSchema.parse(body)

        // Check if product exists
        const product = await prisma.product.findUnique({
            where: { id: validatedData.productId },
        })

        if (!product) {
            return NextResponse.json(
                { error: 'Product not found' },
                { status: 404 }
            )
        }

        // Get current inventory
        const currentInventory = await prisma.inventory.findFirst({
            where: {
                productId: validatedData.productId,
                storeId: validatedData.storeId,
            },
        })

        const currentQuantity = currentInventory?.quantity || 0
        const newQuantity = currentQuantity + validatedData.quantity

        if (newQuantity < 0) {
            return NextResponse.json(
                { error: `Cannot reduce stock below 0. Current: ${currentQuantity}, Requested: ${validatedData.quantity}` },
                { status: 400 }
            )
        }

        // Update or create inventory
        const updatedInventory = await prisma.inventory.upsert({
            where: {
                productId_storeId: {
                    productId: validatedData.productId,
                    storeId: validatedData.storeId,
                },
            },
            update: {
                quantity: newQuantity,
            },
            create: {
                productId: validatedData.productId,
                storeId: validatedData.storeId,
                quantity: Math.max(0, validatedData.quantity),
                minStock: 5,
            },
            include: {
                product: {
                    select: {
                        name: true,
                        sku: true,
                    },
                },
                store: {
                    select: {
                        name: true,
                    },
                },
            },
        })

        // Create audit log entry
        await prisma.auditLog.create({
            data: {
                userId: user.id,
                action: 'INVENTORY_ADJUSTMENT',
                entity: 'Inventory',
                entityId: updatedInventory.id,
                metadata: {
                    type: validatedData.type,
                    previousQuantity: currentQuantity,
                    newQuantity: newQuantity,
                    adjustment: validatedData.quantity,
                    notes: validatedData.notes,
                },
            },
        })

        return NextResponse.json({
            success: true,
            data: updatedInventory,
            message: `Stock ${validatedData.quantity > 0 ? 'added' : 'reduced'} successfully`,
        })
    } catch (error) {
        if (error instanceof z.ZodError) {
            return NextResponse.json(
                { error: error.issues[0].message },
                { status: 400 }
            )
        }

        console.error('Inventory adjustment error:', error)
        return NextResponse.json(
            { error: 'Failed to adjust inventory' },
            { status: 500 }
        )
    }
}
